// Build entry for `npm run build`.
//
// Cloudflare Workers Builds auto-creates a trigger for every new branch with
// the build command `npm run build`, and its preview step (`wrangler preview`)
// needs the OpenNext output (.open-next/worker.js). Workers Builds sets
// WORKERS_CI=1, so there we run the OpenNext build; everywhere else (local,
// GitHub Actions, Docker) this stays a plain `next build`.
// OpenNext calls back with `--next` (see open-next.config.ts), which always
// runs `next build`, so this does not recurse. Every path, including the
// production trigger's `npx opennextjs-cloudflare build`, goes through `--next`.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

// Placeholder identity still in src/content/site.ts. A warning, not a failure:
// the template has to build as is, but production shouldn't ship it unnoticed
// (and the chat backend shouldn't ingest it as facts).
const PLACEHOLDERS = [/name: "Your Name"/, /hello@example\.com/, /handle: "yourname"/];
function warnOnPlaceholders() {
  let source = "";
  try {
    source = readFileSync(new URL("../src/content/site.ts", import.meta.url), "utf8");
  } catch {
    return;
  }
  const found = PLACEHOLDERS.filter((re) => re.test(source)).map((re) => re.source.replace(/\\/g, ""));
  if (found.length === 0) return;
  console.warn(
    [
      "",
      "WARNING: src/content/site.ts still has placeholder content:",
      ...found.map((f) => `  - ${f}`),
      "Replace it with real details before relying on this deploy (SEO, contact, chat answers).",
      "",
    ].join("\n"),
  );
}

const onWorkersBuilds = process.env.WORKERS_CI === "1";
const nextOnly = process.argv.includes("--next");
// `--next` only comes from OpenNext, i.e. a build headed for Cloudflare.
if (nextOnly) warnOnPlaceholders();
const [cmd, args] = onWorkersBuilds && !nextOnly
  ? ["npx", ["opennextjs-cloudflare", "build"]]
  : ["npx", ["next", "build"]];

console.log(`> ${cmd} ${args.join(" ")}${onWorkersBuilds ? "  (WORKERS_CI=1)" : ""}`);
const result = spawnSync(cmd, args, { stdio: "inherit", shell: process.platform === "win32" });
if (result.error) {
  console.error(result.error);
  process.exit(1);
}
process.exit(result.status ?? 1);
