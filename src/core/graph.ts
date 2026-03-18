import type { ParsedNote } from "../types/note.js";
import { scoreConnections } from "./connectionEngine.js";

export type AdjacencyList = Record<string, string[]>;

export function buildAdjacencyList(notes: ParsedNote[], width = 3): AdjacencyList {
  const adjacency: AdjacencyList = {};
  for (const note of notes) {
    adjacency[note.frontmatter.id] = scoreConnections(note, notes)
      .slice(0, width)
      .map((connection) => connection.note.frontmatter.id);
  }
  return adjacency;
}

export function renderAsciiGraph(adjacency: AdjacencyList): string {
  const lines = Object.entries(adjacency)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([from, to]) => {
      if (to.length === 0) {
        return `${from} -> (no links)`;
      }
      return `${from} -> ${to.join(", ")}`;
    });

  return lines.join("\n");
}
