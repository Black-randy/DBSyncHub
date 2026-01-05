// Learn more about Tauri commands at https://tauri.app/develop/calling-rust/
mod database;
mod settings;

use database::DatabaseError;
use settings::DbSettings;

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

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_sql::Builder::new().build())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            load_settings,
            save_settings,
            test_connection,
            run_dump
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
