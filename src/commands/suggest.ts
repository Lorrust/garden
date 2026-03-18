import { Command } from "commander";
import { getAllNotes } from "../core/noteService.js";
import { suggestWeakConnections } from "../core/explorer.js";
import { divider, info, muted, title } from "../utils/logger.js";

type GlobalOptions = {
  root?: string;
};

export function registerSuggestCommand(program: Command): void {
  program
    .command("suggest")
    .description("Suggest non-obvious related notes")
    .argument("<query>", "Topic to suggest around")
    .action(async (query: string, _options: unknown, command: Command) => {
      const globals = command.optsWithGlobals() as GlobalOptions;
      title("💡 finding non-obvious connections...");

      const notes = await getAllNotes(globals.root);
      const suggestions = suggestWeakConnections(notes, query);

      divider();
      if (suggestions.length === 0) {
        muted("No suggestions yet. Add more notes to enrich the graph.");
        return;
      }

      for (const suggestion of suggestions) {
        info(`• ${suggestion.note.frontmatter.title} [score ${suggestion.score}]`);
      }
    });
}
