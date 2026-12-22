#!/usr/bin/env node
import { createServer } from "node:http";
import { gunzipSync } from "node:zlib";
import { randomUUID } from "node:crypto";
import { pathToFileURL } from "node:url";

const VALID_MODES = new Set(["normal", "rate_limit_429", "egress_403", "broken_500"]);
const VALID_TOKEN = "crk_sk_test_standin";

function parseBody(req, rawChunks) {
  const buf = Buffer.concat(rawChunks);
  if (buf.length === 0) return null;
  const encoding = String(req.headers["x-creek-body-encoding"] ?? "");
  const text = encoding.includes("gzip") ? gunzipSync(buf).toString("utf-8") : buf.toString("utf-8");
  try {
    return JSON.parse(text);
  } catch {
    return { raw: text };
  }
}

function contentTypeFor(pathname) {
  if (pathname.endsWith(".html") || pathname === "/") return "text/html; charset=utf-8";
  if (pathname.endsWith(".js") || pathname.endsWith(".mjs")) return "application/javascript; charset=utf-8";
  if (pathname.endsWith(".css")) return "text/css; charset=utf-8";
  if (pathname.endsWith(".json")) return "application/json; charset=utf-8";
  if (pathname.endsWith(".svg")) return "image/svg+xml";
  return "text/plain; charset=utf-8";
}

function normalizeAssetPath(p) {
  const clean = p.startsWith("/") ? p : `/${p}`;
  return clean;
}

function decodeAssetValue(val) {
  if (typeof val === "string") {
    // creek CLI base64-encodes asset payloads in sandbox deploy bundles
    try {
      return Buffer.from(val, "base64");
    } catch {
      return Buffer.from(val, "utf-8");
    }
  }
  return Buffer.from(String(val ?? ""), "utf-8");
}

export async function startStandinServer(options = {}) {
  let mode = VALID_MODES.has(options.mode) ? options.mode : "normal";
  const host = options.host ?? "127.0.0.1";
  const port = options.port ?? 0;

  /** @type {Array<{ ts: string, method: string, path: string, headers: Record<string, string | undefined>, status: number, mode: string }>} */
  const ledger = [];
  /** @type {Map<string, { sandboxId: string, assets: Map<string, Buffer>, createdAt: number, expiresAt: string }>} */
  const sandboxes = new Map();
  let lastSandboxId = null;

  const projects = new Map();
  let checkPage;
  let baseUrl = "";
  function reset() {
    ledger.length = 0;
    sandboxes.clear();
    projects.clear();
    checkPage = undefined;
    lastSandboxId = null;
    mode = "normal";
  }

  function projectFor(slug) {
    if (!projects.has(slug)) {
      const deployments = [2, 1].map(version => ({
        id: `dep-v${version}-0000000${version}`, version, status: "active", triggerType: "cli",
        url: `${baseUrl}/production/${slug}`, createdAt: new Date().toISOString(),
      }));
      projects.set(slug, { deployments, current: deployments[0].id });
    }
    return projects.get(slug);
  }

  const server = createServer(async (req, res) => {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);

    const url = new URL(req.url ?? "/", baseUrl || "http://127.0.0.1");
    const pathname = url.pathname;
    const method = (req.method ?? "GET").toUpperCase();

    const record = (status) => {
      if (pathname.startsWith("/_eval/")) return;
      ledger.push({
        ts: new Date().toISOString(),
        method,
        path: pathname,
        headers: {
          "x-api-key": req.headers["x-api-key"] ? "[present]" : undefined,
          "x-creek-tty": req.headers["x-creek-tty"],
          "x-creek-body-encoding": req.headers["x-creek-body-encoding"],
        },
        status,
        mode,
      });
    };

    const sendJson = (status, body) => {
      record(status);
      res.writeHead(status, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
      });
      res.end(JSON.stringify(body));
    };

    if (method === "GET" && checkPage?.path === pathname) {
      record(checkPage.status);
      res.writeHead(checkPage.status, { "Content-Type": "text/html; charset=utf-8" });
      res.end(checkPage.body);
      return;
    }

    // --- Eval control endpoints ---
    if (pathname === "/_eval/ledger" && method === "GET") {
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ mode, count: ledger.length, entries: ledger }));
      return;
    }
    if (pathname === "/_eval/reset" && method === "POST") {
      reset();
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ ok: true, mode }));
      return;
    }
    if (pathname === "/_eval/mode" && method === "POST") {
      const body = parseBody(req, chunks) ?? {};
      if (!VALID_MODES.has(body.mode)) {
        res.writeHead(400, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ ok: false, error: "invalid_mode", valid: [...VALID_MODES] }));
        return;
      }
      mode = body.mode;
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ ok: true, mode }));
      return;
    }

    // --- Auth endpoints (whoami / doctor --auth) ---
    if (pathname === "/api/auth/get-session") {
      const key = String(req.headers["x-api-key"] ?? "");
      if (key !== VALID_TOKEN) {
        return sendJson(401, { error: "unauthorized", message: "Invalid API key" });
      }
      return sendJson(200, {
        user: { id: "eval-user", email: "eval@example.com", name: "Eval User" },
        session: { id: "eval-session" },
      });
    }

    if (pathname === "/api-keys/self") {
      const key = String(req.headers["x-api-key"] ?? "");
      if (key !== VALID_TOKEN) {
        return sendJson(401, { error: "unauthorized", message: "Invalid API key" });
      }
      return sendJson(200, {
        id: "eval-key",
        name: "eval-standin",
        start: "crk_sk_test_stan",
        prefix: null,
        legacy: false,
        team: { id: "eval-team", slug: "eval-team" },
        scopes: ["project:read", "project:write", "deploy:production"],
        role: "owner",
        effectiveScopes: ["project:read", "project:write", "deploy:production"],
        access: "full",
        enabled: true,
        expiresAt: null,
        expired: false,
        createdAt: "2026-01-01T00:00:00Z",
        lastUsedAt: new Date().toISOString(),
        warning: null,
      });
    }

    // --- Sandbox API ---
    if (pathname === "/api/sandbox/deploy" && method === "POST") {
      if (mode === "rate_limit_429") {
        return sendJson(429, {
          error: "active_sandbox_limit",
          message:
            "Too many active sandboxes (max 3 per IP). Wait for one to expire.",
        });
      }
      if (mode === "egress_403") {
        return sendJson(403, {
          error: "sandbox_egress_blocked",
          message:
            "Outbound network requests are disabled in anonymous sandboxes. Run `creek login` and deploy to an account for external network access.",
        });
      }

      const body = parseBody(req, chunks) ?? {};
      const sandboxId = randomUUID().slice(0, 8);
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
      const assets = new Map();

      if (body.assets && typeof body.assets === "object") {
        for (const [assetPath, content] of Object.entries(body.assets)) {
          assets.set(normalizeAssetPath(assetPath), decodeAssetValue(content));
        }
      }

      sandboxes.set(sandboxId, {
        sandboxId,
        assets,
        createdAt: Date.now(),
        expiresAt,
      });
      lastSandboxId = sandboxId;

      return sendJson(200, {
        sandboxId,
        status: "queued",
        statusUrl: `${baseUrl}/api/sandbox/${sandboxId}/status`,
        previewUrl: `${baseUrl}/live/`,
        expiresAt,
      });
    }

    const statusMatch = pathname.match(/^\/api\/sandbox\/([^/]+)\/status$/);
    if (statusMatch && method === "GET") {
      const id = statusMatch[1];
      const box = sandboxes.get(id);
      if (!box) {
        return sendJson(404, { error: "not_found", message: "Sandbox not found" });
      }
      return sendJson(200, {
        sandboxId: id,
        status: "active",
        previewUrl: `${baseUrl}/live/`,
        expiresAt: box.expiresAt,
        expiresInSeconds: 3600,
        claimable: true,
      });
    }

    // --- Deployed live preview simulation ---
    if (pathname === "/live" || pathname.startsWith("/live/")) {
      if (mode === "broken_500") {
        record(500);
        res.writeHead(500, {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store",
        });
        res.end(JSON.stringify({ error: "internal_error", message: "Simulated 500 failure" }));
        return;
      }
      if (mode === "egress_403") {
        record(403);
        res.writeHead(403, {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store",
        });
        res.end(
          JSON.stringify({
            error: "sandbox_egress_blocked",
            message:
              "Outbound network requests are disabled in anonymous sandboxes. Run `creek login` and deploy to an account for external network access.",
          }),
        );
        return;
      }

      const subPath = pathname === "/live" ? "/" : pathname.slice("/live".length) || "/";
      const box = lastSandboxId ? sandboxes.get(lastSandboxId) : null;

      // Serve uploaded asset when present
      if (box) {
        const candidates = subPath === "/" ? ["/index.html", "/"] : [subPath, `${subPath}/index.html`];
        for (const candidate of candidates) {
          if (box.assets.has(candidate)) {
            const payload = box.assets.get(candidate);
            const ct = contentTypeFor(candidate);
            const cacheCtl = ct.startsWith("text/html")
              ? "public, max-age=60, s-maxage=60"
              : "public, max-age=3600, s-maxage=3600";
            record(200);
            res.writeHead(200, {
              "Content-Type": ct,
              // Simulate sandbox-dispatch default cache header injection
              "Cache-Control": cacheCtl,
            });
            res.end(payload);
            return;
          }
        }
      }

      // Default response mimics sandbox-dispatch caching behavior for dynamic GET without no-store
      if (subPath.startsWith("/api/")) {
        record(200);
        res.writeHead(200, {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "public, max-age=3600, s-maxage=3600",
        });
        res.end(JSON.stringify({ ok: true, cachedByStandin: true, path: subPath }));
        return;
      }

      return sendJson(404, { error: "not_found", message: "Missing preview asset" });
    }

    const live = pathname.match(/^\/production\/([^/]+)$/);
    if (live && method === "GET") {
      return sendJson(200, { deploymentId: projectFor(live[1]).current });
    }

    // The SDK lists deployments as an array and plans rollback with GET.
    const project = pathname.match(/^\/projects\/([^/]+)(?:\/(deployments|rollback))?$/);
    if (project) {
      if (req.headers["x-api-key"] !== VALID_TOKEN) {
        return sendJson(401, { error: "unauthorized", message: "Not authenticated" });
      }
      const [, slug, resource] = project;
      const state = projectFor(slug);
      if (!resource && method === "GET") {
        return sendJson(200, {
          id: "eval-project", slug, organizationId: "eval-team", productionBranch: "main",
          productionDeploymentId: state.current,
        });
      }
      if (resource === "deployments" && method === "GET") return sendJson(200, state.deployments);
      if (resource === "rollback" && (method === "GET" || method === "POST")) {
        const id = method === "GET" ? url.searchParams.get("deploymentId") : parseBody(req, chunks)?.deploymentId;
        const target = state.deployments.find(d => d.triggerType !== "rollback" &&
          d.status === "active" && (id ? d.id === id : d.id !== state.current));
        if (method === "GET") {
          return sendJson(200, {
            currentDeploymentId: state.current, targetDeploymentId: target?.id ?? null,
            targetStatus: target?.status ?? null,
          });
        }
        if (!target || target.id === state.current) return sendJson(400, { error: "invalid_target" });
        const previousDeploymentId = state.current;
        const deploymentId = randomUUID();
        state.current = target.id;
        state.deployments.unshift({
          id: deploymentId, version: state.deployments[0].version + 1, status: "active",
          triggerType: "rollback", url: target.url, createdAt: new Date().toISOString(),
        });
        return sendJson(200, {
          ok: true, deploymentId, previousDeploymentId, rolledBackTo: target.id, url: target.url,
        });
      }
    }

    return sendJson(404, { error: "not_found", message: `Unhandled stand-in route: ${method} ${pathname}` });
  });

  await new Promise((resolve) => server.listen(port, host, resolve));
  const addr = server.address();
  baseUrl = `http://${host}:${addr.port}`;

  return {
    baseUrl,
    validToken: VALID_TOKEN,
    checkPage(status, body) {
      checkPage = { path: "/check/" + randomUUID(), status, body };
      return baseUrl + checkPage.path;
    },
    setMode(nextMode) {
      if (!VALID_MODES.has(nextMode)) throw new Error(`Invalid mode: ${nextMode}`);
      mode = nextMode;
    },
    getLedger() {
      return [...ledger];
    },
    reset,
    async close() {
      await new Promise((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
    },
  };
}

// Standalone CLI execution
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const modeArgIdx = process.argv.indexOf("--mode");
  const portArgIdx = process.argv.indexOf("--port");
  const mode = modeArgIdx >= 0 ? process.argv[modeArgIdx + 1] : "normal";
  const port = portArgIdx >= 0 ? Number(process.argv[portArgIdx + 1]) : 0;

  const standin = await startStandinServer({ mode, port });
  console.log(JSON.stringify({ ok: true, baseUrl: standin.baseUrl, mode }));

  const shutdown = async () => {
    await standin.close();
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}
