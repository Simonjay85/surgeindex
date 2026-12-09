/**
 * Data-driven "trend watch" copy for the Top 10 pages.
 *
 * Every line is computed from the board and its comparison snapshot (previous
 * day for live pages, prior archive day for archive pages), so each of the
 * ~450 /top-10/* URLs carries body text that is unique to that page and that
 * changes as the data changes — the safeguard against template/thin-content
 * duplication across the programmatic set.
 */
import { formatCompact } from "./format";
import { formatMetricValue, type SourceMeta, type TrendBoard, type TrendItem } from "./types";

function clip(title: string, max = 60): string {
  return title.length > max ? `${title.slice(0, max - 1).trimEnd()}…` : title;
}

function quotedList(items: TrendItem[], max = 2): string {
  return items.slice(0, max).map((i) => `“${clip(i.title, 48)}”`).join(", ");
}

interface Climber {
  item: TrendItem;
  fromRank: number;
  toRank: number;
  gain: number;
}

/** Items present in both boards, biggest rank gains first. */
function climbers(board: TrendBoard, comparison: TrendBoard | undefined): Climber[] {
  if (!comparison) return [];
  const before = new Map(comparison.items.map((i) => [i.id, i.rank]));
  return board.items
    .flatMap((item) => {
      const fromRank = before.get(item.id);
      if (fromRank === undefined || fromRank <= item.rank) return [];
      return [{ item, fromRank, toRank: item.rank, gain: fromRank - item.rank }];
    })
    .sort((a, b) => b.gain - a.gain);
}

function split(board: TrendBoard, prev: TrendBoard | undefined) {
  const keep = new Set(board.items.map((i) => i.id));
  const before = new Set((prev?.items ?? []).map((i) => i.id));
  return {
    newcomers: board.items.filter((i) => !before.has(i.id)),
    dropped: (prev?.items ?? []).filter((i) => !keep.has(i.id)),
  };
}

function metricPhrase(meta: SourceMeta, item: TrendItem): string {
  return item.metric !== null && item.metric !== undefined ? ` with ${formatMetricValue(meta, formatCompact(item.metric))} ${meta.metricLabel}` : "";
}

/**
 * Lines for the live `/top-10/<source>` page, compared against the most recent
 * closed daily board. Returns at most four lines; empty when the board has no
 * items so callers can skip the section entirely.
 */
export function liveCommentary(meta: SourceMeta, board: TrendBoard, yesterday: TrendBoard | undefined): string[] {
  if (!board.items.length) return [];
  // Empty/unavailable comparison snapshots are not evidence of turnover.
  const comparison = board.status === "live" && yesterday?.items.length ? yesterday : undefined;
  const vi = meta.lang === "vi";
  const lines: string[] = [];
  const first = board.items[0]!;
  const lead = board.status === "live"
    ? vi ? `“${clip(first.title)}” đang dẫn đầu ${meta.name}${metricPhrase(meta, first)}` : `“${clip(first.title)}” leads ${meta.name} right now${metricPhrase(meta, first)}`
    : vi ? `Bản ghi thành công gần nhất của ${meta.name} đứng đầu bởi “${clip(first.title)}”${metricPhrase(meta, first)}` : `The last successful ${meta.name} snapshot was led by “${clip(first.title)}”${metricPhrase(meta, first)}`;

  if (comparison) {
    const held = comparison.items[0]?.id === first.id;
    lines.push(
      vi
        ? held
          ? `“${clip(first.title)}” giữ vững vị trí #1 ${meta.name} từ hôm qua${metricPhrase(meta, first)}.`
          : `“${clip(first.title)}” đang dẫn đầu ${meta.name}${metricPhrase(meta, first)}, qua mặt “${clip(comparison.items[0]!.title, 48)}” của hôm qua.`
        : held
          ? `“${clip(first.title)}” holds #1 on ${meta.name} for a second day${metricPhrase(meta, first)}.`
          : `“${clip(first.title)}” leads ${meta.name} right now${metricPhrase(meta, first)}, overtaking yesterday's #1 “${clip(comparison.items[0]!.title, 48)}”.`,
    );
  } else {
    lines.push(`${lead}.`);
  }

  const ups = climbers(board, comparison);
  if (ups.length) {
    const a = ups[0]!;
    const b = ups[1];
    lines.push(
      vi
        ? `Tăng mạnh nhất: “${clip(a.item.title, 48)}” từ #${a.fromRank} lên #${a.toRank}${b ? `; “${clip(b.item.title, 40)}” cũng lên (#${b.fromRank} → #${b.toRank})` : ""}.`
        : `Biggest climb: “${clip(a.item.title, 48)}” moved #${a.fromRank} → #${a.toRank}${b ? `, and “${clip(b.item.title, 40)}” also gained (#${b.fromRank} → #${b.toRank})` : ""}.`,
    );
  }

  const { newcomers, dropped } = split(board, comparison);
  if (comparison) {
    if (newcomers.length) {
      const dropNote = dropped.length ? (vi ? `, thay cho ${quotedList(dropped)}${dropped.length > 2 ? " và các mục khác" : ""}` : `, replacing ${quotedList(dropped)}${dropped.length > 2 ? " and others" : ""}`) : "";
      lines.push(
        vi
          ? `${newcomers.length}/${board.items.length} mục mới xuất hiện so với hôm qua (${quotedList(newcomers)})${dropNote}.`
          : `${newcomers.length} of ${board.items.length} listed entries are new since yesterday (${quotedList(newcomers)})${dropNote}.`,
      );
    } else {
      lines.push(vi ? `Cả ${board.items.length} mục đang hiển thị đều đã có mặt trên bảng hôm qua.` : `All ${board.items.length} listed entries were already on yesterday's board.`);
    }
  } else {
    const fresh = board.status === "live" ? board.items.filter((i) => i.movement === "new").length : 0;
    if (fresh >= 3) lines.push(vi ? `${fresh}/10 mục mới lên board trong 24 giờ qua.` : `${fresh} of 10 entries surfaced in the last 24 hours.`);
  }

  const hot = board.items.slice(1).sort((a, b) => b.heat - a.heat)[0];
  if (hot && hot.heat >= first.heat && hot.rank > 2) {
    lines.push(vi ? `Đáng chú ý: “${clip(hot.title, 48)}” có Heat Score cao nhất (${hot.heat}) dù đang ở #${hot.rank}.` : `One to watch: “${clip(hot.title, 48)}” carries the board's highest Heat Score (${hot.heat}) despite sitting at #${hot.rank}.`);
  }

  return lines;
}

/**
 * Lines for a `/top-10/<source>/<date>` archive page, comparing that day's
 * final board with the previous archive day.
 */
export function archiveCommentary(meta: SourceMeta, board: TrendBoard, prev: TrendBoard | undefined, dateIsCurrent = false): string[] {
  if (!board.items.length) return [];
  const comparison = prev?.items.length ? prev : undefined;
  const vi = meta.lang === "vi";
  const lines: string[] = [];
  const first = board.items[0]!;
  const metric = metricPhrase(meta, first);
  lines.push(dateIsCurrent
    ? board.status === "live"
      ? vi ? `“${clip(first.title)}” hiện đang ở vị trí #1${metric}.` : `“${clip(first.title)}” is currently at #1${metric}.`
      : vi ? `Bản ghi thành công gần nhất của ngày này đứng đầu bởi “${clip(first.title)}”${metric}.` : `The last successful snapshot for this date was led by “${clip(first.title)}”${metric}.`
    : vi ? `Bản lưu trữ gần nhất của ${meta.name} trong ngày xếp “${clip(first.title)}” ở vị trí #1${metric}.` : `The last recorded ${meta.name} archive snapshot for this date placed “${clip(first.title)}” at #1${metric}.`);

  const ups = climbers(board, comparison);
  if (ups.length) {
    const a = ups[0]!;
    lines.push(vi ? `“${clip(a.item.title, 48)}” là cú leo lớn nhất của ngày: #${a.fromRank} → #${a.toRank}.` : `The day's biggest climb: “${clip(a.item.title, 48)}” moved #${a.fromRank} → #${a.toRank}.`);
  }

  const { newcomers, dropped } = split(board, comparison);
  if (comparison) {
    if (newcomers.length) {
      lines.push(
        vi
          ? `${newcomers.length}/${board.items.length} mục lần đầu vào Top 10 ngày này (${quotedList(newcomers)})${dropped.length ? `; ${dropped.length} mục rời bảng` : ""}.`
          : `${newcomers.length} of ${board.items.length} listed entries debuted that day (${quotedList(newcomers)})${dropped.length ? `; ${dropped.length} dropped off` : ""}.`,
      );
    } else {
      lines.push(vi ? `Cả ${board.items.length} mục đều đã có mặt trong Top 10 ở bản lưu trữ trước đó.` : `All ${board.items.length} listed entries had already appeared in the previous available archive.`);
    }
  }

  const topHeat = [...board.items].sort((a, b) => b.heat - a.heat)[0];
  if (topHeat && topHeat.id !== first.id) {
    lines.push(vi ? `“${clip(topHeat.title, 48)}” ghi Heat Score cao nhất ngày (${topHeat.heat}) ở vị trí #${topHeat.rank}.` : `“${clip(topHeat.title, 48)}” posted the day's highest Heat Score (${topHeat.heat}) at #${topHeat.rank}.`);
  }

  return lines;
}
