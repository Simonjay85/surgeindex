import { beforeEach, describe, expect, it, vi } from "vitest";
import { getMonthBoard } from "../lib/trends/monthly";
import { getDailySnapshot, listArchiveDates } from "../lib/trends/read";
import { TREND_SOURCES, type TrendItem, type TrendSnapshot } from "../lib/trends/types";

vi.mock("../lib/trends/read", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../lib/trends/read")>()),
  getDailySnapshot: vi.fn(),
  listArchiveDates: vi.fn(),
}));

const item: TrendItem = {
  id: "story",
  title: "Story",
  url: "https://example.com/story",
  metric: null,
  rank: 1,
  prevRank: null,
  movement: "none",
  rankHistory: [],
  velocityPerHour: null,
  velocityMeasured: false,
  heat: 40,
  why: "",
};

type BoardState = "fresh" | "stale-carried" | "stale-same-day" | "none";

function snapshot(date: string, state: BoardState): TrendSnapshot {
  const redditFetchedAt = state === "stale-carried" ? "2026-12-01T22:00:00.000Z" : `${date}T22:00:00.000Z`;
  return {
    version: 1,
    generatedAt: `${date}T23:00:00.000Z`,
    boards: state === "none" ? [] : [{
      id: "reddit",
      source: "reddit",
      region: "global",
      status: state.startsWith("stale") ? "stale" : "live",
      fetchedAt: redditFetchedAt,
      items: [item],
    }],
  };
}

describe("monthly trend rollups", () => {
  beforeEach(() => {
    vi.mocked(listArchiveDates).mockResolvedValue(["2026-12-02", "2026-12-01"]);
    vi.mocked(getDailySnapshot).mockImplementation(async (date) => snapshot(date, date === "2026-12-01" ? "fresh" : "stale-carried"));
  });

  it("excludes stale carried-forward boards from coverage and scores", async () => {
    const meta = TREND_SOURCES.find((source) => source.key === "reddit")!;
    const result = await getMonthBoard("2026-12", meta, "global");
    const annual = await getMonthBoard("2026", meta, "global");

    expect(result?.coverage).toEqual({ days: 1, from: "2026-12-01", to: "2026-12-01" });
    expect(result?.board.items[0]?.why).toContain("1 of 1 recorded board days");
    expect(annual?.coverage).toEqual({ days: 1, from: "2026-12-01", to: "2026-12-01" });
    expect(annual?.board.items[0]?.why).toContain("1 of 1 recorded board days");
  });

  it("keeps same-day successful data even when a later refresh marks the board stale", async () => {
    vi.mocked(listArchiveDates).mockResolvedValue(["2026-12-02"]);
    vi.mocked(getDailySnapshot).mockResolvedValue(snapshot("2026-12-02", "stale-same-day"));
    const meta = TREND_SOURCES.find((source) => source.key === "reddit")!;

    const result = await getMonthBoard("2026-12", meta, "global");

    expect(result?.coverage).toEqual({ days: 1, from: "2026-12-02", to: "2026-12-02" });
    expect(result?.board.items[0]?.why).toContain("1 of 1 recorded board days");
  });
});
