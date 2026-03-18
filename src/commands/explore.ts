import { Command } from "commander";
import { getAllNotes } from "../core/noteService.js";
import { searchNotes } from "../core/explorer.js";
import { divider, info, muted, title, tone } from "../utils/logger.js";

type GlobalOptions = {
  root?: string;
};

export function registerExploreCommand(program: Command): void {
  program
    .command("explore")
    .description("Search notes by title, tags, and content")
    .argument("<query>", "Search text")
    .action(async (query: string, _options: unknown, command: Command) => {
      const globals = command.optsWithGlobals() as GlobalOptions;
      title(tone.exploring);
      const notes = await getAllNotes(globals.root);
      const results = searchNotes(notes, query);

      divider();
      if (results.length === 0) {
        muted("No matching notes found.");
        return;
      }

      for (const result of results.slice(0, 10)) {
        info(`• ${result.note.frontmatter.title} (${result.note.frontmatter.id}) [score ${result.score}]`);
      }
      muted(`total matches: ${results.length}`);
    });
}
