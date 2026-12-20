#![cfg_attr(
    all(not(debug_assertions), target_os = "windows"),
    windows_subsystem = "windows"
)]

use std::fs;
use std::path::{Path, PathBuf};
use tauri::Manager;

// The `get_system_fonts` command retrieves a list of system font families
// available on the user's machine. It uses the `fontdb` crate to load and
// query the system fonts, returning a sorted and deduplicated list of font
// family names back to the vite frontend.
#[tauri::command]
fn get_system_fonts() -> Vec<String> {
    let mut db = fontdb::Database::new();
    db.load_system_fonts();

    let mut families: Vec<String> = db
        .faces()
        .iter()
        .flat_map(|face| face.families.iter().map(|(name, _)| name.clone()))
        .collect();

    families.sort();
    families.dedup();
    families
}

// The `get_picture_directory` command retrieves the path to the user's
// Pictures directory. It uses the `tauri::AppHandle` to access the
// application's path information and returns the Pictures directory path as a
// string. If the Pictures directory cannot be found, it returns an error message.
#[tauri::command]
fn get_picture_directory(app: tauri::AppHandle) -> Result<String, String> {
    app.path()
        .picture_dir()
        .map(|path| path.to_string_lossy().into_owned())
        .map_err(|error| format!("Failed to find the Pictures directory: {error}"))
}

// The `resolve_picture_image` command resolves the full path of a picture file
// given its relative path. It checks if the file exists within the user's
// Pictures directory and verifies that the file has a supported image format.
#[tauri::command]
fn resolve_picture_image(app: tauri::AppHandle, file_path: String) -> Result<String, String> {
    let picture_dir = app
        .path()
        .picture_dir()
        .map_err(|error| format!("Failed to find the Pictures directory: {error}"))?;
    resolve_media_file(
        picture_dir,
        &file_path,
        "Pictures",
        &["png", "jpg", "jpeg", "gif", "webp", "bmp"],
    )
}

// The `get_video_directory` command retrieves the path to the user's Videos
// directory. It uses the `tauri::AppHandle` to access the application's path
// information and returns the Videos directory path as a string. If the Videos
// directory cannot be found, it returns an error message.
#[tauri::command]
fn get_video_directory(app: tauri::AppHandle) -> Result<String, String> {
    app.path()
        .video_dir()
        .map(|path| path.to_string_lossy().into_owned())
        .map_err(|error| format!("Failed to find the Videos directory: {error}"))
}

// The `resolve_video_file` command resolves the full path of a video file
// given its relative path. It checks if the file exists within the user's
// Videos directory and verifies that the file has a supported video format.
#[tauri::command]
fn resolve_video_file(app: tauri::AppHandle, file_path: String) -> Result<String, String> {
    let video_dir = app
        .path()
        .video_dir()
        .map_err(|error| format!("Failed to find the Videos directory: {error}"))?;
    resolve_media_file(
        video_dir,
        &file_path,
        "Videos",
        &["mp4", "m4v", "mov", "webm", "ogv", "ogg"],
    )
}

// The `resolve_media_file` function is a helper function that resolves the full
// path of a media file (image or video) given its relative path. It checks if
// the file exists within the specified directory and verifies that the file has
// a supported format based on the provided list of supported extensions. If the
// file is valid, it returns the full path as a string; otherwise, it returns an
// error message.
fn resolve_media_file(
    directory: PathBuf,
    file_path: &str,
    directory_name: &str,
    supported_extensions: &[&str],
) -> Result<String, String> {
    let directory = fs::canonicalize(directory)
        .map_err(|error| format!("Failed to access the {directory_name} directory: {error}"))?;
    let media_path = fs::canonicalize(Path::new(file_path))
        .map_err(|error| format!("Failed to read the selected file: {error}"))?;

    if !media_path.starts_with(&directory) {
        return Err(format!(
            "The selected file must be inside the {directory_name} directory."
        ));
    }

    if !media_path.is_file() {
        return Err("The selected path is not a file.".to_string());
    }

    let extension = media_path
        .extension()
        .and_then(|extension| extension.to_str())
        .unwrap_or_default()
        .to_ascii_lowercase();
    if !supported_extensions.contains(&extension.as_str()) {
        return Err("The selected file has an unsupported format.".to_string());
    }

    Ok(media_path.to_string_lossy().into_owned())
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .invoke_handler(tauri::generate_handler![
            get_system_fonts,
            get_picture_directory,
            resolve_picture_image,
            get_video_directory,
            resolve_video_file
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
