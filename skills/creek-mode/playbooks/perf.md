# Perf

**Scope:** Measure a live baseline on the deployed Creek URL, apply the cheapest effective optimizations first, stop once the target is met, and revert any change without measured improvement.

## Steps

1. **Measure the baseline on the live URL.** Record multiple runs before touching code:
   - Run `npx -y creek@latest verify "<URL>" --json` for `ttfbMs`.
   - Run 3–5 `curl -sS -o /dev/null -w "dns=%{time_namelookup} connect=%{time_connect} ttfb=%{time_starttransfer} total=%{time_total} bytes=%{size_download}\n" "<URL>"` checks (separating cold first hit from warm hits).
   - **When logged in (Requires `creek login`):** Pair with `npx -y creek@latest metrics --period 24h --json` to compare total requests (including edge cache hits), worker invocation ratio, and error counts. Note that `creek metrics` does **not** report p50/p99 latency — latency baselines always come from direct live-URL measurements.
2. **State a numeric target.** Pick one clear pass/fail goal (for example: warm TTFB under 200ms, HTML/JSON payload reduced by 40%, or eliminating redundant API calls on page load).
3. **Evaluate remedies from cheapest to hardest.**
   1. **Skip work nobody needs:** Remove unused dependencies, unreferenced assets, duplicate fetches, and unnecessary client JavaScript.
   2. **Avoid repeating work:** Set sensible `Cache-Control` headers for genuinely static/public responses (keep `no-store` on dynamic/private routes), and cache or deduplicate identical queries within a request.
   3. **Do less per request:** Select only needed DB columns, add pagination/limits, compress/resize large images, and narrow SQL scans.
   4. **Defer non-critical work:** Lazy-load below-the-fold media and secondary scripts so initial render stays light.
   5. **Only after 1–4 fall short:** Attempt deeper architectural changes.
4. **Change one lever at a time and re-measure.** Build and measure locally first. Stop before release unless explicitly requested. For an approved release **(Requires `creek login`)**, deploy via [`ship.md`](ship.md), and repeat the exact same live-URL measurement.
   - If the metric did **not** measurably improve, **revert that change** locally. Confirm the live version separately and report any further release needed.
   - As soon as the target is met, **stop**.

**Evidence delivered:** Before-and-after table of live-URL measurements (`ttfbMs`, total time, bytes downloaded, plus `creek metrics` counts if logged in), exact change(s) kept and why, and any attempted changes reverted for showing no gain.
