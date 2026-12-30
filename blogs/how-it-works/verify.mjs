import assert from "node:assert/strict";
import fs from "node:fs";
import { MODEL_DATA } from "./model_data.js";
import sim from "./simulators.js";

const HTML = fs.readFileSync(new URL("./index.html", import.meta.url), "utf8");
const APP_JS = fs.readFileSync(new URL("./app.js", import.meta.url), "utf8");
const SIM_JS = fs.readFileSync(new URL("./simulators.js", import.meta.url), "utf8");
const CSS = fs.readFileSync(new URL("./styles.css", import.meta.url), "utf8");

// 0. Zero em-dashes, zero stray markdown backticks in HTML prose, and safe SVG CSS
assert.ok(!HTML.includes("—") && !HTML.includes("&mdash;"), "Em-dash found in index.html");
assert.ok(!SIM_JS.includes("—"), "Em-dash found in simulators.js");
assert.ok(!APP_JS.includes("—"), "Em-dash found in app.js");
assert.ok(HTML.includes('<pre class="math-pre">'), "Multi-line equations must use <pre class=\"math-pre\">");
assert.ok(CSS.includes(".svg-stage > svg"), "styles.css must scope full-width svg rule");
assert.ok(CSS.includes("scroll-margin-top"), "styles.css must offset sticky topbar on anchor jumps");

// 1. Title length <= 80 chars & local D3 v7
const titleMatch = HTML.match(/<title>([^<]+)<\/title>/);
assert.ok(titleMatch, "Missing <title>");
assert.ok(titleMatch[1].length <= 80, `Title too long: ${titleMatch[1].length}`);
assert.ok(fs.existsSync(new URL("./vendor/d3.v7.min.js", import.meta.url)), "Missing local vendor/d3.v7.min.js");
assert.ok(HTML.includes('src="vendor/d3.v7.min.js"'), "index.html must load local D3 v7");

// 2. All references [1]..[12] defined and used
const used = new Set([...HTML.matchAll(/href="#(ref-\d+)"/g)].map((m) => m[1]));
const defined = new Set([...HTML.matchAll(/id="(ref-\d+)"/g)].map((m) => m[1]));
for (const r of used) assert.ok(defined.has(r), `Missing ref definition: ${r}`);
for (const r of defined) assert.ok(used.has(r), `Unused ref definition: ${r}`);
assert.equal(defined.size, 12);

// 3. Zero banned phrases or filler
for (const banned of [
  "Honest ",
  "honest ",
  "Key Takeaways",
  "Closing Mental Model",
  "standout",
  "Let's dive in",
  "game-changer",
  "Shinkansen",
  "shinkansen",
  "RTRI",
  "Tohoku",
  "earthquake",
  "control theory",
  "Phase 1",
  "Phase 2",
  "Phase 3",
  "unmolested",
]) {
  assert.ok(!HTML.includes(banned), `Banned phrase found in index.html: ${banned}`);
}

// 4. Every DOM ID queried by app.js exists in index.html
const requiredIds = [
  "fig0-budget-svg",
  "fig0-budget-detail",
  "fig1-win-presets",
  "fig1-win-input",
  "fig1-win-banner",
  "fig1-win-svg",
  "fig1-geo-svg",
  "fig2-tok-presets",
  "fig2-tok-input",
  "fig2-chan-pills",
  "fig2-tok-stats",
  "fig2-tok-strip",
  "fig3-rf-toggle",
  "fig3-rf-slider",
  "fig3-rf-val",
  "fig3-rf-banner",
  "fig3-rf-svg",
  "fig4-glu-a",
  "fig4-glu-b",
  "fig4-glu-a-val",
  "fig4-glu-b-val",
  "fig4-glu-svg",
  "fig4-prose-slider",
  "fig4-prose-val",
  "fig4-pool-svg",
  "fig5-quant-toggle",
  "fig5-outlier-slider",
  "fig5-outlier-val",
  "fig5-quant-metrics",
  "fig5-quant-svg",
  "fig6-mono-toggle",
  "fig6-crs-slider",
  "fig6-crs-val",
  "fig6-gbdt-svg",
  "fig6-tree-trace",
  "fig6-splits-svg",
  "fig7-tau-slider",
  "fig7-tau-val",
  "fig7-pi-slider",
  "fig7-pi-val",
  "fig7-bayes-cards",
  "fig7-cal-svg",
  "fig7-roc-svg",
  "fig8-verdict-banner",
  "fig8-pool-mode",
  "fig8-decoy-slider",
  "fig8-decoy-val",
  "fig8-pool-svg",
  "fig8-bonf-mode",
  "fig8-win-slider",
  "fig8-win-val",
  "fig8-bonf-svg",
];
for (const id of requiredIds) {
  assert.ok(HTML.includes(`id="${id}"`), `Missing DOM id="${id}" in index.html`);
  assert.ok(APP_JS.includes(id), `DOM id="${id}" unused in app.js`);
}

// 5. Exact CBSX v6 binary byte sum == 114,254
const segSum = MODEL_DATA.segments.reduce((acc, s) => acc + s.bytes, 0);
assert.equal(segSum, 114254);
assert.equal(MODEL_DATA.total_bytes, 114254);
assert.equal(MODEL_DATA.subwords.length, 256);
assert.equal(MODEL_DATA.gbdt_trees, 260);
assert.equal(MODEL_DATA.gbdt_nodes, 6724);

// 6. Primitive 1 math: Peak-syntax windowing + Shannon entropy + active exploit prose guard
const padded = sim.computeLeafGeoScalars(sim.WINDOW_PRESETS.padded_sqli.text);
assert.equal(padded.peak.usedPeakSnap, true);
assert.ok(padded.peak.sliceStart > 160, "Peak window should snap past naive 160 B head");
assert.ok(padded.peak.sliceText.includes("UNION SELECT"), "Snapped slice must capture attack");
assert.equal(padded.scalars.find((s) => s.key === "looks_prose").value, 0.0, "Active SQLi must NOT fire benign prose scalar");

const decoy2k = sim.computeLeafGeoScalars(sim.WINDOW_PRESETS.long_pad_edge.text);
assert.ok(decoy2k.peak.totalBytes >= 2000, `2 KB decoy preset should be >= 2000 B, got ${decoy2k.peak.totalBytes}`);

const jwt = sim.computeLeafGeoScalars(sim.WINDOW_PRESETS.jwt_token.text);
assert.ok(jwt.entBits > 5.0, `Expected high JWT Shannon entropy, got ${jwt.entBits}`);
assert.equal(jwt.scalars.find((s) => s.key === "looks_auth").value, 1.0);

// 7. Primitive 2 math: Real-subword greedy longest-match tokenizer + UTF-8 non-ASCII collapse
const tokXss = sim.tokenizeV12("javascript:alert(1)", MODEL_DATA.subwords);
assert.ok(tokXss.subwordHits >= 2, "Expected learned subwords on javascript:alert(1)");
assert.ok(tokXss.tokens.length < tokXss.inputBytes, "Subwords must compress byte count");

const tokUni = sim.tokenizeV12("user=José&note=こんにちは", MODEL_DATA.subwords);
assert.ok(tokUni.nonAsciiHits >= 2, "UTF-8 multibyte runs should collapse to NON_ASCII ID 1");
assert.ok(tokUni.tokens.some((t) => t.id === 1 && t.kind === "non_ascii"));

// 8. Primitive 3 math: Exact dilated receptive field (53 vs 13) and causal gap contrast
const rfDil = sim.computeReceptiveField(43, 36, 5, [1, 3, 9]);
const rfUnd = sim.computeReceptiveField(43, 36, 5, [1, 1, 1]);
assert.equal(rfDil.theoreticalRf, 53);
assert.equal(rfUnd.theoreticalRf, 13);
assert.equal(rfDil.active[0].includes(1), true, "Dilated [1,3,9] must reach quote at t=1 from t=36");
assert.equal(rfUnd.active[0].includes(1), false, "Undilated [1,1,1] must be blind to t=1 from t=36");

// 9. Primitive 4 math: GLU gate & Pooling dilution resistance
assert.ok(sim.sigmoid(-5) < 0.01 && sim.sigmoid(5) > 0.99);
const pool0 = sim.simulatePoolingDilution(0);
const pool60 = sim.simulatePoolingDilution(60);
assert.equal(pool60.maxVal, pool0.maxVal, "Global Max pool must be invariant to trailing prose");
assert.ok(pool60.attnVal > 3.0 && pool60.attnMassOnAttackPct > 80, "Attention pool must retain >80% weight on exploit while gradually absorbing context");
assert.ok(pool60.avgVal < 0.0, "Naive Average pool must collapse below zero under 60 prose words");

// 10. Primitive 5 math: Genuine 96-weight pre-QAT FP32 rows -> exact scale 0.002632 & SNR advantage
assert.equal(MODEL_DATA.sample_fc2.ch_small.weights.length, 96);
const q = sim.simulateQuantization(
  MODEL_DATA.sample_fc2.ch_small.weights,
  MODEL_DATA.sample_fc2.ch_large.weights,
  8.0
);
assert.ok(Math.abs(q.perChannel.small.scale - 0.002632) < 1e-5, `Expected Row 0 scale ~0.002632, got ${q.perChannel.small.scale}`);
assert.ok(q.perChannel.small.snrDb > q.perTensor.small.snrDb + 15, "Per-channel SNR must beat per-tensor by >15 dB under 8x outlier");
assert.ok(q.perTensor.small.crushedToZero > q.perChannel.small.crushedToZero, "Per-tensor must crush small weights to zero");

// 11. Primitive 6 math: Monotonic surface strictly obeys monotonicity EVERYWHERE; Unconstrained violates it
const monoGrid = sim.buildGbdtSurfaceGrid(true, 0.0, 21);
const uncoGrid = sim.buildGbdtSurfaceGrid(false, 0.0, 21);
for (let iy = 0; iy < 21; iy++) {
  for (let ix = 0; ix < 20; ix++) {
    const a = monoGrid[iy * 21 + ix];
    const b = monoGrid[iy * 21 + ix + 1];
    assert.ok(b.prob >= a.prob - 1e-9, `Monotonicity violated along z_atk at (${ix},${iy})`);
  }
}
for (let iy = 0; iy < 20; iy++) {
  for (let ix = 0; ix < 21; ix++) {
    const a = monoGrid[iy * 21 + ix];
    const b = monoGrid[(iy + 1) * 21 + ix];
    assert.ok(b.prob <= a.prob + 1e-9, `Monotonicity violated along z_prose at (${ix},${iy})`);
  }
}
let uncoViolations = 0;
for (let iy = 0; iy < 21; iy++) {
  for (let ix = 0; ix < 20; ix++) {
    if (uncoGrid[iy * 21 + ix + 1].prob < uncoGrid[iy * 21 + ix].prob - 0.02) uncoViolations++;
  }
}
assert.ok(uncoViolations >= 1, "Unconstrained contrast surface must visibly exhibit a non-monotonic dip");

// Real Tree #0 walk reaches a finite leaf & has friendly labels on every internal node
for (const nd of MODEL_DATA.tree0) {
  if (!nd.isLeaf) assert.ok(!nd.featLabel.includes("_"), `Raw snake_case leaked in Tree #0 label: ${nd.featLabel}`);
}
const walk = sim.walkTree0(MODEL_DATA.tree0, { 17: 1.5, 0: 1.5, 16: 1.0, 5: 1.0, 1: -1.0, 9: -0.3, 19: 1.0, 26: 0.25 });
assert.ok(walk.path.length >= 2 && walk.path[walk.path.length - 1].isLeaf && Number.isFinite(walk.leafVal));

// 12. Primitive 7 math: Platt calibration & Bayes alert precision
assert.ok(MODEL_DATA.suite_e_calibration.ece15_cal < MODEL_DATA.suite_e_calibration.ece15_raw);
const op55 = sim.interpolateSuiteEAtThreshold(MODEL_DATA.suite_e_calibration.threshold_curve, 0.55);
assert.equal(op55.tpr, 0.8774);
assert.equal(op55.fpr, 0.0256);
const b01 = sim.computeBayesAlertMetrics(op55.tpr, op55.fpr, 0.1);
const b32 = sim.computeBayesAlertMetrics(op55.tpr, op55.fpr, 32.0);
assert.ok(b01.precisionPct < 5.0 && b32.precisionPct > 90.0, "Bayes base-rate contrast must hold");

// 13. Primitive 8 math: short fields succeed before breaking; Local TCN beats Peak 512 B & Global Max; Active Bonferroni beats Naive M; Rollover cap == 2048
assert.equal(sim.simulateAntiDistractionPooling(0.2, "peak512").caught, true, "Short 0.2 KB field must succeed under Peak 512 B");
assert.equal(sim.simulateAntiDistractionPooling(0.1, "global_max").caught, true, "Short 0.1 KB field must succeed under Global Max");
const pPeak = sim.simulateAntiDistractionPooling(2.5, "peak512");
const pGlob = sim.simulateAntiDistractionPooling(2.5, "global_max");
const pLoc = sim.simulateAntiDistractionPooling(2.5, "local_pool");
assert.equal(pPeak.caught, false, "Single 512 B peak must miss 2.5 KB decoy tail");
assert.equal(pGlob.caught, false, "Naive global max must saturate on 2.5 KB decoy");
assert.equal(pLoc.caught, true, "Single-pass local pool must catch 2.5 KB decoy tail");
assert.equal(pLoc.decoyBenchPct, 97.3);

const bonfAtk = sim.simulateBonferroniDamping(41, "prose_padding");
assert.equal(bonfAtk.current.naiveBlocks, false, "Naive M=41 Bonferroni must allow quiet exploit via -2.04 logit discount");
assert.equal(bonfAtk.current.activeBlocks, true, "Active M_eff Bonferroni must block quiet exploit behind plain prose");

const bonfBen = sim.simulateBonferroniDamping(36, "noisy_benign");
assert.equal(bonfBen.current.activeBlocks, false, "Active M_eff must still damp noisy multi-window benign docs below threshold");

const roll1 = sim.simulateMultiLeafRollover(1);
const roll4 = sim.simulateMultiLeafRollover(4);
assert.equal(roll1.totalAllocated, 2048);
assert.equal(roll1.allocations[0].headCap, 1536);
assert.equal(roll1.allocations[0].tailCap, 512);
assert.equal(roll4.totalAllocated, 2048);
assert.equal(roll4.allocations[3].total, 512);

console.log("ALL HOW-IT-WORKS VERIFICATION CHECKS PASSED:", {
  title: titleMatch[1],
  title_chars: titleMatch[1].length,
  references: defined.size,
  dom_ids_verified: requiredIds.length,
  cbsx_bytes: segSum,
  dilated_rf: rfDil.theoreticalRf,
  undilated_rf: rfUnd.theoreticalRf,
  quant_snr_per_channel_db: q.perChannel.small.snrDb,
  quant_snr_per_tensor_db: q.perTensor.small.snrDb,
  suite_e_ece_raw: MODEL_DATA.suite_e_calibration.ece15_raw,
  suite_e_ece_platt: MODEL_DATA.suite_e_calibration.ece15_cal,
  bayes_prec_at_0_1pct: `${b01.precisionPct}%`,
});
