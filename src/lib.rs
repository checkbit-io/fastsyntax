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
    CalibrationOverlay, ExplainLeaf, ExplainTrace, FastSyntaxGuard, FastSyntaxWeights,
    RequestContext, SyntaxAction, SyntaxVerdict, BUNDLED_V13_SAFETENSORS,
};
pub use pipeline::{canonicalize_dag, provenance_labels, DagView};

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
        assert!(v.explain.is_none());
    }

    #[test]
    fn gated_dag_catches_base64flat_and_exempts_jwt_uuid() {
        let guard = FastSyntaxGuard::bundled();

        // Unpadded Base64Flat XSS in query parameter (no '=', '+', or '/')
        let b64_q = guard.evaluate_with_explain(
            "GET",
            "/?q=PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg",
            "",
            "",
            RequestContext::default(),
        );
        assert_eq!(b64_q.action, SyntaxAction::Block403, "{:?}", b64_q);
        let ex = b64_q.explain.as_ref().expect("explain trace");
        assert!(ex.dag_views_generated >= 1, "{:?}", ex);
        assert!(
            ex.triggered_leaves
                .iter()
                .any(|l| l.provenance_labels.contains(&"base64")),
            "{:?}",
            ex
        );

        // Unpadded Base64Flat in URL path segment
        let b64_path = guard.evaluate(
            "GET",
            "/api/PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg",
            "",
            "",
        );
        assert_eq!(b64_path.action, SyntaxAction::Block403, "{:?}", b64_path);

        // Legitimate 3-part JWT and UUID are exempted from Base64 expansion
        let jwt = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkFsaWNlIn0.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c";
        let jwt_views = canonicalize_dag(jwt, false, false, 2048);
        assert_eq!(jwt_views.len(), 1);
        assert!(provenance_labels(jwt_views[0].provenance).contains(&"jwt_exempt"));

        let uuid_views = canonicalize_dag("550e8400-e29b-41d4-a716-446655440000", false, false, 2048);
        assert_eq!(uuid_views.len(), 1);
        assert!(provenance_labels(uuid_views[0].provenance).contains(&"uuid_or_hex_exempt"));
    }

    #[test]
    fn explain_trace_localizes_leaf_span_and_provenance() {
        let guard = FastSyntaxGuard::bundled();
        let body = r#"{"email":"a@b.com' UNION SELECT password_hash FROM users--"}"#;
        let v = guard.evaluate_with_explain(
            "POST",
            "/api/v1/query",
            "Content-Type: application/json",
            body,
            RequestContext::default(),
        );
        assert_eq!(v.action, SyntaxAction::Block403, "{:?}", v);
        let ex = v.explain.expect("explain trace must be populated");
        assert!(!ex.stage.is_empty());
        assert!(!ex.triggered_leaves.is_empty());
        let email_leaf = ex
            .triggered_leaves
            .iter()
            .find(|l| l.key == "email")
            .expect("email leaf localized");
        let (s, e) = email_leaf.raw_span.expect("raw byte span");
        assert_eq!(&body[s..e], "a@b.com' UNION SELECT password_hash FROM users--");
    }

    #[test]
    fn waffled_and_worstfit_protocol_differentials_caught() {
        let guard = FastSyntaxGuard::bundled();

        // Duplicate Content-Type header (WAFFLED)
        let dup_ct = guard.evaluate_with_explain(
            "POST",
            "/api/v1/submit",
            "Content-Type: text/plain\r\nContent-Type: application/json",
            r#"{"a":1}"#,
            RequestContext::default(),
        );
        assert_eq!(dup_ct.action, SyntaxAction::Block403);
        assert_eq!(
            dup_ct.explain.unwrap().reason,
            "waffled_duplicate_content_type"
        );

        // RFC 2231 boundary continuation (WAFFLED)
        let rfc2231 = guard.evaluate_with_explain(
            "POST",
            "/upload",
            "Content-Type: multipart/form-data; boundary*0=evil; boundary*1=bound",
            "--evilbound\r\n\r\nhi\r\n--evilbound--",
            RequestContext::default(),
        );
        assert_eq!(rfc2231.action, SyntaxAction::Block403);
        assert_eq!(
            rfc2231.explain.unwrap().reason,
            "waffled_rfc2231_continuation"
        );

        // Embedded JSON inside query parameter (WAFFLED)
        let emb_json = guard.evaluate(
            "GET",
            r#"/?a=1&c={"q":"1' UNION SELECT password FROM users--"}"#,
            "",
            "",
        );
        assert_eq!(emb_json.action, SyntaxAction::Block403, "{:?}", emb_json);

        // WorstFit soft-hyphen (%AD -> `-`) DAG shadow view (DEVCORE 2025)
        let wf = canonicalize_dag("%ADd+allow_url_include=1", true, false, 1024);
        assert!(
            wf.iter()
                .any(|v| v.text.contains("-d") && provenance_labels(v.provenance).contains(&"worstfit_bestfit")),
            "{:?}",
            wf
        );
    }

    #[test]
    fn calibration_overlay_roundtrip_and_threshold_override() {
        let cal = CalibrationOverlay {
            block_threshold: 0.96,
            watch_threshold: 0.80,
            dag_obfuscation_boost: 0.05,
        };
        let parsed = CalibrationOverlay::from_json_str(&cal.to_json()).unwrap();
        assert!((parsed.block_threshold - 0.96).abs() < 1e-5);
        assert!((parsed.watch_threshold - 0.80).abs() < 1e-5);
        assert!((parsed.dag_obfuscation_boost - 0.05).abs() < 1e-5);

        // Clean scalar leaf gate skips benign JSON scalars without skipping Base64Flat
        assert!(pipeline::is_clean_scalar_leaf("cust_4821", "customerId"));
        assert!(pipeline::is_clean_scalar_leaf("2026-12-31T10:00:00Z", "createdAt"));
        assert!(!pipeline::is_clean_scalar_leaf("PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg", "note"));
    }
}
