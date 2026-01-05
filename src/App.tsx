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
import { AppSidebar } from "./components/app-sidebar";
import { SiteHeader } from "./components/site-header";
import { SidebarProvider } from "./components/ui/sidebar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./components/ui/card";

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
    <SidebarProvider>
      <AppSidebar />
      <main className="flex flex-1 flex-col">
        <SiteHeader />
        <div className="flex flex-1 flex-col gap-4 p-4 lg:gap-6 lg:p-6">
          <div className="flex items-center">
            <h1 className="text-lg font-semibold md:text-2xl">DBSync Hub</h1>
          </div>
          <div className="grid gap-4 md:gap-8 lg:grid-cols-2 xl:grid-cols-3">
            <Card className="xl:col-span-2">
              <CardHeader>
                <CardTitle>Database Settings</CardTitle>
                <CardDescription>
                  Configure your database connection details.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <DatabaseForm settings={settings} onChange={handleSettingsChange} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Actions</CardTitle>
                <CardDescription>
                  Save settings, test connection, or create dump.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ActionBar
                  busyAction={busy}
                  onSave={handleSave}
                  onTest={handleTest}
                  onDump={handleDump}
                />
              </CardContent>
            </Card>
          </div>
          <Card>
            <CardHeader>
              <CardTitle>Status</CardTitle>
              <CardDescription>
                Current status and any errors.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <StatusPanel status={status} error={error} dumpPath={dumpPath} />
            </CardContent>
          </Card>
        </div>
      </main>
      <Toaster />
    </SidebarProvider>
  );
}

export default App;
