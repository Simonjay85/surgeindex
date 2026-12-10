import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SourceView } from "../../../../../components/trends/source-view";
import { EditorialFaqBlock } from "../../../../../components/trends/editorial";
import { datasetJsonLd, itemListJsonLd, JsonLd, TrendShell } from "../../../../../components/trends/ui";
import { archiveCommentary } from "../../../../../lib/trends/commentary";
import {
  aboutSnapshotParagraphs,
  archiveBreadcrumbJsonLd,
  archiveCollectionJsonLd,
  archiveDescription,
  archiveFaq,
  archiveTitle,
  dayContextParagraphs,
  faqPageJsonLd,
} from "../../../../../lib/trends/editorial";
import { formatLongDate } from "../../../../../lib/trends/format";
import { findBoard, getDailySnapshot, isArchiveDate, listArchiveDates } from "../../../../../lib/trends/read";
import { getSourceMeta, primaryRegion, type TrendBoard } from "../../../../../lib/trends/types";

// Past days never change; today's archive keeps filling until midnight UTC.
export const revalidate = 1800;

export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: Promise<{ source: string; date: string }> }): Promise<Metadata> {
  const { source, date } = await params;
  const meta = getSourceMeta(source);
  if (!meta || !isArchiveDate(date)) return {};
  const snapshot = await getDailySnapshot(date);
  const hasData = meta.regions.some((region) => Boolean(findBoard(snapshot, meta.key, region)?.items.length));
  // Stable, keyword-led archive metadata: no volatile #1 item fragment, so the
  // title and description stop drifting whenever the saved ranking changes.
  const title = archiveTitle(meta.name, date);
  const description = archiveDescription(meta.name, date);
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: `/top-10/${meta.key}/${date}` },
    openGraph: { title, description, type: "article", url: `/top-10/${meta.key}/${date}`, images: [{ url: "/opengraph-image", width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title, description, images: ["/opengraph-image"] },
    robots: meta.comingSoon || !hasData ? { index: false, follow: true } : undefined,
  };
}

export default async function ArchivePage({ params }: { params: Promise<{ source: string; date: string }> }) {
  const { source, date } = await params;
  const meta = getSourceMeta(source);
  if (!meta || !isArchiveDate(date)) notFound();
  const [snapshot, dates] = await Promise.all([getDailySnapshot(date), listArchiveDates()]);
  if (!snapshot) notFound();
  const boards = meta.regions.map((r) => findBoard(snapshot, meta.key, r)).filter((b): b is TrendBoard => Boolean(b));
  const shown: TrendBoard[] = boards.length ? boards : [{ id: meta.key, source: meta.key, region: primaryRegion(meta), status: meta.comingSoon ? "soon" : "unavailable", fetchedAt: null, items: [] }];
  const idx = dates.indexOf(date);
  const base = (process.env.NEXT_PUBLIC_APP_URL ?? "https://surgeindex.lol").replace(/\/$/, "");
  const primary = shown[0]!;
  const dateIsCurrent = date === new Date().toISOString().slice(0, 10);
  const prevArchiveDate = idx >= 0 ? dates[idx + 1] : undefined;
  const prevArchive = prevArchiveDate ? await getDailySnapshot(prevArchiveDate) : null;
  const prevBoard = findBoard(prevArchive, meta.key, primaryRegion(meta));
  const commentary = archiveCommentary(meta, primary, prevBoard, dateIsCurrent);
  const sameDaySources = [...new Set(snapshot.boards.filter((b) => b.items.length).map((b) => b.source))];
  const itemListUrl = `${base}/top-10/${meta.key}/${date}`;
  const faq = archiveFaq(meta, date, primary);
  const about = aboutSnapshotParagraphs(meta);
  const dayContext = dayContextParagraphs(meta, primary, snapshot, prevBoard, prevArchiveDate ?? null);
  const boardsWithItems = shown.filter((board) => board.items.length);
  return (
    <TrendShell generatedAt={snapshot.generatedAt}>
      {boardsWithItems.map((board, i) => (
        <JsonLd
          key={board.id}
          data={{
            ...itemListJsonLd(`Top 10 on ${meta.name}${meta.regions.length > 1 ? ` (${meta.regionLabels[board.region]})` : ""} — ${formatLongDate(date)}`, itemListUrl, board.items),
            // Stable @id lets the CollectionPage point at this list instead of
            // duplicating it; only the primary board carries the anchor.
            ...(i === 0 ? { "@id": `${itemListUrl}#itemlist` } : {}),
          }}
        />
      ))}
      {boardsWithItems.length ? (
        <JsonLd
          data={datasetJsonLd(
            `SurgeIndex Top 10 — ${meta.name} — ${date}`,
            itemListUrl,
            `Recorded daily Top 10 data for ${meta.name} on ${formatLongDate(date)}: ranked items with positions, rank movement and Heat Scores.`,
            `${date}/${date}`,
            `${base}/api/trends/archive?period=${date}&source=${encodeURIComponent(meta.key)}`,
          )}
        />
      ) : null}
      <JsonLd data={archiveBreadcrumbJsonLd(meta, date, base)} />
      {boardsWithItems.length ? <JsonLd data={archiveCollectionJsonLd(meta, date, base)} /> : null}
      <JsonLd data={faqPageJsonLd(faq)} />
      <SourceView
        meta={meta}
        boards={shown}
        generatedAt={snapshot.generatedAt}
        archiveDates={dates}
        archiveDate={date}
        archiveIsCurrentDay={dateIsCurrent}
        prevDate={idx >= 0 ? dates[idx + 1] ?? null : null}
        nextDate={idx > 0 ? dates[idx - 1] ?? null : null}
        commentary={commentary}
        sameDaySources={sameDaySources}
        siteBase={base}
        below={
          <>
            <div className="t-prose">
              <section>
                <h2>About this {meta.name} snapshot</h2>
                {about.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </section>
              <section>
                <h2>Day context</h2>
                {dayContext.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </section>
            </div>
            <EditorialFaqBlock items={faq} />
          </>
        }
      />
    </TrendShell>
  );
}
