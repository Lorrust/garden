import matter from "gray-matter";
import type { ParsedNote, NoteFrontmatter } from "../types/note.js";

const linkRegex = /\[\[(.*?)\]\]/g;
const tagRegex = /(^|\s)#([A-Za-z0-9_-]+)/g;

function uniqueSorted(values: string[]): string[] {
  return [...new Set(values.map((value) => value.trim()).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b)
  );
}

export function normalizeTags(tags: string[]): string[] {
  return uniqueSorted(tags.map((tag) => tag.toLowerCase()));
}

export function extractLinks(content: string): string[] {
  const matches = [...content.matchAll(linkRegex)].map((match) => match[1] ?? "");
  return uniqueSorted(matches);
}

export function extractBodyTags(content: string): string[] {
  const matches = [...content.matchAll(tagRegex)].map((match) => match[2] ?? "");
  return normalizeTags(matches);
}

export function parseNoteMarkdown(markdown: string, filePath: string): ParsedNote {
  const parsed = matter(markdown);
  const data = parsed.data as Partial<NoteFrontmatter>;

  if (!data.id || !data.title || !data.createdAt || !data.updatedAt) {
    throw new Error(`Invalid frontmatter in ${filePath}`);
  }

  const frontmatter: NoteFrontmatter = {
    id: data.id,
    title: data.title,
    tags: normalizeTags(Array.isArray(data.tags) ? data.tags.map(String) : []),
    createdAt: data.createdAt,
    updatedAt: data.updatedAt
  };

  const content = parsed.content.trim();
  const links = extractLinks(content);
  const bodyTags = extractBodyTags(content);

  return {
    frontmatter,
    content,
    links,
    bodyTags,
    filePath
  };
}

export function buildNoteMarkdown(frontmatter: NoteFrontmatter, content: string): string {
  const normalizedFrontmatter: NoteFrontmatter = {
    ...frontmatter,
    tags: normalizeTags(frontmatter.tags)
  };

  return matter.stringify(`${content.trim()}\n`, normalizedFrontmatter).trimEnd() + "\n";
}
