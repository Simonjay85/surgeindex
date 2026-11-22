/**
 * Route remote thumbnails through the local /img/ proxy so browsers only ever
 * see same-origin image hosts (SI-12). Same-origin and empty values pass through.
 */
export function proxiedImg(src: string | null | undefined): string | undefined {
  if (!src) return undefined;
  if (/^https?:\/\//i.test(src)) return `/img/?u=${encodeURIComponent(src)}`;
  return src;
}
