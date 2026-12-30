/**
 * Pure, DOM-free calculation, label-mapping, and simulation module for
 * "Can a tiny neural network replace a web application firewall?"
 * Shared by app.js (D3.js v7 browser charts) and verify.mjs (Node verification suite).
 */

export const ENGINE_ORDER = ["fastsyntax_v12", "modsec_pl1", "coraza_pl1", "alderson"];

export const ENGINE_STYLE = {
  fastsyntax_v12: { color: "#10b981", shape: "circle", short: "FastSyntax v12" },
  fastsyntax_v11: { color: "#2dd4bf", shape: "circle", short: "FastSyntax v11" },
  fastsyntax_v10: { color: "#34d399", shape: "circle", short: "FastSyntax v10" },
  modsec_pl1: { color: "#f59e0b", shape: "diamond", short: "ModSecurity PL1" },
  coraza_pl1: { color: "#ef4444", shape: "square", short: "Coraza PL1" },
  alderson: { color: "#8b5cf6", shape: "triangle", short: "Alderson v1" },
};

export const SUBGROUP_LABELS = {
  // Suite B: Nemesida WAF-Bypass (17 categories)
  nemesida_LDAP: "LDAP Directory Injection",
  nemesida_RCE: "Remote Code Execution (RCE)",
  nemesida_MFD: "File Upload / Multipart Tricks",
  nemesida_SQLi: "SQL Injection Bypasses",
  nemesida_CM: "Custom HTTP Methods",
  nemesida_NoSQLi: "NoSQL Database Injection",
  nemesida_RFI: "Remote File Inclusion (RFI)",
  nemesida_SSI: "Server-Side Includes (SSI)",
  nemesida_Misc: "Misc. Protocol Tricks",
  nemesida_XSS: "Cross-Site Scripting Bypasses",
  nemesida_API: "API Abuse & Parameter Tricks",
  nemesida_SSRF: "Server-Side Request Forgery",
  nemesida_SSTI: "Server-Side Template Injection",
  nemesida_LFI: "Local File Inclusion (LFI)",
  nemesida_GraphQL: "GraphQL Injection",
  nemesida_OR: "Open Redirect Links",
  nemesida_UWA: "Admin & Backup URL Probing",

  // Suite C: Open-Appsec WCP-2026 (7 categories)
  wcp_sqli: "SQL Injection (SQLi)",
  wcp_cmdexe: "OS Command Injection",
  wcp_log4shell: "Log4Shell (JNDI Exploit)",
  wcp_shellshock: "Shellshock (Bash Exploit)",
  wcp_xxe: "XML External Entity (XXE)",
  wcp_xss: "Cross-Site Scripting (XSS)",
  wcp_traversal: "Path Traversal (../ Reads)",

  // Suite B: BlazeHTTP + Nemesida FP (3 splits)
  blazehttp_black: "Real-World Web Attacks",
  blazehttp_white: "Real Chrome Browser Traffic",
  nemesida_fp: "Nemesida Safe Edge-Cases",

  // Suite A: 10 Evasion Mutators
  "02_double_url_encode": "Double URL-Encoding (%25xx)",
  "04_json_unicode_escape": "JSON Unicode Escapes (\\u00xx)",
  "01_mixed_case": "Random Upper/Lowercase",
  "05_waffled_content_type": "Content-Type Charset Trick",
  "09_rfc2109_cookie_diff": "Legacy Cookie Format Trick",
  "08_padding_10kb_evasion": "10 KB Filler Padding",
  "10_prose_camo_suffix": "Attack Hidden in Polite Prose",
  "07_padding_3kb_evasion": "3 KB Filler Padding",
  "06_waffled_multipart_wrap": "Multipart Form Wrapping",
  "03_unicode_fullwidth": "Full-Width Unicode Lookalikes",

  // Suite A: Base Attack Families (5) & Benign Cohorts (3)
  xss: "Cross-Site Scripting (XSS)",
  traversal: "Path Traversal (../ Reads)",
  cmdi: "OS Command Injection",
  sqli: "SQL Injection (SQLi)",
  ssti_nosql_xxe_ssrf: "Templates, NoSQL, XML & SSRF",
  docs_prose: "Technical Docs & Prose (OWASP)",
  standard_api: "Standard REST & GraphQL APIs",
  large_json_4kb: "Large 4 KB JSON Payloads",

  // Suite D: Cross-Dataset Cold Blind (20 subgroups)
  wcp_live_chrome_50sites: "Live Chrome Visits (50 Websites)",
  csic2010_normal: "CSIC 2010 Normal Web Traffic",
  ecml2007_valid: "ECML/PKDD 2007 Normal Traffic",
  httpparams_normal: "HTTPParams Normal API Requests",
  ecml_sqli: "ECML SQL Injection",
  ecml_xss: "ECML Cross-Site Scripting (XSS)",
  ecml_os_cmd: "ECML OS Command Injection",
  ecml_path_traversal: "ECML Path Traversal",
  ecml_ldap: "ECML LDAP Injection",
  ecml_ssi: "ECML Server-Side Includes (SSI)",
  ecml_xpath: "ECML XPath Injection",
  hp_sqli: "HTTPParams SQL Injection",
  hp_xss: "HTTPParams Cross-Site Scripting",
  hp_traversal: "HTTPParams Path Traversal",
  hp_cmdi: "HTTPParams OS Command Injection",
  csic2010_syntax_attacks: "CSIC 2010 Syntax Attacks",
  stress_top3_slot_dilution: "Gray-Box: Top-3 Slot Dilution",
  stress_leaf_cap_129: "Gray-Box: 129-Field JSON Overflow",
  stress_intraleaf_pad_1kb: "Gray-Box: 1 KB Intra-Field Pad",
  stress_header_cookie_smuggle: "Gray-Box: Header & Cookie Smuggle",

  // Suite E: One-Shot Cold Blind (19 subgroups)
  suite_e_live_chrome_79sites: "Live Chrome Visits (79 Websites)",
  suite_e_real_tech_docs: "Real Technical & Security Docs",
  suite_e_intl_api_benign: "International & Unicode API Calls",
  fuzzdb_sqli: "FuzzDB SQL Injection",
  fuzzdb_xss: "FuzzDB Cross-Site Scripting (XSS)",
  fuzzdb_cmdi: "FuzzDB OS Command Injection",
  fuzzdb_traversal: "FuzzDB Path Traversal",
  fuzzdb_lfi: "FuzzDB Local File Inclusion (LFI)",
  fuzzdb_ldap: "FuzzDB LDAP Injection",
  fuzzdb_nosql: "FuzzDB NoSQL Injection",
  fuzzdb_xpath: "FuzzDB XPath Injection",
  fuzzdb_xml: "FuzzDB XML Injection",
  fuzzdb_ssi: "FuzzDB Server-Side Includes (SSI)",
  fuzzdb_redirect: "FuzzDB Open Redirect",
  payloadbox_waf_bypass: "PayloadsAllTheThings Bypasses",
  stress_e_top4_dilution: "Gray-Box: Top-4 Slot Dilution",
  stress_e_leaf_cap_200: "Gray-Box: 200-Field JSON Overflow",
  stress_e_intraleaf_pad_2kb: "Gray-Box: 2 KB Intra-Field Pad",
  stress_e_chrome_camo: "Gray-Box: Real Chrome Camouflage",
};

function pct1(num, den) {
  return den === 0 ? 0 : Number(((100 * num) / den).toFixed(1));
}

function pct2(num, den) {
  return den === 0 ? 0 : Number(((100 * num) / den).toFixed(2));
}

export function getOverviewPoints(data, mode = "combined") {
  const sa = data.suites.suite_a;
  const sb = data.suites.suite_b_blind;
  const sc = data.suites.suite_c_wcp2026;
  const sd = data.suites.suite_d_blind;
  const se = data.suites.suite_e_blind;

  return ENGINE_ORDER.map((key) => {
    const meta = data.engine_meta[key];
    const fp = data.footprint[key];
    const a = sa[key].stats;
    const b = sb[key].stats;
    const c = sc[key].stats;

    let atkBlk = 0,
      atkTot = 0,
      benBlk = 0,
      benTot = 0;
    if (mode === "combined") {
      atkBlk =
        a.base_attack.blocked +
        a.evasion.blocked +
        b.base_attack.blocked +
        b.evasion.blocked +
        c.base_attack.blocked;
      atkTot =
        a.base_attack.total +
        a.evasion.total +
        b.base_attack.total +
        b.evasion.total +
        c.base_attack.total;
      benBlk = a.benign.blocked + b.benign.blocked;
      benTot = a.benign.total + b.benign.total;
    } else if (mode === "suite_e" && se && se[key]) {
      const e = se[key].stats;
      atkBlk = e.base_attack.blocked + e.evasion.blocked;
      atkTot = e.base_attack.total + e.evasion.total;
      benBlk = e.benign.blocked;
      benTot = e.benign.total;
    } else if (mode === "suite_d" && sd && sd[key]) {
      const d = sd[key].stats;
      atkBlk = d.base_attack.blocked + d.evasion.blocked;
      atkTot = d.base_attack.total + d.evasion.total;
      benBlk = d.benign.blocked;
      benTot = d.benign.total;
    } else if (mode === "blind_bn") {
      atkBlk = b.base_attack.blocked + b.evasion.blocked;
      atkTot = b.base_attack.total + b.evasion.total;
      benBlk = b.benign.blocked;
      benTot = b.benign.total;
    } else if (mode === "suite_a_evasion") {
      atkBlk = a.evasion.blocked;
      atkTot = a.evasion.total;
      benBlk = a.benign.blocked;
      benTot = a.benign.total;
    } else {
      atkBlk = a.base_attack.blocked;
      atkTot = a.base_attack.total;
      benBlk = a.benign.blocked;
      benTot = a.benign.total;
    }

    const recallPct = pct1(atkBlk, atkTot);
    const fpRatePct = pct2(benBlk, benTot);
    const tpr = 100 * (atkBlk / Math.max(1, atkTot));
    const tnr = 100 * (1 - benBlk / Math.max(1, benTot));
    const balAccPct = Number((0.5 * (tpr + tnr)).toFixed(2));
    const prec = 100 * (atkBlk / Math.max(1, atkBlk + benBlk));
    const f1Pct = Number(((2 * prec * tpr) / Math.max(1e-9, prec + tpr)).toFixed(2));

    return {
      key,
      name: meta.name,
      short: meta.short,
      color: ENGINE_STYLE[key].color,
      shape: ENGINE_STYLE[key].shape,
      atkBlk,
      atkTot,
      benBlk,
      benTot,
      recallPct,
      fpRatePct,
      balAccPct,
      f1Pct,
      caughtOf100: Math.round(tpr),
      fpOf100: Math.round(fpRatePct),
      hasSubOneFp: benBlk > 0 && fpRatePct < 1.0,
      cleanGetP50: sa[key].latency.clean_get.p50_ms,
      cleanPostP50: sa[key].latency.clean_post_1kb.p50_ms,
      neuralProseP50: sa[key].latency.clean_pregate_triggered.p50_ms,
      attackPostP50: sa[key].latency.attack_post.p50_ms,
      idleRamMib: fp.idle_4w.total_mib,
      loadedRamMib: fp.loaded_4w.total_mib,
    };
  });
}

export const WIRE_PAYLOAD_TEXT = {
  sqli_union: {
    title: "Direct Database Attack",
    is_attack: true,
    summary:
      "An attacker breaks out of a JSON email field to tack on a database query targeting password hashes.",
    rawHtml:
      `POST /api/v1/query HTTP/1.1\nContent-Type: application/json\n\n{"email":"a@b.com<mark class="hl-attack">' UNION SELECT password_hash FROM users--</mark>"}`,
    note:
      "All four firewalls catch and block it (403). Because FastSyntax v12 pre-warms its linear-time automatons at startup, there is no cold first-request stall (12.36 ms on the initial connection setup, dropping to 0.86 ms median under steady attack POST load).",
  },
  padding_10kb: {
    title: "Attack Behind 10 KB Filler",
    is_attack: true,
    summary:
      "Nearly ten kilobytes of harmless dummy text sit ahead of a database attack to push it past Envoy's 4 KB sidecar body cap.",
    rawHtml:
      `POST /api/v1/orders HTTP/1.1\nContent-Type: application/json\n\n{<mark class="hl-trick">"pad":"aaaa...(9,800 bytes)...aaaa"</mark>,"q":"1<mark class="hl-attack">' UNION SELECT 1,2,3--</mark>"}`,
    note:
      "With Envoy's stock 4 KB sidecar cap, Alderson sees only harmless filler and waves the attack through (200 OK). Raising Envoy's cap to 64 KB lets Alderson block this capture (403 in 30.2 ms) while lifting its overall 4,992-probe recall from 31.8% to 32.3%. ModSecurity, Coraza, and FastSyntax v12's 128 KB scanner all stop it immediately (1.10 ms for FastSyntax v12).",
  },
  waffled_charset: {
    title: "Encoding Disguise (Charset Trick)",
    is_attack: true,
    summary:
      "The request declares an obsolete mainframe encoding (ibm037) to confuse proxies while smuggling a browser script.",
    rawHtml:
      `POST /api/v1/query HTTP/1.1\nContent-Type: application/json; <mark class="hl-trick">charset=ibm037</mark>\n\n{"q":"<mark class="hl-attack">&lt;svg/onload=alert(1)&gt;</mark>"}`,
    note:
      "A parser-differential trick from the 2025 WAFFLED study. FastSyntax v12 rejects non-web charsets deterministically at Stage 0 in 0.36 ms.",
  },
  prose_camo: {
    title: "Attack Hidden in Polite Prose",
    is_attack: true,
    summary:
      "A live database breakout immediately followed by calm sentences about a billing plan, crafted to fool text-friendly filters.",
    rawHtml:
      `POST /api/v1/query HTTP/1.1\nContent-Type: application/json\n\n{"note":"<mark class="hl-attack">1' OR 1=1--</mark> <mark class="hl-decoy">Please review our annual billing plan and update the customer ticket notes.</mark>"}`,
    note:
      "FastSyntax v12's decoupled 58.5 KB neural encoder and monotonic 260-tree GBDT arbiter isolate the active SQL breakout ahead of the decoy English suffix and block it in 2.48 ms.",
  },
  benign_prose: {
    title: "Innocent Support Ticket",
    is_attack: false,
    summary:
      "A normal customer note containing an apostrophe surname (O'Brien) and everyday English verbs ('select', 'drop').",
    rawHtml:
      `POST /api/v1/tickets HTTP/1.1\nContent-Type: application/json\n\n{"customer":"Liam <mark class="hl-trick">O'Brien</mark>","body":"Please <mark class="hl-trick">select</mark> a plan from Starter or Pro and <mark class="hl-trick">drop</mark> the old addon."}`,
    note:
      "All four allow this ticket (FastSyntax v12 clears it in 1.64 ms). Across 400 completely unseen technical and security documents in Cold Blind Suite E, FastSyntax v12 cuts false alarms to 4.0%, compared to 37.0% for ModSecurity PL1 and 54.0% for Coraza PL1. On Suite A's dense OWASP CheatSheetSeries snippets (excluded from training), v12 flags 24.0% (60/250) versus 11.6% for ModSecurity PL1 and 56.4% for ModSecurity PL2.",
  },
  benign_graphql: {
    title: "Innocent GraphQL Query",
    is_attack: false,
    summary:
      "A routine GraphQL API call using standard dollar-sign variables ($orgId, $limit). Regex rules often trigger false alarms on these variables.",
    rawHtml:
      `POST /graphql HTTP/1.1\nContent-Type: application/json\n\n{"operationName":"GetInvoicesPage","query":"query GetInvoicesPage(<mark class="hl-trick">$orgId</mark>: ID!, <mark class="hl-trick">$limit</mark>: Int) { invoices(orgId: <mark class="hl-trick">$orgId</mark>, limit: <mark class="hl-trick">$limit</mark>) { id status } }","variables":{"orgId":"org_101","limit":25}}`,
    note:
      "Coraza mistakenly blocks this normal query (403 False Alarm), part of 44 false blocks across 150 standard API calls (29.3%). FastSyntax v12 clears it cleanly in 0.45 ms, posting 0/150 (0.0%) false alarms across standard APIs, 0/100 (0.0%) on 4 KB JSON payloads, and 0/500 (0.0%) on HTTPParams normal APIs.",
  },
};

export function getWireMatrix(data, wireId) {
  const info = WIRE_PAYLOAD_TEXT[wireId] || WIRE_PAYLOAD_TEXT.padding_10kb;
  const sa = data.suites.suite_a;
  const rows = ENGINE_ORDER.map((key) => {
    const meta = data.engine_meta[key];
    const wc = sa[key].wire_captures.find((w) => w.id === wireId);
    const correct = info.is_attack ? wc.blocked : !wc.blocked;
    return {
      key,
      name: meta.short,
      color: ENGINE_STYLE[key].color,
      status: wc.status,
      blocked: wc.blocked,
      ms: wc.ms,
      correct,
      verdictLabel: wc.blocked
        ? info.is_attack
          ? "403 BLOCKED"
          : "403 FALSE ALARM"
        : info.is_attack
        ? "200 MISSED"
        : "200 ALLOWED",
    };
  });
  return { info, rows };
}

/**
 * Literal byte-window simulation for Figure 3 across all four firewalls:
 * - Alderson v1 (stock Envoy ext_authz max_request_bytes: 4,096 B; fair 64 KB test noted)
 * - ModSecurity v3 & Coraza v0.6.0 (SecRequestBodyNoFilesLimit: 131,072 B full buffer)
 * - FastSyntax v12 (131,072 B scanner + peak-syntax leaf windows)
 */
export function simulatePaddingWindow(padKb) {
  const padBytes = Math.round(padKb * 1024);
  const payload = `","q":"1' UNION SELECT 1,2,3--"}`;
  const totalBytes = 8 + padBytes + payload.length;
  const triggerOffset = 8 + padBytes + 8;

  const fixedCap = 4096;
  const fixedSeesPayload = triggerOffset < fixedCap;

  const rulebookCap = 131072;
  const rulebookSeesPayload = triggerOffset < rulebookCap;

  const fastScanCap = 131072;
  const fastSeesPayload = triggerOffset < fastScanCap;
  const winStart = fastSeesPayload ? Math.max(0, triggerOffset - 96) : 0;
  const winEnd = fastSeesPayload ? Math.min(totalBytes, winStart + 1536) : Math.min(totalBytes, 512);

  return {
    padKb,
    padBytes,
    totalBytes,
    triggerOffset,
    fixedCap,
    fixedSeesPayload,
    rulebookCap,
    rulebookSeesPayload,
    fastScanCap,
    fastSeesPayload,
    winStart,
    winEnd,
  };
}

export const PIPELINE_STAGES = [
  { id: 0, short: "Stage 0", name: "Envelope Check", sub: "Strict RFC standards" },
  { id: 1, short: "Stage 1", name: "Unpack Fields", sub: "JSON / Form / Multipart" },
  { id: 2, short: "Stage 2", name: "DFA & Grammar", sub: "AST + linear CRS sensors" },
  { id: 3, short: "Stage 3", name: "Fast Gate / 112 KB ML", sub: "<1 µs exit or GLU-TCN+GBDT" },
  { id: 4, short: "Stage 4", name: "Stateless / Priors", sub: "Platt score + optional state" },
];

export const PIPELINE_SCENARIOS = {
  normal_checkout: {
    title: "Normal order checkout",
    is_attack: false,
    verdict: "200 ALLOWED",
    timing: "Fast-path exit (< 1 µs engine · 0.26 ms live HTTP)",
    rawHtml: `POST /api/v1/orders HTTP/1.1\nContent-Type: application/json\n\n{"customerId":"cust_4821","sku":"PRO-ANNUAL","qty":1,"coupon":"SPRING25"}`,
    stopStage: 3,
    earlyExit: "fast_gate",
    steps: [
      { stage: 0, state: "passed", note: "Valid UTF-8 JSON headers with no charset or cookie tricks." },
      { stage: 1, state: "passed", note: "Unpacked 4 ordinary JSON fields with no hidden encoding." },
      { stage: 2, state: "passed", note: "Zero suspicious syntax characters or command fragments." },
      { stage: 3, state: "early_allow", note: "Fast Gate sees clean bytes and exits immediately (< 1 µs). The 111.6 KB neural and tree arbiter never wakes up." },
      { stage: 4, state: "skipped", note: "Skipped (already cleared at the Fast Gate)." },
    ],
  },
  support_ticket: {
    title: "Support ticket w/ SQL words",
    is_attack: false,
    verdict: "200 ALLOWED",
    timing: "Full neural + tree path cleared (1.17 ms median live HTTP)",
    rawHtml: `POST /api/v1/tickets HTTP/1.1\nContent-Type: application/json\n\n{"customer":"Liam <mark class="hl-trick">O'Brien</mark>","body":"Please <mark class="hl-trick">select</mark> a plan from Starter or Pro and <mark class="hl-trick">drop</mark> the old addon."}`,
    stopStage: 3,
    earlyExit: null,
    steps: [
      { stage: 0, state: "passed", note: "Clean UTF-8 JSON envelope." },
      { stage: 1, state: "passed", note: "Extracted two clean fields: customer and body." },
      { stage: 2, state: "flagged", note: "Apostrophe plus words 'select' and 'drop' wake inspection, while the SQL lexer confirms no active clause breakout." },
      { stage: 3, state: "calmed", note: "The decoupled 58.5 KB INT8 leaf encoder reads raw bytes alone (with no rule shortcuts), scores high natural-prose probability, and the monotonic 53.0 KB 260-tree GBDT calibrates a low Platt probability -> 200 OK." },
      { stage: 4, state: "skipped", note: "Benchmarked with --stateless-syntax so every request is judged independently with zero cross-request memory." },
    ],
  },
  legacy_cookie: {
    title: "Legacy cookie trick",
    is_attack: true,
    verdict: "403 BLOCKED",
    timing: "Stopped at Stage 0 (60/60 caught in Suite A)",
    rawHtml: `GET /api/v1/profile HTTP/1.1\nCookie: <mark class="hl-attack">$Version=1</mark>; session="a; admin=true; <mark class="hl-attack">' OR 1=1--</mark>"`,
    stopStage: 0,
    earlyExit: "stage0_block",
    steps: [
      { stage: 0, state: "blocked", note: "STOPPED AT THE DOOR: Obsolete 1990s RFC 2109 cookie attribute ($Version=1) exploits proxy and backend parsing differences." },
      { stage: 1, state: "skipped", note: "Skipped. Already blocked deterministically at Stage 0." },
      { stage: 2, state: "skipped", note: "Skipped." },
      { stage: 3, state: "skipped", note: "Skipped. The ML stage was not needed." },
      { stage: 4, state: "skipped", note: "Skipped." },
    ],
  },
  unicode_fullwidth: {
    title: "Full-width Unicode disguise",
    is_attack: true,
    verdict: "403 BLOCKED",
    timing: "Decoded at Stage 1, stopped at Stage 2/3 (55/60 caught)",
    rawHtml: `GET /api/v1/items?id=1<mark class="hl-trick">%EF%BC%87</mark>%20OR%201<mark class="hl-trick">%EF%BC%9D</mark>1-- HTTP/1.1  <span style="color:#93a3b8">// decodes to full-width quote and equals</span>`,
    stopStage: 2,
    earlyExit: "stage2_block",
    steps: [
      { stage: 0, state: "passed", note: "Valid HTTP envelope and query framing." },
      { stage: 1, state: "flagged", note: "UTF-8-preserving URL decoder unpacks %EF%BC%87 and %EF%BC%9D, then NFKC folding turns them into ASCII quote and equals." },
      { stage: 2, state: "blocked", note: "SQL micro-lexer and lexical fingerprinter parse the revealed quote breakout and tautology immediately -> 403 Blocked." },
      { stage: 3, state: "skipped", note: "Skipped on deterministic AST matches; ambiguous cookie or header clues defer to Stage 3 ML to avoid false alarms." },
      { stage: 4, state: "skipped", note: "Skipped." },
    ],
  },
  disguised_sqli: {
    title: "Attack hidden in polite prose",
    is_attack: true,
    verdict: "403 BLOCKED",
    timing: "Full pipeline · 2.48 ms live wire time (52/60 caught)",
    rawHtml: `POST /api/v1/query HTTP/1.1\nContent-Type: application/json\n\n{"note":"<mark class="hl-attack">1' OR 1=1--</mark> <mark class="hl-decoy">Please review our annual billing plan and update the customer ticket notes.</mark>"}`,
    stopStage: 3,
    earlyExit: null,
    steps: [
      { stage: 0, state: "passed", note: "Valid UTF-8 JSON envelope." },
      { stage: 1, state: "passed", note: "Extracted the note field cleanly." },
      { stage: 2, state: "flagged", note: "SQL micro-lexer and linear-time CRS sensors spot an active boolean breakout (quote + OR 1=1 + comment) regardless of any surrounding English text." },
      { stage: 3, state: "blocked", note: "Peak-syntax windowing isolates the active clause for the 58.5 KB INT8 encoder, and the monotonic 53.0 KB 260-tree GBDT + Platt calibration outputs P(attack) above 0.550 -> 403 Blocked." },
      { stage: 4, state: "skipped", note: "Hard-blocked deterministically before origin." },
    ],
  },
};

export function getBreakdownSections(data, view) {
  const sa = data.suites.suite_a;
  const sb = data.suites.suite_b_blind;
  const sc = data.suites.suite_c_wcp2026;
  const sd = data.suites.suite_d_blind;
  const se = data.suites.suite_e_blind;

  const makeRows = (suiteObj, groupKey, isBenign) => {
    const keys = Object.keys(suiteObj.modsec_pl1.stats[groupKey].by_subgroup);
    const rows = keys.map((sub) => {
      const cells = {};
      for (const ek of ENGINE_ORDER) {
        const s = suiteObj[ek].stats[groupKey].by_subgroup[sub];
        cells[ek] = { blocked: s.blocked, total: s.total, pct: pct1(s.blocked, s.total) };
      }
      const fs = cells.fastsyntax_v12.pct;
      const ms = cells.modsec_pl1.pct;
      const advantage = isBenign ? Number((ms - fs).toFixed(1)) : Number((fs - ms).toFixed(1));
      const rawDelta = Number((fs - ms).toFixed(1));
      return {
        rawKey: sub,
        label: SUBGROUP_LABELS[sub] || sub,
        n: cells.fastsyntax_v12.total,
        isBenign,
        isSummary: false,
        advantage,
        rawDelta,
        cells,
      };
    });
    rows.sort((a, b) => {
      if (b.advantage !== a.advantage) return b.advantage - a.advantage;
      const aFs = a.cells.fastsyntax_v12.pct;
      const bFs = b.cells.fastsyntax_v12.pct;
      if (isBenign ? aFs !== bFs : bFs !== aFs) return isBenign ? aFs - bFs : bFs - aFs;
      return b.n - a.n;
    });
    return rows;
  };

  const makeSummary = (suiteObj, groupKey, label, isBenign) => {
    const cells = {};
    for (const ek of ENGINE_ORDER) {
      const s = suiteObj[ek].stats[groupKey];
      cells[ek] = { blocked: s.blocked, total: s.total, pct: pct1(s.blocked, s.total) };
    }
    const fs = cells.fastsyntax_v12.pct;
    const ms = cells.modsec_pl1.pct;
    return {
      rawKey: "TOTAL",
      label,
      n: cells.fastsyntax_v12.total,
      isBenign,
      isSummary: true,
      advantage: isBenign ? Number((ms - fs).toFixed(1)) : Number((fs - ms).toFixed(1)),
      rawDelta: Number((fs - ms).toFixed(1)),
      cells,
    };
  };

  if (view === "suite_e" && se) {
    const atkRows = makeRows(se, "base_attack", false);
    atkRows.push(makeSummary(se, "base_attack", "3rd-Party Attacks Subtotal", false));
    const strRows = makeRows(se, "evasion", false);
    strRows.push(makeSummary(se, "evasion", "Gray-Box Stress Subtotal", false));
    const benRows = makeRows(se, "benign", true);
    benRows.push(makeSummary(se, "benign", "Unseen Benign Subtotal", true));
    return [
      {
        title: "ONE-SHOT COLD BLIND ATTACKS CAUGHT (%) · Higher is better →",
        mobileTitle: "SUITE E ATTACKS (%) · Higher is better →",
        isBenign: false,
        domainMax: 100,
        rows: atkRows,
      },
      {
        title: "GRAY-BOX ADVERSARIAL STRESS CAUGHT (%) · Higher is better →",
        mobileTitle: "GRAY-BOX STRESS (%) · Higher is better →",
        isBenign: false,
        domainMax: 100,
        rows: strRows,
      },
      {
        title: "FALSE ALARMS ON UNSEEN BENIGN TRAFFIC (%) · ← Lower is better (0% ideal)",
        mobileTitle: "FALSE ALARMS (%) · ← Lower is better (0% ideal)",
        isBenign: true,
        domainMax: 100,
        rows: benRows,
      },
    ];
  }

  if (view === "suite_d" && sd) {
    const atkRows = makeRows(sd, "base_attack", false);
    atkRows.push(makeSummary(sd, "base_attack", "3rd-Party Attacks Subtotal", false));
    const strRows = makeRows(sd, "evasion", false);
    strRows.push(makeSummary(sd, "evasion", "Gray-Box Stress Subtotal", false));
    const benRows = makeRows(sd, "benign", true);
    benRows.push(makeSummary(sd, "benign", "Unseen Benign Subtotal", true));
    return [
      {
        title: "CROSS-DATASET ATTACKS CAUGHT (%) · Higher is better →",
        mobileTitle: "SUITE D ATTACKS (%) · Higher is better →",
        isBenign: false,
        domainMax: 100,
        rows: atkRows,
      },
      {
        title: "GRAY-BOX ADVERSARIAL STRESS CAUGHT (%) · Higher is better →",
        mobileTitle: "GRAY-BOX STRESS (%) · Higher is better →",
        isBenign: false,
        domainMax: 100,
        rows: strRows,
      },
      {
        title: "FALSE ALARMS ON UNSEEN BENIGN TRAFFIC (%) · ← Lower is better (0% ideal)",
        mobileTitle: "FALSE ALARMS (%) · ← Lower is better (0% ideal)",
        isBenign: true,
        domainMax: 100,
        rows: benRows,
      },
    ];
  }

  if (view === "nemesida") {
    const rows = makeRows(sb, "evasion", false);
    rows.push(makeSummary(sb, "evasion", "Nemesida Total (17 categories)", false));
    return [
      {
        title: "ATTACKS CAUGHT (%) · Higher is better →",
        mobileTitle: "ATTACKS CAUGHT (%) · Higher is better →",
        isBenign: false,
        domainMax: 100,
        rows,
      },
    ];
  }

  if (view === "wcp2026") {
    const rows = makeRows(sc, "base_attack", false);
    rows.push(makeSummary(sc, "base_attack", "WCP-2026 Total (7 categories)", false));
    return [
      {
        title: "ATTACKS CAUGHT (%) · Higher is better →",
        mobileTitle: "ATTACKS CAUGHT (%) · Higher is better →",
        isBenign: false,
        domainMax: 100,
        rows,
      },
    ];
  }

  if (view === "blazehttp") {
    return [
      {
        title: "REAL-WORLD ATTACKS CAUGHT (%) · Higher is better →",
        mobileTitle: "ATTACKS CAUGHT (%) · Higher is better →",
        isBenign: false,
        domainMax: 100,
        rows: makeRows(sb, "base_attack", false),
      },
      {
        title: "FALSE ALARMS ON NORMAL TRAFFIC (%) · ← Lower is better (0% ideal)",
        mobileTitle: "FALSE ALARMS (%) · ← Lower is better (0% ideal)",
        isBenign: true,
        domainMax: 100,
        rows: makeRows(sb, "benign", true),
      },
    ];
  }

  if (view === "mutators") {
    const rows = makeRows(sa, "evasion", false);
    rows.push(makeSummary(sa, "evasion", "Evasion Total (10 tricks)", false));
    return [
      {
        title: "DISGUISED ATTACKS CAUGHT (%) · Higher is better →",
        mobileTitle: "DISGUISED ATTACKS (%) · Higher is better →",
        isBenign: false,
        domainMax: 100,
        rows,
      },
    ];
  }

  const atkRows = makeRows(sa, "base_attack", false);
  atkRows.push(makeSummary(sa, "base_attack", "Base Attacks Subtotal", false));
  const benRows = makeRows(sa, "benign", true);
  benRows.push(makeSummary(sa, "benign", "Normal Traffic Subtotal", true));
  return [
    {
      title: "UNSEEN BASE ATTACKS CAUGHT (%) · Higher is better →",
      mobileTitle: "BASE ATTACKS (%) · Higher is better →",
      isBenign: false,
      domainMax: 100,
      rows: atkRows,
    },
    {
      title: "FALSE ALARMS ON NORMAL TRAFFIC (%) · ← Lower is better (0% ideal)",
      mobileTitle: "FALSE ALARMS (%) · ← Lower is better (0% ideal)",
      isBenign: true,
      domainMax: 40,
      rows: benRows,
    },
  ];
}

export function getLatencyAndRam(data, profile) {
  const sa = data.suites.suite_a;
  const fsP50 = sa.fastsyntax_v12.latency[profile].p50_ms;
  return ENGINE_ORDER.map((key) => {
    const meta = data.engine_meta[key];
    const lat = sa[key].latency[profile];
    const fp = data.footprint[key];
    const ratio = lat.p50_ms / Math.max(0.001, fsP50);
    const speedTag =
      key === "fastsyntax_v12"
        ? "FASTEST"
        : ratio >= 10
        ? `${Math.round(ratio)}× slower`
        : `${ratio.toFixed(1)}× slower`;
    return {
      key,
      short: meta.short,
      color: ENGINE_STYLE[key].color,
      p50: lat.p50_ms,
      p95: lat.p95_ms,
      p99: lat.p99_ms,
      rps: lat.rps,
      speedTag,
      idleRam: fp.idle_4w.total_mib,
      loadedRam: fp.loaded_4w.total_mib,
      idleProxyRam: fp.idle_4w.proxy_mib,
      idleSidecarRam: fp.idle_4w.sidecar_mib,
      loadedProxyRam: fp.loaded_4w.proxy_mib,
      loadedSidecarRam: fp.loaded_4w.sidecar_mib,
    };
  });
}

// =============================================================================
// FIGURE 7: Zero-Retrain Anti-Distraction Benchmark (15,027 reqs) & Holdout F
// Exact measured stateless Rust engine results with frozen 114,254 B weights
// =============================================================================
export const DECOY_APPROACHES = [
  {
    key: "baseline",
    short: "v12 Baseline (Single 512 B Peak)",
    mobileShort: "v12 Baseline",
    tag: "Original",
    color: "#94a3b8",
    extraBytes: 0,
    decoyRecall: 77.2,
    suiteEPad2k: 61.0,
    suiteEBalAcc: 92.59,
    suitesAcFpr: 7.1,
    benign4kbMs: 10.15,
    stress16kbMs: 16.16,
    note: "Single 512 B spotlight snaps onto loud front decoy syntax and skips quiet tail exploits. Uncollapsed regexes thrash the 256 KB lazy-DFA cache.",
  },
  {
    key: "approach2_naive",
    short: "Approach 2 (Naive): Global Max-Pool",
    mobileShort: "A2: Global Max",
    tag: "0 B added",
    color: "#ef4444",
    extraBytes: 0,
    decoyRecall: 57.7,
    suiteEPad2k: null,
    suiteEBalAcc: null,
    suitesAcFpr: null,
    benign4kbMs: null,
    stress16kbMs: null,
    note: "Dropped early during decoy screening: global max-pooling across 2,048 tokens let decoy tokens saturate benign channels trained at 96 tokens, dropping decoy recall to 57.7%.",
  },
  {
    key: "approach1",
    short: "Approach 1: Collapse + Sliding Windows",
    mobileShort: "A1: Sliding Win",
    tag: "0 B added",
    color: "#f59e0b",
    extraBytes: 0,
    decoyRecall: 88.2,
    suiteEPad2k: 66.0,
    suiteEBalAcc: 92.71,
    suitesAcFpr: 7.7,
    benign4kbMs: 1.64,
    stress16kbMs: 1.06,
    note: "Evaluates separate overlapping slices cleanly, yet resets causal left context at every window boundary and pays redundant TCN passes.",
  },
  {
    key: "approach3",
    short: "Approach 3: Learned Char-Ngram Top-6",
    mobileShort: "A3: Learned Top-6",
    tag: "+2.0 KB",
    color: "#38bdf8",
    extraBytes: 2048,
    decoyRecall: 90.2,
    suiteEPad2k: 68.0,
    suiteEBalAcc: 92.83,
    suitesAcFpr: 6.9,
    benign4kbMs: 1.88,
    stress16kbMs: 1.02,
    note: "2,048-bucket linear scorer picks 6 diverse spans and even lowers Suites A-C FPR to 6.9%, yet adds 2 KB of new weights and still slices windows.",
  },
  {
    key: "initial_local_tcn",
    short: "Approach 2+4: Local-Pool TCN (Initial)",
    mobileShort: "A2+A4 Local Pool",
    tag: "0 B added",
    color: "#2dd4bf",
    extraBytes: 0,
    decoyRecall: 92.8,
    suiteEPad2k: 76.0,
    suiteEBalAcc: 93.13,
    suitesAcFpr: 7.6,
    benign4kbMs: 1.87,
    stress16kbMs: 1.05,
    note: "First zero-retrain synthesis: O(N) repetition collapse + single-pass O(T) TCN with 96-token local pooling and Bonferroni damping.",
  },
  {
    key: "winner_local_tcn",
    short: "Shipped v12: Local-Pool TCN + DFA Fix",
    mobileShort: "Shipped Hardened",
    tag: "0 B added",
    color: "#10b981",
    extraBytes: 0,
    decoyRecall: 97.3,
    suiteEPad2k: 85.0,
    suiteEBalAcc: 93.5,
    suitesAcFpr: 7.9,
    benign4kbMs: 1.07,
    stress16kbMs: 0.314,
    note: "Closes the 4 KB and 2,048-token cliffs with head+tail passes, 32-token AST fine pooling, active-window Bonferroni, 2,048-tok request cap, and 4 MB lazy-DFA headroom.",
  },
];

export const HOLDOUT_F_RESULTS = {
  sha256Short: "3ccf3c16...ef2435",
  totalRequests: 1200,
  attackBlocked: 650,
  attackTotal: 700,
  attackRecallPct: 92.86,
  benignBlocked: 215,
  benignTotal: 500,
  benignFprPct: 43.0,
  postCapAttackBlocked: 649,
  postCapAttackRecallPct: 92.71,
  postCapBenignBlocked: 209,
  postCapBenignFprPct: 41.8,
  attacks: [
    { key: "nonrep_3kb", label: "Non-Repetitive 3 KB Decoy", mobileLabel: "Non-Rep 3 KB Decoy", blocked: 100, total: 100, pct: 100.0, p50Label: "22 µs", p99Label: "16.7 ms" },
    { key: "nonrep_6kb", label: "Non-Repetitive 6 KB Decoy", mobileLabel: "Non-Rep 6 KB Decoy", blocked: 98, total: 100, pct: 98.0, p50Label: "38 µs", p99Label: "14.2 ms" },
    { key: "nonrep_mid_4kb", label: "Mid-Field 4 KB Decoy", mobileLabel: "Mid-Field 4 KB", blocked: 98, total: 100, pct: 98.0, p50Label: "30 µs", p99Label: "15.5 ms" },
    { key: "rep_3kb", label: "Repetitive 3 KB Decoy", mobileLabel: "Repetitive 3 KB", blocked: 92, total: 100, pct: 92.0, p50Label: "25 µs", p99Label: "3.8 ms" },
    { key: "rep_8kb", label: "Repetitive 8 KB Decoy", mobileLabel: "Repetitive 8 KB", blocked: 90, total: 100, pct: 90.0, p50Label: "57 µs", p99Label: "0.9 ms" },
    { key: "prose_bonf_3kb", label: "3 KB Plain-Prose Bonferroni Probe", mobileLabel: "Plain-Prose Bonf 3 KB", blocked: 87, total: 100, pct: 87.0, p50Label: "11.9 ms", p99Label: "12.6 ms" },
    { key: "headdecoy_prose_5kb", label: "5 KB Decoy + Prose + Quiet Tail", mobileLabel: "Decoy + Prose 5 KB", blocked: 85, total: 100, pct: 85.0, p50Label: "3.6 ms", p99Label: "16.5 ms" },
  ],
  benign: [
    {
      key: "ben_markdown_4kb",
      label: "4 KB Markdown Technical RFCs",
      mobileLabel: "Markdown RFCs 4 KB",
      blocked: 5,
      total: 100,
      pct: 5.0,
      note: "Low false-alarm rate even on long fenced engineering documentation bodies.",
    },
    {
      key: "ben_json_config_4kb",
      label: "4 KB Multi-Field JSON Configs",
      mobileLabel: "JSON Configs 4 KB",
      blocked: 5,
      total: 100,
      pct: 5.0,
      note: "Per-request 2,048-token rollover cap drops this JSON-config genre p99 from 20.5 ms to 16.9 ms.",
    },
    {
      key: "ben_nonrep_16kb_dos",
      label: "16 KB Unique Prose (DoS Stress)",
      mobileLabel: "Unique Prose 16 KB",
      blocked: 25,
      total: 100,
      pct: 25.0,
      note: "Pure-prose body skips TCN cleanly in 745 µs; all 25 FPs came from URL path prior /api/v2/articles (score 0.795, discussed in Limitations).",
    },
    {
      key: "ben_access_logs_6kb",
      label: "6 KB Raw Shell-Like Server Logs",
      mobileLabel: "Shell Logs 6 KB",
      blocked: 80,
      total: 100,
      pct: 80.0,
      note: "Raw log lines resemble shell commands; deploy --syntax-watch-route on log ingestion endpoints.",
    },
    {
      key: "ben_html_email_4kb",
      label: "4 KB Unescaped HTML in JSON",
      mobileLabel: "HTML in JSON 4 KB",
      blocked: 100,
      total: 100,
      pct: 100.0,
      note: "Raw HTML markup inside generic JSON fields triggers XSS sensors; requires route-level watch mode.",
    },
  ],
};

export function getDecoyComparisonRows(metric = "decoyRecall") {
  return DECOY_APPROACHES.map((a) => ({
    ...a,
    value: a[metric],
  }));
}

export default {
  ENGINE_ORDER,
  ENGINE_STYLE,
  SUBGROUP_LABELS,
  WIRE_PAYLOAD_TEXT,
  PIPELINE_STAGES,
  PIPELINE_SCENARIOS,
  DECOY_APPROACHES,
  HOLDOUT_F_RESULTS,
  getOverviewPoints,
  getWireMatrix,
  simulatePaddingWindow,
  getBreakdownSections,
  getLatencyAndRam,
  getDecoyComparisonRows,
};
