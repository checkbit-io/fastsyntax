# FastSyntax Envoy Dynamic Module (`fastsyntax-envoy`)

Native in-process HTTP filter for **Envoy 1.34+** using Envoy's Dynamic Modules Rust SDK (`envoy-proxy-dynamic-modules-rust-sdk`).

Unlike Proxy-Wasm (which runs inside a V8/Wasmtime VM with ~230-431 MiB memory overhead) or `ext_authz` sidecars (which add a gRPC hop and body copy), `libfastsyntax_envoy.so` runs directly on Envoy's worker threads with a single immutable `Arc<FastSyntaxGuard>` shared lock-free across workers.

## Quick Start (Docker)

Build and run from the repository root (`checkbit-io/fastsyntax`):

```bash
docker build -f bindings/envoy/Dockerfile -t fastsyntax-envoy .
docker run --rm -p 8080:8080 fastsyntax-envoy
```

## Configuration

In `envoy.yaml`, set `filter_config` to:
- `"block"` (default): returns HTTP `403` JSON on `Block403` verdicts and sets `x-fastsyntax-action`, `x-fastsyntax-score`, and `x-fastsyntax-family` request headers.
- `"watch"`: non-blocking shadow mode (never returns `403`; annotates requests with `x-fastsyntax-*` headers).
