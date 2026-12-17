# CellGenIT pipelines

Interactive one-page guides to CellGenIT's data pipelines, published at <https://cellgeni.github.io/pipelines/>.
Each guide has:
- a map of every step beside a step-by-step tour;
- its inputs and what you get;
- a command builder.

The guides are built with the **pipeline-pages** skill and its framework. Both live in
[cellgeni/pipeline-pages](https://github.com/cellgeni/pipeline-pages), pinned here as a submodule.

| | |
|---|---|
| `pages/<pipeline>/` | one folder per guide, with its `CHANGELOG.md` |
| `homepage/` | the homepage template: a card for each public guide, and the "How the pipelines fit together" map |
| `site.json` | makes this folder a site: every guide's breadcrumb and team line, the homepage, pull-request mode |
| `pipeline-pages/` | the skill and framework (submodule), at the version the site builds with |
| `.github/workflows/pages.yml` | builds and checks every guide, on pull requests and on `main` |
| `.github/workflows/deploy.yml`, `.github/build-previews.sh` | publish the site, with a preview of each open pull request |

## Add or update a guide

See [CONTRIBUTING.md](CONTRIBUTING.md). In short:
1. Clone with `--recursive`.
2. Open Claude Code, or another AI coding agent, here and ask: *Make a docs page for ~/path/to/my-pipeline*.
3. Review the pull request it opens.

## Build and look

Python 3.8+; Node 22+ and Chrome for the logos and the checks.

```bash
python3 pipeline-pages/framework/build.py --site .                      # every guide and the homepage -> dist/
python3 -m http.server 8766 -d dist                                     # preview at http://localhost:8766/
node pipeline-pages/framework/checks/render.mjs dist/nf-scautoqc.html   # check one in headless Chrome
```

## Publishing

The site is on GitHub Pages (Settings → Pages → Source: GitHub Actions). Nothing built is committed: `dist/` is
only a local preview.
- **Checks** (`pages.yml`), on every pull request and push to `main`: build the guides and check every page on
  desktop and phone, in light and dark. On `main` it builds only the guides marked `"public": true`, with a
  homepage that lists only them, and checks every relative link.
- **Deploy** (`deploy.yml`), each time the checks finish. A Pages deploy replaces the whole site, so it rebuilds
  all of it from `main`:
  - `/`: the public guides and their homepage, once a push to `main` has passed its checks;
  - `/pr-preview/pr-<N>/`: every guide of open pull request N, public or not, with its homepage. A comment on the
    pull request links to it, and to the guides it changes; the preview goes once the pull request closes.
- **Until a guide is `"public": true`,** only the previews are deployed: the site's root has nothing.

Previews and safety:
- **Pull requests from forks get no preview,** only the checks and the built site as the `site` artifact: their
  pages would otherwise go out on `cellgeni.github.io` before anyone reviewed them.
- **A preview's address is public,** though nothing links to it. Anyone with the link can open a guide that isn't
  `"public": true` yet.
- **A preview is built with `main`'s framework,** taking only the pull request's `site.json`, `pages/` and
  `homepage/`. The job that builds it can only read; deploying and commenting run in jobs that run none of the
  pull request's code.

**Switching it on** (once):
1. In the repo's Settings → Pages → Build and deployment, set Source to **GitHub Actions**. If there is no Pages
   entry, an organisation owner must allow Pages for the `cellgeni` organisation.
2. Publish a guide in a pull request that sets `"public": true` in its `pages/<pipeline>/page.json`, and merge it.
3. Watch the Deploy workflow under Actions. When it is green, the homepage and that guide are live at
   <https://cellgeni.github.io/pipelines/>.

Previews work from the first pull request, before any guide is public.

After that, each new guide's own pull request sets `"public": true`, so merging it publishes it.

## A new framework version

Move the submodule to the new tag in a pull request of its own:

```bash
git -C pipeline-pages fetch --tags
git -C pipeline-pages checkout v1.1.0
git add pipeline-pages
```

Then rebuild and check every guide. CI does the same on the pull request.
