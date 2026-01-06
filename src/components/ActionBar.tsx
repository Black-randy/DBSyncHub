import { Button } from "./ui/button";
import RestoreDialog from "./RestoreDialog";
import { DbSettings } from "../types";

interface Props {
  settings: DbSettings;
  onTest: () => void;
  onDump: () => void;
}

export default function ActionBar({ settings, onTest, onDump }: Props) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <Button onClick={onTest}>Test connection</Button>
        <Button onClick={onDump}>Dump database</Button>
        <RestoreDialog settings={settings} />
      </div>
    </div>
  );
}
