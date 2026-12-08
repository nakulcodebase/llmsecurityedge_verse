"use client";

import { useEffect, useState } from "react";
import { ArrowRight, CheckCircle2, Lock, ShieldCheck } from "lucide-react";

const BOOT_CHECKS = [
  "Arming 7-Stage Deterministic Pipeline",
  "Pinning MCP Tool Schemas & SSRF Guard",
  "Activating Zero-Data-Retention (RAM-Only)",
];

export function ShieldSplash({ forceOpen, onDone }: { forceOpen?: boolean; onDone?: () => void }) {
  const [visible, setVisible] = useState(false);
  const [step, setStep] = useState(0);
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    if (forceOpen) {
      setClosing(false);
      setStep(0);
      setVisible(true);
      return;
    }
    try {
      if (!sessionStorage.getItem("fw_splash_seen")) {
        setVisible(true);
      }
    } catch {
      // ignore sessionStorage restrictions
    }
  }, [forceOpen]);

  useEffect(() => {
    if (!visible) return;
    const t1 = setTimeout(() => setStep(1), 380);
    const t2 = setTimeout(() => setStep(2), 780);
    const t3 = setTimeout(() => setStep(3), 1150);
    const t4 = setTimeout(() => dismiss(), 1650);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  function dismiss() {
    setClosing(true);
    try {
      sessionStorage.setItem("fw_splash_seen", "1");
    } catch {
      // ignore
    }
    setTimeout(() => {
      setVisible(false);
      setClosing(false);
      onDone?.();
    }, 240);
  }

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="LLM Security Shield Initialization"
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 transition-opacity duration-300 fw-splash-backdrop ${
        closing ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
    >
      <div
        className="w-full max-w-lg fw-card p-6 sm:p-8 text-center space-y-5 relative overflow-hidden"
        style={{
          borderColor: "var(--fw-accent)",
          boxShadow: "0 24px 64px -16px rgba(0, 0, 0, 0.7)",
        }}
      >
        {/* Top pill */}
        <div
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-mono-num border"
          style={{
            borderColor: "var(--fw-accent)",
            backgroundColor: "color-mix(in srgb, var(--fw-accent) 12%, transparent)",
            color: "var(--fw-accent)",
          }}
        >
          <Lock className="w-3 h-3" aria-hidden="true" />
          <span>ZERO-TRUST LLM SECURITY FIREWALL</span>
        </div>

        {/* Animated Shield Emblem */}
        <div className="relative mx-auto w-20 h-20 flex items-center justify-center">
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-full border-2 fw-shield-ring"
            style={{ borderColor: "var(--fw-accent)" }}
          />
          <span
            aria-hidden="true"
            className="absolute inset-2 rounded-full border opacity-50"
            style={{ borderColor: "var(--fw-accent)" }}
          />
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center border"
            style={{
              backgroundColor: "color-mix(in srgb, var(--fw-accent) 16%, var(--fw-surface-elevated))",
              borderColor: "var(--fw-accent)",
            }}
          >
            <ShieldCheck className="w-8 h-8" style={{ color: "var(--fw-accent)" }} aria-hidden="true" />
          </div>
        </div>

        {/* Brand Headline (Oswald) */}
        <div className="space-y-1.5">
          <h2 className="text-2xl sm:text-3xl font-bold font-heading uppercase tracking-wide">
            Shield That Protects Your AI
          </h2>
          <p className="text-xs sm:text-sm max-w-md mx-auto" style={{ color: "var(--fw-text-muted)" }}>
            Sub-millisecond runtime protection against prompt injection, hijacked MCP tools, SSRF, and secret exfiltration.
          </p>
        </div>

        {/* Boot Checks */}
        <div className="space-y-2 text-left max-w-sm mx-auto pt-1">
          {BOOT_CHECKS.map((label, idx) => {
            const done = step > idx;
            return (
              <div
                key={label}
                className="flex items-center justify-between gap-2 px-3 py-2 rounded border text-xs font-mono-num transition-all"
                style={{
                  borderColor: done ? "rgba(16, 185, 129, 0.5)" : "var(--fw-border)",
                  backgroundColor: "var(--fw-canvas)",
                  opacity: step >= idx ? 1 : 0.45,
                }}
              >
                <span>{label}</span>
                <CheckCircle2
                  className={`w-3.5 h-3.5 shrink-0 ${done ? "text-emerald-400" : "opacity-30"}`}
                  aria-hidden="true"
                />
              </div>
            );
          })}
        </div>

        {/* Enter / Skip CTA */}
        <div className="pt-1 flex items-center justify-center">
          <button
            type="button"
            onClick={dismiss}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded fw-focus-ring"
            style={{ backgroundColor: "var(--fw-accent)", color: "var(--fw-accent-fg)", borderRadius: "var(--fw-radius)" }}
          >
            <span>Enter Live Arena</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
