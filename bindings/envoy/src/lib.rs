//! Native Envoy Dynamic Module (`libfastsyntax_envoy.so`) for Envoy 1.34+.
//!
//! Runs FastSyntax in-process on Envoy worker threads via Envoy's frozen Dynamic Modules C-ABI,
//! avoiding Proxy-Wasm VM overhead (~230-431 MiB) and external gRPC `ext_authz` network hops.
//!
//! Filter config string (passed via Envoy YAML `filter_config`):
//! - `""` or `"block"`      : inline blocking mode (returns HTTP 403 on Block403 verdicts)
//! - `"watch"`              : non-blocking watch-only mode (adds `x-fastsyntax-*` headers, never blocks)

use std::sync::Arc;

use envoy_proxy_dynamic_modules_rust_sdk::*;
use fastsyntax::{FastSyntaxGuard, RequestContext, SyntaxAction};

/// Immutable per-route filter configuration shared lock-free across all Envoy worker threads.
struct FastSyntaxFilterConfig {
    guard: Arc<FastSyntaxGuard>,
    watch_only: bool,
}

impl<EC: EnvoyHttpFilterConfig, EHF: EnvoyHttpFilter> HttpFilterConfig<EC, EHF>
    for FastSyntaxFilterConfig
{
    fn new_http_filter(&mut self, _envoy_filter_config: &mut EC) -> Box<dyn HttpFilter<EHF>> {
        Box::new(FastSyntaxHttpFilter {
            guard: Arc::clone(&self.guard),
            watch_only: self.watch_only,
            method: String::new(),
            path: String::new(),
            headers_flat: String::new(),
            body_buf: Vec::new(),
            evaluated: false,
        })
    }
}

/// Per-stream HTTP filter instance.
struct FastSyntaxHttpFilter {
    guard: Arc<FastSyntaxGuard>,
    watch_only: bool,
    method: String,
    path: String,
    headers_flat: String,
    body_buf: Vec<u8>,
    evaluated: bool,
}

const MAX_BUFFERED_BODY_BYTES: usize = 128 * 1024;

impl FastSyntaxHttpFilter {
    fn evaluate_and_enforce<EHF: EnvoyHttpFilter>(&mut self, envoy_filter: &mut EHF) -> bool {
        if self.evaluated {
            return true;
        }
        self.evaluated = true;

        let body_str = String::from_utf8_lossy(&self.body_buf);
        let verdict = self.guard.evaluate_with_context(
            &self.method,
            &self.path,
            &self.headers_flat,
            &body_str,
            RequestContext {
                watch_only: self.watch_only,
            },
        );

        let action_label = match verdict.action {
            SyntaxAction::Allow => "allow",
            SyntaxAction::Watch => "watch",
            SyntaxAction::Block403 => "block",
        };
        let score_str = format!("{:.4}", verdict.calibrated_score);
        envoy_filter.set_request_header("x-fastsyntax-action", action_label.as_bytes());
        envoy_filter.set_request_header("x-fastsyntax-score", score_str.as_bytes());
        envoy_filter.set_request_header("x-fastsyntax-family", verdict.top_family.as_bytes());

        if verdict.action == SyntaxAction::Block403 {
            let resp_body = format!(
                "{{\"error\":\"blocked_by_fastsyntax\",\"family\":\"{}\",\"score\":{:.4}}}",
                verdict.top_family, verdict.calibrated_score
            );
            envoy_filter.send_response(
                403,
                vec![
                    ("content-type", b"application/json"),
                    ("x-fastsyntax-action", b"block"),
                ],
                Some(resp_body.as_bytes()),
            );
            return false;
        }
        true
    }
}

impl<EHF: EnvoyHttpFilter> HttpFilter<EHF> for FastSyntaxHttpFilter {
    fn on_request_headers(
        &mut self,
        envoy_filter: &mut EHF,
        end_of_stream: bool,
    ) -> abi::envoy_dynamic_module_type_on_http_filter_request_headers_status {
        self.method.clear();
        self.path.clear();
        self.headers_flat.clear();
        self.body_buf.clear();
        self.evaluated = false;

        for (k, v) in envoy_filter.get_request_headers() {
            let ks = String::from_utf8_lossy(k.as_slice());
            let vs = String::from_utf8_lossy(v.as_slice());
            match ks.as_ref() {
                ":method" => self.method = vs.into_owned(),
                ":path" => self.path = vs.into_owned(),
                k if k.starts_with(':') => {}
                _ => {
                    self.headers_flat.push_str(&ks);
                    self.headers_flat.push_str(": ");
                    self.headers_flat.push_str(&vs);
                    self.headers_flat.push_str("\r\n");
                }
            }
        }
        if self.method.is_empty() {
            self.method.push_str("GET");
        }
        if self.path.is_empty() {
            self.path.push('/');
        }

        if end_of_stream {
            if self.evaluate_and_enforce(envoy_filter) {
                abi::envoy_dynamic_module_type_on_http_filter_request_headers_status::Continue
            } else {
                abi::envoy_dynamic_module_type_on_http_filter_request_headers_status::StopIteration
            }
        } else {
            // Wait for request body chunks before deciding.
            abi::envoy_dynamic_module_type_on_http_filter_request_headers_status::StopIteration
        }
    }

    fn on_request_body(
        &mut self,
        envoy_filter: &mut EHF,
        end_of_stream: bool,
    ) -> abi::envoy_dynamic_module_type_on_http_filter_request_body_status {
        if !end_of_stream {
            return abi::envoy_dynamic_module_type_on_http_filter_request_body_status::StopIterationAndBuffer;
        }
        self.body_buf.clear();
        if let Some(chunks) = envoy_filter.get_buffered_request_body() {
            for chunk in chunks {
                let remaining = MAX_BUFFERED_BODY_BYTES.saturating_sub(self.body_buf.len());
                if remaining == 0 {
                    break;
                }
                let slice = chunk.as_slice();
                let take = slice.len().min(remaining);
                self.body_buf.extend_from_slice(&slice[..take]);
            }
        }
        if let Some(chunks) = envoy_filter.get_received_request_body() {
            for chunk in chunks {
                let remaining = MAX_BUFFERED_BODY_BYTES.saturating_sub(self.body_buf.len());
                if remaining == 0 {
                    break;
                }
                let slice = chunk.as_slice();
                let take = slice.len().min(remaining);
                self.body_buf.extend_from_slice(&slice[..take]);
            }
        }

        if self.evaluate_and_enforce(envoy_filter) {
            abi::envoy_dynamic_module_type_on_http_filter_request_body_status::Continue
        } else {
            abi::envoy_dynamic_module_type_on_http_filter_request_body_status::StopIterationAndBuffer
        }
    }
}

fn init() -> bool {
    true
}

fn new_http_filter_config_fn<EC: EnvoyHttpFilterConfig, EHF: EnvoyHttpFilter>(
    _envoy_filter_config: &mut EC,
    filter_name: &str,
    filter_config: &[u8],
) -> Option<Box<dyn HttpFilterConfig<EC, EHF>>> {
    if filter_name != "fastsyntax" {
        return None;
    }
    let cfg = std::str::from_utf8(filter_config).unwrap_or("").trim();
    let watch_only = cfg.eq_ignore_ascii_case("watch") || cfg.eq_ignore_ascii_case("watch_only");
    Some(Box::new(FastSyntaxFilterConfig {
        guard: Arc::new(FastSyntaxGuard::bundled()),
        watch_only,
    }))
}

declare_init_functions!(init, new_http_filter_config_fn);
