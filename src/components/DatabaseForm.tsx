import { ChangeEvent } from "react";
import { DbSettings, DbType } from "../types";
import { Label } from "./ui/label";
import { Input } from "./ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";

interface Props {
  settings: DbSettings;
  onChange: (next: DbSettings) => void;
}

const dbDefaults: Record<DbType, number | null> = {
  mysql: 3306,
  postgres: 5432,
  sqlite: null,
  sqlserver: 1433,
};

export default function DatabaseForm({ settings, onChange }: Props) {
  const handleTypeChange = (event: ChangeEvent<HTMLSelectElement>) => {
    const dbType = event.target.value as DbType;
    const nextPort = dbDefaults[dbType];
    onChange({ ...settings, dbType, port: nextPort });
  };

  const handleInput = (
    event: ChangeEvent<HTMLInputElement>,
    key: keyof DbSettings,
  ) => {
    const value = event.target.value;
    if (key === "port") {
      const parsed = value ? Number.parseInt(value, 10) : null;
      onChange({ ...settings, port: Number.isNaN(parsed) ? null : parsed });
      return;
    }

    onChange({ ...settings, [key]: value } as DbSettings);
  };

  const showNetworkFields = settings.dbType !== "sqlite";

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="dbType">Engine</Label>
          <Select value={settings.dbType} onValueChange={(value) => handleTypeChange({ target: { value } } as any)}>
            <SelectTrigger>
              <SelectValue placeholder="Select database type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="mysql">MySQL</SelectItem>
              <SelectItem value="postgres">PostgreSQL</SelectItem>
              <SelectItem value="sqlite">SQLite</SelectItem>
              <SelectItem value="sqlserver">SQL Server</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {showNetworkFields && (
          <div className="space-y-2">
            <Label htmlFor="host">Host / IP</Label>
            <Input
              id="host"
              type="text"
              value={settings.host}
              onChange={(e) => handleInput(e, "host")}
              placeholder="127.0.0.1"
            />
          </div>
        )}

        {showNetworkFields && (
          <div className="space-y-2">
            <Label htmlFor="port">Port</Label>
            <Input
              id="port"
              type="number"
              min={0}
              value={settings.port ?? ""}
              onChange={(e) => handleInput(e, "port")}
              placeholder={dbDefaults[settings.dbType]?.toString() ?? undefined}
            />
          </div>
        )}

        <div className="space-y-2">
          <Label htmlFor="database">
            {settings.dbType === "sqlite" ? "SQLite file path" : "Database name"}
          </Label>
          <Input
            id="database"
            type="text"
            value={settings.database}
            onChange={(e) => handleInput(e, "database")}
            placeholder={settings.dbType === "sqlite" ? "C:/data/example.db" : "app_db"}
          />
        </div>

        {/* {settings.dbType === "sqlserver" && (
          <div className="space-y-2">
            <Label htmlFor="backupPath">Backup folder (server-side)</Label>
            <Input
              id="backupPath"
              type="text"
              value={settings.backupPath ?? ""}
              onChange={(e) => onChange({ ...settings, backupPath: e.target.value })}
              placeholder="C:/Program Files/Microsoft SQL Server/MSSQL16.MSSQLSERVER/MSSQL/Backup"
            />
          </div>
        )} */}

        {showNetworkFields && (
          <div className="space-y-2">
            <Label htmlFor="username">Username</Label>
            <Input
              id="username"
              type="text"
              value={settings.username}
              onChange={(e) => handleInput(e, "username")}
              placeholder="db_user"
            />
          </div>
        )}

        {showNetworkFields && (
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              value={settings.password}
              onChange={(e) => handleInput(e, "password")}
              placeholder="••••••"
            />
          </div>
        )}
      </div>

      {!showNetworkFields && (
        <p className="text-sm text-muted-foreground">
          SQLite only needs the database file path. Host, port, and credentials are ignored.
        </p>
      )}
    </div>
  );
}
