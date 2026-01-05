import { useEffect, useState } from "react";
import { PageTemplate, PageAction } from "../components/PageTemplate";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import ActionBar from "../components/ActionBar";
import DatabaseForm from "../components/DatabaseForm";
import StatusPanel from "../components/StatusPanel";
import LogsPanel from "../components/LogsPanel";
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
  const [error, setError] = useState<string>("");
  const [dumpPath, setDumpPath] = useState<string>("");
  const [logs, setLogs] = useState<string[]>([]);
  const addLog = (message: string) => {
    const timestamp = new Date().toLocaleString();
    setLogs(prev => [...prev, `DBSync@ ~ [${timestamp}] ${message}`]);
  };
  useEffect(() => {
    addLog("Loading saved settings...");
    loadSavedSettings()
      .then((saved) => {
        if (saved) {
          setSettings(saved);
          addLog("Loaded saved settings.");
        } else {
          addLog("No saved settings yet.");
        }
      })
      .catch((err) => {
        setError(`Failed to load settings: ${err}`);
        addLog(`Failed to load settings: ${err}`);
      });
  }, []);

  const handleSettingsChange = (next: DbSettings) => {
    setSettings(next);
  };

  const handleSave = async () => {
    setError("");
    addLog("Saving settings...");
    const toastId = toast.loading("Saving settings...");
    try {
      await persistSettings(settings);
      addLog("Settings saved to disk.");
      toast.success("Settings saved to disk.", { id: toastId });
    } catch (err) {
      setError(String(err));
      addLog(String(err));
      toast.error(String(err), { id: toastId });
    }
  };

  const handleTest = async () => {
    addLog("Testing connection...");
    const toastId = toast.loading("Testing connection...");
    try {
      await checkConnection(settings);
      addLog("Connection successful.");
      toast.success("Connection successful.", { id: toastId });
    } catch (err) {
      setError(String(err));
      addLog("Connection failed: " + String(err));
      toast.error("Connection failed: " + String(err), { id: toastId });
    }
  };

  const handleDump = async () => {
    setError("");
    addLog("Creating SQL dump...");
    const toastId = toast.loading("Creating SQL dump...");
    try {
      const path = await createDump(settings);
      setDumpPath(path);
      addLog("Dump completed.");
      addLog(`Backup saved to: ${path}`);
      toast.success("Dump completed.", { id: toastId });
    } catch (err) {
      setError(String(err));
      addLog("Dump failed: " + String(err));
      toast.error("Dump failed: " + String(err), { id: toastId });
    }
  };

  const data = [{ language: "bash", filename: "", code: logs.join('\n') }];
  const pageActions: PageAction[] = [
    {
      label: "Save Settings",
      icon: <Save className="h-4 w-4" />,
      variant: "outline",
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
      // description="Configure your database connection and application settings"
      url="/settings"
      actions={pageActions}
      breadcrumbs={[
        { title: "Dashboard", href: "/dashboard" },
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
            {/* <CardDescription>
              Configure your database connection details. These settings will be saved locally and used for all database operations.
            </CardDescription> */}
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
              onTest={handleTest}
              onDump={handleDump}
            />
          </CardContent>
        </Card>

        {/* Status Information */}
        <LogsPanel logs={logs} />
      </div>
    </PageTemplate>
  );
}