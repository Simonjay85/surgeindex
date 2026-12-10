import { beforeEach, describe, expect, it, vi } from "vitest";
import { generateMetadata } from "../app/(main)/top-10/[source]/[date]/page";
import { archiveDescription, archiveTitle, hubMetadata } from "../lib/trends/editorial";
import { getDailySnapshot } from "../lib/trends/read";
import { TREND_SOURCES } from "../lib/trends/types";
import type { TrendSnapshot } from "../lib/trends/types";

vi.mock("../lib/trends/read", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../lib/trends/read")>()),
  getDailySnapshot: vi.fn(),
}));

const date = "2026-11-22";
const params = (source = "amazon") => ({ params: Promise.resolve({ source, date }) });

function snapshot(via?: string): TrendSnapshot {
  return {
    version: 1,
    generatedAt: `${date}T23:05:00.000Z`,
    boards: [
      {
        id: "amazon",
        source: "amazon",
        region: "global",
        status: "live",
        fetchedAt: `${date}T23:04:00.000Z`,
        via,
        items: [
          {
            id: "fixture",
            title: "A sample controller with a deliberately long product title for the archive",
            url: "https://example.com/controller",
            metric: null,
            rank: 1,
            prevRank: 1,
            movement: "same",
            rankHistory: [1],
            velocityPerHour: null,
            velocityMeasured: false,
            heat: 0,
            why: "",
          },
        ],
      },
    ],
  };
}

describe("Amazon archive metadata", () => {
  beforeEach(() => vi.mocked(getDailySnapshot).mockReset());

  it("uses the stable archive template and shares the description across tags", async () => {
    vi.mocked(getDailySnapshot).mockResolvedValue(snapshot("amazon.com best sellers (department leaders)"));

    const metadata = await generateMetadata(params());

    expect(metadata.title).toEqual({ absolute: "Amazon Best Sellers Top 10: Nov 22, 2026 | SurgeIndex" });
    expect(metadata.description).toBe("Amazon Best Sellers Top 10 for Sunday, November 22, 2026: view the saved source ranking and a separate Heat Score in this SurgeIndex archive.");
    expect(metadata.description!.length).toBeGreaterThanOrEqual(135);
    expect(metadata.description!.length).toBeLessThanOrEqual(155);
    // No volatile #1 item fragment.
    expect(metadata.description).not.toContain("A sample controller");
    expect(metadata.openGraph?.description).toBe(metadata.description);
    expect(metadata.twitter?.description).toBe(metadata.description);
    expect(metadata.alternates?.canonical).toBe(`/top-10/amazon/${date}`);
  });

  it("does not depend on the board's via or item content", async () => {
    vi.mocked(getDailySnapshot).mockResolvedValue(snapshot("amazon.com movers & shakers"));
    const first = await generateMetadata(params());
    vi.mocked(getDailySnapshot).mockResolvedValue(snapshot("new source"));
    const second = await generateMetadata(params());

    expect(second.description).toBe(first.description);
    expect(second.title).toEqual(first.title);
  });

  it("keeps other boards on the same template", async () => {
    vi.mocked(getDailySnapshot).mockResolvedValue(null);

    const amazon = await generateMetadata(params());
    expect(amazon.description).toMatch(/^Amazon Best Sellers Top 10 for Sunday, November 22, 2026:/);
    const reddit = await generateMetadata(params("reddit"));
    expect(reddit.title).toEqual({ absolute: "Top 10 Reddit Daily Archive: Nov 22, 2026 | SurgeIndex" });
    expect(reddit.description).toMatch(/^Reddit Top 10 for Sunday, November 22, 2026:/);
    expect(reddit.description!.length).toBeGreaterThanOrEqual(135);
    expect(reddit.description!.length).toBeLessThanOrEqual(155);
  });
});

describe("archive title/description helpers", () => {
  it("lands every real board's title inside 50–60 chars across month lengths", () => {
    const cases: Array<[string, string]> = [
      ["Google Trends", "2026-11-21"],
      ["Báo VN đang nóng", "2026-05-05"],
      ["YouTube", "2026-09-30"],
      ["Wikipedia", "2026-11-21"],
      ["Reddit", "2026-05-05"],
      ["Hacker News", "2026-09-30"],
      ["GitHub Trending", "2026-11-21"],
      ["Amazon Best Sellers", "2026-05-05"],
      ["eBay Trending Deals", "2026-09-30"],
      ["TikTok Shop", "2026-11-21"],
    ];
    for (const [name, d] of cases) {
      const title = archiveTitle(name, d);
      expect(title.length, title).toBeGreaterThanOrEqual(50);
      expect(title.length, title).toBeLessThanOrEqual(60);
      expect(title).toMatch(/\| SurgeIndex$/);
      const description = archiveDescription(name, d);
      expect(description.length, description).toBeGreaterThanOrEqual(135);
      expect(description.length, description).toBeLessThanOrEqual(155);
      expect(description).toContain("separate Heat Score");
    }
  });
});

describe("hub metadata", () => {
  it("keeps approved board titles in 50–60 and descriptions in 135–155", () => {
    for (const meta of TREND_SOURCES.filter((m) => !m.comingSoon)) {
      const { title, description } = hubMetadata(meta, false);
      expect(title.length, title).toBeGreaterThanOrEqual(50);
      expect(title.length, title).toBeLessThanOrEqual(60);
      expect(title).toMatch(/SurgeIndex/);
      expect(description.length, description).toBeGreaterThanOrEqual(135);
      expect(description.length, description).toBeLessThanOrEqual(155);
      expect(description).not.toMatch(/#1|right now/i);
    }
  });

  it("states the delayed status honestly for a delayed reddit board", () => {
    const reddit = TREND_SOURCES.find((m) => m.key === "reddit")!;
    const { description } = hubMetadata(reddit, true);
    expect(description).toMatch(/delayed/i);
    expect(description).not.toMatch(/right now|latest snapshot is current/i);
  });
});
