import { spawnSync } from "node:child_process";
import open from "open";

export type EditorResult = {
  opened: boolean;
  strategy: "disabled" | "editor" | "open" | "print";
};

export async function openInEditor(filePath: string, noOpen: boolean): Promise<EditorResult> {
  if (noOpen) {
    return { opened: false, strategy: "disabled" };
  }

  const editor = process.env.EDITOR?.trim();
  if (editor) {
    const result = spawnSync(editor, [filePath], {
      stdio: "inherit",
      shell: true
    });
    if (result.status === 0) {
      return { opened: true, strategy: "editor" };
    }
  }

  try {
    await open(filePath);
    return { opened: true, strategy: "open" };
  } catch {
    return { opened: false, strategy: "print" };
  }
}
