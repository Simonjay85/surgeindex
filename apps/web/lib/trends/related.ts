import type { TrendSource } from "./types";

export interface RelatedBoard {
  key: TrendSource;
  /** Why the two boards belong together; rendered beside the link. */
  note: string;
}

/**
 * Editorial cross-links between boards that share an audience or a topic, so
 * each source page links to a handful of genuinely related boards with real
 * anchor text — not just the flat "Other boards" list.
 */
export const RELATED_BOARDS: Partial<Record<TrendSource, RelatedBoard[]>> = {
  "google-trends": [
    { key: "news", note: "the same spikes in Vietnamese outlets" },
    { key: "wikipedia", note: "what people read after searching" },
    { key: "reddit", note: "the discussion behind the searches" },
  ],
  news: [
    { key: "google-trends", note: "the search spikes these stories drive" },
    { key: "wikipedia", note: "background reading on today's events" },
  ],
  youtube: [
    { key: "google-trends", note: "searches rising alongside these videos" },
    { key: "tiktok-shop", note: "what short video sells in Vietnam" },
    { key: "reddit", note: "what viewers are saying" },
  ],
  wikipedia: [
    { key: "google-trends", note: "the searches sending readers here" },
    { key: "news", note: "the events behind the reading" },
  ],
  reddit: [
    { key: "hackernews", note: "the tech side of today's front page" },
    { key: "google-trends", note: "what the discussion turns into" },
    { key: "x", note: "real-time conversation, when live" },
  ],
  hackernews: [
    { key: "github", note: "the code behind the discussion" },
    { key: "reddit", note: "the wider front page" },
  ],
  github: [
    { key: "hackernews", note: "where these repos get discussed" },
    { key: "reddit", note: "how the rest of the internet reacts" },
  ],
  amazon: [
    { key: "ebay", note: "the deal side of US shopping demand" },
    { key: "tiktok-shop", note: "what Vietnam buys through video" },
  ],
  ebay: [
    { key: "amazon", note: "US demand across departments" },
    { key: "tiktok-shop", note: "social shopping in Vietnam" },
  ],
  "tiktok-shop": [
    { key: "shopee", note: "the other Vietnamese marketplace" },
    { key: "amazon", note: "US movers for comparison" },
    { key: "youtube", note: "the videos driving product demand" },
  ],
  shopee: [
    { key: "tiktok-shop", note: "live now: Vietnam's video commerce" },
    { key: "amazon", note: "the US best-seller picture" },
  ],
  x: [
    { key: "reddit", note: "live now: the wider conversation" },
    { key: "google-trends", note: "what the conversation becomes" },
  ],
};
