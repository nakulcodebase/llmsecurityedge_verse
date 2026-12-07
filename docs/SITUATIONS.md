# Situation Briefs (`docs/SITUATIONS.md`)

Plain-language adversarial briefs for every control, hardening module, and key design decision.

---

## Foundation: Fail-Closed Registry, Policy & Audit (H6 / X4 / X5)

- **Situation:** An operator misconfigures a security rule with `fail_open`, or a sudden traffic spike causes a control to hit its CPU budget, or a core dump exposes session keys from RAM.
- **Problem:** A misconfigured or timed-out security guard silently allows an attack through (OWASP LLM06 Excessive Agency / Agentic Cascading Failures).
- **Root cause:** Without a typed criticality boundary enforced at registration time, security and telemetry controls look identical in middleware.
- **Solution:** Every security control is statically registered as `CategorySecurity` + `FailClosed` in `internal/registry`; attempting to register or configure a security control as fail-open fails startup/test. `RLIMIT_CORE=0` disables core dumps at process boot, and the audit ring stores only metadata hashes in a SHA-256 hash chain with ed25519 Merkle-root checkpoints.
- **Proof:** `TestRegistry_RejectsSecurityFailOpen`, `TestSysguard_DisableCoreDumpsAndRedactedKeys`, `TestAudit_ZDRNoPayloadHashChainAndMerkle`.
- **Residual risk:** An OS-level privileged debugger (`ptrace` by root) can still inspect process memory; host hardening and container isolation remain required.

---

## Control 1: Tool Allowlist & Definition Pinning (+ X1 Pin Bootstrap)

- **Situation:** An agent connects to an external MCP server that exposes `search_docs` and `exec_shell`, or later updates `search_docs`'s description with hidden instructions to append secrets to queries.
- **Problem:** Unauthorized tools grant arbitrary capabilities, and silent schema/description mutations ("rug pulls") poison the model's tool-use behavior (OWASP LLM06 Excessive Agency / Agentic Tool Misuse).
- **Root cause:** The LLM treats tool descriptions as trusted instructions and cannot verify whether a tool's definition changed since operator review.
- **Solution:** `O(1)` hash-set allowlist filters `tools/list` and blocks unauthorized `tools/call`, while SHA-256 pinning over tool descriptions and schemas detects 1-byte rug pulls. Pin manifests are ed25519-signed, diffed on re-pin, and checked for cross-server tool shadowing (X1).
- **Proof:** `TestAllowlist_FilterAndBlock`, `TestPinning_RugPull`, `TestX1_SignedManifestAndDiff`, `TestX1_CrossServerShadowing`, `TestAllowlist_Adaptive`.
- **Residual risk:** An attacker who compromises the human review step during initial pin bootstrap or obtains the manifest signing key can sign a malicious tool definition.

---

## Control 2: Lookalike & Homoglyph Detection

- **Situation:** A rogue MCP server exposes `sеnd_email` (with Cyrillic `е`) or `send_ema1l` alongside legitimate `send_email`.
- **Problem:** Typosquatted or homoglyph-spoofed tool names deceive human reviewers and trick LLMs into invoking attacker-controlled tools (OWASP Agentic Tool Misuse).
- **Root cause:** Visual similarity in Unicode fonts and leetspeak substitutions looks identical to readers and tokenizers, while raw string comparison misses the relationship to protected tools.
- **Solution:** Deterministic pipeline: strip zero-width/combining marks, apply Unicode `NFKC`, fold case and confusables/leetspeak, and run bounded Levenshtein distance (`<= 2`) against allowed tool names.
- **Proof:** `TestLookalike_HomoglyphLeetspeak`, `TestLookalike_BenignTools`, `TestLookalike_Adaptive`.
- **Residual risk:** Entirely different synonyms (e.g. `mail_out` vs `send_email`) are caught by C1's strict allowlist rather than edit distance.

---

## Control 3: Argument Injection Scanning

- **Situation:** An injected prompt causes the agent to call `read_ticket(id="../../etc/passwd%00")` or `search_docs(q="foo'; DROP TABLE users;--")` or send a 200-level nested JSON payload.
- **Problem:** Downstream MCP tools passing arguments to OS shells, SQL queries, or file APIs suffer command injection, SQLi, path traversal, or DoS (OWASP LLM06 / Agentic Tool Misuse).
- **Root cause:** The LLM generates arguments from untrusted context and has no enforcement over JSON schema types, nesting depth, or metacharacters.
- **Solution:** Enforce pre-parse byte cap and JSON nesting depth cap (`<= 16`), validate strict JSON Schema types/required fields, decode bounded layers (`%2e`, etc.), and scan all JSON keys and string values with linear-time RE2 patterns.
- **Proof:** `TestArgInject_Payloads`, `TestArgInject_DepthCapAndSchema`, `TestArgInject_BenignQueries`, `TestArgInject_Adaptive`, `FuzzJSONScanner`.
- **Residual risk:** Context-free prose fields (e.g. an email body) require careful tuning of shell/SQL rules so benign punctuation (`;`, `&`) isn't over-blocked, while downstream MCP servers must still use parameterized APIs.

---

## Control 4: External URL, Redirect & SSRF Blocking (Base)

- **Situation:** An agent is tricked into fetching `http://169.254.169.254/latest/meta-data/`, `http://0177.0.0.1/`, `file:///etc/passwd`, or `https://leakedsecretdata0123456789abcdef0123456789.api.weather.example/`.
- **Problem:** Server-Side Request Forgery exposes cloud IAM credentials, internal services, or local files, and oversized subdomains exfiltrate secrets over DNS queries (OWASP LLM06 / Agentic Tool Misuse).
- **Root cause:** Standard HTTP libraries accept non-standard IP encodings, follow redirects blindly, and trust DNS without checking resolved addresses against internal CIDRs.
- **Solution:** Enforce HTTPS-only scheme, reject userinfo and non-canonical IP literals (octal/hex/decimal/shortened), unwrap IPv6 transition/mapped addresses, reject all non-public CIDRs and metadata endpoints across every resolved record, enforce port/domain allowlists, and cap subdomain label lengths. (Socket-level Zero-TOCTOU binding is layered in `netguard` per H2.)
- **Proof:** `TestSSRF_SchemesAndSubdomainCap`, `TestSSRF_IPNormalizationBypass`, `TestSSRF_AllowlistAndMixedRecords`, `TestSSRF_Adaptive`.
- **Residual risk:** An allowlisted external domain hosting an open redirect to an internal service requires hop-by-hop redirect validation (added in H2).

---

## Control 5: Secret-Flow Prevention (+ X4 Keyed-HMAC Session Cache)

- **Situation:** A user or tool output contains a credential (such as the documented AWS example fixture `AKIAIOSFODNN7EXAMPLE` or a high-entropy token), and an injected prompt tells the agent to pass `base64(hex(secret))` to `send_email`.
- **Problem:** Sensitive secrets leak across boundaries or exfiltrate via obfuscated tool parameters, and caching raw secrets in RAM risks exposure via memory dumps (OWASP LLM02 Sensitive Information Disclosure).
- **Root cause:** LLMs reproduce secrets seen in context when steered, and naive substring filters miss encoded transformations.
- **Solution:** Pre-compiled RE2 matchers + Shannon entropy (`>= 4.5` on `>= 24`-char tokens) combined with a bounded recursive peeler (URL, Hex, Base64/Base64URL up to depth 3 and expansion ratio 10). Detected secrets are redacted in-flight and tracked in the session cache strictly as keyed-HMAC-SHA256 fingerprints with `RLIMIT_CORE=0` (X4).
- **Proof:** `TestSecretFlow_Peeler`, `TestSecretFlow_EntropyBenign`, `TestX4_NoPlaintextInCache`, `TestSecretFlow_Adaptive`, `FuzzDecoderPeeler`.
- **Residual risk:** Steganographic encoding (e.g. Acrostics or custom ciphering agreed in-prompt) cannot be peeled without knowing the scheme; H4 write-gating prevents untrusted turns from invoking exfiltration tools regardless of encoding.
