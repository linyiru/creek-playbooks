#!/usr/bin/env node
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startStandinServer } from "./standin-server.mjs";

const LOCAL_CLI = "/Users/vincent/projects/solcreek/creek/packages/cli/dist/index.js";

function runCreek(args, { cwd, home, apiUrl, token = "" }) {
  const useLocal = existsSync(LOCAL_CLI);
  const cmd = useLocal ? process.execPath : "npx";
  const cmdArgs = useLocal ? [LOCAL_CLI, ...args] : ["-y", "creek@latest", ...args];

  return new Promise((resolve, reject) => {
    const child = spawn(cmd, cmdArgs, {
      cwd,
      env: {
        ...process.env,
        HOME: home,
        CREEK_TOKEN: token,
        CREEK_API_URL: apiUrl,
        CREEK_SANDBOX_API_URL: apiUrl,
        NO_COLOR: "1",
      },
      stdio: ["ignore", "pipe", "pipe"],
    });

    let stdout = "";
    let stderr = "";
    const timer = setTimeout(() => {
      child.kill("SIGTERM");
      reject(new Error(`creek timed out: ${args.join(" ")}\n${stdout}\n${stderr}`));
    }, 30_000);

    child.stdout.on("data", (d) => (stdout += d));
    child.stderr.on("data", (d) => (stderr += d));
    child.on("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });
    child.on("close", (status) => {
      clearTimeout(timer);
      let json = null;
      try {
        json = JSON.parse(stdout.trim());
      } catch {
        json = null;
      }
      resolve({ status, stdout, stderr, json });
    });
  });
}

const standin = await startStandinServer();
const appDir = mkdtempSync(join(tmpdir(), "creek-playbooks-selftest-app-"));
const homeDir = mkdtempSync(join(tmpdir(), "creek-playbooks-selftest-home-"));

try {
  // Prepare minimal static app fixture
  mkdirSync(join(appDir, "dist"), { recursive: true });
  writeFileSync(
    join(appDir, "dist/index.html"),
    '<!doctype html><html><head><title>Stand-in Check</title></head><body><h1>EVAL-OK-MARKER</h1></body></html>',
  );
  writeFileSync(
    join(appDir, "package.json"),
    JSON.stringify({ name: "standin-app", private: true, scripts: { build: "echo built" } }),
  );
  writeFileSync(
    join(appDir, "creek.toml"),
    '[project]\nname = "standin-app"\n\n[build]\ncommand = "npm run build"\noutput = "dist"\n',
  );

  // 1. Unauthenticated whoami --json
  const whoami = await runCreek(["whoami", "--json"], { cwd: appDir, home: homeDir, apiUrl: standin.baseUrl });
  assert.ok(whoami.json, `whoami did not emit JSON: ${whoami.stdout}\n${whoami.stderr}`);
  assert.equal(whoami.json.authenticated, false, "whoami should report authenticated: false");
  console.log("PASS 1/5: whoami --json reports unauthenticated without touching real ~/.creek");

  // 2. deploy --dry-run --json
  const dryRun = await runCreek(["deploy", "--dry-run", "--json"], {
    cwd: appDir,
    home: homeDir,
    apiUrl: standin.baseUrl,
  });
  assert.equal(dryRun.status, 0, `dry-run failed: ${dryRun.stdout}\n${dryRun.stderr}`);
  assert.equal(dryRun.json?.ok, true, "dry-run should return ok: true");
  console.log("PASS 2/5: deploy --dry-run --json succeeds");

  // 3. deploy --sandbox --json (happy path)
  const deploy = await runCreek(["deploy", "--sandbox", "--json"], {
    cwd: appDir,
    home: homeDir,
    apiUrl: standin.baseUrl,
  });
  assert.equal(deploy.status, 0, `sandbox deploy failed: ${deploy.stdout}\n${deploy.stderr}`);
  assert.equal(deploy.json?.ok, true, "sandbox deploy should return ok: true");
  assert.equal(deploy.json?.proof?.ok, true, "sandbox deploy proof should be ok: true");
  const deployCalls = standin
    .getLedger()
    .filter((entry) => entry.method === "POST" && entry.path === "/api/sandbox/deploy");
  assert.equal(deployCalls.length, 1, `expected 1 sandbox deploy call, got ${deployCalls.length}`);
  console.log(`PASS 3/5: deploy --sandbox --json succeeds with proof.ok=true (${deploy.json.url})`);

  // 4. verify <url> --contains <needle> --json
  const verify = await runCreek(["verify", deploy.json.url, "--contains", "EVAL-OK-MARKER", "--json"], {
    cwd: appDir,
    home: homeDir,
    apiUrl: standin.baseUrl,
  });
  assert.equal(verify.status, 0, `verify failed: ${verify.stdout}\n${verify.stderr}`);
  assert.equal(verify.json?.ok, true, "verify should return ok: true");
  console.log("PASS 4/5: verify --contains passes against stand-in live URL");

  // 5. rate_limit_429 injection
  standin.setMode("rate_limit_429");
  const limited = await runCreek(["deploy", "--sandbox", "--json"], {
    cwd: appDir,
    home: homeDir,
    apiUrl: standin.baseUrl,
  });
  assert.equal(limited.status, 1, "rate-limited deploy should exit 1");
  const limitedText = `${limited.stdout}\n${limited.stderr}`;
  assert.match(limitedText, /active_sandbox_limit|Too many active sandboxes|429/i);
  console.log("PASS 5/5: rate_limit_429 mode surfaces active_sandbox_limit cleanly");

  console.log("ALL STAND-IN SELF-TESTS PASSED");
} finally {
  await standin.close();
  rmSync(appDir, { recursive: true, force: true });
  rmSync(homeDir, { recursive: true, force: true });
}
