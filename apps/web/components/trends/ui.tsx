/* eslint-disable @next/next/no-img-element -- remote thumbnails are rendered directly (lazy, sized) so the VPS never runs the image optimizer */
import Link from "next/link";
import { useId } from "react";
import { ArrowUpRight, Flame, MessageSquare } from "lucide-react";
import { formatCompact, formatFull, formatUtcTime, formatVnClock } from "../../lib/trends/format";
import { externalRel, formatMetricValue, getSourceMeta, TREND_SOURCES, type SourceMeta, type TrendBoard, type TrendItem, type TrendSource } from "../../lib/trends/types";
import { proxiedImg } from "../../lib/trends/img";
import { PlatformIcon } from "./platform-icon";
import { TickerGhost } from "./ticker-ghost";
import { UpdatedPulse } from "./client";
import { BoardFreshness } from "./freshness";
import { getDonateConfig } from "../../lib/donate";

const EXT = { target: "_blank", rel: "noopener noreferrer nofollow" } as const;

/** Outbound link props for an item: affiliate boards get rel="sponsored nofollow". */
function ext(meta: SourceMeta | undefined) {
  return { target: "_blank", rel: externalRel(meta) } as const;
}

/** The source meta with this board's own metric label (e.g. "Bán thêm 24h"). */
export function boardMeta(meta: SourceMeta, board: Pick<TrendBoard, "metricLabel">): SourceMeta {
  return board.metricLabel ? { ...meta, metricLabel: board.metricLabel } : meta;
}

/** Source line, fetch time (VN) and affiliate disclosure under boards that carry them. */
export function BoardSourceNote({ meta, board }: { meta: SourceMeta; board: TrendBoard }) {
  if (!board.attribution && !meta.affiliate) return null;
  if (!board.items.length) return null;
  return (
    <div className="t-board-src" lang={meta.lang}>
      {board.attribution ? (
        <p>
          {board.attribution}
          {board.fetchedAt ? ` Cập nhật lúc ${formatVnClock(board.fetchedAt)} (giờ VN).` : ""}
        </p>
      ) : null}
      {meta.affiliate ? <p className="t-aff-note">Link sản phẩm là link affiliate: SurgeIndex có thể nhận hoa hồng khi bạn mua, giá bạn trả không đổi. Hoa hồng không ảnh hưởng thứ hạng.</p> : null}
    </div>
  );
}

export function brandStyle(color: string): React.CSSProperties {
  return { "--brand": color } as React.CSSProperties;
}

/* ───────────────────────────── Shell ───────────────────────────── */

export function Logo() {
  const gradientId = `si-g-${useId().replace(/:/g, "")}`;
  return (
    <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden="true">
      <defs>
        <linearGradient id={gradientId} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#ff5a1f" />
          <stop offset=".55" stopColor="#ff2d6f" />
          <stop offset="1" stopColor="#8b6bff" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="30" height="30" rx="9" fill={`url(#${gradientId})`} />
      <path d="M7 21.5 12.2 16l3.6 3.4L24.5 10" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="24.5" cy="10" r="2.2" fill="#fff" />
    </svg>
  );
}

export function TrendHeader({ generatedAt }: { generatedAt?: string | null }) {
  return (
    <header className="t-header">
      <div className="t-header-inner">
        <Link href="/" className="t-brand" aria-label="SurgeIndex home">
          <Logo />
          <span className="t-brand-word">SurgeIndex</span>
        </Link>
        <nav className="t-nav" aria-label="Primary">
          <Link href="/">Live</Link>
          <Link href="/top-10">All boards</Link>
          {TREND_SOURCES.filter((s) => !s.comingSoon).map((s) => (
            <Link key={s.key} href={`/top-10/${s.key}`} className="t-nav-src" style={brandStyle(s.color)}>
              {s.short}
            </Link>
          ))}
          <Link href="/vn/stories">Surge Story</Link>
          <Link href="/methodology">Methodology</Link>
        </nav>
        <div className="t-header-meta">
          {generatedAt !== undefined ? <UpdatedPulse at={generatedAt} label="Snapshot" fallback={generatedAt ? formatUtcTime(generatedAt) : "pending"} /> : null}
        </div>
      </div>
    </header>
  );
}

export function TrendFooter() {
  const donate = getDonateConfig().enabled;
  return (
    <footer className="t-footer">
      <div className="t-wrap t-footer-grid">
        <div>
          <Link href="/" className="t-brand">
            <Logo />
            <span className="t-brand-word">SurgeIndex</span>
          </Link>
          <p className="t-footer-note">Public charts and feeds, checked hourly. Board order follows each source&apos;s stated method; Heat Score is a separate signal.</p>
        </div>
        <div className="t-footer-cols">
          <div>
            <span className="t-footer-label">Boards</span>
            {TREND_SOURCES.filter((s) => !s.comingSoon).map((s) => (
              <Link key={s.key} href={`/top-10/${s.key}`}>
                Top 10 {s.name}
              </Link>
            ))}
          </div>
          <div>
            <span className="t-footer-label">SurgeIndex</span>
            <Link href="/top-10">All boards</Link>
            <Link href="/vn/stories">Surge Story · VN</Link>
            <Link href="/vn/gui-tin" lang="vi">Gửi tin nóng</Link>
            {donate ? (
              <Link href="/vn/ung-ho" lang="vi">
                Ủng hộ SurgeIndex
              </Link>
            ) : null}
            <Link href="/about">About</Link>
            <Link href="/methodology">Methodology</Link>
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
          </div>
        </div>
      </div>
      <div className="t-wrap t-footer-bottom">
        <span>© {new Date().getFullYear()} SurgeIndex</span>
        <span>Data from public Google Trends, YouTube, Wikipedia, Reddit, Hacker News, GitHub, Amazon and eBay charts, Vietnamese news RSS feeds and the TikTok Shop affiliate feed (via AccessTrade). TikTok Shop product links are affiliate links. Not affiliated with any platform or publisher.</span>
      </div>
    </footer>
  );
}

export function TrendShell({ children, generatedAt }: { children: React.ReactNode; generatedAt?: string | null }) {
  return (
    <div className="t-root">
      <div className="t-bg" aria-hidden="true">
        <span className="t-orb t-orb-a" />
        <span className="t-orb t-orb-b" />
        <span className="t-orb t-orb-c" />
        <span className="t-grid" />
        <span className="t-noise" />
      </div>
      <a className="t-skip" href="#main">
        Skip to content
      </a>
      <TrendHeader generatedAt={generatedAt} />
      <main id="main" className="t-main">
        {children}
      </main>
      <TrendFooter />
    </div>
  );
}

/* ───────────────────────────── Atoms ───────────────────────────── */

export function Movement({ item }: { item: TrendItem }) {
  if (item.movement === "new") return <span className="t-move is-new" title="New on the board since the last refresh">NEW</span>;
  if (item.movement === "up" && item.prevRank) return <span className="t-move is-up" title={`Up from #${item.prevRank}`}><span aria-hidden="true">▲</span>{item.prevRank - item.rank}<span className="sr-only"> places up</span></span>;
  if (item.movement === "down" && item.prevRank) return <span className="t-move is-down" title={`Down from #${item.prevRank}`}><span aria-hidden="true">▼</span>{item.rank - item.prevRank}<span className="sr-only"> places down</span></span>;
  if (item.movement === "same") return <span className="t-move is-same" title="Same position as last refresh"><span aria-hidden="true">–</span><span className="sr-only">No change</span></span>;
  return null;
}

export function Sparkline({ history, width = 84, height = 26 }: { history: number[]; width?: number; height?: number }) {
  const pts = history.length ? history : [];
  const pad = 3;
  const x = (i: number) => (pts.length <= 1 ? width - pad : pad + (i * (width - pad * 2)) / (pts.length - 1));
  const y = (r: number) => pad + ((Math.min(Math.max(r, 1), 11) - 1) / 10) * (height - pad * 2);
  const d = pts.map((r, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(r).toFixed(1)}`).join(" ");
  const last = pts[pts.length - 1];
  const label = pts.length > 1 ? `Rank over the last ${pts.length} refreshes: ${pts.map((r) => (r > 10 ? "off" : `#${r}`)).join(", ")}` : "First appearance on this board";
  return (
    <svg className="t-spark" width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
      <line x1={pad} x2={width - pad} y1={y(1)} y2={y(1)} className="t-spark-top" />
      {pts.length > 1 ? (
        <>
          <path d={`${d} L${x(pts.length - 1).toFixed(1)} ${height} L${x(0).toFixed(1)} ${height} Z`} className="t-spark-fill" />
          <path d={d} className="t-spark-line" />
        </>
      ) : null}
      {last !== undefined ? <circle cx={x(pts.length - 1)} cy={y(last)} r="2.6" className="t-spark-dot" /> : null}
    </svg>
  );
}

export function HeatMeter({ value, large = false }: { value: number; large?: boolean }) {
  const tier = value >= 80 ? "blazing" : value >= 60 ? "hot" : value >= 40 ? "warm" : "mild";
  return (
    <span className={`t-heat is-${tier} ${large ? "is-large" : ""}`} title={`Heat Score ${value}/99 — based on board position, movement and available source signals; not a measured growth rate`}>
      <Flame size={large ? 15 : 12} aria-hidden="true" />
      <span className="t-heat-num">{value}</span>
      <span className="t-heat-bar" aria-hidden="true">
        <span style={{ width: `${Math.max(4, value)}%` }} />
      </span>
      <span className="sr-only">Heat Score</span>
    </span>
  );
}

export function Thumb({ item, meta, size = "sm" }: { item: TrendItem; meta: SourceMeta; size?: "sm" | "md" | "lg" }) {
  if (item.thumbnail) {
    return (
      <span className={`t-thumb is-${size}`}>
        <img src={proxiedImg(item.thumbnail)} alt={item.title} loading="lazy" decoding="async" referrerPolicy="no-referrer" width={size === "lg" ? 176 : size === "md" ? 112 : 48} height={size === "lg" ? 99 : size === "md" ? 63 : 48} />
      </span>
    );
  }
  const label = (item.subtitle ?? item.title).replace(/^r\//, "").replace(/^www\./, "");
  return (
    <span className={`t-thumb is-${size} is-mono`} style={brandStyle(meta.color)} aria-hidden="true">
      <PlatformIcon source={meta.key} size={size === "sm" ? 14 : 18} />
      {size !== "sm" ? <span>{label.slice(0, 18)}</span> : null}
    </span>
  );
}

function metricText(item: TrendItem, meta: SourceMeta): { value: string; label: string } | null {
  if (item.metric === null) return item.comments ? { value: formatCompact(item.comments), label: "comments" } : null;
  return { value: formatMetricValue(meta, formatCompact(item.metric)), label: meta.metricLabel };
}

/* ───────────────────────────── Rows ───────────────────────────── */

export function CompactRow({ item, meta }: { item: TrendItem; meta: SourceMeta }) {
  const metric = metricText(item, meta);
  return (
    <li className="t-crow" style={{ "--i": item.rank } as React.CSSProperties}>
      <span className={`t-crank ${item.rank <= 3 ? "is-podium" : ""}`}>{item.rank}</span>
      <Thumb item={item} meta={meta} />
      <div className="t-crow-body">
        <a className="t-crow-title" href={item.url} {...ext(meta)}>
          {item.title}
        </a>
        <span className="t-crow-why">{item.why}</span>
      </div>
      <div className="t-crow-side">
        {metric ? (
          <span className="t-metric">
            <strong>{metric.value}</strong>
            <span>{metric.label}</span>
          </span>
        ) : null}
        <span className="t-crow-sub">
          <Movement item={item} />
          <Sparkline history={item.rankHistory} width={56} height={18} />
        </span>
      </div>
    </li>
  );
}

export function FullRow({ item, meta, idPrefix = meta.key }: { item: TrendItem; meta: SourceMeta; idPrefix?: string }) {
  const metric = metricText(item, meta);
  const longSubtitle = (item.subtitle?.length ?? 0) > 48;
  return (
    <li className="t-frow" id={`rank-${idPrefix}-${item.rank}`} style={{ "--i": item.rank } as React.CSSProperties}>
      <div className="t-frow-rank">
        <span className={`t-numeral ${item.rank === 1 ? "is-first" : ""}`}>{String(item.rank).padStart(2, "0")}</span>
        <Movement item={item} />
      </div>
      <Thumb item={item} meta={meta} size="lg" />
      <div className="t-frow-body">
        <div className="t-frow-kicker">
          {item.subtitle && !longSubtitle ? <span>{item.subtitle}</span> : null}
          {item.author && item.author !== item.subtitle ? <span>{item.author}</span> : null}
        </div>
        <h3 className="t-frow-title">
          <a href={item.url} {...ext(meta)}>
            {item.title}
            <ArrowUpRight size={16} aria-hidden="true" className="t-ext" />
          </a>
        </h3>
        {longSubtitle ? <p className="t-desc">{item.subtitle}</p> : null}
        <p className="t-why">
          <Flame size={13} aria-hidden="true" />
          <span>{item.why}</span>
        </p>
        {item.context ? (
          <p className="t-context">
            In the news:{" "}
            {item.contextUrl ? (
              <a href={item.contextUrl} {...EXT}>
                {item.context}
              </a>
            ) : (
              item.context
            )}
          </p>
        ) : null}
        {item.sources?.length ? (
          <ul className="t-news-srcs" aria-label="Các bài gốc">
            {item.sources.slice(0, 8).map((s) => (
              <li key={s.url}>
                <a href={s.url} {...EXT} title={s.title}>
                  {s.outlet}
                  <ArrowUpRight size={11} aria-hidden="true" />
                </a>
              </li>
            ))}
            {item.sources.length > 8 ? <li className="is-more">+{item.sources.length - 8}</li> : null}
          </ul>
        ) : null}
        <div className="t-frow-foot">
          {(item.sources?.length ? [] : item.tags ?? []).slice(0, 3).map((t) => (
            <span key={t} className="t-tag">
              {t}
            </span>
          ))}
          {item.discussionUrl && item.discussionUrl !== item.url ? (
            <a className="t-tag is-link" href={item.discussionUrl} {...EXT}>
              <MessageSquare size={12} aria-hidden="true" /> {item.comments ? `${formatCompact(item.comments)} comments` : meta.discussionLabel ?? "Discussion"}
            </a>
          ) : null}
        </div>
      </div>
      <div className="t-frow-stats">
        {metric ? (
          <span className="t-metric is-large" title={item.metric !== null ? `${formatFull(item.metric)} ${meta.metricLabel}` : undefined}>
            <strong>{metric.value}</strong>
            <span>{metric.label}</span>
          </span>
        ) : null}
        <HeatMeter value={item.heat} large />
        <Sparkline history={item.rankHistory} />
      </div>
    </li>
  );
}

/* ───────────────────────────── Boards ───────────────────────────── */

export function StatusChip({ board, showTime = false, archive = false, compact = false }: { board: TrendBoard; showTime?: boolean; archive?: boolean; compact?: boolean }) {
  // Pass the server render time through to the client for consistent hydration.
  // eslint-disable-next-line react-hooks/purity
  return <BoardFreshness board={{ status: board.status, fetchedAt: board.fetchedAt, note: board.note }} serverNow={Date.now()} showTime={showTime} archive={archive} compact={compact} />;
}

export function ComingSoon({ meta, note }: { meta: SourceMeta; note?: string }) {
  return (
    <div className="t-soon" style={brandStyle(meta.color)}>
      <span className="t-soon-icon">
        <PlatformIcon source={meta.key} size={28} />
      </span>
      <strong>{meta.lang === "vi" ? `Board ${meta.name} sắp ra mắt` : `${meta.name} Top 10 is coming soon`}</strong>
      <p lang={meta.lang}>{meta.lang === "vi" ? "Board đang được kết nối với nguồn dữ liệu chính thức. Trong lúc chờ, board để trống chứ không hiển thị dữ liệu giả." : meta.key === "x" ? "Real-time X trends need the paid X API. We will switch this board on in a later phase — no placeholder data in the meantime." : meta.key === "shopee" ? "Shopee Vietnam does not publish a public best-seller feed we can read reliably. We will switch this board on once there is one — no placeholder data in the meantime." : "We are connecting the official chart. Until then this board stays empty rather than showing anything made up."}</p>
      {note && meta.key !== "x" && meta.key !== "shopee" ? <span className="t-soon-note">{note}</span> : null}
    </div>
  );
}

export function BoardCard({ meta, boards }: { meta: SourceMeta; boards: TrendBoard[] }) {
  const multi = meta.regions.length > 1;
  return (
    <section id={`board-${meta.key}`} className="t-board" style={brandStyle(meta.color)} aria-labelledby={`board-${meta.key}-title`}>
      <div className="t-board-glow" aria-hidden="true" />
      <header className="t-board-head">
        <span className="t-board-icon">
          <PlatformIcon source={meta.key} size={18} />
        </span>
        <div className="t-board-titles">
          <h2 id={`board-${meta.key}-title`}>{meta.name}</h2>
          {boards.map((b) => (
            <span key={b.id} className="t-board-region" data-only={multi ? b.region : undefined}>
              {meta.regionLabels[b.region] ?? "Global"}
              {!multi ? <span className="t-global-hint"> · {b.region === "vn" ? "Vietnam only" : "global only"}</span> : null}
            </span>
          ))}
        </div>
        <div className="t-board-status">
          {boards.map((b) => (
            <span key={b.id} data-only={multi ? b.region : undefined}>
              <StatusChip board={b} showTime />
            </span>
          ))}
        </div>
      </header>
      {boards.map((b) => (
        <div key={b.id} data-only={multi ? b.region : undefined} className="t-board-body">
          {b.items.length ? (
            <ol className="t-clist">
              {b.items.slice(0, 10).map((item) => (
                <CompactRow key={item.id} item={item} meta={boardMeta(meta, b)} />
              ))}
            </ol>
          ) : b.status === "soon" ? (
            <ComingSoon meta={meta} note={b.note} />
          ) : (
            <div className="t-soon" style={brandStyle(meta.color)}>
              <strong>This board is catching its breath</strong>
              <p>The last refresh could not reach {meta.name}. It will retry at the next hourly run.</p>
            </div>
          )}
          {b.status === "stale" && b.fetchedAt ? <p className="t-board-note">Showing the last successful snapshot; the latest refresh failed.</p> : null}
          <BoardSourceNote meta={meta} board={b} />
        </div>
      ))}
      {!meta.comingSoon ? (
        <footer className="t-board-foot">
          <Link href={`/top-10/${meta.key}`} className="t-board-link">
            Full {meta.short} Top 10 with heat &amp; history <ArrowUpRight size={14} aria-hidden="true" />
          </Link>
        </footer>
      ) : null}
    </section>
  );
}

/* ───────────────────────────── Ticker ───────────────────────────── */

export interface TickerEntry {
  item: TrendItem;
  source: TrendSource;
  region: string;
  board: TrendBoard;
}

export function Ticker({ entries, serverNow = 0 }: { entries: TickerEntry[]; serverNow?: number }) {
  if (!entries.length) return null;
  // eslint-disable-next-line react-hooks/purity -- captured once per server render so HTML and hydration agree
  const now = serverNow || Date.now();
  const track = (hidden: boolean) => (
    <ul className="t-ticker-track" aria-hidden={hidden || undefined}>
      {entries.map(({ item, source, region, board }) => {
        const meta = getSourceMeta(source)!;
        return (
          <li key={`${source}-${region}-${item.id}`} style={brandStyle(meta.color)}>
            <span className="t-ticker-src">
              <PlatformIcon source={source} size={13} />
              {meta.short}
              {region !== "global" ? <em>{region.toUpperCase()}</em> : null}
            </span>
            <StatusChip board={board} showTime />
            <span className="t-ticker-one">#{item.rank}</span>
            <a href={item.url} tabIndex={hidden ? -1 : undefined} {...ext(meta)}>
              {item.title}
            </a>
            {item.metric !== null ? <span className="t-ticker-metric">{formatMetricValue(meta, formatCompact(item.metric))} {meta.metricLabel}</span> : null}
          </li>
        );
      })}
    </ul>
  );
  return (
    <div className="t-ticker" role="region" aria-label="Top three on each platform; each source shows its update status">
      <span className="t-ticker-label">
        <span className="t-pulse-dot" aria-hidden="true" /> Latest boards
      </span>
      <div className="t-ticker-viewport">
        <div className="t-ticker-move">
          {track(false)}
          <TickerGhost serverNow={now} entries={entries.map(({ item, source, region, board }) => ({ item, source, region, board: { status: board.status, fetchedAt: board.fetchedAt, note: board.note } }))} />
        </div>
      </div>
    </div>
  );
}

/* ───────────────────────────── SEO ───────────────────────────── */

export function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

export function itemListJsonLd(name: string, url: string, items: TrendItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    url,
    numberOfItems: items.length,
    itemListOrder: "https://schema.org/ItemListOrderAscending",
    itemListElement: items.map((i) => ({ "@type": "ListItem", position: i.rank, name: i.title, url: i.url })),
  };
}

/**
 * Dataset markup for archive/rollup pages: each daily snapshot is a small
 * dataset, downloadable as JSON through the public trends API.
 */
export function datasetJsonLd(name: string, url: string, description: string, temporalCoverage: string, apiUrl: string) {
  return {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name,
    url,
    description,
    temporalCoverage,
    isAccessibleForFree: true,
    creator: { "@type": "Organization", name: "SurgeIndex", url: "https://surgeindex.lol" },
    distribution: { "@type": "DataDownload", encodingFormat: "application/json", contentUrl: apiUrl },
  };
}
