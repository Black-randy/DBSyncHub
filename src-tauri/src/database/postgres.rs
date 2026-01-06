use crate::database::{DatabaseError, write_insert};
use serde_json::Value;
use sqlx::postgres::PgPoolOptions;
use sqlx::Row;
use std::{
    fs::File,
    io::Write,
    path::PathBuf,
};

pub async fn test_connection(url: &str) -> Result<(), DatabaseError> {
    let pool = PgPoolOptions::new()
        .max_connections(1)
        .connect(url)
        .await?;
    pool.close().await;
    Ok(())
}

pub async fn dump_postgres(
    url: &str,
    writer: &mut File,
    is_incremental: bool,
    last_time: Option<u64>,
) -> Result<(), DatabaseError> {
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
            write_insert(writer, &table, &crate::settings::DbType::Postgres, &columns, &obj)?;
        }
        writeln!(writer)?;
    }

    pool.close().await;
    Ok(())
}

pub async fn restore_postgres(url: &str, file_path: &PathBuf) -> Result<(), DatabaseError> {
    let pool = PgPoolOptions::new()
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