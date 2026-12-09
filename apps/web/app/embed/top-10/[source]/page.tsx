import { notFound } from "next/navigation";
import { PlatformIcon } from "../../../../components/trends/platform-icon";
import { brandStyle, HeatMeter } from "../../../../components/trends/ui";
import { formatCompact } from "../../../../lib/trends/format";
import { findBoard, getLatestSnapshot } from "../../../../lib/trends/read";
import { formatMetricValue, getSourceMeta, getSourceMetaByBoardId, primaryRegion, type SourceMeta } from "../../../../lib/trends/types";

export const revalidate = 300;

export function generateStaticParams() {
  return [];
}

/**
 * Compact, iframe-friendly version of a board. Rendered inside
 * <iframe src="/embed/top-10/<key>"> on other sites; every link points back to
 * the canonical board page (this is the "embed" part of the backlink loop).
 */
export default async function EmbedBoardPage({ params }: { params: Promise<{ source: string }> }) {
  const { source } = await params;
  const meta: SourceMeta | undefined = getSourceMeta(source) ?? getSourceMetaByBoardId(source);
  if (!meta) notFound();
  const snapshot = await getLatestSnapshot();
  const board = findBoard(snapshot, meta.key, primaryRegion(meta));
  const items = board?.items.slice(0, 8) ?? [];
  const base = (process.env.NEXT_PUBLIC_APP_URL ?? "https://surgeindex.lol").replace(/\/$/, "");
  const boardUrl = `${base}/top-10/${meta.key}`;
  return (
    <main className="t-embed" style={brandStyle(meta.color)} lang={meta.lang}>
      <header className="t-embed-head">
        <a className="t-embed-brand" href={boardUrl} target="_blank" rel="noopener noreferrer">
          <PlatformIcon source={meta.key} size={16} />
          <span>
            Top 10 <strong>{meta.name}</strong>
          </span>
          <span className="t-embed-live">{board?.items.length ? "LIVE" : "soon"}</span>
        </a>
      </header>
      {items.length ? (
        <ol className="t-embed-list">
          {items.map((i) => (
            <li key={i.id}>
              <span className="t-embed-rank">{i.rank}</span>
              <a className="t-embed-title" href={boardUrl} target="_blank" rel="noopener noreferrer" title={i.title}>
                {i.title}
              </a>
              {i.metric !== null ? <span className="t-embed-metric">{formatMetricValue(meta, formatCompact(i.metric))}</span> : null}
              <HeatMeter value={i.heat} />
            </li>
          ))}
        </ol>
      ) : (
        <p className="t-embed-empty">This board is warming up — check the live page.</p>
      )}
      <footer className="t-embed-foot">
        <a href={boardUrl} target="_blank" rel="noopener noreferrer">
          Updated hourly · Powered by <strong>SurgeIndex</strong>
        </a>
        {meta.affiliate ? <span className="t-embed-aff">Some links are affiliate links.</span> : null}
      </footer>
    </main>
  );
}
