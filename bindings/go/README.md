# FastSyntax Go Bindings (`bindings/go`)

Thin Go wrapper over FastSyntax's frozen C-ABI (`bindings/ffi/include/fastsyntax.h`).

## Build & Test

1. Build the native shared/static library from the repository root:

```bash
cargo build --release -p fastsyntax-ffi
```

2. Run Go code with `LD_LIBRARY_PATH` (Linux) or `DYLD_LIBRARY_PATH` (macOS) pointing to `target/release`:

```go
guard, err := fastsyntax.NewBundled()
if err != nil {
    panic(err)
}
defer guard.Close()

verdict, err := guard.Evaluate(
    "POST",
    "/api/v1/query",
    "Content-Type: application/json",
    []byte(`{"q":"1' UNION SELECT password FROM users--"}`),
    false,
)
// verdict.Action == fastsyntax.ActionBlock403
```
