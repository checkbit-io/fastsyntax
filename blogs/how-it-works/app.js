import sim from "./simulators.js?v=4";

const d3 = window.d3;
const DATA = window.MODEL_DATA;
const isMobile = () => window.innerWidth < 640;

function escHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Shared Floating Tooltip
const tooltip = d3.select("body").append("div").attr("id", "d3-tooltip").attr("class", "d3-tooltip");
function showTip(evt, html) {
  tooltip.html(html).classed("show", true);
  moveTip(evt);
}
function moveTip(evt) {
  const node = tooltip.node();
  if (!node) return;
  const w = node.offsetWidth || 240;
  const h = node.offsetHeight || 80;
  const x = Math.max(12, Math.min(window.innerWidth - w - 12, evt.clientX + 14));
  const y = Math.max(12, Math.min(window.innerHeight - h - 12, evt.clientY - 12));
  tooltip.style("left", `${x}px`).style("top", `${y}px`);
}
function hideTip() {
  tooltip.classed("show", false);
}

// =============================================================================
// FIGURE 0: Exact 114,254-Byte CBSX v6 Binary Budget Map (in-place hover!)
// =============================================================================
const SEG_COLORS = {
  header: "#94a3b8",
  subwords: "#38bdf8",
  tok_emb: "#10b981",
  chan_emb: "#34d399",
  tcn_blocks: "#059669",
  attn_pool: "#6ee7b7",
  mlp_head: "#2dd4bf",
  gbdt: "#f59e0b",
};

let activeSegId = "tcn_blocks";

function renderFig0Budget() {
  const stage = d3.select("#fig0-budget-svg");
  const detail = d3.select("#fig0-budget-detail");
  if (stage.empty()) return;

  const mob = isMobile();
  const W = mob ? 380 : 800;
  const H = mob ? 122 : 114;
  const padX = 12;
  const barY = 34;
  const barH = 44;
  const usableW = W - 2 * padX;
  const total = DATA.total_bytes;

  const minVisual = mob ? 12 : 16;
  const rawWidths = DATA.segments.map((s) => (s.bytes / total) * usableW);
  let deficit = 0;
  const widths = rawWidths.map((w) => {
    if (w < minVisual) {
      deficit += minVisual - w;
      return minVisual;
    }
    return w;
  });
  const bigSum = widths.reduce((acc, w, i) => (rawWidths[i] >= minVisual ? acc + w : acc), 0);
  const finalW = widths.map((w, i) => (rawWidths[i] >= minVisual ? w - deficit * (w / bigSum) : w));

  let curX = padX;
  const rects = DATA.segments.map((s, i) => {
    const r = { ...s, x: curX, w: finalW[i], pct: ((100 * s.bytes) / total).toFixed(2) };
    curX += finalW[i];
    return r;
  });

  function syncFig0Selection() {
    stage
      .selectAll("rect.seg-rect")
      .attr("fill-opacity", (d) => (d.id === activeSegId ? 0.92 : 0.45))
      .attr("stroke", (d) => (d.id === activeSegId ? "#ffffff" : SEG_COLORS[d.id]))
      .attr("stroke-width", (d) => (d.id === activeSegId ? 2 : 1));
    const sel = rects.find((r) => r.id === activeSegId) || rects[4];
    detail.html(
      `<strong>${sel.label}</strong> (${sel.bytes.toLocaleString()} bytes, ${(sel.bytes / 1024).toFixed(2)} KB, ${sel.pct}% of bundle): ${sel.note}. <a href="${sel.section}">Jump to section</a>`
    );
  }

  stage.html("");
  const svg = stage
    .append("svg")
    .attr("viewBox", `0 0 ${W} ${H}`)
    .attr("role", "img")
    .attr("aria-label", "Proportional byte budget of the 114,254-byte CBSX v6 model file");

  const encStart = rects.find((r) => r.id === "tok_emb").x;
  const encEnd = rects.find((r) => r.id === "mlp_head");
  const encMid = Math.max(padX + 68, Math.min(W - padX - 135, (encStart + encEnd.x + encEnd.w) / 2));
  const gbdtRect = rects.find((r) => r.id === "gbdt");
  const gbdtMid = Math.min(W - padX - (mob ? 56 : 98), gbdtRect.x + gbdtRect.w / 2);

  svg
    .append("text")
    .attr("x", encMid)
    .attr("y", 18)
    .attr("text-anchor", "middle")
    .attr("fill", "#34d399")
    .attr("font-family", "monospace")
    .attr("font-size", mob ? 9 : 11)
    .attr("font-weight", 700)
    .text(mob ? "Neural: 57.1 KB (51%)" : "INT8 Neural Encoder: 58,436 B (57.1 KB · 51.1%)");

  svg
    .append("text")
    .attr("x", gbdtMid)
    .attr("y", 18)
    .attr("text-anchor", "middle")
    .attr("fill", "#fbbf24")
    .attr("font-family", "monospace")
    .attr("font-size", mob ? 9 : 11)
    .attr("font-weight", 700)
    .text(mob ? "GBDT: 53.0 KB (48%)" : "Monotonic GBDT: 54,318 B (53.0 KB · 47.5%)");

  const g = svg.selectAll("g.seg").data(rects).join("g").attr("class", "seg").style("cursor", "pointer");

  g.append("rect")
    .attr("class", "seg-rect")
    .attr("x", (d) => d.x + 1)
    .attr("y", barY)
    .attr("width", (d) => Math.max(4, d.w - 2))
    .attr("height", barH)
    .attr("rx", 4)
    .attr("fill", (d) => SEG_COLORS[d.id] || "#38bdf8");

  g.filter((d) => d.w >= (mob ? 52 : 70))
    .append("text")
    .attr("x", (d) => d.x + d.w / 2)
    .attr("y", barY + barH / 2 + 4)
    .attr("text-anchor", "middle")
    .attr("fill", "#0b0f17")
    .attr("font-family", "monospace")
    .attr("font-size", mob ? 8.8 : 10.5)
    .attr("font-weight", 700)
    .text((d) => `${(d.bytes / 1024).toFixed(1)} KB`);

  svg
    .append("text")
    .attr("x", padX)
    .attr("y", barY + barH + 19)
    .attr("fill", "#93a3b8")
    .attr("font-family", "monospace")
    .attr("font-size", mob ? 8.6 : 10)
    .text(mob ? "0 B (Hdr + Subwords)" : "Byte 0 (Header 24 B + Subwords 1.44 KB)");

  svg
    .append("text")
    .attr("x", W - padX)
    .attr("y", barY + barH + 19)
    .attr("text-anchor", "end")
    .attr("fill", "#93a3b8")
    .attr("font-family", "monospace")
    .attr("font-size", mob ? 8.6 : 10)
    .text(mob ? "114,254 B (111.6 KB)" : "Byte 114,254 (111.58 KB total, strictly < 150 KB)");

  g.on("mouseenter", (evt, d) => {
    activeSegId = d.id;
    syncFig0Selection();
    showTip(
      evt,
      `<div class="tt-title">${d.label}</div>
       <div class="tt-row"><span>Exact size:</span><strong>${d.bytes.toLocaleString()} B (${(d.bytes / 1024).toFixed(2)} KB · ${d.pct}%)</strong></div>
       <div class="tt-sub">${d.note}</div>`
    );
  })
    .on("mousemove", moveTip)
    .on("mouseleave", hideTip)
    .on("click", (_, d) => {
      activeSegId = d.id;
      syncFig0Selection();
      const target = document.querySelector(d.section);
      if (target) target.scrollIntoView({ behavior: "smooth" });
    });

  syncFig0Selection();
}

// =============================================================================
// FIGURE 1: Peak-Syntax Windowing & 8 Byte-Geometry Scalars (Shannon Entropy)
// =============================================================================
let fig1Preset = "padded_sqli";
let fig1Text = sim.WINDOW_PRESETS.padded_sqli.text;

function renderFig1() {
  const presetsEl = d3.select("#fig1-win-presets");
  const inputEl = document.getElementById("fig1-win-input");
  const bannerEl = d3.select("#fig1-win-banner");
  const winSvgEl = d3.select("#fig1-win-svg");
  const geoSvgEl = d3.select("#fig1-geo-svg");
  if (presetsEl.empty() || !inputEl) return;

  const pKeys = Object.keys(sim.WINDOW_PRESETS);
  presetsEl
    .selectAll("button")
    .data(pKeys)
    .join("button")
    .attr("class", (k) => `btn ${fig1Preset === k ? "active" : ""}`)
    .text((k) => sim.WINDOW_PRESETS[k].label)
    .on("click", (_, k) => {
      fig1Preset = k;
      fig1Text = sim.WINDOW_PRESETS[k].text;
      inputEl.value = fig1Text;
      renderFig1();
    });

  if (inputEl.value !== fig1Text) inputEl.value = fig1Text;
  if (!inputEl.dataset.bound) {
    inputEl.dataset.bound = "1";
    inputEl.addEventListener("input", () => {
      fig1Preset = null;
      fig1Text = inputEl.value;
      renderFig1();
    });
  }

  const res = sim.computeLeafGeoScalars(fig1Text);
  const pk = res.peak;

  const presetObj = fig1Preset ? sim.WINDOW_PRESETS[fig1Preset] : null;
  const note = presetObj
    ? presetObj.explain
    : pk.usedPeakSnap
    ? `Peak-syntax detector spiked to score ${pk.bestScore} at byte ${pk.snappedTrigger} and snapped the 512-byte neural slice to bytes ${pk.sliceStart}..${pk.sliceEnd}.`
    : `Input is ${pk.totalBytes} bytes with peak density score ${pk.bestScore}. The encoder reads from byte 0..${pk.sliceEnd} with Shannon entropy ${res.entBits.toFixed(2)} bits/byte.`;

  const bannerCls =
    presetObj && presetObj.kind === "tradeoff_miss"
      ? "vb-bad"
      : presetObj && presetObj.kind === "benign"
      ? "vb-good"
      : pk.usedPeakSnap
      ? "vb-good"
      : "vb-warn";

  bannerEl
    .attr("class", `verdict-banner ${bannerCls}`)
    .html(
      `<strong>${pk.totalBytes} bytes</strong> | Peak window score: <strong>${pk.bestScore}</strong> | Neural slice: <code>bytes ${pk.sliceStart}..${pk.sliceEnd}</code> | Shannon entropy H = <strong>${res.entBits.toFixed(2)} bits/byte</strong>.<br/><span style="color:#b8c6d9">${note}</span>`
    );

  // Chart A: Syntax Density Curve across Byte Offsets
  const mob = isMobile();
  const W = mob ? 380 : 780;
  const H = 188;
  const padL = 44;
  const padR = 16;
  const padT = 26;
  const padB = 34;

  winSvgEl.html("");
  const svg = winSvgEl
    .append("svg")
    .attr("viewBox", `0 0 ${W} ${H}`)
    .attr("role", "img")
    .attr("aria-label", "128-byte sliding syntax density score along the input byte stream");

  const maxX = Math.max(160, pk.totalBytes);
  const maxY = Math.max(36, d3.max(pk.windows, (d) => d.score) * 1.18);
  const x = d3.scaleLinear().domain([0, maxX]).range([padL, W - padR]);
  const y = d3.scaleLinear().domain([0, maxY]).range([H - padB, padT]);

  svg
    .append("line")
    .attr("x1", padL)
    .attr("x2", W - padR)
    .attr("y1", y(18))
    .attr("y2", y(18))
    .attr("stroke", "#f59e0b")
    .attr("stroke-dasharray", "4,4")
    .attr("opacity", 0.7);
  svg
    .append("text")
    .attr("x", W - padR - 4)
    .attr("y", y(18) - 4)
    .attr("text-anchor", "end")
    .attr("fill", "#fbbf24")
    .attr("font-family", "monospace")
    .attr("font-size", mob ? 8.5 : 9.5)
    .text(mob ? "Snap >= 18" : "Snap threshold (score >= 18)");

  // Naive front 160 B box
  svg
    .append("rect")
    .attr("x", x(0))
    .attr("y", padT)
    .attr("width", Math.max(2, x(Math.min(maxX, 160)) - x(0)))
    .attr("height", H - padT - padB)
    .attr("fill", "rgba(239,68,68,0.08)")
    .attr("stroke", "rgba(239,68,68,0.45)")
    .attr("stroke-dasharray", "3,3");
  svg
    .append("text")
    .attr("x", x(0) + 4)
    .attr("y", padT + 12)
    .attr("fill", "#fca5a5")
    .attr("font-family", "monospace")
    .attr("font-size", mob ? 8.4 : 9.2)
    .text("Naive 0..160 B");

  // Snapped 512 B window highlight
  const isMiss = presetObj && presetObj.kind === "tradeoff_miss";
  svg
    .append("rect")
    .attr("x", x(pk.sliceStart))
    .attr("y", padT)
    .attr("width", Math.max(6, x(pk.sliceEnd) - x(pk.sliceStart)))
    .attr("height", H - padT - padB)
    .attr("fill", isMiss ? "rgba(239,68,68,0.14)" : "rgba(16,185,129,0.14)")
    .attr("stroke", isMiss ? "#ef4444" : "#10b981")
    .attr("stroke-width", 1.5);
  svg
    .append("text")
    .attr("x", Math.min(W - padR - 4, Math.max(padL + 4, x(pk.sliceStart) + 5)))
    .attr("y", padT + 25)
    .attr("text-anchor", x(pk.sliceStart) > W - 150 ? "end" : "start")
    .attr("fill", isMiss ? "#f87171" : "#34d399")
    .attr("font-family", "monospace")
    .attr("font-size", mob ? 8.5 : 9.5)
    .attr("font-weight", 700)
    .text(`v12 slice (${pk.sliceStart}..${pk.sliceEnd} B)`);

  const area = d3
    .area()
    .x((d) => x(d.mid))
    .y0(H - padB)
    .y1((d) => y(d.score))
    .curve(d3.curveMonotoneX);
  const line = d3
    .line()
    .x((d) => x(d.mid))
    .y((d) => y(d.score))
    .curve(d3.curveMonotoneX);

  svg.append("path").datum(pk.windows).attr("d", area).attr("fill", "rgba(56,189,248,0.18)");
  svg.append("path").datum(pk.windows).attr("d", line).attr("fill", "none").attr("stroke", "#38bdf8").attr("stroke-width", 2.2);

  svg
    .selectAll("circle.wpt")
    .data(pk.windows)
    .join("circle")
    .attr("class", "wpt")
    .attr("cx", (d) => x(d.mid))
    .attr("cy", (d) => y(d.score))
    .attr("r", (d) => (d.start === pk.bestPos ? 5 : 2.8))
    .attr("fill", (d) => (d.start === pk.bestPos ? (isMiss ? "#ef4444" : "#10b981") : "#38bdf8"))
    .attr("stroke", "#0c0f14")
    .attr("stroke-width", 1)
    .on("mouseenter", (evt, d) =>
      showTip(
        evt,
        `<div class="tt-title">128 B Window (${d.start}..${d.end} B)</div>
         <div class="tt-row"><span>Trigger density score:</span><strong>${d.score}</strong></div>`
      )
    )
    .on("mousemove", moveTip)
    .on("mouseleave", hideTip);

  svg
    .append("g")
    .attr("transform", `translate(0,${H - padB})`)
    .call(d3.axisBottom(x).ticks(mob ? 4 : 7).tickFormat((d) => `${d} B`))
    .call((g) => g.selectAll("text").attr("fill", "#93a3b8").attr("font-family", "monospace").attr("font-size", 9.2))
    .call((g) => g.selectAll("path,line").attr("stroke", "#334155"));

  svg
    .append("g")
    .attr("transform", `translate(${padL},0)`)
    .call(d3.axisLeft(y).ticks(4))
    .call((g) => g.selectAll("text").attr("fill", "#93a3b8").attr("font-family", "monospace").attr("font-size", 9.2))
    .call((g) => g.selectAll("path,line").attr("stroke", "#334155"));

  svg
    .append("text")
    .attr("x", mob ? 8 : padL + 4)
    .attr("y", 14)
    .attr("fill", "#cbd5e1")
    .attr("font-size", mob ? 9.6 : 10.5)
    .attr("font-weight", 700)
    .text(mob ? "Sliding 128 B Trigger Score (stride 32 B)" : "Sliding 128-Byte Syntax Density Score (stride 32 B)");

  // Chart B: 8 Pure Byte-Geometry Scalars (mobile-safe margins)
  const gW = mob ? 380 : 780;
  const rowH = 26;
  const gH = 30 + res.scalars.length * rowH + 8;
  const lblX = mob ? 124 : 210;
  const barX0 = lblX + 10;
  const barX1 = gW - (mob ? 98 : 118);
  const bx = d3.scaleLinear().domain([0, 1]).range([barX0, barX1]);

  geoSvgEl.html("");
  const gsvg = geoSvgEl
    .append("svg")
    .attr("viewBox", `0 0 ${gW} ${gH}`)
    .attr("role", "img")
    .attr("aria-label", "Eight pure byte-geometry scalars fed into the neural encoder");

  gsvg
    .append("text")
    .attr("x", mob ? 6 : barX0)
    .attr("y", 15)
    .attr("fill", "#cbd5e1")
    .attr("font-size", mob ? 9.6 : 10.5)
    .attr("font-weight", 700)
    .text(mob ? "8 Byte-Geometry Scalars (No CRS Rule Scores)" : "8 Independent Byte-Geometry Scalars (No CRS Rule Scores Enter Neural Head)");

  res.scalars.forEach((sc, i) => {
    const cy = 28 + i * rowH;
    const isBenignHint = sc.key === "looks_auth" || sc.key === "looks_prose";
    const col = isBenignHint ? "#10b981" : sc.key === "entropy" ? "#8b5cf6" : "#38bdf8";

    gsvg
      .append("text")
      .attr("x", lblX)
      .attr("y", cy + 14)
      .attr("text-anchor", "end")
      .attr("fill", "#cbd5e1")
      .attr("font-size", mob ? 8.8 : 11)
      .text(mob ? sc.label.replace(" ln(1+L)/8", "").replace(" H/6", "").replace(" (of 7)", "") : sc.label);

    gsvg
      .append("rect")
      .attr("x", barX0)
      .attr("y", cy + 4)
      .attr("width", barX1 - barX0)
      .attr("height", 13)
      .attr("rx", 3)
      .attr("fill", "#1a2232");

    gsvg
      .append("rect")
      .attr("x", barX0)
      .attr("y", cy + 4)
      .attr("width", Math.max(2, bx(sc.value) - barX0))
      .attr("height", 13)
      .attr("rx", 3)
      .attr("fill", col);

    gsvg
      .append("text")
      .attr("x", barX1 + 6)
      .attr("y", cy + 14)
      .attr("fill", "#e2e8f0")
      .attr("font-family", "monospace")
      .attr("font-size", mob ? 8.6 : 10)
      .text(`${sc.value.toFixed(2)} (${sc.raw})`);
  });
}

// =============================================================================
// FIGURE 2: Live Real-Subword Tokenizer & Channel Addition (vocab = 384)
// =============================================================================
let fig2Preset = "xss";
let fig2Text = sim.TOKENIZER_PRESETS.xss.text;
let fig2Chan = 3;

function renderFig2() {
  const presetsEl = d3.select("#fig2-tok-presets");
  const inputEl = document.getElementById("fig2-tok-input");
  const chanEl = d3.select("#fig2-chan-pills");
  const statsEl = d3.select("#fig2-tok-stats");
  const stripEl = d3.select("#fig2-tok-strip");
  if (presetsEl.empty() || !inputEl) return;

  presetsEl
    .selectAll("button")
    .data(Object.keys(sim.TOKENIZER_PRESETS))
    .join("button")
    .attr("class", (k) => `btn ${fig2Preset === k ? "active" : ""}`)
    .text((k) => sim.TOKENIZER_PRESETS[k].label)
    .on("click", (_, k) => {
      fig2Preset = k;
      fig2Text = sim.TOKENIZER_PRESETS[k].text;
      inputEl.value = fig2Text;
      renderFig2();
    });

  if (inputEl.value !== fig2Text) inputEl.value = fig2Text;
  if (!inputEl.dataset.bound) {
    inputEl.dataset.bound = "1";
    inputEl.addEventListener("input", () => {
      fig2Preset = null;
      fig2Text = inputEl.value;
      renderFig2();
    });
  }

  chanEl
    .selectAll("button")
    .data(sim.CHANNELS_V12)
    .join("button")
    .attr("class", (c) => `btn ${fig2Chan === c.id ? "active" : ""}`)
    .text((c) => c.label)
    .on("click", (_, c) => {
      fig2Chan = c.id;
      renderFig2();
    });

  const tok = sim.tokenizeV12(fig2Text, DATA.subwords, 96);
  const activeChan = sim.CHANNELS_V12[fig2Chan];

  statsEl.html(`
    <div class="metric-tile">
      <div class="mt-lbl">Input Bytes → Tokens</div>
      <div class="mt-val accent">${tok.inputBytes} B → ${tok.tokens.length} / 96</div>
      <div class="mt-sub">${tok.compressionRatio}× byte compression</div>
    </div>
    <div class="metric-tile">
      <div class="mt-lbl">Learned Subword Hits</div>
      <div class="mt-val good">${tok.subwordHits}</div>
      <div class="mt-sub">Matched from real 256-entry table</div>
    </div>
    <div class="metric-tile">
      <div class="mt-lbl">Collapsed Non-ASCII</div>
      <div class="mt-val" style="color:#c4b5fd">${tok.nonAsciiHits}</div>
      <div class="mt-sub">Mapped cleanly to ID 1 (no aliasing)</div>
    </div>
    <div class="metric-tile">
      <div class="mt-lbl">Initial Embedding Vector</div>
      <div class="mt-val" style="font-size:0.95rem">E_tok[id] + E_chan[${activeChan.id}]</div>
      <div class="mt-sub">${activeChan.desc}</div>
    </div>
  `);

  stripEl.html(
    tok.tokens
      .map((t) => {
        const display = t.kind === "non_ascii" ? t.short : t.text === " " ? "SPC" : t.text === "\n" ? "\\n" : t.text;
        const title =
          t.kind === "subword"
            ? `Learned subword ID ${t.id} (bytes ${t.startByte}..${t.endByte})`
            : t.kind === "non_ascii"
            ? `${t.text} → collapsed to token ID 1`
            : `Single ASCII byte ID ${t.id}`;
        return `<span class="tok-pill tok-${t.kind}" title="${escHtml(title)}"><span>${escHtml(display)}</span><span class="tok-id">${t.id}</span></span>`;
      })
      .join("")
  );
}

// =============================================================================
// FIGURE 3: Interactive Dilated Causal Receptive Field Tree (Break it first!)
// =============================================================================
const SAMPLE_SEQ_TOKENS = [
  "1", "'", " ", "o", "r", " ", "a", "a", "a", "a", "a", "a", "a", "a", "a", "a",
  "a", "a", "a", "a", "a", "a", "a", "a", " ", "u", "n", "i", "o", "n", " ", "s",
  "e", "l", "e", "c", "t", " ", "1", ",", "2", "-", "-"
];
let fig3Dilated = false; // Break it first! User toggles to FastSyntax Dilated to fix it
let fig3TargetT = 36;

function renderFig3() {
  const tog = d3.select("#fig3-rf-toggle");
  const slider = document.getElementById("fig3-rf-slider");
  const valEl = d3.select("#fig3-rf-val");
  const banner = d3.select("#fig3-rf-banner");
  const stage = d3.select("#fig3-rf-svg");
  if (tog.empty() || !slider || stage.empty()) return;

  tog
    .selectAll("button")
    .data([
      [false, "Naive Undilated (d=1,1,1 · RF=13)"],
      [true, "FastSyntax Dilated (d=1,3,9 · RF=53)"],
    ])
    .join("button")
    .attr("class", (d) => `btn ${fig3Dilated === d[0] ? "active" : ""}`)
    .text((d) => d[1])
    .on("click", (_, d) => {
      fig3Dilated = d[0];
      renderFig3();
    });

  slider.max = String(SAMPLE_SEQ_TOKENS.length - 1);
  slider.value = String(fig3TargetT);
  if (!slider.dataset.bound) {
    slider.dataset.bound = "1";
    slider.addEventListener("input", () => {
      fig3TargetT = Number(slider.value);
      renderFig3();
    });
  }

  const dilations = fig3Dilated ? [1, 3, 9] : [1, 1, 1];
  const rf = sim.computeReceptiveField(SAMPLE_SEQ_TOKENS.length, fig3TargetT, 5, dilations);
  valEl.text(`token t = ${rf.targetT} ("${SAMPLE_SEQ_TOKENS[rf.targetT]}")`);

  const seesQuote = rf.active[0].includes(1);
  const seesSelect = rf.active[0].includes(36) || rf.targetT === 36;
  banner
    .attr("class", `verdict-banner ${fig3Dilated && seesQuote ? "vb-good" : !fig3Dilated && !seesQuote ? "vb-bad" : "vb-warn"}`)
    .html(
      fig3Dilated
        ? `<strong>Dilations [1, 3, 9] → Receptive field = ${rf.theoreticalRf} tokens.</strong> From output token <code>t=${rf.targetT}</code>, the network connects back across <strong>${rf.spanCovered}</strong> tokens (reaching ${seesQuote ? "all the way back to the opening quote at t=1!" : `token t=${rf.active[0][0]}`}). Same parameter count as undilated, zero quadratic attention.`
        : `<strong>Undilated [1, 1, 1] → Receptive field = only ${rf.theoreticalRf} tokens.</strong> From output token <code>t=${rf.targetT}</code>, visibility stops at token <code>t=${rf.active[0][0]}</code>. ${!seesQuote && seesSelect ? "It cannot connect the quote breakout at t=1 to SELECT across 18 bytes of filler! Click FastSyntax Dilated above to see the fix." : "Drag t to 36 (the end of SELECT) to watch the quote breakout vanish."}`
    );

  const mob = isMobile();
  const W = mob ? 420 : 820;
  const H = 290;
  const padL = mob ? 48 : 112;
  const padR = 16;
  const N = SAMPLE_SEQ_TOKENS.length;
  const x = d3.scaleLinear().domain([0, N - 1]).range([padL, W - padR]);
  const layerY = [240, 178, 114, 48];
  const layerNames = [
    mob ? "Input" : "Input Tokens",
    mob ? `B1 d=${dilations[0]}` : `Block 1 (d=${dilations[0]})`,
    mob ? `B2 d=${dilations[1]}` : `Block 2 (d=${dilations[1]})`,
    mob ? `B3 d=${dilations[2]}` : `Block 3 (d=${dilations[2]})`,
  ];

  stage.html("");
  const svg = stage
    .append("svg")
    .attr("viewBox", `0 0 ${W} ${H}`)
    .attr("role", "img")
    .attr("aria-label", "Dilated causal 1D convolution receptive field tree");

  layerY.forEach((ly, li) => {
    svg
      .append("text")
      .attr("x", padL - 10)
      .attr("y", ly + 4)
      .attr("text-anchor", "end")
      .attr("fill", li === 3 ? "#38bdf8" : "#93a3b8")
      .attr("font-family", "monospace")
      .attr("font-size", mob ? 8.5 : 10)
      .attr("font-weight", li === 3 ? 700 : 500)
      .text(layerNames[li]);
  });

  const edgeCols = ["#10b981", "#38bdf8", "#a78bfa"];
  svg
    .selectAll("line.rf-edge")
    .data(rf.edges)
    .join("line")
    .attr("class", "rf-edge")
    .attr("x1", (d) => x(d.fromPos))
    .attr("y1", (d) => layerY[d.fromLayer])
    .attr("x2", (d) => x(d.toPos))
    .attr("y2", (d) => layerY[d.toLayer])
    .attr("stroke", (d) => edgeCols[d.fromLayer])
    .attr("stroke-width", (d) => (d.toLayer === 3 ? 1.8 : d.toLayer === 2 ? 1.15 : 0.75))
    .attr("opacity", (d) => (d.toLayer === 3 ? 0.9 : d.toLayer === 2 ? 0.45 : 0.25));

  for (let li = 0; li < 4; li++) {
    const actSet = new Set(rf.active[li]);
    const nodes = d3.range(N).map((i) => ({ i, active: actSet.has(i), isTarget: li === 3 && i === rf.targetT }));
    svg
      .selectAll(`circle.l${li}`)
      .data(nodes)
      .join("circle")
      .attr("class", `l${li}`)
      .attr("cx", (d) => x(d.i))
      .attr("cy", layerY[li])
      .attr("r", (d) => (d.isTarget ? 6 : li === 3 ? 3.5 : d.active ? 3.8 : 2.3))
      .attr("fill", (d) => {
        if (d.isTarget) return "#38bdf8";
        if (li === 3) return "#1e3a5f";
        if (li === 0 && d.i === 1) return d.active ? "#ef4444" : "#7f1d1d";
        if (d.active) return li === 0 ? "#10b981" : "#e2e8f0";
        return "#243044";
      })
      .attr("stroke", (d) => (d.isTarget ? "#ffffff" : li === 3 ? "#38bdf8" : "none"))
      .attr("stroke-width", (d) => (d.isTarget ? 1.6 : li === 3 ? 0.8 : 0))
      .style("pointer-events", "none");

    // Large invisible hit targets on top output row so clicking any position is effortless
    if (li === 3) {
      svg
        .selectAll("circle.l3-hit")
        .data(nodes)
        .join("circle")
        .attr("class", "l3-hit")
        .attr("cx", (d) => x(d.i))
        .attr("cy", layerY[3])
        .attr("r", 9)
        .attr("fill", "transparent")
        .style("cursor", "pointer")
        .on("click", (_, d) => {
          fig3TargetT = d.i;
          renderFig3();
        });
    }
  }

  SAMPLE_SEQ_TOKENS.forEach((ch, i) => {
    const isHit = rf.active[0].includes(i);
    const isQuote = i === 1;
    const isSql = i >= 25 && i <= 36;
    svg
      .append("text")
      .attr("x", x(i))
      .attr("y", 262)
      .attr("text-anchor", "middle")
      .attr("font-family", "monospace")
      .attr("font-size", mob ? 8 : 10)
      .attr("font-weight", isQuote || isSql ? 700 : 400)
      .attr("fill", isQuote ? (isHit ? "#f87171" : "#7f1d1d") : isSql ? (isHit ? "#34d399" : "#475569") : isHit ? "#cbd5e1" : "#475569")
      .text(ch === " " ? "·" : ch);
  });

  svg
    .append("text")
    .attr("x", x(1))
    .attr("y", 279)
    .attr("text-anchor", "start")
    .attr("fill", seesQuote ? "#f87171" : "#94a3b8")
    .attr("font-family", "monospace")
    .attr("font-size", 9)
    .text(seesQuote ? "quote (seen)" : "quote (blind!)");

  svg
    .append("text")
    .attr("x", x(31))
    .attr("y", 279)
    .attr("text-anchor", "middle")
    .attr("fill", "#34d399")
    .attr("font-family", "monospace")
    .attr("font-size", 9)
    .text("UNION SELECT (click top row to move t)");
}

// =============================================================================
// FIGURE 4: GLU Dimmer Gate + Dual Pooling (Clean Header Readouts + Y Labels)
// =============================================================================
let fig4SignalA = 2.4;
let fig4GateB = 1.5;
let fig4ProseN = 36;

function renderFig4() {
  const sA = document.getElementById("fig4-glu-a");
  const sB = document.getElementById("fig4-glu-b");
  const sP = document.getElementById("fig4-prose-slider");
  if (!sA || !sB || !sP) return;

  if (!sA.dataset.bound) {
    sA.dataset.bound = "1";
    sA.addEventListener("input", () => {
      fig4SignalA = Number(sA.value);
      renderFig4();
    });
    sB.addEventListener("input", () => {
      fig4GateB = Number(sB.value);
      renderFig4();
    });
    sP.addEventListener("input", () => {
      fig4ProseN = Number(sP.value);
      renderFig4();
    });
  }

  d3.select("#fig4-glu-a-val").text(`a = ${fig4SignalA.toFixed(1)}`);
  d3.select("#fig4-glu-b-val").text(`b = ${fig4GateB.toFixed(1)}`);
  d3.select("#fig4-prose-val").text(`${fig4ProseN} decoy words`);

  // Panel A: GLU Gate Sigmoid Curve (status strip cleanly above plot area!)
  const gluStage = d3.select("#fig4-glu-svg");
  const W1 = 360;
  const H1 = 224;
  const pL = 48;
  const pR = 14;
  const pT = 30;
  const pB = 34;

  const curve = sim.computeGluCurve(fig4SignalA);
  const sigB = sim.sigmoid(fig4GateB);
  const gluOut = fig4SignalA * sigB;

  const x1 = d3.scaleLinear().domain([-6, 6]).range([pL, W1 - pR]);
  const y1 = d3.scaleLinear().domain([-4.2, 4.2]).range([H1 - pB, pT]);

  gluStage.html("");
  const svg1 = gluStage
    .append("svg")
    .attr("viewBox", `0 0 ${W1} ${H1}`)
    .attr("role", "img")
    .attr("aria-label", "Gated Linear Unit output a times sigmoid of b");

  svg1
    .append("text")
    .attr("x", pL)
    .attr("y", 15)
    .attr("fill", "#34d399")
    .attr("font-family", "monospace")
    .attr("font-size", 9.8)
    .attr("font-weight", 700)
    .text(`σ(${fig4GateB.toFixed(1)}) = ${sigB.toFixed(3)}  →  a·σ(b) = ${gluOut.toFixed(2)}`);

  svg1.append("line").attr("x1", pL).attr("x2", W1 - pR).attr("y1", y1(0)).attr("y2", y1(0)).attr("stroke", "#334155");
  svg1.append("line").attr("x1", x1(0)).attr("x2", x1(0)).attr("y1", pT).attr("y2", H1 - pB).attr("stroke", "#334155").attr("stroke-dasharray", "3,3");

  const lineOut = d3.line().x((d) => x1(d.b)).y((d) => y1(d.out));
  svg1.append("path").datum(curve).attr("d", lineOut).attr("fill", "none").attr("stroke", "#10b981").attr("stroke-width", 2.4);
  svg1.append("circle").attr("cx", x1(fig4GateB)).attr("cy", y1(gluOut)).attr("r", 6).attr("fill", "#38bdf8").attr("stroke", "#fff").attr("stroke-width", 1.6);

  svg1
    .append("g")
    .attr("transform", `translate(0,${H1 - pB})`)
    .call(d3.axisBottom(x1).ticks(5))
    .call((g) => g.selectAll("text").attr("fill", "#93a3b8").attr("font-family", "monospace").attr("font-size", 9))
    .call((g) => g.selectAll("path,line").attr("stroke", "#334155"));

  svg1
    .append("g")
    .attr("transform", `translate(${pL},0)`)
    .call(d3.axisLeft(y1).ticks(5))
    .call((g) => g.selectAll("text").attr("fill", "#93a3b8").attr("font-family", "monospace").attr("font-size", 9))
    .call((g) => g.selectAll("path,line").attr("stroke", "#334155"));

  svg1.append("text").attr("x", (pL + W1 - pR) / 2).attr("y", H1 - 4).attr("text-anchor", "middle").attr("fill", "#93a3b8").attr("font-size", 9.4).text("Gate logit b (negative closes, positive opens)");
  svg1.append("text").attr("x", 13).attr("y", (pT + H1 - pB) / 2).attr("text-anchor", "middle").attr("fill", "#93a3b8").attr("font-size", 9.4).attr("transform", `rotate(-90 13 ${(pT + H1 - pB) / 2})`).text("GLU output");

  // Panel B: Pooling Dilution Curve (legend cleanly in top header strip above pT!)
  const poolStage = d3.select("#fig4-pool-svg");
  const poolPts = d3.range(0, 81, 4).map((n) => sim.simulatePoolingDilution(n));
  const curPool = sim.simulatePoolingDilution(fig4ProseN);

  const pT2 = 38;
  const x2 = d3.scaleLinear().domain([0, 80]).range([pL, W1 - pR]);
  const y2 = d3.scaleLinear().domain([-0.6, 4.8]).range([H1 - pB, pT2]);

  poolStage.html("");
  const svg2 = poolStage
    .append("svg")
    .attr("viewBox", `0 0 ${W1} ${H1}`)
    .attr("role", "img")
    .attr("aria-label", "Global Max and Softmax Attention pooling resist polite prose dilution while Average pooling collapses");

  // Top readout strip (zero collisions even at N = 0!)
  svg2.append("text").attr("x", pL).attr("y", 13).attr("fill", "#34d399").attr("font-family", "monospace").attr("font-size", 9).attr("font-weight", 700).text(`Max: ${curPool.maxVal.toFixed(2)}`);
  svg2.append("text").attr("x", pL + 78).attr("y", 13).attr("fill", "#38bdf8").attr("font-family", "monospace").attr("font-size", 9).attr("font-weight", 700).text(`Attn: ${curPool.attnVal.toFixed(2)} (${curPool.attnMassOnAttackPct}%)`);
  svg2.append("text").attr("x", pL).attr("y", 27).attr("fill", "#f87171").attr("font-family", "monospace").attr("font-size", 9).attr("font-weight", 700).text(`Naive Avg: ${curPool.avgVal.toFixed(2)} ${curPool.avgVal < 0.8 ? "(diluted!)" : ""}`);

  svg2.append("line").attr("x1", pL).attr("x2", W1 - pR).attr("y1", y2(0)).attr("y2", y2(0)).attr("stroke", "#334155");
  svg2.append("line").attr("x1", x2(fig4ProseN)).attr("x2", x2(fig4ProseN)).attr("y1", pT2).attr("y2", H1 - pB).attr("stroke", "#475569").attr("stroke-dasharray", "3,3");

  const mkLine = (field) => d3.line().x((d) => x2(d.numProseTokens)).y((d) => y2(d[field]));
  svg2.append("path").datum(poolPts).attr("d", mkLine("maxVal")).attr("fill", "none").attr("stroke", "#10b981").attr("stroke-width", 2.2);
  svg2.append("path").datum(poolPts).attr("d", mkLine("attnVal")).attr("fill", "none").attr("stroke", "#38bdf8").attr("stroke-width", 2.2);
  svg2.append("path").datum(poolPts).attr("d", mkLine("avgVal")).attr("fill", "none").attr("stroke", "#ef4444").attr("stroke-width", 2.2).attr("stroke-dasharray", "5,4");

  [
    { v: curPool.maxVal, c: "#10b981" },
    { v: curPool.attnVal, c: "#38bdf8" },
    { v: curPool.avgVal, c: "#ef4444" },
  ].forEach((pt) => {
    svg2.append("circle").attr("cx", x2(fig4ProseN)).attr("cy", y2(pt.v)).attr("r", 4.5).attr("fill", pt.c).attr("stroke", "#0c0f14").attr("stroke-width", 1.2);
  });

  svg2
    .append("g")
    .attr("transform", `translate(0,${H1 - pB})`)
    .call(d3.axisBottom(x2).ticks(5))
    .call((g) => g.selectAll("text").attr("fill", "#93a3b8").attr("font-family", "monospace").attr("font-size", 9))
    .call((g) => g.selectAll("path,line").attr("stroke", "#334155"));

  svg2
    .append("g")
    .attr("transform", `translate(${pL},0)`)
    .call(d3.axisLeft(y2).ticks(5))
    .call((g) => g.selectAll("text").attr("fill", "#93a3b8").attr("font-family", "monospace").attr("font-size", 9))
    .call((g) => g.selectAll("path,line").attr("stroke", "#334155"));

  svg2.append("text").attr("x", (pL + W1 - pR) / 2).attr("y", H1 - 4).attr("text-anchor", "middle").attr("fill", "#93a3b8").attr("font-size", 9.4).text("Appended harmless prose tokens (N)");
  svg2.append("text").attr("x", 13).attr("y", (pT2 + H1 - pB) / 2).attr("text-anchor", "middle").attr("fill", "#93a3b8").attr("font-size", 9.4).attr("transform", `rotate(-90 13 ${(pT2 + H1 - pB) / 2})`).text("Pooled activation");
}

// =============================================================================
// FIGURE 5: Symmetric Per-Channel vs. Per-Tensor INT8 (Real Pre-QAT FP32 Rows!)
// =============================================================================
let fig5Mode = "per_tensor"; // Break it first! Dragging outlier slider immediately crushes weights
let fig5Outlier = 4.0;

function renderFig5() {
  const tog = d3.select("#fig5-quant-toggle");
  const slider = document.getElementById("fig5-outlier-slider");
  const valEl = d3.select("#fig5-outlier-val");
  const metricsEl = d3.select("#fig5-quant-metrics");
  const stage = d3.select("#fig5-quant-svg");
  if (tog.empty() || !slider || stage.empty()) return;

  tog
    .selectAll("button")
    .data([
      ["per_tensor", "Per-Tensor INT8 (1 Shared Scale)"],
      ["per_channel", "FastSyntax Per-Channel INT8 (1/Row)"],
    ])
    .join("button")
    .attr("class", (d) => `btn ${fig5Mode === d[0] ? "active" : ""}`)
    .text((d) => d[1])
    .on("click", (_, d) => {
      fig5Mode = d[0];
      renderFig5();
    });

  slider.value = String(fig5Outlier);
  if (!slider.dataset.bound) {
    slider.dataset.bound = "1";
    slider.addEventListener("input", () => {
      fig5Outlier = Number(slider.value);
      renderFig5();
    });
  }
  valEl.text(`${fig5Outlier.toFixed(1)}× outlier`);

  // Compute exact quantization over ALL 96 real pre-QAT FP32 weights so Row 0 scale == 0.00263 exactly!
  const chSmallAll = DATA.sample_fc2.ch_small.weights;
  const chLargeAll = DATA.sample_fc2.ch_large.weights;
  const q = sim.simulateQuantization(chSmallAll, chLargeAll, fig5Outlier);
  const cur = fig5Mode === "per_channel" ? q.perChannel.small : q.perTensor.small;

  metricsEl.html(`
    <div class="metric-tile">
      <div class="mt-lbl">Row 0 Step Size (s)</div>
      <div class="mt-val ${fig5Mode === "per_channel" ? "good" : "warn"}">${cur.scale.toFixed(5)}</div>
      <div class="mt-sub">True 96-wt max_abs = ${q.maxSmall}</div>
    </div>
    <div class="metric-tile">
      <div class="mt-lbl">Signal-to-Noise (SNR)</div>
      <div class="mt-val ${cur.snrDb >= 35 ? "good" : cur.snrDb >= 24 ? "warn" : "bad"}">${cur.snrDb} dB</div>
      <div class="mt-sub">Higher dB = cleaner weights</div>
    </div>
    <div class="metric-tile">
      <div class="mt-lbl">Max Weight Error</div>
      <div class="mt-val ${cur.maxErr < 0.003 ? "good" : "bad"}">${cur.maxErr.toFixed(5)}</div>
      <div class="mt-sub">Mean abs error: ${cur.mae.toFixed(5)}</div>
    </div>
    <div class="metric-tile">
      <div class="mt-lbl">Weights Crushed to 0</div>
      <div class="mt-val ${cur.crushedToZero === 0 ? "good" : "bad"}">${cur.crushedToZero} / ${chSmallAll.length}</div>
      <div class="mt-sub">Non-zero Row 0 weights lost</div>
    </div>
  `);

  const mob = isMobile();
  const W = mob ? 380 : 780;
  const H = 228;
  const padL = 46;
  const padR = 14;
  const padT = 26;
  const padB = 34;
  const plotCount = 32;

  const x = d3.scaleBand().domain(d3.range(plotCount)).range([padL, W - padR]).padding(0.24);
  const y = d3.scaleLinear().domain([-0.36, 0.36]).range([H - padB, padT]);

  stage.html("");
  const svg = stage
    .append("svg")
    .attr("viewBox", `0 0 ${W} ${H}`)
    .attr("role", "img")
    .attr("aria-label", "True pre-quantization FP32 weights vs reconstructed INT8 weights on FastSyntax FC2 attack_logit channel");

  svg.append("line").attr("x1", padL).attr("x2", W - padR).attr("y1", y(0)).attr("y2", y(0)).attr("stroke", "#475569");

  const rows = chSmallAll.slice(0, plotCount).map((w, i) => ({
    i,
    orig: w,
    recon: cur.recon[i],
    qi: cur.q[i],
    err: Math.abs(w - cur.recon[i]),
  }));

  svg
    .selectAll("rect.qbar")
    .data(rows)
    .join("rect")
    .attr("class", "qbar")
    .attr("x", (d) => x(d.i))
    .attr("y", (d) => Math.min(y(0), y(d.recon)))
    .attr("width", x.bandwidth())
    .attr("height", (d) => Math.max(1.5, Math.abs(y(d.recon) - y(0))))
    .attr("rx", 2)
    .attr("fill", fig5Mode === "per_channel" ? "#10b981" : "#f59e0b")
    .attr("fill-opacity", 0.65)
    .on("mouseenter", (evt, d) =>
      showTip(
        evt,
        `<div class="tt-title">FC2 attack_logit weight w[${d.i}]</div>
         <div class="tt-row"><span>Pre-QAT FP32:</span><strong>${d.orig.toFixed(5)}</strong></div>
         <div class="tt-row"><span>Stored INT8 q:</span><strong>${d.qi}</strong></div>
         <div class="tt-row"><span>Reconstructed:</span><strong>${d.recon.toFixed(5)}</strong></div>
         <div class="tt-row"><span>Rounding error:</span><strong>${d.err.toFixed(5)}</strong></div>`
      )
    )
    .on("mousemove", moveTip)
    .on("mouseleave", hideTip);

  svg
    .selectAll("line.qerr")
    .data(rows)
    .join("line")
    .attr("class", "qerr")
    .attr("x1", (d) => x(d.i) + x.bandwidth() / 2)
    .attr("x2", (d) => x(d.i) + x.bandwidth() / 2)
    .attr("y1", (d) => y(d.orig))
    .attr("y2", (d) => y(d.recon))
    .attr("stroke", "#ef4444")
    .attr("stroke-width", 1.8);

  svg
    .selectAll("circle.qorig")
    .data(rows)
    .join("circle")
    .attr("class", "qorig")
    .attr("cx", (d) => x(d.i) + x.bandwidth() / 2)
    .attr("cy", (d) => y(d.orig))
    .attr("r", 3)
    .attr("fill", "#ffffff")
    .attr("stroke", "#0c0f14")
    .attr("stroke-width", 0.9);

  svg
    .append("g")
    .attr("transform", `translate(${padL},0)`)
    .call(d3.axisLeft(y).ticks(5))
    .call((g) => g.selectAll("text").attr("fill", "#93a3b8").attr("font-family", "monospace").attr("font-size", 9.2))
    .call((g) => g.selectAll("path,line").attr("stroke", "#334155"));

  svg
    .append("text")
    .attr("x", mob ? 8 : padL + 4)
    .attr("y", 14)
    .attr("fill", "#cbd5e1")
    .attr("font-size", mob ? 9.4 : 10.5)
    .attr("font-weight", 700)
    .text(mob ? "FC2 Row 0 (32/96 wts): Dot=FP32 · Bar=INT8 · Red=Err" : "Real FC2 Row 0 (first 32 of 96 weights) · White dot = FP32 · Bar = INT8 · Red = Error");

  svg
    .append("text")
    .attr("x", (padL + W - padR) / 2)
    .attr("y", H - 7)
    .attr("text-anchor", "middle")
    .attr("fill", "#93a3b8")
    .attr("font-size", mob ? 8.6 : 9.5)
    .text(mob ? `Weight j (0..31) · Neighbor Row 4 max = ${q.maxLarge}` : `Weight index j (0..31 of 96) · Neighbor Row 4 (structured_api) max_abs = ${q.maxLarge}`);
}

// =============================================================================
// FIGURE 6: Illustrative Monotonic GBDT Surface + Real 8-Byte Tree #0 + Splits
// =============================================================================
let fig6Monotonic = false; // Break it first! Toggle to Monotonic to eliminate inversion pockets
let fig6Crs = 0.0;
let fig6ProbeAtk = 1.6;
let fig6ProbeProse = 0.4;

function renderFig6() {
  const tog = d3.select("#fig6-mono-toggle");
  const crsSlider = document.getElementById("fig6-crs-slider");
  const crsVal = d3.select("#fig6-crs-val");
  const hmStage = d3.select("#fig6-gbdt-svg");
  const traceEl = d3.select("#fig6-tree-trace");
  const splitsStage = d3.select("#fig6-splits-svg");
  if (tog.empty() || !crsSlider || hmStage.empty()) return;

  tog
    .selectAll("button")
    .data([
      [false, "Unconstrained Tree (Inversions)"],
      [true, "Monotonic (+1 Atk, -1 Prose)"],
    ])
    .join("button")
    .attr("class", (d) => `btn ${fig6Monotonic === d[0] ? "active" : ""}`)
    .text((d) => d[1])
    .on("click", (_, d) => {
      fig6Monotonic = d[0];
      renderFig6();
    });

  crsSlider.value = String(fig6Crs);
  if (!crsSlider.dataset.bound) {
    crsSlider.dataset.bound = "1";
    crsSlider.addEventListener("input", () => {
      fig6Crs = Number(crsSlider.value);
      renderFig6();
    });
  }
  crsVal.text(`CRS sensor = ${fig6Crs.toFixed(1)}`);

  const steps = 21;
  const grid = sim.buildGbdtSurfaceGrid(fig6Monotonic, fig6Crs, steps);
  const W = 360;
  const H = 310;
  const padL = 46;
  const padR = 16;
  const padT = 22;
  const padB = 42;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const cw = plotW / steps;
  const ch = plotH / steps;

  // Domain [-4.2, 4.2] aligns each cell center cleanly with xScale/yScale!
  const xScale = d3.scaleLinear().domain([-4.2, 4.2]).range([padL, W - padR]);
  const yScale = d3.scaleLinear().domain([-4.2, 4.2]).range([H - padB, padT]);
  const colScale = d3.scaleLinear().domain([0, 0.303, 0.55, 1]).range(["#065f46", "#d97706", "#ea580c", "#dc2626"]);

  hmStage.html("");
  const svg = hmStage
    .append("svg")
    .attr("viewBox", `0 0 ${W} ${H}`)
    .attr("role", "img")
    .attr("aria-label", "Illustrative 2D GBDT probability surface over neural attack logit and benign prose logit");

  svg
    .selectAll("rect.hcell")
    .data(grid)
    .join("rect")
    .attr("class", "hcell")
    .attr("x", (d) => padL + d.ix * cw)
    .attr("y", (d) => H - padB - (d.iy + 1) * ch)
    .attr("width", cw + 0.5)
    .attr("height", ch + 0.5)
    .attr("fill", (d) => colScale(d.prob))
    .style("cursor", "crosshair")
    .on("click", (_, d) => {
      fig6ProbeAtk = Number(d.zAtk.toFixed(2));
      fig6ProbeProse = Number(d.zProse.toFixed(2));
      renderFig6();
    })
    .on("mouseenter", (evt, d) =>
      showTip(
        evt,
        `<div class="tt-title">Click to trace Tree #0 here</div>
         <div class="tt-row"><span>Neural Attack Logit:</span><strong>${d.zAtk.toFixed(2)}</strong></div>
         <div class="tt-row"><span>Benign Prose Logit:</span><strong>${d.zProse.toFixed(2)}</strong></div>
         <div class="tt-row"><span>Surface P(attack):</span><strong>${(d.prob * 100).toFixed(1)}%</strong></div>`
      )
    )
    .on("mousemove", moveTip)
    .on("mouseleave", hideTip);

  const px = xScale(fig6ProbeAtk);
  const py = yScale(fig6ProbeProse);
  svg.append("line").attr("x1", px).attr("x2", px).attr("y1", padT).attr("y2", H - padB).attr("stroke", "#ffffff").attr("stroke-dasharray", "3,3").attr("opacity", 0.75);
  svg.append("line").attr("x1", padL).attr("x2", W - padR).attr("y1", py).attr("y2", py).attr("stroke", "#ffffff").attr("stroke-dasharray", "3,3").attr("opacity", 0.75);
  svg.append("circle").attr("cx", px).attr("cy", py).attr("r", 6).attr("fill", "#38bdf8").attr("stroke", "#ffffff").attr("stroke-width", 2);

  if (!fig6Monotonic) {
    svg.append("text").attr("x", xScale(1.6)).attr("y", yScale(1.45)).attr("text-anchor", "middle").attr("fill", "#ffffff").attr("font-family", "monospace").attr("font-size", 8.8).attr("font-weight", 700).text("Inversion dip!");
    svg.append("text").attr("x", xScale(-1.8)).attr("y", yScale(-2.25)).attr("text-anchor", "middle").attr("fill", "#ffffff").attr("font-family", "monospace").attr("font-size", 8.6).attr("font-weight", 700).text("False-alarm pocket!");
  }

  svg
    .append("g")
    .attr("transform", `translate(0,${H - padB})`)
    .call(d3.axisBottom(xScale).tickValues([-4, -2, 0, 2, 4]))
    .call((g) => g.selectAll("text").attr("fill", "#93a3b8").attr("font-family", "monospace").attr("font-size", 9))
    .call((g) => g.selectAll("path,line").attr("stroke", "#475569"));

  svg
    .append("g")
    .attr("transform", `translate(${padL},0)`)
    .call(d3.axisLeft(yScale).tickValues([-4, -2, 0, 2, 4]))
    .call((g) => g.selectAll("text").attr("fill", "#93a3b8").attr("font-family", "monospace").attr("font-size", 9))
    .call((g) => g.selectAll("path,line").attr("stroke", "#475569"));

  svg.append("text").attr("x", (padL + W - padR) / 2).attr("y", H - 6).attr("text-anchor", "middle").attr("fill", "#cbd5e1").attr("font-size", 10).text("Neural Attack Logit z_atk → (more suspicious)");
  svg.append("text").attr("x", 13).attr("y", (padT + H - padB) / 2).attr("text-anchor", "middle").attr("fill", "#cbd5e1").attr("font-size", 10).attr("transform", `rotate(-90 13 ${(padT + H - padB) / 2})`).text("Benign Prose Logit z_prose →");

  const probePoint = sim.evalGbdtSurfacePoint(fig6ProbeAtk, fig6ProbeProse, fig6Monotonic, fig6Crs);
  const verdict =
    probePoint.prob >= 0.55
      ? { txt: "403 BLOCK", cls: "bad" }
      : probePoint.prob >= 0.303
      ? { txt: "WATCH (log-only)", cls: "warn" }
      : { txt: "200 ALLOW", cls: "good" };

  // Populate ALL active features of literal Tree #0 (including f9, f19, f26) coherently!
  const featVec = {
    0: fig6ProbeAtk,
    1: fig6ProbeProse,
    5: fig6ProbeAtk - 0.5,
    6: fig6ProbeAtk - 1.2,
    7: fig6ProbeAtk - 1.5,
    9: fig6ProbeAtk - 1.8,
    16: fig6ProbeAtk - fig6ProbeProse,
    17: fig6ProbeAtk,
    19: fig6ProbeAtk > 0 ? 1.0 : 0.0,
    20: fig6ProbeProse,
    21: fig6ProbeProse - 0.4,
    26: Math.max(-2, Math.min(2, (fig6ProbeAtk - (-1.0)) / 10.0)),
    58: fig6Crs,
  };
  const walk = sim.walkTree0(DATA.tree0, featVec);
  traceEl.html(`
    <div style="margin-bottom:10px;font-size:0.82rem;color:#cbd5e1">
      Probe: <code>z_atk=${fig6ProbeAtk.toFixed(1)}</code>, <code>z_prose=${fig6ProbeProse.toFixed(1)}</code>, <code>CRS=${fig6Crs.toFixed(1)}</code> →
      Surface P = <strong class="${verdict.cls}">${(probePoint.prob * 100).toFixed(1)}%</strong> (${verdict.txt})
    </div>
    <div class="tree-path">
      ${walk.path
        .map((st, idx) =>
          st.isLeaf
            ? `<div class="tp-node tp-leaf"><strong>Leaf Node #${st.id}</strong> (8 B) → adds <strong>${st.leafVal >= 0 ? "+" : ""}${st.leafVal.toFixed(4)}</strong> to log-odds (summed across 260 trees from base_score = ${DATA.gbdt_base_score})</div>`
            : `<div class="tp-node">Depth ${idx} · Node #${st.id} (8 B): <strong>${st.featLabel}</strong> [f${st.feat}] = ${st.inputVal} ${st.branch} ${st.threshold} → Node #${st.nextId}</div>`
        )
        .join("")}
    </div>
  `);

  // Top-10 Real Split Counts across all 260 Trees (consistent color polarity + legend!)
  const mob = isMobile();
  const sW = mob ? 380 : 780;
  const sRowH = 24;
  const sH = 44 + DATA.top_splits.length * sRowH + 8;
  const sLblX = mob ? 148 : 225;
  const sX0 = sLblX + 10;
  const sX1 = sW - 76;
  const sx = d3.scaleLinear().domain([0, 380]).range([sX0, sX1]);

  splitsStage.html("");
  const ssvg = splitsStage
    .append("svg")
    .attr("viewBox", `0 0 ${sW} ${sH}`)
    .attr("role", "img")
    .attr("aria-label", "Top ten most frequently split features inside the 260-tree FastSyntax v12 GBDT");

  ssvg
    .append("text")
    .attr("x", mob ? 6 : sX0)
    .attr("y", 14)
    .attr("fill", "#cbd5e1")
    .attr("font-size", mob ? 9.5 : 10.5)
    .attr("font-weight", 700)
    .text(mob ? "Top-10 Split Features (260 Trees, 6,724 Nodes)" : "Actual Top-10 Split Features Inside checkbit-syntax-v12.cbsx (260 Trees, 6,724 Nodes)");

  // Inline polarity legend matching Fig 6A (Red = +1 Attack, Green = -1 Benign, Amber = CRS Rule)
  const legItems = [
    { x: mob ? 6 : sX0, col: "#ef4444", txt: "+1 Neural Attack" },
    { x: mob ? 126 : sX0 + 140, col: "#10b981", txt: "-1 Neural Benign" },
    { x: mob ? 248 : sX0 + 280, col: "#f59e0b", txt: "+1 CRS Rule" },
  ];
  legItems.forEach((li) => {
    ssvg.append("rect").attr("x", li.x).attr("y", 23).attr("width", 9).attr("height", 9).attr("rx", 2).attr("fill", li.col);
    ssvg.append("text").attr("x", li.x + 13).attr("y", 31).attr("fill", "#93a3b8").attr("font-family", "monospace").attr("font-size", mob ? 8.2 : 9.2).text(li.txt);
  });

  DATA.top_splits.forEach((sp, i) => {
    const cy = 42 + i * sRowH;
    const col = sp.source === "Rule Sensor" ? "#f59e0b" : sp.mono < 0 ? "#10b981" : "#ef4444";
    ssvg
      .append("text")
      .attr("x", sLblX)
      .attr("y", cy + 14)
      .attr("text-anchor", "end")
      .attr("fill", "#dbe4ef")
      .attr("font-size", mob ? 8.8 : 10.6)
      .text(mob ? sp.label.replace("Neural ", "").replace("Family ", "").replace("OWASP ", "") : sp.label);

    ssvg
      .append("rect")
      .attr("x", sX0)
      .attr("y", cy + 4)
      .attr("width", Math.max(4, sx(sp.splits) - sX0))
      .attr("height", 13)
      .attr("rx", 3)
      .attr("fill", col);

    ssvg
      .append("text")
      .attr("x", sx(sp.splits) + 6)
      .attr("y", cy + 14)
      .attr("fill", "#cbd5e1")
      .attr("font-family", "monospace")
      .attr("font-size", mob ? 8.6 : 9.4)
      .text(`${sp.splits} (${sp.mono > 0 ? "+1" : "-1"})`);
  });
}

// =============================================================================
// FIGURE 7: Real Suite E Platt Calibration, Threshold Scrubber & Bayes Precision
// =============================================================================
let fig7Tau = 0.55;
let fig7BaseRate = 0.1;

function renderFig7() {
  const tauSlider = document.getElementById("fig7-tau-slider");
  const piSlider = document.getElementById("fig7-pi-slider");
  const calStage = d3.select("#fig7-cal-svg");
  const rocStage = d3.select("#fig7-roc-svg");
  const cardsEl = d3.select("#fig7-bayes-cards");
  if (!tauSlider || !piSlider || calStage.empty()) return;

  if (!tauSlider.dataset.bound) {
    tauSlider.dataset.bound = "1";
    tauSlider.addEventListener("input", () => {
      fig7Tau = Number(tauSlider.value);
      renderFig7();
    });
    piSlider.addEventListener("input", () => {
      fig7BaseRate = Number(Math.pow(10, Number(piSlider.value)).toFixed(3));
      renderFig7();
    });
  }

  d3.select("#fig7-tau-val").text(`τ = ${fig7Tau.toFixed(2)}`);
  d3.select("#fig7-pi-val").text(fig7BaseRate < 1 ? `${fig7BaseRate.toFixed(2)}%` : `${fig7BaseRate.toFixed(1)}%`);

  const cal = DATA.suite_e_calibration;
  const op = sim.interpolateSuiteEAtThreshold(cal.threshold_curve, fig7Tau);
  const bayes = sim.computeBayesAlertMetrics(op.tpr, op.fpr, fig7BaseRate);

  cardsEl.html(`
    <div class="metric-tile">
      <div class="mt-lbl">Suite E Attack Catch (TPR)</div>
      <div class="mt-val good">${(op.tpr * 100).toFixed(1)}%</div>
      <div class="mt-sub">${bayes.caughtPer1kAttacks} / 1,000 attacks stopped</div>
    </div>
    <div class="metric-tile">
      <div class="mt-lbl">Suite E Benign FPR</div>
      <div class="mt-val ${op.fpr <= 0.03 ? "good" : op.fpr <= 0.06 ? "warn" : "bad"}">${(op.fpr * 100).toFixed(2)}%</div>
      <div class="mt-sub">${bayes.falseBlocksPer10k} false blocks / 10k benign</div>
    </div>
    <div class="metric-tile">
      <div class="mt-lbl">Bayes Alert Precision</div>
      <div class="mt-val ${bayes.precisionPct >= 25 ? "good" : bayes.precisionPct >= 5 ? "warn" : "bad"}">${bayes.precisionPct}%</div>
      <div class="mt-sub">At ${fig7BaseRate < 1 ? fig7BaseRate.toFixed(2) : fig7BaseRate.toFixed(1)}% live attack base rate</div>
    </div>
    <div class="metric-tile">
      <div class="mt-lbl">False Alarms / True Catch</div>
      <div class="mt-val ${bayes.falseAlarmsPerTrueCatch <= 3 ? "good" : bayes.falseAlarmsPerTrueCatch <= 20 ? "warn" : "bad"}">${bayes.falseAlarmsPerTrueCatch}</div>
      <div class="mt-sub">Why route watch-mode matters</div>
    </div>
  `);

  // Left Chart: Real Cold Blind Suite E Reliability Diagram
  const W = 360;
  const H = 244;
  const pL = 50;
  const pR = 14;
  const pT = 22;
  const pB = 36;
  const x = d3.scaleLinear().domain([0, 1]).range([pL, W - pR]);
  const y = d3.scaleLinear().domain([0, 1]).range([H - pB, pT]);

  calStage.html("");
  const svg1 = calStage
    .append("svg")
    .attr("viewBox", `0 0 ${W} ${H}`)
    .attr("role", "img")
    .attr("aria-label", "Cold Blind Suite E reliability diagram comparing raw GBDT vs Platt scaling");

  svg1.append("line").attr("x1", x(0)).attr("y1", y(0)).attr("x2", x(1)).attr("y2", y(1)).attr("stroke", "#475569").attr("stroke-dasharray", "4,4");

  const rawPts = cal.bins.filter((b) => b.raw_n >= 5);
  const calPts = cal.bins.filter((b) => b.cal_n >= 5);
  const lRaw = d3.line().x((d) => x(d.raw_pred)).y((d) => y(d.raw_emp));
  const lCal = d3.line().x((d) => x(d.cal_pred)).y((d) => y(d.cal_emp));

  svg1.append("path").datum(rawPts).attr("d", lRaw).attr("fill", "none").attr("stroke", "#f59e0b").attr("stroke-width", 1.8).attr("stroke-dasharray", "4,3");
  svg1.append("path").datum(calPts).attr("d", lCal).attr("fill", "none").attr("stroke", "#10b981").attr("stroke-width", 2.4);

  svg1
    .selectAll("circle.cbin")
    .data(calPts)
    .join("circle")
    .attr("class", "cbin")
    .attr("cx", (d) => x(d.cal_pred))
    .attr("cy", (d) => y(d.cal_emp))
    .attr("r", (d) => Math.max(3.5, Math.min(8, Math.sqrt(d.cal_n) * 0.22)))
    .attr("fill", "#10b981")
    .attr("stroke", "#0c0f14")
    .attr("stroke-width", 1.2)
    .on("mouseenter", (evt, d) =>
      showTip(
        evt,
        `<div class="tt-title">Platt Bin (n=${d.cal_n} Suite E reqs)</div>
         <div class="tt-row"><span>Mean predicted P:</span><strong>${(d.cal_pred * 100).toFixed(1)}%</strong></div>
         <div class="tt-row"><span>Actual attack %:</span><strong>${(d.cal_emp * 100).toFixed(1)}%</strong></div>`
      )
    )
    .on("mousemove", moveTip)
    .on("mouseleave", hideTip);

  svg1.append("text").attr("x", pL + 6).attr("y", pT + 11).attr("fill", "#34d399").attr("font-family", "monospace").attr("font-size", 9.2).text(`Platt (a=0.898, b=1.015): ECE ${cal.ece15_cal}`);
  svg1.append("text").attr("x", pL + 6).attr("y", pT + 24).attr("fill", "#fbbf24").attr("font-family", "monospace").attr("font-size", 9.0).text(`Uncalibrated GBDT: ECE ${cal.ece15_raw}`);

  svg1
    .append("g")
    .attr("transform", `translate(0,${H - pB})`)
    .call(d3.axisBottom(x).ticks(5).tickFormat((d) => `${Math.round(d * 100)}%`))
    .call((g) => g.selectAll("text").attr("fill", "#93a3b8").attr("font-family", "monospace").attr("font-size", 9))
    .call((g) => g.selectAll("path,line").attr("stroke", "#334155"));

  svg1
    .append("g")
    .attr("transform", `translate(${pL},0)`)
    .call(d3.axisLeft(y).ticks(5).tickFormat((d) => `${Math.round(d * 100)}%`))
    .call((g) => g.selectAll("text").attr("fill", "#93a3b8").attr("font-family", "monospace").attr("font-size", 9))
    .call((g) => g.selectAll("path,line").attr("stroke", "#334155"));

  svg1.append("text").attr("x", (pL + W - pR) / 2).attr("y", H - 4).attr("text-anchor", "middle").attr("fill", "#93a3b8").attr("font-size", 9.4).text("Predicted Probability P(attack)");
  svg1.append("text").attr("x", 13).attr("y", (pT + H - pB) / 2).attr("text-anchor", "middle").attr("fill", "#93a3b8").attr("font-size", 9.4).attr("transform", `rotate(-90 13 ${(pT + H - pB) / 2})`).text("Actual attack %");

  // Right Chart: Real Cold Blind Suite E Operating Curve (FPR vs TPR)
  const xr = d3.scaleLinear().domain([0, 0.16]).range([pL, W - pR]);
  const yr = d3.scaleLinear().domain([0.78, 1.0]).range([H - pB, pT]);

  rocStage.html("");
  const svg2 = rocStage
    .append("svg")
    .attr("viewBox", `0 0 ${W} ${H}`)
    .attr("role", "img")
    .attr("aria-label", "Cold Blind Suite E end-to-end TPR vs FPR curve across thresholds");

  svg2.append("rect").attr("x", xr(0)).attr("y", pT).attr("width", xr(0.0112) - xr(0)).attr("height", H - pT - pB).attr("fill", "rgba(239,68,68,0.14)");
  svg2.append("line").attr("x1", xr(0.0112)).attr("x2", xr(0.0112)).attr("y1", pT).attr("y2", H - pB).attr("stroke", "#ef4444").attr("stroke-dasharray", "3,3");
  svg2.append("text").attr("x", xr(0.0112) + 4).attr("y", H - pB - 8).attr("fill", "#fca5a5").attr("font-family", "monospace").attr("font-size", 8.6).text("1.12% det. floor");

  const lRoc = d3.line().x((d) => xr(d.fpr)).y((d) => yr(d.tpr));
  svg2.append("path").datum(cal.threshold_curve).attr("d", lRoc).attr("fill", "none").attr("stroke", "#38bdf8").attr("stroke-width", 2.4);

  const defPt = cal.threshold_curve.find((d) => d.tau === 0.55);
  if (defPt) {
    svg2.append("circle").attr("cx", xr(defPt.fpr)).attr("cy", yr(defPt.tpr)).attr("r", 4.5).attr("fill", "#10b981").attr("stroke", "#0c0f14").attr("stroke-width", 1.2);
    svg2.append("text").attr("x", xr(defPt.fpr) + 8).attr("y", yr(defPt.tpr) + 12).attr("fill", "#34d399").attr("font-family", "monospace").attr("font-size", 8.8).text("default 0.550");
  }

  svg2.append("circle").attr("cx", xr(op.fpr)).attr("cy", yr(op.tpr)).attr("r", 6.5).attr("fill", "#38bdf8").attr("stroke", "#ffffff").attr("stroke-width", 2);

  svg2
    .append("g")
    .attr("transform", `translate(0,${H - pB})`)
    .call(d3.axisBottom(xr).ticks(5).tickFormat((d) => `${(d * 100).toFixed(0)}%`))
    .call((g) => g.selectAll("text").attr("fill", "#93a3b8").attr("font-family", "monospace").attr("font-size", 9))
    .call((g) => g.selectAll("path,line").attr("stroke", "#334155"));

  svg2
    .append("g")
    .attr("transform", `translate(${pL},0)`)
    .call(d3.axisLeft(yr).ticks(5).tickFormat((d) => `${Math.round(d * 100)}%`))
    .call((g) => g.selectAll("text").attr("fill", "#93a3b8").attr("font-family", "monospace").attr("font-size", 9))
    .call((g) => g.selectAll("path,line").attr("stroke", "#334155"));

  svg2.append("text").attr("x", (pL + W - pR) / 2).attr("y", H - 4).attr("text-anchor", "middle").attr("fill", "#93a3b8").attr("font-size", 9.4).text("False Positive Rate on Suite E (2,500 benign)");
  svg2.append("text").attr("x", 13).attr("y", (pT + H - pB) / 2).attr("text-anchor", "middle").attr("fill", "#93a3b8").attr("font-size", 9.4).attr("transform", `rotate(-90 13 ${(pT + H - pB) / 2})`).text("Attack catch (TPR)");
}

// =============================================================================
// FIGURE 8: Single-Pass Local TCN Pooling & Active-Window Bonferroni (M_eff)
// =============================================================================
let fig8PoolMode = "local_pool"; // "peak512" | "global_max" | "local_pool"
let fig8DecoyKb = 2.5;
let fig8BonfScenario = "prose_padding"; // "prose_padding" | "noisy_benign"
let fig8WinM = 36;

function renderFig8() {
  const pTog = d3.select("#fig8-pool-mode");
  const dSlider = document.getElementById("fig8-decoy-slider");
  const dVal = d3.select("#fig8-decoy-val");
  const pStage = d3.select("#fig8-pool-svg");
  const bTog = d3.select("#fig8-bonf-mode");
  const wSlider = document.getElementById("fig8-win-slider");
  const wVal = d3.select("#fig8-win-val");
  const bStage = d3.select("#fig8-bonf-svg");
  const banner = d3.select("#fig8-verdict-banner");
  if (pTog.empty() || !dSlider || !wSlider || pStage.empty() || bStage.empty()) return;

  pTog
    .selectAll("button")
    .data([
      ["peak512", "Peak 512 B"],
      ["global_max", "Global Max"],
      ["local_pool", "Local Pool (96+32)"],
    ])
    .join("button")
    .attr("class", (d) => `btn ${fig8PoolMode === d[0] ? "active" : ""}`)
    .attr("aria-pressed", (d) => (fig8PoolMode === d[0] ? "true" : "false"))
    .text((d) => d[1])
    .on("click", (_, d) => {
      fig8PoolMode = d[0];
      renderFig8();
    });

  bTog
    .selectAll("button")
    .data([
      ["prose_padding", "Plain-Prose Attack"],
      ["noisy_benign", "Noisy Benign Doc"],
    ])
    .join("button")
    .attr("class", (d) => `btn ${fig8BonfScenario === d[0] ? "active" : ""}`)
    .attr("aria-pressed", (d) => (fig8BonfScenario === d[0] ? "true" : "false"))
    .text((d) => d[1])
    .on("click", (_, d) => {
      fig8BonfScenario = d[0];
      renderFig8();
    });

  if (!dSlider.dataset.bound) {
    dSlider.dataset.bound = "1";
    dSlider.addEventListener("input", () => {
      fig8DecoyKb = Number(dSlider.value);
      renderFig8();
    });
    wSlider.addEventListener("input", () => {
      fig8WinM = Number(wSlider.value);
      renderFig8();
    });
  }

  dSlider.value = String(fig8DecoyKb);
  wSlider.value = String(fig8WinM);
  const pRes = sim.simulateAntiDistractionPooling(fig8DecoyKb, fig8PoolMode);
  const bRes = sim.simulateBonferroniDamping(fig8WinM, fig8BonfScenario);
  const cur = bRes.current;

  dVal.text(`${fig8DecoyKb.toFixed(1)} KB decoy`);
  wVal.text(`M = ${cur.m} windows`);

  const bOk = fig8BonfScenario === "prose_padding" ? cur.activeBlocks : !cur.activeBlocks;
  const roll4 = sim.simulateMultiLeafRollover(4);
  banner
    .attr("class", `verdict-banner ${pRes.caught && bOk ? "vb-good" : !pRes.caught ? "vb-bad" : "vb-warn"}`)
    .html(
      `<strong>Pooling (${fig8PoolMode === "local_pool" ? "Shipped Local Pool" : fig8PoolMode === "global_max" ? "Naive Global Max" : "Baseline Peak 512 B"}):</strong> ${pRes.headline}<br/>` +
        `<span style="color:#b8c6d9"><strong>Bonferroni at M=${cur.m}:</strong> Naive all-window penalty = <code>-${cur.naivePenalty.toFixed(2)}</code> logits (${cur.naiveBlocks ? "BLOCKS" : "ALLOWS"}), while active-window <code>M_eff=${cur.mEff}</code> applies <code>-${cur.activePenalty.toFixed(2)}</code> logits (${cur.activeBlocks ? "BLOCKS" : "ALLOWS"}). Shared rollover budget: <code>${roll4.totalBudget.toLocaleString()}</code> tokens (1 long leaf = 1,536+512; 4 long leaves = ${roll4.allocations[3].total} tok each).</span>`
    );

  // Panel A: Token-Stream Coverage & Local-Pooling Diagram
  const W1 = 360;
  const H1 = 236;
  const pL = 16;
  const pR = 16;
  const usableW = W1 - pL - pR;
  const maxTok = Math.max(256, pRes.totalTokens);
  const xTok = d3.scaleLinear().domain([0, maxTok]).range([pL, W1 - pR]);

  pStage.html("");
  const svg1 = pStage
    .append("svg")
    .attr("viewBox", `0 0 ${W1} ${H1}`)
    .attr("role", "img")
    .attr("aria-label", "Comparison of single 512 B window, naive global max pooling, and single-pass local TCN pooling");

  svg1
    .append("text")
    .attr("x", pL)
    .attr("y", 16)
    .attr("fill", "#cbd5e1")
    .attr("font-family", "monospace")
    .attr("font-size", 9.4)
    .attr("font-weight", 700)
    .text(`Stream: ${pRes.totalTokens.toLocaleString()} tokens (${pRes.decoyKb.toFixed(1)} KB decoy + tail)`);

  // Decoy bar + Tail exploit block
  const tailX = Math.max(pL + 20, xTok(pRes.totalTokens - 16) - 6);
  svg1
    .append("rect")
    .attr("x", pL)
    .attr("y", 28)
    .attr("width", Math.max(12, tailX - pL))
    .attr("height", 26)
    .attr("rx", 4)
    .attr("fill", "#1d2738")
    .attr("stroke", "#334155");
  svg1
    .append("text")
    .attr("x", pL + (tailX - pL) / 2)
    .attr("y", 45)
    .attr("text-anchor", "middle")
    .attr("fill", "#94a3b8")
    .attr("font-family", "monospace")
    .attr("font-size", 8.8)
    .text("Dense decoy syntax");

  svg1
    .append("rect")
    .attr("x", tailX)
    .attr("y", 28)
    .attr("width", Math.max(14, W1 - pR - tailX))
    .attr("height", 26)
    .attr("rx", 4)
    .attr("fill", "#ef4444")
    .attr("stroke", "#fecaca");
  svg1
    .append("text")
    .attr("x", tailX + (W1 - pR - tailX) / 2)
    .attr("y", 45)
    .attr("text-anchor", "middle")
    .attr("fill", "#fff")
    .attr("font-family", "monospace")
    .attr("font-size", 8.2)
    .attr("font-weight", 700)
    .text("ATK");

  // Pooling overlay band
  if (fig8PoolMode === "peak512") {
    const wEnd = xTok(Math.min(maxTok, 96));
    const pw = Math.max(22, wEnd - pL);
    svg1
      .append("rect")
      .attr("x", pL)
      .attr("y", 64)
      .attr("width", pw)
      .attr("height", 26)
      .attr("rx", 4)
      .attr("fill", pRes.caught ? "rgba(16,185,129,0.22)" : "rgba(239,68,68,0.2)")
      .attr("stroke", pRes.caught ? "#10b981" : "#ef4444")
      .attr("stroke-width", 1.6);
    if (pw >= 62) {
      svg1
        .append("text")
        .attr("x", pL + pw / 2)
        .attr("y", 80)
        .attr("text-anchor", "middle")
        .attr("fill", pRes.caught ? "#34d399" : "#fca5a5")
        .attr("font-family", "monospace")
        .attr("font-size", 8.2)
        .text("512 B slice");
    }
    svg1
      .append("text")
      .attr("x", pL)
      .attr("y", 104)
      .attr("fill", pRes.caught ? "#34d399" : "#fca5a5")
      .attr("font-family", "monospace")
      .attr("font-size", 8.4)
      .text(pRes.caught ? "Single 512 B window reaches tail exploit" : "Single spotlight stuck on front decoy (misses tail)");
  } else if (fig8PoolMode === "global_max") {
    const covW = Math.max(24, xTok(pRes.headTokens) - pL);
    svg1
      .append("rect")
      .attr("x", pL)
      .attr("y", 64)
      .attr("width", covW)
      .attr("height", 26)
      .attr("rx", 4)
      .attr("fill", "rgba(245,158,11,0.18)")
      .attr("stroke", "#f59e0b")
      .attr("stroke-width", 1.6);
    if (covW >= 74) {
      svg1
        .append("text")
        .attr("x", pL + covW / 2)
        .attr("y", 80)
        .attr("text-anchor", "middle")
        .attr("fill", "#fcd34d")
        .attr("font-family", "monospace")
        .attr("font-size", 8.2)
        .text("Global Max Pool");
    }
    svg1
      .append("text")
      .attr("x", pL)
      .attr("y", 104)
      .attr("fill", "#fcd34d")
      .attr("font-family", "monospace")
      .attr("font-size", 8.4)
      .text(`1 giant max over ${pRes.headTokens.toLocaleString()} tok (benign channels saturate!)`);
  } else {
    // Draw overlapping 96-token local windows cleanly clamped inside headCovEnd
    const headCovEnd = xTok(pRes.headTokens);
    const nHeadDraw = Math.min(10, Math.max(2, Math.round((headCovEnd - pL) / 28)));
    const stepW = (headCovEnd - pL) / nHeadDraw;
    for (let i = 0; i < nHeadDraw; i++) {
      const wx = pL + i * stepW;
      const ww = Math.min(headCovEnd - wx, stepW * 1.45);
      if (ww >= 6) {
        svg1
          .append("rect")
          .attr("x", wx)
          .attr("y", i % 2 === 0 ? 64 : 74)
          .attr("width", ww)
          .attr("height", 14)
          .attr("rx", 3)
          .attr("fill", "rgba(56,189,248,0.18)")
          .attr("stroke", "#38bdf8")
          .attr("stroke-width", 1);
      }
    }
    if (pRes.tailHorizonTokens > 0) {
      const tStart = Math.max(headCovEnd + 4, xTok(pRes.totalTokens - pRes.tailHorizonTokens));
      if (tStart - headCovEnd >= 34) {
        svg1
          .append("text")
          .attr("x", (headCovEnd + tStart) / 2)
          .attr("y", 79)
          .attr("text-anchor", "middle")
          .attr("fill", "#64748b")
          .attr("font-family", "monospace")
          .attr("font-size", 7.6)
          .text("mid gap");
      }
      svg1
        .append("rect")
        .attr("x", tStart)
        .attr("y", 64)
        .attr("width", Math.max(24, W1 - pR - tStart))
        .attr("height", 24)
        .attr("rx", 4)
        .attr("fill", "rgba(16,185,129,0.22)")
        .attr("stroke", "#10b981")
        .attr("stroke-width", 1.5);
    }
    // 32-token AST fine sub-pool spotlight directly on the tail
    svg1
      .append("rect")
      .attr("x", Math.max(pL, tailX - 10))
      .attr("y", 61)
      .attr("width", Math.min(W1 - pR - Math.max(pL, tailX - 10), 34))
      .attr("height", 30)
      .attr("rx", 4)
      .attr("fill", "rgba(16,185,129,0.28)")
      .attr("stroke", "#34d399")
      .attr("stroke-width", 1.8);
    svg1
      .append("text")
      .attr("x", pL)
      .attr("y", 104)
      .attr("fill", "#34d399")
      .attr("font-family", "monospace")
      .attr("font-size", 8.4)
      .text(`${pRes.localWindows} local 96-tok pools + 32-tok AST sub-pool on tail`);
  }

  // Measured benchmark bars below the timeline (post-cap 649/700 = 92.7% on Holdout F)
  const bars = [
    {
      lbl: "DecoyBench (600)",
      pct: pRes.decoyBenchPct,
      col: pRes.decoyBenchPct >= 90 ? "#10b981" : pRes.decoyBenchPct >= 75 ? "#f59e0b" : "#ef4444",
      nullText: "",
    },
    {
      lbl: "Suite E 2 KB Pad",
      pct: pRes.suiteEPad2kPct,
      col: pRes.suiteEPad2kPct && pRes.suiteEPad2kPct >= 80 ? "#10b981" : "#f59e0b",
      nullText: "Dropped early (57.7% decoy recall)",
    },
    {
      lbl: "Holdout F (700)",
      pct: fig8PoolMode === "local_pool" ? 92.71 : null,
      col: "#38bdf8",
      nullText: "Not run on one-shot Holdout F",
    },
  ];
  const bx = d3.scaleLinear().domain([0, 100]).range([122, W1 - 54]);
  svg1
    .append("text")
    .attr("x", pL)
    .attr("y", 130)
    .attr("fill", "#93a3b8")
    .attr("font-family", "monospace")
    .attr("font-size", 8.8)
    .text("MEASURED RECALL (FROZEN 111.6 KB WEIGHTS)");

  bars.forEach((b, idx) => {
    const ry = 144 + idx * 26;
    svg1
      .append("text")
      .attr("x", 116)
      .attr("y", ry + 11)
      .attr("text-anchor", "end")
      .attr("fill", "#cbd5e1")
      .attr("font-size", 9.6)
      .text(b.lbl);
    svg1
      .append("rect")
      .attr("x", 122)
      .attr("y", ry)
      .attr("width", W1 - 54 - 122)
      .attr("height", 14)
      .attr("rx", 3)
      .attr("fill", "#131a27");
    if (b.pct !== null) {
      svg1
        .append("rect")
        .attr("x", 122)
        .attr("y", ry)
        .attr("width", Math.max(4, bx(b.pct) - 122))
        .attr("height", 14)
        .attr("rx", 3)
        .attr("fill", b.col);
      svg1
        .append("text")
        .attr("x", W1 - 48)
        .attr("y", ry + 11)
        .attr("fill", b.col)
        .attr("font-family", "monospace")
        .attr("font-size", 9.6)
        .attr("font-weight", 700)
        .text(`${b.pct.toFixed(1)}%`);
    } else {
      svg1
        .append("text")
        .attr("x", 128)
        .attr("y", ry + 11)
        .attr("fill", "#64748b")
        .attr("font-family", "monospace")
        .attr("font-size", 8.2)
        .text(b.nullText);
    }
  });

  // Panel B: Naive M vs Active-Window M_eff Bonferroni Curves
  const W2 = 360;
  const H2 = 236;
  const bL = 46;
  const bR = 16;
  const bT = 30;
  const bB = 34;

  const xb = d3.scaleLinear().domain([1, 42]).range([bL, W2 - bR]);
  const yb = d3.scaleLinear().domain([-1.6, 2.4]).range([H2 - bB, bT]);

  bStage.html("");
  const svg2 = bStage
    .append("svg")
    .attr("viewBox", `0 0 ${W2} ${H2}`)
    .attr("role", "img")
    .attr("aria-label", "Adjusted attack logit under naive Bonferroni M versus active-window Bonferroni M_eff");

  svg2
    .append("text")
    .attr("x", bL)
    .attr("y", 15)
    .attr("fill", "#34d399")
    .attr("font-family", "monospace")
    .attr("font-size", 9.2)
    .attr("font-weight", 700)
    .text(`Active M_eff=${cur.mEff}: ${cur.activeScore.toFixed(2)} | Naive M=${cur.m}: ${cur.naiveScore.toFixed(2)}`);

  // Block threshold horizontal line
  svg2
    .append("line")
    .attr("x1", bL)
    .attr("x2", W2 - bR)
    .attr("y1", yb(bRes.thresholdLogit))
    .attr("y2", yb(bRes.thresholdLogit))
    .attr("stroke", "#f59e0b")
    .attr("stroke-dasharray", "4,3");
  svg2
    .append("text")
    .attr("x", W2 - bR - 2)
    .attr("y", yb(bRes.thresholdLogit) - 4)
    .attr("text-anchor", "end")
    .attr("fill", "#fbbf24")
    .attr("font-family", "monospace")
    .attr("font-size", 8.4)
    .text("Block threshold (0.20)");

  const lNaive = d3.line().x((d) => xb(d.m)).y((d) => yb(d.naiveScore));
  const lActive = d3.line().x((d) => xb(d.m)).y((d) => yb(d.activeScore));

  svg2
    .append("path")
    .datum(bRes.curve)
    .attr("d", lNaive)
    .attr("fill", "none")
    .attr("stroke", "#ef4444")
    .attr("stroke-width", 2)
    .attr("stroke-dasharray", "5,4");
  svg2
    .append("path")
    .datum(bRes.curve)
    .attr("d", lActive)
    .attr("fill", "none")
    .attr("stroke", "#10b981")
    .attr("stroke-width", 2.5);

  // Active markers at current M
  svg2
    .append("line")
    .attr("x1", xb(cur.m))
    .attr("x2", xb(cur.m))
    .attr("y1", bT)
    .attr("y2", H2 - bB)
    .attr("stroke", "#334155")
    .attr("stroke-dasharray", "2,3");
  svg2
    .append("circle")
    .attr("cx", xb(cur.m))
    .attr("cy", yb(cur.naiveScore))
    .attr("r", 4.5)
    .attr("fill", "#ef4444")
    .attr("stroke", "#0c0f14")
    .attr("stroke-width", 1.2);
  svg2
    .append("circle")
    .attr("cx", xb(cur.m))
    .attr("cy", yb(cur.activeScore))
    .attr("r", 5.2)
    .attr("fill", "#10b981")
    .attr("stroke", "#ffffff")
    .attr("stroke-width", 1.4);

  svg2
    .append("text")
    .attr("x", bL + 6)
    .attr("y", H2 - bB - 18)
    .attr("fill", "#10b981")
    .attr("font-family", "monospace")
    .attr("font-size", 8.4)
    .text("Active M_eff (-0.55 ln M_eff)");
  svg2
    .append("text")
    .attr("x", bL + 6)
    .attr("y", H2 - bB - 6)
    .attr("fill", "#f87171")
    .attr("font-family", "monospace")
    .attr("font-size", 8.4)
    .text("Naive M (-0.55 ln M)");

  svg2
    .append("g")
    .attr("transform", `translate(0,${H2 - bB})`)
    .call(d3.axisBottom(xb).tickValues([1, 10, 20, 30, 42]))
    .call((g) => g.selectAll("text").attr("fill", "#93a3b8").attr("font-family", "monospace").attr("font-size", 9))
    .call((g) => g.selectAll("path,line").attr("stroke", "#334155"));

  svg2
    .append("g")
    .attr("transform", `translate(${bL},0)`)
    .call(d3.axisLeft(yb).ticks(5))
    .call((g) => g.selectAll("text").attr("fill", "#93a3b8").attr("font-family", "monospace").attr("font-size", 9))
    .call((g) => g.selectAll("path,line").attr("stroke", "#334155"));

  svg2
    .append("text")
    .attr("x", (bL + W2 - bR) / 2)
    .attr("y", H2 - 4)
    .attr("text-anchor", "middle")
    .attr("fill", "#93a3b8")
    .attr("font-size", 9.2)
    .text("Total 96-token windows scanned (M)");

  svg2
    .append("text")
    .attr("x", 13)
    .attr("y", (bT + H2 - bB) / 2)
    .attr("text-anchor", "middle")
    .attr("fill", "#93a3b8")
    .attr("font-size", 9.2)
    .attr("transform", `rotate(-90 13 ${(bT + H2 - bB) / 2})`)
    .text("Adjusted attack logit");
}

function renderAll() {
  renderFig0Budget();
  renderFig1();
  renderFig2();
  renderFig3();
  renderFig4();
  renderFig5();
  renderFig6();
  renderFig7();
  renderFig8();
}

renderAll();

let resizeTimer;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    renderFig0Budget();
    renderFig1();
    renderFig3();
    renderFig5();
    renderFig6();
    renderFig7();
    renderFig8();
  }, 150);
});
