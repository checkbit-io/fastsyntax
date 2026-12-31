# FastSyntax v13.3 Technical Reference

Architecture, model layout, Docker benchmarks, and ablation results for `fastsyntax-v13.3.safetensors`. For quickstart commands and Rust usage, see the main [README](../README.md).

**Contents**
1. [Request Pipeline](#1-request-pipeline)
2. [Model Size & SafeTensors Layout](#2-model-size--safetensors-layout)
3. [Docker Benchmarks](#3-docker-benchmarks)
4. [Neural vs. Rules Ablation](#4-neural-vs-rules-ablation)
5. [Limitations & Ecosystem Context](#5-limitations--ecosystem-context)
6. [Hugging Face Verification & Sync](#6-hugging-face-verification--sync)

---

## 1. Request Pipeline

Every request moves left to right through a lock-free pure-Rust pipeline. Simple requests exit early at the Fast Gate without running ML.

```mermaid
flowchart LR
    REQ["HTTP Request<br/>(up to 128 KiB)"] --> S0["Stage 0<br/>Protocol Checks"]
    S0 -->|"Malformed"| BLK0["403 Block"]
    S0 --> FG{"Fast Gate<br/>Clean Text?"}
    FG -->|"Yes"| ALLOW0["200 Allow"]
    FG -->|"No"| S1["Stage 1<br/>Unpack &amp; Normalize"]
    S1 --> S2["Stage 2<br/>Rule &amp; AST Sensors"]
    S1 --> S3["Stage 3<br/>122 KB Neural Encoder"]
    S2 --> GBDT["200-Tree GBDT"]
    S3 --> GBDT
    GBDT --> CAL["Calibrated Score<br/>Allow / Watch / Block"]
```

### Stage-by-Stage Breakdown

| Stage | What It Does | Key Details |
| --- | --- | --- |
| **Stage 0: Protocol Checks** | Rejects malformed charsets and legacy RFC 2109 cookies before parsing. | Deterministic; runs before any ML or regexes. |
| **Fast Gate** | Skips downstream inspection on clean, alphanumeric paths and bodies. | Gives `0.29 ms` median GET latency in Docker. |
| **Stage 1: Unpack & Normalize** | Extracts leaf strings from JSON, GraphQL, XML, forms, query params, and headers. | Folds normal punctuation (`。`, curly quotes, dashes, NBSP) silently. Emits out-of-band token IDs (`259..263`) for cross-script homoglyphs, fullwidth operators, invisible/BiDi controls, invalid UTF-8, and collapsed repetitive decoys. |
| **Stage 2: Rule & AST Sensors** | Scans all leaves with Aho-Corasick DFAs, SQL/XSS/shell micro-lexers, and linear-time OWASP CRS v4 regex sets. | Feeds 28 structured sensor signals into the final decision trees. |
| **Stage 3: Neural Encoder** | Runs a 4-block bidirectional dilated CNN over the top 4 diverse leaves (up to `8,192` tokens total). | Uses a `1,024`-token hybrid byte-level BPE tokenizer (`256` raw bytes, `8` Stage-1 tags, `96` pinned attack primitives, `664` merges) and tiled INT8 SIMD kernels (ARMv8.2 `vdotq_s32`, ARMv8.0 NEON fallback, x86_64 AVX2). |
| **Decision Trees & Calibration** | Combines neural logits and Stage-2 sensors in a `200`-tree monotonic GBDT, then maps the output with Platt scaling. | Attack sensors can only raise risk (`+1`); benign document genres can only lower risk (`-1`). Default thresholds: `watch = 0.396`, `block = 0.720`. |

<details>
<summary>Neural Architecture Details (TCN, FiLM, MIL, and Training Hygiene)</summary>

- **Factorized embeddings:** `1,024 × 24` INT8 table projected to `48` channels (`28.2 KB` total including channel embeddings).
- **Bidirectional dilated backbone:** 4 depthwise-separable GLU-TCN blocks with kernel width `K = 5` and dilations `d = [1, 3, 9, 27]`. This gives a centered **161-token** receptive field with zero gridding gaps (`ratio 3 <= K`).
- **Dual-scale scoring with bounded context:** Global document context modulates `16`-token micro-windows (for 4-byte buried needles) and `64`-token meso-windows (for multi-clause SQLi/XSS) through a bounded FiLM gain in `[0.5, 1.5]`, preventing benign HTML wrappers from silencing local exploit spans.
- **Quantization parity:** PyTorch QAT vs. Rust INT8 SIMD reaches Pearson `r = 0.999971` and `512/512` genre argmax parity.
- **Training hygiene:** 5-fold out-of-fold GBDT trained on `119,895` permissively licensed counterfactual rows. URL-path shortcut audit scored `0.5000` ROC-AUC (`0 / 5,494` path-shortcut tree splits).

</details>

For interactive visual walkthroughs of every mathematical step, open [`blogs/how-it-works/index.html`](../blogs/how-it-works/index.html).

---

## 2. Model Size & SafeTensors Layout

The complete model lives in one self-contained file: [`models/fastsyntax-v13.3.safetensors`](../models/fastsyntax-v13.3.safetensors).

- **Total size:** `124,746` bytes (`121.82 KB`), `70` native tensors (`118,114 B` payload + `6,632 B` JSON header)
- **SHA-256:** `96d9672ba562227a6bf60ce63f651c4c60b079c3e351d3ac535ddde7a00d6aa7`
- **Conversion parity:** `0.000000000000` max absolute score diff and `0 / 16,447` IEEE-754 bit mismatches vs. the pre-conversion binary

| Component | Size | Share | Contents |
| --- | ---: | ---: | --- |
| **Header & Calibration** | `6,680 B` (`6.52 KB`) | 5.4% | SafeTensors JSON metadata (`6,632 B`) + Platt & pooling params (`48 B`) |
| **Tokenizer Table** | `3,462 B` (`3.38 KB`) | 2.8% | `760` pinned primitives & BPE merges (`entry_lengths` + `entry_bytes`) |
| **Embeddings** | `28,168 B` (`27.51 KB`) | 22.6% | `1,024 × 24` INT8 token table, projection to `48` dims, 4 channel rows |
| **4 TCN Blocks** | `31,680 B` (`30.94 KB`) | 25.4% | Depthwise + pointwise GLU weights (`INT8`) with `FP16` scales & biases |
| **Context & Scoring Heads** | `10,400 B` (`10.16 KB`) | 8.3% | 6-class genre head, bounded FiLM gate, micro (`16`) & meso (`64`) MLPs |
| **200-Tree GBDT** | `44,356 B` (`43.32 KB`) | 35.6% | `5,494` tree nodes (`F32` thresholds/values + compact `U8` topology) |
| **Total** | **`124,746 B` (`121.82 KB`)** | **100.0%** | **`65,152` neural params (`3.71×` smaller than FP32) + `200` trees** |

---

## 3. Docker Benchmarks

Full interactive charts live in [`blogs/comparison/index.html`](../blogs/comparison/index.html), and raw per-split counts live in [`blogs/comparison/experiment_results.json`](../blogs/comparison/experiment_results.json).

### Detection Accuracy (Balanced Accuracy, with Recall / FPR)

| Suite | Requests | FastSyntax v13.3 (`122 KB`) | Alderson v3.0.0 (`39.7 MB`) | ModSecurity PL1 (`CRS 4.32`) | Coraza PL1 (`CRS 4.14`)* |
| --- | ---: | ---: | ---: | ---: | ---: |
| **Combined Suites A–E** | 14,027 | **92.2%** (88.1 / 3.7) | 88.9% (80.4 / 2.6) | 82.3% (84.8 / 20.2) | 78.5% (83.1 / 26.1) |
| **Cold Blind Suite E** | 3,675 | **92.6%** (87.9 / 2.8) | 80.0% (64.5 / 4.6) | 81.0% (81.2 / 19.3) | 75.6% (81.2 / 30.0) |
| **Blind Holdout G** | 1,600 | 89.6% (84.0 / 4.7) | **93.0%** (86.0 / 0.0) | 77.3% (83.1 / 28.6) | 75.1% (79.2 / 29.0) |
| **GoTestWAF (Plain+URL)** | 585 | 86.9% (88.7 / 14.9) | **88.9%** (86.3 / 8.5) | 84.5% (75.5 / 6.4) | 80.3% (69.1 / 8.5) |
| **GoTestWAF (All)** | 820 | 76.8% (68.5 / 14.9) | **88.1%** (84.7 / 8.5) | 71.5% (49.3 / 6.4) | 68.4% (45.2 / 8.5) |

### Latency & Memory (8 Concurrent Clients)

| Metric | FastSyntax v13.3 | Alderson v3.0.0 | ModSecurity PL1 | Coraza PL1 |
| --- | ---: | ---: | ---: | ---: |
| **Clean GET p50 / RPS** | **0.29 ms** (`21,786/s`) | 0.58 ms (`13,021/s`) | 1.51 ms (`4,961/s`) | 2.62 ms (`2,656/s`) |
| **Clean 1 KB POST p50 / RPS** | 0.76 ms (`9,566/s`) | **0.73 ms** (`10,401/s`) | 2.04 ms (`3,732/s`) | 3.31 ms (`2,132/s`) |
| **Loaded 4-Worker RSS** | `91.6 MiB` (idle `30.4`) | `346.0 MiB` | **`56.6 MiB`** | `431.6 MiB` |

### Test Setup & Fairness Notes

- **Host & isolation:** Apple M4 (`linux/arm64`, Docker Desktop `29.10.2`, kernel `7.0.14-linuxkit`), 4-CPU containers, unique client IP per request so stateful scoring cannot carry over.
- **Zero-missing accounting:** Verified `status_403 + status_400 + status_200 == total` across all `93,762` Suite A–E and Holdout G requests.
- **Alderson v3.0.0 setup:** Ran `--precision default` (FP16/FP32 `encoder.onnx`, `34.56 MiB`; upstream also ships an `encoder_int8.onnx` `28.8 MB` build) across Envoy (`--cpus=4`) + `aldersond` (`--cpus=4`, up to 8 vCPUs total).
- **OWASP CRS defaults:** ModSecurity and Coraza ran stock defaults without custom per-site exclusions.
- *\*Coraza note:* Stock `coraza-proxy-wasm v0.6.0` bundles CRS `4.14.0` (where PL1 rule `942290` matched `$or` inside GraphQL `$orgId`) and returns HTTP `413` on GoTestWAF's three `128 KB` body cases.

---

## 4. Neural vs. Rules Ablation

Each configuration below was calibrated strictly on the disjoint `cal_v13` split and evaluated in-process on the locked `fastsyntax-v13.3.safetensors` bundle.

| Configuration | Cold Blind Suite E (`3,675`)<br/>Bal. Acc (Rec / FPR) | Blind Holdout G (`1,600`)<br/>Bal. Acc (Rec / FPR) |
| --- | ---: | ---: |
| 1. Deterministic guards only (Stage 0 + 2a) | 72.95% (`47.0 / 1.08`) | 61.56% (`23.1 / 0.00`) |
| 2. Raw OWASP CRS + AST rules (no ML) | 75.23% (`83.7 / 33.28`) | 81.10% (`90.8 / 28.57`) |
| 3. Rules + GBDT (no neural weights) | 81.48% (`65.5 / 2.48`) | 71.22% (`42.4 / 0.00`) |
| 4. **Neural network alone** (no CRS/AST or GBDT) | **91.42%** (`86.8 / 3.96`) | **92.49%** (`89.6 / 4.57`) |
| 5. **Full FastSyntax v13.3** | **92.62%** (`88.1 / 2.84`) | 89.64% (`84.0 / 4.71`) |

**Takeaway:** The 65K-parameter neural encoder alone outperforms the 28-sensor OWASP CRS/AST tree model by **+9.9 pp** Balanced Accuracy on Suite E and **+21.3 pp** (+47.2 pp recall) on Blind Holdout G.

---

## 5. Limitations & Ecosystem Context

- **Plain-text server logs:** FastSyntax scores `0.0%` FP on Blind Holdout G 6 KB HTML emails and 14 KB prose, but flags `32.0%` of unseen 8 KB plain-text access logs at `block_th = 0.720` (where Alderson v3.0.0 scores `0.0%`). Use `watch_only: true` on log-ingestion routes.
- **Base64-wrapped attacks:** Stage 1 skips speculative Base64 decoding of opaque blobs to avoid inspecting JWTs and OAuth tokens. This lowers recall on GoTestWAF `Base64Flat` (`30.2%` vs. Alderson v3.0.0's `81.7%`), while keeping Plain+URL recall at `88.7%` (`394/444`).
- **Long-document latency & memory:** Full 8,192-token scans take `7.25 ms` p50 on 6–14 KB Blind Holdout G docs (vs. `1.35 ms` for Alderson v3.0.0's prefilter cascade), and 1–4 MB lazy-DFA caches put loaded 4-worker RAM at `91.6 MiB` (above ModSecurity PL1's `56.6 MiB`).
- **Base-rate & open-weight risk:** At `0.1%` live attack prevalence, raw alert precision on Suite E is `~3.0%` before route tuning, and published weights allow white-box probing. Always pair payload filtering with parameterized queries, output encoding, and authorization checks. See [`SECURITY.md`](../SECURITY.md).
- **Broader WAF ecosystem:** Full WAAP platforms such as `open-appsec`, `SafeLine`, `CrowdSec WAF`, `BunkerWeb`, and whitelist modules like `NAXSI` focus on online per-app learning, admin UIs, or IP reputation feeds. See the landscape table inside [`blogs/comparison/index.html`](../blogs/comparison/index.html).

---

## 6. Hugging Face Verification & Sync

Verify the SafeTensors artifact locally:

```bash
python3 hf-release/verify_safetensors.py
```

To enable automatic GitHub-to-Hugging-Face uploads on pushes to [`hf-release/`](../hf-release/), add repository secret `HF_TOKEN` and repository variable `ENABLE_HF_SYNC=true`. The workflow lives in [`.github/workflows/sync-hf.yml`](../.github/workflows/sync-hf.yml) and can also be run manually from **Actions -> Sync Hugging Face Release**.
