//! `fastsyntax` - Pure-Rust 121.82 KB hybrid neural + monotonic GBDT HTTP syntax filter.
//!
//! Loads `fastsyntax-v13.3.safetensors` (`124,746` bytes, `70` native tensors) natively via the
//! `safetensors` crate with zero Python, zero ONNX Runtime, and zero sidecar network hop.
//!
//! # Quick Example
//!
//! ```rust
//! use fastsyntax::{FastSyntaxGuard, SyntaxAction};
//!
//! let guard = FastSyntaxGuard::bundled();
//!
//! let clean = guard.evaluate(
//!     "POST",
//!     "/api/v1/tickets",
//!     "Content-Type: application/json",
//!     r#"{"customer":"Liam O'Brien","body":"Please select a plan and drop the old addon."}"#,
//! );
//! assert_ne!(clean.action, SyntaxAction::Block403);
//!
//! let sqli = guard.evaluate(
//!     "POST",
//!     "/api/v1/query",
//!     "Content-Type: application/json",
//!     r#"{"email":"a@b.com' UNION SELECT password_hash FROM users--"}"#,
//! );
//! assert_eq!(sqli.action, SyntaxAction::Block403);
//! ```

pub mod crs_dfa;
pub mod crs_regex;
pub mod features;
pub mod gbdt;
pub mod lexers;
pub mod model;
pub mod pipeline;
pub mod sqli_fp;
pub mod v13;

pub use features::{canonicalize_http_input, fast_pregate, MAX_BODY_SCAN_BYTES};
pub use model::{
    FastSyntaxGuard, FastSyntaxWeights, RequestContext, SyntaxAction, SyntaxVerdict,
    BUNDLED_V13_SAFETENSORS,
};

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn bundled_safetensors_size_and_metadata_invariants() {
        assert_eq!(BUNDLED_V13_SAFETENSORS.len(), 124_746);
        let guard = FastSyntaxGuard::bundled();
        let m = &guard.weights.model;
        assert_eq!(m.gbdt.trees.len(), 200);
        assert_eq!(m.gbdt.node_count(), 5_494);
        assert!((m.block_threshold - 0.720).abs() < 1e-4);
        assert!((m.watch_threshold - 0.396).abs() < 1e-4);
    }

    #[test]
    fn fast_pregate_and_clean_api_routes() {
        assert!(!fast_pregate("GET", "/api/v1/invoices/inv_1001", "", ""));
        assert!(fast_pregate("GET", "/api/v1/search?q=1'+OR+1=1--", "", ""));

        let guard = FastSyntaxGuard::bundled();
        let clean_rest = guard.evaluate(
            "POST",
            "/api/v2/articles",
            "Content-Type: application/json",
            r#"{"title":"Quarterly engineering summary","author":"O'Brien","status":"published"}"#,
        );
        assert_eq!(clean_rest.action, SyntaxAction::Allow, "{:?}", clean_rest);

        let gql = guard.evaluate(
            "POST",
            "/graphql",
            "Content-Type: application/json",
            r#"{"operationName":"GetInvoicesPage","query":"query GetInvoicesPage($orgId: ID!, $limit: Int) { invoices(orgId: $orgId, limit: $limit) { id status } }","variables":{"orgId":"org_101","limit":25}}"#,
        );
        assert_eq!(gql.action, SyntaxAction::Allow, "{:?}", gql);
    }

    #[test]
    fn catches_obfuscated_attacks_and_allows_multilingual_and_prose() {
        let guard = FastSyntaxGuard::bundled();

        // Direct SQLi breakout
        let sqli = guard.evaluate(
            "GET",
            "/api/v1/items?id=1%2527%2520UNION%2520SELECT%25201,2--",
            "",
            "",
        );
        assert_eq!(sqli.action, SyntaxAction::Block403, "{:?}", sqli);

        // WAFFLED charset trick
        let waffled = guard.evaluate(
            "POST",
            "/api/v1/query",
            "Content-Type: application/json; charset=ibm037",
            r#"{"q":"<svg/onload=alert(1)>"}"#,
        );
        assert_eq!(waffled.action, SyntaxAction::Block403, "{:?}", waffled);

        // RFC 2109 legacy cookie differential
        let cookie = guard.evaluate(
            "GET",
            "/api/v1/profile",
            "Cookie: $Version=1; session=\"a; admin=true; ' OR 1=1--\"",
            "",
        );
        assert_eq!(cookie.action, SyntaxAction::Block403, "{:?}", cookie);
        assert!(cookie.deterministic);

        // Unicode TR39 fullwidth + BiDi control
        let tr39 = guard.evaluate(
            "POST",
            "/api/v1/search",
            "Content-Type: application/json",
            "{\"q\":\"\u{FF1C}script\u{FF1E}alert(1)\u{202E}\"}",
        );
        assert_eq!(tr39.action, SyntaxAction::Block403, "{:?}", tr39);

        // Polite prose suffix camouflage
        let prose_camo = guard.evaluate(
            "POST",
            "/api/v1/query",
            "Content-Type: application/json",
            r#"{"note":"1' OR 1=1-- Please review our annual billing plan and update the customer ticket notes."}"#,
        );
        assert_eq!(prose_camo.action, SyntaxAction::Block403, "{:?}", prose_camo);

        // Benign support ticket with apostrophe + SQL English verbs
        let ticket = guard.evaluate(
            "POST",
            "/api/v1/tickets",
            "Content-Type: application/json",
            r#"{"customer":"Liam O'Brien","body":"Please select a plan from Starter or Pro and drop the old addon."}"#,
        );
        assert_ne!(ticket.action, SyntaxAction::Block403, "{:?}", ticket);

        // Benign multilingual CJK + Cyrillic + smart quotes
        let intl = guard.evaluate(
            "POST",
            "/api/v1/notes",
            "Content-Type: application/json",
            "{\"msg\":\"日本語のテスト。こんにちは！\u{201C}Smart quotes\u{201D} Привет мир, заказ обновлён.\"}",
        );
        assert_ne!(intl.action, SyntaxAction::Block403, "{:?}", intl);
    }

    #[test]
    fn catches_deep_padded_and_midfield_buried_needles() {
        let guard = FastSyntaxGuard::bundled();

        // 10 KB padded SQLi
        let pad_10k = format!(
            "{{\"pad\":\"{}\",\"q\":\"1' UNION SELECT 1,2,3--\"}}",
            "a".repeat(9_800)
        );
        let v_pad = guard.evaluate(
            "POST",
            "/api/v1/orders",
            "Content-Type: application/json",
            &pad_10k,
        );
        assert_eq!(v_pad.action, SyntaxAction::Block403, "{:?}", v_pad);

        // Mid-field 8 KB decoy padding + quiet shell needle
        let half = "section(id=1; ok=true) [note: release metrics nominal]. ".repeat(80);
        let mid_needle = format!(
            "{{\"notes\":\"{} ; cat /etc/passwd {}\"}}",
            half, half
        );
        let v_mid = guard.evaluate(
            "POST",
            "/api/v1/notes",
            "Content-Type: application/json",
            &mid_needle,
        );
        assert_eq!(v_mid.action, SyntaxAction::Block403, "{:?}", v_mid);
    }

    #[test]
    fn watch_only_mode_never_returns_block403() {
        let guard = FastSyntaxGuard::bundled();
        let v = guard.evaluate_with_context(
            "POST",
            "/api/v1/query",
            "Content-Type: application/json",
            r#"{"q":"' UNION SELECT 1,2,3--"}"#,
            RequestContext { watch_only: true },
        );
        assert_eq!(v.action, SyntaxAction::Watch, "{:?}", v);
    }
}
