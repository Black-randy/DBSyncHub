use crate::database::DatabaseError;
use crate::settings::DbSettings;
use std::path::PathBuf;
use tiberius::{Config, Client, EncryptionLevel};
use tokio_util::compat::TokioAsyncReadCompatExt;

pub async fn test_connection(settings: &DbSettings) -> Result<(), DatabaseError> {
    let mut config = Config::new();
    config.host(&settings.host);
    config.port(settings.port.unwrap_or(1433));
    config.database(&settings.database);
    config.authentication(tiberius::AuthMethod::sql_server(&settings.username, &settings.password));
    config.encryption(EncryptionLevel::Required);
    config.trust_cert();
    let addr = format!("{}:{}", settings.host, settings.port.unwrap_or(1433));
    let tcp = tokio::net::TcpStream::connect(addr).await?;
    tcp.set_nodelay(true)?;
    let mut client = Client::connect(config, tcp.compat()).await?;
    client.execute("SELECT 1", &[]).await?;
    client.close().await?;
    Ok(())
}

pub async fn dump_sqlserver(settings: &DbSettings, file_path: &PathBuf, is_incremental: bool) -> Result<(), DatabaseError> {
    let mut config = Config::new();
    config.host(&settings.host);
    config.port(settings.port.unwrap_or(1433));
    config.database(&settings.database);
    config.authentication(tiberius::AuthMethod::sql_server(&settings.username, &settings.password));
    config.encryption(EncryptionLevel::Required);
    config.trust_cert();
    let addr = format!("{}:{}", settings.host, settings.port.unwrap_or(1433));
    let tcp = tokio::net::TcpStream::connect(addr).await?;
    tcp.set_nodelay(true)?;
    let mut client = Client::connect(config, tcp.compat()).await?;

    let backup_query = if is_incremental {
        format!("BACKUP DATABASE [{}] TO DISK = N'{}' WITH DIFFERENTIAL", settings.database, file_path.display())
    } else {
        format!("BACKUP DATABASE [{}] TO DISK = N'{}' WITH FORMAT, INIT", settings.database, file_path.display())
    };

    client.execute(&backup_query, &[]).await?;
    client.close().await?;
    Ok(())
}

pub async fn restore_sqlserver(settings: &DbSettings, file_path: &PathBuf) -> Result<(), DatabaseError> {
    let mut config = Config::new();
    config.host(&settings.host);
    config.port(settings.port.unwrap_or(1433));
    config.database("master"); // Connect to master for restore
    config.authentication(tiberius::AuthMethod::sql_server(&settings.username, &settings.password));
    config.encryption(EncryptionLevel::Required);
    config.trust_cert();
    let addr = format!("{}:{}", settings.host, settings.port.unwrap_or(1433));
    let tcp = tokio::net::TcpStream::connect(addr).await?;
    tcp.set_nodelay(true)?;
    let mut client = Client::connect(config, tcp.compat()).await?;

    let restore_query = format!(
        "RESTORE DATABASE [{}] FROM DISK = N'{}' WITH REPLACE",
        settings.database,
        file_path.display()
    );

    client.execute(&restore_query, &[]).await?;
    client.close().await?;
    Ok(())
}