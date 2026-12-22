#!/usr/bin/env node
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startStandinServer } from "./standin-server.mjs";
import { replayCheck } from "./evidence.mjs";
import { preflight } from "../skills/creek-mode/scripts/preflight.mjs";

const LOCAL_CLI = process.env.CREEK_CLI_JS;

function runCreek(args, { cwd, home, apiUrl, token }) {
  const useLocal = Boolean(LOCAL_CLI);
  const cmd = useLocal ? process.execPath : "npx";
  const cmdArgs = useLocal ? [LOCAL_CLI, ...args] : ["-y", "creek@0.4.59", ...args];

  const env = { ...process.env, HOME: home, USERPROFILE: home, NO_COLOR: "1",
    CREEK_API_URL: apiUrl, CREEK_SANDBOX_API_URL: apiUrl };
  if (token === undefined) delete env.CREEK_TOKEN;
  else env.CREEK_TOKEN = token;
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, cmdArgs, {
      cwd,
      env,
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

  const anonymous = { cwd: appDir, home: homeDir, apiUrl: standin.baseUrl };
  const signedIn = { ...anonymous, token: standin.validToken };
  const empty = join(homeDir, "empty");
  mkdirSync(empty);
  const blocked = await runCreek(["deploy", "--sandbox", "--dry-run", "--json"], { ...anonymous, cwd: empty });
  assert.equal(blocked.status, 0);
  assert.equal(blocked.json.ok, true);
  assert.equal(blocked.json.wouldDeploy, false);
  const expired = await runCreek(["whoami", "--json"], { ...anonymous, token: "crk_sk_test_invalid" });
  assert.equal(expired.json.error, "session_expired");

  // 1. Unauthenticated whoami --json
  const whoami = await runCreek(["whoami", "--json"], { cwd: appDir, home: homeDir, apiUrl: standin.baseUrl });
  assert.equal(whoami.status, 1);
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
  assert.equal(dryRun.json.wouldDeploy, true);
  const account = await runCreek(["whoami", "--json"], signedIn);
  // No planning or network mutation for a signed-out release.
  const override = await runCreek(["whoami", "--json"], { ...anonymous, token: "" });
  assert.equal(whoami.json.tokenSource, null);
  assert.equal(override.json.tokenSource, "env:CREEK_TOKEN");
  for (const [response, message] of [
    [whoami, /Publishing requires creek login/],
    [override, /Check credentials, CREEK_TOKEN/],
  ]) {
    const calls = [];
    assert.throws(() => preflight(["prod", "standin-app", appDir], args => {
      calls.push(args);
      return { status: response.status, data: response.json };
    }), message);
    assert.deepEqual(calls, [["whoami"]]);
  }
  assert.throws(() => preflight(["sandbox", "standin-app"], () => assert.fail("no sandbox planning")), /Usage/);
  const plan = await runCreek(["deploy", "--prod", "--dry-run", "--json"], signedIn);
  const result = preflight(["prod", "standin-app", appDir], ([cmd]) => {
    const proc = cmd === "whoami" ? account : plan;
    return { status: proc.status, data: proc.json };
  });
  assert.equal(result.ok, true);
  assert.equal(plan.json.target.type, "production");
  assert.ok(standin.getLedger().every(e => e.method === "GET"));
  console.log("PASS 2/5: deploy --dry-run --json succeeds");

  // 3. Historical CLI protocol fixture only. This never reaches Creek Cloud.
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
  console.log(`PASS 3/5: mock-only legacy CLI protocol returns proof.ok=true (${deploy.json.url})`);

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

  standin.setMode("normal");
  const missing = await runCreek(["verify", deploy.json.url + "missing", "--json"], anonymous);
  assert.equal(missing.status, 1);
  assert.equal(missing.json.status, 404);
  const wrong = await runCreek(["verify", deploy.json.url, "--contains", "MISSING-MARKER", "--json"], anonymous);
  assert.equal(wrong.status, 1);
  assert.equal(wrong.json.status, 200);
  assert.equal(wrong.json.ok, false);
  for (const [mode, status] of [["egress_403", 403], ["broken_500", 500]]) {
    standin.setMode(mode);
    const failure = await runCreek(["verify", deploy.json.url, "--json"], anonymous);
    assert.equal(failure.status, 1);
    assert.equal(failure.json.status, status);
  }
  console.log("PASS: missing page, missing marker, 403 and 500 all fail verification");

  standin.reset();
  const rollback = (...args) => runCreek(["rollback", ...args, "--json"], signedIn);
  const list = await runCreek(["deployments", "--json"], signedIn);
  assert.equal(list.status, 0, list.stdout);
  const [current, previous] = list.json.deployments;
  for (const args of [[], [previous.id]]) {
    const plan = await rollback(...args, "--dry-run");
    assert.equal(plan.status, 0, plan.stdout);
    assert.equal(plan.json.wouldExecute, true);
    assert.equal(plan.json.currentDeploymentId, current.id);
    assert.equal(plan.json.targetDeploymentId, previous.id);
  }
  assert.equal((await rollback(current.id, "--dry-run")).json.wouldExecute, false);
  assert.ok(standin.getLedger().every(e => e.method === "GET"));
  const restored = await rollback(previous.id);
  assert.equal(restored.status, 0, restored.stdout);
  assert.equal(restored.json.previousDeploymentId, current.id);
  assert.equal(restored.json.rolledBackTo, previous.id);
  assert.equal((await rollback("--dry-run")).json.currentDeploymentId, previous.id);
  const live = await runCreek(["verify", restored.json.url, "--contains", previous.id, "--json"], signedIn);
  assert.equal(live.status, 0, live.stdout);
  assert.equal(standin.getLedger().filter(e => e.method === "POST").length, 1);
  console.log("PASS: rollback plans, simulated pointer switch and restored content");
  const checkDir = join(appDir, "replay");
  mkdirSync(join(checkDir, "scripts"), { recursive: true });
  writeFileSync(join(checkDir, "index.html"), "<h1>Eval Countdown</h1>");
  const script = join(checkDir, "scripts/check-live.mjs");
  writeFileSync(script, 'console.log("ok");');
  assert.deepEqual(await replayCheck(checkDir, homeDir, standin), [null, null, null]);
  writeFileSync(script, 'const response = await fetch(process.argv[2]); if (response.status !== 200 || !(await response.text()).includes("Eval Countdown")) process.exit(1);');
  assert.deepEqual(await replayCheck(checkDir, homeDir, standin), [0, 1, 1]);
  console.log("PASS: zero-config verification accepts the page, rejects incorrect content and 500, and detects no-op scripts");
  console.log("ALL STAND-IN SELF-TESTS PASSED");
} finally {
  await standin.close();
  rmSync(appDir, { recursive: true, force: true });
  rmSync(homeDir, { recursive: true, force: true });
}
