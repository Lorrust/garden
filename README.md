# Garden — Terminal Knowledge Garden

Local-first CLI for capturing and exploring ideas in markdown.

## Philosophy

- Local-first, no cloud dependency
- Markdown files as source of truth
- Exploration over rigid organization
- Lightweight and expressive terminal UX

## Stack

- Node.js 20
- TypeScript (ESM)
- Commander, Chalk, Ora, fs-extra, open

## Storage

Runtime data lives in `~/.garden` by default:

- `notes/*.md` — authoritative notes with frontmatter
- `index.json` — derived cache, safe to rebuild
- `config.json` — baseline user settings

## Commands

Command order:

`new → explore → drift → trail → graph → today → suggest`

Additional maintenance command:

`repair`

### Examples

```bash
garden new "Distributed systems and memory" --tags systems,learning
garden explore "memory"
garden drift --steps 4
garden trail "learning" --steps 5
garden graph
garden today
garden suggest "creativity"
garden repair
garden repair --apply --verbose
```

## Config precedence

For `integrityCheckIntervalHours`:

`CLI flags > environment variables > config.json > defaults`

- CLI flag: `--integrity-interval-hours`
- Env var: `GARDEN_INTEGRITY_CHECK_INTERVAL_HOURS`
- Config file: `~/.garden/config.json`
- Default: `24`

## Build and run

```bash
npm run build
npm run start -- --help
```

## Development

```bash
npm run dev -- --help
npm test
```

## Demo assets

For portfolio polish, add terminal screenshots/GIFs under a `docs/` folder.
