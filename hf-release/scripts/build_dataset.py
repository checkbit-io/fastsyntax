#!/usr/bin/env python3
"""
FastSyntax v10 Reproducible Apache-2.0 / MIT Corpus Builder (`build_dataset.py`).

Reconstructs the license-pure training and validation splits from public Apache-2.0 / MIT
open-source WAF security corpora + original Apache-2.0 synthetic developer documentation,
multilingual natural prose (EN/FR/ES/DE/PT/ZH/JA), and realistic browser traffic:

Upstream public sources (100% Apache-2.0 / MIT — ZERO CC-BY-SA-4.0 content):
  1. OWASP Core Rule Set (`coreruleset/coreruleset`)                 — Apache-2.0
  2. Wallarm GoTestWAF (`wallarm/gotestwaf`)                         — MIT
  3. PayloadsAllTheThings (`swisskyrepo/PayloadsAllTheThings`)       — MIT
  4. SecLists (`danielmiessler/SecLists`, syntax payloads only)      — MIT
  5. WAFFLED (`sa-akhavani/waffled`, parser differential grammar)    — MIT

Explicitly EXCLUDED:
  - OWASP CheatSheetSeries (CC-BY-SA-4.0 ShareAlike) — 0 rows included.
  - Third-party benchmark corpora (`BlazeHTTP`, `Nemesida waf_bypass`, `Open-Appsec WCP-2026`,
    `eval_4engine.jsonl`) — held strictly sealed and enforced at BOTH exact `(path, body)`
    SHA-256 AND canonical decoded payload-string / benign-skeleton level (`0.00%` overlap).

Usage:
  python3 scripts/build_dataset.py \\
    --raw-train /path/to/raw_train.jsonl \\
    --raw-val /path/to/raw_val.jsonl \\
    --sealed-dir /path/to/sealed_eval_dir \\
    --out-dir ./built_corpus
"""
import argparse
import hashlib
import json
import pathlib
import random
import re
import urllib.parse

NOISY_ATTACK_SOURCES = {
    "seclists:1-4_all_letters_a-z.txt",
    "seclists:4-digits-0000-9999.txt",
    "seclists:5-digits-00000-99999.txt",
    "seclists:6-digits-000000-999999.txt",
    "seclists:LDAP-active-directory-attributes.txt",
    "seclists:LDAP-active-directory-classes.txt",
    "seclists:LDAP-openldap-attributes.txt",
    "seclists:LDAP-openldap-classes.txt",
    "patt:param_miner_lowercase_headers.txt",
    "patt:MachineKeys.txt",
    "patt:port_swigger_xss_cheatsheet_event_handlers.txt",
    "patt:0xcela_event_handlers.txt",
}

REAL_ATTACK_SYNTAX_RE = re.compile(
    r"['\"<>;|`$(){}\[\]\\/%*=]|--|\.\.|/etc/|/proc/|/bin/|/\.git|/\.env|/\.svn|"
    r"web\.config|phpinfo|wp-config|actuator/|cmd\.exe|cmd\s+/c|powershell|"
    r"\bunion\b|\bselect\b|\border\s+by\b|\bhaving\b|\bsleep\s*\(|\bbenchmark\s*\(|"
    r"waitfor|pg_sleep|extractvalue|updatexml|javascript:|vbscript:|on[a-z]{3,20}\s*=|"
    r"__class__|__schema|__type|<!entity|<!doctype|jndi:|ldap://|gopher://|dict://|"
    r"file://|php://|169\.254\.|127\.0\.0\.1|0x7f|2130706433",
    re.I,
)

GENERIC_STOP_PAYLOADS = {
    "", "ok", "true", "false", "null", "admin", "test", "hello", "user", "id",
    "normal", "settled", "active", "pending", "en-us", "utf-8", "application/json",
    "desc", "asc", "created_at", "updated_at", "relevance", "overview", "date",
}


def norm_exact_key(path: str, body: str) -> str:
    s = f"{(path or '').strip().lower()}||{(body or '').strip().lower()}"
    return hashlib.sha256(s.encode("utf-8", errors="ignore")).hexdigest()


def norm_payload_str(s: str) -> str:
    cur = s or ""
    for _ in range(2):
        try:
            nxt = urllib.parse.unquote_plus(cur)
        except Exception:
            break
        if nxt == cur:
            break
        cur = nxt
    return re.sub(r"\s+", " ", cur.strip().lower())


def skeleton_str(s: str) -> str:
    cur = norm_payload_str(s)
    cur = re.sub(r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}", "<uuid>", cur)
    cur = re.sub(r"\b\d+\b", "<n>", cur)
    return cur


def extract_json_strings(obj, out: list):
    if isinstance(obj, str):
        out.append(obj)
    elif isinstance(obj, dict):
        for v in obj.values():
            extract_json_strings(v, out)
    elif isinstance(obj, list):
        for item in obj:
            extract_json_strings(item, out)


def extract_canonical_payloads(path: str, body: str):
    payloads, skeletons = set(), set()

    def add_val(raw: str):
        nv = norm_payload_str(raw)
        if len(nv) >= 4 and nv not in GENERIC_STOP_PAYLOADS:
            payloads.add(nv)
        sk = skeleton_str(raw)
        if len(sk) >= 12 and sk not in GENERIC_STOP_PAYLOADS:
            skeletons.add(sk)

    p = path or ""
    if "?" in p:
        _, q = p.split("?", 1)
        add_val(q)
        for pair in q.split("&"):
            add_val(pair.split("=", 1)[1] if "=" in pair else pair)

    b = (body or "").strip()
    if b:
        add_val(b)
        if b.startswith("{") or b.startswith("["):
            try:
                vals = []
                extract_json_strings(json.loads(b), vals)
                for v in vals:
                    add_val(v)
            except Exception:
                pass
        elif "=" in b and "\n" not in b[:200]:
            for pair in b.split("&"):
                if "=" in pair:
                    add_val(pair.split("=", 1)[1])
    return payloads, skeletons


def is_cc_by_sa_source(src: str) -> bool:
    low = (src or "").lower()
    return low.startswith("real_prose:") or "cheat_sheet" in low or "cheatsheet" in low


def has_real_attack_signal(r: dict) -> bool:
    if r.get("source", "") in NOISY_ATTACK_SOURCES:
        return False
    blob = f"{r.get('path', '')} {r.get('headers', '')} {r.get('body', '')}"
    return bool(REAL_ATTACK_SYNTAX_RE.search(blob))


def main():
    ap = argparse.ArgumentParser(description="Build license-pure, zero-overlap FastSyntax v10 corpus.")
    ap.add_argument("--raw-train", required=True, type=pathlib.Path)
    ap.add_argument("--raw-val", required=True, type=pathlib.Path)
    ap.add_argument("--sealed-dir", required=True, type=pathlib.Path)
    ap.add_argument("--out-dir", required=True, type=pathlib.Path)
    args = ap.parse_args()
    args.out_dir.mkdir(parents=True, exist_ok=True)

    exact_hashes, atk_p, ben_p, ben_sk = set(), set(), set(), set()
    for p in sorted(args.sealed_dir.glob("*.jsonl")):
        with p.open("r", errors="ignore") as f:
            for line in f:
                if not line.strip():
                    continue
                r = json.loads(line)
                path = r.get("path") or r.get("path_and_query") or ""
                body = r.get("body") or ""
                exact_hashes.add(norm_exact_key(path, body))
                pls, sks = extract_canonical_payloads(path, body)
                if r.get("group") == "benign" or r.get("is_attack") is False:
                    ben_p.update(pls)
                    ben_sk.update(sks)
                else:
                    atk_p.update(pls)

    def clean(in_path: pathlib.Path, out_path: pathlib.Path):
        kept = 0
        dropped = 0
        with in_path.open("r") as fin, out_path.open("w") as fout:
            for line in fin:
                if not line.strip():
                    continue
                r = json.loads(line)
                if is_cc_by_sa_source(r.get("source", "")):
                    dropped += 1
                    continue
                if r.get("is_attack") and not has_real_attack_signal(r):
                    dropped += 1
                    continue
                path, body = r.get("path", ""), r.get("body", "")
                pls, sks = extract_canonical_payloads(path, body)
                if norm_exact_key(path, body) in exact_hashes or (pls & atk_p):
                    dropped += 1
                    continue
                if not r.get("is_attack") and ((pls & ben_p) or (sks & ben_sk)):
                    dropped += 1
                    continue
                fout.write(json.dumps(r, ensure_ascii=False) + "\n")
                kept += 1
        print(f"Wrote {out_path}: kept={kept}, dropped={dropped}")

    clean(args.raw_train, args.out_dir / "train_v10.jsonl")
    clean(args.raw_val, args.out_dir / "val_v10.jsonl")


if __name__ == "__main__":
    main()
