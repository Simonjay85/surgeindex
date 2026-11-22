import { getServerEnv } from "@surge/config";
import { getLatestSnapshot } from "../../../lib/trends/read";
import { primaryRegion, TREND_SOURCES } from "../../../lib/trends/types";

export const revalidate = 3600;

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export async function GET() {
  const base = getServerEnv().NEXT_PUBLIC_APP_URL;
  const snapshot = await getLatestSnapshot();
  const items: { title: string; url: string; source: string }[] = [];
  for (const meta of TREND_SOURCES) {
    if (meta.comingSoon) continue;
    const board = snapshot?.boards.find((b) => b.source === meta.key && b.region === primaryRegion(meta));
    for (const item of (board?.items ?? []).slice(0, 3)) {
      items.push({ title: `#${item.rank} ${item.title}`, url: item.url, source: meta.name });
    }
    if (items.length >= 30) break;
  }
  const lastBuild = snapshot?.generatedAt ? new Date(snapshot.generatedAt).toUTCString() : new Date().toUTCString();
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
<channel>
<title>SurgeIndex</title>
<link>${esc(base)}/</link>
<description>What the internet is paying attention to right now — public charts and feeds, checked hourly.</description>
<language>en</language>
<lastBuildDate>${lastBuild}</lastBuildDate>
${items
  .map(
    (i) => `<item>
<title>${esc(i.title)}</title>
<link>${esc(i.url)}</link>
<guid isPermaLink="false">${esc(`${i.source}:${i.url}`)}</guid>
<category>${esc(i.source)}</category>
</item>`,
  )
  .join("\n")}
</channel>
</rss>`;
  return new Response(xml, { headers: { "content-type": "application/rss+xml; charset=utf-8" } });
}
