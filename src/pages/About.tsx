import { useEffect, useState } from "react";
import { PageTemplate } from "../components/PageTemplate";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Info } from "lucide-react";
import { platform, arch } from "@tauri-apps/plugin-os";

export default function AboutPage() {
  const [osInfo, setOsInfo] = useState({ platform: '', arch: '' });

  useEffect(() => {
    Promise.all([platform(), arch()]).then(([p, a]) => {
      setOsInfo({ platform: p, arch: a });
    }).catch(() => {
      setOsInfo({ platform: 'Unknown', arch: 'Unknown' });
    });
  }, []);

  return (
    <PageTemplate
      title="About"
      description="Details about the DBSyncHub application"
      url="/about"
      breadcrumbs={[
        { title: "Dashboard", href: "/dashboard" },
        { title: "About" },
      ]}
    >
      <div className="space-y-6">
        {/* Application Info */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Info className="h-5 w-5" />
              Application Information
            </CardTitle>
            <CardDescription>
              Details about the DBSyncHub application.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h4 className="font-medium">Version</h4>
                <p className="text-sm text-muted-foreground">0.1.0</p>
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
                <h4 className="font-medium">Operating System</h4>
                <p className="text-sm text-muted-foreground">{osInfo.platform} ({osInfo.arch})</p>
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