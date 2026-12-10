/**
 * SEO copy and metadata generators for the Top 10 pages.
 *
 * Pure module (no fs, no server-only): board-hub titles/descriptions, the
 * rendered "read this board" sections and FAQs, and the dated-archive
 * title/description/section generators. All of it is static or derived only
 * from stored snapshot fields — never from the volatile current #1 item, which
 * is what caused the observed meta-description drift.
 */
import { formatLongDate, formatShortDate, formatUtcTime } from "./format";
import type { SourceMeta, TrendBoard, TrendSnapshot, TrendSource } from "./types";

export interface EditorialSection {
  heading: string;
  copy: string;
}

export interface EditorialFaq {
  q: string;
  a: string;
}

/* ───────────────────────────── Hub metadata ───────────────────────────── */

const HUB_META: Partial<Record<TrendSource, { title: string; description: string; delayed?: string }>> = {
  "google-trends": {
    title: "Google Trends Top 10: Rising Searches | SurgeIndex",
    description: "Explore Google Trends Top 10 searches in saved snapshots. We sort by reported volume bucket and recency; Heat Score adds context without changing rank.",
  },
  news: {
    title: "Vietnam News Top 10: Headlines in Focus | SurgeIndex",
    description: "Browse Vietnam news Top 10 headlines grouped across outlets and ordered by recency. Each snapshot preserves reports; Heat Score is separate context.",
  },
  youtube: {
    title: "YouTube Top 10: Popular Videos and Trends | SurgeIndex",
    description: "Browse the YouTube Top 10 from the source ordering, with saved snapshots to compare days. Heat Score is shown separately and does not change video rank.",
  },
  wikipedia: {
    title: "Wikipedia Top 10: What Readers Explore | SurgeIndex",
    description: "See the Wikipedia Top 10 most-read topics in a dated snapshot. The list follows the source selection; Heat Score is separate context, not a pageview count.",
  },
  reddit: {
    title: "Reddit Top 10: r/all Snapshots and Archive | SurgeIndex",
    description: "Browse the Reddit Top 10 in r/all source order, with dated archive snapshots for context. Heat Score is a separate signal, not a vote count.",
    delayed:
      "Reddit Top 10 archive pages preserve r/all rankings by date. The source feed is delayed; the last saved snapshot stays visible with its capture date.",
  },
  hackernews: {
    title: "Hacker News Top 10: Stories Developers Read | SurgeIndex",
    description: "Browse Hacker News Top 10 stories in source order, with dated snapshots for context. Heat Score is a separate signal and does not replace community rank.",
  },
  github: {
    title: "GitHub Trending Top 10: Repositories | SurgeIndex Guide",
    description: "Browse GitHub Trending repositories in source order and compare saved snapshots. Heat Score adds separate context; it is not a substitute for star counts.",
  },
  amazon: {
    title: "Amazon Best Sellers Top 10: Daily Rankings | SurgeIndex",
    description: "Browse Amazon Best Sellers Top 10 by department in a dated snapshot. Source rank stays intact; Heat Score adds context, not sales totals.",
  },
  ebay: {
    title: "eBay Trending Deals Top 10: Daily Picks | SurgeIndex",
    description: "Explore the eBay Trending Deals Top 10 with saved daily snapshots. SurgeIndex preserves source ordering and shows Heat Score separately, not as a discount.",
  },
  "tiktok-shop": {
    title: "TikTok Shop Vietnam Top 10: Trending Products | SurgeIndex",
    description: "TikTok Shop Vietnam Top 10 snapshots use 24-hour sales growth when data allows, otherwise cumulative sales; Heat Score remains separate.",
  },
};

/**
 * Stable title + description for `/top-10/<key>`. No live #1 item and no
 * unqualified "right now": when the board is delayed, sources that declare a
 * delayed-aware variant switch to it (currently Reddit).
 */
export function hubMetadata(meta: SourceMeta, delayed: boolean): { title: string; description: string } {
  const entry = HUB_META[meta.key];
  if (!entry) {
    // Boards without an approved copy set (planned sources): a stable
    // tagline-based description, still free of volatile item fragments.
    return {
      title: `Top 10 ${meta.name} — updated hourly | SurgeIndex`,
      description: `${meta.name} — ${meta.tagline}. This SurgeIndex board shows source-ordered Top 10s with a separate Heat Score.`,
    };
  }
  return { title: entry.title, description: delayed && entry.delayed ? entry.delayed : entry.description };
}

/* ───────────────────────── Archive title / description ───────────────────────── */

/** "2026-11-21" → "Nov 21, 2026" (UTC). */
export function formatTitleDate(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}

/**
 * "{Source} Top 10: {Mon D, YYYY} | SurgeIndex", adapted so every source name
 * lands inside 50–60 characters: longer names carry the compact form, short
 * names gain a "Daily Archive" qualifier instead of padding.
 */
export function archiveTitle(sourceName: string, date: string): string {
  const d = formatTitleDate(date);
  const n = sourceName.length;
  if (n >= 17) return `${sourceName} Top 10: ${d} | SurgeIndex`;
  if (n >= 13) return `${sourceName} Top 10 Archive: ${d} | SurgeIndex`;
  if (n <= 2) return `${sourceName} Top 10 Daily Archive: ${d} | SurgeIndex`;
  return `Top 10 ${sourceName} Daily Archive: ${d} | SurgeIndex`;
}

const ARCHIVE_DESC_TAILS = [
  "in this SurgeIndex archive.",
  "in this SurgeIndex daily archive.",
  "in this SurgeIndex archive snapshot.",
  "in this SurgeIndex daily archive snapshot.",
  "in this SurgeIndex archive preserved for that date.",
];

/**
 * "{Source} Top 10 for {weekday, Month D, YYYY}: view the saved source ranking
 * and a separate Heat Score in this SurgeIndex archive." — the tail lengthens
 * for shorter source names so the result stays inside 135–155 characters for
 * every date. No volatile #1 item fragment.
 */
export function archiveDescription(sourceName: string, date: string): string {
  const base = `${sourceName} Top 10 for ${formatLongDate(date)}: view the saved source ranking and a separate Heat Score `;
  for (const tail of ARCHIVE_DESC_TAILS) {
    const description = base + tail;
    if (description.length >= 135) return description;
  }
  return base + ARCHIVE_DESC_TAILS[ARCHIVE_DESC_TAILS.length - 1]!;
}

/* ───────────────────────── Archive rendered sections ───────────────────────── */

const STATUS_WORD: Record<TrendBoard["status"], string> = { live: "live", stale: "delayed", unavailable: "unavailable", soon: "planned" };

/** "About this {source} snapshot" — two or three board-specific paragraphs. */
const ABOUT_SNAPSHOT: Record<TrendSource, string[]> = {
  "google-trends": [
    "This page preserves the Google Trends board exactly as the day's final snapshot recorded it. SurgeIndex orders Google Trends entries by the reported search-volume bucket, then recency, so each position reflects that source rule rather than a raw count of searches.",
    "Every row keeps the rank, movement marker, sparkline and Heat Score captured at the time. Heat Score is a separate context signal computed from available velocity, position and momentum inputs; it never changed the source order and it is not a search-volume figure.",
    "Search-interest labels can group several related queries, and the same topic may reappear under different wording on other days. Compare this archive only with other dates on the same board before drawing a conclusion.",
  ],
  news: [
    "This page preserves the Báo VN đang nóng board exactly as the day's final snapshot recorded it. SurgeIndex groups related reports from Vietnamese outlets and orders stories by the number of outlets covering them and by recency, so position here reflects sampled newsroom attention rather than public opinion.",
    "Every row lists the outlets that covered the story at capture time, together with its rank and Heat Score. Heat Score is a separate context signal; it does not reorder the source list and it is not a measure of readership.",
    "Headlines are time-sensitive. A headline preserved here may have been corrected or updated by the publisher since, so open the linked sources before citing the archived list.",
  ],
  youtube: [
    "This page preserves the YouTube board exactly as the day's final snapshot recorded it, in the order of YouTube's Most Popular chart for the displayed region. A position reflects chart visibility in that window, not lifetime views or audience approval.",
    "Rows keep the metric shown at capture plus a separate Heat Score that blends the signals available for this source. The score is not a view count and it did not alter the source order.",
    "Video titles and availability can change after capture, and similar titles may belong to different uploads. Confirm an item's identity on the linked YouTube page before comparing it across dates.",
  ],
  wikipedia: [
    "This page preserves the Wikipedia board exactly as the day's final snapshot recorded it, following the Wikimedia most-read list after non-article pages and obvious bot spikes were filtered out. A position indicates page visibility in the source's reporting period, not what readers believed or finished.",
    "The metric shown reflects the source views signal captured at the time, while Heat Score is a separate context layer. Neither figure should be presented as an exact pageview total for a later date.",
    "Related topics can split across more than one Wikipedia page, and titles or redirects can shift. Check the linked article before treating an archived entry as the same subject across snapshots.",
  ],
  reddit: [
    "This page preserves the Reddit board exactly as the day's final snapshot recorded it, following Reddit's r/all hot listing order. A position reflects that listing at capture time; it is not a measure of attention across the wider internet.",
    "Vote figures and Heat Score, where shown, are the values captured with the snapshot. Heat Score is a separate context signal and it did not reorder the community ranking.",
    "The Reddit feed can be delayed when an upstream refresh fails. This archive shows the source status and the last successful capture time so that an older preserved list is not mistaken for a current one.",
  ],
  hackernews: [
    "This page preserves the Hacker News board exactly as the day's final snapshot recorded it, in the order of the Hacker News top-stories listing. Position is a community signal from one site, not a verdict on technical quality or correctness.",
    "Discussion links and points, where shown, are the values captured at the time. Heat Score is a separate context signal and it does not replace a story's source position.",
    "Stories can be reposted or merged, so compare the linked item URL rather than the headline text when tracking an entry across dates.",
  ],
  github: [
    "This page preserves the GitHub Trending board exactly as the day's final snapshot recorded it, in GitHub's own trending order. Position is a discovery signal, not a quality, security or maintenance review of the repository.",
    "Stars-gained figures and Heat Score, where shown, are captured values; the score is separate context and not an exact star count or growth rate.",
    "Repository names, descriptions and owners can change after capture. Verify the linked repository before citing an entry or comparing days.",
  ],
  amazon: [
    "This page preserves the Amazon board exactly as the day's final snapshot recorded it. The board follows Amazon's Movers & Shakers when Amazon publishes it and otherwise interleaves department Best Sellers by rank; the source note under the list records which input this snapshot used.",
    "A product's position is a source rank, not a unit-sales total. Heat Score is a separate context signal and it is not Amazon sales data.",
    "Prices, variants and availability change independently of this archived order. Check the linked product page for current details before drawing any commercial conclusion.",
  ],
  ebay: [
    "This page preserves the eBay board exactly as the day's final snapshot recorded it, in the order of eBay's Trending Deals page. A position indicates where a deal appeared in that source view, not the size of its discount or the reliability of its seller.",
    "Price and discount figures shown are the values captured at the time and may no longer apply. Heat Score is a separate context signal, not a measure of savings.",
    "The same product can appear under different sellers or listing formats, so confirm the live listing before comparing an archived row with a current offer.",
  ],
  "tiktok-shop": [
    "This page preserves the TikTok Shop Việt Nam board exactly as the day's final snapshot recorded it. The board ranks by measured 24-hour sales growth when enough history exists and otherwise by cumulative units sold; the source note under the list records which basis applied.",
    "Sales figures are captured values from the affiliate feed, not live counts. Heat Score is a separate context signal and it did not set the order. Product links are affiliate links and commission never affects rank.",
    "Product names, prices and availability can change after capture. Confirm details on TikTok Shop before treating an archived entry as a current offer.",
  ],
  shopee: [
    "This page preserves the Shopee board exactly as the day's final snapshot recorded it. Shopee Vietnam has no public best-seller feed SurgeIndex can read reliably, so the board is planned and stores no placeholder rows.",
    "Until an official source is connected there is no ranking to interpret on this board, and no position or Heat Score conclusion can be drawn from this archive.",
  ],
  x: [
    "This page preserves the X board exactly as the day's final snapshot recorded it. Real-time X trends require the paid X API, so this board is planned and stores no placeholder rows.",
    "Until the source is connected there is no ranking to interpret on this board, and no position or Heat Score conclusion can be drawn from this archive.",
  ],
};

export function aboutSnapshotParagraphs(meta: SourceMeta): string[] {
  return ABOUT_SNAPSHOT[meta.key];
}

/**
 * "Day context" — paragraphs built only from fields stored in the snapshot:
 * the capture timestamp, the board's status at capture, the recorded source
 * note and metric label, and a like-for-like comparison with the previous
 * saved archive when one exists. When the data cannot support a comparison,
 * the copy says so instead of inventing a reason the list changed.
 */
export function dayContextParagraphs(
  meta: SourceMeta,
  board: TrendBoard,
  snapshot: TrendSnapshot,
  prevBoard: TrendBoard | undefined,
  prevDate: string | null,
): string[] {
  const status = STATUS_WORD[board.status];
  if (!board.items.length) {
    const paras = [
      `This archive closed with no ${meta.name} rows: the board was recorded as ${status}${board.fetchedAt ? `, and its last successful fetch was ${formatUtcTime(board.fetchedAt)}` : ""}. The page preserves that recorded status instead of presenting older data as current.`,
    ];
    if (board.status === "soon") {
      paras.push(`The board was not connected to its source at capture time, so no ranking exists for this date and no conclusion can be drawn from it.`);
    } else {
      paras.push(`The stored snapshot carries no items for this board on this date, so no ranking, turnover or movement conclusion can be drawn from it.`);
    }
    return paras;
  }
  const facts = [
    `This page preserves the last ${meta.name} snapshot recorded for this UTC date, captured at ${formatUtcTime(snapshot.generatedAt)} with ${board.items.length} ranked entries.`,
    board.status === "live"
      ? `The source was live at capture${board.fetchedAt ? `; its last fetch completed at ${formatUtcTime(board.fetchedAt)}` : ""}.`
      : `The source was ${status} at capture; its last successful fetch was ${board.fetchedAt ? formatUtcTime(board.fetchedAt) : "not recorded"}, so the list is a preserved snapshot, not a live view.`,
    board.via ? `The recorded source note reads “${board.via}”.` : null,
    board.metricLabel ? `Metrics are shown under the captured label “${board.metricLabel}”.` : null,
  ]
    .filter(Boolean)
    .join(" ");
  const paras = [facts];
  if (prevBoard?.items.length) {
    const keep = new Set(board.items.map((i) => i.id));
    const before = new Set(prevBoard.items.map((i) => i.id));
    const shared = board.items.filter((i) => before.has(i.id)).length;
    const added = board.items.length - shared;
    const dropped = prevBoard.items.filter((i) => !keep.has(i.id)).length;
    paras.push(
      `The previous saved archive${prevDate ? ` (${formatShortDate(prevDate)})` : ""} listed ${prevBoard.items.length} entries. ${shared} of the ${board.items.length} entries here also appeared there, ${added} entered this Top 10 and ${dropped} left it. These are recorded facts about the two snapshots; the stored data does not show why the list changed.`,
    );
  } else {
    paras.push(`No earlier saved archive for this board is available in the stored data, so no comparison with a previous day can be made and no movement conclusion is drawn.`);
  }
  return paras;
}

/** Visible archive FAQ, tailored to the board and the archive date. */
export function archiveFaq(meta: SourceMeta, date: string, board?: TrendBoard): EditorialFaq[] {
  const first: EditorialFaq = board && !board.items.length
    ? { q: "Why does this archive show no rows?", a: `The ${meta.name} board was recorded as ${STATUS_WORD[board.status]} on ${formatLongDate(date)}, so this archive preserves that status and the last recorded capture time rather than presenting older rows as current.` }
    : { q: "What does this daily ranking show?", a: `This archive records the ${meta.name} Top 10 for ${formatLongDate(date)}. Read its list in the source order shown for that snapshot.` };
  return [
    first,
    { q: "Does Heat Score determine the list order?", a: "No. Heat Score is shown as a separate context signal and does not reorder the source ranking." },
    { q: `What ordering rule applies to ${meta.name}?`, a: ORDER_RULE[meta.key] },
  ];
}

const ORDER_RULE: Record<TrendSource, string> = {
  "google-trends": "SurgeIndex sorts Google Trends entries by the reported search-volume bucket, then recency.",
  news: "SurgeIndex groups related articles and sorts stories by the number of outlets and recency.",
  youtube: "Positions follow YouTube's Most Popular chart for the selected region.",
  wikipedia: "Positions follow the Wikimedia most-read list after non-article pages and obvious bot spikes are filtered.",
  reddit: "Positions follow Reddit's r/all hot listing.",
  hackernews: "Positions follow the Hacker News top-stories listing.",
  github: "Positions follow GitHub's daily trending list.",
  amazon: "Positions combine Amazon department charts: Movers & Shakers by rank gain when available, otherwise Best Sellers interleaved by department rank.",
  ebay: "Positions follow eBay's Trending Deals page.",
  "tiktok-shop": "SurgeIndex ranks by units sold over approximately 24 hours when enough history exists; otherwise it ranks by cumulative units sold. See the source note below the board for the current basis. Affiliate commission does not affect the order.",
  shopee: "Shopee Vietnam has no public best-seller feed we can read reliably; this board is planned and shows no placeholder data.",
  x: "Real-time X trends require the paid X API; this board is planned and shows no placeholder data.",
};

/* ───────────────────────────── Hub editorial copy ───────────────────────────── */

/** "Read this board" sections for each live hub — approved per-board copy. */
export const HUB_SECTIONS: Partial<Record<TrendSource, EditorialSection[]>> = {
  "google-trends": [
    { heading: "What appears in the Google Trends board", copy: "This board summarizes search topics that are attracting attention in Google Trends. The displayed order follows the source-specific rule documented by SurgeIndex: reported search-volume bucket, then recency. A trend label is a signal of relative interest within the source’s reporting window, not a count of every search and not proof that every person is interested in the same thing. Check the capture time and the source’s own context before treating a topic as a lasting preference." },
    { heading: "How to read the ranking", copy: "Use the numbered position to understand the board’s current source order, then read Heat Score as a separate lens. A high score does not replace the search-volume bucket or mean that the topic has a specific absolute volume. Search interest can rise because of news, events, seasonality, or other causes; this page does not identify cause from rank alone. The safest comparison is between saved snapshots from this same board, with the dates visible." },
    { heading: "What a daily archive adds", copy: "The dated archive lets a reader revisit which topics appeared on a given day and whether the same label persisted into a later snapshot. Topic labels can change wording, merge, or disappear as the source updates, so an apparent move is not always a direct measure of demand. For a defensible comparison, preserve the exact label, the source date, and the underlying source view. Avoid calculating numeric growth from a bucket unless the source provides a comparable numeric series." },
    { heading: "Limits and editorial use", copy: "SurgeIndex is an index and context layer, not a substitute for the source’s full analytics. A ranking establishes visibility in that snapshot; it does not establish audience size, intent, sentiment, or conversion. When the feed is delayed, the page should show its last successful snapshot and status. For research or publication, quote the date and source, explain that the metric is relative, and do not turn a one-hour change into a causal claim without independent evidence." },
    { heading: "Search labels are not exact queries", copy: "Trend names can group multiple related searches or be normalized by the source, so preserve the displayed wording when discussing an item. A saved position is meaningful only beside its date and source view. If the source’s volume bucket remains unchanged while recency changes, the ordering rule may still produce a different rank. This is why a title-only comparison is insufficient. Keep the source link available and explain uncertainty when the public interface does not expose a comparable count." },
  ],
  news: [
    { heading: "How the news board groups headlines", copy: "The Vietnam news board brings reported headlines from multiple outlets into one view. SurgeIndex groups coverage by outlet and orders the displayed stories by recency, so readers can quickly see what has entered the sampled news flow. This is an index of reporting activity, not a claim that every outlet agrees or that a headline is the most important event in Vietnam. The original publisher remains the authority for the article, its wording, and any updates." },
    { heading: "Read breadth and repetition carefully", copy: "When several outlets cover a subject, repetition is a useful sign of shared editorial attention. It is not a measure of public opinion or proof of coordination. Similar titles may reflect syndicated reporting, common announcements, or separate coverage; the list alone cannot distinguish these. Open the source stories to check publication times and whether reports add independent information before summarizing a topic as a broad consensus." },
    { heading: "Use archives as a dated record", copy: "A saved archive captures what the board displayed on a given date, which helps readers reconstruct headline visibility over time. Story order can change as new reports arrive, and the archive should keep its date visible so a historical headline is not mistaken for breaking news. Heat Score is an additional signal shown separately; it does not replace the board’s ordering and should not be interpreted as article readership or newsroom reach." },
    { heading: "Editorial limits and verification", copy: "News is time-sensitive. Check the source page directly for corrections, updates, and publication context. A trend index should not summarize a complex event from a headline alone, and it should not repeat an unverified claim as fact. If the source feed is delayed, make that status explicit and retain the last successful timestamp. For longer context, link to a carefully sourced Vietnamese story and distinguish verified milestones from interpretation." },
    { heading: "Cross-outlet coverage is not a poll", copy: "The number of publishers covering a subject describes sampled newsroom activity, not how many readers agree or care. Duplicate headlines may stem from syndication or a shared announcement. Where the board groups coverage, use it to locate reporting and then inspect each publisher’s article independently. A one-day archive can help preserve chronology, but it should not be summarized as a national consensus. Cite named outlets and report dates whenever the story’s factual detail matters." },
  ],
  youtube: [
    { heading: "What the YouTube list represents", copy: "The YouTube board displays a source-ranked set of popular videos. SurgeIndex preserves the source order rather than treating its own Heat Score as the ranking authority. A video’s position is tied to the chart and region or feed represented by the source; it is not a complete view of every upload or every viewer. Use the title, channel, source date, and page context together to understand what the snapshot actually captures." },
    { heading: "Interpret video visibility, not intent", copy: "A video appearing in a Top 10 indicates chart visibility within the source’s selection and time window. It does not tell you why viewers watched, whether they watched to completion, or whether the video is liked or trusted. One upload may rise because of creator reach, promotion, an event, or other factors. Those explanations require separate evidence. Keep claims about audience behavior proportional to the fields the source exposes." },
    { heading: "Compare saved snapshots responsibly", copy: "The archive makes it possible to see whether a video persists or whether different titles take its place across dates. A shift in rank should be described as a change in the displayed chart position, not automatically as a change in total views. Confirm the exact video and channel because titles can be similar and may change. Heat Score can add context from available signals, but it remains separate from the source order and is not a view count." },
    { heading: "Citations and freshness", copy: "For reporting, link the original YouTube item and identify the snapshot date. The index is a convenience layer; the source page carries the authoritative title and current availability. If collection is delayed, show the last successful capture and avoid wording that implies a current chart. When comparing regions or categories, keep each source view distinct so differences in coverage are not confused with differences in popularity." },
    { heading: "Identity and context improve comparisons", copy: "Channels may publish follow-ups, excerpts, or reuploads with near-identical titles. A reliable comparison should use the video URL and channel identity, not a title string alone. The visible chart window and region should also remain attached to the observation. A snapshot cannot reveal watch duration or viewer demographics unless the source provides those fields. Where the interface omits them, leave those questions unanswered instead of filling the gap with assumptions." },
  ],
  wikipedia: [
    { heading: "A snapshot of reading attention", copy: "The Wikipedia board uses a most-read list as its source signal. It can surface topics that readers are consulting during the source’s reporting period, from people and events to concepts or reference pages. The list is not a direct survey of what people believe, and a page visit does not reveal whether someone read, agreed with, or finished the article. The best interpretation stays close to the observable measure: page visibility in a dated source list." },
    { heading: "Keep the unit of measurement clear", copy: "The order displayed by this board follows the source selection and is distinct from SurgeIndex Heat Score. Do not translate a rank into a specific pageview number unless the underlying source provides that number for the same period. A topic may have more than one related Wikipedia page, so confirm the exact item before comparing it with a later entry. Page title changes, redirects, and source-window changes can complicate a simple before-and-after reading." },
    { heading: "Why dated archives matter", copy: "Saved archives provide a record of which topics appeared together on a date. Comparing snapshots from this same board can show persistence or turnover, but it cannot identify why people opened a page. News coverage, school calendars, seasonal events, and long-running interest may all contribute; the ranking alone does not isolate any cause. When a topic warrants explanation, consult the referenced page and independent reporting rather than treating list position as a complete narrative." },
    { heading: "Source and editorial limits", copy: "Wikipedia is an encyclopedia and its pageview-derived lists are usage signals, not endorsements or verified statements about an event. The exact source rule and refresh status should remain visible on the hub. If the data feed is not fresh, label the board delayed and give the last successful snapshot date. In an article, cite the underlying page or reputable reporting for factual claims and describe the SurgeIndex list only as the context in which a topic appeared." },
    { heading: "A page visit is only one kind of attention", copy: "Reference-page use can be driven by a breaking event, recurring seasonal interest, or a reader looking for background. The ranking cannot tell which motive applied to an individual visitor. When two related topics compete for a position, check whether the source treats them as separate pages and whether either page redirects. This detail matters when readers compare dates. Describe the measurable page visibility and keep any explanation of motivation clearly marked as a hypothesis supported by other sources." },
  ],
  hackernews: [
    { heading: "What Hacker News visibility means", copy: "This board presents stories in the source order surfaced by Hacker News. That order is a platform-specific signal of community attention, not a universal measure of technical importance or article quality. Readers should inspect the linked story and discussion for the original context. A title alone may omit qualifications, and a discussion’s ranking does not establish that all users share the same view." },
    { heading: "Keep score and position separate", copy: "SurgeIndex displays Heat Score as an additional signal, not as a replacement for source rank. A post’s board position should be described as its place in the source snapshot. It should not be converted into a score of engineering impact, correctness, or adoption. When the source provides a story URL and community context, retain those links so readers can verify what the list item refers to." },
    { heading: "Use archives to follow persistence", copy: "Dated pages help readers see whether a story remains visible or drops out of later snapshots. This is a record of chart position, not evidence of long-term readership or a particular discussion outcome. Compare like windows and the same source view. If stories are merged or reposted, compare the underlying URL and item identity rather than relying only on headline text." },
    { heading: "Editorial context and boundaries", copy: "The board can help surface technical stories for further reading, but it cannot stand in for a technical review. Check a paper, repository, release note, or original reporting before stating a technical result. Keep the item’s source and capture time visible, and label stale or delayed ingests. If describing community response, cite the discussion and use restrained language that reflects the visible sample rather than speaking for all developers." },
    { heading: "A discussion is not a consensus sample", copy: "Hacker News participants are one community with its own interests and moderation context. A story’s placement does not establish how the wider developer community views it. To discuss response, inspect the linked thread, note what is directly observable, and avoid generalizing from a few comments. If an item is a technical claim, read the paper, repository, or release note before repeating it. The board helps with discovery; it does not replace source reading or expert review." },
  ],
  github: [
    { heading: "What the repository board surfaces", copy: "The GitHub board reflects repository entries in the source’s trending order. That order can help readers discover projects attracting attention, but it is not a software quality score, security review, or guarantee of maintenance. Repository purpose, license, activity, and release history should be checked directly before adopting a project. A repository’s name may change or be forked, so retain its stable source URL wherever the page makes it available." },
    { heading: "Do not confuse a trend with adoption", copy: "Trending visibility is a discovery signal, not the same as total stars, active installations, or production use. Heat Score is displayed separately and should not be interpreted as an exact star count or growth rate. Any explanation of why a project moved requires source data or independent evidence. Be precise about the time window and underlying chart instead of saying a project is broadly adopted based only on a position in one snapshot." },
    { heading: "Compare dated snapshots carefully", copy: "The archive provides a history of items that appeared in this board on specific dates. It can help readers see whether a project recurs, but it does not reveal the number of users who tried it or whether they kept using it. For a change claim, compare repository identity, the matching source window, and any available source metrics. Preserve a capture date because repository names, descriptions, and maintainers can change after the snapshot." },
    { heading: "Practical checks for developers", copy: "Before integrating a trending repository, inspect its code, recent commits, issues, release artifacts, license, and security advisories. The Top 10 is a starting point for evaluation, not a recommendation. If the source feed is delayed, display its last successful timestamp and avoid current-tense phrasing. For publication, distinguish the observable board result from any editorial assessment of code health or suitability." },
    { heading: "Popularity is not a maintenance guarantee", copy: "A repository may attract stars while still being experimental, inactive, or unsuitable for a particular use. Check release cadence, issue handling, dependencies, license, and security notices in the repository itself. A later archive can show whether the project remained on the chart, but it still cannot tell whether developers adopted it in production. Keep that difference explicit whenever the board is referenced in a recommendation, benchmark, or product decision." },
  ],
  amazon: [
    { heading: "How the Amazon board is assembled", copy: "The Amazon board follows the source-specific bestseller method documented by SurgeIndex: use Movers & Shakers when available; otherwise interleave category Best Sellers by rank. That fallback should be visible because the two inputs represent different kinds of product movement. A product’s position is a source rank, not a published unit-sales count. Keep the board’s department or category scope clear so readers know which products were eligible for the list." },
    { heading: "Interpret rank without inventing sales", copy: "A bestseller position does not show how many units sold, the conversion rate, or whether a product is profitable. Heat Score is a separate layer and must not be presented as Amazon sales data. Product availability, variations, and category placement can also change, so use the saved snapshot for historical reference and open the source product page to check current details. Avoid comparing across categories as if each used the same demand pool." },
    { heading: "What the archive preserves", copy: "A dated Amazon archive shows the products and order associated with a specific capture date. Comparing snapshots may indicate persistence or turnover, but not the cause of a product’s movement. Distinguish data gathered from Movers & Shakers from any fallback sourced from Best Sellers if that field is available. When documenting a change, retain ASIN or other stable product identity, marketplace, category, and date." },
    { heading: "Reader and editorial safeguards", copy: "Treat the list as an index for exploration, not a product endorsement. Check product details, seller, availability, and current price independently. If the upstream feed is delayed, disclose its last successful snapshot and suppress current-sale language. For reporting, say “appeared in the archived source ranking on [date]” rather than inferring unit volume. Heat Score can add context, but it does not add a sales measurement that the source did not expose." },
    { heading: "Category context is essential", copy: "A product’s category affects which competitors it is compared with and how a bestseller position should be interpreted. If the list falls back from Movers & Shakers to an interleaved Best Sellers set, expose the input mode beside the capture. Retail prices, product variants, and inventory change independently from archived rank. Verify the live product page before making a buying decision or quoting a current price. The historical list is useful for discovery and traceability, not proof of a commercial outcome." },
  ],
  ebay: [
    { heading: "What the eBay board shows", copy: "The eBay board reflects items in the source’s Trending Deals order. A position indicates where a deal appeared in that source view at capture time; it does not independently establish the size of a discount, seller reliability, or inventory. Because deals and product conditions can change, use the archive as a dated record and follow the source link to confirm the current listing. Check listing specifics rather than inferring them from a headline." },
    { heading: "Treat deal language carefully", copy: "A product appearing in a trending deals list is not proof that it offers the lowest available price or best value. Heat Score is separate context and is not a discount percentage. Price, shipping, condition, seller, and listing availability should be verified on eBay. When comparing two dates, confirm the same product or listing and record the relevant market and currency; otherwise similar item titles may describe different offers." },
    { heading: "Read a snapshot as a snapshot", copy: "The dated archive can help readers trace which deals surfaced on a particular day. It does not establish why an item became prominent, how many buyers purchased it, or whether the deal remained available later. Keep the timestamp and exact source identity visible. A change in board position should be described narrowly as a change in observed source order unless additional data supports a stronger statement." },
    { heading: "Responsible use and freshness", copy: "Use the board as a discovery aid, then inspect the original listing and seller information. If an ingest is delayed, show the last successful update and do not imply the deals are still live. Editorial copy should avoid “best price” or savings claims without a verified comparable price. This separates the observable source ranking from a product recommendation and helps readers make an informed check at the point of purchase." },
    { heading: "Offers require a current listing check", copy: "The same product may appear through different sellers, conditions, or listing formats. An archived item title is not enough to confirm that a current offer matches it. Readers should compare the item identifier, seller terms, shipping cost, and condition on the marketplace page. A source ranking can point toward a listing but cannot verify that it remains active or is genuinely cheaper than alternatives. Keep price and savings claims out of the index unless a current comparison supports them." },
  ],
  "tiktok-shop": [
    { heading: "How product ranks are calculated", copy: "The TikTok Shop Vietnam board uses measured 24-hour sales growth when enough history is available; otherwise it falls back to cumulative sales. Those two modes should be labeled clearly because growth and total sales answer different questions. The product order belongs to that documented source rule. Where the metric mode is not shown in a snapshot, readers should not assume the list is growth-ranked or treat it as a count of transactions." },
    { heading: "Growth and cumulative sales are different", copy: "A product can rank highly because recent growth is strong, or because its cumulative sales are high when a short comparable history is unavailable. The page should disclose which mode applies and the time window used. Heat Score is shown separately and is not a replacement for the sales input. Do not describe it as the platform’s official sales count, and do not compare values across products if the metric mode differs." },
    { heading: "Use the date and marketplace scope", copy: "The archive records a particular TikTok Shop Vietnam snapshot. Product names, variants, prices, and availability can change, so keep stable product identity where available and open the original listing for current information. A product appearing in one snapshot is evidence of its position in that captured feed, not proof of general consumer preference, profitability, or sustained demand. Compare dates only after confirming the same product and metric mode." },
    { heading: "Disclosure and commercial caution", copy: "This board is a discovery index, not a guarantee of quality or an endorsement. Readers should review seller, product details, shipping, and current price on the platform. If the feed is delayed, display last-success time and avoid “selling now” language. Editorial analysis should separate source-provided measurements from SurgeIndex context and state the fallback when used. That keeps the list useful without overstating what the available data can prove." },
    { heading: "Metric mode should travel with the item", copy: "When the source rule changes between measured growth and cumulative sales, store the selected mode and applicable window with each captured product. That field lets a later reader understand why an entry ranked where it did. Without it, a saved item may look more precise than the underlying record allows. Product identity and variation also matter: similar names can refer to different listings. Keep the original marketplace URL attached, and do not calculate an implied rate from incomplete history." },
  ],
};

/** Visible hub FAQs — approved per-board copy. Reddit keeps no new page content. */
export const HUB_FAQ: Partial<Record<TrendSource, EditorialFaq[]>> = {
  "google-trends": [
    { q: "How is the Google Trends Top 10 sorted?", a: "By the reported search-volume bucket and then recency, following the documented SurgeIndex board rule." },
    { q: "Does a higher position mean a known number of searches?", a: "No. A bucket or position is not an exact search count; use the underlying Google Trends source for its available detail." },
    { q: "Does Heat Score change the source rank?", a: "No. Heat Score is a separate context signal and does not reorder the Google Trends list." },
  ],
  news: [
    { q: "How are Vietnam news items ordered?", a: "The board groups reports by outlet and orders them by recency under the current documented rule." },
    { q: "Does the board show public opinion?", a: "No. It shows headlines in the sampled news flow; it does not measure public opinion or consensus." },
    { q: "What should I verify before citing a headline?", a: "Open the original publisher, confirm its timestamp and updates, and cite the reporting directly rather than relying on a title alone." },
  ],
  youtube: [
    { q: "Does this list include every YouTube video?", a: "No. It reflects the source chart or feed used for this board, not every video on YouTube." },
    { q: "Does Heat Score equal views?", a: "No. Heat Score is a separate context signal and should not be presented as a view count." },
    { q: "How should I cite an item?", a: "Link the original video and state the date of the SurgeIndex snapshot you consulted." },
  ],
  wikipedia: [
    { q: "What does the Wikipedia Top 10 rank?", a: "It reflects a source-selected most-read list for its reporting period, preserved as a dated snapshot." },
    { q: "Is Heat Score the same as pageviews?", a: "No. It is separate context and must not be described as a pageview count." },
    { q: "Can a page’s rank explain why it became popular?", a: "No. The ranking shows visibility, but causal explanations need evidence beyond the list." },
  ],
  hackernews: [
    { q: "Does the Hacker News Top 10 measure technical quality?", a: "No. It reflects the source order for a snapshot; quality requires separate technical evaluation." },
    { q: "What does Heat Score add?", a: "It adds a separate context signal and does not replace Hacker News position." },
    { q: "What should I check before citing a story?", a: "Open the story and the linked Hacker News discussion, then state the snapshot date." },
  ],
  github: [
    { q: "Does GitHub Trending rank the best repositories?", a: "No. It is a discovery signal from the source chart, not a quality or security review." },
    { q: "Is Heat Score a star count?", a: "No. It is separate context; use the repository’s own page for available star and activity details." },
    { q: "What should developers review before adopting a project?", a: "Check its code, license, maintenance, releases, issues, and security status directly." },
  ],
  amazon: [
    { q: "How does the Amazon board choose products?", a: "It uses Movers & Shakers when available; otherwise the documented fallback interleaves category Best Sellers by rank." },
    { q: "Does the Top 10 reveal unit sales?", a: "No. A source position is not a sales total, and Heat Score is not Amazon sales data." },
    { q: "Is a listed product endorsed by SurgeIndex?", a: "No. The board is an index; check product, seller, availability, and price directly before deciding." },
  ],
  ebay: [
    { q: "Does a high eBay position mean the biggest discount?", a: "No. It indicates source order, not a discount percentage or value guarantee." },
    { q: "How do I check if a deal is still available?", a: "Open the original eBay listing and confirm price, condition, seller, shipping, and availability." },
    { q: "What does Heat Score represent here?", a: "It is separate context and must not be described as a price or savings measure." },
  ],
  "tiktok-shop": [
    { q: "How are TikTok Shop products ranked?", a: "By measured 24-hour sales growth when enough history exists; otherwise by cumulative sales under the documented fallback." },
    { q: "Are growth and cumulative-sales rankings interchangeable?", a: "No. They describe different periods and should be labeled separately before comparing products." },
    { q: "Is a listed product recommended by SurgeIndex?", a: "No. Check the original listing, seller, terms, and current availability directly." },
  ],
};

/* ───────────────────────────── Standalone pages ───────────────────────────── */

export const TOP10_INDEX = {
  title: "Top 10 Trend Boards: Search, Social & Shopping | SurgeIndex",
  description: "Explore SurgeIndex Top 10 boards for search, news, video and shopping. Compare source-ranked lists, dated archives and a separate Heat Score.",
  sections: [
    { heading: "Choose a signal, then inspect its source", copy: "SurgeIndex brings several public charts and feeds into one directory. Each board remains tied to its named source, so a search-interest list, a video chart, a community feed, and a retail bestseller list do not represent the same kind of popularity. Choose the board whose underlying signal fits the question you are asking. Open the board itself to see its latest available snapshot and the source-specific note on how its items are ordered." },
    { heading: "Compare like with like", copy: "A position on one board is not directly comparable with a position on another. The sources measure different behaviors and refresh on different schedules. Google Trends reflects search interest buckets and recency; Wikipedia reflects a most-read list; retail boards reflect their own product ranking rules. The Heat Score is displayed separately as context. It must not be read as sales, views, search volume, or a cross-platform league table." },
    { heading: "Use dated archives for context", copy: "Daily archive pages preserve a dated view, allowing readers to return to what a board showed on a particular day. A saved list is useful for checking persistence, turnover, and the source’s own order. It does not prove why a topic moved, who caused a change, or whether a product sold a particular number of units. For historical analysis, compare dates on the same board and inspect the underlying source before making a causal claim." },
    { heading: "What to check before drawing a conclusion", copy: "Every page should make its capture date and source status visible. When an upstream feed is delayed or unavailable, the page should say so and identify the last successful snapshot rather than presenting old rows as live. Readers who want methodology can review the scoring notes, including fallback behavior and limitations. For developments that need narrative context, use a sourced story and its dated citations instead of inferring context from a rank alone." },
    { heading: "Source labels matter", copy: "Before comparing entries, identify what each source means by trending and how often its feed updates. A public chart can represent a narrow region, a specific category, or an editorially selected list rather than an entire platform. SurgeIndex keeps those distinctions visible through board-specific labels and methodology notes. If the page status is delayed, read the displayed last-success time as part of the evidence. Do not use an aggregate to claim one platform is more popular than another unless a compatible measurement exists." },
  ] satisfies EditorialSection[],
  faq: [
    { q: "What does a SurgeIndex Top 10 measure?", a: "It shows a source-specific ranked list from the named public chart or feed; the underlying signal varies by board." },
    { q: "Can I compare ranks across different boards?", a: "Not as if they were one common measure. Each source uses different inputs and rules; compare dates within the same board first." },
    { q: "What is Heat Score?", a: "It is a separate context signal based on available velocity, position, and momentum inputs. It does not set the source list order." },
  ] satisfies EditorialFaq[],
};

export const METHODOLOGY = {
  title: "SurgeIndex Methodology: Rankings & Heat Score Guide",
  description: "Learn how SurgeIndex preserves each source ranking, applies fallbacks, and calculates Heat Score from available velocity, position and momentum signals.",
  sections: [
    { heading: "Source order and board-specific rules", copy: "SurgeIndex does not apply one universal ranking formula to every board. Reddit, YouTube, Hacker News, GitHub, and eBay retain their source order. Google Trends uses the reported search-volume bucket and then recency; Wikipedia uses a filtered most-read list; Vietnam news groups reports by outlet and recency. Amazon uses Movers & Shakers when available and otherwise interleaves category Best Sellers by rank. TikTok Shop uses measured 24-hour sales growth when enough history is available, otherwise cumulative sales." },
    { heading: "Heat Score is a separate explanatory layer", copy: "The live methodology describes Heat Score on a 0–99 scale using 60% velocity or a proxy, 25% position, and 15% momentum. When a growth signal is unavailable, it rescales the remaining available signals. That score does not change the source ranking, represent a guaranteed growth rate, or support direct comparisons between different sources. Preserve the distinction in headings, chart labels, FAQs, and metadata; never call it sales, views, or search volume unless the source itself supplies that measure." },
    { heading: "Freshness, fallback and source failure", copy: "The collection process is hourly, but a scheduled refresh is not proof that every source succeeded. The live page notes that failed sources are marked Delayed or Unavailable and that the score can reflect the last successful snapshot. Each board should expose status and last-success time, including on archives where a stale snapshot might otherwise look current. A fallback method must be disclosed because it can change what a ranking represents." },
    { heading: "How to cite and interpret the data", copy: "Use the source name, exact board, capture date, and metric mode when describing an item. A ranking shows placement in one source snapshot; it does not explain cause, audience sentiment, conversion, or product quality. For historical comparisons, compare the same board and compatible periods. Preserve the linked source so readers can verify the original context. Methodology updates should record the rule change and effective date so old archives remain interpretable under the method in effect when collected." },
    { heading: "Keep a versioned record of rule changes", copy: "When a source changes its public chart or the collector changes its fallback, record the effective date and the affected boards. Historical snapshots should remain interpretable using the rule that applied at capture time. The data status, last-success timestamp, and metric mode belong near the result, not only in a separate technical note. If an input disappears, disclose the fallback and recalculate only when the method documents how missing signals are handled." },
  ] satisfies EditorialSection[],
  faq: [
    { q: "Does Heat Score set the Top 10 order?", a: "No. Source order is preserved; Heat Score is shown separately as context." },
    { q: "What happens when a source refresh fails?", a: "The board should show Delayed or Unavailable and retain the last successful time rather than imply fresh data." },
    { q: "Can Heat Score be compared across sources?", a: "No. Inputs and availability differ by source, so cross-source comparisons are not valid." },
  ] satisfies EditorialFaq[],
};

export const VN_STORIES = {
  title: "Vietnam Surge Stories: Context Behind Trends | SurgeIndex",
  description: "Read Vietnamese Surge Stories with dated timelines and source links for online conversations. Claims follow cited reporting and editorial review.",
  sections: [
    { heading: "A timeline, not a live trend chart", copy: "Surge Stories are retrospective explainers for online conversations that have passed their peak. Each story should make its time window clear, identify the first observable signal only when the sources support it, and separate verified events from interpretation. A timeline helps readers see how reports and public posts appeared over time, but it cannot establish that one event caused another without direct evidence. The date, sources, and editorial scope are part of the story’s meaning." },
    { heading: "How to assess a story’s evidence", copy: "Each milestone should connect to a direct source, with a reputable report used where it adds verified context. Sources need a visible title, publisher, date, and checked URL. If the original post is unavailable, make that limitation clear and avoid overstating what a secondary report confirms. Keep quoted text short and contextual. A corrected or updated source should be reflected in the timeline, not silently replaced with a stronger claim." },
    { heading: "What makes a useful archive", copy: "A useful story records the sequence, not just a collection of screenshots or a list of names. Explain what changed between milestones, what remains uncertain, and which evidence would be needed to resolve it. Link a reader to the source story and to relevant SurgeIndex boards for the data context. Because the index currently contains only one story, its description should not imply a broad library or many completed case studies." },
    { heading: "Editorial review and updates", copy: "Stories about people or organizations need careful attribution and a clear date cutoff. Newer claims should be added only after a named editor reviews source reliability, chronology, and context. Preserve the original scope of the published story and make substantive updates visible. A collection page can support future stories, but it should accurately say that entries are limited while the archive grows. Readers should be able to distinguish source reporting from SurgeIndex synthesis." },
    { heading: "A transparent collection can start small", copy: "An index with one verified story is still useful if it describes the current scope honestly and gives that story a clear path into its sources. Avoid copy that suggests a complete catalog or broad coverage while the collection is small. As new entries are reviewed, add a short description, date window, topic, and editor-reviewed sources. This makes the archive easier to navigate and helps readers distinguish a finished case study from an idea or draft that is not yet ready to publish." },
  ] satisfies EditorialSection[],
  faq: [
    { q: "What is a Surge Story?", a: "A dated retrospective that explains an online conversation with a sourced timeline and clear distinction between reporting and interpretation." },
    { q: "How many stories are currently listed?", a: "The live index checked on December 9, 2026 contains one story, so copy should not imply a large archive." },
    { q: "How are new milestones added?", a: "Only after an editor verifies the source, date, and context, then records the update transparently." },
  ] satisfies EditorialFaq[],
};

/* ───────────────────────────── JSON-LD builders ───────────────────────────── */

/** FAQPage markup — kept in lockstep with the visible FAQ on the same page. */
export function faqPageJsonLd(faq: EditorialFaq[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
}

/** BreadcrumbList matching the rendered crumb trail: SurgeIndex / Top 10 / {board} / {date}. */
export function archiveBreadcrumbJsonLd(meta: SourceMeta, date: string, base: string) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "SurgeIndex", item: `${base}/` },
      { "@type": "ListItem", position: 2, name: "Top 10 boards", item: `${base}/top-10` },
      { "@type": "ListItem", position: 3, name: meta.name, item: `${base}/top-10/${meta.key}` },
      { "@type": "ListItem", position: 4, name: date, item: `${base}/top-10/${meta.key}/${date}` },
    ],
  };
}

/** CollectionPage naming the existing ItemList (@id …#itemlist) as its main entity. */
export function archiveCollectionJsonLd(meta: SourceMeta, date: string, base: string) {
  const url = `${base}/top-10/${meta.key}/${date}`;
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: `${meta.name} Top 10 archive for ${formatLongDate(date)}`,
    url,
    isPartOf: { "@type": "WebPage", "@id": `${base}/top-10/${meta.key}` },
    mainEntity: { "@id": `${url}#itemlist` },
  };
}
