import chalk from "chalk";

export function title(text: string): void {
  console.log(chalk.green.bold(text));
}

export function info(text: string): void {
  console.log(chalk.cyan(text));
}

export function muted(text: string): void {
  console.log(chalk.gray(text));
}

export function success(text: string): void {
  console.log(chalk.green(text));
}

export function warning(text: string): void {
  console.log(chalk.yellow(text));
}

export function error(text: string): void {
  console.error(chalk.red(text));
}

export function divider(): void {
  console.log("");
}

export const tone = {
  planting: "🌱 planting idea...",
  drifting: "🌿 drifting through thoughts...",
  exploring: "🔎 exploring your notes...",
  connecting: "🧠 finding connections...",
  graphing: "🕸 mapping your idea graph...",
  repairing: "🛠 checking index integrity..."
};
