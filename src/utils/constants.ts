import os from "node:os";
import path from "node:path";

export const APP_NAME = "garden";
export const DEFAULT_GARDEN_ROOT = path.join(os.homedir(), ".garden");
export const NOTES_DIRNAME = "notes";
export const INDEX_FILE = "index.json";
export const CONFIG_FILE = "config.json";
export const DEFAULT_INTEGRITY_CHECK_INTERVAL_HOURS = 24;
export const ENV_INTEGRITY_INTERVAL_HOURS = "GARDEN_INTEGRITY_CHECK_INTERVAL_HOURS";
