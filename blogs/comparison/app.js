import { EXPERIMENT_DATA } from "./data.js?v=19";
import sim from "./simulators.js?v=19";

const d3 = window.d3;
const DATA = window.EXPERIMENT_DATA || EXPERIMENT_DATA;

const REDUCED_MOTION = () =>
  window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const T = (ms = 420) =>
  d3.transition().duration(REDUCED_MOTION() ? 0 : ms).ease(d3.easeCubicOut);
const isMobile = () => window.innerWidth < 640;

function fmt2(v) {
  return (Math.round((v + Number.EPSILON) * 100) / 100).toFixed(2);
}

// ── Shared Floating Tooltip ──
const tooltip = d3
  .select("body")
  .append("div")
  .attr("id", "d3-tooltip")
  .attr("class", "d3-tooltip");

function showTip(evt, html) {
  tooltip.html(html).classed("show", true);
  moveTip(evt);
}
function moveTip(evt) {
  const node = tooltip.node();
  if (!node) return;
  const w = node.offsetWidth || 240;
  const h = node.offsetHeight || 90;
  const x = Math.max(12, Math.min(window.innerWidth - w - 12, evt.clientX + 14));
  const y = Math.max(12, Math.min(window.innerHeight - h - 12, evt.clientY - 12));
  tooltip.style("left", `${x}px`).style("top", `${y}px`);
}
function hideTip() {
  tooltip.classed("show", false);
}

// ── Engine Symbol Helper (colorblind-safe d3.symbol) ──
const SHAPE_MAP = {
  circle: d3.symbolCircle,
  diamond: d3.symbolDiamond,
  square: d3.symbolSquare,
  triangle: d3.symbolTriangle,
};
function symbolPath(shape, size = 72) {
  return d3.symbol().type(SHAPE_MAP[shape] || d3.symbolCircle).size(size)();
}
function inlineSymbolSvg(key, size = 48) {
  const st = sim.ENGINE_STYLE[key];
  return `<svg class="eng-icon" width="14" height="14" viewBox="-9 -9 18 18"><path d="${symbolPath(st.shape, size)}" fill="${st.color}" stroke="#0c0f14" stroke-width="1.2"/></svg>`;
}

// =============================================================================
// FIGURE 1 — The 100-Request Reality Check (D3 Waffle) + Tradeoff Quadrant
// =============================================================================
let fig1View = "waffle"; // "waffle" | "quadrant"
let fig1Mode = "combined"; // "combined" | "blind_bn" | "suite_a_evasion" | "suite_a_base"

function renderFig1Controls() {
  const vt = d3.select("#fig1-view-toggle");
  const views = [
    ["waffle", "100-Request Reality Check"],
    ["quadrant", "Tradeoff Quadrant"],
  ];
  vt.selectAll("button")
    .data(views)
    .join("button")
    .attr("class", (d) => `btn ${fig1View === d[0] ? "active" : ""}`)
    .attr("aria-pressed", (d) => (fig1View === d[0] ? "true" : "false"))
    .text((d) => d[1])
    .on("click", (_, d) => {
      fig1View = d[0];
      renderFig1();
    });

  const ctrl = d3.select("#fig1-overview-controls");
  const modes = [
    ["combined", "Suites A-C (4,992)"],
    ["suite_e", "Cold Blind Suite E (3,675)"],
    ["suite_d", "Cross-Dataset Suite D (5,360)"],
    ["blind_bn", "Real Web & Bypasses (1,992)"],
    ["suite_a_evasion", "Disguised Evasions (1,100)"],
  ];
  ctrl
    .selectAll("button")
    .data(modes)
    .join("button")
    .attr("class", (d) => `btn ${fig1Mode === d[0] ? "active" : ""}`)
    .attr("aria-pressed", (d) => (fig1Mode === d[0] ? "true" : "false"))
    .text((d) => d[1])
    .on("click", (_, d) => {
      fig1Mode = d[0];
      renderFig1();
    });
}

function renderFig1Waffle(stage, pts) {
  const sorted = [...pts].sort((a, b) => b.balAccPct - a.balAccPct);
  const topBal = sorted[0].balAccPct;

  let grid = stage.select(".waffle-grid");
  if (grid.empty()) {
    stage.html("");
    grid = stage.append("div").attr("class", "waffle-grid");
  }

  const cards = grid
    .selectAll(".waffle-card")
    .data(sorted, (d) => d.key)
    .join((enter) => {
      const card = enter.append("div").attr("class", "waffle-card");
      const head = card.append("div").attr("class", "wc-head");
      head.append("div").attr("class", "wc-title");
      head.append("div").attr("class", "wc-bal");
      const pair = card.append("div").attr("class", "wc-pair");

      const left = pair.append("div").attr("class", "wc-half wc-atk");
      left.append("div").attr("class", "wc-half-lbl").text("100 Real Attacks");
      left.append("div").attr("class", "wc-half-hint").text("More green = better");
      left.append("svg").attr("viewBox", "0 0 118 118");
      left.append("div").attr("class", "wc-stat");

      const right = pair.append("div").attr("class", "wc-half wc-ben");
      right.append("div").attr("class", "wc-half-lbl").text("100 Everyday Requests");
      right.append("div").attr("class", "wc-half-hint").text("Fewer red = better");
      right.append("svg").attr("viewBox", "0 0 118 118");
      right.append("div").attr("class", "wc-stat");

      card.append("div").attr("class", "wc-foot");
      return card;
    })
    .order();

  cards.classed("wc-top", (d) => d.balAccPct === topBal);

  cards.each(function (d) {
    const card = d3.select(this);
    const isTop = d.balAccPct === topBal;
    card
      .select(".wc-title")
      .html(
        `${inlineSymbolSvg(d.key, 56)}<span style="color:${d.color}">${d.short}</span>${
          isTop ? '<span class="wc-badge">#1 BALANCED</span>' : ""
        }`
      );
    card.select(".wc-bal").html(`${d.balAccPct.toFixed(1)}% <span>Bal. Acc</span>`);

    // Attach breakdown tooltip across the entire card
    card
      .on("mouseenter", (evt) =>
        showTip(
          evt,
          `<div class="tt-title" style="color:${d.color}">${d.name}</div>
           <div class="tt-row"><span>Attacks stopped:</span><strong>${d.atkBlk}/${d.atkTot} (${d.recallPct}%)</strong></div>
           <div class="tt-row"><span>False alarms:</span><strong>${d.benBlk}/${d.benTot} (${d.fpRatePct}%)</strong></div>
           <div class="tt-row"><span>Balanced Accuracy:</span><strong>${d.balAccPct.toFixed(2)}%</strong></div>
           <div class="tt-row"><span>F1 Score:</span><strong>${d.f1Pct.toFixed(2)}%</strong></div>
           <div class="tt-sub">Balanced Accuracy = average of % attacks caught and % normal visitors allowed.</div>`
        )
      )
      .on("mousemove", moveTip)
      .on("mouseleave", hideTip);

    const cells100 = d3.range(100);
    const atkSvg = card.select(".wc-atk svg");
    atkSvg
      .selectAll("rect")
      .data(cells100)
      .join("rect")
      .attr("x", (i) => 2 + (i % 10) * 11.5)
      .attr("y", (i) => 2 + Math.floor(i / 10) * 11.5)
      .attr("width", 9.2)
      .attr("height", 9.2)
      .attr("rx", 2)
      .transition(T(360))
      .delay((i) => (REDUCED_MOTION() ? 0 : i * 2.5))
      .attr("fill", (i) => (i < d.caughtOf100 ? "#10b981" : "rgba(239,68,68,0.18)"))
      .attr("stroke", (i) => (i < d.caughtOf100 ? "#059669" : "rgba(239,68,68,0.55)"))
      .attr("stroke-width", 0.7);

    card
      .select(".wc-atk .wc-stat")
      .html(`<strong class="good">${d.caughtOf100} stopped</strong> · ${100 - d.caughtOf100} missed`);

    const benSvg = card.select(".wc-ben svg");
    const gradId = `sub1-grad-${d.key}`;
    if (benSvg.select("defs").empty()) {
      const defs = benSvg.append("defs");
      const lg = defs
        .append("linearGradient")
        .attr("id", gradId)
        .attr("x1", "0%")
        .attr("y1", "0%")
        .attr("x2", "100%")
        .attr("y2", "100%");
      lg.append("stop").attr("offset", "48%").attr("stop-color", "#ef4444");
      lg.append("stop").attr("offset", "52%").attr("stop-color", "#1e293b");
    }

    benSvg
      .selectAll("rect")
      .data(cells100)
      .join("rect")
      .attr("x", (i) => 2 + (i % 10) * 11.5)
      .attr("y", (i) => 2 + Math.floor(i / 10) * 11.5)
      .attr("width", 9.2)
      .attr("height", 9.2)
      .attr("rx", 2)
      .transition(T(360))
      .delay((i) => (REDUCED_MOTION() ? 0 : i * 2.5))
      .attr("fill", (i) => {
        if (d.hasSubOneFp && i === 0) return `url(#${gradId})`;
        if (!d.hasSubOneFp && i < d.fpOf100) return "#ef4444";
        return "#1e293b";
      })
      .attr("stroke", (i) => {
        if ((d.hasSubOneFp && i === 0) || (!d.hasSubOneFp && i < d.fpOf100)) return "#f87171";
        return "#334155";
      })
      .attr("stroke-width", 0.7);

    const fpText = d.hasSubOneFp
      ? `<strong class="good">&lt;1 locked out</strong> (${d.fpRatePct}%)`
      : d.fpOf100 === 0
      ? `<strong class="good">0 locked out</strong> · 100 pass`
      : `<strong class="${d.fpOf100 <= 6 ? "warn" : "bad"}">${d.fpOf100} locked out</strong> · ${100 - d.fpOf100} pass`;
    card.select(".wc-ben .wc-stat").html(fpText);

    card
      .select(".wc-foot")
      .text(
        `${d.atkBlk.toLocaleString()}/${d.atkTot.toLocaleString()} attacks · ${d.benBlk}/${d.benTot.toLocaleString()} false alarms · F1 ${d.f1Pct.toFixed(1)}% · ${d.loadedRamMib} MiB RAM`
      );
  });
}

function renderFig1Quadrant(stage, pts) {
  const mob = isMobile();
  const W = mob ? 420 : 780;
  const H = mob ? 360 : 415;
  const padL = mob ? 52 : 72;
  const padR = mob ? 22 : 44;
  const padT = mob ? 38 : 44;
  const padB = mob ? 54 : 64;

  let svg = stage.select("svg.fig1-quad-svg");
  if (svg.empty() || Number(svg.attr("data-w")) !== W) {
    stage.html("");
    svg = stage
      .append("svg")
      .attr("class", "fig1-quad-svg")
      .attr("data-w", W)
      .attr("viewBox", `0 0 ${W} ${H}`)
      .attr("role", "img")
      .attr("aria-label", "Attack Catch Rate vs False Alarms Tradeoff Quadrant");

    svg.append("g").attr("class", "q-grid");
    svg.append("g").attr("class", "q-zones");
    svg.append("g").attr("class", "q-axes");
    svg.append("g").attr("class", "q-bubbles");
    svg.append("g").attr("class", "q-legend");
  }

  const maxFp = Math.max(18, Math.ceil((Math.max(...pts.map((p) => p.fpRatePct)) + 3) / 6) * 6);
  const x = d3.scaleLinear().domain([maxFp, 0]).range([padL, W - padR]);
  const y = d3.scaleLinear().domain([0, 100]).range([H - padB, padT]);
  // True zero-origin area scale: area strictly proportional to container RAM
  const r = d3.scaleSqrt().domain([0, 440]).range([0, mob ? 19 : 25]);

  const grid = svg.select(".q-grid");
  grid
    .selectAll("line.gy")
    .data([0, 25, 50, 75, 100])
    .join("line")
    .attr("class", "gy")
    .attr("x1", padL)
    .attr("x2", W - padR)
    .attr("y1", (d) => y(d))
    .attr("y2", (d) => y(d))
    .attr("stroke", "#222c3d")
    .attr("stroke-dasharray", "3,3");

  const xStep = mob && maxFp > 24 ? 12 : 6;
  const xTicks = [];
  for (let v = maxFp; v >= 0; v -= xStep) xTicks.push(v);
  if (xTicks[xTicks.length - 1] !== 0) xTicks.push(0);
  grid
    .selectAll("line.gx")
    .data(xTicks)
    .join("line")
    .attr("class", "gx")
    .attr("x1", (d) => x(d))
    .attr("x2", (d) => x(d))
    .attr("y1", padT)
    .attr("y2", H - padB)
    .attr("stroke", "#222c3d")
    .attr("stroke-dasharray", "3,3");

  const zones = svg.select(".q-zones");
  zones.html("");
  const zx = x(7);
  const zy = y(100);
  zones
    .append("rect")
    .attr("x", zx)
    .attr("y", zy)
    .attr("width", x(0) - zx)
    .attr("height", y(65) - zy)
    .attr("rx", 6)
    .attr("fill", "rgba(16,185,129,0.08)")
    .attr("stroke", "rgba(16,185,129,0.38)")
    .attr("stroke-dasharray", "4,4");
  zones
    .append("text")
    .attr("x", x(0) - 8)
    .attr("y", zy + 16)
    .attr("text-anchor", "end")
    .attr("fill", "#10b981")
    .attr("font-size", mob ? 9.5 : 10.5)
    .attr("font-weight", 700)
    .attr("font-family", "monospace")
    .text("BETTER ZONE");
  if (!mob) {
    zones
      .append("text")
      .attr("x", x(0) - 8)
      .attr("y", zy + 30)
      .attr("text-anchor", "end")
      .attr("fill", "#6ee7b7")
      .attr("font-size", 9.8)
      .text("Catches most attacks & rarely blocks normal users");
    zones
      .append("text")
      .attr("x", padL + 8)
      .attr("y", y(96))
      .attr("fill", "#64748b")
      .attr("font-size", 10)
      .text("Too trigger-happy (blocks normal users)");
    zones
      .append("text")
      .attr("x", x(0.4))
      .attr("y", y(6))
      .attr("text-anchor", "end")
      .attr("fill", "#64748b")
      .attr("font-size", 10)
      .text("Too lenient (misses most attacks)");
  }

  const axes = svg.select(".q-axes");
  axes.html("");
  axes
    .selectAll("text.yt")
    .data([0, 25, 50, 75, 100])
    .join("text")
    .attr("x", padL - 9)
    .attr("y", (d) => y(d) + 4)
    .attr("text-anchor", "end")
    .attr("fill", "#93a3b8")
    .attr("font-size", 11)
    .attr("font-family", "monospace")
    .text((d) => `${d}%`);

  axes
    .selectAll("text.xt")
    .data(xTicks)
    .join("text")
    .attr("x", (d) => x(d))
    .attr("y", H - padB + 18)
    .attr("text-anchor", "middle")
    .attr("fill", "#93a3b8")
    .attr("font-size", 11)
    .attr("font-family", "monospace")
    .text((d) => `${d}%`);

  axes
    .append("text")
    .attr("x", padL + (W - padL - padR) / 2)
    .attr("y", H - 14)
    .attr("text-anchor", "middle")
    .attr("fill", "#cbd5e1")
    .attr("font-size", mob ? 10.5 : 12)
    .text("False Alarms on Normal Traffic (right = fewer mistakes) →");

  axes
    .append("text")
    .attr("x", 16)
    .attr("y", padT + (H - padT - padB) / 2)
    .attr("text-anchor", "middle")
    .attr("fill", "#cbd5e1")
    .attr("font-size", mob ? 10.5 : 12)
    .attr("transform", `rotate(-90 16 ${padT + (H - padT - padB) / 2})`)
    .text("Attacks Caught (%) →");

  const leg = svg.select(".q-legend");
  leg.html("");
  if (!mob) {
    const lx = padL + 44;
    const ly = H - padB - 14;
    [426, 56, 50].forEach((m) => {
      const rr = r(m);
      leg
        .append("circle")
        .attr("cx", lx)
        .attr("cy", ly - rr)
        .attr("r", rr)
        .attr("fill", "none")
        .attr("stroke", "#475569")
        .attr("stroke-dasharray", "2,2");
    });
    leg
      .append("text")
      .attr("x", lx + 32)
      .attr("y", ly - 10)
      .attr("fill", "#93a3b8")
      .attr("font-size", 10)
      .attr("font-family", "monospace")
      .text("Circle area = Container RAM (50 / 56 / 426 MiB)");
  }

  // Verified zero-overlap offsets for desktop AND mobile across all modes
  function labelOffset(d) {
    const rad = Math.max(4, r(d.loadedRamMib));
    if (mob) {
      if (d.key === "fastsyntax_v12") return { anchor: "end", dx: -rad - 8, dy: -4 };
      if (d.key === "modsec_pl1") return { anchor: "start", dx: rad + 6, dy: -18 };
      if (d.key === "coraza_pl1") return { anchor: "start", dx: rad + 6, dy: 24 };
      return { anchor: "end", dx: -rad - 6, dy: -4 };
    }
    if (fig1Mode === "suite_a_evasion" || fig1Mode === "suite_a_base") {
      if (d.key === "fastsyntax_v12") return { anchor: "start", dx: rad + 10, dy: 4 };
      if (d.key === "modsec_pl1") return { anchor: "end", dx: -rad - 10, dy: -12 };
      if (d.key === "coraza_pl1") return { anchor: "start", dx: 30, dy: 22 };
      return { anchor: "end", dx: -30, dy: -4 };
    }
    if (d.key === "fastsyntax_v12") return { anchor: "end", dx: -rad - 10, dy: -4 };
    if (d.key === "modsec_pl1") return { anchor: "start", dx: rad + 10, dy: -14 };
    if (d.key === "coraza_pl1") return { anchor: "start", dx: 30, dy: 26 };
    return { anchor: "end", dx: -30, dy: -4 };
  }

  const drawOrder = [...pts].reverse();
  const nodes = svg
    .select(".q-bubbles")
    .selectAll("g.q-node")
    .data(drawOrder, (d) => d.key)
    .join((enter) => {
      const g = enter
        .append("g")
        .attr("class", "q-node")
        .style("cursor", "pointer")
        .attr("transform", (d) => `translate(${x(d.fpRatePct)},${y(d.recallPct)})`);
      g.append("circle").attr("class", "q-halo");
      g.append("path").attr("class", "q-sym");
      g.append("text").attr("class", "q-name").attr("font-weight", 700).attr("fill", "#e6edf7");
      g.append("text").attr("class", "q-sub").attr("fill", "#93a3b8").attr("font-family", "monospace");
      return g;
    });

  nodes
    .on("mouseenter", (evt, d) =>
      showTip(
        evt,
        `<div class="tt-title" style="color:${d.color}">${d.name}</div>
         <div class="tt-row"><span>Attacks caught:</span><strong>${d.atkBlk}/${d.atkTot} (${d.recallPct}%)</strong></div>
         <div class="tt-row"><span>False alarms:</span><strong>${d.benBlk}/${d.benTot} (${d.fpRatePct}%)</strong></div>
         <div class="tt-row"><span>Balanced Accuracy:</span><strong>${d.balAccPct.toFixed(2)}%</strong></div>
         <div class="tt-row"><span>Loaded RAM (4w):</span><strong>${d.loadedRamMib} MiB</strong></div>`
      )
    )
    .on("mousemove", moveTip)
    .on("mouseleave", hideTip);

  nodes
    .transition(T(450))
    .attr("transform", (d) => `translate(${x(d.fpRatePct)},${y(d.recallPct)})`);

  nodes
    .select("circle.q-halo")
    .transition(T(450))
    .attr("r", (d) => r(d.loadedRamMib))
    .attr("fill", (d) => d.color)
    .attr("fill-opacity", 0.24)
    .attr("stroke", (d) => d.color)
    .attr("stroke-width", 2);

  nodes
    .select("path.q-sym")
    .attr("d", (d) => symbolPath(d.shape, 44))
    .attr("fill", (d) => d.color)
    .attr("stroke", "#0c0f14")
    .attr("stroke-width", 1.1);

  nodes
    .select("text.q-name")
    .transition(T(450))
    .attr("x", (d) => labelOffset(d).dx)
    .attr("y", (d) => labelOffset(d).dy)
    .attr("text-anchor", (d) => labelOffset(d).anchor)
    .attr("font-size", mob ? 10.6 : 12)
    .text((d) => d.short);

  nodes
    .select("text.q-sub")
    .transition(T(450))
    .attr("x", (d) => labelOffset(d).dx)
    .attr("y", (d) => labelOffset(d).dy + 13)
    .attr("text-anchor", (d) => labelOffset(d).anchor)
    .attr("font-size", mob ? 9 : 10.2)
    .text((d) =>
      mob ? `${d.recallPct}% · ${d.fpRatePct}% FP` : `${d.recallPct}% caught · ${d.fpRatePct}% FP · ${d.loadedRamMib} MiB`
    );
}

function renderFig1() {
  renderFig1Controls();
  const stage = d3.select("#fig1-overview-stage");
  if (stage.empty()) return;
  const pts = sim.getOverviewPoints(DATA, fig1Mode);
  if (fig1View === "waffle") renderFig1Waffle(stage, pts);
  else renderFig1Quadrant(stage, pts);
}

// =============================================================================
// FIGURE 2 — Live Request Inspector (6 Concrete Highlighted HTTP Requests)
// =============================================================================
let fig2Wire = "padding_10kb";

function renderFig2() {
  const ctrl = d3.select("#fig2-wire-controls");
  const stage = d3.select("#fig2-wire-stage");
  if (ctrl.empty() || stage.empty()) return;

  const keys = Object.keys(sim.WIRE_PAYLOAD_TEXT);
  ctrl
    .selectAll("button")
    .data(keys)
    .join("button")
    .attr("class", (k) => `btn ${fig2Wire === k ? "active" : ""}`)
    .attr("aria-pressed", (k) => (fig2Wire === k ? "true" : "false"))
    .html((k) => {
      const info = sim.WIRE_PAYLOAD_TEXT[k];
      const dotCol = info.is_attack ? "#ef4444" : "#38bdf8";
      return `<span class="btn-dot" style="background:${dotCol}"></span>${info.title}`;
    })
    .on("click", (_, k) => {
      fig2Wire = k;
      renderFig2();
    });

  const { info, rows } = sim.getWireMatrix(DATA, fig2Wire);
  const maxMs = Math.max(...rows.map((r) => r.ms), 1);

  const cardsHtml = rows
    .map((r) => {
      const icon = r.correct ? "✓" : "✗";
      const vColor = r.correct ? "var(--good)" : "var(--bad)";
      const barPct = Math.max(4, Math.round((r.ms / maxMs) * 100));
      return `<div class="wire-card ${r.correct ? "" : "wc-wrong"}">
        <div class="eng" style="color:${r.color}">${inlineSymbolSvg(r.key, 46)}${r.name}</div>
        <div class="verdict" style="color:${vColor}">${icon} ${r.verdictLabel}</div>
        <div class="wire-bar-bg"><div class="wire-bar-fill" style="width:${barPct}%;background:${r.color}"></div></div>
        <div class="lat">Live wire time: ${r.ms} ms</div>
      </div>`;
    })
    .join("");

  stage.html(`
    <div class="wire-context">
      <span class="truth-pill ${info.is_attack ? "truth-attack" : "truth-normal"}">
        ${info.is_attack ? "ATTACK · Should be BLOCKED (403)" : "NORMAL USER · Should be ALLOWED (200)"}
      </span>
      <span>${info.summary}</span>
    </div>
    <div class="wire-box">${info.rawHtml}</div>
    <div class="wire-grid">${cardsHtml}</div>
    <p style="font-size:0.86rem;color:var(--muted);margin-top:12px;margin-bottom:0;max-width:none;">${info.note}</p>
  `);
}

// =============================================================================
// FIGURE 3 — Interactive Padding Window Slider + Persistent d3.drag() SVG
// =============================================================================
let fig3PadKb = 10.0;

function renderFig3() {
  const slider = document.getElementById("fig3-pad-slider");
  const valEl = document.getElementById("fig3-pad-val");
  const presets = d3.select("#fig3-pad-presets");
  const banner = d3.select("#fig3-pad-banner");
  const stage = d3.select("#fig3-pad-svg");
  const cardsEl = d3.select("#fig3-pad-cards");
  if (!slider || !valEl || stage.empty()) return;

  const chips = [
    [2.0, "Small filler (2,048 chars)"],
    [3.5, "Just inside 4 KB (3,584)"],
    [4.5, "Past Alderson cutoff (4,608)"],
    [10.0, "10 KB test (10,240)"],
    [14.0, "Deeply hidden (14,336)"],
  ];

  const mob = isMobile();
  const W = mob ? 420 : 780;
  const H = 136;
  const padL = mob ? 14 : 24;
  const padR = mob ? 14 : 24;
  const x = d3.scaleLinear().domain([0, 17 * 1024]).range([padL, W - padR]);

  // Persistent single-message SVG showing the literal incoming request + 4,096-char Envoy sidecar wall
  let svg = stage.select("svg.fig3-svg");
  if (svg.empty() || Number(svg.attr("data-w")) !== W) {
    stage.html("");
    svg = stage
      .append("svg")
      .attr("class", "fig3-svg")
      .attr("data-w", W)
      .attr("viewBox", `0 0 ${W} ${H}`)
      .attr("role", "img")
      .attr("aria-label", "Incoming HTTP message showing harmless filler pushing the SQL attack past Alderson's 4,096-character Envoy sidecar cutoff");

    const defs = svg.append("defs");
    const pat = defs
      .append("pattern")
      .attr("id", "fig3-filler-hatch")
      .attr("width", 8)
      .attr("height", 8)
      .attr("patternUnits", "userSpaceOnUse")
      .attr("patternTransform", "rotate(45)");
    pat.append("rect").attr("width", 8).attr("height", 8).attr("fill", "#1a2232");
    pat.append("line").attr("x1", 0).attr("y1", 0).attr("x2", 0).attr("y2", 8).attr("stroke", "#273349").attr("stroke-width", 2);

    svg.append("text").attr("x", padL).attr("y", 17).attr("fill", "#cbd5e1").attr("font-size", mob ? 10 : 11.4).attr("font-weight", 700).text(mob ? "INCOMING MESSAGE" : "INCOMING MESSAGE (drag red block)");

    // Filler chunk + attack chunk
    svg.append("rect").attr("class", "f3-filler-bar").attr("x", x(0)).attr("y", 34).attr("height", 40).attr("rx", 5).attr("fill", "url(#fig3-filler-hatch)").attr("stroke", "#334155");
    svg.append("text").attr("class", "f3-filler-lbl").attr("y", 58).attr("text-anchor", "middle").attr("fill", "#94a3b8").attr("font-size", mob ? 9.2 : 10.5).attr("font-family", "monospace");

    // FastSyntax green spotlight around the attack
    svg.append("rect").attr("class", "f3-fs-lens").attr("y", 30).attr("height", 48).attr("rx", 7).attr("fill", "rgba(16,185,129,0.16)").attr("stroke", "#10b981").attr("stroke-width", 2);

    // 4,096-char vertical cutoff wall (actual envoy-alderson.yaml max_request_bytes)
    const cutX = x(4096);
    svg.append("line").attr("class", "f3-cut-line").attr("x1", cutX).attr("x2", cutX).attr("y1", 24).attr("y2", 96).attr("stroke-width", 2).attr("stroke-dasharray", "4,3");
    svg.append("text").attr("class", "f3-cut-lbl").attr("x", mob ? cutX + 6 : cutX + 4).attr("y", 17).attr("text-anchor", "start").attr("font-size", 9.8).attr("font-weight", 700).attr("font-family", "monospace").text(mob ? "4,096 cutoff" : "Alderson stops here (4,096 chars)");

    // Draggable Attack Block
    const dragG = svg.append("g").attr("class", "f3-drag").style("cursor", "ew-resize");
    dragG.append("rect").attr("x", -16).attr("y", 26).attr("width", 56).attr("height", 56).attr("fill", "transparent");
    dragG.append("rect").attr("x", 0).attr("y", 34).attr("width", 22).attr("height", 40).attr("rx", 4).attr("fill", "#ef4444").attr("stroke", "#fecaca").attr("stroke-width", 1.5);
    dragG.append("text").attr("x", 11).attr("y", 58).attr("text-anchor", "middle").attr("fill", "#fff").attr("font-size", 10).attr("font-weight", 900).text("↔");

    svg.append("text").attr("class", "f3-trig-lbl").attr("y", 94).attr("text-anchor", "middle").attr("fill", "#fca5a5").attr("font-size", 10.2).attr("font-weight", 700).attr("font-family", "monospace");

    const ax = svg
      .append("g")
      .attr("transform", `translate(0, 108)`)
      .call(
        d3
          .axisBottom(x)
          .tickValues([0, 4096, 8192, 12288, 16384])
          .tickFormat((b) => (b === 0 ? "0" : `${b.toLocaleString()} chars`))
      );
    ax.selectAll("path, line").attr("stroke", "#334155");
    ax.selectAll("text").attr("fill", "#93a3b8").attr("font-size", mob ? 9 : 10).attr("font-family", "monospace");

    dragG.call(
      d3
        .drag()
        .container(svg.node())
        .on("drag", (event) => {
          const bytes = Math.max(0, Math.min(16 * 1024, x.invert(event.x) - 16));
          const snapped = Math.round((bytes / 1024) * 2) / 2;
          if (snapped !== fig3PadKb) {
            fig3PadKb = snapped;
            updateInPlace();
          }
        })
    );
  }

  function updateInPlace() {
    slider.value = fig3PadKb;
    const s = sim.simulatePaddingWindow(fig3PadKb);
    valEl.textContent = `${s.padBytes.toLocaleString()} chars`;

    presets
      .selectAll("button")
      .data(chips)
      .join("button")
      .attr("class", (d) => `btn ${Math.abs(fig3PadKb - d[0]) < 0.05 ? "active" : ""}`)
      .attr("aria-pressed", (d) => (Math.abs(fig3PadKb - d[0]) < 0.05 ? "true" : "false"))
      .text((d) => d[1])
      .on("click", (_, d) => {
        fig3PadKb = d[0];
        updateInPlace();
      });

    if (s.fixedSeesPayload) {
      banner
        .classed("vb-warn", false)
        .html(
          `With <strong>${s.padBytes.toLocaleString()} filler letters</strong>, the SQL attack starts at character <strong>${s.triggerOffset.toLocaleString()}</strong>. That is still before Alderson's 4,096-character sidecar cutoff, so <strong>all four firewalls see the attack and block it (403)</strong>.`
        );
    } else {
      banner
        .classed("vb-warn", true)
        .html(
          `With <strong>${s.padBytes.toLocaleString()} filler letters</strong>, the SQL attack is pushed to character <strong>${s.triggerOffset.toLocaleString()}</strong>, past Alderson's 4,096-character sidecar cutoff. <strong>Alderson receives only harmless "aaaa..." and lets it through (200 OK).</strong> ModSecurity and Coraza buffer all ${s.totalBytes.toLocaleString()} characters to catch it, while FastSyntax skips straight past the filler and blocks it in under a millisecond.`
        );
    }

    const trigX = x(s.triggerOffset);
    const fillerW = Math.max(8, trigX - x(0));
    const cutCol = s.fixedSeesPayload ? "#475569" : "#ef4444";

    svg.select(".f3-cut-line").attr("stroke", cutCol);
    svg.select(".f3-cut-lbl").attr("fill", s.fixedSeesPayload ? "#94a3b8" : "#fca5a5");
    svg.select(".f3-filler-bar").attr("width", fillerW);
    svg
      .select(".f3-filler-lbl")
      .attr("x", x(0) + fillerW / 2)
      .attr("opacity", fillerW > 115 ? 1 : 0)
      .text(`Harmless filler ("aaaa..." × ${s.padBytes.toLocaleString()})`);

    const lensW = mob ? 48 : 66;
    const lensX = Math.max(x(0), Math.min(trigX - 18, W - padR - lensW));
    svg.select(".f3-fs-lens").attr("x", lensX).attr("width", lensW);

    const dragX = Math.min(W - padR - 22, trigX);
    svg.select(".f3-drag").attr("transform", `translate(${dragX}, 0)`);

    const lblClamp = mob ? 82 : 108;
    svg
      .select(".f3-trig-lbl")
      .attr("x", Math.max(lblClamp, Math.min(W - lblClamp, dragX + 11)))
      .text(`SQL attack (char ${s.triggerOffset.toLocaleString()})`);

    // Literal 2x2 grid showing what ALL FOUR firewalls actually receive
    if (!cardsEl.empty()) {
      const fullHtml = `{"pad":"<span style="color:#94a3b8">aaaa...(${s.padBytes.toLocaleString()} a's)...aaaa</span>","q":"1<mark class="hl-attack">' UNION SELECT 1,2,3--</mark>"}`;

      const aldHtml = s.fixedSeesPayload
        ? fullHtml
        : `{"pad":"<span style="color:#94a3b8">aaaa...(4,088 a's)...aaaaaaaaaa</span><br/><span class="pc-cutoff">✂ CUT OFF AT 4,096 CHARS (attack was never copied!)</span>`;

      const fsHtml =
        s.padBytes > 0
          ? `<span style="color:#94a3b8">[skipped ${Math.max(0, s.padBytes - 32).toLocaleString()} filler chars]</span> ...aaaa","q":"1<mark class="hl-attack">' UNION SELECT 1,2,3--</mark>"}`
          : `{"pad":"","q":"1<mark class="hl-attack">' UNION SELECT 1,2,3--</mark>"}`;

      cardsEl.html(`
        <div class="pad-card ${s.fixedSeesPayload ? "pc-catch" : "pc-miss"}">
          <div class="pc-head">
            <span class="pc-name">${inlineSymbolSvg("alderson", 46)} What Alderson receives</span>
            <span class="pc-status" style="color:${s.fixedSeesPayload ? "var(--good)" : "var(--bad)"}">${
              s.fixedSeesPayload ? "✓ BLOCKED (403)" : "✗ MISSED (200 OK)"
            }</span>
          </div>
          <div class="pc-sub">Envoy sidecar stops copying after 4,096 characters to cap hop cost.</div>
          <div class="pc-box">${aldHtml}</div>
        </div>
        <div class="pad-card pc-catch">
          <div class="pc-head">
            <span class="pc-name">${inlineSymbolSvg("modsec_pl1", 46)} What ModSecurity receives</span>
            <span class="pc-status" style="color:var(--good)">✓ BLOCKED (403)</span>
          </div>
          <div class="pc-sub">Buffers the entire body (up to 131,072 chars) and runs regexes across all filler.</div>
          <div class="pc-box">${fullHtml}</div>
        </div>
        <div class="pad-card pc-catch">
          <div class="pc-head">
            <span class="pc-name">${inlineSymbolSvg("coraza_pl1", 46)} What Coraza receives</span>
            <span class="pc-status" style="color:var(--good)">✓ BLOCKED (403)</span>
          </div>
          <div class="pc-sub">Buffers all ${s.totalBytes.toLocaleString()} chars inside WebAssembly (up to 131,072 chars · 421.1 MiB Envoy V8 RAM).</div>
          <div class="pc-box">${fullHtml}</div>
        </div>
        <div class="pad-card pc-catch">
          <div class="pc-head">
            <span class="pc-name">${inlineSymbolSvg("fastsyntax_v12", 46)} What FastSyntax receives</span>
            <span class="pc-status" style="color:var(--good)">✓ BLOCKED (403)</span>
          </div>
          <div class="pc-sub">Scans up to 131,072 chars in-process and locks onto the densest syntax region without copying filler.</div>
          <div class="pc-box">${fsHtml}</div>
        </div>
      `);
    }
  }

  slider.oninput = () => {
    fig3PadKb = Number(slider.value);
    updateInPlace();
  };
  updateInPlace();
}

// =============================================================================
// FIGURE 4 — Interactive Step-by-Step Pipeline Tracer (D3 Animated Flow)
// =============================================================================
let fig4Scen = "normal_checkout";
let fig4AnimatedOnce = false;

function renderFig4(animateOrb = true) {
  const ctrl = d3.select("#fig4-pipe-controls");
  const svgStage = d3.select("#fig4-pipe-svg");
  const traceEl = d3.select("#fig4-pipe-trace");
  if (ctrl.empty() || svgStage.empty()) return;

  const keys = Object.keys(sim.PIPELINE_SCENARIOS);
  ctrl
    .selectAll("button.scen-btn")
    .data(keys)
    .join("button")
    .attr("class", (k) => `btn scen-btn ${fig4Scen === k ? "active" : ""}`)
    .attr("aria-pressed", (k) => (fig4Scen === k ? "true" : "false"))
    .html((k) => {
      const sc = sim.PIPELINE_SCENARIOS[k];
      return `<span class="btn-dot" style="background:${sc.is_attack ? "#ef4444" : "#38bdf8"}"></span>${sc.title}`;
    })
    .on("click", (_, k) => {
      fig4Scen = k;
      renderFig4(true);
    });

  // Replay button for watching the packet animation again anytime
  ctrl
    .selectAll("button.replay-btn")
    .data(["replay"])
    .join("button")
    .attr("class", "btn replay-btn")
    .style("margin-left", "auto")
    .text("↻ Replay")
    .on("click", () => renderFig4(true));

  const sc = sim.PIPELINE_SCENARIOS[fig4Scen];
  const stateColor = (st) => {
    if (st === "early_allow") return "#10b981";
    if (st === "calmed") return "#38bdf8";
    if (st === "flagged") return "#f59e0b";
    if (st === "blocked") return "#ef4444";
    if (st === "passed") return "#64748b";
    return "#263042";
  };

  const mob = isMobile();
  svgStage.html("");

  if (!mob) {
    const W = 780,
      H = 216;
    const svg = svgStage
      .append("svg")
      .attr("viewBox", `0 0 ${W} ${H}`)
      .attr("role", "img")
      .attr("aria-label", "FastSyntax 5-stage pipeline request tracer");

    const xs = [14, 170, 326, 482, 638];
    const boxW = 128,
      boxH = 92,
      boxY = 64;

    // Connecting arrows between stages
    for (let i = 0; i < 4; i++) {
      const active = i < sc.stopStage;
      const col = active ? "#38bdf8" : "#263042";
      svg
        .append("line")
        .attr("x1", xs[i] + boxW + 2)
        .attr("x2", xs[i + 1] - 6)
        .attr("y1", boxY + boxH / 2)
        .attr("y2", boxY + boxH / 2)
        .attr("stroke", col)
        .attr("stroke-width", active ? 2.4 : 1.5);
      svg
        .append("polygon")
        .attr(
          "points",
          `${xs[i + 1] - 2},${boxY + boxH / 2} ${xs[i + 1] - 9},${boxY + boxH / 2 - 4.5} ${xs[i + 1] - 9},${boxY + boxH / 2 + 4.5}`
        )
        .attr("fill", col);
    }

    // 5 Stage Cards
    sim.PIPELINE_STAGES.forEach((st, idx) => {
      const step = sc.steps[idx];
      const col = stateColor(step.state);
      const dimmed = step.state === "skipped";
      const g = svg.append("g").attr("opacity", dimmed ? 0.34 : 1);

      g.append("rect")
        .attr("x", xs[idx])
        .attr("y", boxY)
        .attr("width", boxW)
        .attr("height", boxH)
        .attr("rx", 9)
        .attr(
          "fill",
          step.state === "blocked"
            ? "rgba(239,68,68,0.12)"
            : step.state === "early_allow"
            ? "rgba(16,185,129,0.12)"
            : "#151c28"
        )
        .attr("stroke", col)
        .attr("stroke-width", step.state === "skipped" ? 1 : 2);

      g.append("text")
        .attr("x", xs[idx] + 10)
        .attr("y", boxY + 18)
        .attr("fill", col === "#64748b" ? "#93a3b8" : col)
        .attr("font-size", 9.5)
        .attr("font-weight", 700)
        .attr("font-family", "monospace")
        .text(st.short.toUpperCase());

      if (idx === 3) {
        const fastHit = step.state === "early_allow";
        g.append("rect")
          .attr("x", xs[idx] + 8)
          .attr("y", boxY + 25)
          .attr("width", boxW - 16)
          .attr("height", 24)
          .attr("rx", 5)
          .attr("fill", fastHit ? "rgba(16,185,129,0.28)" : "#1c2434")
          .attr("stroke", fastHit ? "#10b981" : "#334155");
        g.append("text")
          .attr("x", xs[idx] + boxW / 2)
          .attr("y", boxY + 40)
          .attr("text-anchor", "middle")
          .attr("fill", fastHit ? "#6ee7b7" : "#94a3b8")
          .attr("font-size", 9.6)
          .attr("font-weight", 700)
          .text("Fast Gate (<1 µs)");

        g.append("rect")
          .attr("x", xs[idx] + 8)
          .attr("y", boxY + 55)
          .attr("width", boxW - 16)
          .attr("height", 28)
          .attr("rx", 5)
          .attr("fill", fastHit ? "#111620" : "#1c2434")
          .attr("stroke", fastHit ? "#263042" : col)
          .attr("opacity", fastHit ? 0.45 : 1);
        g.append("text")
          .attr("x", xs[idx] + boxW / 2)
          .attr("y", boxY + 72)
          .attr("text-anchor", "middle")
          .attr("fill", fastHit ? "#64748b" : "#e2e8f0")
          .attr("font-size", 9.5)
          .attr("font-weight", 700)
          .text("127 KB Neural Net");
      } else {
        g.append("text")
          .attr("x", xs[idx] + 10)
          .attr("y", boxY + 42)
          .attr("fill", "#e6edf7")
          .attr("font-size", 11.4)
          .attr("font-weight", 700)
          .text(st.name);
        g.append("text")
          .attr("x", xs[idx] + 10)
          .attr("y", boxY + 60)
          .attr("fill", "#93a3b8")
          .attr("font-size", 9.4)
          .text(st.sub);
        const badge =
          step.state === "passed"
            ? "OK →"
            : step.state === "flagged"
            ? "SUSPICIOUS"
            : step.state === "calmed"
            ? "PROSE OK ✓"
            : step.state === "blocked"
            ? "STOP → 403"
            : "SKIPPED";
        g.append("text")
          .attr("x", xs[idx] + 10)
          .attr("y", boxY + 80)
          .attr("fill", col)
          .attr("font-size", 9.5)
          .attr("font-weight", 700)
          .attr("font-family", "monospace")
          .text(badge);
      }
    });

    // Terminal exit / verdict badges for ALL 5 scenarios (clean non-overlapping arrows!)
    if (sc.earlyExit === "fast_gate") {
      // Arc terminates cleanly at LEFT edge of badge (x=660, y=24) with arrowhead
      svg
        .append("path")
        .attr("d", `M ${xs[3] + 64} ${boxY} Q ${xs[3] + 92} 24 ${xs[4] + 16} 24`)
        .attr("fill", "none")
        .attr("stroke", "#10b981")
        .attr("stroke-width", 2.4)
        .attr("stroke-dasharray", "5,3");
      svg
        .append("polygon")
        .attr("points", `${xs[4] + 22},24 ${xs[4] + 13},19.5 ${xs[4] + 13},28.5`)
        .attr("fill", "#10b981");
      svg
        .append("rect")
        .attr("x", xs[4] + 22)
        .attr("y", 12)
        .attr("width", 106)
        .attr("height", 24)
        .attr("rx", 6)
        .attr("fill", "rgba(16,185,129,0.2)")
        .attr("stroke", "#10b981");
      svg
        .append("text")
        .attr("x", xs[4] + 75)
        .attr("y", 28)
        .attr("text-anchor", "middle")
        .attr("fill", "#6ee7b7")
        .attr("font-size", 10)
        .attr("font-weight", 700)
        .attr("font-family", "monospace")
        .text("EXIT → 200 OK");
    } else {
      const stopI = sc.stopStage;
      const sx = xs[stopI] + boxW / 2;
      const isAtk = sc.is_attack;
      const col = isAtk ? "#ef4444" : "#10b981";
      const bg = isAtk ? "rgba(239,68,68,0.2)" : "rgba(16,185,129,0.2)";
      const fg = isAtk ? "#fca5a5" : "#6ee7b7";
      const txt = isAtk ? "STOPPED → 403" : "ALLOWED → 200";
      const pillX = Math.max(12, Math.min(W - 140, sx - 64));

      svg.append("line").attr("x1", sx).attr("x2", sx).attr("y1", boxY + boxH).attr("y2", boxY + boxH + 20).attr("stroke", col).attr("stroke-width", 2.4);
      svg.append("rect").attr("x", pillX).attr("y", boxY + boxH + 20).attr("width", 128).attr("height", 24).attr("rx", 6).attr("fill", bg).attr("stroke", col);
      svg.append("text").attr("x", pillX + 64).attr("y", boxY + boxH + 36).attr("text-anchor", "middle").attr("fill", fg).attr("font-size", 10).attr("font-weight", 700).attr("font-family", "monospace").text(txt);
    }

    // Animated D3 Packet Orb visiting each stage sequentially before taking the exit arc
    const orbCol = sc.is_attack ? "#ef4444" : "#10b981";
    const endX = sc.earlyExit === "fast_gate" ? xs[4] + 18 : xs[sc.stopStage] + boxW / 2;
    const endY = sc.earlyExit === "fast_gate" ? 24 : boxY - 12;

    const orb = svg
      .append("circle")
      .attr("cx", animateOrb && !REDUCED_MOTION() ? xs[0] + boxW / 2 : endX)
      .attr("cy", animateOrb && !REDUCED_MOTION() ? boxY - 12 : endY)
      .attr("r", 6.5)
      .attr("fill", orbCol)
      .attr("stroke", "#fff")
      .attr("stroke-width", 1.6);

    if (animateOrb && !REDUCED_MOTION() && sc.stopStage > 0) {
      let tr = orb.transition().duration(230).ease(d3.easeCubicOut);
      for (let i = 1; i <= sc.stopStage; i++) {
        tr = tr
          .attr("cx", xs[i] + boxW / 2)
          .attr("cy", boxY - 12)
          .transition()
          .duration(230)
          .ease(d3.easeCubicOut);
      }
      if (sc.earlyExit === "fast_gate") {
        tr.attr("cx", xs[4] + 18).attr("cy", 24);
      }
    }
  } else {
    // Mobile vertical stepper with downward arrows AND explicit status badges
    const W = 360,
      H = 382;
    const svg = svgStage
      .append("svg")
      .attr("viewBox", `0 0 ${W} ${H}`)
      .attr("role", "img")
      .attr("aria-label", "FastSyntax 5-stage pipeline request tracer");
    sim.PIPELINE_STAGES.forEach((st, idx) => {
      const y = 10 + idx * 74;
      const step = sc.steps[idx];
      const col = stateColor(step.state);
      const dimmed = step.state === "skipped";
      if (idx < 4) {
        const aCol = idx < sc.stopStage ? "#38bdf8" : "#263042";
        svg.append("line").attr("x1", W / 2).attr("x2", W / 2).attr("y1", y + 56).attr("y2", y + 70).attr("stroke", aCol).attr("stroke-width", 2);
        svg.append("polygon").attr("points", `${W / 2},${y + 73} ${W / 2 - 4.5},${y + 66} ${W / 2 + 4.5},${y + 66}`).attr("fill", aCol);
      }
      const g = svg.append("g").attr("opacity", dimmed ? 0.36 : 1);
      g.append("rect").attr("x", 10).attr("y", y).attr("width", W - 20).attr("height", 56).attr("rx", 8).attr("fill", "#151c28").attr("stroke", col).attr("stroke-width", 1.8);
      g.append("text").attr("x", 22).attr("y", y + 22).attr("fill", col === "#64748b" ? "#93a3b8" : col).attr("font-size", 10.5).attr("font-weight", 700).attr("font-family", "monospace").text(`${st.short.toUpperCase()} · ${st.name}`);
      const statusLbl =
        step.state === "early_allow"
          ? "FAST EXIT → 200"
          : step.state === "blocked"
          ? "STOP → 403"
          : step.state === "calmed"
          ? "ALLOW → 200"
          : step.state === "flagged"
          ? "SUSPICIOUS"
          : step.state === "passed"
          ? "OK ↓"
          : "SKIPPED";
      g.append("text").attr("x", W - 22).attr("y", y + 22).attr("text-anchor", "end").attr("fill", col).attr("font-size", 9.6).attr("font-weight", 700).attr("font-family", "monospace").text(statusLbl);
      g.append("text").attr("x", 22).attr("y", y + 41).attr("fill", "#cbd5e1").attr("font-size", 10).text(step.state === "early_allow" ? "Fast Gate (<1 µs): Neural Net skipped" : st.sub);
    });
  }

  const verdictCls = sc.is_attack ? "truth-attack" : "truth-normal";
  const stepsHtml = sc.steps
    .map((st, idx) => {
      const meta = sim.PIPELINE_STAGES[idx];
      return `<div class="trace-step ts-${st.state}">
        <div class="ts-head">${meta.short} · ${meta.name}</div>
        <div>${st.note}</div>
      </div>`;
    })
    .join("");

  traceEl.html(`
    <div class="trace-panel">
      <div class="trace-top">
        <span class="truth-pill ${verdictCls}">${sc.verdict}</span>
        <span style="font-family:var(--mono);font-size:0.78rem;color:var(--muted)">${sc.timing}</span>
      </div>
      <div class="wire-box" style="margin-bottom:10px">${sc.rawHtml}</div>
      <div class="trace-steps">${stepsHtml}</div>
    </div>
  `);
}

// =============================================================================
// FIGURE 5 — D3 Sorted Horizontal Dumbbell / Dot-and-Gap Breakdown Chart
// =============================================================================
let fig5View = "nemesida";
let fig5HighlightEngine = null;

function renderFig5() {
  const ctrl = d3.select("#fig5-breakdown-controls");
  const leg = d3.select("#fig5-legend");
  const stage = d3.select("#fig5-breakdown-svg");
  const rawEl = d3.select("#fig5-raw-table");
  if (ctrl.empty() || stage.empty()) return;

  const tabs = [
    ["suite_e", "Cold Blind Suite E (3,675)"],
    ["suite_d", "Cross-Dataset Suite D (5,360)"],
    ["nemesida", "Unseen Bypasses: Nemesida (339)"],
    ["wcp2026", "Industry Corpus: WCP-2026 (1,400)"],
    ["blazehttp", "Real Browser Traffic: BlazeHTTP (1,653)"],
    ["mutators", "Disguised Evasions: 10 Tricks (600)"],
    ["suite_a_core", "APIs, Docs & Base Attacks (1,000)"],
  ];
  ctrl
    .selectAll("button")
    .data(tabs)
    .join("button")
    .attr("class", (d) => `btn ${fig5View === d[0] ? "active" : ""}`)
    .attr("aria-pressed", (d) => (fig5View === d[0] ? "true" : "false"))
    .text((d) => d[1])
    .on("click", (_, d) => {
      fig5View = d[0];
      renderFig5();
    });

  // Interactive Legend Bar with clear Reset Filter cue
  leg.html(`
    <div class="legend-engines">
      ${sim.ENGINE_ORDER.map((ek) => {
        const st = sim.ENGINE_STYLE[ek];
        const cls =
          fig5HighlightEngine === ek
            ? "active"
            : fig5HighlightEngine && fig5HighlightEngine !== ek
            ? "dimmed"
            : "";
        return `<button type="button" class="legend-chip ${cls}" data-ek="${ek}" aria-pressed="${fig5HighlightEngine === ek}">${inlineSymbolSvg(ek, 46)}${st.short}</button>`;
      }).join("")}
      ${fig5HighlightEngine ? `<button type="button" class="legend-chip" data-reset="1" style="border-color:var(--accent);color:var(--accent)">× Show all 4</button>` : ""}
    </div>
    <div class="legend-ribbons">
      <span><i class="rib-swatch" style="background:#10b981"></i>FastSyntax ahead</span>
      <span><i class="rib-swatch" style="background:#f59e0b"></i>ModSecurity ahead</span>
    </div>
  `);
  leg.selectAll(".legend-chip").on("click", function () {
    if (this.dataset.reset) {
      fig5HighlightEngine = null;
    } else {
      const ek = this.dataset.ek;
      fig5HighlightEngine = fig5HighlightEngine === ek ? null : ek;
    }
    renderFig5();
  });

  const sections = sim.getBreakdownSections(DATA, fig5View);
  const mob = isMobile();
  const W = mob ? 380 : 780;
  const rowH = mob ? 54 : 34;
  const sumH = mob ? 58 : 38;
  const secHeadH = 44;
  const secGap = 24;
  // Clean non-colliding horizontal columns: labels end at 222, right-aligned n ends at 256, track starts at 268!
  const x0 = mob ? 14 : 268;
  const x1 = mob ? 366 : 668;

  let totalH = 10;
  sections.forEach((sec, si) => {
    if (si > 0) totalH += secGap;
    totalH += secHeadH;
    sec.rows.forEach((r) => {
      totalH += r.isSummary ? sumH : rowH;
    });
  });
  totalH += 14;

  stage.html("");
  const svg = stage
    .append("svg")
    .attr("viewBox", `0 0 ${W} ${totalH}`)
    .attr("role", "img")
    .attr("aria-label", "Category-by-category dumbbell comparison across all four firewalls");

  let curY = 10;
  const drawZOrder = ["alderson", "coraza_pl1", "modsec_pl1", "fastsyntax_v12"];

  sections.forEach((sec, si) => {
    if (si > 0) {
      svg
        .append("line")
        .attr("x1", 10)
        .attr("x2", W - 10)
        .attr("y1", curY + secGap / 2)
        .attr("y2", curY + secGap / 2)
        .attr("stroke", "#2b374b")
        .attr("stroke-width", 1.2);
      curY += secGap;
    }

    const x = d3.scaleLinear().domain([0, sec.domainMax]).range([x0, x1]).clamp(true);
    const ticks = sec.domainMax === 40 ? [0, 10, 20, 30, 40] : [0, 25, 50, 75, 100];

    svg
      .append("text")
      .attr("x", mob ? 14 : x0)
      .attr("y", curY + 14)
      .attr("fill", sec.isBenign ? "#7dd3fc" : "#93c5fd")
      .attr("font-size", mob ? 9.5 : 10.5)
      .attr("font-weight", 700)
      .attr("font-family", "monospace")
      .text(mob ? sec.mobileTitle || sec.title : sec.title);

    if (!mob) {
      svg
        .append("text")
        .attr("x", 256)
        .attr("y", curY + 30)
        .attr("text-anchor", "end")
        .attr("fill", "#64748b")
        .attr("font-size", 9.2)
        .attr("font-family", "monospace")
        .text("n");
    }

    const axisY = curY + 34;
    ticks.forEach((tk) => {
      svg
        .append("text")
        .attr("x", x(tk))
        .attr("y", axisY - 4)
        .attr("text-anchor", "middle")
        .attr("fill", tk === 0 && sec.isBenign ? "#10b981" : "#64748b")
        .attr("font-size", 9.8)
        .attr("font-family", "monospace")
        .text(`${tk}%`);
    });

    const secStartY = curY + secHeadH;
    const secBodyH = sec.rows.reduce((acc, r) => acc + (r.isSummary ? sumH : rowH), 0);

    ticks.forEach((tk) => {
      svg
        .append("line")
        .attr("x1", x(tk))
        .attr("x2", x(tk))
        .attr("y1", secStartY)
        .attr("y2", secStartY + secBodyH)
        .attr("stroke", tk === 0 && sec.isBenign ? "rgba(16,185,129,0.45)" : "#1e2738")
        .attr("stroke-width", tk === 0 && sec.isBenign ? 2 : 1)
        .attr("stroke-dasharray", tk === 0 && sec.isBenign ? null : "2,3");
    });

    curY = secStartY;

    sec.rows.forEach((r) => {
      const h = r.isSummary ? sumH : rowH;
      const g = svg.append("g").style("cursor", "pointer");

      const bg = g
        .append("rect")
        .attr("x", 4)
        .attr("y", curY)
        .attr("width", W - 8)
        .attr("height", h)
        .attr("rx", 4)
        .attr("fill", r.isSummary ? "rgba(56,189,248,0.06)" : "transparent");

      if (r.isSummary) {
        g.append("line")
          .attr("x1", 8)
          .attr("x2", W - 8)
          .attr("y1", curY)
          .attr("y2", curY)
          .attr("stroke", "#334155")
          .attr("stroke-width", 1.5);
      }

      const trackY = mob ? curY + 36 : curY + h / 2;

      if (mob) {
        g.append("text")
          .attr("x", 14)
          .attr("y", curY + 16)
          .attr("fill", r.isSummary ? "#ffffff" : "#e2e8f0")
          .attr("font-size", 10.8)
          .attr("font-weight", r.isSummary ? 700 : 600)
          .text(`${r.label} (n=${r.n})`);
      } else {
        g.append("text")
          .attr("x", 220)
          .attr("y", trackY + 4)
          .attr("text-anchor", "end")
          .attr("fill", r.isSummary ? "#ffffff" : "#dbe4ef")
          .attr("font-size", r.isSummary ? 11.4 : 11.2)
          .attr("font-weight", r.isSummary ? 700 : 500)
          .text(r.label);
        g.append("text")
          .attr("x", 256)
          .attr("y", trackY + 3.5)
          .attr("text-anchor", "end")
          .attr("fill", "#64748b")
          .attr("font-size", 9.5)
          .attr("font-family", "monospace")
          .text(`${r.n}`);
      }

      g.append("line")
        .attr("x1", x0)
        .attr("x2", x1)
        .attr("y1", trackY)
        .attr("y2", trackY)
        .attr("stroke", "#243044")
        .attr("stroke-width", 1.4);

      const fsPct = r.cells.fastsyntax_v12.pct;
      const msPct = r.cells.modsec_pl1.pct;
      if (Math.abs(fsPct - msPct) >= 0.4) {
        const ribCol = r.advantage > 0 ? "#10b981" : "#f59e0b";
        g.append("line")
          .attr("x1", x(Math.min(fsPct, msPct)))
          .attr("x2", x(Math.max(fsPct, msPct)))
          .attr("y1", trackY)
          .attr("y2", trackY)
          .attr("stroke", ribCol)
          .attr("stroke-width", 5.5)
          .attr("stroke-linecap", "round")
          .attr("opacity", fig5HighlightEngine ? 0.3 : 0.72);
      }

      const placed = [];
      drawZOrder.forEach((ek) => {
        const val = r.cells[ek].pct;
        const px = x(val);
        const nearby = placed.filter((p) => Math.abs(p.px - px) < 7.5);
        const offsets = [0, -4.5, 4.5, -8.5];
        const dy = offsets[nearby.length % offsets.length];
        placed.push({ ek, px, dy });

        const st = sim.ENGINE_STYLE[ek];
        const dim = fig5HighlightEngine && fig5HighlightEngine !== ek;
        g.append("path")
          .attr("d", symbolPath(st.shape, ek === "fastsyntax_v12" ? 74 : 58))
          .attr("transform", `translate(${px},${trackY + dy})`)
          .attr("fill", st.color)
          .attr("stroke", "#0c0f14")
          .attr("stroke-width", 1.3)
          .attr("opacity", dim ? 0.2 : 1);
      });

      let deltaTxt = "Tie";
      let deltaBg = "rgba(100,116,139,0.18)";
      let deltaFg = "#94a3b8";
      if (Math.abs(r.advantage) >= 0.4) {
        const sign = r.rawDelta > 0 ? "+" : "";
        deltaTxt = r.isBenign ? `${sign}${r.rawDelta.toFixed(1)} FP` : `${sign}${r.rawDelta.toFixed(1)} pts`;
        if (r.advantage > 0) {
          deltaBg = "rgba(16,185,129,0.16)";
          deltaFg = "#34d399";
        } else {
          deltaBg = "rgba(245,158,11,0.15)";
          deltaFg = "#fbbf24";
        }
      }

      if (mob) {
        g.append("text")
          .attr("x", W - 14)
          .attr("y", curY + 16)
          .attr("text-anchor", "end")
          .attr("fill", deltaFg)
          .attr("font-size", 10)
          .attr("font-weight", 700)
          .attr("font-family", "monospace")
          .text(deltaTxt);
      } else {
        g.append("rect")
          .attr("x", 682)
          .attr("y", trackY - 10)
          .attr("width", 86)
          .attr("height", 20)
          .attr("rx", 5)
          .attr("fill", deltaBg);
        g.append("text")
          .attr("x", 725)
          .attr("y", trackY + 3.5)
          .attr("text-anchor", "middle")
          .attr("fill", deltaFg)
          .attr("font-size", 10)
          .attr("font-weight", 700)
          .attr("font-family", "monospace")
          .text(deltaTxt);
      }

      g.on("mouseenter", (evt) => {
        bg.attr("fill", "rgba(56,189,248,0.09)");
        const ranked = [...sim.ENGINE_ORDER].sort((a, b) =>
          r.isBenign ? r.cells[a].pct - r.cells[b].pct : r.cells[b].pct - r.cells[a].pct
        );
        const rowsHtml = ranked
          .map((ek) => {
            const c = r.cells[ek];
            const st = sim.ENGINE_STYLE[ek];
            return `<div class="tt-row"><span style="color:${st.color}">${st.short}</span><strong>${c.blocked}/${c.total} (${c.pct}%)</strong></div>`;
          })
          .join("");
        showTip(
          evt,
          `<div class="tt-title">${r.label} (n=${r.n})</div>${rowsHtml}<div class="tt-sub">${
            r.isBenign ? "Normal traffic: lower % is better (fewer false alarms)." : "Attack category: higher % is better (more attacks caught)."
          }</div>`
        );
      })
        .on("mousemove", moveTip)
        .on("mouseleave", () => {
          bg.attr("fill", r.isSummary ? "rgba(56,189,248,0.06)" : "transparent");
          hideTip();
        });

      curY += h;
    });
  });

  if (!rawEl.empty()) {
    const allRows = sections.flatMap((s) => s.rows);
    const bodyHtml = allRows
      .map((r) => {
        const trCls = r.isSummary ? ' class="summary-row"' : "";
        const tds = sim.ENGINE_ORDER.map((ek) => {
          const c = r.cells[ek];
          const cls = r.isBenign
            ? c.pct <= 1.5
              ? "cell-good"
              : c.pct <= 10
              ? "cell-warn"
              : "cell-bad"
            : c.pct >= 80
            ? "cell-good"
            : c.pct >= 55
            ? "cell-warn"
            : "cell-bad";
          return `<td class="num ${cls}">${c.blocked}/${c.total} (${c.pct}%)</td>`;
        }).join("");
        return `<tr${trCls}><td>${r.isSummary ? `<strong>${r.label}</strong>` : `${r.label} <span style="color:#64748b;font-family:var(--mono);font-size:0.74rem">(${r.rawKey})</span>`}</td>${tds}</tr>`;
      })
      .join("");

    rawEl.html(`<div class="table-wrap"><table>
      <thead><tr>
        <th>Category</th>
        <th class="num">FastSyntax v12</th>
        <th class="num">ModSecurity PL1</th>
        <th class="num">Coraza PL1</th>
        <th class="num">Alderson v1</th>
      </tr></thead>
      <tbody>${bodyHtml}</tbody>
    </table></div>`);
  }
}

// =============================================================================
// FIGURE 6 — Speed & Memory at Human Scale (Dual D3 Panels)
// =============================================================================
let fig6Prof = "clean_post_1kb";
let fig6RamPhase = "loaded";

function renderFig6Latency() {
  const ctrl = d3.select("#fig6-perf-controls");
  const stage = d3.select("#fig6-lat-svg");
  if (ctrl.empty() || stage.empty()) return;

  const profs = [
    ["clean_post_1kb", "Everyday 1 KB JSON POST"],
    ["clean_pregate_triggered", "Neural-Path Prose POST"],
    ["clean_get", "Small Page Fetch (GET)"],
    ["attack_post", "Active Attack Blocking"],
  ];
  ctrl
    .selectAll("button")
    .data(profs)
    .join("button")
    .attr("class", (d) => `btn ${fig6Prof === d[0] ? "active" : ""}`)
    .attr("aria-pressed", (d) => (fig6Prof === d[0] ? "true" : "false"))
    .text((d) => d[1])
    .on("click", (_, d) => {
      fig6Prof = d[0];
      renderFig6Latency();
    });

  const rows = sim.getLatencyAndRam(DATA, fig6Prof);
  const maxP99 = Math.max(...rows.map((r) => r.p99), 5);
  const mob = isMobile();
  const W = mob ? 380 : 780;
  const rowH = mob ? 64 : 48;
  const H = 26 + rows.length * rowH + 26;
  const x0 = mob ? 12 : 168;
  const x1 = mob ? 262 : 548;

  let svg = stage.select("svg.fig6-lat");
  if (svg.empty() || Number(svg.attr("data-w")) !== W) {
    stage.html("");
    svg = stage
      .append("svg")
      .attr("class", "fig6-lat")
      .attr("data-w", W)
      .attr("viewBox", `0 0 ${W} ${H}`)
      .attr("role", "img")
      .attr("aria-label", "Request wait time and throughput across all four firewalls");
    svg.append("g").attr("class", "lat-axis");
    svg.append("g").attr("class", "lat-rows");
  }

  const x = d3.scaleLinear().domain([0, maxP99 * 1.06]).range([x0, x1]);
  const axisG = svg.select(".lat-axis").attr("transform", `translate(0, ${H - 24})`);
  axisG
    .transition(T(380))
    .call(d3.axisBottom(x).ticks(mob ? 4 : 6).tickFormat((d) => `${d} ms`));
  axisG.selectAll("path, line").attr("stroke", "#334155");
  axisG.selectAll("text").attr("fill", "#93a3b8").attr("font-size", 10).attr("font-family", "monospace");

  const rSel = svg
    .select(".lat-rows")
    .selectAll("g.lat-row")
    .data(rows, (d) => d.key)
    .join((enter) => {
      const g = enter.append("g").attr("class", "lat-row");
      g.append("text").attr("class", "lr-name").attr("font-weight", 700).attr("fill", "#e6edf7");
      g.append("text").attr("class", "lr-rps").attr("fill", "#93a3b8").attr("font-family", "monospace");
      g.append("rect").attr("class", "lr-track").attr("fill", "#151c29").attr("rx", 4);
      g.append("line").attr("class", "lr-whisker").attr("stroke-width", 2).attr("stroke-dasharray", "3,2");
      g.append("circle").attr("class", "lr-p99dot").attr("r", 3.8);
      g.append("rect").attr("class", "lr-p50").attr("rx", 4);
      g.append("text").attr("class", "lr-ms").attr("fill", "#cbd5e1").attr("font-family", "monospace");
      g.append("rect").attr("class", "lr-pill-bg").attr("rx", 5);
      g.append("text").attr("class", "lr-pill-tx").attr("text-anchor", "middle").attr("font-weight", 700).attr("font-family", "monospace");
      return g;
    });

  rSel.each(function (d, idx) {
    const g = d3.select(this);
    const y = 16 + idx * rowH;
    const barY = mob ? y + 28 : y + 10;
    const barH = 18;
    const w50 = Math.max(4, x(d.p50) - x0);
    const x99 = x(d.p99);

    g.select(".lr-name")
      .attr("x", 12)
      .attr("y", mob ? y + 16 : y + 19)
      .attr("font-size", mob ? 11.2 : 12)
      .attr("fill", d.color)
      .text(d.short);

    g.select(".lr-rps")
      .attr("x", mob ? 132 : 12)
      .attr("y", mob ? y + 16 : y + 34)
      .attr("font-size", mob ? 9.5 : 10)
      .text(`${Math.round(d.rps).toLocaleString()} req/s`);

    g.select(".lr-track")
      .attr("x", x0)
      .attr("y", barY)
      .attr("width", x1 - x0)
      .attr("height", barH);

    g.select(".lr-whisker")
      .transition(T(420))
      .attr("x1", x0 + w50)
      .attr("x2", x99)
      .attr("y1", barY + barH / 2)
      .attr("y2", barY + barH / 2)
      .attr("stroke", d.color);

    g.select(".lr-p99dot")
      .transition(T(420))
      .attr("cx", x99)
      .attr("cy", barY + barH / 2)
      .attr("fill", "#0c0f14")
      .attr("stroke", d.color)
      .attr("stroke-width", 2);

    g.select(".lr-p50")
      .transition(T(420))
      .attr("x", x0)
      .attr("y", barY)
      .attr("width", w50)
      .attr("height", barH)
      .attr("fill", d.color);

    g.select(".lr-ms")
      .attr("x", mob ? 270 : 558)
      .attr("y", barY + 13)
      .attr("font-size", mob ? 9.5 : 10.5)
      .text(mob ? `${d.p50.toFixed(1)} / ${d.p99.toFixed(1)} ms` : `${fmt2(d.p50)} / ${d.p99.toFixed(1)} ms`);

    const isFast = d.key === "fastsyntax_v12";
    const px = mob ? W - 82 : 684;
    const py = mob ? y + 4 : barY - 1;
    g.select(".lr-pill-bg")
      .attr("x", px)
      .attr("y", py)
      .attr("width", mob ? 72 : 84)
      .attr("height", 20)
      .attr("fill", isFast ? "rgba(16,185,129,0.2)" : "rgba(148,163,184,0.14)");
    g.select(".lr-pill-tx")
      .attr("x", px + (mob ? 36 : 42))
      .attr("y", py + 13.5)
      .attr("font-size", 9.6)
      .attr("fill", isFast ? "#34d399" : "#cbd5e1")
      .text(d.speedTag);

    g.on("mouseenter", (evt) =>
      showTip(
        evt,
        `<div class="tt-title" style="color:${d.color}">${d.short}</div>
         <div class="tt-row"><span>Typical (p50):</span><strong>${d.p50.toFixed(3)} ms</strong></div>
         <div class="tt-row"><span>95th pct (p95):</span><strong>${d.p95.toFixed(3)} ms</strong></div>
         <div class="tt-row"><span>Slowest 1% (p99):</span><strong>${d.p99.toFixed(3)} ms</strong></div>
         <div class="tt-row"><span>Throughput (4w):</span><strong>${Math.round(d.rps).toLocaleString()} req/s</strong></div>`
      )
    )
      .on("mousemove", moveTip)
      .on("mouseleave", hideTip);
  });
}

function renderFig6Ram() {
  const tog = d3.select("#fig6-ram-toggle");
  const stage = d3.select("#fig6-ram-svg");
  if (tog.empty() || stage.empty()) return;

  tog
    .selectAll("button")
    .data([
      ["loaded", "Under Traffic"],
      ["idle", "Idle"],
    ])
    .join("button")
    .attr("class", (d) => `btn ${fig6RamPhase === d[0] ? "active" : ""}`)
    .attr("aria-pressed", (d) => (fig6RamPhase === d[0] ? "true" : "false"))
    .text((d) => d[1])
    .on("click", (_, d) => {
      fig6RamPhase = d[0];
      renderFig6Ram();
    });

  const rows = sim.getLatencyAndRam(DATA, "clean_post_1kb");
  const order = ["fastsyntax_v12", "modsec_pl1", "coraza_pl1", "alderson"];
  const items = order.map((k) => rows.find((r) => r.key === k));
  const fsVal = fig6RamPhase === "loaded" ? items[0].loadedRam : items[0].idleRam;

  const mob = isMobile();
  const W = mob ? 380 : 780;
  const H = mob ? 404 : 272;
  const sideScale = d3.scaleSqrt().domain([0, 440]).range([0, mob ? 152 : 176]);

  let svg = stage.select("svg.fig6-ram");
  if (svg.empty() || Number(svg.attr("data-w")) !== W) {
    stage.html("");
    svg = stage
      .append("svg")
      .attr("class", "fig6-ram")
      .attr("data-w", W)
      .attr("viewBox", `0 0 ${W} ${H}`)
      .attr("role", "img")
      .attr("aria-label", "True 2D area-proportional container memory comparison");
    svg.append("g").attr("class", "ram-floors");
    svg.append("g").attr("class", "ram-squares");
  }

  const floors = svg.select(".ram-floors");
  floors.html("");
  if (mob) {
    [146, 376].forEach((fy) =>
      floors.append("line").attr("x1", 12).attr("x2", W - 12).attr("y1", fy).attr("y2", fy).attr("stroke", "#263042")
    );
  } else {
    floors.append("line").attr("x1", 14).attr("x2", W - 14).attr("y1", 244).attr("y2", 244).attr("stroke", "#263042");
  }

  const posMap = mob
    ? {
        fastsyntax_v12: { cx: 95, yBase: 146 },
        modsec_pl1: { cx: 275, yBase: 146 },
        coraza_pl1: { cx: 96, yBase: 376 },
        alderson: { cx: 282, yBase: 376 },
      }
    : {
        fastsyntax_v12: { cx: 78, yBase: 244 },
        modsec_pl1: { cx: 214, yBase: 244 },
        coraza_pl1: { cx: 400, yBase: 244 },
        alderson: { cx: 622, yBase: 244 },
      };

  const fsSide = sideScale(fsVal);

  const sq = svg
    .select(".ram-squares")
    .selectAll("g.ram-item")
    .data(items, (d) => d.key)
    .join((enter) => {
      const g = enter.append("g").attr("class", "ram-item").style("cursor", "pointer");
      g.append("rect").attr("class", "r-main").attr("rx", 4);
      g.append("rect").attr("class", "r-split").attr("rx", 3);
      g.append("rect").attr("class", "r-ghost").attr("rx", 3).attr("fill", "none").attr("stroke", "#10b981").attr("stroke-dasharray", "3,2").attr("stroke-width", 1.5);
      g.append("text").attr("class", "r-ghost-l1").attr("fill", "#6ee7b7").attr("font-family", "monospace").attr("font-size", 8.8);
      g.append("text").attr("class", "r-ghost-l2").attr("fill", "#6ee7b7").attr("font-family", "monospace").attr("font-size", 8.6);
      g.append("line").attr("class", "r-leader").attr("stroke", "#475569").attr("stroke-dasharray", "2,2");
      g.append("text").attr("class", "r-title").attr("text-anchor", "middle").attr("font-weight", 700);
      g.append("text").attr("class", "r-val").attr("text-anchor", "middle").attr("fill", "#e6edf7").attr("font-family", "monospace").attr("font-weight", 700);
      g.append("text").attr("class", "r-sub").attr("text-anchor", "middle").attr("fill", "#93a3b8").attr("font-family", "monospace");
      return g;
    });

  sq.each(function (d) {
    const g = d3.select(this);
    const val = fig6RamPhase === "loaded" ? d.loadedRam : d.idleRam;
    const proxyVal = fig6RamPhase === "loaded" ? d.loadedProxyRam : d.idleProxyRam;
    const sidecarVal = fig6RamPhase === "loaded" ? d.loadedSidecarRam : d.idleSidecarRam;
    const side = sideScale(val);
    const { cx, yBase } = posMap[d.key];
    const xLeft = cx - side / 2;
    const yTop = yBase - side;
    const mult = d.key === "fastsyntax_v12" ? "1× baseline" : `${(val / fsVal).toFixed(val / fsVal >= 10 ? 0 : 1)}× RAM`;

    g.select(".r-main")
      .transition(T(440))
      .attr("x", xLeft)
      .attr("y", yTop)
      .attr("width", side)
      .attr("height", side)
      .attr("fill", d.color)
      .attr("fill-opacity", 0.22)
      .attr("stroke", d.color)
      .attr("stroke-width", 2);

    if (d.key === "alderson") {
      const splitH = side * (proxyVal / Math.max(0.1, val));
      g.select(".r-split")
        .transition(T(440))
        .attr("x", xLeft + 1)
        .attr("y", yTop + 1)
        .attr("width", Math.max(0, side - 2))
        .attr("height", Math.max(4, splitH))
        .attr("fill", "#38bdf8")
        .attr("fill-opacity", 0.32)
        .attr("opacity", 1);
    } else {
      g.select(".r-split").attr("opacity", 0);
    }

    if (d.key === "coraza_pl1") {
      g.select(".r-ghost")
        .transition(T(440))
        .attr("x", xLeft + 6)
        .attr("y", yBase - fsSide - 6)
        .attr("width", fsSide)
        .attr("height", fsSide)
        .attr("opacity", 1);
      g.select(".r-ghost-l1")
        .transition(T(440))
        .attr("x", xLeft + fsSide + 11)
        .attr("y", mob ? yBase - 11 : yBase - 20)
        .attr("opacity", 1)
        .text(mob ? `← ${fsVal} MiB` : "← FastSyntax");
      g.select(".r-ghost-l2")
        .transition(T(440))
        .attr("x", xLeft + fsSide + 11)
        .attr("y", yBase - 9)
        .attr("opacity", mob ? 0 : 1)
        .text(`(${fsVal} MiB)`);
    } else {
      g.select(".r-ghost").attr("opacity", 0);
      g.select(".r-ghost-l1").attr("opacity", 0);
      g.select(".r-ghost-l2").attr("opacity", 0);
    }

    const inside = side >= 110;
    const lblY = inside ? yTop + side * 0.44 : yTop - 52;

    // Leader starts cleanly BELOW r-sub (lblY + 34) so it never strikes through text!
    g.select(".r-leader")
      .transition(T(440))
      .attr("x1", cx)
      .attr("x2", cx)
      .attr("y1", inside ? yTop : lblY + 34)
      .attr("y2", inside ? yTop : yTop - 4)
      .attr("opacity", inside ? 0 : 1);

    g.select(".r-title")
      .transition(T(440))
      .attr("x", cx)
      .attr("y", lblY)
      .attr("fill", d.color)
      .attr("font-size", mob ? 10.5 : 12)
      .text(d.short);

    g.select(".r-val")
      .transition(T(440))
      .attr("x", cx)
      .attr("y", lblY + 15)
      .attr("font-size", mob ? 10.5 : 12)
      .text(`${val.toFixed(1)} MiB`);

    g.select(".r-sub")
      .transition(T(440))
      .attr("x", cx)
      .attr("y", lblY + 28)
      .attr("font-size", mob ? 8.8 : 9.6)
      .text(d.key === "alderson" ? `${mult} (${sidecarVal.toFixed(0)} MiB ONNX)` : mult);

    g.on("mouseenter", (evt) =>
      showTip(
        evt,
        `<div class="tt-title" style="color:${d.color}">${d.short}</div>
         <div class="tt-row"><span>${fig6RamPhase === "loaded" ? "Loaded (4w)" : "Idle (4w)"}:</span><strong>${val.toFixed(1)} MiB</strong></div>
         <div class="tt-row"><span>Proxy RSS:</span><strong>${proxyVal.toFixed(1)} MiB</strong></div>
         ${sidecarVal > 0 ? `<div class="tt-row"><span>ONNX Sidecar RSS:</span><strong>${sidecarVal.toFixed(1)} MiB</strong></div>` : ""}
         <div class="tt-sub">Square area is strictly proportional to container memory (${mult}).</div>`
      )
    )
      .on("mousemove", moveTip)
      .on("mouseleave", hideTip);
  });
}

// =============================================================================
// FIGURE 7: Zero-Retrain Anti-Distraction Benchmark & One-Shot Holdout Suite F
// =============================================================================
let fig7View = "approaches"; // "approaches" | "holdout_f"
let fig7Metric = "decoyRecall"; // "decoyRecall" | "suiteEPad2k" | "stress16kbMs" | "suitesAcFpr"

const FIG7_METRICS = {
  decoyRecall: {
    label: "Decoy Attacks Caught (600)",
    unit: "%",
    higherIsBetter: true,
    domainMax: 100,
    subtitle: "600 decoy payloads (bare unpadded baseline = 100%). Higher is better.",
    mobileSubtitle: "600 decoy payloads (bare = 100%). Higher is better.",
    fmt: (v) => `${v.toFixed(1)}%`,
  },
  suiteEPad2k: {
    label: "Suite E 2 KB Pad (100)",
    unit: "%",
    higherIsBetter: true,
    domainMax: 100,
    subtitle: "Suite E 2 KB intra-field padding subgroup. Higher is better.",
    mobileSubtitle: "Suite E 2 KB intra-field pad. Higher is better.",
    fmt: (v) => `${v.toFixed(1)}%`,
  },
  stress16kbMs: {
    label: "16 KB Repetitive Latency",
    unit: " ms",
    higherIsBetter: false,
    domainMax: 18,
    subtitle: "Single-thread median latency on 16 KB decoy storms. Lower is better.",
    mobileSubtitle: "16 KB repetitive decoy p50. Lower is better.",
    fmt: (v) => (v < 1 ? `${Math.round(v * 1000)} µs` : `${v.toFixed(2)} ms`),
  },
  suitesAcFpr: {
    label: "Suites A-C False Alarms",
    unit: "%",
    higherIsBetter: false,
    domainMax: 12,
    subtitle: "Stateless FPR on 1,503 benign requests (Suites A-C). Lower is better.",
    mobileSubtitle: "Suites A-C benign FPR (1,503). Lower is better.",
    fmt: (v) => `${v.toFixed(1)}%`,
  },
};

function renderFig7() {
  const vt = d3.select("#fig7-view-toggle");
  const ctrl = d3.select("#fig7-decoy-controls");
  const kpiEl = d3.select("#fig7-decoy-kpis");
  const stage = d3.select("#fig7-decoy-stage");
  if (vt.empty() || stage.empty()) return;

  vt.selectAll("button")
    .data([
      ["approaches", "4-Approach Comparison"],
      ["holdout_f", "One-Shot Holdout Suite F (1,200)"],
    ])
    .join("button")
    .attr("class", (d) => `btn ${fig7View === d[0] ? "active" : ""}`)
    .attr("aria-pressed", (d) => (fig7View === d[0] ? "true" : "false"))
    .text((d) => d[1])
    .on("click", (_, d) => {
      fig7View = d[0];
      renderFig7();
    });

  if (fig7View === "approaches") {
    ctrl.style("display", "flex");
    ctrl
      .selectAll("button")
      .data(Object.keys(FIG7_METRICS))
      .join("button")
      .attr("class", (k) => `btn ${fig7Metric === k ? "active" : ""}`)
      .attr("aria-pressed", (k) => (fig7Metric === k ? "true" : "false"))
      .text((k) => FIG7_METRICS[k].label)
      .on("click", (_, k) => {
        fig7Metric = k;
        renderFig7();
      });

    kpiEl.html(`
      <div class="metric-tile">
        <div class="mt-lbl">Decoy Attack Recall</div>
        <div class="mt-val good">77.2% → 97.3%</div>
        <div class="mt-sub">584/600 caught (+20.1 pp)</div>
      </div>
      <div class="metric-tile">
        <div class="mt-lbl">Suite E 2 KB Pad</div>
        <div class="mt-val good">61.0% → 85.0%</div>
        <div class="mt-sub">Suite E BalAcc 92.59% → 93.50%</div>
      </div>
      <div class="metric-tile">
        <div class="mt-lbl">16 KB Repetitive p50</div>
        <div class="mt-val accent">16.2 ms → 314 µs</div>
        <div class="mt-sub">51× faster (9.5× on 4 KB benign)</div>
      </div>
      <div class="metric-tile">
        <div class="mt-lbl">Added Model Bytes</div>
        <div class="mt-val good">0 Bytes</div>
        <div class="mt-sub">Frozen 114,254 B (111.58 KB) bundle</div>
      </div>
    `);

    const meta = FIG7_METRICS[fig7Metric];
    const rows = sim.getDecoyComparisonRows(fig7Metric);
    const mob = isMobile();
    const W = mob ? 420 : 800;
    const padL = mob ? 148 : 300;
    const padR = mob ? 82 : 114;
    const padT = 36;
    const rowH = mob ? 38 : 40;
    const H = padT + rows.length * rowH + 26;

    const x = d3.scaleLinear().domain([0, meta.domainMax]).range([padL, W - padR]);

    stage.html("");
    const svg = stage
      .append("svg")
      .attr("viewBox", `0 0 ${W} ${H}`)
      .attr("role", "img")
      .attr("aria-label", `Four-approach anti-distraction comparison on ${meta.label}`);

    svg
      .append("text")
      .attr("x", mob ? 4 : padL)
      .attr("y", 16)
      .attr("fill", "#93a3b8")
      .attr("font-family", "monospace")
      .attr("font-size", mob ? 8.6 : 10)
      .text(mob ? meta.mobileSubtitle : meta.subtitle);

    const ticks = x.ticks(mob ? 4 : 5);
    ticks.forEach((tv) => {
      svg
        .append("line")
        .attr("x1", x(tv))
        .attr("x2", x(tv))
        .attr("y1", padT - 4)
        .attr("y2", H - 22)
        .attr("stroke", "#202a3b")
        .attr("stroke-dasharray", "3,3");
      svg
        .append("text")
        .attr("x", x(tv))
        .attr("y", H - 6)
        .attr("text-anchor", "middle")
        .attr("fill", "#64748b")
        .attr("font-family", "monospace")
        .attr("font-size", 9.5)
        .text(`${tv}${meta.unit}`);
    });

    const validVals = rows.filter((r) => r.value !== null && r.value !== undefined).map((r) => r.value);
    const bestVal = meta.higherIsBetter ? Math.max(...validVals) : Math.min(...validVals);

    rows.forEach((d, i) => {
      const cy = padT + i * rowH + rowH / 2;
      const isShipped = d.key === "winner_local_tcn";
      const isBestOnMetric = d.value !== null && d.value !== undefined && d.value === bestVal;
      const isFprTradeoff = fig7Metric === "suitesAcFpr" && isShipped;
      const barCol = isFprTradeoff ? "#f59e0b" : isBestOnMetric && fig7Metric === "suitesAcFpr" ? "#10b981" : d.color;
      const lblCol = isFprTradeoff ? "#fbbf24" : isBestOnMetric ? "#34d399" : "#e2e8f0";
      const g = svg.append("g").style("cursor", "pointer");

      if (isBestOnMetric) {
        g.append("rect")
          .attr("x", 2)
          .attr("y", padT + i * rowH + 2)
          .attr("width", W - 4)
          .attr("height", rowH - 4)
          .attr("rx", 6)
          .attr("fill", "rgba(16,185,129,0.08)")
          .attr("stroke", "rgba(16,185,129,0.32)");
      } else if (isFprTradeoff) {
        g.append("rect")
          .attr("x", 2)
          .attr("y", padT + i * rowH + 2)
          .attr("width", W - 4)
          .attr("height", rowH - 4)
          .attr("rx", 6)
          .attr("fill", "rgba(245,158,11,0.07)")
          .attr("stroke", "rgba(245,158,11,0.35)");
      }

      g.append("text")
        .attr("x", padL - 10)
        .attr("y", cy + 4)
        .attr("text-anchor", "end")
        .attr("fill", isBestOnMetric ? "#ecfdf5" : isShipped ? "#fef3c7" : "#cbd5e1")
        .attr("font-size", mob ? 9.5 : 11.4)
        .attr("font-weight", isBestOnMetric || isShipped ? 700 : 500)
        .text(mob ? d.mobileShort : d.short);

      g.append("rect")
        .attr("x", padL)
        .attr("y", cy - 9)
        .attr("width", W - padL - padR)
        .attr("height", 18)
        .attr("rx", 4)
        .attr("fill", "#101622");

      if (d.value === null || d.value === undefined) {
        g.append("text")
          .attr("x", padL + 8)
          .attr("y", cy + 4)
          .attr("fill", "#94a3b8")
          .attr("font-family", "monospace")
          .attr("font-size", mob ? 8.2 : 9.4)
          .text(mob ? "Dropped early (57.7%)" : "Dropped in decoy screening (57.7% decoy recall)");
      } else {
        const bw = Math.max(4, x(Math.min(meta.domainMax, d.value)) - padL);
        g.append("rect")
          .attr("x", padL)
          .attr("y", cy - 9)
          .attr("width", bw)
          .attr("height", 18)
          .attr("rx", 4)
          .attr("fill", barCol)
          .attr("fill-opacity", isBestOnMetric || isShipped ? 0.92 : 0.72);

        const suffix = isFprTradeoff && !mob ? " (+0.8 pp)" : d.extraBytes > 0 && !mob ? " (+2 KB)" : "";
        g.append("text")
          .attr("x", W - padR + 8)
          .attr("y", cy + 4)
          .attr("fill", lblCol)
          .attr("font-family", "monospace")
          .attr("font-size", mob ? 9.5 : 10.6)
          .attr("font-weight", 700)
          .text(`${meta.fmt(d.value)}${suffix}`);
      }

      g.on("mouseenter", (evt) =>
        showTip(
          evt,
          `<div class="tt-title" style="color:${barCol}">${d.short}</div>
           <div class="tt-row"><span>DecoyBench Recall:</span><strong>${d.decoyRecall.toFixed(1)}%</strong></div>
           <div class="tt-row"><span>Suite E 2 KB Pad:</span><strong>${d.suiteEPad2k !== null ? `${d.suiteEPad2k.toFixed(1)}%` : "Dropped early"}</strong></div>
           <div class="tt-row"><span>Suite E BalAcc:</span><strong>${d.suiteEBalAcc !== null ? `${d.suiteEBalAcc.toFixed(2)}%` : "Dropped early"}</strong></div>
           <div class="tt-row"><span>Suites A-C FPR:</span><strong>${d.suitesAcFpr !== null ? `${d.suitesAcFpr.toFixed(1)}%` : "Dropped early"}</strong></div>
           <div class="tt-row"><span>4 KB Benign / 16 KB Rep p50:</span><strong>${d.benign4kbMs !== null ? `${d.benign4kbMs.toFixed(2)} ms / ${d.stress16kbMs < 1 ? `${Math.round(d.stress16kbMs * 1000)} µs` : `${d.stress16kbMs.toFixed(2)} ms`}` : "Dropped early"}</strong></div>
           <div class="tt-row"><span>Extra model bytes:</span><strong>${d.tag}</strong></div>
           <div class="tt-sub">${d.note}</div>`
        )
      )
        .on("mousemove", moveTip)
        .on("mouseleave", hideTip);
    });
  } else {
    ctrl.style("display", "none");
    const hf = sim.HOLDOUT_F_RESULTS;
    kpiEl.html(`
      <div class="metric-tile">
        <div class="mt-lbl">One-Shot Attack Catch</div>
        <div class="mt-val good">${hf.attackRecallPct.toFixed(1)}%</div>
        <div class="mt-sub">${hf.attackBlocked}/${hf.attackTotal} (${hf.postCapAttackBlocked}/${hf.attackTotal} after cap)</div>
      </div>
      <div class="metric-tile">
        <div class="mt-lbl">4 KB Markdown / JSON FP</div>
        <div class="mt-val good">5.0% / 5.0%</div>
        <div class="mt-sub">5/100 each on long docs</div>
      </div>
      <div class="metric-tile">
        <div class="mt-lbl">4 KB Non-Rep Regex Fix</div>
        <div class="mt-val accent">93.5× Faster</div>
        <div class="mt-sub">7,855 µs → 47 to 84 µs (UTF-8 flat)</div>
      </div>
      <div class="metric-tile">
        <div class="mt-lbl">4×4 KB JSON Flood Cap</div>
        <div class="mt-val accent">18.3 → 10.5 ms</div>
        <div class="mt-sub">2,048-tok per-request ceiling</div>
      </div>
    `);

    const mob = isMobile();
    const W = mob ? 420 : 800;
    const padL = mob ? 156 : 268;
    const padR = mob ? 66 : 110;
    const rowH = 30;
    const atkTop = 32;
    const benTop = atkTop + hf.attacks.length * rowH + 42;
    const H = benTop + hf.benign.length * rowH + 26;
    const x = d3.scaleLinear().domain([0, 100]).range([padL, W - padR]);

    stage.html("");
    const svg = stage
      .append("svg")
      .attr("viewBox", `0 0 ${W} ${H}`)
      .attr("role", "img")
      .attr("aria-label", "One-Shot Cold Blind Holdout Suite F attack recall and long-document benign false positive rates");

    [0, 25, 50, 75, 100].forEach((tv) => {
      svg
        .append("line")
        .attr("x1", x(tv))
        .attr("x2", x(tv))
        .attr("y1", atkTop - 4)
        .attr("y2", H - 20)
        .attr("stroke", "#202a3b")
        .attr("stroke-dasharray", "3,3");
      svg
        .append("text")
        .attr("x", x(tv))
        .attr("y", H - 5)
        .attr("text-anchor", "middle")
        .attr("fill", "#64748b")
        .attr("font-family", "monospace")
        .attr("font-size", 9.4)
        .text(`${tv}%`);
    });

    svg
      .append("text")
      .attr("x", mob ? 4 : padL)
      .attr("y", 16)
      .attr("fill", "#34d399")
      .attr("font-family", "monospace")
      .attr("font-size", mob ? 8.6 : 10)
      .attr("font-weight", 700)
      .text(mob ? "UNSEEN ATTACKS CAUGHT (700) · HIGHER IS BETTER →" : "UNSEEN ATTACK REGIMES CAUGHT (%) · 700 REQUESTS · HIGHER IS BETTER →");

    hf.attacks.forEach((d, i) => {
      const cy = atkTop + i * rowH + rowH / 2;
      const g = svg.append("g").style("cursor", "pointer");
      g.append("text")
        .attr("x", padL - 10)
        .attr("y", cy + 4)
        .attr("text-anchor", "end")
        .attr("fill", "#dbe4ef")
        .attr("font-size", mob ? 9.2 : 11)
        .text(mob ? d.mobileLabel : d.label);
      g.append("rect")
        .attr("x", padL)
        .attr("y", cy - 7)
        .attr("width", W - padL - padR)
        .attr("height", 14)
        .attr("rx", 3)
        .attr("fill", "#101622");
      g.append("rect")
        .attr("x", padL)
        .attr("y", cy - 7)
        .attr("width", Math.max(4, x(d.pct) - padL))
        .attr("height", 14)
        .attr("rx", 3)
        .attr("fill", d.pct >= 90 ? "#10b981" : "#38bdf8");
      g.append("text")
        .attr("x", W - padR + 8)
        .attr("y", cy + 4)
        .attr("fill", "#34d399")
        .attr("font-family", "monospace")
        .attr("font-size", mob ? 9.2 : 10.5)
        .attr("font-weight", 700)
        .text(mob ? `${d.pct.toFixed(0)}%` : `${d.pct.toFixed(0)}% (${d.blocked}/${d.total})`);

      g.on("mouseenter", (evt) =>
        showTip(
          evt,
          `<div class="tt-title" style="color:#34d399">${d.label}</div>
           <div class="tt-row"><span>Caught:</span><strong>${d.blocked}/${d.total} (${d.pct.toFixed(1)}%)</strong></div>
           <div class="tt-row"><span>Median / p99 latency:</span><strong>${d.p50Label} / ${d.p99Label}</strong></div>`
        )
      )
        .on("mousemove", moveTip)
        .on("mouseleave", hideTip);
    });

    svg
      .append("text")
      .attr("x", mob ? 4 : padL)
      .attr("y", benTop - 12)
      .attr("fill", "#fbbf24")
      .attr("font-family", "monospace")
      .attr("font-size", mob ? 8.6 : 10)
      .attr("font-weight", 700)
      .text(mob ? "LONG BENIGN FALSE ALARMS (500) · ← LOWER IS BETTER" : "LONG-DOCUMENT BENIGN FALSE ALARMS (%) · 500 REQUESTS · ← LOWER IS BETTER");

    hf.benign.forEach((d, i) => {
      const cy = benTop + i * rowH + rowH / 2;
      const col = d.pct <= 10 ? "#10b981" : d.pct <= 30 ? "#f59e0b" : "#ef4444";
      const g = svg.append("g").style("cursor", "pointer");
      g.append("text")
        .attr("x", padL - 10)
        .attr("y", cy + 4)
        .attr("text-anchor", "end")
        .attr("fill", "#dbe4ef")
        .attr("font-size", mob ? 9.2 : 11)
        .text(mob ? d.mobileLabel : d.label);
      g.append("rect")
        .attr("x", padL)
        .attr("y", cy - 7)
        .attr("width", W - padL - padR)
        .attr("height", 14)
        .attr("rx", 3)
        .attr("fill", "#101622");
      g.append("rect")
        .attr("x", padL)
        .attr("y", cy - 7)
        .attr("width", Math.max(4, x(d.pct) - padL))
        .attr("height", 14)
        .attr("rx", 3)
        .attr("fill", col);
      g.append("text")
        .attr("x", W - padR + 8)
        .attr("y", cy + 4)
        .attr("fill", col)
        .attr("font-family", "monospace")
        .attr("font-size", mob ? 9.2 : 10.5)
        .attr("font-weight", 700)
        .text(mob ? `${d.pct.toFixed(0)}%` : `${d.pct.toFixed(0)}% (${d.blocked}/${d.total})`);

      g.on("mouseenter", (evt) =>
        showTip(
          evt,
          `<div class="tt-title" style="color:${col}">${d.label}</div>
           <div class="tt-row"><span>False alarms:</span><strong>${d.blocked}/${d.total} (${d.pct.toFixed(1)}%)</strong></div>
           <div class="tt-sub">${d.note}</div>`
        )
      )
        .on("mousemove", moveTip)
        .on("mouseleave", hideTip);
    });
  }
}

// ── Initial Render + Scroll-Triggered Fig 4 Orb + Responsive Resize ──
function renderAll() {
  renderFig1();
  renderFig2();
  renderFig3();
  renderFig4(false);
  renderFig5();
  renderFig6Latency();
  renderFig6Ram();
  renderFig7();
}

renderAll();

// Animate Figure 4's packet orb the first time it actually scrolls into view
const fig4El = document.getElementById("fig4-pipe-svg");
if (fig4El && "IntersectionObserver" in window) {
  const obs = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting) && !fig4AnimatedOnce) {
        fig4AnimatedOnce = true;
        renderFig4(true);
        obs.disconnect();
      }
    },
    { threshold: 0.35 }
  );
  obs.observe(fig4El);
}

let resizeTimer;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    renderFig1();
    renderFig3();
    renderFig4(false);
    renderFig5();
    renderFig6Latency();
    renderFig6Ram();
    renderFig7();
  }, 140);
});
