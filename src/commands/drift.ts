import { Command } from "commander";
import { buildDriftChain } from "../core/explorer.js";
import { getAllNotes } from "../core/noteService.js";
import { divider, info, muted, title, tone } from "../utils/logger.js";

type GlobalOptions = {
  root?: string;
};

type DriftOptions = {
  steps?: string;
};

export function registerDriftCommand(program: Command): void {
  program
    .command("drift")
    .description("Drift through related notes")
    .option("--steps <count>", "Chain length", "3")
    .action(async (options: DriftOptions, command: Command) => {
      const globals = command.optsWithGlobals() as GlobalOptions;
      const stepCount = Math.max(1, Number(options.steps ?? "3"));
      title(tone.drifting);

      const notes = await getAllNotes(globals.root);
      const chain = buildDriftChain(notes, stepCount);

      divider();
      if (chain.length === 0) {
        muted("No notes available to drift.");
        return;
      }

      const first = chain[0];
      if (!first) {
        muted("No notes available to drift.");
        return;
      }

      info(`You land on: \"${first.frontmatter.title}\"`);
      if (chain.length > 1) {
        muted("→ connects to:");
      }
      for (const note of chain.slice(1)) {
        info(`  - ${note.frontmatter.title}`);
      }
    });
}
