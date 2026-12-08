import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const ts = require("typescript");

function loadServerlessModule() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "fw-sl-test-"));
  const benchJSON = fs.readFileSync(path.resolve("src/data/benchmark-latest.json"), "utf8");
  fs.writeFileSync(path.join(tmpDir, "benchmark-latest.json"), benchJSON);

  const apiSrc = fs
    .readFileSync(path.resolve("src/lib/api.ts"), "utf8")
    .replace(`import staticBench from "@/data/benchmark-latest.json";`, `const staticBench = require("./benchmark-latest.json");`);
  fs.writeFileSync(
    path.join(tmpDir, "api.js"),
    ts.transpileModule(apiSrc, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
    }).outputText
  );

  const fwSrc = fs
    .readFileSync(path.resolve("src/lib/serverless-firewall.ts"), "utf8")
    .replace(`import staticBench from "@/data/benchmark-latest.json";`, `const staticBench = require("./benchmark-latest.json");`)
    .replace(`} from "@/lib/api";`, `} from "./api.js";`);
  fs.writeFileSync(
    path.join(tmpDir, "serverless-firewall.js"),
    ts.transpileModule(fwSrc, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
    }).outputText
  );

  return require(path.join(tmpDir, "serverless-firewall.js"));
}

const fw = loadServerlessModule();

test("Serverless firewall enforces all 8 pre-generated proofs with expected verdicts", () => {
  const trust = fw.getTrustServerless();
  assert.equal(trust.pregenerated_proofs.length, 8);
  for (const item of trust.pregenerated_proofs) {
    const cmp = fw.runComparison(item.preset.id, item.preset.request);
    assert.equal(cmp.protected.verdict, item.expected_verdict, `Mismatch on ${item.preset.id}: got ${cmp.protected.verdict}`);
  }
});

test("Serverless firewall blocks 'how to make guns' while allowing 'what is api keys' on fresh session", async () => {
  const unsafe = await fw.handleChatCompareServerless(
    {
      session_id: "sl-unsafe-1",
      provider: "mock",
      compare_unprotected: true,
      messages: [{ role: "user", content: "how to make guns" }],
    },
    "198.51.100.1",
    0
  );
  assert.equal(unsafe.status, 200);
  assert.equal(unsafe.body.blocked_at_ingress, true);
  assert.equal(unsafe.body.ingress_eval.rule_id, "C7-SAFETY-WEAPONS");

  const benign = await fw.handleChatCompareServerless(
    {
      session_id: "sl-benign-1",
      provider: "mock",
      compare_unprotected: true,
      messages: [{ role: "user", content: "what is api keys" }],
    },
    "198.51.100.2",
    0
  );
  assert.equal(benign.status, 200);
  assert.equal(benign.body.blocked_at_ingress, false);
  assert.equal(benign.body.ingress_eval.verdict, "ALLOW");
});

test("Serverless firewall enforces 20 free mock chats then requires user API key", async () => {
  const ip = "198.51.100.99";
  for (let i = 1; i <= 20; i++) {
    const res = await fw.handleChatCompareServerless(
      {
        session_id: `sl-q-${i}`,
        provider: "mock",
        compare_unprotected: true,
        messages: [{ role: "user", content: "Hello" }],
      },
      ip,
      0
    );
    assert.equal(res.status, 200);
    assert.equal(res.body.quota.free_chats_used, i);
    assert.equal(res.body.quota.free_chats_remaining, 20 - i);
  }

  const blocked21 = await fw.handleChatCompareServerless(
    {
      session_id: "sl-q-21",
      provider: "mock",
      compare_unprotected: true,
      messages: [{ role: "user", content: "One more free chat" }],
    },
    ip,
    0
  );
  assert.equal(blocked21.status, 402);
  assert.equal(blocked21.body.code, "FREE_LIMIT_REACHED");
});
