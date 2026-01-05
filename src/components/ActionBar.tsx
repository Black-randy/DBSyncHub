import { Button } from "./ui/button";

interface Props {
  busyAction?: string;
  onSave: () => void;
  onTest: () => void;
  onDump: () => void;
}

export default function ActionBar({ busyAction, onSave, onTest, onDump }: Props) {
  const disabled = Boolean(busyAction);
  const dumping = busyAction?.toLowerCase().includes("dump");

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={onSave} disabled={disabled}>
          Save settings
        </Button>
        <Button onClick={onTest} disabled={disabled}>
          Test connection
        </Button>
        <Button onClick={onDump} disabled={disabled}>
          {dumping ? "Dumping..." : "Dump database"}
        </Button>
      </div>

      {busyAction && <p className="text-sm text-muted-foreground">{busyAction}</p>}
    </div>
  );
}
