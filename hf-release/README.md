---
license: apache-2.0
library_name: safetensors
tags:
  - cybersecurity
  - waf
  - security
  - web-application-firewall
  - rust
  - safetensors
  - int8
  - quantization
  - tcn
  - gbdt
  - tinyml
---

# FastSyntax v13.3 (`fastsyntax-v13.3.safetensors`)

**FastSyntax v13.3** is an open-weight, **121.82 KB (`124,746` bytes)** pure-Rust hybrid neural + monotonic-GBDT HTTP syntax classifier packaged natively in Hugging Face **SafeTensors** format (`70` standard tensors, zero pickle, zero external ML runtime).

Designed to sit directly inside an HTTP reverse proxy's CPU L2 cache, FastSyntax v13.3 scans extracted HTTP leaves up to **8,192 tokens** in a single `O(T)` pass using a 4-block Symmetric Depthwise-Separable INT8 GLU-TCN (`RF = 161` tokens), Bounded FiLM document-genre conditioning, Dual-Scale Multiple-Instance Learning (MIL) with Damped Active LogSumExp pooling, and a strictly domain-monotonic 200-tree GBDT calibrated with disjoint Platt scaling.

- **License:** Apache-2.0
- **Source & Rust crate:** [github.com/checkbit-io/fastsyntax](https://github.com/checkbit-io/fastsyntax)
- **Weights file:** `fastsyntax-v13.3.safetensors` (`124,746 B` = `121.82 KB`, strictly `< 150 KB`)
- **SHA-256:** `96d9672ba562227a6bf60ce63f651c4c60b079c3e351d3ac535ddde7a00d6aa7`
- **Bit-for-bit parity:** Verified **`0.000000000000` max abs diff** and **`0 / 16,447` IEEE-754 bit mismatches** against the promoted pre-conversion `v13.3` binary across all seven benchmark suites.

---

## Model Anatomy (124,746 Bytes / 121.82 KB)

Every tensor is stored natively in `fastsyntax-v13.3.safetensors` (inspectable directly via Hugging Face's Tensor Viewer or `safetensors.safe_open`):

| Component | Exact Size | Share | Native Tensors |
| --- | ---: | ---: | --- |
| **SafeTensors JSON Header & Metadata** | `6,632 B` (`6.48 KB`) | 5.32% | 8-byte length prefix + standard SafeTensors header (`70` tensors + `__metadata__`) |
| **Calibration & Damped Active LSE Params** | `48 B` (`0.05 KB`) | 0.04% | `calibration.params` (`F32 [4]`), `lse.micro` (`F32 [4]`), `lse.meso` (`F32 [4]`) |
| **1,024-Token Hybrid BPE Table** | `3,462 B` (`3.38 KB`) | 2.78% | `tokenizer.entry_lengths` (`U8 [760]`), `tokenizer.entry_bytes` (`U8 [2702]`) |
| **Factorized Token + Channel Embeddings** | `28,168 B` (`27.51 KB`) | 22.58% | `encoder.emb_tok` (`1024×24 I8` + `F16` scales), `encoder.emb_proj` (`48×24`), `encoder.emb_chan` (`4×48`) |
| **4 Symmetric DS-GLU-TCN Blocks** | `31,680 B` (`30.94 KB`) | 25.40% | `K = 5`, centered `d = [1, 3, 9, 27]` (`RF = 161` tokens, zero gridding holes), `I8` + `F16` scales/biases |
| **Genre + Bounded FiLM + Dual-Scale MIL** | `10,400 B` (`10.16 KB`) | 8.34% | 6-class genre head, bounded FiLM `[0.5, 1.5]`, `w=16` micro + `w=64` meso MIL MLPs |
| *Subtotal: Header, 1,024-BPE & INT8 Encoder* | **`80,390 B` (`78.51 KB`)** | **64.44%** | `65,152` encoder params (`3.71×` smaller than `254.50 KB` FP32) |
| **200-Tree Strictly Monotonic GBDT** | **`44,356 B` (`43.32 KB`)** | **35.56%** | `gbdt.base_score` (`F32 [1]`), `tree_node_counts` (`U16 [200]`), `node_values` (`F32 [5494]`), `node_topology` (`U8 [5494, 4]`) |
| **Total Self-Contained SafeTensors File** | **`124,746 B` (`121.82 KB`)** | **100.00%** | **70 native tensors (`118,114 B` tensor payload + `6,632 B` JSON header)** |

---

## Architecture Highlights

1. **Stage 1 Canonicalization & Unforgeable Out-of-Band Markers:** Folds everyday international punctuation (`。`, curly quotes, dashes, NBSP) silently with zero anomaly marker, while emitting out-of-band token IDs `259..263` (`[REP_COLLAPSED]`, `[TR39_FOLDED]`, `[INVIS_STRIPPED]`, `[BIDI_CTRL]`, `[BAD_UTF8]`) strictly for cross-script homoglyphs, fullwidth syntax operators, invisible/BiDi controls, invalid UTF-8, and collapsed repetitive decoys. Preserves alternating-case obfuscation via `case_transition_rate`.
2. **1,024-Token Hybrid Byte-Level BPE (`O(N)` Longest-Match):** `0..255` raw byte fallbacks, `256..263` Stage 1 tags, `264..359` pinned security primitives (`../`, `$(`, `{{`, `<script`, `<!--#`, `__schema`, etc.), and `360..1023` stratified BPE merges. Factorized `1,024 × 24 → 48` embeddings expand once at startup for `O(1)` lookup.
3. **Symmetric Depthwise-Separable 1D GLU-TCN (`d = [1, 3, 9, 27]`):** Centered `K = 5` taps across 4 blocks yield a **161-token bidirectional receptive field** with zero gridding holes (`ratio 3 <= K = 5`), running in linear `O(T)` time up to **8,192 tokens** via 4-token tiled INT8 SIMD kernels (ARMv8.2 `vdotq_s32` + ARMv8.0 widening NEON fallback + x86_64 AVX2 `_mm256_maddubs_epi16`). PyTorch QAT vs. Rust INT8 SIMD parity: Pearson `r = 0.999971`, `512/512` genre argmax agreement.
4. **Bounded FiLM + Dual-Scale MIL + Damped Active LogSumExp:** Global document context `g` modulates `16`-token micro-spans and `64`-token meso-spans through a bounded FiLM gate (`gain ∈ [0.5, 1.5]`, preventing attackers from zeroing out exploits by wrapping them in benign HTML), aggregated via Damped Active LSE (`τ = 0.35`, `β = 0.70`, `c = 0.25`, `s = 1.00`).
5. **Counterfactual 5-Fold OOF Strictly Monotonic GBDT + Platt Calibration:** Trained on `119,895` permissively licensed (Apache-2.0 / MIT / BSD-3-Clause / CC0 + original synthetic) counterfactual rows with URL-path shortcut audit at exactly `0.5000` ROC-AUC, `0 / 5,494` splits on masked shortcut columns, and disjoint Platt calibration (`a = 0.8246`, `b = -0.5030`, `watch_th = 0.396`, `block_th = 0.720`).

---

## Verified 7-Suite Benchmark Summary (Pinned 4-CPU Docker, 16,447 Requests / Engine)

All Suites A–E and Blind Holdout G runs enforced `status_403 + status_400 + status_200 == total` (`0` missing/404/202/err across 93,762 requests) with unique client IPs per probe on Apple M4 (`linux/arm64`, Docker Desktop 29.10.2). OWASP CRS engines ran out-of-the-box defaults (no site-specific exclusions); Alderson v3.0.0 ran `--precision default` (FP16/FP32 `encoder.onnx`, 34.56 MiB; upstream also ships an `encoder_int8.onnx` 28.8 MB variant) across two 4-CPU containers (Envoy + `aldersond`, up to 8 vCPUs):

| Suite | Requests | FastSyntax v13.3 (121.8 KB) | Alderson v3.0.0 (39.68 MiB) | ModSecurity PL1 (CRS 4.32.0) | Coraza PL1 (CRS 4.14.0) |
| --- | ---: | ---: | ---: | ---: | ---: |
| **Combined Suites A–E** (Bal. Acc) | 14,027 | **92.2%** (88.1% / 3.7% FP) | 88.9% (80.4% / 2.6% FP) | 82.3% (84.8% / 20.2% FP) | 78.5% (83.1% / 26.1% FP) |
| **Cold Blind Suite E** (Bal. Acc) | 3,675 | **92.6%** (87.9% / 2.8% FP) | 80.0% (64.5% / 4.6% FP) | 81.0% (81.2% / 19.3% FP) | 75.6% (81.2% / 30.0% FP) |
| **Blind Holdout G** (Bal. Acc) | 1,600 | 89.6% (84.0% / 4.7% FP) | **93.0%** (86.0% / 0.0% FP) | 77.3% (83.1% / 28.6% FP) | 75.1% (79.2% / 29.0% FP) |
| **External GoTestWAF (Plain+URL)** | 585 | 86.9% (88.7% / 14.9% FP) | **88.9%** (86.3% / 8.5% FP) | 84.5% (75.5% / 6.4% FP) | 80.3% (69.1% / 8.5% FP) |
| **External GoTestWAF (All incl. Base64Flat)** | 820 | 76.8% (68.5% / 14.9% FP) | **88.1%** (84.7% / 8.5% FP) | 71.5% (49.3% / 6.4% FP) | 68.4% (45.2% / 8.5% FP) |
| **Clean GET p50 / Throughput (c=8)** | 400 | **0.29 ms** (`21,786 req/s`) | 0.58 ms (`13,021 req/s`) | 1.51 ms (`4,961 req/s`) | 2.62 ms (`2,656 req/s`) |
| **Clean 1 KB POST p50 / Throughput (c=8)** | 400 | 0.76 ms (`9,566 req/s`) | **0.73 ms** (`10,401 req/s`) | 2.04 ms (`3,732 req/s`) | 3.31 ms (`2,132 req/s`) |
| **Loaded 4-Worker Container RSS** | 4w | `91.6 MiB` (idle `30.4 MiB`) | `346.0 MiB` | **`56.6 MiB`** | `431.6 MiB` |

---

## Known Limitations & Measured Seams

* **Unseen plain-text access logs:** FastSyntax v13.3 achieves `0.0%` FP on Blind Holdout G 6 KB HTML emails and 14 KB prose, yet flags `32.0%` of unseen 8 KB plain-text access logs (`ben_access_log_8kb`) at `block_th = 0.720`. Log-ingestion endpoints should run in watch mode (`--syntax-watch-route`) or use a higher per-route threshold.
* **Speculative Base64 decoding:** Skipping speculative Base64 decoding avoids inspecting harmless JWTs and OAuth tokens, trading away recall on GoTestWAF `Base64Flat` (`30.2%` vs. Alderson v3.0.0's `81.7%`) while reaching `88.7%` on Plain+URL (`394/444`, including `100%` on OWASP SQLi/NoSQLi, SSTI/SSI, and Path Traversal).
* **Long-document latency vs. two-stage prefilter cascades:** Scanning full 6–14 KB documents end-to-end runs at `7.25 ms` p50 on Blind Holdout G versus `1.35 ms` for Alderson v3.0.0's fast two-stage prefilter cascade.
* **Open-weight white-box security:** Because `fastsyntax-v13.3.safetensors` is published openly under Apache-2.0, strict `+1` monotonicity, bounded FiLM gain (`>= 0.5`), and deterministic Stage 0/2a + CRS sensors constrain adaptive probing, yet the model is intended strictly as defense-in-depth alongside parameterized queries, output encoding, and authorization checks.
* **Stateless scope & Bayes base rate:** No stateless payload filter alone achieves high raw alert precision at `0.1%` live attack prevalence (~3.0% raw precision on Suite E at `block_th = 0.720`), and stateless syntax models do not detect valid-syntax authorization abuse (IDOR/BOLA).

---

## Quick Start

### Inspect in Python (`safetensors`)

```python
from safetensors import safe_open

with safe_open("fastsyntax-v13.3.safetensors", framework="numpy") as f:
    print("Metadata:", f.metadata())
    print("Tensors:", len(f.keys()))
    cal = f.get_tensor("calibration.params")  # [block_th, watch_th, platt_a, platt_b]
    print("Calibration:", cal)
```

Or run the bundled inspection script:

```bash
python3 verify_safetensors.py
```

### Load in Rust (`checkbit-syntax`)

```rust
use checkbit_syntax::{FastSyntaxGuard, SessionContext};

// Load the bundled 121.82 KB SafeTensors model (or FastSyntaxGuard::from_file("fastsyntax-v13.3.safetensors"))
let guard = FastSyntaxGuard::bundled();
let eval = FastSyntaxGuard::evaluate_stateless(
    &guard.weights,
    "POST",
    "/api/v1/search",
    "Content-Type: application/json",
    r#"{"q":"' UNION SELECT 1,2,3--"}"#,
    SessionContext::default(),
);
println!("{:?} (score={:.4})", eval.verdict.action, eval.verdict.calibrated_score);
```

---

## Citation

If you use FastSyntax v13.3 weights or benchmarks in your work, please cite Checkbit Research (2026) and the foundational papers listed in the companion technical walkthrough.
