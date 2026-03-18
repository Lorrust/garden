import type { ParsedNote } from "../types/note.js";
import { scoreConnections } from "./connectionEngine.js";
import type { Connection } from "./connectionEngine.js";

export type SearchResult = {
  note: ParsedNote;
  score: number;
};

export function searchNotes(notes: ParsedNote[], query: string): SearchResult[] {
  const normalized = query.toLowerCase().trim();
  if (!normalized) {
    return [];
  }

  return notes
    .map((note) => {
      let score = 0;
      if (note.frontmatter.title.toLowerCase().includes(normalized)) {
        score += 5;
      }
      if (note.frontmatter.tags.some((tag) => tag.includes(normalized))) {
        score += 3;
      }
      if (note.content.toLowerCase().includes(normalized)) {
        score += 1;
      }
      return { note, score };
    })
    .filter((result) => result.score > 0)
    .sort((left, right) => right.score - left.score);
}

export function getRelatedNotes(source: ParsedNote, notes: ParsedNote[], limit = 5): Connection[] {
  return scoreConnections(source, notes).slice(0, limit);
}

function pickWeighted(connections: Connection[]): Connection | undefined {
  if (connections.length === 0) {
    return undefined;
  }

  const total = connections.reduce((sum, item) => sum + item.score, 0);
  const random = Math.random() * total;

  let running = 0;
  for (const connection of connections) {
    running += connection.score;
    if (random <= running) {
      return connection;
    }
  }

  return connections.at(-1);
}

export function buildDriftChain(notes: ParsedNote[], length = 3): ParsedNote[] {
  if (notes.length === 0) {
    return [];
  }

  const chain: ParsedNote[] = [];
  const visited = new Set<string>();
  let current = notes[Math.floor(Math.random() * notes.length)];

  while (chain.length < length && current) {
    chain.push(current);
    visited.add(current.frontmatter.id);

    const options = scoreConnections(current, notes).filter(
      (connection) => !visited.has(connection.note.frontmatter.id)
    );
    const next = pickWeighted(options);
    if (!next) {
      break;
    }
    current = next.note;
  }

  return chain;
}

export function buildTrail(notes: ParsedNote[], query: string, maxSteps = 5): ParsedNote[] {
  const search = searchNotes(notes, query);
  const firstResult = search[0];
  if (!firstResult) {
    return [];
  }

  const trail: ParsedNote[] = [firstResult.note];
  const visited = new Set<string>([firstResult.note.frontmatter.id]);

  while (trail.length < maxSteps) {
    const current = trail[trail.length - 1];
    if (!current) {
      break;
    }
    const next = scoreConnections(current, notes).find(
      (connection) => !visited.has(connection.note.frontmatter.id)
    );

    if (!next) {
      break;
    }

    trail.push(next.note);
    visited.add(next.note.frontmatter.id);
  }

  return trail;
}

export function suggestWeakConnections(notes: ParsedNote[], query: string, limit = 5): Connection[] {
  const search = searchNotes(notes, query);
  const anchorResult = search[0];
  if (!anchorResult) {
    return [];
  }

  const anchor = anchorResult.note;
  return scoreConnections(anchor, notes)
    .filter((connection) => connection.explicitLinks === 0 && connection.score >= 2)
    .slice(0, limit);
}
