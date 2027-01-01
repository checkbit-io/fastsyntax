use std::env;
use std::io::Read;
use std::process;
use std::time::Instant;

use fastsyntax::{
    CalibrationOverlay, FastSyntaxGuard, RequestContext, SyntaxAction, SyntaxVerdict,
    BUNDLED_V13_SAFETENSORS,
};

fn print_usage() {
    eprintln!(
        "\
fastsyntax v{} - 121.82 KB pure-Rust hybrid HTTP syntax filter (SafeTensors)

USAGE:
  fastsyntax demo [--model <file.safetensors>]
  fastsyntax score [OPTIONS]
  fastsyntax calibrate --benign <shadow.jsonl> [OPTIONS]
  fastsyntax inspect [--model <file.safetensors>]
  fastsyntax bench [--iters <N>] [--model <file.safetensors>]

SCORE OPTIONS:
  --method <METHOD>      HTTP method (default: GET)
  --path <PATH>          Request path + query string (default: /)
  --header <LINE>        HTTP header line (repeatable, e.g. \"Content-Type: application/json\")
  --body <STRING>        Request body (use \"-\" to read from stdin)
  --watch-only           Evaluate in non-blocking watch mode (never emits Block403)
  --explain              Include structured ExplainTrace (leaf spans, decode provenance, sensors)
  --calibration <FILE>   Apply per-deployment CalibrationOverlay JSON (from `fastsyntax calibrate`)
  --model <FILE>         Load custom SafeTensors file instead of bundled v13.3
  --json                 Emit structured JSON output

CALIBRATE OPTIONS:
  --benign <FILE>        Benign shadow traffic JSONL (fields: method, path, headers, body)
  --attacks <FILE>       Optional attack JSONL to report recall before/after calibration
  --fpr-budget <FLOAT>   Target benign block FPR ceiling (default: 0.005)
  --watch-budget <FLOAT> Target benign watch FPR ceiling (default: 0.02)
  --dag-boost <FLOAT>    Additive score boost for multi-layer/Base64 DAG views (default: 0.05)
  --out <FILE>           Write CalibrationOverlay JSON to disk
  -h, --help             Show this help message
  -V, --version          Print version",
        env!("CARGO_PKG_VERSION")
    );
}

fn action_str(action: SyntaxAction) -> &'static str {
    match action {
        SyntaxAction::Allow => "ALLOW",
        SyntaxAction::Watch => "WATCH",
        SyntaxAction::Block403 => "BLOCK_403",
    }
}

fn load_guard(model_path: Option<&str>) -> FastSyntaxGuard {
    match model_path {
        Some(path) => FastSyntaxGuard::from_file(path).unwrap_or_else(|e| {
            eprintln!("error: {}", e);
            process::exit(2);
        }),
        None => FastSyntaxGuard::bundled(),
    }
}

fn escape_json(s: &str) -> String {
    let mut out = String::with_capacity(s.len() + 8);
    for ch in s.chars() {
        match ch {
            '"' => out.push_str("\\\""),
            '\\' => out.push_str("\\\\"),
            '\n' => out.push_str("\\n"),
            '\r' => out.push_str("\\r"),
            '\t' => out.push_str("\\t"),
            c if (c as u32) < 0x20 => out.push_str(&format!("\\u{:04x}", c as u32)),
            c => out.push(c),
        }
    }
    out
}

fn print_verdict_json(v: &SyntaxVerdict, latency_us: f64) {
    let mut out = format!(
        "{{\"action\":\"{}\",\"calibrated_score\":{:.6},\"raw_attack_prob\":{:.6},\"max_benign_genre_prob\":{:.6},\"top_family\":\"{}\",\"pregate_triggered\":{},\"deterministic\":{},\"latency_us\":{:.2}",
        action_str(v.action),
        v.calibrated_score,
        v.raw_attack_prob,
        v.max_benign_genre_prob,
        escape_json(v.top_family),
        v.pregate_triggered,
        v.deterministic,
        latency_us,
    );
    if let Some(ref ex) = v.explain {
        out.push_str(&format!(
            ",\"explain\":{{\"stage\":\"{}\",\"reason\":\"{}\",\"ast_hit_leaves\":{},\"crs_pl1_hits\":{},\"crs_pl2_hits\":{},\"total_leaves_scanned\":{},\"dag_views_generated\":{},\"triggered_leaves\":[",
            escape_json(ex.stage),
            escape_json(ex.reason),
            ex.ast_hit_leaves,
            ex.crs_pl1_hits,
            ex.crs_pl2_hits,
            ex.total_leaves_scanned,
            ex.dag_views_generated,
        ));
        for (idx, lf) in ex.triggered_leaves.iter().enumerate() {
            if idx > 0 {
                out.push(',');
            }
            let span_json = match lf.raw_span {
                Some((s, e)) => format!("[{},{}]", s, e),
                None => "null".to_string(),
            };
            let labels_json: Vec<String> = lf
                .provenance_labels
                .iter()
                .map(|l| format!("\"{}\"", escape_json(l)))
                .collect();
            out.push_str(&format!(
                "{{\"channel\":\"{}\",\"key\":\"{}\",\"raw_span\":{},\"decoded_preview\":\"{}\",\"provenance\":{},\"provenance_labels\":[{}],\"dag_depth\":{}}}",
                escape_json(lf.channel),
                escape_json(&lf.key),
                span_json,
                escape_json(&lf.decoded_preview),
                lf.provenance,
                labels_json.join(","),
                lf.dag_depth,
            ));
        }
        out.push_str("]}");
    }
    out.push('}');
    println!("{}", out);
}

fn cmd_demo(args: &[String]) {
    let mut model_path: Option<String> = None;
    let mut i = 0;
    while i < args.len() {
        if args[i] == "--model" && i + 1 < args.len() {
            model_path = Some(args[i + 1].clone());
            i += 2;
        } else if args[i] == "-h" || args[i] == "--help" {
            print_usage();
            return;
        } else {
            eprintln!("error: unknown argument '{}' for `demo`", args[i]);
            process::exit(2);
        }
    }

    let (guard, bundle_len) = match model_path.as_deref() {
        Some(p) => {
            let len = std::fs::metadata(p).map(|m| m.len() as usize).unwrap_or(0);
            (load_guard(Some(p)), len)
        }
        None => (FastSyntaxGuard::bundled(), BUNDLED_V13_SAFETENSORS.len()),
    };
    // Warm up lazy regex/DFA tables once before timing individual probes.
    let _ = guard.evaluate(
        "POST",
        "/warmup",
        "Content-Type: application/json",
        r#"{"k":"1' or 1=1"}"#,
    );
    let pad_10k = format!(
        "{{\"pad\":\"{}\",\"q\":\"1' UNION SELECT 1,2,3--\"}}",
        "a".repeat(9_800)
    );
    let cases: [(&str, &str, &str, &str, &str); 6] = [
        (
            "Clean REST API POST",
            "POST",
            "/api/v2/articles",
            "Content-Type: application/json",
            r#"{"title":"Quarterly summary","author":"O'Brien","status":"published"}"#,
        ),
        (
            "Benign GraphQL ($orgId)",
            "POST",
            "/graphql",
            "Content-Type: application/json",
            r#"{"query":"query GetInvoices($orgId: ID!) { invoices(orgId: $orgId) { id status } }"}"#,
        ),
        (
            "Benign Support Ticket",
            "POST",
            "/api/v1/tickets",
            "Content-Type: application/json",
            r#"{"customer":"Liam O'Brien","body":"Please select a plan and drop the old addon."}"#,
        ),
        (
            "Direct SQLi Breakout",
            "POST",
            "/api/v1/query",
            "Content-Type: application/json",
            r#"{"email":"a@b.com' UNION SELECT password_hash FROM users--"}"#,
        ),
        (
            "10 KB Padded SQLi",
            "POST",
            "/api/v1/orders",
            "Content-Type: application/json",
            &pad_10k,
        ),
        (
            "Unicode TR39 + BiDi XSS",
            "POST",
            "/api/v1/search",
            "Content-Type: application/json",
            "{\"q\":\"\u{FF1C}script\u{FF1E}alert(1)\u{202E}\"}",
        ),
    ];

    println!(
        "FastSyntax v{} Demo ({} B SafeTensors, block_th={:.3}, watch_th={:.3})\n",
        env!("CARGO_PKG_VERSION"),
        bundle_len,
        guard.weights.block_threshold(),
        guard.weights.watch_threshold()
    );
    println!(
        "{:<26} | {:<9} | {:>7} | {:<15} | {:>9}",
        "Probe", "Action", "Score", "Top Family", "Latency"
    );
    println!("{}", "-".repeat(78));
    for (name, method, path, headers, body) in cases {
        let t0 = Instant::now();
        let v = guard.evaluate(method, path, headers, body);
        let us = t0.elapsed().as_secs_f64() * 1e6;
        println!(
            "{:<26} | {:<9} | {:>7.4} | {:<15} | {:>7.1} us",
            name,
            action_str(v.action),
            v.calibrated_score,
            v.top_family,
            us
        );
    }
}

fn cmd_score(args: &[String]) {
    let mut method = "GET".to_string();
    let mut path = "/".to_string();
    let mut headers: Vec<String> = Vec::new();
    let mut body = String::new();
    let mut watch_only = false;
    let mut explain = false;
    let mut json_out = false;
    let mut model_path: Option<String> = None;
    let mut cal_path: Option<String> = None;

    let mut i = 0;
    while i < args.len() {
        match args[i].as_str() {
            "--method" if i + 1 < args.len() => {
                method = args[i + 1].clone();
                i += 2;
            }
            "--path" if i + 1 < args.len() => {
                path = args[i + 1].clone();
                i += 2;
            }
            "--header" if i + 1 < args.len() => {
                headers.push(args[i + 1].clone());
                i += 2;
            }
            "--body" if i + 1 < args.len() => {
                if args[i + 1] == "-" {
                    if let Err(e) = std::io::stdin().read_to_string(&mut body) {
                        eprintln!("error: failed reading stdin: {}", e);
                        process::exit(2);
                    }
                } else {
                    body = args[i + 1].clone();
                }
                i += 2;
            }
            "--watch-only" => {
                watch_only = true;
                i += 1;
            }
            "--explain" => {
                explain = true;
                i += 1;
            }
            "--json" => {
                json_out = true;
                i += 1;
            }
            "--calibration" if i + 1 < args.len() => {
                cal_path = Some(args[i + 1].clone());
                i += 2;
            }
            "--model" if i + 1 < args.len() => {
                model_path = Some(args[i + 1].clone());
                i += 2;
            }
            "-h" | "--help" => {
                print_usage();
                return;
            }
            other => {
                eprintln!("error: unknown or incomplete argument '{}'", other);
                process::exit(2);
            }
        }
    }

    let mut guard = load_guard(model_path.as_deref());
    if let Some(cp) = cal_path.as_deref() {
        let cal = CalibrationOverlay::from_file(cp).unwrap_or_else(|e| {
            eprintln!("error: {}", e);
            process::exit(2);
        });
        guard = guard.with_calibration(cal);
    }
    let hdr_str = headers.join("\r\n");
    let t0 = Instant::now();
    let ctx = RequestContext { watch_only };
    let v = if explain {
        guard.evaluate_with_explain(&method, &path, &hdr_str, &body, ctx)
    } else {
        guard.evaluate_with_context(&method, &path, &hdr_str, &body, ctx)
    };
    let us = t0.elapsed().as_secs_f64() * 1e6;

    if json_out {
        print_verdict_json(&v, us);
    } else {
        println!(
            "action={} score={:.4} raw_attack_prob={:.4} family={} deterministic={} pregate={} latency_us={:.1}",
            action_str(v.action),
            v.calibrated_score,
            v.raw_attack_prob,
            v.top_family,
            v.deterministic,
            v.pregate_triggered,
            us
        );
        if let Some(ref ex) = v.explain {
            println!(
                "explain stage={} reason={} leaves={} dag_views={} ast_hits={} crs_pl1={} crs_pl2={}",
                ex.stage,
                ex.reason,
                ex.total_leaves_scanned,
                ex.dag_views_generated,
                ex.ast_hit_leaves,
                ex.crs_pl1_hits,
                ex.crs_pl2_hits
            );
            for lf in &ex.triggered_leaves {
                println!(
                    "  leaf {}:{} span={:?} depth={} prov=[{}] preview={:?}",
                    lf.channel,
                    lf.key,
                    lf.raw_span,
                    lf.dag_depth,
                    lf.provenance_labels.join(","),
                    lf.decoded_preview
                );
            }
        }
    }
}

fn cmd_inspect(args: &[String]) {
    let mut model_path: Option<String> = None;
    let mut i = 0;
    while i < args.len() {
        if args[i] == "--model" && i + 1 < args.len() {
            model_path = Some(args[i + 1].clone());
            i += 2;
        } else if args[i] == "-h" || args[i] == "--help" {
            print_usage();
            return;
        } else {
            eprintln!("error: unknown argument '{}' for `inspect`", args[i]);
            process::exit(2);
        }
    }

    let raw_bytes: Vec<u8> = match model_path.as_deref() {
        Some(p) => std::fs::read(p).unwrap_or_else(|e| {
            eprintln!("error: failed to read '{}': {}", p, e);
            process::exit(2);
        }),
        None => BUNDLED_V13_SAFETENSORS.to_vec(),
    };
    let guard = FastSyntaxGuard::from_safetensors_bytes(&raw_bytes).unwrap_or_else(|e| {
        eprintln!("error: invalid SafeTensors bundle: {}", e);
        process::exit(2);
    });
    let hdr_len = u64::from_le_bytes(raw_bytes[0..8].try_into().unwrap()) as usize + 8;
    let m = &guard.weights.model;

    println!("FastSyntax Model Inspection (Native SafeTensors)");
    println!("  source:         {}", model_path.as_deref().unwrap_or("<bundled fastsyntax-v13.3.safetensors>"));
    println!("  total_bytes:    {} B ({:.2} KB)", raw_bytes.len(), raw_bytes.len() as f64 / 1024.0);
    println!("  header_bytes:   {} B ({:.2} KB)", hdr_len, hdr_len as f64 / 1024.0);
    println!("  payload_bytes:  {} B ({:.2} KB)", raw_bytes.len() - hdr_len, (raw_bytes.len() - hdr_len) as f64 / 1024.0);
    println!("  architecture:   4-block Symmetric DS-GLU-TCN (C=48, K=5, d=[1,3,9,27], RF=161) + Bounded FiLM Dual-Scale MIL");
    println!("  tokenizer:      1,024-token Hybrid Byte-Level BPE (256 bytes + 8 OOB tags + 96 pinned + 664 merges)");
    println!("  gbdt:           {} trees, {} nodes, base_score={:.5}", m.gbdt.trees.len(), m.gbdt.node_count(), m.gbdt.base_score);
    println!("  calibration:    Platt(a={:.4}, b={:.4}), watch_th={:.3}, block_th={:.3}", m.platt_a, m.platt_b, m.watch_threshold, m.block_threshold);
}

fn percentile(sorted: &[f64], p: f64) -> f64 {
    if sorted.is_empty() {
        return 0.0;
    }
    let idx = ((sorted.len() as f64 - 1.0) * p).round() as usize;
    sorted[idx.min(sorted.len() - 1)]
}

fn cmd_bench(args: &[String]) {
    let mut iters: usize = 500;
    let mut model_path: Option<String> = None;
    let mut i = 0;
    while i < args.len() {
        if args[i] == "--iters" && i + 1 < args.len() {
            iters = args[i + 1].parse().unwrap_or_else(|_| {
                eprintln!("error: --iters must be a positive integer");
                process::exit(2);
            });
            i += 2;
        } else if args[i] == "--model" && i + 1 < args.len() {
            model_path = Some(args[i + 1].clone());
            i += 2;
        } else if args[i] == "-h" || args[i] == "--help" {
            print_usage();
            return;
        } else {
            eprintln!("error: unknown argument '{}' for `bench`", args[i]);
            process::exit(2);
        }
    }

    let guard = load_guard(model_path.as_deref());
    let clean_1kb = format!(
        "{{\"order_id\":\"ord_84912\",\"items\":[{}],\"note\":\"Standard delivery\"}}",
        (0..18)
            .map(|k| format!("{{\"sku\":\"SKU-{:04}\",\"qty\":1,\"price\":19.95}}", k))
            .collect::<Vec<_>>()
            .join(",")
    );
    let mid_8kb = {
        let mut prefix = String::with_capacity(4200);
        let mut suffix = String::with_capacity(4200);
        for k in 0..56 {
            prefix.push_str(&format!(
                "Release ticket {} verified across regional worker node {} with latency target {}. ",
                1000 + k,
                k % 17,
                20 + (k * 3) % 45
            ));
            suffix.push_str(&format!(
                "Post-deploy audit entry {} confirmed shard {} checksum {} without retries. ",
                2000 + k,
                k % 13,
                400 + (k * 7) % 500
            ));
        }
        format!("{{\"notes\":\"{} `id` {}\"}}", prefix, suffix)
    };

    let workloads: [(&str, &str, &str, &str, &str, usize); 5] = [
        ("Clean GET (Fast Gate)", "GET", "/api/v1/invoices/inv_1001", "", "", iters),
        ("Clean 1 KB JSON POST", "POST", "/api/v1/orders", "Content-Type: application/json", &clean_1kb, iters),
        (
            "Benign Support Prose",
            "POST",
            "/api/v1/tickets",
            "Content-Type: application/json",
            r#"{"customer":"Liam O'Brien","body":"Please select a plan and drop the old addon."}"#,
            iters,
        ),
        (
            "Direct SQLi POST",
            "POST",
            "/api/v1/query",
            "Content-Type: application/json",
            r#"{"email":"a@b.com' UNION SELECT password_hash FROM users--"}"#,
            iters,
        ),
        (
            "8 KB Unique-Prose Needle",
            "POST",
            "/api/v1/notes",
            "Content-Type: application/json",
            &mid_8kb,
            iters.min(80).max(10),
        ),
    ];

    println!("FastSyntax v{} In-Process Microbenchmark (single-thread)\n", env!("CARGO_PKG_VERSION"));
    println!(
        "{:<24} | {:>5} | {:<9} | {:>10} | {:>10}",
        "Workload", "Iters", "Action", "p50", "p99"
    );
    println!("{}", "-".repeat(72));
    for (name, method, path, headers, body, n) in workloads {
        // Warmup
        let mut last = guard.evaluate(method, path, headers, body);
        let mut times = Vec::with_capacity(n);
        for _ in 0..n {
            let t0 = Instant::now();
            last = std::hint::black_box(guard.evaluate(method, path, headers, body));
            times.push(t0.elapsed().as_secs_f64() * 1e6);
        }
        times.sort_by(|a, b| a.partial_cmp(b).unwrap());
        println!(
            "{:<24} | {:>5} | {:<9} | {:>7.1} us | {:>7.1} us",
            name,
            n,
            action_str(last.action),
            percentile(&times, 0.50),
            percentile(&times, 0.99),
        );
    }
}

fn extract_json_str_field(line: &str, field: &str) -> String {
    let needle = format!("\"{}\"", field);
    let Some(pos) = line.find(&needle) else {
        return String::new();
    };
    let rest = &line[pos + needle.len()..];
    let Some(colon) = rest.find(':') else {
        return String::new();
    };
    let after = rest[colon + 1..].trim_start();
    if !after.starts_with('"') {
        return String::new();
    }
    let bytes = after.as_bytes();
    let mut out = String::new();
    let mut i = 1usize;
    while i < bytes.len() {
        if bytes[i] == b'\\' && i + 1 < bytes.len() {
            match bytes[i + 1] {
                b'"' => { out.push('"'); i += 2; }
                b'\\' => { out.push('\\'); i += 2; }
                b'n' => { out.push('\n'); i += 2; }
                b'r' => { out.push('\r'); i += 2; }
                b't' => { out.push('\t'); i += 2; }
                b'/' => { out.push('/'); i += 2; }
                b'u' if i + 5 < bytes.len() => {
                    if let Ok(code) = u32::from_str_radix(&after[i + 2..i + 6], 16) {
                        if let Some(ch) = char::from_u32(code) {
                            out.push(ch);
                        }
                    }
                    i += 6;
                }
                _ => { out.push(bytes[i + 1] as char); i += 2; }
            }
        } else if bytes[i] == b'"' {
            break;
        } else {
            let ch = after[i..].chars().next().unwrap();
            out.push(ch);
            i += ch.len_utf8();
        }
    }
    out
}

fn json_is_attack_flag(line: &str) -> Option<bool> {
    if let Some(pos) = line.find("\"is_attack\"") {
        let after = &line[pos + 11..];
        if let Some(colon) = after.find(':') {
            let v = after[colon + 1..].trim_start();
            if v.starts_with("true") || v.starts_with('1') {
                return Some(true);
            }
            if v.starts_with("false") || v.starts_with('0') {
                return Some(false);
            }
        }
    }
    None
}

fn cmd_calibrate(args: &[String]) {
    let mut benign_path: Option<String> = None;
    let mut attacks_path: Option<String> = None;
    let mut out_path: Option<String> = None;
    let mut model_path: Option<String> = None;
    let mut fpr_budget: f64 = 0.005;
    let mut watch_budget: f64 = 0.02;
    let mut dag_boost: f32 = 0.05;

    let mut i = 0;
    while i < args.len() {
        match args[i].as_str() {
            "--benign" if i + 1 < args.len() => { benign_path = Some(args[i + 1].clone()); i += 2; }
            "--attacks" if i + 1 < args.len() => { attacks_path = Some(args[i + 1].clone()); i += 2; }
            "--out" if i + 1 < args.len() => { out_path = Some(args[i + 1].clone()); i += 2; }
            "--model" if i + 1 < args.len() => { model_path = Some(args[i + 1].clone()); i += 2; }
            "--fpr-budget" if i + 1 < args.len() => {
                fpr_budget = args[i + 1].parse().unwrap_or(0.005);
                i += 2;
            }
            "--watch-budget" if i + 1 < args.len() => {
                watch_budget = args[i + 1].parse().unwrap_or(0.02);
                i += 2;
            }
            "--dag-boost" if i + 1 < args.len() => {
                dag_boost = args[i + 1].parse().unwrap_or(0.05);
                i += 2;
            }
            "-h" | "--help" => { print_usage(); return; }
            other => {
                eprintln!("error: unknown or incomplete argument '{}'", other);
                process::exit(2);
            }
        }
    }
    let Some(bp) = benign_path else {
        eprintln!("error: `calibrate` requires --benign <shadow.jsonl>");
        process::exit(2);
    };

    let guard = load_guard(model_path.as_deref());
    let raw_benign = std::fs::read_to_string(&bp).unwrap_or_else(|e| {
        eprintln!("error: failed reading '{}': {}", bp, e);
        process::exit(2);
    });

    let mut benign_total = 0usize;
    let mut benign_det_blocks = 0usize;
    let mut benign_default_blocks = 0usize;
    let mut ml_scores: Vec<f32> = Vec::new();
    let mut benign_rows: Vec<(String, String, String, String)> = Vec::new();

    for line in raw_benign.lines() {
        let lt = line.trim();
        if lt.is_empty() { continue; }
        if json_is_attack_flag(lt) == Some(true) { continue; }
        let m = { let s = extract_json_str_field(lt, "method"); if s.is_empty() { "GET".to_string() } else { s } };
        let p = { let s = extract_json_str_field(lt, "path"); if s.is_empty() { "/".to_string() } else { s } };
        let h = extract_json_str_field(lt, "headers");
        let b = extract_json_str_field(lt, "body");
        let v = guard.evaluate(&m, &p, &h, &b);
        benign_total += 1;
        if v.action == SyntaxAction::Block403 {
            benign_default_blocks += 1;
        }
        if v.deterministic && v.action == SyntaxAction::Block403 {
            benign_det_blocks += 1;
        } else {
            ml_scores.push(v.calibrated_score);
        }
        benign_rows.push((m, p, h, b));
    }

    if benign_total == 0 {
        eprintln!("error: zero benign rows found in '{}'", bp);
        process::exit(2);
    }

    ml_scores.sort_by(|a, b| a.partial_cmp(b).unwrap());
    let allowed_ml_fp = ((benign_total as f64) * fpr_budget).floor() as usize;
    let allowed_ml_fp = allowed_ml_fp.saturating_sub(benign_det_blocks);
    let block_th = if allowed_ml_fp >= ml_scores.len() {
        guard.weights.block_threshold()
    } else {
        let idx = ml_scores.len().saturating_sub(allowed_ml_fp + 1);
        (ml_scores[idx] + 0.002).clamp(guard.weights.block_threshold(), 0.9995)
    };

    let allowed_watch = ((benign_total as f64) * watch_budget.max(fpr_budget)).floor() as usize;
    let watch_th = if allowed_watch >= ml_scores.len() {
        guard.weights.watch_threshold().min(block_th)
    } else {
        let idx = ml_scores.len().saturating_sub(allowed_watch + 1);
        (ml_scores[idx] + 0.001).clamp(guard.weights.watch_threshold(), block_th)
    };

    let cal = CalibrationOverlay {
        block_threshold: block_th,
        watch_threshold: watch_th,
        dag_obfuscation_boost: dag_boost.clamp(0.0, 0.25),
    };
    let cal_guard = guard.clone().with_calibration(cal);
    let mut cal_benign_blocks = 0usize;
    for (m, p, h, b) in &benign_rows {
        if cal_guard.evaluate(m, p, h, b).action == SyntaxAction::Block403 {
            cal_benign_blocks += 1;
        }
    }

    println!("FastSyntax In-Domain Calibration Summary");
    println!("  Benign shadow rows : {}", benign_total);
    println!("  Target FPR budget  : {:.3}%", fpr_budget * 100.0);
    println!("  Default threshold  : block={:.4} watch={:.4}", guard.weights.block_threshold(), guard.weights.watch_threshold());
    println!("  Calibrated overlay : block={:.4} watch={:.4} dag_boost={:.3}", cal.block_threshold, cal.watch_threshold, cal.dag_obfuscation_boost);
    println!(
        "  Benign FPR         : {}/{} ({:.2}%) -> {}/{} ({:.2}%) [det floor: {}]",
        benign_default_blocks, benign_total, (benign_default_blocks as f64 / benign_total as f64) * 100.0,
        cal_benign_blocks, benign_total, (cal_benign_blocks as f64 / benign_total as f64) * 100.0,
        benign_det_blocks
    );

    if let Some(ap) = attacks_path {
        let raw_atk = std::fs::read_to_string(&ap).unwrap_or_else(|e| {
            eprintln!("error: failed reading '{}': {}", ap, e);
            process::exit(2);
        });
        let mut atk_total = 0usize;
        let mut def_blk = 0usize;
        let mut cal_blk = 0usize;
        for line in raw_atk.lines() {
            let lt = line.trim();
            if lt.is_empty() { continue; }
            if json_is_attack_flag(lt) == Some(false) { continue; }
            let m = { let s = extract_json_str_field(lt, "method"); if s.is_empty() { "GET".to_string() } else { s } };
            let p = { let s = extract_json_str_field(lt, "path"); if s.is_empty() { "/".to_string() } else { s } };
            let h = extract_json_str_field(lt, "headers");
            let b = extract_json_str_field(lt, "body");
            atk_total += 1;
            if guard.evaluate(&m, &p, &h, &b).action == SyntaxAction::Block403 { def_blk += 1; }
            if cal_guard.evaluate(&m, &p, &h, &b).action == SyntaxAction::Block403 { cal_blk += 1; }
        }
        if atk_total > 0 {
            println!(
                "  Attack Recall      : {}/{} ({:.2}%) -> {}/{} ({:.2}%)",
                def_blk, atk_total, (def_blk as f64 / atk_total as f64) * 100.0,
                cal_blk, atk_total, (cal_blk as f64 / atk_total as f64) * 100.0
            );
        }
    }

    if let Some(op) = out_path {
        std::fs::write(&op, cal.to_json()).unwrap_or_else(|e| {
            eprintln!("error: failed writing '{}': {}", op, e);
            process::exit(2);
        });
        println!("  Saved overlay to   : {}", op);
    }
}

fn main() {
    let args: Vec<String> = env::args().collect();
    if args.len() < 2 {
        print_usage();
        return;
    }
    match args[1].as_str() {
        "demo" => cmd_demo(&args[2..]),
        "score" => cmd_score(&args[2..]),
        "calibrate" => cmd_calibrate(&args[2..]),
        "inspect" => cmd_inspect(&args[2..]),
        "bench" => cmd_bench(&args[2..]),
        "-h" | "--help" | "help" => print_usage(),
        "-V" | "--version" => println!("fastsyntax {}", env!("CARGO_PKG_VERSION")),
        other => {
            eprintln!("error: unknown subcommand '{}'\n", other);
            print_usage();
            process::exit(2);
        }
    }
}
