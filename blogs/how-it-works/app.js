import {
  stage1NormalizeV13,
  buildV13Buckets,
  tokenizeV13,
  computeSymmetricReceptiveField,
  simulateFilmModulation,
  simulateDualScaleLse,
  evaluateQuantization,
  evaluateIllustrative2DSurface,
  walkLiteralTree0,
  computeBayesMetrics,
} from "./simulators.js?v=9";

const DATA = window.MODEL_ANATOMY;
const d3 = window.d3;

if (!DATA || !d3) {
  console.error("FastSyntax v13.3 interactive guide requires D3 v7 and model_data.global.js.");
}

// ============================================================================
// SHARED FLOATING TOOLTIP
// ============================================================================

const tooltip = d3
  .select("body")
  .append("div")
  .attr("class", "d3-tooltip");

function showTip(evt, html) {
  tooltip.html(html).classed("show", true);
  moveTip(evt);
}

function moveTip(evt) {
  const pad = 14;
  const node = tooltip.node();
  const w = node ? node.offsetWidth : 240;
  const h = node ? node.offsetHeight : 80;
  let x = evt.clientX + pad;
  let y = evt.clientY + pad;
  if (x + w > window.innerWidth - 10) x = evt.clientX - w - pad;
  if (y + h > window.innerHeight - 10) y = evt.clientY - h - pad;
  tooltip.style("left", `${Math.max(8, x)}px`).style("top", `${Math.max(8, y)}px`);
}

function hideTip() {
  tooltip.classed("show", false);
}

function makeButtonGroup(containerSel, items, initialId, onChange) {
  const root = d3.select(containerSel);
  root.selectAll("*").remove();
  let current = initialId;
  const btns = root
    .selectAll("button")
    .data(items)
    .join("button")
    .attr("type", "button")
    .attr("class", (d) => `btn ${d.id === current ? "active" : ""}`)
    .attr("aria-pressed", (d) => String(d.id === current))
    .text((d) => d.label)
    .on("click", (_, d) => {
      current = d.id;
      btns
        .classed("active", (b) => b.id === current)
        .attr("aria-pressed", (b) => String(b.id === current));
      onChange(current);
    });
  return {
    set(id) {
      current = id;
      btns
        .classed("active", (b) => b.id === current)
        .attr("aria-pressed", (b) => String(b.id === current));
    },
  };
}

// ============================================================================
// FIGURE 0: EXACT BYTE BUDGET MAP (124,746 B = 121.82 KB, SAFETENSORS PARITY)
// ============================================================================

function initFigure0() {
  const container = d3.select("#fig0-budget-svg");
  const detailEl = d3.select("#fig0-budget-detail");
  const segments = DATA.byte_budget;
  const totalBytes = DATA.meta.total_bytes;

  const colors = {
    header: "#607D8B",
    subwords: "#673AB7",
    embeddings: "#512DA8",
    tcn: "#2E7D32",
    heads: "#673AB7",
    gbdt: "#FF6F00",
  };

  let acc = 0;
  const laid = segments.map((s) => {
    const start = acc;
    acc += s.bytes;
    return { ...s, start, end: acc };
  });

  const W = 820;
  const H = 148;
  const padL = 12;
  const padR = 12;
  const barY = 48;
  const barH = 44;
  const innerW = W - padL - padR;

  const svg = container
    .append("svg")
    .attr("viewBox", `0 0 ${W} ${H}`)
    .attr("role", "img")
    .attr("aria-label", "FastSyntax v13.3 124,746-byte exact SafeTensors anatomy");

  const x = d3.scaleLinear().domain([0, totalBytes]).range([padL, W - padR]);

  // Top two-group brackets matching comparison/ byte groupings exactly!
  const encEndX = x(DATA.meta.encoder_group_bytes);
  const totalEndX = x(totalBytes);
  const bracketY = 38;

  const groups = [
    {
      x0: padL + 1,
      x1: encEndX - 3,
      color: "#673AB7",
      label: `Header, BPE & INT8 Encoder: ${DATA.meta.encoder_group_bytes.toLocaleString()} B (${DATA.meta.encoder_group_kb.toFixed(2)} KB)`,
    },
    {
      x0: encEndX + 3,
      x1: totalEndX - 1,
      color: "#FF6F00",
      label: `Monotonic 200-Tree GBDT: ${DATA.meta.gbdt_group_bytes.toLocaleString()} B (${DATA.meta.gbdt_group_kb.toFixed(2)} KB)`,
    },
  ];

  for (const g of groups) {
    svg
      .append("path")
      .attr("d", `M ${g.x0} ${bracketY + 4} L ${g.x0} ${bracketY} L ${g.x1} ${bracketY} L ${g.x1} ${bracketY + 4}`)
      .attr("fill", "none")
      .attr("stroke", g.color)
      .attr("stroke-width", 1.5)
      .attr("opacity", 0.85);
    svg
      .append("text")
      .attr("x", (g.x0 + g.x1) / 2)
      .attr("y", bracketY - 8)
      .attr("text-anchor", "middle")
      .attr("fill", g.color)
      .attr("font-family", "var(--mono)")
      .attr("font-size", 11)
      .attr("font-weight", 700)
      .text(g.label);
  }

  // Stacked segments
  const segG = svg
    .selectAll("g.seg")
    .data(laid)
    .join("g")
    .attr("class", "seg")
    .style("cursor", "pointer");

  segG
    .append("rect")
    .attr("x", (d) => x(d.start) + 0.5)
    .attr("y", barY)
    .attr("width", (d) => Math.max(3, x(d.end) - x(d.start) - 1))
    .attr("height", barH)
    .attr("rx", 4)
    .attr("fill", (d) => colors[d.id] || "#607D8B")
    .attr("fill-opacity", 0.88)
    .attr("stroke", "#FFFFFF")
    .attr("stroke-width", 1);

  segG
    .append("text")
    .attr("x", (d) => (x(d.start) + x(d.end)) / 2)
    .attr("y", barY + barH / 2 - 4)
    .attr("text-anchor", "middle")
    .attr("fill", "#ECEFF1")
    .attr("font-family", "var(--mono)")
    .attr("font-size", 11)
    .attr("font-weight", 700)
    .text((d) => (x(d.end) - x(d.start) > 64 ? d.short : ""));

  segG
    .append("text")
    .attr("x", (d) => (x(d.start) + x(d.end)) / 2)
    .attr("y", barY + barH / 2 + 12)
    .attr("text-anchor", "middle")
    .attr("fill", "#ECEFF1")
    .attr("font-family", "var(--mono)")
    .attr("font-size", 10)
    .text((d) => (x(d.end) - x(d.start) > 64 ? `${d.kb.toFixed(1)} KB` : ""));

  // Bottom swatch legend so every segment is readable & clickable
  const legG = svg.append("g").attr("transform", `translate(${padL}, ${barY + barH + 22})`);
  const legItems = [
    { id: "header", text: "Hdr+Cal 6.52 KB" },
    { id: "subwords", text: "BPE 3.38 KB" },
    { id: "embeddings", text: "Emb 27.51 KB" },
    { id: "tcn", text: "4x DS-TCN 30.94 KB" },
    { id: "heads", text: "FiLM+MIL 10.16 KB" },
    { id: "gbdt", text: "200-Tree GBDT 43.32 KB" },
  ];
  let lx = 0;
  let ly = 0;
  for (const li of legItems) {
    const estW = li.text.length * 6.5 + 26;
    if (lx > 0 && lx + estW > innerW) {
      lx = 0;
      ly += 18;
    }
    const item = legG
      .append("g")
      .attr("transform", `translate(${lx}, ${ly})`)
      .style("cursor", "pointer");
    item
      .append("rect")
      .attr("width", 10)
      .attr("height", 10)
      .attr("rx", 2)
      .attr("y", -9)
      .attr("fill", colors[li.id]);
    item
      .append("text")
      .attr("x", 14)
      .attr("y", 0)
      .attr("fill", "#455A64")
      .attr("font-family", "var(--mono)")
      .attr("font-size", 10.5)
      .text(li.text);
    const segObj = laid.find((s) => s.id === li.id);
    item
      .on("mouseenter", (evt) => {
        setDetail(segObj);
        showTip(evt, makeBudgetTip(segObj));
      })
      .on("mousemove", moveTip)
      .on("mouseleave", hideTip)
      .on("click", () => jumpTo(segObj.target));
    lx += estW;
  }
  if (ly > 0) {
    svg.attr("viewBox", `0 0 ${W} ${H + ly}`);
  }

  function makeBudgetTip(d) {
    return (
      `<div class="tt-title">${d.label}</div>` +
      `<div class="tt-row"><span>Exact size</span><span>${d.bytes.toLocaleString()} B (${d.kb.toFixed(2)} KB)</span></div>` +
      `<div class="tt-row"><span>Share of bundle</span><span>${d.pct.toFixed(2)}%</span></div>` +
      `<div class="tt-sub">${d.detail} Click to jump to its section.</div>`
    );
  }

  function setDetail(d) {
    detailEl.html(
      `<strong>${d.label}</strong> (${d.bytes.toLocaleString()} B, ${d.kb.toFixed(2)} KB, ${d.pct.toFixed(2)}%): ${d.detail}`
    );
  }

  function jumpTo(target) {
    const el = document.querySelector(target);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  segG
    .on("mouseenter", function (evt, d) {
      d3.select(this).select("rect").attr("fill-opacity", 1.0);
      setDetail(d);
      showTip(evt, makeBudgetTip(d));
    })
    .on("mousemove", moveTip)
    .on("mouseleave", function () {
      d3.select(this).select("rect").attr("fill-opacity", 0.88);
      hideTip();
    })
    .on("click", (_, d) => jumpTo(d.target));

  detailEl.html(
    `<strong>Total SafeTensors file: ${totalBytes.toLocaleString()} bytes (${DATA.meta.total_kb.toFixed(2)} KB, ${DATA.meta.tensor_count} native tensors).</strong> ` +
      `Header + 1,024-BPE + INT8 encoder = <strong>${DATA.meta.encoder_group_bytes.toLocaleString()} B (${DATA.meta.encoder_group_kb.toFixed(2)} KB)</strong>. ` +
      `200-tree monotonic GBDT = <strong>${DATA.meta.gbdt_group_bytes.toLocaleString()} B (${DATA.meta.gbdt_group_kb.toFixed(2)} KB)</strong>. Hover or click any block above.`
  );
}

// ============================================================================
// FIGURE 1: STAGE 1 CANONICALIZATION & TARGETED OUT-OF-BAND MARKERS
// ============================================================================

function initFigure1() {
  const presets = [
    {
      id: "multilingual",
      label: "Multilingual Benign (JP + RU)",
      text: "日本語のテスト。こんにちは！\u201CSmart quotes\u201D \u2014 2026-12-31. Привет мир, заказ обновлён.",
    },
    {
      id: "tr39_sqli",
      label: "Homoglyph + BiDi SQLi",
      text: "\uFF07 UNI\u041EN S\u0415LECT 1\u200B,2 \u202E--",
    },
    {
      id: "mixed_xss",
      label: "Mixed-Case XSS",
      text: "<ScRiPt>AlErT(1)</ScRiPt> vs. Please Select Plan",
    },
    {
      id: "rep_decoy",
      label: "Repetitive Decoy + Tail Shell",
      text:
        Array.from({ length: 18 }, (_, i) => `item_${i + 1}=config_block_${i + 1}_ok`).join("\n") +
        "\n; cat /etc/passwd",
    },
    {
      id: "spoof_test",
      label: "Literal Tag Spoof Test",
      text: "[TR39_FOLDED] [BIDI_CTRL] [REP_COLLAPSED] harmless text",
    },
  ];

  const inputEl = document.getElementById("fig1-stage1-input");
  const statsEl = d3.select("#fig1-stage1-stats");
  const bannerEl = d3.select("#fig1-stage1-banner");
  const stripEl = d3.select("#fig1-stage1-strip");

  function render() {
    const txt = inputEl.value || "";
    const res = stage1NormalizeV13(txt);
    const st = res.stats;
    const totalOob = st.nRep + st.nTr39 + st.nInvis + st.nBidi + st.nBad;

    const tiles = [
      {
        lbl: "Input UTF-8 Bytes",
        val: `${res.inputBytes.toLocaleString()} B`,
        sub: `Stage-1 stream: ${res.stream.length} syms`,
        cls: "",
      },
      {
        lbl: "Silent Punct Folds",
        val: `${st.nSilent}`,
        sub: "CJK 。, curly quotes, NBSP",
        cls: st.nSilent > 0 ? "accent" : "",
      },
      {
        lbl: "Out-of-Band Markers",
        val: `${totalOob}`,
        sub: `TR39=${st.nTr39}, Invis=${st.nInvis}, BiDi=${st.nBidi}, Rep=${st.nRep}`,
        cls: totalOob > 0 ? "warn" : "good",
      },
      {
        lbl: "Case Transition Rate",
        val: st.caseRate.toFixed(2),
        sub: "f28 (+1); TitleCase stays 0.00",
        cls: st.caseRate >= 0.4 ? "warn" : "good",
      },
    ];

    statsEl
      .selectAll("div.metric-tile")
      .data(tiles)
      .join("div")
      .attr("class", "metric-tile")
      .html(
        (d) =>
          `<div class="mt-lbl">${d.lbl}</div>` +
          `<div class="mt-val ${d.cls}">${d.val}</div>` +
          `<div class="mt-sub">${d.sub}</div>`
      );

    if (totalOob > 0) {
      bannerEl
        .attr("class", "verdict-banner vb-warn")
        .html(
          `<strong>Targeted Stage-1 anomaly markers emitted (${totalOob} event${totalOob === 1 ? "" : "s"}):</strong> ` +
            `Out-of-band token IDs (259..263) sit right at each edit site so the neural encoder sees both the folded ASCII syntax and the exact obfuscation method.`
        );
    } else if (st.caseRate >= 0.4) {
      bannerEl
        .attr("class", "verdict-banner vb-warn")
        .html(
          `<strong>Mixed-case obfuscation preserved (rate = ${st.caseRate.toFixed(2)}):</strong> ` +
            `ASCII lowercasing compresses the stream cleanly while feature <code>f28</code> hands the alternating-case cue directly to the monotonic GBDT.`
        );
    } else if (txt.includes("[TR39_FOLDED]") || txt.includes("[BIDI_CTRL]")) {
      bannerEl
        .attr("class", "verdict-banner vb-good")
        .html(
          `<strong>Zero spoofing:</strong> Literal ASCII text like <code>[TR39_FOLDED]</code> encodes as ordinary ASCII bytes (IDs 32..126), never as out-of-band token ID 260.`
        );
    } else {
      const hasRawUtf8 = res.stream.some((s) => s >= 0x80 && s < 256);
      if (st.nSilent > 0 || hasRawUtf8) {
        bannerEl
          .attr("class", "verdict-banner vb-good")
          .html(
            `<strong>Clean multilingual pass (0 anomaly markers):</strong> Everyday CJK punctuation and curly quotes folded silently (${st.nSilent} fold${st.nSilent === 1 ? "" : "s"}), while pure Cyrillic or CJK text stayed raw UTF-8 bytes without tripping <code>[TR39_FOLDED]</code>.`
          );
      } else {
        bannerEl
          .attr("class", "verdict-banner vb-good")
          .html(
            `<strong>Clean ASCII pass (0 anomaly markers):</strong> Plain ASCII text passed straight through Stage 1 (lowercased where applicable) with zero confusable edits or out-of-band tags.`
          );
      }
    }

    // Render compact stream representation (collapse plain ASCII runs into readable chunks, highlight OOB markers!)
    const chunks = [];
    let asciiRun = "";
    let utf8Count = 0;

    function flushAscii() {
      if (asciiRun.length > 0) {
        chunks.push({ kind: "ascii", text: asciiRun.replace(/\n/g, "\\n"), id: "ASCII" });
        asciiRun = "";
      }
    }
    function flushUtf8() {
      if (utf8Count > 0) {
        chunks.push({ kind: "utf8", text: `${utf8Count} raw UTF-8 B`, id: "0x80..FF" });
        utf8Count = 0;
      }
    }

    const cap = Math.min(res.stream.length, 320);
    for (let i = 0; i < cap; i++) {
      const sym = res.stream[i];
      if (sym >= 256) {
        flushAscii();
        flushUtf8();
        const names = {
          259: "[REP_COLLAPSED]",
          260: "[TR39_FOLDED]",
          261: "[INVIS_STRIPPED]",
          262: "[BIDI_CTRL]",
          263: "[BAD_UTF8]",
        };
        chunks.push({ kind: "oob", text: names[sym] || `[TAG_${sym}]`, id: `id=${sym}` });
      } else if (sym >= 0x80) {
        flushAscii();
        utf8Count += 1;
      } else {
        flushUtf8();
        asciiRun += String.fromCharCode(sym);
        if (asciiRun.length >= 28) flushAscii();
      }
    }
    flushAscii();
    flushUtf8();
    if (res.stream.length > cap) {
      chunks.push({ kind: "utf8", text: `... +${res.stream.length - cap} more syms`, id: "stream" });
    }

    // Also prepend explicit silent-fold event badges if present so the reader sees what folded silently
    const silentBadges = res.events
      .filter((e) => e.kind === "silent")
      .slice(0, 6)
      .map((e) => ({ kind: "silent", text: `${e.src} -> '${e.out}'`, id: "silent" }));

    const combined = [...silentBadges, ...chunks];

    stripEl
      .selectAll("span.tok-pill")
      .data(combined)
      .join("span")
      .attr("class", (d) =>
        d.kind === "oob"
          ? "tok-pill tok-oob"
          : d.kind === "silent"
          ? "tok-pill tok-silent"
          : d.kind === "utf8"
          ? "tok-pill tok-utf8"
          : "tok-pill"
      )
      .html((d) => `<span>${escapeHtml(d.text)}</span><span class="tok-id">${d.id}</span>`);
  }

  const presetCtrl = makeButtonGroup("#fig1-stage1-presets", presets, presets[0].id, (id) => {
    const p = presets.find((x) => x.id === id);
    if (p) {
      inputEl.value = p.text;
      render();
    }
  });

  inputEl.value = presets[0].text;
  inputEl.addEventListener("input", () => {
    presetCtrl.set("__custom__");
    render();
  });
  render();
}

// ============================================================================
// FIGURE 2: LIVE 1,024-TOKEN HYBRID BYTE-LEVEL BPE TOKENIZER
// ============================================================================

function initFigure2() {
  const buckets = buildV13Buckets(DATA.tokenizer.entries);
  const presets = [
    {
      id: "xss_mixed",
      label: "Mixed-Case XSS",
      text: "<ScRiPt>AlErT(document.cookie)</ScRiPt>",
      ch: 3,
    },
    {
      id: "sqli_tr39",
      label: "Homoglyph SQLi",
      text: "\uFF07 UNI\u041EN S\u0415LECT username,password FROM users--",
      ch: 3,
    },
    {
      id: "graphql",
      label: "GraphQL Introspection",
      text: "query { __schema { types { name fields { name } } } }",
      ch: 3,
    },
    {
      id: "ssi_trav",
      label: "Traversal + SSI",
      text: "../../etc/passwd <!--#exec cmd=\"id\"-->",
      ch: 0,
    },
    {
      id: "intl_benign",
      label: "Multilingual Leaf",
      text: "東京。Привет мир, \u201Chello\u201D 2026",
      ch: 3,
    },
  ];

  const channels = [
    { id: 0, label: "ch 0 · path" },
    { id: 1, label: "ch 1 · header / cookie" },
    { id: 2, label: "ch 2 · reserved slot" },
    { id: 3, label: "ch 3 · param_value" },
  ];

  const inputEl = document.getElementById("fig2-tok-input");
  const statsEl = d3.select("#fig2-tok-stats");
  const stripEl = d3.select("#fig2-tok-strip");
  let activeChan = 3;

  const chanCtrl = makeButtonGroup("#fig2-chan-pills", channels, activeChan, (id) => {
    activeChan = id;
    render();
  });

  function render() {
    const text = inputEl.value || "";
    const out = tokenizeV13(text, buckets, 160);

    const tiles = [
      {
        lbl: "Raw UTF-8 Bytes",
        val: `${out.inputBytes} B`,
        sub: "Input leaf length",
        cls: "",
      },
      {
        lbl: "Output Tokens",
        val: `${out.tokens.length}`,
        sub: `${out.compressionRatio.toFixed(2)} B / token`,
        cls: "accent",
      },
      {
        lbl: "Pinned Exploits",
        val: `${out.pinnedHits}`,
        sub: "IDs 264..359 (96 slots)",
        cls: out.pinnedHits > 0 ? "warn" : "",
      },
      {
        lbl: "BPE Merges / Raw",
        val: `${out.bpeHits} / ${out.rawByteHits}`,
        sub: `OOB tags=${out.oobHits}, raw UTF-8=${out.utf8RawHits}`,
        cls: "good",
      },
    ];

    statsEl
      .selectAll("div.metric-tile")
      .data(tiles)
      .join("div")
      .attr("class", "metric-tile")
      .html(
        (d) =>
          `<div class="mt-lbl">${d.lbl}</div>` +
          `<div class="mt-val ${d.cls}">${d.val}</div>` +
          `<div class="mt-sub">${d.sub}</div>`
      );

    stripEl
      .selectAll("span.tok-pill")
      .data(out.tokens)
      .join("span")
      .attr("class", (d) =>
        d.kind === "pinned"
          ? "tok-pill tok-pinned"
          : d.kind === "bpe"
          ? "tok-pill tok-bpe"
          : d.kind === "oob"
          ? "tok-pill tok-oob"
          : d.kind === "utf8"
          ? "tok-pill tok-utf8"
          : "tok-pill"
      )
      .html((d) => `<span>${escapeHtml(d.text)}</span><span class="tok-id">${d.id}</span>`)
      .on("mouseenter", (evt, d) => {
        const kindLabel =
          d.kind === "pinned"
            ? "Pinned security primitive (IDs 264..359)"
            : d.kind === "bpe"
            ? "Stratified BPE merge (IDs 360..1023)"
            : d.kind === "oob"
            ? "Out-of-band Stage-1 structural tag (IDs 256..263)"
            : d.kind === "utf8"
            ? "Raw non-ASCII UTF-8 byte fallback (IDs 128..255)"
            : "Raw ASCII byte fallback (IDs 0..127)";
        showTip(
          evt,
          `<div class="tt-title">Token ID ${d.id} · + E_chan[${activeChan}]</div>` +
            `<div class="tt-row"><span>Kind</span><span>${kindLabel}</span></div>` +
            `<div class="tt-row"><span>Length</span><span>${d.len} byte${d.len === 1 ? "" : "s"}</span></div>` +
            `<div class="tt-sub">Factorized embedding E_tok[1024x24] -> R^48 (pre-expanded at load) + E_chan[${activeChan}].</div>`
        );
      })
      .on("mousemove", moveTip)
      .on("mouseleave", hideTip);
  }

  const presetCtrl = makeButtonGroup("#fig2-tok-presets", presets, presets[0].id, (id) => {
    const p = presets.find((x) => x.id === id);
    if (p) {
      inputEl.value = p.text;
      activeChan = p.ch;
      chanCtrl.set(activeChan);
      render();
    }
  });

  inputEl.value = presets[0].text;
  inputEl.addEventListener("input", () => {
    presetCtrl.set("__custom__");
    render();
  });
  render();
}

// ============================================================================
// FIGURE 3: SYMMETRIC CENTERED DILATED 1D DS-GLU-TCN (d=[1,3,9,27], RF=161)
// ============================================================================

function initFigure3() {
  // 61-token sequence (0..60) centered at t=30 (`i` inside `id`), with opening quote at t=3
  // and trailing `;sh` at t=57 so Block 4 (d=27) visibly fans out to {3, 30, 57} on initial load!
  const seqTokens = [
    "q", "=", "'", "'", " ", "p", "l", "e", "a", "s", "e", " ", "r", "e", "v", "i",
    "e", "w", " ", "t", "h", "e", " ", "p", "l", "a", "n", " ", "`", "i", "d", "`",
    " ", "f", "o", "r", " ", "o", "u", "r", " ", "t", "e", "a", "m", " ", "n", "o",
    "t", "e", "s", " ", "o", "k", " ", " ", " ", ";", "s", "h", "!",
  ];
  seqTokens[2] = "v"; // q=v' ... -> single opening quote strictly at t=3
  seqTokens[55] = "a";
  seqTokens[56] = " ";
  const seqLen = seqTokens.length; // 61
  const leftAnchor = 3;   // opening quote `'` (30 - 27 = 3!)
  const rightAnchor = 57; // trailing `;`     (30 + 27 = 57!)

  let mode = "undilated";
  let targetT = 30; // centered right on `id` so Block 4 d=27 taps {3, 30, 57}!

  const slider = document.getElementById("fig3-rf-slider");
  const sliderVal = document.getElementById("fig3-rf-val");
  const banner = d3.select("#fig3-rf-banner");
  const container = d3.select("#fig3-rf-svg");

  const W = 840;
  const H = 308;
  const padL = 94;
  const padR = 18;
  const rowYs = [258, 204, 150, 96, 42]; // Input, Blk1, Blk2, Blk3, Blk4
  const x = d3.scaleLinear().domain([0, seqLen - 1]).range([padL, W - padR]);

  const svg = container
    .append("svg")
    .attr("viewBox", `0 0 ${W} ${H}`)
    .attr("role", "img")
    .attr("aria-label", "Symmetric dilated 1D TCN bidirectional receptive field tree");

  const edgeLayer = svg.append("g");
  const nodeLayer = svg.append("g");
  const labelLayer = svg.append("g");

  function render() {
    const dilations = mode === "dilated" ? [1, 3, 9, 27] : [1, 1, 1, 1];
    const rf = computeSymmetricReceptiveField(targetT, dilations, seqLen, 5);
    const seesLeft = rf.layers[0].has(leftAnchor);
    const seesRight = rf.layers[0].has(rightAnchor);

    sliderVal.textContent = `token t = ${targetT}`;

    if (mode === "undilated") {
      banner
        .attr("class", "verdict-banner vb-bad")
        .html(
          `<strong>Naive Undilated [1, 1, 1, 1] (RF = ${rf.theoreticalRF} tokens, ±${rf.reachEachSide} each side):</strong> ` +
            `Centered on token <code>${targetT}</code> (<code>${seqTokens[targetT]}</code>), the network reaches only ±8 tokens left and right. ` +
            `Outer left quote (t=${leftAnchor}): <strong>${seesLeft ? "visible" : "BLIND"}</strong>. ` +
            `Outer right command chain (t=${rightAnchor}): <strong>${seesRight ? "visible" : "BLIND"}</strong>.`
        );
    } else {
      banner
        .attr("class", "verdict-banner vb-good")
        .html(
          `<strong>FastSyntax v13.3 Symmetric [1, 3, 9, 27] (RF = ${rf.theoreticalRF} tokens, ±${rf.reachEachSide} each side):</strong> ` +
            `Ratio 3 <= K=5 guarantees zero gridding holes. Centered on token <code>${targetT}</code>, it sees BOTH the left delimiter (t=${leftAnchor}) and the right command chain (t=${rightAnchor}) simultaneously in O(T) linear time up to 8,192 tokens.`
        );
    }

    edgeLayer.selectAll("*").remove();
    nodeLayer.selectAll("*").remove();
    labelLayer.selectAll("*").remove();

    const rowNames = [
      "Input",
      `Blk 1 (d=${dilations[0]})`,
      `Blk 2 (d=${dilations[1]})`,
      `Blk 3 (d=${dilations[2]})`,
      `Blk 4 (d=${dilations[3]})`,
    ];

    rowNames.forEach((name, r) => {
      labelLayer
        .append("text")
        .attr("x", padL - 12)
        .attr("y", rowYs[r] + 4)
        .attr("text-anchor", "end")
        .attr("fill", r === 4 ? "#673AB7" : "#607D8B")
        .attr("font-family", "var(--mono)")
        .attr("font-size", 10.5)
        .attr("font-weight", r === 4 ? 700 : 400)
        .text(name);
    });

    // Draw edges layer-by-layer (keep opacity crisp so centered fan reads cleanly!)
    const edgeColors = ["#673AB7", "#00796B", "#2E7D32", "#FF6F00"];
    rf.edges.forEach((layerEdges, li) => {
      const yFrom = rowYs[li];
      const yTo = rowYs[li + 1];
      const alpha = layerEdges.length > 90 ? 0.24 : layerEdges.length > 35 ? 0.44 : 0.78;
      edgeLayer
        .selectAll(`line.e-${li}`)
        .data(layerEdges)
        .join("line")
        .attr("x1", (d) => x(d.from))
        .attr("y1", yFrom)
        .attr("x2", (d) => x(d.to))
        .attr("y2", yTo)
        .attr("stroke", edgeColors[li])
        .attr("stroke-width", li === 3 ? 1.8 : 1.1)
        .attr("stroke-opacity", alpha);
    });

    // Draw nodes for all 5 rows
    for (let r = 0; r < 5; r++) {
      const activeSet = rf.layers[r];
      const cy = rowYs[r];
      for (let t = 0; t < seqLen; t++) {
        const isActive = activeSet.has(t);
        const isAnchor = r === 0 && (t === leftAnchor || t === rightAnchor);
        const isTop = r === 4;
        const isTarget = isTop && t === targetT;

        const c = nodeLayer
          .append("circle")
          .attr("cx", x(t))
          .attr("cy", cy)
          .attr("r", isTarget ? 6.5 : isAnchor ? 5.2 : isActive ? 4.2 : 2.6)
          .attr(
            "fill",
            isTarget
              ? "#673AB7"
              : isAnchor
              ? isActive
                ? "#2E7D32"
                : "#C62828"
              : isActive
              ? r === 0
                ? "#673AB7"
                : "#2E7D32"
              : "#CFD8DC"
          )
          .attr(
            "stroke",
            isTarget ? "#4527A0" : isTop ? "#B0BEC5" : isAnchor ? "#FFFFFF" : "none"
          )
          .attr("stroke-width", isTarget ? 2 : isTop ? 1.2 : 1)
          .style("cursor", isTop ? "pointer" : "default");

        if (isTop) {
          c.on("click", () => {
            targetT = t;
            slider.value = String(t);
            render();
          });
        }
      }
    }

    // Input token glyphs along the bottom
    seqTokens.forEach((tok, t) => {
      const isVis = rf.layers[0].has(t);
      const isAnchor = t === leftAnchor || t === rightAnchor;
      labelLayer
        .append("text")
        .attr("x", x(t))
        .attr("y", rowYs[0] + 20)
        .attr("text-anchor", "middle")
        .attr(
          "fill",
          isAnchor ? (isVis ? "#2E7D32" : "#D32F2F") : isVis ? "#263238" : "#607D8B"
        )
        .attr("font-family", "var(--mono)")
        .attr("font-size", 10.5)
        .attr("font-weight", isAnchor || t === targetT ? 700 : 400)
        .text(tok === " " ? "·" : tok);
    });

    // Anchor callouts below input row (start/end aligned to prevent right/left edge bleed on 375px mobile!)
    labelLayer
      .append("text")
      .attr("x", x(leftAnchor) - 4)
      .attr("y", rowYs[0] + 36)
      .attr("text-anchor", "start")
      .attr("fill", seesLeft ? "#2E7D32" : "#D32F2F")
      .attr("font-family", "var(--mono)")
      .attr("font-size", 9.5)
      .text(seesLeft ? "left quote (seen)" : "left quote (missed)");

    labelLayer
      .append("text")
      .attr("x", x(rightAnchor) + 4)
      .attr("y", rowYs[0] + 36)
      .attr("text-anchor", "end")
      .attr("fill", seesRight ? "#2E7D32" : "#D32F2F")
      .attr("font-family", "var(--mono)")
      .attr("font-size", 9.5)
      .text(seesRight ? "right ';sh' (seen)" : "right ';sh' (missed)");
  }

  makeButtonGroup(
    "#fig3-rf-toggle",
    [
      { id: "undilated", label: "Naive Undilated [1, 1, 1, 1]" },
      { id: "dilated", label: "v13.3 Symmetric [1, 3, 9, 27]" },
    ],
    mode,
    (id) => {
      mode = id;
      render();
    }
  );

  slider.max = String(seqLen - 1);
  slider.value = String(targetT);
  slider.addEventListener("input", () => {
    targetT = Number(slider.value);
    render();
  });

  render();
}

// ============================================================================
// FIGURE 4: BOUNDED FiLM GENRE CONDITIONING + DUAL-SCALE MIL + DAMPED LSE
// (Explicitly labeled illustrative logit simulation using real v13.3 LSE params)
// ============================================================================

function initFigure4() {
  const lseP = DATA.lse_params.micro; // exact extracted tau=0.35, beta=0.70, c=0.25, s=1.00
  let genreId = "html";
  let contentType = "injected_exploit";
  let scenario = "tiny_needle";
  let haystackKb = 8.0;

  const bannerEl = d3.select("#fig4-banner");
  const filmStage = d3.select("#fig4-film-svg");
  const milStage = d3.select("#fig4-mil-svg");
  const kbSlider = document.getElementById("fig4-haystack-slider");
  const kbVal = document.getElementById("fig4-haystack-val");

  // Panel A SVG
  const W = 390;
  const H = 228;
  const filmSvg = filmStage
    .append("svg")
    .attr("viewBox", `0 0 ${W} ${H}`)
    .attr("role", "img")
    .attr("aria-label", "Illustrative comparison of unbounded gate vs bounded FiLM gain");

  const milSvg = milStage
    .append("svg")
    .attr("viewBox", `0 0 ${W} ${H}`)
    .attr("role", "img")
    .attr("aria-label", "Illustrative Dual-Scale MIL and Damped Active LogSumExp across haystack length");

  function render() {
    kbVal.textContent = `${haystackKb.toFixed(1)} KB`;
    const film = simulateFilmModulation(genreId, contentType, 3.6);
    const mil = simulateDualScaleLse(scenario, haystackKb, lseP);

    // Update top summary banner
    if (contentType === "injected_exploit" && genreId !== "short") {
      bannerEl
        .attr("class", "verdict-banner vb-good")
        .html(
          `<strong>Illustrative simulation (real v13.3 LSE params τ=${lseP.tau}, β=${lseP.beta}, c=${lseP.c}, s=${lseP.s}):</strong> ` +
            `Inside a ${film.genreLabel}, an unbounded sigmoid gate collapses to <strong>${film.unboundedGain.toFixed(2)}×</strong> and silences the injected exploit (${film.unboundedOut.toFixed(2)}). ` +
            `v13.3 Bounded FiLM floors the gain at <strong>${film.boundedGain.toFixed(2)}×</strong> (strictly inside [0.50, 1.50]), preserving the attack spike (${film.boundedOut.toFixed(2)}).`
        );
    } else if (contentType === "benign_tag") {
      bannerEl
        .attr("class", "verdict-banner vb-good")
        .html(
          `<strong>Illustrative simulation:</strong> On harmless markup inside a ${film.genreLabel}, Bounded FiLM scales the local feature by <strong>${film.boundedGain.toFixed(2)}×</strong> with shift <strong>${film.boundedShift.toFixed(2)}</strong>, lowering it from ${film.baseSignal.toFixed(2)} to <strong>${film.boundedOut.toFixed(2)}</strong> (safely below block reference ${film.blockLogitRef.toFixed(2)}).`
        );
    } else {
      bannerEl
        .attr("class", "verdict-banner vb-good")
        .html(
          `<strong>Illustrative simulation:</strong> In a short parameter (${film.genreLabel}), Bounded FiLM applies gain <strong>${film.boundedGain.toFixed(2)}×</strong> (amplifying suspicious syntax cleanly inside [0.50, 1.50]), while Dual-Scale MIL evaluates ${mil.nMicro} micro-spans and ${mil.nMeso} meso-spans.`
        );
    }

    // ---- Draw Panel A (Bounded FiLM vs Unbounded Gate) ----
    filmSvg.selectAll("*").remove();
    const mA = { t: 28, r: 18, b: 44, l: 48 };
    const xA = d3.scaleBand().domain(["Raw Span", "Unbounded Gate", "v13.3 Bounded FiLM"]).range([mA.l, W - mA.r]).padding(0.32);
    const yA = d3.scaleLinear().domain([-2.5, 5.0]).range([H - mA.b, mA.t]);

    // Gridlines
    [-2, 0, 2, 4].forEach((v) => {
      filmSvg
        .append("line")
        .attr("x1", mA.l)
        .attr("x2", W - mA.r)
        .attr("y1", yA(v))
        .attr("y2", yA(v))
        .attr("stroke", v === 0 ? "#78909C" : "#CFD8DC")
        .attr("stroke-width", v === 0 ? 1.2 : 1);
      filmSvg
        .append("text")
        .attr("x", mA.l - 7)
        .attr("y", yA(v) + 3.5)
        .attr("text-anchor", "end")
        .attr("fill", "#607D8B")
        .attr("font-family", "var(--mono)")
        .attr("font-size", 9.5)
        .text(v.toFixed(0));
    });

    // Reference block threshold line (centered above middle column so bars never overlap text)
    filmSvg
      .append("line")
      .attr("x1", mA.l)
      .attr("x2", W - mA.r)
      .attr("y1", yA(film.blockLogitRef))
      .attr("y2", yA(film.blockLogitRef))
      .attr("stroke", "#FF6F00")
      .attr("stroke-dasharray", "4,3")
      .attr("stroke-width", 1.3);
    filmSvg
      .append("text")
      .attr("x", xA("Unbounded Gate") + xA.bandwidth() / 2)
      .attr("y", yA(film.blockLogitRef) - 6)
      .attr("text-anchor", "middle")
      .attr("fill", "#E65100")
      .attr("font-family", "var(--mono)")
      .attr("font-size", 9)
      .text("ref threshold (+0.94)");

    const barsA = [
      { k: "Raw Span", v: film.baseSignal, color: "#673AB7", sub: "1.00×" },
      {
        k: "Unbounded Gate",
        v: film.unboundedOut,
        color: contentType === "injected_exploit" && film.unboundedOut < film.blockLogitRef ? "#C62828" : "#607D8B",
        sub: `${film.unboundedGain.toFixed(2)}×`,
      },
      {
        k: "v13.3 Bounded FiLM",
        v: film.boundedOut,
        color: "#2E7D32",
        sub: `${film.boundedGain.toFixed(2)}×`,
      },
    ];

    const yZeroA = yA(0);
    for (const b of barsA) {
      const bx = xA(b.k);
      const bw = xA.bandwidth();
      const top = Math.min(yZeroA, yA(Math.max(-2.4, Math.min(4.8, b.v))));
      const bot = Math.max(yZeroA, yA(Math.max(-2.4, Math.min(4.8, b.v))));
      filmSvg
        .append("rect")
        .attr("x", bx)
        .attr("y", top)
        .attr("width", bw)
        .attr("height", Math.max(3, bot - top))
        .attr("rx", 4)
        .attr("fill", b.color)
        .attr("fill-opacity", 0.88);
      filmSvg
        .append("text")
        .attr("x", bx + bw / 2)
        .attr("y", b.v >= 0 ? top - 5 : bot + 12)
        .attr("text-anchor", "middle")
        .attr("fill", "#000000")
        .attr("font-family", "var(--mono)")
        .attr("font-size", 10)
        .attr("font-weight", 700)
        .text(`${b.v >= 0 ? "+" : ""}${b.v.toFixed(2)}`);
      filmSvg
        .append("text")
        .attr("x", bx + bw / 2)
        .attr("y", H - 24)
        .attr("text-anchor", "middle")
        .attr("fill", "#37474F")
        .attr("font-family", "var(--sans)")
        .attr("font-size", 9.8)
        .text(b.k);
      filmSvg
        .append("text")
        .attr("x", bx + bw / 2)
        .attr("y", H - 10)
        .attr("text-anchor", "middle")
        .attr("fill", "#607D8B")
        .attr("font-family", "var(--mono)")
        .attr("font-size", 9)
        .text(`gain ${b.sub}`);
    }

    // ---- Draw Panel B (Dual-Scale MIL + Damped Active LSE vs Haystack Length) ----
    milSvg.selectAll("*").remove();
    const mB = { t: 28, r: 16, b: 44, l: 44 };
    const xB = d3.scaleLinear().domain([0.2, 14.0]).range([mB.l, W - mB.r]);
    const yB = d3.scaleLinear().domain([-4.5, 5.0]).range([H - mB.b, mB.t]);

    [-4, -2, 0, 2, 4].forEach((v) => {
      milSvg
        .append("line")
        .attr("x1", mB.l)
        .attr("x2", W - mB.r)
        .attr("y1", yB(v))
        .attr("y2", yB(v))
        .attr("stroke", v === 0 ? "#78909C" : "#CFD8DC")
        .attr("stroke-width", v === 0 ? 1.2 : 1);
      milSvg
        .append("text")
        .attr("x", mB.l - 6)
        .attr("y", yB(v) + 3.5)
        .attr("text-anchor", "end")
        .attr("fill", "#607D8B")
        .attr("font-family", "var(--mono)")
        .attr("font-size", 9.5)
        .text(v.toFixed(0));
    });

    [0.5, 4, 8, 12].forEach((kb) => {
      milSvg
        .append("text")
        .attr("x", xB(kb))
        .attr("y", H - 22)
        .attr("text-anchor", "middle")
        .attr("fill", "#607D8B")
        .attr("font-family", "var(--mono)")
        .attr("font-size", 9.5)
        .text(`${kb} KB`);
    });
    milSvg
      .append("text")
      .attr("x", (mB.l + W - mB.r) / 2)
      .attr("y", H - 6)
      .attr("text-anchor", "middle")
      .attr("fill", "#607D8B")
      .attr("font-family", "var(--mono)")
      .attr("font-size", 9)
      .text("Field length (up to 8,192-token single-pass horizon)");

    // Reference threshold
    milSvg
      .append("line")
      .attr("x1", mB.l)
      .attr("x2", W - mB.r)
      .attr("y1", yB(mil.blockLogitRef))
      .attr("y2", yB(mil.blockLogitRef))
      .attr("stroke", "#FF6F00")
      .attr("stroke-dasharray", "4,3")
      .attr("stroke-width", 1.2);

    const pts = [];
    for (let kb = 0.2; kb <= 14.05; kb += 0.4) {
      pts.push({ kb, ...simulateDualScaleLse(scenario, kb, lseP) });
    }

    const mkLine = (fn) =>
      d3
        .line()
        .x((d) => xB(d.kb))
        .y((d) => yB(Math.max(-4.4, Math.min(4.9, fn(d)))));

    // Average pooling (red dotted)
    milSvg
      .append("path")
      .datum(pts)
      .attr("fill", "none")
      .attr("stroke", "#607D8B")
      .attr("stroke-width", 1.5)
      .attr("stroke-dasharray", "2,3")
      .attr("d", mkLine((d) => d.avgScore));

    // Naive Bonferroni (-0.55 ln M, red dashed)
    milSvg
      .append("path")
      .datum(pts)
      .attr("fill", "none")
      .attr("stroke", "#C62828")
      .attr("stroke-width", 1.8)
      .attr("stroke-dasharray", "5,3")
      .attr("d", mkLine((d) => d.naiveBonf));

    // v13.3 Dual-Scale Damped Active LSE (green solid)
    milSvg
      .append("path")
      .datum(pts)
      .attr("fill", "none")
      .attr("stroke", "#2E7D32")
      .attr("stroke-width", 2.5)
      .attr("d", mkLine((d) => d.leafLogit));

    // Vertical cursor at haystackKb
    milSvg
      .append("line")
      .attr("x1", xB(haystackKb))
      .attr("x2", xB(haystackKb))
      .attr("y1", mB.t)
      .attr("y2", H - mB.b)
      .attr("stroke", "#673AB7")
      .attr("stroke-width", 1.2)
      .attr("stroke-dasharray", "2,2");

    milSvg
      .append("circle")
      .attr("cx", xB(haystackKb))
      .attr("cy", yB(Math.max(-4.4, Math.min(4.9, mil.leafLogit))))
      .attr("r", 4.5)
      .attr("fill", "#2E7D32")
      .attr("stroke", "#FFFFFF")
      .attr("stroke-width", 1.5);

    milSvg
      .append("circle")
      .attr("cx", xB(haystackKb))
      .attr("cy", yB(Math.max(-4.4, Math.min(4.9, mil.naiveBonf))))
      .attr("r", 4)
      .attr("fill", "#C62828")
      .attr("stroke", "#FFFFFF")
      .attr("stroke-width", 1.2);

    // Compact top-left legend
    const leg = [
      { c: "#2E7D32", lbl: `v13.3 LSE (${mil.leafLogit >= 0 ? "+" : ""}${mil.leafLogit.toFixed(2)})` },
      { c: "#C62828", lbl: `Naive Bonf (${mil.naiveBonf >= 0 ? "+" : ""}${mil.naiveBonf.toFixed(2)})` },
      { c: "#607D8B", lbl: `Avg (${mil.avgScore >= 0 ? "+" : ""}${mil.avgScore.toFixed(2)})` },
    ];
    let lx = mB.l;
    for (const item of leg) {
      milSvg.append("rect").attr("x", lx).attr("y", 6).attr("width", 8).attr("height", 8).attr("rx", 2).attr("fill", item.c);
      milSvg
        .append("text")
        .attr("x", lx + 11)
        .attr("y", 13.5)
        .attr("fill", "#37474F")
        .attr("font-family", "var(--mono)")
        .attr("font-size", 8.8)
        .text(item.lbl);
      lx += item.lbl.length * 5.6 + 18;
    }
  }

  makeButtonGroup(
    "#fig4-film-genre",
    [
      { id: "html", label: "HTML Email" },
      { id: "access_log", label: "Access Log" },
      { id: "markdown", label: "Markdown" },
      { id: "short", label: "Short Param" },
    ],
    genreId,
    (id) => {
      genreId = id;
      render();
    }
  );

  makeButtonGroup(
    "#fig4-film-content",
    [
      { id: "injected_exploit", label: "Injected Exploit" },
      { id: "benign_tag", label: "Benign Tag (<div>)" },
    ],
    contentType,
    (id) => {
      contentType = id;
      render();
    }
  );

  makeButtonGroup(
    "#fig4-mil-scenario",
    [
      { id: "tiny_needle", label: "4 B Needle in Prose" },
      { id: "sqli_in_html", label: "SQLi in HTML" },
      { id: "noisy_benign", label: "Noisy Benign Doc" },
    ],
    scenario,
    (id) => {
      scenario = id;
      render();
    }
  );

  kbSlider.value = String(haystackKb);
  kbSlider.addEventListener("input", () => {
    haystackKb = Number(kbSlider.value);
    render();
  });

  render();
}

// ============================================================================
// FIGURE 5: SYMMETRIC PER-CHANNEL INT8 QUANTIZATION (STARTS AT 1.0x REAL!)
// ============================================================================

function initFigure5() {
  const qs = DATA.quant_sample;
  const weights = qs.weights_fp32; // all 48 real pre-QAT FP32 weights of meso_fc1.weight row 44
  let mode = "per_tensor";
  let outlierMult = 1.0; // Audit fix: starts strictly at 1.0x unmodified real v13.3 weights!

  const slider = document.getElementById("fig5-outlier-slider");
  const sliderVal = document.getElementById("fig5-outlier-val");
  const metricsEl = d3.select("#fig5-quant-metrics");
  const stage = d3.select("#fig5-quant-svg");

  const W = 820;
  const H = 266;
  const m = { t: 26, r: 16, b: 36, l: 54 };
  const svg = stage
    .append("svg")
    .attr("viewBox", `0 0 ${W} ${H}`)
    .attr("role", "img")
    .attr("aria-label", "Real pre-QAT v13.3 meso_fc1 weights under per-tensor vs per-channel INT8 quantization");

  function render() {
    const res = evaluateQuantization(weights, qs.loud_max_abs, outlierMult, mode);
    sliderVal.textContent =
      outlierMult === 1.0
        ? "1.0× (real unmodified)"
        : `${outlierMult.toFixed(1)}× (simulated)`;

    const tiles = [
      {
        lbl: "Quantization Mode",
        val: mode === "per_channel" ? "Per-Channel (fp16)" : "Per-Tensor (fp16)",
        sub: `Row ${qs.quiet_row_index} vs Row ${qs.loud_row_index} (${res.ratioToQuiet.toFixed(2)}× range)`,
        cls: mode === "per_channel" ? "good" : "warn",
      },
      {
        lbl: "Signal-to-Noise (SNR)",
        val: `${res.snrDb.toFixed(1)} dB`,
        sub: "Higher = cleaner fidelity",
        cls: res.snrDb >= 44 ? "good" : res.snrDb >= 32 ? "warn" : "bad",
      },
      {
        lbl: "Max Rounding Error",
        val: res.maxAbsErr.toFixed(5),
        sub: `Step s = ${res.scale.toFixed(5)} (fp16)`,
        cls: res.maxAbsErr <= 0.0012 ? "good" : res.maxAbsErr <= 0.005 ? "warn" : "bad",
      },
      {
        lbl: "Crushed to Zero",
        val: `${res.zeroedCount} / ${weights.length}`,
        sub: "Non-trivial weights forced to q=0",
        cls: res.zeroedCount === 0 ? "good" : "bad",
      },
    ];

    metricsEl
      .selectAll("div.metric-tile")
      .data(tiles)
      .join("div")
      .attr("class", "metric-tile")
      .html(
        (d) =>
          `<div class="mt-lbl">${d.lbl}</div>` +
          `<div class="mt-val ${d.cls}">${d.val}</div>` +
          `<div class="mt-sub">${d.sub}</div>`
      );

    svg.selectAll("*").remove();
    const x = d3
      .scaleBand()
      .domain(res.items.map((d) => String(d.idx)))
      .range([m.l, W - m.r])
      .padding(0.24);
    const yMax = Math.max(0.26, qs.quiet_max_abs * 1.15);
    const y = d3.scaleLinear().domain([-yMax, yMax]).range([H - m.b, m.t]);
    const y0 = y(0);

    [-0.2, -0.1, 0, 0.1, 0.2].forEach((v) => {
      svg
        .append("line")
        .attr("x1", m.l)
        .attr("x2", W - m.r)
        .attr("y1", y(v))
        .attr("y2", y(v))
        .attr("stroke", v === 0 ? "#78909C" : "#CFD8DC")
        .attr("stroke-width", v === 0 ? 1.2 : 1);
      svg
        .append("text")
        .attr("x", m.l - 7)
        .attr("y", y(v) + 3.5)
        .attr("text-anchor", "end")
        .attr("fill", "#607D8B")
        .attr("font-family", "var(--mono)")
        .attr("font-size", 9.5)
        .text(v.toFixed(1));
    });

    // Quantized reconstructed bars (highlight non-trivial crushed-to-zero weights in red!)
    const barColor = mode === "per_channel" ? "#2E7D32" : "#FF6F00";
    svg
      .selectAll("rect.qbar")
      .data(res.items)
      .join("rect")
      .attr("class", "qbar")
      .attr("x", (d) => x(String(d.idx)))
      .attr("y", (d) => Math.min(y0, y(d.wHat)))
      .attr("width", x.bandwidth())
      .attr("height", (d) => Math.max(1.5, Math.abs(y(d.wHat) - y0)))
      .attr("rx", 2)
      .attr("fill", (d) => (d.q === 0 && Math.abs(d.w) > 0.005 ? "#C62828" : barColor))
      .attr("fill-opacity", (d) => (d.q === 0 && Math.abs(d.w) > 0.005 ? 0.95 : 0.72))
      .style("cursor", "crosshair")
      .on("mouseenter", (evt, d) => {
        showTip(
          evt,
          `<div class="tt-title">${qs.layer_name}[${qs.quiet_row_index}, ${d.idx}]</div>` +
            `<div class="tt-row"><span>True FP32</span><span>${d.w.toFixed(5)}</span></div>` +
            `<div class="tt-row"><span>INT8 code q</span><span>${d.q} (of [-127, 127])</span></div>` +
            `<div class="tt-row"><span>Reconstructed</span><span>${d.wHat.toFixed(5)}</span></div>` +
            `<div class="tt-row"><span>Abs error</span><span>${d.absErr.toFixed(5)}</span></div>`
        );
      })
      .on("mousemove", moveTip)
      .on("mouseleave", hideTip);

    // Red rounding error whiskers between true FP32 dot and quantized bar top
    svg
      .selectAll("line.err")
      .data(res.items)
      .join("line")
      .attr("x1", (d) => x(String(d.idx)) + x.bandwidth() / 2)
      .attr("x2", (d) => x(String(d.idx)) + x.bandwidth() / 2)
      .attr("y1", (d) => y(d.w))
      .attr("y2", (d) => y(d.wHat))
      .attr("stroke", "#C62828")
      .attr("stroke-width", 2);

    // True FP32 dots
    svg
      .selectAll("circle.fp32")
      .data(res.items)
      .join("circle")
      .attr("cx", (d) => x(String(d.idx)) + x.bandwidth() / 2)
      .attr("cy", (d) => y(d.w))
      .attr("r", 2.7)
      .attr("fill", "#263238")
      .attr("stroke", "#FFFFFF")
      .attr("stroke-width", 0.8)
      .style("pointer-events", "none");

    // X-axis labels every 8th weight
    res.items
      .filter((d) => d.idx % 8 === 0 || d.idx === weights.length - 1)
      .forEach((d) => {
        svg
          .append("text")
          .attr("x", x(String(d.idx)) + x.bandwidth() / 2)
          .attr("y", H - 16)
          .attr("text-anchor", "middle")
          .attr("fill", "#607D8B")
          .attr("font-family", "var(--mono)")
          .attr("font-size", 9.5)
          .text(`w[${d.idx}]`);
      });

    svg
      .append("text")
      .attr("x", W - m.r)
      .attr("y", 14)
      .attr("text-anchor", "end")
      .attr("fill", "#607D8B")
      .attr("font-family", "var(--mono)")
      .attr("font-size", 9.5)
      .text(
        `White dots = true FP32 (${qs.layer_name} row ${qs.quiet_row_index}, all 48 weights) · Red lines = rounding error`
      );
  }

  makeButtonGroup(
    "#fig5-quant-toggle",
    [
      { id: "per_tensor", label: "Per-Tensor INT8 (Shared Scale)" },
      { id: "per_channel", label: "v13.3 Per-Channel INT8 (fp16)" },
    ],
    mode,
    (id) => {
      mode = id;
      render();
    }
  );

  slider.value = "1";
  slider.addEventListener("input", () => {
    outlierMult = Number(slider.value);
    render();
  });

  render();
}

// ============================================================================
// FIGURE 6: DECOUPLED ILLUSTRATIVE 2D SURFACE + LITERAL TREE #0 + TOP SPLITS
// ============================================================================

function initFigure6() {
  let monotonic = false; // Break it first (show inversion pockets), then fix it!
  let crsScore = 0.0;
  let probe = { atkLogit: 1.6, genreProb: 0.25 };

  const crsSlider = document.getElementById("fig6-crs-slider");
  const crsVal = document.getElementById("fig6-crs-val");
  const heatStage = d3.select("#fig6-gbdt-svg");
  const surfaceReadout = d3.select("#fig6-surface-readout");
  const traceEl = d3.select("#fig6-tree-trace");
  const splitsStage = d3.select("#fig6-splits-svg");

  const W = 380;
  const H = 264;
  const m = { t: 18, r: 14, b: 42, l: 48 };
  const svg = heatStage
    .append("svg")
    .attr("viewBox", `0 0 ${W} ${H}`)
    .attr("role", "img")
    .attr("aria-label", "Illustrative 2D GBDT risk surface showing monotonic vs unconstrained regions");

  const nx = 22;
  const ny = 18;
  const xDom = [-4.0, 4.5];
  const yDom = [0.0, 1.0];
  const xScale = d3.scaleLinear().domain(xDom).range([m.l, W - m.r]);
  const yScale = d3.scaleLinear().domain(yDom).range([H - m.b, m.t]);
  const cellW = (W - m.l - m.r) / nx;
  const cellH = (H - m.t - m.b) / ny;

  const colorScale = d3
    .scaleLinear()
    .domain([0.0, 0.396, 0.72, 1.0])
    .range(["#E8F5E9", "#2E7D32", "#FF6F00", "#C62828"]);

  function renderTopSplits() {
    const splits = DATA.gbdt.top_splits.slice(0, 10);
    const sW = 820;
    const sH = 264;
    const sm = { t: 28, r: 58, b: 14, l: 256 };
    splitsStage.selectAll("*").remove();
    const ssvg = splitsStage
      .append("svg")
      .attr("viewBox", `0 0 ${sW} ${sH}`)
      .attr("role", "img")
      .attr("aria-label", "Real top-10 most frequently split features across all 200 trees in FastSyntax v13.3");

    const sx = d3
      .scaleLinear()
      .domain([0, d3.max(splits, (d) => d.splits) * 1.08])
      .range([sm.l, sW - sm.r]);
    const sy = d3
      .scaleBand()
      .domain(splits.map((d) => d.label))
      .range([sm.t, sH - sm.b])
      .padding(0.24);

    ssvg
      .append("text")
      .attr("x", sm.l)
      .attr("y", 15)
      .attr("fill", "#263238")
      .attr("font-family", "var(--mono)")
      .attr("font-size", 11)
      .attr("font-weight", 700)
      .text(
        `Actual Top-10 Split Counts Across ${DATA.gbdt.n_trees} Trees (${DATA.gbdt.total_nodes.toLocaleString()} Nodes · 0 Shortcut Splits)`
      );

    splits.forEach((d) => {
      const yPos = sy(d.label);
      const isBen = d.mono < 0;
      const isRule = d.feat >= 34;
      const col = isBen ? "#673AB7" : isRule ? "#FF6F00" : "#2E7D32";

      ssvg
        .append("text")
        .attr("x", sm.l - 10)
        .attr("y", yPos + sy.bandwidth() / 2 + 3.5)
        .attr("text-anchor", "end")
        .attr("fill", "#37474F")
        .attr("font-family", "var(--mono)")
        .attr("font-size", 10)
        .text(d.label);

      ssvg
        .append("rect")
        .attr("x", sm.l)
        .attr("y", yPos)
        .attr("width", Math.max(2, sx(d.splits) - sm.l))
        .attr("height", sy.bandwidth())
        .attr("rx", 3)
        .attr("fill", col)
        .attr("fill-opacity", 0.86);

      ssvg
        .append("text")
        .attr("x", sx(d.splits) + 7)
        .attr("y", yPos + sy.bandwidth() / 2 + 3.5)
        .attr("fill", "#263238")
        .attr("font-family", "var(--mono)")
        .attr("font-size", 10)
        .attr("font-weight", 600)
        .text(`${d.splits}`);
    });
  }

  function render() {
    crsVal.textContent = `CRS PL1 (f56) = ${crsScore.toFixed(1)}`;
    svg.selectAll("*").remove();

    const cells = [];
    for (let ix = 0; ix < nx; ix++) {
      for (let iy = 0; iy < ny; iy++) {
        const ax = xDom[0] + ((ix + 0.5) / nx) * (xDom[1] - xDom[0]);
        const gp = yDom[0] + ((iy + 0.5) / ny) * (yDom[1] - yDom[0]);
        const ev = evaluateIllustrative2DSurface(ax, gp, crsScore, monotonic);
        cells.push({ ix, iy, ax, gp, prob: ev.prob });
      }
    }

    svg
      .selectAll("rect.cell")
      .data(cells)
      .join("rect")
      .attr("x", (d) => m.l + d.ix * cellW)
      .attr("y", (d) => H - m.b - (d.iy + 1) * cellH)
      .attr("width", cellW + 0.5)
      .attr("height", cellH + 0.5)
      .attr("fill", (d) => colorScale(d.prob))
      .style("cursor", "crosshair")
      .on("click", (_, d) => {
        probe = { atkLogit: Number(d.ax.toFixed(2)), genreProb: Number(d.gp.toFixed(2)) };
        render();
      });

    // Axes
    [-4, -2, 0, 2, 4].forEach((v) => {
      svg
        .append("text")
        .attr("x", xScale(v))
        .attr("y", H - 24)
        .attr("text-anchor", "middle")
        .attr("fill", "#607D8B")
        .attr("font-family", "var(--mono)")
        .attr("font-size", 9.5)
        .text(v.toFixed(0));
    });
    [0.0, 0.5, 1.0].forEach((v) => {
      svg
        .append("text")
        .attr("x", m.l - 7)
        .attr("y", yScale(v) + 3.5)
        .attr("text-anchor", "end")
        .attr("fill", "#607D8B")
        .attr("font-family", "var(--mono)")
        .attr("font-size", 9.5)
        .text(v.toFixed(1));
    });

    svg
      .append("text")
      .attr("x", (m.l + W - m.r) / 2)
      .attr("y", H - 8)
      .attr("text-anchor", "middle")
      .attr("fill", "#37474F")
      .attr("font-family", "var(--mono)")
      .attr("font-size", 9.5)
      .text("Neural Meso / Leaf Attack Logit (+1)");

    svg
      .append("text")
      .attr("transform", `translate(13, ${(m.t + H - m.b) / 2}) rotate(-90)`)
      .attr("text-anchor", "middle")
      .attr("fill", "#37474F")
      .attr("font-family", "var(--mono)")
      .attr("font-size", 9.5)
      .text("Benign Genre Prob (-1)");

    // Probe crosshair
    const px = xScale(probe.atkLogit);
    const py = yScale(probe.genreProb);
    svg.append("line").attr("x1", px).attr("x2", px).attr("y1", m.t).attr("y2", H - m.b).attr("stroke", "#FFFFFF").attr("stroke-opacity", 0.55).attr("stroke-dasharray", "2,2").style("pointer-events", "none");
    svg.append("line").attr("x1", m.l).attr("x2", W - m.r).attr("y1", py).attr("y2", py).attr("stroke", "#FFFFFF").attr("stroke-opacity", 0.55).attr("stroke-dasharray", "2,2").style("pointer-events", "none");
    svg.append("circle").attr("cx", px).attr("cy", py).attr("r", 5.5).attr("fill", "#FFFFFF").attr("stroke", "#FFFFFF").attr("stroke-width", 2).style("pointer-events", "none");

    // Panel A's OWN decoupled illustrative surface readout
    const surf = evaluateIllustrative2DSurface(probe.atkLogit, probe.genreProb, crsScore, monotonic);
    const verdict =
      surf.prob >= DATA.meta.block_th
        ? `<span class="bad">BLOCK (&gt;= ${DATA.meta.block_th.toFixed(2)})</span>`
        : surf.prob >= DATA.meta.watch_th
        ? `<span class="warn">WATCH (&gt;= ${DATA.meta.watch_th.toFixed(3)})</span>`
        : `<span class="good">ALLOW</span>`;
    surfaceReadout.html(
      `<strong>Illustrative 2D slice at (x=${probe.atkLogit.toFixed(2)}, y=${probe.genreProb.toFixed(2)}, CRS=${crsScore.toFixed(1)}):</strong> ` +
        `illustrative p = <strong>${(surf.prob * 100).toFixed(1)}%</strong> (${verdict}).`
    );

    // Panel B: Strictly decoupled literal Tree #0 walk!
    const walk = walkLiteralTree0(DATA.gbdt.tree0, DATA.gbdt.default_off_axis_vec, {
      atkLogit: probe.atkLogit,
      genreProb: probe.genreProb,
      crsScore,
    });

    const stepHtml = walk.path
      .map((st, idx) => {
        if (st.is_leaf) {
          const sign = st.leafDelta >= 0 ? "+" : "";
          return (
            `<div class="tp-node tp-leaf">` +
            `<strong>Leaf #${st.id} (Tree #0 only):</strong> delta = <strong>${sign}${st.leafDelta.toFixed(4)}</strong> ` +
            `(on base_score ${DATA.gbdt.base_score.toFixed(4)}; full score sums all 200 trees)` +
            `</div>`
          );
        }
        const dir = st.goLeft ? `<= ${st.threshold.toFixed(4)} (left -> #${st.nextId})` : `> ${st.threshold.toFixed(4)} (right -> #${st.nextId})`;
        const srcTag = st.isProbedAxis ? "probed" : "off-axis median";
        return (
          `<div class="tp-node">` +
          `Step ${idx + 1} · Node #${st.id}: <strong>${st.feat_label}</strong> [f${st.feat}, ${srcTag}] = ${st.value.toFixed(3)} ${dir}` +
          `</div>`
        );
      })
      .join("");

    traceEl.html(
      `<div class="tree-path">${stepHtml}</div>` +
        `<div class="tp-meta-note">` +
        `Decoupled from Panel A’s illustrative 2D probability: this panel evaluates only literal <strong>Tree #0</strong> (1 of 200 trees). ` +
        `The X/Y probe drives Tree #0’s correlated neural-logit (f3, f0, f13, f24) and benign-genre (f18, f8, f25) slots proportionally alongside CRS (f56); ` +
        `all remaining off-axis features stay at Cold Blind Suite E benign ML-slice medians.` +
        `</div>`
    );
  }

  makeButtonGroup(
    "#fig6-mono-toggle",
    [
      { id: "unconstrained", label: "Unconstrained (With Inversion Pockets)" },
      { id: "monotonic", label: "FastSyntax v13.3 Monotonic" },
    ],
    "unconstrained",
    (id) => {
      monotonic = id === "monotonic";
      render();
    }
  );

  crsSlider.value = "0";
  crsSlider.addEventListener("input", () => {
    crsScore = Number(crsSlider.value);
    render();
  });

  renderTopSplits();
  render();
}

// ============================================================================
// FIGURE 7: REAL v13.3 COLD BLIND SUITE E PLATT CALIBRATION & BAYES WALL
// ============================================================================

function initFigure7() {
  const cal = DATA.calibration_suite_e;
  const curve = cal.operating_curve;

  let tau = DATA.meta.block_th; // exact 0.720!
  let logPi = -1.0; // 0.10%
  let rocZoom = "op25"; // Default: 0-25% FPR zoom so 1.08% floor, block 0.720, and watch 0.396 breathe cleanly

  const tauSlider = document.getElementById("fig7-tau-slider");
  const tauVal = document.getElementById("fig7-tau-val");
  const piSlider = document.getElementById("fig7-pi-slider");
  const piVal = document.getElementById("fig7-pi-val");
  const cardsEl = d3.select("#fig7-bayes-cards");
  const calStage = d3.select("#fig7-cal-svg");
  const rocStage = d3.select("#fig7-roc-svg");

  // ---- Panel A: Static Reliability Diagram (drawn once cleanly) ----
  function drawReliability() {
    const W = 390;
    const H = 264;
    const m = { t: 24, r: 18, b: 44, l: 48 };
    calStage.selectAll("*").remove();
    const svg = calStage
      .append("svg")
      .attr("viewBox", `0 0 ${W} ${H}`)
      .attr("role", "img")
      .attr("aria-label", "Real FastSyntax v13.3 Suite E 10-bin reliability diagram");

    const x = d3.scaleLinear().domain([0, 1]).range([m.l, W - m.r]);
    const y = d3.scaleLinear().domain([0, 1]).range([H - m.b, m.t]);

    // Highlight sparse middle-bin zone (0.3 to 0.9: n = 24..55 each)
    svg
      .append("rect")
      .attr("x", x(0.3))
      .attr("y", m.t)
      .attr("width", x(0.9) - x(0.3))
      .attr("height", H - m.b - m.t)
      .attr("fill", "#FF6F00")
      .attr("fill-opacity", 0.06);

    svg
      .append("text")
      .attr("x", x(0.6))
      .attr("y", m.t + 13)
      .attr("text-anchor", "middle")
      .attr("fill", "#E65100")
      .attr("font-family", "var(--mono)")
      .attr("font-size", 8.8)
      .text("Low-n middle bins (n = 24..55)");

    [0, 0.25, 0.5, 0.75, 1.0].forEach((v) => {
      svg.append("line").attr("x1", m.l).attr("x2", W - m.r).attr("y1", y(v)).attr("y2", y(v)).attr("stroke", "#CFD8DC");
      svg.append("line").attr("x1", x(v)).attr("x2", x(v)).attr("y1", m.t).attr("y2", H - m.b).attr("stroke", "#CFD8DC");
      svg.append("text").attr("x", m.l - 7).attr("y", y(v) + 3.5).attr("text-anchor", "end").attr("fill", "#607D8B").attr("font-family", "var(--mono)").attr("font-size", 9.5).text(`${Math.round(v * 100)}%`);
      svg.append("text").attr("x", x(v)).attr("y", H - 24).attr("text-anchor", "middle").attr("fill", "#607D8B").attr("font-family", "var(--mono)").attr("font-size", 9.5).text(`${Math.round(v * 100)}%`);
    });

    svg.append("text").attr("x", (m.l + W - m.r) / 2).attr("y", H - 7).attr("text-anchor", "middle").attr("fill", "#37474F").attr("font-family", "var(--mono)").attr("font-size", 9.5).text("Predicted attack probability");
    svg.append("text").attr("transform", `translate(13, ${(m.t + H - m.b) / 2}) rotate(-90)`).attr("text-anchor", "middle").attr("fill", "#37474F").attr("font-family", "var(--mono)").attr("font-size", 9.5).text("Observed attack rate");

    // Perfect diagonal
    svg.append("line").attr("x1", x(0)).attr("y1", y(0)).attr("x2", x(1)).attr("y2", y(1)).attr("stroke", "#607D8B").attr("stroke-dasharray", "4,3").attr("stroke-width", 1.3);

    const rawBins = cal.bins_raw.filter((b) => b.n > 0 && b.emp_rate !== null);
    const plattBins = cal.bins_platt.filter((b) => b.n > 0 && b.emp_rate !== null);
    const rScale = d3.scaleSqrt().domain([1, 1400]).range([3.2, 10.5]);

    const mkLine = d3.line().x((d) => x(d.mean_pred)).y((d) => y(d.emp_rate));
    svg.append("path").datum(rawBins).attr("fill", "none").attr("stroke", "#FF6F00").attr("stroke-width", 1.7).attr("stroke-dasharray", "3,3").attr("d", mkLine);
    svg.append("path").datum(plattBins).attr("fill", "none").attr("stroke", "#2E7D32").attr("stroke-width", 2.3).attr("d", mkLine);

    svg
      .selectAll("circle.raw-bin")
      .data(rawBins)
      .join("circle")
      .attr("cx", (d) => x(d.mean_pred))
      .attr("cy", (d) => y(d.emp_rate))
      .attr("r", (d) => rScale(d.n))
      .attr("fill", "#FF6F00")
      .attr("fill-opacity", 0.45)
      .attr("stroke", "#FF6F00")
      .attr("stroke-width", 1)
      .on("mouseenter", (evt, d) => {
        showTip(
          evt,
          `<div class="tt-title">Raw GBDT Bin [${d.bin_lo.toFixed(1)}, ${d.bin_hi.toFixed(1)})</div>` +
            `<div class="tt-row"><span>Samples (n)</span><span>${d.n}</span></div>` +
            `<div class="tt-row"><span>Mean predicted</span><span>${(d.mean_pred * 100).toFixed(1)}%</span></div>` +
            `<div class="tt-row"><span>Observed attacks</span><span>${(d.emp_rate * 100).toFixed(1)}%</span></div>` +
            (d.n < 60 ? `<div class="tt-sub">Low sample count (n=${d.n}); wide binomial sampling error.</div>` : "")
        );
      })
      .on("mousemove", moveTip)
      .on("mouseleave", hideTip);

    svg
      .selectAll("circle.platt-bin")
      .data(plattBins)
      .join("circle")
      .attr("cx", (d) => x(d.mean_pred))
      .attr("cy", (d) => y(d.emp_rate))
      .attr("r", (d) => rScale(d.n))
      .attr("fill", "#2E7D32")
      .attr("fill-opacity", 0.72)
      .attr("stroke", "#FFFFFF")
      .attr("stroke-width", 1.2)
      .on("mouseenter", (evt, d) => {
        showTip(
          evt,
          `<div class="tt-title">Platt-Calibrated Bin [${d.bin_lo.toFixed(1)}, ${d.bin_hi.toFixed(1)})</div>` +
            `<div class="tt-row"><span>Samples (n)</span><span>${d.n}</span></div>` +
            `<div class="tt-row"><span>Mean predicted</span><span>${(d.mean_pred * 100).toFixed(1)}%</span></div>` +
            `<div class="tt-row"><span>Observed attacks</span><span>${(d.emp_rate * 100).toFixed(1)}%</span></div>` +
            (d.n < 60 ? `<div class="tt-sub">Low sample count (n=${d.n}); wide binomial sampling error.</div>` : "")
        );
      })
      .on("mousemove", moveTip)
      .on("mouseleave", hideTip);

    // Legend top-left
    svg.append("circle").attr("cx", m.l + 8).attr("cy", 11).attr("r", 4).attr("fill", "#2E7D32");
    svg.append("text").attr("x", m.l + 16).attr("y", 14.5).attr("fill", "#37474F").attr("font-family", "var(--mono)").attr("font-size", 9).text(`Platt ECE=${cal.platt_ece_15.toFixed(4)}`);
    svg.append("circle").attr("cx", m.l + 132).attr("cy", 11).attr("r", 4).attr("fill", "#FF6F00");
    svg.append("text").attr("x", m.l + 140).attr("y", 14.5).attr("fill", "#37474F").attr("font-family", "var(--mono)").attr("font-size", 9).text(`Raw ECE=${cal.raw_ece_15.toFixed(4)}`);
  }

  function nearestPoint(t) {
    let best = curve[0];
    let bestD = Infinity;
    for (const p of curve) {
      const d = Math.abs(p.tau - t);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return best;
  }

  const rocW = 390;
  const rocH = 264;
  const rocM = { t: 24, r: 18, b: 44, l: 48 };
  const rocSvg = rocStage
    .append("svg")
    .attr("viewBox", `0 0 ${rocW} ${rocH}`)
    .attr("role", "img")
    .attr("aria-label", "Real FastSyntax v13.3 Suite E TPR vs FPR operating curve");

  function renderDynamic() {
    const pt = nearestPoint(tau);
    const piPct = Math.pow(10, logPi);
    const pi = piPct / 100.0;
    const bayes = computeBayesMetrics(pt.tpr, pt.fpr, pi);

    tauVal.textContent = `τ = ${pt.tau.toFixed(2)}`;
    piVal.textContent = piPct < 1 ? `${piPct.toFixed(2)}%` : `${piPct.toFixed(1)}%`;

    const tiles = [
      {
        lbl: "Suite E Catch (TPR)",
        val: `${(pt.tpr * 100).toFixed(1)}%`,
        sub: `${pt.blocked_atk} / ${cal.n_attacks} attacks`,
        cls: "good",
      },
      {
        lbl: "Suite E False Alarms",
        val: `${(pt.fpr * 100).toFixed(2)}%`,
        sub: `${pt.blocked_ben} / ${cal.n_benign} benign (floor ${cal.det_fpr_floor_pct}%)`,
        cls: pt.fpr <= 0.03 ? "good" : pt.fpr <= 0.07 ? "warn" : "bad",
      },
      {
        lbl: "Bayes Alert Precision",
        val: `${(bayes.precision * 100).toFixed(1)}%`,
        sub: `At π = ${piVal.textContent} attack rate`,
        cls: bayes.precision >= 0.5 ? "good" : bayes.precision >= 0.15 ? "warn" : "bad",
      },
      {
        lbl: "Alerts / 100k Reqs",
        val: `${Math.round(bayes.alertsPer100k).toLocaleString()}`,
        sub: `${Math.round(bayes.trueAlertsPer100k)} true · ${Math.round(bayes.falseAlertsPer100k).toLocaleString()} false`,
        cls: "",
      },
    ];

    cardsEl
      .selectAll("div.metric-tile")
      .data(tiles)
      .join("div")
      .attr("class", "metric-tile")
      .html(
        (d) =>
          `<div class="mt-lbl">${d.lbl}</div>` +
          `<div class="mt-val ${d.cls}">${d.val}</div>` +
          `<div class="mt-sub">${d.sub}</div>`
      );

    // Draw Panel B (Operating Curve with clean 0-25% operational zoom vs full 0-43% curve)
    rocSvg.selectAll("*").remove();
    const fullMaxFpr = Math.max(0.42, d3.max(curve, (d) => d.fpr) * 1.06);
    const maxFpr = rocZoom === "op25" ? 0.25 : fullMaxFpr;
    const xTicks = rocZoom === "op25" ? [0, 0.05, 0.10, 0.15, 0.20, 0.25] : [0, 0.10, 0.20, 0.30, 0.40];
    const x = d3.scaleLinear().domain([0, maxFpr]).range([rocM.l, rocW - rocM.r]);
    const y = d3.scaleLinear().domain([0.75, 1.0]).range([rocH - rocM.b, rocM.t]);

    // Clip path for plotted curve so tail > 25% FPR never spills past right border in zoomed mode
    rocSvg
      .append("defs")
      .append("clipPath")
      .attr("id", "fig7-roc-clip")
      .append("rect")
      .attr("x", rocM.l)
      .attr("y", rocM.t)
      .attr("width", rocW - rocM.l - rocM.r)
      .attr("height", rocH - rocM.t - rocM.b);

    // Deterministic Stage 0+2a FPR floor shaded red zone
    const floorFpr = cal.det_fpr_floor_pct / 100.0;
    rocSvg
      .append("rect")
      .attr("x", x(0))
      .attr("y", rocM.t)
      .attr("width", Math.max(2, x(floorFpr) - x(0)))
      .attr("height", rocH - rocM.b - rocM.t)
      .attr("fill", "#C62828")
      .attr("fill-opacity", 0.18);

    rocSvg
      .append("text")
      .attr("x", x(floorFpr) + 4)
      .attr("y", rocM.t + 12)
      .attr("fill", "#B71C1C")
      .attr("font-family", "var(--mono)")
      .attr("font-size", 8.8)
      .text(`${cal.det_fpr_floor_pct}% det floor`);

    [0.75, 0.80, 0.85, 0.90, 0.95, 1.0].forEach((v) => {
      rocSvg.append("line").attr("x1", rocM.l).attr("x2", rocW - rocM.r).attr("y1", y(v)).attr("y2", y(v)).attr("stroke", "#CFD8DC");
      rocSvg.append("text").attr("x", rocM.l - 7).attr("y", y(v) + 3.5).attr("text-anchor", "end").attr("fill", "#607D8B").attr("font-family", "var(--mono)").attr("font-size", 9.5).text(`${Math.round(v * 100)}%`);
    });
    xTicks.forEach((v) => {
      rocSvg.append("line").attr("x1", x(v)).attr("x2", x(v)).attr("y1", rocM.t).attr("y2", rocH - rocM.b).attr("stroke", "#CFD8DC");
      rocSvg.append("text").attr("x", x(v)).attr("y", rocH - 24).attr("text-anchor", "middle").attr("fill", "#607D8B").attr("font-family", "var(--mono)").attr("font-size", 9.5).text(`${Math.round(v * 100)}%`);
    });

    rocSvg.append("text").attr("x", (rocM.l + rocW - rocM.r) / 2).attr("y", rocH - 7).attr("text-anchor", "middle").attr("fill", "#37474F").attr("font-family", "var(--mono)").attr("font-size", 9.5).text("Measured Suite E FPR");
    rocSvg.append("text").attr("transform", `translate(13, ${(rocM.t + rocH - rocM.b) / 2}) rotate(-90)`).attr("text-anchor", "middle").attr("fill", "#37474F").attr("font-family", "var(--mono)").attr("font-size", 9.5).text("Measured Suite E Recall (TPR)");

    const line = d3.line().x((d) => x(d.fpr)).y((d) => y(Math.max(0.75, d.tpr)));
    rocSvg
      .append("path")
      .datum(curve)
      .attr("clip-path", "url(#fig7-roc-clip)")
      .attr("fill", "none")
      .attr("stroke", "#673AB7")
      .attr("stroke-width", 2.3)
      .attr("d", line);

    // Mark watch_th (0.396) and block_th (0.720)
    const ptWatch = nearestPoint(DATA.meta.watch_th);
    const ptBlock = nearestPoint(DATA.meta.block_th);

    rocSvg.append("circle").attr("cx", x(ptWatch.fpr)).attr("cy", y(ptWatch.tpr)).attr("r", 4).attr("fill", "#FF6F00").attr("stroke", "#FFFFFF").attr("stroke-width", 1.2);
    rocSvg.append("text").attr("x", x(ptWatch.fpr) + 9).attr("y", y(ptWatch.tpr) + 13).attr("fill", "#E65100").attr("font-family", "var(--mono)").attr("font-size", 8.8).text("watch 0.396");

    rocSvg.append("circle").attr("cx", x(ptBlock.fpr)).attr("cy", y(ptBlock.tpr)).attr("r", 4.5).attr("fill", "#2E7D32").attr("stroke", "#FFFFFF").attr("stroke-width", 1.2);
    rocSvg.append("text").attr("x", x(ptBlock.fpr) + 11).attr("y", y(ptBlock.tpr) + 14).attr("fill", "#1B5E20").attr("font-family", "var(--mono)").attr("font-size", 8.8).text("block 0.720");

    // Active slider cursor (clamp cleanly with indicator if zoomed past 25% FPR)
    if (pt.fpr <= maxFpr) {
      rocSvg.append("circle").attr("cx", x(pt.fpr)).attr("cy", y(Math.max(0.75, pt.tpr))).attr("r", 6.2).attr("fill", "none").attr("stroke", "#FFFFFF").attr("stroke-width", 2);
    } else {
      rocSvg.append("circle").attr("cx", rocW - rocM.r - 4).attr("cy", y(Math.max(0.75, pt.tpr))).attr("r", 5.5).attr("fill", "none").attr("stroke", "#FFFFFF").attr("stroke-dasharray", "2,2").attr("stroke-width", 1.8);
      rocSvg.append("text").attr("x", rocW - rocM.r - 12).attr("y", y(Math.max(0.75, pt.tpr)) + 16).attr("text-anchor", "end").attr("fill", "#263238").attr("font-family", "var(--mono)").attr("font-size", 8.5).text(`-> ${(pt.fpr * 100).toFixed(1)}% FPR`);
    }
  }

  if (document.getElementById("fig7-roc-zoom")) {
    makeButtonGroup(
      "#fig7-roc-zoom",
      [
        { id: "op25", label: "Zoom 0-25% FPR" },
        { id: "full", label: "Full Curve (0-43%)" },
      ],
      rocZoom,
      (id) => {
        rocZoom = id;
        renderDynamic();
      }
    );
  }

  tauSlider.value = String(DATA.meta.block_th);
  tauSlider.addEventListener("input", () => {
    tau = Number(tauSlider.value);
    renderDynamic();
  });

  piSlider.value = String(logPi);
  piSlider.addEventListener("input", () => {
    logPi = Number(piSlider.value);
    renderDynamic();
  });

  drawReliability();
  renderDynamic();
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// ============================================================================
// BOOTSTRAP
// ============================================================================

initFigure0();
initFigure1();
initFigure2();
initFigure3();
initFigure4();
initFigure5();
initFigure6();
initFigure7();
