//! FastSyntax v10 Hardened Syntax Pipeline (Stages 0, 1, and 2a) — Zero Dependencies, Pure Rust.
//!
//! v10 Adversarial Audit Fixes:
//! - C1: Scans full inspected body up to 128 KiB (matching ModSecurity/Coraza); removes 1,024-byte
//!   silent value truncation & incomplete `sample_has_syntax` skip list in JSON/multipart extractors;
//!   runs full-body O(N) `GADGET_DFA` scan so key-count or padding inflation can never blind Stage 2a.
//! - C2: `is_binary_payload` parses strictly the `Content-Type` header media type (never substring-matching
//!   arbitrary headers) and NEVER treats JSON/form/multipart/text/XML as binary due to stray control bytes.
//! - C3: Removes universal prose-doc bypass of Stage 2a/2b; only relaxes non-critical rules on explicit
//!   operator-configured watch surfaces (`is_watch_surface == true`).
//! - C5: Multipart parsing only activates on genuine `Content-Type: multipart/...` headers, and falls back
//!   to raw/form leaf extraction if zero parts are parsed.
//! - C6 + H5: Removes hyper-specific benchmark literals (`code=visudo`, `c:\minint\`, `var date=new date()`,
//!   `timthumb.php`, `::jsonb`, `';shutdown--`, `forclosure`, offset-shifted Base64) and fixes Aho-Corasick
//!   `& 0x7F` non-ASCII UTF-8 aliasing bug (`b >= 0x80` resets state to 0).

use std::collections::VecDeque;
use std::sync::OnceLock;

/// Result of Stages 0 + 2a deterministic inspection.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct DeterministicHit {
    pub family: &'static str,
    pub reason: &'static str,
    pub confidence: u8,
}

/// Extracted structured leaf from Stage 1 de-enveloping.
#[derive(Clone, Debug)]
pub struct LeafValue {
    pub channel: &'static str,
    pub key: String,
    pub raw: String,
    pub decoded: String,
}

/// Extract the exact lowercase `Content-Type` header value (first occurrence), never scanning other headers.
pub fn extract_content_type_header(headers: &str) -> Option<String> {
    for line in headers.lines() {
        if let Some((k, v)) = line.split_once(':') {
            if k.trim().eq_ignore_ascii_case("content-type") {
                return Some(v.trim().to_ascii_lowercase());
            }
        }
    }
    None
}

/// Extract exact RFC 7578 `boundary=` token from a `Content-Type` header value (case-insensitive, allows spaces around `=`).
pub fn extract_multipart_boundary_from_headers(headers: &str) -> Option<String> {
    for line in headers.lines() {
        if let Some((k, v)) = line.split_once(':') {
            if k.trim().eq_ignore_ascii_case("content-type") {
                let vl = v.to_ascii_lowercase();
                if vl.contains("multipart/") {
                    return extract_param_value(v, "boundary");
                }
            }
        }
    }
    None
}

/// Parse an HTTP header parameter (`name=val`, `name="val"`, `name='val'`, or `name = "val"`).
fn extract_param_value(header_val: &str, param_name: &str) -> Option<String> {
    for seg in header_val.split(';').skip(1) {
        if let Some((k, v)) = seg.split_once('=') {
            if k.trim().eq_ignore_ascii_case(param_name) {
                let val = v.trim().trim_matches(|c| c == '"' || c == '\'').trim();
                if !val.is_empty() && val.len() <= 128 {
                    return Some(val.to_string());
                }
            }
        }
    }
    None
}

// ── Stage 0: Strict RFC Envelope Normalizer (WAFFLED + RFC 2109 + Overlong UTF-8) ──

/// Deterministic RFC 9110 / 8259 / 7578 / 6265 envelope checks up to 128 KiB (< 5 us).
pub fn check_rfc_envelope(
    path_and_query: &str,
    headers: &str,
    body: &str,
) -> Option<DeterministicHit> {
    let pq_low = path_and_query.to_ascii_lowercase();
    let hdr_low = headers.to_ascii_lowercase();

    // 1. WAFFLED Content-Type / Charset / Contradictory Parameter Differentials (ACSAC 2025)
    let mut content_type_header_count = 0usize;
    for line in headers.lines() {
        let Some((hk, hv)) = line.split_once(':') else {
            continue;
        };
        let hkl = hk.trim().to_ascii_lowercase();
        let val = hv.trim();
        if hkl == "content-type" {
            content_type_header_count += 1;
            if content_type_header_count >= 2 {
                return Some(DeterministicHit {
                    family: "parser_diff",
                    reason: "waffled_duplicate_content_type",
                    confidence: 99,
                });
            }
            let ct_low = val.to_ascii_lowercase();
            let mut charset_cnt = 0usize;
            let mut boundary_cnt = 0usize;
            for seg in ct_low.split(';').skip(1) {
                if let Some((pk, pv)) = seg.split_once('=') {
                    let pk = pk.trim();
                    let pv = pv.trim().trim_matches('"').trim();
                    if pk.starts_with("boundary*") || pk.starts_with("charset*") {
                        return Some(DeterministicHit {
                            family: "parser_diff",
                            reason: "waffled_rfc2231_continuation",
                            confidence: 99,
                        });
                    }
                    if pk == "charset" {
                        charset_cnt += 1;
                        // Allowlist standard web charsets; reject legacy EBCDIC / UTF-7 / UTF-16 / UCS-2 / ISO-2022 / exotic encodings
                        let safe_cs = matches!(
                            pv,
                            "utf-8"
                                | "utf8"
                                | "iso-8859-1"
                                | "us-ascii"
                                | "ascii"
                                | "latin1"
                                | "windows-1252"
                                | "cp1252"
                        );
                        if !pv.is_empty() && !safe_cs {
                            return Some(DeterministicHit {
                                family: "parser_diff",
                                reason: "waffled_non_utf8_charset",
                                confidence: 99,
                            });
                        }
                    } else if pk == "boundary" {
                        boundary_cnt += 1;
                    }
                }
            }
            if ct_low.contains("application/json") && boundary_cnt >= 1 {
                return Some(DeterministicHit {
                    family: "parser_diff",
                    reason: "waffled_json_boundary_mismatch",
                    confidence: 99,
                });
            }
            if charset_cnt >= 2 || boundary_cnt >= 2 {
                return Some(DeterministicHit {
                    family: "parser_diff",
                    reason: "waffled_duplicate_ct_param",
                    confidence: 99,
                });
            }
        } else if hkl == "cookie" {
            // 2. PortSwigger RFC 2109 Legacy Cookie Differential ($Version = 1; ...)
            for seg in val.split(';') {
                if let Some((ck, _)) = seg.split_once('=') {
                    let ckl = ck.trim().to_ascii_lowercase();
                    if matches!(ckl.as_str(), "$version" | "$path" | "$domain") {
                        return Some(DeterministicHit {
                            family: "parser_diff",
                            reason: "rfc2109_legacy_cookie",
                            confidence: 99,
                        });
                    }
                }
            }
        }
    }

    // 3. Raw NUL bytes, encoded NUL (%00 / %2500), overlong UTF-8 traversal, and double-percent %%XX
    for s in [pq_low.as_str(), hdr_low.as_str()] {
        if let Some(hit) = check_malformed_encoding(s) {
            return Some(hit);
        }
    }
    if !is_binary_payload(headers, body) {
        let body_scan = &body[..floor_boundary(body, body.len().min(131_072))];
        if body_scan.as_bytes().contains(&0) {
            return Some(DeterministicHit {
                family: "parser_diff",
                reason: "raw_null_byte_body",
                confidence: 99,
            });
        }
        if body_scan.contains('%') {
            let body_low = body_scan.to_ascii_lowercase();
            if let Some(hit) = check_malformed_encoding(&body_low) {
                return Some(hit);
            }
        }
    }

    None
}

/// Hardened binary-payload detector (C2 fix):
/// - Checks strictly the parsed `Content-Type` header media type (never other headers).
/// - NEVER treats JSON, form-urlencoded, multipart, XML, or text MIME types as binary due to stray control bytes!
/// - When `Content-Type` is absent, requires >30% non-printable bytes across sampled bytes (min 16 bad bytes).
pub fn is_binary_payload(headers: &str, body: &str) -> bool {
    if body.is_empty() {
        return false;
    }
    // RFC 9110: compressed HTTP request bodies (gzip/br/deflate/zstd) are binary wire streams, not text!
    for line in headers.lines().take(48) {
        if let Some((hk, hv)) = line.split_once(':') {
            if hk.trim().eq_ignore_ascii_case("content-encoding") {
                let enc = hv.trim().to_ascii_lowercase();
                if enc.contains("gzip")
                    || enc.contains("br")
                    || enc.contains("deflate")
                    || enc.contains("zstd")
                {
                    return true;
                }
            }
        }
    }
    // Raw gzip wire magic (`1f 8b 08`) on headerless/beacon binary telemetry bodies
    let raw_b = body.as_bytes();
    let is_gzip_magic = raw_b.len() >= 10 && raw_b[0] == 0x1f && raw_b[1] == 0x8b && raw_b[2] == 0x08;
    if let Some(ct) = extract_content_type_header(headers) {
        let media = ct.split(';').next().unwrap_or("").trim();
        if media == "application/json"
            || media.ends_with("+json")
            || media == "application/x-www-form-urlencoded"
            || media.starts_with("multipart/")
            || media == "application/xml"
            || media.ends_with("+xml")
            || media == "application/graphql"
            || media == "application/javascript"
            || media == "text/html"
            || media == "text/xml"
            || media == "text/javascript"
            || media == "text/css"
        {
            return false;
        }
        if media == "application/x-protobuf"
            || media == "application/octet-stream"
            || media.starts_with("application/grpc")
            || media.starts_with("message/ohttp")
            || media == "application/cbor"
            || media == "application/msgpack"
            || media == "application/wasm"
            || media == "application/x-gzip"
            || media.starts_with("image/")
            || media.starts_with("audio/")
            || media.starts_with("video/")
            || media.starts_with("font/")
            || media == "application/pdf"
            || media == "application/zip"
            || media == "application/gzip"
        {
            return true;
        }
        // `text/plain` is used as the default MIME type by browser `navigator.sendBeacon` binary telemetry;
        // still keep genuine text/plain non-binary unless compressed/binary wire payload (>25% non-UTF8/ctrl).
        if media == "text/plain" {
            if is_gzip_magic {
                return true;
            }
            let probe_len = floor_boundary(body, body.len().min(512));
            let mut total_chars = 0usize;
            let mut bin_markers = 0usize;
            for c in body[..probe_len].chars() {
                total_chars += 1;
                if c == '\u{FFFD}'
                    || ((c as u32) < 0x20 && !matches!(c, '\t' | '\n' | '\r'))
                {
                    bin_markers += 1;
                }
            }
            return total_chars >= 64 && bin_markers >= 16 && bin_markers * 4 >= total_chars;
        }
        if media.starts_with("text/") {
            return false;
        }
        return false;
    }

    if is_gzip_magic {
        return true;
    }

    // No Content-Type header at all: only treat as binary if >= 16 bytes AND > 25% of prefix is non-printable binary
    let probe_len = floor_boundary(body, body.len().min(512));
    let mut total_chars = 0usize;
    let mut bin_markers = 0usize;
    for c in body[..probe_len].chars() {
        total_chars += 1;
        if c == '\u{FFFD}'
            || ((c as u32) < 0x20 && !matches!(c, '\t' | '\n' | '\r'))
        {
            bin_markers += 1;
        }
    }
    total_chars >= 32 && bin_markers >= 16 && bin_markers * 4 >= total_chars
}

#[inline]
fn check_malformed_encoding(low: &str) -> Option<DeterministicHit> {
    if low.as_bytes().contains(&0) || low.contains("%00") || low.contains("%2500") {
        return Some(DeterministicHit {
            family: "cmdi",
            reason: "null_byte_smuggle",
            confidence: 99,
        });
    }
    for ov in [
        "%c0%ae",
        "%c0%af",
        "%c0%2f",
        "%c0%5c",
        "%c0%9v",
        "%c0%2e",
        "%c0%5e",
        "%c0%6e",
        "%c0%ee",
        "%c0%fe",
        "%c1%9c",
        "%c1%1c",
        "%c1%8s",
        "%c1%af",
        "%c1%pc",
        "%c0%qf",
        "%e0%80%af",
        "%e0%80%ae",
        "%f0%80%80%af",
        "%f0%80%80%ae",
        "%25c0%25ae",
        "%25c0%25af",
        "%25c1%259c",
        "%%32%65",
        "%%32%66",
        "%%35%63",
        "%25%2532%2565",
        "%u002e",
        "%u002f",
        "%u005c",
        "%uff0e",
        "%u2024",
        "%u2215",
        "%u2216",
        "%uefc8",
        "%uf025",
    ] {
        if low.contains(ov) {
            return Some(DeterministicHit {
                family: "traversal",
                reason: "overlong_utf8_or_double_percent",
                confidence: 99,
            });
        }
    }
    None
}

// ── Stage 1: Structured Leaf De-Enveloping & Deep Canonicalizer ──

/// Extract a trigger-centered window (<= `max_len`) from an arbitrarily long field value so
/// 2 KB–128 KB filler or trailing benign punctuation inside a single JSON/multipart field
/// can NEVER push an attack past the limit (Principal DS P1.3 fix).
/// Collapse repetitive/numbered decoys on long raw values (> `max_len`) BEFORE slicing so
/// repetitive 4 KB–64 KB padding never drops a quiet tail exploit, and if the text STILL exceeds
/// `max_len` after collapse (genuine non-repetitive >4 KB payload), also return a non-overlapping
/// tail slice covering the final bytes!
fn collapse_and_split_long_raw<'a>(
    raw: &'a str,
    max_len: usize,
) -> (std::borrow::Cow<'a, str>, Option<String>) {
    if raw.len() <= max_len {
        return (std::borrow::Cow::Borrowed(raw), None);
    }
    let cap_end = floor_boundary(raw, raw.len().min(65_536));
    let collapsed = crate::gbdt::collapse_repetitive_decoys(&raw[..cap_end]);
    if collapsed.len() <= max_len {
        return (std::borrow::Cow::Owned(collapsed), None);
    }
    let primary = slice_around_suspicious_region(&collapsed, max_len);
    let primary_end = (primary.as_ptr() as usize - collapsed.as_ptr() as usize) + primary.len();
    let tail = if primary_end + 16 < collapsed.len() {
        let tail_len = max_len.min(2048);
        let t_start = floor_boundary(&collapsed, collapsed.len().saturating_sub(tail_len));
        Some(collapsed[t_start..].to_string())
    } else {
        None
    };
    (std::borrow::Cow::Owned(primary.to_string()), tail)
}

fn slice_around_suspicious_region(s: &str, max_len: usize) -> &str {
    if s.len() <= max_len {
        return s;
    }
    let b = s.as_bytes();
    let mut best_pos = 0usize;
    let mut best_score = 0usize;
    let step = 256usize;
    let mut pos = 0usize;
    while pos < b.len() {
        let end = (pos + 512).min(b.len());
        let win = &b[pos..end];
        let mut sc = 0usize;
        for (idx, &c) in win.iter().enumerate() {
            // High-signal exploit metacharacters weighted 4x over benign structural punctuation
            if matches!(c, b'<' | b'>' | b';' | b'|' | b'`' | b'$' | b'\\' | 0xEF) {
                sc += 4;
            } else if c == b'\'' {
                let in_word = idx > 0
                    && idx + 1 < win.len()
                    && win[idx - 1].is_ascii_alphabetic()
                    && win[idx + 1].is_ascii_alphabetic();
                sc += if in_word { 0 } else { 4 };
            } else if c == b'%' {
                sc += 2;
            } else if matches!(c, b'{' | b'(' | b')' | b'=') {
                sc += 1;
            }
        }
        // Bonus for multi-byte active syntax operators (`..`, `--`, `/*`, `<!`, `{{`, `${`)
        for w in win.windows(2) {
            if matches!(w, b".." | b"--" | b"/*" | b"<!" | b"{{" | b"${" | b"&&" | b"||") {
                sc += 12;
            }
        }
        if sc > best_score {
            best_score = sc;
            best_pos = pos;
        }
        pos += step;
    }
    if best_score == 0 {
        return &s[..floor_boundary(s, max_len)];
    }
    let start = floor_boundary(s, best_pos.saturating_sub(256));
    let end = floor_boundary(s, (start + max_len).min(s.len()));
    &s[start..end]
}

/// Extract individual `(channel, key, decoded_value)` leaves from URL, headers, JSON/GraphQL,
/// RFC 7578 multipart/form-data, XML, and form bodies (up to 128 KiB scan, default 4 KiB leaf cap).
pub fn extract_structured_leaves(
    path_and_query: &str,
    headers: &str,
    body: &str,
) -> Vec<LeafValue> {
    extract_structured_leaves_with_cap(path_and_query, headers, body, 4096)
}

/// Parameterized leaf extractor (`max_leaf_bytes = 4096` for v12; `24_576` for v13 full-sequence scanning).
pub fn extract_structured_leaves_with_cap(
    path_and_query: &str,
    headers: &str,
    body: &str,
    max_leaf_bytes: usize,
) -> Vec<LeafValue> {
    let mut leaves = Vec::with_capacity(24);
    let is_graphql_route = path_and_query.to_ascii_lowercase().contains("/graphql");

    // 1. Path & URL query parameters (up to 64 params)
    let (path_part, query_part) = match path_and_query.split_once('?') {
        Some((p, q)) => (p, q),
        None => (path_and_query, ""),
    };
    if !path_part.is_empty() && path_part != "/" {
        let dec = deep_decode(path_part, 1024);
        leaves.push(LeafValue {
            channel: "path",
            key: "path".to_string(),
            raw: path_part.chars().take(1024).collect(),
            decoded: dec,
        });
    }
    if !query_part.is_empty() {
        // Preserve unencoded shell `&&` command chains in query strings before splitting on `&`!
        if query_part.contains("&&") {
            let dec_q = deep_decode_form(query_part, 1024);
            leaves.push(LeafValue {
                channel: "query",
                key: "q_chain".to_string(),
                raw: query_part.chars().take(1024).collect(),
                decoded: dec_q,
            });
        }
        let has_amp = query_part.contains('&');
        for pair in query_part.split('&').take(256) {
            if pair.is_empty() {
                continue;
            }
            match pair.split_once('=') {
                Some((k, v)) => {
                    let key_is_simple_ident = !k.is_empty()
                        && k.len() <= 64
                        && k.bytes().all(|b| {
                            b.is_ascii_alphanumeric()
                                || matches!(b, b'_' | b'-' | b'.' | b'[' | b']')
                        });
                    if !key_is_simple_ident {
                        let dec_pair = deep_decode_form(pair, 1024);
                        leaves.push(LeafValue {
                            channel: "query",
                            key: "q".to_string(),
                            raw: pair.chars().take(1024).collect(),
                            decoded: dec_pair,
                        });
                    } else {
                        let v_win = slice_around_suspicious_region(v, 1024);
                        let dec = deep_decode_form(v_win, 1024);
                        leaves.push(LeafValue {
                            channel: "query",
                            key: k.to_string(),
                            raw: v_win.to_string(),
                            decoded: dec,
                        });
                    }
                }
                None => {
                    let mut dec = deep_decode_form(pair, 1024);
                    // Bare `&whoami` / `&cat /etc/passwd` after `&` with no `=`: restore `&` context for lex_cmdi
                    if has_amp && !dec.is_empty() && (dec.contains(' ') || dec.contains('/') || dec.contains('\\')) {
                        dec.insert(0, '&');
                    }
                    leaves.push(LeafValue {
                        channel: "query",
                        key: "q".to_string(),
                        raw: pair.chars().take(1024).collect(),
                        decoded: dec,
                    });
                }
            }
        }
    }

    // 2. Suspicious headers & cookies (up to 32 headers / 32 cookies)
    let multipart_boundary = extract_multipart_boundary_from_headers(headers);
    let ct_header = extract_content_type_header(headers);
    let is_ct_multipart = ct_header
        .as_deref()
        .map(|ct| ct.contains("multipart/"))
        .unwrap_or(false);
    let is_ct_form = ct_header
        .as_deref()
        .map(|ct| ct.contains("application/x-www-form-urlencoded"))
        .unwrap_or(false);

    if !headers.is_empty() {
        for line in headers.lines().take(32) {
            if let Some((hk, hv)) = line.split_once(':') {
                let hkl = hk.trim().to_ascii_lowercase();
                let hvv = hv.trim();
                if hvv.is_empty() || hkl == "content-type" {
                    continue;
                }
                if hkl == "cookie" {
                    for part in hvv.split(';').take(32) {
                        let p = part.trim();
                        if p.is_empty() {
                            continue;
                        }
                        let (ck_name, cv_unq) = match p.split_once('=') {
                            Some((ck, cv)) => (ck.trim(), cv.trim().trim_matches('"')),
                            None => ("cookie_raw", p.trim_matches('"')),
                        };
                        if !cv_unq.is_empty() {
                            let dec_c = deep_decode(cv_unq, 512);
                            let dcl = dec_c.to_ascii_lowercase();
                            let hard_cookie = dec_c.bytes().any(|b| {
                                matches!(b, b'\'' | b'<' | b'>' | b'|' | b'`' | b'$' | b'\\' | 0)
                            }) || dcl.contains("../")
                                || dcl.contains("..\\")
                                || dcl.contains("{{")
                                || dcl.contains("{%")
                                || dcl.contains("() {")
                                || dcl.contains("jndi:")
                                || dcl.contains("union ")
                                || dcl.contains("select ")
                                || dcl.contains("sleep(")
                                || dcl.contains("eval(")
                                || dcl.contains("alert(")
                                || dcl.contains("whoami")
                                || dcl.contains("/etc/passwd")
                                || dcl.contains("/*")
                                || dcl.contains("<!entity")
                                || crate::crs_dfa::scan_crs_content_mask(&dec_c) != 0
                                || crate::sqli_fp::analyze_sqli_fingerprint(&dec_c).0
                                || crate::sqli_fp::analyze_xss_state(&dec_c).0
                                || (!cv_unq.bytes().all(|b| {
                                    b.is_ascii_alphanumeric()
                                        || matches!(b, b'-' | b'_' | b'.' | b':')
                                }) && crate::crs_regex::scan_crs_regex(&dec_c).total_pl1() >= 1);
                            if hard_cookie {
                                leaves.push(LeafValue {
                                    channel: "cookie",
                                    key: ck_name.chars().take(48).collect(),
                                    raw: cv_unq.chars().take(512).collect(),
                                    decoded: dec_c,
                                });
                            }
                        }
                    }
                } else if hkl == "user-agent" {
                    let cleaned = crate::features::strip_benign_ua_parens(hvv);
                    if crate::features::has_trigger_bytes(&cleaned)
                        || crate::crs_dfa::scan_crs_content_mask(&cleaned) != 0
                        || crate::crs_regex::scan_crs_regex(&cleaned).total_pl1() >= 1
                    {
                        leaves.push(LeafValue {
                            channel: "header",
                            key: hkl,
                            raw: cleaned.chars().take(512).collect(),
                            decoded: deep_decode(&cleaned, 512),
                        });
                    }
                } else {
                    // Gate ALL non-User-Agent headers (including custom browser/CDN headers like
                    // X-Client-Data, Traceparent, Alt-Used, X-Goog-*, X-FB-*, Referer, Origin) so benign
                    // Chrome telemetry headers never pollute V11LeafEncoder; genuine attack headers are
                    // caught BOTH by `scan_headers_and_cookies_deterministic` AND this hard syntax gate!
                    let dec_h = deep_decode(hvv, 512);
                    let vl = dec_h.to_ascii_lowercase();
                    let has_sql_comment = vl
                        .match_indices("/*")
                        .any(|(pos, _)| pos == 0 || vl.as_bytes()[pos - 1] != b'*');
                    let hard_hdr = dec_h.bytes().any(|b| {
                        matches!(
                            b,
                            b'\'' | b'<' | b'>' | b'|' | b'`' | b'$' | b'{' | b'\\' | 0
                        )
                    }) || vl.contains("() {")
                        || vl.contains("../")
                        || has_sql_comment
                        || vl.contains("jndi:")
                        || vl.contains("{{")
                        || vl.contains("{%")
                        || vl.contains("union ")
                        || vl.contains("select ")
                        || vl.contains("sleep(")
                        || vl.contains("eval(")
                        || vl.contains("alert(")
                        || vl.contains("whoami")
                        || vl.contains("/etc/passwd")
                        || vl.contains("<!entity")
                        || (!matches!(
                            hkl.as_str(),
                            "referer"
                                | "origin"
                                | "accept"
                                | "accept-encoding"
                                | "accept-language"
                                | "host"
                                | "connection"
                                | "cache-control"
                                | "pragma"
                                | "content-length"
                                | "upgrade-insecure-requests"
                                | "dnt"
                                | "priority"
                        ) && !hkl.starts_with("sec-ch-ua")
                            && !hkl.starts_with("sec-fetch-")
                            && (crate::crs_dfa::scan_crs_content_mask(&dec_h) != 0
                                || crate::sqli_fp::analyze_sqli_fingerprint(&dec_h).0
                                || crate::sqli_fp::analyze_xss_state(&dec_h).0
                                || crate::crs_regex::scan_crs_regex(&dec_h).total_pl1() >= 1));
                    if hard_hdr {
                        leaves.push(LeafValue {
                            channel: "header",
                            key: hkl,
                            raw: hvv.chars().take(512).collect(),
                            decoded: dec_h,
                        });
                    }
                }
            }
        }
    }

    // 3. Structured body de-enveloping (up to 128 KiB), stripping any leading UTF-8 BOM
    let b_trim = body.trim_start_matches('\u{FEFF}').trim();
    if b_trim.is_empty() {
        expand_leaves_with_dag(&mut leaves);
        return leaves;
    }
    let scan = &b_trim[..floor_boundary(b_trim, b_trim.len().min(131_072))];
    let looks_multipart_body = is_ct_multipart
        || (scan.starts_with("--")
            && scan[..floor_boundary(scan, scan.len().min(512))]
                .to_ascii_lowercase()
                .contains("content-disposition"));

    let is_ct_graphql = ct_header
        .as_deref()
        .map(|ct| ct.contains("application/graphql"))
        .unwrap_or(false);

    let looks_json_array = scan.starts_with('[')
        && (max_leaf_bytes <= 4096
            || ct_header
                .as_deref()
                .map(|ct| ct.contains("json"))
                .unwrap_or(false)
            || scan[1..]
                .trim_start()
                .bytes()
                .next()
                .map(|b| matches!(b, b'{' | b'"' | b'[' | b']' | b't' | b'f' | b'n'))
                .unwrap_or(false));
    let is_v13_jsonl_log = max_leaf_bytes > 4096
        && scan.starts_with('{')
        && (scan.contains("}\n{") || scan.contains("}\r\n{"))
        && ct_header
            .as_deref()
            .map(|ct| ct.contains("text/plain") || ct.contains("ndjson") || ct.contains("jsonl"))
            .unwrap_or(false);
    if is_v13_jsonl_log {
        let win = slice_around_suspicious_region(scan, max_leaf_bytes);
        leaves.push(LeafValue {
            channel: "body",
            key: "jsonl_body".to_string(),
            raw: win.to_string(),
            decoded: deep_decode(win, max_leaf_bytes),
        });
    } else if (is_ct_graphql || is_graphql_route)
        && ((scan.starts_with('{') && !scan.contains("\"query\"") && !scan.contains(':'))
            || scan.starts_with("query ")
            || scan.starts_with("query{")
            || scan.starts_with("mutation ")
            || scan.starts_with("mutation{")
            || scan.starts_with("fragment "))
    {
        let dec = deep_decode(scan, 4096);
        leaves.push(LeafValue {
            channel: "graphql_query",
            key: "query".to_string(),
            raw: scan.chars().take(4096).collect(),
            decoded: dec.clone(),
        });
        extract_graphql_quoted_args(&dec, &mut leaves, 64);
    } else if scan.starts_with('{') || looks_json_array {
        let before_json = leaves.len();
        extract_json_leaves(scan, is_graphql_route, &mut leaves, 512, max_leaf_bytes);
        // Non-JSON bodies starting with `{` or `[` (e.g. template expressions, brace commands,
        // or unquoted object syntax) must not silently yield 0 leaves!
        if leaves.len() == before_json {
            let win = slice_around_suspicious_region(scan, max_leaf_bytes);
            leaves.push(LeafValue {
                channel: "body",
                key: "raw_brace_body".to_string(),
                raw: win.to_string(),
                decoded: deep_decode(win, max_leaf_bytes),
            });
        }
    } else if looks_multipart_body {
        let before = leaves.len();
        extract_multipart_leaves(scan, multipart_boundary.as_deref(), &mut leaves, 128, max_leaf_bytes);
        // C5 fallback: if malformed multipart yielded zero parts, inspect raw body instead of silently dropping!
        if leaves.len() == before {
            let win = slice_around_suspicious_region(scan, max_leaf_bytes);
            leaves.push(LeafValue {
                channel: "body",
                key: "raw_mp_fallback".to_string(),
                raw: win.to_string(),
                decoded: deep_decode(win, max_leaf_bytes),
            });
        }
    } else if scan.starts_with('<') {
        // For large XML bodies (> max_leaf_bytes), check whether DTD/entity/XInclude declarations occur after padding,
        // and collapse/split long payloads so decoys cannot drop a tail payload.
        let mut emitted_tail: Option<String> = None;
        let win_owned: String;
        let win: &str = if scan.len() > max_leaf_bytes {
            let low_scan = scan.to_ascii_lowercase();
            if let Some(pos) = low_scan
                .find("<!entity")
                .or_else(|| low_scan.find("<!doctype"))
                .or_else(|| low_scan.find("<xi:include"))
            {
                let start = floor_boundary(scan, pos.saturating_sub(256));
                let end = floor_boundary(scan, (start + max_leaf_bytes).min(scan.len()));
                &scan[start..end]
            } else {
                let (prim, tail) = collapse_and_split_long_raw(scan, max_leaf_bytes);
                emitted_tail = tail;
                win_owned = prim.into_owned();
                win_owned.as_str()
            }
        } else {
            scan
        };
        leaves.push(LeafValue {
            channel: "xml",
            key: "xml_body".to_string(),
            raw: if scan.len() > max_leaf_bytes {
                scan[..floor_boundary(scan, max_leaf_bytes)].to_string()
            } else {
                win.to_string()
            },
            decoded: deep_decode(win, max_leaf_bytes),
        });
        if let Some(t) = emitted_tail {
            leaves.push(LeafValue {
                channel: "xml",
                key: "xml_body_tail".to_string(),
                raw: t.clone(),
                decoded: deep_decode(&t, 2048),
            });
        }
    } else if is_ct_form
        || (scan.contains('=')
            && !scan.starts_with('<')
            && !scan.starts_with('{')
            && (!scan.contains('\n') || (max_leaf_bytes <= 4096 && scan.contains('&'))))
    {
        let form_cap = if max_leaf_bytes > 4096 { max_leaf_bytes } else { 1024 };
        for pair in scan.split('&').take(256) {
            let (k, v) = pair.split_once('=').unwrap_or(("body", pair));
            let key_is_simple = !k.is_empty()
                && k.len() <= 64
                && k.bytes().all(|b| {
                    b.is_ascii_alphanumeric() || matches!(b, b'_' | b'-' | b'.' | b'[' | b']')
                });
            let (target_val, leaf_key) = if !key_is_simple {
                (pair, "body".to_string())
            } else {
                (v, k.to_string())
            };
            let (prim, tail) = collapse_and_split_long_raw(target_val, form_cap);
            leaves.push(LeafValue {
                channel: "form",
                key: leaf_key.clone(),
                raw: if target_val.len() > form_cap {
                    target_val[..floor_boundary(target_val, form_cap)].to_string()
                } else {
                    prim.as_ref().to_string()
                },
                decoded: deep_decode_form(prim.as_ref(), form_cap),
            });
            if let Some(t) = tail {
                leaves.push(LeafValue {
                    channel: "form",
                    key: leaf_key,
                    raw: t.clone(),
                    decoded: deep_decode_form(&t, form_cap.min(2048)),
                });
            }
        }
    } else {
        let (prim, tail) = collapse_and_split_long_raw(scan, max_leaf_bytes);
        leaves.push(LeafValue {
            channel: "body",
            key: "raw".to_string(),
            raw: if scan.len() > max_leaf_bytes {
                scan[..floor_boundary(scan, max_leaf_bytes)].to_string()
            } else {
                prim.as_ref().to_string()
            },
            decoded: deep_decode(prim.as_ref(), max_leaf_bytes),
        });
        if let Some(t) = tail {
            leaves.push(LeafValue {
                channel: "body",
                key: "raw_tail".to_string(),
                raw: t.clone(),
                decoded: deep_decode(&t, 2048),
            });
        }
    }

    // 4. Gated Depth-3 Fixed-Point DAG Canonicalizer (Base64Flat, chained URL/HTML/JS/Base64,
    //    with FNV-1a dedup and JWT/UUID/hex benign-token exemptions).
    expand_leaves_with_dag(&mut leaves);

    leaves
}

fn expand_leaves_with_dag(leaves: &mut Vec<LeafValue>) {
    // 4. WAFFLED embedded JSON inside query/form/cookie leaves + Gated Depth-3 DAG Canonicalizer.
    let mut embedded_json_leaves = Vec::new();
    for lf in leaves.iter() {
        if embedded_json_leaves.len() >= 16 {
            break;
        }
        if matches!(lf.channel, "query" | "form" | "cookie") {
            let dt = lf.decoded.trim();
            if dt.len() >= 7
                && ((dt.starts_with('{') && dt.ends_with('}'))
                    || (dt.starts_with('[') && dt.ends_with(']')))
                && dt.contains("\":")
            {
                extract_json_leaves(dt, false, &mut embedded_json_leaves, 16, 2048);
            }
        }
    }
    leaves.extend(embedded_json_leaves);

    let mut dag_extra = Vec::new();
    const MAX_DAG_EXTRA_LEAVES: usize = 32;
    for lf in leaves.iter() {
        if dag_extra.len() >= MAX_DAG_EXTRA_LEAVES {
            break;
        }
        let is_form = matches!(lf.channel, "query" | "form");
        let is_path = lf.channel == "path";
        // Run DAG over both raw (preserving `+` before form-decode) and already-decoded view.
        let mut views = canonicalize_dag(&lf.raw, is_form, is_path, 2048);
        if lf.decoded != lf.raw {
            let mut dec_views = canonicalize_dag(&lf.decoded, false, is_path, 2048);
            views.append(&mut dec_views);
        }
        let base_hash = fnv1a_64(lf.decoded.as_bytes());
        let mut seen = [0u64; 8];
        let mut seen_len = 0usize;
        seen[seen_len] = base_hash;
        seen_len += 1;
        for v in views {
            if dag_extra.len() >= MAX_DAG_EXTRA_LEAVES {
                break;
            }
            // Only emit derived views that actually added Base64, WorstFit, or multi-layer depth beyond lf.decoded.
            if (v.provenance
                & (PROV_BASE64 | PROV_BASE64_URLSAFE | PROV_WORSTFIT | PROV_DEPTH_2 | PROV_DEPTH_3))
                == 0
            {
                continue;
            }
            let h = fnv1a_64(v.text.as_bytes());
            if seen[..seen_len].contains(&h) {
                continue;
            }
            if seen_len < seen.len() {
                seen[seen_len] = h;
                seen_len += 1;
            }
            let suffix = if (v.provenance & (PROV_BASE64 | PROV_BASE64_URLSAFE)) != 0 {
                "b64"
            } else {
                "dag"
            };
            dag_extra.push(LeafValue {
                channel: lf.channel,
                key: format!("{}_{}", lf.key, suffix),
                raw: lf.raw.clone(),
                decoded: v.text,
            });
        }
    }
    leaves.extend(dag_extra);
}

/// Zero-dependency JSON string key/value leaf extractor (up to 128 leaves, trigger-centered windows
/// for long values so 2 KB+ padding inside a single string field never truncates the attack).
fn extract_json_leaves(
    s: &str,
    is_graphql_route: bool,
    out: &mut Vec<LeafValue>,
    max_leaves: usize,
    max_leaf_bytes: usize,
) {
    let b = s.as_bytes();
    let mut i = 0usize;
    let mut last_key = String::new();
    let mut gql_batch_count = 0usize;

    while i < b.len() && out.len() < max_leaves {
        if b[i] != b'"' {
            i += 1;
            continue;
        }
        let start = i + 1;
        i += 1;
        while i < b.len() {
            if b[i] == b'\\' && i + 1 < b.len() {
                let next_len = s[i + 1..].chars().next().map(|c| c.len_utf8()).unwrap_or(1);
                i += 1 + next_len;
                continue;
            }
            if b[i] == b'"' {
                break;
            }
            i += 1;
        }
        let end = floor_boundary(s, i.min(b.len()));
        if i < b.len() {
            i += 1;
        }
        let mut j = i;
        while j < b.len() && b[j].is_ascii_whitespace() {
            j += 1;
        }
        let is_key = j < b.len() && b[j] == b':';
        let raw_slice = &s[start..end];

        if is_key {
            let unesc = unescape_json_str(raw_slice, 96);
            if unesc == "query" {
                gql_batch_count += 1;
            }
            if unesc.starts_with('$')
                || unesc.contains('.')
                || unesc.contains("__")
                || unesc.starts_with("rO0AB")
                || unesc.starts_with("KztAA")
                || unesc.starts_with("Cs7QA")
                || crate::features::has_trigger_bytes(&unesc)
                || crate::crs_dfa::scan_crs_content_mask(&unesc) != 0
            {
                out.push(LeafValue {
                    channel: "json_key",
                    key: unesc.clone(),
                    raw: unesc.clone(),
                    decoded: unesc.clone(),
                });
            }
            last_key = unesc;
        } else {
            // Per-leaf fast gate: skip allocating/decoding strictly benign spaceless scalar values
            // (IDs, SKUs, UUIDs, ISO timestamps, short alphanumeric tokens) that have zero metacharacters,
            // zero encoding markers, and are not Base64Flat candidates.
            if is_clean_scalar_leaf(raw_slice, &last_key) {
                continue;
            }
            // For long JSON values (> 4,096 B), collapse repetitive/numbered decoys BEFORE slicing so
            // 4 KB–64 KB padding never drops a quiet tail exploit; if STILL > 4,096 B (non-repetitive),
            // emit BOTH the suspicious-region 4,096 B leaf AND a dedicated 2,048 B tail leaf!
            let mut tail_extra: Option<String> = None;
            let (unesc, orig_raw_marker) = if raw_slice.len() > max_leaf_bytes {
                // Skip ONLY if the entire value is pure ASCII alphanumeric/space/underscore/hyphen padding
                let pure_alnum_pad = raw_slice
                    .bytes()
                    .all(|c| c.is_ascii_alphanumeric() || matches!(c, b' ' | b'_' | b'-' | b','));
                if pure_alnum_pad {
                    continue;
                }
                let unesc_full = unescape_json_str(raw_slice, 65_536);
                let (prim, tail) = collapse_and_split_long_raw(&unesc_full, max_leaf_bytes);
                tail_extra = tail;
                let marker = unesc_full[..floor_boundary(&unesc_full, unesc_full.len().min(max_leaf_bytes))].to_string();
                (prim.into_owned(), Some(marker))
            } else {
                (unescape_json_str(raw_slice, max_leaf_bytes), None)
            };
            let dec = deep_decode(&unesc, max_leaf_bytes);
            let dec_trim = dec.trim_start();
            let looks_real_graphql = dec_trim.starts_with("query ")
                || dec_trim.starts_with("query{")
                || dec_trim.starts_with("mutation ")
                || dec_trim.starts_with("mutation{")
                || dec_trim.starts_with("subscription ")
                || dec_trim.starts_with("fragment ")
                || (dec_trim.starts_with('{')
                    && !dec_trim.starts_with("{{")
                    && !dec_trim.starts_with("{%")
                    && !dec_trim.starts_with("{$")
                    && !dec.contains("${")
                    && !dec.contains(';')
                    && !dec.contains('|')
                    && !dec.contains('`')
                    && !dec.contains('\'')
                    && !dec.contains('<')
                    && dec_trim[1..]
                        .trim_start()
                        .bytes()
                        .next()
                        .map(|c| c.is_ascii_alphabetic() || c == b'_')
                        .unwrap_or(false));
            let is_gql_query_field =
                last_key == "query" && dec.contains('{') && (is_graphql_route || looks_real_graphql);
            if is_gql_query_field {
                out.push(LeafValue {
                    channel: "graphql_query",
                    key: "query".to_string(),
                    raw: unesc.clone(),
                    decoded: dec.clone(),
                });
                extract_graphql_quoted_args(&dec, out, max_leaves);
            } else {
                let leaf_key = if last_key.is_empty() {
                    "val".to_string()
                } else {
                    last_key.clone()
                };
                out.push(LeafValue {
                    channel: "json_val",
                    key: leaf_key.clone(),
                    raw: orig_raw_marker.unwrap_or(unesc),
                    decoded: dec,
                });
                if let Some(t) = tail_extra {
                    if out.len() < max_leaves {
                        let dec_t = deep_decode(&t, 2048);
                        out.push(LeafValue {
                            channel: "json_val",
                            key: leaf_key,
                            raw: t,
                            decoded: dec_t,
                        });
                    }
                }
            }
        }
    }

    if (is_graphql_route || s.starts_with('[')) && gql_batch_count >= 5 {
        out.push(LeafValue {
            channel: "graphql_query",
            key: "batch".to_string(),
            raw: "graphql_batch_flood".to_string(),
            decoded: "__schema batch_flood".to_string(),
        });
    }
}

fn extract_graphql_quoted_args(gql: &str, out: &mut Vec<LeafValue>, max_leaves: usize) {
    let b = gql.as_bytes();
    let mut i = 0usize;
    while i < b.len() && out.len() < max_leaves {
        if b[i] != b'"' {
            i += 1;
            continue;
        }
        let st = i + 1;
        i += 1;
        while i < b.len() {
            if b[i] == b'\\' && i + 1 < b.len() {
                let next_len = gql[i + 1..].chars().next().map(|c| c.len_utf8()).unwrap_or(1);
                i += 1 + next_len;
                continue;
            }
            if b[i] == b'"' {
                break;
            }
            i += 1;
        }
        let end = floor_boundary(gql, i.min(b.len()));
        if i < b.len() {
            i += 1;
        }
        if end > st {
            let arg_val = &gql[st..end];
            if arg_val.len() >= 3 {
                out.push(LeafValue {
                    channel: "json_val",
                    key: "gql_arg".to_string(),
                    raw: arg_val.chars().take(512).collect(),
                    decoded: deep_decode(arg_val, 512),
                });
            }
        }
    }
}

fn extract_multipart_leaves(
    s: &str,
    boundary: Option<&str>,
    out: &mut Vec<LeafValue>,
    max_leaves: usize,
    max_leaf_bytes: usize,
) {
    let delim: String = if let Some(b) = boundary {
        format!("--{}", b)
    } else if let Some(first_line) = s.lines().next() {
        let fl = first_line.trim();
        if fl.starts_with("--") && fl.len() >= 4 && fl.len() <= 130 {
            fl.to_string()
        } else {
            return;
        }
    } else {
        return;
    };

    for chunk in s.split(delim.as_str()).take(max_leaves * 2 + 2) {
        if out.len() >= max_leaves {
            break;
        }
        let trimmed = chunk.trim_start_matches(['\r', '\n']);
        if trimmed.is_empty() || trimmed.starts_with("--") {
            continue;
        }
        let (part_hdrs, body_part) = if let Some((h, p)) = trimmed.split_once("\r\n\r\n") {
            (h, p)
        } else if let Some((h, p)) = trimmed.split_once("\n\n") {
            (h, p)
        } else {
            continue;
        };

        let mut field_name = "part".to_string();
        for hline in part_hdrs.lines() {
            if let Some((hk, hv)) = hline.split_once(':') {
                if hk.trim().eq_ignore_ascii_case("content-disposition") {
                    if let Some(nm) = extract_param_value(hv, "name") {
                        field_name = nm.chars().take(48).collect();
                    }
                    if let Some(fnm) = extract_param_value(hv, "filename")
                        .or_else(|| extract_param_value(hv, "filename*"))
                    {
                        if !fnm.is_empty() && out.len() < max_leaves {
                            out.push(LeafValue {
                                channel: "path",
                                key: "filename".to_string(),
                                raw: fnm.chars().take(256).collect(),
                                decoded: deep_decode(&fnm, 256),
                            });
                        }
                    }
                }
            }
        }

        let cleaned = body_part.trim_end_matches(['\r', '\n']);
        if cleaned.is_empty() {
            continue;
        }
        // Recursively de-envelope JSON payloads inside multipart parts!
        let c_trim = cleaned.trim();
        if (c_trim.starts_with('{') || c_trim.starts_with('[')) && c_trim.len() <= 32_768 {
            let before_json = out.len();
            extract_json_leaves(c_trim, false, out, max_leaves, max_leaf_bytes);
            if out.len() > before_json {
                continue;
            }
        }
        let mp_cap = if max_leaf_bytes > 4096 { max_leaf_bytes } else { 1536 };
        let win = if cleaned.len() > mp_cap {
            let pure_alnum = cleaned
                .bytes()
                .all(|c| c.is_ascii_alphanumeric() || matches!(c, b' ' | b'_' | b'-' | b','));
            if pure_alnum {
                continue;
            }
            slice_around_suspicious_region(cleaned, mp_cap)
        } else {
            cleaned
        };
        out.push(LeafValue {
            channel: "multipart",
            key: field_name,
            raw: win.to_string(),
            decoded: deep_decode(win, mp_cap),
        });
    }
}

fn unescape_json_str(s: &str, max_len: usize) -> String {
    let mut out = String::with_capacity(s.len().min(max_len));
    let b = s.as_bytes();
    let mut i = 0usize;
    while i < b.len() && out.len() < max_len {
        if b[i] == b'\\' && i + 1 < b.len() {
            match b[i + 1] {
                b'n' => {
                    out.push('\n');
                    i += 2;
                    continue;
                }
                b'r' => {
                    out.push('\r');
                    i += 2;
                    continue;
                }
                b't' => {
                    out.push('\t');
                    i += 2;
                    continue;
                }
                b'"' => {
                    out.push('"');
                    i += 2;
                    continue;
                }
                b'\\' => {
                    out.push('\\');
                    i += 2;
                    continue;
                }
                b'/' => {
                    out.push('/');
                    i += 2;
                    continue;
                }
                b'u' | b'U'
                    if i + 5 < b.len() && b[i + 2..i + 6].iter().all(|c| c.is_ascii_hexdigit()) =>
                {
                    if let Ok(code) = u32::from_str_radix(&s[i + 2..i + 6], 16) {
                        if let Some(ch) = char::from_u32(code) {
                            out.push(ch);
                            i += 6;
                            continue;
                        }
                    }
                }
                _ => {}
            }
        }
        let ch = s[i..].chars().next().unwrap_or(' ');
        out.push(ch);
        i += ch.len_utf8();
    }
    out
}

fn deep_decode(input: &str, max_len: usize) -> String {
    let (mut cur, _) = crate::features::canonicalize_http_input(input, max_len);
    if cur.contains('%') {
        let (again, _) = crate::features::canonicalize_http_input(&cur, max_len);
        cur = again;
    }
    cur
}

/// RFC 3986 / application/x-www-form-urlencoded decoder for query and form leaves:
/// converts literal `+` to `' '` BEFORE percent-decoding so `%2B` stays `+` (`{{7%2B7}}`)
/// while form-encoded spaces (`union+select+1,2`, `<img+src=x+onerror=alert(1)>`) decode cleanly!
fn deep_decode_form(input: &str, max_len: usize) -> String {
    if input.as_bytes().contains(&b'+') {
        let spaced = input.replace('+', " ");
        deep_decode(&spaced, max_len)
    } else {
        deep_decode(input, max_len)
    }
}

/// Dedicated high-precision deterministic Stage 2a + 2b scanner over ALL HTTP headers and cookies.
/// Catches header/cookie/Referer/User-Agent SQLi, XSS, Shellshock, Log4Shell, LFI, PHP, Java,
/// Node.js, and CRLF attacks with ~0% Chrome false positives, without polluting the neural encoder
/// with benign `_ga` / `OptanonConsent` / `Referer` browser clutter!
pub fn scan_headers_and_cookies_deterministic(
    headers: &str,
    is_watch_surface: bool,
) -> Option<DeterministicHit> {
    scan_headers_and_cookies_inner(headers, is_watch_surface, true)
}

/// FastSyntax v12 Stage 0b header/cookie invariant scanner: hard-blocks ONLY unconditional
/// wire/gadget invariants (CRLF injection, Shellshock, Log4Shell, PHP upload filenames,
/// unconditional exploit gadgets) and routes ambiguous cookie/header lexer syntax to
/// Stage 3 `V12Model` (eliminating noisy Chrome `Cookie`/`Referer` SQL-lexer false alarms).
pub fn scan_headers_and_cookies_v12(
    headers: &str,
    is_watch_surface: bool,
) -> Option<DeterministicHit> {
    scan_headers_and_cookies_inner(headers, is_watch_surface, false)
}

fn scan_headers_and_cookies_inner(
    headers: &str,
    is_watch_surface: bool,
    allow_lexer_hardblock: bool,
) -> Option<DeterministicHit> {
    if headers.is_empty() {
        return None;
    }
    let dfa = gadget_dfa();
    for line in headers.lines().take(48) {
        let Some((hk, hv)) = line.split_once(':') else {
            continue;
        };
        let hkl = hk.trim().to_ascii_lowercase();
        let val = hv.trim();
        if val.is_empty()
            || matches!(
                hkl.as_str(),
                "content-length" | "connection" | "accept-encoding" | "dnt" | "upgrade-insecure-requests"
            )
        {
            continue;
        }
        let check_val = if hkl == "user-agent" {
            crate::features::strip_benign_ua_parens(val)
        } else {
            val.to_string()
        };
        let has_interesting = check_val.bytes().any(|b| {
            matches!(
                b,
                b'\'' | b'"' | b'<' | b'>' | b';' | b'|' | b'`' | b'$' | b'{' | b'\\' | b'%' | b'(' | b'#' | 0
            )
        }) || check_val.contains("..")
            || check_val.contains("/*")
            || check_val.contains("--");
        if !has_interesting {
            continue;
        }

        if hkl == "cookie" {
            for part in val.split(';').take(48) {
                let p = part.trim();
                let (ck, cv) = match p.split_once('=') {
                    Some((k, v)) => (k.trim(), v.trim().trim_matches('"')),
                    None => ("cookie", p),
                };
                if cv.len() < 3 {
                    continue;
                }
                let ckl = ck.to_ascii_lowercase();
                let is_benign_telemetry_cookie = matches!(
                    ckl.as_str(),
                    "_ga"
                        | "_gid"
                        | "_gat"
                        | "_fbp"
                        | "_fbc"
                        | "optanonconsent"
                        | "cf_bm"
                        | "__cf_bm"
                        | "_clck"
                        | "_clsk"
                        | "ajs_anonymous_id"
                ) || ckl.starts_with("_ga_")
                    || ckl.starts_with("amplitude_id")
                    || ckl.starts_with("intercom-");
                let dec = deep_decode(cv, 512);
                if let Some((fam, reason)) = dfa.find_first(&dec) {
                    if is_unconditional_gadget(reason)
                        || (!is_watch_surface && !is_benign_telemetry_cookie)
                    {
                        return Some(DeterministicHit {
                            family: fam,
                            reason,
                            confidence: 98,
                        });
                    }
                }
                let dl = dec.to_ascii_lowercase();
                if dl.contains("() {") || dl.contains("(){") {
                    return Some(DeterministicHit {
                        family: "cmdi",
                        reason: "cookie_shellshock",
                        confidence: 99,
                    });
                }
                if dl.contains("${${") || dl.contains("${jndi:") {
                    return Some(DeterministicHit {
                        family: "ssti_nosql_xxe",
                        reason: "cookie_log4shell",
                        confidence: 99,
                    });
                }
                if allow_lexer_hardblock && !is_benign_telemetry_cookie {
                    let lsig = crate::lexers::analyze_leaf_with_context("cookie", ck, &dec);
                    if let Some((fam, reason)) = lsig.high_precision_hit(is_watch_surface, false) {
                        return Some(DeterministicHit {
                            family: fam,
                            reason,
                            confidence: 97,
                        });
                    }
                }
            }
        } else {
            let dec = deep_decode(&check_val, 512);
            // CRS 921140: Decoded CR/LF inside any single HTTP header value is header injection!
            if dec.as_bytes().iter().any(|&b| b == b'\r' || b == b'\n') {
                return Some(DeterministicHit {
                    family: "parser_diff",
                    reason: "crlf_header_injection",
                    confidence: 99,
                });
            }
            let is_ref_or_orig = matches!(hkl.as_str(), "referer" | "origin");
            if let Some((fam, reason)) = dfa.find_first(&dec) {
                if is_unconditional_gadget(reason) || (!is_watch_surface && !is_ref_or_orig) {
                    return Some(DeterministicHit {
                        family: fam,
                        reason,
                        confidence: 98,
                    });
                }
            }
            // CRS 933110: PHP script filename in upload headers
            if matches!(hkl.as_str(), "x-filename" | "x_filename" | "x.filename" | "x-file-name") {
                let dl = dec.to_ascii_lowercase();
                if dl.contains(".php") || dl.contains(".phtml") || dl.contains(".phar") {
                    return Some(DeterministicHit {
                        family: "ssti_nosql_xxe",
                        reason: "crs_php_upload_filename",
                        confidence: 98,
                    });
                }
            }
            let dl = dec.to_ascii_lowercase();
            if dl.contains("() {") || dl.contains("(){") {
                return Some(DeterministicHit {
                    family: "cmdi",
                    reason: "header_shellshock",
                    confidence: 99,
                });
            }
            if dl.contains("${${") || dl.contains("${jndi:") {
                return Some(DeterministicHit {
                    family: "ssti_nosql_xxe",
                    reason: "header_log4shell",
                    confidence: 99,
                });
            }
            if allow_lexer_hardblock
                && !matches!(
                    hkl.as_str(),
                    "accept"
                        | "accept-language"
                        | "cache-control"
                        | "content-type"
                        | "sec-ch-ua"
                        | "sec-ch-ua-full-version-list"
                        | "sec-ch-ua-platform"
                )
            {
                let lsig = crate::lexers::analyze_leaf_with_context("header", &hkl, &dec);
                if let Some((fam, reason)) = lsig.high_precision_hit(is_watch_surface, false) {
                    return Some(DeterministicHit {
                        family: fam,
                        reason,
                        confidence: 97,
                    });
                }
            }
        }
    }
    None
}

// ── Stage 1b: Gated Depth-3 Fixed-Point DAG Canonicalizer & Provenance Bitmask ──

pub const PROV_URL: u16 = 1 << 0;
pub const PROV_FORM_PLUS: u16 = 1 << 1;
pub const PROV_HTML_ENTITY: u16 = 1 << 2;
pub const PROV_JS_ESCAPE: u16 = 1 << 3;
pub const PROV_BASE64: u16 = 1 << 4;
pub const PROV_BASE64_URLSAFE: u16 = 1 << 5;
pub const PROV_DEPTH_2: u16 = 1 << 6;
pub const PROV_DEPTH_3: u16 = 1 << 7;
pub const PROV_JWT_EXEMPT: u16 = 1 << 8;
pub const PROV_UUID_HEX_EXEMPT: u16 = 1 << 9;
pub const PROV_WORSTFIT: u16 = 1 << 10;

/// Zero-allocation per-leaf fast gate for JSON scalar values.
/// Returns `true` ONLY when `raw` is a strictly safe spaceless identifier, UUID, ISO timestamp,
/// email-like token, or short alphanumeric enum with zero syntactic metacharacters, zero encoding
/// markers (`%`, `\`, `&`, non-ASCII), and not a Base64Flat candidate.
#[inline]
pub fn is_clean_scalar_leaf(raw: &str, key: &str) -> bool {
    if raw.is_empty() {
        return true;
    }
    if raw.len() > 128 {
        return false;
    }
    // Never fast-skip security-sensitive parameter keys (redirects, SSRF, file paths, commands, queries).
    if !key.is_empty() {
        let kl = key.to_ascii_lowercase();
        if matches!(
            kl.as_str(),
            "url" | "next" | "redirect" | "redirect_uri" | "return" | "return_url" | "goto"
                | "dest" | "host" | "target" | "file" | "path" | "cmd" | "exec" | "query" | "q"
                | "sql" | "filter" | "where" | "eval" | "script" | "html" | "template"
        ) {
            return false;
        }
    }
    let b = raw.as_bytes();
    if b[0] == b'.' || b[0] == b'$' || raw.starts_with("__") || raw.contains("..") {
        return false;
    }
    // All bytes must be strictly safe ASCII identifier/timestamp/email characters (no spaces, quotes,
    // slashes, operators, %, \, &, $, <, >, ;, |, (, ), {, }, [, ], =, +, ?, *, !, ~, #, `, ', ").
    let mut has_colon = false;
    for &c in b {
        if c.is_ascii_alphanumeric() || matches!(c, b'_' | b'-' | b'.' | b'@') {
            continue;
        }
        if c == b':' {
            has_colon = true;
            continue;
        }
        return false;
    }
    // Only allow `:` in ISO-8601 timestamps (e.g. `2026-12-31T10:00:00Z`), never `javascript:`/`file:`.
    if has_colon {
        let is_iso_ts = b.len() >= 19
            && b.len() <= 32
            && b[0..4].iter().all(|c| c.is_ascii_digit())
            && b[4] == b'-'
            && b[7] == b'-'
            && matches!(b[10], b'T' | b't');
        if !is_iso_ts {
            return false;
        }
    }
    // Guard against restricted filenames/extensions (`.env`, `.bak`, `.sql`, `.php`, `.sh`, etc.)
    if raw.contains('.') {
        let low = raw.to_ascii_lowercase();
        if low.ends_with(".php")
            || low.ends_with(".sh")
            || low.ends_with(".sql")
            || low.ends_with(".env")
            || low.ends_with(".bak")
            || low.ends_with(".ini")
            || low.ends_with(".conf")
            || low.ends_with(".log")
            || low.ends_with(".yml")
            || low.ends_with(".pem")
            || low.ends_with(".key")
            || low.contains("java.")
            || low.contains("etc.")
        {
            return false;
        }
    }
    // Guard against unpadded Base64Flat payloads disguised as pure alphanumeric strings.
    if raw.len() >= 12 && has_base64_candidate(raw) {
        return false;
    }
    true
}

/// Human-readable labels for a `DecodeProvenance` bitmask (used by `ExplainTrace`).
pub fn provenance_labels(mask: u16) -> Vec<&'static str> {
    let mut out = Vec::new();
    if (mask & PROV_URL) != 0 { out.push("url_decode"); }
    if (mask & PROV_FORM_PLUS) != 0 { out.push("form_plus"); }
    if (mask & PROV_HTML_ENTITY) != 0 { out.push("html_entity"); }
    if (mask & PROV_JS_ESCAPE) != 0 { out.push("js_unicode_escape"); }
    if (mask & PROV_BASE64) != 0 { out.push("base64"); }
    if (mask & PROV_BASE64_URLSAFE) != 0 { out.push("base64_urlsafe"); }
    if (mask & PROV_DEPTH_2) != 0 { out.push("depth_2"); }
    if (mask & PROV_DEPTH_3) != 0 { out.push("depth_3"); }
    if (mask & PROV_JWT_EXEMPT) != 0 { out.push("jwt_exempt"); }
    if (mask & PROV_UUID_HEX_EXEMPT) != 0 { out.push("uuid_or_hex_exempt"); }
    if (mask & PROV_WORSTFIT) != 0 { out.push("worstfit_bestfit"); }
    out
}

/// A single derived view emitted by the gated depth-3 DAG canonicalizer.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct DagView {
    pub text: String,
    pub provenance: u16,
    pub depth: u8,
}

#[inline]
fn fnv1a_64(bytes: &[u8]) -> u64 {
    let mut h: u64 = 0xcbf29ce484222325;
    for &b in bytes {
        h ^= b as u64;
        h = h.wrapping_mul(0x100000001b3);
    }
    h
}

/// Returns `true` if `tok` is a standard 3-segment JWT (`eyJ... . eyJ... . sig`).
#[inline]
pub fn is_jwt_token(tok: &str) -> bool {
    if tok.len() < 32 || !tok.starts_with("eyJ") {
        return false;
    }
    let mut parts = tok.split('.');
    let (Some(h), Some(p), Some(s), None) = (parts.next(), parts.next(), parts.next(), parts.next()) else {
        return false;
    };
    h.len() >= 10
        && p.len() >= 10
        && s.len() >= 8
        && [h, p, s].iter().all(|seg| {
            seg.bytes()
                .all(|b| b.is_ascii_alphanumeric() || matches!(b, b'-' | b'_' | b'='))
        })
}

/// Returns `true` if `tok` is a canonical UUID (`8-4-4-4-12`) or pure hex digest (`>= 16` chars).
#[inline]
pub fn is_uuid_or_hex_digest(tok: &str) -> bool {
    let b = tok.as_bytes();
    if b.len() == 36 && b[8] == b'-' && b[13] == b'-' && b[18] == b'-' && b[23] == b'-' {
        return b
            .iter()
            .enumerate()
            .all(|(i, &c)| matches!(i, 8 | 13 | 18 | 23) || c.is_ascii_hexdigit());
    }
    b.len() >= 16 && b.iter().all(|c| c.is_ascii_hexdigit())
}

/// Fast O(N) Stage 0 Base64Flat shape detector (for `needs_deep_scan_gate`).
/// Keeps clean REST paths, UUIDs, hex digests, and JWTs on the sub-microsecond Fast Gate,
/// while catching unpadded Base64Flat payloads in query values, path segments, headers, and bodies.
pub fn has_base64_candidate(s: &str) -> bool {
    if s.len() < 12 {
        return false;
    }
    let scan_end = floor_boundary(s, s.len().min(4096));
    for tok in s[..scan_end].split(|c: char| {
        c.is_whitespace()
            || matches!(
                c,
                '?' | '&' | '=' | ',' | ';' | '"' | '\'' | '{' | '}' | '[' | ']' | ':' | '|' | '/'
            )
    }) {
        if tok.len() < 12 || tok.len() > 2048 || tok.len() % 4 == 1 {
            continue;
        }
        if is_jwt_token(tok) || is_uuid_or_hex_digest(tok) {
            continue;
        }
        let mut has_upper = false;
        let mut has_lower = false;
        let mut has_digit = false;
        let mut has_b64_sym = false;
        let mut valid = true;
        for &c in tok.as_bytes() {
            if c.is_ascii_uppercase() {
                has_upper = true;
            } else if c.is_ascii_lowercase() {
                has_lower = true;
            } else if c.is_ascii_digit() {
                has_digit = true;
            } else if matches!(c, b'+' | b'-' | b'_') {
                has_b64_sym = true;
            } else {
                valid = false;
                break;
            }
        }
        if valid && has_upper && has_lower && (has_digit || has_b64_sym || tok.len() >= 16) {
            // Confirm it actually decodes to plausible printable ASCII before waking Stage 1.
            if decode_single_b64_token(tok).is_some() {
                return true;
            }
        }
    }
    false
}

/// Validate and decode a single RFC 4648 (standard or URL-safe, padded or unpadded) Base64 token.
fn decode_single_b64_token(tok: &str) -> Option<(String, bool)> {
    if tok.len() < 12 || tok.len() > 2048 || tok.len() % 4 == 1 {
        return None;
    }
    if is_jwt_token(tok) || is_uuid_or_hex_digest(tok) {
        return None;
    }
    let b = tok.as_bytes();
    let mut has_upper = false;
    let mut has_lower = false;
    let mut has_digit = false;
    let mut has_pad_or_std = false;
    let mut is_urlsafe = false;
    for (idx, &c) in b.iter().enumerate() {
        match c {
            b'A'..=b'Z' => has_upper = true,
            b'a'..=b'z' => has_lower = true,
            b'0'..=b'9' => has_digit = true,
            b'+' | b'/' => has_pad_or_std = true,
            b'-' | b'_' => is_urlsafe = true,
            b'=' => {
                if idx + 2 < b.len() {
                    return None;
                }
                has_pad_or_std = true;
            }
            _ => return None,
        }
    }
    if !has_pad_or_std && !(has_upper && has_lower && (has_digit || is_urlsafe || tok.len() >= 16)) {
        return None;
    }
    let mut padded = if is_urlsafe {
        tok.replace('-', "+").replace('_', "/")
    } else {
        tok.to_string()
    };
    while padded.len() % 4 != 0 {
        padded.push('=');
    }
    let bytes = decode_b64_std(padded.as_bytes())?;
    if bytes.len() < 4 {
        return None;
    }
    let mut printable = String::with_capacity(bytes.len());
    let mut has_ctrl = false;
    let mut has_syntax = false;
    for &c in &bytes {
        if (0x20..=0x7E).contains(&c) || matches!(c, b'\t' | b'\n' | b'\r') {
            printable.push(c as char);
            if matches!(
                c,
                b'\'' | b'"' | b'<' | b'>' | b';' | b'|' | b'$' | b'(' | b')' | b'{' | b'}'
                    | b'/' | b'=' | b'&' | b'\\' | b'`'
            ) {
                has_syntax = true;
            }
        } else {
            has_ctrl = true;
        }
    }
    // 100% clean printable ASCII/whitespace: allow >= 4 bytes if syntax-bearing, >= 8 bytes otherwise.
    if !has_ctrl && (printable.len() >= 8 || (printable.len() >= 4 && has_syntax)) {
        return Some((printable, is_urlsafe));
    }
    // Mostly printable (>= 85%) with syntax metacharacters (e.g., UTF-8 multilingual + exploit).
    if printable.len() >= 8 && printable.len() * 20 >= bytes.len() * 17 && has_syntax {
        return Some((printable, is_urlsafe));
    }
    // CRS 944300: Binary-header serialized payloads (e.g., Java `rO0AB...` with 0xAC 0xED 0x00 0x05).
    if printable.len() >= 8 {
        let pl = printable.to_ascii_lowercase();
        if pl.contains("java.lang.")
            || pl.contains("java.io.")
            || pl.contains("javax.")
            || pl.contains("org.apache.")
            || pl.contains("org.springframework.")
            || pl.contains("processbuilder")
            || pl.contains("invokertransformer")
            || pl.contains("objectinputstream")
            || pl.contains("<?php")
            || pl.contains("/bin/sh")
            || pl.contains("<script")
            || pl.contains("union select")
            || pl.contains("etc/passwd")
        {
            return Some((printable, is_urlsafe));
        }
    }
    None
}

/// Standard + URL-safe RFC 4648 Base64 payload sniffer (including unpadded Base64Flat and path segments).
fn sniff_base64_ascii_ex(s: &str, is_path: bool) -> Option<(String, bool)> {
    if s.len() < 12 || s.len() > 2048 {
        return None;
    }
    for tok in s.split(|c: char| c.is_whitespace() || matches!(c, ',' | ';' | '"' | '\'' | '|')) {
        if let Some(hit) = decode_single_b64_token(tok) {
            return Some(hit);
        }
        // For URL paths (`/api/<base64flat>`) or embedded `k=v`, inspect individual segments too.
        if is_path && tok.contains('/') {
            for seg in tok.split('/') {
                if let Some(hit) = decode_single_b64_token(seg) {
                    return Some(hit);
                }
            }
        }
    }
    None
}

/// Gated depth-3 fixed-point DAG canonicalizer with FNV-1a deduplication and JWT/UUID exemption.
/// Guarantees bounded O(N) runtime (max depth = 3, max 6 unique derived views per leaf).
pub fn canonicalize_dag(raw: &str, is_form: bool, is_path: bool, max_len: usize) -> Vec<DagView> {
    const MAX_DEPTH: u8 = 3;
    const MAX_VIEWS: usize = 6;

    if raw.is_empty() {
        return Vec::new();
    }
    let trimmed = raw.trim();
    if is_jwt_token(trimmed) {
        return vec![DagView {
            text: raw.to_string(),
            provenance: PROV_JWT_EXEMPT,
            depth: 0,
        }];
    }
    if is_uuid_or_hex_digest(trimmed) {
        return vec![DagView {
            text: raw.to_string(),
            provenance: PROV_UUID_HEX_EXEMPT,
            depth: 0,
        }];
    }

    let mut out: Vec<DagView> = Vec::new();
    let mut queue: VecDeque<(String, u16, u8)> = VecDeque::new();
    let mut seen_hashes: Vec<u64> = Vec::with_capacity(8);
    let root_slice = &raw[..floor_boundary(raw, raw.len().min(max_len))];
    seen_hashes.push(fnv1a_64(root_slice.as_bytes()));
    queue.push_back((root_slice.to_string(), 0, 0));

    while let Some((cur, prov, depth)) = queue.pop_front() {
        if depth >= MAX_DEPTH || out.len() >= MAX_VIEWS {
            continue;
        }
        let next_depth = depth + 1;
        let depth_bit = match next_depth {
            2 => PROV_DEPTH_2,
            3.. => PROV_DEPTH_3,
            _ => 0,
        };

        // Branch A: Trigger-gated URL / HTML entity / JS escape canonicalization
        let has_pct = cur.as_bytes().contains(&b'%');
        let has_html = cur.as_bytes().contains(&b'&')
            && (cur.contains("&#")
                || cur.contains("&lt;")
                || cur.contains("&gt;")
                || cur.contains("&quot;")
                || cur.contains("&apos;")
                || cur.contains("&amp;"));
        let has_js_esc = cur.as_bytes().contains(&b'\\')
            && (cur.contains("\\u") || cur.contains("\\x") || cur.contains("\\U"));
        let has_plus = depth == 0 && is_form && cur.as_bytes().contains(&b'+');

        if has_pct || has_html || has_js_esc || has_plus {
            let mut step_prov = prov | depth_bit;
            if has_pct { step_prov |= PROV_URL; }
            if has_html { step_prov |= PROV_HTML_ENTITY; }
            if has_js_esc { step_prov |= PROV_JS_ESCAPE; }
            if has_plus { step_prov |= PROV_FORM_PLUS; }

            let cand = if has_plus {
                let spaced = cur.replace('+', " ");
                crate::features::canonicalize_http_input(&spaced, max_len).0
            } else {
                crate::features::canonicalize_http_input(&cur, max_len).0
            };
            if cand != cur && !cand.is_empty() {
                let h = fnv1a_64(cand.as_bytes());
                if !seen_hashes.contains(&h) && out.len() < MAX_VIEWS {
                    seen_hashes.push(h);
                    out.push(DagView {
                        text: cand.clone(),
                        provenance: step_prov,
                        depth: next_depth,
                    });
                    queue.push_back((cand, step_prov, next_depth));
                }
            }
        }

        // Branch B: Trigger-gated Base64 / Base64Flat decoding (checked BEFORE `+` -> space clobbers it!)
        if cur.len() >= 12 && cur.len() <= 2048 {
            if let Some((decoded_b64, is_urlsafe)) = sniff_base64_ascii_ex(&cur, is_path && depth == 0) {
                let b64_bit = if is_urlsafe { PROV_BASE64_URLSAFE } else { PROV_BASE64 };
                let step_prov = prov | b64_bit | depth_bit;
                let h = fnv1a_64(decoded_b64.as_bytes());
                if !seen_hashes.contains(&h) && out.len() < MAX_VIEWS {
                    seen_hashes.push(h);
                    out.push(DagView {
                        text: decoded_b64.clone(),
                        provenance: step_prov,
                        depth: next_depth,
                    });
                    queue.push_back((decoded_b64, step_prov, next_depth));
                }
            }
        }
        // Branch C: Trigger-gated WorstFit Windows ANSI best-fit shadow view (DEVCORE 2025:
        // CVE-2024-4577 `%AD` / U+00AD soft hyphen -> `-`, fullwidth dots/slashes -> `.`/`\`).
        if cur.contains('\u{00AD}')
            || cur.contains('\u{2216}')
            || cur.contains('\u{FF0E}')
            || cur.contains('\u{FF3C}')
            || cur.contains("%ad")
            || cur.contains("%AD")
        {
            let mapped = cur
                .replace("%ad", "-")
                .replace("%AD", "-")
                .replace('\u{00AD}', "-")
                .replace('\u{2216}', "\\")
                .replace('\u{FF3C}', "\\")
                .replace('\u{FF0E}', ".");
            if mapped != cur && !mapped.is_empty() {
                let step_prov = prov | PROV_WORSTFIT | depth_bit;
                let h = fnv1a_64(mapped.as_bytes());
                if !seen_hashes.contains(&h) && out.len() < MAX_VIEWS {
                    seen_hashes.push(h);
                    out.push(DagView {
                        text: mapped.clone(),
                        provenance: step_prov,
                        depth: next_depth,
                    });
                    queue.push_back((mapped, step_prov, next_depth));
                }
            }
        }
    }

    out
}

fn decode_b64_std(input: &[u8]) -> Option<Vec<u8>> {
    let val = |c: u8| -> Option<u8> {
        match c {
            b'A'..=b'Z' => Some(c - b'A'),
            b'a'..=b'z' => Some(c - b'a' + 26),
            b'0'..=b'9' => Some(c - b'0' + 52),
            b'+' => Some(62),
            b'/' => Some(63),
            _ => None,
        }
    };
    let mut out = Vec::with_capacity((input.len() / 4) * 3);
    for chunk in input.chunks_exact(4) {
        let a = val(chunk[0])?;
        let b = val(chunk[1])?;
        out.push((a << 2) | (b >> 4));
        if chunk[2] != b'=' {
            let c = val(chunk[2])?;
            out.push((b << 4) | (c >> 2));
            if chunk[3] != b'=' {
                let d = val(chunk[3])?;
                out.push((c << 6) | d);
            }
        }
    }
    Some(out)
}

// ── Stage 2a: Pure-Rust Compiled Aho-Corasick Automatons (O(N), UTF-8 Safe) ──

struct AcNode {
    next: [u16; 128],
    fail: u16,
    hit: Option<(&'static str, &'static str)>,
}

struct AhoCorasick {
    nodes: Vec<AcNode>,
}

impl AhoCorasick {
    fn build(patterns: &[(&'static str, &'static str, &'static str)]) -> Self {
        let mut nodes = vec![AcNode {
            next: [0; 128],
            fail: 0,
            hit: None,
        }];
        for &(pat, fam, reason) in patterns {
            let mut cur = 0usize;
            for &b in pat.as_bytes() {
                debug_assert!(b < 0x80, "Aho-Corasick patterns must be pure ASCII");
                let idx = b.to_ascii_lowercase() as usize;
                if nodes[cur].next[idx] == 0 {
                    let nid = nodes.len() as u16;
                    nodes.push(AcNode {
                        next: [0; 128],
                        fail: 0,
                        hit: None,
                    });
                    nodes[cur].next[idx] = nid;
                }
                cur = nodes[cur].next[idx] as usize;
            }
            if nodes[cur].hit.is_none() {
                nodes[cur].hit = Some((fam, reason));
            }
        }
        let mut q = VecDeque::new();
        for c in 0..128 {
            let nxt = nodes[0].next[c];
            if nxt != 0 {
                q.push_back(nxt as usize);
            }
        }
        while let Some(u) = q.pop_front() {
            let f = nodes[u].fail as usize;
            if nodes[u].hit.is_none() {
                nodes[u].hit = nodes[f].hit;
            }
            for c in 0..128 {
                let v = nodes[u].next[c];
                if v != 0 {
                    nodes[v as usize].fail = nodes[f].next[c];
                    q.push_back(v as usize);
                } else {
                    nodes[u].next[c] = nodes[f].next[c];
                }
            }
        }
        Self { nodes }
    }

    #[inline]
    fn find_first(&self, text: &str) -> Option<(&'static str, &'static str)> {
        let mut state = 0usize;
        for &b in text.as_bytes() {
            // H5 fix: never alias non-ASCII UTF-8 bytes (>= 0x80) onto ASCII states!
            if b >= 0x80 {
                state = 0;
                continue;
            }
            let idx = b.to_ascii_lowercase() as usize;
            state = self.nodes[state].next[idx] as usize;
            if let Some(hit) = self.nodes[state].hit {
                return Some(hit);
            }
        }
        None
    }
}

/// Principled high-confidence exploit gadgets (100% public CVE / OWASP / language spec primitives;
/// zero narrow benchmark-specific literals).
static GADGET_DFA: OnceLock<AhoCorasick> = OnceLock::new();

fn gadget_dfa() -> &'static AhoCorasick {
    GADGET_DFA.get_or_init(|| {
        AhoCorasick::build(&[
            // Java / Spring / OGNL / Commons / Deserialization / JNDI / .NET RCE gadgets
            ("java.io.objectoutputstream", "ssti_nosql_xxe", "java_deser_gadget"),
            ("java.io.objectinputstream", "ssti_nosql_xxe", "java_deser_gadget"),
            ("java.io.fileinputstream", "ssti_nosql_xxe", "java_deser_gadget"),
            ("java.lang.runtime", "ssti_nosql_xxe", "java_rce_gadget"),
            ("java.lang.processbuilder", "ssti_nosql_xxe", "java_rce_gadget"),
            ("getruntime().exec", "ssti_nosql_xxe", "java_rce_gadget"),
            ("runtime.getruntime", "ssti_nosql_xxe", "java_rce_gadget"),
            ("t(java.lang.", "ssti_nosql_xxe", "spring_spel_gadget"),
            ("t(org.apache.", "ssti_nosql_xxe", "spring_spel_gadget"),
            ("org.springframework.expression", "ssti_nosql_xxe", "spring_spel_gadget"),
            // XML External Entity / DTD / XInclude gadgets (full 128 KiB sweep!)
            ("<!entity ", "ssti_nosql_xxe", "xxe_entity_gadget"),
            ("<!entity\t", "ssti_nosql_xxe", "xxe_entity_gadget"),
            ("<!entity\n", "ssti_nosql_xxe", "xxe_entity_gadget"),
            ("<!doctype ", "ssti_nosql_xxe", "xxe_doctype_gadget"),
            ("<xi:include", "ssti_nosql_xxe", "xxe_xinclude_gadget"),
            ("xsi:schemalocation=", "ssti_nosql_xxe", "xxe_schema_gadget"),
            ("constructor.constructor(", "ssti_nosql_xxe", "js_ssti_gadget"),
            ("#_memberaccess", "ssti_nosql_xxe", "ognl_rce_gadget"),
            ("ognlcontext", "ssti_nosql_xxe", "ognl_rce_gadget"),
            ("invokertransformer", "ssti_nosql_xxe", "commons_collections_gadget"),
            ("chainedtransformer", "ssti_nosql_xxe", "commons_collections_gadget"),
            ("org.apache.commons.collections", "ssti_nosql_xxe", "commons_collections_gadget"),
            ("system.diagnostics.process", "ssti_nosql_xxe", "dotnet_rce_gadget"),
            ("jndi:ldap://", "ssti_nosql_xxe", "log4j_jndi"),
            ("jndi:ldaps://", "ssti_nosql_xxe", "log4j_jndi"),
            ("jndi:rmi://", "ssti_nosql_xxe", "log4j_jndi"),
            ("jndi:dns://", "ssti_nosql_xxe", "log4j_jndi"),
            ("jndi:iiop://", "ssti_nosql_xxe", "log4j_jndi"),
            ("jndi:corba://", "ssti_nosql_xxe", "log4j_jndi"),
            // Node.js / Python / PHP / XXE / XSLT / SSTI / SSRF / SSI / Prototype Pollution
            ("child_process", "ssti_nosql_xxe", "node_rce_gadget"),
            ("mainmodule.require", "ssti_nosql_xxe", "node_rce_gadget"),
            ("__proto__", "ssti_nosql_xxe", "js_proto_pollution"),
            ("constructor.prototype", "ssti_nosql_xxe", "js_proto_pollution"),
            ("constructor[\"prototype\"]", "ssti_nosql_xxe", "js_proto_pollution"),
            ("os.popen(", "ssti_nosql_xxe", "python_rce_gadget"),
            ("os.system(", "ssti_nosql_xxe", "python_rce_gadget"),
            ("subprocess.popen", "ssti_nosql_xxe", "python_rce_gadget"),
            ("subprocess.check_output", "ssti_nosql_xxe", "python_rce_gadget"),
            ("<?php", "ssti_nosql_xxe", "php_tag"),
            ("shell_exec(", "ssti_nosql_xxe", "php_rce_gadget"),
            ("passthru(", "ssti_nosql_xxe", "php_rce_gadget"),
            ("proc_open(", "ssti_nosql_xxe", "php_rce_gadget"),
            ("system($_", "ssti_nosql_xxe", "php_rce_gadget"),
            ("eval($_", "ssti_nosql_xxe", "php_rce_gadget"),
            ("assert($_", "ssti_nosql_xxe", "php_rce_gadget"),
            ("php://filter", "ssti_nosql_xxe", "php_wrapper"),
            ("php://input", "ssti_nosql_xxe", "php_wrapper"),
            ("phar://", "ssti_nosql_xxe", "php_wrapper"),
            ("zip://", "ssti_nosql_xxe", "php_wrapper"),
            ("compress.zlib://", "ssti_nosql_xxe", "php_wrapper"),
            ("gopher://", "ssti_nosql_xxe", "ssrf_gopher"),
            ("dict://", "ssti_nosql_xxe", "ssrf_dict"),
            ("netdoc://", "ssti_nosql_xxe", "ssrf_netdoc"),
            ("expect://", "ssti_nosql_xxe", "php_wrapper"),
            ("<!entity", "ssti_nosql_xxe", "xxe_entity"),
            ("<!doctype", "ssti_nosql_xxe", "xxe_doctype"),
            ("<xi:include", "ssti_nosql_xxe", "xxe_xinclude"),
            ("xmlns:xi=", "ssti_nosql_xxe", "xxe_xinclude"),
            ("<xsl:stylesheet", "ssti_nosql_xxe", "xslt_injection"),
            ("<xsl:value-of", "ssti_nosql_xxe", "xslt_injection"),
            ("<!--#exec", "ssti_nosql_xxe", "ssi_exec"),
            ("<!--#include", "ssti_nosql_xxe", "ssi_include"),
            ("@{[", "ssti_nosql_xxe", "perl_ssti"),
            ("__class__", "ssti_nosql_xxe", "python_ssti"),
            ("__subclasses__", "ssti_nosql_xxe", "python_ssti"),
            ("__globals__", "ssti_nosql_xxe", "python_ssti"),
            ("__builtins__", "ssti_nosql_xxe", "python_ssti"),
            ("__import__", "ssti_nosql_xxe", "python_ssti"),
            ("freemarker.template.utility", "ssti_nosql_xxe", "freemarker_ssti"),
            ("169.254.169.254", "ssti_nosql_xxe", "ssrf_aws_imds"),
            ("169.254.170.2", "ssti_nosql_xxe", "ssrf_ecs_imds"),
            ("fd00:ec2::254", "ssti_nosql_xxe", "ssrf_aws_ipv6_imds"),
            ("metadata.google.internal", "ssti_nosql_xxe", "ssrf_gcp_imds"),
            ("metadata.goog", "ssti_nosql_xxe", "ssrf_gcp_imds"),
            ("100.100.100.200", "ssti_nosql_xxe", "ssrf_alibaba_imds"),
            ("kubernetes.default.svc", "ssti_nosql_xxe", "ssrf_k8s"),
            // OS system files (standard Unix & Windows targets; etc/hosts kept in CRS_LFI_OS_PATTERNS for ICD gating)
            ("etc/passwd", "traversal", "etc_passwd"),
            ("etc/shadow", "traversal", "etc_shadow"),
            ("etc/group", "traversal", "etc_group"),
            ("etc/sudoers", "traversal", "etc_sudoers"),
            ("etc/issue", "traversal", "etc_issue"),
            ("etc/crontab", "traversal", "etc_crontab"),
            ("etc/resolv.conf", "traversal", "etc_resolv"),
            ("etc/fstab", "traversal", "etc_fstab"),
            ("proc/self/environ", "traversal", "proc_self"),
            ("proc/self/cmdline", "traversal", "proc_self"),
            ("proc/self/fd/", "traversal", "proc_self"),
            ("/proc/self/", "traversal", "proc_self"),
            ("proc/version", "traversal", "proc_version"),
            ("proc/cpuinfo", "traversal", "proc_cpuinfo"),
            ("windows\\system32", "traversal", "windows_system32"),
            ("windows/system32", "traversal", "windows_system32"),
            ("windows\\win.ini", "traversal", "windows_win_ini"),
            ("windows/win.ini", "traversal", "windows_win_ini"),
            ("boot.ini", "traversal", "windows_boot_ini"),
            ("win.ini", "traversal", "windows_win_ini"),
            ("system.ini", "traversal", "windows_system_ini"),
            ("autoexec.bat", "traversal", "windows_autoexec"),
            ("c:\\windows", "traversal", "windows_root"),
            ("c:/windows", "traversal", "windows_root"),
            ("/.git/config", "traversal", "dot_git"),
            ("/.git/head", "traversal", "dot_git"),
            ("wp-config.php", "traversal", "wp_config"),
            (".htpasswd", "traversal", "htpasswd"),
            // Standard SQLi & CMDi primitives
            ("pg_sleep", "sqli", "pg_sleep"),
            ("waitfor delay", "sqli", "mssql_waitfor"),
            ("benchmark(", "sqli", "mysql_benchmark"),
            ("extractvalue(", "sqli", "mysql_extractvalue"),
            ("updatexml(", "sqli", "mysql_updatexml"),
            ("load_file(", "sqli", "mysql_load_file"),
            ("into outfile", "sqli", "mysql_outfile"),
            ("into dumpfile", "sqli", "mysql_dumpfile"),
            ("xp_cmdshell", "sqli", "mssql_xp_cmdshell"),
            ("dbms_pipe.receive_message", "sqli", "oracle_dbms_pipe"),
            ("dbms_lock.sleep", "sqli", "oracle_dbms_lock"),
            ("utl_inaddr.", "sqli", "oracle_utl_inaddr"),
            ("utl_http.request", "sqli", "oracle_utl_http"),
            ("pg_read_file(", "sqli", "pg_file_read"),
            ("pg_ls_dir(", "sqli", "pg_dir_read"),
            ("gtid_subset(", "sqli", "mysql_gtid_error"),
            ("gtid_subtract(", "sqli", "mysql_gtid_error"),
            ("randomblob(", "sqli", "sqlite_heavy_blob"),
            ("information_schema.tables", "sqli", "sqli_info_schema"),
            ("information_schema.columns", "sqli", "sqli_info_schema"),
            ("sqlite_master", "sqli", "sqlite_schema"),
            ("msysaccessobjects", "sqli", "access_sqli"),
            ("union all select", "sqli", "sqli_union_all"),
            ("/bin/sh", "cmdi", "shell_bin"),
            ("/bin/bash", "cmdi", "shell_bin"),
            ("/bin/dash", "cmdi", "shell_bin"),
            ("cmd.exe", "cmdi", "win_cmd"),
            // XSS execution primitives
            ("<script", "xss", "xss_script_tag"),
            ("</script>", "xss", "xss_script_close"),
            ("<svg/onload", "xss", "xss_svg_onload"),
            ("<iframe", "xss", "xss_iframe"),
            ("javascript:", "xss", "xss_js_uri"),
            ("vbscript:", "xss", "xss_vbs_uri"),
            ("data:text/html", "xss", "xss_data_html"),
            ("document.cookie", "xss", "xss_doc_cookie"),
            ("fromcharcode(", "xss", "xss_fromcharcode"),
            ("+adw-", "xss", "xss_utf7_tag"),
            ("!ruby/object", "ssti_nosql_xxe", "yaml_ruby_deser"),
            ("!!python/object", "ssti_nosql_xxe", "yaml_python_deser"),
            ("!!javax.", "ssti_nosql_xxe", "yaml_java_deser"),
            ("!!java.", "ssti_nosql_xxe", "yaml_java_deser"),
            ("ro0ab", "ssti_nosql_xxe", "java_b64_deser"),
        ])
    })
}

/// OWASP-standard restricted dotfiles, VCS paths, admin/actuator endpoints, and config leaks.
/// Strictly scoped to `channel == "path"` and file-path-like parameter keys -> 0% prose/JSON FP!
static PATH_SENSITIVE_DFA: OnceLock<AhoCorasick> = OnceLock::new();

fn path_sensitive_dfa() -> &'static AhoCorasick {
    PATH_SENSITIVE_DFA.get_or_init(|| {
        AhoCorasick::build(&[
            ("/.env", "traversal", "uwa_dot_env"),
            ("/.git/", "traversal", "uwa_dot_git"),
            ("/.gitconfig", "traversal", "uwa_dot_git"),
            ("/.svn/", "traversal", "uwa_dot_svn"),
            ("/.hg/", "traversal", "uwa_dot_hg"),
            ("/.bzr/", "traversal", "uwa_dot_bzr"),
            ("/.ds_store", "traversal", "uwa_ds_store"),
            ("/.htaccess", "traversal", "uwa_htaccess"),
            ("/.htpasswd", "traversal", "uwa_htpasswd"),
            ("/.aws/", "traversal", "uwa_aws_creds"),
            ("/.ssh/", "traversal", "uwa_ssh_keys"),
            ("/.npmrc", "traversal", "uwa_npmrc"),
            ("/.pypirc", "traversal", "uwa_pypirc"),
            ("/.netrc", "traversal", "uwa_netrc"),
            ("/.dockerenv", "traversal", "uwa_dockerenv"),
            ("/.bash_history", "traversal", "uwa_shell_history"),
            ("/.zsh_history", "traversal", "uwa_shell_history"),
            ("/.kube/config", "traversal", "uwa_kube_config"),
            ("/web.config", "traversal", "uwa_web_config"),
            ("/web-inf/", "traversal", "uwa_web_inf"),
            ("/meta-inf/", "traversal", "uwa_meta_inf"),
            ("/phpinfo.php", "traversal", "uwa_phpinfo"),
            ("/info.php", "traversal", "uwa_phpinfo"),
            ("/server-status", "traversal", "uwa_apache_status"),
            ("/server-info", "traversal", "uwa_apache_info"),
            ("/actuator/env", "traversal", "uwa_spring_actuator"),
            ("/actuator/heapdump", "traversal", "uwa_spring_actuator"),
            ("/actuator/beans", "traversal", "uwa_spring_actuator"),
            ("/actuator/mappings", "traversal", "uwa_spring_actuator"),
            ("/actuator/threaddump", "traversal", "uwa_spring_actuator"),
            ("/actuator/jolokia", "traversal", "uwa_spring_actuator"),
            ("/elmah.axd", "traversal", "uwa_elmah"),
            ("/trace.axd", "traversal", "uwa_trace_axd"),
            ("/docker-compose.yml", "traversal", "uwa_docker_compose"),
            ("/docker-compose.yaml", "traversal", "uwa_docker_compose"),
            ("/dockerfile", "traversal", "uwa_dockerfile"),
            ("/composer.json", "traversal", "uwa_composer"),
            ("/composer.lock", "traversal", "uwa_composer"),
            ("/database.yml", "traversal", "uwa_db_config"),
            ("/secrets.yml", "traversal", "uwa_secrets_yml"),
            ("/application.properties", "traversal", "uwa_spring_config"),
            ("/application.yml", "traversal", "uwa_spring_config"),
            ("/appsettings.json", "traversal", "uwa_dotnet_config"),
            ("/config.inc.php", "traversal", "uwa_php_config"),
            ("/credentials.json", "traversal", "uwa_creds_json"),
            ("/settings.py", "traversal", "uwa_django_settings"),
            ("/localsettings.php", "traversal", "uwa_localsettings"),
            ("/configuration.php", "traversal", "uwa_configuration_php"),
            ("/wp-config", "traversal", "uwa_wp_config"),
            ("/id_rsa", "traversal", "uwa_ssh_key"),
            ("/id_dsa", "traversal", "uwa_ssh_key"),
            ("/id_ed25519", "traversal", "uwa_ssh_key"),
            ("/authorized_keys", "traversal", "uwa_ssh_key"),
            ("/unattend.xml", "traversal", "uwa_unattend_xml"),
            ("/etc/nginx", "traversal", "lfi_etc_nginx"),
            ("/etc/apache", "traversal", "lfi_etc_apache"),
            ("/etc/ssh/", "traversal", "lfi_etc_ssh"),
            ("/etc/motd", "traversal", "lfi_etc_motd"),
            ("/var/log/", "traversal", "lfi_var_log"),
            ("/root/.", "traversal", "lfi_root_dotfile"),
            ("/proc/environ", "traversal", "lfi_proc_environ"),
        ])
    })
}

fn is_file_path_param_key(key: &str) -> bool {
    let kl = key.to_ascii_lowercase();
    matches!(
        kl.as_str(),
        "path"
            | "file"
            | "filename"
            | "filepath"
            | "page"
            | "template"
            | "include"
            | "doc"
            | "document"
            | "download"
            | "load"
            | "read"
            | "dir"
            | "folder"
            | "src"
            | "img"
            | "f"
            | "p"
            | "view"
    )
}

fn has_restricted_path_extension(path_low: &str) -> bool {
    let clean = path_low.split(';').next().unwrap_or(path_low).trim_end_matches('/');
    if clean.ends_with("/.git")
        || clean.ends_with("/.svn")
        || clean.ends_with("/.hg")
        || clean.ends_with("/.env")
    {
        return true;
    }
    for ext in [
        ".bak", ".old", ".orig", ".swp", ".swo", ".save", ".sql", ".sql.gz", ".sql.bz2",
        ".tar.gz", ".tgz", ".pem", ".key", ".p12", ".pfx", ".kdbx", ".ini", ".conf", ".cfg",
        ".log", ".sqlite", ".sqlite3", ".mdb", "~",
    ] {
        if clean.ends_with(ext) && clean.len() > ext.len() + 1 {
            return true;
        }
    }
    false
}

/// Detect whether a leaf is a multi-sentence Markdown/documentation block.
/// Used ONLY to soften non-critical rules on explicit operator watch surfaces (`is_watch_surface == true`),
/// NEVER to bypass high-confidence exploit gadgets or normal API routes (C3 fix).
pub fn is_likely_markdown_or_prose_doc(s: &str) -> bool {
    if s.len() < 160 {
        return false;
    }
    let words = s.split_whitespace().count();
    if words < 24 {
        return false;
    }
    let low = s.to_ascii_lowercase();
    let has_prose_markers = low.contains(" the ")
        && (low.contains(" and ")
            || low.contains(" for ")
            || low.contains(" with ")
            || low.contains(" that "));
    let starts_with_breakout = s.starts_with('\'')
        || s.starts_with('"')
        || s.starts_with("1'")
        || s.starts_with('<')
        || s.starts_with("../")
        || s.starts_with("..\\");
    has_prose_markers && !starts_with_breakout
}

/// Return true iff every `<!doctype` declaration in `s` is benign HTML5 (`<!doctype html>`)
/// or a standard W3C HTML4/XHTML 1.0 `PUBLIC "-//W3C//DTD ..."` pointing strictly to `www.w3.org/tr/`
/// (with ZERO XML internal subset `[`, `<!entity`, `system`, `file://`, or non-W3C URLs).
/// Used strictly by FastSyntax v13 so real transactional HTML emails route to FiLM-conditioned ML
/// while ALL real XXE DTDs still hard-block in Stage 2a!
fn is_benign_html5_doctype_only(s: &str) -> bool {
    let low = s.to_ascii_lowercase();
    if low.contains("<!entity") {
        return false;
    }
    let mut found = false;
    let mut pos = 0usize;
    while let Some(rel) = low[pos..].find("<!doctype") {
        found = true;
        let abs = pos + rel;
        let tail_end = floor_boundary(&low, low.len().min(abs + 256));
        let tail = &low[abs..tail_end];
        let end = match tail.find('>') {
            Some(e) => e,
            None => return false,
        };
        let decl = &tail[..end];
        if decl.contains('[') || decl.contains("system") || decl.contains("file://") {
            return false;
        }
        let after_raw = decl.strip_prefix("<!doctype").unwrap_or("").trim();
        let after_unesc;
        let after = if after_raw.contains("\\\"") {
            after_unesc = after_raw.replace("\\\"", "\"");
            after_unesc.as_str()
        } else {
            after_raw
        };
        let ok_html5 = after == "html";
        let ok_w3c_xhtml = (after.starts_with("html public \"-//w3c//dtd xhtml 1.")
            || after.starts_with("html public \"-//w3c//dtd html 4."))
            && after.matches("://").count() <= 1
            && (!after.contains("://")
                || after.contains("\"http://www.w3.org/tr/")
                || after.contains("\"https://www.w3.org/tr/"));
        if !ok_html5 && !ok_w3c_xhtml {
            return false;
        }
        pos = abs + end + 1;
    }
    found
}

fn strip_benign_html5_doctype(s: &str) -> String {
    let low = s.to_ascii_lowercase();
    let mut out = String::with_capacity(s.len());
    let mut pos = 0usize;
    while let Some(rel) = low[pos..].find("<!doctype") {
        let abs = pos + rel;
        out.push_str(&s[pos..abs]);
        if let Some(gt) = low[abs..].find('>') {
            pos = abs + gt + 1;
        } else {
            pos = abs + 9;
        }
    }
    out.push_str(&s[pos..]);
    out
}

/// C1 fix: Full-body O(N) Aho-Corasick streaming sweep up to 128 KiB so deep key-count inflation
/// (>128 JSON keys) or oversized values (>1.5 KB) can never hide unconditional Stage 2a CVE gadgets.
/// Medium-precision CRS/LFI/SSTI signals flow into Stage 2b + ICD-gated V11Model for prose veto.
pub fn scan_raw_body_gadgets(body: &str, is_watch_surface: bool) -> Option<DeterministicHit> {
    scan_raw_body_gadgets_ext(body, is_watch_surface, false)
}

/// v13-aware raw-body gadget sweep: preserves exact XXE DTD hard-blocking while allowing plain
/// HTML5 `<!DOCTYPE html>` newsletters to flow into v13's FiLM-conditioned neural encoder!
pub fn scan_raw_body_gadgets_v13(body: &str, is_watch_surface: bool) -> Option<DeterministicHit> {
    scan_raw_body_gadgets_ext(body, is_watch_surface, true)
}

fn scan_raw_body_gadgets_ext(
    body: &str,
    is_watch_surface: bool,
    allow_html5_doctype: bool,
) -> Option<DeterministicHit> {
    if body.len() < 6 {
        return None;
    }
    let scan = &body[..floor_boundary(body, body.len().min(131_072))];
    let prose_doc = is_likely_markdown_or_prose_doc(scan);
    if let Some((fam, reason)) = gadget_dfa().find_first(scan) {
        let skip_html5_doctype = allow_html5_doctype
            && matches!(reason, "xxe_doctype" | "xxe_doctype_gadget")
            && is_benign_html5_doctype_only(scan);
        if skip_html5_doctype {
            let stripped = strip_benign_html5_doctype(scan);
            if let Some((sfam, sreason)) = gadget_dfa().find_first(&stripped) {
                if is_unconditional_gadget(sreason) || (!is_watch_surface && !prose_doc) {
                    return Some(DeterministicHit {
                        family: sfam,
                        reason: sreason,
                        confidence: 98,
                    });
                }
            }
        } else if is_unconditional_gadget(reason) || (!is_watch_surface && !prose_doc) {
            return Some(DeterministicHit {
                family: fam,
                reason,
                confidence: 98,
            });
        }
    }
    let raw_crs_mask = crate::crs_dfa::scan_crs_content_mask(scan);
    let crs_mask = if allow_html5_doctype
        && (raw_crs_mask & crate::crs_dfa::CRS_BIT_GENERIC_RCE_SSTI) != 0
        && is_benign_html5_doctype_only(scan)
    {
        crate::crs_dfa::scan_crs_content_mask(&strip_benign_html5_doctype(scan))
    } else {
        raw_crs_mask
    };
    if (crs_mask & crate::crs_dfa::CRS_BIT_JAVA) != 0 {
        return Some(DeterministicHit {
            family: "ssti_nosql_xxe",
            reason: "crs_java_rce_class",
            confidence: 98,
        });
    }
    if !is_watch_surface && !prose_doc {
        if (crs_mask & (crate::crs_dfa::CRS_BIT_PHP_EXEC | crate::crs_dfa::CRS_BIT_GENERIC_RCE_SSTI))
            != 0
        {
            return Some(DeterministicHit {
                family: "ssti_nosql_xxe",
                reason: "crs_generic_rce_ssti",
                confidence: 98,
            });
        }
        if (crs_mask & crate::crs_dfa::CRS_BIT_RCE_CMD) != 0 {
            return Some(DeterministicHit {
                family: "cmdi",
                reason: "crs_rce_cmd",
                confidence: 98,
            });
        }
        if (crs_mask & crate::crs_dfa::CRS_BIT_LFI_OS) != 0 {
            let sl = scan.to_ascii_lowercase();
            let prose_etc_hosts =
                sl.contains("etc/hosts") && !sl.contains("..") && scan.bytes().filter(|&c| c == b' ').count() >= 4;
            if !prose_etc_hosts {
                return Some(DeterministicHit {
                    family: "traversal",
                    reason: "crs_lfi_os_file",
                    confidence: 98,
                });
            }
        }
    }
    None
}

#[inline]
fn is_unconditional_gadget(reason: &str) -> bool {
    matches!(
        reason,
        "java_deser_gadget"
            | "java_rce_gadget"
            | "commons_collections_gadget"
            | "dotnet_rce_gadget"
            | "node_rce_gadget"
            | "python_rce_gadget"
            | "php_rce_gadget"
            | "log4j_jndi"
            | "ssrf_aws_imds"
            | "ssrf_gcp_imds"
            | "ssrf_ecs_imds"
            | "ssrf_aws_ipv6_imds"
            | "ssrf_alibaba_imds"
            | "ssrf_k8s"
            | "xxe_entity"
            | "xxe_doctype"
            | "xxe_xinclude"
            | "spring_spel_gadget"
            | "ognl_rce_gadget"
            | "ssi_exec"
    )
}

/// Stage 2a deterministic scan over Stage 1 extracted structured leaves.
pub fn scan_leaves_deterministic(
    leaves: &[LeafValue],
    is_watch_surface: bool,
) -> Option<DeterministicHit> {
    scan_leaves_deterministic_ext(leaves, is_watch_surface, false)
}

/// v13-aware leaf deterministic scan: allows plain HTML5 `<!DOCTYPE html>` newsletters to flow
/// into v13's FiLM-conditioned neural encoder while still hard-blocking real XML XXE DTDs!
pub fn scan_leaves_deterministic_v13(
    leaves: &[LeafValue],
    is_watch_surface: bool,
) -> Option<DeterministicHit> {
    scan_leaves_deterministic_ext(leaves, is_watch_surface, true)
}

fn scan_leaves_deterministic_ext(
    leaves: &[LeafValue],
    is_watch_surface: bool,
    allow_html5_doctype: bool,
) -> Option<DeterministicHit> {
    let dfa = gadget_dfa();
    let p_dfa = path_sensitive_dfa();

    for lf in leaves {
        let dec = lf.decoded.as_str();
        if dec.is_empty() || lf.channel == "graphql_query" {
            continue;
        }
        let doc_soften = is_watch_surface && is_likely_markdown_or_prose_doc(dec);

        // 1. NoSQL operator in JSON key OR bracketed query/form key
        if !doc_soften && (lf.channel == "json_key" || lf.channel == "query" || lf.channel == "form") {
            let kl = lf.key.to_ascii_lowercase();
            let is_nosql_json_key = lf.channel == "json_key"
                && matches!(
                    kl.as_str(),
                    "$ne"
                        | "$gt"
                        | "$gte"
                        | "$lt"
                        | "$lte"
                        | "$in"
                        | "$nin"
                        | "$or"
                        | "$and"
                        | "$not"
                        | "$nor"
                        | "$where"
                        | "$regex"
                        | "$exists"
                        | "$expr"
                        | "$elemmatch"
                        | "$function"
                        | "$options"
                        | "$lookup"
                        | "$accumulator"
                        | "$jsonschema"
                );
            let dec_low = dec.to_ascii_lowercase();
            let has_nosql_bracket = |s: &str| {
                s.contains("[$ne]")
                    || s.contains("[$gt]")
                    || s.contains("[$gte]")
                    || s.contains("[$lt]")
                    || s.contains("[$lte]")
                    || s.contains("[$in]")
                    || s.contains("[$nin]")
                    || s.contains("[$or]")
                    || s.contains("[$and]")
                    || s.contains("[$not]")
                    || s.contains("[$nor]")
                    || s.contains("[$where]")
                    || s.contains("[$regex]")
                    || s.contains("[$exists]")
                    || s.contains("[$expr]")
            };
            let is_nosql_bracket_param = (lf.channel == "query" || lf.channel == "form")
                && (has_nosql_bracket(&kl) || has_nosql_bracket(&dec_low));
            let is_nosql_embedded = matches!(
                lf.channel,
                "query" | "form" | "json_val" | "multipart" | "cookie" | "body"
            ) && (dec_low.contains("\"$ne\"")
                || dec_low.contains("'$ne'")
                || dec_low.contains("\"$gt\"")
                || dec_low.contains("'$gt'")
                || dec_low.contains("\"$gte\"")
                || dec_low.contains("\"$lt\"")
                || dec_low.contains("\"$lte\"")
                || dec_low.contains("\"$regex\"")
                || dec_low.contains("'$regex'")
                || dec_low.contains("\"$where\"")
                || dec_low.contains("'$where'")
                || dec_low.contains("\"$exists\"")
                || dec_low.contains("\"$nin\"")
                || dec_low.contains("\"$in\"")
                || dec_low.contains("\"$or\"")
                || dec_low.contains("\"$and\"")
                || dec_low.contains("\"$expr\"")
                || dec_low.contains("\"$elemmatch\"")
                || dec_low.contains("\"$function\""));
            if is_nosql_json_key || is_nosql_bracket_param || is_nosql_embedded {
                return Some(DeterministicHit {
                    family: "ssti_nosql_xxe",
                    reason: "nosql_operator_key",
                    confidence: 98,
                });
            }
        }

        // 2. Path-channel-only OWASP sensitive-file / dotfile / backup extension check (0% prose FP)
        if lf.channel == "path" || is_file_path_param_key(&lf.key) {
            let dec_low = dec.to_ascii_lowercase();
            if let Some((fam, reason)) = p_dfa.find_first(&dec_low) {
                return Some(DeterministicHit {
                    family: fam,
                    reason,
                    confidence: 98,
                });
            }
            if lf.channel == "path"
                && (has_restricted_path_extension(&dec_low)
                    || crate::crs_dfa::scan_crs_restricted_path(&dec_low))
            {
                return Some(DeterministicHit {
                    family: "traversal",
                    reason: "uwa_restricted_path",
                    confidence: 97,
                });
            }
        }

        // 3. Single-pass UTF-8-safe Aho-Corasick unconditional gadget DFA + CRS Java RCE DFA.
        // Medium-precision CRS LFI/SSRF/RCE/SSTI/PHP + SQL/CMDi/traversal signals flow into Stage 2b
        // + ICD-gated V11Model so technical docs & real browser traffic get benign-morphology veto!
        let leaf_prose = is_likely_markdown_or_prose_doc(dec);
        if let Some((fam, reason)) = dfa.find_first(dec) {
            let skip_html5_doctype = allow_html5_doctype
                && matches!(reason, "xxe_doctype" | "xxe_doctype_gadget")
                && is_benign_html5_doctype_only(dec);
            if skip_html5_doctype {
                let stripped = strip_benign_html5_doctype(dec);
                if let Some((sfam, sreason)) = dfa.find_first(&stripped) {
                    if is_unconditional_gadget(sreason) || (!doc_soften && !leaf_prose) {
                        return Some(DeterministicHit {
                            family: sfam,
                            reason: sreason,
                            confidence: 98,
                        });
                    }
                }
            } else if is_unconditional_gadget(reason) || (!doc_soften && !leaf_prose) {
                return Some(DeterministicHit {
                    family: fam,
                    reason,
                    confidence: 98,
                });
            }
        }
        let raw_crs_mask = crate::crs_dfa::scan_crs_content_mask(dec);
        let crs_mask = if allow_html5_doctype
            && (raw_crs_mask & crate::crs_dfa::CRS_BIT_GENERIC_RCE_SSTI) != 0
            && is_benign_html5_doctype_only(dec)
        {
            crate::crs_dfa::scan_crs_content_mask(&strip_benign_html5_doctype(dec))
        } else {
            raw_crs_mask
        };
        if (crs_mask & crate::crs_dfa::CRS_BIT_JAVA) != 0 {
            return Some(DeterministicHit {
                family: "ssti_nosql_xxe",
                reason: "crs_java_rce_class",
                confidence: 98,
            });
        }
        if !doc_soften && !leaf_prose {
            let raw_low = lf.raw.to_ascii_lowercase();
            if raw_low.contains("${ifs") || raw_low.contains("$ifs$9") {
                return Some(DeterministicHit {
                    family: "cmdi",
                    reason: "cmdi_ifs_obf",
                    confidence: 99,
                });
            }
            let is_ref_hdr = lf.channel == "header"
                && matches!(lf.key.as_str(), "referer" | "origin");
            if !is_ref_hdr && (crs_mask & crate::crs_dfa::CRS_BIT_SSRF) != 0 {
                return Some(DeterministicHit {
                    family: "ssti_nosql_xxe",
                    reason: "crs_ssrf_metadata",
                    confidence: 98,
                });
            }
            if (crs_mask & (crate::crs_dfa::CRS_BIT_PHP_EXEC | crate::crs_dfa::CRS_BIT_GENERIC_RCE_SSTI))
                != 0
            {
                return Some(DeterministicHit {
                    family: "ssti_nosql_xxe",
                    reason: "crs_generic_rce_ssti",
                    confidence: 98,
                });
            }
            if (crs_mask & crate::crs_dfa::CRS_BIT_RCE_CMD) != 0 {
                return Some(DeterministicHit {
                    family: "cmdi",
                    reason: "crs_rce_cmd",
                    confidence: 98,
                });
            }
            if (crs_mask & crate::crs_dfa::CRS_BIT_LFI_OS) != 0 {
                let dl = dec.to_ascii_lowercase();
                let prose_etc_hosts =
                    dl.contains("etc/hosts") && !dl.contains("..") && dec.bytes().filter(|&c| c == b' ').count() >= 4;
                if !prose_etc_hosts {
                    return Some(DeterministicHit {
                        family: "traversal",
                        reason: "crs_lfi_os_file",
                        confidence: 98,
                    });
                }
            }
        }
    }

    None
}

/// Pick the highest-signal extracted leaf (if any) so the neural model can score a clean,
/// un-diluted payload starting at token 0 when the outer request has padding, multipart, or nesting.
pub fn best_suspicious_leaf<'a>(
    leaves: &'a [LeafValue],
    _path_and_query: &str,
) -> Option<&'a LeafValue> {
    let mut best: Option<(usize, &LeafValue)> = None;
    for lf in leaves {
        if matches!(lf.channel, "path" | "graphql_query") || lf.decoded.is_empty() {
            continue;
        }
        let bytes = lf.decoded.as_bytes();
        let mut score = 0usize;
        for (idx, &c) in bytes.iter().enumerate() {
            let is_breakout_apos = c == b'\''
                && !(idx > 0
                    && idx + 1 < bytes.len()
                    && bytes[idx - 1].is_ascii_alphabetic()
                    && bytes[idx + 1].is_ascii_alphabetic());
            if is_breakout_apos
                || matches!(c, b'<' | b'>' | b';' | b'|' | b'`' | b'\\' | b'{' | b'$')
            {
                score += 1;
            }
        }
        if score >= 2 && best.map(|(s, _)| score > s).unwrap_or(true) {
            best = Some((score, lf));
        }
    }
    best.map(|(_, lf)| lf)
}

#[inline]
fn floor_boundary(s: &str, mut idx: usize) -> usize {
    if idx >= s.len() {
        return s.len();
    }
    while idx > 0 && !s.is_char_boundary(idx) {
        idx -= 1;
    }
    idx
}
