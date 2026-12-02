import { beforeEach, describe, expect, it, vi } from "vitest";
import { generateMetadata } from "../app/(main)/top-10/[source]/[date]/page";
import { getDailySnapshot } from "../lib/trends/read";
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

  it("identifies department best sellers and shares the description across tags", async () => {
    vi.mocked(getDailySnapshot).mockResolvedValue(snapshot("amazon.com best sellers (department leaders)"));

    const metadata = await generateMetadata(params());

    expect(metadata.description).toMatch(/^Amazon Best Sellers by department for Sunday, November 22, 2026/);
    expect(metadata.description).toContain("Heat Score is shown separately.");
    expect(metadata.description).not.toContain("trending");
    expect(metadata.description!.length).toBeLessThanOrEqual(155);
    expect(metadata.openGraph?.description).toBe(metadata.description);
    expect(metadata.twitter?.description).toBe(metadata.description);
    expect(metadata.alternates?.canonical).toBe(`/top-10/amazon/${date}`);
  });

  it("identifies a Movers & Shakers archive by the actual board source", async () => {
    vi.mocked(getDailySnapshot).mockResolvedValue(snapshot("amazon.com movers & shakers"));

    const { description } = await generateMetadata(params());

    expect(description).toMatch(/^Amazon Movers & Shakers for /);
    expect(description).toContain("24-hour gains in sales rank");
  });

  it.each([undefined, "amazon.com movers & shakers (alternate)", "new source"])(
    "uses a neutral description for source %s",
    async (via) => {
      vi.mocked(getDailySnapshot).mockResolvedValue(snapshot(via));

      const { description } = await generateMetadata(params());

      expect(description).toMatch(/^Daily Amazon archive for /);
      expect(description).not.toMatch(/Best Sellers|Movers & Shakers|trending/);
    },
  );

  it("handles a missing Amazon board and keeps existing non-Amazon copy", async () => {
    vi.mocked(getDailySnapshot).mockResolvedValue(null);

    expect((await generateMetadata(params())).description).toBe("Daily Amazon archive for Sunday, November 22, 2026.");
    expect((await generateMetadata(params("reddit"))).description).toMatch(/^What was trending on /);
  });
});
