use crate::settings::{DbSettings, DbType};
use serde_json::Value;
use sqlx::{mysql::MySqlPoolOptions, postgres::PgPoolOptions, sqlite::SqlitePoolOptions, Row};
use std::{
    fs::{self, File},
    io::Write,
    path::PathBuf,
    time::{SystemTime, UNIX_EPOCH},
};
use tauri::{path::BaseDirectory, Manager};
use thiserror::Error;

#[derive(Debug, Error)]
pub enum DatabaseError {
    #[error("invalid sqlite path")] 
    MissingSqlitePath,
    #[error("missing database name")] 
    Settings(#[from] crate::settings::SettingsError),
    #[error("io error: {0}")]
    Io(#[from] std::io::Error),
    #[error("sql error: {0}")]
    Sqlx(#[from] sqlx::Error),
    #[error("path error: {0}")]
    Path(#[from] tauri::Error),
}

fn connection_url(settings: &DbSettings) -> Result<String, DatabaseError> {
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
                return Err(DatabaseError::MissingSqlitePath);
            }
            Ok(format!("sqlite:{}", settings.database))
        }
    }
}

pub async fn test_connection(settings: &DbSettings) -> Result<(), DatabaseError> {
    let url = connection_url(settings)?;
    match settings.db_type {
        DbType::Mysql => {
            let pool = MySqlPoolOptions::new()
                .max_connections(1)
                .connect(&url)
                .await?;
            pool.close().await;
        }
        DbType::Postgres => {
            let pool = PgPoolOptions::new()
                .max_connections(1)
                .connect(&url)
                .await?;
            pool.close().await;
        }
        DbType::Sqlite => {
            let pool = SqlitePoolOptions::new()
                .max_connections(1)
                .connect(&url)
                .await?;
            pool.close().await;
        }
    }
    Ok(())
}

pub async fn dump_database(
    app: &tauri::AppHandle,
    settings: DbSettings,
) -> Result<PathBuf, DatabaseError> {
    let url = connection_url(&settings)?;
    let dump_dir = app
        .path()
        .resolve("dumps", BaseDirectory::AppData)?;
    fs::create_dir_all(&dump_dir)?;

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
    let suffix = if is_incremental { "_incremental" } else { "" };
    let file_path = dump_dir.join(format!("{safe_name}_{ts}{suffix}.sql"));
    let mut file = File::create(&file_path)?;

    match settings.db_type {
        DbType::Mysql => dump_mysql(&url, &mut file, is_incremental, settings.last_dump_time).await?,
        DbType::Postgres => dump_postgres(&url, &mut file, is_incremental, settings.last_dump_time).await?,
        DbType::Sqlite => dump_sqlite(&url, &mut file, is_incremental, settings.last_dump_time).await?,
    }

    Ok(file_path)
}

fn sql_literal(value: &Value) -> String {
    match value {
        Value::Null => "NULL".into(),
        Value::Bool(b) => {
            if *b {
                "TRUE".into()
            } else {
                "FALSE".into()
            }
        }
        Value::Number(n) => n.to_string(),
        Value::String(s) => format!("'{}'", s.replace("'", "''")),
        Value::Array(_) | Value::Object(_) => format!("'{}'", value.to_string().replace("'", "''")),
    }
}

fn wrap_identifier(name: &str, db_type: &DbType) -> String {
    match db_type {
        DbType::Mysql => format!("`{}`", name.replace('`', "``")),
        DbType::Postgres | DbType::Sqlite => format!("\"{}\"", name.replace('"', "\"\"")),
    }
}

fn write_insert(
    writer: &mut File,
    table: &str,
    db_type: &DbType,
    columns: &[String],
    row_obj: &Value,
) -> std::io::Result<()> {
    if let Value::Object(map) = row_obj {
        let column_list = columns
            .iter()
            .map(|c| wrap_identifier(c, db_type))
            .collect::<Vec<_>>()
            .join(", ");

        let values = columns
            .iter()
            .map(|col| map.get(col).map(sql_literal).unwrap_or_else(|| "NULL".into()))
            .collect::<Vec<_>>()
            .join(", ");

        writeln!(
            writer,
            "INSERT INTO {table_name} ({cols}) VALUES ({vals});",
            table_name = wrap_identifier(table, db_type),
            cols = column_list,
            vals = values
        )?;
    }
    Ok(())
}

async fn dump_mysql(url: &str, writer: &mut File, is_incremental: bool, last_time: Option<u64>) -> Result<(), DatabaseError> {
    use sqlx::mysql::MySqlRow;

    let pool = MySqlPoolOptions::new()
        .max_connections(5)
        .connect(url)
        .await?;

    let tables: Vec<String> = sqlx::query_scalar("SHOW TABLES")
        .fetch_all(&pool)
        .await?;

    for table in tables {
        // Dump schema only for full dump
        if !is_incremental {
            let ddl_row: MySqlRow = sqlx::query(&format!("SHOW CREATE TABLE `{}`", table))
                .fetch_one(&pool)
                .await?;
            let create_stmt: String = ddl_row.try_get(1)?;
            writeln!(writer, "{create_stmt};\n")?;
        }

        let columns: Vec<String> = sqlx::query_scalar(
            "SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? ORDER BY ORDINAL_POSITION",
        )
        .bind(&table)
        .fetch_all(&pool)
        .await?;

        if columns.is_empty() {
            continue;
        }

        // Check if updated_at column exists for incremental
        let has_updated_at = if is_incremental {
            sqlx::query_scalar::<_, bool>(
                "SELECT EXISTS(SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = 'updated_at')",
            )
            .bind(&table)
            .fetch_one(&pool)
            .await?
        } else {
            false
        };

        let json_expr = columns
            .iter()
            .map(|c| format!("'{}', `{}`", c, c))
            .collect::<Vec<_>>()
            .join(", ");
        let data_query = if is_incremental && has_updated_at && last_time.is_some() {
            format!(
                "SELECT JSON_OBJECT({json_expr}) AS row_json FROM `{table}` WHERE updated_at > {}",
                last_time.unwrap()
            )
        } else {
            format!(
                "SELECT JSON_OBJECT({json_expr}) AS row_json FROM `{table}`",
            )
        };

        let rows = sqlx::query(&data_query).fetch_all(&pool).await?;
        for row in rows {
            let obj: Value = row.try_get("row_json")?;
            write_insert(writer, &table, &DbType::Mysql, &columns, &obj)?;
        }
        writeln!(writer)?;
    }

    pool.close().await;
    Ok(())
}

async fn dump_postgres(url: &str, writer: &mut File, is_incremental: bool, last_time: Option<u64>) -> Result<(), DatabaseError> {
    use sqlx::postgres::PgRow;

    let pool = PgPoolOptions::new()
        .max_connections(5)
        .connect(url)
        .await?;

    let tables: Vec<String> = sqlx::query_scalar(
        "SELECT tablename FROM pg_catalog.pg_tables WHERE schemaname = 'public' ORDER BY tablename",
    )
    .fetch_all(&pool)
    .await?;

    for table in tables {
        // Dump schema only for full dump
        if !is_incremental {
            if let Some(ddl_row) = sqlx::query(
                "SELECT format('CREATE TABLE %I (%s);', table_name, string_agg(format('%I %s', column_name, data_type || coalesce('(' || character_maximum_length::text || ')', '')), ', ' ORDER BY ordinal_position)) AS ddl FROM information_schema.columns WHERE table_schema = 'public' AND table_name = $1 GROUP BY table_name",
            )
            .bind(&table)
            .fetch_optional(&pool)
            .await?
            {
                if let Ok(create_stmt) = ddl_row.try_get::<String, _>("ddl") {
                    writeln!(writer, "{create_stmt}\n")?;
                }
            }
        }

        let columns: Vec<String> = sqlx::query_scalar(
            "SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = $1 ORDER BY ordinal_position",
        )
        .bind(&table)
        .fetch_all(&pool)
        .await?;

        if columns.is_empty() {
            continue;
        }

        // Check if updated_at column exists for incremental
        let has_updated_at = if is_incremental {
            sqlx::query_scalar::<_, bool>(
                "SELECT EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = $1 AND column_name = 'updated_at')",
            )
            .bind(&table)
            .fetch_one(&pool)
            .await?
        } else {
            false
        };

        let json_expr = columns
            .iter()
            .map(|c| format!("'{}', \"{}\"", c, c))
            .collect::<Vec<_>>()
            .join(", ");
        let data_query = if is_incremental && has_updated_at && last_time.is_some() {
            format!(
                "SELECT json_build_object({json_expr}) AS row_json FROM \"{table}\" WHERE updated_at > {}",
                last_time.unwrap()
            )
        } else {
            format!(
                "SELECT json_build_object({json_expr}) AS row_json FROM \"{table}\"",
            )
        };

        let rows: Vec<PgRow> = sqlx::query(&data_query).fetch_all(&pool).await?;
        for row in rows {
            let obj: Value = row.try_get("row_json")?;
            write_insert(writer, &table, &DbType::Postgres, &columns, &obj)?;
        }
        writeln!(writer)?;
    }

    pool.close().await;
    Ok(())
}

async fn dump_sqlite(url: &str, writer: &mut File, is_incremental: bool, last_time: Option<u64>) -> Result<(), DatabaseError> {
    use sqlx::sqlite::SqliteRow;

    let pool = SqlitePoolOptions::new()
        .max_connections(5)
        .connect(url)
        .await?;

    let tables: Vec<String> = sqlx::query_scalar(
        "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
    )
    .fetch_all(&pool)
    .await?;

    for table in tables {
        // Dump schema only for full dump
        if !is_incremental {
            if let Some(ddl_row) = sqlx::query(
                "SELECT sql FROM sqlite_master WHERE type='table' AND name = ?",
            )
            .bind(&table)
            .fetch_optional(&pool)
            .await?
            {
                if let Ok(create_stmt) = ddl_row.try_get::<String, _>("sql") {
                    writeln!(writer, "{create_stmt};\n")?;
                }
            }
        }

        let columns_rows: Vec<SqliteRow> = sqlx::query(&format!(
            "SELECT name FROM pragma_table_info('{table}') ORDER BY cid",
        ))
        .fetch_all(&pool)
        .await?;

        let columns: Vec<String> = columns_rows
            .into_iter()
            .filter_map(|row| row.try_get::<String, _>("name").ok())
            .collect();

        if columns.is_empty() {
            continue;
        }

        // Check if updated_at column exists for incremental
        let has_updated_at = if is_incremental {
            columns.contains(&"updated_at".to_string())
        } else {
            false
        };

        let json_expr = columns
            .iter()
            .map(|c| format!("'{}', \"{}\"", c, c))
            .collect::<Vec<_>>()
            .join(", ");
        let data_query = if is_incremental && has_updated_at && last_time.is_some() {
            format!(
                "SELECT json_object({json_expr}) AS row_json FROM \"{table}\" WHERE updated_at > {}",
                last_time.unwrap()
            )
        } else {
            format!(
                "SELECT json_object({json_expr}) AS row_json FROM \"{table}\"",
            )
        };

        let rows: Vec<SqliteRow> = sqlx::query(&data_query).fetch_all(&pool).await?;
        for row in rows {
            let obj: Value = row.try_get("row_json")?;
            write_insert(writer, &table, &DbType::Sqlite, &columns, &obj)?;
        }
        writeln!(writer)?;
    }

    pool.close().await;
    Ok(())
}
