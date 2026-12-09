import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight, CalendarDays } from "lucide-react";
import { boardId, TREND_SOURCES, type SourceMeta, type TrendBoard } from "../../lib/trends/types";
import { formatMonth, type MonthCoverage } from "../../lib/trends/monthly";
import { RELATED_BOARDS } from "../../lib/trends/related";
import { PlatformIcon } from "./platform-icon";
import { boardMeta, brandStyle, FullRow, TrendShell } from "./ui";

export interface MonthViewProps {
  meta: SourceMeta;
  boards: TrendBoard[];
  month: string;
  coverage: MonthCoverage | null;
  months: string[];
  generatedAt: string | null;
  /** "month" | "year" — labels and wording for a full-year rollup. */
  period?: "month" | "year";
  periodLabel?: string;
  availableBoardKeys?: string[];
}

/** Monthly/yearly roundup for one source: ranked rollup + month navigation. */
export function MonthView({ meta, boards, month, coverage, months, generatedAt, period = "month", periodLabel, availableBoardKeys = [] }: MonthViewProps) {
  const label = periodLabel ?? formatMonth(month);
  const idx = months.indexOf(month);
  const newer = idx > 0 ? months[idx - 1]! : null;
  const older = idx >= 0 ? months[idx + 1] ?? null : null;
  return (
    <TrendShell generatedAt={generatedAt}>
      <section className="t-src-hero" style={brandStyle(meta.color)}>
        <div className="t-src-glow" aria-hidden="true" />
        <div className="t-wrap">
          <nav className="t-crumbs" aria-label="Breadcrumb">
            <Link href="/">SurgeIndex</Link>
            <span aria-hidden="true">/</span>
            <Link href="/top-10">Top 10</Link>
            <span aria-hidden="true">/</span>
            <Link href={`/top-10/${meta.key}`}>{meta.name}</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{label}</span>
          </nav>
          <div className="t-src-head">
            <span className="t-src-icon">
              <PlatformIcon source={meta.key} size={34} />
            </span>
            <div>
              <span className="t-kicker">{period === "year" ? "Year in review" : "Monthly roundup"}</span>
              <h1 className="t-src-title">
                Top 10 on {meta.name},
                <br />
                <em>{label}</em>
              </h1>
            </div>
          </div>
          <p className="t-lede is-narrow">
            The biggest {meta.name} trends of {label}, rolled up from {coverage ? `${coverage.days} daily Top 10 snapshots (${coverage.from} → ${coverage.to})` : "the daily Top 10 snapshots"}. Rank is scored by days on the board and best position — persistent leaders beat one-day spikes.
          </p>
        </div>
      </section>

      <div className="t-wrap t-src-layout">
        <div className="t-src-main">
          {boards.map((b) => (
            <div key={b.id} data-only={meta.regions.length > 1 ? b.region : undefined}>
              {meta.regions.length > 1 ? <h2 className="t-src-region">{meta.regionLabels[b.region]}</h2> : null}
              {b.items.length ? (
                <ol className="t-flist" style={brandStyle(meta.color)}>
                  {b.items.map((item) => (
                    <FullRow key={item.id} item={item} meta={boardMeta(meta, b)} idPrefix={b.id} />
                  ))}
                </ol>
              ) : (
                <div className="t-soon" style={brandStyle(meta.color)}>
                  <strong>No daily snapshots for {label} yet</strong>
                  <p>This board had no recorded data in this period. Live rankings are on the current board.</p>
                </div>
              )}
            </div>
          ))}
          <nav className="t-daynav" aria-label="Roundup navigation">
            {older ? (
              <Link href={`/top-10/${meta.key}/month/${older}`}>
                <ArrowLeft size={15} aria-hidden="true" /> {formatMonth(older)}
              </Link>
            ) : (
              <span />
            )}
            <Link href={`/top-10/month/${month}`} className="is-center">
              All boards · {label}
            </Link>
            {newer ? (
              <Link href={`/top-10/${meta.key}/month/${newer}`}>
                {formatMonth(newer)} <ArrowRight size={15} aria-hidden="true" />
              </Link>
            ) : (
              <Link href={`/top-10/${meta.key}`}>
                Live board <ArrowRight size={15} aria-hidden="true" />
              </Link>
            )}
          </nav>
        </div>

        <aside className="t-src-side">
          <div className="t-side-card">
            <h2>How this {period === "year" ? "year" : "month"} is ranked</h2>
            <p>Each daily Top 10 contributes points: an item earns (11 − its rank) for every day it appears. The month&apos;s #1 is the item that spent the most time near the top — not the biggest single-day spike.</p>
            <p>Per item, the note under the title shows how many days it charted and its best daily position.</p>
            <Link href="/methodology" className="t-side-link">
              Methodology <ArrowUpRight size={13} aria-hidden="true" />
            </Link>
          </div>
          {months.length ? (
            <div className="t-side-card">
              <h2>{period === "year" ? "Months covered" : "Other months"}</h2>
              <ul className="t-archive">
                {months.slice(0, 12).map((m) => (
                  <li key={m}>
                    <Link href={`/top-10/${meta.key}/month/${m}`} aria-current={m === month ? "page" : undefined}>
                      <span>{formatMonth(m)}</span>
                      <span className="t-archive-year">{m.slice(0, 4)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {RELATED_BOARDS[meta.key]?.some((rel) => availableBoardKeys.some((id) => id === rel.key || id.startsWith(`${rel.key}-`))) ? (
            <div className="t-side-card">
              <h2>Related boards</h2>
              <ul className="t-otherboards">
                {RELATED_BOARDS[meta.key]!.map((rel) => {
                  const s = TREND_SOURCES.find((x) => x.key === rel.key);
                  if (!s || !s.regions.some((region) => availableBoardKeys.includes(boardId(s.key, region)))) return null;
                  return (
                    <li key={rel.key}>
                      <Link href={`/top-10/${s.key}/month/${month}`} style={brandStyle(s.color)}>
                        <PlatformIcon source={s.key} size={14} /> {s.name}
                      </Link>
                      <span className="t-rel-note">{rel.note}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}
          <div className="t-side-card">
            <h2>Other boards</h2>
            <ul className="t-otherboards">
              {TREND_SOURCES.filter((s) => s.key !== meta.key && !s.comingSoon && s.regions.some((region) => availableBoardKeys.includes(boardId(s.key, region)))).map((s) => (
                <li key={s.key}>
                  <Link href={`/top-10/${s.key}/month/${month}`} style={brandStyle(s.color)}>
                    <PlatformIcon source={s.key} size={14} /> {s.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div className="t-side-card">
            <h2>
              <CalendarDays size={14} aria-hidden="true" /> Today
            </h2>
            <ul className="t-otherboards">
              <li>
                <Link href={`/top-10/${meta.key}`}>Live {meta.name} board</Link>
              </li>
              <li>
                <Link href="/top-10">All boards</Link>
              </li>
            </ul>
          </div>
        </aside>
      </div>
    </TrendShell>
  );
}
