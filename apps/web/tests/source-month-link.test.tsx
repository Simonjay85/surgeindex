import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { SourceView } from "../components/trends/source-view";
import { getSourceMeta, type TrendBoard } from "../lib/trends/types";

function board(source: "shopee" | "youtube"): TrendBoard {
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
    expect(container.querySelector('a[href="/top-10/month/2026-12"]')).not.toBeNull();
  });

  it("keeps the per-source month link for live boards", () => {
    const { container } = render(
      <SourceView meta={getSourceMeta("youtube")!} boards={[board("youtube")]} generatedAt={null} archiveDates={["2026-12-09"]} archiveDate="2026-12-09" />,
    );
    expect(container.querySelector('a[href="/top-10/youtube/month/2026-12"]')).not.toBeNull();
  });
});
