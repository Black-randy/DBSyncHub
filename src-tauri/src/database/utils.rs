use serde_json::Value;
use std::{
    fs::File,
    io::Write,
};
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
    #[error("tiberius error: {0}")]
    Tiberius(#[from] tiberius::error::Error),
}

pub fn sql_literal(value: &Value) -> String {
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

pub fn wrap_identifier(name: &str, db_type: &crate::settings::DbType) -> String {
    match db_type {
        crate::settings::DbType::Mysql => format!("`{}`", name.replace('`', "``")),
        crate::settings::DbType::Postgres | crate::settings::DbType::Sqlite => format!("\"{}\"", name.replace('"', "\"\"")),
        crate::settings::DbType::Sqlserver => format!("[{}]", name.replace('[', "[[").replace(']', "]]")),
    }
}

pub fn write_insert(
    writer: &mut File,
    table: &str,
    db_type: &crate::settings::DbType,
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