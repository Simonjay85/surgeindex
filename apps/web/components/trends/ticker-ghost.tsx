"use client";

// The ticker marquee needs two identical <ul> tracks for a seamless CSS loop.
// The second copy is aria-hidden decoration: it is not rendered into the
// server HTML (saves ~50 KB) and only mounts after hydration.

import { useSyncExternalStore } from "react";
import { formatCompact } from "../../lib/trends/format";
import { externalRel, formatMetricValue, getSourceMeta, type TrendBoard, type TrendItem, type TrendSource } from "../../lib/trends/types";
import { BoardFreshness } from "./freshness";
import { PlatformIcon } from "./platform-icon";

export interface TickerGhostEntry {
  item: TrendItem;
  source: TrendSource;
  region: string;
  board: Pick<TrendBoard, "status" | "fetchedAt" | "note">;
}

function subscribeToMount() {
  return () => {};
}

function getClientMounted() {
  return true;
}

function getServerMounted() {
  return false;
}

export function TickerGhost({ entries, serverNow }: { entries: TickerGhostEntry[]; serverNow: number }) {
  const mounted = useSyncExternalStore(subscribeToMount, getClientMounted, getServerMounted);
  if (!mounted) return null;
  return (
    <ul className="t-ticker-track" aria-hidden>
      {entries.map(({ item, source, region, board }) => {
        const meta = getSourceMeta(source)!;
        return (
          <li key={`${source}-${region}-${item.id}`} style={{ "--brand": meta.color } as React.CSSProperties}>
            <span className="t-ticker-src">
              <PlatformIcon source={source} size={13} />
              {meta.short}
              {region !== "global" ? <em>{region.toUpperCase()}</em> : null}
            </span>
            <BoardFreshness board={board} serverNow={serverNow} showTime />
            <span className="t-ticker-one">#{item.rank}</span>
            <a href={item.url} tabIndex={-1} target="_blank" rel={externalRel(meta)}>
              {item.title}
            </a>
            {item.metric !== null ? <span className="t-ticker-metric">{formatMetricValue(meta, formatCompact(item.metric))} {meta.metricLabel}</span> : null}
          </li>
        );
      })}
    </ul>
  );
}
