import { useEffect, useState } from "react";
import "./App.css";
import ActionBar from "./components/ActionBar";
import DatabaseForm from "./components/DatabaseForm";
import StatusPanel from "./components/StatusPanel";
import {
  checkConnection,
  createDump,
  loadSavedSettings,
  persistSettings,
} from "./api/commands";
import { DbSettings } from "./types";
import { Toaster } from "./components/ui/sonner";
import { toast } from "sonner";

const defaultSettings: DbSettings = {
  dbType: "mysql",
  host: "127.0.0.1",
  port: 3306,
  database: "",
  username: "root",
  password: "",
};

function App() {
  const [settings, setSettings] = useState<DbSettings>(defaultSettings);
  const [status, setStatus] = useState<string>("Loading saved settings...");
  const [error, setError] = useState<string>("");
  const [dumpPath, setDumpPath] = useState<string>("");
  const [busy, setBusy] = useState<string>("");

  useEffect(() => {
    loadSavedSettings()
      .then((saved) => {
        if (saved) {
          setSettings(saved);
          setStatus("Loaded saved settings.");
        } else {
          setStatus("No saved settings yet.");
        }
      })
      .catch((err) => setError(`Failed to load settings: ${err}`));
  }, []);

  const handleSettingsChange = (next: DbSettings) => {
    setSettings(next);
  };

  const handleSave = async () => {
    setBusy("Saving settings...");
    setError("");
    setStatus("Saving settings...");
    try {
      await persistSettings(settings);
      setStatus("Settings saved to disk.");
      toast.success("Settings saved to disk.");
    } catch (err) {
      setError(String(err));
      toast.error(String(err));
    } finally {
      setBusy("");
    }
  };

  const handleTest = async () => {
    setBusy("Testing connection...");
    setError("");
    setStatus("Testing connection...");
    try {
      await checkConnection(settings);
      setStatus("Connection successful.");
      toast.success("Connection successful.");
    } catch (err) {
      setError(String(err));
      setStatus("Connection failed.");
      toast.error("Connection failed: " + String(err));
    } finally {
      setBusy("");
    }
  };

  const handleDump = async () => {
    setBusy("Creating dump...");
    setError("");
    setStatus("Creating SQL dump...");
    try {
      const path = await createDump(settings);
      setDumpPath(path);
      setStatus("Dump completed.");
      toast.success("Dump completed.");
    } catch (err) {
      setError(String(err));
      setStatus("Dump failed.");
      toast.error("Dump failed: " + String(err));
    } finally {
      setBusy("");
    }
  };

  return (
    <main className="app-shell">
      <header className="hero">
        <div>
          <p className="eyebrow">DBSync Hub</p>
          <h1>Persist your database settings and export in one click.</h1>
          <p className="subtle">
            Choose MySQL, PostgreSQL, or SQLite. We save the connection details locally, reload
            them on launch, and generate a SQL dump on demand.
          </p>
        </div>
      </header>

      <div className="grid">
        <DatabaseForm settings={settings} onChange={handleSettingsChange} />
        <ActionBar
          busyAction={busy}
          onSave={handleSave}
          onTest={handleTest}
          onDump={handleDump}
        />
        <StatusPanel status={status} error={error} dumpPath={dumpPath} />
      </div>
      <Toaster />
    </main>
  );
}

export default App;
