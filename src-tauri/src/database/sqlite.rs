use crate::database::{DatabaseError, write_insert};
use serde_json::Value;
use sqlx::sqlite::SqlitePoolOptions;
use sqlx::Row;
use std::{
    fs::File,
    io::Write,
    path::PathBuf,
};

pub async fn test_connection(url: &str) -> Result<(), DatabaseError> {
    let pool = SqlitePoolOptions::new()
        .max_connections(1)
        .connect(url)
        .await?;
    pool.close().await;
    Ok(())
}

pub async fn dump_sqlite(
    url: &str,
    writer: &mut File,
    is_incremental: bool,
    last_time: Option<u64>,
) -> Result<(), DatabaseError> {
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
            write_insert(writer, &table, &crate::settings::DbType::Sqlite, &columns, &obj)?;
        }
        writeln!(writer)?;
    }

    pool.close().await;
    Ok(())
}

pub async fn restore_sqlite(url: &str, file_path: &PathBuf) -> Result<(), DatabaseError> {
    let pool = SqlitePoolOptions::new()
        .max_connections(5)
        .connect(url)
        .await?;

    let sql_content = std::fs::read_to_string(file_path)?;

    // Split by semicolon and execute each statement
    for statement in sql_content.split(';') {
        let trimmed = statement.trim();
        if !trimmed.is_empty() && !trimmed.starts_with("--") {
            sqlx::query(trimmed).execute(&pool).await?;
        }
    }

    pool.close().await;
    Ok(())
}