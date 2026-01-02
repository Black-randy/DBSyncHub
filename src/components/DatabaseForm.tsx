import { ChangeEvent } from "react";
import { DbSettings, DbType } from "../types";

interface Props {
  settings: DbSettings;
  onChange: (next: DbSettings) => void;
}

const dbDefaults: Record<DbType, number | null> = {
  mysql: 3306,
  postgres: 5432,
  sqlite: null,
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
    <section className="panel">
      <header className="panel__header">
        <div>
          <p className="eyebrow">Connection</p>
          <h2>Database Settings</h2>
          <p className="subtle">
            Select the engine, then provide host/IP, database name, credentials, and
            optional port. We will remember these for you next time.
          </p>
        </div>
      </header>

      <div className="form-grid">
        <label className="field">
          <span>Engine</span>
          <select value={settings.dbType} onChange={handleTypeChange}>
            <option value="mysql">MySQL</option>
            <option value="postgres">PostgreSQL</option>
            <option value="sqlite">SQLite</option>
          </select>
        </label>

        {showNetworkFields && (
          <label className="field">
            <span>Host / IP</span>
            <input
              type="text"
              value={settings.host}
              onChange={(e) => handleInput(e, "host")}
              placeholder="127.0.0.1"
            />
          </label>
        )}

        {showNetworkFields && (
          <label className="field">
            <span>Port</span>
            <input
              type="number"
              min={0}
              value={settings.port ?? ""}
              onChange={(e) => handleInput(e, "port")}
              placeholder={dbDefaults[settings.dbType]?.toString() ?? undefined}
            />
          </label>
        )}

        <label className="field">
          <span>{settings.dbType === "sqlite" ? "SQLite file path" : "Database name"}</span>
          <input
            type="text"
            value={settings.database}
            onChange={(e) => handleInput(e, "database")}
            placeholder={settings.dbType === "sqlite" ? "C:/data/example.db" : "app_db"}
          />
        </label>

        {showNetworkFields && (
          <label className="field">
            <span>Username</span>
            <input
              type="text"
              value={settings.username}
              onChange={(e) => handleInput(e, "username")}
              placeholder="db_user"
            />
          </label>
        )}

        {showNetworkFields && (
          <label className="field">
            <span>Password</span>
            <input
              type="password"
              value={settings.password}
              onChange={(e) => handleInput(e, "password")}
              placeholder="••••••"
            />
          </label>
        )}

        {!showNetworkFields && (
          <p className="hint">
            SQLite only needs the database file path. Host, port, and credentials are
            ignored.
          </p>
        )}
      </div>
    </section>
  );
}
