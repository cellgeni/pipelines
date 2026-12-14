/* PaSTa: drawings. Scenes (one per step, part or input, §6), the intro's four beats and the operation motif
   (§11). Built with kit(P) from framework/src/lib.js, plus kitP below: microscope frames with tissue and spots,
   cells with outlines, a cycles × channels grid, and chips. */

const txt = (cls, x, y, s, extra = "") => `<text class="${cls}" x="${x}" y="${y}" ${extra}>${s}</text>`;

/* ───────────── Kit additions ───────────── */
// Cells of a small patch of tissue, in a 150 × 120 box: [cx, cy, r]
const PATCH = [[36, 34, 17], [84, 28, 15], [128, 40, 16], [52, 82, 18], [104, 84, 17], [140, 96, 12]];
function kitP(P) {
  const k = kit(P);
  // seeded points in a box
  k.pts = (x, y, w, h, n, seed) => { const R = rng(seed); return Array.from({length: n}, () => [x + 4 + R() * (w - 8), y + 4 + R() * (h - 8)]); };
  k.dots = (pts, cls = "f-acc", r = 2) => pts.map(([x, y]) => `<circle class="${cls}" cx="${f1(x)}" cy="${f1(y)}" r="${r}"/>`).join("");
  // a microscope frame: a panel with the tissue's cells faintly drawn (s = scale, dx/dy/rot = where the slide sat)
  k.frame = (x, y, w, h, role = "box", o = {}) => {
    const s = o.s ?? w / 160, dx = o.dx || 0, dy = o.dy || 0, rot = o.rot || 0, cx = x + w / 2, cy = y + h / 2;
    let h2 = k.panel(x, y, w, h, 8, role, o);
    if (o.tissue !== false) h2 += `<g transform="rotate(${rot} ${f1(cx)} ${f1(cy)}) translate(${f1(dx)} ${f1(dy)})">${PATCH.map(([px, py, r], i) =>
      `<path d="${blobPath(x + (5 + px) * s, y + (6 + py) * s * (h / w) * 1.25, r * s * .82, {seed: i + 3, wob: .1, n: 9})}" class="${o.cls || "f-line"}" opacity="${o.op ?? .55}"/>`).join("")}</g>`;
    return h2;
  };
  // a cell outline (segmentation result)
  k.outline = (cx, cy, r, seed, role = "acc", o = {}) => `<path d="${blobPath(cx, cy, r, {seed, wob: .12, n: 9})}" fill="${o.fill === false ? "none" : k.url(role === "acc" ? "panelA" : "panel")}" style="stroke:${role === "acc" ? "var(--accent)" : "var(--line-2)"}" stroke-width="${o.sw || 1.3}" ${o.dash ? 'stroke-dasharray="4 3"' : ""}/>`;
  // a chip with a label, x = left, y = baseline
  k.chip = (x, y, s, role = "box", o = {}) => {
    const w = o.w || Math.round(18 + s.replace(/&[a-z]+;/g, "_").length * (o.mono ? 6.1 : 6.6));
    const ink = {box: "var(--line-2)", acc: "var(--accent)", gold: "var(--gold)", warn: "var(--warn)"}[role];
    const fill = {box: "panel", acc: "panelA", gold: "panelG", warn: "panelW"}[role];
    const cls = o.mono ? "sc-mono-s" : {box: "sc-t", acc: "sc-ta", gold: "sc-tg", warn: "sc-tw"}[role];
    return `<rect x="${x}" y="${y - 14}" width="${w}" height="20" rx="10" fill="${k.url(fill)}" style="stroke:${ink}" stroke-width="1.1" ${o.dash ? 'stroke-dasharray="4 3"' : ""}/>
      ${txt(cls, x + 9, y, s)}`;
  };
  // a cycles × channels grid of brightness: on = [[row, col], …] lit in the accent, the rest faint
  k.grid = (x, y, rows, cols, on, c = 14, o = {}) => {
    let h2 = "";
    for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
      const lit = on.some(([a, b]) => a === r && b === q);
      h2 += `<rect x="${x + q * (c + 3)}" y="${y + r * (c + 3)}" width="${c}" height="${c}" rx="2.5" ${lit ? `fill="${k.url(o.gold ? "dotG" : "dot")}"` : 'class="sc-track"'}/>`;
    }
    return h2;
  };
  return k;
}
// the spots of one patch: a few per cell, seeded, and some on no cell
const patchSpots = (x, y, s, seed, nPer = 3, nOut = 5) => {
  const R = rng(seed), out = [];
  PATCH.forEach(([px, py, r]) => { for (let i = 0; i < nPer; i++) { const a = R() * 6.283, d = R() * r * .75;
    out.push([x + (px + Math.cos(a) * d) * s, y + (py + Math.sin(a) * d) * s, true]); } });
  for (let i = 0; i < nOut; i++) out.push([x + (8 + R() * 140) * s, y + (6 + R() * 110) * s, false]);
  return out;
};

/* ───────────── Scenes (§6) ───────────── */
function sceneRegMa() {
  const k = kitP("s1");
  let h = ARROW + k.defs;
  const cyc = [["cycle 1 · reference", 0, 0, 0], ["cycle 2", 9, -6, 5], ["cycle 3", -7, 8, -6]];
  cyc.forEach(([lab, dx, dy, rot], i) => {
    h += `<g class="ap" ${D(i)}>${k.frame(16, 30 + i * 84, 112, 64, "gold", {dx, dy, rot, cls: "f-gold", op: .5})}${txt(i ? "sc-ts" : "sc-tg", 16, 108 + i * 84, lab)}</g>`;
  });
  h += wire("M128 62 C160 62 160 128 214 128", .5) + wire("M128 146 H214", .55) + wire("M128 230 C160 230 160 164 214 164", .6);
  h += `<g class="ap" ${D(0, .9)}>${k.panel(218, 88, 138, 44, 10)}${txt("sc-tb", 230, 108, "feature registration")}${txt("sc-ts", 230, 124, "linear · tiles of 2000 px")}</g>`;
  h += wire("M287 132 V150", 1.2);
  h += `<g class="ap" ${D(0, 1.3)}>${k.panel(218, 154, 138, 44, 10)}${txt("sc-tb", 230, 174, "optical flow")}${txt("sc-ts", 230, 190, "local · full resolution")}</g>`;
  h += wire("M358 176 H390", 1.6);
  h += `<g class="ap" ${D(0, 1.9)}>${k.frame(394, 110, 150, 96, "acc", {cls: "f-acc", op: .3})}${k.frame(394, 110, 150, 96, "acc", {cls: "f-acc", op: .25, flat: true})}
    ${txt("sc-ta", 394, 226, "one aligned stack")}${txt("sc-mono-s", 394, 242, "…_reg_result_stack.tif")}</g>`;
  h += `<g class="af" ${D(0, 2.3)}>${txt("sc-ts", 180, 290, "Every cycle is matched to cycle 1 on its DAPI")}${txt("sc-ts", 180, 306, "channel; the stack holds every cycle's channels.")}</g>`;
  return h;
}

function sceneRegValis() {
  const k = kitP("s1b");
  let h = ARROW + k.defs;
  h += `<g class="ap" ${D(0)}>${k.frame(16, 40, 120, 70, "gold", {cls: "f-gold", op: .5})}${txt("sc-tg", 16, 128, "first image · reference")}</g>`;
  h += `<g class="ap" ${D(0, .2)}>${k.frame(16, 152, 120, 70, "box", {dx: 8, rot: 7})}${k.frame(28, 164, 120, 70, "box", {dx: -6, rot: -5})}${txt("sc-ts", 16, 254, "the rest · moving")}</g>`;
  h += wire("M138 76 C160 76 160 124 180 124", .7) + wire("M150 196 C166 196 166 140 180 140", .75);
  ["register", "warp", "merge"].forEach((s, i) => { h += `<g class="ap" ${D(i, 1, .25)}>${k.chip(184 + i * 74, 138, s, i === 2 ? "acc" : "box", {w: 64})}</g>`; });
  h += wire("M248 132 H258", 1.1) + wire("M322 132 H332", 1.35);
  h += wire("M398 132 H420", 1.7);
  h += `<g class="ap" ${D(0, 1.9)}>${k.frame(424, 82, 120, 100, "acc", {cls: "f-acc", op: .35})}${txt("sc-mono-s", 424, 200, "&lt;id&gt;_merged.ome.tiff")}</g>`;
  h += `<g class="ap" ${D(0, 2.1)}>${k.file(254, 190, 140, 46, "gold", {dash: true})}${txt("sc-mono-s", 266, 212, "channel_names.json")}${txt("sc-ts", 266, 228, "optional")}</g>`;
  h += wire("M324 190 V152", 2.2);
  h += `<g class="af" ${D(0, 2.5)}>${txt("sc-ts", 16, 300, "reference_cycle and reference_channel aren't read: VALIS always registers to the first image.")}</g>`;
  return h;
}

function sceneSegment() {
  const k = kitP("s2");
  let h = ARROW + k.defs;
  h += `<g class="ap" ${D(0)}>${k.frame(16, 40, 180, 150, "box", {s: 1.1, op: .6})}
    ${[76, 136].map(x => `<path d="M${x} 40 V190" class="sc-cut"/>`).join("")}${[90, 140].map(y => `<path d="M16 ${y} H196" class="sc-cut"/>`).join("")}
    ${txt("sc-t", 16, 210, "the image, cut into tiles")}${txt("sc-mono-s", 16, 226, "tile-2d-image")}</g>`;
  h += wire("M198 115 H232", .7);
  h += `<g class="ap" ${D(0, .9)}>${k.panel(236, 56, 128, 118, 10)}
    ${[[268, 92, 17], [318, 86, 15], [288, 140, 18], [340, 140, 13]].map(([x, y, r], i) => k.outline(x, y, r, i + 2)).join("")}
    ${txt("sc-ta", 236, 194, "one tile · Cellpose")}${txt("sc-ts", 236, 210, "a GPU task per tile")}</g>`;
  h += wire("M366 115 H392", 1.5);
  h += `<g class="ap" ${D(0, 1.8)}>${k.panel(396, 40, 148, 150, 10, "acc")}
    ${PATCH.map(([x, y, r], i) => k.outline(404 + x * .85, 52 + y * 1.05, r * .85, i + 2)).join("")}
    ${txt("sc-ta", 396, 210, "merge-polygons")}${txt("sc-mono-s", 396, 226, "&lt;id&gt;_merged.geojson")}</g>`;
  h += `<g class="af" ${D(0, 2.2)}>${txt("sc-ts", 16, 266, "--segmentation_method")}
    ${["CELLPOSE", "STARDIST", "INSTANSEG", "DEEPCELL"].map((m, i) => k.chip(150 + i * 92, 270, m, i ? "box" : "acc", {mono: true, w: 84})).join("")}
    ${txt("sc-ts", 16, 306, "Cellpose runs once per tile and value of cell_diameters (default 30 px).")}</g>`;
  return h;
}

function sceneSpots() {
  const k = kitP("s3");
  let h = ARROW + k.defs;
  [["ch 1", 7], ["ch 2", 19]].forEach(([c, seed], i) => {
    const y = 36 + i * 116;
    h += `<g class="ap" ${D(i, 0, .3)}>${k.frame(16, y, 150, 92, "box", {op: .35})}${k.dots(k.pts(16, y, 150, 92, 22, seed), "f-acc", 2.2)}
      ${txt("sc-ta", 176, y + 50, c)}</g>`;
  });
  h += wire("M206 82 C226 82 226 128 244 128", .8) + wire("M206 198 C226 198 226 144 244 144", .85);
  h += `<g class="ap" ${D(0, 1.1)}>${k.panel(248, 100, 110, 72, 10)}${txt("sc-tb", 260, 124, "Spotiflow")}${txt("sc-ts", 260, 142, "tile × channel")}${txt("sc-mono-s", 260, 160, "model: general")}</g>`;
  h += wire("M360 136 H382", 1.5);
  const rows = [["feature_name", "x_int", "y_int"], ["…_ch_1", "1103", "12"], ["…_ch_1", "5520", "13"], ["…_ch_2", "1104", "12"]];
  h += `<g class="ap" ${D(0, 1.8)}>${k.file(386, 64, 158, 144, "acc")}${txt("sc-mono-s", 398, 88, "merged_peaks.csv")}
    ${rows.map((r, i) => [398, 470, 510].map((x, j) => txt(i ? "sc-mono-s" : "sc-ts", x, 116 + i * 22, r[j])).join("")).join("")}</g>`;
  h += `<g class="af" ${D(0, 2.2)}>${txt("sc-ts", 16, 292, "A spot is only a position here. Peaks are merged per channel, then into one table per sample.")}</g>`;
  return h;
}

function sceneProfile() {
  const k = kitP("s4");
  let h = ARROW + k.defs;
  h += `<g class="ap" ${D(0)}>${k.frame(16, 44, 150, 120, "box", {op: .4})}${k.dots(k.pts(16, 44, 150, 120, 14, 5), "f-muted", 2)}
    <circle cx="92" cy="102" r="9" fill="none" style="stroke:var(--accent)" stroke-width="1.6"/><circle cx="92" cy="102" r="2.6" class="f-acc"/>
    ${txt("sc-t", 16, 186, "one peak, at its pixel")}${txt("sc-mono-s", 16, 202, "y_int, x_int")}</g>`;
  h += wire("M168 104 H206", .7);
  const on = [[1, 0], [3, 1], [0, 2], [2, 3], [1, 4], [3, 5]];
  h += `<g class="ap" ${D(0, 1)}>${k.panel(210, 34, 334, 182, 12, "acc")}${txt("sc-tb", 224, 58, "its profile")}
    ${["ch 1", "ch 2", "ch 3", "ch 4"].map((c, i) => txt("sc-ts", 224, 92 + i * 25, c)).join("")}
    ${k.grid(266, 78, 4, 6, on, 20, {})}
    ${[1, 2, 3, 4, 5, 6].map(i => txt("sc-ts", 270 + (i - 1) * 23, 196, String(i))).join("")}${txt("sc-ts", 412, 196, "cycle")}</g>`;
  h += `<g class="af" ${D(0, 1.8)}>${txt("sc-ts", 16, 260, "Each cycle lights one channel at this spot; which one, cycle after cycle, is the code.")}
    ${txt("sc-ts", 16, 278, "The profile keeps every value, bright or not: decoding weighs them all.")}</g>`;
  return h;
}

function sceneDecode() {
  const k = kitP("s5");
  let h = ARROW + k.defs;
  const on = [[1, 0], [3, 1], [0, 2], [2, 3], [1, 4], [3, 5]];
  h += `<g class="ap" ${D(0)}>${k.panel(16, 52, 132, 104, 10)}${txt("sc-tb", 28, 74, "a spot's profile")}${k.grid(28, 86, 4, 6, on, 10)}</g>`;
  h += wire("M150 104 H180", .6);
  const book = [["ACTB", on, true], ["EPCAM", [[0, 0], [2, 1], [1, 2], [3, 3], [0, 4], [2, 5]], false], ["VIM", [[2, 0], [0, 1], [3, 2], [1, 3], [2, 4], [0, 5]], false]];
  h += `<g class="ap" ${D(0, .8)}>${k.file(184, 30, 190, 188, "gold")}${txt("sc-mono", 196, 54, "codebook")}
    ${book.map(([g, b, best], i) => `<g>${txt(best ? "sc-ta" : "sc-mono-s", 196, 86 + i * 48, g)}${k.grid(260, 72 + i * 48, 4, 6, b, 6, {gold: !best})}</g>`).join("")}</g>`;
  h += wire("M376 104 H404", 1.5);
  h += `<g class="ap" ${D(0, 1.8)}>${k.panel(408, 60, 136, 88, 10, "acc")}${txt("sc-ta", 420, 84, "ACTB")}${txt("sc-mono-s", 420, 104, "Probability 0.998")}${txt("sc-ts", 420, 124, "best of every class")}</g>`;
  h += `<g class="af" ${D(0, 2.1)}>${txt("sc-ts", 16, 254, "Not a gene?")}${["background", "infeasible", "nan"].map((s, i) => k.chip(90 + i * 100, 258, s, "box", {mono: true, w: 90})).join("")}
    ${txt("sc-ts", 16, 292, "PREPROCESS lays out the profile; DECODE fits the model to this sample;")}${txt("sc-ts", 16, 308, "POSTPROCESS gives each spot its most probable class.")}</g>`;
  return h;
}

function sceneSpatialData() {
  const k = kitP("s6");
  let h = ARROW + k.defs;
  h += `<g class="ap" ${D(0)}>${k.panel(16, 30, 250, 200, 12)}
    <path d="${blobPath(112, 124, 62, {seed: 4, wob: .1, n: 10})}" fill="none" style="stroke:var(--accent)" stroke-width="1.2" stroke-dasharray="4 3"/>
    ${k.outline(112, 124, 30, 4)}<path d="${blobPath(118, 120, 12, {seed: 7, wob: .05, n: 8})}" fill="${k.url("n1")}" style="stroke:var(--accent)" stroke-width=".8"/></g>`;
  const counted = [[92, 104], [140, 112], [100, 150], [70, 128], [150, 160], [128, 84]], dropped = [[214, 64], [228, 196], [42, 214]];
  h += `<g class="ap" ${D(0, .7)}>${k.dots(counted, "f-acc", 3.2)}${dropped.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.2" class="f-muted"/>`).join("")}
    <circle cx="184" cy="132" r="3.2" fill="none" style="stroke:var(--warn)" stroke-width="1.2" stroke-dasharray="2 1.5"/></g>`;
  h += `<g class="af" ${D(0, 1.2)}>${txt("sc-ts", 28, 50, "grown by 80 px")}${txt("sc-tw", 190, 146, "0.61")}</g>`;
  h += `<g class="af" ${D(0, 1.4)}>${txt("sc-ta", 16, 252, "● 6 counted")}${txt("sc-ts", 96, 252, "● 3 on no cell")}${txt("sc-tw", 186, 252, "○ ≤ 0.95, dropped")}</g>`;
  h += wire("M268 130 H300", 1.6);
  const els = ["images/raw_image", "labels/cell_labels", "shapes/cell_shapes", "points/transcripts", "tables/table"];
  h += `<g class="ap" ${D(0, 1.9)}>${k.folder(304, 40, 240, 170, "acc")}${txt("sc-mono", 318, 66, "sample_1.sdata")}
    ${els.map((e, i) => txt("sc-mono-s", 318, 92 + i * 22, e)).join("")}</g>`;
  h += `<g class="af" ${D(0, 2.3)}>${txt("sc-ts", 304, 232, "+ _count_matrix.csv, _cell_props.csv")}
    ${txt("sc-ts", 16, 298, "Peak counting skips the probability cut: its spots have no Probability column.")}</g>`;
  return h;
}

function sceneOmeroTables() {
  const k = kitP("s7");
  let h = ARROW + k.defs;
  h += `<g class="ap" ${D(0)}>${k.folder(16, 90, 150, 100, "gold")}${txt("sc-mono", 30, 118, "sample_1.sdata")}${txt("sc-ts", 30, 140, "cell_shapes")}${txt("sc-ts", 30, 158, "points, table")}</g>`;
  h += wire("M168 120 C190 120 190 76 212 76", .7) + wire("M168 160 C190 160 190 204 212 204", .8);
  h += `<g class="ap" ${D(0, 1)}>${k.file(216, 30, 196, 92, "acc")}${txt("sc-mono-s", 228, 54, "sample_1.csv")}
    ${txt("sc-mono-s", 228, 78, "object  polygon  label …")}${txt("sc-mono-s", 228, 98, "1       POLYGON ((…))")}</g>`;
  h += `<g class="ap" ${D(0, 1.2)}>${k.file(216, 158, 196, 92, "acc")}${txt("sc-mono-s", 228, 182, "sample_1_transcripts.csv")}
    ${txt("sc-mono-s", 228, 206, "object  polygon  Name …")}${txt("sc-mono-s", 228, 226, "1       POLYGON ((…))")}</g>`;
  h += `<g class="ap" ${D(0, 1.7)}>${k.outline(480, 74, 26, 3)}${txt("sc-ts", 440, 124, "a cell's outline")}
    <circle cx="480" cy="196" r="9" fill="${k.url("panelA")}" style="stroke:var(--accent)" stroke-width="1.2"/><circle cx="480" cy="196" r="2" class="f-acc"/>${txt("sc-ts", 440, 228, "a transcript: r = 2")}</g>`;
  h += `<g class="af" ${D(0, 2.1)}>${txt("sc-ts", 16, 296, "Always written by the decoding workflows; imported into OMERO only with importsegmentation.")}</g>`;
  return h;
}

function sceneVitessce() {
  const k = kitP("s8");
  let h = ARROW + k.defs;
  h += `<g class="ap" ${D(0)}>${k.file(16, 70, 170, 110, "acc")}${txt("sc-mono-s", 28, 96, "_vitessce_config.json")}
    ${txt("sc-mono-s", 28, 122, "images/raw_image")}${txt("sc-mono-s", 28, 140, "labels/cell_labels")}${txt("sc-mono-s", 28, 158, "tables/table")}</g>`;
  h += wire("M188 124 H222", .7);
  h += `<g class="af" ${D(0, .9)}>${txt("sc-ts", 196, 112, "reads")}</g>`;
  h += `<g class="ap" ${D(0, 1)}>${k.panel(226, 40, 318, 168, 12)}<rect x="226" y="40" width="318" height="26" rx="12" class="sc-track"/>
    ${[240, 252, 264].map(x => `<circle cx="${x}" cy="53" r="3.5" class="f-line"/>`).join("")}
    ${txt("sc-mono-s", 280, 57, "…/s3/sample_1.sdata")}
    ${PATCH.map(([x, y, r], i) => k.outline(246 + x * .95, 78 + y * .95, r * .9, i + 2)).join("")}
    ${k.dots(patchSpots(246, 78, .95, 9, 2, 0).map(([x, y]) => [x, y]), "f-gold", 1.8)}
    <rect x="420" y="82" width="108" height="110" rx="6" class="sc-track"/>${[0, 1, 2, 3].map(i => `<rect x="432" y="${94 + i * 22}" width="${[70, 44, 58, 26][i]}" height="10" rx="3" class="sc-bar" opacity=".7"/>`).join("")}</g>`;
  h += `<g class="af" ${D(0, 1.8)}>${txt("sc-ts", 16, 254, "The JSON only points at the store: serve sample_1.sdata at http_base_url, then open the config.")}
    ${txt("sc-ts", 16, 272, "Default: http://webatlas.cog.sanger.ac.uk/s3/ (trailing slash trimmed).")}</g>`;
  return h;
}

function sceneOmeroImport() {
  const k = kitP("s9");
  let h = ARROW + k.defs;
  h += `<g class="ap" ${D(0)}>${k.file(16, 44, 150, 56, "gold")}${txt("sc-mono-s", 28, 68, "sample_1.csv")}${txt("sc-ts", 28, 86, "cells")}</g>`;
  h += `<g class="ap" ${D(0, .2)}>${k.file(16, 128, 150, 56, "gold")}${txt("sc-mono-s", 28, 152, "…_transcripts.csv")}${txt("sc-ts", 28, 170, "transcripts")}</g>`;
  h += wire("M168 72 C186 72 186 110 204 110", .6) + wire("M168 156 C186 156 186 126 204 126", .7);
  h += `<g class="ap" ${D(0, 1)}>${k.panel(208, 90, 132, 56, 10)}${txt("sc-mono-s", 220, 114, "ROI_Converter_NGFF")}${txt("sc-ts", 220, 132, "2 tasks per sample")}</g>`;
  h += wire("M342 118 H372", 1.4);
  h += `<g class="ap" ${D(0, 1.7)}>${k.frame(376, 40, 168, 140, "acc", {s: 1, cls: "f-line", op: .5})}
    ${PATCH.map(([x, y, r], i) => k.outline(384 + x * .95, 52 + y * 1.0, r * .85, i + 2, "acc", {fill: false, sw: 1.4})).join("")}
    ${txt("sc-ta", 376, 200, "OMERO image 12345")}</g>`;
  h += `<g class="af" ${D(0, 2.1)}>${k.chip(16, 244, "spots_CELLPOSE", "acc", {mono: true})}${k.chip(150, 244, "cells_CELLPOSE", "acc", {mono: true})}
    ${k.chip(16, 276, "spots_transcripts", "acc", {mono: true})}${k.chip(150, 276, "cells_transcripts", "acc", {mono: true})}
    ${txt("sc-ts", 300, 248, "table and ROI names")}${txt("sc-ts", 300, 266, "from the prefixes")}${txt("sc-ts", 16, 312, "Login: Nextflow secrets OMERO_USER and OMERO_PASSWORD.")}</g>`;
  return h;
}

/* ───────────── Input views ───────────── */
function sceneInImages() {
  const k = kitP("si");
  let h = ARROW + k.defs;
  h += `<g class="ap" ${D(0)}>${k.file(16, 30, 236, 196, "gold")}${txt("sc-mono", 30, 56, "params.yaml · images:")}
    ${txt("sc-mono-s", 30, 86, "- [ { id: sample_1 },")}${["cycle1.ome.tif", "cycle2.ome.tif", "cycle3.ome.tif"].map((f, i) => txt("sc-mono-s", 52, 108 + i * 20, `"${f}",`)).join("")}
    ${txt("sc-mono-s", 30, 176, "  ]")}${txt("sc-ts", 30, 204, "cycle order = file order")}</g>`;
  [0, 1, 2].forEach(i => { h += wire(`M254 ${104 + i * 20} C290 ${104 + i * 20} 290 ${56 + i * 64} 318 ${56 + i * 64}`, .7 + i * .12); });
  [0, 1, 2].forEach(i => { h += `<g class="ap" ${D(i, 1, .15)}>${k.frame(322, 30 + i * 64, 90, 52, "box", {dx: [0, 5, -4][i], rot: [0, 4, -3][i]})}${txt("sc-ts", 422, 60 + i * 64, `cycle ${i + 1}`)}</g>`; });
  h += `<g class="af" ${D(0, 1.7)}>${txt("sc-ta", 422, 76, "reference")}${txt("sc-ts", 16, 262, "Three images: three cycles, so PoSTcode reads R = 3. An image stack gives one file")}
    ${txt("sc-ts", 16, 280, "instead, and n_cycle_int says how many cycles it holds.")}</g>`;
  return h;
}

function sceneInCodebook() {
  const k = kitP("sc");
  let h = ARROW + k.defs;
  const book = [["ACTB", [[1, 0], [3, 1], [0, 2]]], ["EPCAM", [[0, 0], [2, 1], [1, 2]]], ["VIM", [[2, 0], [0, 1], [3, 2]]]];
  h += `<g class="ap" ${D(0)}>${k.file(16, 30, 250, 196, "gold")}${txt("sc-mono", 30, 56, "codebook.xlsx")}
    ${txt("sc-ts", 30, 82, "Gene")}${txt("sc-ts", 112, 82, "Code, cycle by cycle")}
    ${book.map(([g, b], i) => txt("sc-mono-s", 30, 116 + i * 36, g) + k.grid(112, 100 + i * 36, 4, 3, b, 6, {gold: true})).join("")}</g>`;
  h += wire("M268 128 H302", .8);
  h += `<g class="ap" ${D(0, 1)}>${k.panel(306, 56, 238, 72, 10, "acc")}${txt("sc-ta", 318, 80, "starfish codebook (JSON)")}${txt("sc-ts", 318, 100, "genes × channels × cycles,")}${txt("sc-ts", 318, 116, "made by POSTCODE_PREPROCESS")}</g>`;
  h += `<g class="ap" ${D(0, 1.2)}>${k.file(306, 150, 238, 60, "box", {dash: true})}${txt("sc-mono-s", 318, 174, "./dummy.txt")}${txt("sc-ts", 318, 192, "readouts: a placeholder, not MERFISH-like")}</g>`;
  h += `<g class="af" ${D(0, 1.7)}>${txt("sc-ts", 16, 266, "Columns: Gene, Code and the Readout_* coding columns (conf/module.config).")}</g>`;
  return h;
}

function sceneInChannels() {
  const k = kitP("sh");
  let h = ARROW + k.defs;
  h += `<g class="ap" ${D(0)}>${k.file(16, 50, 220, 150, "gold")}${txt("sc-mono", 30, 76, "channel_names.json")}
    ${txt("sc-mono-s", 30, 106, "slide 1 → DAPI, Cy3, Cy5, …")}${txt("sc-mono-s", 30, 128, "slide 2 → DAPI, AF488, …")}${txt("sc-ts", 30, 172, "per sample, optional")}</g>`;
  h += wire("M238 124 H276", .8);
  h += `<g class="ap" ${D(0, 1)}>${k.frame(280, 60, 150, 110, "acc", {cls: "f-acc", op: .3})}${txt("sc-mono-s", 280, 190, "&lt;id&gt;_merged.ome.tiff")}</g>`;
  h += `<g class="ap" ${D(0, 1.3)}>${["DAPI", "Cy3", "Cy5"].map((c, i) => k.chip(444, 84 + i * 30, c, "acc", {w: 68})).join("")}</g>`;
  h += `<g class="af" ${D(0, 1.8)}>${txt("sc-ts", 16, 266, "Without a JSON, VALIS keeps its own channel names. MicroAligner never reads it.")}</g>`;
  return h;
}

function sceneInOmero() {
  const k = kitP("so");
  let h = ARROW + k.defs;
  const f = [["{ id: sample_1 }", "the sample"], ["12345", "OMERO image ID"], ["omero.example.org", "host"], ["spots", "table prefix"], ["cells", "ROI prefix"], ["./omero_zarr", "zarr folder"]];
  h += `<g class="ap" ${D(0)}>${k.file(16, 24, 330, 236, "gold", {dash: true})}${txt("sc-mono", 30, 50, "importsegmentation:")}
    ${f.map(([v, d], i) => txt("sc-mono-s", 40, 82 + i * 28, v) + txt("sc-ts", 200, 82 + i * 28, d)).join("")}</g>`;
  h += wire("M348 140 H380", .9);
  h += `<g class="ap" ${D(0, 1.1)}>${k.panel(384, 96, 160, 88, 10, "acc")}${txt("sc-ta", 396, 120, "2 imports")}${txt("sc-mono-s", 396, 142, "spots_CELLPOSE")}${txt("sc-mono-s", 396, 162, "spots_transcripts")}</g>`;
  h += `<g class="af" ${D(0, 1.6)}>${txt("sc-ts", 16, 290, "Any empty field and the sample is skipped. Login from Nextflow secrets.")}</g>`;
  return h;
}

/* ───────────── The intro's four beats (§11) ───────────── */
function journeySvg() {
  const PW = 292, PH = 210, X = i => i * 316, k = kitP("j");
  let h = `<defs><marker id="jarr" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6.5" markerHeight="6.5" orient="auto"><path d="M0 0 L8 4 L0 8 z" fill="var(--line-2)"/></marker></defs>` + k.defs;
  const beats = [["Cycles of images", "The same tissue, imaged again in each", "cycle; the spots move from channel to channel."],
                 ["Aligned, cells and spots", "Cycles are registered; cells are segmented", "and spots called, tile by tile, on GPUs."],
                 ["Spots become genes", "Each spot's pattern across cycles is matched", "to the codebook by PoSTcode."],
                 ["One SpatialData dataset", "Transcripts counted per cell, with the image,", "cells and table; OMERO and Vitessce exports."]];
  const draw = [
    x => [2, 1, 0].map(i => k.frame(x + 40 + i * 26, 52 + i * 24, 150, 96, i ? "box" : "gold", {dx: [0, 6, -5][i], rot: [0, 5, -4][i], cls: i ? "f-line" : "f-gold", op: .45})).join("") +
         k.dots(k.pts(x + 40, 52, 150, 96, 12, 3), "f-acc", 2),
    x => `${PATCH.map(([px, py, r], i) => k.outline(x + 60 + px * 1.1, 46 + py * 1.1, r * 1.05, i + 2)).join("")}${k.dots(patchSpots(x + 60, 46, 1.1, 5, 3, 4).map(([a, b]) => [a, b]), "f-gold", 2)}`,
    x => k.grid(x + 34, 72, 4, 6, [[1, 0], [3, 1], [0, 2], [2, 3], [1, 4], [3, 5]], 12) + `<path class="j-arrow" d="M${x + 150} 100 H${x + 176}" marker-end="url(#jarr)"/>` +
         k.chip(x + 184, 94, "ACTB", "acc", {w: 74}) + k.chip(x + 184, 128, "EPCAM", "acc", {w: 74}) + k.chip(x + 184, 162, "background", "box", {mono: true, w: 92}),
    x => k.folder(x + 30, 62, 232, 122, "acc") + txt("sc-mono", x + 44, 88, "spatialdata/sample_1.sdata") +
         ["images · labels · shapes", "points/transcripts", "tables/table: cells × genes"].map((s, i) => txt("sc-mono-s", x + 44, 114 + i * 20, s)).join(""),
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

/* ───────────── The operation motif (§11): one spot read through a stack of cycles ─────────────
   Three imaging cycles as frames, back to front; the same spot in each, lit (accent) or dark (grey): the
   on / off pattern across cycles is its code. One list of shapes in the glyph's 40 × 44 box draws both sizes. */
const MOTIF_FRAMES = [[2, 3], [9, 11], [16, 19]];           // top-left of each 22 × 22 frame
const MOTIF_SPOTS = [[6.5, 7.5, 1], [13.5, 15.5, 0], [20.5, 23.5, 1]];   // [x, y, lit]
function motifGlyph() {
  return `<svg class="motif" viewBox="0 0 40 44" aria-hidden="true">
    ${MOTIF_FRAMES.map(([x, y], i) => `<rect class="${i === 2 ? "mg-front" : "mg-op"}" x="${x}" y="${y}" width="22" height="22" rx="4"/>`).join("")}
    ${MOTIF_SPOTS.map(([x, y, on]) => `<circle class="${on ? "mg-pass" : "mg-in"}" cx="${x}" cy="${y}" r="2.3"/>`).join("")}</svg>`;
}
function motifMark() {                             // the same, large and refined-flat beside the hero (glyph × 6.4); builds once
  const P = "mot", S = 6.4, X = x => 32 + x * S, Y = y => 6 + y * S, k = kitP(P);
  const frame = ([x, y], i) => `<g class="ap" style="animation-delay:${(.05 + i * .2).toFixed(2)}s">
    <rect x="${f1(X(x))}" y="${f1(Y(y) + 4)}" width="${f1(22 * S)}" height="${f1(22 * S)}" rx="${f1(4 * S)}" style="fill:var(--ill-shade);opacity:var(--ill-shade-o)" filter="url(#${P}-lift)"/>
    <rect x="${f1(X(x))}" y="${f1(Y(y))}" width="${f1(22 * S)}" height="${f1(22 * S)}" rx="${f1(4 * S)}" fill="${k.url(i === 2 ? "panelA" : "panel")}" style="stroke:${i === 2 ? "var(--accent)" : "var(--line-2)"}" stroke-width="${i === 2 ? 3 : 2.6}"/></g>`;
  const spot = ([x, y, on], i) => `<g class="ap" style="animation-delay:${(.75 + i * .12).toFixed(2)}s"><circle cx="${f1(X(x))}" cy="${f1(Y(y))}" r="${f1(2.3 * 4.7)}" ${on ? `fill="${k.url("dot")}"` : 'style="fill:color-mix(in srgb, var(--ink-2) 45%, var(--surface))"'}/></g>`;
  return `<svg class="motif-mark" viewBox="0 0 320 290" aria-hidden="true">${k.defs}${MOTIF_FRAMES.map(frame).join("")}${MOTIF_SPOTS.map(spot).join("")}</svg>`;
}
