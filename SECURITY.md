# Security Policy

## Reporting a Vulnerability or Evasion Bypass

If you discover a crash, parser differential, resource exhaustion (CPU/RAM DoS), or systematic bypass in FastSyntax:

- **Email:** `security@checkbit.io`
- **GitHub Security Advisories:** Open a private advisory on `checkbit-io/fastsyntax`.

Please include a minimal reproducible HTTP request (method, path, headers, body), the version/commit of `fastsyntax`, and expected vs. observed verdict or latency.

## Threat Model & Open-Weight Boundaries

FastSyntax v13.3 publishes its full `124,746`-byte SafeTensors weights (`fastsyntax-v13.3.safetensors`) under Apache-2.0. That openness brings explicit boundaries operators should account for:

1. **White-box adaptive probing:** Attackers have full visibility into the 121.82 KB weights and tree splits. Strict `+1` domain monotonicity, bounded FiLM context gain (`[0.5, 1.5]`), and deterministic Stage 0/2a plus OWASP CRS sensors constrain gradient and padding evasion, yet no stateless open-weight classifier is impervious to adaptive bypasses.
2. **Defense-in-depth scope:** FastSyntax inspects HTTP syntax up to `131,072` bytes (`128 KiB`) per body. It does not detect valid-syntax business-logic or authorization abuse (such as IDOR/BOLA) and is designed to complement parameterized queries, output encoding, strict schema validation, and server-side access control.
3. **Production rollout hygiene:** Because raw alert precision depends heavily on live attack prevalence (Bayes base rate), onboard noisy endpoints (such as plain-text log ingestion or rich-text editors) in `watch_only` mode before enforcing `403` blocks.
