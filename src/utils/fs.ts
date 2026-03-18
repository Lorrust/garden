import fs from "fs-extra";
import path from "node:path";

export async function ensureDirectory(dirPath: string): Promise<void> {
  await fs.ensureDir(dirPath);
}

export async function readJsonOrDefault<T>(filePath: string, fallback: T): Promise<T> {
  try {
    if (!(await fs.pathExists(filePath))) {
      return fallback;
    }
    return (await fs.readJson(filePath)) as T;
  } catch {
    return fallback;
  }
}

export async function writeJsonPretty(filePath: string, value: unknown): Promise<void> {
  await fs.ensureDir(path.dirname(filePath));
  await fs.writeJson(filePath, value, { spaces: 2 });
}

export async function listMarkdownFiles(dirPath: string): Promise<string[]> {
  if (!(await fs.pathExists(dirPath))) {
    return [];
  }
  const files = await fs.readdir(dirPath);
  return files.filter((fileName) => fileName.endsWith(".md")).sort();
}
