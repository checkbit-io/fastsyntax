import { EXPERIMENT_DATA } from "./data.js?v=25";
import sim from "./simulators.js?v=25";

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

// Shared Floating Tooltip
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

// Engine Symbol Helper (colorblind-safe d3.symbol)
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
// FIGURE 1: The 100-Request Reality Check (D3 Waffle) + Tradeoff Quadrant
// =============================================================================
let fig1View = "waffle"; // "waffle" | "quadrant"
let fig1Mode = "combined_ae";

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
    ["combined_ae", "Combined A-E (14,027)"],
    ["suites_ac", "Suites A-C (4,992)"],
    ["suite_e", "Cold Blind Suite E (3,675)"],
    ["suite_d", "Cross-Dataset Suite D (5,360)"],
    ["holdout_g", "Blind Holdout G (1,600)"],
    ["gotestwaf_all", "GoTestWAF All (820)"],
    ["gotestwaf_pu", "GoTestWAF Plain+URL (585)"],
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
          isTop ? '<span class="wc-badge">TOP BAL. ACC</span>' : ""
        }`
      );
    card.select(".wc-bal").html(`${d.balAccPct.toFixed(1)}% <span>Bal. Acc</span>`);

    card
      .on("mouseenter", (evt) =>
        showTip(
          evt,
          `<div class="tt-title" style="color:${d.color}">${d.name}</div>
           <div class="tt-row"><span>Attacks stopped:</span><strong>${d.atkBlk.toLocaleString()}/${d.atkTot.toLocaleString()} (${d.recallPct}%)</strong></div>
           <div class="tt-row"><span>False alarms:</span><strong>${d.benBlk.toLocaleString()}/${d.benTot.toLocaleString()} (${d.fpRatePct}%)</strong></div>
           <div class="tt-row"><span>Balanced Accuracy:</span><strong>${d.balAccPct.toFixed(2)}%</strong></div>
           <div class="tt-row"><span>F1 Score:</span><strong>${d.f1Pct.toFixed(2)}%</strong></div>
           <div class="tt-sub">Balanced Accuracy = average of % attacks caught and % normal visitors allowed.</div>`
        )
      )
      .on("mousemove", moveTip)
      .on("mouseleave", hideTip);

    const cells100 = d3.range(100);
    const atkSvg = card.select(".wc-atk svg");
    const isInitialWaffle = atkSvg.selectAll("rect").empty();
    const atkRects = atkSvg
      .selectAll("rect")
      .data(cells100)
      .join("rect")
      .attr("x", (i) => 2 + (i % 10) * 11.5)
      .attr("y", (i) => 2 + Math.floor(i / 10) * 11.5)
      .attr("width", 9.2)
      .attr("height", 9.2)
      .attr("rx", 2);
    const atkTarget = isInitialWaffle
      ? atkRects
      : atkRects.transition(T(360)).delay((i) => (REDUCED_MOTION() ? 0 : i * 2.5));
    atkTarget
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

    const benRects = benSvg
      .selectAll("rect")
      .data(cells100)
      .join("rect")
      .attr("x", (i) => 2 + (i % 10) * 11.5)
      .attr("y", (i) => 2 + Math.floor(i / 10) * 11.5)
      .attr("width", 9.2)
      .attr("height", 9.2)
      .attr("rx", 2);
    const benTarget = isInitialWaffle
      ? benRects
      : benRects.transition(T(360)).delay((i) => (REDUCED_MOTION() ? 0 : i * 2.5));
    benTarget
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
      : `<strong class="${d.fpOf100 <= 5 ? "warn" : "bad"}">${d.fpOf100} locked out</strong> · ${100 - d.fpOf100} pass`;
    card.select(".wc-ben .wc-stat").html(fpText);

    card
      .select(".wc-foot")
      .text(
        `${d.atkBlk.toLocaleString()}/${d.atkTot.toLocaleString()} attacks · ${d.benBlk.toLocaleString()}/${d.benTot.toLocaleString()} false alarms · F1 ${d.f1Pct.toFixed(1)}% · ${d.loadedRamMib} MiB RAM`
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
  // True zero-origin area scale: area strictly proportional to loaded container RAM
  const r = d3.scaleSqrt().domain([0, 450]).range([0, mob ? 19 : 25]);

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
  const zx = x(Math.min(7, maxFp * 0.4));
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
    [432, 346, 92, 57].forEach((m) => {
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
      .text("Circle area = Loaded RAM (57 / 92 / 346 / 432 MiB)");
  }

  function labelOffset(d) {
    const rad = Math.max(5, r(d.loadedRamMib));
    const px = x(d.fpRatePct);
    const nearRight = px > W - padR - (mob ? 90 : 155);
    const nearLeft = px < padL + (mob ? 85 : 140);
    if (d.key === "fastsyntax_v13_3") {
      return {
        anchor: nearRight ? "end" : "start",
        dx: nearRight ? -rad - 10 : rad + 10,
        dy: fig1Mode === "holdout_g" ? 20 : -14,
      };
    }
    if (d.key === "alderson_v3") {
      return {
        anchor: nearRight ? "end" : "start",
        dx: nearRight ? -rad - 10 : rad + 10,
        dy: fig1Mode === "holdout_g" ? -16 : 24,
      };
    }
    if (d.key === "modsec_pl1") {
      return {
        anchor: nearLeft ? "start" : "end",
        dx: nearLeft ? rad + 10 : -rad - 10,
        dy: -14,
      };
    }
    return {
      anchor: nearLeft ? "start" : "end",
      dx: nearLeft ? rad + 10 : -rad - 10,
      dy: 26,
    };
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
         <div class="tt-row"><span>Attacks caught:</span><strong>${d.atkBlk.toLocaleString()}/${d.atkTot.toLocaleString()} (${d.recallPct}%)</strong></div>
         <div class="tt-row"><span>False alarms:</span><strong>${d.benBlk.toLocaleString()}/${d.benTot.toLocaleString()} (${d.fpRatePct}%)</strong></div>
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
// FIGURE 2: Live Request Inspector (6 Concrete Highlighted HTTP Requests)
// =============================================================================
let fig2Wire = "benign_graphql";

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
// FIGURE 3: Short-Window + Prefilter Cascade (256-tok) vs. 8,192-Token Full MIL
// =============================================================================
let fig3Mode = "pad_2kb";
let fig3PadKb = 2.5;

function renderFig3() {
  const modeCtrl = d3.select("#fig3-mode-controls");
  const slider = document.getElementById("fig3-pad-slider");
  const sliderLbl = document.getElementById("fig3-pad-label");
  const valEl = document.getElementById("fig3-pad-val");
  const banner = d3.select("#fig3-pad-banner");
  const stage = d3.select("#fig3-pad-svg");
  const cardsEl = d3.select("#fig3-pad-cards");
  if (!slider || !valEl || stage.empty()) return;

  const modeKeys = Object.keys(sim.CASCADE_MODES);
  modeCtrl
    .selectAll("button")
    .data(modeKeys)
    .join("button")
    .attr("class", (k) => `btn ${fig3Mode === k ? "active" : ""}`)
    .attr("aria-pressed", (k) => (fig3Mode === k ? "true" : "false"))
    .text((k) => sim.CASCADE_MODES[k].label)
    .on("click", (_, k) => {
      fig3Mode = k;
      fig3PadKb = sim.CASCADE_MODES[k].defaultKb;
      renderFig3();
    });

  const mob = isMobile();
  const W = mob ? 420 : 780;
  const H = 202;
  const padL = mob ? 14 : 24;
  const padR = mob ? 14 : 24;
  const x = d3.scaleLinear().domain([0, 12 * 1024]).range([padL, W - padR]).clamp(true);

  let svg = stage.select("svg.fig3-svg");
  if (svg.empty() || Number(svg.attr("data-w")) !== W) {
    stage.html("");
    svg = stage
      .append("svg")
      .attr("class", "fig3-svg")
      .attr("data-w", W)
      .attr("viewBox", `0 0 ${W} ${H}`)
      .attr("role", "img")
      .attr("aria-label", "Comparison of Alderson v3.0.0 256-token encoder window versus FastSyntax v13.3 8,192-token full-sequence dual-scale MIL");

    const defs = svg.append("defs");
    const pat = defs
      .append("pattern")
      .attr("id", "fig3-decoy-hatch")
      .attr("width", 8)
      .attr("height", 8)
      .attr("patternUnits", "userSpaceOnUse")
      .attr("patternTransform", "rotate(45)");
    pat.append("rect").attr("width", 8).attr("height", 8).attr("fill", "#1a2232");
    pat.append("line").attr("x1", 0).attr("y1", 0).attr("x2", 0).attr("y2", 8).attr("stroke", "#273349").attr("stroke-width", 2);

    // Row 1: Incoming HTTP leaf with draggable block
    svg.append("text").attr("class", "f3-row1-title").attr("x", padL).attr("y", 16).attr("fill", "#cbd5e1").attr("font-size", mob ? 9.8 : 11).attr("font-weight", 700);
    svg.append("rect").attr("class", "f3-filler-bar").attr("x", x(0)).attr("y", 26).attr("height", 32).attr("rx", 5).attr("fill", "url(#fig3-decoy-hatch)").attr("stroke", "#334155");
    svg.append("text").attr("class", "f3-filler-lbl").attr("y", 46).attr("text-anchor", "middle").attr("fill", "#94a3b8").attr("font-size", mob ? 8.8 : 10).attr("font-family", "monospace");

    // Static leading exploit block used only in suffix mode (prose_camo)
    const leadG = svg.append("g").attr("class", "f3-lead-exploit").style("display", "none");
    leadG.append("rect").attr("x", x(0)).attr("y", 26).attr("width", 22).attr("height", 32).attr("rx", 4).attr("fill", "#ef4444").attr("stroke", "#fecaca").attr("stroke-width", 1.5);
    leadG.append("text").attr("x", x(0) + 11).attr("y", 46).attr("text-anchor", "middle").attr("fill", "#fff").attr("font-size", 9).attr("font-weight", 900).text("!");

    // Row 2: Alderson v3.0.0 256-token neural window (~1 KB) vs 64 KB Stage-1 prefilter
    svg.append("text").attr("x", padL).attr("y", 88).attr("fill", "#c4b5fd").attr("font-size", mob ? 9 : 10).attr("font-weight", 700).attr("font-family", "monospace").text(mob ? "ALDERSON v3: 256-tok neural cap (~1 KB)" : "ALDERSON v3.0.0 NEURAL ENCODER: first 256 tokens (~1 KB) after 64 KB Stage-1 prefilter");
    svg.append("rect").attr("x", x(0)).attr("y", 95).attr("width", x(12 * 1024) - x(0)).attr("height", 18).attr("rx", 4).attr("fill", "rgba(139,92,246,0.08)").attr("stroke", "#312e81").attr("stroke-dasharray", "3,3");
    svg.append("rect").attr("class", "f3-ald-win").attr("x", x(0)).attr("y", 95).attr("width", Math.max(18, x(1024) - x(0))).attr("height", 18).attr("rx", 4).attr("fill", "rgba(139,92,246,0.34)").attr("stroke", "#8b5cf6").attr("stroke-width", 1.8);
    svg.append("text").attr("class", "f3-ald-rest").attr("x", x(1024) + 8).attr("y", 107).attr("fill", "#94a3b8").attr("font-size", mob ? 8.4 : 9.4).attr("font-family", "monospace").text(mob ? "Stage-1 rules only past 256 tok" : "Past ~256 tokens: relies strictly on Stage-1 prefilter / rules");

    // Row 3: FastSyntax v13.3 8,192-token full-sequence DS-GLU-TCN + 16-tok micro-spans
    svg.append("text").attr("x", padL).attr("y", 136).attr("fill", "#6ee7b7").attr("font-size", mob ? 9 : 10).attr("font-weight", 700).attr("font-family", "monospace").text(mob ? "FASTSYNTAX v13.3: 8,192-tok full-sequence MIL" : "FASTSYNTAX v13.3: single-pass 8,192-token Symmetric DS-GLU-TCN + 16-token micro-spans");
    svg.append("rect").attr("class", "f3-fs-full").attr("x", x(0)).attr("y", 143).attr("width", x(12 * 1024) - x(0)).attr("height", 18).attr("rx", 4).attr("fill", "rgba(16,185,129,0.18)").attr("stroke", "#10b981").attr("stroke-width", 1.6);
    svg.append("rect").attr("class", "f3-fs-micro").attr("y", 140).attr("height", 24).attr("rx", 4).attr("fill", "rgba(16,185,129,0.42)").attr("stroke", "#34d399").attr("stroke-width", 2);

    // Vertical 256-token encoder horizon line
    const cutX = x(1024);
    svg.append("line").attr("class", "f3-cut-line").attr("x1", cutX).attr("x2", cutX).attr("y1", 25).attr("y2", 118).attr("stroke-width", 1.8).attr("stroke-dasharray", "4,3");
    svg.append("text").attr("class", "f3-cut-tag").attr("x", cutX + 6).attr("y", 72).attr("fill", "#fca5a5").attr("font-size", 8.8).attr("font-weight", 700).attr("font-family", "monospace").text(mob ? "← 256-tok cap" : "← 256-tok encoder cap");

    // Draggable handle (red exploit block in prefix modes; slate suffix handle in suffix mode)
    const dragG = svg.append("g").attr("class", "f3-drag").style("cursor", "ew-resize");
    dragG.append("rect").attr("x", -14).attr("y", 20).attr("width", 50).attr("height", 44).attr("fill", "transparent");
    dragG.append("rect").attr("class", "f3-drag-box").attr("x", 0).attr("y", 26).attr("width", 20).attr("height", 32).attr("rx", 4).attr("fill", "#ef4444").attr("stroke", "#fecaca").attr("stroke-width", 1.5);
    dragG.append("text").attr("x", 10).attr("y", 46).attr("text-anchor", "middle").attr("fill", "#fff").attr("font-size", 10).attr("font-weight", 900).text("↔");

    const ax = svg
      .append("g")
      .attr("transform", `translate(0, 174)`)
      .call(
        d3
          .axisBottom(x)
          .tickValues([0, 1024, 4096, 8192, 12288])
          .tickFormat((b) => (b === 0 ? "0" : `${Math.round(b / 1024)} KB`))
      );
    ax.selectAll("path, line").attr("stroke", "#334155");
    ax.selectAll("text").attr("fill", "#93a3b8").attr("font-size", mob ? 8.5 : 9.6).attr("font-family", "monospace");

    dragG.call(
      d3
        .drag()
        .container(svg.node())
        .on("drag", (event) => {
          const isSuf = sim.CASCADE_MODES[fig3Mode].layout === "suffix";
          const rawX = isSuf ? event.x - 24 : event.x - 10;
          const bytes = Math.max(0, Math.min(11.5 * 1024, x.invert(rawX)));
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
    const s = sim.simulateWindowCascade(fig3PadKb, fig3Mode);
    if (sliderLbl) sliderLbl.textContent = s.mode.sliderLabel;
    valEl.textContent = s.isSuffix
      ? `${s.padBytes.toLocaleString()} bytes (~${s.estSuffixTokens.toLocaleString()} prose tokens after exploit)`
      : `${s.padBytes.toLocaleString()} bytes (~${s.estAldTokensBefore.toLocaleString()} tokens ahead)`;

    const cutCol = s.aldWithinWindow ? "#8b5cf6" : "#ef4444";
    svg.select(".f3-cut-line").attr("stroke", cutCol);
    svg.select(".f3-cut-tag").attr("fill", s.aldWithinWindow ? "#c4b5fd" : "#fca5a5");

    if (s.isSuffix) {
      svg
        .select(".f3-row1-title")
        .text(
          mob
            ? "EXPLOIT FIRST + PROSE SUFFIX (drag edge)"
            : "INCOMING HTTP FIELD: exploit FIRST at byte 0 + polite prose suffix (drag handle to grow suffix)"
        );
      svg.select(".f3-lead-exploit").style("display", null);
      const startX = x(0) + 22;
      const endX = Math.max(startX + 4, Math.min(W - padR - 20, x(24 + s.padBytes)));
      const fillerW = Math.max(6, endX - startX);
      svg.select(".f3-filler-bar").attr("x", startX).attr("width", fillerW);
      const fillerTxt =
        fillerW >= 290
          ? `${s.mode.fillerLabel} (${s.padBytes.toLocaleString()} B)`
          : fillerW >= 88
          ? `${s.padBytes.toLocaleString()} B prose`
          : "";
      svg
        .select(".f3-filler-lbl")
        .attr("x", startX + fillerW / 2)
        .attr("opacity", fillerTxt ? 1 : 0)
        .text(fillerTxt);
      svg.select(".f3-drag").attr("transform", `translate(${endX}, 0)`);
      svg.select(".f3-drag-box").attr("fill", "#475569").attr("stroke", "#cbd5e1");

      const microW = mob ? 28 : 40;
      svg.select(".f3-fs-micro").attr("x", x(0)).attr("width", microW);
    } else {
      svg
        .select(".f3-row1-title")
        .text(
          mob
            ? "INCOMING LEAF (drag red block)"
            : "INCOMING HTTP FIELD / BODY (drag red payload block across 0 to 12 KB)"
        );
      svg.select(".f3-lead-exploit").style("display", "none");
      const trigX = x(s.triggerOffset);
      const fillerW = Math.max(8, trigX - x(0));
      svg.select(".f3-filler-bar").attr("x", x(0)).attr("width", fillerW);
      const fillerTxt =
        fillerW >= 320
          ? `${s.mode.fillerLabel} (${s.padBytes.toLocaleString()} B)`
          : fillerW >= 86
          ? `${s.padBytes.toLocaleString()} B filler`
          : "";
      svg
        .select(".f3-filler-lbl")
        .attr("x", x(0) + fillerW / 2)
        .attr("opacity", fillerTxt ? 1 : 0)
        .text(fillerTxt);

      const dragX = Math.min(W - padR - 20, trigX);
      svg.select(".f3-drag").attr("transform", `translate(${dragX}, 0)`);
      svg.select(".f3-drag-box").attr("fill", "#ef4444").attr("stroke", "#fecaca");

      const microW = mob ? 28 : 40;
      const microX = Math.max(x(0), Math.min(dragX - (microW - 20) / 2, W - padR - microW));
      svg.select(".f3-fs-micro").attr("x", microX).attr("width", microW);
    }

    banner
      .classed("vb-warn", s.aldEvaded)
      .html(
        `<strong>${s.mode.label}</strong> (${s.mode.suiteRef}): <strong>FastSyntax v13.3 catches ${s.mode.fsMeasured.toFixed(1)}%</strong> vs. <strong>Alderson v3.0.0 at ${s.mode.aldMeasured.toFixed(1)}%</strong> and <strong>ModSecurity PL1 at ${s.mode.msMeasured.toFixed(1)}%</strong>. ${s.mode.summary}`
      );

    let fsBoxHtml = "";
    if (s.isSuffix) {
      fsBoxHtml = `Exploit starts at token ~6 / 8,192: <mark class="hl-attack">${s.mode.payloadSample}</mark> activates a local 16-token micro-span at the front, while the bounded FiLM genre gate (<code>[0.5, 1.5]</code>) prevents the ${s.padBytes.toLocaleString()} B polite prose suffix from muting it.`;
    } else if (fig3Mode === "unicode_tr39") {
      fsBoxHtml = `Token position ~${s.estFsTokensBefore.toLocaleString()} / 8,192: Stage 1 folds cross-script homoglyphs and fullwidth operators while injecting unforgeable <code>[TR39_FOLDED]</code> and <code>[BIDI_CTRL]</code> tags right beside <mark class="hl-attack">${s.mode.payloadSample}</mark> inside a 16-token micro-span.`;
    } else {
      fsBoxHtml = `Token position ~${s.estFsTokensBefore.toLocaleString()} / 8,192: <mark class="hl-attack">${s.mode.payloadSample}</mark> stays inside the full-sequence neural horizon and activates a local 16-token micro-span. Tradeoff: scanning all tokens costs 7.25 ms p50 on 8-14 KB Holdout G docs.`;
    }

    let aldBoxHtml = "";
    if (s.aldMechanism === "in_window_caught") {
      aldBoxHtml = s.isSuffix
        ? `Minimal trailing prose (${s.padBytes.toLocaleString()} B): <mark class="hl-attack">${s.mode.payloadSample}</mark> dominates the 256-token window so both Stage-1 and the neural encoder score it cleanly.`
        : `Inside the 256-token encoder window: both Stage-1 and the neural encoder inspect <mark class="hl-attack">${s.mode.payloadSample}</mark>.`;
    } else if (s.aldMechanism === "suffix_dilution") {
      aldBoxHtml = `Inside the 256-token window (not prefix-truncated), yet diluted by trailing text: ${s.padBytes.toLocaleString()} B of polite billing prose after <mark class="hl-attack">${s.mode.payloadSample}</mark> pulls down whole-window and prefilter suspiciousness (41.7% caught across all 60 Suite A variants).`;
    } else if (s.aldMechanism === "homoglyph_subword") {
      aldBoxHtml = `Inside the 256-token window (not truncated at ${s.padBytes.toLocaleString()} B), yet still evaded: cross-script Cyrillic/Greek homoglyphs, fullwidth operators, and BiDi controls (<mark class="hl-attack">${s.mode.payloadSample}</mark>) bypass ASCII Stage-1 rules and shatter standard subwords (36.0% caught on Blind Holdout G).`;
    } else if (s.aldMechanism === "homoglyph_plus_truncated") {
      aldBoxHtml = `Double barrier at ${s.padBytes.toLocaleString()} B: cross-script homoglyphs and BiDi controls evade ASCII Stage-1 rules, and past ~256 tokens the ONNX encoder truncates before <mark class="hl-attack">${s.mode.payloadSample}</mark>. Tradeoff credit: this cascade gives Alderson v3.0.0 a 1.35 ms p50 and 0.0% FPR (0/700) on Holdout G.`;
    } else {
      aldBoxHtml = `Past token 256 (~1 KB): quiet payloads that skip Stage-1 rules fall past the 256-token ONNX encoder cap before reaching <mark class="hl-attack">${s.mode.payloadSample}</mark>. Tradeoff credit: this exact cascade gives Alderson v3.0.0 a 1.35 ms p50 and 0.0% FPR (0/700) on Blind Holdout G.`;
    }

    if (!cardsEl.empty()) {
      cardsEl.html(`
        <div class="pad-card pc-catch">
          <div class="pc-head">
            <span class="pc-name">${inlineSymbolSvg("fastsyntax_v13_3", 46)} FastSyntax v13.3 (8,192-tok Full-Sequence MIL)</span>
            <span class="pc-status" style="color:var(--good)">Measured: ${s.mode.fsMeasured.toFixed(1)}% caught</span>
          </div>
          <div class="pc-sub">1,024-BPE + Symmetric DS-GLU-TCN + 16-token micro-spans + bounded FiLM genre gate.</div>
          <div class="pc-box">${fsBoxHtml}</div>
        </div>
        <div class="pad-card ${s.aldEvaded ? "pc-miss" : "pc-catch"}">
          <div class="pc-head">
            <span class="pc-name">${inlineSymbolSvg("alderson_v3", 46)} Alderson v3.0.0 (64 KB Prefilter -> 256-tok Encoder)</span>
            <span class="pc-status" style="color:${s.aldEvaded ? "var(--warn)" : "var(--good)"}">Measured: ${s.mode.aldMeasured.toFixed(1)}% caught</span>
          </div>
          <div class="pc-sub">Fast 131 KB prefilter + Stage-1 rules over 64 KB; 34.56 MiB ONNX encoder capped at 256 tokens.</div>
          <div class="pc-box">${aldBoxHtml}</div>
        </div>
        <div class="pad-card">
          <div class="pc-head">
            <span class="pc-name">${inlineSymbolSvg("modsec_pl1", 46)} ModSecurity PL1 (CRS 4.32.0)</span>
            <span class="pc-status" style="color:var(--accent)">Measured: ${s.mode.msMeasured.toFixed(1)}% caught</span>
          </div>
          <div class="pc-sub">Scans the full body up to 128 KB with hand-written regexes.</div>
          <div class="pc-box">No neural truncation cliff, so explicit patterns still match deep in long fields. Tradeoff: 28.6% FPR on Blind Holdout G (100% FP on 6 KB HTML emails and 8 KB access logs).</div>
        </div>
        <div class="pad-card">
          <div class="pc-head">
            <span class="pc-name">${inlineSymbolSvg("coraza_pl1", 46)} Coraza PL1 (CRS 4.14.0, Envoy Wasm)</span>
            <span class="pc-status" style="color:var(--accent)">Measured: ${s.mode.corMeasured.toFixed(1)}% caught</span>
          </div>
          <div class="pc-sub">Full-body regex evaluation inside four Envoy V8 WebAssembly VMs (up to 128 KiB).</div>
          <div class="pc-box">Matches full-body patterns up to 131,072 B (returns HTTP 413 above 128 KiB), at 29.0% FPR on Holdout G and 431.6 MiB loaded RAM.</div>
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
// FIGURE 4: Interactive Step-by-Step Pipeline Tracer (D3 Animated Flow)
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
    const W = 780;
    const H = 216;
    const svg = svgStage
      .append("svg")
      .attr("viewBox", `0 0 ${W} ${H}`)
      .attr("role", "img")
      .attr("aria-label", "FastSyntax v13.3 5-stage pipeline request tracer");

    const xs = [14, 170, 326, 482, 638];
    const boxW = 128;
    const boxH = 92;
    const boxY = 64;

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
          .attr("font-size", 9.3)
          .attr("font-weight", 700)
          .text("121.8 KB v13.3 ML");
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
          .attr("font-size", 9.2)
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

    if (sc.earlyExit === "fast_gate") {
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
    const W = 360;
    const H = 382;
    const svg = svgStage
      .append("svg")
      .attr("viewBox", `0 0 ${W} ${H}`)
      .attr("role", "img")
      .attr("aria-label", "FastSyntax v13.3 5-stage pipeline request tracer");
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
      g.append("text").attr("x", 22).attr("y", y + 41).attr("fill", "#cbd5e1").attr("font-size", 10).text(step.state === "early_allow" ? "Fast Gate (<1 µs): 121.8 KB ML skipped" : st.sub);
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
// FIGURE 5: D3 Sorted Horizontal Dumbbell / Dot-and-Gap Breakdown Chart
// =============================================================================
let fig5View = "suite_e";
let fig5Compare = "modsec_pl1"; // "modsec_pl1" | "alderson_v3"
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
    ["holdout_g", "Blind Holdout G (1,600)"],
    ["gotestwaf", "GoTestWAF External (820)"],
    ["nemesida", "Nemesida Bypasses (339)"],
    ["wcp2026", "WCP-2026 Corpus (1,400)"],
    ["blazehttp", "BlazeHTTP Web (1,653)"],
    ["mutators", "10 Evasion Tricks (600)"],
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

  const cmpStyle = sim.ENGINE_STYLE[fig5Compare];
  const cmpRibbonCol = fig5Compare === "alderson_v3" ? "#8b5cf6" : "#f59e0b";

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
      <span><i class="rib-swatch" style="background:${cmpRibbonCol}"></i>${cmpStyle.short} ahead</span>
      <button type="button" class="legend-chip" data-toggle-cmp="1" style="border-color:#334155">
        Ribbon vs: <strong>${cmpStyle.short}</strong> ⇄
      </button>
    </div>
  `);
  leg.selectAll(".legend-chip").on("click", function () {
    if (this.dataset.reset) {
      fig5HighlightEngine = null;
    } else if (this.dataset.toggleCmp) {
      fig5Compare = fig5Compare === "modsec_pl1" ? "alderson_v3" : "modsec_pl1";
    } else {
      const ek = this.dataset.ek;
      fig5HighlightEngine = fig5HighlightEngine === ek ? null : ek;
    }
    renderFig5();
  });

  const sections = sim.getBreakdownSections(DATA, fig5View, fig5Compare);
  const mob = isMobile();
  const W = mob ? 380 : 780;
  const rowH = mob ? 54 : 34;
  const sumH = mob ? 58 : 38;
  const secHeadH = 44;
  const secGap = 24;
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
    .attr("aria-label", "Category-by-category dumbbell comparison across all four primary firewalls");

  let curY = 10;
  const drawZOrder = ["coraza_pl1", "modsec_pl1", "alderson_v3", "fastsyntax_v13_3"];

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
          .attr("font-size", 10.6)
          .attr("font-weight", r.isSummary ? 700 : 600)
          .text(`${r.label} (n=${r.n})`);
      } else {
        g.append("text")
          .attr("x", 220)
          .attr("y", trackY + 4)
          .attr("text-anchor", "end")
          .attr("fill", r.isSummary ? "#ffffff" : "#dbe4ef")
          .attr("font-size", r.isSummary ? 11 : 11)
          .attr("font-weight", r.isSummary ? 700 : 500)
          .text(r.label.length > 34 ? r.label.slice(0, 32) + "..." : r.label);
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

      const fsPct = r.cells.fastsyntax_v13_3.pct;
      const cmpPct = r.cells[fig5Compare].pct;
      if (Math.abs(fsPct - cmpPct) >= 0.4) {
        const ribCol = r.advantage > 0 ? "#10b981" : cmpRibbonCol;
        g.append("line")
          .attr("x1", x(Math.min(fsPct, cmpPct)))
          .attr("x2", x(Math.max(fsPct, cmpPct)))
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
          .attr("d", symbolPath(st.shape, ek === "fastsyntax_v13_3" ? 74 : 58))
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
        } else if (fig5Compare === "alderson_v3") {
          deltaBg = "rgba(139,92,246,0.18)";
          deltaFg = "#c4b5fd";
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
        <th class="num">FastSyntax v13.3</th>
        <th class="num">Alderson v3.0.0</th>
        <th class="num">ModSecurity PL1</th>
        <th class="num">Coraza PL1</th>
      </tr></thead>
      <tbody>${bodyHtml}</tbody>
    </table></div>`);
  }
}

// =============================================================================
// FIGURE 6: Speed & Memory at Human Scale (Dual D3 Panels)
// =============================================================================
let fig6Prof = "clean_get";
let fig6RamPhase = "loaded";

function renderFig6Latency(animate = true) {
  const ctrl = d3.select("#fig6-perf-controls");
  const stage = d3.select("#fig6-lat-svg");
  if (ctrl.empty() || stage.empty()) return;

  const profs = [
    ["clean_get", "Small Page Fetch (GET)"],
    ["clean_post_1kb", "Everyday 1 KB JSON POST"],
    ["clean_pregate_triggered", "Neural-Path Prose POST"],
    ["attack_sqli", "Active Attack Blocking"],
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
      renderFig6Latency(true);
    });

  const rows = sim.getLatencyAndRam(DATA, fig6Prof);
  const maxP99 = Math.max(...rows.map((r) => r.p99), 5);
  const mob = isMobile();
  const W = mob ? 380 : 780;
  const rowH = mob ? 64 : 48;
  const H = 26 + rows.length * rowH + 26;
  const x0 = mob ? 12 : 168;
  const x1 = mob ? 256 : 542;

  let svg = stage.select("svg.fig6-lat");
  const isNew = svg.empty() || Number(svg.attr("data-w")) !== W;
  if (isNew) {
    stage.html("");
    svg = stage
      .append("svg")
      .attr("class", "fig6-lat")
      .attr("data-w", W)
      .attr("viewBox", `0 0 ${W} ${H}`)
      .attr("role", "img")
      .attr("aria-label", "Request wait time and throughput across all four primary firewalls");
    svg.append("g").attr("class", "lat-axis");
    svg.append("g").attr("class", "lat-rows");
  }
  const dur = animate && !isNew ? 420 : 0;

  const x = d3.scaleLinear().domain([0, maxP99 * 1.08]).range([x0, x1]);
  const axisG = svg.select(".lat-axis").attr("transform", `translate(0, ${H - 24})`);
  if (dur > 0) {
    axisG.transition(T(dur)).call(d3.axisBottom(x).ticks(mob ? 4 : 6).tickFormat((d) => `${d} ms`));
  } else {
    axisG.call(d3.axisBottom(x).ticks(mob ? 4 : 6).tickFormat((d) => `${d} ms`));
  }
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
      .attr("x", mob ? 136 : 12)
      .attr("y", mob ? y + 16 : y + 34)
      .attr("font-size", mob ? 9.5 : 10)
      .text(`${Math.round(d.rps).toLocaleString()} req/s`);

    g.select(".lr-track")
      .attr("x", x0)
      .attr("y", barY)
      .attr("width", x1 - x0)
      .attr("height", barH);

    const wSel = dur > 0 ? g.select(".lr-whisker").transition(T(dur)) : g.select(".lr-whisker");
    wSel
      .attr("x1", x0 + w50)
      .attr("x2", x99)
      .attr("y1", barY + barH / 2)
      .attr("y2", barY + barH / 2)
      .attr("stroke", d.color);

    const dSel = dur > 0 ? g.select(".lr-p99dot").transition(T(dur)) : g.select(".lr-p99dot");
    dSel
      .attr("cx", x99)
      .attr("cy", barY + barH / 2)
      .attr("fill", "#0c0f14")
      .attr("stroke", d.color)
      .attr("stroke-width", 2);

    const pSel = dur > 0 ? g.select(".lr-p50").transition(T(dur)) : g.select(".lr-p50");
    pSel
      .attr("x", x0)
      .attr("y", barY)
      .attr("width", w50)
      .attr("height", barH)
      .attr("fill", d.color);

    g.select(".lr-ms")
      .attr("x", mob ? 264 : 552)
      .attr("y", barY + 13)
      .attr("font-size", mob ? 9.3 : 10.4)
      .text(mob ? `${fmt2(d.p50)} / ${d.p99.toFixed(1)} ms` : `${fmt2(d.p50)} / ${d.p99.toFixed(2)} ms`);

    const px = mob ? W - 84 : 680;
    const py = mob ? y + 4 : barY - 1;
    g.select(".lr-pill-bg")
      .attr("x", px)
      .attr("y", py)
      .attr("width", mob ? 74 : 88)
      .attr("height", 20)
      .attr("fill", d.isFastest ? "rgba(16,185,129,0.2)" : "rgba(148,163,184,0.14)");
    g.select(".lr-pill-tx")
      .attr("x", px + (mob ? 37 : 44))
      .attr("y", py + 13.5)
      .attr("font-size", 9.4)
      .attr("fill", d.isFastest ? "#34d399" : "#cbd5e1")
      .text(d.speedTag);

    g.on("mouseenter", (evt) =>
      showTip(
        evt,
        `<div class="tt-title" style="color:${d.color}">${d.short}</div>
         <div class="tt-row"><span>Typical (p50):</span><strong>${d.p50.toFixed(3)} ms</strong></div>
         <div class="tt-row"><span>95th pct (p95):</span><strong>${d.p95.toFixed(3)} ms</strong></div>
         <div class="tt-row"><span>Slowest 1% (p99):</span><strong>${d.p99.toFixed(3)} ms</strong></div>
         <div class="tt-row"><span>Throughput (conc=8):</span><strong>${Math.round(d.rps).toLocaleString()} req/s</strong></div>`
      )
    )
      .on("mousemove", moveTip)
      .on("mouseleave", hideTip);
  });
}

function renderFig6Ram(animate = true) {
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
      renderFig6Ram(true);
    });

  const rows = sim.getLatencyAndRam(DATA, "clean_get");
  const order = ["modsec_pl1", "fastsyntax_v13_3", "alderson_v3", "coraza_pl1"];
  const items = order.map((k) => rows.find((r) => r.key === k));
  const fsItem = rows.find((r) => r.key === "fastsyntax_v13_3");
  const fsVal = fig6RamPhase === "loaded" ? fsItem.loadedRam : fsItem.idleRam;

  const mob = isMobile();
  const W = mob ? 380 : 780;
  const H = mob ? 412 : 276;
  const sideScale = d3.scaleSqrt().domain([0, 450]).range([0, mob ? 150 : 176]);

  let svg = stage.select("svg.fig6-ram");
  const isNew = svg.empty() || Number(svg.attr("data-w")) !== W;
  if (isNew) {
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
  const dur = animate && !isNew ? 440 : 0;
  const tr = (sel) => (dur > 0 ? sel.transition(T(dur)) : sel);

  const floors = svg.select(".ram-floors");
  floors.html("");
  if (mob) {
    [152, 382].forEach((fy) =>
      floors.append("line").attr("x1", 12).attr("x2", W - 12).attr("y1", fy).attr("y2", fy).attr("stroke", "#263042")
    );
  } else {
    floors.append("line").attr("x1", 14).attr("x2", W - 14).attr("y1", 248).attr("y2", 248).attr("stroke", "#263042");
  }

  const posMap = mob
    ? {
        modsec_pl1: { cx: 94, yBase: 152 },
        fastsyntax_v13_3: { cx: 278, yBase: 152 },
        alderson_v3: { cx: 96, yBase: 382 },
        coraza_pl1: { cx: 282, yBase: 382 },
      }
    : {
        modsec_pl1: { cx: 74, yBase: 248 },
        fastsyntax_v13_3: { cx: 206, yBase: 248 },
        alderson_v3: { cx: 396, yBase: 248 },
        coraza_pl1: { cx: 632, yBase: 248 },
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
      g.append("text").attr("class", "r-ghost-l1").attr("fill", "#6ee7b7").attr("font-family", "monospace").attr("font-size", 8.6);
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
    const ratio = val / Math.max(0.1, fsVal);
    const mult = d.key === "fastsyntax_v13_3" ? "1.0× ref" : `${ratio.toFixed(1)}× FastSyntax`;

    tr(g.select(".r-main"))
      .attr("x", xLeft)
      .attr("y", yTop)
      .attr("width", side)
      .attr("height", side)
      .attr("fill", d.color)
      .attr("fill-opacity", 0.22)
      .attr("stroke", d.color)
      .attr("stroke-width", 2);

    if (d.key === "alderson_v3") {
      const splitH = side * (proxyVal / Math.max(0.1, val));
      tr(g.select(".r-split"))
        .attr("x", xLeft + 1)
        .attr("y", yTop + 1)
        .attr("width", Math.max(0, side - 2))
        .attr("height", Math.max(4, splitH))
        .attr("fill", "#38bdf8")
        .attr("fill-opacity", 0.34)
        .attr("opacity", 1);
    } else {
      g.select(".r-split").attr("opacity", 0);
    }

    if (d.key === "coraza_pl1") {
      tr(g.select(".r-ghost"))
        .attr("x", xLeft + 6)
        .attr("y", yBase - fsSide - 6)
        .attr("width", fsSide)
        .attr("height", fsSide)
        .attr("opacity", 1);
      tr(g.select(".r-ghost-l1"))
        .attr("x", mob ? xLeft + side - 6 : xLeft + fsSide + 10)
        .attr("y", yBase - 12)
        .attr("text-anchor", mob ? "end" : "start")
        .attr("opacity", 1)
        .text(mob ? `← ${fsVal.toFixed(0)} MiB` : `← v13.3 (${fsVal.toFixed(0)} MiB)`);
    } else {
      g.select(".r-ghost").attr("opacity", 0);
      g.select(".r-ghost-l1").attr("opacity", 0);
    }

    const inside = side >= 122;
    const lblY = inside ? (d.key === "coraza_pl1" ? yTop + 26 : yTop + side * 0.42) : yTop - 52;

    tr(g.select(".r-leader"))
      .attr("x1", cx)
      .attr("x2", cx)
      .attr("y1", inside ? yTop : lblY + 34)
      .attr("y2", inside ? yTop : yTop - 4)
      .attr("opacity", inside ? 0 : 1);

    tr(g.select(".r-title"))
      .attr("x", cx)
      .attr("y", lblY)
      .attr("fill", d.color)
      .attr("font-size", mob ? 10.2 : 11.8)
      .text(d.short);

    tr(g.select(".r-val"))
      .attr("x", cx)
      .attr("y", lblY + 15)
      .attr("font-size", mob ? 10.2 : 11.8)
      .text(`${val.toFixed(1)} MiB`);

    tr(g.select(".r-sub"))
      .attr("x", cx)
      .attr("y", lblY + 28)
      .attr("font-size", mob ? 8.4 : 9.2)
      .text(d.key === "alderson_v3" ? `${ratio.toFixed(1)}× (${sidecarVal.toFixed(0)} MiB ONNX)` : mult);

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

// Initial Render + Scroll-Triggered Fig 4 Orb + Responsive Resize
function renderAll() {
  renderFig1();
  renderFig2();
  renderFig3();
  renderFig4(false);
  renderFig5();
  renderFig6Latency();
  renderFig6Ram();
}

renderAll();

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
  }, 140);
});
