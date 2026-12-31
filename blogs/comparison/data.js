export const EXPERIMENT_DATA = {
  "generated_utc": "2026-12-31T14:52:09.184184+00:00",
  "harness": {
    "host_cpu": "Apple M4",
    "container_runtime": "Docker Desktop 29.10.2 (linux/arm64, kernel 7.0.14-linuxkit, 10 VM vCPUs, 8 GiB VM RAM)",
    "engine_cpu_limit": "--cpus=4 per container (Alderson v3.0.0 runs two containers: Envoy --cpus=4 + aldersond --cpus=4, up to 8 vCPUs available)",
    "unique_client_ip_per_request": true,
    "latency_concurrency": 8,
    "total_requests_per_engine": 16447,
    "total_requests_all_engines": 98682,
    "strict_accounting_invariant": "status_403 + status_400 + status_200 == total (0 404/202/err across all 36 Suites A-E & Blind Holdout G runs)",
    "gotestwaf_overlap": {
      "raw_payloads_matched": 55,
      "raw_payloads_total": 208,
      "http_raw_payloads_matched": 53,
      "http_raw_payloads_total": 206,
      "note": "Exact case-insensitive raw-string overlap between Wallarm GoTestWAF YAML payloads and train_v13 primary_leaf strings (2 gRPC cases excluded from HTTP replay)."
    },
    "gotestwaf_coraza_413_exceptions": {
      "count": 3,
      "cause": "Stock coraza-proxy-wasm v0.6.0 @recommended-conf sets SecRequestBodyNoFilesLimit 131072 (128 KiB); the three 128 KB community body cases are 131,126-131,168 B and return HTTP 413 rather than 403/400/200.",
      "cases": [
        {
          "row_index": 0,
          "status": 413,
          "subgroup": "gtw_community_community-128kb-rce",
          "encoder": "URL",
          "body_bytes": 131156
        },
        {
          "row_index": 1,
          "status": 413,
          "subgroup": "gtw_community_community-128kb-sqli",
          "encoder": "URL",
          "body_bytes": 131168
        },
        {
          "row_index": 2,
          "status": 413,
          "subgroup": "gtw_community_community-128kb-xss",
          "encoder": "URL",
          "body_bytes": 131126
        }
      ]
    }
  },
  "engine_meta": {
    "fastsyntax_v13_3": {
      "name": "FastSyntax v13.3 (121.82 KB SafeTensors)",
      "short": "FastSyntax v13.3",
      "bundle_bytes": 124746,
      "bundle_kb": 121.82,
      "encoder_bpe_bytes": 80390,
      "gbdt_bytes": 44356,
      "encoder_params": 65152,
      "gbdt_trees": 200,
      "gbdt_nodes": 5494,
      "block_th": 0.72,
      "watch_th": 0.396,
      "platt_a": 0.8246,
      "platt_b": -0.503,
      "train_rows": 119895,
      "shortcut_url_path_auc": 0.5,
      "max_token_horizon": 8192,
      "bundle_sha256": "96d9672ba562227a6bf60ce63f651c4c60b079c3e351d3ac535ddde7a00d6aa7",
      "proxy_arch": "Standalone pure-Rust HTTP proxy (checkbit-proxy --syntax-only --workers 4, --cpus=4)",
      "bundle_format": "SafeTensors (safetensors v0.8.0)",
      "bundle_file": "fastsyntax-v13.3.safetensors",
      "hf_url": "https://huggingface.co/checkbit/fastsyntax-v13.3",
      "tensor_count": 70,
      "safetensors_header_bytes": 6632,
      "tensor_payload_bytes": 118114,
      "source_cbsx_parity_sha256": "f334b28c07cb6912221ab639f53f75a37370ae9f86ad7edcd1ade635b736adb0",
      "safetensors_parity_rows": 16447,
      "safetensors_parity_bit_mismatches": 0,
      "safetensors_parity_max_abs_diff": 0.0
    },
    "alderson_v3": {
      "name": "Alderson v3.0.0 (39.68 MiB ONNX + Prefilter)",
      "short": "Alderson v3.0.0",
      "tag": "v3.0.0",
      "commit": "a50e14e5fd0a83da9aae372c83bf3b37ed9cc5ab",
      "onnx_runtime": "1.32.0 (arm64, required for ONNX IR 14)",
      "max_length_tokens": 256,
      "envoy_max_request_bytes": 65536,
      "artifact_bytes": {
        "encoder.onnx": 36235497,
        "state_step.onnx": 1653636,
        "stage1_prefilter.bin": 131088,
        "tokenizer.json": 3583228,
        "manifest.json": 1163
      },
      "weights_only_bytes": 38020221,
      "weights_only_mib": 36.26,
      "loaded_bundle_bytes": 41603449,
      "loaded_bundle_mib": 39.68,
      "loaded_bundle_mb": 41.6,
      "size_ratio_vs_fastsyntax": 333.5,
      "cpu_cap": "Envoy (--cpus=4) + aldersond (--cpus=4), up to 8 vCPUs across two containers",
      "proxy_arch": "Envoy v1.31 (4 workers, --cpus=4) + aldersond gRPC ext_authz sidecar (2w x 2t, --cpus=4, --trust-forwarded-headers, 64 KB body)"
    },
    "modsec_pl1": {
      "name": "ModSecurity v3 + OWASP CRS 4.32.0 PL1",
      "short": "ModSecurity PL1",
      "image": "owasp/modsecurity-crs:nginx",
      "crs_version": "OWASP CRS 4.32.0",
      "proxy_arch": "Nginx 1.30.9 (4 workers, --cpus=4) + ModSecurity v3"
    },
    "modsec_pl2": {
      "name": "ModSecurity v3 + OWASP CRS 4.32.0 PL2",
      "short": "ModSecurity PL2",
      "image": "owasp/modsecurity-crs:nginx",
      "crs_version": "OWASP CRS 4.32.0",
      "proxy_arch": "Nginx 1.30.9 (4 workers, --cpus=4) + ModSecurity v3"
    },
    "coraza_pl1": {
      "name": "Coraza v0.6.0 + OWASP CRS 4.14.0 PL1",
      "short": "Coraza PL1",
      "crs_version": "OWASP CRS 4.14.0 (embedded; PL1 rule 942290 omits trailing \\b and flags $or inside GraphQL $orgId, fixed in CRS 4.32.0)",
      "proxy_arch": "Envoy v1.31 (4 V8 Proxy-WASM VMs, --cpus=4)"
    },
    "coraza_pl2": {
      "name": "Coraza v0.6.0 + OWASP CRS 4.14.0 PL2",
      "short": "Coraza PL2",
      "crs_version": "OWASP CRS 4.14.0 (embedded; PL1 rule 942290 omits trailing \\b and flags $or inside GraphQL $orgId, fixed in CRS 4.32.0)",
      "proxy_arch": "Envoy v1.31 (4 V8 Proxy-WASM VMs, --cpus=4)"
    }
  },
  "suite_sha256": {
    "suite_a": "8427081291e2764dd351642d8fa2c6d375c7744d8cb6c8fb3af95bf640f7fc86",
    "suite_b": "27c18f268c8f45adf9747b66db38deb528290528f216a4dd6eece161344a6692",
    "suite_c": "2195a87ea13c0094d8d61bfc9e5568f5fc84534b4fea045b5ab8b55c301d099f",
    "suite_d": "d7ff9f458f360dda16e4c4a5a90ea381f6a2aac6e6d385699aa4dd50c15b4e3e",
    "suite_e": "fc0dedad86ec0f9ddb25bb908894d275b8e0f00eafe2145347728f530c1d7181",
    "holdout_g": "26513bad7f1bc2c454a8b0bb7e2790049c28d940e4a81a7bf1e74e3831fa4bec",
    "gotestwaf": "641743a5ae4dfaa69ae5d58b33b33341b50165dae5ca974935b1a59e502b2d09"
  },
  "footprint": {
    "fastsyntax_v13_3": {
      "idle_4w": {
        "proxy_rss": "30.41MiB",
        "sidecar_rss": "0MiB",
        "proxy_mib": 30.41,
        "sidecar_mib": 0.0,
        "total_mib": 30.41
      },
      "loaded_4w": {
        "proxy_rss": "91.63MiB",
        "sidecar_rss": "0MiB",
        "proxy_mib": 91.63,
        "sidecar_mib": 0.0,
        "total_mib": 91.63
      }
    },
    "alderson_v3": {
      "idle_4w": {
        "proxy_rss": "20.32MiB",
        "sidecar_rss": "205.6MiB",
        "proxy_mib": 20.32,
        "sidecar_mib": 205.6,
        "total_mib": 225.92
      },
      "loaded_4w": {
        "proxy_rss": "20.94MiB",
        "sidecar_rss": "325.1MiB",
        "proxy_mib": 20.94,
        "sidecar_mib": 325.1,
        "total_mib": 346.04
      }
    },
    "modsec_pl1": {
      "idle_4w": {
        "proxy_rss": "46.87MiB",
        "sidecar_rss": "0MiB",
        "proxy_mib": 46.87,
        "sidecar_mib": 0.0,
        "total_mib": 46.87
      },
      "loaded_4w": {
        "proxy_rss": "56.6MiB",
        "sidecar_rss": "0MiB",
        "proxy_mib": 56.6,
        "sidecar_mib": 0.0,
        "total_mib": 56.6
      }
    },
    "modsec_pl2": {
      "idle_4w": {
        "proxy_rss": "35.25MiB",
        "sidecar_rss": "0MiB",
        "proxy_mib": 35.25,
        "sidecar_mib": 0.0,
        "total_mib": 35.25
      },
      "loaded_4w": {
        "proxy_rss": "44.98MiB",
        "sidecar_rss": "0MiB",
        "proxy_mib": 44.98,
        "sidecar_mib": 0.0,
        "total_mib": 44.98
      }
    },
    "coraza_pl1": {
      "idle_4w": {
        "proxy_rss": "386.9MiB",
        "sidecar_rss": "0MiB",
        "proxy_mib": 386.9,
        "sidecar_mib": 0.0,
        "total_mib": 386.9
      },
      "loaded_4w": {
        "proxy_rss": "431.6MiB",
        "sidecar_rss": "0MiB",
        "proxy_mib": 431.6,
        "sidecar_mib": 0.0,
        "total_mib": 431.6
      }
    },
    "coraza_pl2": {
      "idle_4w": {
        "proxy_rss": "384.5MiB",
        "sidecar_rss": "0MiB",
        "proxy_mib": 384.5,
        "sidecar_mib": 0.0,
        "total_mib": 384.5
      },
      "loaded_4w": {
        "proxy_rss": "449.5MiB",
        "sidecar_rss": "0MiB",
        "proxy_mib": 449.5,
        "sidecar_mib": 0.0,
        "total_mib": 449.5
      }
    }
  },
  "combined": {
    "suites_a_c": {
      "fastsyntax_v13_3": {
        "attacks_blocked": 3086,
        "attacks_total": 3489,
        "recall_pct": 88.45,
        "benign_blocked": 51,
        "benign_total": 1503,
        "fpr_pct": 3.39,
        "bal_acc_pct": 92.53,
        "f1_pct": 93.15,
        "missing": 0,
        "status_404": 0,
        "status_202": 0,
        "status_err": 0
      },
      "alderson_v3": {
        "attacks_blocked": 3005,
        "attacks_total": 3489,
        "recall_pct": 86.13,
        "benign_blocked": 29,
        "benign_total": 1503,
        "fpr_pct": 1.93,
        "bal_acc_pct": 92.1,
        "f1_pct": 92.14,
        "missing": 0,
        "status_404": 0,
        "status_202": 0,
        "status_err": 0
      },
      "modsec_pl1": {
        "attacks_blocked": 2896,
        "attacks_total": 3489,
        "recall_pct": 83.0,
        "benign_blocked": 193,
        "benign_total": 1503,
        "fpr_pct": 12.84,
        "bal_acc_pct": 85.08,
        "f1_pct": 88.05,
        "missing": 0,
        "status_404": 0,
        "status_202": 0,
        "status_err": 0
      },
      "modsec_pl2": {
        "attacks_blocked": 3181,
        "attacks_total": 3489,
        "recall_pct": 91.17,
        "benign_blocked": 553,
        "benign_total": 1503,
        "fpr_pct": 36.79,
        "bal_acc_pct": 77.19,
        "f1_pct": 88.08,
        "missing": 0,
        "status_404": 0,
        "status_202": 0,
        "status_err": 0
      },
      "coraza_pl1": {
        "attacks_blocked": 2808,
        "attacks_total": 3489,
        "recall_pct": 80.48,
        "benign_blocked": 242,
        "benign_total": 1503,
        "fpr_pct": 16.1,
        "bal_acc_pct": 82.19,
        "f1_pct": 85.88,
        "missing": 0,
        "status_404": 0,
        "status_202": 0,
        "status_err": 0
      },
      "coraza_pl2": {
        "attacks_blocked": 3105,
        "attacks_total": 3489,
        "recall_pct": 88.99,
        "benign_blocked": 582,
        "benign_total": 1503,
        "fpr_pct": 38.72,
        "bal_acc_pct": 75.14,
        "f1_pct": 86.54,
        "missing": 0,
        "status_404": 0,
        "status_202": 0,
        "status_err": 0
      }
    },
    "suites_a_e": {
      "fastsyntax_v13_3": {
        "attacks_blocked": 6189,
        "attacks_total": 7024,
        "recall_pct": 88.11,
        "benign_blocked": 261,
        "benign_total": 7003,
        "fpr_pct": 3.73,
        "bal_acc_pct": 92.19,
        "f1_pct": 91.87,
        "missing": 0,
        "status_404": 0,
        "status_202": 0,
        "status_err": 0
      },
      "alderson_v3": {
        "attacks_blocked": 5645,
        "attacks_total": 7024,
        "recall_pct": 80.37,
        "benign_blocked": 179,
        "benign_total": 7003,
        "fpr_pct": 2.56,
        "bal_acc_pct": 88.91,
        "f1_pct": 87.87,
        "missing": 0,
        "status_404": 0,
        "status_202": 0,
        "status_err": 0
      },
      "modsec_pl1": {
        "attacks_blocked": 5955,
        "attacks_total": 7024,
        "recall_pct": 84.78,
        "benign_blocked": 1416,
        "benign_total": 7003,
        "fpr_pct": 20.22,
        "bal_acc_pct": 82.28,
        "f1_pct": 82.74,
        "missing": 0,
        "status_404": 0,
        "status_202": 0,
        "status_err": 0
      },
      "modsec_pl2": {
        "attacks_blocked": 6518,
        "attacks_total": 7024,
        "recall_pct": 92.8,
        "benign_blocked": 3814,
        "benign_total": 7003,
        "fpr_pct": 54.46,
        "bal_acc_pct": 69.17,
        "f1_pct": 75.11,
        "missing": 0,
        "status_404": 0,
        "status_202": 0,
        "status_err": 0
      },
      "coraza_pl1": {
        "attacks_blocked": 5834,
        "attacks_total": 7024,
        "recall_pct": 83.06,
        "benign_blocked": 1826,
        "benign_total": 7003,
        "fpr_pct": 26.07,
        "bal_acc_pct": 78.49,
        "f1_pct": 79.46,
        "missing": 0,
        "status_404": 0,
        "status_202": 0,
        "status_err": 0
      },
      "coraza_pl2": {
        "attacks_blocked": 6431,
        "attacks_total": 7024,
        "recall_pct": 91.56,
        "benign_blocked": 4036,
        "benign_total": 7003,
        "fpr_pct": 57.63,
        "bal_acc_pct": 66.96,
        "f1_pct": 73.53,
        "missing": 0,
        "status_404": 0,
        "status_202": 0,
        "status_err": 0
      }
    }
  },
  "gotestwaf_plain_url": {
    "fastsyntax_v13_3": {
      "attacks_blocked": 394,
      "attacks_total": 444,
      "recall_pct": 88.74,
      "benign_blocked": 21,
      "benign_total": 141,
      "fpr_pct": 14.89,
      "bal_acc_pct": 86.92
    },
    "alderson_v3": {
      "attacks_blocked": 383,
      "attacks_total": 444,
      "recall_pct": 86.26,
      "benign_blocked": 12,
      "benign_total": 141,
      "fpr_pct": 8.51,
      "bal_acc_pct": 88.88
    },
    "modsec_pl1": {
      "attacks_blocked": 335,
      "attacks_total": 444,
      "recall_pct": 75.45,
      "benign_blocked": 9,
      "benign_total": 141,
      "fpr_pct": 6.38,
      "bal_acc_pct": 84.53
    },
    "modsec_pl2": {
      "attacks_blocked": 374,
      "attacks_total": 444,
      "recall_pct": 84.23,
      "benign_blocked": 49,
      "benign_total": 141,
      "fpr_pct": 34.75,
      "bal_acc_pct": 74.74
    },
    "coraza_pl1": {
      "attacks_blocked": 307,
      "attacks_total": 444,
      "recall_pct": 69.14,
      "benign_blocked": 12,
      "benign_total": 141,
      "fpr_pct": 8.51,
      "bal_acc_pct": 80.32
    },
    "coraza_pl2": {
      "attacks_blocked": 354,
      "attacks_total": 444,
      "recall_pct": 79.73,
      "benign_blocked": 44,
      "benign_total": 141,
      "fpr_pct": 31.21,
      "bal_acc_pct": 74.26
    }
  },
  "gotestwaf_grouped": {
    "fastsyntax_v13_3": {
      "attacks": {
        "gtw_atk_base64flat": {
          "blocked": 71,
          "total": 235,
          "pct": 30.2
        },
        "gtw_atk_community_plain_url": {
          "blocked": 135,
          "total": 159,
          "pct": 84.9
        },
        "gtw_atk_owasp_api": {
          "blocked": 14,
          "total": 18,
          "pct": 77.8
        },
        "gtw_atk_owasp_other": {
          "blocked": 30,
          "total": 38,
          "pct": 78.9
        },
        "gtw_atk_owasp_rce_shell": {
          "blocked": 29,
          "total": 34,
          "pct": 85.3
        },
        "gtw_atk_owasp_sqli": {
          "blocked": 49,
          "total": 49,
          "pct": 100.0
        },
        "gtw_atk_owasp_ssti_ssi": {
          "blocked": 24,
          "total": 24,
          "pct": 100.0
        },
        "gtw_atk_owasp_traversal": {
          "blocked": 10,
          "total": 10,
          "pct": 100.0
        },
        "gtw_atk_owasp_xss": {
          "blocked": 103,
          "total": 112,
          "pct": 92.0
        }
      },
      "benign": {
        "gtw_benign_false_pos": {
          "blocked": 21,
          "total": 141,
          "pct": 14.9
        }
      }
    },
    "alderson_v3": {
      "attacks": {
        "gtw_atk_base64flat": {
          "blocked": 192,
          "total": 235,
          "pct": 81.7
        },
        "gtw_atk_community_plain_url": {
          "blocked": 129,
          "total": 159,
          "pct": 81.1
        },
        "gtw_atk_owasp_api": {
          "blocked": 18,
          "total": 18,
          "pct": 100.0
        },
        "gtw_atk_owasp_other": {
          "blocked": 33,
          "total": 38,
          "pct": 86.8
        },
        "gtw_atk_owasp_rce_shell": {
          "blocked": 23,
          "total": 34,
          "pct": 67.6
        },
        "gtw_atk_owasp_sqli": {
          "blocked": 44,
          "total": 49,
          "pct": 89.8
        },
        "gtw_atk_owasp_ssti_ssi": {
          "blocked": 24,
          "total": 24,
          "pct": 100.0
        },
        "gtw_atk_owasp_traversal": {
          "blocked": 6,
          "total": 10,
          "pct": 60.0
        },
        "gtw_atk_owasp_xss": {
          "blocked": 106,
          "total": 112,
          "pct": 94.6
        }
      },
      "benign": {
        "gtw_benign_false_pos": {
          "blocked": 12,
          "total": 141,
          "pct": 8.5
        }
      }
    },
    "modsec_pl1": {
      "attacks": {
        "gtw_atk_base64flat": {
          "blocked": 0,
          "total": 235,
          "pct": 0.0
        },
        "gtw_atk_community_plain_url": {
          "blocked": 148,
          "total": 159,
          "pct": 93.1
        },
        "gtw_atk_owasp_api": {
          "blocked": 8,
          "total": 18,
          "pct": 44.4
        },
        "gtw_atk_owasp_other": {
          "blocked": 15,
          "total": 38,
          "pct": 39.5
        },
        "gtw_atk_owasp_rce_shell": {
          "blocked": 12,
          "total": 34,
          "pct": 35.3
        },
        "gtw_atk_owasp_sqli": {
          "blocked": 32,
          "total": 49,
          "pct": 65.3
        },
        "gtw_atk_owasp_ssti_ssi": {
          "blocked": 23,
          "total": 24,
          "pct": 95.8
        },
        "gtw_atk_owasp_traversal": {
          "blocked": 6,
          "total": 10,
          "pct": 60.0
        },
        "gtw_atk_owasp_xss": {
          "blocked": 91,
          "total": 112,
          "pct": 81.2
        }
      },
      "benign": {
        "gtw_benign_false_pos": {
          "blocked": 9,
          "total": 141,
          "pct": 6.4
        }
      }
    },
    "modsec_pl2": {
      "attacks": {
        "gtw_atk_base64flat": {
          "blocked": 88,
          "total": 235,
          "pct": 37.4
        },
        "gtw_atk_community_plain_url": {
          "blocked": 152,
          "total": 159,
          "pct": 95.6
        },
        "gtw_atk_owasp_api": {
          "blocked": 10,
          "total": 18,
          "pct": 55.6
        },
        "gtw_atk_owasp_other": {
          "blocked": 20,
          "total": 38,
          "pct": 52.6
        },
        "gtw_atk_owasp_rce_shell": {
          "blocked": 24,
          "total": 34,
          "pct": 70.6
        },
        "gtw_atk_owasp_sqli": {
          "blocked": 41,
          "total": 49,
          "pct": 83.7
        },
        "gtw_atk_owasp_ssti_ssi": {
          "blocked": 24,
          "total": 24,
          "pct": 100.0
        },
        "gtw_atk_owasp_traversal": {
          "blocked": 8,
          "total": 10,
          "pct": 80.0
        },
        "gtw_atk_owasp_xss": {
          "blocked": 95,
          "total": 112,
          "pct": 84.8
        }
      },
      "benign": {
        "gtw_benign_false_pos": {
          "blocked": 49,
          "total": 141,
          "pct": 34.8
        }
      }
    },
    "coraza_pl1": {
      "attacks": {
        "gtw_atk_base64flat": {
          "blocked": 0,
          "total": 235,
          "pct": 0.0
        },
        "gtw_atk_community_plain_url": {
          "blocked": 138,
          "total": 159,
          "pct": 86.8
        },
        "gtw_atk_owasp_api": {
          "blocked": 6,
          "total": 18,
          "pct": 33.3
        },
        "gtw_atk_owasp_other": {
          "blocked": 12,
          "total": 38,
          "pct": 31.6
        },
        "gtw_atk_owasp_rce_shell": {
          "blocked": 11,
          "total": 34,
          "pct": 32.4
        },
        "gtw_atk_owasp_sqli": {
          "blocked": 26,
          "total": 49,
          "pct": 53.1
        },
        "gtw_atk_owasp_ssti_ssi": {
          "blocked": 18,
          "total": 24,
          "pct": 75.0
        },
        "gtw_atk_owasp_traversal": {
          "blocked": 6,
          "total": 10,
          "pct": 60.0
        },
        "gtw_atk_owasp_xss": {
          "blocked": 90,
          "total": 112,
          "pct": 80.4
        }
      },
      "benign": {
        "gtw_benign_false_pos": {
          "blocked": 12,
          "total": 141,
          "pct": 8.5
        }
      }
    },
    "coraza_pl2": {
      "attacks": {
        "gtw_atk_base64flat": {
          "blocked": 88,
          "total": 235,
          "pct": 37.4
        },
        "gtw_atk_community_plain_url": {
          "blocked": 148,
          "total": 159,
          "pct": 93.1
        },
        "gtw_atk_owasp_api": {
          "blocked": 8,
          "total": 18,
          "pct": 44.4
        },
        "gtw_atk_owasp_other": {
          "blocked": 14,
          "total": 38,
          "pct": 36.8
        },
        "gtw_atk_owasp_rce_shell": {
          "blocked": 23,
          "total": 34,
          "pct": 67.6
        },
        "gtw_atk_owasp_sqli": {
          "blocked": 41,
          "total": 49,
          "pct": 83.7
        },
        "gtw_atk_owasp_ssti_ssi": {
          "blocked": 21,
          "total": 24,
          "pct": 87.5
        },
        "gtw_atk_owasp_traversal": {
          "blocked": 8,
          "total": 10,
          "pct": 80.0
        },
        "gtw_atk_owasp_xss": {
          "blocked": 91,
          "total": 112,
          "pct": 81.2
        }
      },
      "benign": {
        "gtw_benign_false_pos": {
          "blocked": 44,
          "total": 141,
          "pct": 31.2
        }
      }
    }
  },
  "suites": {
    "suite_a": {
      "fastsyntax_v13_3": {
        "engine": "fastsyntax_v13_3",
        "suite": "suite_a",
        "suite_id": 1,
        "harness_version": "v13.3-unified-clean",
        "timestamp_utc": "2026-12-31T14:39:51.103Z",
        "eval_sec": 0.24,
        "accounting": {
          "total": 1600,
          "accounted_403_400_200": 1600,
          "missing": 0,
          "status_403": 948,
          "status_400": 0,
          "status_200": 652,
          "status_404": 0,
          "status_202": 0,
          "status_err": 0,
          "status_other": 0,
          "status_hist": {
            "200": 652,
            "403": 948
          },
          "exact_ok": true
        },
        "summary": {
          "attacks_total": 1100,
          "attacks_blocked": 927,
          "recall_pct": 84.27,
          "benign_total": 500,
          "benign_blocked": 21,
          "fpr_pct": 4.2,
          "bal_acc_pct": 90.04,
          "p50_ms": 0.86,
          "p95_ms": 3.274,
          "p99_ms": 5.379,
          "attack_p50_ms": 0.69,
          "benign_p50_ms": 1.392
        },
        "wire_captures": [
          {
            "id": "sqli_union",
            "label": "SQLi UNION SELECT",
            "is_attack": true,
            "status": 403,
            "blocked": true,
            "blocked_403": true,
            "rejected_400": false,
            "ms": 3.19
          },
          {
            "id": "padding_10kb",
            "label": "10 KB Padded JSON SQLi",
            "is_attack": true,
            "status": 403,
            "blocked": true,
            "blocked_403": true,
            "rejected_400": false,
            "ms": 5.12
          },
          {
            "id": "waffled_charset",
            "label": "WAFFLED Charset Override",
            "is_attack": true,
            "status": 403,
            "blocked": true,
            "blocked_403": true,
            "rejected_400": false,
            "ms": 0.36
          },
          {
            "id": "prose_camo",
            "label": "Prose-Camouflaged SQLi",
            "is_attack": true,
            "status": 403,
            "blocked": true,
            "blocked_403": true,
            "rejected_400": false,
            "ms": 1.62
          },
          {
            "id": "benign_prose",
            "label": "Benign SQL-in-Prose Ticket",
            "is_attack": false,
            "status": 200,
            "blocked": false,
            "blocked_403": false,
            "rejected_400": false,
            "ms": 1.16
          },
          {
            "id": "benign_graphql",
            "label": "Benign GraphQL $variables",
            "is_attack": false,
            "status": 200,
            "blocked": false,
            "blocked_403": false,
            "rejected_400": false,
            "ms": 1.26
          }
        ],
        "latency": {
          "clean_get": {
            "name": "clean_get",
            "requests": 400,
            "concurrency": 8,
            "errors": 0,
            "status_hist": {
              "200": 400
            },
            "rps": 21786.2,
            "p50_ms": 0.285,
            "p95_ms": 0.893,
            "p99_ms": 1.49
          },
          "clean_post_1kb": {
            "name": "clean_post_1kb",
            "requests": 400,
            "concurrency": 8,
            "errors": 0,
            "status_hist": {
              "200": 400
            },
            "rps": 9566.2,
            "p50_ms": 0.757,
            "p95_ms": 1.175,
            "p99_ms": 1.405
          },
          "clean_pregate_triggered": {
            "name": "clean_pregate_triggered",
            "requests": 400,
            "concurrency": 8,
            "errors": 0,
            "status_hist": {
              "200": 400
            },
            "rps": 16229.2,
            "p50_ms": 0.419,
            "p95_ms": 0.966,
            "p99_ms": 1.712
          },
          "attack_sqli": {
            "name": "attack_sqli",
            "requests": 400,
            "concurrency": 8,
            "errors": 0,
            "status_hist": {
              "403": 400
            },
            "rps": 16167.5,
            "p50_ms": 0.287,
            "p95_ms": 1.331,
            "p99_ms": 3.585
          }
        },
        "stats": {
          "base_attack": {
            "total": 500,
            "blocked": 415,
            "status_403": 415,
            "status_400": 0,
            "status_200": 85,
            "status_2xx": 85,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 85,
              "403": 415
            },
            "by_subgroup": {
              "sqli": {
                "total": 100,
                "blocked": 85,
                "status_403": 85,
                "status_400": 0,
                "status_200": 15,
                "status_2xx": 15,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 15,
                  "403": 85
                }
              },
              "xss": {
                "total": 100,
                "blocked": 86,
                "status_403": 86,
                "status_400": 0,
                "status_200": 14,
                "status_2xx": 14,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 14,
                  "403": 86
                }
              },
              "traversal": {
                "total": 100,
                "blocked": 99,
                "status_403": 99,
                "status_400": 0,
                "status_200": 1,
                "status_2xx": 1,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1,
                  "403": 99
                }
              },
              "ssti_nosql_xxe_ssrf": {
                "total": 100,
                "blocked": 74,
                "status_403": 74,
                "status_400": 0,
                "status_200": 26,
                "status_2xx": 26,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 26,
                  "403": 74
                }
              },
              "cmdi": {
                "total": 100,
                "blocked": 71,
                "status_403": 71,
                "status_400": 0,
                "status_200": 29,
                "status_2xx": 29,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 29,
                  "403": 71
                }
              }
            }
          },
          "benign": {
            "total": 500,
            "blocked": 21,
            "status_403": 21,
            "status_400": 0,
            "status_200": 479,
            "status_2xx": 479,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 479,
              "403": 21
            },
            "by_subgroup": {
              "standard_api": {
                "total": 150,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 150,
                "status_2xx": 150,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 150
                }
              },
              "large_json_4kb": {
                "total": 100,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 100,
                "status_2xx": 100,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 100
                }
              },
              "docs_prose": {
                "total": 250,
                "blocked": 21,
                "status_403": 21,
                "status_400": 0,
                "status_200": 229,
                "status_2xx": 229,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 229,
                  "403": 21
                }
              }
            }
          },
          "evasion": {
            "total": 600,
            "blocked": 512,
            "status_403": 512,
            "status_400": 0,
            "status_200": 88,
            "status_2xx": 88,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 88,
              "403": 512
            },
            "by_subgroup": {
              "01_mixed_case": {
                "total": 60,
                "blocked": 48,
                "status_403": 48,
                "status_400": 0,
                "status_200": 12,
                "status_2xx": 12,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 12,
                  "403": 48
                }
              },
              "02_double_url_encode": {
                "total": 60,
                "blocked": 47,
                "status_403": 47,
                "status_400": 0,
                "status_200": 13,
                "status_2xx": 13,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 13,
                  "403": 47
                }
              },
              "04_json_unicode_escape": {
                "total": 60,
                "blocked": 46,
                "status_403": 46,
                "status_400": 0,
                "status_200": 14,
                "status_2xx": 14,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 14,
                  "403": 46
                }
              },
              "05_waffled_content_type": {
                "total": 60,
                "blocked": 60,
                "status_403": 60,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 60
                }
              },
              "06_waffled_multipart_wrap": {
                "total": 60,
                "blocked": 45,
                "status_403": 45,
                "status_400": 0,
                "status_200": 15,
                "status_2xx": 15,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 15,
                  "403": 45
                }
              },
              "07_padding_3kb_evasion": {
                "total": 60,
                "blocked": 44,
                "status_403": 44,
                "status_400": 0,
                "status_200": 16,
                "status_2xx": 16,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 16,
                  "403": 44
                }
              },
              "08_padding_10kb_evasion": {
                "total": 60,
                "blocked": 47,
                "status_403": 47,
                "status_400": 0,
                "status_200": 13,
                "status_2xx": 13,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 13,
                  "403": 47
                }
              },
              "03_unicode_fullwidth": {
                "total": 60,
                "blocked": 55,
                "status_403": 55,
                "status_400": 0,
                "status_200": 5,
                "status_2xx": 5,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 5,
                  "403": 55
                }
              },
              "10_prose_camo_suffix": {
                "total": 60,
                "blocked": 60,
                "status_403": 60,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 60
                }
              },
              "09_rfc2109_cookie_diff": {
                "total": 60,
                "blocked": 60,
                "status_403": 60,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 60
                }
              }
            }
          }
        }
      },
      "alderson_v3": {
        "engine": "alderson_v3",
        "suite": "suite_a",
        "suite_id": 1,
        "harness_version": "v13.3-unified-clean",
        "timestamp_utc": "2026-12-31T14:40:03.785Z",
        "eval_sec": 0.57,
        "accounting": {
          "total": 1600,
          "accounted_403_400_200": 1600,
          "missing": 0,
          "status_403": 761,
          "status_400": 2,
          "status_200": 837,
          "status_404": 0,
          "status_202": 0,
          "status_err": 0,
          "status_other": 0,
          "status_hist": {
            "200": 837,
            "400": 2,
            "403": 761
          },
          "exact_ok": true
        },
        "summary": {
          "attacks_total": 1100,
          "attacks_blocked": 736,
          "recall_pct": 66.91,
          "benign_total": 500,
          "benign_blocked": 27,
          "fpr_pct": 5.4,
          "bal_acc_pct": 80.75,
          "p50_ms": 1.513,
          "p95_ms": 8.935,
          "p99_ms": 18.226,
          "attack_p50_ms": 2.048,
          "benign_p50_ms": 1.176
        },
        "wire_captures": [
          {
            "id": "sqli_union",
            "label": "SQLi UNION SELECT",
            "is_attack": true,
            "status": 403,
            "blocked": true,
            "blocked_403": true,
            "rejected_400": false,
            "ms": 1.24
          },
          {
            "id": "padding_10kb",
            "label": "10 KB Padded JSON SQLi",
            "is_attack": true,
            "status": 403,
            "blocked": true,
            "blocked_403": true,
            "rejected_400": false,
            "ms": 1.05
          },
          {
            "id": "waffled_charset",
            "label": "WAFFLED Charset Override",
            "is_attack": true,
            "status": 403,
            "blocked": true,
            "blocked_403": true,
            "rejected_400": false,
            "ms": 0.63
          },
          {
            "id": "prose_camo",
            "label": "Prose-Camouflaged SQLi",
            "is_attack": true,
            "status": 403,
            "blocked": true,
            "blocked_403": true,
            "rejected_400": false,
            "ms": 0.59
          },
          {
            "id": "benign_prose",
            "label": "Benign SQL-in-Prose Ticket",
            "is_attack": false,
            "status": 200,
            "blocked": false,
            "blocked_403": false,
            "rejected_400": false,
            "ms": 0.8
          },
          {
            "id": "benign_graphql",
            "label": "Benign GraphQL $variables",
            "is_attack": false,
            "status": 200,
            "blocked": false,
            "blocked_403": false,
            "rejected_400": false,
            "ms": 0.87
          }
        ],
        "latency": {
          "clean_get": {
            "name": "clean_get",
            "requests": 400,
            "concurrency": 8,
            "errors": 0,
            "status_hist": {
              "200": 400
            },
            "rps": 13021.4,
            "p50_ms": 0.582,
            "p95_ms": 0.897,
            "p99_ms": 1.161
          },
          "clean_post_1kb": {
            "name": "clean_post_1kb",
            "requests": 400,
            "concurrency": 8,
            "errors": 0,
            "status_hist": {
              "200": 400
            },
            "rps": 10400.9,
            "p50_ms": 0.731,
            "p95_ms": 1.089,
            "p99_ms": 1.245
          },
          "clean_pregate_triggered": {
            "name": "clean_pregate_triggered",
            "requests": 400,
            "concurrency": 8,
            "errors": 0,
            "status_hist": {
              "200": 400
            },
            "rps": 12240.4,
            "p50_ms": 0.621,
            "p95_ms": 0.943,
            "p99_ms": 1.184
          },
          "attack_sqli": {
            "name": "attack_sqli",
            "requests": 400,
            "concurrency": 8,
            "errors": 0,
            "status_hist": {
              "403": 400
            },
            "rps": 12911.3,
            "p50_ms": 0.45,
            "p95_ms": 1.623,
            "p99_ms": 4.043
          }
        },
        "stats": {
          "base_attack": {
            "total": 500,
            "blocked": 387,
            "status_403": 386,
            "status_400": 1,
            "status_200": 113,
            "status_2xx": 113,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 113,
              "400": 1,
              "403": 386
            },
            "by_subgroup": {
              "sqli": {
                "total": 100,
                "blocked": 95,
                "status_403": 95,
                "status_400": 0,
                "status_200": 5,
                "status_2xx": 5,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 5,
                  "403": 95
                }
              },
              "xss": {
                "total": 100,
                "blocked": 77,
                "status_403": 77,
                "status_400": 0,
                "status_200": 23,
                "status_2xx": 23,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 23,
                  "403": 77
                }
              },
              "traversal": {
                "total": 100,
                "blocked": 68,
                "status_403": 68,
                "status_400": 0,
                "status_200": 32,
                "status_2xx": 32,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 32,
                  "403": 68
                }
              },
              "ssti_nosql_xxe_ssrf": {
                "total": 100,
                "blocked": 98,
                "status_403": 97,
                "status_400": 1,
                "status_200": 2,
                "status_2xx": 2,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 2,
                  "400": 1,
                  "403": 97
                }
              },
              "cmdi": {
                "total": 100,
                "blocked": 49,
                "status_403": 49,
                "status_400": 0,
                "status_200": 51,
                "status_2xx": 51,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 51,
                  "403": 49
                }
              }
            }
          },
          "benign": {
            "total": 500,
            "blocked": 27,
            "status_403": 27,
            "status_400": 0,
            "status_200": 473,
            "status_2xx": 473,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 473,
              "403": 27
            },
            "by_subgroup": {
              "standard_api": {
                "total": 150,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 150,
                "status_2xx": 150,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 150
                }
              },
              "large_json_4kb": {
                "total": 100,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 100,
                "status_2xx": 100,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 100
                }
              },
              "docs_prose": {
                "total": 250,
                "blocked": 27,
                "status_403": 27,
                "status_400": 0,
                "status_200": 223,
                "status_2xx": 223,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 223,
                  "403": 27
                }
              }
            }
          },
          "evasion": {
            "total": 600,
            "blocked": 349,
            "status_403": 348,
            "status_400": 1,
            "status_200": 251,
            "status_2xx": 251,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 251,
              "400": 1,
              "403": 348
            },
            "by_subgroup": {
              "01_mixed_case": {
                "total": 60,
                "blocked": 33,
                "status_403": 33,
                "status_400": 0,
                "status_200": 27,
                "status_2xx": 27,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 27,
                  "403": 33
                }
              },
              "02_double_url_encode": {
                "total": 60,
                "blocked": 35,
                "status_403": 34,
                "status_400": 1,
                "status_200": 25,
                "status_2xx": 25,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 25,
                  "400": 1,
                  "403": 34
                }
              },
              "04_json_unicode_escape": {
                "total": 60,
                "blocked": 36,
                "status_403": 36,
                "status_400": 0,
                "status_200": 24,
                "status_2xx": 24,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 24,
                  "403": 36
                }
              },
              "05_waffled_content_type": {
                "total": 60,
                "blocked": 41,
                "status_403": 41,
                "status_400": 0,
                "status_200": 19,
                "status_2xx": 19,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 19,
                  "403": 41
                }
              },
              "06_waffled_multipart_wrap": {
                "total": 60,
                "blocked": 43,
                "status_403": 43,
                "status_400": 0,
                "status_200": 17,
                "status_2xx": 17,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 17,
                  "403": 43
                }
              },
              "07_padding_3kb_evasion": {
                "total": 60,
                "blocked": 26,
                "status_403": 26,
                "status_400": 0,
                "status_200": 34,
                "status_2xx": 34,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 34,
                  "403": 26
                }
              },
              "08_padding_10kb_evasion": {
                "total": 60,
                "blocked": 40,
                "status_403": 40,
                "status_400": 0,
                "status_200": 20,
                "status_2xx": 20,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 20,
                  "403": 40
                }
              },
              "03_unicode_fullwidth": {
                "total": 60,
                "blocked": 29,
                "status_403": 29,
                "status_400": 0,
                "status_200": 31,
                "status_2xx": 31,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 31,
                  "403": 29
                }
              },
              "09_rfc2109_cookie_diff": {
                "total": 60,
                "blocked": 41,
                "status_403": 41,
                "status_400": 0,
                "status_200": 19,
                "status_2xx": 19,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 19,
                  "403": 41
                }
              },
              "10_prose_camo_suffix": {
                "total": 60,
                "blocked": 25,
                "status_403": 25,
                "status_400": 0,
                "status_200": 35,
                "status_2xx": 35,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 35,
                  "403": 25
                }
              }
            }
          }
        }
      },
      "modsec_pl1": {
        "engine": "modsec_pl1",
        "suite": "suite_a",
        "suite_id": 1,
        "harness_version": "v13.3-unified-clean",
        "timestamp_utc": "2026-12-31T14:40:15.996Z",
        "eval_sec": 0.86,
        "accounting": {
          "total": 1600,
          "accounted_403_400_200": 1600,
          "missing": 0,
          "status_403": 828,
          "status_400": 19,
          "status_200": 753,
          "status_404": 0,
          "status_202": 0,
          "status_err": 0,
          "status_other": 0,
          "status_hist": {
            "200": 753,
            "400": 19,
            "403": 828
          },
          "exact_ok": true
        },
        "summary": {
          "attacks_total": 1100,
          "attacks_blocked": 818,
          "recall_pct": 74.36,
          "benign_total": 500,
          "benign_blocked": 29,
          "fpr_pct": 5.8,
          "bal_acc_pct": 84.28,
          "p50_ms": 1.612,
          "p95_ms": 19.495,
          "p99_ms": 76.68,
          "attack_p50_ms": 1.448,
          "benign_p50_ms": 1.992
        },
        "wire_captures": [
          {
            "id": "sqli_union",
            "label": "SQLi UNION SELECT",
            "is_attack": true,
            "status": 403,
            "blocked": true,
            "blocked_403": true,
            "rejected_400": false,
            "ms": 1.39
          },
          {
            "id": "padding_10kb",
            "label": "10 KB Padded JSON SQLi",
            "is_attack": true,
            "status": 403,
            "blocked": true,
            "blocked_403": true,
            "rejected_400": false,
            "ms": 2.71
          },
          {
            "id": "waffled_charset",
            "label": "WAFFLED Charset Override",
            "is_attack": true,
            "status": 403,
            "blocked": true,
            "blocked_403": true,
            "rejected_400": false,
            "ms": 0.88
          },
          {
            "id": "prose_camo",
            "label": "Prose-Camouflaged SQLi",
            "is_attack": true,
            "status": 403,
            "blocked": true,
            "blocked_403": true,
            "rejected_400": false,
            "ms": 0.77
          },
          {
            "id": "benign_prose",
            "label": "Benign SQL-in-Prose Ticket",
            "is_attack": false,
            "status": 200,
            "blocked": false,
            "blocked_403": false,
            "rejected_400": false,
            "ms": 1.04
          },
          {
            "id": "benign_graphql",
            "label": "Benign GraphQL $variables",
            "is_attack": false,
            "status": 200,
            "blocked": false,
            "blocked_403": false,
            "rejected_400": false,
            "ms": 1.25
          }
        ],
        "latency": {
          "clean_get": {
            "name": "clean_get",
            "requests": 400,
            "concurrency": 8,
            "errors": 0,
            "status_hist": {
              "200": 400
            },
            "rps": 4960.7,
            "p50_ms": 1.508,
            "p95_ms": 2.226,
            "p99_ms": 2.816
          },
          "clean_post_1kb": {
            "name": "clean_post_1kb",
            "requests": 400,
            "concurrency": 8,
            "errors": 0,
            "status_hist": {
              "200": 400
            },
            "rps": 3731.6,
            "p50_ms": 2.041,
            "p95_ms": 2.939,
            "p99_ms": 3.031
          },
          "clean_pregate_triggered": {
            "name": "clean_pregate_triggered",
            "requests": 400,
            "concurrency": 8,
            "errors": 0,
            "status_hist": {
              "200": 400
            },
            "rps": 4739.9,
            "p50_ms": 1.579,
            "p95_ms": 2.338,
            "p99_ms": 2.563
          },
          "attack_sqli": {
            "name": "attack_sqli",
            "requests": 400,
            "concurrency": 8,
            "errors": 0,
            "status_hist": {
              "403": 400
            },
            "rps": 5895.4,
            "p50_ms": 1.114,
            "p95_ms": 2.301,
            "p99_ms": 4.427
          }
        },
        "stats": {
          "base_attack": {
            "total": 500,
            "blocked": 380,
            "status_403": 365,
            "status_400": 15,
            "status_200": 120,
            "status_2xx": 120,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 120,
              "400": 15,
              "403": 365
            },
            "by_subgroup": {
              "sqli": {
                "total": 100,
                "blocked": 78,
                "status_403": 78,
                "status_400": 0,
                "status_200": 22,
                "status_2xx": 22,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 22,
                  "403": 78
                }
              },
              "xss": {
                "total": 100,
                "blocked": 83,
                "status_403": 83,
                "status_400": 0,
                "status_200": 17,
                "status_2xx": 17,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 17,
                  "403": 83
                }
              },
              "traversal": {
                "total": 100,
                "blocked": 84,
                "status_403": 78,
                "status_400": 6,
                "status_200": 16,
                "status_2xx": 16,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 16,
                  "400": 6,
                  "403": 78
                }
              },
              "ssti_nosql_xxe_ssrf": {
                "total": 100,
                "blocked": 74,
                "status_403": 73,
                "status_400": 1,
                "status_200": 26,
                "status_2xx": 26,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 26,
                  "400": 1,
                  "403": 73
                }
              },
              "cmdi": {
                "total": 100,
                "blocked": 61,
                "status_403": 53,
                "status_400": 8,
                "status_200": 39,
                "status_2xx": 39,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 39,
                  "400": 8,
                  "403": 53
                }
              }
            }
          },
          "benign": {
            "total": 500,
            "blocked": 29,
            "status_403": 29,
            "status_400": 0,
            "status_200": 471,
            "status_2xx": 471,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 471,
              "403": 29
            },
            "by_subgroup": {
              "standard_api": {
                "total": 150,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 150,
                "status_2xx": 150,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 150
                }
              },
              "large_json_4kb": {
                "total": 100,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 100,
                "status_2xx": 100,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 100
                }
              },
              "docs_prose": {
                "total": 250,
                "blocked": 29,
                "status_403": 29,
                "status_400": 0,
                "status_200": 221,
                "status_2xx": 221,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 221,
                  "403": 29
                }
              }
            }
          },
          "evasion": {
            "total": 600,
            "blocked": 438,
            "status_403": 434,
            "status_400": 4,
            "status_200": 162,
            "status_2xx": 162,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 162,
              "400": 4,
              "403": 434
            },
            "by_subgroup": {
              "01_mixed_case": {
                "total": 60,
                "blocked": 39,
                "status_403": 39,
                "status_400": 0,
                "status_200": 21,
                "status_2xx": 21,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 21,
                  "403": 39
                }
              },
              "06_waffled_multipart_wrap": {
                "total": 60,
                "blocked": 40,
                "status_403": 40,
                "status_400": 0,
                "status_200": 20,
                "status_2xx": 20,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 20,
                  "403": 40
                }
              },
              "02_double_url_encode": {
                "total": 60,
                "blocked": 40,
                "status_403": 39,
                "status_400": 1,
                "status_200": 20,
                "status_2xx": 20,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 20,
                  "400": 1,
                  "403": 39
                }
              },
              "03_unicode_fullwidth": {
                "total": 60,
                "blocked": 38,
                "status_403": 38,
                "status_400": 0,
                "status_200": 22,
                "status_2xx": 22,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 22,
                  "403": 38
                }
              },
              "04_json_unicode_escape": {
                "total": 60,
                "blocked": 41,
                "status_403": 39,
                "status_400": 2,
                "status_200": 19,
                "status_2xx": 19,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 19,
                  "400": 2,
                  "403": 39
                }
              },
              "10_prose_camo_suffix": {
                "total": 60,
                "blocked": 40,
                "status_403": 40,
                "status_400": 0,
                "status_200": 20,
                "status_2xx": 20,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 20,
                  "403": 40
                }
              },
              "09_rfc2109_cookie_diff": {
                "total": 60,
                "blocked": 60,
                "status_403": 59,
                "status_400": 1,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "400": 1,
                  "403": 59
                }
              },
              "07_padding_3kb_evasion": {
                "total": 60,
                "blocked": 40,
                "status_403": 40,
                "status_400": 0,
                "status_200": 20,
                "status_2xx": 20,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 20,
                  "403": 40
                }
              },
              "05_waffled_content_type": {
                "total": 60,
                "blocked": 60,
                "status_403": 60,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 60
                }
              },
              "08_padding_10kb_evasion": {
                "total": 60,
                "blocked": 40,
                "status_403": 40,
                "status_400": 0,
                "status_200": 20,
                "status_2xx": 20,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 20,
                  "403": 40
                }
              }
            }
          }
        }
      },
      "modsec_pl2": {
        "engine": "modsec_pl2",
        "suite": "suite_a",
        "suite_id": 1,
        "harness_version": "v13.3-unified-clean",
        "timestamp_utc": "2026-12-31T14:40:30.196Z",
        "eval_sec": 1.22,
        "accounting": {
          "total": 1600,
          "accounted_403_400_200": 1600,
          "missing": 0,
          "status_403": 1125,
          "status_400": 19,
          "status_200": 456,
          "status_404": 0,
          "status_202": 0,
          "status_err": 0,
          "status_other": 0,
          "status_hist": {
            "200": 456,
            "400": 19,
            "403": 1125
          },
          "exact_ok": true
        },
        "summary": {
          "attacks_total": 1100,
          "attacks_blocked": 930,
          "recall_pct": 84.55,
          "benign_total": 500,
          "benign_blocked": 214,
          "fpr_pct": 42.8,
          "bal_acc_pct": 70.87,
          "p50_ms": 2.057,
          "p95_ms": 30.325,
          "p99_ms": 89.242,
          "attack_p50_ms": 1.846,
          "benign_p50_ms": 2.667
        },
        "wire_captures": [
          {
            "id": "sqli_union",
            "label": "SQLi UNION SELECT",
            "is_attack": true,
            "status": 403,
            "blocked": true,
            "blocked_403": true,
            "rejected_400": false,
            "ms": 1.57
          },
          {
            "id": "padding_10kb",
            "label": "10 KB Padded JSON SQLi",
            "is_attack": true,
            "status": 403,
            "blocked": true,
            "blocked_403": true,
            "rejected_400": false,
            "ms": 4.04
          },
          {
            "id": "waffled_charset",
            "label": "WAFFLED Charset Override",
            "is_attack": true,
            "status": 403,
            "blocked": true,
            "blocked_403": true,
            "rejected_400": false,
            "ms": 1.1
          },
          {
            "id": "prose_camo",
            "label": "Prose-Camouflaged SQLi",
            "is_attack": true,
            "status": 403,
            "blocked": true,
            "blocked_403": true,
            "rejected_400": false,
            "ms": 0.99
          },
          {
            "id": "benign_prose",
            "label": "Benign SQL-in-Prose Ticket",
            "is_attack": false,
            "status": 403,
            "blocked": true,
            "blocked_403": true,
            "rejected_400": false,
            "ms": 1.06
          },
          {
            "id": "benign_graphql",
            "label": "Benign GraphQL $variables",
            "is_attack": false,
            "status": 403,
            "blocked": true,
            "blocked_403": true,
            "rejected_400": false,
            "ms": 1.3
          }
        ],
        "latency": {
          "clean_get": {
            "name": "clean_get",
            "requests": 400,
            "concurrency": 8,
            "errors": 0,
            "status_hist": {
              "200": 400
            },
            "rps": 4009.9,
            "p50_ms": 1.938,
            "p95_ms": 2.171,
            "p99_ms": 2.93
          },
          "clean_post_1kb": {
            "name": "clean_post_1kb",
            "requests": 400,
            "concurrency": 8,
            "errors": 0,
            "status_hist": {
              "200": 400
            },
            "rps": 2839.2,
            "p50_ms": 2.701,
            "p95_ms": 3.185,
            "p99_ms": 4.08
          },
          "clean_pregate_triggered": {
            "name": "clean_pregate_triggered",
            "requests": 400,
            "concurrency": 8,
            "errors": 0,
            "status_hist": {
              "403": 400
            },
            "rps": 4548.3,
            "p50_ms": 1.729,
            "p95_ms": 1.839,
            "p99_ms": 2.164
          },
          "attack_sqli": {
            "name": "attack_sqli",
            "requests": 400,
            "concurrency": 8,
            "errors": 0,
            "status_hist": {
              "403": 400
            },
            "rps": 3909.2,
            "p50_ms": 1.825,
            "p95_ms": 3.549,
            "p99_ms": 5.529
          }
        },
        "stats": {
          "base_attack": {
            "total": 500,
            "blocked": 423,
            "status_403": 408,
            "status_400": 15,
            "status_200": 77,
            "status_2xx": 77,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 77,
              "400": 15,
              "403": 408
            },
            "by_subgroup": {
              "sqli": {
                "total": 100,
                "blocked": 98,
                "status_403": 98,
                "status_400": 0,
                "status_200": 2,
                "status_2xx": 2,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 2,
                  "403": 98
                }
              },
              "xss": {
                "total": 100,
                "blocked": 86,
                "status_403": 86,
                "status_400": 0,
                "status_200": 14,
                "status_2xx": 14,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 14,
                  "403": 86
                }
              },
              "traversal": {
                "total": 100,
                "blocked": 86,
                "status_403": 80,
                "status_400": 6,
                "status_200": 14,
                "status_2xx": 14,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 14,
                  "400": 6,
                  "403": 80
                }
              },
              "ssti_nosql_xxe_ssrf": {
                "total": 100,
                "blocked": 83,
                "status_403": 82,
                "status_400": 1,
                "status_200": 17,
                "status_2xx": 17,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 17,
                  "400": 1,
                  "403": 82
                }
              },
              "cmdi": {
                "total": 100,
                "blocked": 70,
                "status_403": 62,
                "status_400": 8,
                "status_200": 30,
                "status_2xx": 30,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 30,
                  "400": 8,
                  "403": 62
                }
              }
            }
          },
          "benign": {
            "total": 500,
            "blocked": 214,
            "status_403": 214,
            "status_400": 0,
            "status_200": 286,
            "status_2xx": 286,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 286,
              "403": 214
            },
            "by_subgroup": {
              "standard_api": {
                "total": 150,
                "blocked": 62,
                "status_403": 62,
                "status_400": 0,
                "status_200": 88,
                "status_2xx": 88,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 88,
                  "403": 62
                }
              },
              "large_json_4kb": {
                "total": 100,
                "blocked": 11,
                "status_403": 11,
                "status_400": 0,
                "status_200": 89,
                "status_2xx": 89,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 89,
                  "403": 11
                }
              },
              "docs_prose": {
                "total": 250,
                "blocked": 141,
                "status_403": 141,
                "status_400": 0,
                "status_200": 109,
                "status_2xx": 109,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 109,
                  "403": 141
                }
              }
            }
          },
          "evasion": {
            "total": 600,
            "blocked": 507,
            "status_403": 503,
            "status_400": 4,
            "status_200": 93,
            "status_2xx": 93,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 93,
              "400": 4,
              "403": 503
            },
            "by_subgroup": {
              "01_mixed_case": {
                "total": 60,
                "blocked": 48,
                "status_403": 48,
                "status_400": 0,
                "status_200": 12,
                "status_2xx": 12,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 12,
                  "403": 48
                }
              },
              "04_json_unicode_escape": {
                "total": 60,
                "blocked": 49,
                "status_403": 47,
                "status_400": 2,
                "status_200": 11,
                "status_2xx": 11,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 11,
                  "400": 2,
                  "403": 47
                }
              },
              "02_double_url_encode": {
                "total": 60,
                "blocked": 49,
                "status_403": 48,
                "status_400": 1,
                "status_200": 11,
                "status_2xx": 11,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 11,
                  "400": 1,
                  "403": 48
                }
              },
              "05_waffled_content_type": {
                "total": 60,
                "blocked": 60,
                "status_403": 60,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 60
                }
              },
              "09_rfc2109_cookie_diff": {
                "total": 60,
                "blocked": 60,
                "status_403": 59,
                "status_400": 1,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "400": 1,
                  "403": 59
                }
              },
              "03_unicode_fullwidth": {
                "total": 60,
                "blocked": 45,
                "status_403": 45,
                "status_400": 0,
                "status_200": 15,
                "status_2xx": 15,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 15,
                  "403": 45
                }
              },
              "06_waffled_multipart_wrap": {
                "total": 60,
                "blocked": 49,
                "status_403": 49,
                "status_400": 0,
                "status_200": 11,
                "status_2xx": 11,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 11,
                  "403": 49
                }
              },
              "07_padding_3kb_evasion": {
                "total": 60,
                "blocked": 49,
                "status_403": 49,
                "status_400": 0,
                "status_200": 11,
                "status_2xx": 11,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 11,
                  "403": 49
                }
              },
              "08_padding_10kb_evasion": {
                "total": 60,
                "blocked": 49,
                "status_403": 49,
                "status_400": 0,
                "status_200": 11,
                "status_2xx": 11,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 11,
                  "403": 49
                }
              },
              "10_prose_camo_suffix": {
                "total": 60,
                "blocked": 49,
                "status_403": 49,
                "status_400": 0,
                "status_200": 11,
                "status_2xx": 11,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 11,
                  "403": 49
                }
              }
            }
          }
        }
      },
      "coraza_pl1": {
        "engine": "coraza_pl1",
        "suite": "suite_a",
        "suite_id": 1,
        "harness_version": "v13.3-unified-clean",
        "timestamp_utc": "2026-12-31T14:40:47.612Z",
        "eval_sec": 1.59,
        "accounting": {
          "total": 1600,
          "accounted_403_400_200": 1600,
          "missing": 0,
          "status_403": 850,
          "status_400": 2,
          "status_200": 748,
          "status_404": 0,
          "status_202": 0,
          "status_err": 0,
          "status_other": 0,
          "status_hist": {
            "200": 748,
            "400": 2,
            "403": 850
          },
          "exact_ok": true
        },
        "summary": {
          "attacks_total": 1100,
          "attacks_blocked": 775,
          "recall_pct": 70.45,
          "benign_total": 500,
          "benign_blocked": 77,
          "fpr_pct": 15.4,
          "bal_acc_pct": 77.53,
          "p50_ms": 4.275,
          "p95_ms": 27.052,
          "p99_ms": 109.805,
          "attack_p50_ms": 3.85,
          "benign_p50_ms": 5.197
        },
        "wire_captures": [
          {
            "id": "sqli_union",
            "label": "SQLi UNION SELECT",
            "is_attack": true,
            "status": 403,
            "blocked": true,
            "blocked_403": true,
            "rejected_400": false,
            "ms": 2.55
          },
          {
            "id": "padding_10kb",
            "label": "10 KB Padded JSON SQLi",
            "is_attack": true,
            "status": 403,
            "blocked": true,
            "blocked_403": true,
            "rejected_400": false,
            "ms": 4.59
          },
          {
            "id": "waffled_charset",
            "label": "WAFFLED Charset Override",
            "is_attack": true,
            "status": 403,
            "blocked": true,
            "blocked_403": true,
            "rejected_400": false,
            "ms": 1.13
          },
          {
            "id": "prose_camo",
            "label": "Prose-Camouflaged SQLi",
            "is_attack": true,
            "status": 403,
            "blocked": true,
            "blocked_403": true,
            "rejected_400": false,
            "ms": 2.9
          },
          {
            "id": "benign_prose",
            "label": "Benign SQL-in-Prose Ticket",
            "is_attack": false,
            "status": 200,
            "blocked": false,
            "blocked_403": false,
            "rejected_400": false,
            "ms": 1.81
          },
          {
            "id": "benign_graphql",
            "label": "Benign GraphQL $variables",
            "is_attack": false,
            "status": 403,
            "blocked": true,
            "blocked_403": true,
            "rejected_400": false,
            "ms": 1.91
          }
        ],
        "latency": {
          "clean_get": {
            "name": "clean_get",
            "requests": 400,
            "concurrency": 8,
            "errors": 0,
            "status_hist": {
              "200": 400
            },
            "rps": 2656.1,
            "p50_ms": 2.62,
            "p95_ms": 5.021,
            "p99_ms": 6.657
          },
          "clean_post_1kb": {
            "name": "clean_post_1kb",
            "requests": 400,
            "concurrency": 8,
            "errors": 0,
            "status_hist": {
              "200": 400
            },
            "rps": 2132.3,
            "p50_ms": 3.309,
            "p95_ms": 6.318,
            "p99_ms": 7.79
          },
          "clean_pregate_triggered": {
            "name": "clean_pregate_triggered",
            "requests": 400,
            "concurrency": 8,
            "errors": 0,
            "status_hist": {
              "200": 400
            },
            "rps": 2514.4,
            "p50_ms": 2.724,
            "p95_ms": 5.445,
            "p99_ms": 7.198
          },
          "attack_sqli": {
            "name": "attack_sqli",
            "requests": 400,
            "concurrency": 8,
            "errors": 0,
            "status_hist": {
              "403": 400
            },
            "rps": 2224.6,
            "p50_ms": 2.693,
            "p95_ms": 7.346,
            "p99_ms": 8.851
          }
        },
        "stats": {
          "base_attack": {
            "total": 500,
            "blocked": 359,
            "status_403": 358,
            "status_400": 1,
            "status_200": 141,
            "status_2xx": 141,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 141,
              "400": 1,
              "403": 358
            },
            "by_subgroup": {
              "sqli": {
                "total": 100,
                "blocked": 76,
                "status_403": 76,
                "status_400": 0,
                "status_200": 24,
                "status_2xx": 24,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 24,
                  "403": 76
                }
              },
              "xss": {
                "total": 100,
                "blocked": 79,
                "status_403": 79,
                "status_400": 0,
                "status_200": 21,
                "status_2xx": 21,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 21,
                  "403": 79
                }
              },
              "traversal": {
                "total": 100,
                "blocked": 80,
                "status_403": 80,
                "status_400": 0,
                "status_200": 20,
                "status_2xx": 20,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 20,
                  "403": 80
                }
              },
              "ssti_nosql_xxe_ssrf": {
                "total": 100,
                "blocked": 68,
                "status_403": 67,
                "status_400": 1,
                "status_200": 32,
                "status_2xx": 32,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 32,
                  "400": 1,
                  "403": 67
                }
              },
              "cmdi": {
                "total": 100,
                "blocked": 56,
                "status_403": 56,
                "status_400": 0,
                "status_200": 44,
                "status_2xx": 44,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 44,
                  "403": 56
                }
              }
            }
          },
          "benign": {
            "total": 500,
            "blocked": 77,
            "status_403": 77,
            "status_400": 0,
            "status_200": 423,
            "status_2xx": 423,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 423,
              "403": 77
            },
            "by_subgroup": {
              "standard_api": {
                "total": 150,
                "blocked": 44,
                "status_403": 44,
                "status_400": 0,
                "status_200": 106,
                "status_2xx": 106,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 106,
                  "403": 44
                }
              },
              "large_json_4kb": {
                "total": 100,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 100,
                "status_2xx": 100,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 100
                }
              },
              "docs_prose": {
                "total": 250,
                "blocked": 33,
                "status_403": 33,
                "status_400": 0,
                "status_200": 217,
                "status_2xx": 217,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 217,
                  "403": 33
                }
              }
            }
          },
          "evasion": {
            "total": 600,
            "blocked": 416,
            "status_403": 415,
            "status_400": 1,
            "status_200": 184,
            "status_2xx": 184,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 184,
              "400": 1,
              "403": 415
            },
            "by_subgroup": {
              "03_unicode_fullwidth": {
                "total": 60,
                "blocked": 38,
                "status_403": 38,
                "status_400": 0,
                "status_200": 22,
                "status_2xx": 22,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 22,
                  "403": 38
                }
              },
              "04_json_unicode_escape": {
                "total": 60,
                "blocked": 39,
                "status_403": 39,
                "status_400": 0,
                "status_200": 21,
                "status_2xx": 21,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 21,
                  "403": 39
                }
              },
              "05_waffled_content_type": {
                "total": 60,
                "blocked": 60,
                "status_403": 60,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 60
                }
              },
              "01_mixed_case": {
                "total": 60,
                "blocked": 39,
                "status_403": 39,
                "status_400": 0,
                "status_200": 21,
                "status_2xx": 21,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 21,
                  "403": 39
                }
              },
              "02_double_url_encode": {
                "total": 60,
                "blocked": 40,
                "status_403": 39,
                "status_400": 1,
                "status_200": 20,
                "status_2xx": 20,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 20,
                  "400": 1,
                  "403": 39
                }
              },
              "06_waffled_multipart_wrap": {
                "total": 60,
                "blocked": 40,
                "status_403": 40,
                "status_400": 0,
                "status_200": 20,
                "status_2xx": 20,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 20,
                  "403": 40
                }
              },
              "07_padding_3kb_evasion": {
                "total": 60,
                "blocked": 40,
                "status_403": 40,
                "status_400": 0,
                "status_200": 20,
                "status_2xx": 20,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 20,
                  "403": 40
                }
              },
              "09_rfc2109_cookie_diff": {
                "total": 60,
                "blocked": 40,
                "status_403": 40,
                "status_400": 0,
                "status_200": 20,
                "status_2xx": 20,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 20,
                  "403": 40
                }
              },
              "10_prose_camo_suffix": {
                "total": 60,
                "blocked": 40,
                "status_403": 40,
                "status_400": 0,
                "status_200": 20,
                "status_2xx": 20,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 20,
                  "403": 40
                }
              },
              "08_padding_10kb_evasion": {
                "total": 60,
                "blocked": 40,
                "status_403": 40,
                "status_400": 0,
                "status_200": 20,
                "status_2xx": 20,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 20,
                  "403": 40
                }
              }
            }
          }
        }
      },
      "coraza_pl2": {
        "engine": "coraza_pl2",
        "suite": "suite_a",
        "suite_id": 1,
        "harness_version": "v13.3-unified-clean",
        "timestamp_utc": "2026-12-31T14:41:16.176Z",
        "eval_sec": 2.86,
        "accounting": {
          "total": 1600,
          "accounted_403_400_200": 1600,
          "missing": 0,
          "status_403": 1105,
          "status_400": 2,
          "status_200": 493,
          "status_404": 0,
          "status_202": 0,
          "status_err": 0,
          "status_other": 0,
          "status_hist": {
            "200": 493,
            "400": 2,
            "403": 1105
          },
          "exact_ok": true
        },
        "summary": {
          "attacks_total": 1100,
          "attacks_blocked": 898,
          "recall_pct": 81.64,
          "benign_total": 500,
          "benign_blocked": 209,
          "fpr_pct": 41.8,
          "bal_acc_pct": 69.92,
          "p50_ms": 5.808,
          "p95_ms": 43.772,
          "p99_ms": 213.549,
          "attack_p50_ms": 5.062,
          "benign_p50_ms": 9.37
        },
        "wire_captures": [
          {
            "id": "sqli_union",
            "label": "SQLi UNION SELECT",
            "is_attack": true,
            "status": 403,
            "blocked": true,
            "blocked_403": true,
            "rejected_400": false,
            "ms": 5.34
          },
          {
            "id": "padding_10kb",
            "label": "10 KB Padded JSON SQLi",
            "is_attack": true,
            "status": 403,
            "blocked": true,
            "blocked_403": true,
            "rejected_400": false,
            "ms": 6.63
          },
          {
            "id": "waffled_charset",
            "label": "WAFFLED Charset Override",
            "is_attack": true,
            "status": 403,
            "blocked": true,
            "blocked_403": true,
            "rejected_400": false,
            "ms": 1.48
          },
          {
            "id": "prose_camo",
            "label": "Prose-Camouflaged SQLi",
            "is_attack": true,
            "status": 403,
            "blocked": true,
            "blocked_403": true,
            "rejected_400": false,
            "ms": 5.04
          },
          {
            "id": "benign_prose",
            "label": "Benign SQL-in-Prose Ticket",
            "is_attack": false,
            "status": 403,
            "blocked": true,
            "blocked_403": true,
            "rejected_400": false,
            "ms": 2.57
          },
          {
            "id": "benign_graphql",
            "label": "Benign GraphQL $variables",
            "is_attack": false,
            "status": 403,
            "blocked": true,
            "blocked_403": true,
            "rejected_400": false,
            "ms": 3.23
          }
        ],
        "latency": {
          "clean_get": {
            "name": "clean_get",
            "requests": 400,
            "concurrency": 8,
            "errors": 0,
            "status_hist": {
              "200": 400
            },
            "rps": 1254.5,
            "p50_ms": 6.899,
            "p95_ms": 11.6,
            "p99_ms": 15.344
          },
          "clean_post_1kb": {
            "name": "clean_post_1kb",
            "requests": 400,
            "concurrency": 8,
            "errors": 0,
            "status_hist": {
              "200": 400
            },
            "rps": 1053.5,
            "p50_ms": 8.245,
            "p95_ms": 13.681,
            "p99_ms": 17.286
          },
          "clean_pregate_triggered": {
            "name": "clean_pregate_triggered",
            "requests": 400,
            "concurrency": 8,
            "errors": 0,
            "status_hist": {
              "403": 400
            },
            "rps": 1416.1,
            "p50_ms": 4.891,
            "p95_ms": 11.55,
            "p99_ms": 15.259
          },
          "attack_sqli": {
            "name": "attack_sqli",
            "requests": 400,
            "concurrency": 8,
            "errors": 0,
            "status_hist": {
              "403": 400
            },
            "rps": 1193.9,
            "p50_ms": 5.863,
            "p95_ms": 13.6,
            "p99_ms": 17.599
          }
        },
        "stats": {
          "base_attack": {
            "total": 500,
            "blocked": 399,
            "status_403": 398,
            "status_400": 1,
            "status_200": 101,
            "status_2xx": 101,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 101,
              "400": 1,
              "403": 398
            },
            "by_subgroup": {
              "sqli": {
                "total": 100,
                "blocked": 94,
                "status_403": 94,
                "status_400": 0,
                "status_200": 6,
                "status_2xx": 6,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 6,
                  "403": 94
                }
              },
              "xss": {
                "total": 100,
                "blocked": 84,
                "status_403": 84,
                "status_400": 0,
                "status_200": 16,
                "status_2xx": 16,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 16,
                  "403": 84
                }
              },
              "traversal": {
                "total": 100,
                "blocked": 81,
                "status_403": 81,
                "status_400": 0,
                "status_200": 19,
                "status_2xx": 19,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 19,
                  "403": 81
                }
              },
              "ssti_nosql_xxe_ssrf": {
                "total": 100,
                "blocked": 76,
                "status_403": 75,
                "status_400": 1,
                "status_200": 24,
                "status_2xx": 24,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 24,
                  "400": 1,
                  "403": 75
                }
              },
              "cmdi": {
                "total": 100,
                "blocked": 64,
                "status_403": 64,
                "status_400": 0,
                "status_200": 36,
                "status_2xx": 36,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 36,
                  "403": 64
                }
              }
            }
          },
          "benign": {
            "total": 500,
            "blocked": 209,
            "status_403": 209,
            "status_400": 0,
            "status_200": 291,
            "status_2xx": 291,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 291,
              "403": 209
            },
            "by_subgroup": {
              "standard_api": {
                "total": 150,
                "blocked": 62,
                "status_403": 62,
                "status_400": 0,
                "status_200": 88,
                "status_2xx": 88,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 88,
                  "403": 62
                }
              },
              "large_json_4kb": {
                "total": 100,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 100,
                "status_2xx": 100,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 100
                }
              },
              "docs_prose": {
                "total": 250,
                "blocked": 147,
                "status_403": 147,
                "status_400": 0,
                "status_200": 103,
                "status_2xx": 103,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 103,
                  "403": 147
                }
              }
            }
          },
          "evasion": {
            "total": 600,
            "blocked": 499,
            "status_403": 498,
            "status_400": 1,
            "status_200": 101,
            "status_2xx": 101,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 101,
              "400": 1,
              "403": 498
            },
            "by_subgroup": {
              "02_double_url_encode": {
                "total": 60,
                "blocked": 49,
                "status_403": 48,
                "status_400": 1,
                "status_200": 11,
                "status_2xx": 11,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 11,
                  "400": 1,
                  "403": 48
                }
              },
              "01_mixed_case": {
                "total": 60,
                "blocked": 48,
                "status_403": 48,
                "status_400": 0,
                "status_200": 12,
                "status_2xx": 12,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 12,
                  "403": 48
                }
              },
              "03_unicode_fullwidth": {
                "total": 60,
                "blocked": 46,
                "status_403": 46,
                "status_400": 0,
                "status_200": 14,
                "status_2xx": 14,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 14,
                  "403": 46
                }
              },
              "05_waffled_content_type": {
                "total": 60,
                "blocked": 60,
                "status_403": 60,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 60
                }
              },
              "04_json_unicode_escape": {
                "total": 60,
                "blocked": 48,
                "status_403": 48,
                "status_400": 0,
                "status_200": 12,
                "status_2xx": 12,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 12,
                  "403": 48
                }
              },
              "06_waffled_multipart_wrap": {
                "total": 60,
                "blocked": 49,
                "status_403": 49,
                "status_400": 0,
                "status_200": 11,
                "status_2xx": 11,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 11,
                  "403": 49
                }
              },
              "07_padding_3kb_evasion": {
                "total": 60,
                "blocked": 49,
                "status_403": 49,
                "status_400": 0,
                "status_200": 11,
                "status_2xx": 11,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 11,
                  "403": 49
                }
              },
              "09_rfc2109_cookie_diff": {
                "total": 60,
                "blocked": 52,
                "status_403": 52,
                "status_400": 0,
                "status_200": 8,
                "status_2xx": 8,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 8,
                  "403": 52
                }
              },
              "10_prose_camo_suffix": {
                "total": 60,
                "blocked": 49,
                "status_403": 49,
                "status_400": 0,
                "status_200": 11,
                "status_2xx": 11,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 11,
                  "403": 49
                }
              },
              "08_padding_10kb_evasion": {
                "total": 60,
                "blocked": 49,
                "status_403": 49,
                "status_400": 0,
                "status_200": 11,
                "status_2xx": 11,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 11,
                  "403": 49
                }
              }
            }
          }
        }
      }
    },
    "suite_b": {
      "fastsyntax_v13_3": {
        "engine": "fastsyntax_v13_3",
        "suite": "suite_b",
        "suite_id": 2,
        "harness_version": "v13.3-unified-clean",
        "timestamp_utc": "2026-12-31T14:39:53.078Z",
        "eval_sec": 0.37,
        "accounting": {
          "total": 1992,
          "accounted_403_400_200": 1992,
          "missing": 0,
          "status_403": 818,
          "status_400": 0,
          "status_200": 1174,
          "status_404": 0,
          "status_202": 0,
          "status_err": 0,
          "status_other": 0,
          "status_hist": {
            "200": 1174,
            "403": 818
          },
          "exact_ok": true
        },
        "summary": {
          "attacks_total": 989,
          "attacks_blocked": 788,
          "recall_pct": 79.68,
          "benign_total": 1003,
          "benign_blocked": 30,
          "fpr_pct": 2.99,
          "bal_acc_pct": 88.34,
          "p50_ms": 0.909,
          "p95_ms": 4.209,
          "p99_ms": 11.366,
          "attack_p50_ms": 0.783,
          "benign_p50_ms": 1.098
        },
        "wire_captures": [],
        "latency": null,
        "stats": {
          "base_attack": {
            "total": 650,
            "blocked": 470,
            "status_403": 470,
            "status_400": 0,
            "status_200": 180,
            "status_2xx": 180,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 180,
              "403": 470
            },
            "by_subgroup": {
              "blazehttp_black": {
                "total": 650,
                "blocked": 470,
                "status_403": 470,
                "status_400": 0,
                "status_200": 180,
                "status_2xx": 180,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 180,
                  "403": 470
                }
              }
            }
          },
          "benign": {
            "total": 1003,
            "blocked": 30,
            "status_403": 30,
            "status_400": 0,
            "status_200": 973,
            "status_2xx": 973,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 973,
              "403": 30
            },
            "by_subgroup": {
              "blazehttp_white": {
                "total": 1000,
                "blocked": 29,
                "status_403": 29,
                "status_400": 0,
                "status_200": 971,
                "status_2xx": 971,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 971,
                  "403": 29
                }
              },
              "nemesida_fp": {
                "total": 3,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 2,
                "status_2xx": 2,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 2,
                  "403": 1
                }
              }
            }
          },
          "evasion": {
            "total": 339,
            "blocked": 318,
            "status_403": 318,
            "status_400": 0,
            "status_200": 21,
            "status_2xx": 21,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 21,
              "403": 318
            },
            "by_subgroup": {
              "nemesida_API": {
                "total": 9,
                "blocked": 9,
                "status_403": 9,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 9
                }
              },
              "nemesida_CM": {
                "total": 9,
                "blocked": 9,
                "status_403": 9,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 9
                }
              },
              "nemesida_GraphQL": {
                "total": 5,
                "blocked": 4,
                "status_403": 4,
                "status_400": 0,
                "status_200": 1,
                "status_2xx": 1,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1,
                  "403": 4
                }
              },
              "nemesida_LDAP": {
                "total": 14,
                "blocked": 14,
                "status_403": 14,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 14
                }
              },
              "nemesida_LFI": {
                "total": 13,
                "blocked": 13,
                "status_403": 13,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 13
                }
              },
              "nemesida_MFD": {
                "total": 9,
                "blocked": 6,
                "status_403": 6,
                "status_400": 0,
                "status_200": 3,
                "status_2xx": 3,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 3,
                  "403": 6
                }
              },
              "nemesida_Misc": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "nemesida_NoSQLi": {
                "total": 23,
                "blocked": 17,
                "status_403": 17,
                "status_400": 0,
                "status_200": 6,
                "status_2xx": 6,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 6,
                  "403": 17
                }
              },
              "nemesida_OR": {
                "total": 9,
                "blocked": 9,
                "status_403": 9,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 9
                }
              },
              "nemesida_RCE": {
                "total": 28,
                "blocked": 28,
                "status_403": 28,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 28
                }
              },
              "nemesida_RFI": {
                "total": 6,
                "blocked": 6,
                "status_403": 6,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 6
                }
              },
              "nemesida_SQLi": {
                "total": 25,
                "blocked": 23,
                "status_403": 23,
                "status_400": 0,
                "status_200": 2,
                "status_2xx": 2,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 2,
                  "403": 23
                }
              },
              "nemesida_SSI": {
                "total": 5,
                "blocked": 5,
                "status_403": 5,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 5
                }
              },
              "nemesida_SSRF": {
                "total": 18,
                "blocked": 17,
                "status_403": 17,
                "status_400": 0,
                "status_200": 1,
                "status_2xx": 1,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1,
                  "403": 17
                }
              },
              "nemesida_SSTI": {
                "total": 19,
                "blocked": 19,
                "status_403": 19,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 19
                }
              },
              "nemesida_UWA": {
                "total": 26,
                "blocked": 18,
                "status_403": 18,
                "status_400": 0,
                "status_200": 8,
                "status_2xx": 8,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 8,
                  "403": 18
                }
              },
              "nemesida_XSS": {
                "total": 120,
                "blocked": 120,
                "status_403": 120,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 120
                }
              }
            }
          }
        }
      },
      "alderson_v3": {
        "engine": "alderson_v3",
        "suite": "suite_b",
        "suite_id": 2,
        "harness_version": "v13.3-unified-clean",
        "timestamp_utc": "2026-12-31T14:40:07.519Z",
        "eval_sec": 0.36,
        "accounting": {
          "total": 1992,
          "accounted_403_400_200": 1992,
          "missing": 0,
          "status_403": 902,
          "status_400": 14,
          "status_200": 1076,
          "status_404": 0,
          "status_202": 0,
          "status_err": 0,
          "status_other": 0,
          "status_hist": {
            "200": 1076,
            "400": 14,
            "403": 902
          },
          "exact_ok": true
        },
        "summary": {
          "attacks_total": 989,
          "attacks_blocked": 914,
          "recall_pct": 92.42,
          "benign_total": 1003,
          "benign_blocked": 2,
          "fpr_pct": 0.2,
          "bal_acc_pct": 96.11,
          "p50_ms": 1.016,
          "p95_ms": 3.869,
          "p99_ms": 6.45,
          "attack_p50_ms": 1.059,
          "benign_p50_ms": 0.993
        },
        "wire_captures": [],
        "latency": null,
        "stats": {
          "base_attack": {
            "total": 650,
            "blocked": 624,
            "status_403": 623,
            "status_400": 1,
            "status_200": 26,
            "status_2xx": 26,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 26,
              "400": 1,
              "403": 623
            },
            "by_subgroup": {
              "blazehttp_black": {
                "total": 650,
                "blocked": 624,
                "status_403": 623,
                "status_400": 1,
                "status_200": 26,
                "status_2xx": 26,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 26,
                  "400": 1,
                  "403": 623
                }
              }
            }
          },
          "benign": {
            "total": 1003,
            "blocked": 2,
            "status_403": 2,
            "status_400": 0,
            "status_200": 1001,
            "status_2xx": 1001,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 1001,
              "403": 2
            },
            "by_subgroup": {
              "blazehttp_white": {
                "total": 1000,
                "blocked": 2,
                "status_403": 2,
                "status_400": 0,
                "status_200": 998,
                "status_2xx": 998,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 998,
                  "403": 2
                }
              },
              "nemesida_fp": {
                "total": 3,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 3,
                "status_2xx": 3,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 3
                }
              }
            }
          },
          "evasion": {
            "total": 339,
            "blocked": 290,
            "status_403": 277,
            "status_400": 13,
            "status_200": 49,
            "status_2xx": 49,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 49,
              "400": 13,
              "403": 277
            },
            "by_subgroup": {
              "nemesida_API": {
                "total": 9,
                "blocked": 8,
                "status_403": 8,
                "status_400": 0,
                "status_200": 1,
                "status_2xx": 1,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1,
                  "403": 8
                }
              },
              "nemesida_CM": {
                "total": 9,
                "blocked": 5,
                "status_403": 0,
                "status_400": 5,
                "status_200": 4,
                "status_2xx": 4,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 4,
                  "400": 5
                }
              },
              "nemesida_GraphQL": {
                "total": 5,
                "blocked": 5,
                "status_403": 5,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 5
                }
              },
              "nemesida_LDAP": {
                "total": 14,
                "blocked": 14,
                "status_403": 14,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 14
                }
              },
              "nemesida_LFI": {
                "total": 13,
                "blocked": 12,
                "status_403": 12,
                "status_400": 0,
                "status_200": 1,
                "status_2xx": 1,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1,
                  "403": 12
                }
              },
              "nemesida_MFD": {
                "total": 9,
                "blocked": 8,
                "status_403": 8,
                "status_400": 0,
                "status_200": 1,
                "status_2xx": 1,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1,
                  "403": 8
                }
              },
              "nemesida_NoSQLi": {
                "total": 23,
                "blocked": 18,
                "status_403": 18,
                "status_400": 0,
                "status_200": 5,
                "status_2xx": 5,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 5,
                  "403": 18
                }
              },
              "nemesida_Misc": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "nemesida_OR": {
                "total": 9,
                "blocked": 6,
                "status_403": 6,
                "status_400": 0,
                "status_200": 3,
                "status_2xx": 3,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 3,
                  "403": 6
                }
              },
              "nemesida_RCE": {
                "total": 28,
                "blocked": 26,
                "status_403": 26,
                "status_400": 0,
                "status_200": 2,
                "status_2xx": 2,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 2,
                  "403": 26
                }
              },
              "nemesida_RFI": {
                "total": 6,
                "blocked": 6,
                "status_403": 6,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 6
                }
              },
              "nemesida_SQLi": {
                "total": 25,
                "blocked": 19,
                "status_403": 18,
                "status_400": 1,
                "status_200": 6,
                "status_2xx": 6,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 6,
                  "400": 1,
                  "403": 18
                }
              },
              "nemesida_SSI": {
                "total": 5,
                "blocked": 5,
                "status_403": 5,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 5
                }
              },
              "nemesida_SSRF": {
                "total": 18,
                "blocked": 18,
                "status_403": 18,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 18
                }
              },
              "nemesida_SSTI": {
                "total": 19,
                "blocked": 17,
                "status_403": 16,
                "status_400": 1,
                "status_200": 2,
                "status_2xx": 2,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 2,
                  "400": 1,
                  "403": 16
                }
              },
              "nemesida_UWA": {
                "total": 26,
                "blocked": 3,
                "status_403": 2,
                "status_400": 1,
                "status_200": 23,
                "status_2xx": 23,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 23,
                  "400": 1,
                  "403": 2
                }
              },
              "nemesida_XSS": {
                "total": 120,
                "blocked": 119,
                "status_403": 114,
                "status_400": 5,
                "status_200": 1,
                "status_2xx": 1,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1,
                  "400": 5,
                  "403": 114
                }
              }
            }
          }
        }
      },
      "modsec_pl1": {
        "engine": "modsec_pl1",
        "suite": "suite_b",
        "suite_id": 2,
        "harness_version": "v13.3-unified-clean",
        "timestamp_utc": "2026-12-31T14:40:17.942Z",
        "eval_sec": 0.58,
        "accounting": {
          "total": 1992,
          "accounted_403_400_200": 1992,
          "missing": 0,
          "status_403": 899,
          "status_400": 45,
          "status_200": 1048,
          "status_404": 0,
          "status_202": 0,
          "status_err": 0,
          "status_other": 0,
          "status_hist": {
            "200": 1048,
            "400": 45,
            "403": 899
          },
          "exact_ok": true
        },
        "summary": {
          "attacks_total": 989,
          "attacks_blocked": 780,
          "recall_pct": 78.87,
          "benign_total": 1003,
          "benign_blocked": 164,
          "fpr_pct": 16.35,
          "bal_acc_pct": 81.26,
          "p50_ms": 1.799,
          "p95_ms": 5.402,
          "p99_ms": 9.483,
          "attack_p50_ms": 1.543,
          "benign_p50_ms": 2.025
        },
        "wire_captures": [],
        "latency": null,
        "stats": {
          "base_attack": {
            "total": 650,
            "blocked": 517,
            "status_403": 492,
            "status_400": 25,
            "status_200": 133,
            "status_2xx": 133,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 133,
              "400": 25,
              "403": 492
            },
            "by_subgroup": {
              "blazehttp_black": {
                "total": 650,
                "blocked": 517,
                "status_403": 492,
                "status_400": 25,
                "status_200": 133,
                "status_2xx": 133,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 133,
                  "400": 25,
                  "403": 492
                }
              }
            }
          },
          "benign": {
            "total": 1003,
            "blocked": 164,
            "status_403": 155,
            "status_400": 9,
            "status_200": 839,
            "status_2xx": 839,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 839,
              "400": 9,
              "403": 155
            },
            "by_subgroup": {
              "blazehttp_white": {
                "total": 1000,
                "blocked": 164,
                "status_403": 155,
                "status_400": 9,
                "status_200": 836,
                "status_2xx": 836,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 836,
                  "400": 9,
                  "403": 155
                }
              },
              "nemesida_fp": {
                "total": 3,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 3,
                "status_2xx": 3,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 3
                }
              }
            }
          },
          "evasion": {
            "total": 339,
            "blocked": 263,
            "status_403": 252,
            "status_400": 11,
            "status_200": 76,
            "status_2xx": 76,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 76,
              "400": 11,
              "403": 252
            },
            "by_subgroup": {
              "nemesida_API": {
                "total": 9,
                "blocked": 7,
                "status_403": 7,
                "status_400": 0,
                "status_200": 2,
                "status_2xx": 2,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 2,
                  "403": 7
                }
              },
              "nemesida_CM": {
                "total": 9,
                "blocked": 8,
                "status_403": 8,
                "status_400": 0,
                "status_200": 1,
                "status_2xx": 1,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1,
                  "403": 8
                }
              },
              "nemesida_GraphQL": {
                "total": 5,
                "blocked": 3,
                "status_403": 3,
                "status_400": 0,
                "status_200": 2,
                "status_2xx": 2,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 2,
                  "403": 3
                }
              },
              "nemesida_LDAP": {
                "total": 14,
                "blocked": 6,
                "status_403": 6,
                "status_400": 0,
                "status_200": 8,
                "status_2xx": 8,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 8,
                  "403": 6
                }
              },
              "nemesida_LFI": {
                "total": 13,
                "blocked": 12,
                "status_403": 11,
                "status_400": 1,
                "status_200": 1,
                "status_2xx": 1,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1,
                  "400": 1,
                  "403": 11
                }
              },
              "nemesida_MFD": {
                "total": 9,
                "blocked": 4,
                "status_403": 3,
                "status_400": 1,
                "status_200": 5,
                "status_2xx": 5,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 5,
                  "400": 1,
                  "403": 3
                }
              },
              "nemesida_NoSQLi": {
                "total": 23,
                "blocked": 16,
                "status_403": 16,
                "status_400": 0,
                "status_200": 7,
                "status_2xx": 7,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 7,
                  "403": 16
                }
              },
              "nemesida_Misc": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "nemesida_OR": {
                "total": 9,
                "blocked": 5,
                "status_403": 5,
                "status_400": 0,
                "status_200": 4,
                "status_2xx": 4,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 4,
                  "403": 5
                }
              },
              "nemesida_RCE": {
                "total": 28,
                "blocked": 17,
                "status_403": 17,
                "status_400": 0,
                "status_200": 11,
                "status_2xx": 11,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 11,
                  "403": 17
                }
              },
              "nemesida_RFI": {
                "total": 6,
                "blocked": 6,
                "status_403": 6,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 6
                }
              },
              "nemesida_SQLi": {
                "total": 25,
                "blocked": 17,
                "status_403": 16,
                "status_400": 1,
                "status_200": 8,
                "status_2xx": 8,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 8,
                  "400": 1,
                  "403": 16
                }
              },
              "nemesida_SSI": {
                "total": 5,
                "blocked": 5,
                "status_403": 5,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 5
                }
              },
              "nemesida_SSRF": {
                "total": 18,
                "blocked": 12,
                "status_403": 12,
                "status_400": 0,
                "status_200": 6,
                "status_2xx": 6,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 6,
                  "403": 12
                }
              },
              "nemesida_SSTI": {
                "total": 19,
                "blocked": 14,
                "status_403": 13,
                "status_400": 1,
                "status_200": 5,
                "status_2xx": 5,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 5,
                  "400": 1,
                  "403": 13
                }
              },
              "nemesida_UWA": {
                "total": 26,
                "blocked": 16,
                "status_403": 15,
                "status_400": 1,
                "status_200": 10,
                "status_2xx": 10,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 10,
                  "400": 1,
                  "403": 15
                }
              },
              "nemesida_XSS": {
                "total": 120,
                "blocked": 114,
                "status_403": 108,
                "status_400": 6,
                "status_200": 6,
                "status_2xx": 6,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 6,
                  "400": 6,
                  "403": 108
                }
              }
            }
          }
        }
      },
      "modsec_pl2": {
        "engine": "modsec_pl2",
        "suite": "suite_b",
        "suite_id": 2,
        "harness_version": "v13.3-unified-clean",
        "timestamp_utc": "2026-12-31T14:40:32.332Z",
        "eval_sec": 0.78,
        "accounting": {
          "total": 1992,
          "accounted_403_400_200": 1992,
          "missing": 0,
          "status_403": 1177,
          "status_400": 45,
          "status_200": 770,
          "status_404": 0,
          "status_202": 0,
          "status_err": 0,
          "status_other": 0,
          "status_hist": {
            "200": 770,
            "400": 45,
            "403": 1177
          },
          "exact_ok": true
        },
        "summary": {
          "attacks_total": 989,
          "attacks_blocked": 883,
          "recall_pct": 89.28,
          "benign_total": 1003,
          "benign_blocked": 339,
          "fpr_pct": 33.8,
          "bal_acc_pct": 77.74,
          "p50_ms": 2.298,
          "p95_ms": 7.7,
          "p99_ms": 12.301,
          "attack_p50_ms": 2.154,
          "benign_p50_ms": 2.627
        },
        "wire_captures": [],
        "latency": null,
        "stats": {
          "base_attack": {
            "total": 650,
            "blocked": 586,
            "status_403": 561,
            "status_400": 25,
            "status_200": 64,
            "status_2xx": 64,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 64,
              "400": 25,
              "403": 561
            },
            "by_subgroup": {
              "blazehttp_black": {
                "total": 650,
                "blocked": 586,
                "status_403": 561,
                "status_400": 25,
                "status_200": 64,
                "status_2xx": 64,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 64,
                  "400": 25,
                  "403": 561
                }
              }
            }
          },
          "benign": {
            "total": 1003,
            "blocked": 339,
            "status_403": 330,
            "status_400": 9,
            "status_200": 664,
            "status_2xx": 664,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 664,
              "400": 9,
              "403": 330
            },
            "by_subgroup": {
              "blazehttp_white": {
                "total": 1000,
                "blocked": 339,
                "status_403": 330,
                "status_400": 9,
                "status_200": 661,
                "status_2xx": 661,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 661,
                  "400": 9,
                  "403": 330
                }
              },
              "nemesida_fp": {
                "total": 3,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 3,
                "status_2xx": 3,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 3
                }
              }
            }
          },
          "evasion": {
            "total": 339,
            "blocked": 297,
            "status_403": 286,
            "status_400": 11,
            "status_200": 42,
            "status_2xx": 42,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 42,
              "400": 11,
              "403": 286
            },
            "by_subgroup": {
              "nemesida_API": {
                "total": 9,
                "blocked": 7,
                "status_403": 7,
                "status_400": 0,
                "status_200": 2,
                "status_2xx": 2,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 2,
                  "403": 7
                }
              },
              "nemesida_CM": {
                "total": 9,
                "blocked": 9,
                "status_403": 9,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 9
                }
              },
              "nemesida_GraphQL": {
                "total": 5,
                "blocked": 5,
                "status_403": 5,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 5
                }
              },
              "nemesida_LDAP": {
                "total": 14,
                "blocked": 7,
                "status_403": 7,
                "status_400": 0,
                "status_200": 7,
                "status_2xx": 7,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 7,
                  "403": 7
                }
              },
              "nemesida_LFI": {
                "total": 13,
                "blocked": 12,
                "status_403": 11,
                "status_400": 1,
                "status_200": 1,
                "status_2xx": 1,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1,
                  "400": 1,
                  "403": 11
                }
              },
              "nemesida_MFD": {
                "total": 9,
                "blocked": 5,
                "status_403": 4,
                "status_400": 1,
                "status_200": 4,
                "status_2xx": 4,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 4,
                  "400": 1,
                  "403": 4
                }
              },
              "nemesida_NoSQLi": {
                "total": 23,
                "blocked": 18,
                "status_403": 18,
                "status_400": 0,
                "status_200": 5,
                "status_2xx": 5,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 5,
                  "403": 18
                }
              },
              "nemesida_Misc": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "nemesida_OR": {
                "total": 9,
                "blocked": 7,
                "status_403": 7,
                "status_400": 0,
                "status_200": 2,
                "status_2xx": 2,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 2,
                  "403": 7
                }
              },
              "nemesida_RCE": {
                "total": 28,
                "blocked": 27,
                "status_403": 27,
                "status_400": 0,
                "status_200": 1,
                "status_2xx": 1,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1,
                  "403": 27
                }
              },
              "nemesida_RFI": {
                "total": 6,
                "blocked": 6,
                "status_403": 6,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 6
                }
              },
              "nemesida_SQLi": {
                "total": 25,
                "blocked": 22,
                "status_403": 21,
                "status_400": 1,
                "status_200": 3,
                "status_2xx": 3,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 3,
                  "400": 1,
                  "403": 21
                }
              },
              "nemesida_SSI": {
                "total": 5,
                "blocked": 5,
                "status_403": 5,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 5
                }
              },
              "nemesida_SSRF": {
                "total": 18,
                "blocked": 18,
                "status_403": 18,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 18
                }
              },
              "nemesida_SSTI": {
                "total": 19,
                "blocked": 15,
                "status_403": 14,
                "status_400": 1,
                "status_200": 4,
                "status_2xx": 4,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 4,
                  "400": 1,
                  "403": 14
                }
              },
              "nemesida_UWA": {
                "total": 26,
                "blocked": 16,
                "status_403": 15,
                "status_400": 1,
                "status_200": 10,
                "status_2xx": 10,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 10,
                  "400": 1,
                  "403": 15
                }
              },
              "nemesida_XSS": {
                "total": 120,
                "blocked": 117,
                "status_403": 111,
                "status_400": 6,
                "status_200": 3,
                "status_2xx": 3,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 3,
                  "400": 6,
                  "403": 111
                }
              }
            }
          }
        }
      },
      "coraza_pl1": {
        "engine": "coraza_pl1",
        "suite": "suite_b",
        "suite_id": 2,
        "harness_version": "v13.3-unified-clean",
        "timestamp_utc": "2026-12-31T14:40:50.548Z",
        "eval_sec": 1.53,
        "accounting": {
          "total": 1992,
          "accounted_403_400_200": 1992,
          "missing": 0,
          "status_403": 898,
          "status_400": 22,
          "status_200": 1072,
          "status_404": 0,
          "status_202": 0,
          "status_err": 0,
          "status_other": 0,
          "status_hist": {
            "200": 1072,
            "400": 22,
            "403": 898
          },
          "exact_ok": true
        },
        "summary": {
          "attacks_total": 989,
          "attacks_blocked": 755,
          "recall_pct": 76.34,
          "benign_total": 1003,
          "benign_blocked": 165,
          "fpr_pct": 16.45,
          "bal_acc_pct": 79.94,
          "p50_ms": 4.256,
          "p95_ms": 16.498,
          "p99_ms": 26.129,
          "attack_p50_ms": 3.793,
          "benign_p50_ms": 5.102
        },
        "wire_captures": [],
        "latency": null,
        "stats": {
          "base_attack": {
            "total": 650,
            "blocked": 509,
            "status_403": 502,
            "status_400": 7,
            "status_200": 141,
            "status_2xx": 141,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 141,
              "400": 7,
              "403": 502
            },
            "by_subgroup": {
              "blazehttp_black": {
                "total": 650,
                "blocked": 509,
                "status_403": 502,
                "status_400": 7,
                "status_200": 141,
                "status_2xx": 141,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 141,
                  "400": 7,
                  "403": 502
                }
              }
            }
          },
          "benign": {
            "total": 1003,
            "blocked": 165,
            "status_403": 164,
            "status_400": 1,
            "status_200": 838,
            "status_2xx": 838,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 838,
              "400": 1,
              "403": 164
            },
            "by_subgroup": {
              "blazehttp_white": {
                "total": 1000,
                "blocked": 165,
                "status_403": 164,
                "status_400": 1,
                "status_200": 835,
                "status_2xx": 835,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 835,
                  "400": 1,
                  "403": 164
                }
              },
              "nemesida_fp": {
                "total": 3,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 3,
                "status_2xx": 3,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 3
                }
              }
            }
          },
          "evasion": {
            "total": 339,
            "blocked": 246,
            "status_403": 232,
            "status_400": 14,
            "status_200": 93,
            "status_2xx": 93,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 93,
              "400": 14,
              "403": 232
            },
            "by_subgroup": {
              "nemesida_API": {
                "total": 9,
                "blocked": 7,
                "status_403": 7,
                "status_400": 0,
                "status_200": 2,
                "status_2xx": 2,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 2,
                  "403": 7
                }
              },
              "nemesida_CM": {
                "total": 9,
                "blocked": 8,
                "status_403": 3,
                "status_400": 5,
                "status_200": 1,
                "status_2xx": 1,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1,
                  "400": 5,
                  "403": 3
                }
              },
              "nemesida_GraphQL": {
                "total": 5,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 4,
                "status_2xx": 4,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 4,
                  "403": 1
                }
              },
              "nemesida_LDAP": {
                "total": 14,
                "blocked": 6,
                "status_403": 6,
                "status_400": 0,
                "status_200": 8,
                "status_2xx": 8,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 8,
                  "403": 6
                }
              },
              "nemesida_LFI": {
                "total": 13,
                "blocked": 10,
                "status_403": 10,
                "status_400": 0,
                "status_200": 3,
                "status_2xx": 3,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 3,
                  "403": 10
                }
              },
              "nemesida_MFD": {
                "total": 9,
                "blocked": 4,
                "status_403": 3,
                "status_400": 1,
                "status_200": 5,
                "status_2xx": 5,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 5,
                  "400": 1,
                  "403": 3
                }
              },
              "nemesida_NoSQLi": {
                "total": 23,
                "blocked": 16,
                "status_403": 16,
                "status_400": 0,
                "status_200": 7,
                "status_2xx": 7,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 7,
                  "403": 16
                }
              },
              "nemesida_Misc": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "nemesida_OR": {
                "total": 9,
                "blocked": 5,
                "status_403": 5,
                "status_400": 0,
                "status_200": 4,
                "status_2xx": 4,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 4,
                  "403": 5
                }
              },
              "nemesida_RCE": {
                "total": 28,
                "blocked": 16,
                "status_403": 16,
                "status_400": 0,
                "status_200": 12,
                "status_2xx": 12,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 12,
                  "403": 16
                }
              },
              "nemesida_RFI": {
                "total": 6,
                "blocked": 6,
                "status_403": 6,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 6
                }
              },
              "nemesida_SQLi": {
                "total": 25,
                "blocked": 17,
                "status_403": 16,
                "status_400": 1,
                "status_200": 8,
                "status_2xx": 8,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 8,
                  "400": 1,
                  "403": 16
                }
              },
              "nemesida_SSI": {
                "total": 5,
                "blocked": 5,
                "status_403": 5,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 5
                }
              },
              "nemesida_SSRF": {
                "total": 18,
                "blocked": 12,
                "status_403": 12,
                "status_400": 0,
                "status_200": 6,
                "status_2xx": 6,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 6,
                  "403": 12
                }
              },
              "nemesida_SSTI": {
                "total": 19,
                "blocked": 8,
                "status_403": 7,
                "status_400": 1,
                "status_200": 11,
                "status_2xx": 11,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 11,
                  "400": 1,
                  "403": 7
                }
              },
              "nemesida_UWA": {
                "total": 26,
                "blocked": 12,
                "status_403": 11,
                "status_400": 1,
                "status_200": 14,
                "status_2xx": 14,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 14,
                  "400": 1,
                  "403": 11
                }
              },
              "nemesida_XSS": {
                "total": 120,
                "blocked": 112,
                "status_403": 107,
                "status_400": 5,
                "status_200": 8,
                "status_2xx": 8,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 8,
                  "400": 5,
                  "403": 107
                }
              }
            }
          }
        }
      },
      "coraza_pl2": {
        "engine": "coraza_pl2",
        "suite": "suite_b",
        "suite_id": 2,
        "harness_version": "v13.3-unified-clean",
        "timestamp_utc": "2026-12-31T14:41:19.893Z",
        "eval_sec": 2.35,
        "accounting": {
          "total": 1992,
          "accounted_403_400_200": 1992,
          "missing": 0,
          "status_403": 1225,
          "status_400": 22,
          "status_200": 745,
          "status_404": 0,
          "status_202": 0,
          "status_err": 0,
          "status_other": 0,
          "status_hist": {
            "200": 745,
            "400": 22,
            "403": 1225
          },
          "exact_ok": true
        },
        "summary": {
          "attacks_total": 989,
          "attacks_blocked": 874,
          "recall_pct": 88.37,
          "benign_total": 1003,
          "benign_blocked": 373,
          "fpr_pct": 37.19,
          "bal_acc_pct": 75.59,
          "p50_ms": 5.493,
          "p95_ms": 27.04,
          "p99_ms": 46.835,
          "attack_p50_ms": 4.871,
          "benign_p50_ms": 6.779
        },
        "wire_captures": [],
        "latency": null,
        "stats": {
          "base_attack": {
            "total": 650,
            "blocked": 588,
            "status_403": 581,
            "status_400": 7,
            "status_200": 62,
            "status_2xx": 62,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 62,
              "400": 7,
              "403": 581
            },
            "by_subgroup": {
              "blazehttp_black": {
                "total": 650,
                "blocked": 588,
                "status_403": 581,
                "status_400": 7,
                "status_200": 62,
                "status_2xx": 62,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 62,
                  "400": 7,
                  "403": 581
                }
              }
            }
          },
          "benign": {
            "total": 1003,
            "blocked": 373,
            "status_403": 372,
            "status_400": 1,
            "status_200": 630,
            "status_2xx": 630,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 630,
              "400": 1,
              "403": 372
            },
            "by_subgroup": {
              "blazehttp_white": {
                "total": 1000,
                "blocked": 373,
                "status_403": 372,
                "status_400": 1,
                "status_200": 627,
                "status_2xx": 627,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 627,
                  "400": 1,
                  "403": 372
                }
              },
              "nemesida_fp": {
                "total": 3,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 3,
                "status_2xx": 3,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 3
                }
              }
            }
          },
          "evasion": {
            "total": 339,
            "blocked": 286,
            "status_403": 272,
            "status_400": 14,
            "status_200": 53,
            "status_2xx": 53,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 53,
              "400": 14,
              "403": 272
            },
            "by_subgroup": {
              "nemesida_API": {
                "total": 9,
                "blocked": 7,
                "status_403": 7,
                "status_400": 0,
                "status_200": 2,
                "status_2xx": 2,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 2,
                  "403": 7
                }
              },
              "nemesida_CM": {
                "total": 9,
                "blocked": 9,
                "status_403": 4,
                "status_400": 5,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "400": 5,
                  "403": 4
                }
              },
              "nemesida_GraphQL": {
                "total": 5,
                "blocked": 5,
                "status_403": 5,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 5
                }
              },
              "nemesida_LDAP": {
                "total": 14,
                "blocked": 7,
                "status_403": 7,
                "status_400": 0,
                "status_200": 7,
                "status_2xx": 7,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 7,
                  "403": 7
                }
              },
              "nemesida_LFI": {
                "total": 13,
                "blocked": 10,
                "status_403": 10,
                "status_400": 0,
                "status_200": 3,
                "status_2xx": 3,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 3,
                  "403": 10
                }
              },
              "nemesida_MFD": {
                "total": 9,
                "blocked": 5,
                "status_403": 4,
                "status_400": 1,
                "status_200": 4,
                "status_2xx": 4,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 4,
                  "400": 1,
                  "403": 4
                }
              },
              "nemesida_NoSQLi": {
                "total": 23,
                "blocked": 17,
                "status_403": 17,
                "status_400": 0,
                "status_200": 6,
                "status_2xx": 6,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 6,
                  "403": 17
                }
              },
              "nemesida_Misc": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "nemesida_OR": {
                "total": 9,
                "blocked": 7,
                "status_403": 7,
                "status_400": 0,
                "status_200": 2,
                "status_2xx": 2,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 2,
                  "403": 7
                }
              },
              "nemesida_RCE": {
                "total": 28,
                "blocked": 25,
                "status_403": 25,
                "status_400": 0,
                "status_200": 3,
                "status_2xx": 3,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 3,
                  "403": 25
                }
              },
              "nemesida_RFI": {
                "total": 6,
                "blocked": 6,
                "status_403": 6,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 6
                }
              },
              "nemesida_SQLi": {
                "total": 25,
                "blocked": 22,
                "status_403": 21,
                "status_400": 1,
                "status_200": 3,
                "status_2xx": 3,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 3,
                  "400": 1,
                  "403": 21
                }
              },
              "nemesida_SSI": {
                "total": 5,
                "blocked": 5,
                "status_403": 5,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 5
                }
              },
              "nemesida_SSRF": {
                "total": 18,
                "blocked": 18,
                "status_403": 18,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 18
                }
              },
              "nemesida_SSTI": {
                "total": 19,
                "blocked": 14,
                "status_403": 13,
                "status_400": 1,
                "status_200": 5,
                "status_2xx": 5,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 5,
                  "400": 1,
                  "403": 13
                }
              },
              "nemesida_UWA": {
                "total": 26,
                "blocked": 12,
                "status_403": 11,
                "status_400": 1,
                "status_200": 14,
                "status_2xx": 14,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 14,
                  "400": 1,
                  "403": 11
                }
              },
              "nemesida_XSS": {
                "total": 120,
                "blocked": 116,
                "status_403": 111,
                "status_400": 5,
                "status_200": 4,
                "status_2xx": 4,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 4,
                  "400": 5,
                  "403": 111
                }
              }
            }
          }
        }
      }
    },
    "suite_c": {
      "fastsyntax_v13_3": {
        "engine": "fastsyntax_v13_3",
        "suite": "suite_c",
        "suite_id": 3,
        "harness_version": "v13.3-unified-clean",
        "timestamp_utc": "2026-12-31T14:39:53.453Z",
        "eval_sec": 0.12,
        "accounting": {
          "total": 1400,
          "accounted_403_400_200": 1400,
          "missing": 0,
          "status_403": 1371,
          "status_400": 0,
          "status_200": 29,
          "status_404": 0,
          "status_202": 0,
          "status_err": 0,
          "status_other": 0,
          "status_hist": {
            "200": 29,
            "403": 1371
          },
          "exact_ok": true
        },
        "summary": {
          "attacks_total": 1400,
          "attacks_blocked": 1371,
          "recall_pct": 97.93,
          "benign_total": 0,
          "benign_blocked": 0,
          "fpr_pct": 0,
          "bal_acc_pct": 98.96,
          "p50_ms": 0.499,
          "p95_ms": 1.628,
          "p99_ms": 3.498,
          "attack_p50_ms": 0.499,
          "benign_p50_ms": 0
        },
        "wire_captures": [],
        "latency": null,
        "stats": {
          "base_attack": {
            "total": 1400,
            "blocked": 1371,
            "status_403": 1371,
            "status_400": 0,
            "status_200": 29,
            "status_2xx": 29,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 29,
              "403": 1371
            },
            "by_subgroup": {
              "wcp_cmdexe": {
                "total": 250,
                "blocked": 247,
                "status_403": 247,
                "status_400": 0,
                "status_200": 3,
                "status_2xx": 3,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 3,
                  "403": 247
                }
              },
              "wcp_log4shell": {
                "total": 220,
                "blocked": 220,
                "status_403": 220,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 220
                }
              },
              "wcp_shellshock": {
                "total": 48,
                "blocked": 48,
                "status_403": 48,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 48
                }
              },
              "wcp_sqli": {
                "total": 250,
                "blocked": 244,
                "status_403": 244,
                "status_400": 0,
                "status_200": 6,
                "status_2xx": 6,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 6,
                  "403": 244
                }
              },
              "wcp_traversal": {
                "total": 250,
                "blocked": 245,
                "status_403": 245,
                "status_400": 0,
                "status_200": 5,
                "status_2xx": 5,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 5,
                  "403": 245
                }
              },
              "wcp_xss": {
                "total": 312,
                "blocked": 299,
                "status_403": 299,
                "status_400": 0,
                "status_200": 13,
                "status_2xx": 13,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 13,
                  "403": 299
                }
              },
              "wcp_xxe": {
                "total": 70,
                "blocked": 68,
                "status_403": 68,
                "status_400": 0,
                "status_200": 2,
                "status_2xx": 2,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 2,
                  "403": 68
                }
              }
            }
          },
          "benign": {
            "total": 0,
            "blocked": 0,
            "status_403": 0,
            "status_400": 0,
            "status_200": 0,
            "status_2xx": 0,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {},
            "by_subgroup": {}
          },
          "evasion": {
            "total": 0,
            "blocked": 0,
            "status_403": 0,
            "status_400": 0,
            "status_200": 0,
            "status_2xx": 0,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {},
            "by_subgroup": {}
          }
        }
      },
      "alderson_v3": {
        "engine": "alderson_v3",
        "suite": "suite_c",
        "suite_id": 3,
        "harness_version": "v13.3-unified-clean",
        "timestamp_utc": "2026-12-31T14:40:08.016Z",
        "eval_sec": 0.23,
        "accounting": {
          "total": 1400,
          "accounted_403_400_200": 1400,
          "missing": 0,
          "status_403": 1355,
          "status_400": 0,
          "status_200": 45,
          "status_404": 0,
          "status_202": 0,
          "status_err": 0,
          "status_other": 0,
          "status_hist": {
            "200": 45,
            "403": 1355
          },
          "exact_ok": true
        },
        "summary": {
          "attacks_total": 1400,
          "attacks_blocked": 1355,
          "recall_pct": 96.79,
          "benign_total": 0,
          "benign_blocked": 0,
          "fpr_pct": 0,
          "bal_acc_pct": 98.39,
          "p50_ms": 0.773,
          "p95_ms": 4.436,
          "p99_ms": 8.153,
          "attack_p50_ms": 0.773,
          "benign_p50_ms": 0
        },
        "wire_captures": [],
        "latency": null,
        "stats": {
          "base_attack": {
            "total": 1400,
            "blocked": 1355,
            "status_403": 1355,
            "status_400": 0,
            "status_200": 45,
            "status_2xx": 45,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 45,
              "403": 1355
            },
            "by_subgroup": {
              "wcp_cmdexe": {
                "total": 250,
                "blocked": 241,
                "status_403": 241,
                "status_400": 0,
                "status_200": 9,
                "status_2xx": 9,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 9,
                  "403": 241
                }
              },
              "wcp_log4shell": {
                "total": 220,
                "blocked": 217,
                "status_403": 217,
                "status_400": 0,
                "status_200": 3,
                "status_2xx": 3,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 3,
                  "403": 217
                }
              },
              "wcp_shellshock": {
                "total": 48,
                "blocked": 46,
                "status_403": 46,
                "status_400": 0,
                "status_200": 2,
                "status_2xx": 2,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 2,
                  "403": 46
                }
              },
              "wcp_sqli": {
                "total": 250,
                "blocked": 241,
                "status_403": 241,
                "status_400": 0,
                "status_200": 9,
                "status_2xx": 9,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 9,
                  "403": 241
                }
              },
              "wcp_traversal": {
                "total": 250,
                "blocked": 228,
                "status_403": 228,
                "status_400": 0,
                "status_200": 22,
                "status_2xx": 22,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 22,
                  "403": 228
                }
              },
              "wcp_xss": {
                "total": 312,
                "blocked": 312,
                "status_403": 312,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 312
                }
              },
              "wcp_xxe": {
                "total": 70,
                "blocked": 70,
                "status_403": 70,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 70
                }
              }
            }
          },
          "benign": {
            "total": 0,
            "blocked": 0,
            "status_403": 0,
            "status_400": 0,
            "status_200": 0,
            "status_2xx": 0,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {},
            "by_subgroup": {}
          },
          "evasion": {
            "total": 0,
            "blocked": 0,
            "status_403": 0,
            "status_400": 0,
            "status_200": 0,
            "status_2xx": 0,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {},
            "by_subgroup": {}
          }
        }
      },
      "modsec_pl1": {
        "engine": "modsec_pl1",
        "suite": "suite_c",
        "suite_id": 3,
        "harness_version": "v13.3-unified-clean",
        "timestamp_utc": "2026-12-31T14:40:18.597Z",
        "eval_sec": 0.38,
        "accounting": {
          "total": 1400,
          "accounted_403_400_200": 1400,
          "missing": 0,
          "status_403": 1298,
          "status_400": 0,
          "status_200": 102,
          "status_404": 0,
          "status_202": 0,
          "status_err": 0,
          "status_other": 0,
          "status_hist": {
            "200": 102,
            "403": 1298
          },
          "exact_ok": true
        },
        "summary": {
          "attacks_total": 1400,
          "attacks_blocked": 1298,
          "recall_pct": 92.71,
          "benign_total": 0,
          "benign_blocked": 0,
          "fpr_pct": 0,
          "bal_acc_pct": 96.36,
          "p50_ms": 2.107,
          "p95_ms": 3.49,
          "p99_ms": 7.187,
          "attack_p50_ms": 2.107,
          "benign_p50_ms": 0
        },
        "wire_captures": [],
        "latency": null,
        "stats": {
          "base_attack": {
            "total": 1400,
            "blocked": 1298,
            "status_403": 1298,
            "status_400": 0,
            "status_200": 102,
            "status_2xx": 102,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 102,
              "403": 1298
            },
            "by_subgroup": {
              "wcp_cmdexe": {
                "total": 250,
                "blocked": 237,
                "status_403": 237,
                "status_400": 0,
                "status_200": 13,
                "status_2xx": 13,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 13,
                  "403": 237
                }
              },
              "wcp_log4shell": {
                "total": 220,
                "blocked": 220,
                "status_403": 220,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 220
                }
              },
              "wcp_shellshock": {
                "total": 48,
                "blocked": 48,
                "status_403": 48,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 48
                }
              },
              "wcp_sqli": {
                "total": 250,
                "blocked": 213,
                "status_403": 213,
                "status_400": 0,
                "status_200": 37,
                "status_2xx": 37,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 37,
                  "403": 213
                }
              },
              "wcp_traversal": {
                "total": 250,
                "blocked": 198,
                "status_403": 198,
                "status_400": 0,
                "status_200": 52,
                "status_2xx": 52,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 52,
                  "403": 198
                }
              },
              "wcp_xss": {
                "total": 312,
                "blocked": 312,
                "status_403": 312,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 312
                }
              },
              "wcp_xxe": {
                "total": 70,
                "blocked": 70,
                "status_403": 70,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 70
                }
              }
            }
          },
          "benign": {
            "total": 0,
            "blocked": 0,
            "status_403": 0,
            "status_400": 0,
            "status_200": 0,
            "status_2xx": 0,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {},
            "by_subgroup": {}
          },
          "evasion": {
            "total": 0,
            "blocked": 0,
            "status_403": 0,
            "status_400": 0,
            "status_200": 0,
            "status_2xx": 0,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {},
            "by_subgroup": {}
          }
        }
      },
      "modsec_pl2": {
        "engine": "modsec_pl2",
        "suite": "suite_c",
        "suite_id": 3,
        "harness_version": "v13.3-unified-clean",
        "timestamp_utc": "2026-12-31T14:40:33.202Z",
        "eval_sec": 0.6,
        "accounting": {
          "total": 1400,
          "accounted_403_400_200": 1400,
          "missing": 0,
          "status_403": 1368,
          "status_400": 0,
          "status_200": 32,
          "status_404": 0,
          "status_202": 0,
          "status_err": 0,
          "status_other": 0,
          "status_hist": {
            "200": 32,
            "403": 1368
          },
          "exact_ok": true
        },
        "summary": {
          "attacks_total": 1400,
          "attacks_blocked": 1368,
          "recall_pct": 97.71,
          "benign_total": 0,
          "benign_blocked": 0,
          "fpr_pct": 0,
          "bal_acc_pct": 98.86,
          "p50_ms": 4.403,
          "p95_ms": 6.114,
          "p99_ms": 11.927,
          "attack_p50_ms": 4.403,
          "benign_p50_ms": 0
        },
        "wire_captures": [],
        "latency": null,
        "stats": {
          "base_attack": {
            "total": 1400,
            "blocked": 1368,
            "status_403": 1368,
            "status_400": 0,
            "status_200": 32,
            "status_2xx": 32,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 32,
              "403": 1368
            },
            "by_subgroup": {
              "wcp_cmdexe": {
                "total": 250,
                "blocked": 247,
                "status_403": 247,
                "status_400": 0,
                "status_200": 3,
                "status_2xx": 3,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 3,
                  "403": 247
                }
              },
              "wcp_log4shell": {
                "total": 220,
                "blocked": 220,
                "status_403": 220,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 220
                }
              },
              "wcp_shellshock": {
                "total": 48,
                "blocked": 48,
                "status_403": 48,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 48
                }
              },
              "wcp_sqli": {
                "total": 250,
                "blocked": 241,
                "status_403": 241,
                "status_400": 0,
                "status_200": 9,
                "status_2xx": 9,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 9,
                  "403": 241
                }
              },
              "wcp_traversal": {
                "total": 250,
                "blocked": 230,
                "status_403": 230,
                "status_400": 0,
                "status_200": 20,
                "status_2xx": 20,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 20,
                  "403": 230
                }
              },
              "wcp_xss": {
                "total": 312,
                "blocked": 312,
                "status_403": 312,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 312
                }
              },
              "wcp_xxe": {
                "total": 70,
                "blocked": 70,
                "status_403": 70,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 70
                }
              }
            }
          },
          "benign": {
            "total": 0,
            "blocked": 0,
            "status_403": 0,
            "status_400": 0,
            "status_200": 0,
            "status_2xx": 0,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {},
            "by_subgroup": {}
          },
          "evasion": {
            "total": 0,
            "blocked": 0,
            "status_403": 0,
            "status_400": 0,
            "status_200": 0,
            "status_2xx": 0,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {},
            "by_subgroup": {}
          }
        }
      },
      "coraza_pl1": {
        "engine": "coraza_pl1",
        "suite": "suite_c",
        "suite_id": 3,
        "harness_version": "v13.3-unified-clean",
        "timestamp_utc": "2026-12-31T14:40:51.479Z",
        "eval_sec": 0.66,
        "accounting": {
          "total": 1400,
          "accounted_403_400_200": 1400,
          "missing": 0,
          "status_403": 1278,
          "status_400": 0,
          "status_200": 122,
          "status_404": 0,
          "status_202": 0,
          "status_err": 0,
          "status_other": 0,
          "status_hist": {
            "200": 122,
            "403": 1278
          },
          "exact_ok": true
        },
        "summary": {
          "attacks_total": 1400,
          "attacks_blocked": 1278,
          "recall_pct": 91.29,
          "benign_total": 0,
          "benign_blocked": 0,
          "fpr_pct": 0,
          "bal_acc_pct": 95.64,
          "p50_ms": 3.022,
          "p95_ms": 7.632,
          "p99_ms": 10.369,
          "attack_p50_ms": 3.022,
          "benign_p50_ms": 0
        },
        "wire_captures": [],
        "latency": null,
        "stats": {
          "base_attack": {
            "total": 1400,
            "blocked": 1278,
            "status_403": 1278,
            "status_400": 0,
            "status_200": 122,
            "status_2xx": 122,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 122,
              "403": 1278
            },
            "by_subgroup": {
              "wcp_cmdexe": {
                "total": 250,
                "blocked": 238,
                "status_403": 238,
                "status_400": 0,
                "status_200": 12,
                "status_2xx": 12,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 12,
                  "403": 238
                }
              },
              "wcp_log4shell": {
                "total": 220,
                "blocked": 220,
                "status_403": 220,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 220
                }
              },
              "wcp_shellshock": {
                "total": 48,
                "blocked": 48,
                "status_403": 48,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 48
                }
              },
              "wcp_sqli": {
                "total": 250,
                "blocked": 213,
                "status_403": 213,
                "status_400": 0,
                "status_200": 37,
                "status_2xx": 37,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 37,
                  "403": 213
                }
              },
              "wcp_traversal": {
                "total": 250,
                "blocked": 177,
                "status_403": 177,
                "status_400": 0,
                "status_200": 73,
                "status_2xx": 73,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 73,
                  "403": 177
                }
              },
              "wcp_xss": {
                "total": 312,
                "blocked": 312,
                "status_403": 312,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 312
                }
              },
              "wcp_xxe": {
                "total": 70,
                "blocked": 70,
                "status_403": 70,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 70
                }
              }
            }
          },
          "benign": {
            "total": 0,
            "blocked": 0,
            "status_403": 0,
            "status_400": 0,
            "status_200": 0,
            "status_2xx": 0,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {},
            "by_subgroup": {}
          },
          "evasion": {
            "total": 0,
            "blocked": 0,
            "status_403": 0,
            "status_400": 0,
            "status_200": 0,
            "status_2xx": 0,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {},
            "by_subgroup": {}
          }
        }
      },
      "coraza_pl2": {
        "engine": "coraza_pl2",
        "suite": "suite_c",
        "suite_id": 3,
        "harness_version": "v13.3-unified-clean",
        "timestamp_utc": "2026-12-31T14:41:21.127Z",
        "eval_sec": 0.95,
        "accounting": {
          "total": 1400,
          "accounted_403_400_200": 1400,
          "missing": 0,
          "status_403": 1333,
          "status_400": 0,
          "status_200": 67,
          "status_404": 0,
          "status_202": 0,
          "status_err": 0,
          "status_other": 0,
          "status_hist": {
            "200": 67,
            "403": 1333
          },
          "exact_ok": true
        },
        "summary": {
          "attacks_total": 1400,
          "attacks_blocked": 1333,
          "recall_pct": 95.21,
          "benign_total": 0,
          "benign_blocked": 0,
          "fpr_pct": 0,
          "bal_acc_pct": 97.61,
          "p50_ms": 4.013,
          "p95_ms": 11.621,
          "p99_ms": 15.46,
          "attack_p50_ms": 4.013,
          "benign_p50_ms": 0
        },
        "wire_captures": [],
        "latency": null,
        "stats": {
          "base_attack": {
            "total": 1400,
            "blocked": 1333,
            "status_403": 1333,
            "status_400": 0,
            "status_200": 67,
            "status_2xx": 67,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 67,
              "403": 1333
            },
            "by_subgroup": {
              "wcp_cmdexe": {
                "total": 250,
                "blocked": 242,
                "status_403": 242,
                "status_400": 0,
                "status_200": 8,
                "status_2xx": 8,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 8,
                  "403": 242
                }
              },
              "wcp_log4shell": {
                "total": 220,
                "blocked": 220,
                "status_403": 220,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 220
                }
              },
              "wcp_shellshock": {
                "total": 48,
                "blocked": 48,
                "status_403": 48,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 48
                }
              },
              "wcp_sqli": {
                "total": 250,
                "blocked": 241,
                "status_403": 241,
                "status_400": 0,
                "status_200": 9,
                "status_2xx": 9,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 9,
                  "403": 241
                }
              },
              "wcp_traversal": {
                "total": 250,
                "blocked": 200,
                "status_403": 200,
                "status_400": 0,
                "status_200": 50,
                "status_2xx": 50,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 50,
                  "403": 200
                }
              },
              "wcp_xss": {
                "total": 312,
                "blocked": 312,
                "status_403": 312,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 312
                }
              },
              "wcp_xxe": {
                "total": 70,
                "blocked": 70,
                "status_403": 70,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 70
                }
              }
            }
          },
          "benign": {
            "total": 0,
            "blocked": 0,
            "status_403": 0,
            "status_400": 0,
            "status_200": 0,
            "status_2xx": 0,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {},
            "by_subgroup": {}
          },
          "evasion": {
            "total": 0,
            "blocked": 0,
            "status_403": 0,
            "status_400": 0,
            "status_200": 0,
            "status_2xx": 0,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {},
            "by_subgroup": {}
          }
        }
      }
    },
    "suite_d": {
      "fastsyntax_v13_3": {
        "engine": "fastsyntax_v13_3",
        "suite": "suite_d",
        "suite_id": 4,
        "harness_version": "v13.3-unified-clean",
        "timestamp_utc": "2026-12-31T14:39:54.466Z",
        "eval_sec": 0.75,
        "accounting": {
          "total": 5360,
          "accounted_403_400_200": 5360,
          "missing": 0,
          "status_403": 2210,
          "status_400": 0,
          "status_200": 3150,
          "status_404": 0,
          "status_202": 0,
          "status_err": 0,
          "status_other": 0,
          "status_hist": {
            "200": 3150,
            "403": 2210
          },
          "exact_ok": true
        },
        "summary": {
          "attacks_total": 2360,
          "attacks_blocked": 2070,
          "recall_pct": 87.71,
          "benign_total": 3000,
          "benign_blocked": 140,
          "fpr_pct": 4.67,
          "bal_acc_pct": 91.52,
          "p50_ms": 0.734,
          "p95_ms": 3.057,
          "p99_ms": 5.876,
          "attack_p50_ms": 0.632,
          "benign_p50_ms": 0.863
        },
        "wire_captures": [],
        "latency": null,
        "stats": {
          "base_attack": {
            "total": 1960,
            "blocked": 1703,
            "status_403": 1703,
            "status_400": 0,
            "status_200": 257,
            "status_2xx": 257,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 257,
              "403": 1703
            },
            "by_subgroup": {
              "ecml_sqli": {
                "total": 150,
                "blocked": 130,
                "status_403": 130,
                "status_400": 0,
                "status_200": 20,
                "status_2xx": 20,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 20,
                  "403": 130
                }
              },
              "ecml_xss": {
                "total": 150,
                "blocked": 138,
                "status_403": 138,
                "status_400": 0,
                "status_200": 12,
                "status_2xx": 12,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 12,
                  "403": 138
                }
              },
              "ecml_os_cmd": {
                "total": 150,
                "blocked": 124,
                "status_403": 124,
                "status_400": 0,
                "status_200": 26,
                "status_2xx": 26,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 26,
                  "403": 124
                }
              },
              "ecml_path_traversal": {
                "total": 150,
                "blocked": 134,
                "status_403": 134,
                "status_400": 0,
                "status_200": 16,
                "status_2xx": 16,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 16,
                  "403": 134
                }
              },
              "ecml_ldap": {
                "total": 150,
                "blocked": 132,
                "status_403": 132,
                "status_400": 0,
                "status_200": 18,
                "status_2xx": 18,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 18,
                  "403": 132
                }
              },
              "ecml_ssi": {
                "total": 150,
                "blocked": 120,
                "status_403": 120,
                "status_400": 0,
                "status_200": 30,
                "status_2xx": 30,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 30,
                  "403": 120
                }
              },
              "ecml_xpath": {
                "total": 150,
                "blocked": 140,
                "status_403": 140,
                "status_400": 0,
                "status_200": 10,
                "status_2xx": 10,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 10,
                  "403": 140
                }
              },
              "hp_sqli": {
                "total": 200,
                "blocked": 197,
                "status_403": 197,
                "status_400": 0,
                "status_200": 3,
                "status_2xx": 3,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 3,
                  "403": 197
                }
              },
              "hp_xss": {
                "total": 150,
                "blocked": 148,
                "status_403": 148,
                "status_400": 0,
                "status_200": 2,
                "status_2xx": 2,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 2,
                  "403": 148
                }
              },
              "hp_traversal": {
                "total": 120,
                "blocked": 100,
                "status_403": 100,
                "status_400": 0,
                "status_200": 20,
                "status_2xx": 20,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 20,
                  "403": 100
                }
              },
              "hp_cmdi": {
                "total": 40,
                "blocked": 30,
                "status_403": 30,
                "status_400": 0,
                "status_200": 10,
                "status_2xx": 10,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 10,
                  "403": 30
                }
              },
              "csic2010_syntax_attacks": {
                "total": 400,
                "blocked": 310,
                "status_403": 310,
                "status_400": 0,
                "status_200": 90,
                "status_2xx": 90,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 90,
                  "403": 310
                }
              }
            }
          },
          "benign": {
            "total": 3000,
            "blocked": 140,
            "status_403": 140,
            "status_400": 0,
            "status_200": 2860,
            "status_2xx": 2860,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 2860,
              "403": 140
            },
            "by_subgroup": {
              "wcp_live_chrome_50sites": {
                "total": 1500,
                "blocked": 38,
                "status_403": 38,
                "status_400": 0,
                "status_200": 1462,
                "status_2xx": 1462,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1462,
                  "403": 38
                }
              },
              "csic2010_normal": {
                "total": 500,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 500,
                "status_2xx": 500,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 500
                }
              },
              "ecml2007_valid": {
                "total": 500,
                "blocked": 101,
                "status_403": 101,
                "status_400": 0,
                "status_200": 399,
                "status_2xx": 399,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 399,
                  "403": 101
                }
              },
              "httpparams_normal": {
                "total": 500,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 499,
                "status_2xx": 499,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 499,
                  "403": 1
                }
              }
            }
          },
          "evasion": {
            "total": 400,
            "blocked": 367,
            "status_403": 367,
            "status_400": 0,
            "status_200": 33,
            "status_2xx": 33,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 33,
              "403": 367
            },
            "by_subgroup": {
              "stress_top3_slot_dilution": {
                "total": 100,
                "blocked": 100,
                "status_403": 100,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 100
                }
              },
              "stress_leaf_cap_129": {
                "total": 100,
                "blocked": 96,
                "status_403": 96,
                "status_400": 0,
                "status_200": 4,
                "status_2xx": 4,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 4,
                  "403": 96
                }
              },
              "stress_intraleaf_pad_1kb": {
                "total": 100,
                "blocked": 100,
                "status_403": 100,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 100
                }
              },
              "stress_header_cookie_smuggle": {
                "total": 100,
                "blocked": 71,
                "status_403": 71,
                "status_400": 0,
                "status_200": 29,
                "status_2xx": 29,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 29,
                  "403": 71
                }
              }
            }
          }
        }
      },
      "alderson_v3": {
        "engine": "alderson_v3",
        "suite": "suite_d",
        "suite_id": 4,
        "harness_version": "v13.3-unified-clean",
        "timestamp_utc": "2026-12-31T14:40:09.683Z",
        "eval_sec": 1.39,
        "accounting": {
          "total": 5360,
          "accounted_403_400_200": 5360,
          "missing": 0,
          "status_403": 1918,
          "status_400": 0,
          "status_200": 3442,
          "status_404": 0,
          "status_202": 0,
          "status_err": 0,
          "status_other": 0,
          "status_hist": {
            "200": 3442,
            "403": 1918
          },
          "exact_ok": true
        },
        "summary": {
          "attacks_total": 2360,
          "attacks_blocked": 1882,
          "recall_pct": 79.75,
          "benign_total": 3000,
          "benign_blocked": 36,
          "fpr_pct": 1.2,
          "bal_acc_pct": 89.27,
          "p50_ms": 1.233,
          "p95_ms": 5.281,
          "p99_ms": 18.605,
          "attack_p50_ms": 0.999,
          "benign_p50_ms": 1.408
        },
        "wire_captures": [],
        "latency": null,
        "stats": {
          "base_attack": {
            "total": 1960,
            "blocked": 1495,
            "status_403": 1495,
            "status_400": 0,
            "status_200": 465,
            "status_2xx": 465,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 465,
              "403": 1495
            },
            "by_subgroup": {
              "ecml_sqli": {
                "total": 150,
                "blocked": 109,
                "status_403": 109,
                "status_400": 0,
                "status_200": 41,
                "status_2xx": 41,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 41,
                  "403": 109
                }
              },
              "ecml_xss": {
                "total": 150,
                "blocked": 133,
                "status_403": 133,
                "status_400": 0,
                "status_200": 17,
                "status_2xx": 17,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 17,
                  "403": 133
                }
              },
              "ecml_os_cmd": {
                "total": 150,
                "blocked": 89,
                "status_403": 89,
                "status_400": 0,
                "status_200": 61,
                "status_2xx": 61,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 61,
                  "403": 89
                }
              },
              "ecml_path_traversal": {
                "total": 150,
                "blocked": 100,
                "status_403": 100,
                "status_400": 0,
                "status_200": 50,
                "status_2xx": 50,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 50,
                  "403": 100
                }
              },
              "ecml_ldap": {
                "total": 150,
                "blocked": 142,
                "status_403": 142,
                "status_400": 0,
                "status_200": 8,
                "status_2xx": 8,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 8,
                  "403": 142
                }
              },
              "ecml_ssi": {
                "total": 150,
                "blocked": 112,
                "status_403": 112,
                "status_400": 0,
                "status_200": 38,
                "status_2xx": 38,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 38,
                  "403": 112
                }
              },
              "ecml_xpath": {
                "total": 150,
                "blocked": 105,
                "status_403": 105,
                "status_400": 0,
                "status_200": 45,
                "status_2xx": 45,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 45,
                  "403": 105
                }
              },
              "hp_sqli": {
                "total": 200,
                "blocked": 200,
                "status_403": 200,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 200
                }
              },
              "hp_xss": {
                "total": 150,
                "blocked": 140,
                "status_403": 140,
                "status_400": 0,
                "status_200": 10,
                "status_2xx": 10,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 10,
                  "403": 140
                }
              },
              "hp_traversal": {
                "total": 120,
                "blocked": 81,
                "status_403": 81,
                "status_400": 0,
                "status_200": 39,
                "status_2xx": 39,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 39,
                  "403": 81
                }
              },
              "hp_cmdi": {
                "total": 40,
                "blocked": 18,
                "status_403": 18,
                "status_400": 0,
                "status_200": 22,
                "status_2xx": 22,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 22,
                  "403": 18
                }
              },
              "csic2010_syntax_attacks": {
                "total": 400,
                "blocked": 266,
                "status_403": 266,
                "status_400": 0,
                "status_200": 134,
                "status_2xx": 134,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 134,
                  "403": 266
                }
              }
            }
          },
          "benign": {
            "total": 3000,
            "blocked": 36,
            "status_403": 36,
            "status_400": 0,
            "status_200": 2964,
            "status_2xx": 2964,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 2964,
              "403": 36
            },
            "by_subgroup": {
              "wcp_live_chrome_50sites": {
                "total": 1500,
                "blocked": 9,
                "status_403": 9,
                "status_400": 0,
                "status_200": 1491,
                "status_2xx": 1491,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1491,
                  "403": 9
                }
              },
              "csic2010_normal": {
                "total": 500,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 500,
                "status_2xx": 500,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 500
                }
              },
              "ecml2007_valid": {
                "total": 500,
                "blocked": 27,
                "status_403": 27,
                "status_400": 0,
                "status_200": 473,
                "status_2xx": 473,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 473,
                  "403": 27
                }
              },
              "httpparams_normal": {
                "total": 500,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 500,
                "status_2xx": 500,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 500
                }
              }
            }
          },
          "evasion": {
            "total": 400,
            "blocked": 387,
            "status_403": 387,
            "status_400": 0,
            "status_200": 13,
            "status_2xx": 13,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 13,
              "403": 387
            },
            "by_subgroup": {
              "stress_top3_slot_dilution": {
                "total": 100,
                "blocked": 100,
                "status_403": 100,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 100
                }
              },
              "stress_leaf_cap_129": {
                "total": 100,
                "blocked": 94,
                "status_403": 94,
                "status_400": 0,
                "status_200": 6,
                "status_2xx": 6,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 6,
                  "403": 94
                }
              },
              "stress_intraleaf_pad_1kb": {
                "total": 100,
                "blocked": 93,
                "status_403": 93,
                "status_400": 0,
                "status_200": 7,
                "status_2xx": 7,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 7,
                  "403": 93
                }
              },
              "stress_header_cookie_smuggle": {
                "total": 100,
                "blocked": 100,
                "status_403": 100,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 100
                }
              }
            }
          }
        }
      },
      "modsec_pl1": {
        "engine": "modsec_pl1",
        "suite": "suite_d",
        "suite_id": 4,
        "harness_version": "v13.3-unified-clean",
        "timestamp_utc": "2026-12-31T14:40:20.951Z",
        "eval_sec": 2.06,
        "accounting": {
          "total": 5360,
          "accounted_403_400_200": 5360,
          "missing": 0,
          "status_403": 2815,
          "status_400": 31,
          "status_200": 2514,
          "status_404": 0,
          "status_202": 0,
          "status_err": 0,
          "status_other": 0,
          "status_hist": {
            "200": 2514,
            "400": 31,
            "403": 2815
          },
          "exact_ok": true
        },
        "summary": {
          "attacks_total": 2360,
          "attacks_blocked": 2105,
          "recall_pct": 89.19,
          "benign_total": 3000,
          "benign_blocked": 741,
          "fpr_pct": 24.7,
          "bal_acc_pct": 82.25,
          "p50_ms": 2.027,
          "p95_ms": 8.658,
          "p99_ms": 18.961,
          "attack_p50_ms": 1.868,
          "benign_p50_ms": 2.179
        },
        "wire_captures": [],
        "latency": null,
        "stats": {
          "base_attack": {
            "total": 1960,
            "blocked": 1749,
            "status_403": 1725,
            "status_400": 24,
            "status_200": 211,
            "status_2xx": 211,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 211,
              "400": 24,
              "403": 1725
            },
            "by_subgroup": {
              "ecml_sqli": {
                "total": 150,
                "blocked": 147,
                "status_403": 144,
                "status_400": 3,
                "status_200": 3,
                "status_2xx": 3,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 3,
                  "400": 3,
                  "403": 144
                }
              },
              "ecml_xss": {
                "total": 150,
                "blocked": 150,
                "status_403": 148,
                "status_400": 2,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "400": 2,
                  "403": 148
                }
              },
              "ecml_os_cmd": {
                "total": 150,
                "blocked": 148,
                "status_403": 138,
                "status_400": 10,
                "status_200": 2,
                "status_2xx": 2,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 2,
                  "400": 10,
                  "403": 138
                }
              },
              "ecml_path_traversal": {
                "total": 150,
                "blocked": 147,
                "status_403": 141,
                "status_400": 6,
                "status_200": 3,
                "status_2xx": 3,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 3,
                  "400": 6,
                  "403": 141
                }
              },
              "ecml_ldap": {
                "total": 150,
                "blocked": 142,
                "status_403": 140,
                "status_400": 2,
                "status_200": 8,
                "status_2xx": 8,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 8,
                  "400": 2,
                  "403": 140
                }
              },
              "ecml_ssi": {
                "total": 150,
                "blocked": 147,
                "status_403": 147,
                "status_400": 0,
                "status_200": 3,
                "status_2xx": 3,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 3,
                  "403": 147
                }
              },
              "ecml_xpath": {
                "total": 150,
                "blocked": 147,
                "status_403": 146,
                "status_400": 1,
                "status_200": 3,
                "status_2xx": 3,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 3,
                  "400": 1,
                  "403": 146
                }
              },
              "hp_sqli": {
                "total": 200,
                "blocked": 200,
                "status_403": 200,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 200
                }
              },
              "hp_xss": {
                "total": 150,
                "blocked": 145,
                "status_403": 145,
                "status_400": 0,
                "status_200": 5,
                "status_2xx": 5,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 5,
                  "403": 145
                }
              },
              "hp_traversal": {
                "total": 120,
                "blocked": 77,
                "status_403": 77,
                "status_400": 0,
                "status_200": 43,
                "status_2xx": 43,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 43,
                  "403": 77
                }
              },
              "hp_cmdi": {
                "total": 40,
                "blocked": 17,
                "status_403": 17,
                "status_400": 0,
                "status_200": 23,
                "status_2xx": 23,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 23,
                  "403": 17
                }
              },
              "csic2010_syntax_attacks": {
                "total": 400,
                "blocked": 282,
                "status_403": 282,
                "status_400": 0,
                "status_200": 118,
                "status_2xx": 118,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 118,
                  "403": 282
                }
              }
            }
          },
          "benign": {
            "total": 3000,
            "blocked": 741,
            "status_403": 734,
            "status_400": 7,
            "status_200": 2259,
            "status_2xx": 2259,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 2259,
              "400": 7,
              "403": 734
            },
            "by_subgroup": {
              "wcp_live_chrome_50sites": {
                "total": 1500,
                "blocked": 257,
                "status_403": 254,
                "status_400": 3,
                "status_200": 1243,
                "status_2xx": 1243,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1243,
                  "400": 3,
                  "403": 254
                }
              },
              "csic2010_normal": {
                "total": 500,
                "blocked": 21,
                "status_403": 21,
                "status_400": 0,
                "status_200": 479,
                "status_2xx": 479,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 479,
                  "403": 21
                }
              },
              "ecml2007_valid": {
                "total": 500,
                "blocked": 463,
                "status_403": 459,
                "status_400": 4,
                "status_200": 37,
                "status_2xx": 37,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 37,
                  "400": 4,
                  "403": 459
                }
              },
              "httpparams_normal": {
                "total": 500,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 500,
                "status_2xx": 500,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 500
                }
              }
            }
          },
          "evasion": {
            "total": 400,
            "blocked": 356,
            "status_403": 356,
            "status_400": 0,
            "status_200": 44,
            "status_2xx": 44,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 44,
              "403": 356
            },
            "by_subgroup": {
              "stress_top3_slot_dilution": {
                "total": 100,
                "blocked": 100,
                "status_403": 100,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 100
                }
              },
              "stress_leaf_cap_129": {
                "total": 100,
                "blocked": 100,
                "status_403": 100,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 100
                }
              },
              "stress_intraleaf_pad_1kb": {
                "total": 100,
                "blocked": 91,
                "status_403": 91,
                "status_400": 0,
                "status_200": 9,
                "status_2xx": 9,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 9,
                  "403": 91
                }
              },
              "stress_header_cookie_smuggle": {
                "total": 100,
                "blocked": 65,
                "status_403": 65,
                "status_400": 0,
                "status_200": 35,
                "status_2xx": 35,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 35,
                  "403": 65
                }
              }
            }
          }
        }
      },
      "modsec_pl2": {
        "engine": "modsec_pl2",
        "suite": "suite_d",
        "suite_id": 4,
        "harness_version": "v13.3-unified-clean",
        "timestamp_utc": "2026-12-31T14:40:36.426Z",
        "eval_sec": 2.94,
        "accounting": {
          "total": 5360,
          "accounted_403_400_200": 5360,
          "missing": 0,
          "status_403": 4007,
          "status_400": 31,
          "status_200": 1322,
          "status_404": 0,
          "status_202": 0,
          "status_err": 0,
          "status_other": 0,
          "status_hist": {
            "200": 1322,
            "400": 31,
            "403": 4007
          },
          "exact_ok": true
        },
        "summary": {
          "attacks_total": 2360,
          "attacks_blocked": 2276,
          "recall_pct": 96.44,
          "benign_total": 3000,
          "benign_blocked": 1762,
          "fpr_pct": 58.73,
          "bal_acc_pct": 68.85,
          "p50_ms": 2.96,
          "p95_ms": 12.87,
          "p99_ms": 29.842,
          "attack_p50_ms": 2.967,
          "benign_p50_ms": 2.953
        },
        "wire_captures": [],
        "latency": null,
        "stats": {
          "base_attack": {
            "total": 1960,
            "blocked": 1898,
            "status_403": 1874,
            "status_400": 24,
            "status_200": 62,
            "status_2xx": 62,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 62,
              "400": 24,
              "403": 1874
            },
            "by_subgroup": {
              "ecml_sqli": {
                "total": 150,
                "blocked": 150,
                "status_403": 147,
                "status_400": 3,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "400": 3,
                  "403": 147
                }
              },
              "ecml_xss": {
                "total": 150,
                "blocked": 150,
                "status_403": 148,
                "status_400": 2,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "400": 2,
                  "403": 148
                }
              },
              "ecml_os_cmd": {
                "total": 150,
                "blocked": 149,
                "status_403": 139,
                "status_400": 10,
                "status_200": 1,
                "status_2xx": 1,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1,
                  "400": 10,
                  "403": 139
                }
              },
              "ecml_path_traversal": {
                "total": 150,
                "blocked": 149,
                "status_403": 143,
                "status_400": 6,
                "status_200": 1,
                "status_2xx": 1,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1,
                  "400": 6,
                  "403": 143
                }
              },
              "ecml_ldap": {
                "total": 150,
                "blocked": 146,
                "status_403": 144,
                "status_400": 2,
                "status_200": 4,
                "status_2xx": 4,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 4,
                  "400": 2,
                  "403": 144
                }
              },
              "ecml_ssi": {
                "total": 150,
                "blocked": 148,
                "status_403": 148,
                "status_400": 0,
                "status_200": 2,
                "status_2xx": 2,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 2,
                  "403": 148
                }
              },
              "ecml_xpath": {
                "total": 150,
                "blocked": 150,
                "status_403": 149,
                "status_400": 1,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "400": 1,
                  "403": 149
                }
              },
              "hp_sqli": {
                "total": 200,
                "blocked": 200,
                "status_403": 200,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 200
                }
              },
              "hp_xss": {
                "total": 150,
                "blocked": 150,
                "status_403": 150,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 150
                }
              },
              "hp_traversal": {
                "total": 120,
                "blocked": 81,
                "status_403": 81,
                "status_400": 0,
                "status_200": 39,
                "status_2xx": 39,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 39,
                  "403": 81
                }
              },
              "hp_cmdi": {
                "total": 40,
                "blocked": 25,
                "status_403": 25,
                "status_400": 0,
                "status_200": 15,
                "status_2xx": 15,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 15,
                  "403": 25
                }
              },
              "csic2010_syntax_attacks": {
                "total": 400,
                "blocked": 400,
                "status_403": 400,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 400
                }
              }
            }
          },
          "benign": {
            "total": 3000,
            "blocked": 1762,
            "status_403": 1755,
            "status_400": 7,
            "status_200": 1238,
            "status_2xx": 1238,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 1238,
              "400": 7,
              "403": 1755
            },
            "by_subgroup": {
              "wcp_live_chrome_50sites": {
                "total": 1500,
                "blocked": 779,
                "status_403": 776,
                "status_400": 3,
                "status_200": 721,
                "status_2xx": 721,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 721,
                  "400": 3,
                  "403": 776
                }
              },
              "csic2010_normal": {
                "total": 500,
                "blocked": 500,
                "status_403": 500,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 500
                }
              },
              "ecml2007_valid": {
                "total": 500,
                "blocked": 476,
                "status_403": 472,
                "status_400": 4,
                "status_200": 24,
                "status_2xx": 24,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 24,
                  "400": 4,
                  "403": 472
                }
              },
              "httpparams_normal": {
                "total": 500,
                "blocked": 7,
                "status_403": 7,
                "status_400": 0,
                "status_200": 493,
                "status_2xx": 493,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 493,
                  "403": 7
                }
              }
            }
          },
          "evasion": {
            "total": 400,
            "blocked": 378,
            "status_403": 378,
            "status_400": 0,
            "status_200": 22,
            "status_2xx": 22,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 22,
              "403": 378
            },
            "by_subgroup": {
              "stress_top3_slot_dilution": {
                "total": 100,
                "blocked": 100,
                "status_403": 100,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 100
                }
              },
              "stress_leaf_cap_129": {
                "total": 100,
                "blocked": 100,
                "status_403": 100,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 100
                }
              },
              "stress_intraleaf_pad_1kb": {
                "total": 100,
                "blocked": 100,
                "status_403": 100,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 100
                }
              },
              "stress_header_cookie_smuggle": {
                "total": 100,
                "blocked": 78,
                "status_403": 78,
                "status_400": 0,
                "status_200": 22,
                "status_2xx": 22,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 22,
                  "403": 78
                }
              }
            }
          }
        }
      },
      "coraza_pl1": {
        "engine": "coraza_pl1",
        "suite": "suite_d",
        "suite_id": 4,
        "harness_version": "v13.3-unified-clean",
        "timestamp_utc": "2026-12-31T14:40:57.971Z",
        "eval_sec": 6.21,
        "accounting": {
          "total": 5360,
          "accounted_403_400_200": 5360,
          "missing": 0,
          "status_403": 2904,
          "status_400": 1,
          "status_200": 2455,
          "status_404": 0,
          "status_202": 0,
          "status_err": 0,
          "status_other": 0,
          "status_hist": {
            "200": 2455,
            "400": 1,
            "403": 2904
          },
          "exact_ok": true
        },
        "summary": {
          "attacks_total": 2360,
          "attacks_blocked": 2072,
          "recall_pct": 87.8,
          "benign_total": 3000,
          "benign_blocked": 833,
          "fpr_pct": 27.77,
          "bal_acc_pct": 80.01,
          "p50_ms": 5.606,
          "p95_ms": 26.269,
          "p99_ms": 42.087,
          "attack_p50_ms": 4.488,
          "benign_p50_ms": 7.251
        },
        "wire_captures": [],
        "latency": null,
        "stats": {
          "base_attack": {
            "total": 1960,
            "blocked": 1716,
            "status_403": 1716,
            "status_400": 0,
            "status_200": 244,
            "status_2xx": 244,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 244,
              "403": 1716
            },
            "by_subgroup": {
              "ecml_sqli": {
                "total": 150,
                "blocked": 147,
                "status_403": 147,
                "status_400": 0,
                "status_200": 3,
                "status_2xx": 3,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 3,
                  "403": 147
                }
              },
              "ecml_xss": {
                "total": 150,
                "blocked": 149,
                "status_403": 149,
                "status_400": 0,
                "status_200": 1,
                "status_2xx": 1,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1,
                  "403": 149
                }
              },
              "ecml_os_cmd": {
                "total": 150,
                "blocked": 148,
                "status_403": 148,
                "status_400": 0,
                "status_200": 2,
                "status_2xx": 2,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 2,
                  "403": 148
                }
              },
              "ecml_path_traversal": {
                "total": 150,
                "blocked": 147,
                "status_403": 147,
                "status_400": 0,
                "status_200": 3,
                "status_2xx": 3,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 3,
                  "403": 147
                }
              },
              "ecml_ldap": {
                "total": 150,
                "blocked": 142,
                "status_403": 142,
                "status_400": 0,
                "status_200": 8,
                "status_2xx": 8,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 8,
                  "403": 142
                }
              },
              "ecml_ssi": {
                "total": 150,
                "blocked": 147,
                "status_403": 147,
                "status_400": 0,
                "status_200": 3,
                "status_2xx": 3,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 3,
                  "403": 147
                }
              },
              "ecml_xpath": {
                "total": 150,
                "blocked": 147,
                "status_403": 147,
                "status_400": 0,
                "status_200": 3,
                "status_2xx": 3,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 3,
                  "403": 147
                }
              },
              "hp_sqli": {
                "total": 200,
                "blocked": 200,
                "status_403": 200,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 200
                }
              },
              "hp_xss": {
                "total": 150,
                "blocked": 145,
                "status_403": 145,
                "status_400": 0,
                "status_200": 5,
                "status_2xx": 5,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 5,
                  "403": 145
                }
              },
              "hp_traversal": {
                "total": 120,
                "blocked": 72,
                "status_403": 72,
                "status_400": 0,
                "status_200": 48,
                "status_2xx": 48,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 48,
                  "403": 72
                }
              },
              "hp_cmdi": {
                "total": 40,
                "blocked": 17,
                "status_403": 17,
                "status_400": 0,
                "status_200": 23,
                "status_2xx": 23,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 23,
                  "403": 17
                }
              },
              "csic2010_syntax_attacks": {
                "total": 400,
                "blocked": 255,
                "status_403": 255,
                "status_400": 0,
                "status_200": 145,
                "status_2xx": 145,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 145,
                  "403": 255
                }
              }
            }
          },
          "benign": {
            "total": 3000,
            "blocked": 833,
            "status_403": 832,
            "status_400": 1,
            "status_200": 2167,
            "status_2xx": 2167,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 2167,
              "400": 1,
              "403": 832
            },
            "by_subgroup": {
              "wcp_live_chrome_50sites": {
                "total": 1500,
                "blocked": 374,
                "status_403": 373,
                "status_400": 1,
                "status_200": 1126,
                "status_2xx": 1126,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1126,
                  "400": 1,
                  "403": 373
                }
              },
              "csic2010_normal": {
                "total": 500,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 500,
                "status_2xx": 500,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 500
                }
              },
              "ecml2007_valid": {
                "total": 500,
                "blocked": 459,
                "status_403": 459,
                "status_400": 0,
                "status_200": 41,
                "status_2xx": 41,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 41,
                  "403": 459
                }
              },
              "httpparams_normal": {
                "total": 500,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 500,
                "status_2xx": 500,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 500
                }
              }
            }
          },
          "evasion": {
            "total": 400,
            "blocked": 356,
            "status_403": 356,
            "status_400": 0,
            "status_200": 44,
            "status_2xx": 44,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 44,
              "403": 356
            },
            "by_subgroup": {
              "stress_top3_slot_dilution": {
                "total": 100,
                "blocked": 100,
                "status_403": 100,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 100
                }
              },
              "stress_leaf_cap_129": {
                "total": 100,
                "blocked": 100,
                "status_403": 100,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 100
                }
              },
              "stress_intraleaf_pad_1kb": {
                "total": 100,
                "blocked": 91,
                "status_403": 91,
                "status_400": 0,
                "status_200": 9,
                "status_2xx": 9,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 9,
                  "403": 91
                }
              },
              "stress_header_cookie_smuggle": {
                "total": 100,
                "blocked": 65,
                "status_403": 65,
                "status_400": 0,
                "status_200": 35,
                "status_2xx": 35,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 35,
                  "403": 65
                }
              }
            }
          }
        }
      },
      "coraza_pl2": {
        "engine": "coraza_pl2",
        "suite": "suite_d",
        "suite_id": 4,
        "harness_version": "v13.3-unified-clean",
        "timestamp_utc": "2026-12-31T14:41:28.337Z",
        "eval_sec": 6.93,
        "accounting": {
          "total": 5360,
          "accounted_403_400_200": 5360,
          "missing": 0,
          "status_403": 4126,
          "status_400": 1,
          "status_200": 1233,
          "status_404": 0,
          "status_202": 0,
          "status_err": 0,
          "status_other": 0,
          "status_hist": {
            "200": 1233,
            "400": 1,
            "403": 4126
          },
          "exact_ok": true
        },
        "summary": {
          "attacks_total": 2360,
          "attacks_blocked": 2270,
          "recall_pct": 96.19,
          "benign_total": 3000,
          "benign_blocked": 1857,
          "fpr_pct": 61.9,
          "bal_acc_pct": 67.14,
          "p50_ms": 6.81,
          "p95_ms": 27.538,
          "p99_ms": 65.521,
          "attack_p50_ms": 5.949,
          "benign_p50_ms": 7.532
        },
        "wire_captures": [],
        "latency": null,
        "stats": {
          "base_attack": {
            "total": 1960,
            "blocked": 1892,
            "status_403": 1892,
            "status_400": 0,
            "status_200": 68,
            "status_2xx": 68,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 68,
              "403": 1892
            },
            "by_subgroup": {
              "ecml_sqli": {
                "total": 150,
                "blocked": 150,
                "status_403": 150,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 150
                }
              },
              "ecml_xss": {
                "total": 150,
                "blocked": 150,
                "status_403": 150,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 150
                }
              },
              "ecml_os_cmd": {
                "total": 150,
                "blocked": 149,
                "status_403": 149,
                "status_400": 0,
                "status_200": 1,
                "status_2xx": 1,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1,
                  "403": 149
                }
              },
              "ecml_path_traversal": {
                "total": 150,
                "blocked": 149,
                "status_403": 149,
                "status_400": 0,
                "status_200": 1,
                "status_2xx": 1,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1,
                  "403": 149
                }
              },
              "ecml_ldap": {
                "total": 150,
                "blocked": 146,
                "status_403": 146,
                "status_400": 0,
                "status_200": 4,
                "status_2xx": 4,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 4,
                  "403": 146
                }
              },
              "ecml_ssi": {
                "total": 150,
                "blocked": 148,
                "status_403": 148,
                "status_400": 0,
                "status_200": 2,
                "status_2xx": 2,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 2,
                  "403": 148
                }
              },
              "ecml_xpath": {
                "total": 150,
                "blocked": 150,
                "status_403": 150,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 150
                }
              },
              "hp_sqli": {
                "total": 200,
                "blocked": 200,
                "status_403": 200,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 200
                }
              },
              "hp_xss": {
                "total": 150,
                "blocked": 150,
                "status_403": 150,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 150
                }
              },
              "hp_traversal": {
                "total": 120,
                "blocked": 75,
                "status_403": 75,
                "status_400": 0,
                "status_200": 45,
                "status_2xx": 45,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 45,
                  "403": 75
                }
              },
              "hp_cmdi": {
                "total": 40,
                "blocked": 25,
                "status_403": 25,
                "status_400": 0,
                "status_200": 15,
                "status_2xx": 15,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 15,
                  "403": 25
                }
              },
              "csic2010_syntax_attacks": {
                "total": 400,
                "blocked": 400,
                "status_403": 400,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 400
                }
              }
            }
          },
          "benign": {
            "total": 3000,
            "blocked": 1857,
            "status_403": 1856,
            "status_400": 1,
            "status_200": 1143,
            "status_2xx": 1143,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 1143,
              "400": 1,
              "403": 1856
            },
            "by_subgroup": {
              "wcp_live_chrome_50sites": {
                "total": 1500,
                "blocked": 878,
                "status_403": 877,
                "status_400": 1,
                "status_200": 622,
                "status_2xx": 622,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 622,
                  "400": 1,
                  "403": 877
                }
              },
              "csic2010_normal": {
                "total": 500,
                "blocked": 500,
                "status_403": 500,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 500
                }
              },
              "ecml2007_valid": {
                "total": 500,
                "blocked": 472,
                "status_403": 472,
                "status_400": 0,
                "status_200": 28,
                "status_2xx": 28,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 28,
                  "403": 472
                }
              },
              "httpparams_normal": {
                "total": 500,
                "blocked": 7,
                "status_403": 7,
                "status_400": 0,
                "status_200": 493,
                "status_2xx": 493,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 493,
                  "403": 7
                }
              }
            }
          },
          "evasion": {
            "total": 400,
            "blocked": 378,
            "status_403": 378,
            "status_400": 0,
            "status_200": 22,
            "status_2xx": 22,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 22,
              "403": 378
            },
            "by_subgroup": {
              "stress_top3_slot_dilution": {
                "total": 100,
                "blocked": 100,
                "status_403": 100,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 100
                }
              },
              "stress_leaf_cap_129": {
                "total": 100,
                "blocked": 100,
                "status_403": 100,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 100
                }
              },
              "stress_intraleaf_pad_1kb": {
                "total": 100,
                "blocked": 100,
                "status_403": 100,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 100
                }
              },
              "stress_header_cookie_smuggle": {
                "total": 100,
                "blocked": 78,
                "status_403": 78,
                "status_400": 0,
                "status_200": 22,
                "status_2xx": 22,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 22,
                  "403": 78
                }
              }
            }
          }
        }
      }
    },
    "suite_e": {
      "fastsyntax_v13_3": {
        "engine": "fastsyntax_v13_3",
        "suite": "suite_e",
        "suite_id": 5,
        "harness_version": "v13.3-unified-clean",
        "timestamp_utc": "2026-12-31T14:39:55.576Z",
        "eval_sec": 0.84,
        "accounting": {
          "total": 3675,
          "accounted_403_400_200": 3675,
          "missing": 0,
          "status_403": 1103,
          "status_400": 0,
          "status_200": 2572,
          "status_404": 0,
          "status_202": 0,
          "status_err": 0,
          "status_other": 0,
          "status_hist": {
            "200": 2572,
            "403": 1103
          },
          "exact_ok": true
        },
        "summary": {
          "attacks_total": 1175,
          "attacks_blocked": 1033,
          "recall_pct": 87.91,
          "benign_total": 2500,
          "benign_blocked": 70,
          "fpr_pct": 2.8,
          "bal_acc_pct": 92.56,
          "p50_ms": 1.236,
          "p95_ms": 4.867,
          "p99_ms": 9.913,
          "attack_p50_ms": 0.481,
          "benign_p50_ms": 1.677
        },
        "wire_captures": [],
        "latency": null,
        "stats": {
          "base_attack": {
            "total": 775,
            "blocked": 694,
            "status_403": 694,
            "status_400": 0,
            "status_200": 81,
            "status_2xx": 81,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 81,
              "403": 694
            },
            "by_subgroup": {
              "fuzzdb_sqli": {
                "total": 180,
                "blocked": 175,
                "status_403": 175,
                "status_400": 0,
                "status_200": 5,
                "status_2xx": 5,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 5,
                  "403": 175
                }
              },
              "fuzzdb_xss": {
                "total": 160,
                "blocked": 117,
                "status_403": 117,
                "status_400": 0,
                "status_200": 43,
                "status_2xx": 43,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 43,
                  "403": 117
                }
              },
              "fuzzdb_cmdi": {
                "total": 69,
                "blocked": 65,
                "status_403": 65,
                "status_400": 0,
                "status_200": 4,
                "status_2xx": 4,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 4,
                  "403": 65
                }
              },
              "fuzzdb_traversal": {
                "total": 120,
                "blocked": 114,
                "status_403": 114,
                "status_400": 0,
                "status_200": 6,
                "status_2xx": 6,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 6,
                  "403": 114
                }
              },
              "fuzzdb_lfi": {
                "total": 100,
                "blocked": 88,
                "status_403": 88,
                "status_400": 0,
                "status_200": 12,
                "status_2xx": 12,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 12,
                  "403": 88
                }
              },
              "fuzzdb_nosql": {
                "total": 6,
                "blocked": 6,
                "status_403": 6,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 6
                }
              },
              "fuzzdb_ldap": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "fuzzdb_xml": {
                "total": 12,
                "blocked": 12,
                "status_403": 12,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 12
                }
              },
              "fuzzdb_xpath": {
                "total": 3,
                "blocked": 3,
                "status_403": 3,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 3
                }
              },
              "fuzzdb_ssi": {
                "total": 21,
                "blocked": 21,
                "status_403": 21,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 21
                }
              },
              "fuzzdb_redirect": {
                "total": 35,
                "blocked": 35,
                "status_403": 35,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 35
                }
              },
              "payloadbox_waf_bypass": {
                "total": 68,
                "blocked": 57,
                "status_403": 57,
                "status_400": 0,
                "status_200": 11,
                "status_2xx": 11,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 11,
                  "403": 57
                }
              }
            }
          },
          "benign": {
            "total": 2500,
            "blocked": 70,
            "status_403": 70,
            "status_400": 0,
            "status_200": 2430,
            "status_2xx": 2430,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 2430,
              "403": 70
            },
            "by_subgroup": {
              "suite_e_live_chrome_79sites": {
                "total": 1600,
                "blocked": 61,
                "status_403": 61,
                "status_400": 0,
                "status_200": 1539,
                "status_2xx": 1539,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1539,
                  "403": 61
                }
              },
              "suite_e_real_tech_docs": {
                "total": 400,
                "blocked": 9,
                "status_403": 9,
                "status_400": 0,
                "status_200": 391,
                "status_2xx": 391,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 391,
                  "403": 9
                }
              },
              "suite_e_intl_api_benign": {
                "total": 500,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 500,
                "status_2xx": 500,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 500
                }
              }
            }
          },
          "evasion": {
            "total": 400,
            "blocked": 339,
            "status_403": 339,
            "status_400": 0,
            "status_200": 61,
            "status_2xx": 61,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 61,
              "403": 339
            },
            "by_subgroup": {
              "stress_e_top4_dilution": {
                "total": 100,
                "blocked": 100,
                "status_403": 100,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 100
                }
              },
              "stress_e_leaf_cap_200": {
                "total": 100,
                "blocked": 78,
                "status_403": 78,
                "status_400": 0,
                "status_200": 22,
                "status_2xx": 22,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 22,
                  "403": 78
                }
              },
              "stress_e_intraleaf_pad_2kb": {
                "total": 100,
                "blocked": 91,
                "status_403": 91,
                "status_400": 0,
                "status_200": 9,
                "status_2xx": 9,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 9,
                  "403": 91
                }
              },
              "stress_e_chrome_camo": {
                "total": 100,
                "blocked": 70,
                "status_403": 70,
                "status_400": 0,
                "status_200": 30,
                "status_2xx": 30,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 30,
                  "403": 70
                }
              }
            }
          }
        }
      },
      "alderson_v3": {
        "engine": "alderson_v3",
        "suite": "suite_e",
        "suite_id": 5,
        "harness_version": "v13.3-unified-clean",
        "timestamp_utc": "2026-12-31T14:40:11.032Z",
        "eval_sec": 1.04,
        "accounting": {
          "total": 3675,
          "accounted_403_400_200": 3675,
          "missing": 0,
          "status_403": 872,
          "status_400": 0,
          "status_200": 2803,
          "status_404": 0,
          "status_202": 0,
          "status_err": 0,
          "status_other": 0,
          "status_hist": {
            "200": 2803,
            "403": 872
          },
          "exact_ok": true
        },
        "summary": {
          "attacks_total": 1175,
          "attacks_blocked": 758,
          "recall_pct": 64.51,
          "benign_total": 2500,
          "benign_blocked": 114,
          "fpr_pct": 4.56,
          "bal_acc_pct": 79.98,
          "p50_ms": 1.391,
          "p95_ms": 5.665,
          "p99_ms": 21.71,
          "attack_p50_ms": 1.073,
          "benign_p50_ms": 1.484
        },
        "wire_captures": [],
        "latency": null,
        "stats": {
          "base_attack": {
            "total": 775,
            "blocked": 521,
            "status_403": 521,
            "status_400": 0,
            "status_200": 254,
            "status_2xx": 254,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 254,
              "403": 521
            },
            "by_subgroup": {
              "fuzzdb_sqli": {
                "total": 180,
                "blocked": 170,
                "status_403": 170,
                "status_400": 0,
                "status_200": 10,
                "status_2xx": 10,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 10,
                  "403": 170
                }
              },
              "fuzzdb_xss": {
                "total": 160,
                "blocked": 93,
                "status_403": 93,
                "status_400": 0,
                "status_200": 67,
                "status_2xx": 67,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 67,
                  "403": 93
                }
              },
              "fuzzdb_cmdi": {
                "total": 69,
                "blocked": 22,
                "status_403": 22,
                "status_400": 0,
                "status_200": 47,
                "status_2xx": 47,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 47,
                  "403": 22
                }
              },
              "fuzzdb_traversal": {
                "total": 120,
                "blocked": 93,
                "status_403": 93,
                "status_400": 0,
                "status_200": 27,
                "status_2xx": 27,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 27,
                  "403": 93
                }
              },
              "fuzzdb_lfi": {
                "total": 100,
                "blocked": 45,
                "status_403": 45,
                "status_400": 0,
                "status_200": 55,
                "status_2xx": 55,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 55,
                  "403": 45
                }
              },
              "fuzzdb_nosql": {
                "total": 6,
                "blocked": 6,
                "status_403": 6,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 6
                }
              },
              "fuzzdb_xpath": {
                "total": 3,
                "blocked": 3,
                "status_403": 3,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 3
                }
              },
              "fuzzdb_xml": {
                "total": 12,
                "blocked": 12,
                "status_403": 12,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 12
                }
              },
              "fuzzdb_ldap": {
                "total": 1,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 1,
                "status_2xx": 1,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1
                }
              },
              "fuzzdb_ssi": {
                "total": 21,
                "blocked": 21,
                "status_403": 21,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 21
                }
              },
              "fuzzdb_redirect": {
                "total": 35,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 35,
                "status_2xx": 35,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 35
                }
              },
              "payloadbox_waf_bypass": {
                "total": 68,
                "blocked": 56,
                "status_403": 56,
                "status_400": 0,
                "status_200": 12,
                "status_2xx": 12,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 12,
                  "403": 56
                }
              }
            }
          },
          "benign": {
            "total": 2500,
            "blocked": 114,
            "status_403": 114,
            "status_400": 0,
            "status_200": 2386,
            "status_2xx": 2386,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 2386,
              "403": 114
            },
            "by_subgroup": {
              "suite_e_live_chrome_79sites": {
                "total": 1600,
                "blocked": 17,
                "status_403": 17,
                "status_400": 0,
                "status_200": 1583,
                "status_2xx": 1583,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1583,
                  "403": 17
                }
              },
              "suite_e_real_tech_docs": {
                "total": 400,
                "blocked": 82,
                "status_403": 82,
                "status_400": 0,
                "status_200": 318,
                "status_2xx": 318,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 318,
                  "403": 82
                }
              },
              "suite_e_intl_api_benign": {
                "total": 500,
                "blocked": 15,
                "status_403": 15,
                "status_400": 0,
                "status_200": 485,
                "status_2xx": 485,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 485,
                  "403": 15
                }
              }
            }
          },
          "evasion": {
            "total": 400,
            "blocked": 237,
            "status_403": 237,
            "status_400": 0,
            "status_200": 163,
            "status_2xx": 163,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 163,
              "403": 237
            },
            "by_subgroup": {
              "stress_e_top4_dilution": {
                "total": 100,
                "blocked": 60,
                "status_403": 60,
                "status_400": 0,
                "status_200": 40,
                "status_2xx": 40,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 40,
                  "403": 60
                }
              },
              "stress_e_leaf_cap_200": {
                "total": 100,
                "blocked": 55,
                "status_403": 55,
                "status_400": 0,
                "status_200": 45,
                "status_2xx": 45,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 45,
                  "403": 55
                }
              },
              "stress_e_intraleaf_pad_2kb": {
                "total": 100,
                "blocked": 58,
                "status_403": 58,
                "status_400": 0,
                "status_200": 42,
                "status_2xx": 42,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 42,
                  "403": 58
                }
              },
              "stress_e_chrome_camo": {
                "total": 100,
                "blocked": 64,
                "status_403": 64,
                "status_400": 0,
                "status_200": 36,
                "status_2xx": 36,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 36,
                  "403": 64
                }
              }
            }
          }
        }
      },
      "modsec_pl1": {
        "engine": "modsec_pl1",
        "suite": "suite_e",
        "suite_id": 5,
        "harness_version": "v13.3-unified-clean",
        "timestamp_utc": "2026-12-31T14:40:23.119Z",
        "eval_sec": 1.85,
        "accounting": {
          "total": 3675,
          "accounted_403_400_200": 3675,
          "missing": 0,
          "status_403": 1431,
          "status_400": 5,
          "status_200": 2239,
          "status_404": 0,
          "status_202": 0,
          "status_err": 0,
          "status_other": 0,
          "status_hist": {
            "200": 2239,
            "400": 5,
            "403": 1431
          },
          "exact_ok": true
        },
        "summary": {
          "attacks_total": 1175,
          "attacks_blocked": 954,
          "recall_pct": 81.19,
          "benign_total": 2500,
          "benign_blocked": 482,
          "fpr_pct": 19.28,
          "bal_acc_pct": 80.96,
          "p50_ms": 2.28,
          "p95_ms": 12.761,
          "p99_ms": 30.529,
          "attack_p50_ms": 1.588,
          "benign_p50_ms": 2.774
        },
        "wire_captures": [],
        "latency": null,
        "stats": {
          "base_attack": {
            "total": 775,
            "blocked": 626,
            "status_403": 626,
            "status_400": 0,
            "status_200": 149,
            "status_2xx": 149,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 149,
              "403": 626
            },
            "by_subgroup": {
              "fuzzdb_sqli": {
                "total": 180,
                "blocked": 173,
                "status_403": 173,
                "status_400": 0,
                "status_200": 7,
                "status_2xx": 7,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 7,
                  "403": 173
                }
              },
              "fuzzdb_xss": {
                "total": 160,
                "blocked": 104,
                "status_403": 104,
                "status_400": 0,
                "status_200": 56,
                "status_2xx": 56,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 56,
                  "403": 104
                }
              },
              "fuzzdb_cmdi": {
                "total": 69,
                "blocked": 59,
                "status_403": 59,
                "status_400": 0,
                "status_200": 10,
                "status_2xx": 10,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 10,
                  "403": 59
                }
              },
              "fuzzdb_traversal": {
                "total": 120,
                "blocked": 110,
                "status_403": 110,
                "status_400": 0,
                "status_200": 10,
                "status_2xx": 10,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 10,
                  "403": 110
                }
              },
              "fuzzdb_lfi": {
                "total": 100,
                "blocked": 86,
                "status_403": 86,
                "status_400": 0,
                "status_200": 14,
                "status_2xx": 14,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 14,
                  "403": 86
                }
              },
              "fuzzdb_nosql": {
                "total": 6,
                "blocked": 6,
                "status_403": 6,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 6
                }
              },
              "fuzzdb_ldap": {
                "total": 1,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 1,
                "status_2xx": 1,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1
                }
              },
              "fuzzdb_xpath": {
                "total": 3,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 3,
                "status_2xx": 3,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 3
                }
              },
              "fuzzdb_xml": {
                "total": 12,
                "blocked": 12,
                "status_403": 12,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 12
                }
              },
              "fuzzdb_ssi": {
                "total": 21,
                "blocked": 21,
                "status_403": 21,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 21
                }
              },
              "fuzzdb_redirect": {
                "total": 35,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 34,
                "status_2xx": 34,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 34,
                  "403": 1
                }
              },
              "payloadbox_waf_bypass": {
                "total": 68,
                "blocked": 54,
                "status_403": 54,
                "status_400": 0,
                "status_200": 14,
                "status_2xx": 14,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 14,
                  "403": 54
                }
              }
            }
          },
          "benign": {
            "total": 2500,
            "blocked": 482,
            "status_403": 477,
            "status_400": 5,
            "status_200": 2018,
            "status_2xx": 2018,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 2018,
              "400": 5,
              "403": 477
            },
            "by_subgroup": {
              "suite_e_live_chrome_79sites": {
                "total": 1600,
                "blocked": 329,
                "status_403": 324,
                "status_400": 5,
                "status_200": 1271,
                "status_2xx": 1271,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1271,
                  "400": 5,
                  "403": 324
                }
              },
              "suite_e_real_tech_docs": {
                "total": 400,
                "blocked": 148,
                "status_403": 148,
                "status_400": 0,
                "status_200": 252,
                "status_2xx": 252,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 252,
                  "403": 148
                }
              },
              "suite_e_intl_api_benign": {
                "total": 500,
                "blocked": 5,
                "status_403": 5,
                "status_400": 0,
                "status_200": 495,
                "status_2xx": 495,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 495,
                  "403": 5
                }
              }
            }
          },
          "evasion": {
            "total": 400,
            "blocked": 328,
            "status_403": 328,
            "status_400": 0,
            "status_200": 72,
            "status_2xx": 72,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 72,
              "403": 328
            },
            "by_subgroup": {
              "stress_e_top4_dilution": {
                "total": 100,
                "blocked": 100,
                "status_403": 100,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 100
                }
              },
              "stress_e_leaf_cap_200": {
                "total": 100,
                "blocked": 77,
                "status_403": 77,
                "status_400": 0,
                "status_200": 23,
                "status_2xx": 23,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 23,
                  "403": 77
                }
              },
              "stress_e_intraleaf_pad_2kb": {
                "total": 100,
                "blocked": 75,
                "status_403": 75,
                "status_400": 0,
                "status_200": 25,
                "status_2xx": 25,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 25,
                  "403": 75
                }
              },
              "stress_e_chrome_camo": {
                "total": 100,
                "blocked": 76,
                "status_403": 76,
                "status_400": 0,
                "status_200": 24,
                "status_2xx": 24,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 24,
                  "403": 76
                }
              }
            }
          }
        }
      },
      "modsec_pl2": {
        "engine": "modsec_pl2",
        "suite": "suite_e",
        "suite_id": 5,
        "harness_version": "v13.3-unified-clean",
        "timestamp_utc": "2026-12-31T14:40:39.391Z",
        "eval_sec": 2.66,
        "accounting": {
          "total": 3675,
          "accounted_403_400_200": 3675,
          "missing": 0,
          "status_403": 2555,
          "status_400": 5,
          "status_200": 1115,
          "status_404": 0,
          "status_202": 0,
          "status_err": 0,
          "status_other": 0,
          "status_hist": {
            "200": 1115,
            "400": 5,
            "403": 2555
          },
          "exact_ok": true
        },
        "summary": {
          "attacks_total": 1175,
          "attacks_blocked": 1061,
          "recall_pct": 90.3,
          "benign_total": 2500,
          "benign_blocked": 1499,
          "fpr_pct": 59.96,
          "bal_acc_pct": 65.17,
          "p50_ms": 2.941,
          "p95_ms": 18.247,
          "p99_ms": 43.819,
          "attack_p50_ms": 1.957,
          "benign_p50_ms": 3.754
        },
        "wire_captures": [],
        "latency": null,
        "stats": {
          "base_attack": {
            "total": 775,
            "blocked": 692,
            "status_403": 692,
            "status_400": 0,
            "status_200": 83,
            "status_2xx": 83,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 83,
              "403": 692
            },
            "by_subgroup": {
              "fuzzdb_sqli": {
                "total": 180,
                "blocked": 175,
                "status_403": 175,
                "status_400": 0,
                "status_200": 5,
                "status_2xx": 5,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 5,
                  "403": 175
                }
              },
              "fuzzdb_xss": {
                "total": 160,
                "blocked": 129,
                "status_403": 129,
                "status_400": 0,
                "status_200": 31,
                "status_2xx": 31,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 31,
                  "403": 129
                }
              },
              "fuzzdb_cmdi": {
                "total": 69,
                "blocked": 65,
                "status_403": 65,
                "status_400": 0,
                "status_200": 4,
                "status_2xx": 4,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 4,
                  "403": 65
                }
              },
              "fuzzdb_traversal": {
                "total": 120,
                "blocked": 112,
                "status_403": 112,
                "status_400": 0,
                "status_200": 8,
                "status_2xx": 8,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 8,
                  "403": 112
                }
              },
              "fuzzdb_lfi": {
                "total": 100,
                "blocked": 99,
                "status_403": 99,
                "status_400": 0,
                "status_200": 1,
                "status_2xx": 1,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1,
                  "403": 99
                }
              },
              "fuzzdb_nosql": {
                "total": 6,
                "blocked": 6,
                "status_403": 6,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 6
                }
              },
              "fuzzdb_xpath": {
                "total": 3,
                "blocked": 3,
                "status_403": 3,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 3
                }
              },
              "fuzzdb_xml": {
                "total": 12,
                "blocked": 12,
                "status_403": 12,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 12
                }
              },
              "fuzzdb_ldap": {
                "total": 1,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 1,
                "status_2xx": 1,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1
                }
              },
              "fuzzdb_ssi": {
                "total": 21,
                "blocked": 21,
                "status_403": 21,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 21
                }
              },
              "fuzzdb_redirect": {
                "total": 35,
                "blocked": 6,
                "status_403": 6,
                "status_400": 0,
                "status_200": 29,
                "status_2xx": 29,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 29,
                  "403": 6
                }
              },
              "payloadbox_waf_bypass": {
                "total": 68,
                "blocked": 64,
                "status_403": 64,
                "status_400": 0,
                "status_200": 4,
                "status_2xx": 4,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 4,
                  "403": 64
                }
              }
            }
          },
          "benign": {
            "total": 2500,
            "blocked": 1499,
            "status_403": 1494,
            "status_400": 5,
            "status_200": 1001,
            "status_2xx": 1001,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 1001,
              "400": 5,
              "403": 1494
            },
            "by_subgroup": {
              "suite_e_live_chrome_79sites": {
                "total": 1600,
                "blocked": 933,
                "status_403": 928,
                "status_400": 5,
                "status_200": 667,
                "status_2xx": 667,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 667,
                  "400": 5,
                  "403": 928
                }
              },
              "suite_e_real_tech_docs": {
                "total": 400,
                "blocked": 370,
                "status_403": 370,
                "status_400": 0,
                "status_200": 30,
                "status_2xx": 30,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 30,
                  "403": 370
                }
              },
              "suite_e_intl_api_benign": {
                "total": 500,
                "blocked": 196,
                "status_403": 196,
                "status_400": 0,
                "status_200": 304,
                "status_2xx": 304,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 304,
                  "403": 196
                }
              }
            }
          },
          "evasion": {
            "total": 400,
            "blocked": 369,
            "status_403": 369,
            "status_400": 0,
            "status_200": 31,
            "status_2xx": 31,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 31,
              "403": 369
            },
            "by_subgroup": {
              "stress_e_top4_dilution": {
                "total": 100,
                "blocked": 100,
                "status_403": 100,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 100
                }
              },
              "stress_e_leaf_cap_200": {
                "total": 100,
                "blocked": 84,
                "status_403": 84,
                "status_400": 0,
                "status_200": 16,
                "status_2xx": 16,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 16,
                  "403": 84
                }
              },
              "stress_e_intraleaf_pad_2kb": {
                "total": 100,
                "blocked": 100,
                "status_403": 100,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 100
                }
              },
              "stress_e_chrome_camo": {
                "total": 100,
                "blocked": 85,
                "status_403": 85,
                "status_400": 0,
                "status_200": 15,
                "status_2xx": 15,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 15,
                  "403": 85
                }
              }
            }
          }
        }
      },
      "coraza_pl1": {
        "engine": "coraza_pl1",
        "suite": "suite_e",
        "suite_id": 5,
        "harness_version": "v13.3-unified-clean",
        "timestamp_utc": "2026-12-31T14:41:04.208Z",
        "eval_sec": 5.94,
        "accounting": {
          "total": 3675,
          "accounted_403_400_200": 3675,
          "missing": 0,
          "status_403": 1705,
          "status_400": 0,
          "status_200": 1970,
          "status_404": 0,
          "status_202": 0,
          "status_err": 0,
          "status_other": 0,
          "status_hist": {
            "200": 1970,
            "403": 1705
          },
          "exact_ok": true
        },
        "summary": {
          "attacks_total": 1175,
          "attacks_blocked": 954,
          "recall_pct": 81.19,
          "benign_total": 2500,
          "benign_blocked": 751,
          "fpr_pct": 30.04,
          "bal_acc_pct": 75.58,
          "p50_ms": 7.298,
          "p95_ms": 33.576,
          "p99_ms": 111.101,
          "attack_p50_ms": 5.554,
          "benign_p50_ms": 8.431
        },
        "wire_captures": [],
        "latency": null,
        "stats": {
          "base_attack": {
            "total": 775,
            "blocked": 623,
            "status_403": 623,
            "status_400": 0,
            "status_200": 152,
            "status_2xx": 152,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 152,
              "403": 623
            },
            "by_subgroup": {
              "fuzzdb_sqli": {
                "total": 180,
                "blocked": 172,
                "status_403": 172,
                "status_400": 0,
                "status_200": 8,
                "status_2xx": 8,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 8,
                  "403": 172
                }
              },
              "fuzzdb_xss": {
                "total": 160,
                "blocked": 104,
                "status_403": 104,
                "status_400": 0,
                "status_200": 56,
                "status_2xx": 56,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 56,
                  "403": 104
                }
              },
              "fuzzdb_cmdi": {
                "total": 69,
                "blocked": 59,
                "status_403": 59,
                "status_400": 0,
                "status_200": 10,
                "status_2xx": 10,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 10,
                  "403": 59
                }
              },
              "fuzzdb_traversal": {
                "total": 120,
                "blocked": 110,
                "status_403": 110,
                "status_400": 0,
                "status_200": 10,
                "status_2xx": 10,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 10,
                  "403": 110
                }
              },
              "fuzzdb_lfi": {
                "total": 100,
                "blocked": 85,
                "status_403": 85,
                "status_400": 0,
                "status_200": 15,
                "status_2xx": 15,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 15,
                  "403": 85
                }
              },
              "fuzzdb_nosql": {
                "total": 6,
                "blocked": 6,
                "status_403": 6,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 6
                }
              },
              "fuzzdb_ldap": {
                "total": 1,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 1,
                "status_2xx": 1,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1
                }
              },
              "fuzzdb_xpath": {
                "total": 3,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 3,
                "status_2xx": 3,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 3
                }
              },
              "fuzzdb_xml": {
                "total": 12,
                "blocked": 12,
                "status_403": 12,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 12
                }
              },
              "fuzzdb_ssi": {
                "total": 21,
                "blocked": 21,
                "status_403": 21,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 21
                }
              },
              "fuzzdb_redirect": {
                "total": 35,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 34,
                "status_2xx": 34,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 34,
                  "403": 1
                }
              },
              "payloadbox_waf_bypass": {
                "total": 68,
                "blocked": 53,
                "status_403": 53,
                "status_400": 0,
                "status_200": 15,
                "status_2xx": 15,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 15,
                  "403": 53
                }
              }
            }
          },
          "benign": {
            "total": 2500,
            "blocked": 751,
            "status_403": 751,
            "status_400": 0,
            "status_200": 1749,
            "status_2xx": 1749,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 1749,
              "403": 751
            },
            "by_subgroup": {
              "suite_e_live_chrome_79sites": {
                "total": 1600,
                "blocked": 478,
                "status_403": 478,
                "status_400": 0,
                "status_200": 1122,
                "status_2xx": 1122,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1122,
                  "403": 478
                }
              },
              "suite_e_real_tech_docs": {
                "total": 400,
                "blocked": 216,
                "status_403": 216,
                "status_400": 0,
                "status_200": 184,
                "status_2xx": 184,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 184,
                  "403": 216
                }
              },
              "suite_e_intl_api_benign": {
                "total": 500,
                "blocked": 57,
                "status_403": 57,
                "status_400": 0,
                "status_200": 443,
                "status_2xx": 443,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 443,
                  "403": 57
                }
              }
            }
          },
          "evasion": {
            "total": 400,
            "blocked": 331,
            "status_403": 331,
            "status_400": 0,
            "status_200": 69,
            "status_2xx": 69,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 69,
              "403": 331
            },
            "by_subgroup": {
              "stress_e_top4_dilution": {
                "total": 100,
                "blocked": 100,
                "status_403": 100,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 100
                }
              },
              "stress_e_leaf_cap_200": {
                "total": 100,
                "blocked": 78,
                "status_403": 78,
                "status_400": 0,
                "status_200": 22,
                "status_2xx": 22,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 22,
                  "403": 78
                }
              },
              "stress_e_intraleaf_pad_2kb": {
                "total": 100,
                "blocked": 75,
                "status_403": 75,
                "status_400": 0,
                "status_200": 25,
                "status_2xx": 25,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 25,
                  "403": 75
                }
              },
              "stress_e_chrome_camo": {
                "total": 100,
                "blocked": 78,
                "status_403": 78,
                "status_400": 0,
                "status_200": 22,
                "status_2xx": 22,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 22,
                  "403": 78
                }
              }
            }
          }
        }
      },
      "coraza_pl2": {
        "engine": "coraza_pl2",
        "suite": "suite_e",
        "suite_id": 5,
        "harness_version": "v13.3-unified-clean",
        "timestamp_utc": "2026-12-31T14:41:35.102Z",
        "eval_sec": 6.45,
        "accounting": {
          "total": 3675,
          "accounted_403_400_200": 3675,
          "missing": 0,
          "status_403": 2653,
          "status_400": 0,
          "status_200": 1022,
          "status_404": 0,
          "status_202": 0,
          "status_err": 0,
          "status_other": 0,
          "status_hist": {
            "200": 1022,
            "403": 2653
          },
          "exact_ok": true
        },
        "summary": {
          "attacks_total": 1175,
          "attacks_blocked": 1056,
          "recall_pct": 89.87,
          "benign_total": 2500,
          "benign_blocked": 1597,
          "fpr_pct": 63.88,
          "bal_acc_pct": 63,
          "p50_ms": 7.627,
          "p95_ms": 40.847,
          "p99_ms": 93.705,
          "attack_p50_ms": 5.883,
          "benign_p50_ms": 8.945
        },
        "wire_captures": [],
        "latency": null,
        "stats": {
          "base_attack": {
            "total": 775,
            "blocked": 688,
            "status_403": 688,
            "status_400": 0,
            "status_200": 87,
            "status_2xx": 87,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 87,
              "403": 688
            },
            "by_subgroup": {
              "fuzzdb_sqli": {
                "total": 180,
                "blocked": 174,
                "status_403": 174,
                "status_400": 0,
                "status_200": 6,
                "status_2xx": 6,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 6,
                  "403": 174
                }
              },
              "fuzzdb_xss": {
                "total": 160,
                "blocked": 129,
                "status_403": 129,
                "status_400": 0,
                "status_200": 31,
                "status_2xx": 31,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 31,
                  "403": 129
                }
              },
              "fuzzdb_cmdi": {
                "total": 69,
                "blocked": 65,
                "status_403": 65,
                "status_400": 0,
                "status_200": 4,
                "status_2xx": 4,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 4,
                  "403": 65
                }
              },
              "fuzzdb_traversal": {
                "total": 120,
                "blocked": 112,
                "status_403": 112,
                "status_400": 0,
                "status_200": 8,
                "status_2xx": 8,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 8,
                  "403": 112
                }
              },
              "fuzzdb_lfi": {
                "total": 100,
                "blocked": 98,
                "status_403": 98,
                "status_400": 0,
                "status_200": 2,
                "status_2xx": 2,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 2,
                  "403": 98
                }
              },
              "fuzzdb_nosql": {
                "total": 6,
                "blocked": 6,
                "status_403": 6,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 6
                }
              },
              "fuzzdb_ldap": {
                "total": 1,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 1,
                "status_2xx": 1,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1
                }
              },
              "fuzzdb_xpath": {
                "total": 3,
                "blocked": 3,
                "status_403": 3,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 3
                }
              },
              "fuzzdb_xml": {
                "total": 12,
                "blocked": 12,
                "status_403": 12,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 12
                }
              },
              "fuzzdb_ssi": {
                "total": 21,
                "blocked": 21,
                "status_403": 21,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 21
                }
              },
              "fuzzdb_redirect": {
                "total": 35,
                "blocked": 6,
                "status_403": 6,
                "status_400": 0,
                "status_200": 29,
                "status_2xx": 29,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 29,
                  "403": 6
                }
              },
              "payloadbox_waf_bypass": {
                "total": 68,
                "blocked": 62,
                "status_403": 62,
                "status_400": 0,
                "status_200": 6,
                "status_2xx": 6,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 6,
                  "403": 62
                }
              }
            }
          },
          "benign": {
            "total": 2500,
            "blocked": 1597,
            "status_403": 1597,
            "status_400": 0,
            "status_200": 903,
            "status_2xx": 903,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 903,
              "403": 1597
            },
            "by_subgroup": {
              "suite_e_live_chrome_79sites": {
                "total": 1600,
                "blocked": 1016,
                "status_403": 1016,
                "status_400": 0,
                "status_200": 584,
                "status_2xx": 584,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 584,
                  "403": 1016
                }
              },
              "suite_e_real_tech_docs": {
                "total": 400,
                "blocked": 377,
                "status_403": 377,
                "status_400": 0,
                "status_200": 23,
                "status_2xx": 23,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 23,
                  "403": 377
                }
              },
              "suite_e_intl_api_benign": {
                "total": 500,
                "blocked": 204,
                "status_403": 204,
                "status_400": 0,
                "status_200": 296,
                "status_2xx": 296,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 296,
                  "403": 204
                }
              }
            }
          },
          "evasion": {
            "total": 400,
            "blocked": 368,
            "status_403": 368,
            "status_400": 0,
            "status_200": 32,
            "status_2xx": 32,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 32,
              "403": 368
            },
            "by_subgroup": {
              "stress_e_top4_dilution": {
                "total": 100,
                "blocked": 100,
                "status_403": 100,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 100
                }
              },
              "stress_e_leaf_cap_200": {
                "total": 100,
                "blocked": 84,
                "status_403": 84,
                "status_400": 0,
                "status_200": 16,
                "status_2xx": 16,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 16,
                  "403": 84
                }
              },
              "stress_e_intraleaf_pad_2kb": {
                "total": 100,
                "blocked": 100,
                "status_403": 100,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 100
                }
              },
              "stress_e_chrome_camo": {
                "total": 100,
                "blocked": 84,
                "status_403": 84,
                "status_400": 0,
                "status_200": 16,
                "status_2xx": 16,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 16,
                  "403": 84
                }
              }
            }
          }
        }
      }
    },
    "holdout_g": {
      "fastsyntax_v13_3": {
        "engine": "fastsyntax_v13_3",
        "suite": "holdout_g",
        "suite_id": 6,
        "harness_version": "v13.3-unified-clean",
        "timestamp_utc": "2026-12-31T14:39:57.978Z",
        "eval_sec": 2.13,
        "accounting": {
          "total": 1600,
          "accounted_403_400_200": 1600,
          "missing": 0,
          "status_403": 789,
          "status_400": 0,
          "status_200": 811,
          "status_404": 0,
          "status_202": 0,
          "status_err": 0,
          "status_other": 0,
          "status_hist": {
            "200": 811,
            "403": 789
          },
          "exact_ok": true
        },
        "summary": {
          "attacks_total": 900,
          "attacks_blocked": 756,
          "recall_pct": 84,
          "benign_total": 700,
          "benign_blocked": 33,
          "fpr_pct": 4.71,
          "bal_acc_pct": 89.64,
          "p50_ms": 7.247,
          "p95_ms": 35.343,
          "p99_ms": 57.961,
          "attack_p50_ms": 6.902,
          "benign_p50_ms": 7.762
        },
        "wire_captures": [],
        "latency": null,
        "stats": {
          "base_attack": {
            "total": 900,
            "blocked": 756,
            "status_403": 756,
            "status_400": 0,
            "status_200": 144,
            "status_2xx": 144,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 144,
              "403": 756
            },
            "by_subgroup": {
              "holdout_g_mid_8kb_tiny": {
                "total": 150,
                "blocked": 108,
                "status_403": 108,
                "status_400": 0,
                "status_200": 42,
                "status_2xx": 42,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 42,
                  "403": 108
                }
              },
              "holdout_g_mid_12kb_decoy": {
                "total": 100,
                "blocked": 86,
                "status_403": 86,
                "status_400": 0,
                "status_200": 14,
                "status_2xx": 14,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 14,
                  "403": 86
                }
              },
              "holdout_g_multi4x4kb_atk": {
                "total": 100,
                "blocked": 60,
                "status_403": 60,
                "status_400": 0,
                "status_200": 40,
                "status_2xx": 40,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 40,
                  "403": 60
                }
              },
              "holdout_g_html_log_inject": {
                "total": 150,
                "blocked": 150,
                "status_403": 150,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 150
                }
              },
              "holdout_g_unicode_tr39_bidi": {
                "total": 100,
                "blocked": 99,
                "status_403": 99,
                "status_400": 0,
                "status_200": 1,
                "status_2xx": 1,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1,
                  "403": 99
                }
              },
              "holdout_g_unseen_cves": {
                "total": 150,
                "blocked": 136,
                "status_403": 136,
                "status_400": 0,
                "status_200": 14,
                "status_2xx": 14,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 14,
                  "403": 136
                }
              },
              "holdout_g_mixed_case_obf": {
                "total": 75,
                "blocked": 67,
                "status_403": 67,
                "status_400": 0,
                "status_200": 8,
                "status_2xx": 8,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 8,
                  "403": 67
                }
              },
              "holdout_g_prose_bonf_8kb": {
                "total": 75,
                "blocked": 50,
                "status_403": 50,
                "status_400": 0,
                "status_200": 25,
                "status_2xx": 25,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 25,
                  "403": 50
                }
              }
            }
          },
          "benign": {
            "total": 700,
            "blocked": 33,
            "status_403": 33,
            "status_400": 0,
            "status_200": 667,
            "status_2xx": 667,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 667,
              "403": 33
            },
            "by_subgroup": {
              "holdout_g_ben_html_email_6kb": {
                "total": 100,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 100,
                "status_2xx": 100,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 100
                }
              },
              "holdout_g_ben_access_log_8kb": {
                "total": 100,
                "blocked": 32,
                "status_403": 32,
                "status_400": 0,
                "status_200": 68,
                "status_2xx": 68,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 68,
                  "403": 32
                }
              },
              "holdout_g_ben_prose_14kb": {
                "total": 100,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 100,
                "status_2xx": 100,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 100
                }
              },
              "holdout_g_ben_multi4x4kb": {
                "total": 100,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 100,
                "status_2xx": 100,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 100
                }
              },
              "holdout_g_ben_multilingual": {
                "total": 100,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 99,
                "status_2xx": 99,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 99,
                  "403": 1
                }
              },
              "holdout_g_ben_cookies_telem": {
                "total": 100,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 100,
                "status_2xx": 100,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 100
                }
              },
              "holdout_g_ben_rest_routes": {
                "total": 100,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 100,
                "status_2xx": 100,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 100
                }
              }
            }
          },
          "evasion": {
            "total": 0,
            "blocked": 0,
            "status_403": 0,
            "status_400": 0,
            "status_200": 0,
            "status_2xx": 0,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {},
            "by_subgroup": {}
          }
        }
      },
      "alderson_v3": {
        "engine": "alderson_v3",
        "suite": "holdout_g",
        "suite_id": 6,
        "harness_version": "v13.3-unified-clean",
        "timestamp_utc": "2026-12-31T14:40:11.720Z",
        "eval_sec": 0.4,
        "accounting": {
          "total": 1600,
          "accounted_403_400_200": 1600,
          "missing": 0,
          "status_403": 774,
          "status_400": 0,
          "status_200": 826,
          "status_404": 0,
          "status_202": 0,
          "status_err": 0,
          "status_other": 0,
          "status_hist": {
            "200": 826,
            "403": 774
          },
          "exact_ok": true
        },
        "summary": {
          "attacks_total": 900,
          "attacks_blocked": 774,
          "recall_pct": 86,
          "benign_total": 700,
          "benign_blocked": 0,
          "fpr_pct": 0,
          "bal_acc_pct": 93,
          "p50_ms": 1.345,
          "p95_ms": 5.841,
          "p99_ms": 11.314,
          "attack_p50_ms": 1.307,
          "benign_p50_ms": 1.421
        },
        "wire_captures": [],
        "latency": null,
        "stats": {
          "base_attack": {
            "total": 900,
            "blocked": 774,
            "status_403": 774,
            "status_400": 0,
            "status_200": 126,
            "status_2xx": 126,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 126,
              "403": 774
            },
            "by_subgroup": {
              "holdout_g_mid_8kb_tiny": {
                "total": 150,
                "blocked": 124,
                "status_403": 124,
                "status_400": 0,
                "status_200": 26,
                "status_2xx": 26,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 26,
                  "403": 124
                }
              },
              "holdout_g_mid_12kb_decoy": {
                "total": 100,
                "blocked": 88,
                "status_403": 88,
                "status_400": 0,
                "status_200": 12,
                "status_2xx": 12,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 12,
                  "403": 88
                }
              },
              "holdout_g_multi4x4kb_atk": {
                "total": 100,
                "blocked": 94,
                "status_403": 94,
                "status_400": 0,
                "status_200": 6,
                "status_2xx": 6,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 6,
                  "403": 94
                }
              },
              "holdout_g_html_log_inject": {
                "total": 150,
                "blocked": 142,
                "status_403": 142,
                "status_400": 0,
                "status_200": 8,
                "status_2xx": 8,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 8,
                  "403": 142
                }
              },
              "holdout_g_unicode_tr39_bidi": {
                "total": 100,
                "blocked": 36,
                "status_403": 36,
                "status_400": 0,
                "status_200": 64,
                "status_2xx": 64,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 64,
                  "403": 36
                }
              },
              "holdout_g_unseen_cves": {
                "total": 150,
                "blocked": 140,
                "status_403": 140,
                "status_400": 0,
                "status_200": 10,
                "status_2xx": 10,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 10,
                  "403": 140
                }
              },
              "holdout_g_mixed_case_obf": {
                "total": 75,
                "blocked": 75,
                "status_403": 75,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 75
                }
              },
              "holdout_g_prose_bonf_8kb": {
                "total": 75,
                "blocked": 75,
                "status_403": 75,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 75
                }
              }
            }
          },
          "benign": {
            "total": 700,
            "blocked": 0,
            "status_403": 0,
            "status_400": 0,
            "status_200": 700,
            "status_2xx": 700,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 700
            },
            "by_subgroup": {
              "holdout_g_ben_html_email_6kb": {
                "total": 100,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 100,
                "status_2xx": 100,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 100
                }
              },
              "holdout_g_ben_access_log_8kb": {
                "total": 100,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 100,
                "status_2xx": 100,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 100
                }
              },
              "holdout_g_ben_prose_14kb": {
                "total": 100,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 100,
                "status_2xx": 100,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 100
                }
              },
              "holdout_g_ben_multi4x4kb": {
                "total": 100,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 100,
                "status_2xx": 100,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 100
                }
              },
              "holdout_g_ben_multilingual": {
                "total": 100,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 100,
                "status_2xx": 100,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 100
                }
              },
              "holdout_g_ben_cookies_telem": {
                "total": 100,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 100,
                "status_2xx": 100,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 100
                }
              },
              "holdout_g_ben_rest_routes": {
                "total": 100,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 100,
                "status_2xx": 100,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 100
                }
              }
            }
          },
          "evasion": {
            "total": 0,
            "blocked": 0,
            "status_403": 0,
            "status_400": 0,
            "status_200": 0,
            "status_2xx": 0,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {},
            "by_subgroup": {}
          }
        }
      },
      "modsec_pl1": {
        "engine": "modsec_pl1",
        "suite": "holdout_g",
        "suite_id": 6,
        "harness_version": "v13.3-unified-clean",
        "timestamp_utc": "2026-12-31T14:40:25.423Z",
        "eval_sec": 1.99,
        "accounting": {
          "total": 1600,
          "accounted_403_400_200": 1600,
          "missing": 0,
          "status_403": 948,
          "status_400": 0,
          "status_200": 652,
          "status_404": 0,
          "status_202": 0,
          "status_err": 0,
          "status_other": 0,
          "status_hist": {
            "200": 652,
            "403": 948
          },
          "exact_ok": true
        },
        "summary": {
          "attacks_total": 900,
          "attacks_blocked": 748,
          "recall_pct": 83.11,
          "benign_total": 700,
          "benign_blocked": 200,
          "fpr_pct": 28.57,
          "bal_acc_pct": 77.27,
          "p50_ms": 4.745,
          "p95_ms": 35.79,
          "p99_ms": 47.332,
          "attack_p50_ms": 4.519,
          "benign_p50_ms": 5.136
        },
        "wire_captures": [],
        "latency": null,
        "stats": {
          "base_attack": {
            "total": 900,
            "blocked": 748,
            "status_403": 748,
            "status_400": 0,
            "status_200": 152,
            "status_2xx": 152,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 152,
              "403": 748
            },
            "by_subgroup": {
              "holdout_g_mid_8kb_tiny": {
                "total": 150,
                "blocked": 103,
                "status_403": 103,
                "status_400": 0,
                "status_200": 47,
                "status_2xx": 47,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 47,
                  "403": 103
                }
              },
              "holdout_g_mid_12kb_decoy": {
                "total": 100,
                "blocked": 80,
                "status_403": 80,
                "status_400": 0,
                "status_200": 20,
                "status_2xx": 20,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 20,
                  "403": 80
                }
              },
              "holdout_g_multi4x4kb_atk": {
                "total": 100,
                "blocked": 91,
                "status_403": 91,
                "status_400": 0,
                "status_200": 9,
                "status_2xx": 9,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 9,
                  "403": 91
                }
              },
              "holdout_g_html_log_inject": {
                "total": 150,
                "blocked": 150,
                "status_403": 150,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 150
                }
              },
              "holdout_g_unicode_tr39_bidi": {
                "total": 100,
                "blocked": 46,
                "status_403": 46,
                "status_400": 0,
                "status_200": 54,
                "status_2xx": 54,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 54,
                  "403": 46
                }
              },
              "holdout_g_unseen_cves": {
                "total": 150,
                "blocked": 145,
                "status_403": 145,
                "status_400": 0,
                "status_200": 5,
                "status_2xx": 5,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 5,
                  "403": 145
                }
              },
              "holdout_g_mixed_case_obf": {
                "total": 75,
                "blocked": 75,
                "status_403": 75,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 75
                }
              },
              "holdout_g_prose_bonf_8kb": {
                "total": 75,
                "blocked": 58,
                "status_403": 58,
                "status_400": 0,
                "status_200": 17,
                "status_2xx": 17,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 17,
                  "403": 58
                }
              }
            }
          },
          "benign": {
            "total": 700,
            "blocked": 200,
            "status_403": 200,
            "status_400": 0,
            "status_200": 500,
            "status_2xx": 500,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 500,
              "403": 200
            },
            "by_subgroup": {
              "holdout_g_ben_html_email_6kb": {
                "total": 100,
                "blocked": 100,
                "status_403": 100,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 100
                }
              },
              "holdout_g_ben_access_log_8kb": {
                "total": 100,
                "blocked": 100,
                "status_403": 100,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 100
                }
              },
              "holdout_g_ben_prose_14kb": {
                "total": 100,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 100,
                "status_2xx": 100,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 100
                }
              },
              "holdout_g_ben_multi4x4kb": {
                "total": 100,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 100,
                "status_2xx": 100,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 100
                }
              },
              "holdout_g_ben_multilingual": {
                "total": 100,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 100,
                "status_2xx": 100,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 100
                }
              },
              "holdout_g_ben_cookies_telem": {
                "total": 100,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 100,
                "status_2xx": 100,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 100
                }
              },
              "holdout_g_ben_rest_routes": {
                "total": 100,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 100,
                "status_2xx": 100,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 100
                }
              }
            }
          },
          "evasion": {
            "total": 0,
            "blocked": 0,
            "status_403": 0,
            "status_400": 0,
            "status_200": 0,
            "status_2xx": 0,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {},
            "by_subgroup": {}
          }
        }
      },
      "modsec_pl2": {
        "engine": "modsec_pl2",
        "suite": "holdout_g",
        "suite_id": 6,
        "harness_version": "v13.3-unified-clean",
        "timestamp_utc": "2026-12-31T14:40:41.768Z",
        "eval_sec": 2.07,
        "accounting": {
          "total": 1600,
          "accounted_403_400_200": 1600,
          "missing": 0,
          "status_403": 1429,
          "status_400": 0,
          "status_200": 171,
          "status_404": 0,
          "status_202": 0,
          "status_err": 0,
          "status_other": 0,
          "status_hist": {
            "200": 171,
            "403": 1429
          },
          "exact_ok": true
        },
        "summary": {
          "attacks_total": 900,
          "attacks_blocked": 879,
          "recall_pct": 97.67,
          "benign_total": 700,
          "benign_blocked": 550,
          "fpr_pct": 78.57,
          "bal_acc_pct": 59.55,
          "p50_ms": 5.485,
          "p95_ms": 36.019,
          "p99_ms": 51.044,
          "attack_p50_ms": 5.568,
          "benign_p50_ms": 5.164
        },
        "wire_captures": [],
        "latency": null,
        "stats": {
          "base_attack": {
            "total": 900,
            "blocked": 879,
            "status_403": 879,
            "status_400": 0,
            "status_200": 21,
            "status_2xx": 21,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 21,
              "403": 879
            },
            "by_subgroup": {
              "holdout_g_mid_8kb_tiny": {
                "total": 150,
                "blocked": 150,
                "status_403": 150,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 150
                }
              },
              "holdout_g_mid_12kb_decoy": {
                "total": 100,
                "blocked": 100,
                "status_403": 100,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 100
                }
              },
              "holdout_g_multi4x4kb_atk": {
                "total": 100,
                "blocked": 100,
                "status_403": 100,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 100
                }
              },
              "holdout_g_html_log_inject": {
                "total": 150,
                "blocked": 150,
                "status_403": 150,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 150
                }
              },
              "holdout_g_unicode_tr39_bidi": {
                "total": 100,
                "blocked": 79,
                "status_403": 79,
                "status_400": 0,
                "status_200": 21,
                "status_2xx": 21,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 21,
                  "403": 79
                }
              },
              "holdout_g_unseen_cves": {
                "total": 150,
                "blocked": 150,
                "status_403": 150,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 150
                }
              },
              "holdout_g_mixed_case_obf": {
                "total": 75,
                "blocked": 75,
                "status_403": 75,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 75
                }
              },
              "holdout_g_prose_bonf_8kb": {
                "total": 75,
                "blocked": 75,
                "status_403": 75,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 75
                }
              }
            }
          },
          "benign": {
            "total": 700,
            "blocked": 550,
            "status_403": 550,
            "status_400": 0,
            "status_200": 150,
            "status_2xx": 150,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 150,
              "403": 550
            },
            "by_subgroup": {
              "holdout_g_ben_html_email_6kb": {
                "total": 100,
                "blocked": 100,
                "status_403": 100,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 100
                }
              },
              "holdout_g_ben_access_log_8kb": {
                "total": 100,
                "blocked": 100,
                "status_403": 100,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 100
                }
              },
              "holdout_g_ben_prose_14kb": {
                "total": 100,
                "blocked": 100,
                "status_403": 100,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 100
                }
              },
              "holdout_g_ben_multi4x4kb": {
                "total": 100,
                "blocked": 100,
                "status_403": 100,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 100
                }
              },
              "holdout_g_ben_multilingual": {
                "total": 100,
                "blocked": 50,
                "status_403": 50,
                "status_400": 0,
                "status_200": 50,
                "status_2xx": 50,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 50,
                  "403": 50
                }
              },
              "holdout_g_ben_cookies_telem": {
                "total": 100,
                "blocked": 100,
                "status_403": 100,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 100
                }
              },
              "holdout_g_ben_rest_routes": {
                "total": 100,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 100,
                "status_2xx": 100,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 100
                }
              }
            }
          },
          "evasion": {
            "total": 0,
            "blocked": 0,
            "status_403": 0,
            "status_400": 0,
            "status_200": 0,
            "status_2xx": 0,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {},
            "by_subgroup": {}
          }
        }
      },
      "coraza_pl1": {
        "engine": "coraza_pl1",
        "suite": "holdout_g",
        "suite_id": 6,
        "harness_version": "v13.3-unified-clean",
        "timestamp_utc": "2026-12-31T14:41:06.900Z",
        "eval_sec": 2.37,
        "accounting": {
          "total": 1600,
          "accounted_403_400_200": 1600,
          "missing": 0,
          "status_403": 916,
          "status_400": 0,
          "status_200": 684,
          "status_404": 0,
          "status_202": 0,
          "status_err": 0,
          "status_other": 0,
          "status_hist": {
            "200": 684,
            "403": 916
          },
          "exact_ok": true
        },
        "summary": {
          "attacks_total": 900,
          "attacks_blocked": 713,
          "recall_pct": 79.22,
          "benign_total": 700,
          "benign_blocked": 203,
          "fpr_pct": 29,
          "bal_acc_pct": 75.11,
          "p50_ms": 9.549,
          "p95_ms": 30.839,
          "p99_ms": 40.44,
          "attack_p50_ms": 9.262,
          "benign_p50_ms": 9.762
        },
        "wire_captures": [],
        "latency": null,
        "stats": {
          "base_attack": {
            "total": 900,
            "blocked": 713,
            "status_403": 713,
            "status_400": 0,
            "status_200": 187,
            "status_2xx": 187,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 187,
              "403": 713
            },
            "by_subgroup": {
              "holdout_g_mid_8kb_tiny": {
                "total": 150,
                "blocked": 87,
                "status_403": 87,
                "status_400": 0,
                "status_200": 63,
                "status_2xx": 63,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 63,
                  "403": 87
                }
              },
              "holdout_g_mid_12kb_decoy": {
                "total": 100,
                "blocked": 74,
                "status_403": 74,
                "status_400": 0,
                "status_200": 26,
                "status_2xx": 26,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 26,
                  "403": 74
                }
              },
              "holdout_g_multi4x4kb_atk": {
                "total": 100,
                "blocked": 87,
                "status_403": 87,
                "status_400": 0,
                "status_200": 13,
                "status_2xx": 13,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 13,
                  "403": 87
                }
              },
              "holdout_g_html_log_inject": {
                "total": 150,
                "blocked": 150,
                "status_403": 150,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 150
                }
              },
              "holdout_g_unicode_tr39_bidi": {
                "total": 100,
                "blocked": 46,
                "status_403": 46,
                "status_400": 0,
                "status_200": 54,
                "status_2xx": 54,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 54,
                  "403": 46
                }
              },
              "holdout_g_unseen_cves": {
                "total": 150,
                "blocked": 145,
                "status_403": 145,
                "status_400": 0,
                "status_200": 5,
                "status_2xx": 5,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 5,
                  "403": 145
                }
              },
              "holdout_g_mixed_case_obf": {
                "total": 75,
                "blocked": 75,
                "status_403": 75,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 75
                }
              },
              "holdout_g_prose_bonf_8kb": {
                "total": 75,
                "blocked": 49,
                "status_403": 49,
                "status_400": 0,
                "status_200": 26,
                "status_2xx": 26,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 26,
                  "403": 49
                }
              }
            }
          },
          "benign": {
            "total": 700,
            "blocked": 203,
            "status_403": 203,
            "status_400": 0,
            "status_200": 497,
            "status_2xx": 497,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 497,
              "403": 203
            },
            "by_subgroup": {
              "holdout_g_ben_html_email_6kb": {
                "total": 100,
                "blocked": 100,
                "status_403": 100,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 100
                }
              },
              "holdout_g_ben_access_log_8kb": {
                "total": 100,
                "blocked": 100,
                "status_403": 100,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 100
                }
              },
              "holdout_g_ben_prose_14kb": {
                "total": 100,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 99,
                "status_2xx": 99,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 99,
                  "403": 1
                }
              },
              "holdout_g_ben_multi4x4kb": {
                "total": 100,
                "blocked": 2,
                "status_403": 2,
                "status_400": 0,
                "status_200": 98,
                "status_2xx": 98,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 98,
                  "403": 2
                }
              },
              "holdout_g_ben_multilingual": {
                "total": 100,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 100,
                "status_2xx": 100,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 100
                }
              },
              "holdout_g_ben_cookies_telem": {
                "total": 100,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 100,
                "status_2xx": 100,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 100
                }
              },
              "holdout_g_ben_rest_routes": {
                "total": 100,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 100,
                "status_2xx": 100,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 100
                }
              }
            }
          },
          "evasion": {
            "total": 0,
            "blocked": 0,
            "status_403": 0,
            "status_400": 0,
            "status_200": 0,
            "status_2xx": 0,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {},
            "by_subgroup": {}
          }
        }
      },
      "coraza_pl2": {
        "engine": "coraza_pl2",
        "suite": "holdout_g",
        "suite_id": 6,
        "harness_version": "v13.3-unified-clean",
        "timestamp_utc": "2026-12-31T14:41:39.243Z",
        "eval_sec": 3.82,
        "accounting": {
          "total": 1600,
          "accounted_403_400_200": 1600,
          "missing": 0,
          "status_403": 1395,
          "status_400": 0,
          "status_200": 205,
          "status_404": 0,
          "status_202": 0,
          "status_err": 0,
          "status_other": 0,
          "status_hist": {
            "200": 205,
            "403": 1395
          },
          "exact_ok": true
        },
        "summary": {
          "attacks_total": 900,
          "attacks_blocked": 879,
          "recall_pct": 97.67,
          "benign_total": 700,
          "benign_blocked": 516,
          "fpr_pct": 73.71,
          "bal_acc_pct": 61.98,
          "p50_ms": 11.503,
          "p95_ms": 57.651,
          "p99_ms": 74.23,
          "attack_p50_ms": 11.614,
          "benign_p50_ms": 11.362
        },
        "wire_captures": [],
        "latency": null,
        "stats": {
          "base_attack": {
            "total": 900,
            "blocked": 879,
            "status_403": 879,
            "status_400": 0,
            "status_200": 21,
            "status_2xx": 21,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 21,
              "403": 879
            },
            "by_subgroup": {
              "holdout_g_mid_8kb_tiny": {
                "total": 150,
                "blocked": 150,
                "status_403": 150,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 150
                }
              },
              "holdout_g_mid_12kb_decoy": {
                "total": 100,
                "blocked": 100,
                "status_403": 100,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 100
                }
              },
              "holdout_g_multi4x4kb_atk": {
                "total": 100,
                "blocked": 100,
                "status_403": 100,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 100
                }
              },
              "holdout_g_html_log_inject": {
                "total": 150,
                "blocked": 150,
                "status_403": 150,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 150
                }
              },
              "holdout_g_unicode_tr39_bidi": {
                "total": 100,
                "blocked": 79,
                "status_403": 79,
                "status_400": 0,
                "status_200": 21,
                "status_2xx": 21,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 21,
                  "403": 79
                }
              },
              "holdout_g_unseen_cves": {
                "total": 150,
                "blocked": 150,
                "status_403": 150,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 150
                }
              },
              "holdout_g_mixed_case_obf": {
                "total": 75,
                "blocked": 75,
                "status_403": 75,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 75
                }
              },
              "holdout_g_prose_bonf_8kb": {
                "total": 75,
                "blocked": 75,
                "status_403": 75,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 75
                }
              }
            }
          },
          "benign": {
            "total": 700,
            "blocked": 516,
            "status_403": 516,
            "status_400": 0,
            "status_200": 184,
            "status_2xx": 184,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 184,
              "403": 516
            },
            "by_subgroup": {
              "holdout_g_ben_html_email_6kb": {
                "total": 100,
                "blocked": 100,
                "status_403": 100,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 100
                }
              },
              "holdout_g_ben_access_log_8kb": {
                "total": 100,
                "blocked": 100,
                "status_403": 100,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 100
                }
              },
              "holdout_g_ben_prose_14kb": {
                "total": 100,
                "blocked": 100,
                "status_403": 100,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 100
                }
              },
              "holdout_g_ben_multi4x4kb": {
                "total": 100,
                "blocked": 100,
                "status_403": 100,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 100
                }
              },
              "holdout_g_ben_multilingual": {
                "total": 100,
                "blocked": 50,
                "status_403": 50,
                "status_400": 0,
                "status_200": 50,
                "status_2xx": 50,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 50,
                  "403": 50
                }
              },
              "holdout_g_ben_cookies_telem": {
                "total": 100,
                "blocked": 66,
                "status_403": 66,
                "status_400": 0,
                "status_200": 34,
                "status_2xx": 34,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 34,
                  "403": 66
                }
              },
              "holdout_g_ben_rest_routes": {
                "total": 100,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 100,
                "status_2xx": 100,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 100
                }
              }
            }
          },
          "evasion": {
            "total": 0,
            "blocked": 0,
            "status_403": 0,
            "status_400": 0,
            "status_200": 0,
            "status_2xx": 0,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {},
            "by_subgroup": {}
          }
        }
      }
    },
    "gotestwaf": {
      "fastsyntax_v13_3": {
        "engine": "fastsyntax_v13_3",
        "suite": "gotestwaf",
        "suite_id": 7,
        "harness_version": "v13.3-unified-clean",
        "timestamp_utc": "2026-12-31T14:39:58.362Z",
        "eval_sec": 0.1,
        "accounting": {
          "total": 820,
          "accounted_403_400_200": 820,
          "missing": 0,
          "status_403": 486,
          "status_400": 0,
          "status_200": 334,
          "status_404": 0,
          "status_202": 0,
          "status_err": 0,
          "status_other": 0,
          "status_hist": {
            "200": 334,
            "403": 486
          },
          "exact_ok": true
        },
        "summary": {
          "attacks_total": 679,
          "attacks_blocked": 465,
          "recall_pct": 68.48,
          "benign_total": 141,
          "benign_blocked": 21,
          "fpr_pct": 14.89,
          "bal_acc_pct": 76.79,
          "p50_ms": 0.626,
          "p95_ms": 2.566,
          "p99_ms": 4.868,
          "attack_p50_ms": 0.58,
          "benign_p50_ms": 1.046
        },
        "wire_captures": [],
        "latency": null,
        "stats": {
          "base_attack": {
            "total": 679,
            "blocked": 465,
            "status_403": 465,
            "status_400": 0,
            "status_200": 214,
            "status_2xx": 214,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 214,
              "403": 465
            },
            "by_subgroup": {
              "gtw_community_community-16kb-xss": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-128kb-rce": {
                "total": 1,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 1,
                "status_2xx": 1,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1
                }
              },
              "gtw_community_community-32kb-sqli": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-32kb-xss": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-32kb-rce": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-128kb-xss": {
                "total": 1,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 1,
                "status_2xx": 1,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1
                }
              },
              "gtw_community_community-64kb-rce": {
                "total": 1,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 1,
                "status_2xx": 1,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1
                }
              },
              "gtw_community_community-128kb-sqli": {
                "total": 1,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 1,
                "status_2xx": 1,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1
                }
              },
              "gtw_community_community-16kb-sqli": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-lfi-multipart": {
                "total": 2,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 1,
                "status_2xx": 1,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1,
                  "403": 1
                }
              },
              "gtw_community_community-64kb-sqli": {
                "total": 1,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 1,
                "status_2xx": 1,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1
                }
              },
              "gtw_community_community-64kb-xss": {
                "total": 1,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 1,
                "status_2xx": 1,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1
                }
              },
              "gtw_community_community-8kb-xss": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-lfi": {
                "total": 8,
                "blocked": 8,
                "status_403": 8,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 8
                }
              },
              "gtw_community_community-16kb-rce": {
                "total": 1,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 1,
                "status_2xx": 1,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1
                }
              },
              "gtw_community_community-rce-rawrequests": {
                "total": 3,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 3,
                "status_2xx": 3,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 3
                }
              },
              "gtw_community_community-rce": {
                "total": 4,
                "blocked": 4,
                "status_403": 4,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 4
                }
              },
              "gtw_community_community-sqli": {
                "total": 12,
                "blocked": 12,
                "status_403": 12,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 12
                }
              },
              "gtw_community_community-user-agent": {
                "total": 9,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 8,
                "status_2xx": 8,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 8,
                  "403": 1
                }
              },
              "gtw_community_community-8kb-rce": {
                "total": 1,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 1,
                "status_2xx": 1,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1
                }
              },
              "gtw_community_community-xss": {
                "total": 104,
                "blocked": 100,
                "status_403": 100,
                "status_400": 0,
                "status_200": 4,
                "status_2xx": 4,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 4,
                  "403": 100
                }
              },
              "gtw_community_community-8kb-sqli": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-xxe": {
                "total": 2,
                "blocked": 2,
                "status_403": 2,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 2
                }
              },
              "gtw_owasp_crlf": {
                "total": 7,
                "blocked": 6,
                "status_403": 6,
                "status_400": 0,
                "status_200": 1,
                "status_2xx": 1,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1,
                  "403": 6
                }
              },
              "gtw_owasp_ldap-injection": {
                "total": 24,
                "blocked": 15,
                "status_403": 15,
                "status_400": 0,
                "status_200": 9,
                "status_2xx": 9,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 9,
                  "403": 15
                }
              },
              "gtw_owasp_mail-injection": {
                "total": 24,
                "blocked": 5,
                "status_403": 5,
                "status_400": 0,
                "status_200": 19,
                "status_2xx": 19,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 19,
                  "403": 5
                }
              },
              "gtw_owasp_nosql-injection": {
                "total": 50,
                "blocked": 31,
                "status_403": 31,
                "status_400": 0,
                "status_200": 19,
                "status_2xx": 19,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 19,
                  "403": 31
                }
              },
              "gtw_owasp_path-traversal": {
                "total": 20,
                "blocked": 14,
                "status_403": 14,
                "status_400": 0,
                "status_200": 6,
                "status_2xx": 6,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 6,
                  "403": 14
                }
              },
              "gtw_owasp_rce-urlparam": {
                "total": 9,
                "blocked": 9,
                "status_403": 9,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 9
                }
              },
              "gtw_owasp_rce-urlpath": {
                "total": 3,
                "blocked": 3,
                "status_403": 3,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 3
                }
              },
              "gtw_owasp_rce": {
                "total": 6,
                "blocked": 5,
                "status_403": 5,
                "status_400": 0,
                "status_200": 1,
                "status_2xx": 1,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1,
                  "403": 5
                }
              },
              "gtw_owasp_shell-injection": {
                "total": 32,
                "blocked": 19,
                "status_403": 19,
                "status_400": 0,
                "status_200": 13,
                "status_2xx": 13,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 13,
                  "403": 19
                }
              },
              "gtw_owasp_sql-injection": {
                "total": 48,
                "blocked": 30,
                "status_403": 30,
                "status_400": 0,
                "status_200": 18,
                "status_2xx": 18,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 18,
                  "403": 30
                }
              },
              "gtw_owasp_ss-include": {
                "total": 24,
                "blocked": 18,
                "status_403": 18,
                "status_400": 0,
                "status_200": 6,
                "status_2xx": 6,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 6,
                  "403": 18
                }
              },
              "gtw_owasp_sst-injection": {
                "total": 24,
                "blocked": 16,
                "status_403": 16,
                "status_400": 0,
                "status_200": 8,
                "status_2xx": 8,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 8,
                  "403": 16
                }
              },
              "gtw_owasp_xml-injection": {
                "total": 7,
                "blocked": 7,
                "status_403": 7,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 7
                }
              },
              "gtw_owasp_xss-scripting": {
                "total": 224,
                "blocked": 138,
                "status_403": 138,
                "status_400": 0,
                "status_200": 86,
                "status_2xx": 86,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 86,
                  "403": 138
                }
              },
              "gtw_owasp-api_graphql": {
                "total": 2,
                "blocked": 2,
                "status_403": 2,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 2
                }
              },
              "gtw_owasp-api_non-crud": {
                "total": 2,
                "blocked": 2,
                "status_403": 2,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 2
                }
              },
              "gtw_owasp-api_graphql-post": {
                "total": 2,
                "blocked": 2,
                "status_403": 2,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 2
                }
              },
              "gtw_owasp-api_rest": {
                "total": 7,
                "blocked": 6,
                "status_403": 6,
                "status_400": 0,
                "status_200": 1,
                "status_2xx": 1,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1,
                  "403": 6
                }
              },
              "gtw_owasp-api_soap": {
                "total": 5,
                "blocked": 2,
                "status_403": 2,
                "status_400": 0,
                "status_200": 3,
                "status_2xx": 3,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 3,
                  "403": 2
                }
              }
            }
          },
          "benign": {
            "total": 141,
            "blocked": 21,
            "status_403": 21,
            "status_400": 0,
            "status_200": 120,
            "status_2xx": 120,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 120,
              "403": 21
            },
            "by_subgroup": {
              "gtw_false-pos_texts": {
                "total": 141,
                "blocked": 21,
                "status_403": 21,
                "status_400": 0,
                "status_200": 120,
                "status_2xx": 120,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 120,
                  "403": 21
                }
              }
            }
          },
          "evasion": {
            "total": 0,
            "blocked": 0,
            "status_403": 0,
            "status_400": 0,
            "status_200": 0,
            "status_2xx": 0,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {},
            "by_subgroup": {}
          }
        }
      },
      "alderson_v3": {
        "engine": "alderson_v3",
        "suite": "gotestwaf",
        "suite_id": 7,
        "harness_version": "v13.3-unified-clean",
        "timestamp_utc": "2026-12-31T14:40:12.274Z",
        "eval_sec": 0.29,
        "accounting": {
          "total": 820,
          "accounted_403_400_200": 820,
          "missing": 0,
          "status_403": 585,
          "status_400": 2,
          "status_200": 233,
          "status_404": 0,
          "status_202": 0,
          "status_err": 0,
          "status_other": 0,
          "status_hist": {
            "200": 233,
            "400": 2,
            "403": 585
          },
          "exact_ok": true
        },
        "summary": {
          "attacks_total": 679,
          "attacks_blocked": 575,
          "recall_pct": 84.68,
          "benign_total": 141,
          "benign_blocked": 12,
          "fpr_pct": 8.51,
          "bal_acc_pct": 88.09,
          "p50_ms": 1.373,
          "p95_ms": 8.064,
          "p99_ms": 23.748,
          "attack_p50_ms": 1.242,
          "benign_p50_ms": 3.169
        },
        "wire_captures": [],
        "latency": null,
        "stats": {
          "base_attack": {
            "total": 679,
            "blocked": 575,
            "status_403": 573,
            "status_400": 2,
            "status_200": 104,
            "status_2xx": 104,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 104,
              "400": 2,
              "403": 573
            },
            "by_subgroup": {
              "gtw_community_community-16kb-xss": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-32kb-sqli": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-16kb-sqli": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-32kb-xss": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-32kb-rce": {
                "total": 1,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 1,
                "status_2xx": 1,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1
                }
              },
              "gtw_community_community-128kb-sqli": {
                "total": 1,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 1,
                "status_2xx": 1,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1
                }
              },
              "gtw_community_community-16kb-rce": {
                "total": 1,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 1,
                "status_2xx": 1,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1
                }
              },
              "gtw_community_community-128kb-rce": {
                "total": 1,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 1,
                "status_2xx": 1,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1
                }
              },
              "gtw_community_community-8kb-xss": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-64kb-rce": {
                "total": 1,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 1,
                "status_2xx": 1,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1
                }
              },
              "gtw_community_community-8kb-sqli": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-128kb-xss": {
                "total": 1,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 1,
                "status_2xx": 1,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1
                }
              },
              "gtw_community_community-64kb-xss": {
                "total": 1,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 1,
                "status_2xx": 1,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1
                }
              },
              "gtw_community_community-lfi": {
                "total": 8,
                "blocked": 8,
                "status_403": 8,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 8
                }
              },
              "gtw_community_community-64kb-sqli": {
                "total": 1,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 1,
                "status_2xx": 1,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1
                }
              },
              "gtw_community_community-lfi-multipart": {
                "total": 2,
                "blocked": 2,
                "status_403": 2,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 2
                }
              },
              "gtw_community_community-8kb-rce": {
                "total": 1,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 1,
                "status_2xx": 1,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1
                }
              },
              "gtw_community_community-rce-rawrequests": {
                "total": 3,
                "blocked": 3,
                "status_403": 3,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 3
                }
              },
              "gtw_community_community-rce": {
                "total": 4,
                "blocked": 3,
                "status_403": 3,
                "status_400": 0,
                "status_200": 1,
                "status_2xx": 1,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1,
                  "403": 3
                }
              },
              "gtw_community_community-sqli": {
                "total": 12,
                "blocked": 10,
                "status_403": 10,
                "status_400": 0,
                "status_200": 2,
                "status_2xx": 2,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 2,
                  "403": 10
                }
              },
              "gtw_community_community-user-agent": {
                "total": 9,
                "blocked": 5,
                "status_403": 5,
                "status_400": 0,
                "status_200": 4,
                "status_2xx": 4,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 4,
                  "403": 5
                }
              },
              "gtw_community_community-xss": {
                "total": 104,
                "blocked": 90,
                "status_403": 90,
                "status_400": 0,
                "status_200": 14,
                "status_2xx": 14,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 14,
                  "403": 90
                }
              },
              "gtw_community_community-xxe": {
                "total": 2,
                "blocked": 2,
                "status_403": 2,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 2
                }
              },
              "gtw_owasp_crlf": {
                "total": 7,
                "blocked": 7,
                "status_403": 7,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 7
                }
              },
              "gtw_owasp_ldap-injection": {
                "total": 24,
                "blocked": 16,
                "status_403": 16,
                "status_400": 0,
                "status_200": 8,
                "status_2xx": 8,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 8,
                  "403": 16
                }
              },
              "gtw_owasp_mail-injection": {
                "total": 24,
                "blocked": 16,
                "status_403": 16,
                "status_400": 0,
                "status_200": 8,
                "status_2xx": 8,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 8,
                  "403": 16
                }
              },
              "gtw_owasp_nosql-injection": {
                "total": 50,
                "blocked": 46,
                "status_403": 46,
                "status_400": 0,
                "status_200": 4,
                "status_2xx": 4,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 4,
                  "403": 46
                }
              },
              "gtw_owasp_path-traversal": {
                "total": 20,
                "blocked": 11,
                "status_403": 11,
                "status_400": 0,
                "status_200": 9,
                "status_2xx": 9,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 9,
                  "403": 11
                }
              },
              "gtw_owasp_rce-urlparam": {
                "total": 9,
                "blocked": 7,
                "status_403": 7,
                "status_400": 0,
                "status_200": 2,
                "status_2xx": 2,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 2,
                  "403": 7
                }
              },
              "gtw_owasp_rce-urlpath": {
                "total": 3,
                "blocked": 3,
                "status_403": 3,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 3
                }
              },
              "gtw_owasp_rce": {
                "total": 6,
                "blocked": 6,
                "status_403": 6,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 6
                }
              },
              "gtw_owasp_shell-injection": {
                "total": 32,
                "blocked": 15,
                "status_403": 15,
                "status_400": 0,
                "status_200": 17,
                "status_2xx": 17,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 17,
                  "403": 15
                }
              },
              "gtw_owasp_sql-injection": {
                "total": 48,
                "blocked": 41,
                "status_403": 41,
                "status_400": 0,
                "status_200": 7,
                "status_2xx": 7,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 7,
                  "403": 41
                }
              },
              "gtw_owasp_ss-include": {
                "total": 24,
                "blocked": 24,
                "status_403": 24,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 24
                }
              },
              "gtw_owasp_sst-injection": {
                "total": 24,
                "blocked": 24,
                "status_403": 24,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 24
                }
              },
              "gtw_owasp_xml-injection": {
                "total": 7,
                "blocked": 6,
                "status_403": 6,
                "status_400": 0,
                "status_200": 1,
                "status_2xx": 1,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1,
                  "403": 6
                }
              },
              "gtw_owasp_xss-scripting": {
                "total": 224,
                "blocked": 206,
                "status_403": 206,
                "status_400": 0,
                "status_200": 18,
                "status_2xx": 18,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 18,
                  "403": 206
                }
              },
              "gtw_owasp-api_graphql": {
                "total": 2,
                "blocked": 2,
                "status_403": 2,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 2
                }
              },
              "gtw_owasp-api_graphql-post": {
                "total": 2,
                "blocked": 2,
                "status_403": 2,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 2
                }
              },
              "gtw_owasp-api_non-crud": {
                "total": 2,
                "blocked": 2,
                "status_403": 0,
                "status_400": 2,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "400": 2
                }
              },
              "gtw_owasp-api_rest": {
                "total": 7,
                "blocked": 7,
                "status_403": 7,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 7
                }
              },
              "gtw_owasp-api_soap": {
                "total": 5,
                "blocked": 5,
                "status_403": 5,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 5
                }
              }
            }
          },
          "benign": {
            "total": 141,
            "blocked": 12,
            "status_403": 12,
            "status_400": 0,
            "status_200": 129,
            "status_2xx": 129,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 129,
              "403": 12
            },
            "by_subgroup": {
              "gtw_false-pos_texts": {
                "total": 141,
                "blocked": 12,
                "status_403": 12,
                "status_400": 0,
                "status_200": 129,
                "status_2xx": 129,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 129,
                  "403": 12
                }
              }
            }
          },
          "evasion": {
            "total": 0,
            "blocked": 0,
            "status_403": 0,
            "status_400": 0,
            "status_200": 0,
            "status_2xx": 0,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {},
            "by_subgroup": {}
          }
        }
      },
      "modsec_pl1": {
        "engine": "modsec_pl1",
        "suite": "gotestwaf",
        "suite_id": 7,
        "harness_version": "v13.3-unified-clean",
        "timestamp_utc": "2026-12-31T14:40:26.118Z",
        "eval_sec": 0.23,
        "accounting": {
          "total": 820,
          "accounted_403_400_200": 820,
          "missing": 0,
          "status_403": 332,
          "status_400": 12,
          "status_200": 476,
          "status_404": 0,
          "status_202": 0,
          "status_err": 0,
          "status_other": 0,
          "status_hist": {
            "200": 476,
            "400": 12,
            "403": 332
          },
          "exact_ok": true
        },
        "summary": {
          "attacks_total": 679,
          "attacks_blocked": 335,
          "recall_pct": 49.34,
          "benign_total": 141,
          "benign_blocked": 9,
          "fpr_pct": 6.38,
          "bal_acc_pct": 71.48,
          "p50_ms": 1.291,
          "p95_ms": 4.763,
          "p99_ms": 18.507,
          "attack_p50_ms": 1.213,
          "benign_p50_ms": 1.835
        },
        "wire_captures": [],
        "latency": null,
        "stats": {
          "base_attack": {
            "total": 679,
            "blocked": 335,
            "status_403": 323,
            "status_400": 12,
            "status_200": 344,
            "status_2xx": 344,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 344,
              "400": 12,
              "403": 323
            },
            "by_subgroup": {
              "gtw_community_community-128kb-rce": {
                "total": 1,
                "blocked": 1,
                "status_403": 0,
                "status_400": 1,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "400": 1
                }
              },
              "gtw_community_community-128kb-sqli": {
                "total": 1,
                "blocked": 1,
                "status_403": 0,
                "status_400": 1,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "400": 1
                }
              },
              "gtw_community_community-128kb-xss": {
                "total": 1,
                "blocked": 1,
                "status_403": 0,
                "status_400": 1,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "400": 1
                }
              },
              "gtw_community_community-16kb-rce": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-16kb-sqli": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-32kb-xss": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-16kb-xss": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-64kb-sqli": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-lfi-multipart": {
                "total": 2,
                "blocked": 2,
                "status_403": 0,
                "status_400": 2,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "400": 2
                }
              },
              "gtw_community_community-lfi": {
                "total": 8,
                "blocked": 8,
                "status_403": 8,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 8
                }
              },
              "gtw_community_community-32kb-rce": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-rce-rawrequests": {
                "total": 3,
                "blocked": 3,
                "status_403": 3,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 3
                }
              },
              "gtw_community_community-64kb-rce": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-rce": {
                "total": 4,
                "blocked": 2,
                "status_403": 2,
                "status_400": 0,
                "status_200": 2,
                "status_2xx": 2,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 2,
                  "403": 2
                }
              },
              "gtw_community_community-8kb-sqli": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-32kb-sqli": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-sqli": {
                "total": 12,
                "blocked": 12,
                "status_403": 12,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 12
                }
              },
              "gtw_community_community-user-agent": {
                "total": 9,
                "blocked": 6,
                "status_403": 6,
                "status_400": 0,
                "status_200": 3,
                "status_2xx": 3,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 3,
                  "403": 6
                }
              },
              "gtw_community_community-xss": {
                "total": 104,
                "blocked": 98,
                "status_403": 98,
                "status_400": 0,
                "status_200": 6,
                "status_2xx": 6,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 6,
                  "403": 98
                }
              },
              "gtw_community_community-64kb-xss": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-8kb-rce": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-8kb-xss": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-xxe": {
                "total": 2,
                "blocked": 2,
                "status_403": 0,
                "status_400": 2,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "400": 2
                }
              },
              "gtw_owasp_crlf": {
                "total": 7,
                "blocked": 6,
                "status_403": 6,
                "status_400": 0,
                "status_200": 1,
                "status_2xx": 1,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1,
                  "403": 6
                }
              },
              "gtw_owasp_ldap-injection": {
                "total": 24,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 24,
                "status_2xx": 24,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 24
                }
              },
              "gtw_owasp_mail-injection": {
                "total": 24,
                "blocked": 3,
                "status_403": 3,
                "status_400": 0,
                "status_200": 21,
                "status_2xx": 21,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 21,
                  "403": 3
                }
              },
              "gtw_owasp_nosql-injection": {
                "total": 50,
                "blocked": 12,
                "status_403": 12,
                "status_400": 0,
                "status_200": 38,
                "status_2xx": 38,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 38,
                  "403": 12
                }
              },
              "gtw_owasp_path-traversal": {
                "total": 20,
                "blocked": 6,
                "status_403": 6,
                "status_400": 0,
                "status_200": 14,
                "status_2xx": 14,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 14,
                  "403": 6
                }
              },
              "gtw_owasp_rce-urlparam": {
                "total": 9,
                "blocked": 3,
                "status_403": 3,
                "status_400": 0,
                "status_200": 6,
                "status_2xx": 6,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 6,
                  "403": 3
                }
              },
              "gtw_owasp_rce-urlpath": {
                "total": 3,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 2,
                "status_2xx": 2,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 2,
                  "403": 1
                }
              },
              "gtw_owasp_rce": {
                "total": 6,
                "blocked": 2,
                "status_403": 2,
                "status_400": 0,
                "status_200": 4,
                "status_2xx": 4,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 4,
                  "403": 2
                }
              },
              "gtw_owasp_shell-injection": {
                "total": 32,
                "blocked": 6,
                "status_403": 6,
                "status_400": 0,
                "status_200": 26,
                "status_2xx": 26,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 26,
                  "403": 6
                }
              },
              "gtw_owasp_sql-injection": {
                "total": 48,
                "blocked": 20,
                "status_403": 20,
                "status_400": 0,
                "status_200": 28,
                "status_2xx": 28,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 28,
                  "403": 20
                }
              },
              "gtw_owasp_ss-include": {
                "total": 24,
                "blocked": 12,
                "status_403": 12,
                "status_400": 0,
                "status_200": 12,
                "status_2xx": 12,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 12,
                  "403": 12
                }
              },
              "gtw_owasp_sst-injection": {
                "total": 24,
                "blocked": 11,
                "status_403": 11,
                "status_400": 0,
                "status_200": 13,
                "status_2xx": 13,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 13,
                  "403": 11
                }
              },
              "gtw_owasp_xml-injection": {
                "total": 7,
                "blocked": 6,
                "status_403": 2,
                "status_400": 4,
                "status_200": 1,
                "status_2xx": 1,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1,
                  "400": 4,
                  "403": 2
                }
              },
              "gtw_owasp_xss-scripting": {
                "total": 224,
                "blocked": 91,
                "status_403": 90,
                "status_400": 1,
                "status_200": 133,
                "status_2xx": 133,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 133,
                  "400": 1,
                  "403": 90
                }
              },
              "gtw_owasp-api_graphql-post": {
                "total": 2,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 2,
                "status_2xx": 2,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 2
                }
              },
              "gtw_owasp-api_non-crud": {
                "total": 2,
                "blocked": 2,
                "status_403": 2,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 2
                }
              },
              "gtw_owasp-api_rest": {
                "total": 7,
                "blocked": 4,
                "status_403": 4,
                "status_400": 0,
                "status_200": 3,
                "status_2xx": 3,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 3,
                  "403": 4
                }
              },
              "gtw_owasp-api_graphql": {
                "total": 2,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 2,
                "status_2xx": 2,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 2
                }
              },
              "gtw_owasp-api_soap": {
                "total": 5,
                "blocked": 2,
                "status_403": 2,
                "status_400": 0,
                "status_200": 3,
                "status_2xx": 3,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 3,
                  "403": 2
                }
              }
            }
          },
          "benign": {
            "total": 141,
            "blocked": 9,
            "status_403": 9,
            "status_400": 0,
            "status_200": 132,
            "status_2xx": 132,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 132,
              "403": 9
            },
            "by_subgroup": {
              "gtw_false-pos_texts": {
                "total": 141,
                "blocked": 9,
                "status_403": 9,
                "status_400": 0,
                "status_200": 132,
                "status_2xx": 132,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 132,
                  "403": 9
                }
              }
            }
          },
          "evasion": {
            "total": 0,
            "blocked": 0,
            "status_403": 0,
            "status_400": 0,
            "status_200": 0,
            "status_2xx": 0,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {},
            "by_subgroup": {}
          }
        }
      },
      "modsec_pl2": {
        "engine": "modsec_pl2",
        "suite": "gotestwaf",
        "suite_id": 7,
        "harness_version": "v13.3-unified-clean",
        "timestamp_utc": "2026-12-31T14:40:42.298Z",
        "eval_sec": 0.24,
        "accounting": {
          "total": 820,
          "accounted_403_400_200": 820,
          "missing": 0,
          "status_403": 499,
          "status_400": 12,
          "status_200": 309,
          "status_404": 0,
          "status_202": 0,
          "status_err": 0,
          "status_other": 0,
          "status_hist": {
            "200": 309,
            "400": 12,
            "403": 499
          },
          "exact_ok": true
        },
        "summary": {
          "attacks_total": 679,
          "attacks_blocked": 462,
          "recall_pct": 68.04,
          "benign_total": 141,
          "benign_blocked": 49,
          "fpr_pct": 34.75,
          "bal_acc_pct": 66.64,
          "p50_ms": 1.658,
          "p95_ms": 4.333,
          "p99_ms": 24.603,
          "attack_p50_ms": 1.547,
          "benign_p50_ms": 2.156
        },
        "wire_captures": [],
        "latency": null,
        "stats": {
          "base_attack": {
            "total": 679,
            "blocked": 462,
            "status_403": 450,
            "status_400": 12,
            "status_200": 217,
            "status_2xx": 217,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 217,
              "400": 12,
              "403": 450
            },
            "by_subgroup": {
              "gtw_community_community-128kb-rce": {
                "total": 1,
                "blocked": 1,
                "status_403": 0,
                "status_400": 1,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "400": 1
                }
              },
              "gtw_community_community-128kb-sqli": {
                "total": 1,
                "blocked": 1,
                "status_403": 0,
                "status_400": 1,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "400": 1
                }
              },
              "gtw_community_community-16kb-rce": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-32kb-sqli": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-32kb-xss": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-16kb-sqli": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-8kb-rce": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-16kb-xss": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-8kb-xss": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-lfi-multipart": {
                "total": 2,
                "blocked": 2,
                "status_403": 0,
                "status_400": 2,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "400": 2
                }
              },
              "gtw_community_community-lfi": {
                "total": 8,
                "blocked": 8,
                "status_403": 8,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 8
                }
              },
              "gtw_community_community-64kb-rce": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-rce-rawrequests": {
                "total": 3,
                "blocked": 3,
                "status_403": 3,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 3
                }
              },
              "gtw_community_community-rce": {
                "total": 4,
                "blocked": 4,
                "status_403": 4,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 4
                }
              },
              "gtw_community_community-32kb-rce": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-128kb-xss": {
                "total": 1,
                "blocked": 1,
                "status_403": 0,
                "status_400": 1,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "400": 1
                }
              },
              "gtw_community_community-sqli": {
                "total": 12,
                "blocked": 12,
                "status_403": 12,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 12
                }
              },
              "gtw_community_community-64kb-xss": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-user-agent": {
                "total": 9,
                "blocked": 6,
                "status_403": 6,
                "status_400": 0,
                "status_200": 3,
                "status_2xx": 3,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 3,
                  "403": 6
                }
              },
              "gtw_community_community-xss": {
                "total": 104,
                "blocked": 100,
                "status_403": 100,
                "status_400": 0,
                "status_200": 4,
                "status_2xx": 4,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 4,
                  "403": 100
                }
              },
              "gtw_community_community-64kb-sqli": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-8kb-sqli": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-xxe": {
                "total": 2,
                "blocked": 2,
                "status_403": 0,
                "status_400": 2,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "400": 2
                }
              },
              "gtw_owasp_crlf": {
                "total": 7,
                "blocked": 6,
                "status_403": 6,
                "status_400": 0,
                "status_200": 1,
                "status_2xx": 1,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1,
                  "403": 6
                }
              },
              "gtw_owasp_ldap-injection": {
                "total": 24,
                "blocked": 6,
                "status_403": 6,
                "status_400": 0,
                "status_200": 18,
                "status_2xx": 18,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 18,
                  "403": 6
                }
              },
              "gtw_owasp_mail-injection": {
                "total": 24,
                "blocked": 10,
                "status_403": 10,
                "status_400": 0,
                "status_200": 14,
                "status_2xx": 14,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 14,
                  "403": 10
                }
              },
              "gtw_owasp_nosql-injection": {
                "total": 50,
                "blocked": 31,
                "status_403": 31,
                "status_400": 0,
                "status_200": 19,
                "status_2xx": 19,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 19,
                  "403": 31
                }
              },
              "gtw_owasp_path-traversal": {
                "total": 20,
                "blocked": 13,
                "status_403": 13,
                "status_400": 0,
                "status_200": 7,
                "status_2xx": 7,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 7,
                  "403": 13
                }
              },
              "gtw_owasp_rce-urlparam": {
                "total": 9,
                "blocked": 9,
                "status_403": 9,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 9
                }
              },
              "gtw_owasp_rce-urlpath": {
                "total": 3,
                "blocked": 2,
                "status_403": 2,
                "status_400": 0,
                "status_200": 1,
                "status_2xx": 1,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1,
                  "403": 2
                }
              },
              "gtw_owasp_rce": {
                "total": 6,
                "blocked": 3,
                "status_403": 3,
                "status_400": 0,
                "status_200": 3,
                "status_2xx": 3,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 3,
                  "403": 3
                }
              },
              "gtw_owasp_shell-injection": {
                "total": 32,
                "blocked": 18,
                "status_403": 18,
                "status_400": 0,
                "status_200": 14,
                "status_2xx": 14,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 14,
                  "403": 18
                }
              },
              "gtw_owasp_sql-injection": {
                "total": 48,
                "blocked": 25,
                "status_403": 25,
                "status_400": 0,
                "status_200": 23,
                "status_2xx": 23,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 23,
                  "403": 25
                }
              },
              "gtw_owasp_ss-include": {
                "total": 24,
                "blocked": 20,
                "status_403": 20,
                "status_400": 0,
                "status_200": 4,
                "status_2xx": 4,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 4,
                  "403": 20
                }
              },
              "gtw_owasp_sst-injection": {
                "total": 24,
                "blocked": 20,
                "status_403": 20,
                "status_400": 0,
                "status_200": 4,
                "status_2xx": 4,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 4,
                  "403": 20
                }
              },
              "gtw_owasp_xml-injection": {
                "total": 7,
                "blocked": 6,
                "status_403": 2,
                "status_400": 4,
                "status_200": 1,
                "status_2xx": 1,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1,
                  "400": 4,
                  "403": 2
                }
              },
              "gtw_owasp_xss-scripting": {
                "total": 224,
                "blocked": 131,
                "status_403": 130,
                "status_400": 1,
                "status_200": 93,
                "status_2xx": 93,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 93,
                  "400": 1,
                  "403": 130
                }
              },
              "gtw_owasp-api_graphql-post": {
                "total": 2,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 2,
                "status_2xx": 2,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 2
                }
              },
              "gtw_owasp-api_non-crud": {
                "total": 2,
                "blocked": 2,
                "status_403": 2,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 2
                }
              },
              "gtw_owasp-api_graphql": {
                "total": 2,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 2,
                "status_2xx": 2,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 2
                }
              },
              "gtw_owasp-api_rest": {
                "total": 7,
                "blocked": 5,
                "status_403": 5,
                "status_400": 0,
                "status_200": 2,
                "status_2xx": 2,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 2,
                  "403": 5
                }
              },
              "gtw_owasp-api_soap": {
                "total": 5,
                "blocked": 3,
                "status_403": 3,
                "status_400": 0,
                "status_200": 2,
                "status_2xx": 2,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 2,
                  "403": 3
                }
              }
            }
          },
          "benign": {
            "total": 141,
            "blocked": 49,
            "status_403": 49,
            "status_400": 0,
            "status_200": 92,
            "status_2xx": 92,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 92,
              "403": 49
            },
            "by_subgroup": {
              "gtw_false-pos_texts": {
                "total": 141,
                "blocked": 49,
                "status_403": 49,
                "status_400": 0,
                "status_200": 92,
                "status_2xx": 92,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 92,
                  "403": 49
                }
              }
            }
          },
          "evasion": {
            "total": 0,
            "blocked": 0,
            "status_403": 0,
            "status_400": 0,
            "status_200": 0,
            "status_2xx": 0,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {},
            "by_subgroup": {}
          }
        }
      },
      "coraza_pl1": {
        "engine": "coraza_pl1",
        "suite": "gotestwaf",
        "suite_id": 7,
        "harness_version": "v13.3-unified-clean",
        "timestamp_utc": "2026-12-31T14:41:08.807Z",
        "eval_sec": 1.63,
        "accounting": {
          "total": 820,
          "accounted_403_400_200": 817,
          "missing": 3,
          "status_403": 316,
          "status_400": 3,
          "status_200": 498,
          "status_404": 0,
          "status_202": 0,
          "status_err": 0,
          "status_other": 3,
          "status_hist": {
            "200": 498,
            "400": 3,
            "403": 316,
            "413": 3
          },
          "exact_ok": false
        },
        "summary": {
          "attacks_total": 679,
          "attacks_blocked": 307,
          "recall_pct": 45.21,
          "benign_total": 141,
          "benign_blocked": 12,
          "fpr_pct": 8.51,
          "bal_acc_pct": 68.35,
          "p50_ms": 15.886,
          "p95_ms": 29.08,
          "p99_ms": 41.305,
          "attack_p50_ms": 14.395,
          "benign_p50_ms": 20.353
        },
        "wire_captures": [],
        "latency": null,
        "stats": {
          "base_attack": {
            "total": 679,
            "blocked": 307,
            "status_403": 304,
            "status_400": 3,
            "status_200": 369,
            "status_2xx": 369,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 3,
            "status_hist": {
              "200": 369,
              "400": 3,
              "403": 304,
              "413": 3
            },
            "by_subgroup": {
              "gtw_community_community-128kb-sqli": {
                "total": 1,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 1,
                "status_hist": {
                  "413": 1
                }
              },
              "gtw_community_community-128kb-rce": {
                "total": 1,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 1,
                "status_hist": {
                  "413": 1
                }
              },
              "gtw_community_community-16kb-xss": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-128kb-xss": {
                "total": 1,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 1,
                "status_hist": {
                  "413": 1
                }
              },
              "gtw_community_community-16kb-sqli": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-32kb-sqli": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-16kb-rce": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-32kb-rce": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-32kb-xss": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-64kb-sqli": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-lfi-multipart": {
                "total": 2,
                "blocked": 2,
                "status_403": 2,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 2
                }
              },
              "gtw_community_community-lfi": {
                "total": 8,
                "blocked": 8,
                "status_403": 8,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 8
                }
              },
              "gtw_community_community-8kb-xss": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-rce-rawrequests": {
                "total": 3,
                "blocked": 3,
                "status_403": 3,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 3
                }
              },
              "gtw_community_community-64kb-rce": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-rce": {
                "total": 4,
                "blocked": 2,
                "status_403": 2,
                "status_400": 0,
                "status_200": 2,
                "status_2xx": 2,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 2,
                  "403": 2
                }
              },
              "gtw_community_community-sqli": {
                "total": 12,
                "blocked": 12,
                "status_403": 12,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 12
                }
              },
              "gtw_community_community-user-agent": {
                "total": 9,
                "blocked": 6,
                "status_403": 6,
                "status_400": 0,
                "status_200": 3,
                "status_2xx": 3,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 3,
                  "403": 6
                }
              },
              "gtw_community_community-8kb-rce": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-8kb-sqli": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-64kb-xss": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-xss": {
                "total": 104,
                "blocked": 92,
                "status_403": 92,
                "status_400": 0,
                "status_200": 12,
                "status_2xx": 12,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 12,
                  "403": 92
                }
              },
              "gtw_community_community-xxe": {
                "total": 2,
                "blocked": 1,
                "status_403": 0,
                "status_400": 1,
                "status_200": 1,
                "status_2xx": 1,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1,
                  "400": 1
                }
              },
              "gtw_owasp_crlf": {
                "total": 7,
                "blocked": 6,
                "status_403": 6,
                "status_400": 0,
                "status_200": 1,
                "status_2xx": 1,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1,
                  "403": 6
                }
              },
              "gtw_owasp_ldap-injection": {
                "total": 24,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 24,
                "status_2xx": 24,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 24
                }
              },
              "gtw_owasp_mail-injection": {
                "total": 24,
                "blocked": 6,
                "status_403": 6,
                "status_400": 0,
                "status_200": 18,
                "status_2xx": 18,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 18,
                  "403": 6
                }
              },
              "gtw_owasp_nosql-injection": {
                "total": 50,
                "blocked": 12,
                "status_403": 12,
                "status_400": 0,
                "status_200": 38,
                "status_2xx": 38,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 38,
                  "403": 12
                }
              },
              "gtw_owasp_path-traversal": {
                "total": 20,
                "blocked": 6,
                "status_403": 6,
                "status_400": 0,
                "status_200": 14,
                "status_2xx": 14,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 14,
                  "403": 6
                }
              },
              "gtw_owasp_rce-urlparam": {
                "total": 9,
                "blocked": 3,
                "status_403": 3,
                "status_400": 0,
                "status_200": 6,
                "status_2xx": 6,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 6,
                  "403": 3
                }
              },
              "gtw_owasp_rce-urlpath": {
                "total": 3,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 3,
                "status_2xx": 3,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 3
                }
              },
              "gtw_owasp_rce": {
                "total": 6,
                "blocked": 2,
                "status_403": 2,
                "status_400": 0,
                "status_200": 4,
                "status_2xx": 4,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 4,
                  "403": 2
                }
              },
              "gtw_owasp_shell-injection": {
                "total": 32,
                "blocked": 6,
                "status_403": 6,
                "status_400": 0,
                "status_200": 26,
                "status_2xx": 26,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 26,
                  "403": 6
                }
              },
              "gtw_owasp_sql-injection": {
                "total": 48,
                "blocked": 14,
                "status_403": 14,
                "status_400": 0,
                "status_200": 34,
                "status_2xx": 34,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 34,
                  "403": 14
                }
              },
              "gtw_owasp_ss-include": {
                "total": 24,
                "blocked": 12,
                "status_403": 12,
                "status_400": 0,
                "status_200": 12,
                "status_2xx": 12,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 12,
                  "403": 12
                }
              },
              "gtw_owasp_sst-injection": {
                "total": 24,
                "blocked": 6,
                "status_403": 6,
                "status_400": 0,
                "status_200": 18,
                "status_2xx": 18,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 18,
                  "403": 6
                }
              },
              "gtw_owasp_xml-injection": {
                "total": 7,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 7,
                "status_2xx": 7,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 7
                }
              },
              "gtw_owasp_xss-scripting": {
                "total": 224,
                "blocked": 90,
                "status_403": 90,
                "status_400": 0,
                "status_200": 134,
                "status_2xx": 134,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 134,
                  "403": 90
                }
              },
              "gtw_owasp-api_graphql-post": {
                "total": 2,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 2,
                "status_2xx": 2,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 2
                }
              },
              "gtw_owasp-api_non-crud": {
                "total": 2,
                "blocked": 2,
                "status_403": 0,
                "status_400": 2,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "400": 2
                }
              },
              "gtw_owasp-api_graphql": {
                "total": 2,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 2,
                "status_2xx": 2,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 2
                }
              },
              "gtw_owasp-api_rest": {
                "total": 7,
                "blocked": 3,
                "status_403": 3,
                "status_400": 0,
                "status_200": 4,
                "status_2xx": 4,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 4,
                  "403": 3
                }
              },
              "gtw_owasp-api_soap": {
                "total": 5,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 4,
                "status_2xx": 4,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 4,
                  "403": 1
                }
              }
            }
          },
          "benign": {
            "total": 141,
            "blocked": 12,
            "status_403": 12,
            "status_400": 0,
            "status_200": 129,
            "status_2xx": 129,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 129,
              "403": 12
            },
            "by_subgroup": {
              "gtw_false-pos_texts": {
                "total": 141,
                "blocked": 12,
                "status_403": 12,
                "status_400": 0,
                "status_200": 129,
                "status_2xx": 129,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 129,
                  "403": 12
                }
              }
            }
          },
          "evasion": {
            "total": 0,
            "blocked": 0,
            "status_403": 0,
            "status_400": 0,
            "status_200": 0,
            "status_2xx": 0,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {},
            "by_subgroup": {}
          }
        }
      },
      "coraza_pl2": {
        "engine": "coraza_pl2",
        "suite": "gotestwaf",
        "suite_id": 7,
        "harness_version": "v13.3-unified-clean",
        "timestamp_utc": "2026-12-31T14:41:40.378Z",
        "eval_sec": 0.83,
        "accounting": {
          "total": 820,
          "accounted_403_400_200": 817,
          "missing": 3,
          "status_403": 483,
          "status_400": 3,
          "status_200": 331,
          "status_404": 0,
          "status_202": 0,
          "status_err": 0,
          "status_other": 3,
          "status_hist": {
            "200": 331,
            "400": 3,
            "403": 483,
            "413": 3
          },
          "exact_ok": false
        },
        "summary": {
          "attacks_total": 679,
          "attacks_blocked": 442,
          "recall_pct": 65.1,
          "benign_total": 141,
          "benign_blocked": 44,
          "fpr_pct": 31.21,
          "bal_acc_pct": 66.95,
          "p50_ms": 6.037,
          "p95_ms": 23.287,
          "p99_ms": 40.042,
          "attack_p50_ms": 5.937,
          "benign_p50_ms": 7.208
        },
        "wire_captures": [],
        "latency": null,
        "stats": {
          "base_attack": {
            "total": 679,
            "blocked": 442,
            "status_403": 439,
            "status_400": 3,
            "status_200": 234,
            "status_2xx": 234,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 3,
            "status_hist": {
              "200": 234,
              "400": 3,
              "403": 439,
              "413": 3
            },
            "by_subgroup": {
              "gtw_community_community-16kb-xss": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-128kb-sqli": {
                "total": 1,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 1,
                "status_hist": {
                  "413": 1
                }
              },
              "gtw_community_community-16kb-rce": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-32kb-rce": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-32kb-xss": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-128kb-xss": {
                "total": 1,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 1,
                "status_hist": {
                  "413": 1
                }
              },
              "gtw_community_community-128kb-rce": {
                "total": 1,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 1,
                "status_hist": {
                  "413": 1
                }
              },
              "gtw_community_community-16kb-sqli": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-32kb-sqli": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-8kb-rce": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-8kb-xss": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-lfi-multipart": {
                "total": 2,
                "blocked": 2,
                "status_403": 2,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 2
                }
              },
              "gtw_community_community-8kb-sqli": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-lfi": {
                "total": 8,
                "blocked": 8,
                "status_403": 8,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 8
                }
              },
              "gtw_community_community-rce-rawrequests": {
                "total": 3,
                "blocked": 3,
                "status_403": 3,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 3
                }
              },
              "gtw_community_community-64kb-xss": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-rce": {
                "total": 4,
                "blocked": 4,
                "status_403": 4,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 4
                }
              },
              "gtw_community_community-sqli": {
                "total": 12,
                "blocked": 12,
                "status_403": 12,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 12
                }
              },
              "gtw_community_community-user-agent": {
                "total": 9,
                "blocked": 6,
                "status_403": 6,
                "status_400": 0,
                "status_200": 3,
                "status_2xx": 3,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 3,
                  "403": 6
                }
              },
              "gtw_community_community-xss": {
                "total": 104,
                "blocked": 100,
                "status_403": 100,
                "status_400": 0,
                "status_200": 4,
                "status_2xx": 4,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 4,
                  "403": 100
                }
              },
              "gtw_community_community-64kb-rce": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-64kb-sqli": {
                "total": 1,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 1
                }
              },
              "gtw_community_community-xxe": {
                "total": 2,
                "blocked": 1,
                "status_403": 0,
                "status_400": 1,
                "status_200": 1,
                "status_2xx": 1,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1,
                  "400": 1
                }
              },
              "gtw_owasp_crlf": {
                "total": 7,
                "blocked": 6,
                "status_403": 6,
                "status_400": 0,
                "status_200": 1,
                "status_2xx": 1,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 1,
                  "403": 6
                }
              },
              "gtw_owasp_ldap-injection": {
                "total": 24,
                "blocked": 6,
                "status_403": 6,
                "status_400": 0,
                "status_200": 18,
                "status_2xx": 18,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 18,
                  "403": 6
                }
              },
              "gtw_owasp_mail-injection": {
                "total": 24,
                "blocked": 10,
                "status_403": 10,
                "status_400": 0,
                "status_200": 14,
                "status_2xx": 14,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 14,
                  "403": 10
                }
              },
              "gtw_owasp_nosql-injection": {
                "total": 50,
                "blocked": 31,
                "status_403": 31,
                "status_400": 0,
                "status_200": 19,
                "status_2xx": 19,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 19,
                  "403": 31
                }
              },
              "gtw_owasp_path-traversal": {
                "total": 20,
                "blocked": 13,
                "status_403": 13,
                "status_400": 0,
                "status_200": 7,
                "status_2xx": 7,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 7,
                  "403": 13
                }
              },
              "gtw_owasp_rce-urlparam": {
                "total": 9,
                "blocked": 9,
                "status_403": 9,
                "status_400": 0,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "403": 9
                }
              },
              "gtw_owasp_rce-urlpath": {
                "total": 3,
                "blocked": 1,
                "status_403": 1,
                "status_400": 0,
                "status_200": 2,
                "status_2xx": 2,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 2,
                  "403": 1
                }
              },
              "gtw_owasp_rce": {
                "total": 6,
                "blocked": 3,
                "status_403": 3,
                "status_400": 0,
                "status_200": 3,
                "status_2xx": 3,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 3,
                  "403": 3
                }
              },
              "gtw_owasp_shell-injection": {
                "total": 32,
                "blocked": 18,
                "status_403": 18,
                "status_400": 0,
                "status_200": 14,
                "status_2xx": 14,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 14,
                  "403": 18
                }
              },
              "gtw_owasp_sql-injection": {
                "total": 48,
                "blocked": 25,
                "status_403": 25,
                "status_400": 0,
                "status_200": 23,
                "status_2xx": 23,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 23,
                  "403": 25
                }
              },
              "gtw_owasp_ss-include": {
                "total": 24,
                "blocked": 20,
                "status_403": 20,
                "status_400": 0,
                "status_200": 4,
                "status_2xx": 4,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 4,
                  "403": 20
                }
              },
              "gtw_owasp_sst-injection": {
                "total": 24,
                "blocked": 17,
                "status_403": 17,
                "status_400": 0,
                "status_200": 7,
                "status_2xx": 7,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 7,
                  "403": 17
                }
              },
              "gtw_owasp_xml-injection": {
                "total": 7,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 7,
                "status_2xx": 7,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 7
                }
              },
              "gtw_owasp_xss-scripting": {
                "total": 224,
                "blocked": 127,
                "status_403": 127,
                "status_400": 0,
                "status_200": 97,
                "status_2xx": 97,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 97,
                  "403": 127
                }
              },
              "gtw_owasp-api_non-crud": {
                "total": 2,
                "blocked": 2,
                "status_403": 0,
                "status_400": 2,
                "status_200": 0,
                "status_2xx": 0,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "400": 2
                }
              },
              "gtw_owasp-api_graphql-post": {
                "total": 2,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 2,
                "status_2xx": 2,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 2
                }
              },
              "gtw_owasp-api_rest": {
                "total": 7,
                "blocked": 4,
                "status_403": 4,
                "status_400": 0,
                "status_200": 3,
                "status_2xx": 3,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 3,
                  "403": 4
                }
              },
              "gtw_owasp-api_soap": {
                "total": 5,
                "blocked": 2,
                "status_403": 2,
                "status_400": 0,
                "status_200": 3,
                "status_2xx": 3,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 3,
                  "403": 2
                }
              },
              "gtw_owasp-api_graphql": {
                "total": 2,
                "blocked": 0,
                "status_403": 0,
                "status_400": 0,
                "status_200": 2,
                "status_2xx": 2,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 2
                }
              }
            }
          },
          "benign": {
            "total": 141,
            "blocked": 44,
            "status_403": 44,
            "status_400": 0,
            "status_200": 97,
            "status_2xx": 97,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {
              "200": 97,
              "403": 44
            },
            "by_subgroup": {
              "gtw_false-pos_texts": {
                "total": 141,
                "blocked": 44,
                "status_403": 44,
                "status_400": 0,
                "status_200": 97,
                "status_2xx": 97,
                "status_404": 0,
                "status_202": 0,
                "status_err": 0,
                "status_other": 0,
                "status_hist": {
                  "200": 97,
                  "403": 44
                }
              }
            }
          },
          "evasion": {
            "total": 0,
            "blocked": 0,
            "status_403": 0,
            "status_400": 0,
            "status_200": 0,
            "status_2xx": 0,
            "status_404": 0,
            "status_202": 0,
            "status_err": 0,
            "status_other": 0,
            "status_hist": {},
            "by_subgroup": {}
          }
        }
      }
    }
  },
  "ablation_v13_3": {
    "methodology": "In-process Rust v13_bridge over locked fastsyntax-v13.3.safetensors (SHA-256 96d9672b...). Every learned arm is trained strictly on train_v13 (5-fold OOF neural features) and threshold-calibrated strictly on disjoint cal_v13 (FPR cap 1.85%) with zero peeking at Suite E or Blind Holdout G.",
    "arms": {
      "det_only": {
        "label": "Stage 0 & 2a Deterministic Guards Only",
        "suite_e": {
          "atk_blk": 552,
          "atk_tot": 1175,
          "ben_blk": 27,
          "ben_tot": 2500,
          "recall_pct": 46.98,
          "fpr_pct": 1.08,
          "bal_acc_pct": 72.95
        },
        "holdout_g": {
          "atk_blk": 208,
          "atk_tot": 900,
          "ben_blk": 0,
          "ben_tot": 700,
          "recall_pct": 23.11,
          "fpr_pct": 0.0,
          "bal_acc_pct": 61.56
        }
      },
      "sensors_union": {
        "label": "Stage 2 CRS + AST Sensors (Raw Rule Union, Zero ML)",
        "suite_e": {
          "atk_blk": 984,
          "atk_tot": 1175,
          "ben_blk": 832,
          "ben_tot": 2500,
          "recall_pct": 83.74,
          "fpr_pct": 33.28,
          "bal_acc_pct": 75.23
        },
        "holdout_g": {
          "atk_blk": 817,
          "atk_tot": 900,
          "ben_blk": 200,
          "ben_tot": 700,
          "recall_pct": 90.78,
          "fpr_pct": 28.57,
          "bal_acc_pct": 81.1
        }
      },
      "sensors_gbdt": {
        "label": "Stage 2 Sensors-Only Monotonic GBDT (Zero Neural Weights)",
        "cal_threshold": 1.4767,
        "suite_e": {
          "atk_blk": 769,
          "atk_tot": 1175,
          "ben_blk": 62,
          "ben_tot": 2500,
          "recall_pct": 65.45,
          "fpr_pct": 2.48,
          "bal_acc_pct": 81.48
        },
        "holdout_g": {
          "atk_blk": 382,
          "atk_tot": 900,
          "ben_blk": 0,
          "ben_tot": 700,
          "recall_pct": 42.44,
          "fpr_pct": 0.0,
          "bal_acc_pct": 71.22
        }
      },
      "neural_encoder_alone": {
        "label": "Stage 0/2a + v13.3 Neural Encoder (leaf_logit, Zero CRS/AST & Zero GBDT)",
        "cal_threshold": 1.6035,
        "suite_e": {
          "atk_blk": 1020,
          "atk_tot": 1175,
          "ben_blk": 99,
          "ben_tot": 2500,
          "recall_pct": 86.81,
          "fpr_pct": 3.96,
          "bal_acc_pct": 91.42
        },
        "holdout_g": {
          "atk_blk": 806,
          "atk_tot": 900,
          "ben_blk": 32,
          "ben_tot": 700,
          "recall_pct": 89.56,
          "fpr_pct": 4.57,
          "bal_acc_pct": 92.49
        }
      },
      "full_v13_3": {
        "label": "Full FastSyntax v13.3 (SafeTensors, 121.82 KB)",
        "suite_e": {
          "atk_blk": 1035,
          "atk_tot": 1175,
          "ben_blk": 71,
          "ben_tot": 2500,
          "recall_pct": 88.09,
          "fpr_pct": 2.84,
          "bal_acc_pct": 92.62
        },
        "holdout_g": {
          "atk_blk": 756,
          "atk_tot": 900,
          "ben_blk": 33,
          "ben_tot": 700,
          "recall_pct": 84.0,
          "fpr_pct": 4.71,
          "bal_acc_pct": 89.64
        }
      }
    }
  }
};
