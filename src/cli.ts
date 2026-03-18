import { Command } from "commander";
import { registerNewCommand } from "./commands/new.js";
import { registerExploreCommand } from "./commands/explore.js";
import { registerDriftCommand } from "./commands/drift.js";
import { registerTrailCommand } from "./commands/trail.js";
import { registerGraphCommand } from "./commands/graph.js";
import { registerTodayCommand } from "./commands/today.js";
import { registerSuggestCommand } from "./commands/suggest.js";
import { registerRepairCommand } from "./commands/repair.js";
import { ensureGardenStorage, maybeRunIntegrityCheck } from "./core/indexService.js";
import { error } from "./utils/logger.js";

type GlobalOptions = {
  root?: string;
  integrityIntervalHours?: number;
};

function parseInteger(value: string): number {
  return Number(value);
}

export async function runCli(argv: string[]): Promise<void> {
  const program = new Command();

  program
    .name("garden")
    .description("Terminal Knowledge Garden")
    .version("1.0.0")
    .option("--root <path>", "Garden root folder override")
    .option(
      "--integrity-interval-hours <hours>",
      "Override integrity check interval for this run",
      parseInteger
    );

  registerNewCommand(program);
  registerExploreCommand(program);
  registerDriftCommand(program);
  registerTrailCommand(program);
  registerGraphCommand(program);
  registerTodayCommand(program);
  registerSuggestCommand(program);
  registerRepairCommand(program);

  program.hook("preAction", async (_thisCommand, actionCommand) => {
    const options = actionCommand.optsWithGlobals() as GlobalOptions;
    await ensureGardenStorage(options.root);
    if (actionCommand.name() !== "repair") {
      const checkOptions = {
        ...(options.root ? { rootOverride: options.root } : {}),
        ...(typeof options.integrityIntervalHours === "number"
          ? { cliIntegrityIntervalHours: options.integrityIntervalHours }
          : {})
      };
      await maybeRunIntegrityCheck({
        ...checkOptions
      });
    }
  });

  try {
    await program.parseAsync(argv);
  } catch (cause) {
    error(`Command failed: ${String(cause)}`);
    process.exitCode = 1;
  }
}
