import { Command } from "commander";
import { getOrCreateTodayNote } from "../core/noteService.js";
import { openInEditor } from "../utils/editor.js";
import { divider, info, muted, success, title } from "../utils/logger.js";

type TodayOptions = {
  open?: boolean;
};

type GlobalOptions = {
  root?: string;
};

export function registerTodayCommand(program: Command): void {
  program
    .command("today")
    .description("Open or create today's daily note")
    .option("--no-open", "Do not open file after creation")
    .action(async (options: TodayOptions, command: Command) => {
      const globals = command.optsWithGlobals() as GlobalOptions;
      title("🗓 opening today's note...");

      const result = await getOrCreateTodayNote({
        ...(globals.root ? { rootOverride: globals.root } : {})
      });
      const noOpen = options.open === false;
      const editorResult = await openInEditor(result.filePath, noOpen);

      divider();
      success(`${result.created ? "created" : "reused"}: ${result.id}`);
      info(`file: ${result.filePath}`);
      muted(`open strategy: ${editorResult.strategy}`);
    });
}
