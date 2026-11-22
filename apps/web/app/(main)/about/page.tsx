import type { Metadata } from "next";
import Link from "next/link";
import { ProsePage } from "../../../components/trends/prose-page";

export const metadata: Metadata = {
  title: "About — what SurgeIndex is and who runs it",
  description: "SurgeIndex is an independent index of public platform charts and feeds, refreshed hourly. What it does, where the data comes from, and how to reach the operator.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <ProsePage kicker="About" title={<>What the internet is <em>watching.</em></>} lede="SurgeIndex is an independent index of public charts and feeds — Google Trends, YouTube, Wikipedia, Reddit, Hacker News, GitHub, Amazon, eBay and Vietnamese news RSS — checked once an hour.">
      <section>
        <h2>What it does</h2>
        <p>Each platform gets its own Top 10 board, in the order that source publishes or that we compute from its public data — never a merged, opinionated ranking. A separate Heat Score marks items gaining momentum. Boards are refreshed hourly; the last snapshot of each UTC day is kept as a dated archive page.</p>
        <p>Every board states its method next to the list, and the full details live on the <Link href="/methodology">methodology page</Link>: official APIs and public feeds only, no invented rows. If a source is unreachable the board shows its last good snapshot and says so.</p>
      </section>
      <section>
        <h2>Where the data comes from</h2>
        <p>Google Trends daily trending RSS, the YouTube Data API Most Popular chart, the Wikimedia pageviews API, the Reddit r/all hot listing, the Hacker News Firebase API, github.com/trending, Amazon Movers &amp; Shakers / Best Sellers, ebay.com/deals/trending, and public RSS from VnExpress, Tuổi Trẻ, Thanh Niên, Dân Trí, VietNamNet and Znews. TikTok Shop Vietnam comes from the official affiliate product feed via AccessTrade; those product links are affiliate links and commission never affects ranking.</p>
      </section>
      <section>
        <h2>Vietnam boards and Surge Story</h2>
        <p>Most sources have a separate Vietnam board under the region toggle, and the <Link href="/vn/stories" lang="vi">Surge Story · VN</Link> section explains major Vietnamese trends in Vietnamese. Anyone can suggest a story through the <Link href="/vn/gui-tin" lang="vi">Gửi tin nóng</Link> tip form — every tip is reviewed manually; nothing is auto-published.</p>
      </section>
      <section>
        <h2>Contact and corrections</h2>
        <p>SurgeIndex reads public charts only and does not profile visitors — see the <Link href="/privacy">privacy notice</Link>. To flag an item, request a removal review, or correct a board, email the operator at <a href="mailto:simonjay0805@gmail.com">simonjay0805@gmail.com</a>.</p>
        <p>SurgeIndex is not affiliated with any platform or publisher it indexes.</p>
      </section>
    </ProsePage>
  );
}
