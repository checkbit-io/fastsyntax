/**
 * Pure JavaScript mirrors of FastSyntax v13.3 mathematical primitives.
 * Matches crates/checkbit-syntax/src/v13.rs for Stage 1 canonicalization,
 * 1,024-token Hybrid Byte-Level BPE, symmetric centered receptive fields,
 * bounded FiLM + Dual-Scale Damped Active LogSumExp, fp16-scale INT8
 * quantization, literal 8-byte Tree #0 traversal, and Platt / Bayes math.
 *
 * Strictly zero DOM dependencies so Node verification imports it directly.
 */

export const TOK_PAD = 256;
export const TOK_BOS = 257;
export const TOK_EOS = 258;
export const TOK_REP_COLLAPSED = 259;
export const TOK_TR39_FOLDED = 260;
export const TOK_INVIS_STRIPPED = 261;
export const TOK_BIDI_CTRL = 262;
export const TOK_BAD_UTF8 = 263;
export const PINNED_START = 264;
export const BPE_START = 360;

export const SPECIAL_TAG_NAMES = {
  256: "[PAD]",
  257: "[BOS]",
  258: "[EOS]",
  259: "[REP_COLLAPSED]",
  260: "[TR39_FOLDED]",
  261: "[INVIS_STRIPPED]",
  262: "[BIDI_CTRL]",
  263: "[BAD_UTF8]",
};

const utf8Encoder = new TextEncoder();
const utf8Strict = new TextDecoder("utf-8", { fatal: true });

function formatTokenBytes(bytes) {
  try {
    const s = utf8Strict.decode(bytes);
    if (!/[\u0000-\u001f\u007f-\u009f]/.test(s)) {
      return s.replace(/ /g, "␣").replace(/\n/g, "\\n");
    }
  } catch (_) {}
  return Array.from(bytes, (b) => `0x${b.toString(16).toUpperCase().padStart(2, "0")}`).join(" ");
}

export function sigmoid(x) {
  if (x >= 0) return 1.0 / (1.0 + Math.exp(-x));
  const e = Math.exp(x);
  return e / (1.0 + e);
}

export function roundToF16(val) {
  // Exact IEEE-754 binary16 round-to-nearest-even via Float32Array bit manipulation
  const f32 = new Float32Array(1);
  const u32 = new Uint32Array(f32.buffer);
  f32[0] = val;
  const x = u32[0];
  const sign = (x >>> 16) & 0x8000;
  let exp = ((x >>> 23) & 0xff) - 127 + 15;
  let frac = x & 0x7fffff;
  let h;
  if (exp <= 0) {
    if (exp < -10) {
      h = sign;
    } else {
      frac = (frac | 0x800000) >>> (1 - exp);
      if ((frac & 0x1000) && ((frac & 0x2000) || (frac & 0xfff))) frac += 0x2000;
      h = sign | (frac >>> 13);
    }
  } else if (exp >= 31) {
    h = sign | 0x7c00;
  } else {
    if ((frac & 0x1000) && ((frac & 0x2000) || (frac & 0xfff))) {
      frac += 0x2000;
      if (frac & 0x800000) {
        frac = 0;
        exp += 1;
      }
    }
    h = exp >= 31 ? (sign | 0x7c00) : (sign | (exp << 10) | (frac >>> 13));
  }
  // Decode h back to f32
  const hs = (h & 0x8000) << 16;
  const he = (h >>> 10) & 0x1f;
  let hf = h & 0x3ff;
  if (he === 0) {
    if (hf === 0) {
      u32[0] = hs;
      return f32[0];
    }
    let e = 127 - 14;
    while ((hf & 0x400) === 0) {
      hf <<= 1;
      e -= 1;
    }
    hf &= 0x3ff;
    u32[0] = hs | (e << 23) | (hf << 13);
    return f32[0];
  }
  if (he === 31) {
    u32[0] = hs | (0xff << 23) | (hf << 13);
    return f32[0];
  }
  u32[0] = hs | ((he + 112) << 23) | (hf << 13);
  return f32[0];
}

// ============================================================================
// PRIMITIVE 1: Stage 1 Canonicalization (Exact mirror of v13.rs)
// ============================================================================

const SILENT_TR39 = new Map([
  [0x2018, 0x27], [0x2019, 0x27], [0x201a, 0x27], [0x201b, 0x27],
  [0x2032, 0x27], [0x02bc, 0x27], [0x02b9, 0x27], [0x00b4, 0x27],
  [0x201c, 0x22], [0x201d, 0x22], [0x201e, 0x22], [0x2033, 0x22],
  [0x3002, 0x2e],
  [0x2010, 0x2d], [0x2011, 0x2d], [0x2012, 0x2d], [0x2013, 0x2d],
  [0x2014, 0x2d], [0x2212, 0x2d],
  [0x00a0, 0x20], [0x2000, 0x20], [0x2001, 0x20], [0x2002, 0x20],
  [0x2003, 0x20], [0x2009, 0x20], [0x202f, 0x20], [0x3000, 0x20],
]);

const HOMOGLYPH_TR39 = new Map([
  [0x0430, 0x61], [0x0410, 0x61], [0x03b1, 0x61], [0x0391, 0x61],
  [0x0412, 0x62], [0x0392, 0x62],
  [0x0441, 0x63], [0x0421, 0x63], [0x03f2, 0x63],
  [0x0435, 0x65], [0x0415, 0x65], [0x0454, 0x65], [0x03b5, 0x65], [0x0395, 0x65],
  [0x04bb, 0x68], [0x041d, 0x68], [0x0397, 0x68],
  [0x0456, 0x69], [0x0406, 0x69], [0x03b9, 0x69], [0x0399, 0x69],
  [0x0458, 0x6a], [0x0408, 0x6a],
  [0x041a, 0x6b], [0x043a, 0x6b], [0x03ba, 0x6b], [0x039a, 0x6b],
  [0x04cf, 0x6c], [0x041c, 0x6d], [0x039c, 0x6d], [0x039d, 0x6e],
  [0x043e, 0x6f], [0x041e, 0x6f], [0x03bf, 0x6f], [0x039f, 0x6f],
  [0x0440, 0x70], [0x0420, 0x70], [0x03c1, 0x70], [0x03a1, 0x70],
  [0x0433, 0x72], [0x0455, 0x73], [0x0405, 0x73],
  [0x0422, 0x74], [0x03a4, 0x74], [0x03c5, 0x75], [0x03bd, 0x76],
  [0x0445, 0x78], [0x0425, 0x78], [0x03c7, 0x78], [0x03a7, 0x78],
  [0x0443, 0x79], [0x0423, 0x79], [0x03a5, 0x79], [0x0396, 0x7a],
]);

const EXPLICIT_TR39 = new Map([
  [0x0251, 0x61], [0x217d, 0x63], [0x217e, 0x64], [0x0261, 0x67],
  [0x0131, 0x69], [0x2170, 0x69], [0x217c, 0x6c], [0x217f, 0x6d],
  [0x27e8, 0x3c], [0x3008, 0x3c], [0xfe64, 0x3c],
  [0x27e9, 0x3e], [0x3009, 0x3e], [0xfe65, 0x3e],
  [0x2044, 0x2f], [0x2215, 0x2f], [0x29f8, 0x2f], [0xff0f, 0x2f],
  [0x2216, 0x5c], [0x29f5, 0x5c], [0xfe68, 0x5c], [0xff3c, 0x5c],
  [0x2024, 0x2e], [0xff0e, 0x2e], [0xfe52, 0x2e],
  [0xfe63, 0x2d], [0x2223, 0x7c], [0x2758, 0x7c], [0xff5c, 0x7c],
  [0x037e, 0x3b], [0xfe54, 0x3b], [0xfe66, 0x3d],
  [0xfe59, 0x28], [0xfe5a, 0x29], [0xfe5b, 0x7b], [0xfe5c, 0x7d],
  [0xfe69, 0x24], [0xfe6a, 0x25], [0xfe60, 0x26], [0xfe5f, 0x23], [0x01c3, 0x21],
]);

const SILENT_FULLWIDTH = new Set([0xff01, 0xff08, 0xff09, 0xff0c, 0xff1a, 0xff1f, 0xff5e]);

function tr39AsciiFold(cp) {
  if (cp >= 0xff01 && cp <= 0xff5e) {
    let b = cp - 0xfee0;
    if (b >= 65 && b <= 90) b += 32;
    return SILENT_FULLWIDTH.has(cp)
      ? { kind: "silent", byte: b }
      : { kind: "explicit", byte: b };
  }
  if (cp >= 0x1d400 && cp <= 0x1d7ff) {
    const off = ((cp - 0x1d400) % 52) % 26;
    return { kind: "explicit", byte: 97 + off };
  }
  if (SILENT_TR39.has(cp)) return { kind: "silent", byte: SILENT_TR39.get(cp) };
  if (HOMOGLYPH_TR39.has(cp)) return { kind: "homoglyph", byte: HOMOGLYPH_TR39.get(cp) };
  if (EXPLICIT_TR39.has(cp)) return { kind: "explicit", byte: EXPLICIT_TR39.get(cp) };
  return null;
}

function isInvisCp(cp) {
  return (
    cp === 0x00ad || cp === 0x034f || cp === 0x061c || cp === 0x115f || cp === 0x1160 ||
    cp === 0x17b4 || cp === 0x17b5 || cp === 0x180e ||
    (cp >= 0x200b && cp <= 0x200d) || (cp >= 0x2060 && cp <= 0x2064) ||
    cp === 0xfeff || cp === 0xffa0
  );
}

function isBidiCp(cp) {
  return (
    cp === 0x200e || cp === 0x200f ||
    (cp >= 0x202a && cp <= 0x202e) || (cp >= 0x2066 && cp <= 0x2069)
  );
}

function isAsciiSyntaxOrAlpha(b) {
  return (
    (b >= 65 && b <= 90) || (b >= 97 && b <= 122) ||
    b === 39 || b === 34 || b === 60 || b === 62 || b === 47 || b === 92 ||
    b === 59 || b === 61 || b === 40 || b === 41 || b === 36 || b === 96
  );
}

function isAsciiWs(b) {
  return b === 32 || b === 9 || b === 10 || b === 13 || b === 11 || b === 12;
}

function hasNearbyAsciiLatinOrSyntax(raw, i, step) {
  for (let k = 1; k <= 3 && i >= k; k++) {
    const b = raw[i - k];
    if (isAsciiWs(b)) break;
    if (isAsciiSyntaxOrAlpha(b)) return true;
  }
  for (let r = 0; r < 3 && i + step + r < raw.length; r++) {
    const b = raw[i + step + r];
    if (isAsciiWs(b)) break;
    if (isAsciiSyntaxOrAlpha(b)) return true;
  }
  return false;
}

export function computeCaseTransitionRate(text) {
  const raw = utf8Encoder.encode(text);
  let transitions = 0;
  let alphaPairs = 0;
  let prevKind = 0;
  let runLen = 0;
  const lim = Math.min(raw.length, 4096);
  for (let i = 0; i < lim; i++) {
    const b = raw[i];
    let kind = 0;
    if (b >= 65 && b <= 90) kind = 2;
    else if (b >= 97 && b <= 122) kind = 1;
    else {
      prevKind = 0;
      runLen = 0;
      continue;
    }
    if (prevKind !== 0) {
      alphaPairs += 1;
      const isTitleInitial = runLen === 1 && prevKind === 2 && kind === 1;
      if (kind !== prevKind && !isTitleInitial) transitions += 1;
    }
    prevKind = kind;
    runLen += 1;
  }
  if (alphaPairs < 3) return 0.0;
  return Math.min(1.0, transitions / alphaPairs);
}

function normRepKey(s) {
  const trimmed = s.trim();
  let out = "";
  let inDig = false;
  for (let i = 0; i < trimmed.length; i++) {
    const c = trimmed.charCodeAt(i);
    if (c >= 48 && c <= 57) {
      if (!inDig) {
        out += "#";
        inDig = true;
      }
    } else {
      inDig = false;
      out += c >= 65 && c <= 90 ? String.fromCharCode(c + 32) : trimmed[i];
    }
  }
  return out;
}

function foldUnicodeTr39Bytes(raw, outSyms, events) {
  let nTr39 = 0;
  let nInvis = 0;
  let nBidi = 0;
  let nBad = 0;
  let nSilent = 0;
  const n = raw.length;
  let i = 0;
  while (i < n) {
    const b = raw[i];
    if (b < 0x80) {
      const nb = b >= 65 && b <= 90 ? b + 32 : b;
      outSyms.push(nb);
      i += 1;
      continue;
    }
    let cp = -1;
    let step = 1;
    if ((b & 0xe0) === 0xc0 && i + 1 < n && (raw[i + 1] & 0xc0) === 0x80) {
      const v = ((b & 0x1f) << 6) | (raw[i + 1] & 0x3f);
      if (v >= 0x80) {
        cp = v;
        step = 2;
      }
    } else if (
      (b & 0xf0) === 0xe0 && i + 2 < n &&
      (raw[i + 1] & 0xc0) === 0x80 && (raw[i + 2] & 0xc0) === 0x80
    ) {
      const v = ((b & 0x0f) << 12) | ((raw[i + 1] & 0x3f) << 6) | (raw[i + 2] & 0x3f);
      if (v >= 0x800 && !(v >= 0xd800 && v <= 0xdfff)) {
        cp = v;
        step = 3;
      }
    } else if (
      (b & 0xf8) === 0xf0 && i + 3 < n &&
      (raw[i + 1] & 0xc0) === 0x80 && (raw[i + 2] & 0xc0) === 0x80 && (raw[i + 3] & 0xc0) === 0x80
    ) {
      const v =
        ((b & 0x07) << 18) | ((raw[i + 1] & 0x3f) << 12) |
        ((raw[i + 2] & 0x3f) << 6) | (raw[i + 3] & 0x3f);
      if (v >= 0x10000 && v <= 0x10ffff) {
        cp = v;
        step = 4;
      }
    }
    if (cp < 0) {
      if (outSyms[outSyms.length - 1] !== TOK_BAD_UTF8) outSyms.push(TOK_BAD_UTF8);
      outSyms.push(b);
      nBad += 1;
      events.push({ kind: "oob", tag: "[BAD_UTF8]", src: `0x${b.toString(16)}`, out: `0x${b.toString(16)}` });
      i += 1;
      continue;
    }
    const origChar = String.fromCodePoint(cp);
    if (isBidiCp(cp)) {
      if (outSyms[outSyms.length - 1] !== TOK_BIDI_CTRL) outSyms.push(TOK_BIDI_CTRL);
      nBidi += 1;
      events.push({ kind: "oob", tag: "[BIDI_CTRL]", src: `U+${cp.toString(16).toUpperCase().padStart(4, "0")}`, out: "(stripped)" });
      i += step;
      continue;
    }
    if (isInvisCp(cp)) {
      if (outSyms[outSyms.length - 1] !== TOK_INVIS_STRIPPED) outSyms.push(TOK_INVIS_STRIPPED);
      nInvis += 1;
      events.push({ kind: "oob", tag: "[INVIS_STRIPPED]", src: `U+${cp.toString(16).toUpperCase().padStart(4, "0")}`, out: "(stripped)" });
      i += step;
      continue;
    }
    const folded = tr39AsciiFold(cp);
    if (folded) {
      if (folded.kind === "silent") {
        outSyms.push(folded.byte);
        nSilent += 1;
        events.push({ kind: "silent", tag: "silent fold", src: `${origChar} (U+${cp.toString(16).toUpperCase().padStart(4, "0")})`, out: String.fromCharCode(folded.byte) });
        i += step;
        continue;
      }
      if (folded.kind === "explicit") {
        if (outSyms[outSyms.length - 1] !== TOK_TR39_FOLDED) outSyms.push(TOK_TR39_FOLDED);
        outSyms.push(folded.byte);
        nTr39 += 1;
        events.push({ kind: "oob", tag: "[TR39_FOLDED]", src: `${origChar} (U+${cp.toString(16).toUpperCase().padStart(4, "0")})`, out: String.fromCharCode(folded.byte) });
        i += step;
        continue;
      }
      if (folded.kind === "homoglyph" && hasNearbyAsciiLatinOrSyntax(raw, i, step)) {
        if (outSyms[outSyms.length - 1] !== TOK_TR39_FOLDED) outSyms.push(TOK_TR39_FOLDED);
        outSyms.push(folded.byte);
        nTr39 += 1;
        events.push({ kind: "oob", tag: "[TR39_FOLDED]", src: `${origChar} (U+${cp.toString(16).toUpperCase().padStart(4, "0")})`, out: String.fromCharCode(folded.byte) });
        i += step;
        continue;
      }
    }
    for (let k = 0; k < step; k++) outSyms.push(raw[i + k]);
    i += step;
  }
  return { nTr39, nInvis, nBidi, nBad, nSilent };
}

export function stage1NormalizeV13(text) {
  const raw = utf8Encoder.encode(text);
  const caseRate = computeCaseTransitionRate(text);
  const stream = [];
  const events = [];
  let nRep = 0;
  let nTr39 = 0;
  let nInvis = 0;
  let nBidi = 0;
  let nBad = 0;
  let nSilent = 0;

  if (raw.length > 384) {
    let sep = null;
    if (text.includes("\n")) sep = "\n";
    else if ((text.match(/; /g) || []).length >= 6) sep = "; ";
    if (sep) {
      const parts = text.split(sep);
      if (parts.length >= 5) {
        const seen = new Map();
        const kept = [];
        let inCollapsed = false;
        for (let idx = 0; idx < parts.length; idx++) {
          const piece = parts[idx] + (idx + 1 < parts.length ? sep : "");
          const k = normRepKey(parts[idx]);
          if (k.length >= 12) {
            const c = (seen.get(k) || 0) + 1;
            seen.set(k, c);
            if (c > 2) {
              nRep += 1;
              if (!inCollapsed) {
                kept.push({ isMark: true, text: "" });
                inCollapsed = true;
              }
              continue;
            }
          }
          inCollapsed = false;
          kept.push({ isMark: false, text: piece });
        }
        if (nRep > 0) {
          events.push({ kind: "oob", tag: "[REP_COLLAPSED]", src: `${nRep} repeated runs`, out: "collapsed in O(N)" });
          for (const seg of kept) {
            if (seg.isMark) {
              stream.push(TOK_REP_COLLAPSED);
            } else {
              const r = foldUnicodeTr39Bytes(utf8Encoder.encode(seg.text), stream, events);
              nTr39 += r.nTr39;
              nInvis += r.nInvis;
              nBidi += r.nBidi;
              nBad += r.nBad;
              nSilent += r.nSilent;
            }
          }
          return {
            inputBytes: raw.length,
            stream,
            stats: { caseRate, nRep, nTr39, nInvis, nBidi, nBad, nSilent },
            events,
          };
        }
      }
    }
  }

  const r = foldUnicodeTr39Bytes(raw, stream, events);
  nTr39 = r.nTr39;
  nInvis = r.nInvis;
  nBidi = r.nBidi;
  nBad = r.nBad;
  nSilent = r.nSilent;
  return {
    inputBytes: raw.length,
    stream,
    stats: { caseRate, nRep, nTr39, nInvis, nBidi, nBad, nSilent },
    events,
  };
}

// ============================================================================
// PRIMITIVE 2: 1,024-Token Hybrid Byte-Level BPE (Exact mirror of V13Tokenizer)
// ============================================================================

export function buildV13Buckets(entriesLatin1) {
  const buckets = Array.from({ length: 256 }, () => []);
  for (let i = 0; i < entriesLatin1.length; i++) {
    const s = entriesLatin1[i];
    if (s.length < 2) continue;
    const bytes = new Uint8Array(s.length);
    for (let k = 0; k < s.length; k++) bytes[k] = s.charCodeAt(k) & 0xff;
    const tid = PINNED_START + i;
    buckets[bytes[0]].push({ bytes, text: s, tid, isPinned: tid < BPE_START });
  }
  for (const b of buckets) b.sort((a, c) => c.bytes.length - a.bytes.length);
  return buckets;
}

function formatByteLabel(b) {
  if (b === 32) return "␣";
  if (b === 10) return "\\n";
  if (b === 13) return "\\r";
  if (b === 9) return "\\t";
  if (b >= 33 && b <= 126) return String.fromCharCode(b);
  return `0x${b.toString(16).toUpperCase().padStart(2, "0")}`;
}

export function tokenizeV13(text, buckets, maxTokens = 512) {
  const st1 = stage1NormalizeV13(text);
  const stream = st1.stream;
  const tokens = [];
  let pos = 0;
  let pinnedHits = 0;
  let bpeHits = 0;
  let oobHits = 0;
  let rawByteHits = 0;
  let utf8RawHits = 0;

  while (pos < stream.length && tokens.length < maxTokens) {
    const sym = stream[pos];
    if (sym >= 256) {
      tokens.push({
        id: sym,
        text: SPECIAL_TAG_NAMES[sym] || `[TAG_${sym}]`,
        kind: "oob",
        len: 1,
      });
      oobHits += 1;
      pos += 1;
      continue;
    }
    let hit = null;
    for (const cand of buckets[sym]) {
      const pl = cand.bytes.length;
      if (pos + pl <= stream.length) {
        let eq = true;
        for (let k = 1; k < pl; k++) {
          if (stream[pos + k] !== cand.bytes[k]) {
            eq = false;
            break;
          }
        }
        if (eq) {
          hit = cand;
          break;
        }
      }
    }
    if (hit) {
      const disp = formatTokenBytes(hit.bytes);
      tokens.push({
        id: hit.tid,
        text: disp,
        kind: hit.isPinned ? "pinned" : "bpe",
        len: hit.bytes.length,
      });
      if (hit.isPinned) pinnedHits += 1;
      else bpeHits += 1;
      pos += hit.bytes.length;
    } else {
      tokens.push({
        id: sym,
        text: formatByteLabel(sym),
        kind: sym >= 0x80 ? "utf8" : "byte",
        len: 1,
      });
      rawByteHits += 1;
      if (sym >= 0x80) utf8RawHits += 1;
      pos += 1;
    }
  }

  return {
    stage1: st1,
    inputBytes: st1.inputBytes,
    streamLen: stream.length,
    tokens,
    pinnedHits,
    bpeHits,
    oobHits,
    rawByteHits,
    utf8RawHits,
    compressionRatio: st1.inputBytes / Math.max(1, tokens.length),
  };
}

// ============================================================================
// PRIMITIVE 3: Symmetric Centered Dilated 1D DS-GLU-TCN Receptive Field
// ============================================================================

export function computeSymmetricReceptiveField(targetT, dilations, seqLen, kernelSize = 5) {
  const half = Math.floor(kernelSize / 2); // 2 for K=5 -> offsets [-2d, -d, 0, +d, +2d]
  const layers = [new Set([targetT])];
  const edges = [];
  for (let b = dilations.length - 1; b >= 0; b--) {
    const d = dilations[b];
    const curr = layers[0];
    const prev = new Set();
    const layerEdges = [];
    for (const pos of curr) {
      for (let off = -half; off <= half; off++) {
        const src = pos + off * d;
        if (src >= 0 && src < seqLen) {
          prev.add(src);
          layerEdges.push({ from: src, to: pos, tap: off + half });
        }
      }
    }
    layers.unshift(prev);
    edges.unshift(layerEdges);
  }
  const sumD = dilations.reduce((a, b) => a + b, 0);
  const theoreticalRF = 1 + (kernelSize - 1) * sumD; // 1 + 4*(1+3+9+27) = 161
  const reachEachSide = half * sumD; // 80 left + 80 right
  const visibleInput = Array.from(layers[0]).sort((a, b) => a - b);
  return {
    layers,
    edges,
    visibleInput,
    theoreticalRF,
    reachEachSide,
  };
}

// ============================================================================
// PRIMITIVE 4: Bounded FiLM + Dual-Scale MIL + Damped Active LogSumExp
// (Illustrative logit simulation anchored to real extracted v13.3 LSE params)
// ============================================================================

export function simulateFilmModulation(genreId, contentType, rawSpanLogit) {
  // Genre context signal g drives raw FiLM gamma/beta.
  // Unbounded sigmoid gate can collapse toward 0.05 on benign HTML/log context,
  // allowing an attacker to hide an exploit inside 4 KB of HTML!
  // v13.3 Bounded FiLM constrains gain = 1 + 0.5*tanh(gamma) in [0.5, 1.5],
  // shift = 0.5*tanh(beta) in [-0.5, 0.5].
  const genreProfiles = {
    html:       { label: "HTML Email (6 KB)",   rawGamma: -2.4, rawBeta: -0.9 },
    access_log: { label: "Access Log (8 KB)",   rawGamma: -2.1, rawBeta: -0.8 },
    markdown:   { label: "Markdown RFC (4 KB)", rawGamma: -1.5, rawBeta: -0.6 },
    short:      { label: "Short Param (32 B)",  rawGamma:  0.8, rawBeta:  0.2 },
  };
  const gp = genreProfiles[genreId] || genreProfiles.html;

  const boundedGain = 1.0 + 0.5 * Math.tanh(gp.rawGamma); // in [0.5, 1.5]
  const boundedShift = 0.5 * Math.tanh(gp.rawBeta);       // in [-0.5, 0.5]
  const unboundedGain = sigmoid(gp.rawGamma * 1.35);      // can collapse near ~0.04!

  // Raw local feature strength before global conditioning
  const baseSignal = contentType === "benign_tag" ? 1.15 : rawSpanLogit;
  const unboundedOut = baseSignal * unboundedGain + (gp.rawBeta * 0.45);
  const boundedOut = baseSignal * boundedGain + boundedShift;

  return {
    genreLabel: gp.label,
    baseSignal,
    boundedGain,
    boundedShift,
    unboundedGain,
    unboundedOut,
    boundedOut,
    blockLogitRef: 0.94, // illustrative log-odds reference near block_th=0.720 -> ln(0.72/0.28)=0.944
  };
}

export function simulateDualScaleLse(scenario, haystackKb, lseParams) {
  const { tau, beta, c, s } = lseParams; // real v13.3: tau=0.35, beta=0.70, c=0.25, s=1.00
  // Approximate 1,024-BPE compression: ~1.8 bytes/token -> tokens = haystackKb * 1024 / 1.8
  const estTokens = Math.min(8192, Math.max(24, Math.round((haystackKb * 1024) / 1.8)));
  const nMicro = estTokens <= 16 ? 1 : Math.floor((estTokens - 16 + 7) / 8) + 1;
  const nMeso = estTokens <= 64 ? 1 : Math.floor((estTokens - 64 + 31) / 32) + 1;

  // Build representative span logit vectors for micro (w=16) and meso (w=64)
  const microZ = [];
  const mesoZ = [];
  if (scenario === "tiny_needle") {
    // 4-byte `id` inside unique English prose: 2 micro spans hit loudly (+4.2, +2.8), rest inert (-3.8)
    // Meso window (64 tokens) gets diluted somewhat (+1.35 peak) because 60/64 tokens are prose
    for (let i = 0; i < nMicro; i++) {
      if (i === Math.floor(nMicro * 0.55)) microZ.push(4.15);
      else if (i === Math.floor(nMicro * 0.55) + 1) microZ.push(2.65);
      else microZ.push(-3.8);
    }
    for (let i = 0; i < nMeso; i++) {
      if (i === Math.floor(nMeso * 0.55)) mesoZ.push(1.35);
      else mesoZ.push(-3.9);
    }
  } else if (scenario === "sqli_in_html") {
    // Multi-clause SQLi buried in 6 KB HTML: meso captures full multi-clause structure (+3.85),
    // micro sees individual fragments (+2.4), harmless HTML tags hover around (-1.6)
    for (let i = 0; i < nMicro; i++) {
      if (i >= Math.floor(nMicro * 0.6) && i <= Math.floor(nMicro * 0.6) + 3) microZ.push(2.35);
      else microZ.push(-1.85);
    }
    for (let i = 0; i < nMeso; i++) {
      if (i === Math.floor(nMeso * 0.6)) mesoZ.push(3.85);
      else mesoZ.push(-1.65);
    }
  } else {
    // Noisy benign document (HTML / log / Markdown): many mildly active spans (~ +0.35 to +0.85),
    // no true exploit spike. Active M_eff rises with length and damps false spikes!
    for (let i = 0; i < nMicro; i++) {
      const z = (i % 7 === 0) ? 0.65 : ((i % 3 === 0) ? -0.35 : -2.4);
      microZ.push(z);
    }
    for (let i = 0; i < nMeso; i++) {
      const z = (i % 5 === 0) ? 0.72 : -1.5;
      mesoZ.push(z);
    }
  }

  function evalDampedLse(zs) {
    let maxZ = -Infinity;
    for (const z of zs) if (z > maxZ) maxZ = z;
    let sumExp = 0;
    let actCnt = 0;
    for (const z of zs) {
      sumExp += Math.exp((z - maxZ) / tau);
      actCnt += sigmoid((z - c) / s);
    }
    const mEff = 1.0 + actCnt;
    const agg = maxZ + tau * Math.log(sumExp) - beta * Math.log(mEff);
    return { agg, maxZ, actCnt, mEff };
  }

  const mic = evalDampedLse(microZ);
  const mes = evalDampedLse(mesoZ);
  // Exact Rust leaf_logit = 0.5 * logaddexp(2 * micro_agg, 2 * meso_agg)
  const a2 = 2.0 * mic.agg;
  const b2 = 2.0 * mes.agg;
  const mx = Math.max(a2, b2);
  const leafLogit = 0.5 * (mx + Math.log(Math.exp(a2 - mx) + Math.exp(b2 - mx)));

  // Compare against naive global average and naive un-active Bonferroni (-0.55 * ln(M))
  const avgScore = microZ.reduce((a, b) => a + b, 0) / microZ.length;
  const naiveBonf = Math.max(mic.maxZ, mes.maxZ) - 0.55 * Math.log(Math.max(1, nMicro));

  return {
    estTokens,
    nMicro,
    nMeso,
    microAgg: mic.agg,
    mesoAgg: mes.agg,
    mEffMicro: mic.mEff,
    leafLogit,
    avgScore,
    naiveBonf,
    blockLogitRef: 0.94,
  };
}

// ============================================================================
// PRIMITIVE 5: Symmetric Per-Channel INT8 Quantization (fp16 scales!)
// ============================================================================

export function evaluateQuantization(quietWeights, loudMaxAbs, outlierMultiplier, mode) {
  const quietMaxAbs = Math.max(...quietWeights.map((w) => Math.abs(w)));
  const effectiveNeighborMax = loudMaxAbs * outlierMultiplier;
  const scaleFp32 =
    mode === "per_channel"
      ? quietMaxAbs / 127.0
      : Math.max(quietMaxAbs, effectiveNeighborMax) / 127.0;
  // Exact SafeTensors v13.3 fp16 scale rounding!
  const scale = Math.max(1e-7, roundToF16(scaleFp32));

  const items = quietWeights.map((w, idx) => {
    const q = Math.max(-127, Math.min(127, Math.round(w / scale)));
    const wHat = q * scale;
    const err = wHat - w;
    return { idx, w, q, wHat, err, absErr: Math.abs(err) };
  });

  const sigPow = items.reduce((a, it) => a + it.w * it.w, 0);
  const errPow = items.reduce((a, it) => a + it.err * it.err, 0);
  const mse = errPow / items.length;
  const maxAbsErr = Math.max(...items.map((it) => it.absErr));
  const zeroedCount = items.filter((it) => Math.abs(it.w) > 0.005 && it.q === 0).length;
  const snrDb = errPow > 1e-12 ? 10 * Math.log10(sigPow / errPow) : 99.0;

  return {
    mode,
    scaleFp32,
    scale,
    effectiveNeighborMax,
    quietMaxAbs,
    ratioToQuiet: effectiveNeighborMax / quietMaxAbs,
    mse,
    maxAbsErr,
    zeroedCount,
    snrDb,
    items,
  };
}

// ============================================================================
// PRIMITIVE 6: Decoupled Illustrative 2D Surface + Literal Tree #0 Walker
// ============================================================================

export function evaluateIllustrative2DSurface(atkLogit, genreProb, crsScore, monotonic) {
  // Strictly an illustrative 2D slice for teaching monotonic vs unconstrained pockets
  const base = 0.55 * atkLogit - 2.6 * genreProb + 0.85 * crsScore - 0.15;
  let score = base;
  if (!monotonic) {
    // Artificial non-monotonic pockets that unconstrained trees can carve on noisy splits
    const pocketFalseAlarm =
      1.75 * Math.exp(-(((atkLogit + 1.4) ** 2) / 0.55 + ((genreProb - 0.72) ** 2) / 0.04));
    const pocketInversionDip =
      -2.05 * Math.exp(-(((atkLogit - 2.1) ** 2) / 0.6 + ((genreProb - 0.28) ** 2) / 0.05));
    score = base + pocketFalseAlarm + pocketInversionDip;
  }
  const prob = sigmoid(score);
  return { logit: score, prob };
}

export function walkLiteralTree0(tree0Nodes, defaultVec, probe) {
  // Build full 64-dim vector from benign Suite E ML medians, overriding ONLY the 3 probed controls
  const x = defaultVec.slice();
  // X-axis probe: top1_max_meso_logit (f3), top1_leaf_logit (f0), mean_max_meso_logit (f13), top2_max_meso_logit (f24)
  x[3] = probe.atkLogit;
  x[0] = probe.atkLogit * 0.92;
  x[13] = probe.atkLogit * 0.65;
  x[24] = probe.atkLogit * 0.5;
  // Y-axis probe: benign document genre probability (applied to access_log/prose/json genre slots used by Tree #0)
  x[18] = probe.genreProb; // mean_genre_access_log_prob
  x[8] = probe.genreProb * 0.5; // top1_genre_json_config_prob
  x[25] = probe.genreProb * 0.6; // top2_genre_prose_prob
  // Slider probe: all_leaf_crs_pl1_total (f56)
  x[56] = probe.crsScore;

  const path = [];
  let idx = 0;
  let guard = 0;
  while (guard++ < 32) {
    const nd = tree0Nodes[idx];
    if (!nd) break;
    if (nd.is_leaf) {
      path.push({
        id: nd.id,
        is_leaf: true,
        leafDelta: nd.val,
      });
      return { path, leafDelta: nd.val };
    }
    const fVal = x[nd.feat] ?? 0;
    const goLeft = fVal <= nd.val;
    path.push({
      id: nd.id,
      is_leaf: false,
      feat: nd.feat,
      feat_name: nd.feat_name,
      feat_label: nd.feat_label,
      mono: nd.mono,
      threshold: nd.val,
      value: fVal,
      goLeft,
      nextId: goLeft ? nd.left : nd.right,
      isProbedAxis: nd.feat === 3 || nd.feat === 0 || nd.feat === 13 || nd.feat === 24 ||
                    nd.feat === 18 || nd.feat === 8 || nd.feat === 25 || nd.feat === 56,
    });
    idx = goLeft ? nd.left : nd.right;
  }
  return { path, leafDelta: 0 };
}

// ============================================================================
// PRIMITIVE 7: Platt Scaling & Bayes Posterior Precision
// ============================================================================

export function computeBayesMetrics(tpr, fpr, baseRatePi) {
  const num = baseRatePi * tpr;
  const den = num + (1 - baseRatePi) * fpr;
  const precision = den > 0 ? num / den : 0;
  const alertsPer100k = 100000 * den;
  const trueAlertsPer100k = 100000 * num;
  const falseAlertsPer100k = 100000 * (1 - baseRatePi) * fpr;
  return {
    precision,
    alertsPer100k,
    trueAlertsPer100k,
    falseAlertsPer100k,
  };
}
