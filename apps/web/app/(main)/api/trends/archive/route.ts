import { getDailySnapshot } from "../../../../../lib/trends/read";
import { getMonthBoards, isArchiveMonth, isReviewYear, listArchiveMonths, listReviewYears } from "../../../../../lib/trends/monthly";
import { getSourceMeta, getSourceMetaByBoardId, TREND_SOURCES } from "../../../../../lib/trends/types";

export const revalidate = 1800;

/** Download a stored daily snapshot or the same derived month/year rollup shown on archive pages. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const period = params.get("period") ?? "";
  const sourceSlug = params.get("source");
  const meta = sourceSlug ? getSourceMeta(sourceSlug) ?? getSourceMetaByBoardId(sourceSlug) : undefined;
  if (sourceSlug && !meta) return Response.json({ error: "Unknown source" }, { status: 400 });

  if (/^\d{4}-\d{2}-\d{2}$/.test(period)) {
    const snapshot = await getDailySnapshot(period);
    if (!snapshot) return Response.json({ error: "Archive snapshot not found" }, { status: 404 });
    const boards = meta ? snapshot.boards.filter((board) => board.source === meta.key) : snapshot.boards;
    if (meta && !boards.length) return Response.json({ error: "No data for this source and date" }, { status: 404 });
    return Response.json(
      meta ? { period, source: meta.key, generatedAt: snapshot.generatedAt, boards } : snapshot,
      { headers: { "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=3600" } },
    );
  }

  const month = isArchiveMonth(period);
  const year = isReviewYear(period);
  if (!month && !year) return Response.json({ error: "period must be a stored date, YYYY-MM month, or YYYY year" }, { status: 400 });

  const available = month ? await listArchiveMonths() : await listReviewYears();
  if (!available.includes(period)) return Response.json({ error: "Archive period not found" }, { status: 404 });

  const sources = meta ? [meta] : TREND_SOURCES.filter((source) => !source.comingSoon);
  const rollups = await getMonthBoards(period, sources);
  if (meta && ![...rollups.values()].length) return Response.json({ error: "No data for this source and period" }, { status: 404 });

  return Response.json(
    { period, source: meta?.key ?? null, boards: [...rollups.values()] },
    { headers: { "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=3600" } },
  );
}
