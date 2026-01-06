use crate::settings::{DbSettings, DbType};
use std::{
    fs,
    path::PathBuf,
    time::{SystemTime, UNIX_EPOCH},
};
use tauri::Manager;

use super::mysql;
use super::postgres;
use super::sqlite;
use super::sqlserver;

fn connection_url(settings: &DbSettings) -> Result<String, super::DatabaseError> {
    match settings.db_type {
        DbType::Mysql => {
            let port = settings
                .port
                .or_else(|| DbType::Mysql.default_port())
                .unwrap_or(3306);
            Ok(format!(
                "mysql://{user}:{pass}@{host}:{port}/{db}",
                user = urlencoding::encode(&settings.username),
                pass = urlencoding::encode(&settings.password),
                host = settings.host,
                port = port,
                db = settings.database
            ))

        }
        DbType::Postgres => {
            let port = settings
                .port
                .or_else(|| DbType::Postgres.default_port())
                .unwrap_or(5432);
            Ok(format!(
                "postgres://{user}:{pass}@{host}:{port}/{db}",
                user = urlencoding::encode(&settings.username),
                pass = urlencoding::encode(&settings.password),
                host = settings.host,
                port = port,
                db = settings.database
            ))
        }
        DbType::Sqlite => {
            if settings.database.trim().is_empty() {
                return Err(super::DatabaseError::MissingSqlitePath);
            }
            Ok(format!("sqlite:{}", settings.database))
        }
        DbType::Sqlserver => {
            // Not used for URL, handled separately
            Ok("sqlserver".to_string())
        }
    }
}

pub async fn test_connection(settings: &DbSettings) -> Result<(), super::DatabaseError> {
    let url = connection_url(settings)?;
    match settings.db_type {
        DbType::Mysql => {
            mysql::test_connection(&url).await?;
        }
        DbType::Postgres => {
            postgres::test_connection(&url).await?;
        }
        DbType::Sqlite => {
            sqlite::test_connection(&url).await?;
        }
        DbType::Sqlserver => {
            sqlserver::test_connection(settings).await?;
        }
    }
    Ok(())
}

pub async fn dump_database(
    app: &tauri::AppHandle,
    settings: DbSettings,
) -> Result<PathBuf, super::DatabaseError> {
    let url = connection_url(&settings)?;
    let dump_dir = if settings.db_type == DbType::Sqlserver {
        if let Some(ref custom) = settings.backup_path {
            PathBuf::from(custom)
        } else {
            let program_data = std::env::var("PROGRAMDATA").unwrap_or_else(|_| "C:\\ProgramData".to_string());
            PathBuf::from(program_data).join("com.user.dbsynchub").join("dumps")
        }
    } else {
        app
            .path()
            .resolve("dumps", tauri::path::BaseDirectory::AppData)?
    };

    if settings.db_type != DbType::Sqlserver {
        fs::create_dir_all(&dump_dir)?;
    }

    let ts = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs();
    let safe_name = if settings.database.is_empty() {
        "database".to_string()
    } else {
        settings.database.replace(' ', "_")
    };
    let is_incremental = settings.last_dump_time.is_some();
    let suffix = if is_incremental { "_diff" } else { "_full" };
    let ext = match settings.db_type {
        DbType::Sqlserver => "bak",
        _ => "sql",
    };
    let file_path = dump_dir.join(format!("{safe_name}_{ts}{suffix}.{ext}"));

    match settings.db_type {
        DbType::Mysql => {
            let mut file = fs::File::create(&file_path)?;
            mysql::dump_mysql(&url, &mut file, is_incremental, settings.last_dump_time).await?;
        }
        DbType::Postgres => {
            let mut file = fs::File::create(&file_path)?;
            postgres::dump_postgres(&url, &mut file, is_incremental, settings.last_dump_time).await?;
        }
        DbType::Sqlite => {
            let mut file = fs::File::create(&file_path)?;
            sqlite::dump_sqlite(&url, &mut file, is_incremental, settings.last_dump_time).await?;
        }
        DbType::Sqlserver => {
            sqlserver::dump_sqlserver(&settings, &file_path, is_incremental).await?;
        }
    }

    Ok(file_path)
}

pub async fn restore_database(
    settings: &DbSettings,
    file_path: &PathBuf,
) -> Result<(), super::DatabaseError> {
    let url = connection_url(settings)?;
    match settings.db_type {
        DbType::Mysql => {
            mysql::restore_mysql(&url, file_path).await?;
        }
        DbType::Postgres => {
            postgres::restore_postgres(&url, file_path).await?;
        }
        DbType::Sqlite => {
            sqlite::restore_sqlite(&url, file_path).await?;
        }
        DbType::Sqlserver => {
            sqlserver::restore_sqlserver(settings, file_path).await?;
        }
    }
    Ok(())
}