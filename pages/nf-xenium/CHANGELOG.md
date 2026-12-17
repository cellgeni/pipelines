# nf-xenium page

## 2026-12-17 · framework 1.0.1

- **Favicon redrawn for a browser tab** (framework design.md §11, Favicon): one solid cell with four white transcripts in it, made for 16 px. It switches to the dark colours in a dark browser.

## 2026-12-09 · describes nf-xenium 1.0.0, branch main (7b6859c) · framework 1.0.0

- **New page.** Nine steps on the vertical map: mirror, register H&E (PALOM), QC before, resegment (cells and
  nuclei as two parts of one step), draw outlines, import into Xenium Ranger, QC after, map cell types (Tangram,
  DOTPY), export → TERRA and NicheCompass. H&E registration, both QC steps and cell-type mapping sit in the side
  lane, as they run alongside the main line. `--mode segger_predict` and `--mode integrate_omero` are dotted
  steps (S1, I1); the other `--mode` values are Run it entries that light the step they reuse.
- **Recommended setup** (solid): the manifest, proseg, outlines, the import and QC before and after. Everything
  else is dashed.
- **Code over docs:** `--export_spatialdata true` is described as the code has it: the export is not published,
  so on its own the flag adds nothing to `--out_dir`. The README says it writes a SpatialData `.zarr`; Run it and
  Find anything warn about the difference.
- **What you get:** keys and columns from `main.nf` and `segtraq_qc.py`; there is no reference run, so every
  sample ID, path, count and score is made up, and says so.
- **The overview's command includes QC:** `--run_qc true`, matching the recommended setup the map and Run it
  already show.
- **Run it no longer claims step 2 always runs:** Register H&E counts as a step only with `--he_image` (one
  bundle). With `--manifest`, its hint says rows with `HE` also run step 2, since PALOM runs per row.
- **Identity:** DAPI indigo with ochre gold (option A of the colour comparison, the user's pick). The logo is
  tissue cut into cells: packed grey cells round one cell redrawn in indigo around its transcripts (option C
  of the logo comparison, the user's pick), in the header, favicon, hero, section marks and homepage card.
