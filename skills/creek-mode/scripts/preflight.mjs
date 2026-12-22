#!/usr/bin/env node
// Read-only Creek Cloud preflight. Never execute a breadcrumb or a deploy.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, realpathSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

function query(args) {
  const result = spawnSync("npx", ["-y", "creek@latest", ...args, "--json"], {
    encoding: "utf8", timeout: 60_000, stdio: ["ignore", "pipe", "inherit"],
  });
  if (result.error) throw result.error;
  try {
    return { status: result.status, data: JSON.parse(result.stdout) };
  } catch {
    throw new Error("Missing or malformed Creek JSON");
  }
}

// Agent files, notes and env variants that creek uploads when the output is the project folder.
const PRIVATE = /^(\.agents|\.claude|\.creek|\.cursor|\.env.*|AGENTS\.md|CLAUDE\.md|CREEK-NOTES\.md|skills-lock\.json)$/;
const NEVER_UPLOADED = new Set([".env", ".env.local", ".env.production"]);

export function exposedFiles(dir) {
  if (!existsSync(dir)) return [];
  const ignoreFile = join(dir, ".assetsignore");
  const rules = existsSync(ignoreFile)
    ? readFileSync(ignoreFile, "utf8").split(/\r?\n/).map(l => l.trim().replace(/^\/|\/$/g, "")) : [];
  const entries = readdirSync(dir, { withFileTypes: true });
  const ignored = (name, path = name) => NEVER_UPLOADED.has(name) || rules.includes(name) ||
    rules.includes(path) || (name.startsWith(".env") && rules.includes(".env*"));
  const exposed = entries.map(e => e.name).filter(name => PRIVATE.test(name) && !ignored(name));

  // scripts/ may also contain public JS, including modules loaded by other
  // scripts. Flag specific tooling paths, never the entire directory.
  if (!rules.includes("scripts") && entries.some(e => e.name === "scripts" && e.isDirectory())) {
    const tool = /^(?:check-live|verify|deploy|build|test)\.[cm]?[jt]s$|\.(?:sh|ps1|py)$/i;
    for (const file of readdirSync(join(dir, "scripts"), { withFileTypes: true })) {
      const path = "scripts/" + file.name;
      if (file.isFile() && (tool.test(file.name) || PRIVATE.test(file.name)) &&
          !ignored(file.name, path)) exposed.push(path);
    }
  }
  return exposed;
}

export function preflight([target, project, subdir, ...extra], run = query) {
  if (target !== "prod" || !project || extra.length || subdir?.startsWith("-")) {
    throw new Error("Usage: preflight.mjs prod <expected-project> [subdir]");
  }
  const { status, data: auth } = run(["whoami"]);
  const signedIn = status === 0 && auth?.ok === true && auth.authenticated === true && !auth.error;
  if (!signedIn) {
    if (status === 1 && auth?.ok === false && auth.authenticated === false &&
        auth.error === "not_authenticated" && auth.tokenSource == null) {
      throw new Error("Publishing requires creek login. Follow user-steps.md and recheck whoami.");
    }
    throw new Error("Check credentials, CREEK_TOKEN and the API, then rerun whoami");
  }

  const flags = ["--prod", ...(subdir ? ["--path", subdir] : [])];
  const { status: exit, data: plan } = run(["deploy", ...flags, "--dry-run"]);
  if (exit !== 0 || plan?.ok !== true || plan.error || plan.mode !== "dry-run" || plan.supported !== true ||
      plan.wouldDeploy !== true || !Array.isArray(plan.findings) ||
      plan.findings.some(f => !["info", "warn"].includes(f?.severity))) {
    throw new Error("Blocked deploy plan. Inspect dry-run findings before proceeding");
  }
  if (plan.authenticated !== signedIn || plan.target?.type !== "production" ||
      plan.target.implicitProduction !== false || plan.config?.projectName !== project ||
      !plan.cwd || realpathSync(plan.cwd) !== realpathSync(resolve(subdir ?? "."))) {
    throw new Error("Unexpected account state, target, project or directory");
  }
  const output = plan.config.buildOutput;
  if (typeof output !== "string" || !output) throw new Error("Missing build output in deploy plan");
  const exposed = exposedFiles(resolve(plan.cwd, output));
  if (exposed.length) {
    throw new Error("Private files would be published: " + exposed.join(", ") + ". List them in .assetsignore");
  }
  return { ok: true, flags, config: plan.config, bindings: plan.bindings, findings: plan.findings };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    console.log(JSON.stringify(preflight(process.argv.slice(2))));
  } catch (error) {
    console.error(JSON.stringify({ ok: false, message: error.message }));
    process.exitCode = 1;
  }
}
