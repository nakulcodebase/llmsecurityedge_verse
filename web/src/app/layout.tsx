import type { Metadata } from "next";
import { Oswald } from "next/font/google";
import "./globals.css";
import { AppShell } from "@/components/shell/AppShell";

const oswald = Oswald({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-oswald",
  display: "swap",
});

export const metadata: Metadata = {
  title: "llmsecurityedge_verse — Zero-Trust LLM Security Firewall",
  description: "Deterministic sub-millisecond runtime security firewall & MCP gateway",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={oswald.variable}
      data-theme="obsidian"
      data-density="comfortable"
      data-radius="balanced"
      data-motion="full"
    >
      <body className="antialiased">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
