import { Button } from "./ui/button";

interface Props {
  onTest: () => void;
  onDump: () => void;
}

export default function ActionBar({ onTest, onDump }: Props) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <Button onClick={onTest}>
          Test connection
        </Button>
        <Button onClick={onDump}>
          Dump database
        </Button>
      </div>
    </div>
  );
}
