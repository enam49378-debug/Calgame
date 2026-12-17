#![windows_subsystem = "windows"]

use std::fs;
use std::path::{Path, PathBuf};
use std::process::Command;

const UI_EXE: &[u8] = include_bytes!("F:/rust/target_desktop/release/calfight_launcher.exe");
const WV2_DLL: &[u8] = include_bytes!("../../WebView2Loader.dll");

fn ensure_file(path: &Path, data: &[u8]) {
    let needs_write = match fs::metadata(path) {
        Ok(m) => m.len() != data.len() as u64,
        Err(_) => true,
    };
    if needs_write {
        let _ = fs::write(path, data);
    }
}

fn main() {
    let root: PathBuf = std::env::current_exe()
        .ok()
        .and_then(|p| p.parent().map(|d| d.to_path_buf()))
        .unwrap_or_else(|| std::env::current_dir().unwrap_or_else(|_| PathBuf::from(".")));

    let bin_dir = root.join("data").join("bin");
    let _ = fs::create_dir_all(&bin_dir);

    let dll_path = bin_dir.join("WebView2Loader.dll");
    let ui_path = bin_dir.join("CalFight_UI.exe");

    ensure_file(&dll_path, WV2_DLL);
    ensure_file(&ui_path, UI_EXE);

    let _ = Command::new(&ui_path)
        .current_dir(&bin_dir)
        .env("CALFIGHT_ROOT", &root)
        .spawn();
}
