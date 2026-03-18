import path from "node:path";
import fs from "fs-extra";
import {
  DEFAULT_GARDEN_ROOT,
  NOTES_DIRNAME,
  INDEX_FILE,
  CONFIG_FILE,
  DEFAULT_INTEGRITY_CHECK_INTERVAL_HOURS,
  ENV_INTEGRITY_INTERVAL_HOURS
} from "../utils/constants.js";
import { listMarkdownFiles, readJsonOrDefault, writeJsonPretty } from "../utils/fs.js";
import type {
  GardenConfig,
  GardenIndex,
  IndexEntry,
  RepairResult,
  ResolvedSettings
} from "../types/note.js";
import { parseNoteMarkdown } from "./parser.js";

function nowIso(): string {
  return new Date().toISOString();
}

export function getGardenRoot(rootOverride?: string): string {
  return rootOverride || DEFAULT_GARDEN_ROOT;
}

export function getNotesDir(rootOverride?: string): string {
  return path.join(getGardenRoot(rootOverride), NOTES_DIRNAME);
}

export function getIndexPath(rootOverride?: string): string {
  return path.join(getGardenRoot(rootOverride), INDEX_FILE);
}

export function getConfigPath(rootOverride?: string): string {
  return path.join(getGardenRoot(rootOverride), CONFIG_FILE);
}

export async function ensureGardenStorage(rootOverride?: string): Promise<void> {
  const root = getGardenRoot(rootOverride);
  await fs.ensureDir(root);
  await fs.ensureDir(getNotesDir(rootOverride));

  const indexPath = getIndexPath(rootOverride);
  if (!(await fs.pathExists(indexPath))) {
    await writeJsonPretty(indexPath, { metadata: {}, entries: {} } satisfies GardenIndex);
  }

  const configPath = getConfigPath(rootOverride);
  if (!(await fs.pathExists(configPath))) {
    await writeJsonPretty(configPath, {
      integrityCheckIntervalHours: DEFAULT_INTEGRITY_CHECK_INTERVAL_HOURS
    } satisfies GardenConfig);
  }
}

export async function readConfig(rootOverride?: string): Promise<GardenConfig> {
  return readJsonOrDefault<GardenConfig>(getConfigPath(rootOverride), {
    integrityCheckIntervalHours: DEFAULT_INTEGRITY_CHECK_INTERVAL_HOURS
  });
}

export async function resolveSettings(params: {
  rootOverride?: string;
  cliIntegrityIntervalHours?: number;
}): Promise<ResolvedSettings> {
  const config = await readConfig(params.rootOverride);
  const envRaw = process.env[ENV_INTEGRITY_INTERVAL_HOURS];
  const envValue = envRaw ? Number(envRaw) : undefined;

  const resolved =
    params.cliIntegrityIntervalHours ??
    (Number.isFinite(envValue) ? envValue : undefined) ??
    config.integrityCheckIntervalHours ??
    DEFAULT_INTEGRITY_CHECK_INTERVAL_HOURS;

  return {
    integrityCheckIntervalHours: resolved > 0 ? resolved : DEFAULT_INTEGRITY_CHECK_INTERVAL_HOURS
  };
}

export async function readIndex(rootOverride?: string): Promise<GardenIndex> {
  return readJsonOrDefault<GardenIndex>(getIndexPath(rootOverride), { metadata: {}, entries: {} });
}

export async function writeIndex(index: GardenIndex, rootOverride?: string): Promise<void> {
  await writeJsonPretty(getIndexPath(rootOverride), index);
}

export async function upsertIndexEntry(entry: IndexEntry, rootOverride?: string): Promise<void> {
  const index = await readIndex(rootOverride);
  index.entries[entry.id] = entry;
  await writeIndex(index, rootOverride);
}

export async function removeIndexEntry(id: string, rootOverride?: string): Promise<void> {
  const index = await readIndex(rootOverride);
  delete index.entries[id];
  await writeIndex(index, rootOverride);
}

export async function maybeRunIntegrityCheck(params: {
  rootOverride?: string;
  cliIntegrityIntervalHours?: number;
}): Promise<void> {
  const index = await readIndex(params.rootOverride);
  const settings = await resolveSettings(params);
  const thresholdMs = settings.integrityCheckIntervalHours * 60 * 60 * 1000;
  const lastCheckedAt = index.metadata.lastCheckedAt ? new Date(index.metadata.lastCheckedAt).getTime() : 0;
  const now = Date.now();

  if (now - lastCheckedAt <= thresholdMs) {
    return;
  }

  const noteDir = getNotesDir(params.rootOverride);
  const noteFiles = await listMarkdownFiles(noteDir);
  const idsInFiles = new Set(noteFiles.map((fileName) => fileName.replace(/\.md$/, "")));

  for (const id of Object.keys(index.entries)) {
    if (!idsInFiles.has(id)) {
      delete index.entries[id];
    }
  }

  index.metadata.lastCheckedAt = nowIso();
  await writeIndex(index, params.rootOverride);
}

export async function fullRepair(params: {
  rootOverride?: string;
  apply: boolean;
  verbose: boolean;
}): Promise<RepairResult> {
  const noteDir = getNotesDir(params.rootOverride);
  const noteFiles = await listMarkdownFiles(noteDir);
  const index = await readIndex(params.rootOverride);
  const rebuiltEntries: Record<string, IndexEntry> = {};
  const diagnostics: string[] = [];

  let fixed = 0;
  let scanned = 0;

  for (const fileName of noteFiles) {
    const filePath = path.join(noteDir, fileName);
    const idFromFile = fileName.replace(/\.md$/, "");
    const markdown = await fs.readFile(filePath, "utf-8");

    try {
      const parsed = parseNoteMarkdown(markdown, filePath);
      scanned += 1;
      const existingLastAccessedAt = index.entries[parsed.frontmatter.id]?.lastAccessedAt;

      const expected: IndexEntry = {
        id: parsed.frontmatter.id,
        title: parsed.frontmatter.title,
        tags: parsed.frontmatter.tags,
        links: parsed.links,
        filePath,
        createdAt: parsed.frontmatter.createdAt,
        updatedAt: parsed.frontmatter.updatedAt,
        ...(existingLastAccessedAt ? { lastAccessedAt: existingLastAccessedAt } : {})
      };

      rebuiltEntries[expected.id] = expected;
      if (idFromFile !== expected.id) {
        diagnostics.push(`id mismatch: ${fileName} -> frontmatter id '${expected.id}'`);
      }

      const existing = index.entries[expected.id];
      if (!existing || JSON.stringify(existing) !== JSON.stringify(expected)) {
        fixed += 1;
        if (params.verbose) {
          diagnostics.push(`sync: ${fileName}`);
        }
      }
    } catch (error) {
      diagnostics.push(`parse failed: ${fileName} (${String(error)})`);
    }
  }

  const fileIds = new Set(Object.keys(rebuiltEntries));
  const orphanedIds = Object.keys(index.entries).filter((id) => !fileIds.has(id));
  const missingIds = Object.keys(rebuiltEntries).filter((id) => !index.entries[id]);

  if (params.verbose) {
    for (const id of orphanedIds) {
      diagnostics.push(`orphaned: ${id}`);
    }
    for (const id of missingIds) {
      diagnostics.push(`missing: ${id}`);
    }
  }

  if (params.apply) {
    fixed += orphanedIds.length + missingIds.length;
    await writeIndex(
      {
        metadata: {
          ...index.metadata,
          lastCheckedAt: nowIso()
        },
        entries: rebuiltEntries
      },
      params.rootOverride
    );
  }

  return {
    scanned,
    fixed: params.apply ? fixed : 0,
    orphaned: orphanedIds.length,
    missing: missingIds.length,
    diagnostics
  };
}
