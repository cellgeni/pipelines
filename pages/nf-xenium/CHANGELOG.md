# nf-xenium page

## 2026-12-08 · describes nf-xenium 1.0.0, branch main (7b6859c) · framework 1.0.0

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
