# FastSyntax v13.3

Open-weight **121.82 KB (`124,746` bytes)** pure-Rust hybrid neural + monotonic-GBDT HTTP syntax filter packaged natively in standard Hugging Face **SafeTensors** format (`70` tensors, Apache-2.0, zero external ML runtime).

## Contents

- [`hf-release/`](hf-release/): Turnkey Apache-2.0 Hugging Face release bundle containing:
  - `fastsyntax-v13.3.safetensors` (`124,746 B` / `121.82 KB`, SHA-256 `96d9672ba562227a6bf60ce63f651c4c60b079c3e351d3ac535ddde7a00d6aa7`, `70` native tensors)
  - `README.md` (Hugging Face Model Card), `config.json`, `tokenizer_vocab.json`, `verify_safetensors.py`, and `LICENSE` (Apache-2.0)
- [`blogs/comparison/`](blogs/comparison/index.html): Interactive D3 benchmark essay (*"Can a tiny neural network replace a web application firewall?"*) comparing **FastSyntax v13.3** (`121.82 KB` SafeTensors) head-to-head against **Alderson v3.0.0** (`39.68 MiB` ONNX + prefilter), **ModSecurity v3** (OWASP CRS `4.32.0` PL1/PL2), and **Coraza v0.6.0** (OWASP CRS `4.14.0` PL1/PL2) across **16,447 live HTTP requests** in seven suites (Suites A through E, Blind Holdout G, and external GoTestWAF) with exact zero-missing HTTP status accounting, a 5-way neural-vs-rules ablation, and an open-source WAF landscape matrix (`open-appsec`, `SafeLine`, `CrowdSec WAF`, `BunkerWeb`, `NAXSI`).
- [`blogs/how-it-works/`](blogs/how-it-works/index.html): Interactive applied-math essay (*"Inside a 122 KB neural firewall: the math behind FastSyntax"*) unpacking every byte of `fastsyntax-v13.3.safetensors` (`80,390 B` SafeTensors header, calibration/LSE, 1,024-token BPE, and INT8 Symmetric DS-GLU-TCN + bounded FiLM Dual-Scale MIL encoder + `44,356 B` 200-tree monotonic GBDT) with live browser simulators and measured tradeoffs.

## Key Numbers (Pinned 4-CPU Docker, Apple M4 `linux/arm64`)

- **Model footprint:** `124,746 B` (`121.82 KB`) in standard SafeTensors (`118,114 B` tensor payload + `6,632 B` JSON header), verified at **`0.000000000000` max abs diff** and **`0 / 16,447` bit mismatches** against the pre-conversion binary.
- **Combined Suites A–E (14,027 requests):** **92.2% Balanced Accuracy** (`88.1%` recall / `3.7%` FPR), vs. Alderson v3.0.0 (`88.9%`), untuned ModSecurity PL1 (`82.3%`), and untuned Coraza PL1 (`78.5%`).
- **Blind Holdout G (1,600 long-doc & Unicode requests):** `89.6%` Balanced Accuracy (`99.0%` on Unicode TR39/BiDi, `0.0%` FP on 6 KB HTML emails and 14 KB prose, `32.0%` FP on unseen 8 KB plain-text access logs) vs. Alderson v3.0.0's `93.0%` (`0.0%` FP).
- **Throughput & RAM (concurrency 8, 4 workers):** `0.29 ms` p50 (`21,786 req/s`) on clean GETs, `0.76 ms` (`9,566 req/s`) on clean 1 KB JSON POSTs, `91.6 MiB` loaded RSS (`30.4 MiB` idle).

## Quick Verification

```bash
python3 hf-release/verify_safetensors.py
```

Preview both essays locally with working cross-links:

```bash
python3 -m http.server 8792 --directory blogs
# Open http://localhost:8792/comparison/index.html
# Open http://localhost:8792/how-it-works/index.html
```

## License

Apache-2.0
