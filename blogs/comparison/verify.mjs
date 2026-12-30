import assert from "node:assert/strict";
import fs from "node:fs";
import { EXPERIMENT_DATA } from "./data.js";
import sim from "./simulators.js";

const HTML = fs.readFileSync(new URL("./index.html", import.meta.url), "utf8");
const APP_JS = fs.readFileSync(new URL("./app.js", import.meta.url), "utf8");
const SIM_JS = fs.readFileSync(new URL("./simulators.js", import.meta.url), "utf8");
const CSS = fs.readFileSync(new URL("./styles.css", import.meta.url), "utf8");

// 0. Zero em-dashes in rendered prose/UI copy, and inline engine icons stay 14px
assert.ok(!HTML.includes("—") && !HTML.includes("&mdash;"), "Em-dash found in index.html");
assert.ok(!SIM_JS.includes("—"), "Em-dash found in simulators.js");
assert.ok(CSS.includes(".svg-stage > svg"), "styles.css must scope full-width svg rule to direct children only");
assert.ok(CSS.includes(".eng-icon"), "styles.css must size inline .eng-icon SVGs explicitly");

// 1. Exact user-requested title & <= 80 chars
const titleMatch = HTML.match(/<title>([^<]+)<\/title>/);
assert.ok(titleMatch, "Missing <title>");
assert.equal(titleMatch[1], "Can a tiny neural network replace a web application firewall?");
assert.ok(titleMatch[1].length <= 80, `Title too long: ${titleMatch[1].length}`);

// 2. Local D3.js v7 bundle exists and is referenced
assert.ok(fs.existsSync(new URL("./vendor/d3.v7.min.js", import.meta.url)), "Missing local vendor/d3.v7.min.js");
assert.ok(HTML.includes('src="vendor/d3.v7.min.js"'), "index.html must load local D3 v7");

// 3. All references [1]..[14] defined and used
const used = new Set([...HTML.matchAll(/href="#(ref-\d+)"/g)].map((m) => m[1]));
const defined = new Set([...HTML.matchAll(/id="(ref-\d+)"/g)].map((m) => m[1]));
for (const r of used) assert.ok(defined.has(r), `Missing ref definition: ${r}`);
for (const r of defined) assert.ok(used.has(r), `Unused ref definition: ${r}`);
assert.equal(defined.size, 14);

// 4. Zero AI filler phrases, roadmap phase labels, or control-theory mentions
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
]) {
  assert.ok(!HTML.includes(banned), `Banned phrase found: ${banned}`);
}

// 5. All DOM IDs queried by app.js exist in index.html
const requiredIds = [
  "fig1-view-toggle",
  "fig1-overview-controls",
  "fig1-overview-stage",
  "fig2-wire-controls",
  "fig2-wire-stage",
  "fig3-pad-slider",
  "fig3-pad-val",
  "fig3-pad-presets",
  "fig3-pad-banner",
  "fig3-pad-svg",
  "fig3-pad-cards",
  "fig4-pipe-controls",
  "fig4-pipe-svg",
  "fig4-pipe-trace",
  "fig5-breakdown-controls",
  "fig5-legend",
  "fig5-breakdown-svg",
  "fig5-raw-table",
  "fig6-perf-controls",
  "fig6-lat-svg",
  "fig6-ram-toggle",
  "fig6-ram-svg",
  "fig7-view-toggle",
  "fig7-decoy-controls",
  "fig7-decoy-kpis",
  "fig7-decoy-stage",
];
for (const id of requiredIds) {
  assert.ok(HTML.includes(`id="${id}"`), `Missing DOM id="${id}" in index.html`);
  assert.ok(APP_JS.includes(id), `DOM id="${id}" unused in app.js`);
}

// 6. Exact ground truth across Suites A-C, Suite D, and Cold Blind Suite E (FastSyntax v12)
const comb = Object.fromEntries(sim.getOverviewPoints(EXPERIMENT_DATA, "combined").map((p) => [p.key, p]));
assert.equal(comb.fastsyntax_v12.atkBlk, 3144);
assert.equal(comb.fastsyntax_v12.atkTot, 3489);
assert.equal(comb.fastsyntax_v12.benBlk, 104);
assert.equal(comb.fastsyntax_v12.benTot, 1503);
assert.equal(comb.fastsyntax_v12.recallPct, 90.1);
assert.equal(comb.fastsyntax_v12.fpRatePct, 6.92);
assert.equal(comb.fastsyntax_v12.balAccPct, 91.6);
assert.equal(comb.fastsyntax_v12.f1Pct, 93.34);
assert.equal(comb.modsec_pl1.balAccPct, 85.08);
assert.equal(comb.coraza_pl1.balAccPct, 82.19);
assert.equal(comb.alderson.balAccPct, 65.63);
assert.equal(comb.fastsyntax_v12.caughtOf100, 90);
assert.equal(comb.fastsyntax_v12.fpOf100, 7);

const suiteD = Object.fromEntries(sim.getOverviewPoints(EXPERIMENT_DATA, "suite_d").map((p) => [p.key, p]));
assert.equal(suiteD.fastsyntax_v12.atkBlk, 2130);
assert.equal(suiteD.fastsyntax_v12.benBlk, 193);
assert.equal(suiteD.fastsyntax_v12.balAccPct, 91.91);
assert.equal(suiteD.modsec_pl1.balAccPct, 82.25);

const suiteE = Object.fromEntries(sim.getOverviewPoints(EXPERIMENT_DATA, "suite_e").map((p) => [p.key, p]));
assert.equal(suiteE.fastsyntax_v12.atkBlk, 1028);
assert.equal(suiteE.fastsyntax_v12.benBlk, 81);
assert.equal(suiteE.fastsyntax_v12.balAccPct, 92.12);
assert.equal(suiteE.modsec_pl1.balAccPct, 80.96);

// Metadata & all configs present
assert.equal(EXPERIMENT_DATA.v12_summary.bundle_bytes, 114254);
assert.equal(EXPERIMENT_DATA.v12_summary.ablation_5way.suite_e.m2_m4_full_v12.reaches_ml_auc, 0.9545);
assert.equal(EXPERIMENT_DATA.v12_summary.ablation_5way.suite_e.m3c_sensors_gbdt_no_nn.reaches_ml_auc, 0.8157);
assert.ok(EXPERIMENT_DATA.suites.suite_a.fastsyntax_v12);
assert.ok(EXPERIMENT_DATA.suites.suite_a.fastsyntax_v11);
assert.ok(EXPERIMENT_DATA.suites.suite_a.fastsyntax_v10);
assert.ok(EXPERIMENT_DATA.suites.suite_a.modsec_pl2);
assert.ok(EXPERIMENT_DATA.suites.suite_a.coraza_pl2);
assert.ok(EXPERIMENT_DATA.suites.suite_a.alderson_64k);
assert.ok(EXPERIMENT_DATA.suites.suite_d_blind.fastsyntax_v12);
assert.ok(EXPERIMENT_DATA.suites.suite_e_blind.fastsyntax_v12);

// 7. Wire captures, padding boundary math, and 5 pipeline scenarios
for (const id of Object.keys(sim.WIRE_PAYLOAD_TEXT)) {
  const m = sim.getWireMatrix(EXPERIMENT_DATA, id);
  assert.equal(m.rows.length, 4);
  for (const r of m.rows) assert.ok(Number.isFinite(r.ms) && r.ms > 0);
}
assert.equal(sim.simulatePaddingWindow(3.5).fixedSeesPayload, true);
assert.equal(sim.simulatePaddingWindow(4.0).fixedSeesPayload, false);
assert.equal(sim.simulatePaddingWindow(10.0).rulebookSeesPayload, true);
assert.equal(sim.simulatePaddingWindow(10.0).fastSeesPayload, true);
assert.equal(sim.simulatePaddingWindow(10.0).fastScanCap, 131072);
assert.equal(Object.keys(sim.PIPELINE_SCENARIOS).length, 5);

// 8. Every raw subgroup key across all 5 suites has a human-readable plain-English label
for (const v of ["suite_e", "suite_d", "nemesida", "wcp2026", "blazehttp", "mutators", "suite_a_core"]) {
  const secs = sim.getBreakdownSections(EXPERIMENT_DATA, v);
  assert.ok(secs.length >= 1);
  for (const s of secs) {
    assert.ok(s.rows.length >= 1);
    for (const r of s.rows) {
      if (!r.isSummary) {
        assert.ok(sim.SUBGROUP_LABELS[r.rawKey], `Missing plain-English label for rawKey: ${r.rawKey}`);
        assert.ok(
          !r.label.startsWith("nemesida_") && !r.label.startsWith("wcp_") && !r.label.startsWith("fuzzdb_"),
          `Unfriendly label: ${r.label}`
        );
      }
      for (const ek of sim.ENGINE_ORDER) {
        assert.ok(Number.isFinite(r.cells[ek].pct), `NaN pct in ${v}/${r.rawKey}/${ek}`);
      }
    }
  }
}

// 9. All 4 latency profiles (including neural-path clean_pregate_triggered) & RAM sanity
for (const p of ["clean_get", "clean_post_1kb", "clean_pregate_triggered", "attack_post"]) {
  const rows = sim.getLatencyAndRam(EXPERIMENT_DATA, p);
  assert.equal(rows.length, 4);
  assert.equal(rows[0].speedTag, "FASTEST");
  assert.ok(rows.every((r) => r.p50 > 0 && r.p99 >= r.p50 && r.loadedRam > 0));
}

// 10. Anti-distraction 4-approach benchmark, figure ordering & One-Shot Holdout Suite F exact reconciliation
assert.ok(HTML.indexOf("Figure 6") < HTML.indexOf("Figure 7"), "Figure 6 must appear before Figure 7 in index.html");
const decoyRows = sim.getDecoyComparisonRows("decoyRecall");
assert.equal(decoyRows.length, 6);
const winner = decoyRows.find((r) => r.key === "winner_local_tcn");
assert.equal(winner.decoyRecall, 97.3);
assert.equal(winner.suiteEPad2k, 85.0);
assert.equal(winner.extraBytes, 0);
const hf = sim.HOLDOUT_F_RESULTS;
assert.equal(hf.attacks.reduce((s, r) => s + r.blocked, 0), hf.attackBlocked);
assert.equal(hf.attacks.reduce((s, r) => s + r.total, 0), hf.attackTotal);
assert.equal(hf.benign.reduce((s, r) => s + r.blocked, 0), hf.benignBlocked);
assert.equal(hf.benign.reduce((s, r) => s + r.total, 0), hf.benignTotal);
assert.equal(hf.attackBlocked, 650);
assert.equal(hf.postCapAttackBlocked, 649);
assert.equal(hf.benignBlocked, 215);
assert.equal(hf.postCapBenignBlocked, 209);

console.log("ALL VERIFICATION CHECKS PASSED:", {
  title: titleMatch[1],
  title_chars: titleMatch[1].length,
  references: defined.size,
  subgroup_labels_verified: Object.keys(sim.SUBGROUP_LABELS).length,
  pipeline_scenarios: Object.keys(sim.PIPELINE_SCENARIOS).length,
  latency_profiles: 4,
  v12_suites_abc: {
    recall_pct: comb.fastsyntax_v12.recallPct,
    fpr_pct: comb.fastsyntax_v12.fpRatePct,
    f1_pct: comb.fastsyntax_v12.f1Pct,
    bal_acc_pct: comb.fastsyntax_v12.balAccPct,
  },
  v12_suite_d: {
    recall_pct: suiteD.fastsyntax_v12.recallPct,
    fpr_pct: suiteD.fastsyntax_v12.fpRatePct,
    bal_acc_pct: suiteD.fastsyntax_v12.balAccPct,
  },
  v12_suite_e: {
    recall_pct: suiteE.fastsyntax_v12.recallPct,
    fpr_pct: suiteE.fastsyntax_v12.fpRatePct,
    bal_acc_pct: suiteE.fastsyntax_v12.balAccPct,
  },
});
