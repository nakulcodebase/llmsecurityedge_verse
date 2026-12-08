import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import type { CompareChatRequest, Preset } from "@/lib/api";
import {
  changePolicyModeServerless,
  evaluateRequest,
  getBenchmarkServerless,
  getPolicyServerless,
  getQuotaStatus,
  getStatusServerless,
  getTrustServerless,
  handleChatCompareServerless,
  pregeneratedPresets,
  runComparison,
} from "@/lib/serverless-firewall";

const CONFIGURED_UPSTREAM =
  process.env.FIREWALL_INTERNAL_URL || process.env.NEXT_PUBLIC_FIREWALL_URL || "";

function clientIP(req: NextRequest): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first;
  }
  return req.headers.get("x-real-ip")?.trim() || "vercel-client";
}

function verifyCSRF(req: NextRequest): boolean {
  if (req.method === "GET" || req.method === "HEAD") return true;
  const cookieVal = req.cookies.get("csrf_token")?.value || "";
  const headerVal = req.headers.get("x-csrf-token") || "";
  if (cookieVal.length < 8 || cookieVal.length !== headerVal.length) return false;
  return crypto.timingSafeEqual(Buffer.from(cookieVal), Buffer.from(headerVal));
}

function readCookieQuota(req: NextRequest): number {
  const raw = req.cookies.get("fw_free_used")?.value || "0";
  const n = Number.parseInt(raw, 10);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

async function handleServerless(req: NextRequest, targetPath: string): Promise<NextResponse> {
  if (targetPath === "api/v1/csrf" && req.method === "GET") {
    const tok = crypto.randomBytes(16).toString("hex");
    const res = NextResponse.json({ csrf_token: tok });
    res.cookies.set("csrf_token", tok, {
      path: "/",
      httpOnly: false,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
    });
    return res;
  }

  if (targetPath === "api/v1/status" && req.method === "GET") {
    return NextResponse.json(getStatusServerless());
  }
  if (targetPath === "api/v1/trust" && req.method === "GET") {
    return NextResponse.json(getTrustServerless());
  }
  if (targetPath === "api/v1/presets" && req.method === "GET") {
    return NextResponse.json({ presets: pregeneratedPresets() });
  }
  if (targetPath === "api/v1/policy" && req.method === "GET") {
    return NextResponse.json(getPolicyServerless());
  }
  if (targetPath === "api/v1/benchmark/latest" && req.method === "GET") {
    return NextResponse.json(getBenchmarkServerless());
  }
  if (targetPath === "api/v1/chat/quota" && req.method === "GET") {
    return NextResponse.json(getQuotaStatus(clientIP(req), readCookieQuota(req)));
  }

  if (!verifyCSRF(req)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  if (targetPath === "api/v1/playground/run" && req.method === "POST") {
    const body = (await req.json()) as { preset_id?: string; request: Preset["request"] };
    return NextResponse.json(runComparison(body.preset_id || "custom", body.request));
  }

  if (targetPath === "api/v1/hitl/approve" && req.method === "POST") {
    const body = (await req.json()) as { request: Preset["request"]; token: string };
    return NextResponse.json(evaluateRequest({ ...body.request, hitl_token: body.token }));
  }

  if (targetPath === "api/v1/chat/compare" && req.method === "POST") {
    const body = (await req.json()) as CompareChatRequest;
    const out = await handleChatCompareServerless(body, clientIP(req), readCookieQuota(req));
    const res = NextResponse.json(out.body, { status: out.status });
    if (typeof out.freeUsedNext === "number") {
      res.cookies.set("fw_free_used", String(out.freeUsedNext), {
        path: "/",
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        maxAge: 60 * 60 * 24 * 30,
      });
    }
    return res;
  }

  if (targetPath === "api/v1/policy/mode" && req.method === "POST") {
    const body = (await req.json()) as { mode: "ENFORCE" | "SHADOW"; reason?: string };
    const out = changePolicyModeServerless(body.mode, body.reason || "");
    if (!out.ok) {
      return NextResponse.json({ error: out.error }, { status: out.status });
    }
    return NextResponse.json(out.data);
  }

  if (targetPath === "api/v1/policy/rollback" && req.method === "POST") {
    return NextResponse.json({ error: "Step-Up WebAuthn passkey required for rollback in production" }, { status: 403 });
  }

  return NextResponse.json({ error: "not found" }, { status: 404 });
}

async function proxy(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  const targetPath = path.join("/");
  if (!targetPath.startsWith("api/v1/")) {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }

  // On Vercel without an external Go backend URL, execute the built-in serverless firewall engine.
  if (!CONFIGURED_UPSTREAM && process.env.VERCEL === "1") {
    return handleServerless(req, targetPath);
  }

  const upstream = CONFIGURED_UPSTREAM || "http://127.0.0.1:8080";
  const url = `${upstream.replace(/\/$/, "")}/${targetPath}${req.nextUrl.search}`;
  const headers = new Headers();
  const contentType = req.headers.get("content-type");
  if (contentType) headers.set("content-type", contentType);
  const csrf = req.headers.get("x-csrf-token");
  if (csrf) headers.set("x-csrf-token", csrf);
  const cookie = req.headers.get("cookie");
  if (cookie) headers.set("cookie", cookie);
  const xff = req.headers.get("x-forwarded-for");
  if (xff) headers.set("x-forwarded-for", xff);

  const init: RequestInit = {
    method: req.method,
    headers,
    cache: "no-store",
  };
  if (req.method !== "GET" && req.method !== "HEAD") {
    init.body = await req.text();
  }

  try {
    const resp = await fetch(url, init);
    const text = await resp.text();
    const out = new NextResponse(text, {
      status: resp.status,
      headers: { "content-type": resp.headers.get("content-type") || "application/json" },
    });
    const setCookie = resp.headers.get("set-cookie");
    if (setCookie) {
      out.headers.set("set-cookie", setCookie);
    }
    return out;
  } catch {
    return NextResponse.json({ error: "firewall backend unreachable" }, { status: 502 });
  }
}

export const GET = proxy;
export const POST = proxy;
