import { Badge } from "./ui/badge";
import { AlertCircle, CheckCircle, FileText } from "lucide-react";

interface Props {
  status?: string;
  error?: string;
  dumpPath?: string;
}

export default function StatusPanel({ status, error, dumpPath }: Props) {
  if (!status && !error && !dumpPath) return null;

  return (
    <div className="space-y-4">
      {status && (
        <div className="flex items-center gap-2">
          <CheckCircle className="h-4 w-4 text-green-500" />
          <span className="text-sm">{status}</span>
        </div>
      )}
      {error && (
        <div className="flex items-center gap-2">
          <AlertCircle className="h-4 w-4 text-red-500" />
          <span className="text-sm text-red-500">{error}</span>
        </div>
      )}
      {dumpPath && (
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-blue-500" />
          <span className="text-sm">
            Dump saved at <code className="bg-muted px-1 py-0.5 rounded text-xs">{dumpPath}</code>
          </span>
        </div>
      )}
    </div>
  );
}
