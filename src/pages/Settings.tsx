import { useEffect, useState } from "react";
import { PageTemplate, PageAction } from "../components/PageTemplate";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import ActionBar from "../components/ActionBar";
import DatabaseForm from "../components/DatabaseForm";
import StatusPanel from "../components/StatusPanel";
import {
  checkConnection,
  createDump,
  loadSavedSettings,
  persistSettings,
} from "../api/commands";
import { DbSettings } from "../types";
import { toast } from "sonner";
import { Settings, Save, TestTube, Download } from "lucide-react";

const defaultSettings: DbSettings = {
  dbType: "mysql",
  host: "127.0.0.1",
  port: 3306,
  database: "",
  username: "root",
  password: "",
};

export default function SettingsPage() {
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
    const toastId = toast.loading("Saving settings...");
    try {
      await persistSettings(settings);
      setStatus("Settings saved to disk.");
      toast.success("Settings saved to disk.", { id: toastId });
    } catch (err) {
      setError(String(err));
      toast.error(String(err), { id: toastId });
    } finally {
      setBusy("");
    }
  };

  const handleTest = async () => {
    setBusy("Testing connection...");
    setError("");
    setStatus("Testing connection...");
    const toastId = toast.loading("Testing connection...");
    try {
      await checkConnection(settings);
      setStatus("Connection successful.");
      toast.success("Connection successful.", { id: toastId });
    } catch (err) {
      setError(String(err));
      setStatus("Connection failed.");
      toast.error("Connection failed: " + String(err), { id: toastId });
    } finally {
      setBusy("");
    }
  };

  const handleDump = async () => {
    setBusy("Creating dump...");
    setError("");
    setStatus("Creating SQL dump...");
    const toastId = toast.loading("Creating SQL dump...");
    try {
      const path = await createDump(settings);
      setDumpPath(path);
      setStatus("Dump completed.");
      toast.success("Dump completed.", { id: toastId });
    } catch (err) {
      setError(String(err));
      setStatus("Dump failed.");
      toast.error("Dump failed: " + String(err), { id: toastId });
    } finally {
      setBusy("");
    }
  };

  const pageActions: PageAction[] = [
    {
      label: "Save Settings",
      icon: <Save className="h-4 w-4" />,
      variant: "default",
      onClick: handleSave,
    },
    {
      label: "Test Connection",
      icon: <TestTube className="h-4 w-4" />,
      variant: "outline",
      onClick: handleTest,
    },
    {
      label: "Create Dump",
      icon: <Download className="h-4 w-4" />,
      variant: "outline",
      onClick: handleDump,
    },
  ];

  return (
    <PageTemplate
      title="Settings"
      description="Configure your database connection and application settings"
      url="/settings"
      actions={pageActions}
      breadcrumbs={[
        { title: "Dashboard", href: "#" },
        { title: "Settings" },
      ]}
    >
      <div className="space-y-6">
        {/* Database Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5" />
              Database Configuration
            </CardTitle>
            <CardDescription>
              Configure your database connection details. These settings will be saved locally and used for all database operations.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <DatabaseForm settings={settings} onChange={handleSettingsChange} />
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>
              Common database operations and testing.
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

        {/* Status Information */}
        <Card>
          <CardHeader>
            <CardTitle>Status & Logs</CardTitle>
            <CardDescription>
              Current application status and operation logs.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <StatusPanel status={status} error={error} dumpPath={dumpPath} />
          </CardContent>
        </Card>

        {/* Application Info */}
        <Card>
          <CardHeader>
            <CardTitle>Application Information</CardTitle>
            <CardDescription>
              Details about the DBSyncHub application.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h4 className="font-medium">Version</h4>
                <p className="text-sm text-muted-foreground">1.0.0</p>
              </div>
              <div>
                <h4 className="font-medium">Database Types Supported</h4>
                <p className="text-sm text-muted-foreground">MySQL, PostgreSQL, SQLite</p>
              </div>
              <div>
                <h4 className="font-medium">Platform</h4>
                <p className="text-sm text-muted-foreground">Tauri + React</p>
              </div>
              <div>
                <h4 className="font-medium">Settings Storage</h4>
                <p className="text-sm text-muted-foreground">Local filesystem</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </PageTemplate>
  );
}