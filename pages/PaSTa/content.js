/* PaSTa: the page's data. Values mirrored from main.nf, workflows/main.nf, nextflow.config, conf/module.config,
   the subworkflows and modules under subworkflows/ and modules/, and bin/to_spatialdata.py; update them here when
   the pipeline changes, and say what changed in CHANGELOG.md. */

const CONFIG = {
  // read by the page
  minProb: "0.95", expand: 80, refCycle: 1, refChannel: "DAPI", seg: "CELLPOSE", diam: "[30]", chs: "[1, 2]",
  baseUrl: "http://webatlas.cog.sanger.ac.uk/s3/",
  // read by the framework
  run: "nextflow run .",                            // README: run from a clone
  modeFlag: "--workflow",
  findSources: "<code>main.nf</code>, <code>workflows/main.nf</code>, <code>nextflow.config</code>, <code>conf/module.config</code>, the modules and <code>bin/to_spatialdata.py</code>",
  retries: "exit 130–140 → retry, up to 5 times; memory × attempt. Any other error stops the run.",
};
const CHIPS = {ma: "MicroAligner", cp: "Cellpose", sf: "Spotiflow", pc: "PoSTcode"};
const DIS = "decoding_image_series", DST = "decoding_image_stack", PIS = "peak_counting_image_series", PST = "peak_counting_image_stack";
const DECODING = [DIS, DST], SERIES = [DIS, PIS];
const SEG_METHODS = ["CELLPOSE", "STARDIST", "INSTANSEG", "DEEPCELL"];

/* ───────────── Map data (§4) ─────────────
   The vertical map (§3): steps top to bottom in tour order. Segmentation and spot calling run side by side, so
   spot calling and the two decoding steps after it take the side lane; the lines merge where SpatialData is built.
   The Vitessce config is written alongside the OMERO tables. Every step runs once per sample, all samples in
   parallel (a deck); segmentation and spot calling also split each image into tiles. */
const LAYOUT = {vertical: {}, rowTop: 64, rowGap: 24, sheetPad: 14};
const STAGES = [
  {t: "Inputs",   s: "in the -params-file"},
  {t: "Register", s: "× N samples, in parallel", stack: true},
  {t: "Find cells and spots", s: "× tiles, in parallel", stack: true},
  {t: "Decode",   s: "decoding only", stack: true},
  {t: "Assemble", s: "× N samples, in parallel", stack: true},
  {t: "Export",   s: "decoding only", stack: true},
];
const NODES = [
  {id: "img",   c: 0, kind: "file", t: "images × N samples", s: "images: or image_stack:", findName: "Images",
   rows: [{k: "images", n: "per-cycle files"}, {k: "image_stack", n: "or one stack"}]},
  {id: "chn",   c: 0, kind: "file", mini: true, feeds: "reg", opt: true, t: "ch_channel_names_json", s: "VALIS only", findName: "Channel names (VALIS)"},
  {id: "cb",    c: 0, kind: "file", mini: true, feeds: "dec", t: "codebook", s: "per sample", findName: "Codebook"},
  {id: "omx",   c: 0, kind: "file", mini: true, feeds: "omi", dashed: true, t: "importsegmentation", s: "OMERO target", findName: "OMERO import targets"},
  {id: "reg",   c: 1, stack: true, t: "Register cycles", s: "MICRO_ALIGNER_REGISTRATION · VALIS_REGISTRATION", vs: "MICRO_ALIGNER_REGISTRATION", chip: "ma"},
  {id: "seg",   c: 2, stack: true, t: "Segment cells", s: "TILED_SEGMENTATION", chip: "cp"},
  {id: "spots", c: 2, stack: true, lane: 1, row: "seg", t: "Call spots", s: "TILED_SPOTIFLOW", chip: "sf"},
  {id: "prof",  c: 3, stack: true, lane: 1, t: "Read spot profiles", s: "EXTRACT_PEAK_PROFILE"},
  {id: "dec",   c: 3, stack: true, lane: 1, t: "Decode", s: "POSTCODE_PREPROCESS · _DECODE · _POSTPROCESS", vs: "POSTCODE_*", chip: "pc"},
  {id: "sd",    c: 4, stack: true, t: "Build SpatialData", s: "TO_SPATIALDATA"},
  {id: "omt",   c: 5, stack: true, t: "OMERO tables", s: "SPATIALDATA_EXPORTOMEROTABLE", vs: "…_EXPORTOMEROTABLE"},
  {id: "vit",   c: 5, stack: true, lane: 1, row: "omt", t: "Vitessce config", s: "SPATIAL_GENERATEVITESSCECONFIG", vs: "…_GENERATEVITESSCECONFIG"},
  {id: "omi",   c: 5, stack: true, dashed: true, t: "Import into OMERO", s: "OMERO_IMPORTSEGMENTATION"},
];
// Lines join the steps' badges; the core routes them. Peak counting has no decoding: its spots go straight to
// SpatialData, the dashed line. The small inputs need no line: they sit in the card of the step that reads them.
const WIRES = [
  {a: "img", b: "reg"},
  {a: "reg", b: "seg"}, {a: "reg", b: "spots"},
  {a: "spots", b: "prof"}, {a: "prof", b: "dec"},
  {a: "seg", b: "sd"}, {a: "dec", b: "sd"},
  {a: "spots", b: "sd", dash: true},
  {a: "sd", b: "omt"}, {a: "sd", b: "vit"},
  {a: "omt", b: "omi", dash: true},
];
const LEGEND = {
  wire: "data flow", dashWire: "peak counting, or only if you ask",
  deck: "per sample, in parallel", file: "an input, not a step", dashBox: "only with importsegmentation",
};

/* ───────────── Chapters (§5) ─────────────
   The default run, --workflow decoding_image_series, in map order. Resources are conf/module.config's; where its
   withName names a module that a subworkflow includes under another name, Find anything says so. */
const RES = {
  ma: "10 CPUs · 50 GB × attempt · <code>imaging</code> queue, set as <code>withName: IMAGING_MICROALIGNER</code> (see Find anything)",
  def: "the default: 2 GB × attempt",
  cp: "30 GB × attempt · 1 shared GPU, 8 GB · <code>gpu-normal</code> queue · at most 6 tiles at once, set as <code>withName: IMAGING_CELLPOSE</code> (see Find anything)",
  sf: "20 GB × attempt · 1 shared GPU, 2 GB · <code>gpu-normal</code> queue, set as <code>withName: IMAGING_TILEDSPOTIFLOW</code> (see Find anything); merging peaks 20 GB × attempt",
  m20: "20 GB × attempt",
};
const CHAPTERS = [
  { short: "Register", nodes: ["reg"], tag: "per sample, in parallel · image series only",
    parts: [
      { label: "MicroAligner", t: "Line every cycle up with the reference cycle",
        p: "Each imaging cycle is a separate file, and the slide never sits in exactly the same place twice. <code>MICRO_ALIGNER_REGISTRATION</code> writes two configs and runs MicroAligner twice: a feature-based registration of every cycle onto the reference, then an optical flow registration of that result. Out comes one stack with every cycle's channels.",
        tags: [["tool", "MicroAligner"], ["opt", `--registration_method microaligner`], ["opt", `--reference_channel ${CONFIG.refChannel}`], ["opt", `--reference_cycle ${CONFIG.refCycle}`]],
        io: [["Runs", "<code>GENERATE_FEAT_REG_YAML</code>, <code>GENERATE_OPTFLOW_REG_YAML</code>, then <code>MICROALIGNER_FEATREG</code> → <code>MICROALIGNER_OPTFLOWREG</code>"],
             ["Reads", "the sample's <code>images</code>, in cycle order"],
             ["Writes", "<code>&lt;sample_id&gt;_optflow_reg_result_stack.tif</code>; the two configs to <code>registration_configs/</code>"],
             ["Resources", RES.ma]],
        why: "<b>Linear first, then local.</b> Feature registration fixes the shift and rotation of the whole slide quickly; optical flow then corrects small local distortions, at full resolution. One pass of either alone leaves spots of the same molecule apart from cycle to cycle, and decoding needs them on the same pixel.",
        rule: `every cycle → cycle <code>reference_cycle</code> (<code>${CONFIG.refCycle}</code>), matched on the channel <code>reference_channel</code> (<code>${CONFIG.refChannel}</code>): feature registration (tiles of 2000 px), then optical flow (tiles of 1000 px)`,
        scene: sceneRegMa },
      { label: "VALIS", t: "Or register the slides with VALIS",
        p: "With <code>--registration_method valis</code>, <code>VALIS_REGISTRATION</code> takes the first image as the reference and the rest as moving slides: it registers them, warps them, and merges them into one OME-TIFF. Channel names come from <code>ch_channel_names_json</code> when a sample has one; otherwise VALIS keeps its own.",
        tags: [["tool", "VALIS"], ["opt", "--registration_method valis"], ["opt", "ch_channel_names_json"]],
        io: [["Runs", "<code>VALIS_REGISTER</code> → <code>VALIS_WARP</code> → <code>VALIS_MERGE</code>"],
             ["Reads", "the sample's <code>images</code> (first = reference), optionally its channel-names JSON"],
             ["Writes", "<code>&lt;sample_id&gt;_merged.ome.tiff</code> (not published)"],
             ["Resources", RES.def + "; no block in <code>conf/module.config</code>"]],
        why: "<b>Only for image series that are decoded.</b> <code>peak_counting_image_series</code> always uses MicroAligner, and only for samples with more than one image: a single image, such as RNAScope-like data, is used as it is.",
        rule: "first image = reference · every other image registered to it · <code>reference_cycle</code> and <code>reference_channel</code> aren't read",
        scene: sceneRegValis },
    ] },
  { short: "Segment cells", nodes: ["seg"], tag: "per sample · tiles in parallel · GPU for Cellpose",
    t: "Cut the image into tiles and find the cells in each",
    p: "<code>TILED_SEGMENTATION</code> splits the registered image into tiles, runs the method in <code>--segmentation_method</code> on every tile at once, then merges the tiles' outlines into one set of cell polygons for the sample.",
    tags: [["tool", "Cellpose"], ["tool", "tile-2d-image, merge-polygons"], ["opt", `--segmentation_method ${CONFIG.seg}`], ["opt", `cell_diameters ${CONFIG.diam}`]],
    io: [["Runs", "<code>GENERATE_TILE_COORDS</code> → <code>CELLPOSE</code>, <code>STARDIST</code>, <code>INSTANSEG</code> or <code>DEEPCELL</code> per tile → <code>MERGEOUTLINES</code>"],
         ["Reads", "the registered image (or the stack)"],
         ["Writes", "<code>&lt;sample_id&gt;_merged.geojson</code>, to <code>segmentation/</code>"],
         ["Resources", "Cellpose: " + RES.cp]],
    why: "<b>Tiles make a whole slide fit on a GPU.</b> A full image is too large to segment in one go; each tile is a small job, and overlapping cells at tile edges are resolved when the outlines are merged. Cellpose (<code>cpsam</code> model) is the default; StarDist, InstanSeg and DeepCell (Mesmer) are the others.",
    rule: "one task per tile (× each value of <code>cell_diameters</code> with Cellpose) → <code>merge-polygons</code> joins every tile's outlines into one GeoJSON",
    scene: sceneSegment },
  { short: "Call spots", nodes: ["spots"], tag: "per sample · tiles × channels in parallel · GPU",
    t: "Find every spot, channel by channel",
    p: "<code>TILED_SPOTIFLOW</code> tiles the same image and runs Spotiflow's pretrained <code>general</code> model on each tile, once per channel in <code>chs_to_call_peaks</code>. The peaks are merged per channel, then into one table for the sample.",
    tags: [["tool", "Spotiflow"], ["opt", `chs_to_call_peaks ${CONFIG.chs}`]],
    io: [["Runs", "<code>GENERATE_TILE_COORDS</code> → <code>SPOTIFLOW</code> per tile and channel → <code>MERGEPEAKS</code> per channel → <code>CONCATENATEWKTS</code>"],
         ["Reads", "the registered image (or the stack)"],
         ["Writes", "<code>&lt;sample_id&gt;_merged_peaks.csv</code>, to <code>peaks/</code>"],
         ["Resources", RES.sf]],
    why: "<b>Runs alongside segmentation.</b> Both read the registered image and neither needs the other, so cells and spots are found at the same time and only meet when SpatialData is built. A spot is a peak in intensity: here it is only a position, with no gene yet.",
    rule: "one task per tile × channel in <code>chs_to_call_peaks</code> · <code>feature_name</code> = <code>&lt;sample_id&gt;_merged_peaks_ch_&lt;channel&gt;</code>",
    scene: sceneSpots },
  { short: "Spot profiles", nodes: ["prof"], tag: "per sample · decoding only",
    t: "Read each spot's brightness in every cycle",
    p: "<code>EXTRACT_PEAK_PROFILE</code> goes back to the registered stack and reads, at every peak, its intensity in each channel of each cycle. This profile is what decoding reads; the peak table alone only says where to look.",
    tags: [["tool", "extract_peak_profile.py"], ["runs", "decoding workflows only"]],
    io: [["Runs", "<code>extract_peak_profile.py</code> in <code>quay.io/cellgeni/extract_peak_profile:0.1.0</code>"],
         ["Reads", "the registered image and <code>&lt;sample_id&gt;_merged_peaks.csv</code>"],
         ["Writes", "<code>&lt;sample_id&gt;_peak_profile.npy</code> and <code>&lt;sample_id&gt;_peak_profile_locations.csv</code>, to <code>peak_profiles/</code>"],
         ["Resources", RES.m20]],
    why: "<b>Every channel, not only the ones peaks were called in.</b> A transcript lights up a different channel in each cycle; its code is the pattern across all of them, so the profile reads the whole stack at the spot's pixel.",
    rule: "one profile per peak: its intensity in every channel of every cycle · the locations file keeps each peak's <code>y_int</code>, <code>x_int</code>",
    scene: sceneProfile },
  { short: "Decode", nodes: ["dec"], tag: "per sample · decoding only",
    t: "Turn each spot's profile into a gene",
    p: "PoSTcode compares every profile with the codebook's barcodes. <code>POSTCODE_PREPROCESS</code> reads the codebook and lays the profile out as cycles × channels; <code>POSTCODE_DECODE</code> fits PoSTcode's probabilistic model to this sample's spots; <code>POSTCODE_POSTPROCESS</code> gives each spot its most probable class and that probability.",
    tags: [["tool", "PoSTcode"], ["opt", "codebook"], ["opt", "n_cycle_int"]],
    io: [["Runs", "<code>postcodeprep.py</code> → <code>decode.py</code> → <code>decode_postprocess.py</code>"],
         ["Reads", "the profile and locations, the sample's <code>codebook</code> (and readouts file, for MERFISH-like data), the number of cycles"],
         ["Writes", "<code>&lt;sample_id&gt;_decoded.csv</code>, to <code>decoded/</code>; the starfish codebook and model stay in <code>work/</code>"],
         ["Resources", RES.m20 + " each · <code>normal</code> queue for decode and postprocess; decode uses a GPU when it can see one"]],
    why: "<b>A probability per spot, not a hard call.</b> A spot whose pattern fits no barcode well is kept as <code>background</code>, <code>infeasible</code> or <code>nan</code> rather than forced onto the nearest gene; the next step keeps only spots above a probability cut-off.",
    rule: "class = the most probable of the codebook's genes, <code>infeasible</code>, <code>background</code> and <code>nan</code> · <code>Probability</code> = its probability · cycles = number of <code>images</code>, or <code>n_cycle_int</code> for a stack",
    scene: sceneDecode },
  { short: "SpatialData", nodes: ["sd"], tag: "per sample",
    t: "Give each transcript a cell, and write one dataset",
    p: "<code>TO_SPATIALDATA</code> keeps the confident transcripts, draws the cell polygons onto the image's pixel grid, grows each cell by a margin, and counts the transcripts that land in each one. It writes the image, the cells, the transcripts and the cell × gene table into one SpatialData store.",
    tags: [["tool", "spatialdata 0.9.0"], ["opt", `--min_prob ${CONFIG.minProb}`], ["opt", `--expansion_in_pixels ${CONFIG.expand}`], ["opt", "--feature_col 'Name'"]],
    io: [["Runs", "<code>bin/to_spatialdata.py</code>, with <code>ext.args</code> from <code>conf/module.config</code>"],
         ["Reads", "<code>&lt;sample_id&gt;_decoded.csv</code> (peak counting: the peak table), <code>&lt;sample_id&gt;_merged.geojson</code>, the registered image"],
         ["Writes", "<code>&lt;sample_id&gt;.sdata</code>, <code>&lt;sample_id&gt;_count_matrix.csv</code>, <code>&lt;sample_id&gt;_cell_props.csv</code>, to <code>spatialdata/</code>"],
         ["Resources", RES.m20]],
    why: "<b>Cells are grown before counting.</b> A segmented outline is usually the nucleus or a tight cell body, and transcripts sit around it in the cytoplasm. Growing every label by 80 pixels (without overlapping its neighbours) catches them; a spot on no cell is dropped from the counts.",
    rule: `keep spots with <code>Probability</code> &gt; <code>${CONFIG.minProb}</code> → a spot counts for the cell whose label, grown by <code>${CONFIG.expand}</code> px, covers its pixel; label <code>0</code> (no cell) is not counted`,
    scene: sceneSpatialData },
  { short: "OMERO tables", nodes: ["omt"], tag: "per sample · decoding only",
    t: "Write the cells and transcripts as OMERO tables",
    p: "<code>SPATIALDATA_EXPORTOMEROTABLE</code> reads the SpatialData store back and writes two CSVs: one row per cell with its polygon and its table columns, and one row per transcript as a small circle.",
    tags: [["tool", "spatialdata-io 0.6.0"], ["opt", "--transcript-buffer 2"]],
    io: [["Runs", "<code>spatialdata_shapes_to_csv.py</code>"],
         ["Reads", "<code>&lt;sample_id&gt;.sdata</code>"],
         ["Writes", "<code>&lt;sample_id&gt;.csv</code> and <code>&lt;sample_id&gt;_transcripts.csv</code>, to <code>omero_tables/</code>"],
         ["Resources", "60 GB × attempt"]],
    why: "<b>Always written, imported only if you ask.</b> The tables are in the format OMERO's ROI converter reads, so they are ready for the import step, or for loading into OMERO later by hand.",
    rule: "cells: <code>object</code>, <code>polygon</code> (WKT) + the table's <code>obs</code> · transcripts: one circle of radius <code>2</code> per point",
    scene: sceneOmeroTables },
  { short: "Vitessce", nodes: ["vit"], tag: "per sample · decoding only · alongside the OMERO tables",
    t: "Write a Vitessce view of the dataset",
    p: "<code>SPATIAL_GENERATEVITESSCECONFIG</code> writes a Vitessce configuration that shows the raw image, the cell labels and the count table, reading the store from <code>--http_base_url</code>. Serve <code>&lt;sample_id&gt;.sdata</code> from there and open the JSON in Vitessce.",
    tags: [["tool", "vitessce"], ["opt", "--http_base_url"]],
    io: [["Runs", "<code>spatialdata_vitessce_config.py</code>"],
         ["Reads", "<code>&lt;sample_id&gt;.sdata</code>: <code>images/raw_image</code>, <code>labels/cell_labels</code>, <code>tables/table</code>"],
         ["Writes", "<code>&lt;sample_id&gt;_vitessce_config.json</code>, to <code>vitessce/</code>"],
         ["Resources", RES.def]],
    why: "<b>A config, not a copy.</b> Vitessce reads the store over HTTP, so the JSON only points at where it will be served; nothing is uploaded. The default URL is the Sanger web atlas bucket.",
    rule: `data URL = <code>http_base_url</code> (default <code>${CONFIG.baseUrl}</code>, trailing <code>/</code> trimmed) + <code>/&lt;sample_id&gt;.sdata</code>`,
    scene: sceneVitessce },
  { short: "Import to OMERO", nodes: ["omi"], tag: "per sample · only with importsegmentation",
    t: "Import both tables into the sample's OMERO image",
    p: "When the params file has an <code>importsegmentation</code> entry for the sample, <code>OMERO_IMPORTSEGMENTATION</code> runs twice: it attaches the cells and the transcripts to the OMERO image as ROIs and tables. The login comes from Nextflow secrets.",
    tags: [["tool", "ROI_Converter_NGFF 0.6.2"], ["opt", "importsegmentation"], ["opt", "secrets OMERO_USER, OMERO_PASSWORD"]],
    io: [["Runs", "<code>ROI_Converter_NGFF</code>, once for cells and once for transcripts"],
         ["Reads", "the two OMERO tables; image ID, host, name prefixes and a zarr folder from <code>importsegmentation</code>"],
         ["Writes", "into OMERO; a <code>.importsegmentation.done.txt</code> in <code>work/</code>"],
         ["Resources", "30 CPUs · 40 GB × attempt · mounts <code>/nfs</code>"]],
    why: "<b>Named after the method.</b> The cell table and ROIs get the segmentation method appended (<code>spots_CELLPOSE</code>), so imports from different methods sit side by side on one image. An entry with an empty field is skipped, not an error.",
    rule: "cells: <code>&lt;table prefix&gt;_&lt;segmentation_method&gt;</code> · transcripts: <code>&lt;table prefix&gt;_transcripts</code> · same for the ROI prefix",
    scene: sceneOmeroImport },
];

/* ───────────── Input views (§5): click an input on the map ───────────── */
const INPUTS = {
  img: { flag: "<code>images</code> · <code>image_stack</code>", t: "images",
    p: "The microscopy images, listed in the <code>-params-file</code> as one entry per sample: <code>[{id: …}, files]</code>. Image series give each cycle as its own file, in cycle order; image stacks give one multi-cycle file. The <code>id</code> names every output and must match the sample's other entries.",
    head: ["Key", "Used by", "What it holds"],
    rows: [["<code>images</code>", "<code>*_image_series</code>", "per sample: the cycle images (<code>.ome.tif</code>), in order; their number is the number of cycles"],
           ["<code>image_stack</code>", "<code>*_image_stack</code>", "per sample: one stack with every cycle's channels; not registered"],
           ["<code>n_cycle_int</code>", "<code>decoding_image_stack</code>", "per sample: the number of cycles in the stack"],
           ["<code>chs_to_call_peaks</code>", "every workflow", `channel indexes to call spots in (default <code>${CONFIG.chs}</code>)`],
           ["<code>cell_diameters</code>", "Cellpose", `expected cell diameters in pixels (default <code>${CONFIG.diam}</code>)`]],
    note: "Lists such as <code>chs_to_call_peaks</code> belong in the params file: on the command line Nextflow passes them as text. For RNAScope-like data, <code>bin/generate_RNAScope_params_yaml.py</code> writes an <code>images</code> entry per file matching a glob.",
    example: "images:\n  - [\n      { id: sample_1 },\n      [\n        \"cycle1.ome.tif\",\n        \"cycle2.ome.tif\",\n        \"cycle3.ome.tif\",\n      ],\n    ]",
    exampleLab: "from the README's image-series example",
    rule: "one entry = one sample · the <code>id</code> must match across <code>images</code> (or <code>image_stack</code>), <code>codebook</code>, <code>n_cycle_int</code>, <code>ch_channel_names_json</code> and <code>importsegmentation</code>",
    scene: sceneInImages },

  cb: { flag: "<code>codebook</code>", t: "codebook",
    p: "Decoding only. Per sample, a codebook file and a readouts file. The codebook lists each gene and its code across cycles; the readouts file links cycle-channels to readouts for MERFISH-like data. For other data, give a placeholder such as <code>./dummy.txt</code>: an empty or missing readouts file means not MERFISH-like.",
    head: ["Field", "Required", "What it holds"],
    rows: [["the <code>id</code>", "yes", "the sample this codebook is for"],
           ["codebook file", "yes", "<code>.xlsx</code> or <code>.csv</code>; read with <code>--codebook_targer_col Gene --codebook_code_col Code --coding_col_prefix 'Readout_*'</code> (set in <code>conf/module.config</code>)"],
           ["readouts file", "yes, may be a placeholder", "MERFISH-like data: which readout each cycle-channel shows"]],
    note: "Profiles are split per cycle with <code>--channel_orders</code>, by default <code>[0,1,2,3,4]</code>: 5 channels per cycle, channel 0 (DAPI) dropped. Set it in <code>ext.args</code> for <code>POSTCODE_PREPROCESS</code> if your layout differs. The option really is spelled <code>--codebook_targer_col</code>.",
    example: "codebook:\n  - [\n      { id: sample_1 },\n      \"codebook.xlsx\",\n      \"./dummy.txt\",\n    ]",
    exampleLab: "from the README",
    rule: "one entry per decoded sample · the codebook file must exist; the readouts file may not",
    scene: sceneInCodebook },

  chn: { flag: "<code>ch_channel_names_json</code>", t: "channel names",
    p: "Optional, for <code>--registration_method valis</code> only: per sample, a JSON file that maps each slide to its channel names, so the merged image's channels are named. A sample without one keeps VALIS's default names.",
    head: ["Field", "Required", "What it holds"],
    rows: [["the <code>id</code>", "yes", "the sample"],
           ["JSON file", "yes", "each slide → its channel names; must exist"]],
    note: "MicroAligner doesn't read it. An entry for a sample with no images is dropped.",
    example: "ch_channel_names_json:\n  - [{ id: sample_1 }, \"channel_names.json\"]",
    exampleLab: "from the README",
    rule: "at most one JSON per sample · names only: registration is the same without it",
    scene: sceneInChannels },

  omx: { flag: "<code>importsegmentation</code>", t: "importsegmentation",
    p: "Optional, decoding only: per sample, where in OMERO to import the cell and transcript tables. Without it, the tables are written but not imported. Set the login once with <code>nextflow secrets set OMERO_USER …</code> and <code>OMERO_PASSWORD</code>.",
    head: ["Field", "Required", "What it holds"],
    rows: [["the <code>id</code>", "yes", "the sample"],
           ["OMERO image ID", "yes", "a number: the image the tables attach to"],
           ["OMERO host", "yes", "e.g. <code>omero.example.org</code>"],
           ["table name prefix", "yes", "gets <code>_&lt;segmentation_method&gt;</code> for cells, <code>_transcripts</code> for transcripts"],
           ["ROI name prefix", "yes", "named the same way"],
           ["zarr folder", "yes", "where the intermediate zarr is written"]],
    note: "An entry with any empty field is skipped. The image ID is a bare number; in YAML, a placeholder such as <code>&lt;id&gt;</code> would be read as something else.",
    example: "importsegmentation:\n  - [\n      { id: sample_1 },\n      12345,\n      \"omero.example.org\",\n      \"spots\",\n      \"cells\",\n      \"./omero_zarr\",\n    ]",
    exampleLab: "from the README",
    rule: "six fields per entry, none empty · two imports per sample: cells and transcripts",
    scene: sceneInOmero },
};

/* ───────────── Glossary (§5): defined once per step, on first use ───────────── */
const GLOSSARY = [
  [/\bimaging cycle\b/, "One round of staining and imaging the same slide. Each cycle shows a different part of every transcript's code."],
  [/\bfeature-based registration\b/, "Aligning two images by matching distinctive points in both and fitting one shift, rotation and scale for the whole image."],
  [/\boptical flow\b/, "A per-pixel motion field between two images; used here to correct small local distortions after the linear alignment."],
  [/\bOME-TIFF\b/, "A TIFF file with OME metadata (channel names, pixel sizes), the usual exchange format for microscopy images."],
  [/\btiles\b/, "Small rectangles cut from the whole image, each processed as its own job and put back together afterwards."],
  [/\bpeak in intensity\b/, "A small bright point in one channel: the light from one transcript's fluorescent probe."],
  [/\bcodebook\b/, "The table of genes and their codes: which channel lights up in which cycle for each gene."],
  [/\bPoSTcode\b/, "A probabilistic decoder for barcoded spots: it learns each channel's brightness and gives every spot a probability for each gene."],
  [/\bMERFISH-like\b/, "Combinatorial labelling where each cycle-channel shows a readout probe, so a readouts table links them to the codebook."],
  [/\bSpatialData\b/, "A Python format for spatial omics: images, labels, shapes, points and AnnData tables in one zarr store, in shared coordinates."],
  [/\blabel image\b/, "An image of whole numbers where every pixel holds the ID of the cell it belongs to, 0 for none."],
  [/\bOMERO\b/, "An image database and viewer for microscopy, run at Sanger for imaging data."],
  [/\bROIs\b/, "Regions of interest: shapes drawn on an OMERO image, such as cell outlines or transcript points."],
  [/\bVitessce\b/, "A web viewer for spatial and single-cell data, configured with a JSON file that points at the data."],
  [/\bWKT\b/, "Well-known text: a plain-text way to write shapes, such as POLYGON ((x y, …))."],
];

/* ───────────── What you get (§8) ─────────────
   Paths under params.out_dir (default ./output), from the output {} block in main.nf; registration configs from
   conf/module.config. Columns and keys are read from the script that writes each file. Example: one made-up sample,
   sample_1, a 6-cycle image series decoded with a 4-gene codebook; every count, gene and value is invented. */
const EX_NOTE = "Example: one sample (<code>sample_1</code>), decoded; counts, genes and values are made up";
const OUTPUT_NAMES = {"<sample_id>": {as: "sample_1", is: "a sample's <code>id</code> in the params file"}};
const SDATA_PRINT = `SpatialData object, with associated Zarr store: …/output/spatialdata/sample_1.sdata
├── Images
│     └── 'raw_image': DataTree[cyx] (1, 18432, 20480), (1, 9216, 10240), …
├── Labels
│     └── 'cell_labels': DataTree[yx] (18432, 20480), (9216, 10240), …
├── Points
│     └── 'transcripts': DataFrame with shape: (&lt;Delayed&gt;, 8) (2D points)
├── Shapes
│     ├── 'cell_shapes': GeoDataFrame shape: (12418, 2) (2D shapes)
│     └── 'cell_shapes_expanded': GeoDataFrame shape: (12409, 2) (2D shapes)
└── Tables
      └── 'table': AnnData (12409, 7)
with coordinate systems:
    ▸ 'global', with elements:
        raw_image (Images), cell_labels (Labels), transcripts (Points),
        cell_shapes (Shapes), cell_shapes_expanded (Shapes)`;
const EX_GENES = ["ACTB", "CD3E", "EPCAM", "VIM", "background", "infeasible", "nan"];
const OUTPUTS = [
  {p: "spatialdata/<sample_id>.sdata", first: true, by: ["sd"], kind: "folder",
   h: "The sample as one SpatialData store (zarr): the registered image's first channel, the cells as polygons, grown polygons and a label image, every kept transcript as a point, and a cell × gene table. Open it with <code>spatialdata.read_zarr</code>, or in napari with <code>python -m napari_spatialdata view</code>.",
   peek: {code: 'print(sd.read_zarr("sample_1.sdata"))', note: EX_NOTE, text: SDATA_PRINT},
   colsLab: "Elements",
   cols: [["images/raw_image", "channel <code>0</code> of the registered image (<code>--raw_image_channels_to_save [0]</code>), at 5 scales"],
          ["labels/cell_labels", "the label image the counts were made from: every cell grown by 80 px (<code>--save_label_img True</code>)"],
          ["shapes/cell_shapes", "the segmentation's polygons, as merged"], ["shapes/cell_shapes_expanded", "the grown cells' outlines"],
          ["points/transcripts", "the transcripts kept, with <code>Name</code>, <code>Probability</code> and <code>cell_id</code> (0 = no cell)"],
          ["tables/table", "AnnData, cells × genes: <code>X</code> counts; <code>obs</code> = <code>label</code>, <code>bbox-0…3</code>, <code>instance_id</code>, <code>region</code>"]]},
  {p: "spatialdata/<sample_id>_count_matrix.csv", by: ["sd"],
   h: "The cell × gene counts as a table, with every cell, including those with no transcripts. Every value of <code>Name</code> that survived the probability cut is a column, so <code>background</code>, <code>infeasible</code> and <code>nan</code> can appear beside the genes.",
   peek: {note: "Values made up", table: {shape: [12409, EX_GENES.length + 3], cols: ["cell_id", ...EX_GENES, "num_cells", "num_spots"],
     rows: [[1, 14, 0, 6, 2, 1, 0, 0, 12409, 386120], [2, 9, 3, 0, 11, 0, 0, 0, 12409, 386120], [3, 22, 0, 14, 0, 2, 1, 0, 12409, 386120], [4, 0, 0, 0, 0, 0, 0, 0, 12409, 386120]]}},
   cols: [["cell_id", "the cell's label, as in <code>labels/cell_labels</code>"], ["one column per feature", "transcripts of that gene (decoding) or of that channel (peak counting)"],
          ["num_cells", "cells in the table; the same on every row"], ["num_spots", "spots after the probability cut, in a cell or not; the same on every row"]]},
  {p: "spatialdata/<sample_id>_cell_props.csv", by: ["sd"],
   h: "One row per cell: its label and bounding box in pixels (scikit-image <code>regionprops_table</code>). Cells whose polygon covers no pixel are missing, with a warning in the log.",
   peek: {note: "Values made up", table: {shape: [12409, 6], cols: ["", "label", "bbox-0", "bbox-1", "bbox-2", "bbox-3"],
     rows: [["1", 1, 0, 1042, 164, 1214], ["2", 2, 0, 3311, 151, 3486], ["3", 3, 12, 7720, 190, 7883], ["4", 4, 31, 410, 205, 588]]}},
   cols: [["(index)", "the label as text, so <code>adata[\"42\"]</code> is cell 42"], ["label", "the cell's ID"], ["bbox-0, bbox-1", "top row and left column"], ["bbox-2, bbox-3", "bottom row and right column, exclusive"]]},
  {p: "segmentation/<sample_id>_merged.geojson", by: ["seg"],
   h: "Every cell's polygon for the sample, after the tiles' outlines are merged (<code>merge-polygons</code>). This is what SpatialData rasterises; the polygons are in pixels of the registered image."},
  {p: "peaks/<sample_id>_merged_peaks.csv", by: ["spots"],
   h: "Every spot Spotiflow found, all called channels in one table. In peak counting these are the features that get counted; in decoding they are where the profiles are read.",
   peek: {note: "Values made up", table: {shape: [512664, 6], cols: ["instance_id", "feature_name", "Y", "X", "x_int", "y_int"],
     rows: [[1, "sample_1_merged_peaks_ch_1", "12.48", "1103.92", 1103, 12], [2, "sample_1_merged_peaks_ch_1", "13.07", "5520.31", 5520, 13], [3, "sample_1_merged_peaks_ch_2", "12.86", "1104.11", 1104, 12]]}},
   cols: [["instance_id", "the spot's number, from 1"], ["feature_name", "the channel it was called in: <code>&lt;sample_id&gt;_merged_peaks_ch_&lt;channel&gt;</code>"],
          ["Y, X", "sub-pixel position"], ["x_int, y_int", "the same, as whole pixels; what the later steps read"]]},
  {p: "peak_profiles/<sample_id>_peak_profile.npy, <sample_id>_peak_profile_locations.csv", by: ["prof"],
   h: "Decoding only. The profile of every peak (its intensity in each channel of each cycle, a NumPy array) and the peaks' locations, row for row. PoSTcode reads both."},
  {p: "decoded/<sample_id>_decoded.csv", by: ["dec"],
   h: "Decoding only. Every spot, with the class PoSTcode gave it and that class's probability, beside the spot's location. Nothing is filtered yet: SpatialData keeps only <code>Probability</code> &gt; 0.95.",
   peek: {note: "Values made up; the locations file's other columns, if any, come between index and z_int", table: {shape: [498310, 7], cols: ["Name", "Code", "Probability", "index", "y_int", "x_int", "z_int"],
     rows: [["ACTB", "100000001000000000100000", "0.999812", 0, 12, 1103, 0], ["background", "background", "0.871204", 1, 13, 5520, 0], ["EPCAM", "000100000010000000000001", "0.962377", 2, 14, 2208, 0], ["VIM", "010000000000100000001000", "0.611905", 3, 15, 917, 0]]}},
   cols: [["Name", "the class: a gene, or one of the values below"], ["Code", "the gene's barcode, one digit per cycle-channel; the class name for the others"],
          ["Probability", "PoSTcode's probability for that class"], ["index", "the spot's row in the locations file"],
          ["y_int, x_int", "the spot's pixel"], ["z_int", "0 for 2D data"]],
   valsOf: "Name",
   vals: [["a gene", "the spot's pattern matches that gene's barcode best; counted when <code>Probability</code> &gt; 0.95"],
          ["background", "PoSTcode's background class: no transcript. Kept and counted as its own column if above the cut"],
          ["infeasible", "a pattern no barcode in the codebook could make. Kept and counted the same way"],
          ["nan", "PoSTcode's class for spots it couldn't score. Kept and counted the same way"]]},
  {p: "omero_tables/<sample_id>.csv, <sample_id>_transcripts.csv", by: ["omt"],
   h: "Decoding only. The cells (the store's first shapes layer, <code>cell_shapes</code>, with the table's <code>obs</code>) and the transcripts (each a circle of radius 2 px), as OMERO's ROI converter reads them.",
   peek: {note: "Values made up; polygons shortened", table: {shape: [12418, 10], cols: ["object", "polygon", "label", "bbox-0", "bbox-1", "bbox-2", "bbox-3", "instance_id", "region", "obs_index"],
     rows: [[1, "POLYGON ((1120.5 41.5, 1131 39, …))", "1.0", "0.0", "1042.0", "164.0", "1214.0", "1.0", "cell_labels", "1"], [2, "POLYGON ((3390 52.5, 3401.5 49, …))", "2.0", "0.0", "3311.0", "151.0", "3486.0", "2.0", "cell_labels", "2"]]}},
   cols: [["object", "the cell's ID"], ["polygon", "its outline, as WKT"], ["…", "the table's <code>obs</code> columns, empty for a cell that isn't in the table"],
          ["transcripts: object, polygon", "a number and a small circle per transcript"], ["transcripts: points_index, …", "the point's own columns, such as <code>Name</code> and <code>Probability</code>"]]},
  {p: "vitessce/<sample_id>_vitessce_config.json", by: ["vit"],
   h: "Decoding only. A Vitessce configuration that reads <code>&lt;sample_id&gt;.sdata</code> from <code>--http_base_url</code>: the raw image, the cell labels and the count table."},
  {p: "registration_configs/<sample_id>_feat_reg.yaml, <sample_id>_optflow_reg.yaml", by: ["reg"],
   h: "MicroAligner's two configs for the sample, kept so you can see or rerun the registration. Only when MicroAligner runs.",
   peek: {lab: "Inside sample_1_feat_reg.yaml", note: "As the pipeline writes it, comments left out; paths for a 3-cycle sample", text: `Input:
    InputImagePaths:
        Cycle 1: ./cycle1.ome.tif
        Cycle 2: ./cycle2.ome.tif
        Cycle 3: ./cycle3.ome.tif
    ReferenceCycle: 1
    ReferenceChannel: DAPI

Output:
    OutputDir: "./"
    OutputPrefix: sample_1_
    SaveOutputToCycleStack: true

RegistrationParameters:
    FeatureReg:
        NumberPyramidLevels: 3
        NumberIterationsPerLevel: 3
        TileSize: 2000
        Overlap: 100
        NumberOfWorkers: 0
        UseFullResImage: false
        UseDOG: true`}},
  {p: "provenance/", madeBy: "Written by Nextflow itself (the nf-prov plugin)",
   h: "Only with <code>prov.enabled = true</code> in a run config: a BioCompute Object (<code>bco.json</code>) and a Workflow Run RO-Crate (<code>ro-crate-metadata.json</code>)."},
];

/* ───────────── Run it (§4): entry points + command builder ─────────────
   The four --workflow values. `nodes` is everything that can run; live() follows the builder's
   --registration_method (VALIS reads the channel-names file). The OMERO import runs only for samples with an
   importsegmentation entry in the params file, which the builder can't see, so it stays unlit. */
const RUN = [
  { id: DIS, nodes: ["img", "chn", "cb", "omx", "reg", "seg", "spots", "prof", "dec", "sd", "omt", "vit", "omi"],
    t: "Decode, from per-cycle images",
    p: "The full run: register each sample's cycles (MicroAligner or VALIS), segment, call spots, decode with PoSTcode and build SpatialData, then write OMERO tables and a Vitessce config. The OMERO import joins for samples with an <code>importsegmentation</code> entry.",
    need: "<code>images</code> and <code>codebook</code> in the params file." },
  { id: DST, nodes: ["img", "cb", "omx", "seg", "spots", "prof", "dec", "sd", "omt", "vit", "omi"],
    t: "Decode, from one stack per sample",
    p: "The same, starting from one multi-cycle stack per sample, already aligned, so nothing is registered.",
    need: "<code>image_stack</code>, <code>codebook</code> and <code>n_cycle_int</code> in the params file." },
  { id: PIS, nodes: ["img", "reg", "seg", "spots", "sd"],
    t: "Count peaks, from per-cycle images",
    p: "No decoding: spots are counted per channel. Samples with more than one image are registered with MicroAligner first; a sample with a single image, such as RNAScope-like data, is used as it is.",
    need: "<code>images</code> in the params file.",
    warn: "On <code>main</code> (aad0bdd) this stops in Build SpatialData: <code>conf/module.config</code> sets <code>--feature_col 'Name'</code>, but the peak table's column is <code>feature_name</code>. Until that is fixed, pass a run config with <code>withName: TO_SPATIALDATA { ext.args = \"--feature_col feature_name --expansion_in_pixels 80 --save_label_img True --raw_image_channels_to_save [0]\" }</code>." },
  { id: PST, nodes: ["img", "seg", "spots", "sd"],
    t: "Count peaks, from one image or stack per sample",
    p: "Segment, call spots and count them per cell and channel, with no registration and no decoding.",
    need: "<code>image_stack</code> in the params file.",
    warn: "Stops in Build SpatialData on <code>main</code> (aad0bdd), as above: give <code>TO_SPATIALDATA</code> <code>--feature_col feature_name</code> in a run config." },
];
const isValis = () => { const o = bd.o["--registration_method"]; return !!(o && o.on && o.v === "valis"); };
RUN.forEach(m => m.live = () => m.nodes.filter(n => n !== "omx" && n !== "omi" && (n !== "chn" || isValis())));
const OPTS = [
  {g: "Inputs", f: "-params-file", t: "text", v: "params.yaml", always: true, req: () => true, h: () => "images, codebook and every list value; start from <code>params_templates/</code>"},
  {g: "Inputs", f: "--out_dir", t: "text", v: "./output", always: true, h: () => "where results are published (default <code>./output</code>)"},
  {g: "Registration", f: "--registration_method", t: "sel", vals: ["microaligner", "valis"], only: [DIS], h: () => "default <code>microaligner</code>"},
  {g: "Registration", f: "--reference_channel", t: "text", v: CONFIG.refChannel, only: SERIES,
   dis: () => isValis() && "VALIS registers to the first image", h: () => "channel name to register on (default <code>DAPI</code>)"},
  {g: "Registration", f: "--reference_cycle", t: "text", v: String(CONFIG.refCycle), only: SERIES,
   dis: () => isValis() && "VALIS registers to the first image", h: () => "the cycle the others move to, from 1",
   bad: v => !/^[1-9]\d*$/.test(v.trim()) && "a cycle number, from 1"},
  {g: "Segmentation", f: "--segmentation_method", t: "sel", vals: SEG_METHODS, always: true, h: () => "default <code>CELLPOSE</code>; diameters go in the params file"},
  {g: "Export", f: "--http_base_url", t: "text", v: CONFIG.baseUrl, only: DECODING, h: () => "where the <code>.sdata</code> stores will be served, for Vitessce"},
  {g: "Run", f: "-profile", t: "sel", vals: ["lsf,singularity", "local,docker"], on: true, always: true, h: () => "Sanger farm, or Docker on your machine"},
  {g: "Run", f: "-c", t: "text", v: "run.config", always: true, h: () => "your overrides: resources, <code>ext.args</code>, queues"},
  {g: "Run", f: "-resume", t: "bool", always: true, h: () => "only helps after a failed run: <code>work/</code> is deleted after a successful one"},
];
const RUN_NOTE = "Inputs and lists (<code>images</code>, <code>codebook</code>, <code>chs_to_call_peaks</code>, <code>cell_diameters</code>, <code>importsegmentation</code>) go in the <code>-params-file</code>, as in <code>params_templates/</code>; any flag here works there too. Step arguments such as <code>--min_prob</code> are <code>ext.args</code>, changed in a <code>-c</code> run config.";

/* ───────────── Find anything (§10) ─────────────
   One index of params, step arguments, columns, files and processes, each read from the code. Text uses
   `backticks` for literals. `sets`: steps that make it (or read the flag); `uses`: steps that read it later. */
const INDEX = [];
{
const add = (k, list) => list.forEach(e => INDEX.push({k, sets: [], uses: [], ...e}));
const ALIAS = (cfg, alias) => `\`conf/module.config\` sets this as \`withName: ${cfg}\`, but the subworkflow includes the module as \`${alias}\`. Nextflow matches \`withName\` against the name a process is included under, so the block may not apply; to be sure, set it as \`withName: ${alias}\` in your run config.`;
add("flag", [
  {lit: "--workflow", grp: "Nextflow", m: "Which of the four workflows runs. Required: any other value stops the run.",
   def: "null (required)", vals: "decoding_image_series · decoding_image_stack · peak_counting_image_series · peak_counting_image_stack", src: "main.nf, nextflow.config"},
  {lit: "-params-file", grp: "Nextflow", m: "The YAML that holds the inputs and lists; start from `params_templates/image_series_template.yaml`, `image_stack_template.yaml` or `template_RNAscope.yaml`.", def: "none", src: "README"},
  {lit: "-profile", grp: "Nextflow", m: "`lsf,singularity` on the Sanger farm (nf-core's `sanger` config, `imaging` queue), `local,docker` elsewhere.", def: "none", vals: "local · lsf · docker · singularity", src: "nextflow.config"},
  {lit: "-c", grp: "Nextflow", m: "A run config for resources, queues and step arguments (`ext.args`); defaults are in `conf/module.config`.", def: "none", src: "README"},
  {lit: "-resume", grp: "Nextflow", m: "Reuse finished tasks.", def: "off", src: "Nextflow",
   warn: "`cleanup = true` in `nextflow.config` deletes `work/` after a successful run, so `-resume` only helps after a failed one."},
  {lit: "--out_dir", grp: "Inputs", m: "Where every output is published (`outputDir`).", def: "./output", src: "nextflow.config, main.nf output {}"},
  {lit: "images", grp: "Inputs", m: "Per sample: `[{id}, [cycle files]]`, in cycle order. Image-series workflows.", def: "null", sets: ["img"], uses: ["reg", "dec"], src: "nextflow.config, main.nf"},
  {lit: "image_stack", grp: "Inputs", m: "Per sample: `[{id}, stack file]`. Image-stack workflows; not registered.", def: "null", sets: ["img"], uses: ["seg", "spots"], src: "nextflow.config, main.nf"},
  {lit: "n_cycle_int", grp: "Inputs", m: "Per sample: `[{id}, cycles]`, the number of cycles in a stack. For image series it is the number of images.", def: "null", sets: ["dec"], src: "main.nf, workflows/main.nf",
   more: "Read only by `decoding_image_stack`. Without it the cycle count is empty, and PoSTcode can't split a 2D profile into cycles."},
  {lit: "codebook", grp: "Inputs", m: "Per sample: `[{id}, codebook file, readouts file]`. Use a placeholder such as `./dummy.txt` for the readouts when the data isn't MERFISH-like.", def: "null", sets: ["cb"], uses: ["dec"], src: "workflows/main.nf"},
  {lit: "chs_to_call_peaks", grp: "Inputs", m: "Channel indexes Spotiflow calls spots in; one task per tile and channel.", def: "[1, 2]", sets: ["spots"], src: "nextflow.config",
   more: "A single value is accepted (`chs_to_call_peaks: 1`). Give the list in the params file: on the command line it arrives as text."},
  {lit: "--registration_method", grp: "Registration", m: "`microaligner` or `valis`, for `decoding_image_series`. Peak counting always uses MicroAligner.", def: "microaligner", vals: "microaligner · valis", sets: ["reg"], src: "nextflow.config, workflows/main.nf"},
  {lit: "--reference_cycle", grp: "Registration", m: "MicroAligner: the cycle every other cycle is registered to, from 1.", def: "1", sets: ["reg"], src: "nextflow.config, microaligner_registration"},
  {lit: "--reference_channel", grp: "Registration", m: "MicroAligner: the channel name used to register, such as `DAPI`.", def: "DAPI", sets: ["reg"], src: "nextflow.config",
   more: "`params_templates/image_series_template.yaml` sets `blue_20x`: use your own images' channel name."},
  {lit: "ch_channel_names_json", grp: "Registration", m: "VALIS: per sample `[{id}, JSON]` naming each slide's channels in the merged image. Optional.", def: "null", sets: ["chn"], uses: ["reg"], src: "main.nf, workflows/main.nf"},
  {lit: "--segmentation_method", grp: "Segmentation", m: "The segmentation tool run on every tile.", def: "CELLPOSE", vals: "CELLPOSE · STARDIST · INSTANSEG · DEEPCELL", sets: ["seg"], uses: ["omi"], src: "nextflow.config, tiled_segmentation",
   more: "Also appended to the OMERO cell table and ROI names."},
  {lit: "cell_diameters", grp: "Segmentation", m: "Cellpose: expected cell diameters in pixels. Each value is its own task per tile, and all their outlines are merged.", def: "[30]", sets: ["seg"], src: "nextflow.config, tiled_segmentation"},
  {lit: "--http_base_url", grp: "Export", m: "Base URL the `.sdata` stores will be served from; the Vitessce config points there.", def: CONFIG.baseUrl, sets: ["vit"], src: "nextflow.config, workflows/main.nf"},
  {lit: "importsegmentation", grp: "Export", m: "Per sample: `[{id}, OMERO image ID, host, table prefix, ROI prefix, zarr folder]`. Entries with an empty field are skipped.", def: "null", sets: ["omx"], uses: ["omi"], src: "workflows/main.nf"},
  {lit: "--min_prob", grp: "Step arguments", m: "`TO_SPATIALDATA`: keep spots with `Probability` above this. Peak tables have no `Probability`, so peak counting isn't filtered.", def: "0.95", sets: ["sd"], src: "conf/module.config ext.args, bin/to_spatialdata.py"},
  {lit: "--expansion_in_pixels", grp: "Step arguments", m: "`TO_SPATIALDATA`: grow every cell label by this many pixels before counting.", def: "80 (the script's own default: -1, off)", sets: ["sd"], src: "conf/module.config ext.args",
   more: "The README's run-config example uses 30."},
  {lit: "--feature_col", grp: "Step arguments", m: "`TO_SPATIALDATA`: the column that names each spot's gene or channel.", def: "Name", sets: ["sd"], src: "conf/module.config ext.args",
   warn: "Set for every workflow, but the peak table has `feature_name`, not `Name`: peak counting stops with \"Missing required columns\". Override `ext.args` for `TO_SPATIALDATA` with `--feature_col feature_name`."},
  {lit: "--save_label_img", grp: "Step arguments", m: "`TO_SPATIALDATA`: write `labels/cell_labels`. The Vitessce config needs it.", def: "True", sets: ["sd"], uses: ["vit"], src: "conf/module.config ext.args"},
  {lit: "--raw_image_channels_to_save", grp: "Step arguments", m: "`TO_SPATIALDATA`: which channels of the registered image go into `images/raw_image`.", def: "[0]", sets: ["sd"], src: "conf/module.config ext.args"},
  {lit: "--channel_orders", grp: "Step arguments", m: "`POSTCODE_PREPROCESS`: per image channel within a cycle, its 1-based position; `0` drops it.", def: "[0,1,2,3,4] (5 channels per cycle, channel 0 = DAPI dropped)", sets: ["dec"], src: "postcodeprep.py, conf/module.config comment"},
  {lit: "--codebook_targer_col", grp: "Step arguments", m: "`POSTCODE_PREPROCESS`: the codebook's gene column. The option really is spelled `targer`.", def: "Gene", also: "codebook_code_col coding_col_prefix Code Readout_", sets: ["dec"], src: "conf/module.config ext.args"},
  {lit: "--transcript-buffer", grp: "Step arguments", m: "`SPATIALDATA_EXPORTOMEROTABLE`: radius of the circle drawn for each transcript.", def: "2", sets: ["omt"], src: "conf/module.config ext.args"},
]);

add("column", [
  {lit: "Name", slot: "decoded CSV", m: "PoSTcode's class: a gene, `background`, `infeasible` or `nan`.", sets: ["dec"], uses: ["sd"], src: "decode_postprocess.py"},
  {lit: "Code", slot: "decoded CSV", m: "The class's barcode, one digit per cycle-channel.", sets: ["dec"], src: "decode_postprocess.py"},
  {lit: "Probability", slot: "decoded CSV", m: "PoSTcode's probability for the class; `TO_SPATIALDATA` keeps spots above 0.95.", sets: ["dec"], uses: ["sd"], src: "decode_postprocess.py"},
  {lit: "feature_name", slot: "peak table", m: "The channel a spot was called in: `<sample_id>_merged_peaks_ch_<channel>`.", sets: ["spots"], src: "merge_wkts.py"},
  {lit: "x_int", slot: "peak table, decoded CSV", m: "The spot's pixel; with `y_int`, what profiles and counts read.", also: "y_int", sets: ["spots"], uses: ["prof", "dec", "sd"], src: "merge_wkts.py"},
  {lit: "cell_id", slot: "count matrix, points", m: "The cell a transcript landed in (its grown label); 0 = none.", sets: ["sd"], src: "bin/to_spatialdata.py"},
  {lit: "num_spots", slot: "count matrix", m: "Spots after the probability cut; with `num_cells`, the same on every row.", also: "num_cells", sets: ["sd"], src: "bin/to_spatialdata.py"},
  {lit: "bbox-0", slot: "cell props, obs", m: "Bounding box: `bbox-0`, `bbox-1` top-left; `bbox-2`, `bbox-3` bottom-right, exclusive.", sets: ["sd"], src: "bin/to_spatialdata.py"},
  {lit: "region", slot: "obs", m: "The element the table annotates: `cell_labels`.", also: "instance_id", sets: ["sd"], src: "bin/to_spatialdata.py"},
  {lit: "polygon", slot: "OMERO tables", m: "A cell's outline, or a transcript's circle, as WKT.", also: "object points_index", sets: ["omt"], uses: ["omi"], src: "spatialdata_shapes_to_csv.py"},
]);

add("file", [
  {lit: "<sample_id>.sdata", m: "The SpatialData store: image, labels, cells, transcripts, table.", sets: ["sd"], uses: ["omt", "vit"], src: "bin/to_spatialdata.py"},
  {lit: "<sample_id>_count_matrix.csv", m: "Cells × features counts.", sets: ["sd"], src: "bin/to_spatialdata.py"},
  {lit: "<sample_id>_cell_props.csv", m: "Each cell's label and bounding box.", sets: ["sd"], src: "bin/to_spatialdata.py"},
  {lit: "<sample_id>_merged.geojson", m: "The merged cell polygons.", sets: ["seg"], uses: ["sd"], src: "mergeoutlines"},
  {lit: "<sample_id>_merged_peaks.csv", m: "Every spot, all called channels.", sets: ["spots"], uses: ["prof", "sd"], src: "merge_wkts.py"},
  {lit: "<sample_id>_peak_profile.npy", m: "Each peak's intensity in every channel and cycle, with `_locations.csv`.", sets: ["prof"], uses: ["dec"], src: "extractpeakprofile"},
  {lit: "<sample_id>_decoded.csv", m: "Each spot's class and probability.", sets: ["dec"], uses: ["sd"], src: "decode_postprocess.py"},
  {lit: "<sample_id>_transcripts.csv", m: "OMERO table of transcripts; `<sample_id>.csv` holds the cells.", sets: ["omt"], uses: ["omi"], src: "spatialdata_shapes_to_csv.py"},
  {lit: "<sample_id>_vitessce_config.json", m: "Vitessce view of the store.", sets: ["vit"], src: "spatialdata_vitessce_config.py"},
  {lit: "<sample_id>_feat_reg.yaml", m: "MicroAligner's configs, with `_optflow_reg.yaml`.", sets: ["reg"], src: "microaligner_registration"},
  {lit: "<sample_id>_optflow_reg_result_stack.tif", m: "The registered stack MicroAligner writes; not published.", sets: ["reg"], uses: ["seg", "spots", "prof", "sd"], src: "microaligner"},
]);

add("process", [
  {lit: "MICROALIGNER_FEATREG", m: "MicroAligner's feature-based registration; then `MICROALIGNER_OPTFLOWREG`.", also: "MICROALIGNER_OPTFLOWREG IMAGING_MICROALIGNER GENERATE_FEAT_REG_YAML", sets: ["reg"], res: RES.ma, src: "microaligner_registration", warn: ALIAS("IMAGING_MICROALIGNER", "MICROALIGNER_FEATREG")},
  {lit: "VALIS_REGISTER", m: "VALIS registration; then `VALIS_WARP` and `VALIS_MERGE`.", also: "VALIS_WARP VALIS_MERGE", sets: ["reg"], res: RES.def, src: "valis_registration"},
  {lit: "CELLPOSE", m: "Cellpose on one tile; `STARDIST`, `INSTANSEG` and `DEEPCELL` are the other methods; `MERGEOUTLINES` joins the tiles.", also: "IMAGING_CELLPOSE STARDIST INSTANSEG DEEPCELL MERGEOUTLINES GENERATE_TILE_COORDS", sets: ["seg"], res: RES.cp, src: "tiled_segmentation", warn: ALIAS("IMAGING_CELLPOSE", "CELLPOSE")},
  {lit: "SPOTIFLOW", m: "Spotiflow on one tile and channel; `MERGEPEAKS` and `CONCATENATEWKTS` join them.", also: "IMAGING_TILEDSPOTIFLOW MERGEPEAKS CONCATENATEWKTS", sets: ["spots"], res: RES.sf, src: "tiled_spotiflow", warn: ALIAS("IMAGING_TILEDSPOTIFLOW", "SPOTIFLOW")},
  {lit: "EXTRACT_PEAK_PROFILE", m: "Reads each peak's profile from the registered stack.", sets: ["prof"], res: RES.m20, src: "workflows/main.nf"},
  {lit: "POSTCODE_DECODE", m: "PoSTcode: `POSTCODE_PREPROCESS` → `POSTCODE_DECODE` → `POSTCODE_POSTPROCESS`.", also: "POSTCODE_PREPROCESS POSTCODE_POSTPROCESS", sets: ["dec"], res: RES.m20 + " each", src: "postcode modules"},
  {lit: "TO_SPATIALDATA", m: "Assigns spots to cells and writes the SpatialData store.", sets: ["sd"], res: RES.m20, src: "modules/local/to_spatialdata.nf"},
  {lit: "SPATIALDATA_EXPORTOMEROTABLE", m: "Writes the OMERO cell and transcript tables.", sets: ["omt"], res: "60 GB × attempt", src: "exportomerotable"},
  {lit: "SPATIAL_GENERATEVITESSCECONFIG", m: "Writes the Vitessce config.", sets: ["vit"], res: RES.def, src: "generatevitessceconfig"},
  {lit: "OMERO_IMPORTSEGMENTATION", m: "Imports a table into OMERO with ROI_Converter_NGFF.", sets: ["omi"], res: "30 CPUs · 40 GB × attempt", src: "importsegmentation"},
]);
}
