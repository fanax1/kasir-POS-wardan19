import { getNamaBulanPendek, getWibParts } from "@/lib/format";
import type { DashboardSummary, Transaction, TransactionItem } from "@/types/database";

export function computeDashboardSummary(
  transactions: Transaction[],
  items: TransactionItem[],
  year: number,
  month: number
): DashboardSummary {
  const nowParts = getWibParts(new Date());
  const todayIso = nowParts.isoDate;

  // Compute yesterday in WIB using UTC midnight shift
  const todayMidnightWib = new Date(`${todayIso}T00:00:00+07:00`);
  const yesterdayDate = new Date(todayMidnightWib.getTime() - 24 * 60 * 60 * 1000);
  const yesterdayIso = getWibParts(yesterdayDate).isoDate;

  let todayRevenue = 0;
  let yesterdayRevenue = 0;
  let todayCount = 0;
  let todayVoidCount = 0;

  const monthlyTotals = Array.from({ length: 12 }, (_, idx) => ({
    month: idx + 1,
    label: getNamaBulanPendek(idx + 1),
    revenue: 0,
    count: 0,
  }));

  const itemsByTx = new Map<string, TransactionItem[]>();
  for (const item of items) {
    const arr = itemsByTx.get(item.transaction_id) ?? [];
    arr.push(item);
    itemsByTx.set(item.transaction_id, arr);
  }

  const todayMenuMap = new Map<string, number>();
  const monthMenuMap = new Map<string, { nama: string; qty: number; revenue: number }>();
  const monthCashierMap = new Map<
    string,
    { kasir_id: string; kasir_nama: string; count: number; revenue: number }
  >();

  for (const tx of transactions) {
    const txWib = getWibParts(tx.created_at);

    if (txWib.isoDate === todayIso && tx.status === "void") {
      todayVoidCount += 1;
    }

    if (tx.status !== "paid") continue;

    if (txWib.isoDate === todayIso) {
      todayRevenue += tx.total;
      todayCount += 1;
      const txItems = itemsByTx.get(tx.id) ?? [];
      for (const line of txItems) {
        todayMenuMap.set(
          line.nama_snapshot,
          (todayMenuMap.get(line.nama_snapshot) ?? 0) + line.qty
        );
      }
    }

    if (txWib.isoDate === yesterdayIso) {
      yesterdayRevenue += tx.total;
    }

    if (txWib.year === year) {
      const bucket = monthlyTotals[txWib.month - 1];
      if (bucket) {
        bucket.revenue += tx.total;
        bucket.count += 1;
      }

      if (txWib.month === month) {
        const txItems = itemsByTx.get(tx.id) ?? [];
        for (const line of txItems) {
          const prev = monthMenuMap.get(line.nama_snapshot) ?? {
            nama: line.nama_snapshot,
            qty: 0,
            revenue: 0,
          };
          prev.qty += line.qty;
          prev.revenue += line.subtotal;
          monthMenuMap.set(line.nama_snapshot, prev);
        }

        const cashierPrev = monthCashierMap.get(tx.kasir_id) ?? {
          kasir_id: tx.kasir_id,
          kasir_nama: tx.kasir_nama,
          count: 0,
          revenue: 0,
        };
        cashierPrev.count += 1;
        cashierPrev.revenue += tx.total;
        monthCashierMap.set(tx.kasir_id, cashierPrev);
      }
    }
  }

  let topMenuToday: { nama: string; qty: number } | null = null;
  for (const [nama, qty] of todayMenuMap.entries()) {
    if (!topMenuToday || qty > topMenuToday.qty) {
      topMenuToday = { nama, qty };
    }
  }

  const topMenusInMonth = Array.from(monthMenuMap.values())
    .sort((a, b) => b.qty - a.qty || b.revenue - a.revenue)
    .slice(0, 8);

  const revenueByCashier = Array.from(monthCashierMap.values()).sort(
    (a, b) => b.revenue - a.revenue
  );

  return {
    year,
    month,
    todayRevenue,
    yesterdayRevenue,
    todayCount,
    todayVoidCount,
    todayAverage: todayCount > 0 ? Math.round(todayRevenue / todayCount) : 0,
    topMenuToday,
    monthlySeries: monthlyTotals,
    topMenusInMonth,
    revenueByCashier,
  };
}
