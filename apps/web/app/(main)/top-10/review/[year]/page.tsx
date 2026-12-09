import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { PlatformIcon } from "../../../../../components/trends/platform-icon";
import { brandStyle, datasetJsonLd, itemListJsonLd, JsonLd, TrendShell } from "../../../../../components/trends/ui";
import { formatMonth, getMonthBoards, isReviewYear, listArchiveMonths, listReviewYears } from "../../../../../lib/trends/monthly";
import { boardId, primaryRegion, TREND_SOURCES } from "../../../../../lib/trends/types";

export const revalidate = 1800;

export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: Promise<{ year: string }> }): Promise<Metadata> {
  const { year } = await params;
  if (!isReviewYear(year)) return {};
  const months = (await listArchiveMonths()).filter((m) => m.startsWith(year));
  const title = `Year in review ${year} — the biggest Top 10s`;
  const description = `The biggest trends of ${year} across every SurgeIndex board, rolled up from ${months.length ? `${months.length} months of` : ""} daily Top 10 snapshots${months.length ? ` (${formatMonth(months[months.length - 1]!)} → ${formatMonth(months[0]!)})` : ""}.`;
  return {
    title,
    description,
    alternates: { canonical: `/top-10/review/${year}` },
    openGraph: { title: `${title} · SurgeIndex`, description, type: "article", url: `/top-10/review/${year}`, images: [{ url: "/opengraph-image.png", width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title: `${title} · SurgeIndex`, description, images: ["/opengraph-image.png"] },
  };
}

export default async function YearReviewPage({ params }: { params: Promise<{ year: string }> }) {
  const { year } = await params;
  if (!isReviewYear(year)) notFound();
  const years = await listReviewYears();
  if (!years.includes(year)) notFound();
  const months = (await listArchiveMonths()).filter((m) => m.startsWith(year));
  const sources = TREND_SOURCES.filter((s) => !s.comingSoon);
  const boards = await getMonthBoards(year, sources);
  const firstCoverage = [...boards.values()][0]?.coverage;
  const base = (process.env.NEXT_PUBLIC_APP_URL ?? "https://surgeindex.lol").replace(/\/$/, "");
  return (
    <TrendShell>
      <JsonLd
        data={datasetJsonLd(
          `SurgeIndex Top 10 — Year in review ${year}`,
          `${base}/top-10/review/${year}`,
          `Yearly rollup of SurgeIndex Top 10 boards for ${year}, aggregated from daily snapshots${firstCoverage ? ` covering ${firstCoverage.from} → ${firstCoverage.to}` : ""}.`,
          `${year}-01-01/${year}-12-31`,
          `${base}/api/trends/archive?period=${year}`,
        )}
      />
      <section className="t-hero is-compact">
        <div className="t-wrap">
          <nav className="t-crumbs" aria-label="Breadcrumb">
            <Link href="/">SurgeIndex</Link>
            <span aria-hidden="true">/</span>
            <Link href="/top-10">Top 10</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">Year in review {year}</span>
          </nav>
          <span className="t-kicker">Year in review</span>
          <h1 className="t-display is-medium">
            What topped <em>{year}</em>
          </h1>
          <p className="t-lede">
            The biggest trends of {year} on every board — ranked by days on the daily Top 10 and best position.
            {firstCoverage ? ` Based on ${firstCoverage.days} daily snapshots, ${firstCoverage.from} → ${firstCoverage.to}.` : ""}
          </p>
          {months.length ? (
            <p className="t-lede is-narrow">
              Month by month:{" "}
              {months.map((m, i) => (
                <span key={m}>
                  {i ? " · " : ""}
                  <Link href={`/top-10/month/${m}`}>{formatMonth(m)}</Link>
                </span>
              ))}
            </p>
          ) : null}
        </div>
      </section>
      <div className="t-wrap t-review">
        {sources.map((meta) => {
          const got = boards.get(boardId(meta.key, primaryRegion(meta)));
          const items = got?.board.items.slice(0, 10) ?? [];
          return (
            <section key={meta.key} className="t-review-block" style={brandStyle(meta.color)}>
              <div className="t-review-head">
                <span className="t-board-icon">
                  <PlatformIcon source={meta.key} size={20} />
                </span>
                <h2>{meta.name}</h2>
                <Link href={`/top-10/${meta.key}`} className="t-side-link">
                  Live board <ArrowUpRight size={13} aria-hidden="true" />
                </Link>
              </div>
              {items.length ? (
                <ol className="t-review-list">
                  {items.map((i) => (
                    <li key={i.id}>
                      <span className="t-index-rank">{i.rank}</span>
                      <a className="t-review-title" href={i.url} target="_blank" rel="noopener noreferrer nofollow">
                        {i.title}
                      </a>
                      <span className="t-review-why">{i.why}</span>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="t-index-empty">No snapshots recorded for {year}.</p>
              )}
              {items.length ? <JsonLd data={itemListJsonLd(`Top 10 ${meta.name} — ${year}`, `${base}/top-10/review/${year}`, items)} /> : null}
            </section>
          );
        })}
      </div>
    </TrendShell>
  );
}
