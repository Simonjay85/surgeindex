import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  allowedDevOrigins: ["127.0.0.1", "localhost"],
  serverExternalPackages: ["pg", "pg-cloudflare"],
  distDir: process.env.SURGEINDEX_NEXT_DIST_DIR ?? ".next",
  // Belt for incident #262: comingSoon boards (shopee, x) have no month route.
  // The dated-board nav no longer links there; these 308s keep stale
  // bookmarks/crawl edges landing on the live board instead of a 404.
  async redirects() {
    return [
      { source: "/top-10/shopee/month/:ym", destination: "/top-10/shopee", permanent: true },
      { source: "/top-10/x/month/:ym", destination: "/top-10/x", permanent: true },
    ];
  },
  // Security headers at the app layer (SI-5/SI-10). CSP is report-only and
  // permissive so nothing can break; the authoritative stricter policy and
  // Brotli live in the nginx config documented in the deploy runbook.
  async headers() {
    return [
      {
        // Everything except the iframe embeds: those are meant to be framed
        // from other sites, so X-Frame-Options/frame-ancestors must not apply.
        source: "/((?!embed).*)",
        headers: [
          { key: "Content-Security-Policy-Report-Only", value: "default-src * data: blob: 'unsafe-inline' 'unsafe-eval'; frame-ancestors 'self'" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
