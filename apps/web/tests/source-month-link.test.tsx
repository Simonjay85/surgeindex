import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { SourceView } from "../components/trends/source-view";
import { getSourceMeta, type TrendBoard } from "../lib/trends/types";

function board(source: "shopee" | "x" | "youtube" | "reddit"): TrendBoard {
  const meta = getSourceMeta(source)!;
  const region = meta.regions[0]!;
  return {
    id: region === "global" ? source : `${source}-${region}`,
    source,
    region,
    status: meta.comingSoon ? "soon" : "unavailable",
    fetchedAt: null,
    items: [],
  };
}

describe("SourceView month roundup link", () => {
  afterEach(() => cleanup());

  it("hides the per-source month link for comingSoon boards (incident #262)", () => {
    const { container } = render(
      <SourceView meta={getSourceMeta("shopee")!} boards={[board("shopee")]} generatedAt={null} archiveDates={["2026-12-09"]} archiveDate="2026-12-09" />,
    );
    expect(container.querySelector('a[href="/top-10/shopee/month/2026-12"]')).toBeNull();
    expect(container.querySelector('a[href^="/top-10/shopee/month"]')).toBeNull();
    expect(container.querySelector('a[href="/top-10/month/2026-12"]')).not.toBeNull();
  });

  it("hides the per-source month link for the x comingSoon board too (incident #262)", () => {
    const { container } = render(
      <SourceView meta={getSourceMeta("x")!} boards={[board("x")]} generatedAt={null} archiveDates={["2026-12-09"]} archiveDate="2026-12-09" />,
    );
    expect(container.querySelector('a[href="/top-10/x/month/2026-12"]')).toBeNull();
    expect(container.querySelector('a[href^="/top-10/x/month"]')).toBeNull();
    expect(container.querySelector('a[href="/top-10/month/2026-12"]')).not.toBeNull();
  });

  it("links live boards to the per-source month index (latest month with data)", () => {
    const { container } = render(
      <SourceView meta={getSourceMeta("youtube")!} boards={[board("youtube")]} generatedAt={null} archiveDates={["2026-12-09"]} archiveDate="2026-12-09" />,
    );
    expect(container.querySelector('a[href="/top-10/youtube/month"]')).not.toBeNull();
    expect(container.querySelector('a[href="/top-10/youtube/month/2026-12"]')).toBeNull();
  });

  it("links live boards without data this month via the month index, never a dated 404 (incident #262, reddit)", () => {
    const { container } = render(
      <SourceView meta={getSourceMeta("reddit")!} boards={[board("reddit")]} generatedAt={null} archiveDates={["2026-12-09"]} archiveDate="2026-12-09" />,
    );
    expect(container.querySelector('a[href="/top-10/reddit/month"]')).not.toBeNull();
    expect(container.querySelector('a[href="/top-10/reddit/month/2026-12"]')).toBeNull();
  });
});
