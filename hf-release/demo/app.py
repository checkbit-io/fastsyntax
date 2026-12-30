"""
Interactive Hugging Face Space for Checkbit FastSyntax v12 (111.58 KB CBSX v6).
Runs the decoupled 51,949-parameter, 3-block Dilated Causal GLU-TCN per-leaf neural encoder
in pure Python directly from `model.safetensors` + `subwords.json` + `config.json`.
"""
import json
import math
import pathlib
import struct
import time
import gradio as gr

ROOT = pathlib.Path(__file__).resolve().parent.parent
CONFIG = json.loads((ROOT / "config.json").read_text())
SUBWORDS = [s.encode("latin-1") for s in json.loads((ROOT / "subwords.json").read_text())]

ARCH = CONFIG["architecture"]
VOCAB_SIZE = ARCH["vocab_size"]
MAX_SEQ_LEN = ARCH["max_seq_len"]
NUM_CHANNELS = ARCH["num_channels"]
SCALAR_DIM = ARCH["leaf_geo_scalar_dim"]
MODEL_DIM = ARCH["model_dim"]
KERNEL_SIZE = ARCH["kernel_size"]
DILATIONS = ARCH["dilations"]
FUSION_DIM = ARCH["fusion_dim"]
HEAD_HIDDEN = ARCH["head_hidden"]
NUM_LOGITS = ARCH["num_logits"]
LOGIT_NAMES = CONFIG["logit_names"]

CHANNEL_NAMES = [
    "0: path",
    "1: header / cookie",
    "2: json_key",
    "3: param_value (query / form / json / body)",
]


def load_safetensors(path: pathlib.Path) -> dict:
    buf = path.read_bytes()
    (hlen,) = struct.unpack_from("<Q", buf, 0)
    header = json.loads(buf[8 : 8 + hlen].decode("utf-8"))
    base = 8 + hlen
    out = {}
    for name, info in header.items():
        if name == "__metadata__":
            continue
        s, e = info["data_offsets"]
        n = (e - s) // 4
        out[name] = list(struct.unpack_from(f"<{n}f", buf, base + s))
    return out


WEIGHTS = load_safetensors(ROOT / "model.safetensors")

BUCKETS: list[list[tuple[int, bytes, int]]] = [[] for _ in range(128)]
for _i, _w in enumerate(SUBWORDS):
    if len(_w) >= 2 and _w[0] < 128:
        BUCKETS[_w[0]].append((128 + _i, _w, len(_w)))
for _b in BUCKETS:
    _b.sort(key=lambda item: -item[2])

TRANS = bytearray(256)
for _c in range(256):
    if _c >= 128:
        TRANS[_c] = 1
    elif _c == 0:
        TRANS[_c] = 2
    elif 65 <= _c <= 90:
        TRANS[_c] = _c + 32
    else:
        TRANS[_c] = _c
TRANS_BYTES = bytes(TRANS)


def sigmoid(x: float) -> float:
    return 1.0 / (1.0 + math.exp(-x)) if x >= 0.0 else math.exp(x) / (1.0 + math.exp(x))


def silu(x: float) -> float:
    return x * sigmoid(x)


def tokenize_leaf(text: str) -> list[int]:
    raw = text.encode("utf-8", errors="ignore")[:512].translate(TRANS_BYTES)
    toks: list[int] = []
    i = 0
    n = len(raw)
    while i < n and len(toks) < MAX_SEQ_LEN:
        c = raw[i]
        matched = False
        if 2 <= c < 128:
            for tid, pat, plen in BUCKETS[c]:
                if i + plen <= n and raw[i : i + plen] == pat:
                    toks.append(tid)
                    i += plen
                    matched = True
                    break
        if not matched:
            if c == 1:
                toks.append(1)
                i += 1
                while i < n and raw[i] == 1:
                    i += 1
            else:
                toks.append(c)
                i += 1
    return toks or [32]


def leaf_geo_scalars(text: str) -> list[float]:
    """Mirror Rust `v12::compute_leaf_geo_scalars` (8 geometry/morphology scalars)."""
    b = text.encode("utf-8", errors="ignore")[:512]
    full_len = max(1, len(text.encode("utf-8", errors="ignore")))
    n = max(1, len(b))
    non_alnum = digits = cur_punct = max_punct = spaces = 0
    counts = {}
    has_q = has_ang = has_par = has_sh = has_br = has_tr = has_cm = False
    all_tok = True
    for i, c in enumerate(b):
        if c < 128:
            counts[c] = counts.get(c, 0) + 1
        if not ((48 <= c <= 57) or (65 <= c <= 90) or (97 <= c <= 122) or c in b"-_.+/="):
            all_tok = False
        if 48 <= c <= 57:
            digits += 1
            cur_punct = 0
        elif (65 <= c <= 90) or (97 <= c <= 122):
            cur_punct = 0
        elif c == 32:
            spaces += 1
            cur_punct = 0
        elif c < 128:
            non_alnum += 1
            cur_punct += 1
            max_punct = max(max_punct, cur_punct)
            if c in (39, 34): has_q = True
            elif c in (60, 62): has_ang = True
            elif c in (40, 41): has_par = True
            elif c in b";|`$": has_sh = True
            elif c in b"{}[]": has_br = True
            elif c == 92: has_tr = True
            elif c == 35: has_cm = True
            elif c == 46 and i + 1 < len(b) and b[i + 1] == 46: has_tr = True
            elif c == 45 and i + 1 < len(b) and b[i + 1] == 45: has_cm = True
            elif c == 47 and i + 1 < len(b) and b[i + 1] == 42: has_cm = True
        else:
            cur_punct = 0
    ent = -sum((v / n) * math.log2(v / n) for v in counts.values())
    syn_div = sum(int(x) for x in (has_q, has_ang, has_par, has_sh, has_br, has_tr, has_cm))
    is_jwt = text.startswith("eyJ") and text.count(".") == 2 and " " not in text
    looks_auth = 1.0 if is_jwt else (0.8 if 20 <= full_len <= 512 and all_tok and ent >= 3.6 else 0.0)
    low = text.lower()
    is_benign_url = (low.startswith("https://") or low.startswith("http://")) and not any(
        (has_q, has_ang, has_sh, has_br, has_par, has_cm, has_tr)
    )
    looks_prose = spaces >= 4 and (non_alnum / n) < 0.14
    return [
        min(1.0, math.log1p(full_len) / 8.0),
        min(1.0, non_alnum / n),
        min(1.0, digits / n),
        min(1.0, ent / 6.0),
        min(1.0, max_punct / 8.0),
        min(1.0, syn_div / 7.0),
        looks_auth,
        1.0 if (is_benign_url or looks_prose) else 0.0,
    ]


def forward_v12_leaf(tokens: list[int], channel_id: int, geos: list[float]) -> list[float]:
    t_len = max(1, min(len(tokens), MAX_SEQ_LEN))
    tok_emb = WEIGHTS["tok_emb.weight"]
    chan_emb = WEIGHTS["chan_emb.weight"]
    ch = max(0, min(channel_id, NUM_CHANNELS - 1))
    c_vec = chan_emb[ch * MODEL_DIM : (ch + 1) * MODEL_DIM]

    x = [0.0] * (t_len * MODEL_DIM)
    for t in range(t_len):
        tid = min(tokens[t], VOCAB_SIZE - 1)
        base_tok = tid * MODEL_DIM
        base_x = t * MODEL_DIM
        for d in range(MODEL_DIM):
            x[base_x + d] = tok_emb[base_tok + d] + c_vec[d]

    for bi, dil in enumerate(DILATIONS):
        dw_w = WEIGHTS[f"blocks.{bi}.dw.weight"]
        dw_b = WEIGHTS[f"blocks.{bi}.dw.bias"]
        pw1_w = WEIGHTS[f"blocks.{bi}.pw1.weight"]
        pw1_b = WEIGHTS[f"blocks.{bi}.pw1.bias"]
        pw2_w = WEIGHTS[f"blocks.{bi}.pw2.weight"]
        pw2_b = WEIGHTS[f"blocks.{bi}.pw2.bias"]

        dw_out = [0.0] * (t_len * MODEL_DIM)
        for t in range(t_len):
            base = t * MODEL_DIM
            for d in range(MODEL_DIM):
                acc = dw_b[d]
                w_base = d * KERNEL_SIZE
                for k in range(KERNEL_SIZE):
                    src_t = t - (KERNEL_SIZE - 1 - k) * dil
                    if src_t >= 0:
                        acc += x[src_t * MODEL_DIM + d] * dw_w[w_base + k]
                dw_out[base + d] = acc

        glu_out = [0.0] * (t_len * MODEL_DIM)
        for t in range(t_len):
            src = dw_out[t * MODEL_DIM : (t + 1) * MODEL_DIM]
            a = [0.0] * MODEL_DIM
            g = [0.0] * MODEL_DIM
            for d in range(MODEL_DIM):
                row_a = d * MODEL_DIM
                row_g = (MODEL_DIM + d) * MODEL_DIM
                sa = pw1_b[d]
                sg = pw1_b[MODEL_DIM + d]
                for j in range(MODEL_DIM):
                    sa += src[j] * pw1_w[row_a + j]
                    sg += src[j] * pw1_w[row_g + j]
                a[d] = sa
                g[d] = sg
            base = t * MODEL_DIM
            for d in range(MODEL_DIM):
                glu_out[base + d] = a[d] * sigmoid(g[d])

        nxt = [0.0] * (t_len * MODEL_DIM)
        for t in range(t_len):
            src = glu_out[t * MODEL_DIM : (t + 1) * MODEL_DIM]
            base = t * MODEL_DIM
            for d in range(MODEL_DIM):
                row = d * MODEL_DIM
                acc = pw2_b[d]
                for j in range(MODEL_DIM):
                    acc += src[j] * pw2_w[row + j]
                nxt[base + d] = x[base + d] + acc
        x = nxt

    attn_w = WEIGHTS["attn.weight"]
    attn_b = WEIGHTS["attn.bias"][0]
    scores = [attn_b + sum(x[t * MODEL_DIM + d] * attn_w[d] for d in range(MODEL_DIM)) for t in range(t_len)]
    mx = max(scores)
    exps = [math.exp(s - mx) for s in scores]
    inv_sum = 1.0 / sum(exps)
    weights_t = [e * inv_sum for e in exps]

    attn_pool = [0.0] * MODEL_DIM
    max_pool = [-1e9] * MODEL_DIM
    for t in range(t_len):
        wt = weights_t[t]
        base = t * MODEL_DIM
        for d in range(MODEL_DIM):
            v = x[base + d]
            attn_pool[d] += wt * v
            if v > max_pool[d]:
                max_pool[d] = v

    fused = attn_pool + max_pool + geos
    fc1_w = WEIGHTS["fc1.weight"]
    fc1_b = WEIGHTS["fc1.bias"]
    h = [silu(fc1_b[i] + sum(fused[j] * fc1_w[i * FUSION_DIM + j] for j in range(FUSION_DIM))) for i in range(HEAD_HIDDEN)]
    fc2_w = WEIGHTS["fc2.weight"]
    fc2_b = WEIGHTS["fc2.bias"]
    return [fc2_b[o] + sum(h[j] * fc2_w[o * HEAD_HIDDEN + j] for j in range(HEAD_HIDDEN)) for o in range(NUM_LOGITS)]


def score_leaf(payload: str, channel_choice: str):
    t0 = time.perf_counter()
    ch_id = int(channel_choice.split(":")[0])
    toks = tokenize_leaf(payload)
    geos = leaf_geo_scalars(payload)
    logits = forward_v12_leaf(toks, ch_id, geos)
    ms = (time.perf_counter() - t0) * 1000.0
    probs = [sigmoid(v) for v in logits]
    atk_p = probs[0]
    ben_map = {LOGIT_NAMES[i]: round(probs[i], 4) for i in range(1, 5)}
    fam_map = {LOGIT_NAMES[i]: round(probs[i], 4) for i in range(5, 12)}
    verdict = "BLOCK (Attack Leaf)" if atk_p >= 0.55 else ("WATCH (Elevated)" if atk_p >= 0.30 else "ALLOW (Benign Leaf)")
    summary = f"**{verdict}** — Attack prob: `{atk_p:.4f}` | Tokens: `{len(toks)}` | Pure-Python demo time: `{ms:.1f} ms` (Rust native: `< 0.5 ms`)"
    return summary, ben_map, fam_map


with gr.Blocks(title="Checkbit FastSyntax v12 (111.6 KB WAF Neural Encoder)") as demo:
    gr.Markdown(
        "# Checkbit FastSyntax v12 — 51,949-Param Decoupled Per-Leaf GLU-TCN\n"
        "Scores any isolated HTTP parameter, path, cookie, or JSON leaf using `model.safetensors` (`58.5 KB` quantized inside `fastsyntax-v12.cbsx`). "
        "Note: this demo runs the standalone neural encoder only; the full Rust engine pairs it with an all-leaf sensor bank and 260-tree monotonic Platt-calibrated GBDT (`111.58 KB` total)."
    )
    with gr.Row():
        inp = gr.Textbox(label="Isolated HTTP Leaf Value", value="1' UNION SELECT username,password FROM users--", lines=3)
        ch = gr.Dropdown(label="Leaf Channel", choices=CHANNEL_NAMES, value=CHANNEL_NAMES[3])
    btn = gr.Button("Inspect Leaf", variant="primary")
    out_md = gr.Markdown()
    with gr.Row():
        out_ben = gr.Label(label="4 Benign Morphologies")
        out_fam = gr.Label(label="7 Attack Families")
    gr.Examples(
        examples=[
            ["1' UNION SELECT username,password FROM users--", CHANNEL_NAMES[3]],
            ["Please select a plan from Starter or Pro and update our address.", CHANNEL_NAMES[3]],
            ["c/ caridad s/n", CHANNEL_NAMES[3]],
            ["In Rust, println!(\"value: {}\", x); uses Option<T> safely.", CHANNEL_NAMES[3]],
            ["<svg/onload=alert(1)>", CHANNEL_NAMES[3]],
            ["{{7*7}}", CHANNEL_NAMES[3]],
            ["/../../etc/passwd", CHANNEL_NAMES[0]],
        ],
        inputs=[inp, ch],
    )
    btn.click(score_leaf, inputs=[inp, ch], outputs=[out_md, out_ben, out_fam])

if __name__ == "__main__":
    demo.launch()
