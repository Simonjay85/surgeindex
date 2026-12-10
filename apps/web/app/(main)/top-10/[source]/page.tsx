import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SourceView } from "../../../../components/trends/source-view";
import { EditorialFaqBlock, EditorialSections } from "../../../../components/trends/editorial";
import { itemListJsonLd, JsonLd, TrendShell } from "../../../../components/trends/ui";
import { liveCommentary } from "../../../../lib/trends/commentary";
import { faqPageJsonLd, HUB_FAQ, HUB_SECTIONS, hubMetadata } from "../../../../lib/trends/editorial";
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

export async function generateMetadata({ params }: { params: Promise<{ source: string }> }): Promise<Metadata> {
  const { source } = await params;
  const meta = resolveMeta(source);
  if (!meta) return {};
  const snapshot = await getLatestSnapshot();
  const board = findBoard(snapshot, meta.key, primaryRegion(meta));
  // Stable board copy: no current #1 item and no unqualified "right now".
  // Delayed-aware sources (Reddit) switch to the honest delayed description.
  const delayed = board ? board.status !== "live" : !meta.comingSoon;
  const { title, description } = hubMetadata(meta, delayed);
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: `/top-10/${meta.key}` },
    openGraph: { title, description, type: "website", url: `/top-10/${meta.key}`, images: [{ url: "/opengraph-image", width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title, description, images: ["/opengraph-image"] },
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
  const sections = HUB_SECTIONS[meta.key] ?? [];
  const faq = HUB_FAQ[meta.key] ?? [];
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
      {faq.length ? <JsonLd data={faqPageJsonLd(faq)} /> : null}
      <SourceView
        meta={meta}
        boards={shown}
        generatedAt={snapshot?.generatedAt ?? null}
        archiveDates={meta.comingSoon ? [] : dates}
        commentary={meta.comingSoon ? [] : commentary}
        availableSources={[...new Set(snapshot?.boards.filter((board) => board.items.length).map((board) => board.source) ?? [])]}
        siteBase={base}
        below={
          <>
            <EditorialSections sections={sections} />
            <EditorialFaqBlock items={faq} />
          </>
        }
      />
    </TrendShell>
  );
}
