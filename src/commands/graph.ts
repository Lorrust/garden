import { Command } from "commander";
import { buildAdjacencyList, renderAsciiGraph } from "../core/graph.js";
import { getAllNotes } from "../core/noteService.js";
import { divider, muted, title, tone } from "../utils/logger.js";

type GlobalOptions = {
  root?: string;
};

export function registerGraphCommand(program: Command): void {
  program
    .command("graph")
    .description("Print note relationship graph")
    .action(async (_options: unknown, command: Command) => {
      const globals = command.optsWithGlobals() as GlobalOptions;
      title(tone.graphing);
      const notes = await getAllNotes(globals.root);
      const graph = renderAsciiGraph(buildAdjacencyList(notes));

      divider();
      if (!graph) {
        muted("No graph edges yet.");
        return;
      }
      console.log(graph);
    });
}
