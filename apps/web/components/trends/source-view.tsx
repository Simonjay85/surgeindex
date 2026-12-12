import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight, CalendarDays, Code2, LineChart } from "lucide-react";
import { formatLongDate, formatShortDate, formatUtcTime } from "../../lib/trends/format";
import { TREND_SOURCES, type SourceMeta, type TrendBoard, type TrendSource } from "../../lib/trends/types";
import { RELATED_BOARDS } from "../../lib/trends/related";
import { RegionScope, RegionToggle } from "./client";
import { PlatformIcon } from "./platform-icon";
import { CopyCaption } from "../share/copy-caption";
import { boardMeta, BoardSourceNote, brandStyle, ComingSoon, FullRow, StatusChip } from "./ui";

const ORDER_EXPLANATION: Partial<Record<SourceMeta["key"], string>> = {
  "google-trends": "SurgeIndex sorts Google Trends entries by the reported search-volume bucket, then recency.",
  news: "SurgeIndex groups related articles and sorts stories by the number of outlets and recency.",
  youtube: "Positions follow YouTube's Most Popular chart for the selected region.",
  wikipedia: "Positions follow the Wikimedia most-read list after non-article pages and obvious bot spikes are filtered.",
  reddit: "Positions follow Reddit's r/all hot listing.",
  hackernews: "Positions follow the Hacker News top-stories listing.",
  github: "Positions follow GitHub's daily trending list.",
  amazon: "Positions combine Amazon department charts: Movers & Shakers by rank gain when available, otherwise Best Sellers interleaved by department rank.",
  ebay: "Positions follow eBay's Trending Deals page.",
  "tiktok-shop": "SurgeIndex ranks by units sold over approximately 24 hours when enough history exists; otherwise it ranks by cumulative units sold. See the source note below the board for the current basis. Affiliate commission does not affect the order.",
};

export interface SourceViewProps {
  meta: SourceMeta;
  boards: TrendBoard[];
  generatedAt: string | null;
  archiveDates: string[];
  /** When set, the page is the archive for this UTC date. */
  archiveDate?: string;
  /** Current-day snapshots are still filling and should not be called final. */
  archiveIsCurrentDay?: boolean;
  prevDate?: string | null;
  nextDate?: string | null;
  /** Data-driven "trend watch" lines (from lib/trends/commentary). */
  commentary?: string[];
  /** Sources with items in this archive day's snapshot (for same-day links). */
  sameDaySources?: TrendSource[];
  /** Sources with current items on the live snapshot. */
  availableSources?: TrendSource[];
  /** Absolute site base ("https://surgeindex.lol") for share/embed copy. */
  siteBase?: string;
  /** Rendered at the end of the main column (explainer sections, FAQ). */
  below?: React.ReactNode;
}

export function SourceView({ meta, boards, generatedAt, archiveDates, archiveDate, archiveIsCurrentDay = false, prevDate, nextDate, commentary, sameDaySources, availableSources, siteBase, below }: SourceViewProps) {
  const multi = meta.regions.length > 1 && boards.length > 1;
  const latestMonth = archiveDates[0]?.slice(0, 7);
  const latestYear = archiveDates[0]?.slice(0, 4);
  const canonicalPath = `/top-10/${meta.key}${archiveDate ? `/${archiveDate}` : ""}`;
  const pageUrl = siteBase ? `${siteBase}${canonicalPath}` : null;
  const linkedSources = archiveDate ? sameDaySources ?? [] : availableSources ?? [];
  const related = (RELATED_BOARDS[meta.key] ?? []).filter((rel) => {
    const source = TREND_SOURCES.find((candidate) => candidate.key === rel.key);
    return source && !source.comingSoon && linkedSources.includes(source.key);
  });
  const embedCode = siteBase ? `<iframe src="${siteBase}/embed/top-10/${meta.key}" width="100%" height="460" style="border:0;max-width:480px" loading="lazy" title="SurgeIndex Top 10 — ${meta.name}"></iframe>` : null;
  const shareText = `Top 10 ${meta.name} — live rankings on SurgeIndex`;
  const title = archiveDate ? (
    <>
      Top 10 on {meta.name},
      <br />
      <em>{formatLongDate(archiveDate)}</em>
    </>
  ) : (
    <>
      Latest Top 10 on <em>{meta.name}</em>
    </>
  );
  return (
    <RegionScope>
      <section className="t-src-hero" style={brandStyle(meta.color)}>
        <div className="t-src-glow" aria-hidden="true" />
        <span className="t-src-watermark" aria-hidden="true">
          <PlatformIcon source={meta.key} size={420} />
        </span>
        <div className="t-wrap">
          <nav className="t-crumbs" aria-label="Breadcrumb">
            <Link href="/">SurgeIndex</Link>
            <span aria-hidden="true">/</span>
            <Link href="/top-10">Top 10</Link>
            <span aria-hidden="true">/</span>
            {archiveDate ? (
              <>
                <Link href={`/top-10/${meta.key}`}>{meta.name}</Link>
                <span aria-hidden="true">/</span>
                <span aria-current="page">{archiveDate}</span>
              </>
            ) : (
              <span aria-current="page">{meta.name}</span>
            )}
          </nav>
          <div className="t-src-head">
            <span className="t-src-icon">
              <PlatformIcon source={meta.key} size={34} />
            </span>
            <div>
              <span className="t-kicker">{archiveDate ? archiveIsCurrentDay ? "Daily snapshot" : "Daily archive" : meta.tagline}</span>
              <h1 className="t-src-title">{title}</h1>
            </div>
          </div>
          <p className="t-lede is-narrow">{meta.description}</p>
          <div className="t-src-meta">
            {archiveDate ? (
              <span className="t-pill">
                <CalendarDays size={14} aria-hidden="true" /> {archiveIsCurrentDay ? "Snapshot so far today" : "Last recorded snapshot of the day"}{generatedAt ? ` · ${formatUtcTime(generatedAt)}` : ""}
              </span>
            ) : null}
            {boards.map((b) => (
              <span key={b.id} data-only={multi ? b.region : undefined}>
                <StatusChip board={b} showTime archive={Boolean(archiveDate)} />
              </span>
            ))}
            {multi ? <RegionToggle /> : null}
          </div>
        </div>
      </section>

      <div className="t-wrap t-src-layout">
        <div className="t-src-main">
          {commentary?.length ? (
            <section className="t-watch" style={brandStyle(meta.color)} aria-label={archiveDate ? "How the day moved" : "Trend watch"}>
              <h2 className="t-watch-title">
                <LineChart size={15} aria-hidden="true" /> {archiveDate ? "How the day moved" : "Trend watch"}
              </h2>
              <ul className="t-watch-list" lang={meta.lang}>
                {commentary.map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
              </ul>
            </section>
          ) : null}
          {boards.map((b) => (
            <div key={b.id} data-only={multi ? b.region : undefined}>
              {multi ? <h2 className="t-src-region">{meta.regionLabels[b.region]}</h2> : null}
              {b.items.length ? (
                <ol className="t-flist" style={brandStyle(meta.color)}>
                  {b.items.map((item) => (
                    <FullRow key={item.id} item={item} meta={boardMeta(meta, b)} idPrefix={b.id} />
                  ))}
                </ol>
              ) : b.status === "soon" ? (
                <ComingSoon meta={meta} note={b.note} />
              ) : (
                <div className="t-soon" style={brandStyle(meta.color)}>
                  <strong>No data for this board {archiveDate ? "on this day" : "yet"}</strong>
                  <p>{archiveDate ? "This board was not available when the day closed." : `The last refresh could not reach ${meta.name}. It retries every hour.`}</p>
                </div>
              )}
              {b.status === "stale" && b.fetchedAt ? <p className="t-board-note">The latest refresh failed; showing the last successful snapshot.</p> : null}
              <BoardSourceNote meta={meta} board={b} />
            </div>
          ))}
          {archiveDate ? (
            <nav className="t-daynav" aria-label="Archive navigation">
              {prevDate ? (
                <Link href={`/top-10/${meta.key}/${prevDate}`}>
                  <ArrowLeft size={15} aria-hidden="true" /> {formatShortDate(prevDate)}
                </Link>
              ) : (
                <span />
              )}
              <Link href={`/top-10/${meta.key}`} className="is-center">
                Live board
              </Link>
              {nextDate ? (
                <Link href={`/top-10/${meta.key}/${nextDate}`}>
                  {formatShortDate(nextDate)} <ArrowRight size={15} aria-hidden="true" />
                </Link>
              ) : (
                <span />
              )}
            </nav>
          ) : null}
          {below}
        </div>

        <aside className="t-src-side">
          <div className="t-side-card">
            <h2>How this board is ranked</h2>
            <p>{ORDER_EXPLANATION[meta.key] ?? "This board's positions follow the available source data."}</p>
            <p>Heat Score is separate from position. It combines position, rank movement and an available source-specific growth signal or proxy. When the source has no growth signal, the score uses position and movement only.</p>
            <Link href="/methodology" className="t-side-link">
              Methodology <ArrowUpRight size={13} aria-hidden="true" />
            </Link>
          </div>
          {related.length ? (
            <div className="t-side-card">
              <h2>Related boards</h2>
              <ul className="t-otherboards">
                {related.map((rel) => {
                  const s = TREND_SOURCES.find((x) => x.key === rel.key);
                  if (!s) return null;
                  return (
                    <li key={rel.key}>
                      <Link href={`/top-10/${s.key}${archiveDate ? `/${archiveDate}` : ""}`} style={brandStyle(s.color)}>
                        <PlatformIcon source={s.key} size={14} /> {s.name}
                      </Link>
                      <span className="t-rel-note">{rel.note}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}
          {archiveDate && sameDaySources?.length ? (
            <div className="t-side-card">
              <h2>This day on other boards</h2>
              <ul className="t-otherboards">
                {sameDaySources
                  .filter((k) => k !== meta.key)
                  .map((k) => {
                    const s = TREND_SOURCES.find((x) => x.key === k);
                    if (!s) return null;
                    return (
                      <li key={k}>
                        <Link href={`/top-10/${s.key}/${archiveDate}`} style={brandStyle(s.color)}>
                          <PlatformIcon source={s.key} size={14} /> {s.name}
                        </Link>
                      </li>
                    );
                  })}
              </ul>
            </div>
          ) : null}
          {archiveDates.length ? (
            <div className="t-side-card">
              <h2>Daily archive</h2>
              <ul className="t-archive">
                {archiveDates.slice(0, 14).map((d) => (
                  <li key={d}>
                    <Link href={`/top-10/${meta.key}/${d}`} aria-current={d === archiveDate ? "page" : undefined}>
                      <span>{formatShortDate(d)}</span>
                      <span className="t-archive-year">{d.slice(0, 4)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {latestMonth ? (
            <div className="t-side-card">
              <h2>Roundups</h2>
              <ul className="t-otherboards">
                {!meta.comingSoon ? (
                  <li>
                    <Link href={`/top-10/${meta.key}/month`}>Latest monthly roundup for {meta.name}</Link>
                  </li>
                ) : null}
                <li>
                  <Link href={`/top-10/month/${latestMonth}`}>All boards this month</Link>
                </li>
                {latestYear ? (
                  <li>
                    <Link href={`/top-10/review/${latestYear}`}>Year in review {latestYear}</Link>
                  </li>
                ) : null}
              </ul>
            </div>
          ) : null}
          {pageUrl ? (
            <div className="t-side-card">
              <h2>Share this board</h2>
              <div className="t-share-row">
                <CopyCaption text={pageUrl} labels={{ copy: "Copy link", copied: "Copied" }} />
                <a
                  className="t-share-btn"
                  href={`https://twitter.com/intent/tweet?${new URLSearchParams({ text: shareText, url: pageUrl }).toString()}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Post on X
                </a>
              </div>
              {!archiveDate && embedCode ? (
                <div className="t-embed">
                  <p className="t-embed-hint">
                    <Code2 size={13} aria-hidden="true" /> Embed the live board
                  </p>
                  <textarea id="si-embed-code" className="t-embed-code" readOnly rows={4} value={embedCode} />
                  <CopyCaption text={embedCode} labels={{ copy: "Copy embed code", copied: "Copied" }} />
                </div>
              ) : null}
            </div>
          ) : null}
          <div className="t-side-card">
            <h2>Other boards</h2>
            <ul className="t-otherboards">
              {TREND_SOURCES.filter((s) => s.key !== meta.key && !s.comingSoon && linkedSources.includes(s.key)).map((s) => (
                <li key={s.key}>
                  <Link href={`/top-10/${s.key}`} style={brandStyle(s.color)}>
                    <PlatformIcon source={s.key} size={14} /> {s.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </RegionScope>
  );
}
