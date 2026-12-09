import type { MetadataRoute } from "next";
import { getServerEnv } from "@surge/config";
import { findBoard, getDailySnapshot, getLatestSnapshot, listArchiveDates } from "../../lib/trends/read";
import { getMonthBoards, listArchiveMonths, listReviewYears } from "../../lib/trends/monthly";
import { boardId, primaryRegion, TREND_SOURCES } from "../../lib/trends/types";
import { listStories } from "../../lib/stories";
import { getDonateConfig } from "../../lib/donate";
import { isProductsBoardPublished, PRODUCTS_BOARD, PRODUCTS_BOARD_PATH } from "../../lib/products";

// Built from the trend snapshots on disk; no database access.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = getServerEnv().NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  const [snapshot, dates] = await Promise.all([getLatestSnapshot(), listArchiveDates()]);
  const updated = snapshot ? new Date(snapshot.generatedAt) : new Date();
  // Boards with no items yet (e.g. TikTok Shop before its API key is set) are noindex, so leave them out.
  const sources = TREND_SOURCES.filter((s) => !s.comingSoon && (s.key !== "tiktok-shop" || Boolean(findBoard(snapshot, s.key, primaryRegion(s))?.items.length)));
  const entries: MetadataRoute.Sitemap = [
    { url: `${base}/`, lastModified: updated, changeFrequency: "hourly", priority: 1 },
    { url: `${base}/top-10`, lastModified: updated, changeFrequency: "hourly", priority: 0.9 },
    ...sources.map((s) => ({ url: `${base}/top-10/${s.key}`, lastModified: updated, changeFrequency: "hourly" as const, priority: 0.9 })),
    ...["/methodology", "/privacy", "/terms"].map((p) => ({ url: `${base}${p}`, changeFrequency: "monthly" as const, priority: 0.4 })),
  ];
  // Surge Stories: static archive pages, dated by their own last update.
  const stories = listStories();
  if (stories.length) {
    entries.push({ url: `${base}/vn/stories`, lastModified: new Date(`${stories[0]!.last_updated}T12:00:00+07:00`), changeFrequency: "weekly", priority: 0.6 });
    for (const story of stories) {
      entries.push({ url: `${base}${story.url}`, lastModified: new Date(`${story.last_updated}T12:00:00+07:00`), changeFrequency: story.live ? "hourly" : "weekly", priority: 0.7 });
    }
  }
  // Weekly product board: only once Aaron flips products-vn.json to "published".
  if (isProductsBoardPublished()) entries.push({ url: `${base}${PRODUCTS_BOARD_PATH}`, lastModified: new Date(PRODUCTS_BOARD.updatedAt), changeFrequency: "weekly", priority: 0.7 });
  entries.push({ url: `${base}/vn/gui-tin`, changeFrequency: "monthly", priority: 0.3 });
  if (getDonateConfig().enabled) entries.push({ url: `${base}/vn/ung-ho`, changeFrequency: "monthly", priority: 0.3 });
  // Monthly rollups + year review: only months/years that have daily data.
  const months = await listArchiveMonths();
  if (months.length) {
    entries.push({ url: `${base}/top-10/month`, lastModified: updated, changeFrequency: "daily", priority: 0.7 });
    for (const m of months) {
      entries.push({ url: `${base}/top-10/month/${m}`, lastModified: updated, changeFrequency: "daily", priority: 0.7 });
      const monthlyBoards = await getMonthBoards(m, sources);
      for (const s of sources.filter((source) => source.regions.some((region) => monthlyBoards.has(boardId(source.key, region))))) {
        entries.push({ url: `${base}/top-10/${s.key}/month/${m}`, lastModified: updated, changeFrequency: "daily", priority: 0.7 });
      }
    }
    for (const y of await listReviewYears()) {
      entries.push({ url: `${base}/top-10/review/${y}`, lastModified: updated, changeFrequency: "weekly", priority: 0.8 });
    }
  }
  const now = Date.now();
  for (const date of dates) {
    // Use the real snapshot time for each archive day, capped at "now" so a
    // skewed generatedAt can never publish a future lastmod.
    const daily = await getDailySnapshot(date);
    if (!daily?.boards.some((board) => board.items.length)) continue;
    let lastmod = daily?.generatedAt ? new Date(daily.generatedAt) : new Date(`${date}T12:00:00Z`);
    if (lastmod.getTime() > now) lastmod = new Date(now);
    for (const s of sources) {
      if (!s.regions.some((region) => daily.boards.some((board) => board.source === s.key && board.region === region && board.items.length))) continue;
      entries.push({ url: `${base}/top-10/${s.key}/${date}`, lastModified: lastmod, changeFrequency: "daily", priority: 0.6 });
    }
  }
  return entries;
}
