"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, MessageSquare, ShieldCheck, Wrench } from "lucide-react";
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
      {/* Page Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold font-heading">Zero-Trust Live Arena</h1>
          <p className="text-xs mt-0.5 max-w-2xl" style={{ color: "var(--fw-text-muted)" }}>
            Bring your own API key (RAM-only) to chat live or probe MCP tools & RAG context manually — compare unprotected AI responses side-by-side against our 7-stage firewall.
          </p>
        </div>

        <Link
          href="/trust"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border rounded fw-focus-ring"
          style={{ borderColor: "var(--fw-border)", backgroundColor: "var(--fw-surface)" }}
        >
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
          <span>Results &amp; Trust Center</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      </div>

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
