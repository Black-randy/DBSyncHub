use crate::database::{DatabaseError, write_insert};
use serde_json::Value;
use sqlx::mysql::MySqlPoolOptions;
use sqlx::Row;
use std::{
    fs::File,
    io::Write,
    path::PathBuf,
};

pub async fn test_connection(url: &str) -> Result<(), DatabaseError> {
    let pool = MySqlPoolOptions::new()
        .max_connections(1)
        .connect(url)
        .await?;
    pool.close().await;
    Ok(())
}

pub async fn dump_mysql(
    url: &str,
    writer: &mut File,
    is_incremental: bool,
    last_time: Option<u64>,
) -> Result<(), DatabaseError> {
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
            write_insert(writer, &table, &crate::settings::DbType::Mysql, &columns, &obj)?;
        }
        writeln!(writer)?;
    }

    pool.close().await;
    Ok(())
}

pub async fn restore_mysql(url: &str, file_path: &PathBuf) -> Result<(), DatabaseError> {
    let pool = MySqlPoolOptions::new()
        .max_connections(5)
        .connect(url)
        .await?;

    let sql_content = std::fs::read_to_string(file_path)?;

    // Split by semicolon and execute each statement
    // Note: This is a simple implementation. For production, consider using a proper SQL parser
    for statement in sql_content.split(';') {
        let trimmed = statement.trim();
        if !trimmed.is_empty() && !trimmed.starts_with("--") {
            sqlx::query(trimmed).execute(&pool).await?;
        }
    }

    pool.close().await;
    Ok(())
}