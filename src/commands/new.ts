import { Command } from "commander";
import ora from "ora";
import { createNote } from "../core/noteService.js";
import { openInEditor } from "../utils/editor.js";
import { divider, info, muted, success, title, tone } from "../utils/logger.js";

type NewOptions = {
  tags?: string;
  open?: boolean;
};

type GlobalOptions = {
  root?: string;
};

export function registerNewCommand(program: Command): void {
  program
    .command("new")
    .description("Create a new note")
    .argument("<title>", "Title for the new note")
    .option("--tags <tags>", "Comma separated tags")
    .option("--no-open", "Do not open file after creation")
    .action(async (titleValue: string, options: NewOptions, command: Command) => {
      const globals = command.optsWithGlobals() as GlobalOptions;
      const tags = options.tags
        ? options.tags
            .split(",")
            .map((tag) => tag.trim())
            .filter(Boolean)
        : [];

      title(tone.planting);
      const spinner = ora("creating note...").start();
      try {
        const payload = {
          title: titleValue,
          tags,
          ...(globals.root ? { rootOverride: globals.root } : {})
        };
        const created = await createNote({
          ...payload
        });
        spinner.succeed("note created");

        const noOpen = options.open === false;
        const editorResult = await openInEditor(created.filePath, noOpen);

        divider();
        success(`created: ${created.id}`);
        info(`file: ${created.filePath}`);
        muted(`open strategy: ${editorResult.strategy}`);
      } catch (error) {
        spinner.fail("failed to create note");
        throw error;
      }
    });
}
