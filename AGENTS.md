# CellGenIT pipelines site

Instructions for any AI coding agent working here (Claude Code reads them through `CLAUDE.md`).

This repo is the CellGenIT site of pipeline guides (`site.json`, `pages/`, `homepage/`). To make or update a
guide, follow **`pipeline-pages/skills/pipeline-pages/SKILL.md`**: the skill pinned here as a submodule,
in CellGenIT mode (see CONTRIBUTING.md).

- **Use that copy.** Ignore any other `pipeline-pages` skill, and any `pipeline-docs-page` (its old name): a
  personal, synced or plugin copy may be older and lack CellGenIT mode. Read the rules and build with
  `pipeline-pages/framework/`, never another framework folder. If `pipeline-pages/` is empty, run
  `git submodule update --init` first.
- **Don't edit `pipeline-pages/`.** Framework or skill changes go to `cellgeni/pipeline-pages` as their own pull
  request.
- **Work on a branch** (`guide/<pipeline>`), commit only `pages/<pipeline>/` (and `homepage/index.html` if the
  map changes), never `dist/` or `_site/`. Ask before pushing; never merge. A new guide has
  `"public": true`, so merging it publishes it; `false` only if the user wants it merged but not live yet.
- **Clone a pipeline you're documenting outside this repo**, never inside it.
