/**
 * IndexNow (Bing/Yandex/Naver/Seznam/Yep + Microsoft Copilot's index feed).
 * The key is a public verification token — it must match the content of
 * `apps/web/public/<INDEXNOW_KEY>.txt`, which is served at the site root.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";

export const INDEXNOW_KEY = "8969aae0cf56a1023962d903b23b9be82bd7077d71b2285e";
export const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";

export function siteBase(): string {
  return (process.env.NEXT_PUBLIC_APP_URL ?? "https://surgeindex.lol").trim().replace(/\/+$/, "");
}

export function indexNowKeyLocation(base = siteBase()): string {
  return `${new URL(base).origin}/${INDEXNOW_KEY}.txt`;
}

/** IndexNow accepts submissions only after the public host proves it serves our key file. */
export async function verifyIndexNowKey(base = siteBase()): Promise<boolean> {
  try {
    const site = new URL(base);
    if (site.protocol !== "https:" || site.username || site.password || site.pathname !== "/" || site.search || site.hash) return false;
    const response = await fetch(indexNowKeyLocation(site.origin), {
      redirect: "manual",
      signal: AbortSignal.timeout(8_000),
    });
    if (!response.ok) return false;
    return (await response.text()).trim() === INDEXNOW_KEY;
  } catch {
    return false;
  }
}

/**
 * Submit URLs to the IndexNow endpoint. Best-effort: returns the HTTP status,
 * never throws on network failure (callers run inside cron-driven ingest).
 */
export async function submitIndexNow(urls: string[], base = siteBase()): Promise<number | null> {
  if (!urls.length) return null;
  let site: URL;
  try {
    site = new URL(base);
  } catch {
    return 400;
  }
  if (site.protocol !== "https:" || site.username || site.password || site.pathname !== "/" || site.search || site.hash) return 400;
  const origin = site.origin;
  const safeUrls: string[] = [];
  for (const raw of urls) {
    try {
      const url = new URL(raw);
      if (url.protocol !== "https:" || url.host !== site.host || url.username || url.password) return 400;
      safeUrls.push(url.href);
    } catch {
      return 400;
    }
  }
  if (!(await verifyIndexNowKey(origin))) return 412;
  const uniqueUrls = [...new Set(safeUrls)];

  let lastStatus: number | null = null;
  try {
    for (let offset = 0; offset < uniqueUrls.length; offset += 10_000) {
      const res = await fetch(INDEXNOW_ENDPOINT, {
        method: "POST",
        headers: { "content-type": "application/json; charset=utf-8" },
        body: JSON.stringify({ host: site.host, key: INDEXNOW_KEY, keyLocation: indexNowKeyLocation(origin), urlList: uniqueUrls.slice(offset, offset + 10_000) }),
        signal: AbortSignal.timeout(8_000),
      });
      lastStatus = res.status;
      if (!res.ok) return res.status;
    }
    return lastStatus;
  } catch {
    return null;
  }
}

/**
 * Read all sitemap URLs from a locally rendered sitemap file — used by the
 * manual bulk-submit script after the key file is live on production.
 */
export async function urlsFromSitemapFile(file: string): Promise<string[]> {
  const xml = await readFile(path.resolve(file), "utf8");
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]!.trim().replaceAll("&amp;", "&"));
}
