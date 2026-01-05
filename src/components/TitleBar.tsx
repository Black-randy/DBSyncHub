import { getCurrentWindow } from "@tauri-apps/api/window";
import { Minus, Square, X } from "lucide-react";
import { Button } from "./ui/button";

export function TitleBar() {
  const appWindow = getCurrentWindow();

  const handleMinimize = () => appWindow.minimize();
  const handleMaximize = () => appWindow.toggleMaximize();
  const handleClose = () => appWindow.close();

  return (
    <div
      data-tauri-drag-region
      className="fixed inset-x-0 top-0 z-50 h-10 bg-background/95 backdrop-blur border-b flex items-center justify-between px-3 select-none"
    >
      <div className="flex items-center">
        <span className="text-sm font-medium">DBSyncHub v0.1.0</span>
      </div>
      <div className="flex items-center space-x-1" data-tauri-drag-region="false">
        <Button
          variant="ghost"
          size="sm"
          onClick={handleMinimize}
          data-tauri-drag-region="false"
          className="h-6 w-6 p-0 hover:bg-green-300"
        >
          <Minus className="h-3 w-3" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleMaximize}
          data-tauri-drag-region="false"
          className="h-6 w-6 p-0 hover:bg-orange-300"
        >
          <Square className="h-3 w-3" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleClose}
          data-tauri-drag-region="false"
          className="h-6 w-6 p-0 hover:bg-destructive hover:text-destructive-foreground"
        >
          <X className="h-3 w-3" />
        </Button>
      </div>
    </div>
  );
}