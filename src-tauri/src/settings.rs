use serde::{Deserialize, Serialize};
use std::{fs, path::PathBuf};
use thiserror::Error;
use tauri::{path::BaseDirectory, Manager};

#[derive(Debug, Error)]
pub enum SettingsError {
    #[error("failed to resolve settings path: {0}")]
    Path(#[from] tauri::Error),
    #[error("failed to create settings directory: {0}")]
    Io(#[from] std::io::Error),
    #[error("failed to parse settings: {0}")]
    Serde(#[from] serde_json::Error),
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum DbType {
    Mysql,
    Postgres,
    Sqlite,
    Sqlserver,
}

impl DbType {
    pub fn default_port(&self) -> Option<u16> {
        match self {
            DbType::Mysql => Some(3306),
            DbType::Postgres => Some(5432),
            DbType::Sqlite => None,
            DbType::Sqlserver => Some(1433),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DbSettings {
    pub db_type: DbType,
    pub host: String,
    pub port: Option<u16>,
    pub database: String,
    pub username: String,
    pub password: String,
    pub backup_path: Option<String>,
    pub last_dump_time: Option<u64>,
}

fn settings_file(app: &tauri::AppHandle) -> Result<PathBuf, SettingsError> {
    let resolved = app
        .path()
        .resolve("settings/db_settings.json", BaseDirectory::AppConfig)?;

    if let Some(parent) = resolved.parent() {
        fs::create_dir_all(parent)?;
    }

    Ok(resolved)
}

pub fn load_settings(app: &tauri::AppHandle) -> Result<Option<DbSettings>, SettingsError> {
    let path = settings_file(app)?;
    if !path.exists() {
        return Ok(None);
    }

    let content = fs::read_to_string(path)?;
    let settings: DbSettings = serde_json::from_str(&content)?;
    Ok(Some(settings))
}

pub fn save_settings(app: &tauri::AppHandle, settings: DbSettings) -> Result<(), SettingsError> {
    let path = settings_file(app)?;
    let json = serde_json::to_string_pretty(&settings)?;
    fs::write(path, json)?;
    Ok(())
}
