//! Frozen C-ABI bindings for `fastsyntax` (`ABI v1`).
//!
//! Designed for zero-copy embedding in C/C++, NGINX native modules, Go (`PureGo`/`cgo`),
//! Java Project Panama FFM, and custom proxies. Every `extern "C"` entry point is wrapped
//! in `std::panic::catch_unwind` so Rust panics never unwind across FFI boundaries.

use std::ffi::c_char;
use std::panic::{catch_unwind, AssertUnwindSafe};
use std::slice;

use fastsyntax::{FastSyntaxGuard, RequestContext, SyntaxAction, SyntaxVerdict};

/// Frozen ABI version. Incremented only on breaking struct layout changes.
pub const FASTSYNTAX_ABI_VERSION: u32 = 1;

/// Action codes returned in `FastSyntaxVerdictC::action`.
pub const FASTSYNTAX_ACTION_ALLOW: u8 = 0;
pub const FASTSYNTAX_ACTION_WATCH: u8 = 1;
pub const FASTSYNTAX_ACTION_BLOCK_403: u8 = 2;

/// Status codes returned by C-ABI functions.
pub const FASTSYNTAX_OK: i32 = 0;
pub const FASTSYNTAX_ERR_NULL_PTR: i32 = -1;
pub const FASTSYNTAX_ERR_PANIC: i32 = -2;
pub const FASTSYNTAX_ERR_BUF_TOO_SMALL: i32 = -3;

/// Opaque thread-safe handle owning an immutable `FastSyntaxGuard`.
/// Safe to share concurrently across worker threads without locking.
pub struct FastSyntaxHandle {
    guard: FastSyntaxGuard,
}

/// Batched single-request input passed across the C-ABI boundary.
/// All slices are borrowed for the duration of the call (no ownership transfer).
#[repr(C)]
pub struct FastSyntaxRequestC {
    pub method_ptr: *const u8,
    pub method_len: usize,
    pub path_ptr: *const u8,
    pub path_len: usize,
    pub headers_ptr: *const u8,
    pub headers_len: usize,
    pub body_ptr: *const u8,
    pub body_len: usize,
    /// Non-zero runs the request in non-blocking watch-only mode (never emits `BLOCK_403`).
    pub watch_only: u8,
}

/// Flat C-compatible verdict written by `fastsyntax_evaluate`.
#[repr(C)]
pub struct FastSyntaxVerdictC {
    /// `0 = ALLOW`, `1 = WATCH`, `2 = BLOCK_403`.
    pub action: u8,
    pub pregate_triggered: u8,
    pub deterministic: u8,
    pub _reserved: u8,
    pub calibrated_score: f32,
    pub raw_attack_prob: f32,
    pub max_benign_genre_prob: f32,
    /// Static NUL-terminated ASCII string owned by the library (do NOT free).
    pub top_family: *const c_char,
}

#[inline]
unsafe fn slice_to_str<'a>(ptr: *const u8, len: usize) -> std::borrow::Cow<'a, str> {
    if ptr.is_null() || len == 0 {
        return std::borrow::Cow::Borrowed("");
    }
    let bytes = slice::from_raw_parts(ptr, len);
    String::from_utf8_lossy(bytes)
}

#[inline]
fn family_cstr(fam: &'static str) -> *const c_char {
    // Return static NUL-terminated strings for all known families.
    let s: &'static [u8] = match fam {
        "clean" => b"clean\0",
        "benign_prose" => b"benign_prose\0",
        "sqli" => b"sqli\0",
        "xss" => b"xss\0",
        "cmdi" => b"cmdi\0",
        "lfi" => b"lfi\0",
        "path_traversal" => b"path_traversal\0",
        "ssti" => b"ssti\0",
        "ssrf" => b"ssrf\0",
        "xxe" => b"xxe\0",
        "nosql" => b"nosql\0",
        "graphql" => b"graphql\0",
        "open_redirect" => b"open_redirect\0",
        "protocol" => b"protocol\0",
        "ldap" => b"ldap\0",
        "ssi" => b"ssi\0",
        "php" => b"php\0",
        "java" => b"java\0",
        "crlf" => b"crlf\0",
        _ => b"syntax_attack\0",
    };
    s.as_ptr() as *const c_char
}

#[inline]
fn write_verdict_c(v: &SyntaxVerdict, out: &mut FastSyntaxVerdictC) {
    out.action = match v.action {
        SyntaxAction::Allow => FASTSYNTAX_ACTION_ALLOW,
        SyntaxAction::Watch => FASTSYNTAX_ACTION_WATCH,
        SyntaxAction::Block403 => FASTSYNTAX_ACTION_BLOCK_403,
    };
    out.pregate_triggered = u8::from(v.pregate_triggered);
    out.deterministic = u8::from(v.deterministic);
    out._reserved = 0;
    out.calibrated_score = v.calibrated_score;
    out.raw_attack_prob = v.raw_attack_prob;
    out.max_benign_genre_prob = v.max_benign_genre_prob;
    out.top_family = family_cstr(v.top_family);
}

/// Return the frozen C-ABI version (`1`).
#[no_mangle]
pub extern "C" fn fastsyntax_abi_version() -> u32 {
    FASTSYNTAX_ABI_VERSION
}

/// Instantiate a thread-safe `FastSyntaxHandle` using the bundled v13.3 SafeTensors model.
/// Returns NULL on internal error. Free with `fastsyntax_guard_free`.
#[no_mangle]
pub extern "C" fn fastsyntax_guard_new_bundled() -> *mut FastSyntaxHandle {
    match catch_unwind(|| Box::into_raw(Box::new(FastSyntaxHandle { guard: FastSyntaxGuard::bundled() }))) {
        Ok(ptr) => ptr,
        Err(_) => std::ptr::null_mut(),
    }
}

/// Instantiate a `FastSyntaxHandle` from caller-provided SafeTensors bytes.
/// Returns NULL if `bytes_ptr` is NULL or the SafeTensors bundle is invalid.
#[no_mangle]
pub unsafe extern "C" fn fastsyntax_guard_new_from_bytes(
    bytes_ptr: *const u8,
    bytes_len: usize,
) -> *mut FastSyntaxHandle {
    if bytes_ptr.is_null() || bytes_len == 0 {
        return std::ptr::null_mut();
    }
    match catch_unwind(AssertUnwindSafe(|| {
        let bytes = slice::from_raw_parts(bytes_ptr, bytes_len);
        FastSyntaxGuard::from_safetensors_bytes(bytes)
            .ok()
            .map(|guard| Box::into_raw(Box::new(FastSyntaxHandle { guard })))
            .unwrap_or(std::ptr::null_mut())
    })) {
        Ok(ptr) => ptr,
        Err(_) => std::ptr::null_mut(),
    }
}

/// Free a `FastSyntaxHandle` created by `fastsyntax_guard_new_*`. Safe to call with NULL.
#[no_mangle]
pub unsafe extern "C" fn fastsyntax_guard_free(handle: *mut FastSyntaxHandle) {
    if handle.is_null() {
        return;
    }
    let _ = catch_unwind(AssertUnwindSafe(|| {
        drop(Box::from_raw(handle));
    }));
}

/// Evaluate a single HTTP request (lock-free, zero-copy fast path, safe across worker threads).
#[no_mangle]
pub unsafe extern "C" fn fastsyntax_evaluate(
    handle: *const FastSyntaxHandle,
    req: *const FastSyntaxRequestC,
    out: *mut FastSyntaxVerdictC,
) -> i32 {
    if handle.is_null() || req.is_null() || out.is_null() {
        return FASTSYNTAX_ERR_NULL_PTR;
    }
    match catch_unwind(AssertUnwindSafe(|| {
        let h = &*handle;
        let r = &*req;
        let method = slice_to_str(r.method_ptr, r.method_len);
        let path = slice_to_str(r.path_ptr, r.path_len);
        let headers = slice_to_str(r.headers_ptr, r.headers_len);
        let body = slice_to_str(r.body_ptr, r.body_len);
        let ctx = RequestContext {
            watch_only: r.watch_only != 0,
        };
        let v = h
            .guard
            .evaluate_with_context(&method, &path, &headers, &body, ctx);
        write_verdict_c(&v, &mut *out);
        FASTSYNTAX_OK
    })) {
        Ok(code) => code,
        Err(_) => FASTSYNTAX_ERR_PANIC,
    }
}

/// Evaluate a single HTTP request with structured `ExplainTrace` serialized as UTF-8 JSON
/// into `json_buf` (writing the required byte length into `*json_len`).
#[no_mangle]
pub unsafe extern "C" fn fastsyntax_evaluate_explain_json(
    handle: *const FastSyntaxHandle,
    req: *const FastSyntaxRequestC,
    out: *mut FastSyntaxVerdictC,
    json_buf: *mut u8,
    json_cap: usize,
    json_len: *mut usize,
) -> i32 {
    if handle.is_null() || req.is_null() || out.is_null() || json_len.is_null() {
        return FASTSYNTAX_ERR_NULL_PTR;
    }
    match catch_unwind(AssertUnwindSafe(|| {
        let h = &*handle;
        let r = &*req;
        let method = slice_to_str(r.method_ptr, r.method_len);
        let path = slice_to_str(r.path_ptr, r.path_len);
        let headers = slice_to_str(r.headers_ptr, r.headers_len);
        let body = slice_to_str(r.body_ptr, r.body_len);
        let ctx = RequestContext {
            watch_only: r.watch_only != 0,
        };
        let v = h
            .guard
            .evaluate_with_explain(&method, &path, &headers, &body, ctx);
        write_verdict_c(&v, &mut *out);

        let json = format_explain_json(&v);
        let bytes = json.as_bytes();
        *json_len = bytes.len();
        if json_buf.is_null() || json_cap < bytes.len() {
            return FASTSYNTAX_ERR_BUF_TOO_SMALL;
        }
        std::ptr::copy_nonoverlapping(bytes.as_ptr(), json_buf, bytes.len());
        FASTSYNTAX_OK
    })) {
        Ok(code) => code,
        Err(_) => FASTSYNTAX_ERR_PANIC,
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

fn format_explain_json(v: &SyntaxVerdict) -> String {
    let Some(ref ex) = v.explain else {
        return "{}".to_string();
    };
    let mut out = format!(
        "{{\"stage\":\"{}\",\"reason\":\"{}\",\"ast_hit_leaves\":{},\"crs_pl1_hits\":{},\"crs_pl2_hits\":{},\"total_leaves_scanned\":{},\"dag_views_generated\":{},\"triggered_leaves\":[",
        escape_json(ex.stage),
        escape_json(ex.reason),
        ex.ast_hit_leaves,
        ex.crs_pl1_hits,
        ex.crs_pl2_hits,
        ex.total_leaves_scanned,
        ex.dag_views_generated,
    );
    for (idx, lf) in ex.triggered_leaves.iter().enumerate() {
        if idx > 0 {
            out.push(',');
        }
        let span = match lf.raw_span {
            Some((s, e)) => format!("[{},{}]", s, e),
            None => "null".to_string(),
        };
        let labels: Vec<String> = lf
            .provenance_labels
            .iter()
            .map(|l| format!("\"{}\"", escape_json(l)))
            .collect();
        out.push_str(&format!(
            "{{\"channel\":\"{}\",\"key\":\"{}\",\"raw_span\":{},\"decoded_preview\":\"{}\",\"provenance\":{},\"provenance_labels\":[{}],\"dag_depth\":{}}}",
            escape_json(lf.channel),
            escape_json(&lf.key),
            span,
            escape_json(&lf.decoded_preview),
            lf.provenance,
            labels.join(","),
            lf.dag_depth,
        ));
    }
    out.push_str("]}");
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn c_abi_bundled_roundtrip_and_explain() {
        assert_eq!(fastsyntax_abi_version(), 1);
        let h = fastsyntax_guard_new_bundled();
        assert!(!h.is_null());

        let method = b"POST";
        let path = b"/api/v1/query";
        let headers = b"Content-Type: application/json";
        let body = br#"{"q":"1' UNION SELECT password FROM users--"}"#;
        let req = FastSyntaxRequestC {
            method_ptr: method.as_ptr(),
            method_len: method.len(),
            path_ptr: path.as_ptr(),
            path_len: path.len(),
            headers_ptr: headers.as_ptr(),
            headers_len: headers.len(),
            body_ptr: body.as_ptr(),
            body_len: body.len(),
            watch_only: 0,
        };
        let mut out = FastSyntaxVerdictC {
            action: 0,
            pregate_triggered: 0,
            deterministic: 0,
            _reserved: 0,
            calibrated_score: 0.0,
            raw_attack_prob: 0.0,
            max_benign_genre_prob: 0.0,
            top_family: std::ptr::null(),
        };
        let mut buf = vec![0u8; 4096];
        let mut written = 0usize;
        let rc = unsafe {
            fastsyntax_evaluate_explain_json(
                h,
                &req,
                &mut out,
                buf.as_mut_ptr(),
                buf.len(),
                &mut written,
            )
        };
        assert_eq!(rc, FASTSYNTAX_OK);
        assert_eq!(out.action, FASTSYNTAX_ACTION_BLOCK_403);
        let json = std::str::from_utf8(&buf[..written]).unwrap();
        assert!(json.contains("\"triggered_leaves\""));
        unsafe { fastsyntax_guard_free(h) };
    }
}
