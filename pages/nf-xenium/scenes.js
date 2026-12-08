/* nf-xenium: drawings. Scenes (one per step, part or input, §6), the intro's four beats and the operation motif
   (§11). Built with kit(P) from framework/src/lib.js, plus kitX below: a patch of tissue with its transcripts,
   Xenium's original cells and a method's new ones. */

const txt = (cls, x, y, s, extra = "") => `<text class="${cls}" x="${x}" y="${y}" ${extra}>${s}</text>`;
const gaussIn = r => Math.max(-1.8, Math.min(1.8, gauss(r)));

/* ───────────── Kit additions ───────────── */
// A few cells, each a cluster of transcripts. `old` is where Xenium's own boundary sits (a little off and too
// small, so some of the cell's transcripts fall outside it); the new outline wraps every transcript it was given.
const PATCH_CELLS = [[44, 52, 19, 1.0], [96, 40, 17, .9], [70, 98, 21, 1.1], [124, 92, 16, .8], [30, 112, 14, .7], [140, 46, 13, .7]];
function kitX(P) {
  const k = kit(P);
  // transcripts of one cell, seeded; returns [[x, y], …]
  k.tx = (cx, cy, r, n, seed) => { const R = rng(seed); return Array.from({length: n}, () => [cx + gaussIn(R) * r * .42, cy + gaussIn(R) * r * .42]); };
  k.dots = (pts, cls = "f-ink", r = 1.6) => pts.map(([x, y]) => `<circle class="${cls}" cx="${f1(x)}" cy="${f1(y)}" r="${r}"/>`).join("");
  // the tissue patch at (x, y), s = scale; mode "old" = Xenium's cells, "new" = a method's cells, "dots" = transcripts only
  k.patch = (x, y, s, mode, o = {}) => {
    let h = "";
    PATCH_CELLS.forEach(([cx, cy, r, d], i) => {
      const X = x + cx * s, Y = y + cy * s, R = r * s, pts = k.tx(X, Y, R, Math.round(14 * d), 11 + i * 7);
      if (mode === "new") h += `<path d="${blobPath(X, Y, R * .98, {seed: i + 2, wob: .12, n: 9})}" fill="${k.url("panelA")}" style="stroke:var(--accent)" stroke-width="1.3"/>`;
      if (mode === "old") h += `<path d="${blobPath(X - R * .22, Y + R * .18, R * .62, {seed: i + 5, wob: .05, n: 7})}" fill="none" style="stroke:var(--muted)" stroke-width="1.1" stroke-dasharray="3 2.5"/>`;
      h += k.dots(pts, mode === "new" ? "f-acc" : "f-ink", 1.5 * Math.min(1, s + .2));
    });
    const R = rng(97);                                // a few transcripts in no cell
    for (let i = 0; i < (o.bg ?? 10); i++) h += `<circle class="f-muted" cx="${f1(x + 8 * s + R() * 150 * s)}" cy="${f1(y + 20 * s + R() * 110 * s)}" r="${f1(1.2 * Math.min(1, s + .2))}" opacity=".7"/>`;
    return h;
  };
  // a chip with a label, x = left, y = baseline
  k.chip = (x, y, s, role = "box", o = {}) => {
    const w = o.w || Math.round(18 + s.length * (o.mono ? 6.2 : 7));
    const ink = {box: "var(--line-2)", acc: "var(--accent)", gold: "var(--gold)", warn: "var(--warn)"}[role];
    const fill = {box: "panel", acc: "panelA", gold: "panelG", warn: "panelW"}[role];
    const cls = o.mono ? "sc-mono-s" : {box: "sc-t", acc: "sc-ta", gold: "sc-tg", warn: "sc-tw"}[role];
    return `<rect x="${x}" y="${y - 14}" width="${w}" height="20" rx="10" fill="${k.url(fill)}" style="stroke:${ink}" stroke-width="1.1" ${o.dash ? 'stroke-dasharray="4 3"' : ""}/>
      ${txt(cls, x + 9, y, s)}`;
  };
  return k;
}

/* ───────────── Scenes (§6) ───────────── */
function sceneMirror() {
  const k = kitX("s1");
  let h = ARROW + k.defs;
  const files = ["transcripts.parquet", "cells.parquet", "cell_boundaries.parquet", "nucleus_boundaries.parquet", "cells.zarr.zip", "experiment.xenium", "morphology_focus/"];
  h += `<g class="ap" ${D(0)}>${k.folder(16, 40, 222, 232, "gold")}${txt("sc-tb", 30, 64, "the original bundle")}${txt("sc-ts", 30, 82, "on shared storage")}
    ${files.map((f, i) => txt("sc-mono", 30, 108 + i * 22, f)).join("")}</g>`;
  h += wire("M240 156 H300", .6);
  h += `<g class="af" ${D(0, .7)}>${txt("sc-ts", 246, 146, "copy")}</g>`;
  h += `<g class="ap" ${D(0, .9)}>${k.folder(304, 40, 240, 232, "acc")}${txt("sc-tb", 318, 64, "mirrored/<bundle>/")}${txt("sc-ts", 318, 82, "in the work directory")}
    ${files.map((f, i) => txt("sc-mono", 318, 108 + i * 22, f) + txt("sc-ta", 512, 108 + i * 22, "✓")).join("")}</g>`;
  h += `<g class="af" ${D(0, 1.6)}>${txt("sc-ts", 16, 304, "Only the files the steps read are copied, and each must exist. Every later step reads the copy;")}
    ${txt("sc-ts", 16, 320, "the Xenium Ranger import still starts from the original bundle.")}</g>`;
  return h;
}

function scenePalom() {
  const k = kitX("s2");
  let h = ARROW + k.defs;
  const tissue = (cx, cy, s, rot, cls) => `<path d="${blobPath(cx, cy, 42 * s, {seed: 4, wob: .16, n: 11, rot})}" class="${cls}"/>`;
  h += `<g class="ap" ${D(0)}>${k.panel(16, 46, 150, 150, 10, "gold")}
    <g transform="rotate(-9 91 121)">${tissue(91, 121, 1, .4, "f-gold op5")}</g>
    ${txt("sc-tg", 28, 216, "H&amp;E · moving")}${txt("sc-mono-s", 28, 234, "HE column")}</g>`;
  h += `<g class="ap" ${D(0, .4)}>${k.panel(200, 46, 150, 150, 10)}
    ${tissue(275, 121, 1, 0, "f-ink op5")}
    ${txt("sc-t", 212, 216, "morphology · reference")}${txt("sc-mono-s", 212, 234, "morphology_focus_0000")}</g>`;
  h += wire("M166 121 C182 121 182 121 196 121", .9);
  h += wire("M350 121 H386", 1.3);
  h += `<g class="ap" ${D(0, 1.5)}>${k.panel(390, 46, 150, 150, 10, "acc")}
    ${tissue(465, 121, 1, 0, "f-ink op5")}<g opacity=".55">${tissue(465, 121, 1, 0, "f-gold")}</g>
    <path d="${blobPath(465, 121, 42, {seed: 4, wob: .16, n: 11})}" fill="none" style="stroke:var(--accent)" stroke-width="1.4"/>
    ${txt("sc-ta", 402, 216, "aligned_&lt;he&gt;.ome.tif")}${txt("sc-ts", 402, 234, "on Xenium's pixel grid")}</g>`;
  h += `<g class="af" ${D(0, 2)}>${txt("sc-ts", 16, 290, "PALOM moves the H&amp;E onto the bundle's morphology image, block by block.")}
    ${txt("sc-ts", 16, 308, "Segmentation never reads it: registration only adds an image.")}</g>`;
  return h;
}

function sceneQc(P, after) {
  const k = kitX(P);
  let h = ARROW + k.defs;
  const groups = [["baseline", "cells, % unassigned"], ["clustering_stability", "ARI, silhouette, connectedness"],
                  ["region_similarity", after ? "border vs neighbours" : "nucleus vs cytoplasm, border"], ["volume", "top vs bottom (needs z)"]];
  h += `<g class="ap" ${D(0)}>${k.folder(16, 52, 132, 120, after ? "acc" : "gold")}
    ${txt("sc-tb", 30, 80, after ? "resegmented" : "input bundle")}${txt("sc-mono-s", 30, 100, after ? "bundles/…/proseg" : "Xenium's own cells")}
    ${k.patch(32, 104, .55, after ? "new" : "old", {bg: 6})}</g>`;
  h += wire("M150 112 H178", .5);
  h += `<g class="ap" ${D(0, .6)}>${k.panel(182, 34, 362, 160, 12)}${txt("sc-tb", 196, 58, "SegTraQ · --segtraq_metrics")}
    ${groups.map(([g, d], i) => `<g class="af" ${D(i, .9)}>${k.chip(196, 88 + i * 28, g, "acc", {mono: true, w: 152})}${txt("sc-ts", 358, 88 + i * 28, d)}</g>`).join("")}</g>`;
  h += `<g class="ap" ${D(0, 1.6)}>${k.file(182, 212, 170, 58, "acc")}${txt("sc-mono-s", 194, 236, after ? "<id>_<method>_" : "<id>_")}${txt("sc-mono-s", 194, 254, "baseline_summary.json …")}</g>`;
  h += `<g class="ap" ${D(0, 1.8)}>${k.file(374, 212, 170, 58, "acc")}${txt("sc-mono-s", 386, 236, "multiqc_report.html")}${txt("sc-ts", 386, 254, after ? "one per method" : "all input bundles")}</g>`;
  h += `<g class="af" ${D(0, 2.2)}>${txt("sc-ts", 16, 300, after ? "Nuclei are left out after the import (--nucleus_shapes_key None), so every method is measured alike."
                                                           : "--run_qc true turns on every group and MultiQC; --segtraq_metrics picks groups on their own.")}</g>`;
  return h;
}
const sceneQcBefore = () => sceneQc("s3", false);
const sceneQcAfter = () => sceneQc("s7", true);

function sceneResegCells() {
  const k = kitX("s4");
  let h = ARROW + k.defs;
  h += `<g class="ap" ${D(0)}>${k.panel(16, 30, 190, 170, 12)}${k.patch(24, 30, 1, "old")}${txt("sc-t", 28, 220, "Xenium's cells")}
    ${txt("sc-ts", 28, 236, "transcripts fall outside")}</g>`;
  h += wire("M208 115 H246", .7);
  h += `<g class="af" ${D(0, .8)}>${txt("sc-mono-s", 212, 106, "proseg")}</g>`;
  h += `<g class="ap" ${D(0, 1)}>${k.panel(250, 30, 190, 170, 12, "acc")}${k.patch(258, 30, 1, "new")}${txt("sc-ta", 262, 220, "proseg's cells")}
    ${txt("sc-ts", 262, 236, "each transcript assigned")}</g>`;
  h += `<g class="af" ${D(0, 1.5)}>${txt("sc-ts", 456, 60, "one task per")}${txt("sc-ts", 456, 76, "bundle × method")}
    ${k.folder(456, 98, 88, 40, "acc")}${txt("sc-mono-s", 466, 124, "proseg")}${k.folder(456, 156, 88, 40)}${txt("sc-mono-s", 466, 182, "cellpose")}</g>`;
  const tm = ["proseg", "segger", "baysor_segfree", "baysor_run"], im = ["cellpose", "stardist", "instanseg"];
  h += `<g class="af" ${D(0, 1.9)}>${txt("sc-ts", 16, 272, "from transcripts")}
    ${tm.map((m, i) => k.chip([110, 170, 234, 346][i], 276, m, m === "proseg" ? "acc" : "box", {mono: true})).join("")}
    ${txt("sc-ts", 16, 310, "from the image")}${im.map((m, i) => k.chip([110, 186, 262][i], 314, m, "box", {mono: true})).join("")}</g>`;
  return h;
}

function sceneResegNuclei() {
  const k = kitX("s4b");
  let h = ARROW + k.defs;
  h += `<g class="ap" ${D(0)}>${k.panel(16, 36, 170, 160, 12)}
    ${[[60, 80, 15, 1], [120, 72, 13, 3], [86, 136, 16, 5], [150, 140, 12, 7]].map(([x, y, r, s]) => k.cell(x, y, r, 1, s)).join("")}
    ${txt("sc-t", 28, 216, "morphology image")}${txt("sc-mono-s", 28, 234, "cellpose · stardist")}</g>`;
  h += wire("M188 116 H226", .7);
  h += `<g class="ap" ${D(0, .9)}>${k.file(230, 70, 128, 92, "acc")}${txt("sc-mono-s", 242, 96, "nuclei polygons")}${txt("sc-ts", 242, 118, "pixels → microns")}${txt("sc-ts", 242, 136, "when cells are µm")}</g>`;
  h += wire("M360 96 C380 96 380 70 396 70", 1.3) + wire("M360 136 C380 136 380 176 396 176", 1.4);
  h += `<g class="ap" ${D(0, 1.6)}>${k.panel(400, 40, 144, 64, 10, "acc")}${txt("sc-ta", 412, 64, "✓ --cells import")}${txt("sc-ts", 412, 84, "cells + these nuclei")}</g>`;
  h += `<g class="ap" ${D(0, 1.8)}>${k.panel(400, 144, 144, 64, 10, "warn", {})}${txt("sc-tw", 412, 168, "! transcript")}${txt("sc-tw", 412, 186, "assignment: none")}</g>`;
  h += `<g class="af" ${D(0, 2.2)}>${txt("sc-ts", 16, 286, "With the default none, the --cells imports take the bundle's own nuclei from cells.zarr.zip.")}
    ${txt("sc-ts", 16, 304, "Xenium Ranger can't add nuclei to a transcript-assignment import, so they skip it.")}</g>`;
  return h;
}

function sceneHulls() {
  const k = kitX("s5");
  let h = ARROW + k.defs;
  const pts = k.tx(140, 140, 80, 34, 31), tool = blobPath(126, 148, 40, {seed: 3, wob: .1, n: 8});
  const out = pts.filter(([x, y]) => Math.hypot((x - 126) / 1.05, y - 148) > 38);
  h += `<g class="ap" ${D(0)}>${k.panel(16, 34, 250, 220, 12)}
    <path d="${tool}" fill="none" style="stroke:var(--muted)" stroke-width="1.3" stroke-dasharray="4 3"/>${k.dots(pts, "f-ink", 2.4)}
    ${out.map(([x, y]) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="5" fill="none" style="stroke:var(--warn)" stroke-width="1.1"/>`).join("")}
    ${txt("sc-ts", 28, 276, "the tool's polygon: ")}${txt("sc-tw", 132, 276, `${out.length} counted transcripts outside`)}</g>`;
  h += wire("M268 144 H300", .9);
  const hull = blobPath(140, 140, 54, {seed: 9, wob: .14, n: 10});
  h += `<g class="ap" ${D(0, 1.1)}>${k.panel(304, 34, 240, 220, 12, "acc")}
    <g transform="translate(284 0)"><path d="${hull}" fill="${k.url("panelA")}" style="stroke:var(--accent)" stroke-width="1.6"/>${k.dots(pts, "f-acc", 2.4)}</g>
    ${txt("sc-ta", 316, 276, "the hull: all inside")}</g>`;
  h += `<g class="af" ${D(0, 1.8)}>${txt("sc-ts", 16, 302, "A concave hull of the cell's transcripts at their observed positions,")}
    ${txt("sc-ts", 16, 318, "buffered by 0.25 µm, then simplified by at most 0.125 µm.")}</g>`;
  return h;
}

function sceneImport() {
  const k = kitX("s6");
  let h = ARROW + k.defs;
  h += `<g class="ap" ${D(0)}>${k.folder(16, 38, 140, 64, "gold")}${txt("sc-tb", 30, 66, "original bundle")}${txt("sc-mono-s", 30, 86, "xenium_exp")}</g>`;
  h += `<g class="ap" ${D(0, .2)}>${k.file(16, 120, 140, 58, "gold")}${txt("sc-mono-s", 28, 144, "assignment .csv")}${txt("sc-ts", 28, 162, "transcript → cell")}</g>`;
  h += `<g class="ap" ${D(0, .3)}>${k.file(16, 194, 140, 58, "gold")}${txt("sc-mono-s", 28, 218, "hulls .geojson")}${txt("sc-ts", 28, 236, "--viz-polygons")}</g>`;
  h += wire("M158 70 C176 70 176 140 192 140", .7) + wire("M158 149 H192", .75) + wire("M158 223 C176 223 176 156 192 156", .8);
  h += `<g class="ap" ${D(0, 1)}>${k.panel(196, 96, 152, 104, 12)}${txt("sc-mono-s", 208, 120, "xeniumranger")}${txt("sc-mono-s", 208, 136, "import-segmentation")}
    ${txt("sc-ts", 208, 160, "--transcript-assignment")}${txt("sc-ts", 208, 178, "--units microns")}</g>`;
  h += wire("M350 148 H380", 1.4);
  h += `<g class="ap" ${D(0, 1.6)}>${k.folder(384, 52, 160, 190, "acc")}${txt("sc-mono-s", 396, 76, "bundles/sample_1/")}${txt("sc-mono-s", 396, 92, "  proseg/")}
    ${["cells.parquet", "cell_feature_matrix.h5", "cell_boundaries.parquet", "transcripts.parquet", "experiment.xenium"].map((f, i) => txt("sc-mono-s", 396, 120 + i * 20, f)).join("")}
    ${txt("sc-ta", 396, 226, "→ Xenium Explorer")}</g>`;
  h += `<g class="af" ${D(0, 2.1)}>${txt("sc-ts", 16, 286, "Image methods go in with --cells polygons (pixels) and nuclei instead; --xr_import_mode both")}
    ${txt("sc-ts", 16, 304, "imports a transcript method both ways, the assignment bundle suffixed _ta.")}</g>`;
  return h;
}

function sceneTypes() {
  const k = kitX("s8");
  let h = ARROW + k.defs;
  const types = [["T cell", 1], ["Fibroblast", 2], ["Epithelial", 1]];
  h += `<g class="ap" ${D(0)}>${k.file(16, 40, 156, 196, "gold")}${txt("sc-mono", 28, 66, "reference.h5ad")}${txt("sc-ts", 28, 84, "obs['cell_type']")}
    ${types.map(([t, ty], i) => k.cell(46, 120 + i * 40, 12, ty, i + 2) + txt("sc-t", 66, 124 + i * 40, t)).join("")}</g>`;
  h += wire("M174 138 H212", .7);
  h += `<g class="ap" ${D(0, .9)}>${k.panel(216, 54, 120, 90, 10)}${txt("sc-tb", 228, 80, "Tangram")}${txt("sc-ts", 228, 100, "maps reference")}${txt("sc-ts", 228, 116, "cells onto space")}</g>`;
  h += `<g class="ap" ${D(0, 1)}>${k.panel(216, 158, 120, 78, 10)}${txt("sc-tb", 228, 184, "DOTPY")}${txt("sc-ts", 228, 204, "optimal transport")}</g>`;
  h += wire("M338 100 C352 100 352 138 366 138", 1.3) + wire("M338 196 C352 196 352 150 366 150", 1.35);
  const cl = ["panelA", "panelG", "panel"];
  h += `<g class="ap" ${D(0, 1.6)}>${k.panel(370, 40, 174, 196, 12, "acc")}
    ${PATCH_CELLS.map(([cx, cy, r], i) => `<path d="${blobPath(386 + cx * .9, 56 + cy * 1.05, r * .9, {seed: i + 2, wob: .12, n: 9})}" fill="${k.url(cl[i % 3])}" style="stroke:var(--accent)" stroke-width="1.1"/>`).join("")}
    ${txt("sc-ta", 384, 222, "a type per cell")}</g>`;
  h += `<g class="af" ${D(0, 2.1)}>${txt("sc-ts", 16, 276, "Reference: the manifest's ref_h5ad for the sample, else --ref_h5ad; with neither, the sample is skipped.")}
    ${txt("sc-ts", 16, 294, "Tangram writes its types back into the bundle; DOTPY writes weights and annotations.")}</g>`;
  return h;
}

function sceneExport() {
  const k = kitX("s9");
  let h = ARROW + k.defs;
  h += `<g class="ap" ${D(0)}>${k.folder(16, 90, 130, 80, "gold")}${txt("sc-tb", 30, 118, "resegmented")}${txt("sc-tb", 30, 136, "bundle")}</g>`;
  h += wire("M148 132 H180", .6);
  h += `<g class="ap" ${D(0, .8)}>${k.file(184, 86, 140, 92, "box", {dash: true})}${txt("sc-mono", 196, 112, "<id>.h5ad")}${txt("sc-ts", 196, 134, "spatialdata-io")}${txt("sc-ts", 196, 152, "not published")}</g>`;
  h += wire("M326 112 C344 112 344 74 360 74", 1.3) + wire("M326 152 C344 152 344 190 360 190", 1.4);
  h += `<g class="ap" ${D(0, 1.6)}>${k.panel(364, 40, 180, 72, 10, "acc")}${txt("sc-ta", 376, 64, "TERRA")}${txt("sc-ts", 376, 84, "--run_terra · GPU")}${txt("sc-ts", 376, 100, "work in progress")}</g>`;
  h += `<g class="ap" ${D(0, 1.8)}>${k.panel(364, 154, 180, 72, 10, "acc")}${txt("sc-ta", 376, 178, "NicheCompass")}${txt("sc-ts", 376, 198, "--run_nichecompass")}${txt("sc-ts", 376, 214, "four keys required")}</g>`;
  h += `<g class="af" ${D(0, 2.3)}>${txt("sc-ts", 16, 276, "--export_spatialdata true also writes a .zarr, but main.nf doesn't publish the export: only TERRA's")}
    ${txt("sc-ts", 16, 294, "and NicheCompass' results reach --out_dir.")}</g>`;
  return h;
}

function sceneSegger() {
  const k = kitX("s10");
  let h = ARROW + k.defs;
  h += `<g class="ap" ${D(0)}>${k.folder(16, 70, 140, 110, "gold")}${txt("sc-tb", 30, 98, "bundle")}${k.patch(30, 96, .5, "dots", {bg: 5})}</g>`;
  h += wire("M158 126 H190", .6);
  h += `<g class="ap" ${D(0, .8)}>${k.panel(194, 80, 150, 92, 12)}${txt("sc-tb", 206, 106, "Segger")}${txt("sc-mono-s", 206, 126, "SEGGER_SEGMENT")}${txt("sc-ts", 206, 146, "1 GPU")}</g>`;
  h += wire("M346 126 H376", 1.4);
  h += `<g class="ap" ${D(0, 1.6)}>${k.folder(380, 52, 164, 156, "acc")}${txt("sc-mono-s", 392, 78, "<id>_segger_export/")}
    ${["adata.h5ad", "cell_boundaries.parquet", "xenium_cell_", "  boundaries.geojson", "xenium_transcript_", "  assignment.csv"].map((f, i) => txt("sc-mono-s", 392, 102 + i * 17, f)).join("")}</g>`;
  h += `<g class="af" ${D(0, 2.1)}>${txt("sc-ts", 16, 276, "No Xenium Ranger import and no QC: the export already holds what an import would need.")}</g>`;
  return h;
}

function sceneOmero() {
  const k = kitX("s11");
  let h = ARROW + k.defs;
  h += `<g class="ap" ${D(0)}>${k.folder(16, 52, 120, 70, "gold")}${txt("sc-tb", 28, 80, "bundle")}${txt("sc-mono-s", 28, 100, "--xenium_bundle")}</g>`;
  h += `<g class="ap" ${D(0, .2)}>${k.panel(16, 156, 120, 64, 10, "gold")}${txt("sc-tg", 28, 180, "OMERO image")}${txt("sc-mono-s", 28, 200, "--omero_image_id")}</g>`;
  h += wire("M138 88 H168", .6) + wire("M138 188 C156 188 156 100 168 100", .7);
  const step = (x, lab, f, d) => `<g class="ap" ${D(0, d)}>${k.panel(x, 64, 104, 62, 10)}${txt("sc-t", x + 12, 88, lab)}${txt("sc-mono-s", x + 12, 108, f)}</g>`;
  h += step(172, "integrate", "clusters.csv", 1) + wire("M278 95 H298", 1.3) + step(302, "integrate", "annot.h5ad", 1.4);
  h += wire("M408 95 H426", 1.7);
  h += `<g class="ap" ${D(0, 1.9)}>${k.file(430, 52, 114, 86, "acc")}${txt("sc-mono-s", 442, 80, "&lt;sample&gt;.h5ad")}${txt("sc-ts", 442, 100, "or .zarr")}</g>`;
  h += `<g class="af" ${D(0, 2.3)}>${txt("sc-ts", 16, 262, "Each analysis file is added to the result of the one before, in the order given.")}
    ${txt("sc-ts", 16, 280, "With an OMERO image ID, the bundle is copied first and the image's annotations exported into it.")}</g>`;
  return h;
}

function sceneInSheet() {
  const k = kitX("si");
  let h = ARROW + k.defs;
  const cols = [["id", "sample_1"], ["xenium_exp", "/path/…/sample_1"], ["HE", "/path/…/sample_1.ndpi"], ["ref_h5ad", "/path/…/sample_1.h5ad"]];
  h += `<g class="ap" ${D(0)}>${k.file(16, 34, 250, 200, "gold")}${txt("sc-mono", 30, 62, "manifest.csv · one row")}
    ${cols.map(([c, v], i) => txt("sc-mono", 30, 96 + i * 34, c) + txt("sc-mono-s", 30, 112 + i * 34, v)).join("")}</g>`;
  const dst = [[56, "names its tasks and files"], [100, "Xenium bundle → every step"], [140, "H&amp;E → PALOM"], [184, "reference → Tangram, DOTPY"]];
  dst.forEach(([y, t], i) => {
    h += wire(`M268 ${104 + i * 34} C290 ${104 + i * 34} 290 ${y} 310 ${y}`, .7 + i * .15);
    h += `<g class="ap" ${D(i, .9)}>${k.chip(314, y + 5, t, i === 1 ? "acc" : "box")}</g>`;
  });
  h += `<g class="af" ${D(0, 1.8)}>${txt("sc-ts", 16, 270, "Only xenium_exp is required. id defaults to the bundle's folder name, sample_id to id.")}
    ${txt("sc-ts", 16, 288, "Each row then runs once per method in --segmentation_methods.")}</g>`;
  return h;
}

function sceneInRef() {
  const k = kitX("sr");
  let h = ARROW + k.defs;
  h += `<g class="ap" ${D(0)}>${k.file(16, 40, 200, 180, "gold")}${txt("sc-mono", 30, 66, "reference.h5ad")}${txt("sc-ts", 30, 88, "obs['cell_type']")}
    ${[["T cell", 1], ["Fibroblast", 2], ["Epithelial", 1]].map(([t, ty], i) => k.cell(50, 122 + i * 34, 11, ty, i + 4) + txt("sc-t", 70, 126 + i * 34, t)).join("")}</g>`;
  h += wire("M218 92 H262", .8) + wire("M218 168 H262", .9);
  h += `<g class="ap" ${D(0, 1)}>${k.chip(266, 97, "a row's own ref_h5ad", "acc")}${txt("sc-ts", 266, 124, "wins, for that sample")}</g>`;
  h += `<g class="ap" ${D(0, 1.2)}>${k.chip(266, 173, "--ref_h5ad", "gold")}${txt("sc-ts", 266, 200, "every other sample")}</g>`;
  h += `<g class="af" ${D(0, 1.8)}>${txt("sc-ts", 16, 266, "Neither: Tangram and DOTPY skip the sample and log it.")}</g>`;
  return h;
}

/* ───────────── The intro's four beats (§11) ───────────── */
function journeySvg() {
  const PW = 292, PH = 210, X = i => i * 316, k = kitX("j");
  let h = `<defs><marker id="jarr" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6.5" markerHeight="6.5" orient="auto"><path d="M0 0 L8 4 L0 8 z" fill="var(--line-2)"/></marker></defs>` + k.defs;
  const beats = [["A Xenium bundle", "Transcripts and the cells Xenium drew;", "some transcripts land outside them."],
                 ["Cells, drawn again", "Each method you pick redraws the cells,", "every bundle in parallel."],
                 ["Back into a bundle", "Xenium Ranger rebuilds a real bundle", "around the new cells, one per method."],
                 ["Checked and analysed", "SegTraQ before and after; cell types,", "TERRA and niches if you ask."]];
  const draw = [
    x => k.patch(x + 60, x === 0 ? 40 : 40, 1.05, "old"),
    x => k.patch(x + 60, 40, 1.05, "new"),
    x => k.folder(x + 30, 62, 232, 122, "acc") + txt("sc-mono", x + 44, 88, "bundles/sample_1/") +
      ["proseg/", "cellpose/"].map((f, i) => txt("sc-mono", x + 60, 112 + i * 20, f)).join("") + txt("sc-mono", x + 44, 166, "bundles.csv"),
    x => k.panel(x + 20, 56, 120, 122, 10) + txt("sc-tb", x + 32, 80, "SegTraQ") + txt("sc-ts", x + 32, 100, "before") + txt("sc-ts", x + 32, 116, "after, per method") +
      k.panel(x + 152, 56, 120, 122, 10, "acc") + txt("sc-ta", x + 164, 80, "downstream") + txt("sc-ts", x + 164, 100, "Tangram, DOTPY") + txt("sc-ts", x + 164, 116, "TERRA, niches"),
  ];
  beats.forEach(([t, c1, c2], i) => {
    h += `<g><rect class="j-panel" x="${X(i)}" y="0" width="${PW}" height="${PH}" rx="14"/>
      <text class="j-num" x="${X(i) + 16}" y="31">${i + 1}</text><text class="j-title" x="${X(i) + 36}" y="29">${t}</text>
      ${draw[i](X(i))}</g>
      <g><text class="j-cap" x="${X(i) + 4}" y="236">${c1}</text><text class="j-cap" x="${X(i) + 4}" y="254">${c2}</text></g>`;
    if (i < 3) h += `<path class="j-arrow" d="M${X(i) + PW + 4} 110 H${X(i + 1) - 5}" marker-end="url(#jarr)"/>`;
  });
  return h;
}

/* ───────────── The operation motif (§11): tissue cut into cells, one of them redrawn ─────────────
   Packed neighbour cells (grey, with their transcripts) round one cell drawn in the accent around its own
   transcripts: segmentation in context. One list of shapes in the glyph's 40 × 44 box draws both sizes. */
const motifEll = (cx, cy, rx, ry) => { const a = rx * .5523, b = ry * .5523;
  return `M${cx} ${cy - ry} C${cx + a} ${cy - ry} ${cx + rx} ${cy - b} ${cx + rx} ${cy} C${cx + rx} ${cy + b} ${cx + a} ${cy + ry} ${cx} ${cy + ry} ` +
         `C${cx - a} ${cy + ry} ${cx - rx} ${cy + b} ${cx - rx} ${cy} C${cx - rx} ${cy - b} ${cx - a} ${cy - ry} ${cx} ${cy - ry} Z`; };
const MOTIF_NEIGHBOURS = [[8.5, 10, 7.5, 6.5], [31, 9.5, 7, 6.3], [33.5, 27, 5, 7.3], [21, 38.5, 8, 5], [6, 27.5, 5.5, 7.5]].map(e => motifEll(...e));
const MOTIF_CELL = "M20.5 13.5 C26.5 13.2 29.5 17.5 29 23 C28.6 28.5 25 31.5 20 31.2 C14.5 31 11.5 27 12 22 C12.4 17 15 13.7 20.5 13.5 Z";
const MOTIF_GREY = [[6, 8.5], [10, 6.5], [31, 7], [35, 10], [35, 25], [34.5, 30], [18.5, 40.5], [24.5, 40], [4.5, 25], [5.5, 31]];
const MOTIF_DOTS = [[17, 18], [22.5, 17], [25.5, 21.5], [19.5, 22.5], [16, 26], [22, 27]];
function motifGlyph() {
  return `<svg class="motif" viewBox="0 0 40 44" aria-hidden="true">
    ${MOTIF_NEIGHBOURS.map(d => `<path class="mg-op" d="${d}"/>`).join("")}<path class="mg-new" d="${MOTIF_CELL}"/>
    ${MOTIF_GREY.map(([x, y]) => `<circle class="mg-in" cx="${x}" cy="${y}" r="1.3"/>`).join("")}
    ${MOTIF_DOTS.map(([x, y]) => `<circle class="mg-pass" cx="${x}" cy="${y}" r="1.6"/>`).join("")}</svg>`;
}
function motifMark() {                             // the same, large and refined-flat beside the hero (glyph × 6.4); builds once
  const P = "mot", S = 6.4, X = x => 32 + x * S, Y = y => 6 + y * S, k = kitX(P);
  const big = d => d.replace(/(-?\d+(\.\d+)?) (-?\d+(\.\d+)?)/g, (_, a, __, b) => `${f1(X(+a))} ${f1(Y(+b))}`);
  const lifted = (d, paint) => `<path d="${big(d)}" transform="translate(2 4)" style="fill:var(--ill-shade);opacity:var(--ill-shade-o)" filter="url(#${P}-lift)"/><path d="${big(d)}" ${paint}/>`;
  const dot = (pts, r, paint) => pts.map(([x, y]) => `<circle cx="${f1(X(x))}" cy="${f1(Y(y))}" r="${f1(r * 4.7)}" ${paint}/>`).join("");
  return `<svg class="motif-mark" viewBox="0 0 320 290" aria-hidden="true">${k.defs}
    <g class="ap" style="animation-delay:.05s">${MOTIF_NEIGHBOURS.map(d => lifted(d, `fill="${k.url("panel")}" style="stroke:var(--line-2)" stroke-width="2.6"`)).join("")}
      ${dot(MOTIF_GREY, 1.3, `style="fill:color-mix(in srgb, var(--ink-2) 45%, var(--surface))"`)}</g>
    <g class="ap" style="animation-delay:.45s">${lifted(MOTIF_CELL, `fill="${k.url("panelA")}" style="stroke:var(--accent)" stroke-width="3" stroke-linejoin="round"`)}</g>
    <g class="ap" style="animation-delay:.75s">${dot(MOTIF_DOTS, 1.6, `fill="${k.url("dot")}"`)}</g></svg>`;
}
