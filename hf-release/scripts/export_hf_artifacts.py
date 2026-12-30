#!/usr/bin/env python3
"""
Export Checkbit FastSyntax v12 (`CBSX v6`, 111.58 KB) into Hugging Face interoperable artifacts:
  - `fastsyntax-v12.cbsx` (114,254 B native Rust decoupled INT8 GLU-TCN + Monotonic Platt GBDT)
  - `model.safetensors` (dequantized QAT-exact FP32 encoder tensors, 51,949 params)
  - `model.onnx` (ONNX Opset 17 Per-Leaf GLU-TCN graph, verified in `onnxruntime`)
  - `subwords.json` (256 learned security/prose byte subwords for pure-Python / ONNX inference)
  - `config.json` (exact architecture, quantization, Platt calibration, and license metadata)
"""
import json
import pathlib
import shutil
import struct
import sys

import numpy as np
import onnx
import onnxruntime as ort
import torch
import torch.nn as nn
import torch.nn.functional as F
from safetensors.torch import save_file

TRAIN_DIR = pathlib.Path("/Users/abg/.gemini/antigravity-cli/scratch/fastsyntax-v12-train")
CHECKBIT_CBSX = pathlib.Path("/Users/abg/.gemini/antigravity-cli/scratch/checkbit/crates/checkbit-syntax/models/checkbit-syntax-v12.cbsx")
HF_DIR = pathlib.Path("/Users/abg/.gemini/antigravity-cli/scratch/fastsyntax-hf-release")

sys.path.insert(0, str(TRAIN_DIR))
from train_v12_encoder import (
    V12LeafEncoderPy,
    FastTokenizerPy,
    fake_quant_per_channel,
    V12_VOCAB_SIZE,
    V12_NUM_SUBWORDS,
    V12_MAX_SEQ_LEN,
    V12_NUM_CHANNELS,
    V12_LEAF_GEO_SCALARS,
    V12_DIM,
    V12_KERNEL,
    V12_BLOCKS,
    V12_DILATIONS,
    V12_FUSION_DIM,
    V12_HEAD_HIDDEN,
    V12_NUM_LOGITS,
)


class V12LeafEncoderOnnx(nn.Module):
    """ONNX-clean static-op wrapper matching V12LeafEncoderPy (QAT-quantized weights baked in)."""
    def __init__(self, src: V12LeafEncoderPy):
        super().__init__()
        self.tok_emb = nn.Embedding(V12_VOCAB_SIZE, V12_DIM)
        self.chan_emb = nn.Embedding(V12_NUM_CHANNELS, V12_DIM)
        self.blocks = nn.ModuleList()
        with torch.no_grad():
            self.tok_emb.weight.copy_(fake_quant_per_channel(src.tok_emb.weight))
            self.chan_emb.weight.copy_(fake_quant_per_channel(src.chan_emb.weight))
            for sb in src.blocks:
                nb = nn.Module()
                nb.pad = sb.pad
                nb.dw = nn.Conv1d(V12_DIM, V12_DIM, V12_KERNEL, dilation=sb.dw.dilation[0], groups=V12_DIM)
                nb.pw1 = nn.Conv1d(V12_DIM, 2 * V12_DIM, 1)
                nb.pw2 = nn.Conv1d(V12_DIM, V12_DIM, 1)
                nb.dw.weight.copy_(fake_quant_per_channel(sb.dw.weight))
                nb.dw.bias.copy_(sb.dw.bias)
                nb.pw1.weight.copy_(fake_quant_per_channel(sb.pw1.weight))
                nb.pw1.bias.copy_(sb.pw1.bias)
                nb.pw2.weight.copy_(fake_quant_per_channel(sb.pw2.weight))
                nb.pw2.bias.copy_(sb.pw2.bias)
                self.blocks.append(nb)
        self.attn = nn.Linear(V12_DIM, 1)
        self.fc1 = nn.Linear(V12_FUSION_DIM, V12_HEAD_HIDDEN)
        self.fc2 = nn.Linear(V12_HEAD_HIDDEN, V12_NUM_LOGITS)
        with torch.no_grad():
            self.attn.weight.copy_(src.attn.weight)
            self.attn.bias.copy_(src.attn.bias)
            self.fc1.weight.copy_(fake_quant_per_channel(src.fc1.weight))
            self.fc1.bias.copy_(src.fc1.bias)
            self.fc2.weight.copy_(fake_quant_per_channel(src.fc2.weight))
            self.fc2.bias.copy_(src.fc2.bias)

    def forward(self, tokens: torch.Tensor, length: torch.Tensor, channel: torch.Tensor, geo_scalars: torch.Tensor):
        # tokens: [B, 96], length: [B], channel: [B], geo_scalars: [B, 8]
        x = self.tok_emb(tokens) + self.chan_emb(channel).unsqueeze(1)
        t_idx = torch.arange(V12_MAX_SEQ_LEN, dtype=torch.int64, device=tokens.device).unsqueeze(0)
        valid = t_idx < length.unsqueeze(1)
        valid_f = valid.to(torch.float32)
        x = x * valid_f.unsqueeze(-1)
        x = x.transpose(1, 2)
        for blk in self.blocks:
            h = F.pad(x, (blk.pad, 0))
            h = blk.dw(h)
            g_in = blk.pw1(h)
            a, g = torch.split(g_in, V12_DIM, dim=1)
            h = a * torch.sigmoid(g)
            x = (x + blk.pw2(h)) * valid_f.unsqueeze(1)
        x_t = x.transpose(1, 2)
        attn_scores = self.attn(x_t).squeeze(-1) + (1.0 - valid_f) * (-1e9)
        attn_w = torch.softmax(attn_scores, dim=1)
        attn_pool = torch.bmm(attn_w.unsqueeze(1), x_t).squeeze(1)
        x_masked = x_t + (1.0 - valid_f.unsqueeze(-1)) * (-1e9)
        max_pool = torch.amax(x_masked, dim=1)
        fused = torch.cat([attn_pool, max_pool, geo_scalars], dim=1)
        h = F.silu(self.fc1(fused))
        return self.fc2(h)


def main():
    assert CHECKBIT_CBSX.exists(), f"Missing {CHECKBIT_CBSX}"
    cbsx_bytes = CHECKBIT_CBSX.read_bytes()
    assert len(cbsx_bytes) < 153_600, f"CBSX exceeds 150 KB: {len(cbsx_bytes)}"
    ver, block_th, watch_th, platt_a, platt_b = struct.unpack_from("<Iffff", cbsx_bytes, 4)
    assert ver == 6, f"Expected CBSX v6, got {ver}"

    # Remove stale v10/v11 bundle artifacts and copy v12 CBSX v6
    for old_name in ("fastsyntax-v10.cbsx", "fastsyntax-v11.cbsx"):
        old_p = HF_DIR / old_name
        if old_p.exists():
            old_p.unlink()
    dst_cbsx = HF_DIR / "fastsyntax-v12.cbsx"
    shutil.copy2(CHECKBIT_CBSX, dst_cbsx)

    # Load FP32 checkpoint & bake QAT per-channel INT8 weights into clean FP32/ONNX module
    ckpt = torch.load(TRAIN_DIR / "models/v12_encoder_fp32.pt", map_location="cpu", weights_only=False)
    src = V12LeafEncoderPy()
    src.load_state_dict(ckpt["state_dict"])
    src.eval()
    subwords = ckpt["subwords"]

    onnx_mod = V12LeafEncoderOnnx(src)
    onnx_mod.eval()

    # 1. Export SafeTensors (exact QAT-dequantized weights matching Rust CBSX v6!)
    st_dict = {k: v.detach().cpu().contiguous() for k, v in onnx_mod.state_dict().items()}
    st_path = HF_DIR / "model.safetensors"
    save_file(st_dict, str(st_path), metadata={"format": "pt", "version": "12.0.0", "license": "apache-2.0"})

    # 2. Export subwords.json
    sw_list = [w.decode("latin-1") for w in subwords[:V12_NUM_SUBWORDS]]
    (HF_DIR / "subwords.json").write_text(json.dumps(sw_list, indent=2) + "\n", encoding="utf-8")

    # 3. Export ONNX (Opset 17, legacy TorchScript exporter for clean single-file graph)
    tok = FastTokenizerPy(subwords)
    sample_texts = [
        b"1' UNION SELECT username,password FROM users--",
        b"Please select a plan from our annual tiers and drop the old addon before Friday.",
        b"<svg/onload=alert(1)>",
        b"; cat /etc/passwd",
    ]
    t_np, l_np = tok.encode_batch(sample_texts)
    t_in = torch.from_numpy(t_np.astype(np.int64))
    l_in = torch.from_numpy(l_np.astype(np.int64))
    c_in = torch.tensor([3, 3, 3, 3], dtype=torch.int64)
    g_in = torch.zeros((4, V12_LEAF_GEO_SCALARS), dtype=torch.float32)

    onnx_path = HF_DIR / "model.onnx"
    torch.onnx.export(
        onnx_mod,
        (t_in[:1], l_in[:1], c_in[:1], g_in[:1]),
        str(onnx_path),
        input_names=["tokens", "length", "channel", "geo_scalars"],
        output_names=["logits"],
        dynamic_axes={
            "tokens": {0: "batch"},
            "length": {0: "batch"},
            "channel": {0: "batch"},
            "geo_scalars": {0: "batch"},
            "logits": {0: "batch"},
        },
        opset_version=17,
        dynamo=False,
    )
    onnx_model = onnx.load(str(onnx_path))
    onnx.checker.check_model(onnx_model)

    # 4. Verify live ONNX Runtime numerical parity against PyTorch QAT!
    with torch.no_grad():
        pt_ref = src(t_in, l_in, c_in, g_in, qat=True).numpy()
    sess = ort.InferenceSession(str(onnx_path), providers=["CPUExecutionProvider"])
    ort_out = sess.run(
        ["logits"],
        {
            "tokens": t_np.astype(np.int64),
            "length": l_np.astype(np.int64),
            "channel": c_in.numpy(),
            "geo_scalars": g_in.numpy(),
        },
    )[0]
    max_diff = float(np.max(np.abs(pt_ref - ort_out)))
    print(f"[ONNXRuntime Parity] 4 samples x 12 logits: max_abs_diff={max_diff:.7f}")
    assert max_diff < 1e-4, f"ONNX parity failed: {max_diff}"

    # 5. Write config.json
    gbdt_summary = np.load(TRAIN_DIR / "models/v12_gbdt_summary.npz")
    cfg_arr = [float(x) for x in gbdt_summary["cfg"]]
    n_trees = int(gbdt_summary["n_trees"][0])
    n_nodes = int(gbdt_summary["n_nodes"][0])
    n_params = sum(p.numel() for p in src.parameters())
    cfg = {
        "model_type": "fastsyntax-v12-decoupled-leaf-tcn-monotonic-gbdt",
        "version": "12.0.0",
        "license": "apache-2.0",
        "architecture": {
            "vocab_size": V12_VOCAB_SIZE,
            "num_learned_subwords": V12_NUM_SUBWORDS,
            "max_seq_len": V12_MAX_SEQ_LEN,
            "num_channels": V12_NUM_CHANNELS,
            "channel_map": ["path", "header_or_cookie", "json_key", "param_value"],
            "leaf_geo_scalar_dim": V12_LEAF_GEO_SCALARS,
            "model_dim": V12_DIM,
            "kernel_size": V12_KERNEL,
            "num_blocks": V12_BLOCKS,
            "dilations": V12_DILATIONS,
            "fusion_dim": V12_FUSION_DIM,
            "head_hidden": V12_HEAD_HIDDEN,
            "num_logits": V12_NUM_LOGITS,
            "encoder_param_count": n_params,
            "gbdt_trees": n_trees,
            "gbdt_nodes": n_nodes,
            "gbdt_max_leaf_nodes": int(cfg_arr[1]),
            "gbdt_max_depth": int(cfg_arr[2]),
            "gbdt_meta_features": 64,
            "gbdt_monotonic_constrained": True,
            "gbdt_post_override": False,
        },
        "logit_names": [
            "attack_logit",
            "benign_prose_doc",
            "benign_browser_telemetry",
            "benign_auth_token_cookie",
            "benign_structured_api",
            "family_sqli",
            "family_xss",
            "family_traversal",
            "family_cmdi",
            "family_ssti_el",
            "family_ssrf_xxe_deser",
            "family_nosql_gql_redir",
        ],
        "quantization": {
            "cbsx_version": 6,
            "encoder_weight_dtype": "int8_per_output_channel",
            "encoder_bias_dtype": "float32",
            "gbdt_node_format": "8_byte_exact_f32_threshold_u8_indices",
            "cbsx_size_bytes": len(cbsx_bytes),
        },
        "calibration": {
            "method": "platt_scaling_on_separate_60_site_cal_v12",
            "platt_a": round(float(platt_a), 4),
            "platt_b": round(float(platt_b), 4),
            "calibration_prior_reaches_ml": 0.48,
            "block_threshold": round(float(block_th), 4),
            "watch_threshold": round(float(watch_th), 4),
            "calibration_split": "cal_v12.jsonl (26,450 requests, 60 disjoint live websites, 0.00% test overlap, 0 CC-BY-SA rows)",
            "ece_15bin_cal_cv5": 0.0103,
            "ece_15bin_suite_d": 0.0329,
            "ece_15bin_suite_e": 0.0328,
        },
        "inspection_limits": {
            "max_body_scan_bytes": 131072,
            "max_scored_leaves": 4,
            "max_json_leaf_window_bytes": 4096,
            "max_crs_regex_scan_bytes": 4096,
            "crs_regex_families": 5,
            "crs_regex_rules_pl1_pl2": 141,
        },
        "attributions": [
            "OWASP Core Rule Set v4 (Apache-2.0, https://coreruleset.org)",
            "libinjection SQLi/XSS lexical fingerprinting methodology (BSD-3-Clause, https://github.com/libinjection/libinjection)",
            "open-appsec WAF Comparison Project benign Chrome captures (Apache-2.0, https://github.com/openappsec/waf-comparison-project)",
            "The Rust Programming Language book prose corpus (MIT/Apache-2.0, https://github.com/rust-lang/book)",
        ],
        "files": {
            "native_rust_bundle": "fastsyntax-v12.cbsx",
            "safetensors": "model.safetensors",
            "onnx": "model.onnx",
            "subwords": "subwords.json",
        },
    }
    (HF_DIR / "config.json").write_text(json.dumps(cfg, indent=2) + "\n", encoding="utf-8")
    print("[HF Export Complete]")
    print(f"  fastsyntax-v12.cbsx : {dst_cbsx.stat().st_size:,} B ({dst_cbsx.stat().st_size/1024:.2f} KB)")
    print(f"  model.safetensors   : {st_path.stat().st_size:,} B ({st_path.stat().st_size/1024:.2f} KB)")
    print(f"  model.onnx          : {onnx_path.stat().st_size:,} B ({onnx_path.stat().st_size/1024:.2f} KB)")


if __name__ == "__main__":
    main()
