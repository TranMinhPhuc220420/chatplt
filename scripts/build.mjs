// Build entry for `npm run build`.
//
// Cloudflare Workers Builds auto-creates a trigger for every new branch with
// the build command `npm run build`, and its preview step (`wrangler preview`)
// needs the OpenNext output (.open-next/worker.js). Workers Builds sets
// WORKERS_CI=1, so there we run the OpenNext build; everywhere else (local,
// GitHub Actions, Docker) this stays a plain `next build`.
// OpenNext itself runs `npx next build` (see open-next.config.ts), so this
// does not recurse.
import { spawnSync } from "node:child_process";

const onWorkersBuilds = process.env.WORKERS_CI === "1";
const [cmd, args] = onWorkersBuilds
  ? ["npx", ["opennextjs-cloudflare", "build"]]
  : ["npx", ["next", "build"]];

console.log(`> ${cmd} ${args.join(" ")}${onWorkersBuilds ? "  (WORKERS_CI=1)" : ""}`);
const result = spawnSync(cmd, args, { stdio: "inherit", shell: process.platform === "win32" });
if (result.error) {
  console.error(result.error);
  process.exit(1);
}
process.exit(result.status ?? 1);
