import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MonthView } from "../../../../../../components/trends/month-view";
import { datasetJsonLd, itemListJsonLd, JsonLd } from "../../../../../../components/trends/ui";
import { formatMonth, getMonthBoard, getMonthBoards, isArchiveMonth, listArchiveMonths } from "../../../../../../lib/trends/monthly";
import { getSourceMeta, getSourceMetaByBoardId, TREND_SOURCES, type SourceMeta, type TrendBoard } from "../../../../../../lib/trends/types";

export const revalidate = 1800;

export function generateStaticParams() {
  return [];
}

/** `/top-10/<key>` or, for single-region sources, `/top-10/<board id>`. */
function resolveMeta(slug: string): SourceMeta | undefined {
  return getSourceMeta(slug) ?? getSourceMetaByBoardId(slug);
}

function lastDayOf(month: string): string {
  const [y, m] = month.split("-").map(Number);
  return `${month}-${String(new Date(Date.UTC(y!, m!, 0)).getUTCDate()).padStart(2, "0")}`;
}

export async function generateMetadata({ params }: { params: Promise<{ source: string; month: string }> }): Promise<Metadata> {
  const { source, month } = await params;
  const meta = resolveMeta(source);
  if (!meta || !isArchiveMonth(month)) return {};
  const label = formatMonth(month);
  const title = `Top 10 ${meta.name} — ${label}`;
  const description = `The biggest ${meta.name} trends of ${label}, rolled up from SurgeIndex's daily Top 10 snapshots. Persistent leaders ranked by days on the board and best position.`;
  return {
    title,
    description,
    alternates: { canonical: `/top-10/${meta.key}/month/${month}` },
    openGraph: { title: `${title} · SurgeIndex`, description, type: "article", url: `/top-10/${meta.key}/month/${month}`, images: [{ url: "/opengraph-image.png", width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title: `${title} · SurgeIndex`, description, images: ["/opengraph-image.png"] },
    robots: meta.comingSoon ? { index: false, follow: true } : { index: true, follow: true },
  };
}

export default async function MonthPage({ params }: { params: Promise<{ source: string; month: string }> }) {
  const { source, month } = await params;
  const meta = resolveMeta(source);
  if (!meta || !isArchiveMonth(month)) notFound();
  const availableMonths = await listArchiveMonths();
  const monthBoards = await Promise.all(availableMonths.map(async (candidate) => ({
    month: candidate,
    boards: await Promise.all(meta.regions.map((region) => getMonthBoard(candidate, meta, region))),
  })));
  const months = monthBoards.filter((entry) => entry.boards.some(Boolean)).map((entry) => entry.month);
  const rolled = await Promise.all(meta.regions.map((r) => getMonthBoard(month, meta, r)));
  const present = rolled.filter((r): r is NonNullable<typeof r> => Boolean(r));
  if (!present.length) notFound();
  const boards: TrendBoard[] = present.map((p) => p.board);
  const coverage = present[0]!.coverage;
  const availableBoardKeys = [...(await getMonthBoards(month, TREND_SOURCES.filter((source) => !source.comingSoon))).keys()];
  const base = (process.env.NEXT_PUBLIC_APP_URL ?? "https://surgeindex.lol").replace(/\/$/, "");
  const label = formatMonth(month);
  const primary = boards[0]!;
  return (
    <>
      {boards.filter((board) => board.items.length).map((board) => (
        <JsonLd key={board.id} data={itemListJsonLd(`Top 10 ${meta.name}${meta.regions.length > 1 ? ` (${meta.regionLabels[board.region]})` : ""} — ${label}`, `${base}/top-10/${meta.key}/month/${month}`, board.items)} />
      ))}
      <JsonLd
        data={datasetJsonLd(
          `SurgeIndex Top 10 — ${meta.name} — ${label}`,
          `${base}/top-10/${meta.key}/month/${month}`,
          `Monthly Top 10 rollup for ${meta.name}, ${label}: items ranked by days on the daily board and best position, from ${coverage.days} daily snapshots.`,
          `${month}-01/${lastDayOf(month)}`,
            `${base}/api/trends/archive?period=${month}&source=${encodeURIComponent(meta.key)}`,
        )}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "SurgeIndex", item: `${base}/` },
            { "@type": "ListItem", position: 2, name: "Top 10", item: `${base}/top-10` },
            { "@type": "ListItem", position: 3, name: `Top 10 ${meta.name}`, item: `${base}/top-10/${meta.key}` },
            { "@type": "ListItem", position: 4, name: label, item: `${base}/top-10/${meta.key}/month/${month}` },
          ],
        }}
      />
      <MonthView meta={meta} boards={boards} month={month} coverage={coverage} months={months} generatedAt={primary.fetchedAt} availableBoardKeys={availableBoardKeys} />
    </>
  );
}
