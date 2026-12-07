# AGENTS.md

Rules for anyone (human or agent) changing this repo. They are rules, not suggestions.

## Project

- Kibo is an open-source (MIT), local-first, fully offline desktop alternative to iLovePDF. Files never leave the user's machine. The network is used only to check for updates and to download an optional component the user asks for (`packages/components`); everything else works offline. The user never has to install anything outside the app.
- Stack: Electron, TypeScript, React, Tailwind and shadcn/ui, all on Bun. There is no Vite and no dev server: Bun bundles the renderer (`apps/desktop/scripts/build-renderer.ts`, with `bun-plugin-tailwind`) into `apps/desktop/dist/renderer`, and Electron loads it from `app://kibo` in development and in production.
- Planned tools: compress images (PNG, JPG and the other common formats), merge PDFs, split PDFs, convert Word, PowerPoint (and similar) to PDF, and compress other file types.
- Local onboarding, shown while there is no name: the user's name (required) and profile picture (optional), kept locally. Do not add a database for it; use a small local settings file. Add `packages/database` (SQLite + Drizzle: tables, migrations, services) only when a feature really needs to persist structured data.
- Documentation, code comments, JSDoc, commit messages, issues and PRs are written in English. Only the chat with the maintainer may be in Spanish.
- Use Bun only: `bun install`, `bun run`, `bunx`. Never npm, yarn or pnpm.
- Third-party libraries first: do not reinvent the wheel. Before writing file-processing logic, look for a maintained library and propose it to the maintainer.
- Verify every change with `bun run check`, `bun run typecheck` and `bun run test`.
- Git hooks (Husky) enforce this: `pre-commit` runs Biome on staged files, `pre-push` runs the typecheck and the tests. Never bypass them with `--no-verify`.

## Design principles

- **YAGNI (You Aren't Gonna Need It):** build only what the current issue requires. No speculative options, abstractions, packages, settings or code paths "for later". Add them when a real requirement appears.
- **KISS (Keep It Simple, Stupid):** choose the simplest solution that works. Prefer a small function or a maintained library over a custom framework, and prefer plain data and straightforward control flow over clever patterns.
- When a simpler design meets the requirement, use it, even if a more general one is possible.

## Workflow: issue → branch → PR

**Use the `github` skill** (`.claude/skills/github`) every time the maintainer asks for an issue, a commit, a branch, a push or a pull request. It holds the templates, the commit conventions and the allowed `gh` commands.

- Create issues only with its `scripts/create-issue.sh` and PRs only with `scripts/create-pr.sh`, never with raw `gh issue create` / `gh pr create`.
- One branch per issue, named `type/<issue-number>-short-title`, created from an updated `main`.
- Never merge: no `gh pr merge`, no `git merge` into `main`, no push to `main`, no force push. Only the maintainer merges.
- No AI attribution in commits, issues or PRs (no `Co-Authored-By`, no "Generated with ...").
- Do not start work without an issue.
- Use the app or package as the commit scope, for example `feat(pdf): merge documents`.

## Monorepo

- Workspaces: `apps/*` and `packages/*`. Shared dependency versions go in the root `catalog` and are referenced as `"catalog:"`.
- There is a single `node_modules`, at the repo root (`bunfig.toml` sets `linker = "hoisted"`). Never commit or keep a `node_modules` inside an app or package.
- There is a single Biome config, `biome.json` at the root. Apps and packages must not have their own `biome.json`.
- Every app and package has a `tsconfig.json` that extends `../../tsconfig.base.json` and only adds what is specific to it. Never copy the shared options.
- Every `package.json` is private, `"license": "MIT"`, `"type": "module"`, and named `@kibo/<name>`.
- Packages ship TypeScript source with no build step: `"exports": { ".": "./src/index.ts" }`. Consumers compile them.
- Dependency direction: `apps/*` → `packages/*`. Packages never import from apps. `packages/core` imports no Electron, React or Node-only APIs.
- Do not touch `apps/www` (landing page) unless an issue asks for it.

## Structure

```
apps/
  desktop/     Electron app: main process, preload, renderer, electron-builder config
  www/         Landing page (Next.js). Out of scope for now.
packages/
  core/        Shared types, zod schemas, `Result`/`DomainError` and update helpers used by every other package
  ipc/         IPC contract (channels, zod schemas), validated handler registration and the preload API factory
  files/       Output paths (suffix, never overwrites) and the allowed-paths guard
  components/  Optional downloads the user asks for (LibreOffice): pinned official URL and checksum, kept in the app's data folder
  tasks/       Task runner (queue, progress, cancel) and the worker side that runs inside a `utilityProcess`
  settings/    The user's local settings (name, profile picture, language, theme) in a JSON file; no database
  i18n/        English and Spanish translations and locale helpers; the only place with i18n logic
  ui/          shadcn/ui components, theme and styles; the only place components live
  image/       Image compression (PNG, JPG, WebP, AVIF, GIF) and SVG optimization
  pdf/         Merge, split and compress PDFs
  office/      Word, PowerPoint and similar to PDF
  database/    (only if needed) SQLite + Drizzle: tables, migrations, services
```

- Each piece of business logic lives in its own package under `packages/`, never inside an app. `apps/desktop` only wires packages together: `src/ipc/register-ipc.ts` connects each channel to its service, and `src/preload.ts` only passes `ipcRenderer` to `createDesktopApi` from `@kibo/ipc`.
- The renderer lives in `apps/desktop/src/renderer` (own `tsconfig.json` with DOM types). It reaches the main process only through `window.desktop`.
- The renderer is organized by feature: `features/<name>/` holds what one feature needs, and `shared/` what several use (`layout/`, `components/`, `hooks/`, `stores/`). Every screen of the app uses the shared layout; only the onboarding, shown once before it, does not.
- Reuse before writing: logic or markup needed in more than one place becomes a single function, hook or component in `shared/`.
- Create a package only for a distinct responsibility. Shared code goes in `packages/core`.
- Use kebab-case file names, named exports only (no default exports unless a framework requires one), and import a package only from its public `index.ts`.
- Internationalization: English and Spanish only, with all logic in `packages/i18n`. Backend packages never produce user-facing text: they return error keys and the UI translates them.
- UI: use shadcn components from `packages/ui`. List `packages/ui/src/components` before building UI and reuse what exists. Add components with `bunx --bun shadcn@latest add <name>` run in `packages/ui`; do not edit generated components by hand.

## TypeScript checklist

- [ ] No `any`, `unknown` or `never` in written code. Model data with precise types, unions, generics and zod schemas. (Biome enforces `noExplicitAny`.)
- [ ] No `as` assertions to silence the compiler and no `!` non-null assertions; narrow with checks instead.
- [ ] `strict` stays on; all shared options live in `tsconfig.base.json`.
- [ ] Erasable syntax only: no `enum`, `namespace` or parameter properties. Use `as const` objects and union types.
- [ ] `import type` for type-only imports (`verbatimModuleSyntax`).
- [ ] Validate external data (IPC payloads, files, settings) at the boundary with zod, derive types from the schemas, then trust the types inside.
- [ ] Return errors as plain serializable data (`{ code, key, ... }`); do not throw raw errors across package or IPC boundaries.
- [ ] Prefer `const`, immutable data and small pure functions; no default exports.
- [ ] Use `satisfies` for typed literals.
- [ ] Exported functions have JSDoc in English that says what they do and what they return.

## Electron

- Keep `contextIsolation: true`, `sandbox: true`, `nodeIntegration: false` and `webSecurity: true`. Never relax them.
- All file work (reading, processing, writing) happens in the main process or a `utilityProcess`, never in the renderer. Move heavy work off the main thread so the window never freezes.
- Everything the renderer needs travels over IPC. Use only `ipcRenderer.invoke` and `ipcMain.handle`; never `send`/`sendSync` for request/response.
- Name channels `domain:action`, for example `pdf:merge`. One handler per channel.
- The preload exposes small typed functions with `contextBridge`. Never expose `ipcRenderer`, Node modules or a generic `invoke(channel, ...)`.
- In every handler, check `event.senderFrame.url` against the trusted origin and validate the payload with zod. Pass only plain serializable data and return results instead of throwing.
- Load only `app://kibo` (`src/app-protocol.ts`), which serves `dist/renderer` and sets the Content-Security-Policy (`src/csp.ts`) on every response. Never load a localhost server. Send every other URL to `shell.openExternal` through `setWindowOpenHandler` and `will-navigate`.
- Deny permission requests by default (`setPermissionRequestHandler`, `setPermissionCheckHandler`).
- Set a strict Content-Security-Policy. Never load remote scripts and never use `eval` or `new Function`.
- Let the user pick files and folders with the native dialogs; never accept arbitrary paths from the renderer without validating them. Only paths the user chose (a native dialog, or files dropped on the window) and the files tasks created may be read, and only a folder from a dialog may be used as an output folder (`@kibo/files` `AllowedPaths`). Dropped paths are read by the preload from real `File` objects (`webUtils.getPathForFile`), never sent as strings by the renderer.
- Never load file contents into the renderer or send them over IPC: the renderer handles paths and progress only. The one exception is small thumbnails (`files:thumbnails`, at most 240 px, drawn in a `utilityProcess`). Tasks run in a `utilityProcess` (`@kibo/tasks`) that reads and writes files on disk, streaming whenever the library allows it. Each tool registers its handler in `apps/desktop/src/tasks/handlers.ts` and starts it from its own IPC channel with `tasks.start`.
- Enable Electron Fuses in release builds: `RunAsNode` and `EnableNodeOptionsEnvironmentVariable` off, `OnlyLoadAppFromAsar` on. `bun run --filter @kibo/desktop verify:fuses` checks the packaged app.
- Use native notifications (`Notification`) to tell the user a task finished (compressed, saved). No tray or menu bar.
- Keep Electron on a supported major version.
- Never leave a process running. Closing the app (Cmd+Q, window close on Windows) or stopping `bun run dev:desktop` (Ctrl+C, `kill`, closing the terminal) must stop Electron and every watcher; `main.ts` quits on `SIGINT`/`SIGTERM`/`SIGHUP` and `scripts/dev-runner.ts` stops the watchers. If you launch Electron yourself to check something, stop it afterwards and confirm with `pgrep` that nothing is left.

## Release

- Releases are built by `.github/workflows/release.yml` when a `v*` tag matching `apps/desktop/package.json` is pushed. It packages macOS and Windows (the only supported systems; there are no Linux builds) and creates a draft GitHub Release.
- Native modules (`sharp`) are `external` in the worker bundle (`build:worker`), listed in `apps/desktop` `dependencies` and unpacked from the asar (`build.asarUnpack`). A package that loads files at run time (`svgo` requires JSON data files) is `external` and a dependency too, without unpacking. The macOS release installs both architectures' binaries (`--os=darwin --cpu=*`). Any new native module needs the same three steps.
- Keep tool packages light at their edges: IPC schemas and constants live in a `contract` entry point (`@kibo/image/contract`) that `@kibo/ipc` and the main process import, and only the worker imports the package root with the heavy libraries.
- Builds are ad-hoc signed only (`mac.identity: "-"`): there is no Apple Developer or Play Store account. Do not add notarization or signing certificates.
- Updates (`apps/desktop/src/updates`): Windows downloads in the background with `electron-updater`. On macOS (ad-hoc signed) the app only checks the latest GitHub Release; the user confirms and downloads it by hand. Icons live in `apps/desktop/public` (`kibo-icon-mac.icns`, `kibo-icon.ico`, `kibo-icon.png`).

## Testing

- Use `bun test` only (`import { describe, expect, test } from 'bun:test'`). Do not add Jest, Vitest or similar.
- Never install Playwright, Puppeteer or any other browser or UI automation tool, not even temporarily or as a dev dependency. The maintainer does all visual testing by hand.
- Test only the services in `packages/*`, and only the relevant functions. Never test the frontend or components; the maintainer tests the UI by hand.
- Colocate tests as `*.test.ts` next to the code.
- When the work of an issue is finished, **before creating the pull request**, propose the most relevant tests (and which are not worth it) and wait for the maintainer to say which to write. The approved tests go in the same branch and the same pull request, never in a separate one. Do not write tests that were not approved.
- Test behavior, not implementation. No snapshot tests for logic. Every bug fix comes with a test that fails without the fix.

## Makefile

- Every command used in this repo has a target in the `Makefile`. When you add a script, add its target in the same PR. Run `make help` to list them.
