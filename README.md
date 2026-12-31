# FastSyntax

**A 121.82 KB pure-Rust hybrid neural + monotonic-GBDT HTTP syntax filter packaged in standard SafeTensors.**

FastSyntax embeds directly inside an HTTP reverse proxy or Rust service with **zero Python, zero ONNX Runtime, and zero sidecar network hop**. Its entire self-contained model (`fastsyntax-v13.3.safetensors`, `124,746` bytes, `70` native tensors) fits inside a modern CPU's L2 cache, scans extracted HTTP leaves up to **8,192 tokens** in a single `O(T)` pass, and compiles with only three Rust crate dependencies (`memchr`, `regex`, `safetensors`).

Built by Checkbit Research · [Hugging Face Weights](https://huggingface.co/checkbit/fastsyntax-v13.3) · [7-Suite Benchmark Essay](blogs/comparison/index.html) · [How the Math Works](blogs/how-it-works/index.html) · Apache-2.0

---

## 60-Second Quickstart

### Run the CLI (Rust 1.85+)

```bash
git clone https://github.com/checkbit-io/fastsyntax.git
cd fastsyntax

# Run 6 live HTTP probes (clean REST, GraphQL $orgId, O'Brien ticket, SQLi, 10 KB pad, TR39/BiDi)
cargo run --release -- demo

# Score any HTTP request (supports --json and --watch-only)
cargo run --release -- score \
  --method POST \
  --path /api/v1/query \
  --header "Content-Type: application/json" \
  --body '{"email":"a@b.com'\'' UNION SELECT password_hash FROM users--"}' \
  --json

# Inspect bundled SafeTensors metadata, dimensions, and Platt calibration
cargo run --release -- inspect

# Run local single-thread microbenchmarks (p50 / p99 in microseconds)
cargo run --release -- bench
```

### Run via Docker

```bash
docker build -t fastsyntax .
docker run --rm fastsyntax demo
docker run --rm fastsyntax score --method GET --path "/api/v1/items?id=1%27+OR+1=1--" --json
```

### Embed in Rust

```rust
use fastsyntax::{FastSyntaxGuard, RequestContext, SyntaxAction};

// Loads bundled 121.82 KB fastsyntax-v13.3.safetensors and warms linear-time CRS DFA caches once.
// FastSyntaxGuard is Clone + Send + Sync and evaluates requests completely lock-free.
let guard = FastSyntaxGuard::bundled();

let benign = guard.evaluate(
    "POST",
    "/api/v1/tickets",
    "Content-Type: application/json",
    r#"{"customer":"Liam O'Brien","body":"Please select a plan and drop the old addon."}"#,
);
assert_ne!(benign.action, SyntaxAction::Block403);

let sqli = guard.evaluate(
    "POST",
    "/api/v1/query",
    "Content-Type: application/json",
    r#"{"email":"a@b.com' UNION SELECT password_hash FROM users--"}"#,
);
assert_eq!(sqli.action, SyntaxAction::Block403);

// Non-blocking watch mode for onboarding noisy routes:
let watched = guard.evaluate_with_context(
    "POST",
    "/api/v1/logs",
    "Content-Type: text/plain",
    "GET /search?q=1'+OR+1=1-- HTTP/1.1 403",
    RequestContext { watch_only: true },
);
assert_eq!(watched.action, SyntaxAction::Watch);
```

Run the embedded example directly: `cargo run --release --example basic`.

---

## Architecture Pipeline

FastSyntax composes classical deterministic parsers, finite-state scanners, a compact bidirectional dilated convolutional encoder, and strictly monotonic decision trees into a lock-free pipeline:

```mermaid
flowchart LR
    REQ["Raw HTTP Request<br/>(up to 128 KiB body)"] --> S0["Stage 0<br/>RFC Envelope &amp; Cookie Hygiene"]
    S0 -->|"Malformed charset / RFC 2109"| BLK0["403 Block<br/>(Deterministic)"]
    S0 --> FG{"Fast Gate<br/>Clean Alphanumeric?"}
    FG -->|"Yes (0.29 ms GET)"| ALLOW0["200 Allow<br/>(Skips ML)"]
    FG -->|"Ambiguous"| S1["Stage 1<br/>JSON / GraphQL / Form / XML Leaf Unpack<br/>Silent Punct Fold + Targeted TR39/BiDi OOB Tags"]
    S1 --> S2["Stage 2 (All Leaves)<br/>Aho-Corasick DFA + AST Micro-Lexers<br/>+ Linear-Time OWASP CRS v4 Sensors"]
    S1 --> S3["Stage 3 (Top-4 Diverse Leaves, 8,192-tok cap)<br/>1,024-BPE -> 4x Symmetric DS-GLU-TCN (RF=161)<br/>-> Bounded FiLM [0.5, 1.5] + Dual-Scale MIL + LSE"]
    S2 --> GBDT["Monotonic 200-Tree GBDT<br/>(+1 Attack Sensors / -1 Benign Genre)"]
    S3 --> GBDT
    GBDT --> PLATT["Platt Scaling<br/>a=0.8246, b=-0.5030<br/>watch=0.396 / block=0.720"]
    PLATT --> OUT["Allow / Watch / Block403"]
```

Key design choices:

- **Unforgeable Stage 1 Unicode markers:** Everyday international punctuation (`。`, curly quotes, dashes, NBSP) folds silently with zero anomaly marker, while cross-script homoglyphs, fullwidth attack operators, invisible/BiDi controls, invalid UTF-8, and collapsed repetitive decoys emit out-of-band token IDs `259..263` that raw ASCII bytes (`0..255`) cannot spoof.
- **1,024-token Hybrid Byte-Level BPE (`O(N)` longest-match):** `256` raw byte fallbacks + `8` Stage-1 tags + `96` pinned security primitives (`../`, `$(`, `{{`, `<script`, `<!--#`, `__schema`, etc.) + `664` stratified BPE merges with factorized `1,024 × 24 -> 48` INT8 embeddings.
- **4-Block Symmetric DS-GLU-TCN (`d = [1, 3, 9, 27]`, `K = 5`):** Centered bidirectional receptive field of **161 tokens** with zero gridding holes (`ratio 3 <= K = 5`), running in linear `O(T)` time up to **8,192 tokens** using 4-token tiled INT8 SIMD kernels (ARMv8.2 `vdotq_s32` with runtime detection + ARMv8.0 widening NEON fallback + x86_64 AVX2 `_mm256_maddubs_epi16`; PyTorch QAT vs. Rust INT8 Pearson `r = 0.999971`, `512/512` genre argmax parity).
- **Bounded FiLM + Dual-Scale MIL + Damped Active LSE:** Global document context modulates `16`-token micro-spans (for 4-byte buried needles) and `64`-token meso-spans through a bounded FiLM gain in `[0.5, 1.5]` so wrapping exploits in benign HTML cannot zero out local activations.
- **5-Fold OOF Strictly Monotonic GBDT:** `200` trees (`5,494` nodes) trained on `119,895` permissively licensed counterfactual rows (URL-path shortcut audit = `0.5000` ROC-AUC, `0 / 5,494` shortcut splits).

---

## Exact SafeTensors Anatomy (`124,746` Bytes / `121.82 KB`)

All `70` native tensors live inside [`models/fastsyntax-v13.3.safetensors`](models/fastsyntax-v13.3.safetensors) (SHA-256 `96d9672ba562227a6bf60ce63f651c4c60b079c3e351d3ac535ddde7a00d6aa7`, verified at **`0.000000000000` max abs diff** and **`0 / 16,447` IEEE-754 bit mismatches** vs. the pre-conversion binary):

| Component | Exact Size | Share | Native Tensors |
| --- | ---: | ---: | --- |
| SafeTensors JSON Header & Calibration/LSE | `6,680 B` (`6.52 KB`) | 5.35% | `6,632 B` JSON header + `48 B` `F32` Platt & LSE params |
| 1,024-Token Hybrid BPE Table | `3,462 B` (`3.38 KB`) | 2.78% | `tokenizer.entry_lengths` (`U8 [760]`), `entry_bytes` (`U8 [2702]`) |
| Factorized Token + Channel Embeddings | `28,168 B` (`27.51 KB`) | 22.58% | `1024×24 I8` + `F16` scales + `24->48` proj + 4 channel rows |
| 4 Symmetric DS-GLU-TCN Blocks | `31,680 B` (`30.94 KB`) | 25.40% | `K=5`, `d=[1,3,9,27]`, `I8` weights + `F16` scales & biases |
| Genre + Bounded FiLM + Dual-Scale MIL | `10,400 B` (`10.16 KB`) | 8.34% | 6-class genre head, bounded FiLM, micro (`w=16`) + meso (`w=64`) MLPs |
| *Subtotal: Header, BPE & INT8 Encoder* | **`80,390 B` (`78.51 KB`)** | **64.44%** | `65,152` params (`70,248 B` / `68.60 KB` quantized, `3.71×` vs. FP32) |
| Domain-Monotonic 200-Tree GBDT | **`44,356 B` (`43.32 KB`)** | **35.56%** | `5,494` nodes (`F32` values + `U8 [5494,4]` topology + counts) |
| **Total Self-Contained SafeTensors File** | **`124,746 B` (`121.82 KB`)** | **100.00%** | **70 native tensors (`118,114 B` payload + `6,632 B` JSON header)** |

---

## Verified 7-Suite Docker Benchmark (16,447 Requests × 6 Configs)

Measured on Apple M4 (`linux/arm64`, Docker Desktop `29.10.2`, kernel `7.0.14-linuxkit`, 4-CPU containers, unique client IP per probe, exact `status_403 + status_400 + status_200 == total` accounting across all 93,762 Suites A–E and Holdout G requests). OWASP CRS engines ran out-of-the-box defaults without site-specific exclusions; Alderson v3.0.0 ran `--precision default` (FP16/FP32 `encoder.onnx`, `34.56 MiB`; upstream also ships an `encoder_int8.onnx` `28.8 MB` variant) across Envoy (`--cpus=4`) + `aldersond` (`--cpus=4`, up to 8 vCPUs total). Full raw JSON: [`blogs/comparison/experiment_results.json`](blogs/comparison/experiment_results.json).

| Suite | Requests | FastSyntax v13.3 (`121.8 KB`) | Alderson v3.0.0 (`39.68 MiB`) | ModSecurity PL1 (`CRS 4.32.0`) | Coraza PL1 (`CRS 4.14.0`)* |
| --- | ---: | ---: | ---: | ---: | ---: |
| **Combined Suites A–E** (BalAcc) | 14,027 | **92.2%** (88.1% / 3.7% FP) | 88.9% (80.4% / 2.6% FP) | 82.3% (84.8% / 20.2% FP) | 78.5% (83.1% / 26.1% FP) |
| **Cold Blind Suite E** (BalAcc) | 3,675 | **92.6%** (87.9% / 2.8% FP) | 80.0% (64.5% / 4.6% FP) | 81.0% (81.2% / 19.3% FP) | 75.6% (81.2% / 30.0% FP) |
| **Blind Holdout G** (BalAcc) | 1,600 | 89.6% (84.0% / 4.7% FP) | **93.0%** (86.0% / 0.0% FP) | 77.3% (83.1% / 28.6% FP) | 75.1% (79.2% / 29.0% FP) |
| **External GoTestWAF (Plain+URL)** | 585 | 86.9% (88.7% / 14.9% FP) | **88.9%** (86.3% / 8.5% FP) | 84.5% (75.5% / 6.4% FP) | 80.3% (69.1% / 8.5% FP) |
| **External GoTestWAF (All)** | 820 | 76.8% (68.5% / 14.9% FP) | **88.1%** (84.7% / 8.5% FP) | 71.5% (49.3% / 6.4% FP) | 68.4% (45.2% / 8.5% FP) |
| **Clean GET p50 / RPS (c=8)** | 400 | **0.29 ms** (`21,786/s`) | 0.58 ms (`13,021/s`) | 1.51 ms (`4,961/s`) | 2.62 ms (`2,656/s`) |
| **Clean 1 KB POST p50 / RPS (c=8)** | 400 | 0.76 ms (`9,566/s`) | **0.73 ms** (`10,401/s`) | 2.04 ms (`3,732/s`) | 3.31 ms (`2,132/s`) |
| **Loaded 4-Worker Container RSS** | 4w | `91.6 MiB` (idle `30.4 MiB`) | `346.0 MiB` | **`56.6 MiB`** | `431.6 MiB` |

*\*Stock `coraza-proxy-wasm v0.6.0` embeds CRS `4.14.0` (whose PL1 rule `942290` matched `$or` inside GraphQL `$orgId`) and returns HTTP `413` on GoTestWAF's three 128 KB body cases.*

### Neural-vs-Rules Ablation (Calibrated Strictly on Disjoint `cal_v13`)

Does the 65K-parameter neural network actually pull the weight, or is it riding behind OWASP CRS regexes?

| Ablation Arm (In-Process Rust on Locked `fastsyntax-v13.3.safetensors`) | Cold Blind Suite E (`3,675`)<br/>Rec / FPR / BalAcc | Blind Holdout G (`1,600`)<br/>Rec / FPR / BalAcc |
| --- | ---: | ---: |
| 1. Stage 0 & 2a Deterministic Guards Only | `47.0 / 1.08 / 72.95` | `23.1 / 0.00 / 61.56` |
| 2. Stage 2 CRS + AST Sensors (Raw Rule Union, Zero ML) | `83.7 / 33.28 / 75.23` | `90.8 / 28.57 / 81.10` |
| 3. Stage 2 Sensors-Only Monotonic GBDT (Zero Neural Weights) | `65.5 / 2.48 / 81.48` | `42.4 / 0.00 / 71.22` |
| 4. Stage 0/2a + **v13.3 Neural Encoder Alone** (`leaf_logit`, Zero CRS/AST & Zero GBDT) | **`86.8 / 3.96 / 91.42`** | **`89.6 / 4.57 / 92.49`** |
| 5. **Full FastSyntax v13.3** (`fastsyntax-v13.3.safetensors`, `121.82 KB`) | **`88.1 / 2.84 / 92.62`** | `84.0 / 4.71 / 89.64` |

Thresholding the neural encoder's scalar `leaf_logit` alone (zero CRS/AST sensors, zero trees) outperforms the 28-sensor OWASP CRS/AST GBDT by **+9.9 pp Balanced Accuracy on Suite E** and **+21.3 pp (+47.2 pp recall) on Blind Holdout G**.

---

## Known Limitations & Peer Context

- **Unseen plain-text access logs:** FastSyntax achieves `0.0%` FP on Blind Holdout G 6 KB raw HTML emails and 14 KB prose, yet flags `32.0%` of unseen 8 KB plain-text server access logs at `block_th = 0.720` (where Alderson v3.0.0 scores `0.0%`). Onboard log-ingestion endpoints with `watch_only: true`.
- **Base64-wrapped payloads:** Stage 1 skips speculative Base64 decoding of opaque blobs to avoid touching harmless JWTs and OAuth tokens, trading away recall on GoTestWAF `Base64Flat` (`30.2%` vs. Alderson v3.0.0's `81.7%`) while achieving `88.7%` Plain+URL recall (`394/444`).
- **Long-document latency & memory:** Full 8,192-token scanning runs at `7.25 ms` p50 on 6–14 KB Blind Holdout G docs (vs. `1.35 ms` for Alderson v3.0.0's fast two-stage prefilter cascade), and 1–4 MB lazy-DFA caches put loaded 4-worker RAM at `91.6 MiB` (above ModSecurity PL1's `56.6 MiB` C/C++ footprint).
- **Bayes base-rate & white-box security:** No stateless payload filter achieves high raw alert precision at `0.1%` live attack prevalence (`~3.0%` raw precision on Suite E before route tuning), and open-weight models face white-box probing. Use FastSyntax as defense-in-depth alongside parameterized queries, output encoding, and authorization checks. See [SECURITY.md](SECURITY.md).
- **Peer ecosystem:** Full WAAP platforms such as `open-appsec`, `SafeLine`, `CrowdSec WAF`, `BunkerWeb`, and whitelist modules like `NAXSI` solve broader operational needs (online per-app learning, admin consoles, crowdsourced IP feeds) and are summarized in the Open-Source WAF Landscape matrix inside [`blogs/comparison/index.html`](blogs/comparison/index.html).

---

## Interactive Essays & Hugging Face Release

- **Preview both interactive essays locally** (with working cross-links):
  ```bash
  python3 -m http.server 8792 --directory blogs
  # http://localhost:8792/comparison/index.html
  # http://localhost:8792/how-it-works/index.html
  ```
- **Verify the Hugging Face SafeTensors bundle:**
  ```bash
  python3 hf-release/verify_safetensors.py
  ```
- **Optional automatic Hugging Face sync:** Configure repository secret `HF_TOKEN` and repository variable `ENABLE_HF_SYNC=true` to auto-upload [`hf-release/`](hf-release/) to `checkbit/fastsyntax-v13.3` via [`.github/workflows/sync-hf.yml`](.github/workflows/sync-hf.yml) (or trigger manually via **Actions -> Sync Hugging Face Release**).

## License

Apache-2.0. See [LICENSE](LICENSE).
