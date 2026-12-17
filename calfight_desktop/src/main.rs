#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::collections::HashMap;
use std::fs::{self, OpenOptions};
use std::io::{Read, Write};
use std::net::{TcpListener, TcpStream};
use std::path::{Path, PathBuf};
use std::process::Command;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::{Arc, Mutex, RwLock};
use std::thread;
use std::time::{Duration, SystemTime, UNIX_EPOCH};

use tao::dpi::LogicalSize;
use tao::event::{Event, WindowEvent};
use tao::event_loop::{ControlFlow, EventLoopBuilder, EventLoopProxy};
use tao::window::{Fullscreen, WindowBuilder};
use wry::{WebContext, WebViewBuilder};

enum UserEvent {
    ToggleFullscreen,
}

// Indicar a drivers NVIDIA Optimus y AMD Switchable Graphics que usen siempre la GPU dedicada
#[no_mangle]
pub static NvOptimusEnablement: u32 = 0x00000001;
#[no_mangle]
pub static AmdPowerXpressRequestHighPerformance: i32 = 1;

// Prioridad alta de CPU y detección real de RAM física en Windows (sin dependencias extra)
#[cfg(windows)]
#[repr(C)]
struct MemoryStatusEx {
    dw_length: u32,
    dw_memory_load: u32,
    ull_total_phys: u64,
    ull_avail_phys: u64,
    ull_total_page_file: u64,
    ull_avail_page_file: u64,
    ull_total_virtual: u64,
    ull_avail_virtual: u64,
    ull_avail_extended_virtual: u64,
}

#[cfg(windows)]
extern "system" {
    fn GetCurrentProcess() -> *mut core::ffi::c_void;
    fn SetPriorityClass(h_process: *mut core::ffi::c_void, dw_priority_class: u32) -> i32;
    fn GlobalMemoryStatusEx(lp_buffer: *mut MemoryStatusEx) -> i32;
}

#[cfg(windows)]
fn boost_cpu_priority() {
    const HIGH_PRIORITY_CLASS: u32 = 0x00000080;
    unsafe {
        let _ = SetPriorityClass(GetCurrentProcess(), HIGH_PRIORITY_CLASS);
    }
}

#[cfg(windows)]
fn total_ram_gb() -> u64 {
    let mut mem = MemoryStatusEx {
        dw_length: core::mem::size_of::<MemoryStatusEx>() as u32,
        dw_memory_load: 0,
        ull_total_phys: 0,
        ull_avail_phys: 0,
        ull_total_page_file: 0,
        ull_avail_page_file: 0,
        ull_total_virtual: 0,
        ull_avail_virtual: 0,
        ull_avail_extended_virtual: 0,
    };
    unsafe {
        if GlobalMemoryStatusEx(&mut mem) != 0 && mem.ull_total_phys > 0 {
            return (mem.ull_total_phys / (1024 * 1024 * 1024)).max(1);
        }
    }
    8
}

#[cfg(not(windows))]
fn boost_cpu_priority() {}

#[cfg(not(windows))]
fn total_ram_gb() -> u64 {
    8
}

// Caché en RAM adaptable según la memoria física real del PC (64 / 128 / 256 MB)
struct RamCache {
    map: RwLock<HashMap<PathBuf, Arc<Vec<u8>>>>,
    used: AtomicUsize,
    max_bytes: usize,
}

impl RamCache {
    fn new(max_bytes: usize) -> Self {
        Self {
            map: RwLock::new(HashMap::new()),
            used: AtomicUsize::new(0),
            max_bytes,
        }
    }

    fn get_or_load(&self, path: &Path) -> Option<Arc<Vec<u8>>> {
        if let Ok(guard) = self.map.read() {
            if let Some(hit) = guard.get(path) {
                return Some(Arc::clone(hit));
            }
        }
        let data = fs::read(path).ok()?;
        let len = data.len();
        let arc = Arc::new(data);
        if len <= 24 * 1024 * 1024
            && self.used.load(Ordering::Relaxed) + len <= self.max_bytes
        {
            if let Ok(mut guard) = self.map.write() {
                if !guard.contains_key(path) {
                    guard.insert(path.to_path_buf(), Arc::clone(&arc));
                    self.used.fetch_add(len, Ordering::Relaxed);
                }
            }
        }
        Some(arc)
    }
}

fn find_game_root() -> PathBuf {
    if let Ok(exe) = std::env::current_exe() {
        if let Some(dir) = exe.parent() {
            if dir.join("index.html").is_file() {
                return dir.to_path_buf();
            }
            if let Some(parent) = dir.parent() {
                if parent.join("index.html").is_file() {
                    return parent.to_path_buf();
                }
            }
        }
    }
    if let Ok(cwd) = std::env::current_dir() {
        if cwd.join("index.html").is_file() {
            return cwd;
        }
        if let Some(parent) = cwd.parent() {
            if parent.join("index.html").is_file() {
                return parent.to_path_buf();
            }
        }
    }
    PathBuf::from(".")
}

fn read_dx_mode(data_dir: &Path) -> String {
    let cfg = data_dir.join("dx_mode.txt");
    if let Ok(s) = fs::read_to_string(&cfg) {
        let m = s.trim().to_ascii_lowercase();
        if m == "dx11" || m == "dx12" {
            return m;
        }
    }
    "dx12".to_string()
}

fn mime_for(path: &Path) -> &'static str {
    match path
        .extension()
        .and_then(|e| e.to_str())
        .map(|s| s.to_ascii_lowercase())
        .as_deref()
    {
        Some("html") | Some("htm") => "text/html; charset=utf-8",
        Some("js") | Some("mjs") => "application/javascript; charset=utf-8",
        Some("css") => "text/css; charset=utf-8",
        Some("json") | Some("bbmodel") => "application/json; charset=utf-8",
        Some("png") => "image/png",
        Some("jpg") | Some("jpeg") => "image/jpeg",
        Some("webp") => "image/webp",
        Some("gif") => "image/gif",
        Some("svg") => "image/svg+xml",
        Some("ico") => "image/x-icon",
        Some("mp3") => "audio/mpeg",
        Some("ogg") => "audio/ogg",
        Some("wav") => "audio/wav",
        Some("mp4") => "video/mp4",
        Some("webm") => "video/webm",
        Some("woff2") => "font/woff2",
        Some("woff") => "font/woff",
        Some("ttf") => "font/ttf",
        Some("wasm") => "application/wasm",
        _ => "application/octet-stream",
    }
}

fn percent_decode(input: &str) -> String {
    let bytes = input.as_bytes();
    let mut out = Vec::with_capacity(bytes.len());
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i] == b'%' && i + 2 < bytes.len() {
            if let (Ok(h1), Ok(h2)) = (
                std::str::from_utf8(&bytes[i + 1..i + 2]),
                std::str::from_utf8(&bytes[i + 2..i + 3]),
            ) {
                if let (Ok(v1), Ok(v2)) = (u8::from_str_radix(h1, 16), u8::from_str_radix(h2, 16)) {
                    out.push((v1 << 4) | v2);
                    i += 3;
                    continue;
                }
            }
        }
        out.push(bytes[i]);
        i += 1;
    }
    String::from_utf8_lossy(&out).into_owned()
}

const DEFAULT_DISCORD_APP_ID: &str = "1582968259509223557";

fn read_discord_app_id(data_dir: &Path) -> Option<String> {
    if let Ok(v) = std::env::var("CALFIGHT_DISCORD_APP_ID") {
        let s = v.trim().to_string();
        if !s.is_empty() && s.chars().all(|c| c.is_ascii_digit()) {
            return Some(s);
        }
    }
    let p = data_dir.join("discord_app_id.txt");
    if let Ok(raw) = fs::read_to_string(&p) {
        for line in raw.lines() {
            let s = line.trim();
            if !s.is_empty() && !s.starts_with('#') && s.chars().all(|c| c.is_ascii_digit()) {
                return Some(s.to_string());
            }
        }
    }
    Some(DEFAULT_DISCORD_APP_ID.to_string())
}

fn json_escape(s: &str) -> String {
    let mut out = String::with_capacity(s.len());
    for ch in s.chars() {
        match ch {
            '"' => out.push_str("\\\""),
            '\\' => out.push_str("\\\\"),
            '\n' | '\r' => out.push(' '),
            c if (c as u32) < 0x20 => {}
            c => out.push(c),
        }
    }
    out
}

// Discord Rich Presence nativo por Named Pipe de Windows (\\.\pipe\discord-ipc-0..9), sin crates extra
struct RpcState {
    details: String,
    state: String,
    dirty: bool,
}

fn send_ipc_frame(pipe: &mut fs::File, opcode: u32, payload: &str) -> std::io::Result<()> {
    let bytes = payload.as_bytes();
    let mut header = [0u8; 8];
    header[0..4].copy_from_slice(&opcode.to_le_bytes());
    header[4..8].copy_from_slice(&(bytes.len() as u32).to_le_bytes());
    pipe.write_all(&header)?;
    pipe.write_all(bytes)?;
    pipe.flush()
}

fn read_ipc_frame(pipe: &mut fs::File) -> std::io::Result<()> {
    let mut header = [0u8; 8];
    pipe.read_exact(&mut header)?;
    let len = u32::from_le_bytes([header[4], header[5], header[6], header[7]]) as usize;
    if len > 0 && len < 65536 {
        let mut buf = vec![0u8; len];
        pipe.read_exact(&mut buf)?;
    }
    Ok(())
}

fn open_discord_pipe() -> Option<fs::File> {
    for i in 0..10 {
        let path = format!(r"\\.\pipe\discord-ipc-{}", i);
        if let Ok(f) = OpenOptions::new().read(true).write(true).open(&path) {
            return Some(f);
        }
    }
    None
}

fn start_discord_rpc(data_dir: PathBuf) -> Arc<Mutex<RpcState>> {
    let rpc = Arc::new(Mutex::new(RpcState {
        details: "En el menú".to_string(),
        state: "CalFight · Edición PC".to_string(),
        dirty: true,
    }));
    let rpc_bg = Arc::clone(&rpc);
    let start_ts = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0);
    let pid = std::process::id();

    thread::spawn(move || {
        let mut pipe: Option<fs::File> = None;
        let mut nonce: u64 = 1;
        loop {
            let Some(app_id) = read_discord_app_id(&data_dir) else {
                thread::sleep(Duration::from_secs(5));
                continue;
            };
            if pipe.is_none() {
                if let Some(mut p) = open_discord_pipe() {
                    let hs = format!("{{\"v\":1,\"client_id\":\"{}\"}}", app_id);
                    if send_ipc_frame(&mut p, 0, &hs).is_ok() && read_ipc_frame(&mut p).is_ok() {
                        pipe = Some(p);
                        if let Ok(mut st) = rpc_bg.lock() {
                            st.dirty = true;
                        }
                    }
                }
            }
            if let Some(p) = pipe.as_mut() {
                let maybe_update = rpc_bg.lock().ok().and_then(|mut st| {
                    if st.dirty {
                        st.dirty = false;
                        Some((st.details.clone(), st.state.clone()))
                    } else {
                        None
                    }
                });
                if let Some((details, state)) = maybe_update {
                    let payload = format!(
                        "{{\"cmd\":\"SET_ACTIVITY\",\"args\":{{\"pid\":{},\"activity\":{{\"details\":\"{}\",\"state\":\"{}\",\"timestamps\":{{\"start\":{}}},\"assets\":{{\"large_image\":\"calfight_icon\",\"large_text\":\"CalFight\"}}}}}},\"nonce\":\"cf-{}\"}}",
                        pid,
                        json_escape(&details),
                        json_escape(&state),
                        start_ts,
                        nonce
                    );
                    nonce += 1;
                    if send_ipc_frame(p, 1, &payload).is_err() || read_ipc_frame(p).is_err() {
                        pipe = None;
                    }
                }
            }
            thread::sleep(Duration::from_millis(900));
        }
    });
    rpc
}

fn handle_client(
    mut stream: TcpStream,
    root: Arc<PathBuf>,
    data_dir: Arc<PathBuf>,
    cache: Arc<RamCache>,
    rpc: Arc<Mutex<RpcState>>,
    proxy: EventLoopProxy<UserEvent>,
) {
    let mut buf = [0u8; 8192];
    let Ok(n) = stream.read(&mut buf) else {
        return;
    };
    if n == 0 {
        return;
    }
    let req = String::from_utf8_lossy(&buf[..n]);
    let first_line = req.lines().next().unwrap_or("");
    let mut parts = first_line.split_whitespace();
    let method = parts.next().unwrap_or("GET");
    let raw_target = parts.next().unwrap_or("/");
    let mut split_q = raw_target.splitn(2, '?');
    let path_only = split_q.next().unwrap_or("/");
    let query = split_q.next().unwrap_or("");

    // API local de CalFight PC para alternar pantalla completa real (funciona incluso con foco dentro de WebView2)
    if path_only == "/__cf_pc/fullscreen" {
        let _ = proxy.send_event(UserEvent::ToggleFullscreen);
        let body = "{\"ok\":true}";
        let resp = format!(
            "HTTP/1.1 200 OK\r\nContent-Type: application/json\r\nContent-Length: {}\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n{}",
            body.len(),
            body
        );
        let _ = stream.write_all(resp.as_bytes());
        return;
    }

    // API local de CalFight PC para actualizar Discord Rich Presence en vivo
    if path_only == "/__cf_pc/rpc" {
        let mut details = None;
        let mut state = None;
        for kv in query.split('&') {
            if let Some((k, v)) = kv.split_once('=') {
                if k == "d" {
                    details = Some(percent_decode(v));
                } else if k == "s" {
                    state = Some(percent_decode(v));
                }
            }
        }
        if let Ok(mut st) = rpc.lock() {
            let mut changed = false;
            if let Some(d) = details {
                if st.details != d {
                    st.details = d;
                    changed = true;
                }
            }
            if let Some(s) = state {
                if st.state != s {
                    st.state = s;
                    changed = true;
                }
            }
            if changed {
                st.dirty = true;
            }
        }
        let body = "{\"ok\":true}";
        let resp = format!(
            "HTTP/1.1 200 OK\r\nContent-Type: application/json\r\nContent-Length: {}\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n{}",
            body.len(),
            body
        );
        let _ = stream.write_all(resp.as_bytes());
        return;
    }

    // API local de CalFight PC para cambiar DirectX 11 / DirectX 12 y reiniciar limpio
    if path_only == "/__cf_pc/dx" {
        let mut mode = None;
        let mut restart = false;
        for kv in query.split('&') {
            if let Some(v) = kv.strip_prefix("mode=") {
                if v == "dx11" || v == "dx12" {
                    mode = Some(v.to_string());
                }
            } else if kv == "restart=1" {
                restart = true;
            }
        }
        if let Some(m) = mode {
            let _ = fs::write(data_dir.join("dx_mode.txt"), &m);
            let body = format!("{{\"ok\":true,\"dx\":\"{}\"}}", m);
            let resp = format!(
                "HTTP/1.1 200 OK\r\nContent-Type: application/json\r\nContent-Length: {}\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n{}",
                body.len(),
                body
            );
            let _ = stream.write_all(resp.as_bytes());
            let _ = stream.flush();
            if restart {
                if let Ok(exe) = std::env::current_exe() {
                    thread::spawn(move || {
                        thread::sleep(std::time::Duration::from_millis(180));
                        let _ = Command::new(exe).spawn();
                        std::process::exit(0);
                    });
                }
            }
            return;
        }
        let cur = read_dx_mode(&data_dir);
        let body = format!("{{\"ok\":true,\"dx\":\"{}\"}}", cur);
        let resp = format!(
            "HTTP/1.1 200 OK\r\nContent-Type: application/json\r\nContent-Length: {}\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n{}",
            body.len(),
            body
        );
        let _ = stream.write_all(resp.as_bytes());
        return;
    }

    let decoded = percent_decode(path_only);
    let rel = decoded.trim_start_matches('/');
    let rel = if rel.is_empty() { "index.html" } else { rel };

    let mut safe_path = (*root).clone();
    for comp in Path::new(rel).components() {
        if let std::path::Component::Normal(seg) = comp {
            safe_path.push(seg);
        }
    }

    if !safe_path.is_file() {
        let resp = "HTTP/1.1 404 Not Found\r\nContent-Length: 9\r\nConnection: close\r\n\r\nNot Found";
        let _ = stream.write_all(resp.as_bytes());
        return;
    }

    let Some(data) = cache.get_or_load(&safe_path) else {
        let resp = "HTTP/1.1 500 Internal Server Error\r\nContent-Length: 5\r\nConnection: close\r\n\r\nError";
        let _ = stream.write_all(resp.as_bytes());
        return;
    };

    let mime = mime_for(&safe_path);
    let header = format!(
        "HTTP/1.1 200 OK\r\nContent-Type: {}\r\nContent-Length: {}\r\nCache-Control: public, max-age=60\r\nAccess-Control-Allow-Origin: *\r\nConnection: close\r\n\r\n",
        mime,
        data.len()
    );
    let _ = stream.write_all(header.as_bytes());
    if method != "HEAD" {
        let _ = stream.write_all(&data);
    }
}

fn start_local_server(
    root: PathBuf,
    data_dir: PathBuf,
    ram_cache_bytes: usize,
    rpc: Arc<Mutex<RpcState>>,
    proxy: EventLoopProxy<UserEvent>,
) -> u16 {
    let listener = TcpListener::bind("127.0.0.1:0").expect("No se pudo abrir servidor local");
    let port = listener.local_addr().unwrap().port();
    let root = Arc::new(root);
    let data_dir = Arc::new(data_dir);
    let cache = Arc::new(RamCache::new(ram_cache_bytes));
    thread::spawn(move || {
        for incoming in listener.incoming() {
            if let Ok(stream) = incoming {
                let r = Arc::clone(&root);
                let d = Arc::clone(&data_dir);
                let c = Arc::clone(&cache);
                let rp = Arc::clone(&rpc);
                let px = proxy.clone();
                thread::spawn(move || handle_client(stream, r, d, c, rp, px));
            }
        }
    });
    port
}

fn main() -> wry::Result<()> {
    // Prioridad alta de CPU para el proceso principal de CalFight
    boost_cpu_priority();

    let root = find_game_root();
    let data_dir = root.join("CalFight_Desktop_Data");
    let _ = fs::create_dir_all(&data_dir);

    let dx_mode = read_dx_mode(&data_dir);
    let ram_gb = total_ram_gb();
    let cores = thread::available_parallelism().map(|n| n.get()).unwrap_or(4);

    // Ajuste realista de recursos según el hardware real del jugador (PC básica / media / gamer)
    let (ram_cache_mb, v8_heap_mb, raster_threads) = if ram_gb >= 15 {
        (256usize, 4096usize, cores.clamp(4, 6))
    } else if ram_gb >= 7 {
        (128usize, 2048usize, cores.clamp(2, 4))
    } else {
        (64usize, 1024usize, cores.clamp(1, 2))
    };

    // Flags limpios de WebView2: ANGLE D3D11 estable sin sobrecarga de WebGPU experimental ni tirones contra DWM
    let common_flags = format!(
        "--num-raster-threads={} --enable-zero-copy --enable-gpu-rasterization --ignore-gpu-blocklist --disable-renderer-backgrounding --disable-background-timer-throttling --autoplay-policy=no-user-gesture-required --js-flags=\"--max-old-space-size={}\"",
        raster_threads, v8_heap_mb
    );
    let dx_args = format!("--use-angle=d3d11 {}", common_flags);
    std::env::set_var("WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS", &dx_args);

    let event_loop = EventLoopBuilder::<UserEvent>::with_user_event().build();
    let proxy = event_loop.create_proxy();

    let rpc = start_discord_rpc(data_dir.clone());
    let port = start_local_server(
        root.clone(),
        data_dir.clone(),
        ram_cache_mb * 1024 * 1024,
        rpc,
        proxy,
    );
    let url = format!("http://127.0.0.1:{}/", port);
    let dx_label = if dx_mode == "dx11" { "DirectX 11" } else { "DirectX 12" };

    let init_script = format!(
        "window.__CF_PC_APP = {{ dx: '{}', label: '{}', cores: {}, ramGb: {}, ramCacheMb: {}, v8HeapMb: {}, rpc: true, fullscreen: true }};",
        dx_mode, dx_label, cores, ram_gb, ram_cache_mb, v8_heap_mb
    );

    let mut web_context = WebContext::new(Some(data_dir));
    let window = WindowBuilder::new()
        .with_title(format!("CalFight — Edición PC ({})", dx_label))
        .with_inner_size(LogicalSize::new(1280.0, 720.0))
        .build(&event_loop)
        .unwrap();

    let _webview = WebViewBuilder::with_web_context(&mut web_context)
        .with_url(&url)
        .with_initialization_script(&init_script)
        .with_autoplay(true)
        .build(&window)?;

    let mut is_fullscreen = false;
    event_loop.run(move |event, _, control_flow| {
        *control_flow = ControlFlow::Wait;
        match event {
            Event::UserEvent(UserEvent::ToggleFullscreen) => {
                is_fullscreen = !is_fullscreen;
                window.set_fullscreen(if is_fullscreen {
                    Some(Fullscreen::Borderless(None))
                } else {
                    None
                });
            }
            Event::WindowEvent { event, .. } => match event {
                WindowEvent::CloseRequested => *control_flow = ControlFlow::Exit,
                WindowEvent::KeyboardInput { event: key_ev, .. } => {
                    if key_ev.state == tao::event::ElementState::Pressed
                        && key_ev.physical_key == tao::keyboard::KeyCode::F11
                    {
                        is_fullscreen = !is_fullscreen;
                        window.set_fullscreen(if is_fullscreen {
                            Some(Fullscreen::Borderless(None))
                        } else {
                            None
                        });
                    }
                }
                _ => {}
            },
            _ => {}
        }
    });
}
