//! FastSyntax v13 (`CBSX v7`, ~103 KB, `< 150 KB`, L2-cache resident):
//!   - 1,024-token Hybrid Byte-Level BPE (0..255 raw bytes, 256..263 Stage 1 out-of-band markers,
//!     264..359 pinned security primitives, 360..1023 stratified BPE merges) with O(N) greedy longest-match
//!   - Factorized Embedding (1024 x 24 -> 48, pre-expanded at load time) + 4 transport channel embeddings
//!   - 4 Symmetric Centered Depthwise-Separable 1D GLU-TCN Blocks (C=48, K=5, d=[1, 3, 9, 27], RF=161)
//!   - Global Document Context `g` -> 6-class Genre Head + Bounded FiLM Gate (`1 + 0.5*tanh(gamma)`)
//!   - Dual-Scale Context-Conditioned MIL Head (Micro w=16/s=8 + Meso w=64/s=32) + Differentiable
//!     Active-Window `M_eff` Damped LogSumExp
//!   - Multi-arch 4-token tiled INT8 SIMD kernels:
//!       * aarch64 dotprod (`vdotq_s32`) + ARMv8.0 widening NEON (`vmull_s8`) fallback
//!       * x86_64 AVX2 (`_mm256_maddubs_epi16` + `_mm256_madd_epi16`) with exact u8 shift
//!       * portable exact-integer scalar fallback
//!   - Shared 8,192-token per-request rollover cap across Top-4 diverse leaves + All-leaf AST/CRS/FP/DFA
//!     sensors + Domain-Monotonic Exact-FP32 GBDT + Disjoint Platt Calibration.

use std::borrow::Cow;
use std::collections::HashMap;

use crate::crs_dfa::{scan_crs_content_mask, scan_crs_restricted_path};
use crate::crs_regex::scan_crs_regex;
use crate::lexers::{analyze_leaf_with_context, LexerSignals};
use crate::pipeline::LeafValue;
use crate::sqli_fp::{analyze_sqli_fingerprint, analyze_xss_state};
use crate::gbdt::{CompactGbdtNode, V11GbdtArbiter};
use safetensors::{Dtype, SafeTensors};

pub const CBSX_VERSION_V7: u32 = 7;
pub const V13_VOCAB_SIZE: usize = 1024;
pub const V13_EMB_DIM: usize = 24;
pub const V13_DIM: usize = 48;
pub const V13_KERNEL: usize = 5;
pub const V13_NUM_BLOCKS: usize = 4;
pub const V13_NUM_CHANNELS: usize = 4;
pub const V13_NUM_GENRES: usize = 6;
pub const V13_NEURAL_FEATS: usize = 11;
pub const V13_MAX_SCORED_LEAVES: usize = 4;
pub const V13_META_FEATURES: usize = 64;
/// Shared per-request O(T) token ceiling across all Top-4 scored leaves combined.
/// At ~1.6-2.1 B/tok on 1,024-BPE, 8,192 tokens covers 12-17 KB uncollapsed in ONE pass (~2.9 ms on M4)!
pub const V13_REQUEST_MAX_TCN_TOKENS: usize = 8192;
pub const V13_LEAF_EXTRACT_CAP_BYTES: usize = 24_576;

pub const TOK_PAD: u16 = 256;
pub const TOK_BOS: u16 = 257;
pub const TOK_EOS: u16 = 258;
pub const TOK_REP_COLLAPSED: u16 = 259;
pub const TOK_TR39_FOLDED: u16 = 260;
pub const TOK_INVIS_STRIPPED: u16 = 261;
pub const TOK_BIDI_CTRL: u16 = 262;
pub const TOK_BAD_UTF8: u16 = 263;
pub const V13_PINNED_START: u16 = 264;

#[inline]
pub fn sigmoid(x: f32) -> f32 {
    if x >= 0.0 {
        1.0 / (1.0 + (-x).exp())
    } else {
        let e = x.exp();
        e / (1.0 + e)
    }
}

#[inline]
pub fn silu(x: f32) -> f32 {
    x * sigmoid(x)
}

#[inline]
pub fn logaddexp(a: f32, b: f32) -> f32 {
    let m = a.max(b);
    if !m.is_finite() {
        return m;
    }
    m + ((a - m).exp() + (b - m).exp()).ln()
}

/// Pure IEEE-754 binary16 (fp16) -> f32 decoder (zero external crate dependencies).
#[inline]
pub fn f16_to_f32(bits: u16) -> f32 {
    let sign = ((bits >> 15) as u32) << 31;
    let exp = ((bits >> 10) & 0x1F) as u32;
    let frac = (bits & 0x03FF) as u32;
    if exp == 0 {
        if frac == 0 {
            return f32::from_bits(sign);
        }
        // Subnormal binary16
        let mut f = frac;
        let mut e = 127i32 - 14;
        while (f & 0x0400) == 0 {
            f <<= 1;
            e -= 1;
        }
        f &= 0x03FF;
        return f32::from_bits(sign | ((e as u32) << 23) | (f << 13));
    }
    if exp == 31 {
        return f32::from_bits(sign | (0xFF << 23) | (frac << 13));
    }
    let e32 = exp + (127 - 15);
    f32::from_bits(sign | (e32 << 23) | (frac << 13))
}

// =============================================================================
// STAGE 1: Compact ASCII-Target TR39 Folding, Invisible/BiDi/Bad-UTF8 Markers,
// Repetition Collapse, Case Transition Rate, and 1,024-BPE Greedy Tokenizer
// =============================================================================

#[derive(Clone, Copy, PartialEq, Eq)]
enum Tr39FoldKind {
    /// Everyday typographic punctuation (CJK `。`, curly quotes, en/em-dashes, NBSP): fold silently (NO marker!).
    Silent(u8),
    /// Cross-script Cyrillic/Greek letter homoglyph: emit `[TR39_FOLDED]` ONLY in mixed-script ASCII context.
    Homoglyph(u8),
    /// Fullwidth ASCII, math bold/italic, small-form & slash/operator spoofs: ALWAYS emit `[TR39_FOLDED]`.
    Explicit(u8),
}

#[inline]
fn tr39_ascii_fold(cp: u32) -> Option<Tr39FoldKind> {
    if (0xFF01..=0xFF5E).contains(&cp) {
        let mut b = (cp - 0xFEE0) as u8;
        if b.is_ascii_uppercase() {
            b += 32;
        }
        // Standard CJK prose punctuation (`！`, `（`, `）`, `，`, `：`, `？`, `～`) folds silently
        // so everyday Japanese/Chinese text NEVER trips `[TR39_FOLDED]`, while fullwidth SQL/XSS/CMDi
        // operators (`＇`, `＂`, `＜`, `＞`, `＝`, `；`, `／`, `＼`, `＄`, `｛`, `｝`, `｜`, `｀`) and
        // fullwidth ASCII letters (`Ａ-Ｚ`, `ａ-ｚ`) ALWAYS emit `[TR39_FOLDED]`.
        if matches!(cp, 0xFF01 | 0xFF08 | 0xFF09 | 0xFF0C | 0xFF1A | 0xFF1F | 0xFF5E) {
            return Some(Tr39FoldKind::Silent(b));
        }
        return Some(Tr39FoldKind::Explicit(b));
    }
    if (0x1D400..=0x1D7FF).contains(&cp) {
        let off = ((cp - 0x1D400) % 52) % 26;
        return Some(Tr39FoldKind::Explicit(b'a' + off as u8));
    }
    match cp {
        // Everyday typographic punctuation & CJK period -> fold silently (ZERO [TR39_FOLDED] false alarms!)
        0x2018 | 0x2019 | 0x201A | 0x201B | 0x2032 | 0x02BC | 0x02B9 | 0x00B4 => Some(Tr39FoldKind::Silent(b'\'')),
        0x201C | 0x201D | 0x201E | 0x2033 => Some(Tr39FoldKind::Silent(b'"')),
        0x3002 => Some(Tr39FoldKind::Silent(b'.')),
        0x2010 | 0x2011 | 0x2012 | 0x2013 | 0x2014 | 0x2212 => Some(Tr39FoldKind::Silent(b'-')),
        0x00A0 | 0x2000 | 0x2001 | 0x2002 | 0x2003 | 0x2009 | 0x202F | 0x3000 => Some(Tr39FoldKind::Silent(b' ')),

        // Cross-script Cyrillic & Greek homoglyphs (only folded when adjacent to ASCII Latin/syntax!)
        0x0430 | 0x0410 | 0x03B1 | 0x0391 => Some(Tr39FoldKind::Homoglyph(b'a')),
        0x0412 | 0x0392 => Some(Tr39FoldKind::Homoglyph(b'b')),
        0x0441 | 0x0421 | 0x03F2 => Some(Tr39FoldKind::Homoglyph(b'c')),
        0x0435 | 0x0415 | 0x0454 | 0x03B5 | 0x0395 => Some(Tr39FoldKind::Homoglyph(b'e')),
        0x04BB | 0x041D | 0x0397 => Some(Tr39FoldKind::Homoglyph(b'h')),
        0x0456 | 0x0406 | 0x03B9 | 0x0399 => Some(Tr39FoldKind::Homoglyph(b'i')),
        0x0458 | 0x0408 => Some(Tr39FoldKind::Homoglyph(b'j')),
        0x041A | 0x043A | 0x03BA | 0x039A => Some(Tr39FoldKind::Homoglyph(b'k')),
        0x04CF => Some(Tr39FoldKind::Homoglyph(b'l')),
        0x041C | 0x039C => Some(Tr39FoldKind::Homoglyph(b'm')),
        0x039D => Some(Tr39FoldKind::Homoglyph(b'n')),
        0x043E | 0x041E | 0x03BF | 0x039F => Some(Tr39FoldKind::Homoglyph(b'o')),
        0x0440 | 0x0420 | 0x03C1 | 0x03A1 => Some(Tr39FoldKind::Homoglyph(b'p')),
        0x0433 => Some(Tr39FoldKind::Homoglyph(b'r')),
        0x0455 | 0x0405 => Some(Tr39FoldKind::Homoglyph(b's')),
        0x0422 | 0x03A4 => Some(Tr39FoldKind::Homoglyph(b't')),
        0x03C5 => Some(Tr39FoldKind::Homoglyph(b'u')),
        0x03BD => Some(Tr39FoldKind::Homoglyph(b'v')),
        0x0445 | 0x0425 | 0x03C7 | 0x03A7 => Some(Tr39FoldKind::Homoglyph(b'x')),
        0x0443 | 0x0423 | 0x03A5 => Some(Tr39FoldKind::Homoglyph(b'y')),
        0x0396 => Some(Tr39FoldKind::Homoglyph(b'z')),

        // Explicit security confusables (small-form, fraction/math slashes, Roman numerals, Greek semicolon)
        0x0251 => Some(Tr39FoldKind::Explicit(b'a')),
        0x217D => Some(Tr39FoldKind::Explicit(b'c')),
        0x217E => Some(Tr39FoldKind::Explicit(b'd')),
        0x0261 => Some(Tr39FoldKind::Explicit(b'g')),
        0x0131 | 0x2170 => Some(Tr39FoldKind::Explicit(b'i')),
        0x217C => Some(Tr39FoldKind::Explicit(b'l')),
        0x217F => Some(Tr39FoldKind::Explicit(b'm')),
        0x27E8 | 0x3008 | 0xFE64 => Some(Tr39FoldKind::Explicit(b'<')),
        0x27E9 | 0x3009 | 0xFE65 => Some(Tr39FoldKind::Explicit(b'>')),
        0x2044 | 0x2215 | 0x29F8 | 0xFF0F => Some(Tr39FoldKind::Explicit(b'/')),
        0x2216 | 0x29F5 | 0xFE68 | 0xFF3C => Some(Tr39FoldKind::Explicit(b'\\')),
        0x2024 | 0xFF0E | 0xFE52 => Some(Tr39FoldKind::Explicit(b'.')),
        0xFE63 => Some(Tr39FoldKind::Explicit(b'-')),
        0x2223 | 0x2758 | 0xFF5C => Some(Tr39FoldKind::Explicit(b'|')),
        0x037E | 0xFE54 => Some(Tr39FoldKind::Explicit(b';')),
        0xFE66 => Some(Tr39FoldKind::Explicit(b'=')),
        0xFE59 => Some(Tr39FoldKind::Explicit(b'(')),
        0xFE5A => Some(Tr39FoldKind::Explicit(b')')),
        0xFE5B => Some(Tr39FoldKind::Explicit(b'{')),
        0xFE5C => Some(Tr39FoldKind::Explicit(b'}')),
        0xFE69 => Some(Tr39FoldKind::Explicit(b'$')),
        0xFE6A => Some(Tr39FoldKind::Explicit(b'%')),
        0xFE60 => Some(Tr39FoldKind::Explicit(b'&')),
        0xFE5F => Some(Tr39FoldKind::Explicit(b'#')),
        0x01C3 => Some(Tr39FoldKind::Explicit(b'!')),
        _ => None,
    }
}

#[inline]
fn has_nearby_ascii_latin_or_syntax(raw: &[u8], i: usize, step: usize) -> bool {
    // Only consider ASCII letters/exploit-syntax within the SAME token (never cross whitespace!),
    // so bilingual text like "API Привет" stays untouched raw UTF-8 while "' UNIОN SЕLECT" folds!
    let mut k = 1usize;
    while k <= 3 && i >= k {
        let b = raw[i - k];
        if b.is_ascii_whitespace() {
            break;
        }
        if b.is_ascii_alphabetic()
            || matches!(b, b'\'' | b'"' | b'<' | b'>' | b'/' | b'\\' | b';' | b'=' | b'(' | b')' | b'$' | b'`')
        {
            return true;
        }
        k += 1;
    }
    let mut r = 0usize;
    while r < 3 && i + step + r < raw.len() {
        let b = raw[i + step + r];
        if b.is_ascii_whitespace() {
            break;
        }
        if b.is_ascii_alphabetic()
            || matches!(b, b'\'' | b'"' | b'<' | b'>' | b'/' | b'\\' | b';' | b'=' | b'(' | b')' | b'$' | b'`')
        {
            return true;
        }
        r += 1;
    }
    false
}

#[inline]
fn is_invis(cp: u32) -> bool {
    matches!(
        cp,
        0x00AD
            | 0x034F
            | 0x061C
            | 0x115F
            | 0x1160
            | 0x17B4
            | 0x17B5
            | 0x180E
            | 0x200B..=0x200D
            | 0x2060..=0x2064
            | 0xFEFF
            | 0xFFA0
    )
}

#[inline]
fn is_bidi(cp: u32) -> bool {
    matches!(cp, 0x200E | 0x200F | 0x202A..=0x202E | 0x2066..=0x2069)
}

/// Preserves mixed-case obfuscation cue (`<ScRiPt>AlErT` -> ~0.95) while ignoring normal
/// TitleCase (`Please Select` -> 0.0) and ALLCAPS (`SELECT` -> 0.0).
pub fn compute_case_transition_rate(raw: &[u8]) -> f32 {
    let mut transitions = 0u32;
    let mut alpha_pairs = 0u32;
    let mut prev_kind = 0u8;
    let mut run_len = 0u32;
    for &b in raw.iter().take(4096) {
        let kind = if b.is_ascii_uppercase() {
            2u8
        } else if b.is_ascii_lowercase() {
            1u8
        } else {
            prev_kind = 0;
            run_len = 0;
            continue;
        };
        if prev_kind != 0 {
            alpha_pairs += 1;
            let is_title_initial = run_len == 1 && prev_kind == 2 && kind == 1;
            if kind != prev_kind && !is_title_initial {
                transitions += 1;
            }
        }
        prev_kind = kind;
        run_len += 1;
    }
    if alpha_pairs < 3 {
        0.0
    } else {
        (transitions as f32 / alpha_pairs as f32).min(1.0)
    }
}

#[derive(Clone, Copy, Debug, Default)]
pub struct V13Stage1Stats {
    pub case_transition_rate: f32,
    pub n_rep: u32,
    pub n_tr39: u32,
    pub n_invis: u32,
    pub n_bidi: u32,
    pub n_bad_utf8: u32,
}

fn fold_unicode_tr39_bytes(raw: &[u8], out: &mut Vec<u16>) -> (u32, u32, u32, u32) {
    let mut n_tr39 = 0u32;
    let mut n_invis = 0u32;
    let mut n_bidi = 0u32;
    let mut n_bad = 0u32;
    let n = raw.len();
    let mut i = 0usize;
    while i < n {
        let b = raw[i];
        if b < 0x80 {
            let nb = if b.is_ascii_uppercase() { b + 32 } else { b };
            out.push(nb as u16);
            i += 1;
            continue;
        }
        let mut cp: i32 = -1;
        let mut step = 1usize;
        if (b & 0xE0) == 0xC0 && i + 1 < n && (raw[i + 1] & 0xC0) == 0x80 {
            let v = (((b & 0x1F) as u32) << 6) | ((raw[i + 1] & 0x3F) as u32);
            if v >= 0x80 {
                cp = v as i32;
                step = 2;
            }
        } else if (b & 0xF0) == 0xE0
            && i + 2 < n
            && (raw[i + 1] & 0xC0) == 0x80
            && (raw[i + 2] & 0xC0) == 0x80
        {
            let v = (((b & 0x0F) as u32) << 12)
                | (((raw[i + 1] & 0x3F) as u32) << 6)
                | ((raw[i + 2] & 0x3F) as u32);
            if v >= 0x800 && !(0xD800..=0xDFFF).contains(&v) {
                cp = v as i32;
                step = 3;
            }
        } else if (b & 0xF8) == 0xF0
            && i + 3 < n
            && (raw[i + 1] & 0xC0) == 0x80
            && (raw[i + 2] & 0xC0) == 0x80
            && (raw[i + 3] & 0xC0) == 0x80
        {
            let v = (((b & 0x07) as u32) << 18)
                | (((raw[i + 1] & 0x3F) as u32) << 12)
                | (((raw[i + 2] & 0x3F) as u32) << 6)
                | ((raw[i + 3] & 0x3F) as u32);
            if (0x10000..=0x10FFFF).contains(&v) {
                cp = v as i32;
                step = 4;
            }
        }

        if cp < 0 {
            if out.last().copied() != Some(TOK_BAD_UTF8) {
                out.push(TOK_BAD_UTF8);
            }
            out.push(b as u16);
            n_bad += 1;
            i += 1;
            continue;
        }
        let ucp = cp as u32;
        if is_bidi(ucp) {
            if out.last().copied() != Some(TOK_BIDI_CTRL) {
                out.push(TOK_BIDI_CTRL);
            }
            n_bidi += 1;
            i += step;
            continue;
        }
        if is_invis(ucp) {
            if out.last().copied() != Some(TOK_INVIS_STRIPPED) {
                out.push(TOK_INVIS_STRIPPED);
            }
            n_invis += 1;
            i += step;
            continue;
        }
        if let Some(kind) = tr39_ascii_fold(ucp) {
            match kind {
                Tr39FoldKind::Silent(folded) => {
                    out.push(folded as u16);
                    i += step;
                    continue;
                }
                Tr39FoldKind::Explicit(folded) => {
                    if out.last().copied() != Some(TOK_TR39_FOLDED) {
                        out.push(TOK_TR39_FOLDED);
                    }
                    out.push(folded as u16);
                    n_tr39 += 1;
                    i += step;
                    continue;
                }
                Tr39FoldKind::Homoglyph(folded) => {
                    if has_nearby_ascii_latin_or_syntax(raw, i, step) {
                        if out.last().copied() != Some(TOK_TR39_FOLDED) {
                            out.push(TOK_TR39_FOLDED);
                        }
                        out.push(folded as u16);
                        n_tr39 += 1;
                        i += step;
                        continue;
                    }
                }
            }
        }
        for k in 0..step {
            out.push(raw[i + k] as u16);
        }
        i += step;
    }
    (n_tr39, n_invis, n_bidi, n_bad)
}

fn norm_rep_key(s: &str) -> String {
    let mut out = String::with_capacity(s.len());
    let mut in_dig = false;
    for b in s.trim().bytes() {
        if b.is_ascii_digit() {
            if !in_dig {
                out.push('#');
                in_dig = true;
            }
        } else {
            in_dig = false;
            out.push(if b.is_ascii_uppercase() {
                (b + 32) as char
            } else {
                b as char
            });
        }
    }
    out
}

fn stage1_normalize_stream(raw: &[u8], stream: &mut Vec<u16>) -> V13Stage1Stats {
    stream.clear();
    let case_transition_rate = compute_case_transition_rate(raw);
    if raw.len() > 384 {
        if let Ok(txt) = std::str::from_utf8(raw) {
            let sep = if txt.contains('\n') {
                Some("\n")
            } else if txt.matches("; ").count() >= 6 {
                Some("; ")
            } else {
                None
            };
            if let Some(sep_s) = sep {
                let parts: Vec<&str> = txt.split(sep_s).collect();
                if parts.len() >= 5 {
                    let mut seen: HashMap<String, u32> = HashMap::new();
                    let mut kept: Vec<(usize, usize, bool)> = Vec::new();
                    let mut cursor = 0usize;
                    let mut n_rep = 0u32;
                    let mut in_collapsed = false;
                    for (idx, p) in parts.iter().enumerate() {
                        let plen =
                            p.len() + if idx + 1 < parts.len() { sep_s.len() } else { 0 };
                        let k = norm_rep_key(p);
                        if k.len() >= 12 {
                            let c = seen.entry(k).or_insert(0);
                            *c += 1;
                            if *c > 2 {
                                n_rep += 1;
                                if !in_collapsed {
                                    kept.push((cursor, cursor, true));
                                    in_collapsed = true;
                                }
                                cursor += plen;
                                continue;
                            }
                        }
                        in_collapsed = false;
                        kept.push((cursor, cursor + plen, false));
                        cursor += plen;
                    }
                    if n_rep > 0 {
                        let mut c1 = 0;
                        let mut c2 = 0;
                        let mut c3 = 0;
                        let mut c4 = 0;
                        for (s, e, is_mark) in kept {
                            if is_mark {
                                stream.push(TOK_REP_COLLAPSED);
                            } else {
                                let (a, b, c, d) = fold_unicode_tr39_bytes(&raw[s..e], stream);
                                c1 += a;
                                c2 += b;
                                c3 += c;
                                c4 += d;
                            }
                        }
                        return V13Stage1Stats {
                            case_transition_rate,
                            n_rep,
                            n_tr39: c1,
                            n_invis: c2,
                            n_bidi: c3,
                            n_bad_utf8: c4,
                        };
                    }
                }
            }
        }
    }
    let (c1, c2, c3, c4) = fold_unicode_tr39_bytes(raw, stream);
    V13Stage1Stats {
        case_transition_rate,
        n_rep: 0,
        n_tr39: c1,
        n_invis: c2,
        n_bidi: c3,
        n_bad_utf8: c4,
    }
}

#[derive(Clone, Debug)]
pub struct V13Tokenizer {
    pub entries: Vec<Vec<u8>>, // 760 multi-byte entries (IDs 264..1023)
    buckets: Vec<Vec<(Vec<u8>, u16)>>, // 256 first-byte buckets sorted longest-first
}

impl V13Tokenizer {
    pub fn from_entries(entries: Vec<Vec<u8>>) -> Self {
        let mut buckets: Vec<Vec<(Vec<u8>, u16)>> = vec![Vec::new(); 256];
        for (i, pat) in entries.iter().enumerate() {
            if pat.len() >= 2 {
                let tid = V13_PINNED_START + i as u16;
                buckets[pat[0] as usize].push((pat.clone(), tid));
            }
        }
        for b in &mut buckets {
            b.sort_by(|a, c| c.0.len().cmp(&a.0.len()));
        }
        Self { entries, buckets }
    }

    /// Encode raw leaf bytes -> (token IDs up to `max_tokens`, Stage 1 stats, truncated_flag).
    pub fn encode(&self, raw: &[u8], max_tokens: usize) -> (Vec<u16>, V13Stage1Stats, bool) {
        let mut stream = Vec::with_capacity(raw.len().min(32_768) + 16);
        let stats = stage1_normalize_stream(raw, &mut stream);
        let mut toks = Vec::with_capacity(stream.len().min(max_tokens).max(1));
        let m = stream.len();
        let mut pos = 0usize;
        while pos < m && toks.len() < max_tokens {
            let sym = stream[pos];
            if sym >= 256 {
                toks.push(sym);
                pos += 1;
                continue;
            }
            let mut hit = None;
            for (pat, tid) in &self.buckets[sym as usize] {
                let pl = pat.len();
                if pos + pl <= m {
                    let mut eq = true;
                    for k in 1..pl {
                        if stream[pos + k] != pat[k] as u16 {
                            eq = false;
                            break;
                        }
                    }
                    if eq {
                        hit = Some((pl, *tid));
                        break;
                    }
                }
            }
            if let Some((pl, tid)) = hit {
                toks.push(tid);
                pos += pl;
            } else {
                toks.push(sym);
                pos += 1;
            }
        }
        let truncated = pos < m;
        if toks.is_empty() {
            toks.push(32);
        }
        (toks, stats, truncated)
    }
}

// =============================================================================
// QUANTIZED LINEAR MATRIX & MULTI-ARCH 4-TOKEN TILED INT8 SIMD KERNELS
// =============================================================================

#[derive(Clone, Debug)]
pub struct QMatV13 {
    pub rows: usize,
    pub cols: usize,
    pub w_i8: Vec<i8>,
    pub scales: Vec<f32>,
    pub bias: Vec<f32>,
    /// Precomputed per-row weight sums (`sum_k w_i8[r, k]`) for exact x86_64 AVX2 shifted-u8 math!
    pub row_sum_w: Vec<i32>,
}

impl QMatV13 {
    fn from_parts(rows: usize, cols: usize, scales: Vec<f32>, w_i8: Vec<i8>, bias: Vec<f32>) -> Self {
        let mut row_sum_w = Vec::with_capacity(rows);
        for r in 0..rows {
            let s: i32 = w_i8[r * cols..(r + 1) * cols]
                .iter()
                .map(|&v| v as i32)
                .sum();
            row_sum_w.push(s);
        }
        Self {
            rows,
            cols,
            w_i8,
            scales,
            bias,
            row_sum_w,
        }
    }

    #[inline]
    fn matvec_f32(&self, x: &[f32], out: &mut [f32]) {
        for r in 0..self.rows {
            let row = &self.w_i8[r * self.cols..(r + 1) * self.cols];
            let mut acc = 0.0f32;
            for k in 0..self.cols {
                acc += (row[k] as f32) * x[k];
            }
            out[r] = self.bias[r] + acc * self.scales[r];
        }
    }
}

/// Dynamic symmetric per-token INT8 quantization (`scale = max(|x|) / 127.0`).
#[inline]
fn quantize_token_i8_scalar(src: &[f32], dst: &mut [i8]) -> f32 {
    let mut max_abs = 1e-6f32;
    for &v in src {
        let a = v.abs();
        if a > max_abs {
            max_abs = a;
        }
    }
    let scale = max_abs / 127.0;
    let inv = 127.0 / max_abs;
    for (d, &v) in dst.iter_mut().zip(src.iter()) {
        *d = (v * inv).round().clamp(-127.0, 127.0) as i8;
    }
    scale
}

/// Portable exact integer 4-token matmul (bit-for-bit identical dot product to NEON sdot & AVX2!).
fn matmul_4tok_scalar(
    mat: &QMatV13,
    x_i8_4: &[i8],
    x_sc_4: [f32; 4],
    out_4: &mut [f32],
) {
    let rows = mat.rows;
    let cols = mat.cols;
    for r in 0..rows {
        let w = &mat.w_i8[r * cols..(r + 1) * cols];
        let mut s0 = 0i32;
        let mut s1 = 0i32;
        let mut s2 = 0i32;
        let mut s3 = 0i32;
        for k in 0..cols {
            let wk = w[k] as i32;
            s0 += (x_i8_4[k] as i32) * wk;
            s1 += (x_i8_4[cols + k] as i32) * wk;
            s2 += (x_i8_4[2 * cols + k] as i32) * wk;
            s3 += (x_i8_4[3 * cols + k] as i32) * wk;
        }
        let sc = mat.scales[r];
        let b = mat.bias[r];
        out_4[r] = b + (s0 as f32) * (sc * x_sc_4[0]);
        out_4[rows + r] = b + (s1 as f32) * (sc * x_sc_4[1]);
        out_4[2 * rows + r] = b + (s2 as f32) * (sc * x_sc_4[2]);
        out_4[3 * rows + r] = b + (s3 as f32) * (sc * x_sc_4[3]);
    }
}

#[cfg(target_arch = "aarch64")]
mod neon_kernels {
    use super::QMatV13;
    use std::arch::aarch64::*;

    #[inline(always)]
    pub unsafe fn fast_sigmoid_4(x: float32x4_t) -> float32x4_t {
        let neg_x = vmaxq_f32(vdupq_n_f32(-11.0), vminq_f32(vdupq_n_f32(11.0), vnegq_f32(x)));
        let t = vmulq_f32(neg_x, vdupq_n_f32(std::f32::consts::LOG2_E));
        let fi = vrndmq_f32(t);
        let f = vsubq_f32(t, fi);
        let p = vfmaq_f32(vdupq_n_f32(0.2402265), f, vdupq_n_f32(0.0555041));
        let p = vfmaq_f32(vdupq_n_f32(std::f32::consts::LN_2), f, p);
        let p = vfmaq_f32(vdupq_n_f32(1.0), f, p);
        let ii = vaddq_s32(vcvtq_s32_f32(fi), vdupq_n_s32(127));
        let pow2i = vreinterpretq_f32_s32(vshlq_n_s32::<23>(ii));
        let e = vmulq_f32(pow2i, p);
        vdivq_f32(vdupq_n_f32(1.0), vaddq_f32(vdupq_n_f32(1.0), e))
    }

    #[inline(always)]
    pub unsafe fn quantize_token_i8(src: *const f32, dst: *mut i8, len: usize) -> f32 {
        let mut vmax = vdupq_n_f32(1e-6);
        let mut i = 0usize;
        while i + 4 <= len {
            vmax = vmaxq_f32(vmax, vabsq_f32(vld1q_f32(src.add(i))));
            i += 4;
        }
        let max_abs = vmaxvq_f32(vmax);
        let scale = max_abs / 127.0;
        let vinv = vdupq_n_f32(127.0 / max_abs);
        i = 0;
        while i + 16 <= len {
            let q0 = vcvtnq_s32_f32(vmulq_f32(vld1q_f32(src.add(i)), vinv));
            let q1 = vcvtnq_s32_f32(vmulq_f32(vld1q_f32(src.add(i + 4)), vinv));
            let q2 = vcvtnq_s32_f32(vmulq_f32(vld1q_f32(src.add(i + 8)), vinv));
            let q3 = vcvtnq_s32_f32(vmulq_f32(vld1q_f32(src.add(i + 12)), vinv));
            let n01 = vcombine_s16(vqmovn_s32(q0), vqmovn_s32(q1));
            let n23 = vcombine_s16(vqmovn_s32(q2), vqmovn_s32(q3));
            vst1q_s8(dst.add(i), vcombine_s8(vqmovn_s16(n01), vqmovn_s16(n23)));
            i += 16;
        }
        scale
    }

    /// ARMv8.2-A `dotprod` (`vdotq_s32`) 4-token x 4-row tiled INT8 GEMM!
    #[target_feature(enable = "dotprod")]
    pub unsafe fn matmul_4tok_sdot(
        mat: &QMatV13,
        x_i8_4: *const i8,
        x_sc_4: [f32; 4],
        out_4: *mut f32,
    ) {
        let rows = mat.rows;
        let cols = mat.cols;
        let w_ptr = mat.w_i8.as_ptr();
        let sc_ptr = mat.scales.as_ptr();
        let b_ptr = mat.bias.as_ptr();
        let x0 = x_i8_4;
        let x1 = x_i8_4.add(cols);
        let x2 = x_i8_4.add(2 * cols);
        let x3 = x_i8_4.add(3 * cols);

        let mut r = 0usize;
        while r + 4 <= rows {
            let mut t0_0 = vdupq_n_s32(0);
            let mut t0_1 = vdupq_n_s32(0);
            let mut t0_2 = vdupq_n_s32(0);
            let mut t0_3 = vdupq_n_s32(0);
            let mut t1_0 = vdupq_n_s32(0);
            let mut t1_1 = vdupq_n_s32(0);
            let mut t1_2 = vdupq_n_s32(0);
            let mut t1_3 = vdupq_n_s32(0);
            let mut t2_0 = vdupq_n_s32(0);
            let mut t2_1 = vdupq_n_s32(0);
            let mut t2_2 = vdupq_n_s32(0);
            let mut t2_3 = vdupq_n_s32(0);
            let mut t3_0 = vdupq_n_s32(0);
            let mut t3_1 = vdupq_n_s32(0);
            let mut t3_2 = vdupq_n_s32(0);
            let mut t3_3 = vdupq_n_s32(0);

            let w0 = w_ptr.add(r * cols);
            let w1 = w_ptr.add((r + 1) * cols);
            let w2 = w_ptr.add((r + 2) * cols);
            let w3 = w_ptr.add((r + 3) * cols);

            let mut k = 0usize;
            while k + 16 <= cols {
                let wv0 = vld1q_s8(w0.add(k));
                let wv1 = vld1q_s8(w1.add(k));
                let wv2 = vld1q_s8(w2.add(k));
                let wv3 = vld1q_s8(w3.add(k));

                let xv0 = vld1q_s8(x0.add(k));
                t0_0 = vdotq_s32(t0_0, xv0, wv0);
                t0_1 = vdotq_s32(t0_1, xv0, wv1);
                t0_2 = vdotq_s32(t0_2, xv0, wv2);
                t0_3 = vdotq_s32(t0_3, xv0, wv3);

                let xv1 = vld1q_s8(x1.add(k));
                t1_0 = vdotq_s32(t1_0, xv1, wv0);
                t1_1 = vdotq_s32(t1_1, xv1, wv1);
                t1_2 = vdotq_s32(t1_2, xv1, wv2);
                t1_3 = vdotq_s32(t1_3, xv1, wv3);

                let xv2 = vld1q_s8(x2.add(k));
                t2_0 = vdotq_s32(t2_0, xv2, wv0);
                t2_1 = vdotq_s32(t2_1, xv2, wv1);
                t2_2 = vdotq_s32(t2_2, xv2, wv2);
                t2_3 = vdotq_s32(t2_3, xv2, wv3);

                let xv3 = vld1q_s8(x3.add(k));
                t3_0 = vdotq_s32(t3_0, xv3, wv0);
                t3_1 = vdotq_s32(t3_1, xv3, wv1);
                t3_2 = vdotq_s32(t3_2, xv3, wv2);
                t3_3 = vdotq_s32(t3_3, xv3, wv3);

                k += 16;
            }
            let sv = vld1q_f32(sc_ptr.add(r));
            let bv = vld1q_f32(b_ptr.add(r));

            let f0 = vcvtq_f32_s32(vpaddq_s32(vpaddq_s32(t0_0, t0_1), vpaddq_s32(t0_2, t0_3)));
            let f1 = vcvtq_f32_s32(vpaddq_s32(vpaddq_s32(t1_0, t1_1), vpaddq_s32(t1_2, t1_3)));
            let f2 = vcvtq_f32_s32(vpaddq_s32(vpaddq_s32(t2_0, t2_1), vpaddq_s32(t2_2, t2_3)));
            let f3 = vcvtq_f32_s32(vpaddq_s32(vpaddq_s32(t3_0, t3_1), vpaddq_s32(t3_2, t3_3)));

            vst1q_f32(out_4.add(r), vfmaq_f32(bv, f0, vmulq_n_f32(sv, x_sc_4[0])));
            vst1q_f32(
                out_4.add(rows + r),
                vfmaq_f32(bv, f1, vmulq_n_f32(sv, x_sc_4[1])),
            );
            vst1q_f32(
                out_4.add(2 * rows + r),
                vfmaq_f32(bv, f2, vmulq_n_f32(sv, x_sc_4[2])),
            );
            vst1q_f32(
                out_4.add(3 * rows + r),
                vfmaq_f32(bv, f3, vmulq_n_f32(sv, x_sc_4[3])),
            );
            r += 4;
        }
        while r < rows {
            let wr = w_ptr.add(r * cols);
            let mut s0 = vdupq_n_s32(0);
            let mut s1 = vdupq_n_s32(0);
            let mut s2 = vdupq_n_s32(0);
            let mut s3 = vdupq_n_s32(0);
            let mut k = 0usize;
            while k + 16 <= cols {
                let wv = vld1q_s8(wr.add(k));
                s0 = vdotq_s32(s0, vld1q_s8(x0.add(k)), wv);
                s1 = vdotq_s32(s1, vld1q_s8(x1.add(k)), wv);
                s2 = vdotq_s32(s2, vld1q_s8(x2.add(k)), wv);
                s3 = vdotq_s32(s3, vld1q_s8(x3.add(k)), wv);
                k += 16;
            }
            let sc = *sc_ptr.add(r);
            let b = *b_ptr.add(r);
            *out_4.add(r) = b + (vaddvq_s32(s0) as f32) * (sc * x_sc_4[0]);
            *out_4.add(rows + r) = b + (vaddvq_s32(s1) as f32) * (sc * x_sc_4[1]);
            *out_4.add(2 * rows + r) = b + (vaddvq_s32(s2) as f32) * (sc * x_sc_4[2]);
            *out_4.add(3 * rows + r) = b + (vaddvq_s32(s3) as f32) * (sc * x_sc_4[3]);
            r += 1;
        }
    }

    /// ARMv8.0 widening-multiply NEON fallback (zero dotprod required!).
    pub unsafe fn matmul_4tok_widening(
        mat: &QMatV13,
        x_i8_4: *const i8,
        x_sc_4: [f32; 4],
        out_4: *mut f32,
    ) {
        let rows = mat.rows;
        let cols = mat.cols;
        let w_ptr = mat.w_i8.as_ptr();
        let sc_ptr = mat.scales.as_ptr();
        let b_ptr = mat.bias.as_ptr();
        let xs = [x_i8_4, x_i8_4.add(cols), x_i8_4.add(2 * cols), x_i8_4.add(3 * cols)];

        for r in 0..rows {
            let wr = w_ptr.add(r * cols);
            let mut acc = [vdupq_n_s32(0); 4];
            let mut k = 0usize;
            while k + 16 <= cols {
                let wv = vld1q_s8(wr.add(k));
                let wl = vget_low_s8(wv);
                let wh = vget_high_s8(wv);
                for m in 0..4 {
                    let xv = vld1q_s8(xs[m].add(k));
                    let p_lo = vmull_s8(vget_low_s8(xv), wl);
                    let p_hi = vmull_s8(vget_high_s8(xv), wh);
                    acc[m] = vpadalq_s16(acc[m], p_lo);
                    acc[m] = vpadalq_s16(acc[m], p_hi);
                }
                k += 16;
            }
            let sc = *sc_ptr.add(r);
            let b = *b_ptr.add(r);
            for m in 0..4 {
                *out_4.add(m * rows + r) = b + (vaddvq_s32(acc[m]) as f32) * (sc * x_sc_4[m]);
            }
        }
    }

    pub unsafe fn depthwise_conv5_sym(
        x: &[f32],
        y: &mut [f32],
        t_len: usize,
        c: usize,
        dilation: usize,
        dw_w: &[f32],
        dw_b: &[f32],
    ) {
        let x_ptr = x.as_ptr();
        let y_ptr = y.as_mut_ptr();
        let b_ptr = dw_b.as_ptr();
        let w_ptr = dw_w.as_ptr();
        let lo = (2 * dilation).min(t_len);
        let hi = t_len.saturating_sub(2 * dilation).max(lo);

        let do_edge = |t: usize| {
            let yt = y_ptr.add(t * c);
            let d = dilation as isize;
            let offs = [-2 * d, -d, 0, d, 2 * d];
            let mut ch = 0usize;
            while ch + 4 <= c {
                let mut acc = vld1q_f32(b_ptr.add(ch));
                for tap in 0..5 {
                    let s = t as isize + offs[tap];
                    if s >= 0 && (s as usize) < t_len {
                        acc = vfmaq_f32(
                            acc,
                            vld1q_f32(x_ptr.add((s as usize) * c + ch)),
                            vld1q_f32(w_ptr.add(tap * c + ch)),
                        );
                    }
                }
                vst1q_f32(yt.add(ch), acc);
                ch += 4;
            }
        };
        for t in 0..lo {
            do_edge(t);
        }
        for t in lo..hi {
            let yt = y_ptr.add(t * c);
            let p0 = x_ptr.add((t - 2 * dilation) * c);
            let p1 = x_ptr.add((t - dilation) * c);
            let p2 = x_ptr.add(t * c);
            let p3 = x_ptr.add((t + dilation) * c);
            let p4 = x_ptr.add((t + 2 * dilation) * c);
            let mut ch = 0usize;
            while ch + 4 <= c {
                let mut acc = vld1q_f32(b_ptr.add(ch));
                acc = vfmaq_f32(acc, vld1q_f32(p0.add(ch)), vld1q_f32(w_ptr.add(ch)));
                acc = vfmaq_f32(acc, vld1q_f32(p1.add(ch)), vld1q_f32(w_ptr.add(c + ch)));
                acc = vfmaq_f32(acc, vld1q_f32(p2.add(ch)), vld1q_f32(w_ptr.add(2 * c + ch)));
                acc = vfmaq_f32(acc, vld1q_f32(p3.add(ch)), vld1q_f32(w_ptr.add(3 * c + ch)));
                acc = vfmaq_f32(acc, vld1q_f32(p4.add(ch)), vld1q_f32(w_ptr.add(4 * c + ch)));
                vst1q_f32(yt.add(ch), acc);
                ch += 4;
            }
        }
        for t in hi..t_len {
            do_edge(t);
        }
    }
}

#[cfg(target_arch = "x86_64")]
mod avx2_kernels {
    use super::QMatV13;
    use std::arch::x86_64::*;

    /// Exact x86_64 AVX2 4-token tiled INT8 GEMM via `_mm256_cvtepi8_epi16` + `_mm256_madd_epi16`.
    /// Unlike `_mm256_maddubs_epi16` (which saturates signed `i16` pair sums when `u8 * i8` exceeds
    /// `32,767`), widening `i8 -> i16` and multiplying directly into `i32` is overflow-free for all
    /// `i8` inputs (`[-128, 127]`) and needs no `^ 0x80` bias correction pass.
    #[target_feature(enable = "avx2")]
    pub unsafe fn matmul_4tok_avx2(
        mat: &QMatV13,
        x_i8_4: &[i8],
        x_sc_4: [f32; 4],
        out_4: &mut [f32],
    ) {
        let rows = mat.rows;
        let cols = mat.cols;
        let x_ptr = x_i8_4.as_ptr();

        for r in 0..rows {
            let w_ptr = mat.w_i8.as_ptr().add(r * cols);
            let mut acc0 = _mm256_setzero_si256();
            let mut acc1 = _mm256_setzero_si256();
            let mut acc2 = _mm256_setzero_si256();
            let mut acc3 = _mm256_setzero_si256();

            let mut k = 0usize;
            while k + 16 <= cols {
                let wv = _mm256_cvtepi8_epi16(_mm_loadu_si128(w_ptr.add(k) as *const __m128i));
                let x0 = _mm256_cvtepi8_epi16(_mm_loadu_si128(x_ptr.add(k) as *const __m128i));
                let x1 =
                    _mm256_cvtepi8_epi16(_mm_loadu_si128(x_ptr.add(cols + k) as *const __m128i));
                let x2 = _mm256_cvtepi8_epi16(_mm_loadu_si128(
                    x_ptr.add(2 * cols + k) as *const __m128i
                ));
                let x3 = _mm256_cvtepi8_epi16(_mm_loadu_si128(
                    x_ptr.add(3 * cols + k) as *const __m128i
                ));
                acc0 = _mm256_add_epi32(acc0, _mm256_madd_epi16(x0, wv));
                acc1 = _mm256_add_epi32(acc1, _mm256_madd_epi16(x1, wv));
                acc2 = _mm256_add_epi32(acc2, _mm256_madd_epi16(x2, wv));
                acc3 = _mm256_add_epi32(acc3, _mm256_madd_epi16(x3, wv));
                k += 16;
            }

            #[inline(always)]
            unsafe fn hsum_i32_256(v: __m256i) -> i32 {
                let lo = _mm256_castsi256_si128(v);
                let hi = _mm256_extracti128_si256::<1>(v);
                let s128 = _mm_add_epi32(lo, hi);
                let s64 = _mm_add_epi32(s128, _mm_srli_si128::<8>(s128));
                let s32 = _mm_add_epi32(s64, _mm_srli_si128::<4>(s64));
                _mm_cvtsi128_si32(s32)
            }

            let mut s0 = hsum_i32_256(acc0);
            let mut s1 = hsum_i32_256(acc1);
            let mut s2 = hsum_i32_256(acc2);
            let mut s3 = hsum_i32_256(acc3);

            while k < cols {
                let wk = *w_ptr.add(k) as i32;
                s0 += (*x_ptr.add(k) as i32) * wk;
                s1 += (*x_ptr.add(cols + k) as i32) * wk;
                s2 += (*x_ptr.add(2 * cols + k) as i32) * wk;
                s3 += (*x_ptr.add(3 * cols + k) as i32) * wk;
                k += 1;
            }

            let sc = mat.scales[r];
            let b = mat.bias[r];
            out_4[r] = b + (s0 as f32) * (sc * x_sc_4[0]);
            out_4[rows + r] = b + (s1 as f32) * (sc * x_sc_4[1]);
            out_4[2 * rows + r] = b + (s2 as f32) * (sc * x_sc_4[2]);
            out_4[3 * rows + r] = b + (s3 as f32) * (sc * x_sc_4[3]);
        }
    }
}

#[inline]
#[allow(unreachable_code)]
fn dispatch_matmul_4tok(mat: &QMatV13, x_i8_4: &[i8], x_sc_4: [f32; 4], out_4: &mut [f32]) {
    #[cfg(target_arch = "aarch64")]
    {
        if std::arch::is_aarch64_feature_detected!("dotprod") {
            unsafe {
                neon_kernels::matmul_4tok_sdot(mat, x_i8_4.as_ptr(), x_sc_4, out_4.as_mut_ptr());
            }
            return;
        }
        unsafe {
            neon_kernels::matmul_4tok_widening(mat, x_i8_4.as_ptr(), x_sc_4, out_4.as_mut_ptr());
        }
        return;
    }
    #[cfg(target_arch = "x86_64")]
    {
        if std::arch::is_x86_feature_detected!("avx2") {
            unsafe {
                avx2_kernels::matmul_4tok_avx2(mat, x_i8_4, x_sc_4, out_4);
            }
            return;
        }
    }
    matmul_4tok_scalar(mat, x_i8_4, x_sc_4, out_4);
}

#[allow(dead_code)]
fn depthwise_conv5_sym_scalar(
    x: &[f32],
    y: &mut [f32],
    t_len: usize,
    c: usize,
    dilation: usize,
    dw_w: &[f32],
    dw_b: &[f32],
) {
    let d = dilation as isize;
    let offs = [-2 * d, -d, 0, d, 2 * d];
    for t in 0..t_len {
        let yt = &mut y[t * c..(t + 1) * c];
        yt.copy_from_slice(dw_b);
        for tap in 0..5 {
            let s = t as isize + offs[tap];
            if s >= 0 && (s as usize) < t_len {
                let xs = &x[(s as usize) * c..((s as usize) + 1) * c];
                let ws = &dw_w[tap * c..(tap + 1) * c];
                for ch in 0..c {
                    yt[ch] += xs[ch] * ws[ch];
                }
            }
        }
    }
}

// =============================================================================
// V13 LEAF ENCODER & CBSX v7 MODEL
// =============================================================================

#[derive(Clone, Debug)]
pub struct V13DsGluBlock {
    pub dilation: usize,
    /// Unpacked `[5 * C]` layout for contiguous SIMD depthwise conv!
    pub dw_w: Vec<f32>,
    pub dw_b: Vec<f32>,
    pub pw_glu: QMatV13,
    pub pw_proj: QMatV13,
}

#[derive(Clone, Copy, Debug)]
pub struct DampedLseParams {
    pub tau: f32,
    pub beta: f32,
    pub c: f32,
    pub s: f32,
}

#[derive(Clone, Debug)]
pub struct V13LeafEncoder {
    pub c_dim: usize,
    pub emb_dim: usize,
    pub n_genres: usize,
    /// Pre-expanded `[1024 * C]` f32 lookup table computed once at load time (zero runtime emb GEMV!).
    pub emb_expanded: Vec<f32>,
    /// `[4 * C]` channel embeddings
    pub chan_emb: Vec<f32>,
    pub blocks: Vec<V13DsGluBlock>,
    pub genre_head: QMatV13,
    pub film_gen: QMatV13,
    pub micro_fc1: QMatV13,
    pub micro_fc2: QMatV13,
    pub meso_fc1: QMatV13,
    pub meso_fc2: QMatV13,
    pub micro_lse: DampedLseParams,
    pub meso_lse: DampedLseParams,
}

impl V13LeafEncoder {
    pub fn param_count(&self) -> usize {
        let mut n = V13_VOCAB_SIZE * self.emb_dim + self.emb_dim * self.c_dim + self.chan_emb.len();
        for b in &self.blocks {
            n += b.dw_w.len() + b.dw_b.len() + b.pw_glu.w_i8.len() + b.pw_proj.w_i8.len();
        }
        n += self.genre_head.w_i8.len()
            + self.film_gen.w_i8.len()
            + self.micro_fc1.w_i8.len()
            + self.micro_fc2.w_i8.len()
            + self.meso_fc1.w_i8.len()
            + self.meso_fc2.w_i8.len();
        n
    }

    /// Forward pass returning exact 11 neural features matching Python `predict_features`:
    ///   [0] leaf_logit (0.5 * logaddexp(2*micro_agg, 2*meso_agg))
    ///   [1] max_micro_logit
    ///   [2] top2_micro_logit
    ///   [3] max_meso_logit
    ///   [4] log1p(active_micro_count)
    ///   [5..11] 6 genre_probs (prose, html, access_log, json_config, markdown, short)
    pub fn forward_tokens(&self, tokens: &[u16], channel_id: u8) -> [f32; V13_NEURAL_FEATS] {
        let t_len = tokens.len().max(1);
        let c = self.c_dim;
        let cid = (channel_id as usize).min(V13_NUM_CHANNELS - 1);
        let ch_vec = &self.chan_emb[cid * c..(cid + 1) * c];

        // Pad working length to multiple of 4 so 4-token tiled SIMD never reads OOB
        let t_pad = ((t_len + 3) / 4) * 4;
        let mut x = vec![0.0f32; t_pad * c];
        let mut y = vec![0.0f32; t_pad * c];

        for t in 0..t_len {
            let tid = (tokens[t] as usize).min(V13_VOCAB_SIZE - 1);
            let te = &self.emb_expanded[tid * c..(tid + 1) * c];
            let dst = &mut x[t * c..(t + 1) * c];
            for j in 0..c {
                dst[j] = te[j] + ch_vec[j];
            }
        }

        let mut xi8_4 = [0i8; 4 * V13_DIM];
        let mut gi8_4 = [0i8; 4 * V13_DIM];
        let mut ab_4 = [0.0f32; 4 * 2 * V13_DIM];
        let mut g_4 = [0.0f32; 4 * V13_DIM];
        let mut out_4 = [0.0f32; 4 * V13_DIM];

        for blk in &self.blocks {
            #[cfg(target_arch = "aarch64")]
            unsafe {
                neon_kernels::depthwise_conv5_sym(
                    &x,
                    &mut y,
                    t_len,
                    c,
                    blk.dilation,
                    &blk.dw_w,
                    &blk.dw_b,
                );
            }
            #[cfg(not(target_arch = "aarch64"))]
            depthwise_conv5_sym_scalar(&x, &mut y, t_len, c, blk.dilation, &blk.dw_w, &blk.dw_b);

            let mut t = 0usize;
            while t < t_len {
                let mut sc_y = [1.0f32; 4];
                for m in 0..4 {
                    let ti = (t + m).min(t_len - 1);
                    #[cfg(target_arch = "aarch64")]
                    {
                        sc_y[m] = unsafe {
                            neon_kernels::quantize_token_i8(
                                y.as_ptr().add(ti * c),
                                xi8_4.as_mut_ptr().add(m * c),
                                c,
                            )
                        };
                    }
                    #[cfg(not(target_arch = "aarch64"))]
                    {
                        sc_y[m] = quantize_token_i8_scalar(
                            &y[ti * c..(ti + 1) * c],
                            &mut xi8_4[m * c..(m + 1) * c],
                        );
                    }
                }
                dispatch_matmul_4tok(&blk.pw_glu, &xi8_4[..4 * c], sc_y, &mut ab_4[..4 * 2 * c]);

                let mut sc_g = [1.0f32; 4];
                for m in 0..4 {
                    let ab = &ab_4[m * 2 * c..(m + 1) * 2 * c];
                    let gp = &mut g_4[m * c..(m + 1) * c];
                    #[cfg(target_arch = "aarch64")]
                    unsafe {
                        let mut j = 0usize;
                        while j + 4 <= c {
                            let av = std::arch::aarch64::vld1q_f32(ab.as_ptr().add(j));
                            let bv = std::arch::aarch64::vld1q_f32(ab.as_ptr().add(c + j));
                            std::arch::aarch64::vst1q_f32(
                                gp.as_mut_ptr().add(j),
                                std::arch::aarch64::vmulq_f32(av, neon_kernels::fast_sigmoid_4(bv)),
                            );
                            j += 4;
                        }
                        sc_g[m] = neon_kernels::quantize_token_i8(
                            gp.as_ptr(),
                            gi8_4.as_mut_ptr().add(m * c),
                            c,
                        );
                    }
                    #[cfg(not(target_arch = "aarch64"))]
                    {
                        for j in 0..c {
                            gp[j] = ab[j] * sigmoid(ab[c + j]);
                        }
                        sc_g[m] = quantize_token_i8_scalar(gp, &mut gi8_4[m * c..(m + 1) * c]);
                    }
                }
                dispatch_matmul_4tok(&blk.pw_proj, &gi8_4[..4 * c], sc_g, &mut out_4[..4 * c]);

                let batch = (t_len - t).min(4);
                for m in 0..batch {
                    let xp = &mut x[(t + m) * c..(t + m + 1) * c];
                    let op = &out_4[m * c..(m + 1) * c];
                    for j in 0..c {
                        xp[j] += op[j];
                    }
                }
                t += 4;
            }
        }

        // Global document context g = masked mean over [0..t_len)
        let mut g_ctx = [0.0f32; V13_DIM];
        for t in 0..t_len {
            let row = &x[t * c..(t + 1) * c];
            for j in 0..c {
                g_ctx[j] += row[j];
            }
        }
        let inv_t = 1.0 / (t_len as f32);
        for j in 0..c {
            g_ctx[j] *= inv_t;
        }

        // 6-class Genre Head + Softmax
        let mut genre_logits = [0.0f32; V13_NUM_GENRES];
        self.genre_head.matvec_f32(&g_ctx[..c], &mut genre_logits);
        let max_g = genre_logits.iter().copied().fold(f32::NEG_INFINITY, f32::max);
        let mut genre_probs = [0.0f32; V13_NUM_GENRES];
        let mut sum_g = 0.0f32;
        for i in 0..V13_NUM_GENRES {
            let e = (genre_logits[i] - max_g).exp();
            genre_probs[i] = e;
            sum_g += e;
        }
        let inv_g = 1.0 / sum_g.max(1e-8);
        for i in 0..V13_NUM_GENRES {
            genre_probs[i] *= inv_g;
        }

        // Bounded FiLM Gate: gain in [0.5, 1.5], beta in [-0.5, 0.5]
        let mut film_raw = [0.0f32; 2 * V13_DIM];
        self.film_gen.matvec_f32(&g_ctx[..c], &mut film_raw[..2 * c]);
        let mut gain = [0.0f32; V13_DIM];
        let mut beta = [0.0f32; V13_DIM];
        for j in 0..c {
            gain[j] = 1.0 + 0.5 * film_raw[j].tanh();
            beta[j] = 0.5 * film_raw[c + j].tanh();
        }

        // Dual-Scale FiLM MIL Scoring (matches PyTorch _pool_scale + DampedActiveLSE bit-for-bit!)
        let (micro_agg, max_micro, top2_micro, active_micro) = self.score_mil_scale(
            &x,
            t_len,
            16,
            8,
            &gain,
            &beta,
            &self.micro_fc1,
            &self.micro_fc2,
            self.micro_lse,
        );
        let (meso_agg, max_meso, _top2_meso, _active_meso) = self.score_mil_scale(
            &x,
            t_len,
            64,
            32,
            &gain,
            &beta,
            &self.meso_fc1,
            &self.meso_fc2,
            self.meso_lse,
        );
        let leaf_logit = 0.5 * logaddexp(2.0 * micro_agg, 2.0 * meso_agg);

        [
            leaf_logit,
            max_micro,
            top2_micro,
            max_meso,
            active_micro.max(0.0).ln_1p(),
            genre_probs[0],
            genre_probs[1],
            genre_probs[2],
            genre_probs[3],
            genre_probs[4],
            genre_probs[5],
        ]
    }

    #[allow(clippy::too_many_arguments)]
    fn score_mil_scale(
        &self,
        x: &[f32],
        t_len: usize,
        win: usize,
        stride: usize,
        gain: &[f32; V13_DIM],
        beta: &[f32; V13_DIM],
        fc1: &QMatV13,
        fc2: &QMatV13,
        lse_p: DampedLseParams,
    ) -> (f32, f32, f32, f32) {
        let c = self.c_dim;
        // Exact same span count as PyTorch F.max_pool1d with right-padding to cover tail!
        let n_spans = if t_len <= win {
            1
        } else {
            (t_len - win + stride - 1) / stride + 1
        };

        let mut sp_f = [0.0f32; 4 * V13_DIM];
        let mut sp_i8 = [0i8; 4 * V13_DIM];
        let mut h1_f = [0.0f32; 4 * V13_DIM];
        let mut h1_i8 = [0i8; 4 * V13_DIM];
        let mut out_4 = [0.0f32; 4];

        let mut zs = Vec::with_capacity(n_spans);
        let mut max1 = f32::NEG_INFINITY;
        let mut max2 = f32::NEG_INFINITY;

        let mut s = 0usize;
        while s < n_spans {
            let batch = (n_spans - s).min(4);
            let mut sc1 = [1.0f32; 4];
            for m in 0..4 {
                let idx = (s + m).min(n_spans - 1);
                let pos = idx * stride;
                let end = (pos + win).min(t_len);
                let dst = &mut sp_f[m * c..(m + 1) * c];
                dst.copy_from_slice(&x[pos * c..(pos + 1) * c]);
                for t in (pos + 1)..end {
                    let row = &x[t * c..(t + 1) * c];
                    for j in 0..c {
                        if row[j] > dst[j] {
                            dst[j] = row[j];
                        }
                    }
                }
                for j in 0..c {
                    dst[j] = dst[j] * gain[j] + beta[j];
                }
                sc1[m] = quantize_token_i8_scalar(dst, &mut sp_i8[m * c..(m + 1) * c]);
            }
            dispatch_matmul_4tok(fc1, &sp_i8[..4 * c], sc1, &mut h1_f[..4 * c]);
            let mut sc2 = [1.0f32; 4];
            for m in 0..4 {
                let hp = &mut h1_f[m * c..(m + 1) * c];
                for j in 0..c {
                    hp[j] = silu(hp[j]);
                }
                sc2[m] = quantize_token_i8_scalar(hp, &mut h1_i8[m * c..(m + 1) * c]);
            }
            dispatch_matmul_4tok(fc2, &h1_i8[..4 * c], sc2, &mut out_4);

            for m in 0..batch {
                let z = out_4[m];
                if z >= max1 {
                    max2 = max1;
                    max1 = z;
                } else if z > max2 {
                    max2 = z;
                }
                zs.push(z);
            }
            s += 4;
        }
        if n_spans < 2 {
            max2 = max1;
        }
        let mut sum_exp = 0.0f32;
        let mut active_cnt = 0.0f32;
        let inv_tau = 1.0 / lse_p.tau.max(0.25);
        let inv_s = 1.0 / lse_p.s.max(0.5);
        for &z in &zs {
            sum_exp += ((z - max1) * inv_tau).exp();
            active_cnt += sigmoid((z - lse_p.c) * inv_s);
        }
        let agg = max1 + lse_p.tau * sum_exp.ln() - lse_p.beta * (1.0 + active_cnt).ln();
        (agg, max1, max2, active_cnt)
    }
}

/// Self-contained all-leaf deterministic sensor summary for FastSyntax v13 (`x[34..62]`).
#[derive(Clone, Copy, Debug, Default)]
pub struct V13AllLeafSensors {
    pub leaf_count: usize,
    pub ast_hit_leaves: usize,
    pub stage2b_det_hit: bool,
    pub any_crs_or_fp_hit: bool,
    pub merged_ast: LexerSignals,
    pub crs_pl1_max: [f32; 5],
    pub crs_pl2_max: f32,
    pub crs_pl1_total: f32,
    pub crs_pl2_sum: f32,
    pub sqli_fp_max: f32,
    pub xss_fp_max: f32,
    pub crs_dfa_bits: f32,
    pub restricted_path_hit: f32,
}

#[derive(Clone, Debug)]
pub struct V13LeafInput {
    pub raw_text: String,
    pub channel_id: u8,
    pub priority: f32,
    pub has_crs_hit: bool,
    pub ast: LexerSignals,
}

#[inline]
fn channel_to_v13_id(ch: &str) -> u8 {
    match ch {
        "path" => 0,
        "header" | "cookie" => 1,
        // Map json_key to trained slot 3 (param_value) since emb_chan[2] has zero training rows!
        _ => 3,
    }
}

#[inline]
fn v13_is_plain_path_fast(s: &str) -> bool {
    let sb = s.as_bytes();
    if !sb
        .iter()
        .all(|b| b.is_ascii_alphanumeric() || matches!(b, b'/' | b'-' | b'_' | b'.'))
    {
        return false;
    }
    let low = s.to_ascii_lowercase();
    !(low.contains("..")
        || low.contains("/.")
        || low.contains("//")
        || low.contains("etc/")
        || low.contains("proc/")
        || low.contains("win.ini")
        || low.contains("web.config")
        || low.contains("wp-config")
        || low.contains("phpinfo")
        || low.contains("actuator")
        || low.contains("cgi-bin")
        || low.ends_with(".bak")
        || low.ends_with(".sql")
        || low.ends_with(".old")
        || low.ends_with(".ini")
        || low.ends_with(".conf")
        || low.ends_with(".log")
        || low.ends_with(".key")
        || low.ends_with(".pem"))
}

#[inline]
fn raw_needs_canonical_decode(raw: &str) -> bool {
    let b = raw.as_bytes();
    let allow_named_ent = raw.len() <= 512 || !raw.contains("</");
    for i in 0..b.len() {
        if b[i] == b'%'
            && i + 2 < b.len()
            && b[i + 1].is_ascii_hexdigit()
            && b[i + 2].is_ascii_hexdigit()
        {
            return true;
        }
        if b[i] == b'&' && i + 2 < b.len() {
            if b[i + 1] == b'#' {
                return true;
            }
            if allow_named_ent {
                let tail = &b[i..b.len().min(i + 10)];
                if (tail.len() >= 6 && tail[..6].eq_ignore_ascii_case(b"&apos;"))
                    || (tail.len() >= 4 && tail[..4].eq_ignore_ascii_case(b"&lt;"))
                    || (tail.len() >= 4 && tail[..4].eq_ignore_ascii_case(b"&gt;"))
                    || (tail.len() >= 6 && tail[..6].eq_ignore_ascii_case(b"&quot;"))
                    || (tail.len() >= 7 && tail[..7].eq_ignore_ascii_case(b"&colon;"))
                    || (tail.len() >= 5 && tail[..5].eq_ignore_ascii_case(b"&tab;"))
                    || (tail.len() >= 9 && tail[..9].eq_ignore_ascii_case(b"&newline;"))
                {
                    return true;
                }
            }
        }
    }
    raw.contains("/*!")
        || raw.contains("/**/")
        || raw.contains("${IFS}")
        || raw.contains("${ifs}")
        || raw.contains("$IFS$9")
        || raw.contains("$ifs$9")
        || raw.contains("\\x")
        || raw.contains("\\u00")
}

/// Prepare Top-4 diverse leaves (Top-3 priority + 1 reserved non-CRS anomaly slot) and all-leaf
/// deterministic sensors for v13 (zero truncation up to 24 KB per leaf!).
pub fn prepare_v13_inputs(leaves: &[LeafValue]) -> (Vec<V13LeafInput>, Vec<LexerSignals>, V13AllLeafSensors) {
    let mut all_s = V13AllLeafSensors {
        leaf_count: leaves.len(),
        ..Default::default()
    };
    let mut leaf_asts = Vec::with_capacity(leaves.len());
    let mut candidates: Vec<V13LeafInput> = Vec::with_capacity(leaves.len());
    let mut inert_path_fallback: Option<V13LeafInput> = None;

    for lf in leaves {
        if lf.decoded.is_empty() && lf.raw.is_empty() {
            leaf_asts.push(LexerSignals::default());
            continue;
        }
        // Choose unmangled raw leaf for JSON/XML/body/multipart unless percent/entity/SQL-comment smuggling is present!
        // Also keep raw if `lf.decoded` stripped >64 B of `/* ... */` comments (preventing decoy-comment payload deletion!).
        let comment_stripped_too_much = lf.raw.contains("/*")
            && lf.raw.contains("*/")
            && lf.decoded.len() + 64 < lf.raw.len();
        let use_raw_for_v13 = matches!(
            lf.channel,
            "json_val" | "json_key" | "xml" | "body" | "multipart"
        ) && !lf.raw.is_empty()
            && (!raw_needs_canonical_decode(&lf.raw) || comment_stripped_too_much);
        let text_for_v13_base = if use_raw_for_v13 {
            lf.raw.clone()
        } else if lf.raw.bytes().any(|b| b >= 0x80)
            && !lf.raw.contains('%')
            && lf.raw.len() >= lf.decoded.len() / 2
        {
            lf.raw.clone()
        } else {
            lf.decoded.clone()
        };
        // Preserve parameter key-value context for short query/form redirect keys (e.g. `next=//evil.example`
        // vs `next=/dashboard` vs `redirect_uri=https://app.example.org/done`) so open redirects stay cleanly
        // decoupled from benign URLs inside HTML emails & JSON configs!
        let text_for_v13 = if matches!(lf.channel, "query" | "form")
            && !lf.key.is_empty()
            && text_for_v13_base.len() <= 256
            && crate::lexers::is_redirect_param_key_pub(&lf.key)
        {
            format!("{}={}", lf.key, text_for_v13_base)
        } else {
            text_for_v13_base
        };

        // Collapse huge repetitive decoys BEFORE running AST/CRS sensors so 16 KB floods run in us
        let sensor_src = if use_raw_for_v13 {
            lf.raw.as_str()
        } else {
            lf.decoded.as_str()
        };
        let eff_cow: Cow<'_, str> =
            if lf.channel != "graphql_query" && sensor_src.len() > 384 {
                let col = crate::gbdt::collapse_repetitive_decoys(sensor_src);
                if col.len() + 64 < sensor_src.len() {
                    Cow::Owned(col)
                } else {
                    Cow::Borrowed(sensor_src)
                }
            } else {
                Cow::Borrowed(sensor_src)
            };
        let eff = eff_cow.as_ref();

        let ast = analyze_leaf_with_context(lf.channel, &lf.key, eff);
        leaf_asts.push(ast);
        let ast_sc = ast.to_scalars();
        let ast_sum: f32 = ast_sc.iter().sum();
        if ast_sum > 0.0 {
            all_s.ast_hit_leaves += 1;
        }
        let is_prose_leaf = crate::pipeline::is_likely_markdown_or_prose_doc(eff);
        if ast.high_precision_hit(false, is_prose_leaf).is_some() {
            all_s.stage2b_det_hit = true;
        }
        all_s.merged_ast.merge(ast);

        // v13.2: Score `graphql_query` leaves unconditionally through the neural encoder (NO blind spot
        // for SQLi/CMDi/XSS/SSTI smuggled inside GraphQL queries, and __schema/__type introspection no longer
        // falls back to an inert `/graphql` path leaf!). Benign GraphQL still skips ML cleanly via model.rs:905
        // AND is trained as paired benign counterfactuals when cookies/headers route a GraphQL request to ML.
        let ch_id = channel_to_v13_id(lf.channel);
        let is_plain_path = ch_id == 0 && v13_is_plain_path_fast(eff);
        let sb = eff.as_bytes();
        let skip_crs_rx = eff.len() < 3
            || is_plain_path
            || (ch_id != 0
                && eff.len() <= 64
                && sb
                    .iter()
                    .all(|b| b.is_ascii_digit() || matches!(b, b'-' | b'_' | b'.' | b':')));
        let crs_rx = if skip_crs_rx {
            crate::crs_regex::CrsRegexHits::default()
        } else {
            scan_crs_regex(eff)
        };
        let (sqli_fp, sqli_fp_sc) = analyze_sqli_fingerprint(eff);
        let (xss_fp, xss_fp_sc) = analyze_xss_state(eff);
        let dfa_mask = scan_crs_content_mask(eff);
        let restricted_path = lf.channel == "path" && scan_crs_restricted_path(&eff.to_ascii_lowercase());

        for f in 0..5 {
            all_s.crs_pl1_max[f] = all_s.crs_pl1_max[f].max((crs_rx.pl1[f] as f32 / 2.0).min(1.0));
        }
        let max_pl2 = (crs_rx.pl2.iter().copied().max().unwrap_or(0) as f32 / 2.0).min(1.0);
        all_s.crs_pl2_max = all_s.crs_pl2_max.max(max_pl2);
        all_s.crs_pl1_total = all_s.crs_pl1_total.max((crs_rx.total_pl1() as f32 / 5.0).min(1.0));
        all_s.crs_pl2_sum = all_s.crs_pl2_sum.max((crs_rx.total_pl2() as f32 / 4.0).min(1.0));
        if sqli_fp {
            all_s.sqli_fp_max = all_s.sqli_fp_max.max(sqli_fp_sc.max(0.5));
        }
        if xss_fp {
            all_s.xss_fp_max = all_s.xss_fp_max.max(xss_fp_sc.max(0.5));
        }
        all_s.crs_dfa_bits = all_s.crs_dfa_bits.max((dfa_mask.count_ones() as f32 / 4.0).min(1.0));
        if restricted_path {
            all_s.restricted_path_hit = 1.0;
        }

        let has_crs = crs_rx.total_pl1() > 0 || sqli_fp || xss_fp || dfa_mask != 0 || restricted_path;
        if has_crs {
            all_s.any_crs_or_fp_hit = true;
        }

        let has_trig = crate::features::has_trigger_bytes(eff);
        let non_alnum = eff
            .bytes()
            .take(512)
            .filter(|b| !b.is_ascii_alphanumeric() && *b != b' ')
            .count();
        let mut prio = (crs_rx.total_pl1() as f32) * 2.0
            + (crs_rx.total_pl2() as f32) * 0.5
            + if ast_sum > 0.0 { 3.0 } else { 0.0 }
            + if sqli_fp || xss_fp { 2.5 } else { 0.0 }
            + if dfa_mask != 0 { 1.5 } else { 0.0 }
            + if has_trig { 1.0 } else { 0.0 }
            + (non_alnum as f32 * 0.02).min(1.2)
            + (text_for_v13.len() as f32 / 4096.0).min(1.5);

        // Plain trigger-free ASCII REST routes (/api/v2/articles, /api/v2/logs/ingest) have ZERO attack syntax;
        // never let them hijack max(leaf_logit) over a clean body leaf or waste a TCN pass!
        if is_plain_path && !has_crs && ast_sum == 0.0 && !has_trig {
            prio *= 0.05;
            if inert_path_fallback.is_none() {
                inert_path_fallback = Some(V13LeafInput {
                    raw_text: text_for_v13,
                    channel_id: ch_id,
                    priority: prio,
                    has_crs_hit: false,
                    ast,
                });
            }
            continue;
        }

        candidates.push(V13LeafInput {
            raw_text: text_for_v13,
            channel_id: ch_id,
            priority: prio,
            has_crs_hit: has_crs,
            ast,
        });
    }

    if candidates.is_empty() {
        if let Some(fb) = inert_path_fallback {
            candidates.push(fb);
        }
    }

    candidates.sort_by(|a, b| b.priority.partial_cmp(&a.priority).unwrap_or(std::cmp::Ordering::Equal));

    // Top-3 priority + 1 reserved non-CRS diversity slot (exact v12 diversity invariant!)
    let mut selected: Vec<V13LeafInput> = Vec::with_capacity(V13_MAX_SCORED_LEAVES);
    let mut used = vec![false; candidates.len()];
    for i in 0..candidates.len() {
        if selected.len() >= 3 {
            break;
        }
        selected.push(candidates[i].clone());
        used[i] = true;
    }
    let mut slot4 = None;
    for i in 0..candidates.len() {
        if !used[i] && !candidates[i].has_crs_hit {
            slot4 = Some(i);
            break;
        }
    }
    if slot4.is_none() {
        for i in 0..candidates.len() {
            if !used[i] {
                slot4 = Some(i);
                break;
            }
        }
    }
    if let Some(i) = slot4 {
        selected.push(candidates[i].clone());
    }

    (selected, leaf_asts, all_s)
}

/// Build the exact 64-dim request-level feature vector for the v13 monotonic GBDT arbiter.
pub fn build_v13_meta_features(
    scored: &[([f32; V13_NEURAL_FEATS], V13Stage1Stats)],
    all_s: &V13AllLeafSensors,
) -> [f32; V13_META_FEATURES] {
    let mut x = [0.0f32; V13_META_FEATURES];
    let n = scored.len();
    if n > 0 {
        let mut order: Vec<usize> = (0..n).collect();
        order.sort_by(|&a, &b| {
            scored[b].0[0]
                .partial_cmp(&scored[a].0[0])
                .unwrap_or(std::cmp::Ordering::Equal)
        });
        let top1 = &scored[order[0]].0;
        x[0] = top1[0]; // leaf_logit (+1)
        x[1] = top1[1]; // max_micro (+1)
        x[2] = top1[2]; // top2_micro (+1)
        x[3] = top1[3]; // max_meso (+1)
        x[4] = top1[4]; // log1p(active_micro)
        x[5..11].copy_from_slice(&top1[5..11]);

        let inv_n = 1.0 / (n as f32);
        let mut sum_leaf = 0.0f32;
        let mut sum_mic = 0.0f32;
        let mut sum_mes = 0.0f32;
        let mut sum_g = [0.0f32; V13_NUM_GENRES];
        let mut max_case = 0.0f32;
        let mut tot_rep = 0u32;
        let mut tot_tr39 = 0u32;
        let mut tot_invis = 0u32;
        let mut tot_bidi = 0u32;
        let mut tot_bad = 0u32;
        for &(ref nf, st) in scored {
            sum_leaf += nf[0];
            sum_mic += nf[1];
            sum_mes += nf[3];
            for g in 0..V13_NUM_GENRES {
                sum_g[g] += nf[5 + g];
            }
            if st.case_transition_rate > max_case {
                max_case = st.case_transition_rate;
            }
            tot_rep = tot_rep.saturating_add(st.n_rep);
            tot_tr39 = tot_tr39.saturating_add(st.n_tr39);
            tot_invis = tot_invis.saturating_add(st.n_invis);
            tot_bidi = tot_bidi.saturating_add(st.n_bidi);
            tot_bad = tot_bad.saturating_add(st.n_bad_utf8);
        }
        x[11] = sum_leaf * inv_n;
        x[12] = sum_mic * inv_n;
        x[13] = sum_mes * inv_n;
        x[14] = if n >= 2 { top1[0] - scored[order[1]].0[0] } else { 0.0 };
        x[15] = 0.0; // masked leaf-count slot (zero length/count shortcut!)
        for g in 0..V13_NUM_GENRES {
            x[16 + g] = sum_g[g] * inv_n;
        }

        let top2 = &scored[order[if n >= 2 { 1 } else { 0 }]].0;
        x[22] = top2[0];
        x[23] = top2[1];
        x[24] = top2[3];
        x[25] = top2[5]; // prose_p
        x[26] = top2[6]; // html_p
        x[27] = top2[7]; // access_log_p

        x[28] = max_case;
        x[29] = (tot_rep as f32).ln_1p().min(5.0);
        x[30] = (tot_tr39 as f32).ln_1p().min(5.0);
        x[31] = (tot_invis as f32).ln_1p().min(5.0);
        x[32] = (tot_bidi as f32).ln_1p().min(5.0);
        x[33] = (tot_bad as f32).ln_1p().min(5.0);
    }

    // [34..62] Exact 28 all-leaf deterministic AST/CRS/FP/DFA sensors (+1 monotonic!)
    x[34..50].copy_from_slice(&all_s.merged_ast.to_scalars());
    x[50..55].copy_from_slice(&all_s.crs_pl1_max);
    x[55] = all_s.crs_pl2_max;
    x[56] = all_s.crs_pl1_total;
    x[57] = all_s.crs_pl2_sum;
    x[58] = all_s.sqli_fp_max;
    x[59] = all_s.xss_fp_max;
    x[60] = all_s.crs_dfa_bits;
    x[61] = all_s.restricted_path_hit;
    x[62] = 0.0;
    x[63] = 0.0;
    x
}

#[derive(Clone, Debug)]
pub struct V13Model {
    pub tokenizer: V13Tokenizer,
    pub encoder: V13LeafEncoder,
    pub gbdt: V11GbdtArbiter,
    pub block_threshold: f32,
    pub watch_threshold: f32,
    pub platt_a: f32,
    pub platt_b: f32,
}

fn read_u16_le(buf: &[u8], cur: &mut usize) -> Result<u16, &'static str> {
    if *cur + 2 > buf.len() {
        return Err("truncated_cbsx_v7_u16");
    }
    let v = u16::from_le_bytes(buf[*cur..*cur + 2].try_into().unwrap());
    *cur += 2;
    Ok(v)
}

fn read_f32_le(buf: &[u8], cur: &mut usize) -> Result<f32, &'static str> {
    if *cur + 4 > buf.len() {
        return Err("truncated_cbsx_v7_f32");
    }
    let v = f32::from_le_bytes(buf[*cur..*cur + 4].try_into().unwrap());
    *cur += 4;
    Ok(v)
}

fn read_f16_vec(buf: &[u8], cur: &mut usize, len: usize) -> Result<Vec<f32>, &'static str> {
    if *cur + len * 2 > buf.len() {
        return Err("truncated_cbsx_v7_f16");
    }
    let mut out = Vec::with_capacity(len);
    for _ in 0..len {
        let bits = u16::from_le_bytes(buf[*cur..*cur + 2].try_into().unwrap());
        *cur += 2;
        out.push(f16_to_f32(bits));
    }
    Ok(out)
}

fn read_q8_mat(
    buf: &[u8],
    cur: &mut usize,
    rows: usize,
    cols: usize,
    has_bias: bool,
) -> Result<QMatV13, &'static str> {
    let scales = read_f16_vec(buf, cur, rows)?;
    let n_w = rows.checked_mul(cols).ok_or("overflow_cbsx_v7_qmat")?;
    if *cur + n_w > buf.len() {
        return Err("truncated_cbsx_v7_qmat");
    }
    let w_i8: Vec<i8> = buf[*cur..*cur + n_w].iter().map(|&b| b as i8).collect();
    *cur += n_w;
    let bias = if has_bias {
        read_f16_vec(buf, cur, rows)?
    } else {
        vec![0.0f32; rows]
    };
    Ok(QMatV13::from_parts(rows, cols, scales, w_i8, bias))
}

impl V13Model {
    pub fn from_cbsx_v7_bytes(buf: &[u8]) -> Result<Self, &'static str> {
        if buf.len() < 36 || &buf[0..4] != b"CBSX" {
            return Err("invalid_cbsx_v7_magic");
        }
        let ver = u32::from_le_bytes(buf[4..8].try_into().unwrap());
        if ver != CBSX_VERSION_V7 {
            return Err("not_cbsx_v7");
        }
        let mut cur = 8usize;
        let block_threshold = read_f32_le(buf, &mut cur)?;
        let watch_threshold = read_f32_le(buf, &mut cur)?;
        let platt_a = read_f32_le(buf, &mut cur)?;
        let platt_b = read_f32_le(buf, &mut cur)?;
        let c_dim = read_u16_le(buf, &mut cur)? as usize;
        let emb_dim = read_u16_le(buf, &mut cur)? as usize;
        if c_dim != V13_DIM || emb_dim != V13_EMB_DIM {
            return Err("unsupported_v13_dims");
        }
        let n_blocks = buf[cur] as usize;
        let n_genres = buf[cur + 1] as usize;
        cur += 4; // n_blocks, n_genres, reserved u16
        if n_blocks != V13_NUM_BLOCKS || n_genres != V13_NUM_GENRES {
            return Err("unsupported_v13_blocks");
        }
        let dilations: Vec<usize> = buf[cur..cur + n_blocks].iter().map(|&d| d as usize).collect();
        cur += n_blocks;

        // Tokenizer 760 multi-byte entries
        let n_entries = read_u16_le(buf, &mut cur)? as usize;
        let mut entries = Vec::with_capacity(n_entries);
        for _ in 0..n_entries {
            if cur >= buf.len() {
                return Err("truncated_cbsx_v7_tok");
            }
            let l = buf[cur] as usize;
            cur += 1;
            if cur + l > buf.len() {
                return Err("truncated_cbsx_v7_tok_bytes");
            }
            entries.push(buf[cur..cur + l].to_vec());
            cur += l;
        }
        let tokenizer = V13Tokenizer::from_entries(entries);

        // 1. Factorized Embedding -> pre-expand [1024 x 48] once at startup!
        let emb_tok = read_q8_mat(buf, &mut cur, V13_VOCAB_SIZE, emb_dim, false)?;
        let emb_proj = read_q8_mat(buf, &mut cur, c_dim, emb_dim, true)?;
        let emb_chan_q = read_q8_mat(buf, &mut cur, V13_NUM_CHANNELS, c_dim, false)?;

        let mut emb_expanded = vec![0.0f32; V13_VOCAB_SIZE * c_dim];
        let mut e24 = [0.0f32; V13_EMB_DIM];
        for tid in 0..V13_VOCAB_SIZE {
            let sc = emb_tok.scales[tid];
            let row = &emb_tok.w_i8[tid * emb_dim..(tid + 1) * emb_dim];
            for j in 0..emb_dim {
                e24[j] = (row[j] as f32) * sc;
            }
            emb_proj.matvec_f32(&e24, &mut emb_expanded[tid * c_dim..(tid + 1) * c_dim]);
        }
        let mut chan_emb = vec![0.0f32; V13_NUM_CHANNELS * c_dim];
        for ch in 0..V13_NUM_CHANNELS {
            let sc = emb_chan_q.scales[ch];
            for j in 0..c_dim {
                chan_emb[ch * c_dim + j] = (emb_chan_q.w_i8[ch * c_dim + j] as f32) * sc;
            }
        }

        // 2. 4 Symmetric DS-GLU-TCN Blocks
        let mut blocks = Vec::with_capacity(n_blocks);
        for bi in 0..n_blocks {
            let dw_q = read_q8_mat(buf, &mut cur, c_dim, V13_KERNEL, true)?;
            // Transpose [C, 5] -> [5, C] for contiguous SIMD depthwise pass!
            let mut dw_w = vec![0.0f32; V13_KERNEL * c_dim];
            for ch in 0..c_dim {
                let sc = dw_q.scales[ch];
                for tap in 0..V13_KERNEL {
                    dw_w[tap * c_dim + ch] = (dw_q.w_i8[ch * V13_KERNEL + tap] as f32) * sc;
                }
            }
            let pw_glu = read_q8_mat(buf, &mut cur, 2 * c_dim, c_dim, true)?;
            let pw_proj = read_q8_mat(buf, &mut cur, c_dim, c_dim, true)?;
            blocks.push(V13DsGluBlock {
                dilation: dilations[bi],
                dw_w,
                dw_b: dw_q.bias,
                pw_glu,
                pw_proj,
            });
        }

        // 3. Genre, FiLM, Micro/Meso MIL MLPs
        let genre_head = read_q8_mat(buf, &mut cur, n_genres, c_dim, true)?;
        let film_gen = read_q8_mat(buf, &mut cur, 2 * c_dim, c_dim, true)?;
        let micro_fc1 = read_q8_mat(buf, &mut cur, c_dim, c_dim, true)?;
        let micro_fc2 = read_q8_mat(buf, &mut cur, 1, c_dim, true)?;
        let meso_fc1 = read_q8_mat(buf, &mut cur, c_dim, c_dim, true)?;
        let meso_fc2 = read_q8_mat(buf, &mut cur, 1, c_dim, true)?;

        // 4. Learned DampedActiveLSE params
        let micro_lse = DampedLseParams {
            tau: read_f32_le(buf, &mut cur)?,
            beta: read_f32_le(buf, &mut cur)?,
            c: read_f32_le(buf, &mut cur)?,
            s: read_f32_le(buf, &mut cur)?,
        };
        let meso_lse = DampedLseParams {
            tau: read_f32_le(buf, &mut cur)?,
            beta: read_f32_le(buf, &mut cur)?,
            c: read_f32_le(buf, &mut cur)?,
            s: read_f32_le(buf, &mut cur)?,
        };

        // 5. Exact-FP32 GBDT trailer (exact same 8-byte/node layout as V11GbdtArbiter!)
        let gbdt = V11GbdtArbiter::read_bytes(buf, &mut cur)?;

        Ok(Self {
            tokenizer,
            encoder: V13LeafEncoder {
                c_dim,
                emb_dim,
                n_genres,
                emb_expanded,
                chan_emb,
                blocks,
                genre_head,
                film_gen,
                micro_fc1,
                micro_fc2,
                meso_fc1,
                meso_fc2,
                micro_lse,
                meso_lse,
            },
            gbdt,
            block_threshold,
            watch_threshold,
            platt_a,
            platt_b,
        })
    }

    /// Auto-detect and load a FastSyntax v13 model from either native SafeTensors (preferred)
    /// or legacy `CBSX v7` bytes.
    pub fn from_bytes(buf: &[u8]) -> Result<Self, &'static str> {
        if buf.len() >= 8 && &buf[0..4] == b"CBSX" {
            Self::from_cbsx_v7_bytes(buf)
        } else {
            Self::from_safetensors_bytes(buf)
        }
    }

    /// Load a FastSyntax v13 model natively from a standard Hugging Face `.safetensors` buffer
    /// using the `safetensors` crate (zero custom binary blobs; bit-for-bit identical to `CBSX v7`).
    pub fn from_safetensors_bytes(buf: &[u8]) -> Result<Self, &'static str> {
        let st = SafeTensors::deserialize(buf).map_err(|_| "invalid_safetensors_v13")?;

        let read_f16_t = |name: &str, expected_len: usize| -> Result<Vec<f32>, &'static str> {
            let t = st.tensor(name).map_err(|_| "missing_st_f16_tensor")?;
            if t.dtype() != Dtype::F16 {
                return Err("bad_st_f16_dtype");
            }
            let raw = t.data();
            if raw.len() != expected_len * 2 {
                return Err("bad_st_f16_len");
            }
            let mut out = Vec::with_capacity(expected_len);
            for ch in raw.chunks_exact(2) {
                out.push(f16_to_f32(u16::from_le_bytes([ch[0], ch[1]])));
            }
            Ok(out)
        };

        let read_f32_t = |name: &str, expected_len: usize| -> Result<Vec<f32>, &'static str> {
            let t = st.tensor(name).map_err(|_| "missing_st_f32_tensor")?;
            if t.dtype() != Dtype::F32 {
                return Err("bad_st_f32_dtype");
            }
            let raw = t.data();
            if raw.len() != expected_len * 4 {
                return Err("bad_st_f32_len");
            }
            let mut out = Vec::with_capacity(expected_len);
            for ch in raw.chunks_exact(4) {
                out.push(f32::from_le_bytes(ch.try_into().unwrap()));
            }
            Ok(out)
        };

        let read_q8_t = |prefix: &str,
                         rows: usize,
                         cols: usize,
                         has_bias: bool|
         -> Result<QMatV13, &'static str> {
            let sc_name = format!("{prefix}.scale");
            let w_name = format!("{prefix}.weight");
            let scales = read_f16_t(&sc_name, rows)?;
            let wt = st.tensor(&w_name).map_err(|_| "missing_st_i8_weight")?;
            if wt.dtype() != Dtype::I8 || wt.shape() != [rows, cols] {
                return Err("bad_st_i8_shape");
            }
            let w_i8: Vec<i8> = wt.data().iter().map(|&b| b as i8).collect();
            let bias = if has_bias {
                let b_name = format!("{prefix}.bias");
                read_f16_t(&b_name, rows)?
            } else {
                vec![0.0f32; rows]
            };
            Ok(QMatV13::from_parts(rows, cols, scales, w_i8, bias))
        };

        let c_dim = V13_DIM;
        let emb_dim = V13_EMB_DIM;
        let n_blocks = V13_NUM_BLOCKS;
        let n_genres = V13_NUM_GENRES;
        let dilations = [1usize, 3, 9, 27];

        // 1. Calibration & LSE parameters
        let cal = read_f32_t("calibration.params", 4)?;
        let block_threshold = cal[0];
        let watch_threshold = cal[1];
        let platt_a = cal[2];
        let platt_b = cal[3];

        let mic_v = read_f32_t("lse.micro", 4)?;
        let mes_v = read_f32_t("lse.meso", 4)?;
        let micro_lse = DampedLseParams {
            tau: mic_v[0],
            beta: mic_v[1],
            c: mic_v[2],
            s: mic_v[3],
        };
        let meso_lse = DampedLseParams {
            tau: mes_v[0],
            beta: mes_v[1],
            c: mes_v[2],
            s: mes_v[3],
        };

        // 2. 1,024-BPE 760 multi-byte entries
        let t_lens = st
            .tensor("tokenizer.entry_lengths")
            .map_err(|_| "missing_st_tok_lens")?;
        let t_bytes = st
            .tensor("tokenizer.entry_bytes")
            .map_err(|_| "missing_st_tok_bytes")?;
        if t_lens.dtype() != Dtype::U8 || t_bytes.dtype() != Dtype::U8 {
            return Err("bad_st_tok_dtype");
        }
        let mut entries = Vec::with_capacity(t_lens.data().len());
        let mut off = 0usize;
        let all_b = t_bytes.data();
        for &l_u8 in t_lens.data() {
            let l = l_u8 as usize;
            if off + l > all_b.len() {
                return Err("truncated_st_tok_bytes");
            }
            entries.push(all_b[off..off + l].to_vec());
            off += l;
        }
        if off != all_b.len() {
            return Err("extra_st_tok_bytes");
        }
        let tokenizer = V13Tokenizer::from_entries(entries);

        // 3. Factorized Embeddings -> pre-expand [1024 x 48] once at load time
        let emb_tok = read_q8_t("encoder.emb_tok", V13_VOCAB_SIZE, emb_dim, false)?;
        let emb_proj = read_q8_t("encoder.emb_proj", c_dim, emb_dim, true)?;
        let emb_chan_q = read_q8_t("encoder.emb_chan", V13_NUM_CHANNELS, c_dim, false)?;

        let mut emb_expanded = vec![0.0f32; V13_VOCAB_SIZE * c_dim];
        let mut e24 = [0.0f32; V13_EMB_DIM];
        for tid in 0..V13_VOCAB_SIZE {
            let sc = emb_tok.scales[tid];
            let row = &emb_tok.w_i8[tid * emb_dim..(tid + 1) * emb_dim];
            for j in 0..emb_dim {
                e24[j] = (row[j] as f32) * sc;
            }
            emb_proj.matvec_f32(&e24, &mut emb_expanded[tid * c_dim..(tid + 1) * c_dim]);
        }
        let mut chan_emb = vec![0.0f32; V13_NUM_CHANNELS * c_dim];
        for ch in 0..V13_NUM_CHANNELS {
            let sc = emb_chan_q.scales[ch];
            for j in 0..c_dim {
                chan_emb[ch * c_dim + j] = (emb_chan_q.w_i8[ch * c_dim + j] as f32) * sc;
            }
        }

        // 4. 4 Symmetric DS-GLU-TCN Blocks
        let mut blocks = Vec::with_capacity(n_blocks);
        for (bi, &dil) in dilations.iter().enumerate() {
            let dw_q = read_q8_t(&format!("encoder.blocks.{bi}.dw"), c_dim, V13_KERNEL, true)?;
            let mut dw_w = vec![0.0f32; V13_KERNEL * c_dim];
            for ch in 0..c_dim {
                let sc = dw_q.scales[ch];
                for tap in 0..V13_KERNEL {
                    dw_w[tap * c_dim + ch] = (dw_q.w_i8[ch * V13_KERNEL + tap] as f32) * sc;
                }
            }
            let pw_glu = read_q8_t(&format!("encoder.blocks.{bi}.pw_glu"), 2 * c_dim, c_dim, true)?;
            let pw_proj = read_q8_t(&format!("encoder.blocks.{bi}.pw_proj"), c_dim, c_dim, true)?;
            blocks.push(V13DsGluBlock {
                dilation: dil,
                dw_w,
                dw_b: dw_q.bias,
                pw_glu,
                pw_proj,
            });
        }

        // 5. Context Genre, Bounded FiLM, and Dual-Scale MIL Heads
        let genre_head = read_q8_t("encoder.genre_head", n_genres, c_dim, true)?;
        let film_gen = read_q8_t("encoder.film_gen", 2 * c_dim, c_dim, true)?;
        let micro_fc1 = read_q8_t("encoder.micro_fc1", c_dim, c_dim, true)?;
        let micro_fc2 = read_q8_t("encoder.micro_fc2", 1, c_dim, true)?;
        let meso_fc1 = read_q8_t("encoder.meso_fc1", c_dim, c_dim, true)?;
        let meso_fc2 = read_q8_t("encoder.meso_fc2", 1, c_dim, true)?;

        // 6. Monotonic 200-Tree GBDT (columnar native tensors)
        let base_score = read_f32_t("gbdt.base_score", 1)?[0];
        let t_counts = st
            .tensor("gbdt.tree_node_counts")
            .map_err(|_| "missing_st_gbdt_counts")?;
        let t_vals = st
            .tensor("gbdt.node_values")
            .map_err(|_| "missing_st_gbdt_vals")?;
        let t_topo = st
            .tensor("gbdt.node_topology")
            .map_err(|_| "missing_st_gbdt_topo")?;
        if t_counts.dtype() != Dtype::U16
            || t_vals.dtype() != Dtype::F32
            || t_topo.dtype() != Dtype::U8
        {
            return Err("bad_st_gbdt_dtype");
        }
        let counts_raw = t_counts.data();
        let vals_raw = t_vals.data();
        let topo_raw = t_topo.data();
        let n_trees = counts_raw.len() / 2;
        let total_nodes = vals_raw.len() / 4;
        if t_topo.shape() != [total_nodes, 4] {
            return Err("bad_st_gbdt_topo_shape");
        }
        let mut trees = Vec::with_capacity(n_trees);
        let mut node_idx = 0usize;
        for ti in 0..n_trees {
            let nn = u16::from_le_bytes([counts_raw[ti * 2], counts_raw[ti * 2 + 1]]) as usize;
            if node_idx + nn > total_nodes {
                return Err("truncated_st_gbdt_nodes");
            }
            let mut nodes = Vec::with_capacity(nn);
            for _ in 0..nn {
                let v = f32::from_le_bytes(
                    vals_raw[node_idx * 4..(node_idx + 1) * 4]
                        .try_into()
                        .unwrap(),
                );
                let to = node_idx * 4;
                nodes.push(CompactGbdtNode {
                    val: v,
                    feat: topo_raw[to],
                    left: topo_raw[to + 1],
                    right: topo_raw[to + 2],
                    is_leaf: topo_raw[to + 3],
                });
                node_idx += 1;
            }
            trees.push(nodes);
        }
        if node_idx != total_nodes {
            return Err("extra_st_gbdt_nodes");
        }
        let gbdt = V11GbdtArbiter { base_score, trees };

        Ok(Self {
            tokenizer,
            encoder: V13LeafEncoder {
                c_dim,
                emb_dim,
                n_genres,
                emb_expanded,
                chan_emb,
                blocks,
                genre_head,
                film_gen,
                micro_fc1,
                micro_fc2,
                meso_fc1,
                meso_fc2,
                micro_lse,
                meso_lse,
            },
            gbdt,
            block_threshold,
            watch_threshold,
            platt_a,
            platt_b,
        })
    }

    /// Score Top-4 leaves under the shared 8,192-token per-request rollover cap and return
    /// `(calibrated_prob, best_family_idx, raw_neural_atk_prob, max_benign_genre_prob, meta_x)`.
    pub fn evaluate_request(
        &self,
        leaves: &[V13LeafInput],
        all_s: &V13AllLeafSensors,
    ) -> (f32, usize, f32, f32, [f32; V13_META_FEATURES]) {
        self.evaluate_request_with_oof(leaves, all_s, None)
    }

    /// Internal/bridge entry point allowing strict 5-fold OOF neural features `[11]` to replace
    /// the primary leaf's neural prediction during GBDT training (`oof_primary = None` in production).
    pub fn evaluate_request_with_oof(
        &self,
        leaves: &[V13LeafInput],
        all_s: &V13AllLeafSensors,
        oof_primary: Option<[f32; V13_NEURAL_FEATS]>,
    ) -> (f32, usize, f32, f32, [f32; V13_META_FEATURES]) {
        let mut scored: Vec<([f32; V13_NEURAL_FEATS], V13Stage1Stats)> =
            Vec::with_capacity(V13_MAX_SCORED_LEAVES);
        let mut remaining_budget = V13_REQUEST_MAX_TCN_TOKENS;
        let take_n = leaves.len().min(V13_MAX_SCORED_LEAVES);

        for (idx, lf) in leaves.iter().take(take_n).enumerate() {
            let rem_leaves = (take_n - idx).max(1);
            let share = (remaining_budget / rem_leaves).max(512).min(remaining_budget.max(512));
            let (toks, st, truncated) = self.tokenizer.encode(lf.raw_text.as_bytes(), share);
            let mut spent = toks.len();
            let mut nf = if idx == 0 {
                if let Some(oof) = oof_primary {
                    oof
                } else {
                    self.encoder.forward_tokens(&toks, lf.channel_id)
                }
            } else {
                self.encoder.forward_tokens(&toks, lf.channel_id)
            };

            // If an ultra-long uncollapsed leaf exceeded its share (> 12-17 KB on 1 leaf, or > 4 KB on 4-leaf flood),
            // spend up to 1,024 tail tokens to guarantee zero tail blind spot!
            if idx > 0 || oof_primary.is_none() {
                if truncated && remaining_budget > spent + 256 {
                    let raw_b = lf.raw_text.as_bytes();
                    let tail_bytes = raw_b.len().min(2048);
                    let tail_slice = &raw_b[raw_b.len() - tail_bytes..];
                    let tail_cap = (remaining_budget - spent).min(1024);
                    let (t_toks, _t_st, _) = self.tokenizer.encode(tail_slice, tail_cap);
                    spent += t_toks.len();
                    let t_nf = self.encoder.forward_tokens(&t_toks, lf.channel_id);
                    if t_nf[0] > nf[0] {
                        nf[0] = t_nf[0];
                        nf[1] = nf[1].max(t_nf[1]);
                        nf[2] = nf[2].max(t_nf[2]);
                        nf[3] = nf[3].max(t_nf[3]);
                    }
                }
            }
            remaining_budget = remaining_budget.saturating_sub(spent);
            scored.push((nf, st));
        }

        let meta_x = build_v13_meta_features(&scored, all_s);
        let calibrated = if self.gbdt.trees.is_empty() {
            let z = scored.first().map(|s| s.0[0]).unwrap_or(-4.0);
            sigmoid(self.platt_a * z + self.platt_b)
        } else {
            let raw_logit = self.gbdt.predict_logit(&meta_x);
            sigmoid(self.platt_a * raw_logit + self.platt_b)
        };

        let raw_atk_p = scored
            .iter()
            .map(|s| sigmoid(s.0[0]))
            .fold(0.0f32, f32::max);
        let max_ben_p = scored
            .first()
            .map(|s| s.0[5].max(s.0[6]).max(s.0[7]).max(s.0[8]).max(s.0[9]))
            .unwrap_or(0.0);

        // Best attack family from all-leaf AST/CRS/FP hints
        let ast = all_s.merged_ast;
        let fam_idx = if ast.sql_clause_depth > 0
            || ast.sql_breakout_tautology
            || ast.sql_stacked_or_subquery
            || ast.sql_dialect_primitive
            || all_s.crs_pl1_max[0] > 0.0
            || all_s.sqli_fp_max > 0.0
        {
            0 // sqli
        } else if ast.xss_tag_event_or_uri
            || ast.xss_attr_breakout
            || all_s.crs_pl1_max[1] > 0.0
            || all_s.xss_fp_max > 0.0
        {
            1 // xss
        } else if ast.path_traversal_or_sensitive || all_s.crs_pl1_max[4] > 0.0 {
            2 // traversal
        } else if ast.cmdi_chain_exec
            || ast.cmdi_shellshock_or_subshell
            || ast.cmdi_win_or_obf
            || all_s.crs_pl1_max[2] > 0.0
        {
            3 // cmdi
        } else if ast.ssti_template_or_el {
            4 // ssti_el
        } else if ast.xxe_or_dtd || ast.ssrf_internal_or_scheme {
            5 // ssrf_xxe_deser
        } else if ast.graphql_abuse || ast.open_redirect_trick || ast.ldap_injection {
            6 // nosql_gql_redir
        } else {
            0
        };

        (calibrated, fam_idx, raw_atk_p, max_ben_p, meta_x)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn f16_decode_and_case_transition_work() {
        assert!((f16_to_f32(0x3C00) - 1.0).abs() < 1e-6);
        assert!((f16_to_f32(0xBC00) + 1.0).abs() < 1e-6);
        assert!((f16_to_f32(0x3800) - 0.5).abs() < 1e-6);
        assert_eq!(f16_to_f32(0x0000), 0.0);

        assert!(compute_case_transition_rate(b"Please Select Plan") < 0.05);
        assert!(compute_case_transition_rate(b"<ScRiPt>AlErT(1)</ScRiPt>") > 0.70);
    }

    #[test]
    fn tiled_simd_matmul_matches_scalar_exact() {
        let rows = 12usize;
        let cols = 48usize;
        let scales: Vec<f32> = (0..rows).map(|r| 0.01 * (r as f32 + 1.0)).collect();
        let w_i8: Vec<i8> = (0..rows * cols).map(|i| ((i * 37 % 200) as i32 - 100) as i8).collect();
        let bias: Vec<f32> = (0..rows).map(|r| -0.05 * r as f32).collect();
        let mat = QMatV13::from_parts(rows, cols, scales, w_i8, bias);
        let x_i8: Vec<i8> = (0..4 * cols).map(|i| ((i * 29 % 240) as i32 - 120) as i8).collect();
        let x_sc = [0.02f32, 0.03, 0.015, 0.04];

        let mut out_ref = vec![0.0f32; 4 * rows];
        let mut out_simd = vec![0.0f32; 4 * rows];
        matmul_4tok_scalar(&mat, &x_i8, x_sc, &mut out_ref);
        dispatch_matmul_4tok(&mat, &x_i8, x_sc, &mut out_simd);

        for i in 0..out_ref.len() {
            assert!(
                (out_ref[i] - out_simd[i]).abs() < 1e-4,
                "SIMD mismatch at {}: ref={} simd={}",
                i,
                out_ref[i],
                out_simd[i]
            );
        }
    }

    #[test]
    fn stage1_emits_out_of_band_tr39_invis_bidi_markers() {
        let mut stream = Vec::new();
        // Fullwidth quote + zero-width space + BiDi override
        let input = "\u{FF07} or 1\u{200B}=1 \u{202E}--";
        let st = stage1_normalize_stream(input.as_bytes(), &mut stream);
        assert_eq!(st.n_tr39, 1);
        assert_eq!(st.n_invis, 1);
        assert_eq!(st.n_bidi, 1);
        assert!(stream.contains(&TOK_TR39_FOLDED));
        assert!(stream.contains(&TOK_INVIS_STRIPPED));
        assert!(stream.contains(&TOK_BIDI_CTRL));
        // Literal ASCII "[TR39_FOLDED]" must NEVER spoof token ID 260!
        let mut spoof = Vec::new();
        let st2 = stage1_normalize_stream(b"[TR39_FOLDED]", &mut spoof);
        assert_eq!(st2.n_tr39, 0);
        assert!(!spoof.contains(&TOK_TR39_FOLDED));

        // Everyday typographic punctuation, CJK period `。`, and pure Russian prose emit ZERO [TR39_FOLDED]!
        let mut ben_stream = Vec::new();
        let ben_ml = "日本語のテスト。こんにちは！“Smart quotes” — em-dash\u{00A0}NBSP. Привет мир, заказ обновлён.";
        let st_ben = stage1_normalize_stream(ben_ml.as_bytes(), &mut ben_stream);
        assert_eq!(st_ben.n_tr39, 0, "benign multilingual punctuation/Russian must NOT trigger TR39: {:?}", st_ben);
        assert!(!ben_stream.contains(&TOK_TR39_FOLDED));

        // Mixed-script Cyrillic homoglyph inside ASCII SQLi MUST trigger [TR39_FOLDED]!
        let mut mix_stream = Vec::new();
        let mix_sqli = "' UNI\u{041E}N S\u{0415}LECT 1,2--";
        let st_mix = stage1_normalize_stream(mix_sqli.as_bytes(), &mut mix_stream);
        assert_eq!(st_mix.n_tr39, 2, "mixed-script Cyrillic SQLi must trigger TR39: {:?}", st_mix);
        assert!(mix_stream.contains(&TOK_TR39_FOLDED));

        // Named HTML entities in short payloads trigger canonical decode (recovers 07/08_padding misses)
        assert!(raw_needs_canonical_decode("@&apos;"));
        assert!(raw_needs_canonical_decode("&lt;script&gt;alert(1)&lt;/script&gt;"));
        assert!(!raw_needs_canonical_decode("R&D team’s Q3 summary"));
        assert!(!raw_needs_canonical_decode(&format!(
            "<html><body><p>A &amp; B &lt; C</p>{}</body></html>",
            "x".repeat(600)
        )));

        // Standard W3C XHTML 1.0 Transitional (raw + JSON-wrapped) routes to ML instead of Stage 2a hard-block,
        // while external attacker DTDs and XXE <!ENTITY still hard-block deterministically!
        let w3c_raw = "<!DOCTYPE html PUBLIC \"-//W3C//DTD XHTML 1.0 Transitional//EN\" \"http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd\"><html><body><p>Hi</p></body></html>";
        let w3c_json = "{\"html\":\"<!DOCTYPE html PUBLIC \\\"-//W3C//DTD XHTML 1.0 Transitional//EN\\\" \\\"http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd\\\"><html><body><p>Hi</p></body></html>\"}";
        let evil_dtd = "<!DOCTYPE html PUBLIC \"-//W3C//DTD XHTML 1.0 Transitional//EN\" \"http://evil.example/xxe.dtd\"><html></html>";
        let xxe_ent = "<!DOCTYPE foo [<!ENTITY xxe SYSTEM \"file:///etc/passwd\">]><foo>&xxe;</foo>";
        assert!(crate::pipeline::scan_raw_body_gadgets_v13(w3c_raw, false).is_none());
        assert!(crate::pipeline::scan_raw_body_gadgets_v13(w3c_json, false).is_none());
        assert!(crate::pipeline::scan_raw_body_gadgets_v13(evil_dtd, false).is_some());
        assert!(crate::pipeline::scan_raw_body_gadgets_v13(xxe_ent, false).is_some());
    }
}
