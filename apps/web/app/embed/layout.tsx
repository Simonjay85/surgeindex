import type { Metadata } from "next";
import "../fonts.css";
import "../globals.css";
import "../trends.css";
import "./embed.css";

export const metadata: Metadata = {
  title: "SurgeIndex embed",
  robots: { index: false, follow: false },
};

export default function EmbedLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="t-embed-body">{children}</body>
    </html>
  );
}
