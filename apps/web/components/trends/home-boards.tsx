"use client";
/* eslint-disable @next/next/no-img-element -- remote thumbnails are rendered directly (lazy, sized) via the /img/ proxy */

// Client-side replica of the homepage board grid. Rendering this section
// client-side keeps the ~300 CompactRow element trees out of the RSC payload;
// only the (already top-N-sliced) item data crosses the wire. Markup, classes
// and data-only region filtering are identical to the server BoardCard.

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { formatCompact, formatVnClock } from "../../lib/trends/format";
import { proxiedImg } from "../../lib/trends/img";
import { externalRel, formatMetricValue, type SourceMeta, type TrendBoard, type TrendItem } from "../../lib/trends/types";
import { BoardFreshness } from "./freshness";
import { PlatformIcon } from "./platform-icon";

function brandStyle(color: string): React.CSSProperties {
  return { "--brand": color } as React.CSSProperties;
}

function ext(meta: SourceMeta | undefined) {
  return { target: "_blank", rel: externalRel(meta) } as const;
}

function boardMeta(meta: SourceMeta, board: Pick<TrendBoard, "metricLabel">): SourceMeta {
  return board.metricLabel ? { ...meta, metricLabel: board.metricLabel } : meta;
}

function metricText(item: TrendItem, meta: SourceMeta): { value: string; label: string } | null {
  if (item.metric === null) return item.comments ? { value: formatCompact(item.comments), label: "comments" } : null;
  return { value: formatMetricValue(meta, formatCompact(item.metric)), label: meta.metricLabel };
}

function Movement({ item }: { item: TrendItem }) {
  if (item.movement === "new") return <span className="t-move is-new" title="New on the board since the last refresh">NEW</span>;
  if (item.movement === "up" && item.prevRank) return <span className="t-move is-up" title={`Up from #${item.prevRank}`}><span aria-hidden="true">▲</span>{item.prevRank - item.rank}<span className="sr-only"> places up</span></span>;
  if (item.movement === "down" && item.prevRank) return <span className="t-move is-down" title={`Down from #${item.prevRank}`}><span aria-hidden="true">▼</span>{item.rank - item.prevRank}<span className="sr-only"> places down</span></span>;
  if (item.movement === "same") return <span className="t-move is-same" title="Same position as last refresh"><span aria-hidden="true">–</span><span className="sr-only">No change</span></span>;
  return null;
}

function Sparkline({ history, width = 56, height = 18 }: { history: number[]; width?: number; height?: number }) {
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

function Thumb({ item, meta, size = "sm" }: { item: TrendItem; meta: SourceMeta; size?: "sm" | "md" | "lg" }) {
  if (item.thumbnail) {
    return (
      <span className={`t-thumb is-${size}`}>
        <img src={proxiedImg(item.thumbnail)} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" width={size === "lg" ? 176 : size === "md" ? 112 : 48} height={size === "lg" ? 99 : size === "md" ? 63 : 48} />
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

function CompactRow({ item, meta }: { item: TrendItem; meta: SourceMeta }) {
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

function ComingSoon({ meta, note }: { meta: SourceMeta; note?: string }) {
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

function SourceNote({ meta, board }: { meta: SourceMeta; board: TrendBoard }) {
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

function HomeBoardCard({ meta, boards }: { meta: SourceMeta; boards: TrendBoard[] }) {
  const multi = boards.length > 1;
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
              {/* eslint-disable-next-line react-hooks/purity */}
              <BoardFreshness board={{ status: b.status, fetchedAt: b.fetchedAt, note: b.note }} serverNow={Date.now()} showTime />
            </span>
          ))}
        </div>
      </header>
      {boards.map((b) => (
        <div key={b.id} data-only={multi ? b.region : undefined} className="t-board-body">
          {b.items.length ? (
            <ol className="t-clist">
              {b.items.map((item) => (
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
          <SourceNote meta={meta} board={b} />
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

export function HomeBoards({ sources, boards }: { sources: SourceMeta[]; boards: Record<string, TrendBoard[]> }) {
  return (
    <div className="t-boards">
      {sources.map((meta) => (
        <HomeBoardCard key={meta.key} meta={meta} boards={boards[meta.key] ?? []} />
      ))}
    </div>
  );
}
