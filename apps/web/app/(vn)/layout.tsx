import type { Metadata, Viewport } from "next";
import { getServerEnv } from "@surge/config";
import "../fonts.css";
import "../globals.css";
import "../trends.css";

const env = getServerEnv();

export const metadata: Metadata = {
  metadataBase: new URL(env.NEXT_PUBLIC_APP_URL),
  title: { default: "SurgeIndex — Top 10 đang nổi, cập nhật mỗi giờ", template: "%s · SurgeIndex" },
  applicationName: "SurgeIndex",
  robots: { index: true, follow: true },
  verification: { google: "EYIM5TZ5bYC-mU2fepzKVs-RRmZ-71sCnyIJC8QsQyc" },
};

export const viewport: Viewport = { themeColor: "#06070a", colorScheme: "dark" };

export default function VnRootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi" data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}
