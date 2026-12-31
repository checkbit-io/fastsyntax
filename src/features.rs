//! Zero-allocation Canonicalizer, Structural Security Tokenizer, and Fast Pre-Gate
//! (`checkbit_syntax::features`).
//!
//! v10 Adversarial Audit Hardening:
//! - 128 KiB body scanning (`MAX_BODY_SCAN_BYTES = 131_072`), matching ModSecurity/Coraza defaults
//! - Peak-density chunk windowing (`select_body_window_with_boundary`) closes the 2.2 KB valid-JSON
//!   early-apostrophe padding bypass (never locks onto byte `< 256` when denser syntax lies later)
//! - Exact RFC 7578 multipart boundary gating (closes leading-`--` non-multipart bypass)
//! - Strictly linear O(N) Pass 6 (`/* ... */`) and `strip_benign_ua_parens` (zero quadratic DoS)
//! - Case-insensitive HTML named entities + arbitrary leading-zero numeric entities + Pass 4 UTF-8
//!   confusable pre-gate triggers
//! - All 16 Stage 2b semantic micro-lexer AST scalars wired live across structured leaves
//!   (including `scalars[31]` open_redirect_trick and `scalars[33]` graphql_abuse)

/// Number of discrete structural tokens in the security vocabulary.
pub const VOCAB_SIZE: usize = 64;
/// Maximum sequence length fed into the 3-block Dilated Causal GLU-TCN.
pub const MAX_SEQ_LEN: usize = 128;
/// Number of signed multi-scale char n-gram (3-gram + 4-gram) hash buckets.
pub const TRIGRAM_BUCKETS: usize = 1024;
/// Number of explicit structural-context + 16 live semantic micro-lexer AST scalar features.
pub const SCALAR_DIM: usize = 36;

/// Maximum body bytes scanned for padding-evasion attacks (`128 KiB`, matching ModSecurity/Coraza).
pub const MAX_BODY_SCAN_BYTES: usize = 131_072;

// Compact structural token IDs (0 = PAD, 1..63 = security-meaningful symbols & context markers)
pub const TOK_PAD: u8 = 0;
pub const TOK_CTX_QUERY: u8 = 1;
pub const TOK_CTX_PATH: u8 = 2;
pub const TOK_CTX_JSON_PROSE: u8 = 3;
pub const TOK_CTX_JSON_STRUCT: u8 = 4;
pub const TOK_WORD: u8 = 5;
pub const TOK_NUM: u8 = 6;
pub const TOK_APOS_IN_WORD: u8 = 7;
pub const TOK_QUOTE_S: u8 = 8;
pub const TOK_QUOTE_D: u8 = 9;
pub const TOK_SEMI: u8 = 10;
pub const TOK_COMMENT_DASH: u8 = 11;
pub const TOK_COMMENT_BLOCK: u8 = 12;
pub const TOK_COMMENT_HASH: u8 = 13;
pub const TOK_EQ: u8 = 14;
pub const TOK_CMP_OP: u8 = 15;
pub const TOK_LT: u8 = 16;
pub const TOK_GT: u8 = 17;
pub const TOK_LPAREN: u8 = 18;
pub const TOK_RPAREN: u8 = 19;
pub const TOK_BACKTICK: u8 = 20;
pub const TOK_TRAVERSAL: u8 = 21;
pub const TOK_SHELL_PIPE: u8 = 22;
pub const TOK_SHELL_SUB: u8 = 23;
pub const TOK_TEMPLATE: u8 = 24;
pub const TOK_NOSQL_OP: u8 = 25;
pub const TOK_SQL_SELECT: u8 = 26;
pub const TOK_SQL_UNION: u8 = 27;
pub const TOK_SQL_FROM: u8 = 28;
pub const TOK_SQL_WHERE: u8 = 29;
pub const TOK_SQL_LOGIC: u8 = 30;
pub const TOK_SQL_DANGER: u8 = 31;
pub const TOK_SQL_TAUT_EQ: u8 = 32;
pub const TOK_XSS_TAG: u8 = 33;
pub const TOK_XSS_EVENT: u8 = 34;
pub const TOK_XSS_CALL: u8 = 35;
pub const TOK_PATH_SENSITIVE: u8 = 36;
pub const TOK_CMD_BIN: u8 = 37;
pub const TOK_XXE_KW: u8 = 38;
pub const TOK_PROSE_STOPWORD: u8 = 39;
pub const TOK_PROSE_PUNCT: u8 = 40;
pub const TOK_SLASH: u8 = 41;
pub const TOK_URL_ENC_DEPTH: u8 = 42;
pub const TOK_STAR: u8 = 43;
pub const TOK_BACKSLASH: u8 = 44;
pub const TOK_COLON: u8 = 45;
pub const TOK_NULL_BYTE: u8 = 46;
pub const TOK_SQL_ORDER_LIMIT: u8 = 47;
pub const TOK_SSTI_OBJ: u8 = 48;
pub const TOK_HEX_LIT: u8 = 49;
pub const TOK_CTX_HEADER: u8 = 50;
pub const TOK_JNDI: u8 = 51;
pub const TOK_BREAKOUT_PROSE: u8 = 52;
pub const TOK_CTX_ID_FIELD: u8 = 53;
pub const TOK_DOTFILE_SECRET: u8 = 54;
pub const TOK_SSRF_META: u8 = 55;
pub const TOK_CODE_FENCE: u8 = 56;
pub const TOK_MID_SENTENCE_EX: u8 = 57;
pub const TOK_DOC_ROUTE: u8 = 58;
pub const TOK_NEWLINE_SEP: u8 = 59;

/// Decoded request representation + extracted features ready for the GLU-TCN.
#[derive(Clone, Debug)]
pub struct ExtractedRequest {
    pub tokens: [u8; MAX_SEQ_LEN],
    pub seq_len: usize,
    pub trigrams: [f32; TRIGRAM_BUCKETS],
    pub scalars: [f32; SCALAR_DIM],
    pub pregate_triggered: bool,
}

/// Fast strictly-linear canonicalizer defeating:
/// 1. Multi-pass RFC 3986 URL encoding (`%2527`, `%EF%BC%87`) preserving UTF-8 bytes & `\n`/`\r`
/// 2. JSON `\uXXXX` escapes (both `\u00XX` ASCII and `\uFFXX` fullwidth / confusable)
/// 3. Fullwidth NFKC & confusable Unicode homoglyphs (`＇`, `＜`, `＞`, `＝`, `；`, `∕`, `∖`)
/// 4. HTML numeric (`&#x61;`, `&#00000097;`, `&#x61`) & case-insensitive named entities (`&LT;`, `&Colon;`)
/// 5. MySQL versioned (`/*!50000UNION*/`) and inline word-splitting (`UN/**/ION`) comments (O(N))
/// 6. Shell `${IFS}` / `$IFS$9` whitespace substitution
pub fn canonicalize_http_input(input: &str, max_len: usize) -> (String, usize) {
    let mut enc_hits = 0usize;
    let slice = if input.len() > max_len {
        let mut cut = max_len;
        while cut > 0 && !input.is_char_boundary(cut) {
            cut -= 1;
        }
        &input[..cut]
    } else {
        input
    };

    // Pass 1..2: RFC 3986 UTF-8-preserving double URL decoding + IIS %uXXXX decoding FIRST
    let mut cur = slice.to_string();
    for pass in 0..2 {
        let b = cur.as_bytes();
        let has_plus_form = cur.contains('=') && !cur.trim_start().starts_with('{');
        if !b.contains(&b'%') && !(has_plus_form && b.contains(&b'+')) {
            break;
        }
        let mut raw: Vec<u8> = Vec::with_capacity(b.len());
        let mut i = 0usize;
        let mut changed = false;
        while i < b.len() {
            if b[i] == b'%'
                && i + 5 < b.len()
                && (b[i + 1] == b'u' || b[i + 1] == b'U')
                && b[i + 2..i + 6].iter().all(|c| c.is_ascii_hexdigit())
            {
                if let Ok(code) = u32::from_str_radix(&cur[i + 2..i + 6], 16) {
                    if let Some(ch) = char::from_u32(code) {
                        if ch != '\0' {
                            let mut utf8_buf = [0u8; 4];
                            raw.extend_from_slice(ch.encode_utf8(&mut utf8_buf).as_bytes());
                            enc_hits += 1;
                            i += 6;
                            changed = true;
                            continue;
                        }
                    }
                }
            }
            if b[i] == b'%' && i + 2 < b.len() {
                if let (Some(h), Some(l)) = (hex_val(b[i + 1]), hex_val(b[i + 2])) {
                    let ch = (h << 4) | l;
                    let is_obf_hit = if pass == 0 {
                        matches!(
                            ch,
                            b'\'' | b'<' | b'>' | b';' | b'\\' | b'|' | b'`' | b'$' | 0 | 9 | 10 | 11 | 12 | 13 | 0xEF | 0xE2
                        )
                    } else {
                        matches!(
                            ch,
                            b'\'' | b'"' | b'<' | b'>' | b';' | b'/' | b'\\' | b'.' | b'|' | b'$' | b'(' | b')' | b'-' | 0 | 9 | 10 | 11 | 12 | 13 | 0xEF | 0xE2
                        )
                    };
                    if is_obf_hit {
                        enc_hits += 1;
                    }
                    if matches!(ch, 9 | 11 | 12) {
                        raw.push(b' ');
                    } else {
                        raw.push(ch);
                    }
                    i += 3;
                    changed = true;
                    continue;
                }
            }
            if b[i] == b'+' && has_plus_form {
                raw.push(b' ');
                i += 1;
                continue;
            }
            raw.push(b[i]);
            i += 1;
        }
        cur = String::from_utf8_lossy(&raw).into_owned();
        if !changed {
            break;
        }
    }

    // Pass 3: JSON `\uXXXX` and JS/SQL/Shell `\xHH` hex escape decoding
    if cur.contains("\\u") || cur.contains("\\U") || cur.contains("\\x") || cur.contains("\\X") {
        let mut dec = String::with_capacity(cur.len());
        let b = cur.as_bytes();
        let mut i = 0usize;
        while i < b.len() {
            if b[i] == b'\\'
                && i + 5 < b.len()
                && (b[i + 1] == b'u' || b[i + 1] == b'U')
                && b[i + 2..i + 6].iter().all(|c| c.is_ascii_hexdigit())
            {
                if let Ok(code) = u32::from_str_radix(&cur[i + 2..i + 6], 16) {
                    if let Some(ch) = char::from_u32(code) {
                        if ch != '\0' {
                            dec.push(ch);
                            enc_hits += 1;
                            i += 6;
                            continue;
                        }
                    }
                }
            }
            if b[i] == b'\\'
                && i + 3 < b.len()
                && (b[i + 1] == b'x' || b[i + 1] == b'X')
                && b[i + 2].is_ascii_hexdigit()
                && b[i + 3].is_ascii_hexdigit()
            {
                if let Ok(code) = u8::from_str_radix(&cur[i + 2..i + 4], 16) {
                    if (0x20..=0x7e).contains(&code) || matches!(code, 9 | 10 | 13) {
                        dec.push(code as char);
                        enc_hits += 1;
                        i += 4;
                        continue;
                    }
                }
            }
            let ch = cur[i..].chars().next().unwrap_or(' ');
            dec.push(ch);
            i += ch.len_utf8();
        }
        cur = dec;
    }

    // Pass 4: Fullwidth & Confusable Unicode ASCII homoglyph folding
    if !cur.is_ascii() {
        let mut folded = String::with_capacity(cur.len());
        for ch in cur.chars() {
            let code = ch as u32;
            if (0xFF01..=0xFF5E).contains(&code) {
                folded.push((code - 0xFF01 + 0x21) as u8 as char);
                enc_hits += 1;
            } else {
                match ch {
                    '\u{3000}' | '\u{00A0}' => {
                        folded.push(' ');
                        enc_hits += 1;
                    }
                    '\u{2215}' | '\u{2044}' => {
                        folded.push('/');
                        enc_hits += 1;
                    }
                    '\u{2216}' | '\u{FE68}' => {
                        folded.push('\\');
                        enc_hits += 1;
                    }
                    '\u{FE64}' => {
                        folded.push('<');
                        enc_hits += 1;
                    }
                    '\u{FE65}' => {
                        folded.push('>');
                        enc_hits += 1;
                    }
                    '\u{FE66}' => {
                        folded.push('=');
                        enc_hits += 1;
                    }
                    '\u{FE54}' => {
                        folded.push(';');
                        enc_hits += 1;
                    }
                    _ => folded.push(ch),
                }
            }
        }
        cur = folded;
    }

    // Pass 5: HTML numeric (arbitrary leading zeros) + case-insensitive named entities
    if cur.contains('&') {
        let mut dec = String::with_capacity(cur.len());
        let b = cur.as_bytes();
        let mut i = 0usize;
        while i < b.len() {
            if b[i] == b'&' && i + 2 < b.len() {
                if b[i + 1] == b'#' {
                    let is_hex = i + 2 < b.len() && (b[i + 2] == b'x' || b[i + 2] == b'X');
                    let raw_start = if is_hex { i + 3 } else { i + 2 };
                    // Skip arbitrary leading zeros (`&#000000000097;`)
                    let mut sig_start = raw_start;
                    while sig_start < b.len()
                        && sig_start - raw_start < 16
                        && b[sig_start] == b'0'
                    {
                        sig_start += 1;
                    }
                    let mut end = sig_start;
                    while end < b.len()
                        && end - sig_start < 8
                        && b[end] != b';'
                        && ((is_hex && b[end].is_ascii_hexdigit())
                            || (!is_hex && b[end].is_ascii_digit()))
                    {
                        end += 1;
                    }
                    let has_semi = end < b.len() && b[end] == b';';
                    let total_digits = end - raw_start;
                    if total_digits > 0 && (has_semi || total_digits >= 2) {
                        let num_str = if end > sig_start {
                            &cur[sig_start..end]
                        } else {
                            "0"
                        };
                        let parsed = if is_hex {
                            u32::from_str_radix(num_str, 16).ok()
                        } else {
                            num_str.parse::<u32>().ok()
                        };
                        if let Some(code) = parsed {
                            if (0x20..=0x7e).contains(&code) {
                                dec.push(code as u8 as char);
                                enc_hits += 1;
                                i = if has_semi { end + 1 } else { end };
                                continue;
                            } else if matches!(code, 9 | 10 | 13) {
                                enc_hits += 1;
                                i = if has_semi { end + 1 } else { end };
                                continue;
                            }
                        }
                    }
                } else {
                    // Case-insensitive named HTML entities (`&LT;`, `&Colon;`, `&lbrace;`, `&NewLine;`, etc.)
                    let rem = &cur[i..];
                    let named: Option<(usize, &str)> = [
                        ("&lt;", "<"),
                        ("&gt;", ">"),
                        ("&quot;", "\""),
                        ("&apos;", "'"),
                        ("&colon;", ":"),
                        ("&lbrace;", "{"),
                        ("&rbrace;", "}"),
                        ("&lpar;", "("),
                        ("&rpar;", ")"),
                        ("&sol;", "/"),
                        ("&bsol;", "\\"),
                        ("&semi;", ";"),
                        ("&tab;", ""),
                        ("&newline;", ""),
                        ("&amp;", "&"),
                    ]
                    .iter()
                    .find_map(|&(pat, rep)| {
                        let rb = rem.as_bytes();
                        let pb = pat.as_bytes();
                        if rb.len() >= pb.len() && rb[..pb.len()].eq_ignore_ascii_case(pb) {
                            Some((pb.len(), rep))
                        } else {
                            None
                        }
                    });
                    if let Some((plen, rep)) = named {
                        dec.push_str(rep);
                        enc_hits += 1;
                        i += plen;
                        continue;
                    }
                }
            }
            let ch = cur[i..].chars().next().unwrap_or(' ');
            dec.push(ch);
            i += ch.len_utf8();
        }
        cur = dec;
    }

    // Pass 6: Strictly O(N) collapse of MySQL versioned (`/*!50000UNION*/`) & inline (`UN/**/ION`) comments
    if cur.contains("/*") && cur.contains("*/") {
        let mut out = String::with_capacity(cur.len());
        let bytes = cur.as_bytes();
        let mut i = 0usize;
        while i < bytes.len() {
            if bytes[i] == b'/' && i + 1 < bytes.len() && bytes[i + 1] == b'*' {
                if let Some(rel_end) = cur[i + 2..].find("*/") {
                    let inner = &cur[i + 2..i + 2 + rel_end];
                    enc_hits += 1;
                    if let Some(after_bang) = inner.strip_prefix('!') {
                        let kw = after_bang.trim_start_matches(|c: char| c.is_ascii_digit());
                        out.push(' ');
                        out.push_str(kw);
                        out.push(' ');
                    } else if inner.is_empty() {
                        let prev_alpha = i > 0 && bytes[i - 1].is_ascii_alphabetic();
                        let next_idx = i + 4 + rel_end;
                        let next_alpha =
                            next_idx < bytes.len() && bytes[next_idx].is_ascii_alphabetic();
                        if !(prev_alpha && next_alpha) {
                            out.push(' ');
                        } else {
                            // Preserve space when `/**/` separates complete SQL keywords (`UNION/**/SELECT`, `ORDER/**/BY`, `AND/**/SLEEP`)
                            // while still collapsing split keywords (`UN/**/ION` -> `UNION`)!
                            let mut ws = i;
                            while ws > 0 && bytes[ws - 1].is_ascii_alphabetic() {
                                ws -= 1;
                            }
                            let prev_word = cur[ws..i].to_ascii_lowercase();
                            if matches!(
                                prev_word.as_str(),
                                "select"
                                    | "union"
                                    | "from"
                                    | "where"
                                    | "order"
                                    | "group"
                                    | "by"
                                    | "having"
                                    | "or"
                                    | "and"
                                    | "xor"
                                    | "not"
                                    | "all"
                                    | "distinct"
                                    | "into"
                                    | "drop"
                                    | "delete"
                                    | "insert"
                                    | "update"
                                    | "case"
                                    | "when"
                                    | "then"
                                    | "else"
                                    | "end"
                                    | "like"
                                    | "rlike"
                                    | "regexp"
                                    | "in"
                                    | "is"
                                    | "as"
                                    | "exec"
                                    | "waitfor"
                                    | "delay"
                                    | "limit"
                                    | "offset"
                                    | "set"
                                    | "values"
                                    | "table"
                                    | "cast"
                                    | "convert"
                                    | "between"
                            ) {
                                out.push(' ');
                            }
                        }
                    } else {
                        out.push(' ');
                    }
                    i = i + 4 + rel_end;
                    continue;
                } else {
                    // No more closing `*/` anywhere in remainder: append tail in O(1) and stop!
                    out.push_str(&cur[i..]);
                    break;
                }
            }
            let ch = cur[i..].chars().next().unwrap_or(' ');
            out.push(ch);
            i += ch.len_utf8();
        }
        cur = out;
    }

    // Pass 7: Normalize shell `${IFS}` / `$IFS$9` whitespace substitution
    if cur.contains("${IFS}")
        || cur.contains("${ifs}")
        || cur.contains("$IFS$9")
        || cur.contains("$ifs$9")
    {
        cur = cur
            .replace("${IFS}", " ")
            .replace("${ifs}", " ")
            .replace("$IFS$9", " ")
            .replace("$ifs$9", " ");
        enc_hits += 1;
    }

    (cur, enc_hits)
}

#[inline]
fn hex_val(b: u8) -> Option<u8> {
    match b {
        b'0'..=b'9' => Some(b - b'0'),
        b'a'..=b'f' => Some(b - b'a' + 10),
        b'A'..=b'F' => Some(b - b'A' + 10),
        _ => None,
    }
}

/// Strip benign HTTP header framing (`Content-Type`, standard transport headers, browser OS
/// parenthetical `;` in `User-Agent`, and `;` separators between benign `Cookie` entries)
/// so standard browser requests NEVER poison `fast_pregate`, `TOK_SEMI`, or `scalars[0]`.
pub fn extract_suspicious_header_values(headers: &str) -> String {
    if headers.is_empty() {
        return String::new();
    }
    let mut out = String::new();
    for line in headers.lines().take(32) {
        let Some((hk, hv)) = line.split_once(':') else {
            continue;
        };
        let hkl = hk.trim().to_ascii_lowercase();
        let val = hv.trim();
        if val.is_empty() {
            continue;
        }
        // Content-Type differentials are already checked deterministically in Stage 0
        if hkl == "content-type" {
            continue;
        }
        if hkl == "cookie" {
            for part in val.split(';').take(32) {
                let p = part.trim();
                let cv = p
                    .split_once('=')
                    .map(|(_, v)| v.trim().trim_matches('"'))
                    .unwrap_or(p);
                if cv.is_empty() {
                    continue;
                }
                let cvl = cv.to_ascii_lowercase();
                let hard_cookie = cv.bytes().any(|b| {
                    matches!(b, b'\'' | b'<' | b'>' | b'|' | b'`' | b'$' | b'\\' | 0)
                }) || cvl.contains("../")
                    || cvl.contains("..\\")
                    || cvl.contains("{{")
                    || cvl.contains("{%")
                    || cvl.contains("() {")
                    || cvl.contains("jndi:")
                    || cvl.contains("union ")
                    || cvl.contains("select ")
                    || cvl.contains("sleep(")
                    || cvl.contains("eval(")
                    || cvl.contains("alert(")
                    || cvl.contains("whoami")
                    || cvl.contains("/etc/passwd")
                    || cvl.contains("/*")
                    || cvl.contains("<!entity")
                    || cvl.contains("%27")
                    || cvl.contains("%3c")
                    || cvl.contains("%3e")
                    || crate::sqli_fp::analyze_sqli_fingerprint(cv).0
                    || crate::sqli_fp::analyze_xss_state(cv).0;
                if hard_cookie {
                    if !out.is_empty() {
                        out.push(' ');
                    }
                    out.push_str(cv);
                }
            }
            continue;
        }
        if hkl == "user-agent" {
            let cleaned_ua = strip_benign_ua_parens(val);
            if has_trigger_bytes(&cleaned_ua) {
                if !out.is_empty() {
                    out.push(' ');
                }
                out.push_str(&cleaned_ua);
            }
            continue;
        }
        if matches!(
            hkl.as_str(),
            "host"
                | "accept"
                | "accept-language"
                | "accept-encoding"
                | "cache-control"
                | "connection"
                | "content-length"
                | "pragma"
                | "dnt"
                | "upgrade-insecure-requests"
                | "if-none-match"
                | "if-modified-since"
                | "referer"
                | "origin"
                | "priority"
                | "x-requested-with"
                | "via"
                | "range"
                | "te"
                | "etag"
                | "if-match"
                | "purpose"
                | "save-data"
                | "viewport-width"
                | "device-memory"
                | "rtt"
                | "ect"
                | "downlink"
                | "authorization"
        ) || hkl.starts_with("sec-")
        {
            let vl = val.to_ascii_lowercase();
            let has_sql_block_comment = vl
                .match_indices("/*")
                .any(|(pos, _)| pos == 0 || vl.as_bytes()[pos - 1] != b'*');
            let hard_hdr_hit = val.bytes().any(|b| {
                matches!(
                    b,
                    b'\'' | b'<' | b'>' | b'|' | b'`' | b'$' | b'{' | b'\\' | 0
                )
            }) || vl.contains("() {")
                || vl.contains("../")
                || has_sql_block_comment
                || vl.contains("--")
                || vl.contains("jndi:")
                || vl.contains("select ")
                || vl.contains("union ")
                || vl.contains("sleep(")
                || vl.contains("eval(")
                || vl.contains("whoami")
                || vl.contains("/etc/passwd");
            if hard_hdr_hit {
                if !out.is_empty() {
                    out.push(' ');
                }
                out.push_str(val);
            }
            continue;
        }
        if has_trigger_bytes(val) {
            if !out.is_empty() {
                out.push(' ');
            }
            out.push_str(val);
        }
    }
    out
}

/// Strictly O(N) stripping of benign browser OS parentheticals like `(Windows NT 10.0; Win64; x64)`.
pub fn strip_benign_ua_parens(ua: &str) -> String {
    let mut out = String::with_capacity(ua.len());
    let b = ua.as_bytes();
    let mut i = 0usize;
    while i < b.len() {
        if b[i] == b'(' {
            if let Some(rel_close) = ua[i + 1..].find(')') {
                let inner = &ua[i + 1..i + 1 + rel_close];
                let inner_low = inner.to_ascii_lowercase();
                let benign_paren = !inner.bytes().any(|c| {
                    matches!(
                        c,
                        b'\'' | b'"' | b'<' | b'>' | b'|' | b'`' | b'$' | b'{' | b'}' | b'\\' | b'%' | 0
                    )
                }) && !inner_low.contains("..")
                    && !inner_low.contains("/*")
                    && !inner_low.contains("--")
                    && !inner_low.contains("() {")
                    && !inner_low.contains("union ")
                    && !inner_low.contains("select ")
                    && !inner_low.contains("sleep(")
                    && !inner_low.contains("eval(")
                    && !inner_low.contains("alert(")
                    && !inner_low.contains("whoami")
                    && !inner_low.contains("/etc/passwd")
                    && !inner_low.contains("script");
                if benign_paren {
                    out.push(' ');
                    i = i + 2 + rel_close;
                    continue;
                }
            } else {
                // No closing `)` anywhere in remainder: append tail in O(1) and stop!
                out.push_str(&ua[i..]);
                break;
            }
        }
        let ch = ua[i..].chars().next().unwrap_or(' ');
        out.push(ch);
        i += ch.len_utf8();
    }
    out
}

/// Fast zero-allocation structural pre-gate.
/// Returns `false` for normal clean REST/JSON/browser traffic so it skips neural scoring in < 3 us.
pub fn fast_pregate(method: &str, path_and_query: &str, headers: &str, body: &str) -> bool {
    let _ = method;
    if has_trigger_bytes(path_and_query) {
        return true;
    }
    if !headers.is_empty() {
        let susp_hdr = extract_suspicious_header_values(headers);
        if !susp_hdr.is_empty() {
            return true;
        }
    }
    if body.is_empty() {
        return false;
    }
    // Benign GraphQL bodies naturally contain `($orgId: ID!)` parens; let Stage 2b lex_graphql inspect them
    // cleanly without false-tripping `fast_pregate` on standard GraphQL syntax!
    let is_gql_path = path_and_query.to_ascii_lowercase().contains("/graphql");
    if is_gql_path {
        let bl = body.to_ascii_lowercase();
        let has_gql_danger = bl.contains("__schema")
            || bl.contains("__type")
            || bl.contains("introspectionquery")
            || bl.contains('\'')
            || bl.contains('<')
            || bl.contains(';')
            || bl.contains("union ")
            || bl.contains("select ")
            || bl.contains("../")
            || bl.contains("{{")
            || bl.contains("${");
        return has_gql_danger;
    }
    let mp_boundary = crate::pipeline::extract_multipart_boundary_from_headers(headers);
    let scan_end = floor_char_boundary(body, body.len().min(MAX_BODY_SCAN_BYTES));
    find_trigger_byte_offset(&body[..scan_end], mp_boundary.as_deref()).is_some()
}

pub fn has_trigger_bytes(s: &str) -> bool {
    find_trigger_byte_offset(s, None).is_some()
}

fn find_trigger_byte_offset(s: &str, multipart_boundary: Option<&str>) -> Option<usize> {
    let b = s.as_bytes();
    let mut i = 0usize;
    while i < b.len() {
        // Skip multipart boundary lines and benign RFC 7578 part headers ONLY when Content-Type
        // explicitly declared `multipart/...; boundary=<bound>`.
        if let Some(bound) = multipart_boundary {
            if i == 0 || b[i - 1] == b'\n' {
                let mut line_end = i;
                while line_end < b.len() && b[line_end] != b'\n' {
                    line_end += 1;
                }
                let line_str = &s[i..line_end];
                let line_trim = line_str.trim_start();
                let line_low = line_trim.to_ascii_lowercase();
                let is_boundary = line_trim
                    .strip_prefix("--")
                    .map(|rest| rest.starts_with(bound))
                    .unwrap_or(false);
                let is_benign_mp_hdr = (line_low.starts_with("content-disposition:")
                    || line_low.starts_with("content-type:")
                    || line_low.starts_with("content-transfer-encoding:"))
                    && !line_trim.bytes().any(|c| {
                        matches!(
                            c,
                            b'\'' | b'<' | b'>' | b'|' | b'`' | b'$' | b'{' | b'\\' | 0
                        )
                    })
                    && !line_low.contains("..");
                if is_boundary || is_benign_mp_hdr {
                    i = if line_end < b.len() {
                        line_end + 1
                    } else {
                        line_end
                    };
                    continue;
                }
            }
        }

        let c = b[i];
        // Raw UTF-8 fullwidth homoglyphs (EF BC .. / EF BD ..) + small form variants (EF B9 ..)
        if c == 0xEF && i + 2 < b.len() && matches!(b[i + 1], 0xBC | 0xBD | 0xB9) {
            return Some(i);
        }
        // Raw UTF-8 math/fraction slash confusables (U+2044 = E2 81 84, U+2215 = E2 88 95, U+2216 = E2 88 96)
        // and CRS 934120 Unicode circled digits (①..⑨ = E2 91 A0..BF / E2 92 80..BF / E2 93 80..BF)
        if c == 0xE2
            && i + 2 < b.len()
            && ((b[i + 1] == 0x81 && b[i + 2] == 0x84)
                || (b[i + 1] == 0x88 && (b[i + 2] == 0x95 || b[i + 2] == 0x96))
                || matches!(b[i + 1], 0x91 | 0x92 | 0x93))
        {
            return Some(i);
        }
        // CRS 934120 ideographic full-stop SSRF (`127。0。0。1` = E3 80 82) ONLY after ASCII digit (0% CJK prose FP!)
        if c == 0xE3
            && i > 0
            && b[i - 1].is_ascii_digit()
            && i + 2 < b.len()
            && b[i + 1] == 0x80
            && b[i + 2] == 0x82
        {
            return Some(i);
        }
        // JSON \uXXXX unicode escapes (ASCII, fullwidth, or confusable)
        if c == b'\\'
            && i + 5 < b.len()
            && (b[i + 1] == b'u' || b[i + 1] == b'U')
            && b[i + 2..i + 6].iter().all(|x| x.is_ascii_hexdigit())
        {
            return Some(i);
        }
        match c {
            b'<' | b';' | b'|' | b'`' | b'\0' | b'^' => return Some(i),
            // `#` only for SSTI/template (`#{`, `#set(`, `#foreach(`) or SQL trailing comment (`'#`, `"#`, `)#`, `1#`)
            b'#' if (i + 1 < b.len() && (b[i + 1] == b'{' || b[i + 1] == b'('))
                || (i > 0 && matches!(b[i - 1], b'\'' | b'"' | b')' | b' ' | b'0'..=b'9') && (i + 1 == b.len() || b[i + 1] == b' ' || b[i + 1] == b'\r' || b[i + 1] == b'\n')) =>
            {
                return Some(i);
            }
            // `(` only for Shellshock `(){`/`() {`, subqueries `(select`, or syntax-adjacent `(` (`'(`, `$(`, `)(`)
            b'(' if (i + 1 < b.len()
                && ((b[i + 1] == b')' && i + 2 < b.len() && (b[i + 2] == b'{' || (b[i + 2] == b' ' && i + 3 < b.len() && b[i + 3] == b'{')))
                    || (i + 6 < b.len() && b[i + 1..i + 7].eq_ignore_ascii_case(b"select"))))
                || (i > 0 && matches!(b[i - 1], b'\'' | b'"' | b'$' | b')')) =>
            {
                return Some(i);
            }
            // Escaped quote inside JSON string (`\"`) or Windows/shell backslash (`\`)
            b'\\' => {
                // Skip harmless JSON `\n`, `\r`, `\t`, `\/`, `\"` ONLY if not followed by suspicious chars;
                // always trigger on `\x`, `\u`, `\\`, `\/`, or path/shell backslashes (`..\`, `c:\`, `c\at`)
                let next_b = if i + 1 < b.len() { b[i + 1] } else { 0 };
                let harmless_json_esc = matches!(next_b, b'n' | b'r' | b't' | b'"');
                if !harmless_json_esc {
                    return Some(i);
                }
            }
            // Ignore natural in-word apostrophes (`O'Brien`, `don't`, `l'équipe`) in fast pre-gate!
            b'\'' => {
                let in_word = i > 0
                    && i + 1 < b.len()
                    && (b[i - 1].is_ascii_alphabetic() || b[i - 1] >= 0x80)
                    && (b[i + 1].is_ascii_alphabetic() || b[i + 1] >= 0x80);
                if !in_word {
                    return Some(i);
                }
            }
            // Ignore benign numeric filter comparisons (`amount>=100`) when no `<` tag exists
            b'>' => {
                let is_num_gte = i > 0
                    && i + 2 < b.len()
                    && (b[i - 1].is_ascii_alphanumeric() || b[i - 1] == b'_')
                    && b[i + 1] == b'='
                    && b[i + 2].is_ascii_digit();
                if !is_num_gte {
                    return Some(i);
                }
            }
            // Equality/redirect/comparison triggers (`==`, `!=`, `=//`, `=/\`, `=\/`, `1=1`)
            b'=' if i + 1 < b.len()
                && (b[i + 1] == b'='
                    || (i > 0 && b[i - 1] == b'!')
                    || (i > 0 && b[i - 1].is_ascii_digit() && b[i + 1].is_ascii_digit())
                    || (i + 2 < b.len()
                        && ((b[i + 1] == b'/' && (b[i + 2] == b'/' || b[i + 2] == b'\\'))
                            || (b[i + 1] == b'\\' && b[i + 2] == b'/')))) =>
            {
                return Some(i);
            }
            b'%' if i + 2 < b.len() => {
                // IIS `%uXXXX` Unicode escape trigger
                if i + 5 < b.len()
                    && (b[i + 1] == b'u' || b[i + 1] == b'U')
                    && b[i + 2..i + 6].iter().all(|x| x.is_ascii_hexdigit())
                {
                    return Some(i);
                }
                if let (Some(h), Some(l)) = (hex_val(b[i + 1]), hex_val(b[i + 2])) {
                    let dec = (h << 4) | l;
                    if matches!(
                        dec,
                        b'\'' | b'"' | b'<' | b'>' | b';' | b'|' | b'`' | b'\\' | b'$' | b'%' | 0 | 0x0A | 0x0D | 0xC0 | 0xC1
                    ) {
                        return Some(i);
                    }
                    // Percent-encoded UTF-8 fullwidth/confusable lead bytes `%EF%BC` / `%EF%BD` / `%EF%B9` / `%E2%88`
                    if (dec == 0xEF || dec == 0xE2) && i + 5 < b.len() && b[i + 3] == b'%' {
                        if let (Some(h2), Some(l2)) = (hex_val(b[i + 4]), hex_val(b[i + 5])) {
                            let d2 = (h2 << 4) | l2;
                            if matches!(d2, 0xBC | 0xBD | 0xB9 | 0x88 | 0x81) {
                                return Some(i);
                            }
                        }
                    }
                    if dec == b'.'
                        && i + 3 < b.len()
                        && (b[i + 3] == b'.' || (b[i + 3] == b'%' && i + 5 < b.len()))
                    {
                        return Some(i);
                    }
                    if dec == b'{'
                        && i + 3 < b.len()
                        && (b[i + 3] == b'{'
                            || (b[i + 3] == b'%'
                                && i + 5 < b.len()
                                && ((b[i + 4] == b'7' && (b[i + 5] == b'b' || b[i + 5] == b'B'))
                                    || (b[i + 4] == b'2' && b[i + 5] == b'5'))))
                    {
                        return Some(i);
                    }
                }
            }
            b'-' if i + 1 < b.len() && b[i + 1] == b'-' => {
                let prev_alnum = i > 0 && (b[i - 1].is_ascii_alphanumeric() || b[i - 1] == b'_');
                let next_alnum =
                    i + 2 < b.len() && (b[i + 2].is_ascii_alphanumeric() || b[i + 2] == b'_');
                if !(prev_alnum && next_alnum) {
                    return Some(i);
                }
            }
            b'/' if i + 1 < b.len() && (b[i + 1] == b'*' || b[i + 1] == b'\\') => return Some(i),
            b'.' if i + 2 < b.len()
                && b[i + 1] == b'.'
                && (b[i + 2] == b'/' || b[i + 2] == b'\\' || b[i + 2] == b';') =>
            {
                return Some(i);
            }
            b'$' if i + 1 < b.len() && (b[i + 1] == b'(' || b[i + 1] == b'{') => {
                return Some(i);
            }
            b'%' | b'*' | b'@' if i + 1 < b.len() && b[i + 1] == b'{' => {
                return Some(i);
            }
            b'$' if i + 1 < b.len() && b[i + 1].is_ascii_alphabetic() => {
                let mut end = i + 1;
                while end < b.len() && (b[end].is_ascii_alphanumeric() || b[end] == b'_') {
                    end += 1;
                }
                let tok = s[i..end].to_ascii_lowercase();
                if matches!(
                    tok.as_str(),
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
                        | "$ifs"
                        | "$version"
                ) {
                    return Some(i);
                }
                i = end;
                continue;
            }
            b'{' if i + 1 < b.len()
                && (b[i + 1] == b'{'
                    || (b[i + 1] == b'%'
                        && !(i + 3 < b.len() && b[i + 2] == b'2' && b[i + 3] == b'2'))) =>
            {
                return Some(i);
            }
            b'&' if i + 1 < b.len() && (b[i + 1] == b'&' || b[i + 1] == b'#') => return Some(i),
            _ => {}
        }
        i += 1;
    }

    pregate_kw_dfa().find_first_pos(s)
}

struct PregateAcNode {
    next: [u16; 128],
    fail: u16,
    is_hit: bool,
}

struct PregateAcDfa {
    nodes: Vec<PregateAcNode>,
}

impl PregateAcDfa {
    fn build(patterns: &[&str]) -> Self {
        let mut nodes = vec![PregateAcNode {
            next: [0; 128],
            fail: 0,
            is_hit: false,
        }];
        for &pat in patterns {
            // Never silently truncate a non-ASCII pattern to an ASCII prefix (e.g. "127。" -> "127"!)
            if pat.bytes().any(|b| b >= 0x80) {
                continue;
            }
            let mut cur = 0usize;
            for &b in pat.as_bytes() {
                let idx = b.to_ascii_lowercase() as usize;
                if nodes[cur].next[idx] == 0 {
                    let nid = nodes.len() as u16;
                    nodes.push(PregateAcNode {
                        next: [0; 128],
                        fail: 0,
                        is_hit: false,
                    });
                    nodes[cur].next[idx] = nid;
                }
                cur = nodes[cur].next[idx] as usize;
            }
            nodes[cur].is_hit = true;
        }
        let mut q = std::collections::VecDeque::new();
        for c in 0..128 {
            let nxt = nodes[0].next[c];
            if nxt != 0 {
                q.push_back(nxt as usize);
            }
        }
        while let Some(u) = q.pop_front() {
            let f = nodes[u].fail as usize;
            nodes[u].is_hit |= nodes[f].is_hit;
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
    fn find_first_pos(&self, text: &str) -> Option<usize> {
        let mut state = 0usize;
        for (i, &b) in text.as_bytes().iter().enumerate() {
            if b >= 0x80 {
                state = 0;
                continue;
            }
            state = self.nodes[state].next[b.to_ascii_lowercase() as usize] as usize;
            if self.nodes[state].is_hit {
                return Some(i);
            }
        }
        None
    }
}

static PREGATE_KW_DFA: std::sync::OnceLock<PregateAcDfa> = std::sync::OnceLock::new();

fn pregate_kw_dfa() -> &'static PregateAcDfa {
    PREGATE_KW_DFA.get_or_init(|| {
        PregateAcDfa::build(&[
            "union", "select", "order by", "group by", "having ", " rlike ", " regexp ", " xor ",
            "xor%20", "case when", "cast(", "convert(", "concat(", "group_concat(", "@@version",
            "sleep(", "pg_sleep", "benchmark(", "extractvalue(", "updatexml(", "waitfor",
            "dbms_pipe", "utl_inaddr", "sqlite_master", "information_schema", "load_file(",
            "char(", "chr(", "ascii(", "substr(", "substring(", "gtid_subset(", "randomblob(",
            "xp_cmdshell", "javascript:", "vbscript:", "data:text/html", "data:image/svg",
            "onerror", "onload", "onmouseover", "onfocus", "onblur", "onclick", "ontoggle",
            "onanimation", "onpointer", "onpageshow", "oninput", "onstart", "onbegin", "autofocus",
            "srcdoc=", "formaction=", "xlink:href", "alert(", "confirm(", "prompt(", "eval(",
            "fromcharcode(", "expression(", "document.cookie", "document.domain", "document.write",
            "window.location", "location.href", "location.replace", "settimeout(", "setinterval(",
            "atob(", "innerhtml", "outerhtml", "+adw-", "&lt;", "&gt;", "&apos;", "&quot;",
            "&lbrace;", "&colon;", "&%23", "%26%23", "etc/passwd", "etc/shadow", "etc/hosts",
            "etc/sudoers", "/etc/", "proc/self", "/var/log/", "/cgi-bin/", "boot.ini", "win.ini",
            "system.ini", "c:\\windows", "c:/windows", "c:\\program files", "windows/system32",
            "windows\\system32", ".htpasswd", ".htaccess", "__class__", "__subclasses__",
            "__globals__", "__builtins__", "__import__", "__proto__", "__schema", "__type",
            "introspectionquery", "child_process", "process.env", "process.spawn(", "new function(",
            "os.popen(", "os.system(", "shell_exec(", "passthru(", "proc_open(", "popen(",
            "unserialize(", "file_get_contents(", "preg_replace(", "call_user_func(", "assert(",
            "exec(", "system(", "[$ne]", "[$gt]", "[$gte]", "[$lt]", "[$lte]", "[$in]", "[$nin]",
            "[$regex]", "[$where]", "[$exists]", "\"$ne\"", "\"$gt\"", "\"$gte\"", "\"$lt\"",
            "\"$lte\"", "\"$regex\"", "\"$where\"", "\"$exists\"", "\"$nin\"", "\"$in\"", "\"$or\"",
            "\"$and\"", "'$ne'", "'$gt'", "'$regex'", "'$where'", "return true", "this.password",
            "this.username", "<!entity", "<!doctype", "<xi:include", "<xsl:", "drop ", "jndi:",
            "ldap://", "ldaps://", "rmi://", "php://", "file:/", "gopher://", "dict://", "zip://",
            "phar://", "netdoc://", "expect://", "<?php", "<?=", "{php}", "[php]", "{if ",
            "{math ", "{literal}", "$smarty", "[[${", "[(${", "#set(", "#foreach(", "t(java.",
            "freemarker", "java.lang.", "java.io.", "java.net.", "javax.", "getruntime",
            "getclass(", "forname(", "processbuilder", "invokertransformer", "!ruby/object",
            "!!python/object", "!!java", "ro0ab", "@type", "/bin/sh", "/bin/bash", "/bin/dash",
            "cmd.exe", "cmd /c", "cmd /k", "cmd/c", "powershell", "certutil", "mshta ",
            "invoke-expression", "whoami", "ipconfig", "ifconfig", "nslookup", "systeminfo",
            "net user ", "reg query ", "ping -", "curl http", "wget http", "cat /", "cat<",
            "sleep ", "id;", ";id", "|id", "&id", "\nid", "\nwhoami", "\nls", "\ncat", "/.env",
            "/.git", "/.svn", "/.hg", "/.aws", "/.ssh", "/.ds_store", "web.config", "web-inf",
            "meta-inf", "wp-config", "phpinfo", "actuator/", "169.254.169.254", "169.254.170.2",
            "100.100.100.200", "127.0.0.1", "http://127.", "https://127.", "http://localhost",
            "https://localhost", "localhost:", "http://0", "https://0", "http://[", "https://[",
            "[::1]", "0.0.0.0:", "http://10.", "https://10.", "http://192.168.", "https://192.168.",
            "http://172.", "https://172.", "http://169.254.", "http://metadata", "http://instance-data",
            "http://rancher-metadata", "meta-data", "computemetadata", "nip.io", "xip.io", "sslip.io",
            "localtest.me", "lvh.me", "@127.", "@localhost", "@169.254.", "@10.", "@192.168.",
            "ftp://", "ftps://", "ssh://", "tftp://", "jar:", "http:127", "http:localhost",
            "2130706433", "2852039166", "3232235521", "0x7f000001", "0x7f.", "0177.",
            "metadata.google.internal", "metadata.goog", "metadata.azure", "kubernetes.default",
            "host.docker.internal", "gateway.docker.internal", "host.containers.internal",
            "view-source:", "sftp://", "smb://", "smtp://", "ws://127", "wss://127", "ws://localhost",
            "burpcollaborator", "oastify.com", "interact.sh", ".oast.", "dnslog.cn",
            "io.popen", "kernel.exec", "kernel.system", "%x(", "%x[", "%x{", "qx/", "qx(",
            "process['", "process[\"", "execsync(", "spawnsync(", "getattr(", "__bases__",
            "console.log(", "reflect.apply", "globalthis", "insertadjacenthtml",
            "createcontextualfragment", "ng-focus=", "ng-click=", "ng-init=",
            "checkpoint-action", "proxycommand=", "-exec ", "<<<", "db.users.", "db.admin.",
            "{$ne", "{$gt", "{$gte", "{$lt", "{$lte", "{$regex", "{$where", "{$exists", "{$in",
            "{$nin", "{$or", "{$and", "{$expr", "{$lookup", "{$match", "{$options", "$options",
            "$lookup", "$accumulator", "$jsonschema", "db.eval(", "db.getcollection", "ctx._source",
            "load csv from", "call dbms.", "//node()", "count(//", "string-length(//", "local-name(//",
            "unparsed-text(", "xmlns:xalan=", "xmlns:saxon=", "xmlns:php=", "<!notation",
            "objectdataprovider", "typeconfusedelegate", "binaryformatter", "losformatter",
            "__reduce__", "cposix\nsystem", "cos\nsystem", "constructor", "prototype",
            "smarty", "velocity", "ognl", "thymeleaf", "handlebars", "[#assign", "[#include",
            "[#import", "cscript ", "wscript ", "forfiles ", "msiexec ", "schtasks ", "bitsadmin ",
            "rundll32 ", "regsvr32 ", "wmic ", "netstat", "tasklist", "printenv", "mkfifo",
            "busybox", "socat ", "ncat ", "netcat", "for /f ", "%comspec%", "iex(", "iex ",
            "irm ", "iwr ", "downloadstring", "downloadfile", "frombase64string", "new-object ",
            "start-process ", "net.webclient", "2>&1", "/dev/tcp", "/dev/udp", "/dev/shm",
            "base64 -d", "base64 --decode", "chmod ", "chown ", "sh -c ", "bash -c ", "bash -i",
            "python -c ", "python3 -c ", "perl -e ", "ruby -e ", "php -r ", "nc -e ", "nc -c ",
            "curl ", "wget ", "dig ", "timeout ", "printf ", "uname", "dir c:", "type c:",
            "net localgroup", "vssadmin ", "wevtutil ", "nltest ", "netsh ", "icacls ", "bcdedit",
            "taskkill", "quser", "gpresult", "xp_dirtree", "xp_fileexist", "sp_oacreate",
            "openrowset(", "sysobjects", "all_tables", "all_tab_columns", "pg_catalog", "pg_shadow",
            "pg_read_file", "pg_ls_dir", "pg_stat_activity", "sqlite_version", "sqlite_schema",
            "mysql.user", "master..", "dual where", "from dual", "v$version", "v$instance",
            "dbms_lock", "dbms_xmlgen", "utl_http", "utl_file", "json_extract(", "json_value(",
            "xmltype(", "make_set(", "export_set(", "elt(", "ifnull(", "nullif(", "coalesce(",
            "unhex(", "ord(", "mid(", "lpad(", "rpad(", "inet_aton(", "bit_length(", "char_length(",
            "zeroblob(", "gtid_subtract(", "::int", "::text", "::varchar", "::regclass", "::boolean",
            "into outfile", "into dumpfile", "procedure analyse", "$eval(", "$on.constructor",
            "tostring().constructor", "pop.constructor", "accesskey=", "ontransition", "onmouseenter",
            "onauxclick", "oncontextmenu", "onhashchange", "onend=", "onplay=", "onscroll",
            "onresize", "oncopy=", "oncut=", "onpaste=", "ondrag=", "ondrop=", "ontouch",
            "onwheel=", "oninvalid=", "onsubmit=", "onchange=", "onkeydown", "onkeyup", "onkeypress",
            " or 1=", " and 1=", " or 0", " and 0", " or '", " and '", " or \"",
            " and \"", " or true", " and true", " or not ", " and not ", "||'", "||1", "'||",
            "\"||", ")(", "*)(",
        ])
    })
}

/// Fast single-pass density score of a 1 KB body chunk used to pick the highest-signal region
/// across up to 128 KiB (defeats early-apostrophe + padding window-locking evasion).
fn chunk_syntax_density(chunk: &str, multipart_boundary: Option<&str>) -> (u32, Option<usize>) {
    let b = chunk.as_bytes();
    let mut score = 0u32;
    let mut first_pos: Option<usize> = None;
    let mut i = 0usize;
    while i < b.len() {
        if let Some(bound) = multipart_boundary {
            if i == 0 || b[i - 1] == b'\n' {
                let mut line_end = i;
                while line_end < b.len() && b[line_end] != b'\n' {
                    line_end += 1;
                }
                let lt = chunk[i..line_end].trim_start();
                if lt
                    .strip_prefix("--")
                    .map(|r| r.starts_with(bound))
                    .unwrap_or(false)
                {
                    i = if line_end < b.len() {
                        line_end + 1
                    } else {
                        line_end
                    };
                    continue;
                }
            }
        }
        let c = b[i];
        let pts = match c {
            b'<' | b'>' | b';' | b'|' | b'`' | b'\0' => 4,
            b'\'' => {
                // In-word apostrophe (`O'Brien`) gets only 1 pt vs 5 pts for breakout quote
                let in_word = i > 0
                    && i + 1 < b.len()
                    && b[i - 1].is_ascii_alphabetic()
                    && b[i + 1].is_ascii_alphabetic();
                if in_word { 1 } else { 5 }
            }
            b'$' if i + 1 < b.len() && matches!(b[i + 1], b'(' | b'{' | b'n' | b'g' | b'w' | b'r') => 5,
            b'{' if i + 1 < b.len() && matches!(b[i + 1], b'{' | b'%') => 5,
            b'-' if i + 1 < b.len() && b[i + 1] == b'-' => 3,
            b'/' if i + 1 < b.len() && (b[i + 1] == b'*' || b[i + 1] == b'\\') => 4,
            b'.' if i + 2 < b.len() && b[i + 1] == b'.' && matches!(b[i + 2], b'/' | b'\\' | b';') => 6,
            b'%' if i + 2 < b.len() && b[i + 1].is_ascii_hexdigit() && b[i + 2].is_ascii_hexdigit() => 2,
            0xEF if i + 2 < b.len() && matches!(b[i + 1], 0xBC | 0xBD | 0xB9) => 5,
            _ => 0,
        };
        if pts > 0 {
            score = score.saturating_add(pts);
            if first_pos.is_none() {
                first_pos = Some(i);
            }
        }
        i += 1;
    }
    let low = chunk.to_ascii_lowercase();
    for kw in [
        "union", "select", "script", "onerror", "onload", "javascript:", "etc/passwd", "sleep(",
        "benchmark(", "waitfor", "jndi:", "169.254.169.254", "<!entity", "__class__", "__schema",
        "xp_cmdshell", "whoami", "cmd.exe", "powershell",
    ] {
        if let Some(pos) = low.find(kw) {
            score = score.saturating_add(12);
            if first_pos.is_none() {
                first_pos = Some(pos);
            }
        }
    }
    (score, first_pos)
}

/// Select a `<= 2,048`-byte peak-density inspection window from a body up to `128 KiB`.
pub fn select_body_window(body: &str) -> std::borrow::Cow<'_, str> {
    select_body_window_with_boundary(body, None)
}

/// Multipart-aware peak-density body window selector over up to `128 KiB`.
/// Never locks onto byte `< 256` when a denser attack region appears deeper in the payload.
pub fn select_body_window_with_boundary<'a>(
    body: &'a str,
    multipart_boundary: Option<&str>,
) -> std::borrow::Cow<'a, str> {
    if body.len() <= 2048 {
        return std::borrow::Cow::Borrowed(body);
    }
    let scan_end = floor_char_boundary(body, body.len().min(MAX_BODY_SCAN_BYTES));
    let scan = &body[..scan_end];

    let mut best_score = 0u32;
    let mut best_anchor: Option<usize> = None;
    let mut off = 0usize;
    while off < scan.len() {
        let c_end = floor_char_boundary(scan, (off + 1024).min(scan.len()));
        if c_end <= off {
            break;
        }
        let (sc, rel_pos) = chunk_syntax_density(&scan[off..c_end], multipart_boundary);
        if sc > best_score {
            best_score = sc;
            best_anchor = Some(off + rel_pos.unwrap_or(0));
        }
        off = c_end;
    }

    let anchor = match best_anchor {
        Some(a) if best_score >= 2 => a,
        _ => match find_trigger_byte_offset(scan, multipart_boundary) {
            Some(hp) => hp,
            None => {
                let head = floor_char_boundary(scan, 512.min(scan.len()));
                return std::borrow::Cow::Borrowed(&scan[..head]);
            }
        },
    };

    if anchor < 256 && best_score >= 2 {
        // Check if tail also carries syntax triggers; always include head(1792) + tail(256)
        let mut out = String::with_capacity(2048);
        let head_end = floor_char_boundary(scan, 1792.min(scan.len()));
        out.push_str(&scan[..head_end]);
        let tail_start = floor_char_boundary(scan, scan.len().saturating_sub(256));
        if tail_start >= head_end {
            out.push(' ');
            out.push_str(&scan[tail_start..]);
        }
        return std::borrow::Cow::Owned(out);
    }

    // Combine head (256 B context) + peak suspicious window (1,536 B) + tail (256 B)
    let mut out = String::with_capacity(2048);
    let head_end = floor_char_boundary(scan, 256.min(scan.len()));
    let win_start = floor_char_boundary(scan, anchor.saturating_sub(96));
    if win_start > head_end {
        out.push_str(&scan[..head_end]);
        out.push(' ');
    }
    let win_start_eff = if win_start <= head_end { 0 } else { win_start };
    let win_budget = if win_start_eff == 0 { 1792 } else { 1536 };
    let win_end = floor_char_boundary(scan, (win_start_eff + win_budget).min(scan.len()));
    out.push_str(&scan[win_start_eff..win_end]);
    if win_end < scan.len() {
        let tail_start = floor_char_boundary(scan, scan.len().saturating_sub(224));
        if tail_start >= win_end {
            out.push(' ');
            out.push_str(&scan[tail_start..]);
        }
    }
    std::borrow::Cow::Owned(out)
}

#[inline]
fn floor_char_boundary(s: &str, mut idx: usize) -> usize {
    if idx >= s.len() {
        return s.len();
    }
    while idx > 0 && !s.is_char_boundary(idx) {
        idx -= 1;
    }
    idx
}

/// Extract structural token sequence, hashed multi-scale char n-grams, and 36 context + live AST scalars.
pub fn extract_features(
    method: &str,
    path_and_query: &str,
    headers: &str,
    body: &str,
) -> ExtractedRequest {
    extract_features_with_leaves(method, path_and_query, headers, body, None)
}

/// Variant accepting pre-extracted Stage 1 leaves to avoid duplicate JSON/multipart parsing on the hot path.
pub fn extract_features_with_leaves(
    method: &str,
    path_and_query: &str,
    headers: &str,
    body: &str,
    pre_leaves: Option<&[crate::pipeline::LeafValue]>,
) -> ExtractedRequest {
    let mut out = ExtractedRequest {
        tokens: [TOK_PAD; MAX_SEQ_LEN],
        seq_len: 0,
        trigrams: [0.0; TRIGRAM_BUCKETS],
        scalars: [0.0; SCALAR_DIM],
        pregate_triggered: false,
    };
    let mp_boundary = crate::pipeline::extract_multipart_boundary_from_headers(headers);
    let body_win = select_body_window_with_boundary(body, mp_boundary.as_deref());
    let body_eff = body_win.as_ref();
    let susp_hdrs = extract_suspicious_header_values(headers);
    let body_has_trig = !body_eff.is_empty()
        && find_trigger_byte_offset(body_eff, mp_boundary.as_deref()).is_some();
    if !has_trigger_bytes(path_and_query) && susp_hdrs.is_empty() && !body_has_trig {
        return out;
    }
    let _ = method;
    out.pregate_triggered = true;

    // Preserve SQL inline-comment signal BEFORE Pass 6 collapses `/* ... */`
    let raw_had_block_comment = path_and_query.contains("/*")
        || susp_hdrs.contains("/*")
        || body_eff.contains("/*");

    let (path_part, query_part) = match path_and_query.split_once('?') {
        Some((p, q)) => (p, q),
        None => (path_and_query, ""),
    };
    let (canon_path, enc_p) = canonicalize_http_input(path_part, 512);
    let (canon_query, enc_q) = canonicalize_http_input(query_part, 1024);
    let (canon_hdrs, enc_h) = canonicalize_http_input(&susp_hdrs, 1024);
    let (canon_body, enc_b) = canonicalize_http_input(body_eff, 2048);
    let total_enc = enc_p + enc_q + enc_h + enc_b;

    let is_json_body =
        canon_body.trim_start().starts_with('{') || canon_body.trim_start().starts_with('[');
    let is_form_body = (!is_json_body
        && !canon_body.is_empty()
        && canon_body.contains('=')
        && !canon_body.contains(' '))
        || (!is_json_body && canon_body.contains('&') && canon_body.contains('='));
    let lb_body = canon_body.to_ascii_lowercase();
    let lb_query = canon_query.to_ascii_lowercase();
    let lb_path = canon_path.to_ascii_lowercase();
    let is_doc_or_prose_route = lb_path.contains("/docs")
        || lb_path.contains("/blog")
        || lb_path.contains("/wiki")
        || lb_path.contains("/forum")
        || lb_path.contains("/chat")
        || lb_path.contains("/snippets")
        || lb_path.contains("/playground")
        || lb_path.contains("/cms")
        || lb_path.contains("/articles")
        || lb_path.contains("/tickets")
        || lb_path.contains("/notes");
    let has_prose_field_key = (is_json_body
        && (lb_body.contains("\"body\"")
            || lb_body.contains("\"note\"")
            || lb_body.contains("\"message\"")
            || lb_body.contains("\"comment\"")
            || lb_body.contains("\"description\"")
            || lb_body.contains("\"title\"")
            || lb_body.contains("\"summary\"")
            || lb_body.contains("\"feedback\"")
            || lb_body.contains("\"text\"")
            || lb_body.contains("\"customer\"")
            || lb_body.contains("\"markdown\"")
            || lb_body.contains("\"content\"")
            || lb_body.contains("\"snippet\"")
            || lb_body.contains("\"article\"")
            || lb_body.contains("\"details\"")
            || lb_body.contains("\"code\"")
            || lb_body.contains("\"sql\"")
            || lb_body.contains("\"bio\"")))
        || is_doc_or_prose_route;
    let has_id_field_key = (is_json_body
        && (lb_body.contains("\"id\"")
            || lb_body.contains("\"user_id\"")
            || lb_body.contains("\"username\"")
            || lb_body.contains("\"email\"")
            || lb_body.contains("\"account_id\"")
            || lb_body.contains("\"lookup\"")
            || lb_body.contains("\"filter\"")))
        || (is_form_body
            && (lb_body.starts_with("id=")
                || lb_body.starts_with("user=")
                || lb_body.starts_with("username=")
                || lb_body.contains("&id=")
                || lb_body.contains("&user=")))
        || lb_query.starts_with("id=")
        || lb_query.contains("&id=")
        || lb_query.starts_with("user=")
        || lb_query.starts_with("url=");
    let looks_plain_prose =
        !body.is_empty() && !is_json_body && !is_form_body && query_part.is_empty();

    let mut seq = Vec::with_capacity(MAX_SEQ_LEN);
    let mut push_tok = |t: u8| {
        if seq.len() < MAX_SEQ_LEN {
            seq.push(t);
        }
    };

    if total_enc > 0 {
        push_tok(TOK_URL_ENC_DEPTH);
    }

    let mut stats = TokenStats::default();
    if raw_had_block_comment {
        stats.comment_tokens += 1;
        push_tok(TOK_COMMENT_BLOCK);
    }
    if !canon_path.is_empty() && has_trigger_bytes(&canon_path) {
        push_tok(TOK_CTX_PATH);
        tokenize_segment(&canon_path, true, &mut push_tok, &mut stats);
    }
    if !canon_query.is_empty() {
        push_tok(if has_id_field_key {
            TOK_CTX_ID_FIELD
        } else {
            TOK_CTX_QUERY
        });
        tokenize_segment(&canon_query, false, &mut push_tok, &mut stats);
    }
    if !canon_hdrs.is_empty() {
        push_tok(TOK_CTX_HEADER);
        tokenize_segment(&canon_hdrs, false, &mut push_tok, &mut stats);
    }
    if is_doc_or_prose_route {
        push_tok(TOK_DOC_ROUTE);
    }
    if (has_prose_field_key || looks_plain_prose)
        && !has_id_field_key
        && has_mid_sentence_intro(&lb_body)
    {
        push_tok(TOK_MID_SENTENCE_EX);
    }
    if !canon_body.is_empty()
        && find_trigger_byte_offset(&canon_body, mp_boundary.as_deref()).is_some()
    {
        if has_id_field_key && !has_prose_field_key {
            push_tok(TOK_CTX_ID_FIELD);
        } else if has_prose_field_key || looks_plain_prose {
            push_tok(TOK_CTX_JSON_PROSE);
        } else {
            push_tok(TOK_CTX_JSON_STRUCT);
        }
        tokenize_segment(&canon_body, false, &mut push_tok, &mut stats);
    }

    out.seq_len = seq.len();
    for (i, &t) in seq.iter().enumerate() {
        out.tokens[i] = t;
    }

    // Stream B: signed multi-scale char 3-gram + 4-gram hash over active suspicious segments
    let combined = build_trigram_text(
        &canon_path,
        &canon_query,
        &canon_hdrs,
        &canon_body,
        mp_boundary.as_deref(),
    );
    fill_char_trigrams(&combined, &mut out.trigrams);

    // Explicit structural-context scalars (20 dims, bounded in [0, 1])
    let total_words = (stats.total_words.max(1)) as f32;
    let body_len = canon_body.len() as f32;
    let query_len = canon_query.len() as f32;
    let hdr_trig = !canon_hdrs.is_empty();
    let mid_intro = (has_prose_field_key || looks_plain_prose)
        && !has_id_field_key
        && has_mid_sentence_intro(&lb_body);
    out.scalars[0] = if has_id_field_key || hdr_trig { 1.0 } else { 0.0 };
    out.scalars[1] = if (has_prose_field_key || looks_plain_prose) && !has_id_field_key {
        1.0
    } else {
        0.0
    };
    out.scalars[2] = if is_doc_or_prose_route { 1.0 } else { 0.0 };
    out.scalars[3] = (total_enc as f32 / 4.0).min(1.0);
    out.scalars[4] = (stats.standalone_quotes as f32 / 3.0).min(1.0);
    out.scalars[5] = (stats.apos_in_word as f32 / 3.0).min(1.0);
    out.scalars[6] = (stats.sql_keywords as f32 / 4.0).min(1.0);
    out.scalars[7] = (stats.sql_danger as f32 / 2.0).min(1.0);
    out.scalars[8] = (stats.comment_tokens as f32 / 2.0).min(1.0);
    out.scalars[9] = (stats.tautologies as f32).min(1.0);
    out.scalars[10] = (stats.xss_signals as f32 / 3.0).min(1.0);
    out.scalars[11] = (stats.traversal_signals as f32 / 2.0).min(1.0);
    out.scalars[12] = (stats.cmd_signals as f32 / 2.0).min(1.0);
    out.scalars[13] = (stats.ssti_nosql_xxe as f32 / 2.0).min(1.0);
    out.scalars[14] = (stats.prose_stopwords as f32 / 4.0).min(1.0);
    out.scalars[15] = if mid_intro {
        1.0
    } else {
        (stats.backtick_pairs as f32).min(1.0)
    };
    out.scalars[16] = (stats.prose_punct as f32 / 4.0).min(1.0);
    out.scalars[17] = (stats.active_breakouts as f32).min(1.0);
    out.scalars[18] =
        ((stats.prose_stopwords as f32 + stats.prose_punct as f32) / total_words).min(1.0);
    out.scalars[19] = (query_len / (query_len + body_len + 1.0)).clamp(0.0, 1.0);

    // Stage 2b semantic micro-lexer AST signals (ALL 16 dims wired live across structured leaves!)
    let mut merged_lex = crate::lexers::analyze_leaf(&combined);
    let owned_leaves;
    let leaves_ref: &[crate::pipeline::LeafValue] = match pre_leaves {
        Some(l) => l,
        None => {
            owned_leaves =
                crate::pipeline::extract_structured_leaves(path_and_query, headers, body_eff);
            &owned_leaves
        }
    };
    for lf in leaves_ref {
        if !lf.decoded.is_empty() {
            merged_lex.merge(crate::lexers::analyze_leaf_with_context(
                lf.channel,
                &lf.key,
                &lf.decoded,
            ));
        }
    }
    out.scalars[20..36].copy_from_slice(&merged_lex.to_scalars());

    out
}

#[derive(Default)]
struct TokenStats {
    total_words: usize,
    standalone_quotes: usize,
    apos_in_word: usize,
    sql_keywords: usize,
    sql_danger: usize,
    comment_tokens: usize,
    tautologies: usize,
    xss_signals: usize,
    traversal_signals: usize,
    cmd_signals: usize,
    ssti_nosql_xxe: usize,
    prose_stopwords: usize,
    backtick_pairs: usize,
    prose_punct: usize,
    active_breakouts: usize,
}

fn tokenize_segment<F: FnMut(u8)>(s: &str, is_path: bool, push: &mut F, st: &mut TokenStats) {
    let low = s.to_ascii_lowercase();
    let b = low.as_bytes();
    let n = b.len();

    if low.contains("${jndi:") || low.contains("ldap://") || low.contains("rmi://") {
        st.ssti_nosql_xxe += 2;
        st.active_breakouts += 1;
        push(TOK_JNDI);
    }
    if is_path {
        for sec in [
            "/.env",
            "/.git",
            "/.svn",
            "/.hg",
            "/.aws",
            "/.ssh",
            "/.ds_store",
            "wp-config",
            "web.config",
            "web-inf",
            ".htpasswd",
            "id_rsa",
        ] {
            if low.contains(sec) {
                st.traversal_signals += 2;
                st.active_breakouts += 1;
                push(TOK_DOTFILE_SECRET);
                break;
            }
        }
    }
    if low.contains("169.254.169.254")
        || low.contains("metadata.google.internal")
        || low.contains("169.254.170.2")
        || low.contains("127.0.0.1")
        || low.contains("0x7f000001")
    {
        st.ssti_nosql_xxe += 2;
        st.active_breakouts += 1;
        push(TOK_SSRF_META);
    }
    if low.contains("```") {
        st.backtick_pairs += 1;
        push(TOK_CODE_FENCE);
    }
    for pat in [
        "' union",
        "'; drop",
        "'; delete",
        "'; exec",
        "' or 1=1",
        "' or '1'='1",
        "\" or \"1\"=\"1",
        "(select ",
        "; cat ",
        "; whoami",
        "| whoami",
        "sleep(",
        "benchmark(",
        "waitfor delay",
    ] {
        if low.contains(pat) {
            st.active_breakouts += 1;
            push(TOK_BREAKOUT_PROSE);
            break;
        }
    }

    if has_tautology(&low) {
        st.tautologies += 1;
        push(TOK_SQL_TAUT_EQ);
    }
    if b.iter().filter(|&&c| c == b'`').count() >= 2 {
        st.backtick_pairs += 1;
    }

    let mut i = 0usize;
    while i < n {
        let c = b[i];
        if c == 0 {
            push(TOK_NULL_BYTE);
            i += 1;
            continue;
        }
        if c == b'\n' || c == b'\r' {
            push(TOK_NEWLINE_SEP);
            i += 1;
            continue;
        }
        if c.is_ascii_whitespace() {
            i += 1;
            continue;
        }
        if c == b'-' && i + 1 < n && b[i + 1] == b'-' {
            let prev_alnum = i > 0 && (b[i - 1].is_ascii_alphanumeric() || b[i - 1] == b'_');
            let next_alnum = i + 2 < n && (b[i + 2].is_ascii_alphanumeric() || b[i + 2] == b'_');
            if !(prev_alnum && next_alnum) {
                st.comment_tokens += 1;
                push(TOK_COMMENT_DASH);
            }
            i += 2;
            continue;
        }
        if c == b'/' && i + 1 < n && b[i + 1] == b'*' {
            st.comment_tokens += 1;
            push(TOK_COMMENT_BLOCK);
            i += 2;
            continue;
        }
        if c == b'*' && i + 1 < n && b[i + 1] == b'/' {
            st.comment_tokens += 1;
            push(TOK_COMMENT_BLOCK);
            i += 2;
            continue;
        }
        if c == b'.'
            && i + 2 < n
            && b[i + 1] == b'.'
            && (b[i + 2] == b'/' || b[i + 2] == b'\\' || b[i + 2] == b';')
        {
            st.traversal_signals += 1;
            push(TOK_TRAVERSAL);
            i += 3;
            continue;
        }
        if c == b'$' && i + 1 < n && (b[i + 1] == b'(' || b[i + 1] == b'{') {
            if b[i + 1] == b'(' {
                st.cmd_signals += 1;
            } else {
                st.ssti_nosql_xxe += 1;
            }
            push(TOK_SHELL_SUB);
            i += 2;
            continue;
        }
        if (c == b'{' && i + 1 < n && (b[i + 1] == b'{' || b[i + 1] == b'%'))
            || (matches!(c, b'#' | b'%' | b'*' | b'@') && i + 1 < n && b[i + 1] == b'{')
            || (c == b'<' && i + 1 < n && (b[i + 1] == b'%' || b[i + 1] == b'#'))
        {
            st.ssti_nosql_xxe += 1;
            push(TOK_TEMPLATE);
            i += 2;
            continue;
        }
        if (c == b'|' && i + 1 < n && b[i + 1] == b'|')
            || (c == b'&' && i + 1 < n && b[i + 1] == b'&')
        {
            st.cmd_signals += 1;
            push(TOK_SHELL_PIPE);
            i += 2;
            continue;
        }
        if (c == b'!' || c == b'<' || c == b'>')
            && i + 1 < n
            && (b[i + 1] == b'=' || b[i + 1] == b'>')
        {
            push(TOK_CMP_OP);
            i += 2;
            continue;
        }
        if c == b'<' && i + 1 < n && b[i + 1] == b'!' {
            st.ssti_nosql_xxe += 1;
            push(TOK_XXE_KW);
            i += 2;
            continue;
        }

        match c {
            b'\'' => {
                let prev_alpha = i > 0 && b[i - 1].is_ascii_alphabetic();
                let next_alpha = i + 1 < n && b[i + 1].is_ascii_alphabetic();
                if prev_alpha && next_alpha {
                    st.apos_in_word += 1;
                    push(TOK_APOS_IN_WORD);
                } else {
                    st.standalone_quotes += 1;
                    push(TOK_QUOTE_S);
                }
                i += 1;
                continue;
            }
            b'"' => {
                push(TOK_QUOTE_D);
                i += 1;
                continue;
            }
            b';' => {
                push(TOK_SEMI);
                i += 1;
                continue;
            }
            b'#' => {
                push(TOK_COMMENT_HASH);
                i += 1;
                continue;
            }
            b'=' => {
                push(TOK_EQ);
                i += 1;
                continue;
            }
            b'<' => {
                push(TOK_LT);
                i += 1;
                continue;
            }
            b'>' => {
                push(TOK_GT);
                i += 1;
                continue;
            }
            b'(' => {
                push(TOK_LPAREN);
                i += 1;
                continue;
            }
            b')' => {
                push(TOK_RPAREN);
                i += 1;
                continue;
            }
            b'`' => {
                push(TOK_BACKTICK);
                i += 1;
                continue;
            }
            b'|' => {
                st.cmd_signals += 1;
                push(TOK_SHELL_PIPE);
                i += 1;
                continue;
            }
            b'/' => {
                push(TOK_SLASH);
                i += 1;
                continue;
            }
            b'\\' => {
                push(TOK_BACKSLASH);
                i += 1;
                continue;
            }
            b'*' => {
                push(TOK_STAR);
                i += 1;
                continue;
            }
            b':' => {
                push(TOK_COLON);
                i += 1;
                continue;
            }
            b'.' | b',' | b'?' => {
                if !is_path {
                    st.prose_punct += 1;
                    push(TOK_PROSE_PUNCT);
                }
                i += 1;
                continue;
            }
            _ => {}
        }

        if c == b'$' && i + 1 < n && b[i + 1].is_ascii_alphabetic() {
            let start = i;
            i += 1;
            while i < n && (b[i].is_ascii_alphanumeric() || b[i] == b'_') {
                i += 1;
            }
            let w = &low[start..i];
            if matches!(
                w,
                "$ne"
                    | "$gt"
                    | "$gte"
                    | "$lt"
                    | "$lte"
                    | "$where"
                    | "$regex"
                    | "$nin"
                    | "$or"
                    | "$and"
                    | "$exists"
                    | "$not"
            ) {
                st.ssti_nosql_xxe += 1;
                push(TOK_NOSQL_OP);
            } else {
                push(TOK_WORD);
            }
            continue;
        }

        if c.is_ascii_digit() {
            if c == b'0' && i + 1 < n && b[i + 1] == b'x' {
                i += 2;
                while i < n && b[i].is_ascii_hexdigit() {
                    i += 1;
                }
                push(TOK_HEX_LIT);
            } else {
                while i < n && b[i].is_ascii_digit() {
                    i += 1;
                }
                push(TOK_NUM);
            }
            continue;
        }

        if c.is_ascii_alphabetic() || c == b'_' {
            let start = i;
            while i < n && (b[i].is_ascii_alphanumeric() || b[i] == b'_' || b[i] == b'.') {
                if b[i] == b'.' && (i + 1 == n || !b[i + 1].is_ascii_alphanumeric()) {
                    break;
                }
                i += 1;
            }
            let w = &low[start..i];
            st.total_words += 1;
            let tok = classify_word(w, st);
            push(tok);
            continue;
        }

        i += 1;
    }
}

fn classify_word(w: &str, st: &mut TokenStats) -> u8 {
    match w {
        "select" => {
            st.sql_keywords += 1;
            TOK_SQL_SELECT
        }
        "union" => {
            st.sql_keywords += 1;
            st.sql_danger += 1;
            TOK_SQL_UNION
        }
        "from" => {
            st.sql_keywords += 1;
            TOK_SQL_FROM
        }
        "where" | "having" => {
            st.sql_keywords += 1;
            TOK_SQL_WHERE
        }
        "or" | "and" | "xor" => {
            st.sql_keywords += 1;
            TOK_SQL_LOGIC
        }
        "drop" | "delete" | "insert" | "update" | "exec" | "execute" | "waitfor" | "sleep"
        | "benchmark" | "pg_sleep" | "information_schema" | "load_file" | "outfile"
        | "xp_cmdshell" | "extractvalue" | "updatexml" | "sysobjects" | "sqlite_master"
        | "dbms_pipe" | "utl_inaddr" => {
            st.sql_keywords += 1;
            st.sql_danger += 1;
            TOK_SQL_DANGER
        }
        "order" | "group" | "limit" | "concat" | "group_concat" | "cast" | "convert" | "char"
        | "chr" | "substr" | "substring" | "ascii" | "rlike" | "regexp" => TOK_SQL_ORDER_LIMIT,
        "script" | "svg" | "iframe" | "img" | "object" | "embed" | "marquee" | "details"
        | "math" | "style" | "body" | "input" | "video" | "audio" | "meta" | "base" => {
            st.xss_signals += 1;
            TOK_XSS_TAG
        }
        "onerror" | "onload" | "onmouseover" | "onfocus" | "onclick" | "ontoggle" | "onstart"
        | "onanimationstart" | "onpointerenter" | "javascript" | "vbscript" | "srcdoc"
        | "formaction" | "autofocus" => {
            st.xss_signals += 1;
            TOK_XSS_EVENT
        }
        "alert" | "prompt" | "confirm" | "eval" | "document.cookie" | "document.domain"
        | "window.location" | "fromcharcode" => {
            st.xss_signals += 1;
            TOK_XSS_CALL
        }
        "passwd" | "shadow" | "win.ini" | "boot.ini" | "system.ini" | "etc" | "environ"
        | "htaccess" | "htpasswd" | "windows" | "system32" | "cgi-bin" | "proc" | "id_rsa"
        | "authorized_keys" | "web.config" | "phpinfo" => {
            st.traversal_signals += 1;
            TOK_PATH_SENSITIVE
        }
        "cat" | "whoami" | "bash" | "sh" | "curl" | "wget" | "nc" | "netcat" | "powershell"
        | "cmd.exe" | "uname" | "nslookup" | "chmod" | "chown" | "mkfifo" | "python3"
        | "certutil" | "mshta" | "rundll32" => {
            st.cmd_signals += 1;
            TOK_CMD_BIN
        }
        "doctype" | "entity" | "system" | "public" => {
            st.ssti_nosql_xxe += 1;
            TOK_XXE_KW
        }
        "__class__" | "__mro__" | "__subclasses__" | "__globals__" | "__builtins__"
        | "__import__" | "__schema" | "__type" | "lipsum" | "cycler" | "request.application"
        | "freemarker" => {
            st.ssti_nosql_xxe += 1;
            TOK_SSTI_OBJ
        }
        // Generic natural-language function & prose words (no SaaS/benchmark-specific vocabulary)
        "please" | "thanks" | "thank" | "hello" | "hi" | "guide" | "help" | "issue"
        | "question" | "team" | "example" | "documentation" | "note" | "would" | "like"
        | "could" | "should" | "our" | "your" | "their" | "the" | "for" | "with" | "about"
        | "need" | "want" | "check" | "this" | "that" | "have" | "been" | "were" | "what"
        | "when" | "which" | "there" => {
            st.prose_stopwords += 1;
            TOK_PROSE_STOPWORD
        }
        _ => TOK_WORD,
    }
}

fn has_mid_sentence_intro(low: &str) -> bool {
    let text = if let Some(idx) = low.find("\":") {
        let rest = low[idx + 2..].trim_start();
        rest.strip_prefix('"').unwrap_or(rest)
    } else {
        low.trim_start()
    };
    let mut plain_words_before_trigger = 0usize;
    for word in text.split_whitespace() {
        let clean = word.trim_matches(|c: char| matches!(c, ',' | '.' | ':' | '(' | ')' | '"'));
        if clean.is_empty() {
            continue;
        }
        let is_trigger = clean.contains('\'')
            || clean.contains(';')
            || clean.contains("--")
            || clean.contains("/*")
            || clean.contains('<')
            || clean.contains("${")
            || matches!(
                clean,
                "select" | "union" | "drop" | "delete" | "insert" | "update" | "exec" | "sleep"
            );
        if is_trigger {
            return plain_words_before_trigger >= 4;
        }
        if clean
            .bytes()
            .all(|b| b.is_ascii_alphabetic() || b == b'-' || b == b'_')
        {
            plain_words_before_trigger += 1;
        }
    }
    false
}

fn has_tautology(low: &str) -> bool {
    for pat in [
        "1=1",
        "1 = 1",
        "2=2",
        "0=0",
        "'a'='a'",
        "'1'='1'",
        "\"1\"=\"1\"",
        "\"\"=\"\"",
        "true=true",
        "1 like 1",
    ] {
        if low.contains(pat) {
            return true;
        }
    }
    false
}

fn build_trigram_text(
    path: &str,
    query: &str,
    headers: &str,
    body: &str,
    multipart_boundary: Option<&str>,
) -> String {
    let mut s = String::with_capacity(path.len() + query.len() + headers.len() + body.len() + 12);
    if !query.is_empty() {
        s.push_str("q:");
        s.push_str(&query.to_ascii_lowercase());
        s.push(' ');
    }
    if has_trigger_bytes(path) {
        s.push_str("p:");
        s.push_str(&path.to_ascii_lowercase());
        s.push(' ');
    }
    if !headers.is_empty() {
        s.push_str("h:");
        s.push_str(&headers.to_ascii_lowercase());
        s.push(' ');
    }
    if !body.is_empty() && find_trigger_byte_offset(body, multipart_boundary).is_some() {
        s.push_str("b:");
        s.push_str(&body.to_ascii_lowercase());
    }
    s
}

/// Multi-scale signed hashed char 3-grams (weight 1.0) + 4-grams (weight 0.7) -> L2 normalized.
fn fill_char_trigrams(text: &str, out: &mut [f32; TRIGRAM_BUCKETS]) {
    let b = text.as_bytes();
    if b.len() < 3 {
        return;
    }
    for win in b.windows(3) {
        let mut h: u32 = 2166136261;
        for &c in win {
            h ^= c as u32;
            h = h.wrapping_mul(16777619);
        }
        let idx = (h as usize) & (TRIGRAM_BUCKETS - 1);
        let sign = if (h >> 16) & 1 == 0 { 1.0f32 } else { -1.0f32 };
        out[idx] += sign;
    }
    if b.len() >= 4 {
        for win in b.windows(4) {
            let mut h: u32 = 0x811c_9dc5 ^ 0x55AA_33CC;
            for &c in win {
                h ^= c as u32;
                h = h.wrapping_mul(16777619);
            }
            let idx = (h as usize) & (TRIGRAM_BUCKETS - 1);
            let sign = if (h >> 16) & 1 == 0 { 0.7f32 } else { -0.7f32 };
            out[idx] += sign;
        }
    }
    let norm = out.iter().map(|v| v * v).sum::<f32>().sqrt();
    if norm > 1e-6 {
        let inv = 1.0 / norm;
        for v in out.iter_mut() {
            *v *= inv;
        }
    }
}
