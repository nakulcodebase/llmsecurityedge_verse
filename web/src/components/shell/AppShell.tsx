"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  AlertOctagon,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Command,
  Palette,
  Shield,
  ShieldCheck,
  Sliders,
  X,
} from "lucide-react";

function GitHubIcon() {
  return (
    <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z" />
    </svg>
  );
}
import { fetchStatus, StatusPayload } from "@/lib/api";
import { ThemeSettings } from "@/lib/theme-utils";
import { AppearanceDrawer } from "@/components/appearance/AppearanceDrawer";
import { VerdictBadge } from "@/components/shell/VerdictBadge";

const DEFAULT_SETTINGS: ThemeSettings = {
  theme: "obsidian",
  customAccentHex: null,
  contrastFloor: 4.5,
  density: "comfortable",
  radius: "balanced",
  motion: "full",
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [settings, setSettings] = useState<ThemeSettings>(DEFAULT_SETTINGS);
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const [trustOpen, setTrustOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState("");
  const [status, setStatus] = useState<StatusPayload | null>(null);
  const cmdInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const saved = localStorage.getItem("fw_theme_settings");
    if (saved) {
      try {
        setSettings(JSON.parse(saved));
      } catch {
        // ignore invalid localStorage
      }
    }
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-theme", settings.theme);
    root.setAttribute("data-density", settings.density);
    root.setAttribute("data-radius", settings.radius);
    root.setAttribute("data-motion", settings.motion);
    if (settings.customAccentHex) {
      root.style.setProperty("--fw-accent", settings.customAccentHex);
    } else {
      root.style.removeProperty("--fw-accent");
    }
    localStorage.setItem("fw_theme_settings", JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    fetchStatus().then(setStatus);
    const id = setInterval(() => {
      fetchStatus().then(setStatus);
    }, 8000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
      } else if (e.key === "Escape") {
        setCmdOpen(false);
        setTrustOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (cmdOpen) {
      setTimeout(() => cmdInputRef.current?.focus(), 10);
    }
  }, [cmdOpen]);

  const navItems = [
    { href: "/", label: "Live Arena & Chat", icon: Shield },
    { href: "/trust", label: "Results & Trust", icon: ShieldCheck },
    { href: "/policy", label: "Policy & Controls", icon: Sliders },
  ];

  const commands = [
    { label: "Go to Live Arena & Chat", run: () => router.push("/") },
    { label: "Go to Results & Trust", run: () => router.push("/trust") },
    { label: "Go to Policy & Controls", run: () => router.push("/policy") },
    { label: "Open Appearance Studio", run: () => setAppearanceOpen(true) },
    { label: "Switch Theme: Obsidian Zero-Trust", run: () => setSettings({ ...settings, theme: "obsidian", customAccentHex: null }) },
    { label: "Switch Theme: Tactical Amber", run: () => setSettings({ ...settings, theme: "tactical", customAccentHex: null }) },
    { label: "Switch Theme: Clinical Daylight", run: () => setSettings({ ...settings, theme: "clinical", customAccentHex: null }) },
    { label: "Switch Theme: WCAG AAA High-Contrast", run: () => setSettings({ ...settings, theme: "wcag-aaa", customAccentHex: null }) },
  ].filter((c) => c.label.toLowerCase().includes(cmdQuery.toLowerCase()));

  const mode = status?.mode ?? "ENFORCE";
  const degradedAlerts = status?.degraded_alerts ?? [];

  return (
    <div className="min-h-screen flex" style={{ backgroundColor: "var(--fw-canvas)", color: "var(--fw-text)" }}>
      {/* Collapsible Left Nav Rail (240px / 60px) */}
      <aside
        aria-label="Primary Navigation"
        className="shrink-0 border-r flex flex-col justify-between transition-all"
        style={{
          width: collapsed ? "60px" : "240px",
          backgroundColor: "var(--fw-surface)",
          borderColor: "var(--fw-border)",
          transitionDuration: "var(--fw-anim-duration)",
        }}
      >
        <div>
          <div className="h-12 flex items-center justify-between px-3 border-b" style={{ borderColor: "var(--fw-border)" }}>
            {!collapsed && <span className="font-heading font-bold text-sm tracking-tight">llmsecurityedge</span>}
            <button
              onClick={() => setCollapsed(!collapsed)}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="p-1.5 rounded border fw-focus-ring"
              style={{ borderColor: "var(--fw-border)" }}
            >
              {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          </div>
          <nav className="p-2 space-y-1">
            {navItems.map((it) => {
              const Icon = it.icon;
              const active = pathname === it.href || (it.href === "/trust" && pathname === "/benchmark");
              return (
                <Link
                  key={it.href}
                  href={it.href}
                  className="flex items-center gap-3 px-2.5 py-2 text-sm rounded fw-focus-ring"
                  style={{
                    backgroundColor: active ? "var(--fw-surface-elevated)" : "transparent",
                    borderLeft: active ? "3px solid var(--fw-accent)" : "3px solid transparent",
                  }}
                >
                  <Icon className="w-4 h-4 shrink-0" style={{ color: active ? "var(--fw-accent)" : "var(--fw-text-muted)" }} aria-hidden="true" />
                  {!collapsed && <span>{it.label}</span>}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="p-2 border-t" style={{ borderColor: "var(--fw-border)" }}>
          <button
            onClick={() => setAppearanceOpen(true)}
            className="w-full flex items-center gap-3 px-2.5 py-2 text-sm rounded fw-focus-ring"
            aria-label="Open Appearance Studio"
          >
            <Palette className="w-4 h-4 shrink-0" style={{ color: "var(--fw-accent)" }} aria-hidden="true" />
            {!collapsed && <span>Appearance</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Sticky Frosted Glass Top Header */}
        <header
          className="sticky top-0 z-30 h-14 px-4 sm:px-5 border-b flex items-center justify-between gap-3 fw-glass-header"
          style={{ borderColor: "var(--fw-border)" }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Link
              href="/"
              className="hidden sm:inline-flex items-center gap-1.5 text-xs font-heading font-bold tracking-tight fw-focus-ring rounded px-1.5 py-1"
            >
              <Shield className="w-4 h-4 shrink-0" style={{ color: "var(--fw-accent)" }} aria-hidden="true" />
              <span>llmsecurityedge</span>
            </Link>
            <button
              onClick={() => setCmdOpen(true)}
              className="inline-flex items-center gap-2 px-3 py-1 text-xs border rounded fw-focus-ring"
              style={{ borderColor: "var(--fw-border)", color: "var(--fw-text-muted)", backgroundColor: "color-mix(in srgb, var(--fw-surface-elevated) 75%, transparent)" }}
            >
              <Command className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Command Palette</span>
              <kbd className="font-mono-num px-1 rounded border" style={{ borderColor: "var(--fw-border)" }}>
                ⌘K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <VerdictBadge verdict={mode === "SHADOW" ? "SHADOW" : "ALLOW"} />
            <span className="text-xs font-mono-num hidden md:inline" style={{ color: "var(--fw-text-muted)" }}>
              Mode: {mode}
            </span>
            <button
              onClick={() => setTrustOpen(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono-num rounded border fw-focus-ring"
              style={{ borderColor: "var(--fw-border)", backgroundColor: "color-mix(in srgb, var(--fw-surface-elevated) 70%, transparent)" }}
            >
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
              <span className="hidden sm:inline">
                ZDR: {status?.zdr_active ? "Active" : "Checking"} • Chain {status?.audit_chain_verified ? "Verified" : "Pending"}
              </span>
              <span className="sm:hidden">Audit</span>
            </button>
            <a
              href="https://github.com/nakulcodebase/llmsecurityedge_verse"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="View repository on GitHub (opens in new tab)"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded border fw-focus-ring transition-colors hover:opacity-90"
              style={{
                borderColor: "var(--fw-border)",
                backgroundColor: "color-mix(in srgb, var(--fw-surface-elevated) 80%, transparent)",
                color: "var(--fw-text)",
              }}
            >
              <GitHubIcon />
              <span className="hidden sm:inline">GitHub</span>
              <ArrowUpRight className="w-3 h-3 opacity-75" aria-hidden="true" />
            </a>
          </div>
        </header>

        {/* Permanent STUB Step-Up Warning Banner (Amendment 3) */}
        {status?.stub_stepup_active && (
          <div
            role="alert"
            className="px-4 py-2 text-xs font-medium flex items-center gap-2 border-b bg-amber-950/70 text-amber-200 border-amber-600"
          >
            <AlertOctagon className="w-4 h-4 shrink-0 text-amber-400" aria-hidden="true" />
            <span>
              <strong>DEV STUB STEP-UP ENABLED:</strong> WebAuthn STUB fallback is active (<code>FIREWALL_ALLOW_STUB_STEPUP=true</code>).
              Disable before production deployment.
            </span>
          </div>
        )}

        {/* Persistent H6 Degraded-Mode Warning Banner */}
        {degradedAlerts.length > 0 && (
          <div
            role="alert"
            className="px-4 py-2 text-xs font-medium flex items-center gap-2 border-b bg-red-950/70 text-red-200 border-red-600"
          >
            <AlertOctagon className="w-4 h-4 shrink-0 text-red-400" aria-hidden="true" />
            <span>
              <strong>DEGRADED MODE ALERT (H6):</strong> Non-security availability guard tripped ({degradedAlerts[0].control_id}:{" "}
              {degradedAlerts[0].reason}). Security controls remain strictly FAIL-CLOSED.
            </span>
          </div>
        )}

        <main className="flex-1 p-5 max-w-[1440px] w-full mx-auto">{children}</main>

        {/* Site Footer */}
        <footer
          className="mt-auto border-t px-5 py-4"
          style={{ borderColor: "var(--fw-border)", backgroundColor: "var(--fw-surface)" }}
        >
          <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-4 text-xs" style={{ color: "var(--fw-text-muted)" }}>
            <div className="flex flex-wrap items-center gap-2">
              <Shield className="w-3.5 h-3.5" style={{ color: "var(--fw-accent)" }} aria-hidden="true" />
              <span className="font-heading font-semibold" style={{ color: "var(--fw-text)" }}>
                llmsecurityedge_verse
              </span>
              <span>•</span>
              <span>Zero-Trust LLM Security Firewall &amp; MCP Gateway</span>
              <span>•</span>
              <span className="font-mono-num">ZDR RAM-Only</span>
            </div>

            <nav aria-label="Footer Navigation" className="flex flex-wrap items-center gap-4">
              <Link href="/" className="hover:underline fw-focus-ring rounded px-0.5">
                Live Arena
              </Link>
              <Link href="/trust" className="hover:underline fw-focus-ring rounded px-0.5">
                Results &amp; Trust
              </Link>
              <Link href="/policy" className="hover:underline fw-focus-ring rounded px-0.5">
                Policy
              </Link>
              <a
                href="https://github.com/nakulcodebase/llmsecurityedge_verse"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:underline fw-focus-ring rounded px-0.5"
                style={{ color: "var(--fw-text)" }}
              >
                <GitHubIcon />
                <span>Repository</span>
              </a>
              <a
                href="https://github.com/nakulcodebase"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:underline fw-focus-ring rounded px-0.5"
              >
                <span>@nakulcodebase</span>
                <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
              </a>
            </nav>
          </div>
        </footer>
      </div>

      {/* Appearance Studio Drawer */}
      <AppearanceDrawer open={appearanceOpen} onClose={() => setAppearanceOpen(false)} settings={settings} onChange={setSettings} />

      {/* Live Trust / ZDR Audit Drawer (500px) */}
      {trustOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60" role="dialog" aria-modal="true" aria-labelledby="trust-drawer-title">
          <div
            className="w-full max-w-[500px] h-full overflow-y-auto p-6 border-l"
            style={{ backgroundColor: "var(--fw-surface)", borderColor: "var(--fw-border)" }}
          >
            <div className="flex items-center justify-between pb-3 border-b" style={{ borderColor: "var(--fw-border)" }}>
              <h2 id="trust-drawer-title" className="text-lg font-semibold font-heading">
                ZDR & Hash-Chained Audit Trail (X5)
              </h2>
              <button
                onClick={() => setTrustOpen(false)}
                aria-label="Close audit drawer"
                className="p-2 rounded border fw-focus-ring"
                style={{ borderColor: "var(--fw-border)" }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs mt-3" style={{ color: "var(--fw-text-muted)" }}>
              Zero Data Retention active: volatile RAM metadata only (SHA-256 session hashes, verdicts, latencies). Raw prompts and tool payloads are never logged.
            </p>
            <div className="mt-4 space-y-2">
              {(status?.audit_recent ?? []).slice(-12).reverse().map((rec) => (
                <div
                  key={rec.seq}
                  className="p-2.5 text-xs border font-mono-num"
                  style={{ borderColor: "var(--fw-border)", borderRadius: "var(--fw-radius)" }}
                >
                  <div className="flex items-center justify-between">
                    <span>#{rec.seq} • {rec.meta.rule_id}</span>
                    <VerdictBadge verdict={rec.meta.verdict} />
                  </div>
                  <div className="mt-1 truncate" style={{ color: "var(--fw-text-muted)" }}>
                    {rec.meta.session_hash} • {rec.meta.latency_us}µs • hash:{rec.entry_hash.slice(0, 12)}
                  </div>
                </div>
              ))}
              {(!status || status.audit_recent.length === 0) && (
                <div className="text-xs" style={{ color: "var(--fw-text-muted)" }}>
                  No audit events recorded yet. Run a Playground preset to generate hash-chained entries.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Cmd+K Command Palette */}
      {cmdOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-24 bg-black/60" role="dialog" aria-modal="true" aria-label="Command Palette">
          <div
            className="w-full max-w-lg border shadow-2xl p-3"
            style={{ backgroundColor: "var(--fw-surface)", borderColor: "var(--fw-border)", borderRadius: "var(--fw-radius)" }}
          >
            <div className="flex items-center gap-2 pb-2 border-b" style={{ borderColor: "var(--fw-border)" }}>
              <Command className="w-4 h-4" aria-hidden="true" />
              <input
                ref={cmdInputRef}
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
                placeholder="Type a command or theme..."
                aria-label="Command filter"
                className="flex-1 bg-transparent text-sm outline-none"
              />
              <button
                onClick={() => setCmdOpen(false)}
                aria-label="Close Command Palette"
                className="text-xs px-2 py-0.5 border rounded fw-focus-ring"
                style={{ borderColor: "var(--fw-border)" }}
              >
                Esc
              </button>
            </div>
            <ul className="mt-2 max-h-64 overflow-y-auto space-y-1">
              {commands.map((c) => (
                <li key={c.label}>
                  <button
                    onClick={() => {
                      c.run();
                      setCmdOpen(false);
                      setCmdQuery("");
                    }}
                    className="w-full text-left px-3 py-2 text-sm rounded fw-focus-ring hover:opacity-90"
                    style={{ backgroundColor: "var(--fw-surface-elevated)" }}
                  >
                    {c.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
