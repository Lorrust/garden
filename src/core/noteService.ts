import path from "node:path";
import fs from "fs-extra";
import type { IndexEntry, ParsedNote } from "../types/note.js";
import { generateNoteId, generateTodayId } from "../utils/id.js";
import {
  ensureGardenStorage,
  getNotesDir,
  readIndex,
  upsertIndexEntry,
  writeIndex
} from "./indexService.js";
import { buildNoteMarkdown, normalizeTags, parseNoteMarkdown } from "./parser.js";
import { listMarkdownFiles } from "../utils/fs.js";

function nowIso(): string {
  return new Date().toISOString();
}

function notePathFromId(id: string, rootOverride?: string): string {
  return path.join(getNotesDir(rootOverride), `${id}.md`);
}

function toIndexEntry(note: ParsedNote, existingLastAccessedAt?: string): IndexEntry {
  return {
    id: note.frontmatter.id,
    title: note.frontmatter.title,
    tags: note.frontmatter.tags,
    links: note.links,
    filePath: note.filePath,
    createdAt: note.frontmatter.createdAt,
    updatedAt: note.frontmatter.updatedAt,
    ...(existingLastAccessedAt ? { lastAccessedAt: existingLastAccessedAt } : {})
  };
}

export async function createNote(params: {
  title: string;
  tags?: string[];
  rootOverride?: string;
}): Promise<{ id: string; filePath: string }> {
  await ensureGardenStorage(params.rootOverride);

  const id = generateNoteId(params.title);
  const filePath = notePathFromId(id, params.rootOverride);
  const now = nowIso();
  const tags = normalizeTags(params.tags ?? []);

  const markdown = buildNoteMarkdown(
    {
      id,
      title: params.title,
      tags,
      createdAt: now,
      updatedAt: now
    },
    ""
  );

  await fs.writeFile(filePath, markdown, "utf-8");
  const parsed = parseNoteMarkdown(markdown, filePath);
  await upsertIndexEntry(toIndexEntry(parsed), params.rootOverride);

  return { id, filePath };
}

export async function getOrCreateTodayNote(params: {
  rootOverride?: string;
}): Promise<{ id: string; filePath: string; created: boolean }> {
  await ensureGardenStorage(params.rootOverride);

  const id = generateTodayId();
  const filePath = notePathFromId(id, params.rootOverride);

  if (await fs.pathExists(filePath)) {
    const parsed = await readNoteById(id, params.rootOverride);
    const normalizedTags = normalizeTags([...parsed.frontmatter.tags, "daily"]);
    if (JSON.stringify(parsed.frontmatter.tags) !== JSON.stringify(normalizedTags)) {
      const now = nowIso();
      const markdown = buildNoteMarkdown(
        {
          ...parsed.frontmatter,
          tags: normalizedTags,
          updatedAt: now
        },
        parsed.content
      );
      await fs.writeFile(filePath, markdown, "utf-8");
      await syncFileToIndex(filePath, params.rootOverride);
    }
    return { id, filePath, created: false };
  }

  const now = nowIso();
  const markdown = buildNoteMarkdown(
    {
      id,
      title: `Daily Note ${id.slice(0, 10)}`,
      tags: ["daily"],
      createdAt: now,
      updatedAt: now
    },
    ""
  );

  await fs.writeFile(filePath, markdown, "utf-8");
  await syncFileToIndex(filePath, params.rootOverride);
  return { id, filePath, created: true };
}

export async function readNoteById(id: string, rootOverride?: string): Promise<ParsedNote> {
  await ensureGardenStorage(rootOverride);
  const filePath = notePathFromId(id, rootOverride);
  const markdown = await fs.readFile(filePath, "utf-8");
  const parsed = parseNoteMarkdown(markdown, filePath);

  const index = await readIndex(rootOverride);
  const entry = toIndexEntry(parsed, nowIso());
  index.entries[id] = entry;
  await writeIndex(index, rootOverride);

  return parsed;
}

export async function syncFileToIndex(filePath: string, rootOverride?: string): Promise<void> {
  const markdown = await fs.readFile(filePath, "utf-8");
  const parsed = parseNoteMarkdown(markdown, filePath);
  const index = await readIndex(rootOverride);
  const existing = index.entries[parsed.frontmatter.id];
  const entry = toIndexEntry(parsed, existing?.lastAccessedAt);
  index.entries[entry.id] = entry;
  await writeIndex(index, rootOverride);
}

export async function getAllNotes(rootOverride?: string): Promise<ParsedNote[]> {
  await ensureGardenStorage(rootOverride);
  const noteDir = getNotesDir(rootOverride);
  const files = await listMarkdownFiles(noteDir);
  const notes: ParsedNote[] = [];

  for (const fileName of files) {
    const filePath = path.join(noteDir, fileName);
    try {
      const markdown = await fs.readFile(filePath, "utf-8");
      const parsed = parseNoteMarkdown(markdown, filePath);
      notes.push(parsed);
      await syncFileToIndex(filePath, rootOverride);
    } catch {
      continue;
    }
  }

  return notes;
}
