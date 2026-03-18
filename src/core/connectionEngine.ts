import type { ParsedNote } from "../types/note.js";

const stopWords = new Set([
  "a",
  "an",
  "and",
  "are",
  "as",
  "at",
  "be",
  "by",
  "for",
  "from",
  "in",
  "is",
  "it",
  "of",
  "on",
  "or",
  "that",
  "the",
  "to",
  "with"
]);

export type Connection = {
  note: ParsedNote;
  score: number;
  explicitLinks: number;
  sharedTags: number;
  sharedWords: number;
};

function tokenize(content: string): Set<string> {
  const tokens = content
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 2 && !stopWords.has(word));

  return new Set(tokens);
}

function intersectionCount(first: Set<string>, second: Set<string>): number {
  let count = 0;
  for (const item of first) {
    if (second.has(item)) {
      count += 1;
    }
  }
  return count;
}

export function scoreConnections(source: ParsedNote, notes: ParsedNote[]): Connection[] {
  const sourceTokens = tokenize(source.content);
  const sourceTags = new Set(source.frontmatter.tags);
  const sourceLinks = new Set(source.links.map((value) => value.toLowerCase()));

  return notes
    .filter((candidate) => candidate.frontmatter.id !== source.frontmatter.id)
    .map((candidate) => {
      const explicitLinks = sourceLinks.has(candidate.frontmatter.id.toLowerCase())
        ? 1
        : sourceLinks.has(candidate.frontmatter.title.toLowerCase())
          ? 1
          : 0;

      const sharedTags = intersectionCount(sourceTags, new Set(candidate.frontmatter.tags));
      const sharedWords = intersectionCount(sourceTokens, tokenize(candidate.content));
      const score = explicitLinks * 5 + sharedTags * 3 + sharedWords;

      return {
        note: candidate,
        score,
        explicitLinks,
        sharedTags,
        sharedWords
      } satisfies Connection;
    })
    .filter((connection) => connection.score > 0)
    .sort((left, right) => right.score - left.score);
}
