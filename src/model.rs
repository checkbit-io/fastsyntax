//! Pure-Rust FastSyntax v13.3 SafeTensors HTTP Syntax Guard (`fastsyntax::model`).
//!
//! Executes Stages 0 through 3 lock-free with zero external ML runtime:
//! - **Stage 0:** Strict RFC envelope checks + deterministic header/cookie hygiene.
//! - **Stage 1:** Structured leaf extraction (JSON, GraphQL, query, form, XML, multipart) +
//!   targeted Unicode TR39/BiDi canonicalization with unforgeable out-of-band tags.
//! - **Stage 2:** Full-body O(N) Aho-Corasick DFA, AST micro-lexers, and linear-time OWASP CRS v4 sensors.
//! - **Stage 3:** Fast Gate bypass for clean traffic; ambiguous leaves run through the 121.82 KB
//!   SafeTensors 1,024-BPE + 4-block Symmetric DS-GLU-TCN + Bounded FiLM Dual-Scale MIL encoder
//!   (up to 8,192 tokens) + 200-tree strictly domain-monotonic Platt-calibrated GBDT.

use std::sync::Arc;

use crate::features::MAX_BODY_SCAN_BYTES;
use crate::v13::V13Model;

/// Bundled `FastSyntax v13.3` in standard Hugging Face SafeTensors format
/// (`fastsyntax-v13.3.safetensors`, `124,746` bytes = `121.82 KB`, `70` native tensors).
pub const BUNDLED_V13_SAFETENSORS: &[u8] =
    include_bytes!("../models/fastsyntax-v13.3.safetensors");

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum SyntaxAction {
    /// Request passed cleanly below `watch_threshold`.
    Allow,
    /// Borderline score (`watch_threshold <= score < block_threshold`) or watch-only route: log without blocking.
    Watch,
    /// High-confidence syntax attack (`score >= block_threshold` or deterministic Stage 0/2a hit): block with HTTP 403.
    Block403,
}

#[derive(Clone, Copy, Debug, Default)]
pub struct RequestContext {
    /// When `true`, route runs in non-blocking watch mode (never emits `SyntaxAction::Block403`).
    pub watch_only: bool,
}

#[derive(Clone, Debug)]
pub struct SyntaxVerdict {
    pub action: SyntaxAction,
    pub pregate_triggered: bool,
    pub deterministic: bool,
    pub raw_attack_prob: f32,
    pub max_benign_genre_prob: f32,
    pub calibrated_score: f32,
    pub top_family: &'static str,
}

/// Loaded FastSyntax v13.3 weights ready for lock-free multi-threaded inference.
#[derive(Clone, Debug)]
pub struct FastSyntaxWeights {
    pub model: V13Model,
}

impl FastSyntaxWeights {
    /// Load FastSyntax v13.3 directly from standard SafeTensors bytes (`fastsyntax-v13.3.safetensors`).
    pub fn from_safetensors_bytes(bytes: &[u8]) -> Result<Self, &'static str> {
        let model = V13Model::from_safetensors_bytes(bytes)?;
        Ok(Self { model })
    }

    /// Load bundled `fastsyntax-v13.3.safetensors` (`124,746 B`).
    pub fn bundled() -> Self {
        Self::from_safetensors_bytes(BUNDLED_V13_SAFETENSORS)
            .expect("bundled fastsyntax-v13.3.safetensors must be valid")
    }

    /// Load a `.safetensors` model file from disk.
    pub fn from_file(path: &str) -> Result<Self, String> {
        let bytes = std::fs::read(path)
            .map_err(|e| format!("failed to read SafeTensors model '{}': {}", path, e))?;
        Self::from_safetensors_bytes(&bytes)
            .map_err(|e| format!("invalid SafeTensors model '{}': {}", path, e))
    }

    pub fn block_threshold(&self) -> f32 {
        self.model.block_threshold
    }

    pub fn watch_threshold(&self) -> f32 {
        self.model.watch_threshold
    }

    pub fn platt_a(&self) -> f32 {
        self.model.platt_a
    }

    pub fn platt_b(&self) -> f32 {
        self.model.platt_b
    }
}

/// Lock-free, thread-safe FastSyntax v13.3 HTTP request evaluator.
#[derive(Clone, Debug)]
pub struct FastSyntaxGuard {
    pub weights: Arc<FastSyntaxWeights>,
}

impl FastSyntaxGuard {
    pub fn new(weights: FastSyntaxWeights) -> Self {
        Self::from_arc(Arc::new(weights))
    }

    pub fn from_arc(weights: Arc<FastSyntaxWeights>) -> Self {
        crate::crs_regex::warmup();
        Self { weights }
    }

    /// Load the compiled-in `fastsyntax-v13.3.safetensors` (`124,746 B`) bundle.
    pub fn bundled() -> Self {
        Self::new(FastSyntaxWeights::bundled())
    }

    /// Load from raw SafeTensors bytes.
    pub fn from_safetensors_bytes(bytes: &[u8]) -> Result<Self, &'static str> {
        Ok(Self::new(FastSyntaxWeights::from_safetensors_bytes(bytes)?))
    }

    /// Load from a `.safetensors` file on disk.
    pub fn from_file(path: &str) -> Result<Self, String> {
        Ok(Self::new(FastSyntaxWeights::from_file(path)?))
    }

    pub fn weights_arc(&self) -> Arc<FastSyntaxWeights> {
        Arc::clone(&self.weights)
    }

    /// Evaluate a single HTTP request statelessly (lock-free, safe to call across worker threads).
    pub fn evaluate(
        &self,
        method: &str,
        path_and_query: &str,
        headers: &str,
        body: &str,
    ) -> SyntaxVerdict {
        Self::evaluate_stateless(
            &self.weights,
            method,
            path_and_query,
            headers,
            body,
            RequestContext::default(),
        )
    }

    /// Evaluate a single HTTP request statelessly with explicit `RequestContext` (e.g., `watch_only`).
    pub fn evaluate_with_context(
        &self,
        method: &str,
        path_and_query: &str,
        headers: &str,
        body: &str,
        ctx: RequestContext,
    ) -> SyntaxVerdict {
        Self::evaluate_stateless(&self.weights, method, path_and_query, headers, body, ctx)
    }

    /// Core lock-free Stages 0-3 pipeline.
    pub fn evaluate_stateless(
        weights: &FastSyntaxWeights,
        method: &str,
        path_and_query: &str,
        headers: &str,
        body: &str,
        ctx: RequestContext,
    ) -> SyntaxVerdict {
        let is_watch_surface = ctx.watch_only;

        // Stage 0: Strict RFC Envelope Checks (WAFFLED charsets, RFC 2109 cookies, overlong UTF-8, NUL)
        if let Some(hit) = crate::pipeline::check_rfc_envelope(path_and_query, headers, body) {
            return SyntaxVerdict {
                action: if is_watch_surface {
                    SyntaxAction::Watch
                } else {
                    SyntaxAction::Block403
                },
                pregate_triggered: true,
                deterministic: true,
                raw_attack_prob: 0.99,
                max_benign_genre_prob: 0.0,
                calibrated_score: (hit.confidence as f32) / 100.0,
                top_family: hit.family,
            };
        }

        // Stage 0b: High-Precision Deterministic Header & Cookie Scanner
        if let Some(hit) = crate::pipeline::scan_headers_and_cookies_v12(headers, is_watch_surface) {
            return SyntaxVerdict {
                action: if is_watch_surface {
                    SyntaxAction::Watch
                } else {
                    SyntaxAction::Block403
                },
                pregate_triggered: true,
                deterministic: true,
                raw_attack_prob: 0.98,
                max_benign_genre_prob: 0.0,
                calibrated_score: (hit.confidence as f32) / 100.0,
                top_family: hit.family,
            };
        }

        // Strict Content-Type-gated binary payload check (128 KiB scan cap)
        let effective_body = if crate::pipeline::is_binary_payload(headers, body) {
            ""
        } else {
            let end = floor_boundary_str(body, body.len().min(MAX_BODY_SCAN_BYTES));
            &body[..end]
        };

        // Sub-microsecond Fast Gate for clean alphanumeric traffic
        let pregate_hit =
            crate::features::fast_pregate(method, path_and_query, headers, effective_body);
        if !needs_deep_scan_gate(path_and_query, headers, effective_body, pregate_hit) {
            return SyntaxVerdict {
                action: SyntaxAction::Allow,
                pregate_triggered: false,
                deterministic: false,
                raw_attack_prob: 0.0,
                max_benign_genre_prob: 0.0,
                calibrated_score: 0.0,
                top_family: "clean",
            };
        }

        // Stage 2a: Full-Body O(N) DFA Gadget Sweep (up to 128 KiB)
        if let Some(hit) =
            crate::pipeline::scan_raw_body_gadgets_v13(effective_body, is_watch_surface)
        {
            return SyntaxVerdict {
                action: if is_watch_surface {
                    SyntaxAction::Watch
                } else {
                    SyntaxAction::Block403
                },
                pregate_triggered: true,
                deterministic: true,
                raw_attack_prob: 0.98,
                max_benign_genre_prob: 0.0,
                calibrated_score: (hit.confidence as f32) / 100.0,
                top_family: hit.family,
            };
        }

        // Stage 1: Structured Leaf Extraction (JSON, GraphQL, Form, Multipart, Cookie, Headers)
        let leaves = crate::pipeline::extract_structured_leaves_with_cap(
            path_and_query,
            headers,
            effective_body,
            crate::v13::V13_LEAF_EXTRACT_CAP_BYTES,
        );

        // Stage 2a: Leaf Aho-Corasick Gadget DFA & Restricted Path Scanner
        if let Some(hit) =
            crate::pipeline::scan_leaves_deterministic_v13(&leaves, is_watch_surface)
        {
            return SyntaxVerdict {
                action: if is_watch_surface {
                    SyntaxAction::Watch
                } else {
                    SyntaxAction::Block403
                },
                pregate_triggered: true,
                deterministic: true,
                raw_attack_prob: 0.98,
                max_benign_genre_prob: 0.0,
                calibrated_score: (hit.confidence as f32) / 100.0,
                top_family: hit.family,
            };
        }

        // Stage 2b + Stage 3: All-Leaf Sensors + 8,192-Token Symmetric DS-GLU-TCN + Bounded FiLM MIL + Monotonic GBDT
        let (selected, _leaf_asts, all_sensors) = crate::v13::prepare_v13_inputs(&leaves);
        let any_decoded_leaf_suspicious = pregate_hit
            || all_sensors.ast_hit_leaves > 0
            || all_sensors.stage2b_det_hit
            || all_sensors.any_crs_or_fp_hit
            || leaves.iter().any(|lf| {
                if lf.channel == "graphql_query" {
                    return false;
                }
                if crate::features::has_trigger_bytes(&lf.decoded)
                    || crate::crs_dfa::scan_crs_content_mask(&lf.decoded) != 0
                    || lf.raw.bytes().any(|b| b >= 0x80)
                {
                    return true;
                }
                if lf.channel == "path" {
                    let pl = lf.decoded.to_ascii_lowercase();
                    return pl.contains("..")
                        || pl.contains("/.")
                        || pl.contains("//")
                        || pl.contains(".bak")
                        || pl.contains(".sql")
                        || pl.contains(".ini")
                        || pl.contains(".conf")
                        || pl.contains(".log")
                        || pl.contains(".yml")
                        || pl.contains(".env")
                        || pl.contains("actuator")
                        || pl.contains("server-status")
                        || pl.contains("elmah")
                        || crate::crs_dfa::scan_crs_restricted_path(&pl);
                }
                let b = lf.decoded.as_bytes();
                let is_safe_public_url = (lf.decoded.starts_with("https://")
                    || lf.decoded.starts_with("http://"))
                    && !lf.decoded.contains("..")
                    && b.iter().all(|&c| {
                        c.is_ascii_alphanumeric() || matches!(c, b':' | b'/' | b'.' | b'-' | b'_')
                    });
                if is_safe_public_url {
                    return false;
                }
                let has_active_or_space = b.iter().take(512).any(|&c| {
                    matches!(
                        c,
                        b' ' | b'\t' | b'\n' | b'\r' | b'+' | b'/' | b'\\' | b':' | b'=' | b'(' | b')'
                            | b'[' | b']' | b'{' | b'}' | b'"' | b'\'' | b'~' | b'!' | b'*' | b'?'
                            | b'@' | b'#' | b'$' | b';' | b'|' | b'`' | b'<' | b'>'
                    )
                });
                lf.channel != "path" && has_active_or_space
            });

        if !any_decoded_leaf_suspicious {
            return SyntaxVerdict {
                action: SyntaxAction::Allow,
                pregate_triggered: false,
                deterministic: false,
                raw_attack_prob: 0.0,
                max_benign_genre_prob: 0.0,
                calibrated_score: 0.0,
                top_family: "clean",
            };
        }

        let v13 = &weights.model;
        let (calibrated, v13_fam_idx, raw_atk_p, max_ben_p, _meta_x) =
            v13.evaluate_request(&selected, &all_sensors);
        let mapped_fam = crate::gbdt::family_name(v13_fam_idx);
        let action = if is_watch_surface {
            if calibrated >= v13.watch_threshold {
                SyntaxAction::Watch
            } else {
                SyntaxAction::Allow
            }
        } else if calibrated >= v13.block_threshold {
            SyntaxAction::Block403
        } else if calibrated >= v13.watch_threshold {
            SyntaxAction::Watch
        } else {
            SyntaxAction::Allow
        };

        SyntaxVerdict {
            action,
            pregate_triggered: true,
            deterministic: false,
            raw_attack_prob: raw_atk_p,
            max_benign_genre_prob: max_ben_p,
            calibrated_score: calibrated,
            top_family: if action == SyntaxAction::Allow {
                "benign_prose"
            } else {
                mapped_fam
            },
        }
    }
}

/// Canonical Stage 0 -> Stage 1 deep-scan gate.
pub fn needs_deep_scan_gate(
    path_and_query: &str,
    headers: &str,
    effective_body: &str,
    pregate_hit: bool,
) -> bool {
    if pregate_hit {
        return true;
    }
    let pq_b = path_and_query.as_bytes();
    if memchr::memchr3(b'"', b'(', b'*', pq_b).is_some()
        || memchr::memchr3(b'[', b'~', b'!', pq_b).is_some()
        || memchr::memchr3(b' ', b'+', b':', pq_b).is_some()
    {
        return true;
    }
    let pq_low = path_and_query.to_ascii_lowercase();
    let hdr_low = headers.to_ascii_lowercase();
    pq_low.contains("/graphql")
        || pq_low.contains("//")
        || pq_low.contains("..")
        || pq_low.contains("/.")
        || pq_low.contains('%')
        || pq_low.contains('{')
        || pq_low.contains('\n')
        || pq_low.contains('\r')
        || pq_low.contains("url=")
        || pq_low.contains("next=")
        || pq_low.contains("redirect")
        || pq_low.contains("return")
        || pq_low.contains("goto=")
        || pq_low.contains("dest=")
        || pq_low.contains("host=")
        || pq_low.contains("file=")
        || pq_low.contains("path=")
        || pq_low.contains("cmd=")
        || pq_low.contains("exec=")
        || pq_low.contains("ip=")
        || pq_low.contains("target=")
        || pq_low.ends_with('~')
        || pq_low.contains("wp-config")
        || pq_low.contains("phpinfo")
        || pq_low.contains("cgi-bin")
        || pq_low.contains(".bak")
        || pq_low.contains(".old")
        || pq_low.contains(".orig")
        || pq_low.contains(".swp")
        || pq_low.contains(".sql")
        || pq_low.contains(".ini")
        || pq_low.contains(".conf")
        || pq_low.contains(".cfg")
        || pq_low.contains(".log")
        || pq_low.contains(".pem")
        || pq_low.contains(".key")
        || pq_low.contains(".yml")
        || pq_low.contains("composer.")
        || pq_low.contains("server-status")
        || pq_low.contains("server-info")
        || pq_low.contains("elmah.axd")
        || pq_low.contains("trace.axd")
        || pq_low.contains("dockerfile")
        || (headers.len() > 24 && hdr_low.contains("multipart/"))
        || (headers.len() > 8 && hdr_low.contains("cookie:"))
        || (!effective_body.is_empty() && {
            let bb = effective_body.as_bytes();
            memchr::memchr3(b'=', b'\\', b'$', bb).is_some()
                || memchr::memchr3(b'(', b'/', b'&', bb).is_some()
                || memchr::memchr3(b'!', b'*', b'%', bb).is_some()
                || memchr::memchr3(b' ', b'+', b'\n', bb).is_some()
                || effective_body.contains("java.")
                || effective_body.contains("__schema")
                || effective_body.contains("__type")
        })
}

#[inline]
fn floor_boundary_str(s: &str, mut idx: usize) -> usize {
    if idx >= s.len() {
        return s.len();
    }
    while idx > 0 && !s.is_char_boundary(idx) {
        idx -= 1;
    }
    idx
}
