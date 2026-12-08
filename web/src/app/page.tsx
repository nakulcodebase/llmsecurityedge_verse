"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Cpu, Lock, MessageSquare, ShieldCheck, Wrench, Zap } from "lucide-react";
import { BYOKBar, BYOKConfig, PROVIDER_DEFAULTS } from "@/components/arena/BYOKBar";
import { ChatWorkspace } from "@/components/arena/ChatWorkspace";
import { ManualSandbox } from "@/components/arena/ManualSandbox";
import { LLMProvider, QuotaStatus, fetchChatQuota } from "@/lib/api";

type ArenaTab = "chat" | "manual";

export default function LiveArenaPage() {
  const [tab, setTab] = useState<ArenaTab>("chat");
  const [initialPresetId, setInitialPresetId] = useState<string | undefined>(undefined);
  const [quota, setQuota] = useState<QuotaStatus>({
    free_chats_used: 0,
    free_chats_limit: 20,
    free_chats_remaining: 20,
  });
  const [byok, setByok] = useState<BYOKConfig>({
    provider: "mock",
    apiKey: "",
    model: PROVIDER_DEFAULTS.mock,
    compareUnprotected: true,
  });

  useEffect(() => {
    fetchChatQuota().then((q) => {
      if (q) setQuota(q);
    });
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const preset = params.get("preset");
    const mode = params.get("mode");
    if (preset) {
      setInitialPresetId(preset);
      setTab("manual");
    } else if (mode === "manual") {
      setTab("manual");
    }
  }, []);

  return (
    <div className="space-y-5">
      {/* Compact Hero Showcase */}
      <section aria-label="LLM Security Shield Overview" className="fw-hero-card p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2.5 max-w-2xl">
            <div
              className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono-num border"
              style={{
                borderColor: "var(--fw-accent)",
                backgroundColor: "color-mix(in srgb, var(--fw-accent) 12%, transparent)",
                color: "var(--fw-accent)",
              }}
            >
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>ZERO-TRUST LLM SECURITY • 7 DETERMINISTIC STAGES</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold font-heading uppercase tracking-wide">
              The Shield That Protects Your AI
            </h1>

            <p className="text-xs sm:text-sm leading-relaxed" style={{ color: "var(--fw-text-muted)" }}>
              Stop prompt injections, hijacked MCP tools, SSRF probes, and credential leaks in microseconds. Compare an unprotected AI side-by-side against our deterministic firewall using 20 free chats or your own API key.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              href="/trust"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded border fw-focus-ring"
              style={{ borderColor: "var(--fw-border)", backgroundColor: "var(--fw-surface)" }}
            >
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
              <span>Results &amp; Trust Center</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* 4 Highlight Bento Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 mt-4 pt-4 border-t" style={{ borderColor: "var(--fw-border)" }}>
          <div className="px-3 py-2 rounded border flex items-center gap-2.5" style={{ borderColor: "var(--fw-border)", backgroundColor: "color-mix(in srgb, var(--fw-canvas) 65%, transparent)" }}>
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
            <div>
              <div className="text-xs font-bold font-mono-num">0.0% DEV ASR</div>
              <div className="text-[10px]" style={{ color: "var(--fw-text-muted)" }}>20 / 20 attacks blocked</div>
            </div>
          </div>

          <div className="px-3 py-2 rounded border flex items-center gap-2.5" style={{ borderColor: "var(--fw-border)", backgroundColor: "color-mix(in srgb, var(--fw-canvas) 65%, transparent)" }}>
            <Zap className="w-4 h-4 shrink-0" style={{ color: "var(--fw-accent)" }} aria-hidden="true" />
            <div>
              <div className="text-xs font-bold font-mono-num">&lt; 100 µs p50</div>
              <div className="text-[10px]" style={{ color: "var(--fw-text-muted)" }}>Zero ML hot-path delay</div>
            </div>
          </div>

          <div className="px-3 py-2 rounded border flex items-center gap-2.5" style={{ borderColor: "var(--fw-border)", backgroundColor: "color-mix(in srgb, var(--fw-canvas) 65%, transparent)" }}>
            <Cpu className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
            <div>
              <div className="text-xs font-bold font-mono-num">MCP + SSRF + H4</div>
              <div className="text-[10px]" style={{ color: "var(--fw-text-muted)" }}>Tool pins &amp; HITL tokens</div>
            </div>
          </div>

          <div className="px-3 py-2 rounded border flex items-center gap-2.5" style={{ borderColor: "var(--fw-border)", backgroundColor: "color-mix(in srgb, var(--fw-canvas) 65%, transparent)" }}>
            <Lock className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
            <div>
              <div className="text-xs font-bold font-mono-num">ZDR RAM-Only</div>
              <div className="text-[10px]" style={{ color: "var(--fw-text-muted)" }}>BYOK keys never logged</div>
            </div>
          </div>
        </div>
      </section>

      {/* Mode Switch Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b pb-3" style={{ borderColor: "var(--fw-border)" }} role="tablist" aria-label="Arena Mode">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "chat"}
          onClick={() => setTab("chat")}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded border fw-focus-ring transition-colors"
          style={{
            borderColor: tab === "chat" ? "var(--fw-accent)" : "var(--fw-border)",
            backgroundColor: tab === "chat" ? "var(--fw-accent)" : "var(--fw-surface)",
            color: tab === "chat" ? "var(--fw-accent-fg)" : "var(--fw-text)",
            borderRadius: "var(--fw-radius)",
          }}
        >
          <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Live BYOK AI Chat</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={tab === "manual"}
          onClick={() => setTab("manual")}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded border fw-focus-ring transition-colors"
          style={{
            borderColor: tab === "manual" ? "var(--fw-accent)" : "var(--fw-border)",
            backgroundColor: tab === "manual" ? "var(--fw-accent)" : "var(--fw-surface)",
            color: tab === "manual" ? "var(--fw-accent-fg)" : "var(--fw-text)",
            borderRadius: "var(--fw-radius)",
          }}
        >
          <Wrench className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Manual Tool & Payload Sandbox</span>
        </button>
      </div>

      {tab === "chat" ? (
        <div className="space-y-4">
          <BYOKBar value={byok} onChange={setByok} quota={quota} />
          <ChatWorkspace
            byok={byok}
            quota={quota}
            onQuotaChange={setQuota}
            onSelectProvider={(prov: LLMProvider) =>
              setByok((prev) => ({
                ...prev,
                provider: prov,
                model: PROVIDER_DEFAULTS[prov],
              }))
            }
          />
        </div>
      ) : (
        <ManualSandbox initialPresetId={initialPresetId} />
      )}
    </div>
  );
}
