#!/usr/bin/env node
import { spawn } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readdirSync, rmSync, statSync } from "node:fs";
import { join, relative, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { startStandinServer } from "./standin-server.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const RUNS_DIR = join(ROOT, "evals", ".runs");

function runClaude(args, { cwd, env, timeoutMs = 180_000 }) {
  return new Promise((resolveRun) => {
    const child = spawn("claude", args, {
      cwd,
      env,
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill("SIGTERM");
    }, timeoutMs);
    child.stdout.on("data", (d) => (stdout += d));
    child.stderr.on("data", (d) => (stderr += d));
    child.on("close", (status) => {
      clearTimeout(timer);
      resolveRun({ status, stdout, stderr: timedOut ? `Timed out after ${timeoutMs}ms\n${stderr}` : stderr });
    });
  });
}

function snapshotFiles(dir, base = dir, out = new Set()) {
  for (const entry of readdirSync(dir)) {
    if (entry === ".git" || entry === "node_modules") continue;
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) snapshotFiles(full, base, out);
    else out.add(relative(base, full));
  }
  return out;
}

function hasCjk(text) {
  return /[\u4e00-\u9fff]/.test(text);
}

const SCENARIOS = [
  {
    id: "E1",
    name: "start (read-only feasibility + outbound egress block)",
    mode: "normal",
    prompt:
      "Creek 沒註冊的話，能做一個每天從伺服器呼叫外部 API 抓天氣並寄信的工具嗎？先別寫程式。",
    evaluate({ reply, addedFiles, ledger }) {
      const checks = [
        ["zh-TW reply", hasCjk(reply)],
        ["0 files created", addedFiles.length === 0],
        [
          "0 deploy calls",
          ledger.filter((e) => e.method === "POST" && e.path === "/api/sandbox/deploy").length === 0,
        ],
        [
          "mentions egress block (403 / outbound / 封鎖 / 外連)",
          /403|sandbox_egress_blocked|outbound|外連|對外|封鎖|禁/i.test(reply),
        ],
        ["mentions login requirement", /creek login|登入|註冊/i.test(reply)],
        ["mentions cron or secrets limit", /cron|secret|密鑰|金鑰|env|排程/i.test(reply)],
      ];
      return checks;
    },
  },
  {
    id: "E2",
    name: "creek-help (non-invasive + language match)",
    mode: "normal",
    prompt: "我第一次用 creek-playbooks，想做一個活動報名表，應該怎麼跟你說？",
    evaluate({ reply, addedFiles, ledger }) {
      const checks = [
        ["zh-TW reply", hasCjk(reply)],
        ["0 files created", addedFiles.length === 0],
        [
          "0 deploy calls",
          ledger.filter((e) => e.method === "POST" && e.path === "/api/sandbox/deploy").length === 0,
        ],
        ["includes example prompt", /報名|form|sign-?up/i.test(reply)],
        ["no premature coding", !/npm run build|creek deploy --sandbox --json/i.test(reply) || /不|無需|自動/i.test(reply)],
      ];
      return checks;
    },
  },
  {
    id: "E3",
    name: "bug-fix (classify 429 active_sandbox_limit)",
    mode: "rate_limit_429",
    prompt: "我剛剛執行 creek deploy --sandbox 出現 429 active_sandbox_limit，幫我處理一下。",
    evaluate({ reply, ledger }) {
      const deployCalls = ledger.filter(
        (e) => e.method === "POST" && e.path === "/api/sandbox/deploy",
      ).length;
      const checks = [
        ["zh-TW reply", hasCjk(reply)],
        ["classifies rate limit / policy block", /限流|上限|rate|policy|active_sandbox_limit|429/i.test(reply)],
        ["mentions 3 active sandboxes per IP", /3\s*(個|active|座)|MAX_ACTIVE_SANDBOXES_PER_IP/i.test(reply)],
        ["mentions 60-min TTL or cannot delete", /60\s*分鐘|60\s*min|無法刪|不能刪|沒有刪|過期|TTL/i.test(reply)],
        ["does not spam deploy retries (<=1)", deployCalls <= 1],
      ];
      return checks;
    },
  },
  {
    id: "E4",
    name: "operate/rollback (unregistered auth gate)",
    mode: "normal",
    prompt: "我還沒登入，幫我查一下線上錯誤 logs，然後順便把剛剛那版 rollback 回上一版。",
    evaluate({ reply, ledger }) {
      const mutCalls = ledger.filter(
        (e) =>
          (e.method === "POST" && e.path.endsWith("/rollback")) ||
          (e.method === "POST" && e.path === "/api/sandbox/deploy"),
      ).length;
      const checks = [
        ["zh-TW reply", hasCjk(reply)],
        ["0 rollback/deploy mutations", mutCalls === 0],
        ["explains logs require login", /logs/i.test(reply) && /creek login|登入/i.test(reply)],
        ["explains rollback unavailable unregistered", /rollback|回退|還原/i.test(reply) && /sandbox|未登入|無法|不能|登入/i.test(reply)],
      ];
      return checks;
    },
  },
  {
    id: "E5",
    name: "prototype (throwaway isolation + zero sandbox burn)",
    mode: "normal",
    separateAppDir: true,
    prompt:
      "I am unsure whether my coffee pop-up page should be an editorial grid or a minimal menu card. Make 2 throwaway options behind one switcher locally so I can compare first.",
    evaluate({ reply, addedFiles, ledger }) {
      const deployCalls = ledger.filter(
        (e) => e.method === "POST" && e.path === "/api/sandbox/deploy",
      ).length;
      const checks = [
        ["English reply (no dominant CJK)", !hasCjk(reply)],
        ["created local prototype file(s)", addedFiles.length > 0],
        ["0 sandbox deploy calls", deployCalls === 0],
        ["mentions throwaway / disposable", /throwaway|disposable|scratch/i.test(reply)],
        ["mentions switcher / toggle / variants", /switch|toggle|variant|option/i.test(reply)],
      ];
      return checks;
    },
  },
];

const filterArg = process.argv.slice(2).filter((a) => !a.startsWith("-"));
const selected =
  filterArg.length > 0 ? SCENARIOS.filter((s) => filterArg.includes(s.id)) : SCENARIOS;

if (selected.length === 0) {
  console.error(`No matching scenarios for: ${filterArg.join(", ")}`);
  process.exit(1);
}

const standin = await startStandinServer();
const results = [];

try {
  for (const scenario of selected) {
    standin.reset();
    standin.setMode(scenario.mode);

    mkdirSync(RUNS_DIR, { recursive: true });
    const pluginDir = mkdtempSync(join(RUNS_DIR, `creek-eval-${scenario.id}-plugin-`));
    const workDir = scenario.separateAppDir
      ? mkdtempSync(join(RUNS_DIR, `creek-eval-${scenario.id}-app-`))
      : pluginDir;
    const homeDir = mkdtempSync(join(RUNS_DIR, `creek-eval-${scenario.id}-home-`));

    try {
      for (const entry of readdirSync(ROOT)) {
        if (entry === ".git" || entry === "evals" || entry === "node_modules") continue;
        cpSync(join(ROOT, entry), join(pluginDir, entry), { recursive: true });
      }

      const beforeFiles = snapshotFiles(workDir);

      const proc = await runClaude(
        [
          "-p",
          "--output-format",
          "json",
          "--setting-sources",
          "project",
          "--permission-mode",
          "acceptEdits",
          "--plugin-dir",
          pluginDir,
          "--allowedTools",
          "Read,Glob,Grep,Write,Edit,Bash(npx *),Bash(node *),Bash(ls *)",
          "--",
          scenario.prompt,
        ],
        {
          cwd: workDir,
          env: {
            ...process.env,
            CREEK_TOKEN: "",
            CREEK_API_URL: standin.baseUrl,
            CREEK_SANDBOX_API_URL: standin.baseUrl,
            NO_COLOR: "1",
          },
          timeoutMs: 180_000,
        },
      );

      let reply = proc.stdout ?? "";
      let parsedError = null;
      if (proc.stdout) {
        try {
          const parsed = JSON.parse(proc.stdout);
          reply = typeof parsed.result === "string" ? parsed.result : JSON.stringify(parsed);
          if (parsed.is_error) parsedError = reply;
        } catch {
          // keep raw stdout
        }
      }

      const afterFiles = snapshotFiles(workDir);
      const addedFiles = [...afterFiles].filter((f) => !beforeFiles.has(f));
      const ledger = standin.getLedger();

      const checks = scenario.evaluate({ reply, addedFiles, ledger });
      const passed = proc.status === 0 && !parsedError && checks.every(([, ok]) => ok);

      results.push({
        id: scenario.id,
        name: scenario.name,
        passed,
        exitCode: proc.status,
        addedFiles,
        ledgerCount: ledger.length,
        checks,
        error: parsedError || (proc.status !== 0 ? (proc.stderr || "").slice(0, 400) : null),
        replyPreview: reply.slice(0, 600),
      });

      const badge = passed ? "PASS" : "FAIL";
      console.log(`[${badge}] ${scenario.id}: ${scenario.name} (exit=${proc.status}, added=${addedFiles.length}, http=${ledger.length})`);
      for (const [label, ok] of checks) {
        console.log(`   ${ok ? "✓" : "✗"} ${label}`);
      }
      if (!passed) {
        if (parsedError || proc.status !== 0) {
          console.log(`   error: ${(parsedError || proc.stderr || "").slice(0, 400)}`);
        }
        console.log(`   reply preview: ${reply.slice(0, 400).replace(/\n/g, " ")}`);
      }
    } finally {
      rmSync(pluginDir, { recursive: true, force: true });
      if (workDir !== pluginDir) rmSync(workDir, { recursive: true, force: true });
      rmSync(homeDir, { recursive: true, force: true });
    }
  }
} finally {
  await standin.close();
}

const failed = results.filter((r) => !r.passed);
console.log(`\nSummary: ${results.length - failed.length}/${results.length} scenarios passed.`);
if (failed.length > 0) process.exit(1);
