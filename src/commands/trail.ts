import { Command } from "commander";
import { buildTrail } from "../core/explorer.js";
import { getAllNotes } from "../core/noteService.js";
import { divider, info, muted, title } from "../utils/logger.js";

type GlobalOptions = {
  root?: string;
};

type TrailOptions = {
  steps?: string;
};

export function registerTrailCommand(program: Command): void {
  program
    .command("trail")
    .description("Follow strongest note connections")
    .argument("<query>", "Starting query")
    .option("--steps <count>", "Max hops", "5")
    .action(async (query: string, options: TrailOptions, command: Command) => {
      const globals = command.optsWithGlobals() as GlobalOptions;
      const maxSteps = Math.max(1, Number(options.steps ?? "5"));

      title("🧭 tracing a knowledge trail...");
      const notes = await getAllNotes(globals.root);
      const trail = buildTrail(notes, query, maxSteps);

      divider();
      if (trail.length === 0) {
        muted("No trail found for that query.");
        return;
      }

      trail.forEach((note, index) => {
        info(`${index + 1}. ${note.frontmatter.title} (${note.frontmatter.id})`);
      });
    });
}
