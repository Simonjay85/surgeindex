import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { TrendShell } from "../../../../components/trends/ui";
import { formatMonth, listArchiveMonths } from "../../../../lib/trends/monthly";

export const revalidate = 1800;

export const metadata: Metadata = {
  title: "Monthly Top 10 roundups",
  description: "Every month of SurgeIndex Top 10 data: the biggest trends on each board, rolled up from daily snapshots.",
  alternates: { canonical: "/top-10/month" },
};

export default async function MonthsIndexPage() {
  const months = await listArchiveMonths();
  return (
    <TrendShell>
      <section className="t-hero is-compact">
        <div className="t-wrap">
          <nav className="t-crumbs" aria-label="Breadcrumb">
            <Link href="/">SurgeIndex</Link>
            <span aria-hidden="true">/</span>
            <Link href="/top-10">Top 10</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">Monthly roundups</span>
          </nav>
          <span className="t-kicker">Monthly roundups</span>
          <h1 className="t-display is-medium">
            Top 10 by <em>month</em>
          </h1>
          <p className="t-lede">Each month&apos;s biggest trends on every board — ranked by days on the daily Top 10 and best position.</p>
        </div>
      </section>
      <div className="t-wrap">
        <ul className="t-archive t-month-index">
          {months.map((m) => (
            <li key={m}>
              <Link href={`/top-10/month/${m}`}>
                <span>{formatMonth(m)}</span>
                <ArrowUpRight size={14} aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </TrendShell>
  );
}
