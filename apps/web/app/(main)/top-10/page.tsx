import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, TrendingUp } from "lucide-react";
import { EditorialFaqBlock, EditorialSections } from "../../../components/trends/editorial";
import { PlatformIcon } from "../../../components/trends/platform-icon";
import { brandStyle, JsonLd, StatusChip, TrendShell } from "../../../components/trends/ui";
import { faqPageJsonLd, TOP10_INDEX } from "../../../lib/trends/editorial";
import { formatCompact } from "../../../lib/trends/format";
import { isProductsBoardPublished, PRODUCTS_BOARD, PRODUCTS_BOARD_PATH } from "../../../lib/products";
import { findBoard, getLatestSnapshot } from "../../../lib/trends/read";
import { boardId, formatMetricValue, primaryRegion, TREND_SOURCES, type TrendBoard } from "../../../lib/trends/types";

export const revalidate = 300;

export const metadata: Metadata = {
  title: { absolute: TOP10_INDEX.title },
  description: TOP10_INDEX.description,
  alternates: { canonical: "/top-10" },
  openGraph: { title: TOP10_INDEX.title, description: TOP10_INDEX.description, url: "/top-10", type: "website", images: [{ url: "/opengraph-image", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image", title: TOP10_INDEX.title, description: TOP10_INDEX.description, images: ["/opengraph-image"] },
};

export default async function BoardsIndexPage() {
  const snapshot = await getLatestSnapshot();
  return (
    <TrendShell generatedAt={snapshot?.generatedAt ?? null}>
      <section className="t-hero is-compact">
        <div className="t-wrap">
          <span className="t-kicker">All boards</span>
          <h1 className="t-display is-medium">
            Explore the <em>Top 10 trend boards</em>
          </h1>
          <p className="t-lede">Explore Top 10 boards from public charts and feeds. Each board has its own ordering; Heat Score is a separate indicator using available signals.</p>
        </div>
      </section>
      <div className="t-wrap t-index-grid">
        {TREND_SOURCES.map((meta) => {
          const region = primaryRegion(meta);
          const board: TrendBoard = findBoard(snapshot, meta.key, region) ?? {
            id: boardId(meta.key, region), source: meta.key, region, status: meta.comingSoon ? "soon" : "unavailable", fetchedAt: null, items: [],
          };
          const top = board.items.slice(0, 3);
          return (
            <Link key={meta.key} href={`/top-10/${meta.key}`} className="t-index-card" style={brandStyle(meta.color)}>
              <div className="t-board-glow" aria-hidden="true" />
              <div className="t-index-head">
                <span className="t-board-icon">
                  <PlatformIcon source={meta.key} size={20} />
                </span>
                <StatusChip board={board} showTime />
              </div>
              <h2>{meta.name}</h2>
              <p>{meta.tagline}</p>
              {top.length ? (
                <ol>
                  {top.map((i) => (
                    <li key={i.id}>
                      <span className="t-index-rank">{i.rank}</span>
                      <span className="t-index-title">{i.title}</span>
                      {i.metric !== null ? <span className="t-index-metric">{formatMetricValue(meta, formatCompact(i.metric))}</span> : null}
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="t-index-empty">{meta.comingSoon ? "Planned for a later phase." : board.status === "soon" ? "Coming soon — the official chart is not connected yet." : "Waiting for the first refresh."}</p>
              )}
              <span className="t-index-cta">
                Open board <ArrowUpRight size={14} aria-hidden="true" />
              </span>
            </Link>
          );
        })}
        {isProductsBoardPublished() ? (
          <Link href={PRODUCTS_BOARD_PATH} className="t-index-card" style={brandStyle("#ff8a3d")} lang="vi">
            <div className="t-board-glow" aria-hidden="true" />
            <div className="t-index-head">
              <span className="t-board-icon">
                <TrendingUp size={20} aria-hidden="true" />
              </span>
              <span className="t-status is-stale">Thử nghiệm · hàng tuần</span>
            </div>
            <h2>Sản phẩm đang lên</h2>
            <p>Sản phẩm tìm kiếm tăng nhanh nhất tại Việt Nam, cập nhật mỗi tuần (không theo giờ).</p>
            <ol>
              {PRODUCTS_BOARD.items.slice(0, 3).map((i) => (
                <li key={i.rank}>
                  <span className="t-index-rank">{i.rank}</span>
                  <span className="t-index-title">{i.name}</span>
                  {typeof i.signals[0]?.changePct === "number" ? <span className="t-index-metric">+{i.signals[0].changePct}%</span> : null}
                </li>
              ))}
            </ol>
            <span className="t-index-cta">
              Mở board <ArrowUpRight size={14} aria-hidden="true" />
            </span>
          </Link>
        ) : null}
      </div>
      <JsonLd data={faqPageJsonLd(TOP10_INDEX.faq)} />
      <div className="t-wrap">
        <EditorialSections sections={TOP10_INDEX.sections} />
        <EditorialFaqBlock items={TOP10_INDEX.faq} />
      </div>
    </TrendShell>
  );
}
