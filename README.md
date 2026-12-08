# CellGenIT pipelines

Interactive one-page guides to CellGenIT's data pipelines, published at <https://cellgeni.github.io/pipelines/>.
Each guide has:
- a map of every step beside a step-by-step tour;
- its inputs and what you get;
- a command builder.

The guides are built with the **pipeline-docs-page** skill and its framework. Both live in
[cellgeni/pipeline-pages](https://github.com/cellgeni/pipeline-pages), pinned here as a submodule.

| | |
|---|---|
| `pages/<pipeline>/` | one folder per guide, with its `CHANGELOG.md` |
| `homepage/` | the homepage template: a card for each public guide, and the "How the pipelines fit together" map |
| `site.json` | makes this folder a site: every guide's breadcrumb and team line, the homepage, pull-request mode |
| `pipeline-pages/` | the skill and framework (submodule), at the version the site builds with |
| `.github/workflows/pages.yml` | builds, checks and publishes the site |

## Add or update a guide

See [CONTRIBUTING.md](CONTRIBUTING.md). In short:
1. Clone with `--recursive`.
2. Open Claude Code here and ask: *Make a docs page for ~/path/to/my-pipeline*.
3. Review the pull request it opens.

## Build and look

Python 3.8+; Node 22+ and Chrome for the logos and the checks.

```bash
python3 pipeline-pages/framework/build.py --site .                      # every guide and the homepage -> dist/
python3 -m http.server 8766 -d dist                                     # preview at http://localhost:8766/
node pipeline-pages/framework/checks/render.mjs dist/nf-scautoqc.html   # check one in headless Chrome
```

## Publishing

The site is on GitHub Pages, built by `.github/workflows/pages.yml` (Settings → Pages → Source: GitHub
Actions). Nothing built is committed: `dist/` is only a local preview.
- **A push to `main`:**
  1. build the guides marked `"public": true`, and a homepage that lists only them;
  2. check every page on desktop and phone, in light and dark;
  3. deploy.
- **A pull request:** builds and checks every guide without deploying, and attaches the built site as the `site`
  artifact for previewing.

## A new framework version

Move the submodule to the new tag in a pull request of its own:

```bash
git -C pipeline-pages fetch --tags
git -C pipeline-pages checkout v1.1.0
git add pipeline-pages
```

Then rebuild and check every guide. CI does the same on the pull request.
