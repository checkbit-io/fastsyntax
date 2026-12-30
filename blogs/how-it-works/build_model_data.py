#!/usr/bin/env python3
"""Extract literal weights, byte layout, subwords, sample GBDT tree, and real Suite E
calibration/threshold curves directly from checkbit-syntax-v12.cbsx for the interactive essay."""
import json
import math
import struct
import subprocess
import tempfile
import zipfile
from pathlib import Path

CBSX = Path("/Users/abg/.gemini/antigravity-cli/scratch/checkbit/crates/checkbit-syntax/models/checkbit-syntax-v12.cbsx")
FP32_PT = Path("/Users/abg/.gemini/antigravity-cli/scratch/fastsyntax-v12-train/models/v12_encoder_fp32.pt")
BRIDGE = Path("/Users/abg/.gemini/antigravity-cli/scratch/checkbit/target/release/examples/v12_bridge")
SUITE_E = Path("/Users/abg/.gemini/antigravity-cli/scratch/fastsyntax-blog-comparison/bench/eval_suite_e_blind.jsonl")
OUT_DIR = Path("/Users/abg/.gemini/antigravity-cli/scratch/fastsyntax-blog-how-it-works")

FEATURE_NAMES = {
    0: "top1_attack_logit",
    1: "top1_prose_doc_logit",
    2: "top1_browser_telemetry_logit",
    3: "top1_auth_token_logit",
    4: "top1_structured_api_logit",
    5: "top1_fam_sqli_logit",
    6: "top1_fam_xss_logit",
    7: "top1_fam_traversal_logit",
    8: "top1_fam_cmdi_logit",
    9: "top1_fam_ssti_el_logit",
    10: "top1_fam_ssrf_xxe_logit",
    11: "top1_fam_nosql_gql_logit",
    12: "top2_attack_logit",
    13: "top2_max_benign_logit (masked)",
    14: "top2_max_family_logit",
    15: "top1_minus_top2_gap (masked)",
    16: "top1_atk_minus_benign_margin",
    17: "mean_attack_logit",
    18: "sum_positive_attack_logits",
    19: "frac_positive_leaves",
    20: "mean_prose_doc_logit",
    21: "mean_browser_telemetry_logit",
    22: "mean_auth_token_logit",
    23: "mean_structured_api_logit",
    24: "margin_vs_prose_doc",
    25: "margin_vs_telemetry",
    26: "margin_vs_auth_token",
    27: "margin_vs_structured_api",
    32: "top1_looks_auth_token",
    33: "top1_looks_prose_or_url",
    52: "all_leaf_max_ast_sum",
    53: "all_leaf_crs_pl1_sqli",
    54: "all_leaf_crs_pl1_xss",
    55: "all_leaf_crs_pl1_rce",
    56: "all_leaf_crs_pl1_lfi",
    57: "all_leaf_crs_pl1_other",
    58: "all_leaf_crs_pl1_total",
    59: "all_leaf_crs_pl2_single",
    60: "all_leaf_crs_pl2_sum",
    61: "all_leaf_sqli_fingerprint",
    62: "all_leaf_xss_fingerprint",
    63: "all_leaf_crs_dfa_hit",
}

FEATURE_FRIENDLY = {
    0: "Top-1 Neural Attack Logit",
    1: "Top-1 Benign Prose Logit",
    2: "Top-1 Browser Telemetry Logit",
    3: "Top-1 Auth Token Logit",
    4: "Top-1 Structured API Logit",
    5: "Top-1 SQLi Family Logit",
    6: "Top-1 XSS Family Logit",
    7: "Top-1 Traversal Family Logit",
    8: "Top-1 Command Inj. Logit",
    9: "Top-1 Template/EL Logit",
    16: "Attack vs. Benign Margin",
    17: "Mean Neural Attack Logit",
    19: "Positive-Leaf Fraction",
    20: "Mean Benign Prose Logit",
    21: "Mean Telemetry Logit",
    26: "Margin vs. Auth Token",
    53: "OWASP CRS PL1 SQLi Sensor",
    54: "OWASP CRS PL1 XSS Sensor",
    58: "OWASP CRS PL1 Total Score",
    61: "Lexical SQLi Fingerprint",
}


def sigmoid(x: float) -> float:
    if x >= 0.0:
        return 1.0 / (1.0 + math.exp(-x))
    e = math.exp(x)
    return e / (1.0 + e)


def read_q8(buf: bytes, cur: int, ch: int, clen: int):
    start = cur
    scales, rows, qrows = [], [], []
    for _ in range(ch):
        (sc,) = struct.unpack("<f", buf[cur : cur + 4])
        cur += 4
        qs = struct.unpack(f"<{clen}b", buf[cur : cur + clen])
        scales.append(sc)
        qrows.append(list(qs))
        rows.append([q * sc for q in qs])
        cur += clen
    return cur, cur - start, scales, rows, qrows


def read_f32(buf: bytes, cur: int, n: int):
    start = cur
    arr = struct.unpack(f"<{n}f", buf[cur : cur + 4 * n])
    cur += 4 * n
    return cur, cur - start, list(arr)


def predict_gbdt(base_score: float, trees: list, feats: tuple) -> float:
    s = base_score
    for nodes in trees:
        idx = 0
        while True:
            val, feat, left, right, is_leaf = nodes[idx]
            if is_leaf:
                s += val
                break
            idx = left if feats[feat] <= val else right
    return s


def write_req_bin(jsonl_path: Path, out_bin: Path):
    with jsonl_path.open("r", encoding="utf-8") as fin, out_bin.open("wb") as fout:
        for line in fin:
            r = json.loads(line)
            is_atk = 1 if r.get("is_attack") else 0
            method = str(r.get("method", "GET")).encode("utf-8")
            path = str(r.get("path", "/")).encode("utf-8")
            hdrs_obj = r.get("headers", "")
            if isinstance(hdrs_obj, dict):
                hdr_str = "\r\n".join(f"{k}: {v}" for k, v in hdrs_obj.items())
            else:
                hdr_str = str(hdrs_obj or "")
            headers = hdr_str.encode("utf-8")
            body = str(r.get("body", "") or "").encode("utf-8")
            fout.write(struct.pack("<Bbb", is_atk, -1, -1))
            for part in (method, path, headers, body):
                fout.write(struct.pack("<I", len(part)))
                fout.write(part)


def main():
    buf = CBSX.read_bytes()
    magic = buf[0:4].decode("ascii")
    ver, blk_th, wat_th, pa, pb = struct.unpack("<Iffff", buf[4:24])
    assert magic == "CBSX" and ver == 6

    cur = 24
    tok_start = cur
    (n_sw,) = struct.unpack("<H", buf[cur : cur + 2])
    cur += 2
    subwords = []
    for _ in range(n_sw):
        l = buf[cur]
        cur += 1
        subwords.append(buf[cur : cur + l].decode("latin1"))
        cur += l
    tok_bytes = cur - tok_start

    cur, b_tok, sc_tok, w_tok, _ = read_q8(buf, cur, 384, 48)
    cur, b_ch, sc_ch, w_ch, _ = read_q8(buf, cur, 4, 48)
    tcn_bytes = 0
    for _ in range(3):
        cur, b1, _, _, _ = read_q8(buf, cur, 48, 5)
        cur, b2, _ = read_f32(buf, cur, 48)
        cur, b3, _, _, _ = read_q8(buf, cur, 96, 48)
        cur, b4, _ = read_f32(buf, cur, 96)
        cur, b5, _, _, _ = read_q8(buf, cur, 48, 48)
        cur, b6, _ = read_f32(buf, cur, 48)
        tcn_bytes += b1 + b2 + b3 + b4 + b5 + b6
    cur, b_aw, _ = read_f32(buf, cur, 48)
    cur, b_ab, _ = read_f32(buf, cur, 1)
    attn_bytes = b_aw + b_ab
    cur, b_f1w, sc_f1, w_f1, _ = read_q8(buf, cur, 96, 104)
    cur, b_f1b, _ = read_f32(buf, cur, 96)
    cur, b_f2w, sc_f2, w_f2, q_f2 = read_q8(buf, cur, 12, 96)
    cur, b_f2b, _ = read_f32(buf, cur, 12)
    mlp_bytes = b_f1w + b_f1b + b_f2w + b_f2b

    gbdt_start = cur
    base_sc, n_trees = struct.unpack("<fH", buf[cur : cur + 6])
    cur += 6
    trees = []
    total_nodes = 0
    feat_counts = {}
    for _ in range(n_trees):
        (nn,) = struct.unpack("<H", buf[cur : cur + 2])
        cur += 2
        nodes = []
        for _ in range(nn):
            val, feat, left, right, is_leaf = struct.unpack("<fBBBB", buf[cur : cur + 8])
            cur += 8
            nodes.append((val, feat, left, right, is_leaf))
            if not is_leaf:
                feat_counts[feat] = feat_counts.get(feat, 0) + 1
        trees.append(nodes)
        total_nodes += nn
    gbdt_bytes = cur - gbdt_start
    assert cur == len(buf)

    # Extract real Suite E meta-features via Rust v12_bridge to build exact measured ROC & calibration curve!
    with tempfile.TemporaryDirectory() as td:
        tdp = Path(td)
        req_bin = tdp / "suite_e.bin"
        meta_bin = tdp / "suite_e_meta.bin"
        write_req_bin(SUITE_E, req_bin)
        subprocess.run([str(BRIDGE), "extract-meta", str(CBSX), str(req_bin), str(meta_bin)], check=True)
        raw_meta = meta_bin.read_bytes()

    row_sz = 5 + 64 * 4  # u8 y, i8 fam, i8 morph, u8 det, u8 reaches_ml, 64*f32 X
    n_rows = len(raw_meta) // row_sz
    assert n_rows == 3675, f"Expected 3675 Suite E rows, got {n_rows}"

    suite_e_records = []
    for i in range(n_rows):
        off = i * row_sz
        y, _fam, _morph, det, rml = struct.unpack("<BbbBB", raw_meta[off : off + 5])
        feats = struct.unpack("<64f", raw_meta[off + 5 : off + row_sz])
        if rml == 1:
            raw_logit = predict_gbdt(base_sc, trees, feats)
            p_raw = sigmoid(raw_logit)
            p_cal = sigmoid(pa * raw_logit + pb)
        else:
            raw_logit = 0.0
            p_raw = 0.0
            p_cal = 0.0
        suite_e_records.append((y, det, rml, raw_logit, p_raw, p_cal))

    # Build exact 10-bin reliability curve (raw uncalibrated vs Platt calibrated on reaches_ml == 1)
    ml_rows = [r for r in suite_e_records if r[2] == 1]
    cal_bins = []
    for bi in range(10):
        lo = bi / 10.0
        hi = (bi + 1) / 10.0
        bucket_cal = [r for r in ml_rows if (lo <= r[5] <= hi if bi == 9 else lo <= r[5] < hi)]
        bucket_raw = [r for r in ml_rows if (lo <= r[4] <= hi if bi == 9 else lo <= r[4] < hi)]
        cal_bins.append(
            {
                "bin_mid": round((lo + hi) / 2.0, 2),
                "cal_n": len(bucket_cal),
                "cal_pred": round(sum(r[5] for r in bucket_cal) / len(bucket_cal), 4) if bucket_cal else None,
                "cal_emp": round(sum(r[0] for r in bucket_cal) / len(bucket_cal), 4) if bucket_cal else None,
                "raw_n": len(bucket_raw),
                "raw_pred": round(sum(r[4] for r in bucket_raw) / len(bucket_raw), 4) if bucket_raw else None,
                "raw_emp": round(sum(r[0] for r in bucket_raw) / len(bucket_raw), 4) if bucket_raw else None,
            }
        )

    # Exact 15-bin ECE for raw vs calibrated on Suite E reaches_ml == 1
    def ece15(idx):
        tot = len(ml_rows)
        e = 0.0
        for b in range(15):
            lo, hi = b / 15.0, (b + 1) / 15.0
            bk = [r for r in ml_rows if (lo <= r[idx] <= hi if b == 14 else lo <= r[idx] < hi)]
            if bk:
                e += (len(bk) / tot) * abs(sum(r[0] for r in bk) / len(bk) - sum(r[idx] for r in bk) / len(bk))
        return round(e, 4)

    ece_raw = ece15(4)
    ece_cal = ece15(5)

    # Build exact end-to-end Suite E threshold sweep across tau = 0.05..0.95 (step 0.05) + exact watch/block points
    taus = sorted(set([round(0.05 * k, 2) for k in range(1, 20)] + [0.303, 0.55]))
    atk_total = sum(1 for r in suite_e_records if r[0] == 1)
    ben_total = sum(1 for r in suite_e_records if r[0] == 0)
    threshold_curve = []
    for tau in taus:
        tp = sum(1 for r in suite_e_records if r[0] == 1 and (r[1] != 0 or (r[2] == 1 and r[5] >= tau)))
        fp = sum(1 for r in suite_e_records if r[0] == 0 and (r[1] != 0 or (r[2] == 1 and r[5] >= tau)))
        tpr = round(tp / atk_total, 4)
        fpr = round(fp / ben_total, 4)
        bal = round(0.5 * (tpr + (1.0 - fpr)), 4)
        threshold_curve.append({"tau": tau, "tp": tp, "fp": fp, "tpr": tpr, "fpr": fpr, "bal": bal})

    # Extract top-10 split features with friendly names and monotonic signs
    neg_feats = {1, 2, 3, 4, 20, 21, 22, 23, 32, 33}
    top_splits = []
    for fid, cnt in sorted(feat_counts.items(), key=lambda x: -x[1])[:10]:
        source = "Neural" if fid < 28 else ("Geometry" if fid < 36 else "Rule Sensor")
        sign = -1 if fid in neg_feats else 1
        top_splits.append(
            {
                "feat": fid,
                "key": FEATURE_NAMES.get(fid, f"f[{fid}]"),
                "label": FEATURE_FRIENDLY.get(fid, FEATURE_NAMES.get(fid, f"f[{fid}]")),
                "splits": cnt,
                "source": source,
                "mono": sign,
            }
        )

    # Extract Tree 0 compactly (29 nodes) with clean rounded values for live browser walkthrough
    tree0 = [
        {
            "id": idx,
            "val": round(val, 4),
            "feat": feat,
            "featLabel": FEATURE_FRIENDLY.get(feat, FEATURE_NAMES.get(feat, f"f[{feat}]")) if not is_leaf else "Leaf",
            "left": left,
            "right": right,
            "isLeaf": bool(is_leaf),
        }
        for idx, (val, feat, left, right, is_leaf) in enumerate(trees[0])
    ]

    # Extract 2 genuine pre-quantization FP32 FC2 weight rows (all 96 weights each!) from v12_encoder_fp32.pt
    # Row 0 = attack_logit (scale 0.002632), Row 4 = structured_api (scale 0.007630, ~2.9x larger!)
    fp32_r0, fp32_r4 = w_f2[0], w_f2[4]
    if FP32_PT.exists():
        with zipfile.ZipFile(FP32_PT) as zf:
            for info in zf.infolist():
                if info.file_size == 12 * 96 * 4:
                    vals = struct.unpack(f"<{12 * 96}f", zf.read(info.filename))
                    fp32_r0 = list(vals[:96])
                    fp32_r4 = list(vals[4 * 96 : 5 * 96])
                    break

    sample_fc2 = {
        "ch_small": {
            "name": "Output Row 0 (attack_logit)",
            "scale": round(sc_f2[0], 6),
            "weights": [round(x, 6) for x in fp32_r0],
        },
        "ch_large": {
            "name": "Output Row 4 (structured_api)",
            "scale": round(sc_f2[4], 6),
            "weights": [round(x, 6) for x in fp32_r4],
        },
    }

    anatomy = {
        "total_bytes": len(buf),
        "total_kb": round(len(buf) / 1024.0, 2),
        "header": {
            "bytes": 24,
            "magic": magic,
            "version": ver,
            "block_threshold": round(blk_th, 4),
            "watch_threshold": round(wat_th, 4),
            "platt_a": round(pa, 4),
            "platt_b": round(pb, 4),
        },
        "segments": [
            {"id": "header", "label": "Header & Platt Params", "bytes": 24, "section": "#platt-calibration", "group": "Meta", "note": "Magic CBSX v6, thresholds (0.550 / 0.303), Platt a=0.8982, b=1.0150"},
            {"id": "subwords", "label": "256 Learned Subwords", "bytes": tok_bytes, "section": "#subword-tokenizer", "group": "Tokenizer", "note": "Greedy longest-match subword table (IDs 128..383 on top of ASCII)"},
            {"id": "tok_emb", "label": "Token Embeddings (384x48 INT8)", "bytes": b_tok, "section": "#subword-tokenizer", "group": "Neural Encoder", "note": "384 tokens x 48 dims, per-row symmetric INT8 + FP32 scale"},
            {"id": "chan_emb", "label": "4 Channel Embeddings", "bytes": b_ch, "section": "#subword-tokenizer", "group": "Neural Encoder", "note": "path, header/cookie, json_key, param_value (zero dead rows)"},
            {"id": "tcn_blocks", "label": "3 Dilated GLU-TCN Blocks", "bytes": tcn_bytes, "section": "#dilated-tcn", "group": "Neural Encoder", "note": "k=5, dilations [1, 3, 9] -> 53-token receptive field, INT8 weights"},
            {"id": "attn_pool", "label": "Attention Pool (48 FP32)", "bytes": attn_bytes, "section": "#glu-and-pooling", "group": "Neural Encoder", "note": "48 weights + 1 bias for softmax context pooling"},
            {"id": "mlp_head", "label": "MLP Head (104->96->12 INT8)", "bytes": mlp_bytes, "section": "#int8-quantization", "group": "Neural Encoder", "note": "SiLU hidden layer -> 1 attack, 4 benign morph, 7 attack family logits"},
            {"id": "gbdt", "label": "260 Monotonic GBDT Trees", "bytes": gbdt_bytes, "section": "#monotonic-gbdt", "group": "Tree Arbiter", "note": "6,724 exact-FP32 nodes at 8 bytes/node; base_score = -1.0504"},
        ],
        "encoder_params": 51949,
        "encoder_bytes": b_tok + b_ch + tcn_bytes + attn_bytes + mlp_bytes,
        "gbdt_base_score": round(base_sc, 4),
        "gbdt_trees": n_trees,
        "gbdt_nodes": total_nodes,
        "gbdt_bytes": gbdt_bytes,
        "subwords": subwords,
        "sample_fc2": sample_fc2,
        "top_splits": top_splits,
        "tree0": tree0,
        "suite_e_calibration": {
            "n_total": n_rows,
            "n_ml": len(ml_rows),
            "ece15_raw": ece_raw,
            "ece15_cal": ece_cal,
            "bins": cal_bins,
            "threshold_curve": threshold_curve,
        },
    }

    pretty = json.dumps(anatomy, indent=2)
    compact = json.dumps(anatomy, separators=(",", ":"))
    (OUT_DIR / "model_anatomy.json").write_text(pretty + "\n", encoding="utf-8")
    (OUT_DIR / "model_data.js").write_text(f"export const MODEL_DATA = {compact};\n", encoding="utf-8")
    (OUT_DIR / "model_data.global.js").write_text(f"window.MODEL_DATA = {compact};\n", encoding="utf-8")
    print(f"Wrote model_anatomy.json ({len(pretty):,} B), model_data.js ({len(compact):,} B)")
    print(f"Suite E ML-slice n={len(ml_rows)} | 15-bin ECE raw={ece_raw} -> Platt calibrated={ece_cal}")
    pt55 = [r for r in threshold_curve if r["tau"] == 0.55][0]
    pt303 = [r for r in threshold_curve if r["tau"] == 0.303][0]
    print(f"Suite E @ block_th=0.550: TPR={pt55['tpr']*100:.2f}%, FPR={pt55['fpr']*100:.2f}%, Bal={pt55['bal']*100:.2f}%")
    print(f"Suite E @ watch_th=0.303: TPR={pt303['tpr']*100:.2f}%, FPR={pt303['fpr']*100:.2f}%, Bal={pt303['bal']*100:.2f}%")


if __name__ == "__main__":
    main()
