"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowDownRight, ArrowUpRight, Award, ReceiptText } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Button } from "@/components/ui/button";
import {
  formatCompactRupiah,
  formatRupiah,
  getNamaBulanPanjang,
} from "@/lib/format";
import type { DashboardSummary } from "@/types/database";

interface DashboardClientProps {
  summary: DashboardSummary;
  yearOptions: number[];
}

interface ChartTooltipProps {
  active?: boolean;
  payload?: Array<{
    payload: {
      month: number;
      label: string;
      revenue: number;
      count: number;
    };
  }>;
}

function RevenueTooltip({ active, payload }: ChartTooltipProps) {
  if (!active || !payload?.length) return null;
  const point = payload[0].payload;
  return (
    <div className="rounded-[14px] border border-night-rule bg-night-3 px-3.5 py-2.5 shadow-xl">
      <p className="text-[12px] font-semibold text-accent-soft">
        {getNamaBulanPanjang(point.month)}
      </p>
      <p className="mt-0.5 text-[15px] font-semibold tabular-nums text-paper">
        {formatRupiah(point.revenue)}
      </p>
      <p className="text-[11px] text-night-muted tabular-nums">
        {point.count} transaksi lunas
      </p>
    </div>
  );
}

export function DashboardClient({
  summary,
  yearOptions,
}: DashboardClientProps) {
  const router = useRouter();

  const updatePeriod = (nextYear: number, nextMonth: number) => {
    router.push(`/dashboard?year=${nextYear}&month=${nextMonth}`);
  };

  const hasDelta = summary.yesterdayRevenue > 0;
  const deltaPct = hasDelta
    ? Math.round(
        ((summary.todayRevenue - summary.yesterdayRevenue) /
          summary.yesterdayRevenue) *
          100
      )
    : null;

  const selectedMonthName = getNamaBulanPanjang(summary.month);
  const maxCashierRev = Math.max(
    1,
    ...summary.revenueByCashier.map((c) => c.revenue)
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-[28px] sm:text-[32px] leading-[1.1] tracking-[-0.02em] text-paper">
            Ringkasan Warkop
          </h1>
          <p className="mt-1 text-[14px] text-night-muted">
            Catatan omzet harian dan bulanan Warkop Andalan 19 (WIB).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5">
            <label htmlFor="dash-month" className="sr-only">
              Pilih bulan
            </label>
            <select
              id="dash-month"
              value={summary.month}
              onChange={(e) =>
                updatePeriod(summary.year, Number(e.target.value))
              }
              className="h-[44px] rounded-full border border-night-rule bg-night-2 px-4 text-[14px] text-paper focus-visible:border-accent-soft focus-visible:outline-2 focus-visible:outline-accent-soft"
            >
              {Array.from({ length: 12 }, (_, idx) => idx + 1).map((m) => (
                <option key={m} value={m}>
                  {getNamaBulanPanjang(m)}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <label htmlFor="dash-year" className="sr-only">
              Pilih tahun
            </label>
            <select
              id="dash-year"
              value={summary.year}
              onChange={(e) =>
                updatePeriod(Number(e.target.value), summary.month)
              }
              className="h-[44px] rounded-full border border-night-rule bg-night-2 px-4 text-[14px] tabular-nums text-paper focus-visible:border-accent-soft focus-visible:outline-2 focus-visible:outline-accent-soft"
            >
              {yearOptions.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* 4 Stat Cards */}
      <section
        aria-label="Statistik hari ini"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <div className="rounded-[20px] border border-night-rule bg-night-2 p-5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-night-muted">
            Omzet Hari Ini
          </p>
          <p className="mt-2 font-serif text-[32px] sm:text-[36px] font-light leading-none tracking-[-0.03em] tabular-nums text-paper">
            {formatRupiah(summary.todayRevenue)}
          </p>
          <div className="mt-3 flex items-center gap-1 text-[12px]">
            {deltaPct === null ? (
              <span className="text-night-muted">
                Pembanding kemarin belum ada
              </span>
            ) : deltaPct >= 0 ? (
              <span className="inline-flex items-center gap-1 font-medium text-success tabular-nums">
                <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                +{deltaPct}% dari kemarin
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 font-medium text-danger-text tabular-nums">
                <ArrowDownRight className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                {deltaPct}% dari kemarin
              </span>
            )}
          </div>
        </div>

        <div className="rounded-[20px] border border-night-rule bg-night-2 p-5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-night-muted">
            Transaksi Hari Ini
          </p>
          <p className="mt-2 font-serif text-[32px] sm:text-[36px] font-light leading-none tracking-[-0.03em] tabular-nums text-paper">
            {summary.todayCount}
          </p>
          <p className="mt-3 text-[12px] text-night-muted tabular-nums">
            {summary.todayVoidCount > 0
              ? `${summary.todayVoidCount} transaksi dibatalkan (void)`
              : "Semua transaksi lunas"}
          </p>
        </div>

        <div className="rounded-[20px] border border-night-rule bg-night-2 p-5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-night-muted">
            Rata-Rata Nilai Transaksi
          </p>
          <p className="mt-2 font-serif text-[32px] sm:text-[36px] font-light leading-none tracking-[-0.03em] tabular-nums text-paper">
            {formatRupiah(summary.todayAverage)}
          </p>
          <p className="mt-3 text-[12px] text-night-muted">
            Per nota lunas hari ini
          </p>
        </div>

        <div className="rounded-[20px] border border-night-rule bg-night-2 p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-night-muted">
              Menu Terlaris Hari Ini
            </p>
            <Award className="h-4 w-4 text-stamp shrink-0" strokeWidth={1.75} aria-hidden="true" />
          </div>
          {summary.topMenuToday ? (
            <>
              <p className="mt-2 font-serif text-[22px] leading-snug text-paper line-clamp-2">
                {summary.topMenuToday.nama}
              </p>
              <p className="mt-2 text-[12px] font-medium text-accent-soft tabular-nums">
                {summary.topMenuToday.qty} porsi terjual
              </p>
            </>
          ) : (
            <>
              <p className="mt-2 font-serif text-[22px] leading-snug text-night-text">
                Belum ada penjualan
              </p>
              <p className="mt-2 text-[12px] text-night-muted">
                Catat transaksi di kasir
              </p>
            </>
          )}
        </div>
      </section>

      {/* Monthly revenue bar chart */}
      <section
        aria-label={`Omzet bulanan tahun ${summary.year}`}
        className="rounded-[20px] border border-night-rule bg-night-2 p-5 sm:p-6"
      >
        <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
          <div>
            <h2 className="font-serif text-[24px] leading-[1.2] tracking-[-0.01em] text-paper">
              Omzet Bulanan Tahun {summary.year}
            </h2>
            <p className="text-[13px] text-night-muted">
              Bulan terpilih:{" "}
              <span className="font-medium text-accent-soft">
                {selectedMonthName} {summary.year}
              </span>{" "}
              (ketuk batang grafik untuk berpindah bulan)
            </p>
          </div>
        </div>

        <div className="h-[280px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={summary.monthlySeries}
              margin={{ top: 10, right: 8, left: 4, bottom: 0 }}
            >
              <CartesianGrid
                vertical={false}
                stroke="#2c4538"
                strokeDasharray="3 3"
              />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#8fa096", fontSize: 12 }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                width={74}
                tickFormatter={(val: number) => formatCompactRupiah(val)}
                tick={{ fill: "#8fa096", fontSize: 12 }}
              />
              <Tooltip
                cursor={{ fill: "rgba(36, 59, 48, 0.45)" }}
                content={<RevenueTooltip />}
              />
              <Bar
                dataKey="revenue"
                radius={[8, 8, 0, 0]}
              >
                {summary.monthlySeries.map((entry) => (
                  <Cell
                    key={entry.month}
                    cursor="pointer"
                    onClick={() => updatePeriod(summary.year, entry.month)}
                    fill={
                      entry.month === summary.month ? "#b8d9c3" : "#1f7a4d"
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Bottom split: Top menus + Omzet per kasir */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section
          aria-label="Menu terlaris periode terpilih"
          className="rounded-[20px] border border-night-rule bg-night-2 p-5 sm:p-6"
        >
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="font-serif text-[22px] text-paper">
                Menu Terlaris ({selectedMonthName})
              </h2>
              <p className="text-[12px] text-night-muted">
                Urutan berdasarkan jumlah porsi terjual
              </p>
            </div>
          </div>

          {summary.topMenusInMonth.length === 0 ? (
            <div className="rounded-[14px] border border-dashed border-night-rule bg-night/50 p-6 text-center">
              <p className="text-[14px] text-night-text">
                Belum ada penjualan pada {selectedMonthName} {summary.year}.
              </p>
              <Button asChild variant="secondary" size="sm" className="mt-3">
                <Link href="/kasir">
                  <ReceiptText className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  <span>Catat Transaksi</span>
                </Link>
              </Button>
            </div>
          ) : (
            <ul className="divide-y divide-night-rule">
              {summary.topMenusInMonth.map((item, idx) => (
                <li
                  key={item.nama}
                  className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-night text-[12px] font-semibold tabular-nums text-accent-soft">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[14px] font-medium text-paper">
                        {item.nama}
                      </p>
                      <p className="text-[12px] text-night-muted tabular-nums">
                        {item.qty} porsi terjual
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 text-[14px] font-semibold tabular-nums text-paper">
                    {formatRupiah(item.revenue)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section
          aria-label="Omzet per kasir periode terpilih"
          className="rounded-[20px] border border-night-rule bg-night-2 p-5 sm:p-6"
        >
          <div className="mb-4">
            <h2 className="font-serif text-[22px] text-paper">
              Omzet per Kasir ({selectedMonthName})
            </h2>
            <p className="text-[12px] text-night-muted">
              Kontribusi transaksi lunas per akun kasir
            </p>
          </div>

          {summary.revenueByCashier.length === 0 ? (
            <div className="rounded-[14px] border border-dashed border-night-rule bg-night/50 p-6 text-center">
              <p className="text-[14px] text-night-text">
                Belum ada setoran kasir pada {selectedMonthName} {summary.year}.
              </p>
            </div>
          ) : (
            <ul className="flex flex-col gap-4">
              {summary.revenueByCashier.map((c) => {
                const widthPct = Math.max(
                  6,
                  Math.round((c.revenue / maxCashierRev) * 100)
                );
                return (
                  <li key={c.kasir_id} className="flex flex-col gap-1.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <div>
                        <span className="text-[14px] font-medium text-paper">
                          {c.kasir_nama}
                        </span>
                        <span className="ml-2 text-[12px] text-night-muted tabular-nums">
                          {c.count} transaksi
                        </span>
                      </div>
                      <span className="text-[14px] font-semibold tabular-nums text-accent-soft">
                        {formatRupiah(c.revenue)}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-night">
                      <div
                        className="h-full rounded-full bg-accent"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
