// Learn more about Tauri commands at https://tauri.app/develop/calling-rust/
mod database;
mod settings;

use database::DatabaseError;
use settings::DbSettings;
use tauri::Manager;
use tauri::path::BaseDirectory;
use tauri_plugin_opener::OpenerExt;
use std::path::PathBuf;

#[tauri::command]
async fn load_settings(app: tauri::AppHandle) -> Result<Option<DbSettings>, String> {
    settings::load_settings(&app).map_err(|e| e.to_string())
}

#[tauri::command]
async fn save_settings(app: tauri::AppHandle, settings: DbSettings) -> Result<(), String> {
    settings::save_settings(&app, settings).map_err(|e| e.to_string())
}

#[tauri::command]
async fn test_connection(settings: DbSettings) -> Result<(), String> {
    database::test_connection(&settings)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
async fn list_dumps(app: tauri::AppHandle) -> Result<Vec<String>, String> {
    let mut files = Vec::new();

    // Check AppData dumps directory
    let app_data_dump_dir = app
        .path()
        .resolve("dumps", BaseDirectory::AppData)
        .map_err(|e| e.to_string())?;
    
    if app_data_dump_dir.exists() {
        for entry in std::fs::read_dir(&app_data_dump_dir).map_err(|e| e.to_string())? {
            let entry = entry.map_err(|e| e.to_string())?;
            if entry.path().is_file() {
                if let Some(name) = entry.file_name().to_str() {
                    files.push(name.to_string());
                }
            }
        }
    }

    // Check ProgramData dumps directory for SQL Server backups
    let program_data = std::env::var("PROGRAMDATA").unwrap_or_else(|_| "C:\\ProgramData".to_string());
    let program_data_dump_dir = PathBuf::from(program_data).join("com.user.dbsynchub").join("dumps");
    
    if program_data_dump_dir.exists() {
        for entry in std::fs::read_dir(&program_data_dump_dir).map_err(|e| e.to_string())? {
            let entry = entry.map_err(|e| e.to_string())?;
            if entry.path().is_file() {
                if let Some(name) = entry.file_name().to_str() {
                    files.push(name.to_string());
                }
            }
        }
    }

    Ok(files)
}

#[tauri::command]
async fn run_dump(app: tauri::AppHandle, mut settings: DbSettings) -> Result<String, String> {
    let path = database::dump_database(&app, settings.clone())
        .await
        .map(|p| p.to_string_lossy().into_owned())
        .map_err(|e| match e {
            DatabaseError::MissingSqlitePath => "SQLite file path is required".to_string(),
            other => other.to_string(),
        })?;

    // Update last dump time
    settings.last_dump_time = Some(
        std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap_or_default()
            .as_secs(),
    );

    // Save updated settings
    if let Err(err) = settings::save_settings(&app, settings) {
        return Err(err.to_string());
    }

    Ok(path)
}

#[tauri::command]
async fn open_dumps_folder(app: tauri::AppHandle) -> Result<(), String> {
    let settings = settings::load_settings(&app).map_err(|e| e.to_string())?;
    let dump_dir = if let Some(ref s) = settings {
        if s.db_type == settings::DbType::Sqlserver {
            if let Some(ref custom) = s.backup_path {
                PathBuf::from(custom)
            } else {
                let program_data = std::env::var("PROGRAMDATA").unwrap_or_else(|_| "C:\\ProgramData".to_string());
                PathBuf::from(program_data).join("com.user.dbsynchub").join("dumps")
            }
        } else {
            app
                .path()
                .resolve("dumps", BaseDirectory::AppData)
                .map_err(|e| e.to_string())?
        }
    } else {
        app
            .path()
            .resolve("dumps", BaseDirectory::AppData)
            .map_err(|e| e.to_string())?
    };

    app.opener().open_path(dump_dir.to_string_lossy(), None::<&str>)
        .map_err(|e| e.to_string())
}
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_sql::Builder::new().build())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_os::init())
        .invoke_handler(tauri::generate_handler![
            load_settings,
            save_settings,
            test_connection,
            run_dump,
            list_dumps,
            open_dumps_folder
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
