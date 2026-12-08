/* nf-xenium: the page's data. Values mirrored from main.nf, workflows/*.nf, nextflow.config, conf/modules.config and
   the modules they call; update them here when the pipeline changes, and say what changed in CHANGELOG.md. */

const CONFIG = {
  methods: "proseg", nuclei: "none", importMode: "transcript_assignment", viz: "concave_hull",
  image: "morphology_focus/morphology_focus_0000.ome.tif", transcripts: "transcripts.parquet",
  // read by the framework
  run: "nextflow run main.nf",                      // README: run from a clone
  modeFlag: "--mode",
  findSources: "<code>main.nf</code>, <code>workflows/</code>, <code>nextflow.config</code> and <code>conf/modules.config</code>",
  retries: "exit 130 or 140 (killed for memory or time) → retry, up to 4 times, most steps doubling their memory each time. Any other error stops the run.",
};
const CHIPS = {proseg: "proseg 3.2.0", qc: "SegTraQ · MultiQC"};
const VALID_METHODS = ["proseg", "segger", "baysor_segfree", "cellpose", "stardist", "instanseg", "baysor_run"];
const TA_METHODS = ["proseg", "segger", "baysor_segfree", "baysor_run"];     // transcript-based: imported as transcript assignments by default

/* ───────────── Map data (§4) ─────────────
   The vertical map (§3): steps top to bottom in tour order. The main line carries each bundle from the manifest
   through resegmentation and the Xenium Ranger import; steps that run alongside it (H&E registration, QC before,
   QC after, cell-type mapping) take the side lane, each on its own row. The two dotted steps only run with their
   own --mode and share a row with the step they come closest to. */
const LAYOUT = {vertical: {}, rowTop: 62, rowGap: 22, sheetPad: 14};
const STAGES = [
  {t: "Inputs",              s: "a manifest, or one bundle"},
  {t: "Per bundle",          s: "× N bundles, in parallel", stack: true},
  {t: "Per bundle × method", s: "× N bundles × methods, in parallel", stack: true},
  {t: "Downstream",          s: "per resegmented bundle, on request", stack: true},
];
const NODES = [
  {id: "sheet", c: 0, kind: "file", t: "manifest.csv", s: "--manifest · or --xenium_bundle", findName: "Manifest",
   rows: [{k: "xenium_exp", n: "one bundle per row", port: "x"},
          {k: "id, sample_id", n: "names; default: folder name"},
          {k: "HE", n: "H&E image → PALOM"},
          {k: "ref_h5ad", n: "reference → Tangram, DOTPY"}]},
  {id: "ref", c: 0, kind: "file", mini: true, feeds: "types", opt: true, t: "--ref_h5ad", s: "default reference", findName: "Reference h5ad"},
  {id: "mirror", c: 1, stack: true, dashed: true, t: "Mirror bundles",   s: "MIRRORXENIUM"},
  {id: "palom",  c: 1, stack: true, dashed: true, lane: 1, t: "Register H&E", s: "SPATIAL_SCRAFTPALOM", vs: "SCRAFTPALOM"},
  {id: "qcb",    c: 1, stack: true, lane: 1, t: "QC before", s: "SEGTRAQ_QC · MULTIQC", chip: "qc"},
  {id: "reseg",  c: 2, stack: true, t: "Resegment",     s: "RESEGMENTATION", chip: "proseg"},
  {id: "seggerp", c: 2, stack: true, lane: 1, row: "reseg", dashed: true, t: "Segger only", s: "SEGGER_PREDICT"},
  {id: "hulls",  c: 2, stack: true, t: "Draw outlines", s: "GEOJSON_TRANSCRIPTHULLS", vs: "TRANSCRIPTHULLS"},
  {id: "xr",     c: 2, stack: true, t: "Import into Xenium Ranger", s: "XENIUMRANGER_IMPORT_SEGMENTATION", vs: "XENIUMRANGER_IMPORT_…"},
  {id: "qca",    c: 2, stack: true, lane: 1, t: "QC after", s: "SEGTRAQ_QC · MULTIQC", chip: "qc"},
  {id: "types",  c: 3, stack: true, lane: 1, dashed: true, t: "Map cell types", s: "TANGRAM · DOTPY"},
  {id: "export", c: 3, stack: true, dashed: true, t: "Export and analyse", s: "SPATIALDATA_XENIUMBUNDLE", vs: "SPATIALDATA_XENIUM…"},
  {id: "omero",  c: 3, lane: 1, row: "export", dashed: true, t: "Integrate · OMERO", s: "XENIUM_INTEGRATE"},
];
// Lines join the steps' badges; the core routes them. The bundle runs down the main line; H&E registration and QC
// before leave it for the side lane, and so do QC after and cell-type mapping after the import. Image-based methods
// skip the outlines step (the dashed line round it).
const WIRES = [
  {a: "mirror", b: "palom", dash: true}, {a: "mirror", b: "qcb"}, {a: "mirror", b: "reseg"},
  {a: "reseg", b: "hulls"}, {a: "hulls", b: "xr"}, {a: "reseg", b: "xr", dash: true},
  {a: "xr", b: "qca"}, {a: "xr", b: "types", dash: true}, {a: "xr", b: "export", dash: true},
];
const BUS = [{from: "sheet", to: [["mirror", null]]}];
const LEGEND = {
  wire: "data flow", dashWire: "only when you ask for it", deck: "per bundle (× method), in parallel",
  file: "an input file, not a step", dashBox: "on request, or only with its own --mode",
};
const OVERVIEW = {t: "Nine steps, most of them optional",
  p: "With no extra flags a run resegments each bundle with proseg, draws the cell outlines and imports them back with Xenium Ranger (steps 4–6). QC, H&amp;E registration and the downstream tools join when you ask for them."};

/* ───────────── Chapters (§5) ───────────── */
const RES = {
  dflt: "1 CPU · 25 GB, doubled on each retry · <code>normal</code> queue",
  xr: "16 CPUs · 128 GB, doubled on each retry · <code>imaging</code> queue",
};
const CHAPTERS = [
  { short: "Mirror", nodes: ["mirror"], tag: "per bundle, in parallel · off by default",
    t: "Copy each bundle somewhere local first",
    p: "With <code>--mirror true</code>, <code>MIRRORXENIUM</code> copies only the files the pipeline reads from each bundle into the work directory: the transcripts, cell and nucleus tables, the zarr archives, <code>experiment.xenium</code> and the <code>morphology_focus/</code> images. Every later step reads the copy.",
    tags: [["tool", "cp"], ["opt", "--mirror true"]],
    io: [["Runs", "<code>modules/local/mirrorxenium</code>"],
         ["Reads", "each bundle in <code>xenium_exp</code> (or <code>--xenium_bundle</code>)"],
         ["Writes", "<code>mirrored/&lt;bundle&gt;/</code>, in the work directory only"],
         ["Resources", "1 CPU · 1 GB, doubled on each retry · <code>imaging</code> queue"]],
    why: "<b>A slow or remote filesystem is read once, not by every step.</b> Without it, each step opens the original bundle. The copy is not published, and the Xenium Ranger import still starts from the original bundle.",
    rule: "<code>--mirror true</code> → later steps read <code>mirrored/&lt;bundle&gt;/</code>; a missing required file stops the copy",
    scene: sceneMirror },
  { short: "Register H&E", nodes: ["palom"], tag: "per bundle with an H&E image · alongside the rest",
    t: "Align the H&E image to the Xenium image",
    p: "For each sample whose manifest row has an <code>HE</code> image (or a run given <code>--he_image</code>), PALOM aligns that H&amp;E to the bundle's morphology image. The H&amp;E is the moving image; the bundle's <code>--default_image_file_path</code> is the reference it is aligned to.",
    tags: [["tool", "PALOM (scraft)"], ["opt", "HE column"], ["opt", "--he_image"]],
    io: [["Runs", "<code>scraft registration palom</code>"],
         ["Reads", "the H&amp;E image, <code>&lt;bundle&gt;/" + CONFIG.image + "</code>"],
         ["Writes", "<code>aligned_&lt;he_image&gt;.ome.tif</code>"],
         ["Resources", "2 CPUs · 40 GB × attempt"]],
    why: "<b>The H&amp;E lands in Xenium's coordinates.</b> Then tissue morphology and the segmented cells can be overlaid directly. Registration never feeds segmentation: it runs beside it and only adds an image.",
    rule: "runs only for rows with <code>HE</code> set · reference = <code>&lt;bundle&gt;/--default_image_file_path</code>, moving = the H&amp;E",
    scene: scenePalom },
  { short: "QC before", nodes: ["qcb"], tag: "per bundle · with --run_qc",
    t: "Measure the original segmentation",
    p: "SegTraQ scores the bundle's own segmentation, the one Xenium made, with the metric groups in <code>--segtraq_metrics</code>; MultiQC gathers every input bundle into one report. <code>--run_qc true</code> turns on both, with every SegTraQ group.",
    tags: [["tool", "SegTraQ 0.0.4"], ["tool", "MultiQC 1.35"], ["opt", "--run_qc true"], ["opt", "--segtraq_metrics"], ["opt", "--run_multiqc"]],
    io: [["Runs", "<code>segtraq_qc.py</code> per bundle; <code>multiqc</code> once, over all input bundles"],
         ["Reads", "each bundle, as SpatialData"],
         ["Writes", "<code>&lt;id&gt;_baseline_obs.csv</code>, <code>_baseline_summary.json</code>, … per metric group; <code>multiqc_report.html</code>"],
         ["Resources", "SegTraQ: 8 CPUs · 200 GB, doubled on each retry · MultiQC: 1 CPU · 114 GB, doubled on each retry"]],
    why: "<b>A baseline makes \"better\" measurable.</b> The same metrics run again after the import (step 7), so each method can be compared with what Xenium gave you, sample by sample.",
    rule: "<code>--run_qc true</code> = <code>--run_multiqc true</code> + <code>--segtraq_metrics all</code>, unless <code>--segtraq_metrics none</code>",
    scene: sceneQcBefore },
  { short: "Resegment", nodes: ["reseg"], tag: "per bundle × method, in parallel",
    parts: [
      { label: "Cells", t: "Draw the cells again, with each method you pick",
        p: "Every bundle runs once per method in <code>--segmentation_methods</code>. The transcript-based methods (<code>proseg</code>, <code>segger</code>, <code>baysor_segfree</code>, <code>baysor_run</code>) assign each transcript to a cell; the image-based ones (<code>cellpose</code>, <code>stardist</code>, <code>instanseg</code>) find cells in the morphology image.",
        tags: [["tool", "proseg 3.2.0"], ["opt", `--segmentation_methods ${CONFIG.methods}`], ["opt", "--baysor_prior_method"], ["opt", "--cell_diameters"]],
        io: [["Runs", "proseg (<code>--xenium</code> preset), Segger 1.0.0 (GPU), Baysor 0.7.1, or Cellpose / InstanSeg on tiles, StarDist on the whole image"],
             ["Reads", "<code>&lt;bundle&gt;/" + CONFIG.transcripts + "</code>; image methods <code>&lt;bundle&gt;/" + CONFIG.image + "</code>"],
             ["Writes", "polygons as GeoJSON; transcript methods also a transcript-to-cell CSV; proseg also <code>&lt;id&gt;_proseg-output.zarr</code>"],
             ["Resources", "proseg: 16 CPUs · 128 GB, doubled on each retry · Cellpose: 1 CPU · 20 GB × attempt per tile, 6 at once · StarDist: 2 CPUs · 32 GB, both doubled on each retry · Segger: 1 GPU"]],
        why: "<b>proseg is the default because it keeps Xenium's own data.</b> It works from the transcripts alone, with no image model to choose. Several methods in one run (<code>proseg,cellpose,stardist</code>) give one bundle each, for comparison.",
        rule: "one task per bundle × method · methods outside <code>" + VALID_METHODS.join(", ") + "</code> stop the run",
        scene: sceneResegCells },
      { label: "Nuclei", t: "Optionally, segment nuclei too",
        p: "With <code>--nuclei_segmentation_method cellpose</code> or <code>stardist</code>, the same workflow runs once more per bundle to find nuclei, which the import pairs with the cells of the image-based methods. With the default <code>none</code>, the bundle's own nuclei (<code>cells.zarr.zip</code>) are used instead.",
        tags: [["tool", "Cellpose · StarDist"], ["opt", `--nuclei_segmentation_method ${CONFIG.nuclei}`]],
        io: [["Runs", "<code>NUCLEI_RESEGMENTATION</code>: the same workflow, one method"],
             ["Reads", "<code>&lt;bundle&gt;/" + CONFIG.image + "</code>"],
             ["Writes", "nuclei polygons, published under <code>segmentation/nuclei_&lt;method&gt;/</code>"],
             ["Resources", "as for that method above"]],
        why: "<b>Xenium Ranger can't combine nuclei with transcript assignments.</b> So new nuclei only reach the <code>--cells</code> imports: image-based methods, or transcript methods with <code>--xr_import_mode cells</code> or <code>both</code>.",
        rule: "nuclei in pixels with cells in microns → converted to microns with <code>experiment.xenium</code>'s pixel size",
        scene: sceneResegNuclei },
    ] },
  { short: "Draw outlines", nodes: ["hulls"], tag: "per bundle × transcript method",
    t: "Outline each cell around the transcripts it was given",
    p: "For a transcript-assignment import, Xenium Ranger counts from the assignment CSV but draws the polygons it is given, and a tool's own polygons can miss transcripts it counted. <code>GEOJSON_TRANSCRIPTHULLS</code> redraws each cell as a hull of its assigned transcripts at their observed positions.",
    tags: [["tool", "shapely (segtraq image)"], ["opt", `--xr_viz_polygons ${CONFIG.viz}`]],
    io: [["Runs", "<code>build_transcript_hulls.py</code>"],
         ["Reads", "the method's transcript-assignment CSV, <code>&lt;bundle&gt;/transcripts.parquet</code>"],
         ["Writes", "<code>&lt;id&gt;_&lt;method&gt;.hulls.geojson</code>"],
         ["Resources", "1 CPU · 64 GB, doubled on each retry"]],
    why: "<b>Every counted transcript is drawn inside its cell.</b> For proseg, about 25 % of a cell's counted transcripts fall outside its own polygon. The price: outlines may overlap, and a cell's area is the area its transcripts cover. <code>segmentation</code> keeps the tool's polygons.",
    rule: "concave hull (ratio <code>0.1</code>) → buffer <code>0.25 µm</code> → simplify ≤ <code>0.125 µm</code>, unless that leaves a transcript out",
    scene: sceneHulls },
  { short: "Import", nodes: ["xr"], tag: "per bundle × method, in parallel",
    t: "Put the new cells back into a real Xenium bundle",
    p: "<code>xeniumranger import-segmentation</code> rebuilds the bundle around the new cells: cell table, count matrix, boundaries, ready for Xenium Explorer. Transcript methods go in as transcript assignments by default; image methods always as cell polygons, with nuclei.",
    tags: [["tool", "Xenium Ranger 4.0.1"], ["opt", `--xr_import_mode ${CONFIG.importMode}`], ["opt", "--units"]],
    io: [["Runs", "<code>xeniumranger import-segmentation --disable-ui true</code>"],
         ["Reads", "the original bundle; <code>--transcript-assignment</code> + <code>--viz-polygons</code>, or <code>--cells</code> + <code>--nuclei</code>"],
         ["Writes", "<code>bundles/&lt;sample_id&gt;/&lt;method&gt;/</code> and a row of <code>bundles.csv</code>"],
         ["Resources", RES.xr]],
    why: "<b>Transcript assignments keep each tool's own counts.</b> Importing 2D polygons instead makes Xenium Ranger reassign transcripts to whatever polygon they fall in. <code>--xr_import_mode both</code> writes one bundle of each, the assignment one suffixed <code>_ta</code>.",
    rule: "transcript method + <code>transcript_assignment</code> → <code>--transcript-assignment</code>, microns, no nuclei · otherwise <code>--cells</code> + nuclei, pixels for image methods",
    scene: sceneImport },
  { short: "QC after", nodes: ["qca"], tag: "per resegmented bundle · with --run_qc",
    t: "Measure each new segmentation the same way",
    p: "The same SegTraQ metric groups run on every resegmented bundle, and MultiQC makes one report per method across all samples. Compare the files with those from step 3 to see what each method changed.",
    tags: [["tool", "SegTraQ 0.0.4"], ["tool", "MultiQC 1.35"], ["opt", "--run_qc true"], ["opt", "--segtraq_metrics"]],
    io: [["Runs", "<code>segtraq_qc.py --nucleus_shapes_key None</code>; <code>multiqc</code> per method"],
         ["Reads", "each bundle from step 6"],
         ["Writes", "<code>qc/segtraq/after/&lt;method&gt;/&lt;sample_id&gt;/</code>, <code>qc/multiqc/after/&lt;method&gt;/</code>"],
         ["Resources", "as QC before"]],
    why: "<b>Nuclei are left out on purpose.</b> Transcript-assignment bundles have no nucleus boundaries, so the nucleus–cytoplasm comparison is skipped for every bundle and the methods stay comparable.",
    rule: "the same groups as before · invalid polygon rings can fail a task: see the FAQ for <code>errorStrategy = 'ignore'</code>",
    scene: sceneQcAfter },
  { short: "Cell types", nodes: ["types"], tag: "per bundle with a reference · on request",
    t: "Map cell types from a single-cell reference",
    p: "With <code>--run_tangram true</code> or <code>--run_dotpy true</code>, each resegmented bundle is converted to an <code>.h5ad</code> and paired with a scRNA-seq reference: the manifest's <code>ref_h5ad</code>, or <code>--ref_h5ad</code>. Tangram maps the reference cells onto space; DOTPY transfers cell types by optimal transport.",
    tags: [["tool", "Tangram 1.0.4"], ["tool", "DOTPY"], ["opt", "--run_tangram true"], ["opt", "--run_dotpy true"], ["opt", "--ref_h5ad"]],
    io: [["Runs", "<code>XENIUM_BUNDLE_TO_H5AD</code>, then <code>TANGRAM</code> (+ <code>XENIUM_INTEGRATE_WITH_TYPE</code>) and/or <code>DOTPY</code>"],
         ["Reads", "the resegmented bundle, the reference <code>.h5ad</code>"],
         ["Writes", "<code>downstream/tangram/…</code>, <code>downstream/dotpy/…</code>, <code>downstream/h5ad/…</code>"],
         ["Resources", "Tangram: 8 CPUs · 200 GB × attempt · 12 h · DOTPY: GPU · 32 GB × attempt · <code>gpu</code> queue"]],
    why: "<b>A sample with no reference is skipped, not failed.</b> The log says so. Tangram runs on cells (<code>--mode cells</code>, 1,000 epochs, at most 10,000 reference cells) and writes its cell types back into the bundle as <code>--save_format</code>.",
    rule: "runs when (<code>ref_h5ad</code> in the row ∨ <code>--ref_h5ad</code>) ∧ (<code>--run_tangram</code> ∨ <code>--run_dotpy</code>)",
    scene: sceneTypes },
  { short: "Export", nodes: ["export"], tag: "per resegmented bundle · on request",
    t: "Export AnnData for TERRA and NicheCompass",
    p: "When TERRA, NicheCompass or <code>--export_spatialdata</code> asks for it, spatialdata-io reads each resegmented bundle into an <code>.h5ad</code>. TERRA (<code>--run_terra</code>) and NicheCompass (<code>--run_nichecompass</code>) then run on it.",
    tags: [["tool", "spatialdata-io 0.7.0"], ["tool", "TERRA 0.1.13"], ["tool", "NicheCompass"], ["opt", "--run_terra true"], ["opt", "--run_nichecompass true"]],
    io: [["Runs", "<code>SPATIALDATA_XENIUMBUNDLE</code>, then <code>SPATIAL_TERRA</code> and/or the <code>NICHECOMPASS</code> subworkflow"],
         ["Reads", "the resegmented bundle"],
         ["Writes", "<code>downstream/terra/…</code>, <code>downstream/nichecompass/…</code>; the exported h5ad itself is not published"],
         ["Resources", "export: 1 CPU · 50 GB × attempt · TERRA: 2 CPUs · 80 GB × attempt · 1 GPU · <code>gpu</code> queue"]],
    why: "<b>NicheCompass needs four AnnData keys you name.</b> <code>--cell_type_key</code>, <code>--sample_key</code>, <code>--counts_key</code> and <code>--spatial_key</code>; the run stops if one is missing. TERRA is work in progress and only expected to run on the Sanger farm.",
    rule: "export runs when <code>--run_terra</code> ∨ <code>--run_nichecompass</code> ∨ <code>--export_spatialdata</code>",
    scene: sceneExport },
  { short: "Segger only", nodes: ["seggerp"], tag: "on its own",
    t: "Run Segger on its own",
    p: "<code>--mode segger_predict</code> runs only Segger's prediction and export on each bundle in the manifest: no Xenium Ranger import, no QC. It is the same Segger step the full pipeline runs for <code>--segmentation_methods segger</code>.",
    tags: [["tool", "Segger 1.0.0"], ["opt", "--mode segger_predict"]],
    io: [["Runs", "<code>SEGGER_SEGMENT</code> (GPU), <code>SEGGER_EXPORT</code> (<code>anndata boundaries xeniumranger</code>)"],
         ["Reads", "each bundle in <code>xenium_exp</code>"],
         ["Writes", "<code>segmentation/&lt;bundle&gt;/</code>: the segmentation parquet, the export folder, <code>xenium_cell_boundaries.geojson</code>"],
         ["Resources", "<code>SEGGER_SEGMENT</code>: 1 shared GPU · <code>cub22-inference</code> queue"]],
    why: "<b>To look at Segger's result before committing to an import.</b> The export already holds the files Xenium Ranger would need.",
    rule: "one task per manifest row · named by the bundle's folder name",
    scene: sceneSegger },
  { short: "Integrate · OMERO", nodes: ["omero"], tag: "on its own",
    t: "Add outside analyses and OMERO annotations to one bundle",
    p: "<code>--mode integrate_omero</code> takes one bundle (<code>--xenium_bundle</code>) and adds analysis files (<code>--analysis_files</code>, CSV or h5ad) to it one after another. With <code>--omero_image_id</code> it first copies the bundle and exports that image's OMERO annotations into it.",
    tags: [["tool", "integrate_analysis.py"], ["opt", "--mode integrate_omero"], ["opt", "--analysis_files"], ["opt", "--omero_image_id"]],
    io: [["Runs", "<code>COPY_XENIUM_BUNDLE</code>, <code>OMERO_ANNOT_XENIUM</code>, then <code>XENIUM_INTEGRATE</code> per analysis file"],
         ["Reads", "<code>--xenium_bundle</code>, each analysis file, the OMERO image"],
         ["Writes", "<code>downstream/integrate/&lt;sample_name&gt;/&lt;sample_name&gt;.h5ad</code> (or <code>.zarr</code>)"],
         ["Resources", "the pipeline's defaults; <code>.zarr</code> output: 5 CPUs · 140 GB × attempt · 10 h"]],
    why: "<b>Each file builds on the last.</b> The output of one integration is the input of the next, so the order of <code>--analysis_files</code> matters.",
    rule: "<code>--output_type</code> <code>h5ad</code> (default) or <code>spatialdata</code> · pixel size <code>0.2125</code> µm unless <code>--pixelsize</code>",
    scene: sceneOmero },
];

/* ───────────── Input views (§5): click an input file on the map ───────────── */
const INPUTS = {
  sheet: { flag: "<code>--manifest</code>", t: "manifest.csv",
    p: "A CSV with a header and one Xenium output bundle per row. For a single bundle, give <code>--xenium_bundle</code> (with <code>--sample_id</code>, <code>--he_image</code>, <code>--ref_h5ad</code>) instead: one or the other, never both.",
    head: ["Column", "Required", "What it holds"],
    rows: [["<code>xenium_exp</code>", "yes", "the path to a Xenium output bundle, as the instrument or Xenium Ranger wrote it"],
           ["<code>id</code>", "no", "names the sample's tasks and files; default: the bundle's folder name"],
           ["<code>sample_id</code>", "no", "names its output folders; default: <code>id</code>"],
           ["<code>HE</code>", "no", "the full path to an H&amp;E image; runs PALOM registration for this row"],
           ["<code>ref_h5ad</code>", "no", "a scRNA-seq reference <code>.h5ad</code> for Tangram and DOTPY; else <code>--ref_h5ad</code>, else they skip this sample"]],
    note: "Each bundle must hold <code>" + CONFIG.transcripts + "</code> and, for image-based methods and PALOM, <code>" + CONFIG.image + "</code> (both renamable with <code>--default_transcript_file_name</code> and <code>--default_image_file_path</code>). Another delimiter: <code>--manifest_sep</code>.",
    example: "id,xenium_exp,HE,ref_h5ad\nsample_1,/path/to/xenium/bundle/sample_1,/path/to/HE/sample_1.ndpi,/path/to/reference/sample_1.h5ad\nsample_2,/path/to/xenium/bundle/sample_2,/path/to/HE/sample_2.ndpi,/path/to/reference/sample_2.h5ad",
    exampleLab: "samplesheets/xenium_exp.csv",
    rule: "one row = one bundle · every bundle runs once per method in <code>--segmentation_methods</code>",
    scene: sceneInSheet },
  ref: { flag: "<code>--ref_h5ad</code>", t: "reference.h5ad",
    p: "A single-cell reference for Tangram and DOTPY, used by every sample whose manifest row has no <code>ref_h5ad</code> of its own. Tangram reads its cell types from <code>obs['cell_type']</code> (the module's <code>--cell-type-label cell_type</code>).",
    head: ["Field", "Required", "What it holds"],
    rows: [["<code>obs['cell_type']</code>", "for Tangram", "the label Tangram maps and writes back into the bundle"],
           ["<code>X</code>, <code>var_names</code>", "yes", "expression and gene names that overlap the Xenium panel"]],
    note: "Without any reference, Tangram and DOTPY skip the sample and say so in the log; the run goes on.",
    example: "--run_tangram true \\\n--ref_h5ad /path/to/reference.h5ad",
    exampleLab: "on the command line",
    rule: "per-row <code>ref_h5ad</code> wins over <code>--ref_h5ad</code>",
    scene: sceneInRef },
};

/* ───────────── Glossary (§5): defined once per step, on first use ───────────── */
const GLOSSARY = [
  [/\bbundles?\b/, "A Xenium output bundle: the folder the instrument (or Xenium Ranger) writes for one tissue section, with transcripts, cells, images and experiment.xenium."],
  [/\bmorphology image\b/, "The bundle's DAPI and stain image (morphology_focus/), in which Xenium found nuclei and cells."],
  [/\bH&amp;E\b/, "Haematoxylin and eosin: the classic pink-and-purple tissue stain, imaged on a slide scanner."],
  [/\bPALOM\b/, "Piecewise alignment for layers of mosaics: registers one whole-slide image onto another, block by block."],
  [/\bSegTraQ\b/, "A toolkit that scores a segmentation and its transcript assignment: cell counts, unassigned transcripts, clustering stability and more."],
  [/\bproseg\b/, "Probabilistic segmentation: simulates cells from the transcripts alone and re-estimates where each transcript belongs."],
  [/\bGeoJSON\b/, "A text format for shapes: here, one polygon per cell."],
  [/\bhull\b/, "The outline around a set of points: convex is a rubber band; concave follows the points more closely."],
  [/\btranscript assignments?\b/, "A table giving, for every transcript, the cell it belongs to (or none)."],
  [/\bXenium Explorer\b/, "10x Genomics' desktop viewer for Xenium bundles."],
  [/\bAnnData\b/, "Python's standard single-cell object, saved as .h5ad: a cells × genes matrix X with a table per cell (obs) and per gene (var)."],
  [/\boptimal transport\b/, "A way of matching two sets so that the total cost of moving one onto the other is as small as possible."],
  [/\bOMERO\b/, "An image server for microscopy, where images can carry annotations such as drawn regions."],
];

/* ───────────── What you get (§8) ─────────────
   Paths under --out_dir, from main.nf's output block. Files inside a folder are named by the task's id:
   <id> before resegmentation, <id>_<method> after it (the page shows <sample_id>, the usual case where id and sample_id
   are the same). Columns and keys are read from main.nf and segtraq_qc.py; every value is made up. */
const EX_NOTE = "Example: two samples, proseg and cellpose; paths, counts and scores are made up";
const OUTPUT_NAMES = {
  "<sample_id>": {as: "sample_1", is: "a sample's <code>sample_id</code> (by default its <code>id</code>, or the bundle's folder name)"},
  "<method>": {as: "proseg", is: "a segmentation method, plus <code>_ta</code> for the transcript-assignment bundle with <code>--xr_import_mode both</code>"},
};
const OUTPUTS = [
  {p: "bundles/<sample_id>/<method>/", first: true, by: ["xr"], kind: "folder",
   h: "The resegmented Xenium bundle: Xenium Ranger's <code>outs</code>, rebuilt around the new cells. Open it in Xenium Explorer, or read it with spatialdata-io like any bundle.",
   peek: {note: "The files this pipeline itself reads from a bundle; Xenium Ranger writes more", ls: [
     ["experiment.xenium", "the run's metadata: panel, pixel size, instrument"], ["cells.parquet", "one row per new cell: centroid, area, counts"],
     ["cell_feature_matrix.h5", "the cells × genes count matrix"], ["cell_boundaries.parquet", "each cell's outline"],
     ["nucleus_boundaries.parquet", "each nucleus' outline (none for a transcript-assignment import)"], ["transcripts.parquet", "every transcript, now with its new cell"],
     ["cells.zarr.zip, analysis.zarr.zip", "cells and Xenium's own clustering, for Xenium Explorer"], ["morphology_focus/", "the morphology images, unchanged"]]}},
  {p: "bundles.csv", by: ["xr"], kind: "table",
   h: "One row per resegmented bundle. Use it to build the manifest for a later step.",
   peek: {note: "Values made up", table: {shape: [4, 5], cols: ["sample", "method", "xr_import", "nuclei_method", "bundle"],
     rows: [["sample_1", "proseg", "transcript_assignment", "none", "/out/bundles/sample_1/proseg"],
            ["sample_1", "cellpose", "cells", "none", "/out/bundles/sample_1/cellpose"],
            ["sample_2", "proseg", "transcript_assignment", "none", "/out/bundles/sample_2/proseg"],
            ["sample_2", "cellpose", "cells", "none", "/out/bundles/sample_2/cellpose"]]}},
   cols: [["sample", "the sample's <code>sample_id</code>"], ["method", "the method, with <code>_ta</code> in <code>both</code> mode"],
          ["xr_import", "values below"], ["nuclei_method", "<code>--nuclei_segmentation_method</code>; always <code>none</code> for a transcript-assignment import"],
          ["bundle", "where the bundle was published"]],
   valsOf: "xr_import",
   vals: [["transcript_assignment", "imported with <code>--transcript-assignment</code>: the tool's own transcript-to-cell counts, no nuclei"],
          ["cells", "imported with <code>--cells</code>: Xenium Ranger reassigned transcripts to the polygons, with nuclei"]]},
  {p: "segmentation/<method>/<sample_id>/", by: ["reseg"], kind: "folder",
   h: "Each method's own result before the import: its polygons as GeoJSON, and for proseg also its SpatialData zarr. With nuclei segmentation, the nuclei sit in <code>segmentation/nuclei_&lt;method&gt;/&lt;sample_id&gt;/</code>.",
   peek: {note: "proseg's files; other methods write their own GeoJSON", ls: [["sample_1_proseg.geojson", "proseg's cell polygons, as one FeatureCollection"],
     ["sample_1_proseg-output.zarr/", "proseg's SpatialData output: cells, polygons, expected counts"]]}},
  {p: "qc/segtraq/before/<sample_id>/<sample_id>_baseline_summary.json", by: ["qcb"], kind: "json",
   h: "The baseline group's two headline numbers for the bundle's original segmentation. The same file after the import is in <code>qc/segtraq/after/&lt;method&gt;/&lt;sample_id&gt;/</code>, named <code>&lt;sample_id&gt;_&lt;method&gt;_…</code>.",
   peek: {lab: "Inside", note: "Values made up", text: `{
  "num_cells": 148213,
  "perc_unassigned_transcripts": 21.84
}`},
   cols: [["num_cells", "cells in the segmentation"], ["perc_unassigned_transcripts", "the share of transcripts in no cell"]]},
  {p: "qc/segtraq/before/<sample_id>/<sample_id>_baseline_obs.csv", by: ["qcb"], kind: "table",
   h: "The bundle's cell table with SegTraQ's per-cell baseline columns added: transcripts and genes per cell, and shape features. The other metric groups write <code>_clustering_stability_obs.csv</code> (+ <code>_metrics.json</code>), <code>_region_similarity_obs.csv</code> and <code>_volume_similarity_obs.csv</code> beside it."},
  {p: "qc/segtraq/before/<sample_id>/<sample_id>_clustering_stability_metrics.json", by: ["qcb"], kind: "json",
   h: "How stable a Leiden clustering of the cells is: higher is better for all three. <code>null</code> when fewer than 10 cells have any counts.",
   peek: {lab: "Inside", note: "Values made up", text: `{
  "cluster_connectedness": 0.8731,
  "silhouette_score": 0.1427,
  "adjusted_rand_index": 0.6612
}`}},
  {p: "qc/multiqc/before/multiqc_report.html", by: ["qcb"],
   h: "One MultiQC report over every input bundle. After the import there is one per method, in <code>qc/multiqc/after/&lt;method&gt;/</code>."},
  {p: "registration/palom/aligned_<he_image>.ome.tif", by: ["palom"], kind: "image",
   h: "The H&amp;E image, aligned to the bundle's morphology image: same pixel grid, ready to overlay."},
  {p: "downstream/tangram/<method>/<sample_id>/", by: ["types"], kind: "folder",
   h: "Tangram's mapping of the reference onto the bundle, and the bundle with Tangram's cell types added (<code>--save_format</code>: <code>h5ad</code>, <code>spatialdata</code> or <code>both</code>).",
   peek: {ls: [["tangram_aligned.h5ad", "the mapping: reference cells × spatial cells"], ["tangram_gene_proj.h5ad", "every reference gene projected onto space"],
     ["spatial_with_tangram_celltypes.h5ad", "the spatial cells with a cell type each"], ["sample_1_proseg.h5ad", "the bundle with those cell types (or <code>.zarr</code>)"],
     ["figures/*.png", "Tangram's plots"], ["tangram.log", "its log"]]}},
  {p: "downstream/dotpy/<method>/<sample_id>/", by: ["types"], kind: "folder",
   h: "DOTPY's transfer: <code>*_weights.csv</code> (each spatial cell's weight per reference cell type) and <code>*_annotations.csv</code> (the type each cell gets)."},
  {p: "downstream/h5ad/<method>/<sample_id>/<sample_id>_<method>.h5ad", by: ["types"], kind: "h5ad",
   h: "The resegmented bundle as an <code>.h5ad</code>, as Tangram and DOTPY read it. One copy is published, from Tangram when it runs."},
  {p: "downstream/terra/<method>/<sample_id>/", by: ["export"], kind: "folder",
   h: "TERRA's output: <code>&lt;name&gt;_processed.h5ad</code> and, when it writes them, the tokenized data."},
  {p: "downstream/nichecompass/<method>/<sample_id>/", by: ["export"], kind: "folder",
   h: "NicheCompass' trained model and analysis folder, and the notebook that analyses it."},
  {p: "downstream/integrate/<sample_id>/", by: ["omero"], kind: "folder",
   h: "<code>--mode integrate_omero</code> only: the bundle with every analysis file added, as <code>&lt;sample_name&gt;.h5ad</code> or <code>.zarr</code>."},
  {p: "ro-crate-metadata.json, provenance/", madeBy: "Written by Nextflow itself (nf-prov, with <code>-profile prov</code>)",
   h: "Only with <code>-profile prov</code> and a successful run: a Workflow Run RO-Crate at the top of <code>--out_dir</code>, and the trace, timeline, report and <code>bco.json</code> in <code>provenance/</code>. <code>bin/wrroc_to_bia.py</code> turns the crate into a BioImage Archive submission."},
];

/* ───────────── Run it (§4): entry points + command builder ─────────────
   `nodes` is everything an entry can run; in the full pipeline what actually runs follows the builder's QC and
   downstream choices (runState, read from main.nf). */
const xOn = f => bd.o[f] && bd.o[f].on && !(OPTS.find(o => o.f === f).dis || (() => ""))(bd);
const xVal = f => (bd.o[f].v || "").trim();
const isTrue = f => xOn(f) && ["true", "1", "yes", "y"].includes(xVal(f).toLowerCase());
const methodsOf = () => (xOn("--segmentation_methods") ? xVal("--segmentation_methods") : CONFIG.methods).split(",").map(s => s.trim().toLowerCase()).filter(Boolean);
function runState() {
  const ms = methodsOf(), ta = ms.some(m => TA_METHODS.includes(m)), mode = xOn("--xr_import_mode") ? xVal("--xr_import_mode") : CONFIG.importMode;
  const vz = xOn("--xr_viz_polygons") ? xVal("--xr_viz_polygons") : CONFIG.viz;
  const seg = xOn("--segtraq_metrics") ? xVal("--segtraq_metrics").toLowerCase() : "";
  const qc = isTrue("--run_qc") || isTrue("--run_multiqc") || (seg && !/^(none|false|0)$/.test(seg));
  const s = new Set(["sheet", "reseg", "xr"]);
  if (isTrue("--mirror")) s.add("mirror");
  if (xOn("--he_image")) s.add("palom");      // certain only for one bundle with --he_image; a manifest runs it per row with HE (see its hint)
  if (qc) { s.add("qcb"); s.add("qca"); }
  if (ta && mode !== "cells" && vz !== "segmentation") s.add("hulls");
  if (isTrue("--run_tangram") || isTrue("--run_dotpy")) { s.add("types"); if (xOn("--ref_h5ad")) s.add("ref"); }
  if (isTrue("--run_terra") || isTrue("--run_nichecompass") || isTrue("--export_spatialdata")) s.add("export");
  return s;
}
const RUN = [
  { id: "pipeline", entry: null,
    nodes: ["sheet", "ref", "mirror", "palom", "qcb", "reseg", "hulls", "xr", "qca", "types", "export"],
    t: "Resegment, import, and whatever else you ask for",
    p: "The usual run: each bundle, once per method, is resegmented and imported back with Xenium Ranger. QC, H&amp;E registration (rows with <code>HE</code>), cell-type mapping and the exports join when you ask for them.",
    need: "<code>--manifest</code> (or <code>--xenium_bundle</code> for one bundle); a container profile.",
    live: () => [...runState()] },
  { id: "palom", nodes: ["sheet", "palom"],
    t: "Register H&E images only",
    p: "PALOM on every manifest row: either a <code>xenium_exp</code> bundle with an <code>HE</code> image, or any two images given as <code>id</code>, <code>ref_image</code> and <code>moving_image</code>.",
    need: "<code>--manifest</code> with <code>xenium_exp</code> + <code>HE</code>, or <code>id</code> + <code>ref_image</code> + <code>moving_image</code>." },
  { id: "tangram", nodes: ["ref", "types"],
    t: "Tangram on one bundle",
    p: "Converts one bundle to <code>.h5ad</code>, maps the reference onto it with Tangram and writes the cell types back. No resegmentation: give it a bundle from an earlier run.",
    need: "<code>--bundle</code> (one Xenium bundle folder) and <code>--ref_h5ad</code>." },
  { id: "dotpy", nodes: ["types"],
    t: "DOTPY from AnnData you already have",
    p: "DOTPY on each manifest row's pair of AnnData files, with no bundle conversion.",
    need: "<code>--manifest</code> with columns <code>sample</code>, <code>sc_adata</code> (reference) and <code>sp_adata</code> (spatial)." },
  { id: "terra", nodes: ["export"],
    t: "TERRA from AnnData",
    p: "TERRA on each manifest row's <code>.h5ad</code>. Work in progress: only expected to run on the Sanger farm with <code>-profile sanger,singularity</code>.",
    need: "<code>--manifest</code> with columns <code>id</code> and <code>anndata</code>.",
    warn: "TERRA is work in progress and only supported with <code>-profile sanger,singularity</code> for now." },
  { id: "nichecompass", nodes: ["export"],
    t: "NicheCompass from AnnData",
    p: "NicheCompass on each manifest row's AnnData, split by <code>--sample_key</code>, then trained and analysed.",
    need: "<code>--manifest</code> with columns <code>id</code> and <code>anndatas</code>; <code>--cell_type_key</code>, <code>--sample_key</code>, <code>--counts_key</code>, <code>--spatial_key</code>." },
  { id: "segger_predict", nodes: ["sheet", "seggerp"],
    t: "Segger on its own",
    p: "Segger's prediction and export on every bundle in the manifest, with no import or QC.",
    need: "<code>--manifest</code> with <code>xenium_exp</code>." },
  { id: "integrate_omero", nodes: ["omero"],
    t: "Add analyses and OMERO annotations to a bundle",
    p: "One bundle, plus analysis files added one after another and, with an OMERO image ID, that image's annotations.",
    need: "<code>--xenium_bundle</code>; <code>--analysis_files</code> and/or <code>--omero_image_id</code>." },
];
const ALL = RUN.map(m => m.id);
const OPTS = [
  {g: "Inputs", f: "--manifest", t: "text", v: "samplesheets/xenium_exp.csv", on: true, only: ["pipeline", "palom", "dotpy", "terra", "nichecompass", "segger_predict"],
   req: m => m.id !== "pipeline", h: m => m.id === "pipeline" ? "one bundle per row; rows with <code>HE</code> also run step 2. Or <code>--xenium_bundle</code>" : "this mode's own columns: see above",
   bad: (v, m = RUN[bd.m]) => m.id === "pipeline" && bd.o["--xenium_bundle"].on && "use --manifest or --xenium_bundle, not both"},
  {g: "Inputs", f: "--xenium_bundle", t: "text", v: "/path/to/xenium/output-bundle", only: ["pipeline", "integrate_omero"],
   req: m => m.id === "integrate_omero", h: () => "a single bundle instead of a manifest"},
  {g: "Inputs", f: "--sample_id", t: "text", v: "sample_1", only: ["pipeline"], dis: b => !b.o["--xenium_bundle"].on && "only with --xenium_bundle", h: () => "default: the bundle's folder name"},
  {g: "Inputs", f: "--he_image", t: "text", v: "/path/to/he.ndpi", only: ["pipeline"], dis: b => !b.o["--xenium_bundle"].on && "a manifest uses its HE column", h: () => "runs PALOM for this bundle"},
  {g: "Inputs", f: "--bundle", t: "text", v: "/path/to/out/bundles/sample_1/proseg", only: ["tangram"], req: () => true, h: () => "one Xenium bundle folder"},
  {g: "Inputs", f: "--ref_h5ad", t: "text", v: "/path/to/reference.h5ad", only: ["pipeline", "tangram"], req: m => m.id === "tangram",
   h: () => "reference for Tangram and DOTPY, for rows without their own"},
  {g: "Inputs", f: "--manifest_sep", t: "text", v: "\\t", only: ["pipeline", "palom", "segger_predict"], h: () => "delimiter; default <code>,</code>"},
  {g: "Inputs", f: "--out_dir", t: "text", v: "results", always: true, h: () => "default: a time-stamped folder"},
  {g: "Segmentation", f: "--segmentation_methods", t: "text", v: CONFIG.methods, only: ["pipeline"], h: () => "comma-separated: " + VALID_METHODS.join(", "),
   bad: v => { const t = v.split(",").map(s => s.trim().toLowerCase()).filter(Boolean), u = t.filter(x => !VALID_METHODS.includes(x));
     return !t.length ? "give at least one method" : u.length ? "unknown: " + u.join(", ") : ""; }},
  {g: "Segmentation", f: "--nuclei_segmentation_method", t: "sel", vals: ["none", "cellpose", "stardist"], only: ["pipeline"], h: () => "nuclei for the <code>--cells</code> imports"},
  {g: "Segmentation", f: "--baysor_prior_method", t: "sel", vals: ["cellpose", "stardist", "instanseg"], only: ["pipeline"],
   dis: () => !methodsOf().includes("baysor_run") && "only baysor_run reads it", h: () => "image prior for <code>baysor_run</code>"},
  {g: "Segmentation", f: "--baysor_scale", t: "text", v: "30", only: ["pipeline"], dis: () => !methodsOf().some(m => m.startsWith("baysor")) && "only Baysor reads it", h: () => "Baysor's expected cell radius",
   bad: v => !/^\d+(\.\d+)?$/.test(v.trim()) && "a number"},
  {g: "Segmentation", f: "--cell_diameters", t: "text", v: "30", only: ["pipeline"], dis: () => !methodsOf().some(m => m === "cellpose" || (m === "baysor_run")) && "only tiled Cellpose reads it", h: () => "Cellpose's cell diameter, in pixels"},
  {g: "Segmentation", f: "--default_image_file_path", t: "text", v: CONFIG.image, only: ["pipeline", "palom"], h: () => "image inside each bundle"},
  {g: "Import", f: "--xr_import_mode", t: "sel", vals: ["transcript_assignment", "cells", "both"], only: ["pipeline"],
   dis: () => !methodsOf().some(m => TA_METHODS.includes(m)) && "image methods are always imported with --cells", h: () => "how transcript methods are imported"},
  {g: "Import", f: "--xr_viz_polygons", t: "sel", vals: ["concave_hull", "convex_hull", "segmentation"], only: ["pipeline"],
   dis: () => (!methodsOf().some(m => TA_METHODS.includes(m)) || (xOn("--xr_import_mode") && xVal("--xr_import_mode") === "cells")) && "only transcript-assignment imports read it", h: () => "outlines Xenium Ranger shows"},
  {g: "QC", f: "--run_qc", t: "sel", vals: ["true", "false"], on: true, only: ["pipeline"], h: () => "SegTraQ (all groups) and MultiQC, before and after"},
  {g: "QC", f: "--segtraq_metrics", t: "text", v: "baseline,clustering_stability", only: ["pipeline"], h: () => "all, none, or any of baseline, clustering_stability, region_similarity, volume",
   bad: v => { const ok = ["all", "none", "false", "0", "baseline", "clustering_stability", "region_similarity", "volume"], u = v.split(",").map(s => s.trim().toLowerCase()).filter(s => s && !ok.includes(s));
     return u.length ? "unknown: " + u.join(", ") : ""; }},
  {g: "QC", f: "--run_multiqc", t: "sel", vals: ["true", "false"], only: ["pipeline"], dis: () => isTrue("--run_qc") && "already on with --run_qc true", h: () => "MultiQC only"},
  {g: "Downstream", f: "--run_tangram", t: "sel", vals: ["true", "false"], only: ["pipeline"], h: () => "needs a reference per sample"},
  {g: "Downstream", f: "--run_dotpy", t: "sel", vals: ["true", "false"], only: ["pipeline"], h: () => "needs a reference per sample"},
  {g: "Downstream", f: "--save_format", t: "sel", vals: ["h5ad", "spatialdata", "both"], only: ["pipeline", "tangram"],
   dis: (b, m = RUN[b.m]) => m.id === "pipeline" && !isTrue("--run_tangram") && "only Tangram reads it", h: () => "how Tangram's cell types are saved"},
  {g: "Downstream", f: "--run_terra", t: "sel", vals: ["true", "false"], only: ["pipeline"], h: () => "work in progress; Sanger farm only"},
  {g: "Downstream", f: "--run_nichecompass", t: "sel", vals: ["true", "false"], only: ["pipeline"], h: () => "needs the four keys below"},
  ...["cell_type_key", "sample_key", "counts_key", "spatial_key"].map((k, i) => ({g: "Downstream", f: "--" + k, t: "text", v: ["cell_type", "sample", "counts", "spatial"][i],
    only: ["pipeline", "nichecompass"], req: m => m.id === "nichecompass" || isTrue("--run_nichecompass"),
    dis: (b, m = RUN[b.m]) => m.id === "pipeline" && !isTrue("--run_nichecompass") && "only NicheCompass reads it", h: () => "AnnData key for NicheCompass"})),
  {g: "Downstream", f: "--export_spatialdata", t: "sel", vals: ["true", "false"], only: ["pipeline"], h: () => "see the warning: nothing extra is published"},
  {g: "OMERO", f: "--analysis_files", t: "text", v: "clusters.csv,annotations.h5ad", only: ["integrate_omero"], h: () => "CSV or h5ad, added in this order"},
  {g: "OMERO", f: "--omero_image_id", t: "text", v: "12345", only: ["integrate_omero"], h: () => "copy the bundle and add this image's annotations"},
  {g: "OMERO", f: "--output_type", t: "sel", vals: ["h5ad", "spatialdata"], only: ["integrate_omero"], h: () => "what each integration writes"},
  {g: "Run", f: "-profile", t: "sel", vals: ["sanger,singularity", "local,docker", "docker"], on: true, always: true, h: () => "Sanger farm, or Docker on your machine"},
  {g: "Run", f: "--mirror", t: "sel", vals: ["true", "false"], only: ["pipeline"], h: () => "copy bundles locally first"},
  {g: "Run", f: "-resume", t: "bool", on: true, always: true, h: () => "reuse finished tasks in <code>work/</code>"},
];
const RUN_NOTE = "Every flag also works as a key in a <code>-params-file</code> YAML (<code>params.yaml</code> in the repository is an example). <code>--export_spatialdata true</code> on its own publishes nothing today: the README says it writes a SpatialData <code>.zarr</code>, but <code>main.nf</code> never publishes the export.";

/* ───────────── Find anything (§10) ─────────────
   Flags, columns, files and processes, each read from main.nf, nextflow.config, conf/modules.config or the modules.
   Text uses `backticks` for literals. `sets`: steps that make it (or read the flag); `uses`: steps that read it later. */
const INDEX = [];
{
const add = (k, list) => list.forEach(e => INDEX.push({k, sets: [], uses: [], ...e}));
add("flag", [
  {lit: "--mode", grp: "Nextflow", m: "Picks what runs: `pipeline` (the default) or one stage on its own.", def: "pipeline",
   vals: "pipeline · palom · tangram · dotpy · terra · nichecompass · segger_predict · integrate_omero", src: "main.nf",
   more: "Replaces the former `-entry RUN_*` entry points, which strict syntax doesn't support."},
  {lit: "-profile", grp: "Nextflow", m: "Container and executor: `sanger,singularity` on the Sanger farm, `local,docker` or `docker` elsewhere; add `prov` for provenance.", def: "none", src: "nextflow.config"},
  {lit: "-params-file", grp: "Nextflow", m: "A YAML of run settings; `params.yaml` in the repository is an example.", def: "none", src: "README"},
  {lit: "-resume", grp: "Nextflow", m: "Reuse finished tasks cached in `work/`.", def: "off", src: "Nextflow"},
  {lit: "--manifest", grp: "Inputs", m: "CSV listing Xenium bundles, one per row (`xenium_exp`). Mutually exclusive with `--xenium_bundle`.", def: "null", sets: ["sheet"], uses: ["mirror", "palom", "qcb", "reseg"], src: "workflows/xenium_bundle_inputs.nf"},
  {lit: "--manifest_sep", grp: "Inputs", m: "The manifest's delimiter.", def: ",", sets: ["sheet"], src: "nextflow.config"},
  {lit: "--xenium_bundle", grp: "Inputs", m: "One bundle instead of a manifest; also `--mode integrate_omero`'s input.", def: "null", sets: ["sheet"], uses: ["reseg", "omero"], src: "workflows/xenium_bundle_inputs.nf"},
  {lit: "--sample_id", grp: "Inputs", m: "With `--xenium_bundle`: the sample's ID and output name.", def: "the bundle's folder name", sets: ["sheet"], src: "workflows/xenium_bundle_inputs.nf"},
  {lit: "--he_image", grp: "Inputs", m: "With `--xenium_bundle`: an H&E image to register with PALOM.", def: "null", sets: ["palom"], src: "workflows/xenium_bundle_inputs.nf"},
  {lit: "--ref_h5ad", grp: "Inputs", m: "Default single-cell reference for Tangram and DOTPY, for rows without `ref_h5ad`; `--mode tangram`'s reference.", def: "null", sets: ["ref"], uses: ["types"], src: "workflows/xenium_bundle_inputs.nf, main.nf"},
  {lit: "--out_dir", grp: "Inputs", m: "Root of every published output; same as `-output-dir`.", def: "./<yyyy-MM-dd_HH-mm-ss>", src: "nextflow.config"},
  {lit: "--default_transcript_file_name", grp: "Inputs", m: "The transcripts file inside each bundle.", def: CONFIG.transcripts, uses: ["reseg"], src: "nextflow.config"},
  {lit: "--default_image_file_path", grp: "Inputs", m: "The morphology image inside each bundle, for image-based methods and PALOM's reference.", def: CONFIG.image, uses: ["palom", "reseg"], src: "nextflow.config"},
  {lit: "--mirror", grp: "Run", m: "Copy each bundle's needed files into the work directory first.", def: "false", sets: ["mirror"], src: "main.nf"},
  {lit: "--segmentation_methods", grp: "Segmentation", m: "One or more methods, comma-separated or a YAML list.", def: CONFIG.methods, vals: VALID_METHODS.join(" · "), sets: ["reseg"], uses: ["hulls", "xr"], src: "main.nf"},
  {lit: "--nuclei_segmentation_method", grp: "Segmentation", m: "Segment nuclei too, for the `--cells` imports.", def: CONFIG.nuclei, vals: "none · cellpose · stardist", sets: ["reseg"], uses: ["xr"], src: "main.nf",
   warn: "Not applied to transcript-assignment imports: Xenium Ranger can't combine them with nuclei."},
  {lit: "--baysor_prior_method", grp: "Segmentation", m: "The image segmentation `baysor_run` uses as its prior.", def: "cellpose", sets: ["reseg"], src: "workflows/main.nf"},
  {lit: "--baysor_config", grp: "Segmentation", m: "An optional Baysor TOML config.", def: "[]", sets: ["reseg"], src: "workflows/main.nf"},
  {lit: "--baysor_scale", grp: "Segmentation", m: "Baysor's scale (expected cell radius).", def: "30", sets: ["reseg"], src: "workflows/main.nf"},
  {lit: "--cell_diameters", grp: "Segmentation", m: "Cell diameter for tiled Cellpose.", def: "[30]", sets: ["reseg"], src: "workflows/main.nf"},
  {lit: "--xr_import_mode", grp: "Import", m: "How transcript methods are imported: their assignments, their 2D polygons, or both.", def: CONFIG.importMode, vals: "transcript_assignment · cells · both", sets: ["xr"], uses: ["hulls"], src: "main.nf",
   more: "`both` writes a second bundle per method, suffixed `_ta`. Replaces the deprecated `--xr_transcript_assignment true|false`, still accepted."},
  {lit: "--xr_viz_polygons", grp: "Import", m: "Outlines shown for transcript-assignment imports.", def: CONFIG.viz, vals: "concave_hull · convex_hull · segmentation", sets: ["hulls"], uses: ["xr"], src: "main.nf, conf/modules.config"},
  {lit: "--units", grp: "Import", m: "Override the units passed to Xenium Ranger; otherwise inferred per method.", def: "inferred", sets: ["xr"], src: "main.nf"},
  {lit: "--coordinate_transform", grp: "Import", m: "A transform for `--cells` imports; ignored by Xenium Ranger for transcript assignments.", def: "[]", sets: ["xr"], src: "main.nf"},
  {lit: "--run_qc", grp: "QC", m: "MultiQC plus every SegTraQ group, before and after.", def: "false", sets: ["qcb"], uses: ["qca"], src: "main.nf"},
  {lit: "--segtraq_metrics", grp: "QC", m: "SegTraQ groups to run before and after.", def: "[]", vals: "all · none · baseline · clustering_stability · region_similarity · volume", sets: ["qcb"], uses: ["qca"], src: "main.nf"},
  {lit: "--run_multiqc", grp: "QC", m: "MultiQC on the input bundles and per method after the import.", def: "false", sets: ["qcb"], uses: ["qca"], src: "main.nf"},
  {lit: "--run_tangram", grp: "Downstream", m: "Tangram on each resegmented bundle with a reference.", def: "false", sets: ["types"], src: "main.nf"},
  {lit: "--run_dotpy", grp: "Downstream", m: "DOTPY on each resegmented bundle with a reference.", def: "false", sets: ["types"], src: "main.nf"},
  {lit: "--save_format", grp: "Downstream", m: "How Tangram's cell types are written back.", def: "h5ad", vals: "h5ad · spatialdata · both", sets: ["types"], src: "workflows/tangram.nf"},
  {lit: "--add_imputed_genes", grp: "Downstream", m: "Add Tangram's imputed genes; with `--add_celltypes false` too, the write-back is skipped.", def: "true", sets: ["types"], src: "nextflow.config"},
  {lit: "--add_celltypes", grp: "Downstream", m: "Add Tangram's cell types to the bundle.", def: "true", sets: ["types"], src: "nextflow.config"},
  {lit: "--tangram_use_gpu", grp: "Downstream", m: "Run Tangram on the GPU queue.", def: "false", sets: ["types"], src: "nextflow.config"},
  {lit: "--dotpy_use_gpu", grp: "Downstream", m: "Run DOTPY on the GPU queue.", def: "true", sets: ["types"], src: "nextflow.config"},
  {lit: "--export_spatialdata", grp: "Downstream", m: "Export each resegmented bundle with spatialdata-io, also as a `.zarr`.", def: "false", sets: ["export"], src: "main.nf",
   warn: "The README says this writes a SpatialData `.zarr`, but `main.nf` never publishes `SPATIALDATA_XENIUMBUNDLE`'s output: on its own the flag publishes nothing."},
  {lit: "--run_terra", grp: "Downstream", m: "TERRA on the exported h5ad.", def: "false", sets: ["export"], src: "main.nf", warn: "Work in progress; only expected to run with `-profile sanger,singularity`."},
  {lit: "--run_nichecompass", grp: "Downstream", m: "NicheCompass on the exported h5ad.", def: "false", sets: ["export"], src: "main.nf"},
  {lit: "--cell_type_key", grp: "Downstream", m: "NicheCompass: `obs` column of cell types. Required with `--run_nichecompass`; siblings `--sample_key`, `--counts_key`, `--spatial_key`.", also: "sample_key counts_key spatial_key", def: "null", sets: ["export"], src: "main.nf"},
  {lit: "--bundle", grp: "Inputs", m: "`--mode tangram`: the one bundle folder to map.", def: "null", sets: ["types"], src: "main.nf"},
  {lit: "--analysis_files", grp: "OMERO", m: "`--mode integrate_omero`: CSV or h5ad files to add, in order.", def: "null", sets: ["omero"], src: "workflows/main.nf"},
  {lit: "--omero_image_id", grp: "OMERO", m: "`--mode integrate_omero`: copy the bundle and add this OMERO image's annotations.", def: "null", sets: ["omero"], src: "workflows/main.nf"},
  {lit: "--output_type", grp: "OMERO", m: "`--mode integrate_omero`: what each integration writes.", def: "h5ad", vals: "h5ad · spatialdata", sets: ["omero"], src: "workflows/main.nf"},
  {lit: "--gpu_group", grp: "Run", m: "LSF GPU group for `process_gpu` steps (Segger, DOTPY).", def: "null", src: "nextflow.config, conf/modules.config"},
]);

add("column", [
  {lit: "xenium_exp", slot: "manifest", m: "The bundle's path; required.", sets: ["sheet"], src: "workflows/xenium_bundle_inputs.nf"},
  {lit: "HE", slot: "manifest", m: "An H&E image for PALOM.", sets: ["sheet"], uses: ["palom"], src: "workflows/xenium_bundle_inputs.nf"},
  {lit: "ref_h5ad", slot: "manifest", m: "A per-sample reference for Tangram and DOTPY.", sets: ["sheet"], uses: ["types"], src: "workflows/xenium_bundle_inputs.nf"},
  {lit: "sample_id", slot: "manifest", m: "The sample's output name; default `id`.", also: "id", sets: ["sheet"], src: "workflows/xenium_bundle_inputs.nf"},
  {lit: "xr_import", slot: "bundles.csv", m: "`cells` or `transcript_assignment`.", sets: ["xr"], src: "main.nf"},
  {lit: "nuclei_method", slot: "bundles.csv", m: "The nuclei method, `none` for transcript assignments.", sets: ["xr"], src: "main.nf"},
  {lit: "num_cells", slot: "baseline summary", m: "Cells in the segmentation.", also: "perc_unassigned_transcripts", sets: ["qcb", "qca"], src: "segtraq_qc.py"},
  {lit: "adjusted_rand_index", slot: "clustering metrics", m: "Clustering stability: also `cluster_connectedness`, `silhouette_score`.", also: "silhouette_score cluster_connectedness", sets: ["qcb", "qca"], src: "segtraq_qc.py"},
]);

add("file", [
  {lit: "bundles.csv", m: "Index of resegmented bundles.", sets: ["xr"], src: "main.nf output block"},
  {lit: "<sample_id>_proseg-output.zarr", m: "proseg's SpatialData output.", sets: ["reseg"], src: "modules/nf-core/proseg"},
  {lit: "<id>_<method>.hulls.geojson", m: "Transcript hulls, the import's `--viz-polygons`; not published.", sets: ["hulls"], uses: ["xr"], src: "modules/local/geojson/transcripthulls"},
  {lit: "multiqc_report.html", m: "MultiQC report, before and per method after.", sets: ["qcb", "qca"], src: "modules/nf-core/multiqc"},
  {lit: "tangram_aligned.h5ad", m: "Tangram's mapping.", also: "tangram_gene_proj.h5ad spatial_with_tangram_celltypes.h5ad", sets: ["types"], src: "modules/sanger-cellgeni/tangram"},
  {lit: "ro-crate-metadata.json", m: "Workflow Run RO-Crate, with `-profile prov`.", src: "nextflow.config prov profile"},
]);

add("process", [
  {lit: "MIRRORXENIUM", m: "Copies the needed bundle files locally.", sets: ["mirror"], res: "1 CPU · 1 GB ×2 per retry · imaging", src: "modules/local/mirrorxenium"},
  {lit: "SPATIAL_SCRAFTPALOM", m: "Registers the H&E with PALOM.", sets: ["palom"], res: "2 CPUs · 40 GB × attempt", src: "modules/sanger-cellgeni/spatial/scraftpalom"},
  {lit: "SEGTRAQ_QC", m: "SegTraQ metric groups on a bundle.", sets: ["qcb", "qca"], res: "8 CPUs · 200 GB ×2 per retry", src: "modules/sanger-cellgeni/segtraq/qc"},
  {lit: "MULTIQC", m: "MultiQC over bundles.", sets: ["qcb", "qca"], res: "1 CPU · 114 GB ×2 per retry", src: "modules/nf-core/multiqc"},
  {lit: "PROSEG", m: "proseg on a bundle's transcripts.", also: "PROSEG_TO_BAYSOR GEOJSON_FEATURECOLLECTION", sets: ["reseg"], res: "16 CPUs · 128 GB ×2 per retry", src: "subworkflows/local/proseg_subprocess.nf"},
  {lit: "SEGGER_SEGMENT", m: "Segger's prediction, on a GPU.", also: "SEGGER_EXPORT", sets: ["reseg", "seggerp"], res: "1 shared GPU · cub22-inference", src: "subworkflows/sanger-cellgeni/segger_predict"},
  {lit: "BAYSOR_RUN", m: "Baysor, without or with an image prior.", sets: ["reseg"], res: "process_high: 100 GB × attempt", src: "modules/local/baysor/run"},
  {lit: "IMAGING_CELLPOSE", m: "Cellpose on one tile; tiles merged after.", also: "TILED_SEGMENTATION IMAGING_INSTANSEG MERGEOUTLINES", sets: ["reseg"], res: "1 CPU · 20 GB × attempt · 6 at once", src: "subworkflows/sanger-cellgeni/tiled_segmentation"},
  {lit: "STARDIST", m: "StarDist on the whole image.", sets: ["reseg"], res: "2 CPUs · 32 GB ×2 per retry", src: "modules/sanger-cellgeni/stardist"},
  {lit: "GEOJSON_PIXELSTOMICRONS", m: "Converts pixel nuclei to microns for micron cells.", sets: ["reseg"], src: "modules/local/geojson/pixelstomicrons"},
  {lit: "GEOJSON_TRANSCRIPTHULLS", m: "Hulls of each cell's transcripts.", sets: ["hulls"], res: "1 CPU · 64 GB ×2 per retry", src: "modules/local/geojson/transcripthulls"},
  {lit: "XENIUMRANGER_IMPORT_SEGMENTATION", m: "Imports the new cells into the bundle.", sets: ["xr"], res: "16 CPUs · 128 GB ×2 per retry · imaging", src: "modules/nf-core/xeniumranger/import-segmentation"},
  {lit: "XENIUM_BUNDLE_TO_H5AD", m: "Bundle → h5ad for Tangram and DOTPY.", sets: ["types"], src: "modules/local/bundle2h5ad"},
  {lit: "TANGRAM", m: "Maps the reference onto space.", also: "XENIUM_INTEGRATE_WITH_TYPE", sets: ["types"], res: "8 CPUs · 200 GB × attempt · 12 h", src: "modules/sanger-cellgeni/tangram"},
  {lit: "DOTPY", m: "Transfers cell types by optimal transport.", sets: ["types"], res: "32 GB × attempt · gpu queue", src: "modules/sanger-cellgeni/dotpy"},
  {lit: "SPATIALDATA_XENIUMBUNDLE", m: "Exports a bundle as h5ad (and zarr).", sets: ["export"], res: "1 CPU · 50 GB × attempt", src: "modules/local/spatialdata/xeniumbundle"},
  {lit: "SPATIAL_TERRA", m: "TERRA on an h5ad.", sets: ["export"], res: "2 CPUs · 80 GB × attempt · GPU", src: "modules/sanger-cellgeni/spatial/terra"},
  {lit: "NICHECOMPASS", m: "Split, preprocess, train and analyse with NicheCompass.", sets: ["export"], src: "subworkflows/sanger-cellgeni/nichecompass"},
  {lit: "XENIUM_INTEGRATE", m: "Adds an analysis file to a bundle.", also: "COPY_XENIUM_BUNDLE OMERO_ANNOT_XENIUM", sets: ["omero"], src: "modules/local/integrate_analysis"},
]);
}
