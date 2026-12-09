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

function snapshot(date: string, withReddit: boolean): TrendSnapshot {
  return {
    version: 1,
    generatedAt: `${date}T23:00:00.000Z`,
    boards: withReddit
      ? [{ id: "reddit", source: "reddit", region: "global", status: "live", fetchedAt: `${date}T22:00:00.000Z`, items: [item] }]
      : [{ id: "github", source: "github", region: "global", status: "live", fetchedAt: `${date}T22:00:00.000Z`, items: [item] }],
  };
}

describe("monthly trend rollups", () => {
  beforeEach(() => {
    vi.mocked(listArchiveDates).mockResolvedValue(["2026-12-02", "2026-12-01"]);
    vi.mocked(getDailySnapshot).mockImplementation(async (date) => snapshot(date, date === "2026-12-01"));
  });

  it("uses only dates with data for the board as coverage and item denominator", async () => {
    const meta = TREND_SOURCES.find((source) => source.key === "reddit")!;
    const result = await getMonthBoard("2026-12", meta, "global");

    expect(result?.coverage).toEqual({ days: 1, from: "2026-12-01", to: "2026-12-01" });
    expect(result?.board.items[0]?.why).toContain("1 of 1 recorded board days");
  });
});
