import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { StoryStatusBadge } from "../../../../components/stories/story-view";
import { LiveBadge } from "../../../../components/stories/live-blog";
import { TipForm } from "../../../../components/tips/tip-form";
import { EditorialFaqBlock, EditorialSections } from "../../../../components/trends/editorial";
import { JsonLd, TrendShell } from "../../../../components/trends/ui";
import { faqPageJsonLd, VN_STORIES } from "../../../../lib/trends/editorial";
import { listStories } from "../../../../lib/stories";
import { siteBase } from "../../../../lib/stories/seo";

const TITLE = VN_STORIES.title;
const DESCRIPTION = VN_STORIES.description;

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/vn/stories" },
  openGraph: { title: TITLE, description: DESCRIPTION, type: "website", url: "/vn/stories", locale: "vi_VN", siteName: "SurgeIndex", images: [{ url: "/opengraph-image", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: ["/opengraph-image"] },
};

export default function StoriesIndexPage() {
  const stories = listStories("vn");
  const base = siteBase();
  return (
    <TrendShell>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: TITLE,
          description: DESCRIPTION,
          inLanguage: "vi",
          url: `${base}/vn/stories`,
          hasPart: stories.map((s) => ({ "@type": "Article", headline: s.name, url: `${base}${s.url}`, dateModified: `${s.last_updated}T12:00:00+07:00` })),
        }}
      />
      <div className="t-story" lang="vi">
        <section className="t-hero is-compact t-story-hero">
          <div className="t-wrap">
            <nav className="t-crumbs" aria-label="Breadcrumb">
              <Link href="/">SurgeIndex</Link>
              <span aria-hidden="true">/</span>
              <span aria-current="page">Surge Story</span>
            </nav>
            <span className="t-kicker t-story-kicker">Surge Story · VN</span>
            <h1 className="t-display is-medium t-story-title">
              Câu chuyện <em>đã qua đỉnh.</em>
            </h1>
            <p className="t-lede">Không phải bảng “đang hot” theo giờ. Mỗi Surge Story ghi lại một câu chuyện đã qua đỉnh: bắt đầu từ đâu, lan ra sao, kèm nguồn báo chí cho từng mốc.</p>
          </div>
        </section>
        <div className="t-wrap">
          <ul className="t-story-index">
            {stories.map((s) => (
              <li key={s.url}>
                <Link href={s.url} className="t-story-card">
                  <div className="t-story-card-head">
                    <span className="t-story-card-badges">
                      {s.live ? <LiveBadge resolved={false} size="sm" /> : null}
                      <StoryStatusBadge story={s} size="sm" />
                    </span>
                    <span className="t-story-card-cat">{s.category_label}</span>
                  </div>
                  <h2>{s.name}</h2>
                  {s.aliases.length ? <p className="t-story-card-alias">{s.aliases.join(" · ")}</p> : null}
                  <p className="t-story-card-desc">{s.seo.description}</p>
                  <div className="t-story-card-foot">
                    <span>
                      {s.peak_label} · Cập nhật <time dateTime={s.last_updated}>{s.last_updated_label}</time>
                    </span>
                    <span className="t-story-card-cta">
                      Đọc <ArrowUpRight size={14} aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          <section className="t-tip-section t-story-section" aria-labelledby="gui-tin-nong">
            <span className="t-kicker">Gửi tin nóng</span>
            <h2 id="gui-tin-nong" className="t-story-h2">
              Thấy một câu chuyện đang lan? <em>Báo cho chúng tôi.</em>
            </h2>
            <p className="t-story-intro">Gửi chủ đề kèm link nguồn. Mọi tin được kiểm tra thủ công trước khi trở thành Surge Story — không có gì được đăng tự động.</p>
            <div className="t-tip-card">
              <TipForm siteKey={process.env.TURNSTILE_SITE_KEY || undefined} page="/vn/stories" />
            </div>
          </section>
        </div>
        <div className="t-wrap" lang="en">
          <EditorialSections sections={VN_STORIES.sections} />
          <div className="t-prose">
            <section>
              <h2>Explore more</h2>
              <ul>
                <li><Link href="/vn/truong-giang">Câu chuyện Trường Giang — câu chuyện hiện có</Link></li>
                <li><Link href="/vn/gui-tin">Gửi tin nóng — đề xuất một câu chuyện</Link></li>
                <li><Link href="/top-10/news">Báo VN đang nóng — the Top 10 news board</Link></li>
                <li><Link href="/top-10">All Top 10 trend boards</Link></li>
                <li><Link href="/methodology">How SurgeIndex rankings and Heat Score work</Link></li>
              </ul>
            </section>
          </div>
          <EditorialFaqBlock items={VN_STORIES.faq} />
          <JsonLd data={faqPageJsonLd(VN_STORIES.faq)} />
        </div>
      </div>
    </TrendShell>
  );
}
