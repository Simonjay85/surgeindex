import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { PlatformIcon } from "../../../../../components/trends/platform-icon";
import { brandStyle, JsonLd, TrendShell } from "../../../../../components/trends/ui";
import { formatMonth, getMonthBoards, isArchiveMonth, listArchiveMonths } from "../../../../../lib/trends/monthly";
import { boardId, TREND_SOURCES } from "../../../../../lib/trends/types";

export const revalidate = 1800;

export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: Promise<{ month: string }> }): Promise<Metadata> {
  const { month } = await params;
  if (!isArchiveMonth(month)) return {};
  const label = formatMonth(month);
  const title = `Top 10 of ${label} — every board`;
  const description = `The biggest trends of ${label} across every SurgeIndex board — Google Trends, YouTube, Wikipedia, Reddit, Hacker News, GitHub, Amazon, eBay, TikTok Shop — rolled up from daily snapshots.`;
  return {
    title,
    description,
    alternates: { canonical: `/top-10/month/${month}` },
    openGraph: { title: `${title} · SurgeIndex`, description, type: "article", url: `/top-10/month/${month}`, images: [{ url: "/opengraph-image.png", width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title: `${title} · SurgeIndex`, description, images: ["/opengraph-image.png"] },
  };
}

export default async function MonthHubPage({ params }: { params: Promise<{ month: string }> }) {
  const { month } = await params;
  if (!isArchiveMonth(month)) notFound();
  const months = await listArchiveMonths();
  if (!months.includes(month)) notFound();
  const label = formatMonth(month);
  const boards = await getMonthBoards(month, TREND_SOURCES.filter((s) => !s.comingSoon));
  const idx = months.indexOf(month);
  const newer = idx > 0 ? months[idx - 1]! : null;
  const older = idx >= 0 ? months[idx + 1] ?? null : null;
  const base = (process.env.NEXT_PUBLIC_APP_URL ?? "https://surgeindex.lol").replace(/\/$/, "");
  return (
    <TrendShell>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "SurgeIndex", item: `${base}/` },
            { "@type": "ListItem", position: 2, name: "Top 10", item: `${base}/top-10` },
            { "@type": "ListItem", position: 3, name: label, item: `${base}/top-10/month/${month}` },
          ],
        }}
      />
      <section className="t-hero is-compact">
        <div className="t-wrap">
          <nav className="t-crumbs" aria-label="Breadcrumb">
            <Link href="/">SurgeIndex</Link>
            <span aria-hidden="true">/</span>
            <Link href="/top-10">Top 10</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{label}</span>
          </nav>
          <span className="t-kicker">Monthly roundup</span>
          <h1 className="t-display is-medium">
            Top 10 of <em>{label}</em>
          </h1>
          <p className="t-lede">Every board&apos;s month in one place — ranked by days on the daily Top 10 and best position, not by single-day spikes.</p>
        </div>
      </section>
      <div className="t-wrap t-index-grid">
        {TREND_SOURCES.filter((s) => !s.comingSoon && s.regions.some((region) => boards.has(boardId(s.key, region)))).map((meta) => {
          const tops = meta.regions.map((r) => boards.get(boardId(meta.key, r))).filter((b): b is NonNullable<typeof b> => Boolean(b));
          const primary = tops[0];
          const top = primary?.board.items.slice(0, 3) ?? [];
          return (
            <Link key={meta.key} href={`/top-10/${meta.key}/month/${month}`} className="t-index-card" style={brandStyle(meta.color)}>
              <div className="t-board-glow" aria-hidden="true" />
              <div className="t-index-head">
                <span className="t-board-icon">
                  <PlatformIcon source={meta.key} size={20} />
                </span>
              </div>
              <h2>{meta.name}</h2>
              <p>{meta.tagline}</p>
              {top.length ? (
                <ol>
                  {top.map((i) => (
                    <li key={i.id}>
                      <span className="t-index-rank">{i.rank}</span>
                      <span className="t-index-title">{i.title}</span>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="t-index-empty">No daily snapshots this month.</p>
              )}
              <span className="t-index-cta">
                {label} on {meta.name} <ArrowUpRight size={14} aria-hidden="true" />
              </span>
            </Link>
          );
        })}
      </div>
      <div className="t-wrap">
        <nav className="t-daynav" aria-label="Month navigation">
          {older ? (
            <Link href={`/top-10/month/${older}`}>
              <ArrowLeft size={15} aria-hidden="true" /> {formatMonth(older)}
            </Link>
          ) : (
            <span />
          )}
          <Link href="/top-10/month" className="is-center">
            All months
          </Link>
          {newer ? (
            <Link href={`/top-10/month/${newer}`}>
              {formatMonth(newer)} <ArrowRight size={15} aria-hidden="true" />
            </Link>
          ) : (
            <span />
          )}
        </nav>
      </div>
    </TrendShell>
  );
}
