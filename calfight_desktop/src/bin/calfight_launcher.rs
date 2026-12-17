#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::fs;
use std::io::{Read, Write};
use std::net::{TcpListener, TcpStream};
use std::os::windows::process::CommandExt;
use std::path::{Path, PathBuf};
use std::process::Command;
use std::sync::{Arc, Mutex};
use std::thread;

const CREATE_NO_WINDOW: u32 = 0x0800_0000;

use tao::dpi::LogicalSize;
use tao::event::{Event, WindowEvent};
use tao::event_loop::{ControlFlow, EventLoopBuilder, EventLoopProxy};
use tao::window::WindowBuilder;
use wry::{WebContext, WebViewBuilder};

const EMBEDDED_LAUNCHER_HTML: &str = include_str!("../../../launcher.html");
const GITHUB_API_LATEST: &str = "https://api.github.com/repos/enam49378-debug/Calgame/releases/latest";
const WEB_ASSET_BASE: &str = "https://calfight.vercel.app";

enum WinCmd {
    Min,
    Close,
    Drag,
}

#[derive(Clone, Default)]
struct DlState {
    busy: bool,
    pct: u32,
    msg: String,
    err: String,
    remote_ver: String,
    download_url: String,
}

fn launcher_root() -> PathBuf {
    if let Ok(r) = std::env::var("CALFIGHT_ROOT") {
        let trimmed = r.trim();
        if !trimmed.is_empty() {
            return PathBuf::from(trimmed);
        }
    }
    if let Ok(exe) = std::env::current_exe() {
        if let Some(dir) = exe.parent() {
            return dir.to_path_buf();
        }
    }
    std::env::current_dir().unwrap_or_else(|_| PathBuf::from("."))
}

// Carpeta ordenada del juego: usa <raiz>/game/ para usuarios (mantiene su carpeta limpia con solo el Launcher).
// Si está corriendo dentro de la carpeta dev con index.html al lado, la detecta también.
fn resolve_game_dir(root: &Path) -> PathBuf {
    let sub = root.join("game");
    if sub.join("CalFight_Rust.exe").is_file() && sub.join("index.html").is_file() {
        return sub;
    }
    if root.join("CalFight_Rust.exe").is_file() && root.join("index.html").is_file() {
        return root.to_path_buf();
    }
    sub
}

fn read_local_version(game_dir: &Path) -> String {
    if let Ok(v) = fs::read_to_string(game_dir.join("version.txt")) {
        let s = v.trim();
        if !s.is_empty() && s.len() < 24 {
            return s.to_string();
        }
    }
    if let Ok(raw) = fs::read_to_string(game_dir.join("js").join("game.js")) {
        if let Some(idx) = raw.find("GAME_VERSION = '") {
            let rest = &raw[idx + 16..];
            if let Some(end) = rest.find('\'') {
                let v = rest[..end].trim();
                if !v.is_empty() && v.len() < 20 {
                    return v.to_string();
                }
            }
        }
    }
    "1.17.1".to_string()
}

fn percent_decode(s: &str) -> String {
    let bytes = s.as_bytes();
    let mut out = Vec::with_capacity(bytes.len());
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i] == b'%' && i + 2 < bytes.len() {
            let h1 = (bytes[i + 1] as char).to_digit(16);
            let h2 = (bytes[i + 2] as char).to_digit(16);
            if let (Some(a), Some(b)) = (h1, h2) {
                out.push(((a << 4) | b) as u8);
                i += 3;
                continue;
            }
        } else if bytes[i] == b'+' {
            out.push(b' ');
            i += 1;
            continue;
        }
        out.push(bytes[i]);
        i += 1;
    }
    String::from_utf8_lossy(&out).into_owned()
}

fn json_esc(s: &str) -> String {
    let mut o = String::with_capacity(s.len());
    for c in s.chars() {
        match c {
            '"' => o.push_str("\\\""),
            '\\' => o.push_str("\\\\"),
            '\n' | '\r' => o.push(' '),
            _ => o.push(c),
        }
    }
    o
}

fn mime_for(p: &Path) -> &'static str {
    match p.extension().and_then(|e| e.to_str()).unwrap_or("").to_ascii_lowercase().as_str() {
        "html" => "text/html; charset=utf-8",
        "js" => "application/javascript; charset=utf-8",
        "css" => "text/css; charset=utf-8",
        "png" => "image/png",
        "jpg" | "jpeg" => "image/jpeg",
        "webp" => "image/webp",
        "svg" => "image/svg+xml",
        "ico" => "image/x-icon",
        _ => "application/octet-stream",
    }
}

fn fetch_latest_release() -> Option<(String, String)> {
    let script = format!(
        "$r = Invoke-RestMethod -Uri '{}' -Headers @{{'User-Agent'='CalFightLauncher'}} -TimeoutSec 6; $a = $r.assets | Where-Object {{ $_.name -like '*PC*.zip' -or $_.name -like '*.zip' }} | Select-Object -First 1; Write-Output ($r.tag_name + '|' + $a.browser_download_url)",
        GITHUB_API_LATEST
    );
    let out = Command::new("powershell")
        .args(["-NoProfile", "-WindowStyle", "Hidden", "-Command", &script])
        .creation_flags(CREATE_NO_WINDOW)
        .output()
        .ok()?;
    if !out.status.success() {
        return None;
    }
    let line = String::from_utf8_lossy(&out.stdout).trim().to_string();
    let (tag, url) = line.split_once('|')?;
    let clean_ver = tag.trim().trim_start_matches('v').replace("-pc", "");
    if clean_ver.is_empty() || url.trim().is_empty() {
        return None;
    }
    Some((clean_ver, url.trim().to_string()))
}

fn start_download(root: PathBuf, dl: Arc<Mutex<DlState>>) {
    thread::spawn(move || {
        let (mut remote_ver, mut url) = {
            let st = dl.lock().unwrap();
            (st.remote_ver.clone(), st.download_url.clone())
        };
        if url.is_empty() {
            if let Some((ver, u)) = fetch_latest_release() {
                remote_ver = ver.clone();
                url = u.clone();
                if let Ok(mut st) = dl.lock() {
                    st.remote_ver = ver;
                    st.download_url = u;
                }
            } else {
                if let Ok(mut st) = dl.lock() {
                    st.busy = false;
                    st.err = "No se encontró un Release oficial con CalFight-PC.zip en GitHub.".to_string();
                }
                return;
            }
        }

        let target_dir = root.join("game");
        let data_dir = root.join("data");
        let _ = fs::create_dir_all(&target_dir);
        let _ = fs::create_dir_all(&data_dir);
        let zip_path = data_dir.join("CalFight-PC-download.zip");

        if let Ok(mut st) = dl.lock() {
            st.pct = 18;
            st.msg = "Descargando CalFight desde GitHub...".to_string();
        }
        let mut ok_dl = Command::new("curl.exe")
            .args(["-fsSL", "-o"])
            .arg(&zip_path)
            .arg(&url)
            .creation_flags(CREATE_NO_WINDOW)
            .status()
            .map(|s| s.success())
            .unwrap_or(false);
        if !ok_dl || !zip_path.is_file() {
            let dl_cmd = format!(
                "$ProgressPreference='SilentlyContinue'; Invoke-WebRequest -Uri '{}' -OutFile '{}' -UseBasicParsing",
                url.replace('\'', "''"),
                zip_path.display().to_string().replace('\'', "''")
            );
            ok_dl = Command::new("powershell")
                .args(["-NoProfile", "-WindowStyle", "Hidden", "-Command", &dl_cmd])
                .creation_flags(CREATE_NO_WINDOW)
                .status()
                .map(|s| s.success())
                .unwrap_or(false);
        }

        if !ok_dl || !zip_path.is_file() {
            let _ = fs::remove_file(&zip_path);
            if let Ok(mut st) = dl.lock() {
                st.busy = false;
                st.err = "Error al descargar el juego desde GitHub. Revisa tu conexión.".to_string();
            }
            return;
        }

        if let Ok(mut st) = dl.lock() {
            st.pct = 74;
            st.msg = "Instalando archivos en carpeta game/...".to_string();
        }
        let mut ok_ex = Command::new("tar.exe")
            .arg("-xf")
            .arg(&zip_path)
            .arg("-C")
            .arg(&target_dir)
            .creation_flags(CREATE_NO_WINDOW)
            .status()
            .map(|s| s.success())
            .unwrap_or(false);
        if !ok_ex || !target_dir.join("CalFight_Rust.exe").is_file() {
            let ex_cmd = format!(
                "$ProgressPreference='SilentlyContinue'; Expand-Archive -LiteralPath '{}' -DestinationPath '{}' -Force",
                zip_path.display().to_string().replace('\'', "''"),
                target_dir.display().to_string().replace('\'', "''")
            );
            ok_ex = Command::new("powershell")
                .args(["-NoProfile", "-WindowStyle", "Hidden", "-Command", &ex_cmd])
                .creation_flags(CREATE_NO_WINDOW)
                .status()
                .map(|s| s.success())
                .unwrap_or(false);
        }
        let _ = fs::remove_file(&zip_path);

        if ok_ex && !remote_ver.is_empty() {
            let _ = fs::write(target_dir.join("version.txt"), &remote_ver);
        }

        if let Ok(mut st) = dl.lock() {
            st.busy = false;
            if ok_ex {
                st.pct = 100;
                st.msg = "¡Juego instalado y listo!".to_string();
                st.err.clear();
            } else {
                st.err = "No se pudo extraer el paquete (cierra el juego si está abierto).".to_string();
            }
        }
    });
}

fn send_json(stream: &mut TcpStream, body: &str) {
    let resp = format!(
        "HTTP/1.1 200 OK\r\nContent-Type: application/json; charset=utf-8\r\nContent-Length: {}\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n{}",
        body.len(),
        body
    );
    let _ = stream.write_all(resp.as_bytes());
}

fn handle_req(
    mut stream: TcpStream,
    root: Arc<PathBuf>,
    dl: Arc<Mutex<DlState>>,
    proxy: EventLoopProxy<WinCmd>,
) {
    let mut buf = [0u8; 4096];
    let Ok(n) = stream.read(&mut buf) else { return; };
    if n == 0 { return; }
    let req = String::from_utf8_lossy(&buf[..n]);
    let raw_target = req.lines().next().unwrap_or("").split_whitespace().nth(1).unwrap_or("/");
    let mut sp = raw_target.splitn(2, '?');
    let path_only = sp.next().unwrap_or("/");
    let query = sp.next().unwrap_or("");
    let game_dir = resolve_game_dir(&root);

    if path_only == "/__launcher/win" {
        if query.contains("act=min") {
            let _ = proxy.send_event(WinCmd::Min);
        } else if query.contains("act=close") {
            let _ = proxy.send_event(WinCmd::Close);
        } else if query.contains("act=drag") {
            let _ = proxy.send_event(WinCmd::Drag);
        }
        send_json(&mut stream, "{\"ok\":true}");
        return;
    }

    if path_only == "/__launcher/open_url" {
        if let Some(u) = query.strip_prefix("u=") {
            let url = percent_decode(u);
            if url.starts_with("https://") || url.starts_with("http://") {
                let _ = Command::new("cmd")
                    .args(["/C", "start", "", &url])
                    .creation_flags(CREATE_NO_WINDOW)
                    .spawn();
            }
        }
        send_json(&mut stream, "{\"ok\":true}");
        return;
    }

    if path_only == "/__launcher/open_dir" {
        let dir = if game_dir.is_dir() { game_dir } else { (*root).clone() };
        let _ = Command::new("explorer").arg(&dir).spawn();
        send_json(&mut stream, "{\"ok\":true}");
        return;
    }

    if path_only == "/__launcher/launch" {
        let exe = game_dir.join("CalFight_Rust.exe");
        if exe.is_file() {
            let _ = Command::new(&exe).current_dir(&game_dir).spawn();
            let _ = proxy.send_event(WinCmd::Min);
            send_json(&mut stream, "{\"ok\":true}");
        } else {
            send_json(&mut stream, "{\"ok\":false}");
        }
        return;
    }

    if path_only == "/__launcher/status" {
        let installed = game_dir.join("CalFight_Rust.exe").is_file() && game_dir.join("index.html").is_file();
        let local_ver = if installed { read_local_version(&game_dir) } else { "—".to_string() };
        let mut remote_ver = String::new();
        if let Some((rv, url)) = fetch_latest_release() {
            remote_ver = rv.clone();
            if let Ok(mut st) = dl.lock() {
                st.remote_ver = rv;
                st.download_url = url;
            }
        }
        let update_avail = installed && !remote_ver.is_empty() && remote_ver != local_ver;
        let body = format!(
            "{{\"ok\":true,\"installed\":{},\"updateAvail\":{},\"localVer\":\"{}\",\"remoteVer\":\"{}\"}}",
            installed,
            update_avail,
            json_esc(&local_ver),
            json_esc(&remote_ver)
        );
        send_json(&mut stream, &body);
        return;
    }

    if path_only == "/__launcher/download" {
        let should_start = if let Ok(mut st) = dl.lock() {
            if !st.busy {
                st.busy = true;
                st.pct = 5;
                st.msg = "Conectando con GitHub Releases...".to_string();
                st.err.clear();
                true
            } else {
                false
            }
        } else {
            false
        };
        if should_start {
            start_download((*root).clone(), Arc::clone(&dl));
        }
        send_json(&mut stream, "{\"ok\":true}");
        return;
    }

    if path_only == "/__launcher/progress" {
        let st = dl.lock().map(|g| g.clone()).unwrap_or_default();
        let body = format!(
            "{{\"ok\":true,\"busy\":{},\"pct\":{},\"msg\":\"{}\",\"err\":\"{}\"}}",
            st.busy,
            st.pct,
            json_esc(&st.msg),
            json_esc(&st.err)
        );
        send_json(&mut stream, &body);
        return;
    }

    if path_only == "/" || path_only == "/launcher.html" {
        let disk_html = root.join("launcher.html");
        let data = fs::read(&disk_html).unwrap_or_else(|_| EMBEDDED_LAUNCHER_HTML.as_bytes().to_vec());
        let hdr = format!(
            "HTTP/1.1 200 OK\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: {}\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n",
            data.len()
        );
        let _ = stream.write_all(hdr.as_bytes());
        let _ = stream.write_all(&data);
        return;
    }

    // Buscar primero en game_dir, luego en root; si el usuario aún no descargó el juego, redirigir imágenes a la web oficial
    let rel = percent_decode(path_only).trim_start_matches('/').to_string();
    for base in [&game_dir, root.as_ref()] {
        let mut safe = base.clone();
        for c in Path::new(&rel).components() {
            if let std::path::Component::Normal(seg) = c {
                safe.push(seg);
            }
        }
        if safe.is_file() {
            if let Ok(data) = fs::read(&safe) {
                let hdr = format!(
                    "HTTP/1.1 200 OK\r\nContent-Type: {}\r\nContent-Length: {}\r\nCache-Control: public, max-age=60\r\nConnection: close\r\n\r\n",
                    mime_for(&safe),
                    data.len()
                );
                let _ = stream.write_all(hdr.as_bytes());
                let _ = stream.write_all(&data);
                return;
            }
        }
    }

    if rel.starts_with("assets/") || rel.starts_with("itch_promo/") {
        let loc = format!("{}/{}", WEB_ASSET_BASE, rel);
        let hdr = format!(
            "HTTP/1.1 302 Found\r\nLocation: {}\r\nContent-Length: 0\r\nConnection: close\r\n\r\n",
            loc
        );
        let _ = stream.write_all(hdr.as_bytes());
        return;
    }

    let _ = stream.write_all(b"HTTP/1.1 404 Not Found\r\nContent-Length: 9\r\nConnection: close\r\n\r\nNot Found");
}

fn main() -> wry::Result<()> {
    let root = launcher_root();
    let data_dir = root.join("data").join("launcher");
    let _ = fs::create_dir_all(&data_dir);

    let event_loop = EventLoopBuilder::<WinCmd>::with_user_event().build();
    let proxy = event_loop.create_proxy();
    let dl = Arc::new(Mutex::new(DlState::default()));

    let listener = TcpListener::bind("127.0.0.1:0").expect("No se pudo abrir servidor del lanzador");
    let port = listener.local_addr().unwrap().port();
    let r_arc = Arc::new(root);
    let dl_arc = Arc::clone(&dl);
    let px_srv = proxy.clone();
    thread::spawn(move || {
        for inc in listener.incoming() {
            if let Ok(s) = inc {
                let r = Arc::clone(&r_arc);
                let d = Arc::clone(&dl_arc);
                let p = px_srv.clone();
                thread::spawn(move || handle_req(s, r, d, p));
            }
        }
    });

    let mut web_context = WebContext::new(Some(data_dir));
    let window = WindowBuilder::new()
        .with_title("CalFight Launcher")
        .with_inner_size(LogicalSize::new(1080.0, 620.0))
        .with_decorations(false)
        .with_resizable(false)
        .build(&event_loop)
        .unwrap();

    let url = format!("http://127.0.0.1:{}/launcher.html", port);
    let _webview = WebViewBuilder::with_web_context(&mut web_context)
        .with_url(&url)
        .build(&window)?;

    event_loop.run(move |event, _, control_flow| {
        *control_flow = ControlFlow::Wait;
        match event {
            Event::UserEvent(WinCmd::Min) => window.set_minimized(true),
            Event::UserEvent(WinCmd::Close) => *control_flow = ControlFlow::Exit,
            Event::UserEvent(WinCmd::Drag) => { let _ = window.drag_window(); }
            Event::WindowEvent { event: WindowEvent::CloseRequested, .. } => {
                *control_flow = ControlFlow::Exit;
            }
            _ => {}
        }
    });
}
