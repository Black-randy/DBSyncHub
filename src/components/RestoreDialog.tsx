import { useState } from "react";
import { Button } from "./ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./ui/dialog";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { open as openFileDialog } from "@tauri-apps/plugin-dialog";
import { restoreDatabase } from "../api/commands";
import { DbSettings } from "../types";
import { toast } from "sonner";
import { Upload } from "lucide-react";

interface RestoreDialogProps {
  settings: DbSettings;
  onRestoreComplete?: () => void;
}

export default function RestoreDialog({
  settings,
  onRestoreComplete,
}: RestoreDialogProps) {
  const [open, setOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<string>("");
  const [isRestoring, setIsRestoring] = useState(false);

  const handleFileSelect = async () => {
    try {
      const filePath = await openFileDialog({
        multiple: false,
        directory: false,
        filters: [
          {
            name: "Database files",
            extensions: settings.dbType === "sqlserver" ? ["bak"] : ["sql"],
          },
        ],
      });

      if (filePath) {
        setSelectedFile(filePath);
      }
    } catch (error) {
      console.error("File selection failed:", error);
    }
  };

  const handleRestore = async () => {
    if (!selectedFile) {
      toast.error("Please select a file to restore");
      return;
    }

    setIsRestoring(true);
    const toastId = toast.loading("Restoring database...");

    try {
      await restoreDatabase(settings, selectedFile);
      toast.success("Database restored successfully", { id: toastId });
      setOpen(false);
      setSelectedFile("");
      onRestoreComplete?.();
    } catch (error) {
      toast.error(`Restore failed: ${error}`, { id: toastId });
    } finally {
      setIsRestoring(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Upload className="h-4 w-4 mr-2" />
          Restore Database
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Restore Database</DialogTitle>
          <DialogDescription>
            Select a {settings.dbType === "sqlserver" ? ".bak" : ".sql"} file to
            restore your database. This will replace the current database
            content.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="file" className="text-right">
              File
            </Label>
            <div className="col-span-3 flex gap-2">
              <Input
                id="file"
                value={selectedFile}
                readOnly
                placeholder="Select a file..."
                className="flex-1"
              />
              <Button onClick={handleFileSelect} variant="outline" size="sm">
                Browse
              </Button>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleRestore}
            disabled={!selectedFile || isRestoring}
          >
            {isRestoring ? "Restoring..." : "Restore"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
