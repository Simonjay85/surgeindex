/**
 * Manual IndexNow submission: `pnpm trends:indexnow`
 *
 *   pnpm trends:indexnow --urls-file urls.txt   # one URL per line
 *   pnpm trends:indexnow --sitemap sitemap.xml  # parse <loc> entries
 *   pnpm trends:indexnow https://… /top-10/news # explicit URLs
 *
 * Hourly ingestion already submits the live board URLs automatically; this is
 * for the one-off bulk submission of the whole sitemap after the key file
 * ships to production, or for ad-hoc pushes.
 */
import { siteBase, submitIndexNow, urlsFromSitemapFile } from "../apps/web/lib/indexnow";
import { readFile } from "node:fs/promises";

async function urlsFromFile(file: string): Promise<string[]> {
  const text = await readFile(file, "utf8");
  return text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith("#"));
}

async function main() {
  const args = process.argv.slice(2);
  const base = siteBase();
  let urls: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i]!;
    if (a === "--urls-file" || a === "--sitemap") {
      const file = args[++i];
      if (!file || file.startsWith("--")) throw new Error(`${a} requires a file path`);
      urls.push(...(a === "--urls-file" ? await urlsFromFile(file) : await urlsFromSitemapFile(file)));
    } else if (a.startsWith("/") && !a.startsWith("//")) urls.push(`${base}${a}`);
    else if (/^https:\/\//i.test(a)) urls.push(a);
    else throw new Error(`unsupported argument or URL: ${a}`);
  }
  urls = [...new Set(urls)];
  if (!urls.length) {
    console.error("[indexnow] no URLs given");
    process.exit(1);
  }
  const status = await submitIndexNow(urls, base);
  const result = status === 412 ? "key-file-unverified" : status === 400 ? "unsafe-host-or-url" : status ?? "network-error";
  console.log(`[indexnow] submitted ${urls.length} url(s) -> ${result === 200 || result === 202 ? `HTTP ${result}` : result}`);
  if (status === null || status >= 400) process.exit(2);
}

main().catch((e) => {
  console.error(`[indexnow] ${(e as Error).message}`);
  process.exit(1);
});
