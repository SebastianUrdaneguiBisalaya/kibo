# Contributing to Kibo

Thanks for helping. By taking part you agree to the [Code of Conduct](CODE_OF_CONDUCT.md).

Setup and commands are in the [README](README.md#development). The coding rules are in [AGENTS.md](AGENTS.md): they apply to people and to agents alike.

## Workflow

```mermaid
flowchart LR
    A[Issue] --> B[Branch] --> C[Change and verify] --> D[Pull request] --> E[Review and merge]
```

1. **Open an issue** first and agree on the change. Bug reports need the steps to reproduce, what you expected, your system and the app version. Do not attach private files.
2. **Branch** from an updated `main`: `type/<issue-number>-short-title`, for example `fix/42-empty-range`.
3. **Commit** as `type(scope): subject`, in the imperative and in English, for example `feat(pdf): merge documents`. Types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`.
4. **Verify:**

    ```bash
    make check && make typecheck && make test
    ```
5. **Open a pull request** that explains the change and ends with `Closes #<issue-number>`. Only the maintainer merges.

Git hooks run the checks on commit and push. Do not skip them.

## What to keep in mind

- **Keep it simple.** Build what the issue asks for, and look for a maintained library before writing file processing code.
- **Files stay local.** No change may send user data over the network.
- **Logic lives in `packages/`**; `apps/desktop` only connects it. The interface is organized by feature.
- **No `any`, `as` or `!`.** Validate outside data with zod.
- **Texts go through `packages/i18n`**, in English and Spanish.
- **Tests** use `bun test`, cover the services in `packages/*`, and every bug fix brings one. The interface is checked by hand.
