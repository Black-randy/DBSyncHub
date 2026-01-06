export type DbType = "mysql" | "postgres" | "sqlite" | "sqlserver";

export interface DbSettings {
  dbType: DbType;
  host: string;
  port: number | null;
  database: string;
  username: string;
  password: string;
  backupPath?: string;
  lastDumpTime?: number;
}
