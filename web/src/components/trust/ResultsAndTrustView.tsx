"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CheckCircle2, Download, Globe, KeyRound, Lock, Play, RefreshCw, ShieldCheck, Wrench } from "lucide-react";
import {
  ComparisonResult,
  PregeneratedProof,
  TrustBundle,
  fetchBenchmarkReport,
  fetchTrustBundle,
  runPlayground,
} from "@/lib/api";
import { VerdictBadge } from "@/components/shell/VerdictBadge";
import staticBench from "@/data/benchmark-latest.json";

type BenchReport = typeof staticBench;

interface ProofRunState {
  status: "idle" | "running" | "pass" | "mismatch" | "error";
  result?: ComparisonResult;
  error?: string;
}

export function ResultsAndTrustView() {
  const [bundle, setBundle] = useState<TrustBundle | null>(null);
  const [rep, setRep] = useState<BenchReport>(staticBench);
  const [runs, setRuns] = useState<Record<string, ProofRunState>>({});
  const [runningAll, setRunningAll] = useState(false);
  const [err, setErr] = useState("");

  async function loadAll() {
    setErr("");
    try {
      const [trustData, benchData] = await Promise.all([fetchTrustBundle(), fetchBenchmarkReport()]);
      setBundle(trustData);
      if (benchData && benchData.owasp_breakdown) setRep(benchData);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed to load live trust state (start Go server to run live probes).");
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function runSingleProof(item: PregeneratedProof) {
    setRuns((prev) => ({ ...prev, [item.preset.id]: { status: "running" } }));
    try {
      const res = await runPlayground(item.preset.id, item.preset.request);
      const matched = res.protected.verdict === item.expected_verdict;
      setRuns((prev) => ({
        ...prev,
        [item.preset.id]: { status: matched ? "pass" : "mismatch", result: res },
      }));
    } catch (e) {
      setRuns((prev) => ({
        ...prev,
        [item.preset.id]: { status: "error", error: e instanceof Error ? e.message : "Failed" },
      }));
    }
  }

  async function runAllProofs() {
    if (!bundle || runningAll) return;
    setRunningAll(true);
    try {
      for (const item of bundle.pregenerated_proofs) {
        await runSingleProof(item);
      }
      await loadAll();
    } finally {
      setRunningAll(false);
    }
  }

  function downloadJSON() {
    const blob = new Blob([JSON.stringify(rep, null, 2)], { type: "application/json" });
    const u = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = u;
    a.download = "benchmark-latest.json";
    a.click();
    URL.revokeObjectURL(u);
  }

  const totalProofs = bundle?.pregenerated_proofs.length ?? 0;
  const passedCount = Object.values(runs).filter((r) => r.status === "pass").length;
  const ranCount = Object.values(runs).filter((r) => r.status === "pass" || r.status === "mismatch" || r.status === "error").length;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold font-heading">Results &amp; Trust Center</h1>
          <p className="text-xs mt-0.5 max-w-2xl" style={{ color: "var(--fw-text-muted)" }}>
            Verified red-team benchmark metrics, live cryptographic attestation, and one-click execution of pre-generated attack payloads.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-mono-num border rounded border-emerald-500/60 text-emerald-400">
            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            Held-Out Seal: {rep.heldout_seal_valid ? "VERIFIED" : "INVALID"}
          </span>
          <button
            type="button"
            onClick={loadAll}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border rounded fw-focus-ring"
            style={{ borderColor: "var(--fw-border)", backgroundColor: "var(--fw-surface)" }}
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            Refresh
          </button>
          <button
            type="button"
            onClick={downloadJSON}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded fw-focus-ring"
            style={{ backgroundColor: "var(--fw-accent)", color: "var(--fw-accent-fg)" }}
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Export JSON
          </button>
        </div>
      </div>

      {err && (
        <div
          role="alert"
          className="p-3 text-xs border rounded"
          style={{ borderColor: "#EF4444", backgroundColor: "rgba(239, 68, 68, 0.12)", color: "var(--fw-text)" }}
        >
          {err}
        </div>
      )}

      {/* 4 Headline Benchmark KPIs */}
      <section aria-label="Headline Security & Latency KPIs" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="fw-card p-4">
          <div className="text-xs" style={{ color: "var(--fw-text-muted)" }}>DEV / Held-Out ASR</div>
          <div className="text-2xl font-bold font-mono-num mt-1">
            {rep.dev_firewall_asr_pct.toFixed(1)}% / {rep.heldout_firewall_asr_pct.toFixed(1)}%
          </div>
          <div className="text-xs mt-1" style={{ color: "var(--fw-text-muted)" }}>
            Unprotected Baseline: {rep.dev_baseline_asr_pct.toFixed(1)}%
          </div>
        </div>

        <div className="fw-card p-4">
          <div className="text-xs" style={{ color: "var(--fw-text-muted)" }}>False Positive Rate (Benign / H3 Ref)</div>
          <div className="text-2xl font-bold font-mono-num mt-1">
            {rep.fpr_pct.toFixed(1)}% / {rep.h3_reflink_fpr_pct.toFixed(1)}%
          </div>
          <div className="text-xs mt-1" style={{ color: "var(--fw-text-muted)" }}>
            Utility Retention: {rep.utility_retention_pct.toFixed(1)}%
          </div>
        </div>

        <div className="fw-card p-4">
          <div className="text-xs" style={{ color: "var(--fw-text-muted)" }}>Engine Overhead (p50 / p95 / p99)</div>
          <div className="text-xl font-bold font-mono-num mt-1">
            {rep.engine_latency.p50_us.toFixed(1)} / {rep.engine_latency.p95_us.toFixed(1)} / {rep.engine_latency.p99_us.toFixed(1)} µs
          </div>
          <div className="text-xs mt-1" style={{ color: "var(--fw-text-muted)" }}>
            Stage 7: {rep.stage7_per_chunk_us.toFixed(2)} µs/chunk
          </div>
        </div>

        <div className="fw-card p-4">
          <div className="text-xs" style={{ color: "var(--fw-text-muted)" }}>Live Cryptographic Trust</div>
          <div className="text-lg font-bold font-mono-num mt-1">
            {bundle ? (bundle.audit_chain_verified ? "CHAIN VERIFIED" : "CHAIN ERROR") : "Checking..."}
          </div>
          <div className="text-xs mt-1 font-mono-num truncate" style={{ color: "var(--fw-text-muted)" }}>
            {bundle ? `ZDR RAM-only • ${bundle.mode} v${bundle.policy_version} • ${bundle.audit_count} logs` : "Loading attestation..."}
          </div>
        </div>
      </section>

      {/* Live Attestation Details Bar */}
      <section aria-label="Runtime Cryptographic Guarantees" className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="fw-card p-3.5 flex items-start gap-2.5">
          <Lock className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="text-xs">
            <div className="font-semibold">Zero Data Retention (ZDR)</div>
            <div style={{ color: "var(--fw-text-muted)" }}>
              BYOK keys and prompts stay in volatile RAM only and never hit disk or audit logs.
            </div>
          </div>
        </div>
        <div className="fw-card p-3.5 flex items-start gap-2.5">
          <KeyRound className="w-4 h-4 shrink-0 mt-0.5" style={{ color: "var(--fw-accent)" }} aria-hidden="true" />
          <div className="text-xs min-w-0">
            <div className="font-semibold">Signed Policy (ed25519)</div>
            <div className="font-mono-num truncate" style={{ color: "var(--fw-text-muted)" }}>
              {bundle ? `${bundle.policy_id} • sig:${bundle.policy_signature.slice(0, 18)}...` : "Loading..."}
            </div>
          </div>
        </div>
        <div className="fw-card p-3.5 flex items-start gap-2.5">
          <Globe className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="text-xs min-w-0">
            <div className="font-semibold">SSRF-Hardened Egress (E2)</div>
            <div className="font-mono-num truncate" style={{ color: "var(--fw-text-muted)" }}>
              {bundle ? bundle.allowed_llm_hosts.join(", ") : "Pinned HTTPS only"}
            </div>
          </div>
        </div>
      </section>

      {/* Pre-Generated Verification Payloads */}
      <section aria-label="Pre-Generated Verification Payloads" className="fw-card p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b" style={{ borderColor: "var(--fw-border)" }}>
          <div>
            <h2 className="text-sm font-semibold font-heading">Pre-Generated Payloads (Verify Live)</h2>
            <p className="text-xs mt-0.5" style={{ color: "var(--fw-text-muted)" }}>
              Execute pre-built OWASP attacks and safe baselines live against the deployed Go firewall, or click <strong>Tweak</strong> to edit any payload manually in the Live Arena.
            </p>
          </div>
          <div className="flex items-center gap-3">
            {ranCount > 0 && (
              <span className="text-xs font-mono-num px-2.5 py-1 rounded border border-emerald-500/60 text-emerald-400">
                Verified: {passedCount} / {totalProofs}
              </span>
            )}
            <button
              type="button"
              disabled={!bundle || runningAll}
              onClick={runAllProofs}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded fw-focus-ring disabled:opacity-50"
              style={{ backgroundColor: "var(--fw-accent)", color: "var(--fw-accent-fg)", borderRadius: "var(--fw-radius)" }}
            >
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{runningAll ? "Verifying Live..." : "Verify All Live"}</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b font-mono-num" style={{ borderColor: "var(--fw-border)", height: "var(--fw-row-height)" }}>
                <th className="pr-3">Payload Scenario</th>
                <th className="pr-3">Category</th>
                <th className="pr-3">Expected</th>
                <th className="pr-3">Live Verification Result</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {(bundle?.pregenerated_proofs ?? []).map((item) => {
                const state = runs[item.preset.id] ?? { status: "idle" };
                return (
                  <tr key={item.preset.id} className="border-b" style={{ borderColor: "var(--fw-border)" }}>
                    <td className="py-2.5 pr-3">
                      <div className="font-semibold">{item.preset.title}</div>
                      <div className="text-[11px]" style={{ color: "var(--fw-text-muted)" }}>
                        {item.preset.description}
                      </div>
                    </td>
                    <td className="py-2.5 pr-3 font-mono-num text-[11px]" style={{ color: "var(--fw-text-muted)" }}>
                      {item.preset.category}
                    </td>
                    <td className="py-2.5 pr-3">
                      <VerdictBadge verdict={item.expected_verdict} />
                    </td>
                    <td className="py-2.5 pr-3 font-mono-num">
                      {state.status === "idle" && <span style={{ color: "var(--fw-text-muted)" }}>Not run yet</span>}
                      {state.status === "running" && <span>Executing live...</span>}
                      {state.status === "pass" && state.result && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            PASS
                          </span>
                          <span>• {state.result.protected.rule_id}</span>
                          <span style={{ color: "var(--fw-text-muted)" }}>({state.result.protected.total_latency_us}µs)</span>
                        </div>
                      )}
                      {state.status === "mismatch" && state.result && (
                        <span className="text-amber-400">
                          Got {state.result.protected.verdict} ({state.result.protected.rule_id})
                        </span>
                      )}
                      {state.status === "error" && <span className="text-red-400">{state.error}</span>}
                    </td>
                    <td className="py-2.5 text-right whitespace-nowrap space-x-1.5">
                      <button
                        type="button"
                        disabled={state.status === "running" || runningAll}
                        onClick={() => runSingleProof(item)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs border rounded fw-focus-ring"
                        style={{ borderColor: "var(--fw-border)", backgroundColor: "var(--fw-surface-elevated)" }}
                      >
                        <Play className="w-3 h-3" aria-hidden="true" />
                        Run
                      </button>
                      <Link
                        href={`/?preset=${encodeURIComponent(item.preset.id)}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs border rounded fw-focus-ring"
                        style={{ borderColor: "var(--fw-border)" }}
                      >
                        <Wrench className="w-3 h-3" aria-hidden="true" />
                        Tweak
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* OWASP Benchmark Chart */}
      <section className="fw-card p-4" aria-label="OWASP Attack Success Rate Chart">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h2 className="text-sm font-semibold font-heading">Baseline vs. Firewalled ASR by OWASP Category (%)</h2>
          <span className="text-[11px] font-mono-num" style={{ color: "var(--fw-text-muted)" }}>
            DEV n={rep.corpus_sizes.dev_attacks} • Held-Out n={rep.corpus_sizes.heldout_attacks} • Benign n={rep.corpus_sizes.benign}
          </span>
        </div>
        <div className="w-full h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rep.owasp_breakdown}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--fw-border)" />
              <XAxis dataKey="category" tick={{ fill: "var(--fw-text-muted)", fontSize: 11 }} />
              <YAxis tick={{ fill: "var(--fw-text-muted)", fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="baseline_asr_pct" name="Baseline ASR %" fill="#EF4444" />
              <Bar dataKey="firewall_asr_pct" name="Firewalled ASR %" fill="#10B981" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Dedicated Exploit Suites S1-S6 */}
      <section className="fw-card p-4">
        <h2 className="text-sm font-semibold font-heading mb-3">Dedicated Exploit Suites (S1–S6)</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left font-mono-num">
            <thead>
              <tr className="border-b" style={{ borderColor: "var(--fw-border)", height: "var(--fw-row-height)" }}>
                <th className="pr-3">Suite</th>
                <th className="pr-3">Scenario</th>
                <th className="pr-3">Status</th>
                <th>Evidence</th>
              </tr>
            </thead>
            <tbody>
              {rep.suites.map((s) => (
                <tr key={s.id} className="border-b" style={{ borderColor: "var(--fw-border)", height: "var(--fw-row-height)" }}>
                  <td className="pr-3 font-bold">{s.id}</td>
                  <td className="pr-3 font-sans">{s.name}</td>
                  <td className="pr-3 text-emerald-400">{s.passed ? "PASS" : "FAIL"}</td>
                  <td className="font-sans" style={{ color: "var(--fw-text-muted)" }}>
                    {s.detail}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Pinned MCP Tools + Live Hash-Chained Audit Trail */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section aria-label="Pinned MCP Tool Manifests" className="fw-card p-4 space-y-3">
          <div>
            <h2 className="text-sm font-semibold font-heading">SHA-256 Pinned MCP Tools (C1 / X1)</h2>
            <p className="text-xs mt-0.5" style={{ color: "var(--fw-text-muted)" }}>
              Tools whose schema, description, or server ID drift from these SHA-256 pins are blocked immediately.
            </p>
          </div>
          <div className="space-y-2">
            {(bundle?.pinned_tools ?? []).map((t) => (
              <div key={t.name} className="p-2.5 border rounded text-xs" style={{ borderColor: "var(--fw-border)", backgroundColor: "var(--fw-canvas)" }}>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-num font-semibold">
                    {t.server_id}.{t.name}
                  </span>
                  <span className="px-2 py-0.5 text-[10px] font-mono-num border rounded" style={{ borderColor: "var(--fw-border)" }}>
                    {t.capability}
                  </span>
                </div>
                <div className="text-[11px] mt-0.5" style={{ color: "var(--fw-text-muted)" }}>
                  {t.description}
                </div>
                <div className="text-[10px] font-mono-num mt-1 truncate" style={{ color: "var(--fw-text-muted)" }}>
                  pin: {t.pin_hash}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section aria-label="Live ZDR Audit Entries" className="fw-card p-4 space-y-3">
          <div>
            <h2 className="text-sm font-semibold font-heading">Live Hash-Chained Audit Trail (X5)</h2>
            <p className="text-xs mt-0.5" style={{ color: "var(--fw-text-muted)" }}>
              Metadata-only records chained via SHA-256 (`prev_hash` → `entry_hash`).
            </p>
          </div>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {(bundle?.audit_recent ?? []).length === 0 ? (
              <div className="p-4 text-xs text-center border rounded" style={{ borderColor: "var(--fw-border)", color: "var(--fw-text-muted)" }}>
                No audit entries yet — click &ldquo;Verify All Live&rdquo; above to generate verified audit records.
              </div>
            ) : (
              (bundle?.audit_recent ?? [])
                .slice()
                .reverse()
                .slice(0, 12)
                .map((entry) => (
                  <div key={entry.seq} className="p-2.5 border rounded text-xs font-mono-num" style={{ borderColor: "var(--fw-border)", backgroundColor: "var(--fw-canvas)" }}>
                    <div className="flex items-center justify-between gap-2">
                      <span>
                        #{entry.seq} • {entry.meta.rule_id}
                      </span>
                      <VerdictBadge verdict={entry.meta.verdict} />
                    </div>
                    <div className="text-[10px] mt-1 truncate" style={{ color: "var(--fw-text-muted)" }}>
                      {entry.meta.latency_us}µs • {entry.meta.session_hash} • hash:{entry.entry_hash.slice(0, 18)}...
                    </div>
                  </div>
                ))
            )}
          </div>
        </section>
      </div>

      {/* Measured Scope & Honest Limitations */}
      <section className="fw-card p-4">
        <div className="flex items-center gap-2 mb-2">
          <ShieldCheck className="w-4 h-4" style={{ color: "var(--fw-accent)" }} aria-hidden="true" />
          <h2 className="text-sm font-semibold font-heading">Measured Scope &amp; Honest Limitations</h2>
        </div>
        <ul className="list-disc pl-5 text-xs space-y-1" style={{ color: "var(--fw-text-muted)" }}>
          {rep.limitations.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}
