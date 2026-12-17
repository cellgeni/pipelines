# PaSTa page

## 2026-12-17 · framework 1.0.1

- **Favicon redrawn for a browser tab** (framework design.md §11, Favicon): two imaging cycles, the front one solid with a white spot, made for 16 px. It switches to the dark colours in a dark browser.

## 2026-12-14 · describes PaSTa 0.2.0, branch main (aad0bdd) · framework 1.0.0

- **New page.** Nine steps on the vertical map: register cycles (MicroAligner or VALIS, two parts of one step),
  segment cells and call spots side by side, read spot profiles, decode with PoSTcode, build SpatialData, then the
  OMERO tables and the Vitessce config side by side, and the OMERO import (dashed: only with
  `importsegmentation`).
- **One tour, four entry points:** `--workflow decoding_image_series` is the full run; `decoding_image_stack`
  skips registration, and the two peak-counting workflows skip the decoding steps, their spots going straight to
  SpatialData (the dashed line).
- **Code over docs:** the peak-counting workflows are shown with a warning: `conf/module.config` gives
  `TO_SPATIALDATA` `--feature_col 'Name'`, which the peak table doesn't have.
- **Identity**, picked from rendered options: brick red (#a13d2d / dark #ef9a88) with the shared ochre gold, and a
  logo of three imaging cycles as frames, the same spot lit or dark in each: its code. Header: GitHub and WorkflowHub
  (PaSTa has no docs site or paper yet).
- **What you get:** keys, columns and file names come from the scripts that write them (`bin/to_spatialdata.py`,
  `decode_postprocess.py`, `merge_wkts.py`, `spatialdata_shapes_to_csv.py`). There is no reference run: counts,
  genes and values are made up, and say so.
