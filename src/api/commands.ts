import { invoke } from "@tauri-apps/api/core";
import { DbSettings } from "../types";

export async function loadSavedSettings(): Promise<DbSettings | null> {
  const result = await invoke<DbSettings | null>("load_settings");
  if (!result) return null;

  return {
    ...result,
    port: result.port ?? null,
  };
}

export async function persistSettings(settings: DbSettings): Promise<void> {
  await invoke("save_settings", { settings });
}

export async function checkConnection(settings: DbSettings): Promise<void> {
  await invoke("test_connection", { settings });
}

export async function createDump(settings: DbSettings): Promise<string> {
  const path = await invoke<string>("run_dump", { settings });
  return path;
}

export async function listDumps(): Promise<string[]> {
  const files = await invoke<string[]>("list_dumps");
  return files;
}

export async function restoreDatabase(
  settings: DbSettings,
  filePath: string
): Promise<void> {
  await invoke("run_restore", { settings, filePath });
}

export async function openDumpsFolder(): Promise<void> {
  await invoke("open_dumps_folder");
}
