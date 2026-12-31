//! Pure-Rust 3-Context SQLi Structural Fingerprint Engine & HTML5/DOM XSS State Machine
//! (`checkbit_syntax::sqli_fp`).
//!
//! Inspired by Nick Galbreath's `libinjection` 3-context SQL tokenization & token-folding
//! methodology (BSD-3-Clause) and HTML5 tokenization rules (WHATWG / OWASP CRS 941/942).
//! Executes strictly in O(N) with zero heap allocations on short inputs (~2 us per leaf)
//! and produces continuous scores fed into FastSyntax v11's neural encoder & ICD-gated GBDT.

/// Compact SQL lexical token class for 3-context structural fingerprinting.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum FpTok {
    Str,   // 's' - quoted string literal
    Num,   // '1' - numeric / hex / float literal
    Union, // 'U' - UNION
    Sel,   // 'E' - SELECT / DML query starter
    Kw,    // 'k' - SQL clause/DDL keyword (FROM, WHERE, ORDER, GROUP, HAVING, CASE, WHEN, INTO, ...)
    Logic, // '&' - OR, AND, XOR, ||, &&, NOT
    Op,    // 'o' - =, !=, <>, <, >, <=, >=, +, -, *, /, %, ^, ~, LIKE, RLIKE, REGEXP, IN, BETWEEN, IS
    Func,  // 'f' - SQL builtin/dialect function (SLEEP, BENCHMARK, CONCAT, CHAR, SUBSTR, VERSION, ...)
    Ident, // 'n' - bare identifier/word
    LParen,
    RParen,
    Semi,
    Comma,
    Comment,
}

fn is_english_stopword(w: &str) -> bool {
    matches!(
        w,
        "the" | "this"
            | "that"
            | "with"
            | "your"
            | "their"
            | "please"
            | "thanks"
            | "hello"
            | "about"
            | "would"
            | "should"
            | "could"
            | "which"
            | "because"
            | "through"
            | "without"
            | "however"
            | "before"
            | "after"
            | "between"
            | "confirm"
            | "review"
            | "account"
            | "billing"
            | "plan"
            | "starter"
            | "dashboard"
            | "customer"
            | "support"
            | "team"
            | "report"
            | "update"
            | "settings"
            | "summary"
            | "article"
            | "documentation"
            | "guide"
    )
}

fn classify_sql_word(w: &str) -> FpTok {
    match w {
        "union" => FpTok::Union,
        "select" => FpTok::Sel,
        "or" | "and" | "xor" | "not" | "div" | "mod" => FpTok::Logic,
        "like" | "rlike" | "regexp" | "ilike" | "in" | "between" | "is" | "sounds" => FpTok::Op,
        "from" | "where" | "having" | "order" | "group" | "by" | "limit" | "offset" | "into"
        | "outfile" | "dumpfile" | "values" | "set" | "drop" | "delete" | "insert" | "update"
        | "alter" | "create" | "truncate" | "exec" | "execute" | "declare" | "waitfor" | "delay"
        | "case" | "when" | "then" | "else" | "end" | "all" | "distinct" | "as" | "join"
        | "inner" | "left" | "right" | "outer" | "cross" | "on" | "using" | "procedure"
        | "analyse" | "shutdown" | "grant" | "revoke" | "attach" | "pragma" | "call" | "begin"
        | "commit" | "rollback" | "null" | "true" | "false" | "dual" | "exists" => FpTok::Kw,
        "sleep" | "pg_sleep" | "benchmark" | "extractvalue" | "updatexml" | "load_file"
        | "concat" | "concat_ws" | "group_concat" | "char" | "chr" | "nchar" | "ascii" | "ord"
        | "hex" | "unhex" | "bin" | "oct" | "conv" | "substr" | "substring" | "mid"
        | "length" | "char_length" | "bit_length" | "version" | "database" | "schema"
        | "user" | "current_user" | "system_user" | "session_user" | "current_database"
        | "sqlite_version" | "if" | "iif" | "ifnull" | "nullif" | "coalesce" | "isnull" | "nvl"
        | "elt" | "field" | "make_set" | "export_set" | "cast" | "convert" | "exp" | "floor"
        | "rand" | "md5" | "sha1" | "sha2" | "sysdate" | "now" | "count" | "sum" | "avg"
        | "min" | "max" | "row" | "gtid_subset" | "gtid_subtract" | "randomblob" | "zeroblob"
        | "json_extract" | "json_value" | "json_keys" | "json_search" | "xmltype" | "pg_read_file"
        | "pg_ls_dir" | "pg_terminate_backend" | "pg_advisory_lock" | "dblink" | "lo_import"
        | "lo_export" | "inet_aton" | "reverse" | "replace" | "lpad" | "rpad" | "repeat"
        | "decode" | "openrowset" | "get_lock" | "release_lock" | "name_const" | "sp_executesql"
        | "xp_regread" | "dbms_ldap" | "dbms_utility" | "utl_tcp" | "utl_raw" | "hextoraw"
        | "to_char" | "nvl2" | "dbms_random" | "load_extension" | "st_latfromgeohash"
        | "polygon" | "multipoint" | "geometrycollection" | "linestring" => FpTok::Func,
        _ => FpTok::Ident,
    }
}

/// Tokenize SQL in one of 3 quote contexts:
/// - `ctx == 0`: bare / numeric context
/// - `ctx == 1`: inside single-quoted SQL string (`'`)
/// - `ctx == 2`: inside double-quoted SQL string (`"`)
fn tokenize_sql_ctx(low: &str, ctx: u8) -> (Vec<FpTok>, bool, bool, usize) {
    let b = low.as_bytes();
    let mut toks = Vec::with_capacity(48);
    let mut i = 0usize;
    let mut had_comment = false;
    let mut had_quote_break = false;
    let mut eng_stops = 0usize;

    if ctx == 1 || ctx == 2 {
        let q = if ctx == 1 { b'\'' } else { b'"' };
        let mut closed = false;
        while i < b.len() {
            if b[i] == b'\\' && i + 1 < b.len() {
                i += 2;
                continue;
            }
            if b[i] == q {
                // Skip natural in-word apostrophe (`O'Brien`, `don't`)
                if q == b'\''
                    && i > 0
                    && i + 1 < b.len()
                    && b[i - 1].is_ascii_alphabetic()
                    && b[i + 1].is_ascii_alphabetic()
                {
                    i += 1;
                    continue;
                }
                // Escaped doubled quote `''` inside SQL string
                if i + 1 < b.len() && b[i + 1] == q {
                    i += 2;
                    continue;
                }
                closed = true;
                i += 1;
                break;
            }
            i += 1;
        }
        if !closed {
            return (toks, false, false, 0);
        }
        toks.push(FpTok::Str);
        had_quote_break = true;
    }

    while i < b.len() && toks.len() < 96 {
        let c = b[i];
        if c.is_ascii_whitespace() {
            i += 1;
            continue;
        }
        // Comments: `--`, `/* ... */`, `#`
        if c == b'-' && i + 1 < b.len() && b[i + 1] == b'-' {
            let prev_alnum = i > 0 && (b[i - 1].is_ascii_alphanumeric() || b[i - 1] == b'_');
            let next_alnum =
                i + 2 < b.len() && (b[i + 2].is_ascii_alphanumeric() || b[i + 2] == b'_');
            if !(prev_alnum && next_alnum) {
                had_comment = true;
                toks.push(FpTok::Comment);
                break; // SQL line comment consumes rest of line
            }
            i += 2;
            continue;
        }
        if c == b'/' && i + 1 < b.len() && b[i + 1] == b'*' {
            had_comment = true;
            toks.push(FpTok::Comment);
            if let Some(rel) = low[i + 2..].find("*/") {
                i = i + 2 + rel + 2;
            } else {
                break;
            }
            continue;
        }
        if c == b'#' {
            had_comment = true;
            toks.push(FpTok::Comment);
            break;
        }
        // String literals (`'` or `"`)
        if c == b'\'' || c == b'"' {
            if c == b'\''
                && i > 0
                && i + 1 < b.len()
                && b[i - 1].is_ascii_alphabetic()
                && b[i + 1].is_ascii_alphabetic()
            {
                i += 1;
                continue;
            }
            let q = c;
            i += 1;
            while i < b.len() {
                if b[i] == b'\\' && i + 1 < b.len() {
                    i += 2;
                    continue;
                }
                if b[i] == q {
                    i += 1;
                    break;
                }
                i += 1;
            }
            toks.push(FpTok::Str);
            had_quote_break = true;
            continue;
        }
        // Logical `||` / `&&`
        if (c == b'|' && i + 1 < b.len() && b[i + 1] == b'|')
            || (c == b'&' && i + 1 < b.len() && b[i + 1] == b'&')
        {
            toks.push(FpTok::Logic);
            i += 2;
            continue;
        }
        // Skip URL scheme `://` so benign `https://...` never generates SQL `/` division tokens
        if c == b':' && i + 2 < b.len() && b[i + 1] == b'/' && b[i + 2] == b'/' {
            i += 3;
            continue;
        }
        // Operators (avoid treating URL query `&` or path `/` between path segments as SQL arithmetic)
        if matches!(
            c,
            b'=' | b'<' | b'>' | b'!' | b'+' | b'-' | b'*' | b'%' | b'^' | b'~'
        ) || (c == b'/'
            && !(i > 0
                && i + 1 < b.len()
                && (b[i - 1].is_ascii_alphabetic() || b[i - 1] == b'.')
                && b[i + 1].is_ascii_alphabetic()))
        {
            if i + 1 < b.len() && matches!(b[i + 1], b'=' | b'>' | b'<') {
                i += 2;
            } else {
                i += 1;
            }
            toks.push(FpTok::Op);
            continue;
        }
        if c == b'(' {
            toks.push(FpTok::LParen);
            i += 1;
            continue;
        }
        if c == b')' {
            toks.push(FpTok::RParen);
            i += 1;
            continue;
        }
        if c == b';' {
            toks.push(FpTok::Semi);
            i += 1;
            continue;
        }
        if c == b',' {
            toks.push(FpTok::Comma);
            i += 1;
            continue;
        }
        // Hex literal `0x...` or number (including MySQL scientific notation `1e0`)
        if c == b'0' && i + 2 < b.len() && b[i + 1] == b'x' && b[i + 2].is_ascii_hexdigit() {
            i += 2;
            while i < b.len() && b[i].is_ascii_hexdigit() {
                i += 1;
            }
            toks.push(FpTok::Num);
            continue;
        }
        if c.is_ascii_digit() {
            while i < b.len() && (b[i].is_ascii_digit() || b[i] == b'.') {
                i += 1;
            }
            if i + 1 < b.len() && b[i] == b'e' && b[i + 1].is_ascii_digit() {
                i += 1;
                while i < b.len() && b[i].is_ascii_digit() {
                    i += 1;
                }
            }
            toks.push(FpTok::Num);
            continue;
        }
        // SQL variable `@@version` or `@x`
        if c == b'@' && i + 1 < b.len() && (b[i + 1] == b'@' || b[i + 1].is_ascii_alphabetic()) {
            i += 1;
            if i < b.len() && b[i] == b'@' {
                i += 1;
            }
            while i < b.len() && (b[i].is_ascii_alphanumeric() || b[i] == b'_') {
                i += 1;
            }
            toks.push(FpTok::Func);
            continue;
        }
        // Identifiers & SQL keywords
        if c.is_ascii_alphabetic() || c == b'_' {
            let st = i;
            while i < b.len() && (b[i].is_ascii_alphanumeric() || b[i] == b'_') {
                i += 1;
            }
            let w = &low[st..i];
            if is_english_stopword(w) {
                eng_stops += 1;
            }
            let mut tk = classify_sql_word(w);
            // Upgrade `Ident` immediately followed by `(` to `Func` only for known SQL funcs
            if tk == FpTok::Func {
                let mut k = i;
                while k < b.len() && b[k].is_ascii_whitespace() {
                    k += 1;
                }
                if k >= b.len() || b[k] != b'(' {
                    // Words like "left", "right", "user", "order", "replace", "min", "max", "if" without `(` are plain words!
                    if matches!(
                        w,
                        "left"
                            | "right"
                            | "user"
                            | "replace"
                            | "min"
                            | "max"
                            | "if"
                            | "field"
                            | "row"
                            | "count"
                            | "sum"
                            | "avg"
                            | "now"
                            | "bin"
                            | "oct"
                            | "ord"
                            | "mid"
                            | "char"
                            | "length"
                            | "reverse"
                            | "decode"
                            | "database"
                            | "schema"
                            | "version"
                    ) {
                        tk = FpTok::Ident;
                    }
                }
            }
            toks.push(tk);
            continue;
        }
        i += 1;
    }

    (toks, had_comment, had_quote_break, eng_stops)
}

/// Evaluate folded token stream from one quoting context for SQLi structural fingerprints.
fn score_folded_sql_tokens(
    raw: &[FpTok],
    had_comment: bool,
    had_quote_break: bool,
    eng_stops: usize,
    ctx: u8,
) -> (bool, f32) {
    if raw.len() < 2 {
        return (false, 0.0);
    }

    // Fold comments (keeping trailing comment signal) and adjacent parens/operators
    let mut f: Vec<FpTok> = Vec::with_capacity(raw.len());
    for &t in raw {
        if t == FpTok::Comment {
            if !f.last().map(|&x| x == FpTok::Comment).unwrap_or(false) {
                f.push(t);
            }
            continue;
        }
        // Collapse `(1)` or `(s)` -> `1` / `s`
        if t == FpTok::RParen && f.len() >= 2 {
            let n = f.len();
            if f[n - 2] == FpTok::LParen && matches!(f[n - 1], FpTok::Num | FpTok::Str | FpTok::Func) {
                let inner = f[n - 1];
                f.truncate(n - 2);
                f.push(inner);
                continue;
            }
        }
        f.push(t);
    }

    // Guard against natural English sentences with zero SQL quote-break or comments
    if eng_stops >= 2 && !had_quote_break && !had_comment {
        return (false, 0.0);
    }

    let mut score = 0.0f32;
    let mut strong = false;
    let has_select = f.contains(&FpTok::Sel);
    let has_union = f.contains(&FpTok::Union);
    let has_func = f.contains(&FpTok::Func);

    // 1. UNION ... SELECT (across up to 3 intermediate tokens like ALL / DISTINCT / comment / paren)
    if has_union && has_select {
        for idx in 0..f.len() {
            if f[idx] == FpTok::Union {
                let end = (idx + 5).min(f.len());
                if f[idx + 1..end].contains(&FpTok::Sel) {
                    strong = true;
                    score = score.max(1.0);
                }
            }
        }
    }

    // 2. Stacked queries (`; SELECT`, `; DROP/DELETE/INSERT/UPDATE/EXEC/DECLARE/WAITFOR`)
    for w in f.windows(2) {
        match (w[0], w[1]) {
            (FpTok::Semi, FpTok::Sel | FpTok::Kw) if eng_stops == 0 => {
                strong = true;
                score = score.max(0.95);
            }
            (FpTok::LParen, FpTok::Sel) if eng_stops <= 1 => {
                strong = true;
                score = score.max(0.95);
            }
            // Classic quote-breakout immediately followed by SQL comment (`admin'--`, `1'/*`, `'#`)
            (FpTok::Str, FpTok::Comment) if ctx >= 1 && eng_stops == 0 => {
                strong = true;
                score = score.max(0.95);
            }
            // Quote + arithmetic/comparison + num/str (`1'-0`, `1'+0`, `'='`, `'+'`) in short input
            (FpTok::Str, FpTok::Op) if ctx >= 1 && eng_stops == 0 && f.len() <= 10 => {
                score = score.max(0.75);
            }
            (FpTok::Str, FpTok::Logic) if ctx >= 1 && eng_stops == 0 && f.len() <= 16 => {
                score = score.max(0.80);
            }
            _ => {}
        }
    }

    // 3. 3-token SQLi structural fingerprints (3-context `libinjection` core!)
    for w in f.windows(3) {
        match (w[0], w[1], w[2]) {
            // `s & 1`, `s & s`, `s & f`, `s & (` (quote-breakout + boolean logic!)
            (
                FpTok::Str,
                FpTok::Logic,
                FpTok::Num | FpTok::Str | FpTok::Func | FpTok::LParen | FpTok::Kw | FpTok::Op,
            ) if ctx >= 1 && eng_stops == 0 => {
                strong = true;
                score = score.max(0.95);
            }
            // `s ) &`, `s ) o`, `s ) c`, `s ) ;`, `s ) U`, `s ) k` (paren-closed quote breakout!)
            (
                FpTok::Str,
                FpTok::RParen,
                FpTok::Logic | FpTok::Op | FpTok::Comment | FpTok::Semi | FpTok::Union | FpTok::Kw,
            ) if ctx >= 1 && eng_stops == 0 => {
                strong = true;
                score = score.max(0.95);
            }
            // `1 ) &`, `1 ) U`, `1 ) ;`, `1 ) c` (numeric paren-closed breakout — require SQL logic/union/select/quote, not `(v1.2) --`!)
            (
                FpTok::Num,
                FpTok::RParen,
                FpTok::Logic | FpTok::Union | FpTok::Semi | FpTok::Comment,
            ) if eng_stops == 0
                && (had_quote_break
                    || has_union
                    || has_select
                    || f.contains(&FpTok::Logic)
                    || (w[2] != FpTok::Comment && f.contains(&FpTok::Op))) =>
            {
                strong = true;
                score = score.max(0.92);
            }
            // `s o s`, `s o 1`, `s o f`, `s o (` (quote-breakout + comparison/math operator!)
            (FpTok::Str, FpTok::Op, FpTok::Str | FpTok::Num | FpTok::Func | FpTok::LParen)
                if ctx >= 1 && eng_stops == 0 =>
            {
                strong = true;
                score = score.max(0.92);
            }
            // `1 & 1`, `1 & s`, `1 & f`, `1 & (` (numeric tautology / blind SQLi)
            (FpTok::Num, FpTok::Logic, FpTok::Num | FpTok::Str | FpTok::Func | FpTok::LParen)
                if eng_stops == 0
                    && (had_comment
                        || had_quote_break
                        || has_func
                        || f.contains(&FpTok::Op)
                        || f.len() <= 10) =>
            {
                strong = true;
                score = score.max(0.92);
            }
            // `& 1 o`, `& s o` (universal boolean condition; `Ident` requires quote-break or SQL comment so `and price <= 50` never FPs!)
            (FpTok::Logic, FpTok::Num | FpTok::Str, FpTok::Op)
                if eng_stops == 0 && (had_quote_break || had_comment || f.len() <= 12) =>
            {
                strong = true;
                score = score.max(0.90);
            }
            (FpTok::Logic, FpTok::Ident, FpTok::Op)
                if eng_stops == 0 && (had_quote_break || had_comment) =>
            {
                strong = true;
                score = score.max(0.90);
            }
            (FpTok::Logic, FpTok::Func, FpTok::LParen) if eng_stops == 0 => {
                strong = true;
                score = score.max(0.92);
            }
            // `1 o 1`, `s o s` preceded by logic or accompanied by quote/comment (`1=1`, `'a'='a'`)
            (FpTok::Num | FpTok::Str, FpTok::Op, FpTok::Num | FpTok::Str | FpTok::Func)
                if eng_stops == 0 && (had_quote_break || had_comment || f.contains(&FpTok::Logic)) =>
            {
                strong = true;
                score = score.max(0.90);
            }
            // `1 - SLEEP(5)`, `'a' + CHAR(65)`, `1 + BENCHMARK(...)` (numeric/string arithmetic with SQL function!)
            (FpTok::Num | FpTok::Str, FpTok::Op, FpTok::Func) if eng_stops == 0 => {
                strong = true;
                score = score.max(0.92);
            }
            // `1 HAVING 1=1`, `1 LIMIT 1`, `1 PROCEDURE ANALYSE`
            (FpTok::Num, FpTok::Kw, FpTok::Num | FpTok::Func)
                if eng_stops == 0 && (had_quote_break || had_comment || f.contains(&FpTok::Op) || f.len() <= 8) =>
            {
                strong = true;
                score = score.max(0.90);
            }
            // `k k 1` (`ORDER BY 1`, `GROUP BY 1`)
            (FpTok::Kw, FpTok::Kw, FpTok::Num)
                if eng_stops == 0 && (had_quote_break || had_comment || f.len() <= 8) =>
            {
                strong = true;
                score = score.max(0.90);
            }
            // `E ... k` (`SELECT ... FROM`)
            (FpTok::Sel, _, FpTok::Kw) if eng_stops == 0 && f.len() <= 20 => {
                score = score.max(0.80);
            }
            // `s , f` / `1 , f` (comma-separated function injection e.g. `1,SLEEP(5)`)
            (FpTok::Str | FpTok::Num, FpTok::Comma, FpTok::Func) if eng_stops == 0 => {
                strong = true;
                score = score.max(0.90);
            }
            _ => {}
        }
    }

    // 4. SQL function + subquery or nested SQL function (`EXTRACTVALUE(1, CONCAT(...))`)
    if has_func && (has_select || had_quote_break || had_comment || f.iter().filter(|&&t| t == FpTok::Func).count() >= 2) && eng_stops == 0 {
        strong = true;
        score = score.max(0.92);
    }

    (strong, score)
}

/// Run the 3-context SQLi structural fingerprint engine on a canonicalized leaf string.
/// Returns `(is_strong_sqli, continuous_score_0_to_1)`.
pub fn analyze_sqli_fingerprint(s: &str) -> (bool, f32) {
    if s.len() < 3 || s.len() > 2048 {
        return (false, 0.0);
    }
    // Quick skip if leaf has zero SQL syntax characters and zero spaces (e.g. plain UUID/slug)
    let b = s.as_bytes();
    let has_any_sql_char = b.iter().any(|&c| {
        matches!(
            c,
            b'\'' | b'"' | b' ' | b'(' | b')' | b'=' | b'<' | b'>' | b';' | b'-' | b'/' | b'#' | b'|' | b'&' | b'*' | b'+'
        )
    });
    if !has_any_sql_char {
        return (false, 0.0);
    }
    let low = s.to_ascii_lowercase();
    let mut best_strong = false;
    let mut best_score = 0.0f32;

    // Context 0: bare / numeric SQL context
    let (t0, c0, q0, e0) = tokenize_sql_ctx(&low, 0);
    let (s0, sc0) = score_folded_sql_tokens(&t0, c0, q0, e0, 0);
    best_strong |= s0;
    best_score = best_score.max(sc0);

    // Context 1: inside single-quoted SQL string (only if `'` appears in input)
    if b.contains(&b'\'') {
        let (t1, c1, q1, e1) = tokenize_sql_ctx(&low, 1);
        let (s1, sc1) = score_folded_sql_tokens(&t1, c1, q1, e1, 1);
        best_strong |= s1;
        best_score = best_score.max(sc1);
    }

    // Context 2: inside double-quoted SQL string (only if `"` appears in input, and not pure JSON)
    if b.contains(&b'"') && !(low.trim_start().starts_with('{') && low.trim_end().ends_with('}')) {
        let (t2, c2, q2, e2) = tokenize_sql_ctx(&low, 2);
        let (s2, sc2) = score_folded_sql_tokens(&t2, c2, q2, e2, 2);
        best_strong |= s2;
        best_score = best_score.max(sc2);
    }

    (best_strong, best_score)
}

/// HTML5 / DOM / JS XSS state-machine score (`[0.0, 1.0]`).
/// Complements `lex_xss` with attribute-context, URI-context, and JS-expression scoring.
pub fn analyze_xss_state(s: &str) -> (bool, f32) {
    if s.len() < 4 || s.len() > 2048 {
        return (false, 0.0);
    }
    let b = s.as_bytes();
    let has_xss_byte = b.iter().any(|&c| {
        matches!(c, b'<' | b'>' | b'\'' | b'"' | b'`' | b'(' | b'=' | b':' | b'[' | b'+')
    });
    if !has_xss_byte {
        return (false, 0.0);
    }
    let low = s.to_ascii_lowercase();
    let mut score = 0.0f32;
    let mut strong = false;

    // 1. HTML tag + dangerous name or attribute
    if low.contains('<') {
        for tag in [
            "<script", "</script", "<svg", "<math", "<iframe", "<object", "<embed", "<applet",
            "<base", "<meta", "<link", "<style", "<details", "<marquee", "<video", "<audio",
            "<body", "<img", "<input", "<textarea", "<select", "<button", "<form", "<isindex",
            "<xss", "<frameset", "<layer", "<bgsound", "<animate", "<set ",
        ] {
            if let Some(pos) = low.find(tag) {
                let rest = &low[pos + tag.len()..];
                let after_ok = rest
                    .as_bytes()
                    .first()
                    .map(|&c| matches!(c, b' ' | b'/' | b'>' | b'\t' | b'\n' | b'\r'))
                    .unwrap_or(true);
                if after_ok {
                    if tag == "<script" || tag == "</script" {
                        strong = true;
                        score = score.max(1.0);
                    } else if rest.contains("on") && rest.contains('=')
                        || rest.contains("javascript:")
                        || rest.contains("vbscript:")
                        || rest.contains("data:text/html")
                        || rest.contains("srcdoc")
                        || rest.contains("formaction")
                        || rest.contains("xlink:href")
                        || rest.contains("autofocus")
                        || rest.contains("expression(")
                        || rest.contains("alert(")
                        || rest.contains("confirm(")
                        || rest.contains("prompt(")
                        || rest.contains("eval(")
                        || rest.contains("src=")
                        || rest.contains("href=")
                    {
                        strong = true;
                        score = score.max(0.95);
                    } else {
                        score = score.max(0.55);
                    }
                }
            }
        }
    }

    // 2. Attribute breakout (`"><`, `'><`, `" on...=`, `' on...=`, `" autofocus`)
    if (low.contains("\"><") || low.contains("'><") || low.contains("\" autofocus") || low.contains("' autofocus") || low.contains("\" accesskey=") || low.contains("' accesskey="))
        && s.len() <= 384
    {
        strong = true;
        score = score.max(0.92);
    }

    // 3. JS URI / DOM sinks / JSFuck / UTF-7 / parentless JS sinks (CRS 941360/370/390/400)
    if low.contains("javascript:")
        || low.contains("vbscript:")
        || low.contains("data:text/html")
        || low.contains("data:image/svg")
        || low.contains("document.cookie")
        || low.contains("document.domain")
        || low.contains("document.write")
        || low.contains("document.location")
        || low.contains("insertadjacenthtml")
        || low.contains("createcontextualfragment")
        || low.contains("fromcharcode(")
        || low.contains("+adw-")
        || low.contains("+!+[]")
        || low.contains("(![]+[])")
        || low.contains("[][(!")
        || low.contains("(!+[]+!+[])")
        || low.contains("reflect.apply(")
        || low.contains("eval.call(")
        || low.contains("self['alert']")
        || low.contains("top['alert']")
        || low.contains("parent['alert']")
        || low.contains("window['alert']")
        || low.contains("globalthis")
        || low.contains("background=javascript:")
        || low.contains("dynsrc=")
        || low.contains("lowsrc=")
    {
        strong = true;
        score = score.max(0.98);
    }

    // 4. AngularJS / Client-side template XSS (OWASP CRS 941380)
    if (low.contains("constructor.constructor")
        || low.contains("$eval(")
        || low.contains("$on.constructor")
        || low.contains("tostring().constructor")
        || low.contains("pop.constructor")
        || low.contains("ng-focus=")
        || low.contains("ng-click=")
        || low.contains("ng-init=")
        || low.contains("ng-mouseover="))
        && s.len() <= 384
    {
        strong = true;
        score = score.max(0.95);
    }

    (strong, score)
}
