import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  allowedDevOrigins: ["127.0.0.1", "localhost"],
  serverExternalPackages: ["pg", "pg-cloudflare"],
  distDir: process.env.SURGEINDEX_NEXT_DIST_DIR ?? ".next",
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
