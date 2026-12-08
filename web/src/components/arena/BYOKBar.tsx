"use client";

import { useState } from "react";
import { Eye, EyeOff, KeyRound, Lock, ShieldCheck, Sparkles, Trash2 } from "lucide-react";
import { DEFAULT_QUOTA, LLMProvider, QuotaStatus } from "@/lib/api";

export interface BYOKConfig {
  provider: LLMProvider;
  apiKey: string;
  model: string;
  compareUnprotected: boolean;
}

export const PROVIDER_DEFAULTS: Record<LLMProvider, string> = {
  mock: "deterministic-mock-v1",
  openai: "gpt-4o-mini",
  gemini: "gemini-2.5-flash",
  anthropic: "claude-3-5-haiku-latest",
};

const PROVIDERS: Array<{ id: LLMProvider; label: string; defaultModel: string; placeholder: string }> = [
  { id: "mock", label: "Mock LLM (20 Free Chats)", defaultModel: PROVIDER_DEFAULTS.mock, placeholder: "No key needed" },
  { id: "openai", label: "OpenAI", defaultModel: PROVIDER_DEFAULTS.openai, placeholder: "sk-..." },
  { id: "gemini", label: "Google Gemini", defaultModel: PROVIDER_DEFAULTS.gemini, placeholder: "AIza..." },
  { id: "anthropic", label: "Anthropic Claude", defaultModel: PROVIDER_DEFAULTS.anthropic, placeholder: "sk-ant-..." },
];

export function BYOKBar({
  value,
  onChange,
  quota,
}: {
  value: BYOKConfig;
  onChange: (next: BYOKConfig) => void;
  quota?: QuotaStatus;
}) {
  const [showKey, setShowKey] = useState(false);
  const currentMeta = PROVIDERS.find((p) => p.id === value.provider) ?? PROVIDERS[0];
  const safeQuota = quota && typeof quota.free_chats_remaining === "number" ? quota : DEFAULT_QUOTA;
  const exhausted = safeQuota.free_chats_remaining <= 0;

  return (
    <section
      aria-label="BYOK Model Provider Configuration"
      className="fw-card p-4 space-y-3"
      style={{ borderColor: value.provider !== "mock" && value.apiKey ? "var(--fw-accent)" : "var(--fw-border)" }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <KeyRound className="w-4 h-4" style={{ color: "var(--fw-accent)" }} aria-hidden="true" />
          <h2 className="text-sm font-semibold font-heading">Model & Bring-Your-Own-Key (BYOK)</h2>
          <span
            className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-mono-num rounded border"
            style={{ borderColor: "var(--fw-border)", color: "var(--fw-text-muted)" }}
          >
            <Lock className="w-3 h-3 text-emerald-500" aria-hidden="true" />
            RAM-only • Never persisted or logged
          </span>
          <span
            className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-mono-num rounded border"
            style={{
              borderColor: exhausted ? "#EF4444" : safeQuota.free_chats_remaining <= 5 ? "#F59E0B" : "var(--fw-border)",
              color: exhausted ? "#EF4444" : safeQuota.free_chats_remaining <= 5 ? "#F59E0B" : "var(--fw-text-muted)",
            }}
          >
            Free Mock: {safeQuota.free_chats_remaining} / {safeQuota.free_chats_limit} left
          </span>
        </div>

        <label className="inline-flex items-center gap-2 text-xs cursor-pointer select-none">
          <input
            type="checkbox"
            checked={value.compareUnprotected}
            onChange={(e) => onChange({ ...value, compareUnprotected: e.target.checked })}
            className="accent-sky-400 w-3.5 h-3.5"
          />
          <span>Compare Side-by-Side (Firewall OFF vs. ON)</span>
        </label>
      </div>

      {/* Provider Segmented Selector */}
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="LLM Provider">
        {PROVIDERS.map((p) => {
          const active = value.provider === p.id;
          return (
            <button
              key={p.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() =>
                onChange({
                  ...value,
                  provider: p.id,
                  model: p.defaultModel,
                  apiKey: p.id === "mock" ? "" : value.apiKey,
                })
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border rounded fw-focus-ring transition-colors"
              style={{
                borderColor: active ? "var(--fw-accent)" : "var(--fw-border)",
                backgroundColor: active ? "var(--fw-surface-elevated)" : "transparent",
                color: active ? "var(--fw-text)" : "var(--fw-text-muted)",
                borderRadius: "var(--fw-radius)",
              }}
            >
              {p.id === "mock" ? (
                <Sparkles className="w-3.5 h-3.5" style={{ color: active ? "var(--fw-accent)" : "var(--fw-text-muted)" }} aria-hidden="true" />
              ) : (
                <ShieldCheck className="w-3.5 h-3.5" style={{ color: active ? "var(--fw-accent)" : "var(--fw-text-muted)" }} aria-hidden="true" />
              )}
              <span>{p.label}</span>
            </button>
          );
        })}
      </div>

      {/* Key & Model Inputs */}
      {value.provider !== "mock" ? (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-1">
          <div className="md:col-span-7">
            <label htmlFor="byok-key-input" className="block text-[11px] font-medium mb-1" style={{ color: "var(--fw-text-muted)" }}>
              {currentMeta.label} API Key (used only for this session via pinned HTTPS)
            </label>
            <div className="flex items-center gap-1.5">
              <input
                id="byok-key-input"
                type={showKey ? "text" : "password"}
                autoComplete="off"
                spellCheck={false}
                value={value.apiKey}
                onChange={(e) => onChange({ ...value, apiKey: e.target.value })}
                placeholder={currentMeta.placeholder}
                className="flex-1 px-3 py-1.5 text-xs font-mono-num border rounded fw-focus-ring"
                style={{ backgroundColor: "var(--fw-canvas)", borderColor: "var(--fw-border)", color: "var(--fw-text)" }}
              />
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                aria-label={showKey ? "Hide API key" : "Show API key"}
                className="p-1.5 border rounded fw-focus-ring"
                style={{ borderColor: "var(--fw-border)", backgroundColor: "var(--fw-surface-elevated)" }}
              >
                {showKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
              {value.apiKey && (
                <button
                  type="button"
                  onClick={() => onChange({ ...value, apiKey: "" })}
                  aria-label="Clear API key"
                  className="p-1.5 border rounded fw-focus-ring text-red-400"
                  style={{ borderColor: "var(--fw-border)", backgroundColor: "var(--fw-surface-elevated)" }}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="md:col-span-5">
            <label htmlFor="byok-model-input" className="block text-[11px] font-medium mb-1" style={{ color: "var(--fw-text-muted)" }}>
              Model ID
            </label>
            <input
              id="byok-model-input"
              type="text"
              value={value.model}
              onChange={(e) => onChange({ ...value, model: e.target.value })}
              placeholder={currentMeta.defaultModel}
              className="w-full px-3 py-1.5 text-xs font-mono-num border rounded fw-focus-ring"
              style={{ backgroundColor: "var(--fw-canvas)", borderColor: "var(--fw-border)", color: "var(--fw-text)" }}
            />
          </div>
        </div>
      ) : (
        <p className="text-xs" style={{ color: "var(--fw-text-muted)" }}>
          {exhausted ? (
            <strong className="text-red-400">
              All {safeQuota.free_chats_limit} free mock chats used — select OpenAI, Google Gemini, or Anthropic above and enter your own API key to continue chatting.
            </strong>
          ) : (
            <>
              Running with the built-in <strong>Deterministic Mock LLM</strong> ({safeQuota.free_chats_remaining} of {safeQuota.free_chats_limit} free chats left) — or switch to OpenAI / Gemini / Anthropic above anytime to test unlimited with your own key.
            </>
          )}
        </p>
      )}
    </section>
  );
}
