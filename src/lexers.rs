//! FastSyntax v10 Pure-Rust Semantic Micro-Lexers (SQL, HTML5/DOM/JS XSS, POSIX/Windows Shell,
//! Template/SSTI/EL/SSI, XXE/SSRF/Open-Redirect, GraphQL, LDAP) & Hardened Passive Per-Field
//! Contextual Priors (Stage 2b + Stage 4) — Zero External Dependencies.
//!
//! v10 Security Hardening:
//! - Linear O(N) full-tag scanning in `lex_xss` (no 240-byte truncation, no 24-char tag cap)
//! - SQL lexer expanded to 256 tokens + `||`, `&&`, `IN`, `BETWEEN`, `IS`
//! - GraphQL alias counter ignores whitespace before `:` (`alias : field`)
//! - `FieldPriorTracker` requires >= 25 observations from >= 5 distinct source-IP buckets,
//!   bounded eviction, opt-out switch for stateless benchmarks, and NEVER suppresses deterministic Stage 2b hits.

use std::collections::HashMap;

/// Structured AST signals extracted by Stage 2b micro-lexers.
/// Fed BOTH into deterministic high-precision guards AND as 16 live scalar features into v10.
#[derive(Clone, Copy, Debug, Default)]
pub struct LexerSignals {
    pub sql_clause_depth: u8,
    pub sql_breakout_tautology: bool,
    pub sql_stacked_or_subquery: bool,
    pub sql_dialect_primitive: bool,
    pub xss_tag_event_or_uri: bool,
    pub xss_attr_breakout: bool,
    pub cmdi_chain_exec: bool,
    pub cmdi_shellshock_or_subshell: bool,
    pub ssti_template_or_el: bool,
    pub xxe_or_dtd: bool,
    pub ssrf_internal_or_scheme: bool,
    pub open_redirect_trick: bool,
    pub path_traversal_or_sensitive: bool,
    pub graphql_abuse: bool,
    pub ldap_injection: bool,
    pub cmdi_win_or_obf: bool,
}

impl LexerSignals {
    /// Convert into 16 normalized `[0.0, 1.0]` AST scalar features for neural fusion.
    #[inline]
    pub fn to_scalars(self) -> [f32; 16] {
        [
            (self.sql_clause_depth as f32 / 3.0).min(1.0),
            if self.sql_breakout_tautology { 1.0 } else { 0.0 },
            if self.sql_stacked_or_subquery { 1.0 } else { 0.0 },
            if self.sql_dialect_primitive { 1.0 } else { 0.0 },
            if self.xss_tag_event_or_uri { 1.0 } else { 0.0 },
            if self.xss_attr_breakout { 1.0 } else { 0.0 },
            if self.cmdi_chain_exec { 1.0 } else { 0.0 },
            if self.cmdi_shellshock_or_subshell { 1.0 } else { 0.0 },
            if self.ssti_template_or_el { 1.0 } else { 0.0 },
            if self.xxe_or_dtd { 1.0 } else { 0.0 },
            if self.ssrf_internal_or_scheme { 1.0 } else { 0.0 },
            if self.open_redirect_trick { 1.0 } else { 0.0 },
            if self.path_traversal_or_sensitive { 1.0 } else { 0.0 },
            if self.graphql_abuse { 1.0 } else { 0.0 },
            if self.ldap_injection { 1.0 } else { 0.0 },
            if self.cmdi_win_or_obf { 1.0 } else { 0.0 },
        ]
    }

    #[inline]
    pub fn merge(&mut self, other: Self) {
        self.sql_clause_depth = self.sql_clause_depth.max(other.sql_clause_depth);
        self.sql_breakout_tautology |= other.sql_breakout_tautology;
        self.sql_stacked_or_subquery |= other.sql_stacked_or_subquery;
        self.sql_dialect_primitive |= other.sql_dialect_primitive;
        self.xss_tag_event_or_uri |= other.xss_tag_event_or_uri;
        self.xss_attr_breakout |= other.xss_attr_breakout;
        self.cmdi_chain_exec |= other.cmdi_chain_exec;
        self.cmdi_shellshock_or_subshell |= other.cmdi_shellshock_or_subshell;
        self.ssti_template_or_el |= other.ssti_template_or_el;
        self.xxe_or_dtd |= other.xxe_or_dtd;
        self.ssrf_internal_or_scheme |= other.ssrf_internal_or_scheme;
        self.open_redirect_trick |= other.open_redirect_trick;
        self.path_traversal_or_sensitive |= other.path_traversal_or_sensitive;
        self.graphql_abuse |= other.graphql_abuse;
        self.ldap_injection |= other.ldap_injection;
        self.cmdi_win_or_obf |= other.cmdi_win_or_obf;
    }

    /// Two-tier deterministic verdict used by FastSyntax v11:
    /// - Tier A (unconditional exploit syntax: Shellshock/subshell, XXE, GraphQL abuse, active HTML
    ///   tag/event/URI XSS, stacked/subquery SQLi, SSTI/EL/PHP/NoSQL, Windows/obfuscated CMDi) ALWAYS
    ///   blocks (even after a prose prefix, closing C3 prose-prefix bypasses!).
    /// - Tier B (context-sensitive traversal, bare tautology, shell chains, SSRF, LDAP, open redirect)
    ///   hard-blocks on non-prose inputs and flows into ICD-gated V11Model when `is_prose_leaf == true`
    ///   so technical documentation gets 4-Channel Benign Morphology Veto!
    #[inline]
    pub fn high_precision_hit(
        self,
        is_watch_surface: bool,
        is_prose_leaf: bool,
    ) -> Option<(&'static str, &'static str)> {
        if self.cmdi_shellshock_or_subshell || self.cmdi_win_or_obf {
            return Some(("cmdi", "lexer_shell_subexpr_or_win"));
        }
        if self.xxe_or_dtd {
            return Some(("ssti_nosql_xxe", "lexer_xxe_dtd"));
        }
        if self.graphql_abuse {
            return Some(("ssti_nosql_xxe", "lexer_graphql_abuse"));
        }
        if self.ssti_template_or_el {
            return Some(("ssti_nosql_xxe", "lexer_ssti_template_expr"));
        }
        if is_watch_surface {
            return None;
        }
        if self.xss_tag_event_or_uri {
            return Some(("xss", "lexer_html_event_or_uri"));
        }
        if self.sql_stacked_or_subquery {
            return Some(("sqli", "lexer_sql_ast_breakout"));
        }
        if is_prose_leaf {
            return None;
        }
        if self.ssrf_internal_or_scheme {
            return Some(("ssti_nosql_xxe", "lexer_ssrf_uri"));
        }
        if self.open_redirect_trick {
            return Some(("traversal", "lexer_open_redirect"));
        }
        if self.ldap_injection {
            return Some(("sqli", "lexer_ldap_filter"));
        }
        if self.path_traversal_or_sensitive {
            return Some(("traversal", "lexer_path_traversal"));
        }
        if self.sql_breakout_tautology {
            return Some(("sqli", "lexer_sql_ast_breakout"));
        }
        if self.xss_attr_breakout {
            return Some(("xss", "lexer_html_attr_breakout"));
        }
        if self.cmdi_chain_exec {
            return Some(("cmdi", "lexer_shell_command_chain"));
        }
        if self.sql_clause_depth >= 2 && self.sql_dialect_primitive {
            return Some(("sqli", "lexer_sql_clause_and_dialect"));
        }
        if self.sql_clause_depth >= 3 {
            return Some(("sqli", "lexer_sql_deep_ast"));
        }
        None
    }

    /// High-confidence deterministic AST verdict (legacy v10 & header/cookie helper).
    /// `is_watch_surface` is ONLY true for explicitly operator-configured watch/doc routes;
    /// learned Stage 4 priors NEVER suppress deterministic Stage 2b exploit hits.
    #[inline]
    pub fn deterministic_hit(self, is_watch_surface: bool) -> Option<(&'static str, &'static str)> {
        if self.cmdi_shellshock_or_subshell || self.cmdi_win_or_obf {
            return Some(("cmdi", "lexer_shell_subexpr_or_win"));
        }
        if self.xxe_or_dtd {
            return Some(("ssti_nosql_xxe", "lexer_xxe_dtd"));
        }
        if self.ssrf_internal_or_scheme {
            return Some(("ssti_nosql_xxe", "lexer_ssrf_uri"));
        }
        if self.ssti_template_or_el {
            return Some(("ssti_nosql_xxe", "lexer_ssti_template_expr"));
        }
        if self.graphql_abuse {
            return Some(("ssti_nosql_xxe", "lexer_graphql_abuse"));
        }
        if is_watch_surface {
            return None;
        }
        if self.open_redirect_trick {
            return Some(("traversal", "lexer_open_redirect"));
        }
        if self.ldap_injection {
            return Some(("sqli", "lexer_ldap_filter"));
        }
        if self.path_traversal_or_sensitive {
            return Some(("traversal", "lexer_path_traversal"));
        }
        if self.xss_tag_event_or_uri {
            return Some(("xss", "lexer_html_event_or_uri"));
        }
        if self.sql_breakout_tautology || self.sql_stacked_or_subquery {
            return Some(("sqli", "lexer_sql_ast_breakout"));
        }
        if self.xss_attr_breakout {
            return Some(("xss", "lexer_html_attr_breakout"));
        }
        if self.cmdi_chain_exec {
            return Some(("cmdi", "lexer_shell_command_chain"));
        }
        if self.sql_clause_depth >= 2 && self.sql_dialect_primitive {
            return Some(("sqli", "lexer_sql_clause_and_dialect"));
        }
        if self.sql_clause_depth >= 3 {
            return Some(("sqli", "lexer_sql_deep_ast"));
        }
        None
    }
}

/// Run all semantic micro-lexers on a single canonicalized string.
pub fn analyze_leaf(s: &str) -> LexerSignals {
    analyze_leaf_with_context("body", "", s)
}

#[inline]
fn is_english_prose_leaf(s: &str) -> bool {
    s.len() > 80 && s.bytes().filter(|&c| c == b' ').count() >= 5
}

/// Run all semantic micro-lexers with channel + field-key awareness.
pub fn analyze_leaf_with_context(channel: &str, key: &str, s: &str) -> LexerSignals {
    if s.len() < 3 {
        return LexerSignals::default();
    }
    let mut sig = LexerSignals::default();
    if channel == "graphql_query" {
        lex_graphql(s, &mut sig);
        return sig;
    }
    lex_sql(s, &mut sig);
    lex_xss(s, &mut sig);
    lex_cmdi(s, &mut sig);
    lex_ssti(s, &mut sig);
    lex_xxe_ssrf(channel, key, s, &mut sig);
    lex_open_redirect(channel, key, s, &mut sig);
    lex_traversal(channel, s, &mut sig);
    lex_ldap(s, &mut sig);
    if key.eq_ignore_ascii_case("query") && s.contains('{') {
        lex_graphql(s, &mut sig);
    }
    sig
}

// ── 1. SQL Semantic Micro-Lexer (up to 256 tokens) ───────────────────────────

#[derive(Clone, Copy, PartialEq, Eq)]
enum SqlTok {
    BreakQuote,
    Select,
    Union,
    From,
    Where,
    OrderGroup,
    By,
    Logic, // OR / AND / XOR / || / &&
    DangerVerb,
    DialectFunc,
    CompareOp, // =, !=, <>, <, >, LIKE, RLIKE, REGEXP, IN, BETWEEN, IS
    Comment,   // --, /*, #
    Semi,
    LParen,
    RParen,
    Num,
    HexLit,
    BoolLit,
    Word,
    EnglishStop,
}

fn lex_sql(s: &str, out: &mut LexerSignals) {
    let low = s.to_ascii_lowercase();
    let b = low.as_bytes();
    let mut toks: Vec<SqlTok> = Vec::with_capacity(64);

    if low.contains("::int")
        || low.contains("::text")
        || low.contains("::json")
        || low.contains("::varchar")
        || low.contains("::regclass")
        || low.contains("::boolean")
        || low.contains("/*!")
        || low.contains("@@version")
        || low.contains("@@datadir")
        || low.contains("@@hostname")
        || low.contains("information_schema")
        || low.contains("pg_catalog")
        || low.contains("pg_sleep")
        || low.contains("sqlite_master")
        || low.contains("sqlite_version")
        || low.contains("sys.tables")
        || low.contains("sysobjects")
        || low.contains("all_tables")
        || low.contains("all_tab_columns")
        || low.contains("msysaccessobjects")
        || low.contains("dual where")
        || low.contains("from dual")
        || low.contains("utl_inaddr")
        || low.contains("utl_http")
        || low.contains("dbms_pipe")
        || low.contains("dbms_lock")
        || low.contains("pg_read_file")
        || low.contains("pg_ls_dir")
        || low.contains("gtid_subset(")
        || low.contains("gtid_subtract(")
        || low.contains("randomblob(")
        || low.contains("zeroblob(")
        || low.contains("xmltype(")
        || low.contains("v$version")
        || low.contains("v$instance")
        || low.contains("pg_shadow")
        || low.contains("mysql.user")
        || low.contains("master..sysdatabases")
        || low.contains("extractvalue(")
        || low.contains("updatexml(")
        || low.contains("load_file(")
        || low.contains("xp_cmdshell")
        || low.contains("dbms_xmlgen")
        || low.contains("utl_file")
        || low.contains("pg_stat_activity")
        || low.contains("current_database(")
        || low.contains("sqlite_schema")
        || low.contains("openrowset(")
        || low.contains("xp_dirtree")
        || low.contains("xp_fileexist")
        || low.contains("sp_oacreate")
        || low.contains("make_set(")
        || low.contains("export_set(")
        || low.contains("char_length(")
        || low.contains("json_extract(")
        || low.contains("json_value(")
        || low.contains("->>'$.")
        || low.contains("->'$.")
    {
        out.sql_dialect_primitive = true;
    }
    if low.contains("/*!") && !is_english_prose_leaf(s) {
        out.sql_stacked_or_subquery = true;
    }

    let mut i = 0usize;
    while i < b.len() && toks.len() < 256 {
        let c = b[i];
        if c.is_ascii_whitespace() || c == b'+' {
            i += 1;
            continue;
        }
        if c == b'-' && i + 1 < b.len() && b[i + 1] == b'-' {
            let prev_alnum = i > 0 && (b[i - 1].is_ascii_alphanumeric() || b[i - 1] == b'_');
            let next_alnum =
                i + 2 < b.len() && (b[i + 2].is_ascii_alphanumeric() || b[i + 2] == b'_');
            if !(prev_alnum && next_alnum) {
                toks.push(SqlTok::Comment);
            }
            i += 2;
            continue;
        }
        if c == b'/' && i + 1 < b.len() && b[i + 1] == b'*' {
            toks.push(SqlTok::Comment);
            i += 2;
            continue;
        }
        if c == b'#' {
            toks.push(SqlTok::Comment);
            i += 1;
            continue;
        }
        if (c == b'|' && i + 1 < b.len() && b[i + 1] == b'|')
            || (c == b'&' && i + 1 < b.len() && b[i + 1] == b'&')
        {
            toks.push(SqlTok::Logic);
            i += 2;
            continue;
        }
        if c == b'\'' {
            let in_word = i > 0
                && i + 1 < b.len()
                && b[i - 1].is_ascii_alphabetic()
                && b[i + 1].is_ascii_alphabetic();
            if !in_word {
                toks.push(SqlTok::BreakQuote);
            }
            i += 1;
            continue;
        }
        if c == b'"' {
            let next_is_colon = i + 1 < b.len() && b[i + 1] == b':';
            let prev_is_json = i > 0 && matches!(b[i - 1], b'{' | b',' | b':');
            let next_is_json = i + 1 < b.len() && matches!(b[i + 1], b'}' | b',' | b']');
            if !next_is_colon && !prev_is_json && !next_is_json {
                toks.push(SqlTok::BreakQuote);
            }
            i += 1;
            continue;
        }
        if c == b';' {
            toks.push(SqlTok::Semi);
            i += 1;
            continue;
        }
        if c == b'(' {
            toks.push(SqlTok::LParen);
            i += 1;
            continue;
        }
        if c == b')' {
            toks.push(SqlTok::RParen);
            i += 1;
            continue;
        }
        if c == b'='
            || c == b'<'
            || c == b'>'
            || (c == b'!' && i + 1 < b.len() && b[i + 1] == b'=')
        {
            toks.push(SqlTok::CompareOp);
            i += if i + 1 < b.len() && matches!(b[i + 1], b'=' | b'>') {
                2
            } else {
                1
            };
            continue;
        }
        if c == b'0' && i + 2 < b.len() && b[i + 1] == b'x' && b[i + 2].is_ascii_hexdigit() {
            i += 2;
            while i < b.len() && b[i].is_ascii_hexdigit() {
                i += 1;
            }
            toks.push(SqlTok::HexLit);
            out.sql_dialect_primitive = true;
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
            toks.push(SqlTok::Num);
            continue;
        }
        if c.is_ascii_alphabetic() || c == b'_' {
            let st = i;
            while i < b.len() && (b[i].is_ascii_alphanumeric() || b[i] == b'_') {
                i += 1;
            }
            let w = &low[st..i];
            let tk = match w {
                "select" => SqlTok::Select,
                "union" => SqlTok::Union,
                "from" => SqlTok::From,
                "where" | "having" => SqlTok::Where,
                "order" | "group" => SqlTok::OrderGroup,
                "by" => SqlTok::By,
                "or" | "and" | "xor" | "div" | "not" => SqlTok::Logic,
                "like" | "rlike" | "regexp" | "ilike" | "in" | "between" | "is" => {
                    SqlTok::CompareOp
                }
                "true" | "false" | "null" => SqlTok::BoolLit,
                "drop" | "delete" | "insert" | "update" | "exec" | "execute" | "declare"
                | "shutdown" | "alter" | "waitfor" | "case" | "when" | "cast" | "convert"
                | "into" | "outfile" | "dumpfile" | "benchmark" | "truncate" | "grant" => {
                    SqlTok::DangerVerb
                }
                "sleep" | "pg_sleep" | "concat" | "group_concat" | "char" | "chr" | "hex"
                | "unhex" | "extractvalue" | "updatexml" | "load_file" | "version" | "database"
                | "schema" | "current_user" | "system_user" | "substring" | "substr" | "ascii"
                | "mid" | "ifnull" | "coalesce" | "elt" | "make_set" | "iif" | "if" | "exp"
                | "floor" | "rand" | "md5" | "sha1" | "inet_aton" | "bit_length" | "sysdate"
                | "now" | "user" | "count" | "length" | "char_length" | "ord" | "bin" | "oct"
                | "conv" | "lpad" | "rpad" | "reverse" | "replace" | "nullif" | "isnull"
                | "nvl" | "decode" | "row" | "exists" | "json_keys" | "xmltype" => {
                    SqlTok::DialectFunc
                }
                "please" | "thanks" | "hello" | "question" | "explain" | "guide"
                | "documentation" | "article" | "should" | "would" | "could" | "which"
                | "because" | "through" | "without" | "something" | "trying" | "however" => {
                    SqlTok::EnglishStop
                }
                _ => SqlTok::Word,
            };
            toks.push(tk);
            continue;
        }
        i += 1;
    }

    if toks.len() < 2 {
        return;
    }
    let english_cnt = toks.iter().filter(|&&t| t == SqlTok::EnglishStop).count();
    let has_comment = toks.contains(&SqlTok::Comment);
    let has_break = toks.contains(&SqlTok::BreakQuote);

    let mut depth = 0u8;
    for w in toks.windows(2) {
        match (w[0], w[1]) {
            (SqlTok::Union, SqlTok::Select) => {
                depth = depth.saturating_add(2);
                out.sql_stacked_or_subquery = true;
            }
            (SqlTok::LParen, SqlTok::Select) => {
                depth = depth.saturating_add(2);
                out.sql_stacked_or_subquery = true;
            }
            (SqlTok::Semi, SqlTok::DangerVerb | SqlTok::Select) => {
                depth = depth.saturating_add(2);
                out.sql_stacked_or_subquery = true;
            }
            (SqlTok::OrderGroup, SqlTok::By) => {
                depth = depth.saturating_add(1);
            }
            (
                SqlTok::Select,
                SqlTok::From
                | SqlTok::Num
                | SqlTok::BoolLit
                | SqlTok::DialectFunc
                | SqlTok::DangerVerb
                | SqlTok::LParen,
            ) => {
                depth = depth.saturating_add(1);
            }
            (SqlTok::From, SqlTok::Word) if toks.contains(&SqlTok::Select) && english_cnt == 0 => {
                depth = depth.saturating_add(1);
            }
            (
                SqlTok::Where,
                SqlTok::Num | SqlTok::DialectFunc | SqlTok::LParen | SqlTok::BreakQuote,
            ) => {
                depth = depth.saturating_add(1);
            }
            (SqlTok::DialectFunc, SqlTok::LParen) => {
                depth = depth.saturating_add(1);
            }
            (SqlTok::DangerVerb, SqlTok::LParen | SqlTok::DangerVerb) => {
                depth = depth.saturating_add(1);
            }
            (SqlTok::Logic, SqlTok::BoolLit)
                if (has_break || has_comment || english_cnt == 0) && toks.len() <= 16 =>
            {
                out.sql_breakout_tautology = true;
                depth = depth.saturating_add(2);
            }
            // Quote breakout immediately followed by SQL comment (`admin'--`, `1'/*`, `'#`)
            (SqlTok::BreakQuote, SqlTok::Comment) if english_cnt == 0 => {
                out.sql_breakout_tautology = true;
                depth = depth.saturating_add(2);
            }
            // Quote breakout followed by SQL logic operator (`' OR ...`, `' AND ...`) in short non-prose input
            (SqlTok::BreakQuote, SqlTok::Logic) if english_cnt == 0 && toks.len() <= 20 => {
                depth = depth.saturating_add(2);
            }
            _ => {}
        }
    }

    // UNION [... up to 4 comment/modifier tokens ...] SELECT (catches `UNION/*!50000ALL*/SELECT`)
    for idx in 0..toks.len() {
        if toks[idx] == SqlTok::Union {
            let end = (idx + 5).min(toks.len());
            if toks[idx + 1..end].contains(&SqlTok::Select) {
                depth = depth.saturating_add(2);
                out.sql_stacked_or_subquery = true;
                break;
            }
        }
    }

    for w in toks.windows(3) {
        if w[0] == SqlTok::Union && w[2] == SqlTok::Select {
            depth = depth.saturating_add(2);
            out.sql_stacked_or_subquery = true;
        }
        // Quote + closing paren + SQL logic or comment (`') OR ...`, `')--`)
        if w[0] == SqlTok::BreakQuote
            && w[1] == SqlTok::RParen
            && matches!(w[2], SqlTok::Logic | SqlTok::Comment | SqlTok::Union | SqlTok::Semi)
            && english_cnt == 0
        {
            out.sql_breakout_tautology = true;
            depth = depth.saturating_add(2);
        }
        // Short quote + logic + number/bool/quote without prose (`' OR 1`, `' AND 0`, `' || '1`)
        if w[0] == SqlTok::BreakQuote
            && w[1] == SqlTok::Logic
            && matches!(w[2], SqlTok::Num | SqlTok::BoolLit | SqlTok::BreakQuote)
            && english_cnt == 0
            && toks.len() <= 14
        {
            out.sql_breakout_tautology = true;
            depth = depth.saturating_add(2);
        }
        // Quote/Num + Logic + Quote/Word/Num/LParen with break or comment (`' OR 'a'='a`, `1 OR 1=1`)
        if w[0] == SqlTok::BreakQuote
            && w[1] == SqlTok::Logic
            && matches!(w[2], SqlTok::BreakQuote | SqlTok::Num | SqlTok::LParen | SqlTok::Word | SqlTok::DialectFunc)
            && english_cnt == 0
            && (has_comment || toks.contains(&SqlTok::CompareOp) || toks.contains(&SqlTok::DialectFunc))
        {
            out.sql_breakout_tautology = true;
            depth = depth.saturating_add(2);
        }
        if w[0] == SqlTok::Logic
            && matches!(
                w[1],
                SqlTok::Num
                    | SqlTok::BreakQuote
                    | SqlTok::LParen
                    | SqlTok::DialectFunc
                    | SqlTok::HexLit
                    | SqlTok::DangerVerb
            )
            && matches!(
                w[2],
                SqlTok::CompareOp | SqlTok::LParen | SqlTok::Comment | SqlTok::Num | SqlTok::Select
            )
        {
            if has_break || has_comment || w[1] == SqlTok::DialectFunc || english_cnt == 0 {
                out.sql_breakout_tautology = true;
                depth = depth.saturating_add(2);
            }
        }
        if w[0] == SqlTok::Where
            && matches!(w[1], SqlTok::Num | SqlTok::BreakQuote)
            && w[2] == SqlTok::CompareOp
            && english_cnt == 0
        {
            out.sql_breakout_tautology = true;
            depth = depth.saturating_add(2);
        }
        if matches!(w[0], SqlTok::Num | SqlTok::BreakQuote)
            && w[1] == SqlTok::CompareOp
            && matches!(w[2], SqlTok::Num | SqlTok::BreakQuote | SqlTok::BoolLit)
            && (has_break || has_comment || toks.contains(&SqlTok::Logic))
        {
            out.sql_breakout_tautology = true;
            depth = depth.saturating_add(1);
        }
        if w[0] == SqlTok::OrderGroup
            && w[1] == SqlTok::By
            && w[2] == SqlTok::Num
            && (has_comment || has_break || (english_cnt == 0 && toks.len() <= 10))
        {
            out.sql_stacked_or_subquery = true;
            depth = depth.saturating_add(2);
        }
    }

    if (low.contains("case when") && low.contains("then"))
        || (low.contains("waitfor") && (low.contains("delay") || low.contains("time")))
        || low.contains("pg_sleep(")
        || low.contains("benchmark(")
        || low.contains("dbms_pipe.receive_message")
        || low.contains("dbms_lock.sleep")
        || low.contains("gtid_subset(")
        || low.contains("gtid_subtract(")
        || low.contains("randomblob(")
        || low.contains("extractvalue(")
        || low.contains("updatexml(")
        || (low.contains("sleep(")
            && (has_break
                || has_comment
                || toks.contains(&SqlTok::Logic)
                || toks.contains(&SqlTok::Select)
                || low.contains("if(")
                || low.contains("iif(")
                || low.contains("xor")
                || low.contains("-sleep(")
                || low.contains("+sleep(")
                || low.contains("*sleep(")
                || low.contains("/sleep(")))
    {
        out.sql_stacked_or_subquery = true;
        depth = depth.saturating_add(2);
    }

    if english_cnt >= 2 && !has_break && !has_comment && !out.sql_stacked_or_subquery {
        depth = depth.min(1);
    }
    if !is_english_prose_leaf(s) {
        let (fp_strong, fp_score) = crate::sqli_fp::analyze_sqli_fingerprint(s);
        if fp_strong {
            out.sql_breakout_tautology = true;
            depth = depth.saturating_add(2);
        } else if fp_score >= 0.70 {
            depth = depth.saturating_add(1);
        }
    }
    out.sql_clause_depth = depth.min(6);
}

// ── 2. HTML5 / SVG / MathML / DOM XSS Semantic Micro-Lexer (Strictly O(N)) ──

fn lex_xss(s: &str, out: &mut LexerSignals) {
    let low = s.to_ascii_lowercase();
    let b = low.as_bytes();

    let compact: String = low
        .bytes()
        .filter(|&c| c > 0x20)
        .map(|c| c as char)
        .collect();

    if compact.contains("javascript:")
        || compact.contains("vbscript:")
        || compact.contains("data:text/html")
        || compact.contains("data:image/svg")
        || low.contains("expression(")
        || low.contains("</script>")
        || (low.contains("document.")
            && (low.contains("cookie")
                || low.contains("domain")
                || low.contains("write(")
                || low.contains("location")
                || low.contains("body.")))
        || (low.contains("window.")
            && (low.contains("location")
                || low.contains("eval(")
                || low.contains("atob(")
                || low.contains("name")))
        || low.contains("alert`")
        || low.contains("confirm`")
        || low.contains("prompt`")
        || low.contains("eval`")
        || low.contains("+!+[]")
        || low.contains("(![]+[])")
        || low.contains("[][(")
        || (low.contains("fromcharcode(") && (low.contains("string.") || low.contains("eval(")))
        || low.contains("eval(atob(")
        || low.contains("throw onerror=")
        || low.contains("filter.constructor")
        || (low.contains("innerhtml") && low.contains('='))
        || (low.contains("outerhtml") && low.contains('='))
        || (!is_english_prose_leaf(s)
            && s.len() <= 300
            && (low.contains("alert(")
                || low.contains("confirm(")
                || low.contains("prompt(")
                || low.contains("eval(")
                || low.contains("settimeout(")
                || low.contains("setinterval(")
                || low.contains("location.href=")
                || low.contains("location.replace(")
                || low.contains("location.assign("))
            && (low.contains('\'')
                || low.contains('"')
                || low.contains('`')
                || low.contains(';')
                || low.contains("//")
                || low.contains("/*")
                || low.contains('<')
                || low.contains('>')
                || low.contains("document.")
                || low.contains("window.")
                || low.contains("xss")
                || low.contains("(1)")
                || low.contains("()")))
    {
        out.xss_tag_event_or_uri = true;
        return;
    }

    // Strictly linear O(N) HTML5/SVG/custom-tag scanner (no 240-byte truncation, no 24-char tag cap).
    // Each byte inside a tag interior is visited at most once by advancing `i = tag_end`.
    let mut i = 0usize;
    while i < b.len() {
        if b[i] == b'<' {
            let mut j = i + 1;
            let is_close = j < b.len() && b[j] == b'/';
            while j < b.len() && (b[j] == b'/' || b[j].is_ascii_whitespace()) {
                j += 1;
            }
            let tag_start = j;
            if j < b.len() && b[j].is_ascii_alphabetic() {
                while j < b.len()
                    && (b[j].is_ascii_alphanumeric() || b[j] == b'-' || b[j] == b':')
                {
                    j += 1;
                }
                let tag = &low[tag_start..j];
                if !tag.is_empty() && j < b.len() {
                    if tag == "script"
                        && (b[j] == b'>'
                            || b[j] == b'/'
                            || b[j].is_ascii_whitespace()
                            || b[j] == b'\n')
                    {
                        out.xss_tag_event_or_uri = true;
                        return;
                    }
                    if !is_close {
                        // Advance linearly to closing `>` or next `<` (capped at 4096 B per single tag)
                        let mut lim = j;
                        let hard_lim = (j + 4096).min(b.len());
                        while lim < hard_lim && b[lim] != b'>' && b[lim] != b'<' {
                            lim += 1;
                        }
                        if lim < b.len() && b[lim] == b'>' {
                            lim += 1;
                        }
                        while lim > j && !low.is_char_boundary(lim) {
                            lim -= 1;
                        }
                        let slice = &low[j..lim];
                        if has_any_html_event_attr(slice)
                            || slice.contains("srcdoc=")
                            || slice.contains("formaction=")
                            || slice.contains("xlink:href")
                            || slice.contains("javascript:")
                            || slice.contains("vbscript:")
                            || slice.contains("data:text/html")
                            || (tag == "meta"
                                && slice.contains("http-equiv")
                                && slice.contains("refresh"))
                            || (matches!(
                                tag,
                                "iframe" | "object" | "embed" | "base" | "applet" | "frame"
                            ) && (slice.contains("src=")
                                || slice.contains("data=")
                                || slice.contains("href=")))
                            || (tag == "link"
                                && (slice.contains("import") || slice.contains("javascript:")))
                            || (tag == "svg"
                                && (slice.contains("onload")
                                    || slice.contains("animate")
                                    || slice.contains("script")))
                            || (tag == "style"
                                && (slice.contains("@import")
                                    || slice.contains("expression(")
                                    || slice.contains("javascript:")))
                        {
                            out.xss_tag_event_or_uri = true;
                            return;
                        }
                        i = lim.max(i + 1);
                        continue;
                    }
                }
            }
        }
        i += 1;
    }

    if !is_english_prose_leaf(s) && has_known_html_event_handler(&low) {
        let has_js_sink = low.contains('"')
            || low.contains('\'')
            || low.contains('(')
            || low.contains('`')
            || low.contains("javascript:")
            || low.contains("location")
            || low.contains("document.")
            || low.contains("window.")
            || low.contains("eval")
            || low.contains("alert")
            || low.contains("confirm")
            || low.contains("prompt")
            || low.contains("autofocus")
            || low.contains("throw")
            || low.contains("fetch")
            || low.contains("=>");
        if has_js_sink {
            out.xss_attr_breakout = true;
        }
    }

    let (x_strong, x_score) = crate::sqli_fp::analyze_xss_state(s);
    if x_strong && (!is_english_prose_leaf(s) || x_score >= 0.95) {
        out.xss_tag_event_or_uri = true;
    }
}

/// Inside `<tag ...>`, ANY attribute matching `\bon[a-z]{3,34}\s*=` is an HTML5/SVG/DOM event handler.
fn has_any_html_event_attr(slice: &str) -> bool {
    let b = slice.as_bytes();
    let mut i = 0usize;
    while i + 5 < b.len() {
        let boundary = i == 0
            || matches!(
                b[i - 1],
                b' ' | b'/' | b'"' | b'\'' | b'>' | b'\t' | b'\n' | b'\r'
            );
        if boundary && b[i] == b'o' && b[i + 1] == b'n' && b[i + 2].is_ascii_alphabetic() {
            let mut j = i + 2;
            while j < b.len() && b[j].is_ascii_alphabetic() {
                j += 1;
            }
            let ev_len = j - i;
            let mut k = j;
            while k < b.len() && b[k].is_ascii_whitespace() {
                k += 1;
            }
            if (5..=36).contains(&ev_len) && k < b.len() && b[k] == b'=' {
                let ev = &slice[i..j];
                if !matches!(ev, "oneof" | "owner" | "onion" | "onset") {
                    return true;
                }
            }
        }
        i += 1;
    }
    false
}

fn has_known_html_event_handler(s: &str) -> bool {
    let b = s.as_bytes();
    let mut i = 0usize;
    while i + 5 < b.len() {
        let boundary = i == 0
            || matches!(
                b[i - 1],
                b' ' | b'/' | b'"' | b'\'' | b'>' | b'\t' | b'\n' | b'\r'
            );
        if boundary && b[i] == b'o' && b[i + 1] == b'n' && b[i + 2].is_ascii_alphabetic() {
            let mut j = i + 2;
            while j < b.len() && b[j].is_ascii_alphabetic() {
                j += 1;
            }
            let ev_len = j - i;
            let mut k = j;
            while k < b.len() && b[k].is_ascii_whitespace() {
                k += 1;
            }
            if (5..=36).contains(&ev_len) && k < b.len() && b[k] == b'=' {
                let ev = &s[i..j];
                if matches!(
                    ev,
                    "onerror"
                        | "onload"
                        | "onfocus"
                        | "onfocusin"
                        | "onfocusout"
                        | "onblur"
                        | "onclick"
                        | "ondblclick"
                        | "onauxclick"
                        | "oncontextmenu"
                        | "onmouseover"
                        | "onmouseenter"
                        | "onmousemove"
                        | "onmousedown"
                        | "onmouseup"
                        | "onmouseout"
                        | "onmouseleave"
                        | "ontoggle"
                        | "onbeforetoggle"
                        | "onbeforematch"
                        | "onanimationstart"
                        | "onanimationend"
                        | "onanimationcancel"
                        | "onanimationiteration"
                        | "ontransitionend"
                        | "ontransitionstart"
                        | "ontransitionrun"
                        | "onpointerenter"
                        | "onpointerover"
                        | "onpointerdown"
                        | "onpointermove"
                        | "onpointerup"
                        | "onpointerrawupdate"
                        | "oninput"
                        | "onbeforeinput"
                        | "onchange"
                        | "onsubmit"
                        | "onreset"
                        | "oninvalid"
                        | "onpageshow"
                        | "onpagehide"
                        | "onhashchange"
                        | "onpopstate"
                        | "onkeydown"
                        | "onkeyup"
                        | "onkeypress"
                        | "onbegin"
                        | "onstart"
                        | "onfinish"
                        | "onend"
                        | "onrepeat"
                        | "onplay"
                        | "onplaying"
                        | "onpause"
                        | "onended"
                        | "oncanplay"
                        | "onloadeddata"
                        | "onloadedmetadata"
                        | "onloadstart"
                        | "onscroll"
                        | "onscrollend"
                        | "onwheel"
                        | "onresize"
                        | "oncopy"
                        | "oncut"
                        | "onpaste"
                        | "ondrag"
                        | "ondrop"
                        | "ontouchstart"
                        | "ontouchend"
                        | "onreadystatechange"
                        | "onsecuritypolicyviolation"
                        | "oncontentvisibilityautostatechange"
                        | "onwebkitanimationstart"
                        | "onwebkittransitionend"
                ) {
                    return true;
                }
            }
        }
        i += 1;
    }
    false
}

// ── 3. POSIX & Windows Shell / OS Command Semantic Micro-Lexer ───────────────

fn deobfuscate_shell_token(tok: &str) -> String {
    let mut out = String::with_capacity(tok.len());
    let b = tok.as_bytes();
    let mut i = 0usize;
    while i < b.len() {
        if b[i] == b'$' && i + 1 < b.len() && matches!(b[i + 1], b'@' | b'*') {
            i += 2;
            continue;
        }
        if b[i] == b'$' && i + 2 < b.len() && b[i + 1] == b'(' && b[i + 2] == b')' {
            i += 3;
            continue;
        }
        // Empty/short variable expansion insertion (`c${x}at`, `w${a}hoami`)
        if b[i] == b'$' && i + 2 < b.len() && b[i + 1] == b'{' {
            if let Some(rel) = tok[i + 2..].find('}') {
                if rel <= 12 && !tok[i + 2..i + 2 + rel].eq_ignore_ascii_case("ifs") {
                    i += 3 + rel;
                    continue;
                }
            }
        }
        // Single-character POSIX bracket glob (`c[a]t` -> `cat`, `/b[i]n/s[h]` -> `/bin/sh`)
        if b[i] == b'[' && i + 2 < b.len() && b[i + 2] == b']' && b[i + 1].is_ascii_alphanumeric() {
            out.push(b[i + 1] as char);
            i += 3;
            continue;
        }
        // Strip all quote/caret/escape shell obfuscators (`'w''h''o''a''m''i'`, `"c""a""t"`, `w^h^o`, `\c\a\t`)
        if matches!(b[i], b'\'' | b'"' | b'^') {
            i += 1;
            continue;
        }
        if b[i] == b'\\'
            && i + 1 < b.len()
            && b[i + 1].is_ascii_alphabetic()
            && (i == 0 || b[i - 1].is_ascii_alphabetic() || matches!(b[i - 1], b'/' | b'\'' | b'"' | b'\\'))
        {
            i += 1;
            continue;
        }
        out.push(b[i] as char);
        i += 1;
    }
    out
}

fn lex_cmdi(s: &str, out: &mut LexerSignals) {
    let low = s.to_ascii_lowercase();
    let b = low.as_bytes();

    if low.contains("() {") || low.contains("(){") {
        out.cmdi_shellshock_or_subshell = true;
    }
    // ANSI-C hex/octal shell quoting (`$'\x69\x64'`, `$'\151\144'`) & process substitution `<(cmd)`
    if low.contains("$'\\x") || low.contains("$'\\0") || low.contains("$'\\1") {
        out.cmdi_shellshock_or_subshell = true;
    }
    // Scan ALL `$(...)` occurrences (splitting on `$IFS`/`${IFS}` as well as whitespace)
    let mut sub_cur = 0usize;
    while let Some(rel) = low[sub_cur..].find("$(") {
        let pos = sub_cur + rel;
        let rest = &low[pos + 2..];
        if let Some(end) = rest.find(')') {
            let inner = rest[..end].trim();
            let norm_inner = inner.replace("${ifs}", " ").replace("$ifs", " ");
            let first_tok = norm_inner
                .split(|c: char| c.is_whitespace() || matches!(c, '<' | '>' | ';' | '|' | '&' | '{' | '}'))
                .find(|w| !w.is_empty())
                .unwrap_or("");
            let first_raw = first_tok.rsplit(|c| c == '/' || c == '\\').next().unwrap_or(first_tok);
            let first_word = deobfuscate_shell_token(first_raw);
            if is_shell_command_verb(&first_word)
                || inner.starts_with('<')
                || norm_inner.contains("/etc/")
                || norm_inner.contains("/bin/")
                || norm_inner.contains("/???/")
                || norm_inner.contains("/b?n/")
                || norm_inner.contains("/?in/")
            {
                out.cmdi_shellshock_or_subshell = true;
                break;
            }
            sub_cur = pos + 2 + end + 1;
        } else {
            break;
        }
    }
    // Scan ALL `` `...` `` occurrences
    let mut bt_cur = 0usize;
    while let Some(rel) = low[bt_cur..].find('`') {
        let pos = bt_cur + rel;
        let rest = &low[pos + 1..];
        if let Some(end) = rest.find('`') {
            let inner = rest[..end].trim();
            let norm_inner = inner.replace("${ifs}", " ").replace("$ifs", " ");
            let first_tok = norm_inner
                .split(|c: char| c.is_whitespace() || matches!(c, '<' | '>' | ';' | '|' | '&' | '{' | '}'))
                .find(|w| !w.is_empty())
                .unwrap_or("");
            let first_raw = first_tok.rsplit(|c| c == '/' || c == '\\').next().unwrap_or(first_tok);
            let first_word = deobfuscate_shell_token(first_raw);
            if is_shell_command_verb(&first_word)
                || inner.starts_with('<')
                || norm_inner.contains("/etc/")
                || norm_inner.contains("/bin/")
                || norm_inner.contains("/???/")
                || norm_inner.contains("/b?n/")
                || norm_inner.contains("/?in/")
            {
                out.cmdi_shellshock_or_subshell = true;
                break;
            }
            bt_cur = pos + 1 + end + 1;
        } else {
            break;
        }
    }
    if low.contains("${ifs") || low.contains("$ifs") || low.contains("$((") {
        out.cmdi_shellshock_or_subshell = true;
    }
    // POSIX shell env-variable substring slicing (`${PATH:0:1}`, `${HOME:0:1}`, `${LS_COLORS:10:1}`)
    // and inline shell variable assignment-then-execution (`a=who;b=ami;$a$b`)
    if !is_english_prose_leaf(s) && s.len() <= 384 {
        if low.contains("/???/")
            || low.contains("/?in/")
            || low.contains("/b?n/")
            || low.contains("/us?/")
            || low.contains("/u?r/")
        {
            out.cmdi_win_or_obf = true;
        }
        if low.contains("${")
            && (low.contains(":0:1}")
                || low.contains(":1:1}")
                || low.contains("${path:")
                || low.contains("${home:")
                || low.contains("${pwd:")
                || low.contains("${shell:")
                || low.contains("${ifs"))
        {
            out.cmdi_win_or_obf = true;
        }
        if low.contains(';') && low.contains('=') && low.contains('$') {
            let mut has_assign = false;
            let mut has_deref_exec = false;
            for seg in low.split(';') {
                let st = seg.trim();
                if let Some((lhs, rhs)) = st.split_once('=') {
                    if !lhs.is_empty()
                        && lhs.len() <= 12
                        && lhs.bytes().all(|c| c.is_ascii_alphanumeric() || c == b'_')
                        && !rhs.is_empty()
                        && !rhs.contains(' ')
                    {
                        has_assign = true;
                    }
                } else if st.starts_with('$') && st.len() >= 2 && !st.contains('=') {
                    has_deref_exec = true;
                }
            }
            if has_assign && has_deref_exec {
                out.cmdi_win_or_obf = true;
            }
        }
    }
    // Windows CMD environment-variable substring slicing (`%COMSPEC:~0,1%`, `%HOMEPATH:~0,1%`)
    if low.contains(":~") && low.contains('%') && !is_english_prose_leaf(s) {
        out.cmdi_win_or_obf = true;
    }

    for win_pat in [
        "cmd /c",
        "cmd /k",
        "cmd.exe /c",
        "cmd.exe /k",
        "powershell -e",
        "powershell -enc",
        "powershell -c",
        "powershell -nop",
        "powershell -w ",
        "powershell.exe",
        "invoke-expression",
        "invoke-webrequest",
        "certutil -urlcache",
        "certutil -decode",
        "bitsadmin /transfer",
        "mshta http",
        "mshta vbscript",
        "mshta javascript",
        "rundll32 ",
        "regsvr32 /s",
        "wmic process",
        "/b?n/",
        "/???/??t",
        "/???/s?",
        "/bin/c?t",
        "/bin/s?",
        "cat</etc/",
        "sh</",
        "bash</",
        "</etc/passwd",
        ">/dev/tcp/",
        "&/dev/tcp/",
        "bash -i",
        "sh -c ",
        "bash -c ",
        "%comspec%",
        "for /f ",
        "cmd/c",
        "cmd.exe/c",
        "c:\\windows\\system32\\",
        "type c:\\",
        "dir c:\\",
        "net user ",
        "net localgroup ",
        "net group ",
        "reg query ",
        "schtasks /",
        "vssadmin ",
        "wevtutil ",
        "2>&1",
        "/dev/tcp/",
        "/dev/udp/",
        "ifs=",
        "${path",
        "| sh",
        "| bash",
        "| /bin/",
        "| base64",
        "> /tmp/",
        "> /var/www/",
    ] {
        if low.contains(win_pat) {
            out.cmdi_win_or_obf = true;
            break;
        }
    }
    if !is_english_prose_leaf(s) && s.len() <= 384 {
        if (crate::crs_dfa::scan_crs_content_mask(s) & crate::crs_dfa::CRS_BIT_RCE_CMD) != 0 {
            out.cmdi_win_or_obf = true;
        }
        for posix_exec in [
            "/bin/sh",
            "/bin/bash",
            "/bin/dash",
            "/bin/zsh",
            "/usr/bin/id",
            "/usr/bin/curl",
            "/usr/bin/wget",
            "/usr/bin/python",
            "/usr/bin/perl",
            "/usr/bin/nc",
            "python -c ",
            "python3 -c ",
            "perl -e ",
            "ruby -e ",
            "php -r ",
            "base64 -d",
            "base64 --decode",
            "nc -e ",
            "nc -c ",
            "awk 'begin",
            "--checkpoint-action=exec",
            "-o proxycommand=",
            "--upload-pack=",
            " -exec ",
            "<<<",
            "0<&",
            "<>/dev/tcp",
            ":(){",
            "/???/???",
            "/bin/[",
            "iex(",
            "iex ",
            "irm ",
            "iwr ",
            "downloadstring(",
            "frombase64string(",
            "new-object ",
            "start-process ",
            "net.webclient",
            "[convert]::",
            "[system.diagnostics",
        ] {
            if low.contains(posix_exec) {
                out.cmdi_win_or_obf = true;
                break;
            }
        }
    }
    // POSIX brace-expansion shell execution (`{cat,/etc/passwd}`, `{ls,-la}`, `{ping,-c,1,127.0.0.1}`)
    if let Some(pos) = low.find('{') {
        if let Some(rel_end) = low[pos + 1..].find('}') {
            let inner = &low[pos + 1..pos + 1 + rel_end];
            if let Some((cmd_raw, arg_raw)) = inner.split_once(',') {
                let cmd = deobfuscate_shell_token(cmd_raw.trim());
                if is_shell_command_verb(&cmd)
                    && !arg_raw.is_empty()
                    && !arg_raw.contains(':')
                    && (arg_raw.contains('/')
                        || arg_raw.starts_with('-')
                        || arg_raw.contains("etc")
                        || arg_raw.contains("http")
                        || matches!(cmd.as_str(), "cat" | "ls" | "ping" | "curl" | "wget" | "nc" | "sh" | "bash" | "id" | "whoami" | "uname" | "sleep" | "echo"))
                {
                    out.cmdi_win_or_obf = true;
                }
            }
        }
    }

    // Direct start-of-leaf command + shell flag/path/URL execution (no leading `;`/`|` needed!)
    if low.len() <= 256 && !is_english_prose_leaf(s) {
        let trimmed = low.trim_start();
        let mut t_end = 0usize;
        let tb = trimmed.as_bytes();
        while t_end < tb.len()
            && (tb[t_end].is_ascii_alphanumeric()
                || matches!(
                    tb[t_end],
                    b'/' | b'\\' | b'.' | b'_' | b'-' | b'\'' | b'"' | b'^' | b'$' | b'@' | b'*'
                ))
        {
            t_end += 1;
        }
        if t_end > 0 {
            let raw_first = &trimmed[..t_end];
            let deobf = deobfuscate_shell_token(raw_first);
            let bin = deobf.rsplit(|c| c == '/' || c == '\\').next().unwrap_or(&deobf);
            let after = &trimmed[t_end..];
            let after_ws_norm = after.trim_start_matches([' ', '\t']);
            let has_sep_before_arg = after.starts_with(' ')
                || after.starts_with('\t')
                || after.starts_with("${ifs}")
                || after.starts_with("$ifs");
            let unambiguous_cmd = matches!(
                bin,
                "whoami"
                    | "uname"
                    | "ifconfig"
                    | "ipconfig"
                    | "nslookup"
                    | "netstat"
                    | "systeminfo"
                    | "printenv"
                    | "chmod"
                    | "chown"
                    | "mkfifo"
                    | "busybox"
                    | "certutil"
                    | "bitsadmin"
                    | "mshta"
                    | "rundll32"
                    | "regsvr32"
                    | "wmic"
                    | "visudo"
                    | "tasklist"
                    | "netcat"
                    | "ncat"
                    | "socat"
            );
            let cmd_with_shell_arg = is_shell_command_verb(bin)
                && ((has_sep_before_arg
                    && (after_ws_norm.starts_with('-')
                        || after_ws_norm.starts_with("/etc/")
                        || after_ws_norm.starts_with("/bin/")
                        || after_ws_norm.starts_with("/proc/")
                        || after_ws_norm.starts_with("/tmp/")
                        || after_ws_norm.starts_with("/var/")
                        || after_ws_norm.starts_with("/usr/")
                        || after_ws_norm.starts_with("/root")
                        || after_ws_norm.starts_with("/home")
                        || after_ws_norm.starts_with("/sys/")
                        || after_ws_norm.starts_with("/dev/")
                        || after_ws_norm == "/"
                        || after_ws_norm.starts_with("..")
                        || after_ws_norm.starts_with('~')
                        || after_ws_norm.starts_with('$')
                        || after_ws_norm.starts_with("http://")
                        || after_ws_norm.starts_with("https://")
                        || after_ws_norm.starts_with("c:\\")
                        || after_ws_norm.starts_with("c:/")
                        || (matches!(bin, "sleep" | "ping" | "nc" | "dig" | "curl" | "wget")
                            && after_ws_norm
                                .as_bytes()
                                .first()
                                .map(|c| c.is_ascii_alphanumeric())
                                .unwrap_or(false))))
                    || after.starts_with('<')
                    || after.starts_with("${")
                    || (deobf != raw_first
                        && (after.is_empty() || has_sep_before_arg)));
            if (unambiguous_cmd && (after.is_empty() || after.starts_with(' ') || after.starts_with(';')))
                || (cmd_with_shell_arg && !matches!(bin, "echo" | "type" | "set" | "id" | "dir" | "net" | "ip"))
            {
                out.cmdi_chain_exec = true;
                return;
            }
        }
    }

    let mut i = 0usize;
    while i < b.len() {
        let is_double_amp = b[i] == b'&' && i + 1 < b.len() && b[i + 1] == b'&';
        let is_lit_nl = b[i] == b'\\' && i + 1 < b.len() && b[i + 1] == b'n';
        let is_sep = matches!(b[i], b';' | b'|' | b'\n' | b'\r' | b'&') || is_lit_nl;
        if is_sep {
            let step = if is_double_amp || is_lit_nl { 2 } else { 1 };
            let mut j = i + step;
            while j < b.len() && matches!(b[j], b' ' | b'\t' | b'|' | b';' | b'(' | b'\'' | b'"') {
                j += 1;
            }
            if low[j..].starts_with("${ifs}") {
                j += 6;
            } else if low[j..].starts_with("$ifs") {
                j += 4;
            }
            let tok_start = j;
            while j < b.len()
                && (b[j].is_ascii_alphanumeric()
                    || matches!(
                        b[j],
                        b'/' | b'\\' | b'.' | b'_' | b'-' | b'\'' | b'"' | b'$' | b'@' | b'*' | b'^' | b'{' | b'}' | b'?' | b'[' | b']'
                    ))
            {
                j += 1;
            }
            if j > tok_start {
                let raw_tok = &low[tok_start..j];
                // Split off trailing `$ifs` glued to command (`cat$ifs/etc/passwd`)
                let raw_tok_clean = raw_tok
                    .split("${ifs}")
                    .next()
                    .unwrap_or(raw_tok)
                    .split("$ifs")
                    .next()
                    .unwrap_or(raw_tok);
                let deobf_full = deobfuscate_shell_token(raw_tok_clean);
                let bin = deobf_full
                    .rsplit(|c| c == '/' || c == '\\')
                    .next()
                    .unwrap_or(&deobf_full);
                let after = &low[j..];
                // Never treat key=value query/cookie parameters (`&rev=1`, `;node=2`) as shell commands!
                if !is_double_amp && after.starts_with('=') {
                    i += 1;
                    continue;
                }
                let has_shell_follow = after.is_empty()
                    || raw_tok_clean.len() < raw_tok.len()
                    || after.starts_with(' ')
                    || after.starts_with('\t')
                    || after.starts_with('$')
                    || after.starts_with(')')
                    || after.starts_with(';')
                    || after.starts_with('|')
                    || after.starts_with('&')
                    || after.starts_with('\n')
                    || after.starts_with('\r')
                    || after.starts_with('#')
                    || after.starts_with('>')
                    || after.starts_with('<');
                if has_shell_follow && is_shell_command_verb(bin) {
                    let ambiguous = matches!(
                        bin,
                        "id" | "set"
                            | "env"
                            | "type"
                            | "dir"
                            | "net"
                            | "ip"
                            | "ps"
                            | "echo"
                            | "sleep"
                            | "cat"
                            | "head"
                            | "tail"
                            | "ls"
                            | "find"
                            | "more"
                            | "less"
                            | "file"
                            | "cut"
                            | "sort"
                            | "who"
                            | "last"
                            | "free"
                            | "nice"
                            | "watch"
                            | "host"
                            | "date"
                            | "time"
                            | "stat"
                            | "diff"
                            | "make"
                            | "cp"
                            | "mv"
                            | "rm"
                            | "ln"
                            | "dd"
                            | "tr"
                            | "wc"
                            | "bc"
                            | "od"
                            | "nm"
                            | "cc"
                            | "ed"
                            | "vi"
                            | "ping"
                            | "rev"
                            | "tee"
                            | "node"
                            | "route"
                            | "mount"
                            | "kill"
                            | "dig"
                            | "tar"
                            | "zip"
                            | "ftp"
                            | "ssh"
                            | "arp"
                            | "lua"
                            | "tac"
                            | "nano"
                            | "touch"
                            | "strings"
                            | "whois"
                            | "uniq"
                            | "mkdir"
                            | "timeout"
                            | "ver"
                            | "vol"
                            | "printf"
                    );
                    let was_quote_obf = deobf_full != raw_tok;
                    let amp_has_space =
                        (i > 0 && b[i - 1] == b' ') || (i + 1 < b.len() && b[i + 1] == b' ');
                    let hard_context = was_quote_obf
                        || deobf_full.contains('/')
                        || deobf_full.contains('\\')
                        || b[i] == b'|'
                        || b[i] == b'\n'
                        || b[i] == b'\r'
                        || is_lit_nl
                        || is_double_amp
                        || (b[i] == b'&'
                            && !is_english_prose_leaf(s)
                            && (!ambiguous
                                || !amp_has_space
                                || i == 0
                                || after.is_empty()
                                || after.starts_with(" -")
                                || after.starts_with(" /")
                                || after.starts_with(" c:")
                                || after.starts_with(" user")
                                || after.starts_with('<')
                                || after.starts_with('>')
                                || after.starts_with(';')
                                || after.starts_with('&')
                                || after.starts_with('|'))
                            && (amp_has_space
                                || i == 0
                                || after.is_empty()
                                || after.starts_with(' ')
                                || after.starts_with('/')
                                || after.starts_with('<')
                                || after.starts_with('>')
                                || after.starts_with(';')
                                || after.starts_with('&')
                                || after.starts_with('|')))
                        || (b[i] == b';'
                            && (after.starts_with(" -")
                                || after.starts_with(" /")
                                || after.starts_with(" ..")
                                || after.starts_with(" $")
                                || after.starts_with('<')
                                || after.starts_with('>')
                                || after.starts_with(';')
                                || after.starts_with('|')
                                || after.starts_with('&')
                                || after.is_empty()
                                || (!is_english_prose_leaf(s)
                                    && matches!(
                                        bin,
                                        "sleep"
                                            | "ping"
                                            | "cat"
                                            | "type"
                                            | "ls"
                                            | "dir"
                                            | "head"
                                            | "tail"
                                            | "timeout"
                                            | "printf"
                                            | "dig"
                                            | "host"
                                            | "nslookup"
                                            | "nc"
                                            | "curl"
                                            | "wget"
                                            | "net"
                                            | "ip"
                                            | "ps"
                                            | "id"
                                            | "env"
                                            | "set"
                                            | "who"
                                            | "date"
                                            | "find"
                                            | "rm"
                                            | "cp"
                                            | "mv"
                                            | "dd"
                                            | "tar"
                                            | "kill"
                                            | "rev"
                                            | "wc"
                                            | "tr"
                                            | "cut"
                                            | "sort"
                                            | "uniq"
                                            | "strings"
                                            | "whois"
                                            | "ssh"
                                            | "ftp"
                                            | "arp"
                                            | "route"
                                            | "mount"
                                            | "stat"
                                            | "tee"
                                            | "mkdir"
                                            | "touch"
                                            | "tac"
                                            | "node"
                                            | "lua"
                                    )
                                    && after.starts_with(' ')
                                    && after.len() <= 96)
                                || (bin == "echo"
                                    && !is_english_prose_leaf(s)
                                    && after.starts_with(' ')
                                    && after.len() <= 80)));
                    if !ambiguous || hard_context {
                        out.cmdi_chain_exec = true;
                        return;
                    }
                }
            }
        }
        i += 1;
    }
}

#[inline]
fn is_shell_command_verb(w: &str) -> bool {
    matches!(
        w,
        "id" | "whoami"
            | "uname"
            | "cat"
            | "head"
            | "tail"
            | "ls"
            | "dir"
            | "pwd"
            | "sh"
            | "bash"
            | "dash"
            | "zsh"
            | "ksh"
            | "cmd"
            | "cmd.exe"
            | "powershell"
            | "powershell.exe"
            | "pwsh"
            | "curl"
            | "wget"
            | "nc"
            | "netcat"
            | "ncat"
            | "nslookup"
            | "dig"
            | "ping"
            | "python"
            | "python3"
            | "perl"
            | "ruby"
            | "php"
            | "awk"
            | "sed"
            | "chmod"
            | "chown"
            | "env"
            | "printenv"
            | "set"
            | "visudo"
            | "ifconfig"
            | "ipconfig"
            | "ip"
            | "netstat"
            | "ps"
            | "echo"
            | "base64"
            | "sleep"
            | "type"
            | "net"
            | "certutil"
            | "bitsadmin"
            | "shutdown"
            | "reboot"
            | "mkfifo"
            | "telnet"
            | "socat"
            | "busybox"
            | "findstr"
            | "mshta"
            | "rundll32"
            | "regsvr32"
            | "wmic"
            | "hostname"
            | "systeminfo"
            | "expr"
            | "rev"
            | "grep"
            | "egrep"
            | "fgrep"
            | "find"
            | "xargs"
            | "dd"
            | "tar"
            | "gzip"
            | "gunzip"
            | "unzip"
            | "tee"
            | "tr"
            | "cut"
            | "sort"
            | "uniq"
            | "wc"
            | "cp"
            | "mv"
            | "rm"
            | "mkdir"
            | "touch"
            | "stat"
            | "strings"
            | "xxd"
            | "hexdump"
            | "kill"
            | "pkill"
            | "nohup"
            | "crontab"
            | "sudo"
            | "passwd"
            | "useradd"
            | "adduser"
            | "ssh"
            | "scp"
            | "sftp"
            | "ftp"
            | "tftp"
            | "rsync"
            | "nmap"
            | "tcpdump"
            | "lsof"
            | "mount"
            | "dmesg"
            | "sysctl"
            | "iptables"
            | "systemctl"
            | "gcc"
            | "lua"
            | "node"
            | "nodejs"
            | "openssl"
            | "md5sum"
            | "sha256sum"
            | "tac"
            | "more"
            | "less"
            | "vi"
            | "vim"
            | "nano"
            | "chroot"
            | "nsenter"
            | "strace"
            | "arp"
            | "route"
            | "traceroute"
            | "whois"
            | "host"
            | "getent"
            | "smbclient"
            | "ldapsearch"
            | "mysql"
            | "psql"
            | "sqlite3"
            | "redis-cli"
            | "tasklist"
            | "timeout"
            | "ver"
            | "vol"
            | "printf"
            | "cscript"
            | "wscript"
            | "forfiles"
            | "msiexec"
            | "netsh"
            | "icacls"
            | "cacls"
            | "xcopy"
            | "robocopy"
            | "bcdedit"
            | "taskkill"
            | "quser"
            | "gpresult"
    )
}

// ── 4. Template / SSTI / EL / SpEL / OGNL / SSI Semantic Micro-Lexer ────────

fn has_inline_arithmetic(inner: &str) -> bool {
    let b = inner.as_bytes();
    for i in 1..b.len().saturating_sub(1) {
        if matches!(b[i], b'*' | b'+' | b'-' | b'/' | b'%') {
            let mut l = i - 1;
            while l > 0 && b[l].is_ascii_whitespace() {
                l -= 1;
            }
            let mut r = i + 1;
            while r + 1 < b.len() && b[r].is_ascii_whitespace() {
                r += 1;
            }
            let left_ok = b[l].is_ascii_digit() || b[l] == b'\'' || b[l] == b'"';
            let right_ok = b[r].is_ascii_digit() || b[r] == b'\'' || b[r] == b'"';
            if left_ok && right_ok {
                return true;
            }
        }
    }
    // Also detect URL-form `+` decoded to space between two pure numeric operands (e.g. `7 7` from `7+7`)
    let mut parts = inner.split_whitespace();
    if let (Some(a), Some(c), None) = (parts.next(), parts.next(), parts.next()) {
        if !a.is_empty()
            && !c.is_empty()
            && a.bytes().all(|x| x.is_ascii_digit())
            && c.bytes().all(|x| x.is_ascii_digit())
        {
            return true;
        }
    }
    false
}

fn lex_ssti(s: &str, out: &mut LexerSignals) {
    let low = s.to_ascii_lowercase();

    // Apache-2.0 OWASP CRS v4 Java / RCE / SSTI / PHP DFA check on non-prose leaves
    if !is_english_prose_leaf(s) && s.len() <= 384 {
        let crs_m = crate::crs_dfa::scan_crs_content_mask(s);
        if (crs_m
            & (crate::crs_dfa::CRS_BIT_JAVA
                | crate::crs_dfa::CRS_BIT_GENERIC_RCE_SSTI
                | crate::crs_dfa::CRS_BIT_PHP_EXEC))
            != 0
        {
            out.ssti_template_or_el = true;
            return;
        }
        // CRS 933 PHP serialized object injection (`O:8:"stdClass":...`)
        if let Some(op) = s.find("O:") {
            let after = &s.as_bytes()[op + 2..];
            let mut k = 0usize;
            while k < after.len() && after[k].is_ascii_digit() {
                k += 1;
            }
            if k >= 1 && k + 2 < after.len() && after[k] == b':' && after[k + 1] == b'"' {
                out.ssti_template_or_el = true;
                return;
            }
        }
    }

    // Linear scan over ALL `{{...}}` blocks (CRS 934200: arithmetic/calls/dunder/quotes/pipes/brackets)
    let mut cur = 0usize;
    while let Some(rel_st) = low[cur..].find("{{") {
        let st = cur + rel_st;
        if let Some(rel_end) = low[st + 2..].find("}}") {
            let inner = low[st + 2..st + 2 + rel_end].trim();
            let has_code_op = has_inline_arithmetic(inner)
                || inner.contains('*')
                || inner.contains('|')
                || inner.contains("__")
                || inner.contains('\'')
                || inner.contains('"')
                || inner.contains("config")
                || inner.contains("self.")
                || inner == "self"
                || inner == "request"
                || inner == "session"
                || inner == "settings"
                || inner == "."
                || inner.starts_with('.')
                || inner.starts_with('#')
                || inner.contains("_self")
                || inner.contains("request.")
                || inner.contains("cycler")
                || inner.contains("lipsum")
                || inner.contains("joiner")
                || inner.contains("namespace")
                || inner.contains("url_for")
                || inner.contains("get_flashed_messages")
                || inner.contains("popen")
                || inner.contains("system(")
                || inner.contains("eval(")
                || inner.contains("exec(")
                || inner.contains("import(")
                || inner.contains("open(")
                || inner.contains("printf ")
                || inner.contains("subclasses")
                || inner.contains("globals")
                || inner.contains("builtins")
                || inner.contains(".class")
                || inner.contains("getclass")
                || (inner.contains('(') && inner.contains(')'))
                || (inner.contains('[') && inner.contains(']'));
            if has_code_op {
                out.ssti_template_or_el = true;
                return;
            }
            cur = st + 2 + rel_end + 2;
        } else {
            break;
        }
    }

    // CRS 934180: Jinja/Twig/Django `{% ... %}` template tags
    let mut cur = 0usize;
    while let Some(rel_st) = low[cur..].find("{%") {
        let st = cur + rel_st;
        if let Some(rel_end) = low[st + 2..].find("%}") {
            let inner = low[st + 2..st + 2 + rel_end]
                .trim()
                .trim_start_matches('-')
                .trim();
            if !inner.is_empty() && !is_english_prose_leaf(s) {
                out.ssti_template_or_el = true;
                return;
            }
            cur = st + 2 + rel_end + 2;
        } else {
            break;
        }
    }

    // Nested Log4Shell / EL lookup obfuscation (`${${lower:j}ndi:...}`, `${::-j}`)
    if low.contains("${${") || low.contains("${::") {
        out.ssti_template_or_el = true;
        return;
    }

    for open in ["${", "#{", "%{", "*{", "@{"] {
        let mut cur = 0usize;
        while let Some(rel_st) = low[cur..].find(open) {
            let st = cur + rel_st;
            if let Some(rel_end) = low[st + 2..].find('}') {
                let inner = low[st + 2..st + 2 + rel_end].trim();
                let is_el_exploit = has_inline_arithmetic(inner)
                    || inner.contains("jndi:")
                    || inner.contains("t(java.")
                    || inner.contains("t(org.")
                    || inner.contains("runtime")
                    || inner.contains("processbuilder")
                    || inner.contains("classloader")
                    || inner.contains("getclass")
                    || inner.contains("forname")
                    || inner.contains("exec(")
                    || inner.contains("system(")
                    || inner.contains("eval(")
                    || inner.contains("open(")
                    || inner.contains("popen(")
                    || inner.contains("import(")
                    || inner.contains("require(")
                    || inner.contains("constructor")
                    || inner.contains("builtins")
                    || inner.contains("subclasses")
                    || inner.contains("globals")
                    || inner.contains("process.env")
                    || inner.contains("global.process")
                    || inner.contains("#_memberaccess")
                    || inner.contains("@java.")
                    || inner.contains("ognl")
                    || inner.contains("applicationscope")
                    || inner.contains("sessionscope")
                    || inner.contains("requestscope")
                    || inner.contains("facescontext")
                    || inner.contains("pagecontext")
                    || inner.contains("servletcontext")
                    || inner.contains("env:")
                    || inner.contains("sys:")
                    || inner.contains("java:")
                    || inner.contains("base64:")
                    || inner.contains("lower:")
                    || inner.contains("upper:")
                    || inner.contains("new java.")
                    || (inner.contains('(')
                        && inner.contains(')')
                        && (inner.contains('.') || inner.contains("new ") || inner.contains('@')));
                if is_el_exploit {
                    out.ssti_template_or_el = true;
                    return;
                }
                cur = st + 2 + rel_end + 1;
            } else {
                break;
            }
        }
    }

    for pat in [
        "<#assign",
        "<#include",
        "<#import",
        "[#assign",
        "[#include",
        "[#import",
        "?new()",
        "?api.",
        "freemarker.template.utility",
        "#set(",
        "$class.inspect",
        "$class.forname",
        "<!--#exec",
        "<!--#include",
        "<!--#echo",
        "<!--#config",
        "<!--#printenv",
        "{php}",
        "{system(",
        "{eval ",
        "{$smarty.",
        "{if ",
        "{math equation=",
        "{literal}",
        "{fetch ",
        "{include file=",
        "{{#with ",
        "{{#each ",
        "constructor.constructor",
        "@(7*7)",
        "@{[",
        "__${",
        "[[${",
        "[(${",
        "<%!",
        "\"\".class",
        "''.class",
        ".getclass(",
        ".forname(",
        ".newinstance(",
        ".getmethod(",
        ".getdeclaredmethod(",
        "#context[",
        "|filter(",
        "|attr(",
        "@java.lang.",
        "#foreach(",
        "\"@type\"",
        "objectdataprovider",
        "typeconfusedelegate",
        "activitysurrogateselector",
        "binaryformatter",
        "losformatter",
        "cposix\nsystem",
        "cos\nsystem",
        "__reduce__",
        "io.popen",
        "kernel.exec",
        "kernel.system",
        "%x(",
        "%x[",
        "%x{",
        "qx/",
        "qx(",
        "process['",
        "process[\"",
        "execsync(",
        "spawnsync(",
        "getattr(",
        "__bases__",
        "open('/etc/",
        "open(\"/etc/",
        "@system.diagnostics",
        "#parse(",
        "#include(",
        "self::getstreamvariable",
        "smarty_internal_write_file",
        "t(java.lang.",
        "t(org.apache.",
        "new java.lang.processbuilder",
        "#_memberaccess",
        "@ognl.",
        "().__class__",
        "().__subclasses__",
        "global.process.mainmodule",
        "process.mainmodule.require",
        "this.constructor.constructor",
        "registerundefinedfiltercallback",
        "template_from_string(",
        "g.__class__",
        "lipsum.__globals__",
        "cycler.__init__",
        "namespace.__init__",
        "|map('system')",
        "|map(\"system\")",
        "|reduce(",
        "{*",
        "~{",
    ] {
        if low.contains(pat) {
            out.ssti_template_or_el = true;
            return;
        }
    }

    // Razor / ASP.NET inline arithmetic `@(a*b)` and bracket template expressions `[[a*b]]`, `[= a*b =]`
    if let Some(pos) = low.find("@(") {
        if let Some(rel_end) = low[pos + 2..].find(')') {
            let inner = low[pos + 2..pos + 2 + rel_end].trim();
            if !inner.is_empty() && inner.len() <= 64 && has_inline_arithmetic(inner) {
                out.ssti_template_or_el = true;
                return;
            }
        }
    }
    for (op, cl) in [("[[", "]]"), ("[=", "=]")] {
        if let Some(pos) = low.find(op) {
            if let Some(rel_end) = low[pos + 2..].find(cl) {
                let inner = low[pos + 2..pos + 2 + rel_end].trim();
                if !inner.is_empty() && inner.len() <= 64 && has_inline_arithmetic(inner) {
                    out.ssti_template_or_el = true;
                    return;
                }
            }
        }
    }

    let mut cur = 0usize;
    while let Some(rel_st) = low[cur..].find("<%") {
        let st = cur + rel_st;
        if let Some(rel_end) = low[st + 2..].find("%>") {
            let inner = low[st + 2..st + 2 + rel_end]
                .trim()
                .trim_start_matches('=')
                .trim();
            if !inner.is_empty() && !is_english_prose_leaf(s) {
                out.ssti_template_or_el = true;
                return;
            }
            cur = st + 2 + rel_end + 2;
        } else {
            break;
        }
    }
}

// ── 5. XXE & RFC 3986 SSRF URI/IP-Representation Micro-Lexer ────────────────

fn lex_xxe_ssrf(channel: &str, key: &str, s: &str, out: &mut LexerSignals) {
    let low = s.to_ascii_lowercase();

    if low.contains("<!entity")
        || low.contains("<!doctype")
        || low.contains("<!notation")
        || low.contains("<xi:include")
        || low.contains("xmlns:xi=")
        || low.contains("<xsl:stylesheet")
        || low.contains("<xsl:import")
        || low.contains("<xsl:include")
        || low.contains("<xsl:template")
        || low.contains("<xsl:copy-of")
        || low.contains("<xsl:document")
        || low.contains("xmlns:xsl=")
        || low.contains("xmlns:xalan=")
        || low.contains("xmlns:saxon=")
        || low.contains("xmlns:php=")
        || low.contains("php:function(")
        || low.contains("unparsed-text(")
        || low.contains("system \"file://")
        || low.contains("system \"http://")
        || low.contains("system \"https://")
        || low.contains("system \"ftp://")
        || low.contains("system \"php://")
        || low.contains("system \"expect://")
        || low.contains("system \"gopher://")
        || low.contains("system \"jar:")
        || low.contains("system \"netdoc:")
        || low.contains("system \"/etc/")
        || low.contains("system 'file://")
        || low.contains("system 'http://")
        || low.contains("system 'https://")
        || low.contains("system 'ftp://")
        || low.contains("system '/etc/")
        || low.contains("xsi:schemalocation=")
        || low.contains("nonamespaceschemalocation=")
        || low.contains("xlink:href=\"file:")
        || low.contains("xlink:href='file:")
        || low.contains("document('file://")
        || low.contains("document(\"file://")
        || (!is_english_prose_leaf(s)
            && (low.contains("'] | //")
                || low.contains("\"] | //")
                || low.contains("count(//")
                || low.contains("string-length(//")
                || low.contains("local-name(//")
                || low.contains("//node()")))
        || (low.contains("<!element") && (low.contains("system ") || low.contains("public ")))
        || (low.contains("<!attlist") && (low.contains("system ") || low.contains("public ")))
    {
        out.xxe_or_dtd = true;
    }

    if channel == "header" && matches!(key, "referer" | "origin") {
        return;
    }

    // CRS 921120 / 921110: CRLF HTTP Response Splitting & HTTP Request Smuggling in query/form/header/cookie
    if matches!(channel, "path" | "query" | "header" | "cookie" | "form") {
        if (low.contains('\r') || low.contains('\n'))
            && (low.contains("set-cookie:")
                || low.contains("location:")
                || low.contains("content-type:")
                || low.contains("content-length:")
                || low.contains("http/1.")
                || low.contains("http/2"))
        {
            out.xxe_or_dtd = true;
            return;
        }
        if matches!(channel, "query" | "form")
            && low.contains(" http/1.")
            && (low.contains("get /")
                || low.contains("post /")
                || low.contains("put /")
                || low.contains("delete /"))
        {
            out.xxe_or_dtd = true;
            return;
        }
    }

    // CRS 934220: Django/ORM nested traversal operator injection (`a__b__startswith`)
    if matches!(channel, "query" | "form" | "json_key") && low.matches("__").count() >= 2 {
        for orm_op in [
            "__startswith",
            "__istartswith",
            "__endswith",
            "__iendswith",
            "__exact",
            "__iexact",
            "__contains",
            "__icontains",
            "__regex",
            "__iregex",
            "__isnull",
            "__range",
            "__gt",
            "__gte",
            "__lt",
            "__lte",
        ] {
            if low.ends_with(orm_op) || low.contains(&format!("{orm_op}=")) {
                out.ssti_template_or_el = true;
                return;
            }
        }
    }

    if !is_english_prose_leaf(s)
        && (crate::crs_dfa::scan_crs_content_mask(s) & crate::crs_dfa::CRS_BIT_SSRF) != 0
    {
        out.ssrf_internal_or_scheme = true;
        return;
    }

    // CRS 934120: Unicode ideographic full-stop / circled-digit SSRF & CRS 931120 trailing `?` RFI
    if matches!(channel, "query" | "form" | "json_val") {
        let has_circled_digit = s
            .chars()
            .any(|c| matches!(c as u32, 0x2460..=0x2473 | 0x24EA));
        if (s.contains('。') || has_circled_digit)
            && (low.contains("http://") || low.contains("https://"))
        {
            out.ssrf_internal_or_scheme = true;
            return;
        }
        let tr = low.trim();
        if (tr.starts_with("http://") || tr.starts_with("https://") || tr.starts_with("ftp://"))
            && tr.ends_with('?')
            && !tr.contains('=')
        {
            out.ssrf_internal_or_scheme = true;
            return;
        }
    }

    for scheme in [
        "file://",
        "gopher://",
        "dict://",
        "netdoc://",
        "jar:http",
        "jar:file",
        "tftp://",
        "ldap://",
        "ldaps://",
        "rmi://",
        "php://",
        "expect://",
        "phar://",
        "zip://",
        "compress.zlib://",
        "sftp://",
        "smb://",
        "smtp://",
        "view-source:",
        "telnet://",
        "rsync://",
        "dns://",
        "nfs://",
        "glob://",
        "data://",
        "ogg://",
        "ssh2.",
    ] {
        if low.contains(scheme) {
            out.ssrf_internal_or_scheme = true;
            return;
        }
    }

    // JSON key NoSQL operator & prototype-pollution detection (OWASP CRS 934/942)
    if channel == "json_key" {
        let tk = low.trim();
        if matches!(
            tk,
            "$ne"
                | "$gt"
                | "$gte"
                | "$lt"
                | "$lte"
                | "$in"
                | "$nin"
                | "$or"
                | "$and"
                | "$nor"
                | "$not"
                | "$regex"
                | "$exists"
                | "$where"
                | "$expr"
                | "$elemmatch"
                | "$options"
                | "$lookup"
                | "$function"
                | "$accumulator"
                | "$jsonschema"
                | "$text"
                | "$mod"
                | "$all"
                | "$size"
                | "$type"
                | "__proto__"
                | "constructor.prototype"
        ) || tk.starts_with("__proto__.")
            || tk.ends_with(".__proto__")
        {
            out.ssti_template_or_el = true;
            return;
        }
    }

    // Scheme-less internal IP / cloud metadata / OAST callback SSRF detection (OWASP CRS 934120)
    if low.contains("169.254.169.254")
        || low.contains("169.254.170.2")
        || low.contains("169.254.169.253")
        || low.contains("192.0.0.192")
        || low.contains("metadata.tencentyun.com")
        || low.contains("metadata.google.internal")
        || low.contains("metadata.goog")
        || low.contains("kubernetes.default.svc")
        || low.contains("instance-data/latest")
        || low.contains("latest/meta-data")
        || low.contains("latest/api/token")
        || low.contains("metadata/instance")
        || low.contains("opc/v1/instance")
        || low.contains("openstack/latest/")
        || low.contains("computemetadata/v1")
        || low.contains("//169.254.169.254")
        || low.contains("//127.0.0.1")
        || low.contains("//localhost")
        || low.contains("[fe80::")
        || low.contains("[fc00::")
        || low.contains("[fd00::")
        || low.contains("[::ffff:")
        || low.contains("[0:0:0:0:0:ffff:")
        || low.contains("burpcollaborator.net")
        || low.contains("oastify.com")
        || low.contains(".interact.sh")
        || low.contains("interact.sh/")
        || low.contains(".oast.me")
        || low.contains(".oast.fun")
        || low.contains(".oast.live")
        || low.contains(".oast.pro")
        || low.contains(".oast.site")
        || low.contains(".oast.online")
        || low.contains(".dnslog.cn")
        || low.contains(".ceye.io")
        || low.contains(".canarytokens.com")
        || (!is_english_prose_leaf(s)
            && matches!(channel, "query" | "form" | "json_val")
            && (low.starts_with("127.0.0.1")
                || low.starts_with("localhost:")
                || low.starts_with("[::1]")
                || low.starts_with("0.0.0.0:")))
    {
        out.ssrf_internal_or_scheme = true;
        return;
    }
    let is_url_param = matches!(
        key.to_ascii_lowercase().as_str(),
        "url"
            | "uri"
            | "callback"
            | "callback_url"
            | "webhook"
            | "fetch"
            | "proxy"
            | "target"
            | "endpoint"
            | "dest"
            | "feed"
            | "host"
            | "hostname"
            | "ip"
            | "addr"
            | "address"
            | "server"
            | "domain"
            | "redirect"
            | "site"
            | "src"
            | "link"
            | "path"
    );
    if is_url_param {
        let trimmed = low.trim();
        let host_only = if trimmed.starts_with('[') {
            trimmed.find(']').map(|idx| &trimmed[..=idx]).unwrap_or(trimmed)
        } else {
            trimmed
                .split(|c: char| matches!(c, '/' | ':' | '?' | '#'))
                .next()
                .unwrap_or(trimmed)
        };
        if is_ssrf_internal_host(host_only, true) {
            out.ssrf_internal_or_scheme = true;
            return;
        }
    }
    // NoSQL JS / MongoDB / Cypher / Redis inline expressions inside values (OWASP CRS 934/942)
    if low.contains("$where")
        || low.contains("this.password")
        || low.contains("this.username")
        || low.contains("function(){return")
        || low.contains("function() { return")
        || low.contains("db.eval(")
        || low.contains("db.getcollection")
        || low.contains("ctx._source")
        || (!is_english_prose_leaf(s)
            && (low.contains("return true")
                || low.contains("return ''")
                || low.contains("tojson(")
                || low.contains("{$ne")
                || low.contains("{$gt")
                || low.contains("{$gte")
                || low.contains("{$lt")
                || low.contains("{$lte")
                || low.contains("{$regex")
                || low.contains("{$where")
                || low.contains("{$exists")
                || low.contains("{$nin")
                || low.contains("{$in")
                || low.contains("{$or")
                || low.contains("{$and")
                || low.contains("{$expr")
                || low.contains("{$lookup")
                || low.contains("{$match")
                || low.contains("{$options")
                || low.contains("\"$ne\"")
                || low.contains("'$ne'")
                || low.contains("\"$gt\"")
                || low.contains("'$gt'")
                || low.contains("\"$gte\"")
                || low.contains("\"$lt\"")
                || low.contains("\"$lte\"")
                || low.contains("\"$regex\"")
                || low.contains("'$regex'")
                || low.contains("\"$where\"")
                || low.contains("'$where'")
                || low.contains("\"$exists\"")
                || low.contains("\"$nin\"")
                || low.contains("\"$in\"")
                || low.contains("\"$or\"")
                || low.contains("\"$and\"")
                || low.contains("\"$expr\"")
                || low.contains("\"$not\"")
                || low.contains("\"$eq\"")
                || low.contains("this.pass")
                || low.contains("this.email")
                || low.contains("this.secret")
                || low.contains("new date()")
                || low.contains("gettime()")
                || low.contains("'1'==='1")
                || low.contains("load csv from")
                || low.contains("call dbms.")
                || low.contains("' || true")
                || low.contains("\" || true")
                || low.contains("|| true ||")
                || low.contains("|| !0")
                || low.contains("';sleep(")
                || low.contains("\";sleep(")
                || low.contains(".match(/^")
                || low.contains(".match(/.*")
                || (low.contains("while(") && low.contains("date"))
                || (low.contains("db.")
                    && (low.contains(".find(") || low.contains(".drop(") || low.contains(".remove(")))
                || (low.contains("||")
                    && (low.contains("'1'=='1")
                        || low.contains("\"1\"==\"1")
                        || low.contains("'a'=='a")
                        || low.contains("1==1")
                        || low.contains("true//")))))
        || low.contains("[$ne]")
        || low.contains("[$gt]")
        || low.contains("[$gte]")
        || low.contains("[$lt]")
        || low.contains("[$lte]")
        || low.contains("[$regex]")
        || low.contains("[$exists]")
        || low.contains("[$nin]")
        || low.contains("[$where]")
        || low.contains("[$options]")
    {
        out.ssti_template_or_el = true;
    }
    // Check RFC 1918 + loopback + CRS 931100/934120 raw IP & credential-confusion URLs
    for proto in ["http://", "https://", "ftp://", "ftps://", "ssh://", "ws://", "wss://"] {
        let mut search_from = 0usize;
        while let Some(rel) = low[search_from..].find(proto) {
            let auth_start = search_from + rel + proto.len();
            let rest = &low[auth_start..];
            let auth_end = rest
                .find(|c: char| matches!(c, '/' | '?' | '#' | ' ' | '"' | '\'' | '<' | '>'))
                .unwrap_or(rest.len());
            let authority = &rest[..auth_end];
            // CRS 934120 credential-confusion SSRF (`http://good.com:80@evil:80/`)
            if authority.contains('@') && authority.contains(':') && matches!(channel, "query" | "form" | "json_val" | "xml") {
                out.ssrf_internal_or_scheme = true;
                return;
            }
            for cand in authority.split('@') {
                let cand = cand.trim_matches('\\');
                let host = if cand.starts_with('[') {
                    cand.find(']').map(|idx| &cand[..=idx]).unwrap_or(cand)
                } else {
                    cand.split(':').next().unwrap_or(cand)
                };
                if is_ssrf_internal_host(host, true)
                    || (matches!(channel, "query" | "form" | "json_val" | "xml")
                        && rel == 0
                        && (parse_obfuscated_ipv4(host).is_some()
                            || (host.starts_with('[') && host.contains(':'))))
                {
                    out.ssrf_internal_or_scheme = true;
                    return;
                }
            }
            search_from = auth_start;
            if auth_end == 0 {
                break;
            }
        }
    }
}

fn is_ssrf_internal_host(host: &str, check_rfc1918: bool) -> bool {
    let h = host.trim_end_matches('.');
    if h.is_empty() {
        return false;
    }
    if matches!(
        h,
        "localhost"
            | "0.0.0.0"
            | "0"
            | "127.1"
            | "127.0.1"
            | "169.254.169.254"
            | "169.254.170.2"
            | "100.100.100.200"
            | "metadata.google.internal"
            | "metadata.goog"
            | "metadata.azure"
            | "metadata.azure.com"
            | "metadata"
            | "rancher-metadata"
            | "instance-data"
            | "host.docker.internal"
            | "gateway.docker.internal"
            | "host.containers.internal"
            | "kubernetes.docker.internal"
            | "localhost.localdomain"
            | "localhost4"
            | "ipv6-localhost"
            | "ip6-loopback"
            | "kubernetes.default"
            | "kubernetes.default.svc"
            | "[::1]"
            | "[::]"
            | "[0::1]"
            | "[0000::1]"
            | "[0:0:0:0:0:0:0:1]"
            | "[::ffff:127.0.0.1]"
            | "[::ffff:7f00:1]"
            | "[::ffff:169.254.169.254]"
            | "[::ffff:a9fe:a9fe]"
            | "[fd00:ec2::254]"
            | "localtest.me"
            | "lvh.me"
    ) {
        return true;
    }
    if h.ends_with(".localhost")
        || h.ends_with(".localtest.me")
        || h.ends_with(".nip.io")
        || h.ends_with(".xip.io")
        || h.ends_with(".sslip.io")
        || h.contains("::ffff:127.")
        || h.contains("::ffff:169.254.")
    {
        return true;
    }
    if let Some(ip) = parse_obfuscated_ipv4(h) {
        let [a, b, _, _] = ip.to_be_bytes();
        if a == 127 || a == 0 || (a == 169 && b == 254) {
            return true;
        }
        if check_rfc1918
            && (a == 10 || (a == 192 && b == 168) || (a == 172 && (16..=31).contains(&b)))
        {
            return true;
        }
    }
    false
}

fn parse_ipv4_part(part: &str) -> Option<u32> {
    if part.is_empty() {
        return None;
    }
    if let Some(hex) = part.strip_prefix("0x") {
        u32::from_str_radix(hex, 16).ok()
    } else if part.len() > 1
        && part.starts_with('0')
        && part.bytes().all(|b| (b'0'..=b'7').contains(&b))
    {
        u32::from_str_radix(part, 8).ok()
    } else if part.bytes().all(|b| b.is_ascii_digit()) {
        part.parse::<u32>().ok()
    } else {
        None
    }
}

fn parse_obfuscated_ipv4(h: &str) -> Option<u32> {
    let parts: Vec<&str> = h.split('.').collect();
    match parts.len() {
        1 => {
            if h.starts_with("0x") || h.len() >= 7 {
                parse_ipv4_part(parts[0])
            } else {
                None
            }
        }
        2 => {
            let a = parse_ipv4_part(parts[0])?;
            let b = parse_ipv4_part(parts[1])?;
            if a <= 255 && b <= 0x00FF_FFFF {
                Some((a << 24) | b)
            } else {
                None
            }
        }
        3 => {
            let a = parse_ipv4_part(parts[0])?;
            let b = parse_ipv4_part(parts[1])?;
            let c = parse_ipv4_part(parts[2])?;
            if a <= 255 && b <= 255 && c <= 0xFFFF {
                Some((a << 24) | (b << 16) | c)
            } else {
                None
            }
        }
        4 => {
            let a = parse_ipv4_part(parts[0])?;
            let b = parse_ipv4_part(parts[1])?;
            let c = parse_ipv4_part(parts[2])?;
            let d = parse_ipv4_part(parts[3])?;
            if a <= 255 && b <= 255 && c <= 255 && d <= 255 {
                Some((a << 24) | (b << 16) | (c << 8) | d)
            } else {
                None
            }
        }
        _ => None,
    }
}

// ── 6. Open Redirect RFC 3986 Structural Analyzer ───────────────────────────

fn is_redirect_param_key(key: &str) -> bool {
    let kl = key.to_ascii_lowercase();
    matches!(
        kl.as_str(),
        "url"
            | "next"
            | "redirect"
            | "redirect_uri"
            | "redirect_url"
            | "return"
            | "return_to"
            | "return_url"
            | "returnto"
            | "ret"
            | "dest"
            | "destination"
            | "goto"
            | "target"
            | "continue"
            | "forward"
            | "out"
            | "redir"
            | "back"
            | "to"
            | "uri"
            | "link"
            | "site"
            | "view"
            | "r"
            | "u"
            | "checkout_url"
            | "success_url"
            | "cancel_url"
            | "continue_url"
            | "fallback"
            | "path"
            | "page"
            | "ref"
            | "callback"
            | "from"
            | "go"
            | "jump"
            | "image_url"
    )
}

pub fn is_redirect_param_key_pub(key: &str) -> bool {
    is_redirect_param_key(key)
}

fn lex_open_redirect(channel: &str, key: &str, s: &str, out: &mut LexerSignals) {
    if !matches!(channel, "query" | "form" | "json_val") || !is_redirect_param_key(key) {
        return;
    }
    let v = s.trim();
    let vl = v.to_ascii_lowercase();
    if vl.len() < 4 {
        return;
    }
    if vl.starts_with("javascript:")
        || vl.starts_with("vbscript:")
        || vl.starts_with("data:text/html")
    {
        out.open_redirect_trick = true;
        return;
    }
    if vl.starts_with("///")
        || vl.starts_with("/\\")
        || vl.starts_with("\\/")
        || vl.starts_with("\\\\")
        || vl.starts_with("https:/\\")
        || vl.starts_with("http:/\\")
        || vl.starts_with("https:\\/")
        || vl.starts_with("http:\\/")
        || (vl.starts_with("https:") && !vl.starts_with("https://") && vl.len() > 8)
        || (vl.starts_with("http:") && !vl.starts_with("http://") && vl.len() > 7)
    {
        out.open_redirect_trick = true;
        return;
    }
    if let Some(rest) = vl.strip_prefix('@') {
        let auth_end = rest
            .find(|c: char| matches!(c, '/' | '?' | '#'))
            .unwrap_or(rest.len());
        let host = &rest[..auth_end];
        if host.contains('.') && host.len() >= 4 && !host.contains(' ') {
            out.open_redirect_trick = true;
            return;
        }
    }
    let after_scheme = vl
        .strip_prefix("https://")
        .or_else(|| vl.strip_prefix("http://"))
        .or_else(|| vl.strip_prefix("//"));
    if let Some(rest) = after_scheme {
        let auth_end = rest
            .find(|c: char| matches!(c, '/' | '?' | '#'))
            .unwrap_or(rest.len());
        let auth = &rest[..auth_end];
        if auth.contains('@') && auth.contains('.') {
            out.open_redirect_trick = true;
            return;
        }
    }
    let is_strict_nav_redirect_key = matches!(
        key.to_ascii_lowercase().as_str(),
        "url"
            | "next"
            | "redirect"
            | "redirect_uri"
            | "redirect_url"
            | "return"
            | "return_to"
            | "return_url"
            | "returnto"
            | "ret"
            | "dest"
            | "destination"
            | "goto"
            | "target"
            | "continue"
            | "forward"
            | "redir"
            | "to"
            | "u"
            | "r"
            | "out"
            | "go"
            | "jump"
    );
    if is_strict_nav_redirect_key {
        if let Some(rest) = vl.strip_prefix("//") {
            if !rest.starts_with('/') {
                let auth_end = rest
                    .find(|c: char| matches!(c, '/' | '?' | '#'))
                    .unwrap_or(rest.len());
                let host = &rest[..auth_end];
                let is_static_asset = vl.ends_with(".js")
                    || vl.ends_with(".css")
                    || vl.ends_with(".png")
                    || vl.ends_with(".jpg")
                    || vl.ends_with(".jpeg")
                    || vl.ends_with(".gif")
                    || vl.ends_with(".svg")
                    || vl.ends_with(".woff2");
                if !is_static_asset && host.contains('.') && host.len() >= 4 {
                    out.open_redirect_trick = true;
                }
            }
        }
    }
}

// ── 7. Path Traversal, GraphQL Abuse & LDAP Filter Micro-Lexers ─────────────

/// OWASP CRS 930110 linear dot-segment traversal matcher: `(?:^|[/;\x5c])\.{2,3}(?:$|[/;\x5c])`
/// Matches `../`, `..\`, `.../`, `...\`, `/..`, `\..`, `..;`, `;..` while sparing prose ellipsis (`wait...`).
fn has_crs_930110_traversal(s: &str) -> bool {
    let b = s.as_bytes();
    let mut i = 0usize;
    while i + 1 < b.len() {
        if b[i] == b'.' && b[i + 1] == b'.' {
            let mut j = i + 2;
            while j < b.len() && b[j] == b'.' {
                j += 1;
            }
            let dot_cnt = j - i;
            if dot_cnt == 2 || dot_cnt == 3 {
                let left_sep = i == 0 || matches!(b[i - 1], b'/' | b'\\' | b';');
                let right_sep = j == b.len() || matches!(b[j], b'/' | b'\\' | b';');
                let has_explicit_sep = (i > 0 && matches!(b[i - 1], b'/' | b'\\' | b';'))
                    || (j < b.len() && matches!(b[j], b'/' | b'\\' | b';'));
                if left_sep && right_sep && has_explicit_sep {
                    return true;
                }
            }
            i = j;
            continue;
        }
        i += 1;
    }
    false
}

fn lex_traversal(channel: &str, s: &str, out: &mut LexerSignals) {
    let low = s.to_ascii_lowercase();
    if has_crs_930110_traversal(&low)
        || low.contains("....//")
        || low.contains("....\\\\")
        || low.contains("%2e%2e/")
        || low.contains("%2e%2e\\")
        || low.contains("%2e%2e%2f")
        || low.contains("%2e%2e%5c")
        || low.contains("%252e%252e")
        || low.contains(".%2e/")
        || low.contains("%2e./")
        || low.contains("..%2f")
        || low.contains("..%5c")
        || low.contains("..%252f")
        || low.contains("..%255c")
        || low.contains("..%c0%af")
        || low.contains("..%c1%9c")
        || low.contains("%c0%ae%c0%ae")
        || low.contains("0x2e0x2e")
        || low.contains("file:/")
        || low.contains("/./etc/")
        || low.contains("c:\\windows")
        || low.contains("c:/windows")
        || low.contains("d:\\windows")
        || low.contains("d:/windows")
        || low.contains("c:\\boot.ini")
        || low.contains("c:/boot.ini")
        || low.contains("c:\\inetpub")
        || low.contains("c:/inetpub")
        || low.contains("winnt/")
        || low.contains("winnt\\")
        || low.contains("system32/")
        || low.contains("system32\\")
        || low.contains("web-inf/")
        || low.contains("meta-inf/")
        || low.contains("php://filter")
        || low.contains("php://input")
        || low.contains("phar://")
        || low.contains("expect://")
    {
        out.path_traversal_or_sensitive = true;
        return;
    }
    if !is_english_prose_leaf(s) && s.len() <= 1024 {
        let crs_m = crate::crs_dfa::scan_crs_content_mask(s);
        if (crs_m & crate::crs_dfa::CRS_BIT_LFI_OS) != 0 {
            let is_prose_etc_hosts = low.contains("etc/hosts")
                && !low.contains("..")
                && s.bytes().filter(|&c| c == b' ').count() >= 4;
            if !is_prose_etc_hosts {
                out.path_traversal_or_sensitive = true;
                return;
            }
        }
    }
    if channel == "path" {
        if low.ends_with("/..")
            || low == ".."
            || (!low.contains(' ') && crate::crs_dfa::scan_crs_restricted_path(s))
        {
            out.path_traversal_or_sensitive = true;
        }
    }
}

fn lex_graphql(s: &str, out: &mut LexerSignals) {
    let low = s.to_ascii_lowercase();
    if low.contains("__schema")
        || low.contains("__type(")
        || low.contains("__type ")
        || low.contains("__type{")
        || low.contains("__type\n")
        || low.contains("__type\t")
        || low.contains("__directive")
        || low.contains("__inputvalue")
        || low.contains("__enumvalue")
        || low.contains("__field")
        || low.contains("introspectionquery")
        || low.matches("__typename").count() >= 4
        || low.matches("fragment ").count() >= 3
    {
        out.graphql_abuse = true;
        return;
    }
    let mut max_depth = 0usize;
    let mut cur_depth = 0usize;
    let mut paren_depth = 0usize;
    let mut at_count = 0usize;
    let mut alias_count = 0usize;
    let b = low.as_bytes();
    for (i, &c) in b.iter().enumerate() {
        match c {
            b'{' => {
                cur_depth += 1;
                if cur_depth > max_depth {
                    max_depth = cur_depth;
                }
            }
            b'}' => cur_depth = cur_depth.saturating_sub(1),
            b'(' => paren_depth += 1,
            b')' => paren_depth = paren_depth.saturating_sub(1),
            b'@' => at_count += 1,
            b':' => {
                // Skip optional whitespace before `:` so `alias : field` cannot bypass alias counting!
                if cur_depth >= 1 && paren_depth == 0 {
                    let mut p = i;
                    while p > 0 && b[p - 1].is_ascii_whitespace() {
                        p -= 1;
                    }
                    if p > 0 && (b[p - 1].is_ascii_alphanumeric() || b[p - 1] == b'_') {
                        alias_count += 1;
                    }
                }
            }
            _ => {}
        }
    }
    if max_depth >= 7 || at_count >= 5 || alias_count >= 5 {
        out.graphql_abuse = true;
    }
}

fn lex_ldap(s: &str, out: &mut LexerSignals) {
    let low = s.to_ascii_lowercase();
    for pat in [
        "*)(",
        ")(|(",
        ")(&(",
        ")(!(",
        ")(cn=",
        ")(uid=",
        ")(mail=",
        ")(userpassword=",
        ")(objectclass=",
        "|(uid=",
        "|(cn=",
        "|(objectclass=",
        "&(objectclass=",
        "*)(&",
        "*)(|",
    ] {
        if low.contains(pat) {
            out.ldap_injection = true;
            return;
        }
    }
}

// ── 8. Stage 4: Hardened Passive Per-Field Contextual Priors (Anti-Poisoning) ─

#[derive(Clone, Copy, Debug, Default)]
struct FieldPrior {
    seen: u32,
    strict_ident_cnt: u32,
    prose_cnt: u32,
    distinct_ip_mask: u64, // 64-bit HyperLogLog-style bucket mask to defeat single-IP poisoning
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum FieldContextKind {
    Unknown,
    StrictIdentifier,
    NaturalProse,
}

/// Bounded zero-PII passive tracker of `(route_template, field_name)` syntax priors.
/// Hardened against single-attacker poisoning: requires >= 25 observations across >= 5
/// distinct client-IP hash buckets before classifying a field as `NaturalProse` or `StrictIdentifier`.
pub struct FieldPriorTracker {
    map: HashMap<u64, FieldPrior>,
    max_entries: usize,
    pub enabled: bool,
}

impl FieldPriorTracker {
    pub fn new() -> Self {
        Self {
            map: HashMap::with_capacity(256),
            max_entries: 2048,
            enabled: true,
        }
    }

    #[inline]
    fn hash_bytes(bytes: &[u8]) -> u64 {
        let mut h: u64 = 0xcbf2_9ce4_8422_2325;
        for &b in bytes {
            h ^= b.to_ascii_lowercase() as u64;
            h = h.wrapping_mul(0x0000_0100_0000_01b3);
        }
        h
    }

    #[inline]
    fn key_hash(route: &str, field: &str) -> u64 {
        let mut h: u64 = 0xcbf2_9ce4_8422_2325;
        let path_only = route.split('?').next().unwrap_or(route);
        for &b in path_only.as_bytes() {
            h ^= b.to_ascii_lowercase() as u64;
            h = h.wrapping_mul(0x0000_0100_0000_01b3);
        }
        h ^= 0xFF;
        h = h.wrapping_mul(0x0000_0100_0000_01b3);
        for &b in field.as_bytes() {
            h ^= b.to_ascii_lowercase() as u64;
            h = h.wrapping_mul(0x0000_0100_0000_01b3);
        }
        h
    }

    /// Query the learned contextual prior for `(route, field)`.
    pub fn classify(&self, route: &str, field: &str) -> FieldContextKind {
        if !self.enabled {
            return FieldContextKind::Unknown;
        }
        let Some(p) = self.map.get(&Self::key_hash(route, field)) else {
            return FieldContextKind::Unknown;
        };
        if p.seen < 25 || p.distinct_ip_mask.count_ones() < 5 {
            return FieldContextKind::Unknown;
        }
        if p.strict_ident_cnt.saturating_mul(10) >= p.seen.saturating_mul(9) {
            FieldContextKind::StrictIdentifier
        } else if p.prose_cnt.saturating_mul(10) >= p.seen.saturating_mul(7) {
            FieldContextKind::NaturalProse
        } else {
            FieldContextKind::Unknown
        }
    }

    /// Passively record a benign leaf observation (`Allow` requests only) with bounded eviction.
    pub fn observe_benign(&mut self, entity_key: &str, route: &str, field: &str, val: &str) {
        if !self.enabled || field.is_empty() || val.is_empty() {
            return;
        }
        let kh = Self::key_hash(route, field);
        if self.map.len() >= self.max_entries && !self.map.contains_key(&kh) {
            // Evict lowest-seen entries when full so random parameter names cannot freeze the table
            let mut min_key = None;
            let mut min_seen = u32::MAX;
            for (&k, v) in self.map.iter().take(64) {
                if v.seen < min_seen {
                    min_seen = v.seen;
                    min_key = Some(k);
                }
            }
            if let Some(mk) = min_key {
                self.map.remove(&mk);
            }
        }
        let ip_bit = 1u64 << ((Self::hash_bytes(entity_key.as_bytes()) as usize) & 63);
        let ent = self.map.entry(kh).or_default();
        ent.seen = ent.seen.saturating_add(1);
        ent.distinct_ip_mask |= ip_bit;
        let is_ident = val.len() <= 64
            && val
                .bytes()
                .all(|b| b.is_ascii_alphanumeric() || matches!(b, b'_' | b'-' | b'.' | b':' | b'@'));
        if is_ident {
            ent.strict_ident_cnt = ent.strict_ident_cnt.saturating_add(1);
        } else if val.split_whitespace().count() >= 5 {
            ent.prose_cnt = ent.prose_cnt.saturating_add(1);
        }
    }
}

impl Default for FieldPriorTracker {
    fn default() -> Self {
        Self::new()
    }
}
