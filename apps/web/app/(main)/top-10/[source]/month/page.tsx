import { notFound, redirect } from "next/navigation";
import { getMonthBoard, listArchiveMonths } from "../../../../../lib/trends/monthly";
import { getSourceMeta, getSourceMetaByBoardId } from "../../../../../lib/trends/types";

/** `/top-10/<key>/month` → the latest month's rollup. */
export default async function SourceMonthIndex({ params }: { params: Promise<{ source: string }> }) {
  const { source } = await params;
  const meta = getSourceMeta(source) ?? getSourceMetaByBoardId(source);
  if (!meta) notFound();
  const months = await listArchiveMonths();
  for (const month of months) {
    const boards = await Promise.all(meta.regions.map((region) => getMonthBoard(month, meta, region)));
    if (boards.some(Boolean)) redirect(`/top-10/${meta.key}/month/${month}`);
  }
  redirect(`/top-10/${meta.key}`);
}
