#!/usr/bin/env python3
"""Inspect and verify fastsyntax-v13.3.safetensors using standard safetensors."""
import hashlib, pathlib
from safetensors import safe_open

p = pathlib.Path(__file__).parent / "fastsyntax-v13.3.safetensors"
raw = p.read_bytes()
print(f"File:    {p.name} ({len(raw):,} B = {len(raw)/1024:.2f} KB)")
print(f"SHA-256: {hashlib.sha256(raw).hexdigest()}")
with safe_open(str(p), framework="numpy") as f:
    print("Metadata:", f.metadata())
    keys = sorted(f.keys())
    total_data = sum(f.get_tensor(k).nbytes for k in keys)
    print(f"Tensors: {len(keys)} | Payload: {total_data:,} B | Header: {len(raw) - total_data:,} B")
    for k in keys[:10]:
        t = f.get_tensor(k)
        print(f"  {k:34s} {str(t.dtype):8s} {str(list(t.shape)):12s} {t.nbytes:7,d} B")
    print("  ...")
