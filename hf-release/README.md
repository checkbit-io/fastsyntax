---
license: apache-2.0
language:
  - en
  - multilingual
tags:
  - waf
  - security
  - web-application-firewall
  - sqli
  - xss
  - rust
  - tcn
  - gbdt
  - int8
  - onnx
  - safetensors
library_name: generic
---

# Checkbit FastSyntax v12 (`CBSX v6` — 111.58 KB)

**Checkbit FastSyntax v12** is a compact, pure-Rust hybrid Web Application Firewall (WAF) syntax guard that pairs a **51,949-parameter decoupled INT8 per-leaf Dilated Causal GLU-TCN (`58.53 KB`)** with an all-leaf linear-time sensor bank and a **260-tree monotonic exact-FP32 Platt-calibrated GBDT referee (`53.05 KB`)** — fitting the entire model and subword vocabulary into **`114,254 bytes` (`111.58 KB`)** with zero external ML runtime dependencies.

It is designed as an inline syntax defense for [`checkbit-proxy`](https://github.com/checkbit-io/checkbit) (and standalone Rust / ONNX integration), with sub-millisecond clean API latency (`0.26–0.33 ms` p50), `56.2 MiB` loaded 4-worker RAM, and calibrated probabilities (`15-bin ECE = 0.033` across unseen benchmark corpora).

---

## Architecture (`CBSX v6`, `114,254 B`)

1. **Stage 0 & 0b — RFC Envelope & Unconditional Wire Invariants:** Blocks WAFFLED `Content-Type`/charset differentials, RFC 2109 legacy cookies, CRLF header injection, Shellshock, Log4Shell, and raw NUL bytes in text bodies (bypassing compressed `gzip`/`br`/`deflate`/`zstd`, `message/ohttp`, and protobuf binary payloads).
2. **0.4 µs SIMD Pre-Gate:** Skips clean REST and GraphQL traffic with no active exploit syntax (`0.26–0.33 ms` end-to-end proxy p50).
3. **Stage 1 & 2a — Structured Leaf De-Enveloping & Unconditional Gadget DFA:** Recursively unpacks URL paths, query strings, form bodies, cookies, headers, JSON (`<= 512` leaves, `4,096 B` value window), and multipart parts (`<= 128` parts), then scans unconditional exploit gadgets, NoSQL operator keys, and OWASP sensitive dotfiles.
4. **All-Leaf Linear-Time Sensor Bank (Zero Top-K Blindness):** Aggregates 16 AST `LexerSignals`, **5 bounded-memory OWASP CRS v4 PL1–PL2 `RegexSet`s (`141` rules, PL3 dropped, eager startup `warmup()`, zero silent fail-open)**, libinjection-style SQLi/XSS lexical fingerprints, and CRS content DFAs across **every** extracted leaf.
5. **Stage 3A — Decoupled Orthogonal INT8 GLU-TCN (`51,949` params, `58.53 KB`):**
   - `384`-token vocabulary (`128` ASCII/special + `256` learned security/prose subwords), `4×48` channel embeddings (`path`, `header/cookie`, `json_key`, `param_value` — zero dead rows), `3` dilated causal GLU blocks (`k = 5`, `d = [1, 3, 9]`, `dim = 48`), attention + max pooling.
   - `FC1` fuses `attn_pool[48] || max_pool[48] || 8 geo/morph scalars = 104` (**zero CRS/FP inputs in `FC1`**; `geo[7]` retains 6 AST exclusion guards). Outputs 12 logits per leaf (`1` attack, `4` benign morphologies, `7` attack families).
   - Scores up to `K = 4` diverse deduplicated leaves (Top-3 priority + 1 reserved non-CRS anomaly slot). Leaves `<= 384 B` keep the zero-allocation peak-trigger `128 B → 512 B` fast path; leaves `> 384 B` run `O(N)` digit-normalized repetition collapse + single-pass `O(T)` 1D GLU-TCN local pooling (`96`-token stride-`48` windows + `32`-token AST-gated fine sub-pool + active-window Bonferroni damping `-0.55 * ln(M_eff)`) bounded by a shared `2,048`-token per-request rollover cap (`1,536` head + `512` tail horizon).
   - Per-output-channel INT8 quantization (`max_abs_diff = 0.000023` Rust↔PyTorch QAT parity; ONNX Runtime parity `< 1e-4`).
6. **Stage 3B — Pure Monotonic Exact-FP32 GBDT Referee (`260` trees, `6,724` nodes, `53.05 KB`) + Platt Calibration:**
   - Trained via **true 5-fold cluster-grouped Out-Of-Fold (OOF) stacking** strictly on `reaches_ml == 1` requests (`111,091` requests), with identical `4 FP32 + 3 QAT` schedules across all 5 fold encoders and the full encoder.
   - Enforces domain **monotonicity constraints (`monotonic_cst`)** (`+1` attack/family logits and all 28 AST/CRS/FP/DFA sensors; `-1` benign morphology heads) and masks raw shape/length/entropy/leaf-count shortcut columns so benign single-field requests cannot be inverted into false alarms.
   - **Zero post-GBDT overrides:** single smooth Platt-calibrated posterior `p = sigmoid(0.8982 * logit + 1.0150)` fitted strictly on a separate 60-website calibration split (`cal_v12`, `26,450` requests), with Neyman-Pearson threshold `block_th = 0.550` (`watch_th = 0.303`).

---

## Multi-Suite Live 4-CPU Docker Benchmarks (`14,027` Total Requests)

All 8 engines were benchmarked live over HTTP inside pinned 4-CPU (`--cpus=4`, 4 workers) Docker containers. Checkbit ran with `--stateless-syntax` for strictly stateless single-request parity against ModSecurity, Coraza, and Alderson.

### 1. Summary Across All 5 Suites

| Engine (Pinned 4-CPU Docker, 4w) | Suites A+B+C (`4,992`)<br/>Rec / FPR / **BalAcc** | Cross-Dataset Blind Suite D (`5,360`)<br/>Rec / FPR / **BalAcc** | One-Shot Cold Blind Suite E (`3,675`)<br/>Rec / FPR / **BalAcc** | Clean GET p50 / p99 | Loaded 4w RAM |
|---|---:|---:|---:|---:|---:|
| **FastSyntax v12 (`111.6 KB`)** | `90.11%` / `6.92%` / **`91.60%`** | `90.25%` / `6.43%` / **`91.91%`** | `87.49%` / `3.24%` / **`92.12%`** | **`0.33 / 1.47 ms`** | **`56.2 MiB`** |
| FastSyntax v10 (`126.6 KB`) | `83.12%` / `9.18%` / `86.97%` | `91.02%` / `16.40%` / `87.31%` | `73.53%` / `23.20%` / `75.17%` | `0.36 / 1.44 ms` | `8.8 MiB` |
| ModSecurity v3 + CRS PL1 | `83.00%` / `12.84%` / `85.08%` | `89.19%` / `24.70%` / `82.25%` | `81.19%` / `19.28%` / `80.96%` | `1.33 / 3.75 ms` | `45.4 MiB` |
| Coraza v0.6.0 + CRS PL1 | `80.48%` / `16.10%` / `82.19%` | `87.80%` / `27.77%` / `80.01%` | `81.19%` / `30.04%` / `75.58%` | `2.34 / 9.75 ms` | `420.0 MiB` |
| FastSyntax v11 (superseded) | `95.41%` / `25.15%` / `85.13%` | `98.31%` / `47.93%` / `75.19%` | `93.11%` / `37.32%` / `77.89%` | `0.44 / 2.77 ms` | `183.0 MiB` |
| ModSecurity v3 + CRS PL2 | `91.17%` / `36.79%` / `77.19%` | `96.44%` / `58.73%` / `68.85%` | `90.30%` / `59.96%` / `65.17%` | `2.08 / 3.26 ms` | `45.4 MiB` |
| Coraza v0.6.0 + CRS PL2 | `88.99%` / `38.72%` / `75.14%` | `96.19%` / `61.90%` / `67.14%` | `89.87%` / `63.88%` / `63.00%` | `4.81 / 8.93 ms` | `420.0 MiB` |
| Alderson v1 (Stock 4 KB) | `31.79%` / `0.53%` / `65.63%` | `40.68%` / `0.00%` / `70.34%` | `31.32%` / `0.40%` / `65.46%` | `14.77 / 31.75 ms` | `397.0 MiB` |

- **HTTP `403` WAF vs HTTP `400` Parser Breakdown:** On Suite E, v12's `3.24%` total benign rejection rate is **`2.84%` WAF `403`s** (`71/2,500`, matching offline Rust `2.56%` to `0.28 pp`) + `0.40%` (`10`) `hyper` RFC `400` rejections on malformed real-world headers. On Suite D, `6.43%` is **`6.07%` WAF `403`s** (`182/3,000`, matching offline Rust `6.13%` to `0.06 pp`) + `0.37%` (`11`) `hyper` `400`s.
- **Cross-Dataset Benign FPR on Suite D (`3,000` unseen requests):** `httpparams_normal = 0.0%`, `csic2010_normal = 0.8%`, `wcp_live_chrome_50sites = 4.0%`, `ecml2007_valid = 25.8%` (lowest of all blocking WAFs: v10 `40.0%`, ModSec PL1 `92.6%`).
- **Exact Two-Sided McNemar Paired Tests:** v12 significantly outperforms every baseline on overall accuracy across both Suite D (`p < 1e-26`) and Suite E (`p < 1e-74`), winning **both** Attacks (`p = 6.26e-08`) and Benign (`p = 1.01e-73`) against ModSecurity PL1 on Suite E.

### 2. Exact 5-Way Component Ablation (Proving Orthogonal Neural Lift at Matched FPR)

All variants share identical Stage 0/2a deterministic gates (`det`); `M3c` is an identically structured 260-tree monotonic GBDT trained on `train_v12` using **all 28 AST/CRS/FP/DFA sensors and zero neural logits**, Platt-calibrated on `cal_v12`.

| Component Variant | Suite D `reaches_ml` AUC | Suite D **Rec @ 2% / 5% FPR** | Suite E `reaches_ml` AUC | Suite E **Rec @ 2% / 5% FPR** |
|---|---:|---:|---:|---:|
| `M0`: Det Only (Stages 0 + 2a, 0 ML) | — | `36.5%` / `36.5%` | — | `47.0%` / `47.0%` |
| `M3a`: Det + CRS PL1 Only (`f[58]`, 0 ML) | — | `52.3%` / `70.5%` | — | `49.4%` / `66.3%` |
| `M3b`: Det + All AST/CRS/FP Rules (0 ML) | — | `69.7%` / `78.7%` | — | `56.9%` / `63.2%` |
| `M3c`: Det + Calibrated Sensors GBDT (0 Neural) | `0.9320` | `71.9%` / `86.7%` | `0.8157` | `72.5%` / `79.7%` |
| `M1`: Det + **58.5 KB Decoupled GLU-TCN Alone** | `0.9559` | `56.5%` / `86.0%` | `0.9221` | `82.7%` / `87.7%` |
| **`M2/M4`: Full FastSyntax v12 (Platt, 0 Override)** | **`0.9708`** | **`76.4%` / `90.2%`** | **`0.9545`** | **`86.1%` / `91.1%`** |

On Suite E (`reaches_ml == 1`), the **58.5 KB decoupled GLU-TCN alone** outperforms the full sensors-only GBDT by `+10.64 pp` ROC-AUC (`0.9221` vs `0.8157`) and `+10.2 pp` Recall @ 2% FPR, and full v12 fusion extends that lead to **`+13.88 pp` ROC-AUC (`0.9545`)** and **`+13.6 pp` Recall @ 2% FPR (`86.1%` vs `72.5%`)**.

---

## Training Corpus, Licensing & Provenance

- **License Compliance:** 100% permissive training sources (**Apache-2.0 / MIT + original synthetic**, **`0` CC-BY-SA Wikipedia/StackOverflow rows**).
- **Benign Majority (`> 70%` real external traffic in `train_v12`, `168,969` requests):** `50,846` live Chrome 129 requests across `390` website-disjoint Apache-2.0 sites (open-appsec WCP), `18,000` real MIT/Apache-2.0 Rust Book Markdown documentation paragraphs (`ch01–ch11`), and `32,432` diverse international parameter, short prose, OAuth/JWT, and GraphQL API requests.
- **Zero Test Overlap:** Strict normalized all-channel leaf audit verified `0` attack or benign overlap between `train_v12` / `val_v12` / `cal_v12` and all sealed suites A–E.
- **Suite E Benign Provenance Disclosure:** Suite E (`SHA-256 = fc0dedad86ec0f9d...`, frozen prior to training) combines independent FuzzDB & PayloadBox third-party attacks (`775`) and fresh gray-box stress tests (`400`) with website-disjoint Chrome captures (`79` unseen sites), chapter-disjoint Rust Book prose (`ch18–20 + appendix`, sharing the training HTTP wrapper schema), and vocab-disjoint intl/API requests (sharing 10 `sql_english_phrases` templates). For true cross-dataset benign generalization across independent captures, refer to **Suite D** (`CSIC 2010`, `HttpParams`, `ECML 2007`, `WCP`) and **Suite B** (`BlazeHTTP`).

---

## Calibration, Prior Shift & Known Limitations

1. **Prior-Aware Thresholding:** Platt parameters (`a = 0.8982`, `b = 1.0150`) were fitted on `cal_v12` (`reaches_ml == 1`, empirical attack prior `pi_cal ≈ 0.48`), yielding `15-bin ECE = 0.0328` (Suite E) and `0.0329` (Suite D). For production sites with much lower attack prevalence `pi_prod` (e.g., `0.001`), apply exact Bayes logit prior adjustment:
   ```
   logit_prod = 0.8982 * z + 1.0150 + ln((pi_prod * (1 - pi_cal)) / ((1 - pi_prod) * pi_cal))
   ```
   The bundled default `block_th = 0.550` targets balanced accuracy (`Prec @ 0.1% prev = 2.63%` on Suite E, `1.38%` on Suite D); for inline blocking on high-volume public web sites, start with `--syntax-watch-route` on CMS/prose endpoints or raise the threshold to `0.85–0.95`.
2. **Zero-Retrain Anti-Distraction Hardening & Remaining Tradeoffs:**
   - Upgrading long-leaf inference (`> 384 B`) to repetition collapse + single-pass local-pool TCN + `1–4 MB` lazy-DFA cache headroom (with `unicode(false)` ASCII-only `\b` keeping 16 KB mixed UTF-8 flat at `47 µs`, `+4.3 MiB`/active thread at 16 threads) raised `DecoyBench` from `77.2%` to **`97.3%`**, `Suite E` `stress_e_intraleaf_pad_2kb` from `61.0%` to **`85.0%`** (`Suite E BalAcc 92.59% → 93.50%`), achieved **`650/700 (92.86%)`** on untouched one-shot Holdout Suite F (`649/700 = 92.71%` after the `2,048`-token per-request rollover cap, `5.0%` FPR on 4 KB Markdown/JSON), sped up 4 KB non-repetitive regex scans **93.5×** (`7,855 µs → 47–84 µs`), and cut `16 KB` repetitive stress **51×** (`16.16 ms → 314 µs`) with **0 extra model bytes**.
   - Remaining frozen-weight tradeoffs (targeted for v13 retraining): Suites A–C stateless FPR ticks `7.1% → 7.9%`; raw 6 KB shell logs (`80%`) and raw 4 KB HTML-in-JSON (`100%`) require `--syntax-watch-route`; training-set URL path leakage (`/api/v2/articles` scoring `0.795` alone); uncollapsed single leaves `> 6 KB` retain a middle dead zone between the 4 KB head and 2 KB tail; and header/cookie smuggling (`67.0%`, vs ModSecurity PL1 `65.0%`), legacy `ecml2007_valid` (`25.8%`), and Suite A `docs_prose` (`24.0%`).

---

## Quickstart

### Rust (`checkbit-syntax` / `checkbit-proxy`)
```bash
checkbit proxy \
  --listen 0.0.0.0:8080 \
  --upstream 127.0.0.1:8081 \
  --syntax-guard \
  --syntax-model fastsyntax-v12.cbsx
```

### Python (`onnxruntime` Standalone Per-Leaf Encoder)
```python
import json, numpy as np, onnxruntime as ort

subwords = [s.encode("latin-1") for s in json.loads(open("subwords.json").read())]
sess = ort.InferenceSession("model.onnx", providers=["CPUExecutionProvider"])
# Inputs: tokens [B, 96] int64, length [B] int64, channel [B] int64 (0..3), geo_scalars [B, 8] float32
logits = sess.run(["logits"], {
    "tokens": np.zeros((1, 96), dtype=np.int64),
    "length": np.array([1], dtype=np.int64),
    "channel": np.array([3], dtype=np.int64),
    "geo_scalars": np.zeros((1, 8), dtype=np.float32),
})[0]
```

## Files Included
- `fastsyntax-v12.cbsx` (`114,254 B`) — Complete native Rust `CBSX v6` bundle (subword vocab + INT8 GLU-TCN + 260-tree monotonic GBDT + Platt parameters)
- `model.safetensors` — QAT-dequantized FP32 encoder weights (`51,949` params)
- `model.onnx` — Opset 17 ONNX graph of the decoupled per-leaf GLU-TCN (verified `< 1e-4` parity in `onnxruntime`)
- `subwords.json` — 256 learned security/prose byte subwords
- `config.json` — Full architecture, quantization, calibration, and attribution metadata
- `demo/app.py` — Pure-Python Gradio interactive leaf inspector
