use fastsyntax::{FastSyntaxGuard, RequestContext, SyntaxAction};

fn main() {
    // Loads the bundled 121.82 KB fastsyntax-v13.3.safetensors model (70 native tensors)
    // and warms up the linear-time OWASP CRS lazy-DFA caches once at startup.
    let guard = FastSyntaxGuard::bundled();

    let samples = [
        (
            "Benign support ticket",
            "POST",
            "/api/v1/tickets",
            "Content-Type: application/json",
            r#"{"customer":"Liam O'Brien","body":"Please select a plan and drop the old addon."}"#,
        ),
        (
            "Benign GraphQL query",
            "POST",
            "/graphql",
            "Content-Type: application/json",
            r#"{"query":"query GetInvoices($orgId: ID!) { invoices(orgId: $orgId) { id } }"}"#,
        ),
        (
            "SQLi breakout",
            "POST",
            "/api/v1/query",
            "Content-Type: application/json",
            r#"{"email":"a@b.com' UNION SELECT password_hash FROM users--"}"#,
        ),
        (
            "Unicode TR39 + BiDi XSS",
            "POST",
            "/api/v1/search",
            "Content-Type: application/json",
            "{\"q\":\"\u{FF1C}script\u{FF1E}alert(1)\u{202E}\"}",
        ),
    ];

    for (label, method, path, headers, body) in samples {
        let verdict = guard.evaluate(method, path, headers, body);
        println!(
            "{:<26} -> {:<8} score={:.4} family={}",
            label,
            match verdict.action {
                SyntaxAction::Allow => "ALLOW",
                SyntaxAction::Watch => "WATCH",
                SyntaxAction::Block403 => "BLOCK",
            },
            verdict.calibrated_score,
            verdict.top_family
        );
    }

    // Non-blocking watch mode for onboarding noisy routes:
    let watched = guard.evaluate_with_context(
        "POST",
        "/api/v1/logs",
        "Content-Type: text/plain",
        "GET /search?q=1'+OR+1=1-- HTTP/1.1 403",
        RequestContext { watch_only: true },
    );
    println!("Watch-only route           -> {:?} (score={:.4})", watched.action, watched.calibrated_score);
}
