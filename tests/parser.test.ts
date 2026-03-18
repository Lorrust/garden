import test from "node:test";
import assert from "node:assert/strict";
import { parseNoteMarkdown } from "../src/core/parser.js";

test("parseNoteMarkdown extracts links and canonical frontmatter tags", () => {
  const markdown = `---
id: 2026-03-idea
title: My Idea
tags: [Systems, ideas, daily]
createdAt: 2026-03-18T00:00:00.000Z
updatedAt: 2026-03-18T00:00:00.000Z
---

This links to [[other-note]] and [[Another Note]].
Body tag #daily should not be canonical.
`;

  const parsed = parseNoteMarkdown(markdown, "dummy.md");

  assert.deepEqual(parsed.frontmatter.tags, ["daily", "ideas", "systems"]);
  assert.deepEqual(parsed.links, ["Another Note", "other-note"]);
  assert.deepEqual(parsed.bodyTags, ["daily"]);
});
