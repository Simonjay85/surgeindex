import "server-only";

import { getDailySnapshot, listArchiveDates } from "./read";
import { boardId, type SourceMeta, type TrendBoard, type TrendItem, type TrendRegion, type TrendSnapshot } from "./types";

const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;
const YEAR_RE = /^\d{4}$/;

export function isArchiveMonth(value: string): boolean {
  if (!MONTH_RE.test(value)) return false;
  return !Number.isNaN(Date.parse(`${value}-15T00:00:00Z`));
}

export function isReviewYear(value: string): boolean {
  return YEAR_RE.test(value);
}

/** "2026-12" → "December 2026". */
export function formatMonth(month: string): string {
  return new Date(`${month}-15T00:00:00Z`).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
}

/** Months that have at least one daily snapshot, newest first ("2026-12", …). */
export async function listArchiveMonths(): Promise<string[]> {
  const dates = await listArchiveDates();
  const snapshots = await Promise.all(dates.map((date) => getDailySnapshot(date)));
  return [...new Set(dates.filter((_, i) => snapshots[i]?.boards.some((board) => board.items.length)).map((date) => date.slice(0, 7)))];
}

/** Years that have at least one daily snapshot, newest first ("2026", …). */
export async function listReviewYears(): Promise<string[]> {
  return [...new Set((await listArchiveMonths()).map((month) => month.slice(0, 4)))];
}

/** Daily snapshots for one calendar month, oldest first. */
async function snapshotsForDates(dates: string[]): Promise<{ date: string; snapshot: TrendSnapshot }[]> {
  const out: { date: string; snapshot: TrendSnapshot }[] = [];
  for (const date of dates) {
    const snapshot = await getDailySnapshot(date);
    if (snapshot) out.push({ date, snapshot });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

export interface MonthCoverage {
  days: number;
  from: string;
  to: string;
}

interface Aggregate {
  title: string;
  url: string;
  subtitle?: string;
  thumbnail?: string;
  metric: number | null;
  days: number;
  best: number;
  heat: number;
  score: number;
}

/**
 * Roll daily snapshots into a monthly Top 10 for one board.
 * Score = sum over days of (11 - daily rank): persistent #1s win, single-day
 * spikes rank by how high they got. Returns null when no day had the board.
 */
export async function getMonthBoard(monthOrYear: string, meta: SourceMeta, region: TrendRegion): Promise<{ board: TrendBoard; coverage: MonthCoverage } | null> {
  const dates = (await listArchiveDates()).filter((d) => d.startsWith(isReviewYear(monthOrYear) ? monthOrYear : `${monthOrYear}-`));
  const days = await snapshotsForDates(dates);
  const id = boardId(meta.key, region);
  const agg = new Map<string, Aggregate>();
  const boardDates: string[] = [];
  let fetchedAt: string | null = null;
  let via: string | undefined;

  for (const { date, snapshot } of days) {
    const board = snapshot.boards.find((b) => b.id === id);
    // Ingest carries the last good board forward when a fetch fails. Count it
    // once on the date it was actually fetched, not again on every stale day.
    if (!board?.items.length || board.fetchedAt?.slice(0, 10) !== date) continue;
    boardDates.push(date);
    fetchedAt = board.fetchedAt ?? snapshot.generatedAt;
    via = board.via ?? via;
    for (const item of board.items) {
      const a = agg.get(item.id) ?? { title: item.title, url: item.url, subtitle: item.subtitle, thumbnail: item.thumbnail, metric: null, days: 0, best: 99, heat: 0, score: 0 };
      a.days += 1;
      a.best = Math.min(a.best, item.rank);
      a.heat = Math.max(a.heat, item.heat);
      a.score += 11 - item.rank;
      if (item.metric !== null && item.metric !== undefined) a.metric = Math.max(a.metric ?? 0, item.metric);
      agg.set(item.id, a);
    }
  }

  if (!agg.size || !fetchedAt) return null;

  const items: TrendItem[] = [...agg.values()]
    .sort((a, b) => b.score - a.score || a.best - b.best || b.heat - a.heat)
    .slice(0, 10)
    .map((a, i) => ({
      id: a.title,
      title: a.title,
      url: a.url,
      subtitle: a.subtitle,
      thumbnail: a.thumbnail,
      metric: a.metric,
      rank: i + 1,
      prevRank: null,
      movement: "none",
      rankHistory: [],
      velocityPerHour: null,
      velocityMeasured: false,
      heat: a.heat,
      why: `On the daily Top 10 for ${a.days} of ${boardDates.length} recorded board days · peaked at #${a.best}`,
    }));

  const coverage: MonthCoverage = { days: boardDates.length, from: boardDates[0]!, to: boardDates[boardDates.length - 1]! };
  const board: TrendBoard = { id, source: meta.key, region, status: "live", fetchedAt, via, metricLabel: meta.metricLabel, items };
  return { board, coverage };
}

/** All live boards rolled up for one month/year, in registry order. */
export async function getMonthBoards(monthOrYear: string, sources: SourceMeta[]): Promise<Map<string, { board: TrendBoard; coverage: MonthCoverage }>> {
  const out = new Map<string, { board: TrendBoard; coverage: MonthCoverage }>();
  for (const meta of sources) {
    for (const region of meta.regions) {
      const got = await getMonthBoard(monthOrYear, meta, region);
      if (got) out.set(boardId(meta.key, region), got);
    }
  }
  return out;
}

/** The previous and next month keys for navigation ("2026-11" / "2027-01"). */
export function neighborMonths(month: string): { prev: string; next: string } {
  const [y, m] = month.split("-").map(Number);
  const prev = m === 1 ? `${y! - 1}-12` : `${y}-${String(m! - 1).padStart(2, "0")}`;
  const next = m === 12 ? `${y! + 1}-01` : `${y}-${String(m! + 1).padStart(2, "0")}`;
  return { prev, next };
}
