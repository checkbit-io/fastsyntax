# Checkbit FastSyntax — Interactive Research Blogs & Model Release Package

Private repository holding the FastSyntax v12 interactive D3 essays and the staged Apache-2.0 Hugging Face model release artifacts.

## Contents

- `blogs/comparison/` — Interactive 5-suite benchmark essay (*"Can a tiny neural network replace a web application firewall?"*) comparing FastSyntax v12 (`111.6 KB`) against ModSecurity v3, Coraza v0.6.0, and Alderson v1 across 14,027 live requests. Run `node blogs/comparison/verify.mjs` to verify.
- `blogs/how-it-works/` — Interactive explorable math essay (*"Inside a 112 KB neural firewall: the math behind FastSyntax"*) covering Shannon entropy & peak-syntax windowing, 384-token greedy subwords, dilated causal GLU-TCNs, dual pooling, per-channel INT8 quantization, monotonic OOF GBDTs, Platt calibration, Bayes alert precision, and engineering tradeoffs. Run `node blogs/how-it-works/verify.mjs` to verify.
- `hf-release/` — Staged Hugging Face release package (`fastsyntax-v12.cbsx`, `model.safetensors`, `model.onnx`, `subwords.json`, `config.json`, `README.md`, Gradio `demo/app.py`, and export scripts).
