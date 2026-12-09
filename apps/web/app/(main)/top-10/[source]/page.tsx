import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SourceView } from "../../../../components/trends/source-view";
import { itemListJsonLd, JsonLd, TrendShell } from "../../../../components/trends/ui";
import { liveCommentary } from "../../../../lib/trends/commentary";
import { findBoard, getDailySnapshot, getLatestSnapshot, listArchiveDates } from "../../../../lib/trends/read";
import { boardId, getSourceMeta, getSourceMetaByBoardId, primaryRegion, SOURCE_KEYS, type SourceMeta, type TrendBoard, type TrendSnapshot } from "../../../../lib/trends/types";

export const revalidate = 300;

export function generateStaticParams() {
  return SOURCE_KEYS.map((source) => ({ source }));
}

/** `/top-10/<key>` or, for single-region sources, `/top-10/<board id>` (e.g. tiktok-shop-vn). */
function resolveMeta(slug: string): SourceMeta | undefined {
  return getSourceMeta(slug) ?? getSourceMetaByBoardId(slug);
}

/** Boards with nothing to show yet ("Coming soon": planned, or API key not set) stay out of search results. */
function isEmptyBoard(snapshot: TrendSnapshot | null, meta: SourceMeta): boolean {
  if (meta.comingSoon) return true;
  const boards = meta.regions.map((r) => findBoard(snapshot, meta.key, r));
  return boards.every((b) => !b || (b.status === "soon" && !b.items.length));
}

function clip(t: string): string {
  return t.length > 80 ? `${t.slice(0, 77).trimEnd()}…` : t;
}

export async function generateMetadata({ params }: { params: Promise<{ source: string }> }): Promise<Metadata> {
  const { source } = await params;
  const meta = resolveMeta(source);
  if (!meta) return {};
  const snapshot = await getLatestSnapshot();
  const first = findBoard(snapshot, meta.key, primaryRegion(meta))?.items[0];
  const title = `Top 10 ${meta.name} — updated hourly`;
  // Keep the description under 160 chars: tagline, an optional #1 teaser clipped
  // to fit, then the update cadence.
  const lead = `${meta.name} — ${meta.tagline}.`;
  const teaser = first ? ` #1 right now: “${clip(first.title)}”.` : "";
  const room = 160 - lead.length - teaser.length - " Updated hourly.".length;
  const description = room >= 0 ? `${lead}${teaser} Updated hourly.` : `${lead} Top 10 updated hourly.`;
  return {
    title,
    description,
    alternates: { canonical: `/top-10/${meta.key}` },
    openGraph: { title: `${title} · SurgeIndex`, description, type: "website", url: `/top-10/${meta.key}`, images: [{ url: "/opengraph-image.png", width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title: `${title} · SurgeIndex`, description, images: ["/opengraph-image.png"] },
    robots: isEmptyBoard(snapshot, meta) ? { index: false, follow: true } : { index: true, follow: true },
  };
}

export default async function SourcePage({ params }: { params: Promise<{ source: string }> }) {
  const { source } = await params;
  const meta = resolveMeta(source);
  if (!meta) notFound();
  const [snapshot, dates] = await Promise.all([getLatestSnapshot(), listArchiveDates()]);
  const shown: TrendBoard[] = meta.regions.map((region) => findBoard(snapshot, meta.key, region) ?? {
    id: boardId(meta.key, region), source: meta.key, region, status: meta.comingSoon ? "soon" : "unavailable", fetchedAt: null, items: [],
  });
  const base = (process.env.NEXT_PUBLIC_APP_URL ?? "https://surgeindex.lol").replace(/\/$/, "");
  const primary = shown[0]!;
  const snapshotTime = snapshot?.generatedAt ? Date.parse(snapshot.generatedAt) : Number.NaN;
  const yesterdayDate = Number.isFinite(snapshotTime) ? new Date(snapshotTime - 86_400_000).toISOString().slice(0, 10) : null;
  const yesterday = primary.items.length && yesterdayDate ? await getDailySnapshot(yesterdayDate) : null;
  const commentary = liveCommentary(meta, primary, findBoard(yesterday, meta.key, primaryRegion(meta)));
  return (
    <TrendShell generatedAt={snapshot?.generatedAt ?? null}>
      {shown.filter((board) => board.items.length).map((board) => (
        <JsonLd key={board.id} data={itemListJsonLd(`Top 10 trending on ${meta.name}${meta.regions.length > 1 ? ` (${meta.regionLabels[board.region]})` : ""}`, `${base}/top-10/${meta.key}`, board.items)} />
      ))}
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "SurgeIndex", item: `${base}/` },
            { "@type": "ListItem", position: 2, name: "Top 10", item: `${base}/top-10` },
            { "@type": "ListItem", position: 3, name: `Top 10 ${meta.name}`, item: `${base}/top-10/${meta.key}` },
          ],
        }}
      />
      <SourceView meta={meta} boards={shown} generatedAt={snapshot?.generatedAt ?? null} archiveDates={meta.comingSoon ? [] : dates} commentary={meta.comingSoon ? [] : commentary} availableSources={[...new Set(snapshot?.boards.filter((board) => board.items.length).map((board) => board.source) ?? [])]} siteBase={base} />
    </TrendShell>
  );
}
