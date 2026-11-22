import type { NextRequest } from "next/server";

// Local thumbnail proxy: boards embed remote thumbnails (ytimg, ebayimg,
// media-amazon, redd.it, ibyteimg, gstatic, wikimedia, githubusercontent …) and
// we serve them same-origin so pages only ever reference one image host.
// Whitelisted suffixes only — this is not an open proxy.

const ALLOWED_HOST_SUFFIXES = [
  ".ytimg.com",
  ".redd.it",
  ".redditstatic.com",
  ".redditmedia.com",
  ".githubusercontent.com",
  ".media-amazon.com",
  ".ssl-images-amazon.com",
  ".images-amazon.com",
  ".ebayimg.com",
  ".ibyteimg.com",
  ".tiktokcdn.com",
  ".tiktokcdn-us.com",
  ".tiktokv.com",
  ".byteoversea.com",
  ".wikimedia.org",
  ".gstatic.com",
  ".googleusercontent.com",
  ".twimg.com",
];

function allowed(url: URL): boolean {
  if (url.protocol !== "https:") return false;
  const host = url.hostname.toLowerCase();
  return ALLOWED_HOST_SUFFIXES.some((s) => host.endsWith(s));
}

export async function GET(request: NextRequest) {
  const raw = request.nextUrl.searchParams.get("u");
  if (!raw) return new Response("missing u", { status: 400 });
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return new Response("bad u", { status: 400 });
  }
  if (!allowed(url)) return new Response("host not allowed", { status: 403 });
  let upstream: Response;
  try {
    upstream = await fetch(url, { redirect: "follow" });
  } catch {
    return new Response("upstream failed", { status: 502 });
  }
  if (!upstream.ok || !upstream.body) return new Response("upstream error", { status: 502 });
  const type = upstream.headers.get("content-type") ?? "";
  if (type && !type.startsWith("image/")) return new Response("not an image", { status: 415 });
  return new Response(upstream.body, {
    status: 200,
    headers: {
      "content-type": type || "image/jpeg",
      "cache-control": "public, max-age=86400, stale-while-revalidate=604800",
    },
  });
}
