#!/usr/bin/env node
// RR-462: only the PRODUCTION build may migrate the database.
// Preview builds share the production DATABASE_URL, so `prisma migrate deploy` in a preview applied
// unmerged migrations to production (RR-399). Vercel sets VERCEL_ENV to "production" only for the
// production deployment; previews ("preview"), development and local builds (unset) skip the step.
import { spawnSync } from "node:child_process";

const env = process.env.VERCEL_ENV;
if (env !== "production") {
  console.log(`[migrate] skipped: VERCEL_ENV is ${env ? `"${env}"` : "unset"}; only the production build migrates.`);
  process.exit(0);
}
console.log("[migrate] production build: prisma migrate deploy");
const r = spawnSync("npx", ["prisma", "migrate", "deploy"], { stdio: "inherit", shell: true, windowsHide: true });
process.exit(r.status ?? 1);
