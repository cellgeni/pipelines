# Adding or updating a guide

For CellGenIT. Anyone else who wants a page for their own pipeline should use the skill on its own, from
[cellgeni/pipeline-pages](https://github.com/cellgeni/pipeline-pages), not this repository.

## Once

```bash
git clone --recursive https://github.com/cellgeni/pipelines.git
cd pipelines
```

If you cloned without `--recursive`: `git submodule update --init`.

Open your AI coding agent in this folder. `AGENTS.md` (read by Claude Code through `CLAUDE.md`) points it at the
skill pinned here, `pipeline-pages/skills/pipeline-pages/SKILL.md`, so the skill matches the framework the site
builds with.

**In Claude Code,** the first time, it offers the **pipeline-pages** plugin from `pipeline-pages/` (this
repository's `.claude/settings.json`): accept it. If it isn't offered, run these two commands in Claude Code:

```
/plugin marketplace add ./pipeline-pages
/plugin install pipeline-pages@cellgeni
```

**In Codex or the ChatGPT desktop app,** add the pinned copy's marketplace, then install **pipeline-pages** from
the Plugins Directory:

```
codex plugin marketplace add ./pipeline-pages
```

**In Antigravity:** `agy plugin install ./pipeline-pages`.

**In any other agent** that reads Agent Skills, add the skill from `pipeline-pages/skills/pipeline-pages/`, or
just ask; the agent finds it through `AGENTS.md`.

You also need Python 3.8+, Node 22+ and Chrome for the checks, and the GitHub CLI (`gh`) for the pull request.

## A new guide

Ask the agent: *Make a docs page for ~/path/to/my-pipeline* (a local clone of the pipeline's repository). The
skill sees `site.json` and works in CellGenIT mode:

1. **A branch,** `guide/<pipeline>`, from an up-to-date `main`.
2. **Reading the pipeline,** then questions in small rounds:
   - the recommended setup;
   - how the steps group;
   - the modes or entry points;
   - real values from a run, if you have one;
   - the page's logo and colours, picked from rendered options.
3. **The page,** in `pages/<pipeline>/`, with `"public": true`: merging it publishes it.
4. **The checks:** the whole site is built, and the new page and the homepage are checked on desktop and phone,
   in light and dark.
5. **Where it sits on the homepage map,** if you know what comes before and after it.
6. **A commit, and a pull request,** after it shows you both and you agree.

Look at the page in your browser at every round: `python3 -m http.server 8766 -d dist`, then
<http://localhost:8766/<pipeline>.html>.

## Updating a guide

The same: ask the agent to update `pages/<pipeline>/` for the pipeline's new version, or for what you want
changed. It works on a branch, adds a dated entry to the page's `CHANGELOG.md` and updates `describes` in
`page.json`.

## Review and publishing

- **Reviewing:** CI builds and checks every guide on the pull request, then posts a comment with a link to the
  built pages: `https://cellgeni.github.io/pipelines/pr-preview/pr-<N>/`. It is rebuilt on every push and taken
  down once the pull request closes. Anyone with the link can open it, so it suits colleagues who review without
  checking anything out. A pull request from a fork gets no preview: download the `site` artifact from its checks
  instead.
- **Merging:** someone other than the author reviews and merges. The agent never merges.
- **Publishing:** merging publishes. A new guide's pull request sets `"public": true` in its `page.json`, so the
  reviewer sees it in the diff, and once it is merged the guide appears on <https://cellgeni.github.io/pipelines/>
  with a homepage card. To merge a guide without publishing it yet, set `"public": false`; a later pull request
  that sets it to `true` publishes it.

## Rules of the house

- **Every value on a page comes from the pipeline's code** (options, defaults, file names, columns, resources).
  Example data is made up and says so.
- **Don't edit anything in `pipeline-pages/`.** A change the framework needs is a pull request to
  [cellgeni/pipeline-pages](https://github.com/cellgeni/pipeline-pages). The site picks it up when the
  submodule moves to its next release (see the README).
- **Never commit `dist/` or `_site/`.**
