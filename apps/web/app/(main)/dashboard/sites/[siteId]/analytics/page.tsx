import Link from "next/link";
import { ArrowLeft, BarChart3, CheckCircle2, Radio, Sparkles } from "lucide-react";
import { notFound } from "next/navigation";
import { getServerEnv } from "@surge/config";
import { AppShell, DataModeBadge, SourceBadge } from "../../../../../../components/app-shell";
import { DashboardShell, DashboardTopline, DemoNotice } from "../../../../../../components/dashboard-shell";
import { requirePageUser } from "../../../../../../lib/server/authorization";
import { getPublicDataProvider } from "../../../../../../lib/server/public-provider";
import { formatRevenue, getSitePageMetrics, getSiteRevenueSummary } from "../../../../../../lib/server/site-stats";

function Series({ points, label }: { points: Array<{ t: string; value: number }>; label: string }) {
  const max = Math.max(...points.map((point) => point.value), 1);
  if (!points.length) return <div className="empty-state"><h3>No accepted snapshots yet</h3><p>Charts appear after the collector and aggregation job have evidence.</p></div>;
  return <div aria-label={label} className="line-chart" style={{ display: "flex", alignItems: "end", gap: 5, padding: "15px 2px 0", borderBottom: "1px solid var(--border)" }}>{points.map((point) => <span key={point.t} title={`${point.t}: ${point.value}`} style={{ flex: 1, height: `${Math.max(7, (point.value / max) * 100)}%`, borderRadius: "6px 6px 0 0", background: "var(--accent-soft)", borderTop: "2px solid var(--accent)" }} />)}</div>;
}
export default async function AnalyticsPage({ params }: { params: Promise<{ siteId: string }> }) {
  const user = await requirePageUser();
  const { siteId } = await params;
  const provider = getPublicDataProvider();
  const revenueEnabled = getServerEnv().PUBLIC_REVENUE_BOARD_ENABLED;
  const site = await provider.getOwnedSite(user.id, siteId);
  if (!site) notFound();
  const isDemo = site.isDemo;
  const [history, visitors, pageviews, active, referrals] = await Promise.all([
    provider.getRankHistory(site.slug),
    provider.getTimeseries(site.slug, "visitors"),
    provider.getTimeseries(site.slug, "pageviews"),
    provider.getTimeseries(site.slug, "active"),
    provider.getTimeseries(site.slug, "referrals"),
  ]);
  const [pageMetrics, revenue] = await Promise.all([
    isDemo ? Promise.resolve([]) : getSitePageMetrics(site.siteId),
    isDemo || !revenueEnabled ? Promise.resolve(null) : getSiteRevenueSummary(site.siteId),
  ]);
  const totalEvents = site.acceptedEvents24h + site.suspectedEvents24h + site.invalidEvents24h;
  const acceptanceRate = totalEvents ? Math.round((site.acceptedEvents24h / totalEvents) * 100) : null;
  const cards = [
    ["Active visitors", site.activeNow == null ? "—" : site.activeNow.toLocaleString(), site.activeSessions == null ? "No live session state" : `${site.activeSessions.toLocaleString()} active sessions`],
    ["Visitors / 24H", site.visitors?.toLocaleString() ?? "—", site.visitors == null ? "Building baseline" : "Accepted unique visitors"],
    ["Visitors / 7D", site.visitors7d?.toLocaleString() ?? "—", site.visitors7d == null ? "No seven-day history" : "Accepted unique visitors"],
    ["Pageviews", site.pageviews24h?.toLocaleString() ?? "—", site.pageviews24h == null ? "No accepted pageviews" : "24-hour accepted pageviews"],
    ["Sessions", site.sessions24h?.toLocaleString() ?? "—", site.engagedSessions24h == null ? "No engagement data" : `${site.engagedSessions24h.toLocaleString()} engaged sessions`],
    ["Engagement", site.engagementRate == null ? "—" : `${Math.round(site.engagementRate * 100)}%`, site.avgEngagementSeconds ? `${site.avgEngagementSeconds}s average duration` : "Building engagement baseline"],
    ["Referral clicks", site.surgeReferrals ? site.surgeReferrals.toLocaleString() : "—", "Outbound clicks · not visits"],
    ["Attributed visits", site.surgeAttributedVisits24h ? site.surgeAttributedVisits24h.toLocaleString() : "—", site.surgeAttributedEngagedVisits24h ? `${site.surgeAttributedEngagedVisits24h.toLocaleString()} engaged` : "Confirmed by tracker"],
    ...(revenueEnabled ? [
      ["Sales revenue", revenue ? formatRevenue(revenue.sales) : "—", revenue?.sales.status === "connected" ? "WooCommerce · net confirmed" : "No disclosed sales connector"],
      ["Boost revenue", revenue ? formatRevenue(revenue.boost) : "—", revenue?.boost.status === "connected" ? "Stripe live · net confirmed" : "No live Boost order"],
    ] : []),
  ];
  return <AppShell><DashboardShell active="/dashboard/sites"><DashboardTopline title="Analytics" description={`${site.name} · accepted traffic and referral reporting`} action={<Link className="text-link" href={`/dashboard/sites/${site.siteId}`}><ArrowLeft size={14} /> Site overview</Link>} />{isDemo ? <DemoNotice>Demo metrics are clearly labeled and do not represent production traffic.</DemoNotice> : <div className="demo-ribbon dashboard-notice"><DataModeBadge isDemo={false} compact /> <span>All values are server-side aggregates; raw event rows are never sent to the browser.</span></div>}<div className="section-tight"><div className="dashboard-grid">{cards.map(([label, value, detail]) => <div className="dashboard-card" key={label}><small>{label}</small><strong>{value}</strong><p>{detail}</p></div>)}</div></div><div className="section-tight"><div className="panel"><div className="panel-heading"><div><h2>Page paths</h2><p>Accepted traffic by normalized pathname. Online counts use the last heartbeat path; Public Free does not expose commercial revenue metrics.</p></div><BarChart3 size={17} color="#ef7359" /></div>{pageMetrics.length ? <div style={{ overflowX: "auto" }}><table className="boost-table"><thead><tr><th>Path</th><th>Visitors / 24H</th><th>Pageviews</th><th>Online</th><th>Sessions</th><th>Engagement</th></tr></thead><tbody>{pageMetrics.map((page) => <tr key={page.pathname}><td><strong style={{ fontFamily: "monospace", fontSize: 12 }}>{page.pathname}</strong><small>updated {new Date(page.updatedAt).toLocaleString()}</small></td><td>{page.visitors24h.toLocaleString()}</td><td>{page.pageviews24h.toLocaleString()}</td><td>{page.activeNow.toLocaleString()}<small>{page.activeSessions.toLocaleString()} sessions</small></td><td>{page.sessions24h.toLocaleString()}</td><td>{page.engagementRate == null ? "—" : `${Math.round(page.engagementRate * 100)}%`}<small>{page.avgEngagementSeconds == null ? "—" : `${page.avgEngagementSeconds}s avg`}</small></td></tr>)}</tbody></table></div> : <div className="empty-state"><h3>No page aggregates yet</h3><p>Once accepted tracker events pass through the aggregation job, each normalized path will appear here.</p></div>}</div></div><div className="section-tight"><div className="profile-columns"><div className="panel chart-panel"><div className="panel-heading"><div><h2>Visitors over time</h2><p>Accepted unique visitors, selected snapshot window.</p></div><SourceBadge source={site.verification === "unverified" ? "unverified" : site.verification} compact /></div><Series points={visitors} label="Visitors over time" /></div><div className="panel chart-panel"><div className="panel-heading"><div><h2>Pageviews</h2><p>Accepted pageview events, query and fragment stripped.</p></div><SourceBadge source={site.verification === "unverified" ? "unverified" : site.verification} compact /></div><Series points={pageviews} label="Pageviews over time" /></div></div></div><div className="section-tight"><div className="profile-columns"><div className="panel chart-panel"><div className="panel-heading"><div><h2>Active visitors</h2><p>Visible sessions within the configured heartbeat TTL.</p></div><Radio size={16} color="#2f8b62" /></div><Series points={active} label="Active visitors over time" /></div><div className="panel chart-panel"><div className="panel-heading"><div><h2>SurgeIndex attribution</h2><p>Only landing events confirmed by the destination tracker count as visits.</p></div><SourceBadge source="surgeindex" compact /></div><Series points={referrals} label="SurgeIndex attributed visits over time" /></div></div></div><div className="section-tight"><div className="profile-columns"><div className="panel"><div className="panel-heading"><div><h2>Traffic quality</h2><p>Safe aggregate health, without exposing fraud thresholds.</p></div><CheckCircle2 size={16} color="#2f8b62" /></div><div className="dashboard-list"><div className="dashboard-list-row"><div><strong>Event acceptance</strong><span>Valid events / all stored decisions in the last 24 hours</span></div><strong>{acceptanceRate == null ? "—" : `${acceptanceRate}%`}</strong></div><div className="dashboard-list-row"><div><strong>Suspected events</strong><span>Stored for review; excluded from public metrics</span></div><strong>{site.suspectedEvents24h || "—"}</strong></div><div className="dashboard-list-row"><div><strong>Invalid events</strong><span>Excluded from normal aggregates</span></div><strong>{site.invalidEvents24h || "—"}</strong></div><div className="dashboard-list-row"><div><strong>Last accepted event</strong><span>{site.lastAcceptedEventAt ? new Date(site.lastAcceptedEventAt).toLocaleString() : "None"}</span></div><strong>{site.trackerVersion ?? "—"}</strong></div></div></div><div className="panel"><div className="panel-heading"><div><h2>Rank history</h2><p>Organic snapshots · traffic pipeline does not calibrate Heat Score in Batch 3.</p></div><BarChart3 size={16} color="#ef7359" /></div>{history.length ? <div className="dashboard-list">{history.map((item) => <div className="dashboard-list-row" key={item.period}><div><strong>{item.period}</strong><span>Heat {item.heat || "—"}</span></div><strong>{item.rank ? `#${item.rank}` : "—"}</strong></div>)}</div> : <div className="empty-state"><h3>No rank snapshots yet</h3><p>Production rank history remains empty until the scoring pipeline records an approved snapshot.</p></div>}</div></div></div><div className="section-tight"><div className="method-note"><Sparkles size={13} /> Ownership is verified separately from traffic. A tracker-connected site is measured by the SurgeIndex first-party script; it is not a cryptographic proof that every visitor is human.</div></div></DashboardShell></AppShell>;
}
