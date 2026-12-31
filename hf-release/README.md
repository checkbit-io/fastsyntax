---
license: apache-2.0
library_name: safetensors
pipeline_tag: text-classification
tags:
  - cybersecurity
  - waf
  - web-application-firewall
  - security
  - rust
  - safetensors
  - int8
  - tinyml
---

# FastSyntax

**An ultra-compact HTTP attack classifier in pure Rust and SafeTensors.**

FastSyntax detects web attacks (SQL injection, XSS, command injection, path traversal, and Unicode evasion) directly inside a reverse proxy or Rust service with zero Python, zero ONNX Runtime, and zero sidecar hop.

- **Weights:** `fastsyntax-v13.3.safetensors` (`124,746` bytes / `121.82 KB`, `70` tensors)
- **SHA-256:** `96d9672ba562227a6bf60ce63f651c4c60b079c3e351d3ac535ddde7a00d6aa7`
- **Source & docs:** [github.com/checkbit-io/fastsyntax](https://github.com/checkbit-io/fastsyntax)
- **License:** Apache-2.0

---

## Quick Start

### Rust

```rust
use fastsyntax::{FastSyntaxGuard, SyntaxAction};

let guard = FastSyntaxGuard::bundled();

let verdict = guard.evaluate(
    "POST",
    "/api/v1/query",
    "Content-Type: application/json",
    r#"{"email":"a@b.com' UNION SELECT password_hash FROM users--"}"#,
);

assert_eq!(verdict.action, SyntaxAction::Block403);
```

### Python (Inspect Weights)

```python
from safetensors import safe_open

with safe_open("fastsyntax-v13.3.safetensors", framework="numpy") as f:
    print("Tensors:", len(f.keys()))
    print("Metadata:", f.metadata())
    print("Calibration:", f.get_tensor("calibration.params"))
```

Or run `python3 verify_safetensors.py` from this repo.

---

## Evaluation Summary

Tested in 4-CPU Docker containers across **16,447 requests per engine** (real web traffic, standard APIs, evasion tricks, buried payloads, and external GoTestWAF). Values are **Balanced Accuracy** (`Recall / FPR` in parentheses).

| Benchmark | Requests | FastSyntax v13.3 (`122 KB`) | Alderson v3.0.0 (`39.7 MB`) | ModSecurity PL1 (`CRS 4.32`) | Coraza PL1 (`CRS 4.14`) |
| --- | ---: | ---: | ---: | ---: | ---: |
| **Combined Suites A–E** | 14,027 | **92.2%** (88.1 / 3.7) | 88.9% (80.4 / 2.6) | 82.3% (84.8 / 20.2) | 78.5% (83.1 / 26.1) |
| **Cold Blind Suite E** | 3,675 | **92.6%** (87.9 / 2.8) | 80.0% (64.5 / 4.6) | 81.0% (81.2 / 19.3) | 75.6% (81.2 / 30.0) |
| **Blind Holdout G** | 1,600 | 89.6% (84.0 / 4.7) | **93.0%** (86.0 / 0.0) | 77.3% (83.1 / 28.6) | 75.1% (79.2 / 29.0) |
| **GoTestWAF (Plain+URL)** | 585 | 86.9% (88.7 / 14.9) | **88.9%** (86.3 / 8.5) | 84.5% (75.5 / 6.4) | 80.3% (69.1 / 8.5) |
| **GoTestWAF (All)** | 820 | 76.8% (68.5 / 14.9) | **88.1%** (84.7 / 8.5) | 71.5% (49.3 / 6.4) | 68.4% (45.2 / 8.5) |

| Performance (c=8) | FastSyntax v13.3 | Alderson v3.0.0 | ModSecurity PL1 | Coraza PL1 |
| --- | ---: | ---: | ---: | ---: |
| **Clean GET p50** | **0.29 ms** (`21,786/s`) | 0.58 ms (`13,021/s`) | 1.51 ms (`4,961/s`) | 2.62 ms (`2,656/s`) |
| **Clean 1 KB POST p50** | 0.76 ms (`9,566/s`) | **0.73 ms** (`10,401/s`) | 2.04 ms (`3,732/s`) | 3.31 ms (`2,132/s`) |
| **Loaded 4-Worker RSS** | `91.6 MiB` | `346.0 MiB` | **`56.6 MiB`** | `431.6 MiB` |

*Test notes: Apple M4 (`linux/arm64`), unique client IP per probe, zero dropped responses on Suites A–E and Holdout G. OWASP CRS ran stock defaults. Alderson v3.0.0 ran `--precision default` across Envoy + `aldersond` (`4 + 4` vCPUs).*

---

## Model Overview

Everything is packed into a single SafeTensors file (`124,746` bytes):

| Part | Size | Role |
| --- | ---: | --- |
| **Header & calibration** | `6.52 KB` | JSON metadata, Platt scaling, and pooling params |
| **Hybrid BPE tokenizer** | `3.38 KB` | `1,024` tokens (`256` bytes, `8` Unicode tags, `96` attack tokens, `664` merges) |
| **Embeddings** | `27.51 KB` | `1,024 × 24` INT8 table projected to `48` dims |
| **4-block neural encoder** | `30.94 KB` | Symmetric dilated GLU-TCN (`K = 5`, `d = [1, 3, 9, 27]`, `8,192`-token max horizon) |
| **Context & scoring heads** | `10.16 KB` | Genre classifier, bounded FiLM gate, dual-scale MIL heads |
| **200-tree GBDT** | `43.32 KB` | Monotonic decision trees (`+1` attack sensors, `-1` benign genre) |

- **Output thresholds:** `watch = 0.396`, `block = 0.720` (Platt `a = 0.8246`, `b = -0.5030`).
- **Conversion parity:** `0` bit mismatches across `16,447` benchmark requests vs. the pre-conversion binary.

---

## Limitations

- **Plain-text server logs:** Flags `32.0%` of unseen 8 KB plain-text access logs (`0.0%` on 6 KB HTML emails and 14 KB prose). Use `watch_only: true` on log-ingestion endpoints.
- **Base64-wrapped payloads:** Does not speculatively Base64-decode opaque blobs (avoids inspecting JWTs/tokens), lowering GoTestWAF `Base64Flat` recall (`30.2%` vs. `81.7%` for Alderson v3.0.0).
- **Long-doc latency:** Scans up to `8,192` tokens at `7.25 ms` p50 on 6–14 KB docs (vs. `1.35 ms` for Alderson v3.0.0's prefilter cascade).
- **Defense in depth:** Published weights allow white-box probing, and stateless filters cannot catch business-logic or auth bugs (IDOR/BOLA). Always pair with parameterized queries, output encoding, and server-side access controls.

---

## Citation

```bibtex
@misc{fastsyntax2026,
  title  = {FastSyntax: A Pure-Rust Hybrid HTTP Syntax Classifier},
  author = {Checkbit Research},
  year   = {2026},
  url    = {https://github.com/checkbit-io/fastsyntax}
}
```
