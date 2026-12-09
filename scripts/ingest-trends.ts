/**
 * Hourly Top 10 ingestion: `pnpm trends:ingest`
 *
 * Reads public charts (Google Trends, YouTube, Wikipedia, Reddit, Hacker News,
 * GitHub, Amazon, eBay, TikTok Shop VN via AccessTrade),
 * scores them and writes JSON snapshots to TRENDS_DATA_DIR
 * (default apps/web/data/trends). Designed for cron: sequential requests,
 * no database, a lock file against overlapping runs, exit code 0 unless every
 * live source failed.
 *
 * Env is read from the process, then from TRENDS_ENV_FILE or apps/web/.env
 * when present (existing variables are never overwritten).
 */
import path from "node:path";
import { loadEnvFileInto } from "../apps/web/lib/trends/env-file";
import { runIngest } from "../apps/web/lib/trends/ingest";
import { resolveTrendsDataDir } from "../apps/web/lib/trends/paths";
import { siteBase, submitIndexNow } from "../apps/web/lib/indexnow";

const explicitEnvFile = process.env.TRENDS_ENV_FILE?.trim();
const envFile = explicitEnvFile || path.join(process.cwd(), "apps", "web", ".env");
const envResult = loadEnvFileInto(envFile);
if (envResult.ok) {
  console.log(`[trends] env ${envFile}: set ${envResult.set.length ? envResult.set.join(", ") : "nothing new"}`);
} else if (explicitEnvFile) {
  // An explicit env file that cannot be read means optional keys (YouTube, Reddit) silently vanish; say so loudly.
  console.warn(`[trends] WARNING could not read TRENDS_ENV_FILE ${envFile} (${envResult.error}); optional API keys from it are missing this run`);
}
console.log(`[trends] YOUTUBE_API_KEY ${process.env.YOUTUBE_API_KEY?.trim() ? "present" : "MISSING"}`);
console.log(`[trends] ACCESSTRADE_API_KEY ${process.env.ACCESSTRADE_API_KEY?.trim() ? "present" : "MISSING"}`);

const dir = resolveTrendsDataDir();

runIngest(dir)
  .then(async ({ snapshot, results }) => {
    const fetched = results.filter((r) => r.status !== "soon");
    const failed = fetched.filter((r) => r.status === "stale" || r.status === "unavailable");

    // IndexNow: nudge Bing/Copilot & co about the URLs whose content just
    // changed (board pages refresh hourly; today's archive keeps filling).
    // Best-effort — a submission failure must never fail the ingest run.
    try {
      const base = siteBase();
      const day = snapshot.generatedAt.slice(0, 10);
      const month = day.slice(0, 7);
      const year = day.slice(0, 4);
      const live = snapshot.boards.filter((b) => b.items.length);
      const urls = [
        `${base}/`,
        `${base}/top-10`,
        `${base}/top-10/month`,
        `${base}/top-10/month/${month}`,
        `${base}/top-10/review/${year}`,
        ...live.map((b) => `${base}/top-10/${b.source}`),
        ...live.map((b) => `${base}/top-10/${b.source}/${day}`),
        ...live.map((b) => `${base}/top-10/${b.source}/month/${month}`),
      ];
      const status = await submitIndexNow([...new Set(urls)], base);
      console.log(`[trends] indexnow: ${urls.length} url(s) -> HTTP ${status ?? "network-error"}`);
    } catch (e) {
      console.warn(`[trends] indexnow skipped: ${(e as Error).message}`);
    }

    if (fetched.length && failed.length === fetched.length) {
      console.error("[trends] every source failed this run");
      process.exit(2);
    }
    process.exit(0);
  })
  .catch((e: unknown) => {
    console.error(`[trends] ingest aborted: ${(e as Error).message}`);
    process.exit(1);
  });
