import { Command } from "commander";
import { fullRepair } from "../core/indexService.js";
import { divider, info, muted, title, tone } from "../utils/logger.js";

type RepairOptions = {
  apply?: boolean;
  verbose?: boolean;
};

type GlobalOptions = {
  root?: string;
};

export function registerRepairCommand(program: Command): void {
  program
    .command("repair")
    .description("Analyze or repair index consistency")
    .option("--apply", "Apply fixes to index")
    .option("--verbose", "Print per-file diagnostics")
    .action(async (options: RepairOptions, command: Command) => {
      const globals = command.optsWithGlobals() as GlobalOptions;
      title(tone.repairing);

      const result = await fullRepair({
        ...(globals.root ? { rootOverride: globals.root } : {}),
        apply: options.apply === true,
        verbose: options.verbose === true
      });

      divider();
      info("🛠 repair complete");
      info(`- scanned: ${result.scanned}`);
      info(`- fixed: ${result.fixed}`);
      info(`- orphaned: ${result.orphaned}`);
      info(`- missing: ${result.missing}`);

      if (options.apply !== true) {
        muted("dry-run mode; run with --apply to write fixes");
      }

      if (options.verbose && result.diagnostics.length > 0) {
        divider();
        for (const line of result.diagnostics) {
          muted(`- ${line}`);
        }
      }
    });
}
