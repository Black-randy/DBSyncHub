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
import { Database, Settings, FileText, CheckCircle } from "lucide-react";

const defaultSettings: DbSettings = {
  dbType: "mysql",
  host: "127.0.0.1",
  port: 3306,
  database: "",
  username: "root",
  password: "",
};

export default function Dashboard() {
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
      label: "Refresh",
      icon: <CheckCircle className="h-4 w-4" />,
      variant: "outline",
      onClick: () => window.location.reload(),
    },
  ];

  return (
    <PageTemplate
      title="DB"
      description="Database synchronization hub overview"
      url="/dashboard"
      actions={pageActions}
      noPadding
    >
      <div className="space-y-6 p-6">
        {/* Quick Stats */}
        <div className="grid gap-4 md:grid-cols-4 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Database Type</CardTitle>
              <Database className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold capitalize">{settings.dbType}</div>
              <p className="text-xs text-muted-foreground">
                Current database engine
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Connection Status</CardTitle>
              <CheckCircle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {status.includes("successful") ? "Connected" : "Not Connected"}
              </div>
              <p className="text-xs text-muted-foreground">
                Last connection test
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Dumps Created</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {dumpPath ? "1" : "0"}
              </div>
              <p className="text-xs text-muted-foreground">
                Total dumps generated
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Settings</CardTitle>
              <Settings className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">Configured</div>
              <p className="text-xs text-muted-foreground">
                Database settings loaded
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Database Configuration */}
        <Card>
          <CardHeader>
            <CardTitle>Database Configuration</CardTitle>
            <CardDescription>
              Configure your database connection details and manage settings.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <DatabaseForm settings={settings} onChange={handleSettingsChange} />
          </CardContent>
        </Card>

        {/* Actions */}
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

        {/* Status */}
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
    </PageTemplate>
  );
}