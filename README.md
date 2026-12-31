# FastSyntax

**A tiny, fast HTTP attack filter written in pure Rust.**

FastSyntax inspects incoming HTTP requests for web attacks like SQL injection, XSS, command injection, and path traversal. The entire model fits in a **122 KB** SafeTensors file, runs inside your Rust service with zero Python or sidecars, and adds under a millisecond to typical requests.

[Benchmark Essay](blogs/comparison/index.html) · [How It Works](blogs/how-it-works/index.html) · [Hugging Face Weights](https://huggingface.co/checkbit/fastsyntax-v13.3) · [Technical Reference](docs/TECHNICAL.md) · Apache-2.0

---

## Try It in 30 Seconds

### With Rust (1.85+)

```bash
git clone https://github.com/checkbit-io/fastsyntax.git
cd fastsyntax

# Run 6 sample requests (benign APIs and real attacks)
cargo run --release -- demo

# Score any HTTP request
cargo run --release -- score \
  --method POST \
  --path /api/v1/query \
  --header "Content-Type: application/json" \
  --body '{"email":"a@b.com'\'' UNION SELECT password_hash FROM users--"}' \
  --json
```

### With Docker

```bash
docker build -t fastsyntax .
docker run --rm fastsyntax demo
```

Other CLI commands: `fastsyntax inspect` (model info) and `fastsyntax bench` (local latency test).

---

## Use It in Rust

```rust
use fastsyntax::{FastSyntaxGuard, RequestContext, SyntaxAction};

let guard = FastSyntaxGuard::bundled();

let verdict = guard.evaluate(
    "POST",
    "/api/v1/query",
    "Content-Type: application/json",
    r#"{"email":"a@b.com' UNION SELECT password_hash FROM users--"}"#,
);

match verdict.action {
    SyntaxAction::Allow => { /* pass through */ }
    SyntaxAction::Watch => { /* log and monitor */ }
    SyntaxAction::Block403 => { /* reject request */ }
}
```

Use `RequestContext { watch_only: true }` with `evaluate_with_context(...)` to monitor a route without blocking traffic. See [examples/basic.rs](examples/basic.rs) for a complete runnable example.

---

## How It Works (Short Version)

1. **Fast path:** Clean, simple requests skip the neural network completely (`0.29 ms` median GET latency in Docker).
2. **Unpack & normalize:** Extracts fields from JSON, GraphQL, XML, forms, headers, and query strings. Normalizes punctuation and tags suspicious Unicode tricks.
3. **Score:** Runs fast pattern checks alongside a tiny 65K-parameter neural network and a 200-tree decision model, returning a calibrated `0.0`–`1.0` risk score (`Allow`, `Watch`, or `Block403`).

---

## Benchmark Summary

Tested in 4-CPU Docker containers across 16,447 requests (real browser traffic, standard APIs, evasion tricks, buried payloads, and external GoTestWAF). Full breakdown, ablation study, and raw JSON live in [Technical Reference](docs/TECHNICAL.md) and the [Benchmark Essay](blogs/comparison/index.html).

| Engine | Model Size | Combined Suites A–E (Bal. Acc) | Cold Blind Suite E | Blind Holdout G | GoTestWAF (Plain+URL) | Clean GET p50 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| **FastSyntax v13.3** | **122 KB** | **92.2%** | **92.6%** | 89.6% | 86.9% | **0.29 ms** |
| **Alderson v3.0.0** | 39.7 MB | 88.9% | 80.0% | **93.0%** | **88.9%** | 0.58 ms |
| **ModSecurity PL1** | Rulebook | 82.3% | 81.0% | 77.3% | 84.5% | 1.51 ms |
| **Coraza PL1** | Rulebook | 78.5% | 75.6% | 75.1% | 80.3% | 2.62 ms |

---

## Good to Know (Limitations)

- **Plain-text server logs:** FastSyntax handles raw HTML emails and long prose cleanly, but flags `32%` of unseen 8 KB plain-text access logs. Run log-ingestion routes in `watch_only` mode.
- **Base64-encoded attacks:** FastSyntax does not speculatively Base64-decode opaque fields (to avoid breaking JWTs and tokens), so Base64-only test suites score lower (`30.2%` on GoTestWAF `Base64Flat`).
- **Defense in depth:** Like any stateless payload filter, FastSyntax complements (and never replaces) parameterized queries, output encoding, and authorization checks. See [SECURITY.md](SECURITY.md).

---

## Learn More

- [Technical Reference](docs/TECHNICAL.md): architecture diagram, exact SafeTensors byte map, neural-vs-rules ablation, full 7-suite Docker protocol, and Hugging Face sync setup.
- [Interactive Essays](blogs/): preview locally with `python3 -m http.server 8792 --directory blogs`.
- [Hugging Face Model Card](hf-release/README.md): standalone weights and verification script (`python3 hf-release/verify_safetensors.py`).

## License

Apache-2.0. See [LICENSE](LICENSE).
