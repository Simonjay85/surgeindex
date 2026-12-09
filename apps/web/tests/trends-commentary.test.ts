import { describe, expect, it } from "vitest";
import { archiveCommentary, liveCommentary } from "../lib/trends/commentary";
import { TREND_SOURCES, type TrendBoard, type TrendItem } from "../lib/trends/types";

const item = (id: string, rank: number, prevRank: number | null = null): TrendItem => ({
  id,
  title: `Story ${id}`,
  url: `https://example.com/${id}`,
  metric: null,
  rank,
  prevRank,
  movement: "none",
  rankHistory: [],
  velocityPerHour: null,
  velocityMeasured: false,
  heat: rank === 1 ? 30 : 50,
  why: "",
});

const board = (items: TrendItem[]): TrendBoard => ({
  id: "reddit",
  source: "reddit",
  region: "global",
  status: "live",
  fetchedAt: "2026-12-08T20:00:00.000Z",
  items,
});

describe("trend commentary", () => {
  const meta = TREND_SOURCES.find((source) => source.key === "reddit")!;

  it("does not describe an empty comparison board as turnover", () => {
    const lines = liveCommentary(meta, board([item("a", 1)]), board([]));

    expect(lines.join(" ")).toContain("leads");
    expect(lines.join(" ")).not.toMatch(/turnover|overtaking yesterday|new since yesterday/i);
  });

  it("uses the actual number of listed entries in archive comparisons", () => {
    const today = board([item("a", 1), item("b", 2)]);
    const yesterday = board([item("b", 1), item("c", 2)]);

    expect(archiveCommentary(meta, today, yesterday).join(" ")).toContain("1 of 2 listed entries debuted");
  });

  it("uses comparison-snapshot ranks instead of stale or missing hourly prevRank values", () => {
    const current = board([item("a", 2, 2)]);
    const comparison = board([item("a", 8)]);

    for (const lines of [liveCommentary(meta, current, comparison), archiveCommentary(meta, current, comparison)]) {
      expect(lines.join(" ")).toContain("#8 → #2");
      expect(lines.join(" ")).not.toContain("#2 → #2");
    }
    expect(liveCommentary(meta, board([item("a", 2, null)]), comparison).join(" ")).toContain("#8 → #2");
  });

  it("does not call a current-day snapshot final", () => {
    expect(archiveCommentary(meta, board([item("a", 1)]), undefined, true)[0]).toContain("currently at #1");
  });
});
