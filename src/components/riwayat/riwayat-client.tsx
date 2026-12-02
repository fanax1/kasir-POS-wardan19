"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Ban,
  Download,
  Loader2,
  Printer,
  Search,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { voidTransactionAction } from "@/app/actions/transactions";
import {
  ReceiptPrintPortal,
  type StorePrintMeta,
} from "@/components/receipt-print";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  formatRupiah,
  formatTanggalWib,
  getWibParts,
  labelMetodeBayar,
  labelStatusTransaksi,
} from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Transaction, UserProfile } from "@/types/database";

interface RiwayatClientProps {
  user: UserProfile;
  initialTransactions: Transaction[];
  store: StorePrintMeta;
}

type StatusFilter = "all" | "paid" | "void";

export function RiwayatClient({
  user,
  initialTransactions,
  store,
}: RiwayatClientProps) {
  const router = useRouter();
  const todayWib = getWibParts(new Date()).isoDate;

  const [transactions, setTransactions] =
    useState<Transaction[]>(initialTransactions);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");

  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);
  const [printTarget, setPrintTarget] = useState<Transaction | null>(null);
  const [voidOpen, setVoidOpen] = useState(false);
  const [voidReason, setVoidReason] = useState("");
  const [voidLoading, setVoidLoading] = useState(false);
  const [voidError, setVoidError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (statusFilter !== "all" && tx.status !== statusFilter) return false;
      if (q) {
        const matchNo = tx.nomor.toLowerCase().includes(q);
        const matchKasir = tx.kasir_nama.toLowerCase().includes(q);
        if (!matchNo && !matchKasir) return false;
      }
      const txWibDate = getWibParts(tx.created_at).isoDate;
      if (startDate && txWibDate < startDate) return false;
      if (endDate && txWibDate > endDate) return false;
      return true;
    });
  }, [transactions, statusFilter, search, startDate, endDate]);

  const paidTotal = useMemo(
    () =>
      filtered
        .filter((t) => t.status === "paid")
        .reduce((sum, t) => sum + t.total, 0),
    [filtered]
  );

  const applyPreset = (preset: "today" | "7days" | "month" | "all") => {
    const now = new Date();
    const wib = getWibParts(now);
    if (preset === "all") {
      setStartDate("");
      setEndDate("");
      return;
    }
    if (preset === "today") {
      setStartDate(wib.isoDate);
      setEndDate(wib.isoDate);
      return;
    }
    if (preset === "7days") {
      const start = new Date(
        new Date(`${wib.isoDate}T00:00:00+07:00`).getTime() -
          6 * 24 * 60 * 60 * 1000
      );
      setStartDate(getWibParts(start).isoDate);
      setEndDate(wib.isoDate);
      return;
    }
    const mm = String(wib.month).padStart(2, "0");
    setStartDate(`${wib.year}-${mm}-01`);
    setEndDate(wib.isoDate);
  };

  const exportUrl = useMemo(() => {
    const params = new URLSearchParams();
    if (startDate) params.set("startDate", startDate);
    if (endDate) params.set("endDate", endDate);
    if (search.trim()) params.set("search", search.trim());
    if (statusFilter !== "all") params.set("status", statusFilter);
    return `/api/transactions/export?${params.toString()}`;
  }, [startDate, endDate, search, statusFilter]);

  const handleReprint = (tx: Transaction) => {
    setPrintTarget(tx);
    requestAnimationFrame(() => {
      setTimeout(() => {
        window.print();
      }, 60);
    });
  };

  const handleVoidSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTx || voidLoading) return;
    if (voidReason.trim().length < 3) {
      setVoidError("Alasan pembatalan wajib diisi (minimal 3 karakter).");
      return;
    }

    setVoidLoading(true);
    setVoidError(null);

    const res = await voidTransactionAction({
      transactionId: selectedTx.id,
      reason: voidReason.trim(),
    });

    setVoidLoading(false);

    if (!res.ok) {
      setVoidError(res.error);
      return;
    }

    setTransactions((prev) =>
      prev.map((t) => (t.id === res.transaction.id ? res.transaction : t))
    );
    setSelectedTx(res.transaction);
    setVoidOpen(false);
    setVoidReason("");
    toast.success(`Transaksi ${res.transaction.nomor} dibatalkan (Void).`);
    router.refresh();
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-[28px] sm:text-[32px] leading-[1.1] tracking-[-0.02em] text-paper">
            Riwayat Transaksi
          </h1>
          <p className="mt-1 text-[14px] text-night-muted">
            {user.role === "owner"
              ? "Seluruh catatan transaksi warkop dalam waktu WIB."
              : `Daftar transaksi yang dicatat oleh ${user.nama}.`}
          </p>
        </div>

        <a
          href={exportUrl}
          className="inline-flex h-[44px] items-center justify-center gap-2 rounded-full border border-night-rule bg-night-2 px-4 text-[14px] font-medium text-paper transition-colors hover:bg-night-3"
        >
          <Download className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          <span>Ekspor CSV</span>
        </a>
      </div>

      {/* Filters */}
      <section
        aria-label="Filter riwayat transaksi"
        className="rounded-[20px] border border-night-rule bg-night-2 p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-center gap-2 pb-4 border-b border-night-rule">
          <button
            type="button"
            onClick={() => applyPreset("all")}
            className={cn(
              "h-[40px] rounded-full px-3.5 text-[13px] font-medium transition-colors",
              !startDate && !endDate
                ? "bg-accent text-paper"
                : "border border-night-rule bg-night text-night-text hover:bg-night-3"
            )}
          >
            Semua Waktu
          </button>
          <button
            type="button"
            onClick={() => applyPreset("today")}
            className={cn(
              "h-[40px] rounded-full px-3.5 text-[13px] font-medium transition-colors",
              startDate === todayWib && endDate === todayWib
                ? "bg-accent text-paper"
                : "border border-night-rule bg-night text-night-text hover:bg-night-3"
            )}
          >
            Hari Ini
          </button>
          <button
            type="button"
            onClick={() => applyPreset("7days")}
            className="h-[40px] rounded-full border border-night-rule bg-night px-3.5 text-[13px] font-medium text-night-text hover:bg-night-3"
          >
            7 Hari Terakhir
          </button>
          <button
            type="button"
            onClick={() => applyPreset("month")}
            className="h-[40px] rounded-full border border-night-rule bg-night px-3.5 text-[13px] font-medium text-night-text hover:bg-night-3"
          >
            Bulan Ini
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <label htmlFor="tx-search" className="mb-1 block text-[12px] text-night-muted">
              Cari Nomor / Kasir
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-night-muted"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <Input
                id="tx-search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="WRD-20261202-..."
                className="bg-night pl-10 pr-9"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Hapus pencarian transaksi"
                  className="absolute right-1 top-1/2 inline-flex h-[38px] w-[38px] -translate-y-1/2 items-center justify-center rounded-full text-night-muted hover:text-paper"
                >
                  <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="tx-start" className="mb-1 block text-[12px] text-night-muted">
              Dari Tanggal (WIB)
            </label>
            <Input
              id="tx-start"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="bg-night"
            />
          </div>

          <div>
            <label htmlFor="tx-end" className="mb-1 block text-[12px] text-night-muted">
              Sampai Tanggal (WIB)
            </label>
            <Input
              id="tx-end"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="bg-night"
            />
          </div>

          <div>
            <label htmlFor="tx-status" className="mb-1 block text-[12px] text-night-muted">
              Status
            </label>
            <select
              id="tx-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
              className="h-[46px] w-full rounded-[14px] border border-night-rule bg-night px-4 text-[15px] text-paper focus-visible:border-accent-soft focus-visible:outline-2 focus-visible:outline-accent-soft"
            >
              <option value="all">Semua Status</option>
              <option value="paid">Lunas</option>
              <option value="void">Void</option>
            </select>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-night-rule pt-3 text-[13px] text-night-text">
          <span className="tabular-nums">
            Menampilkan <strong className="text-paper">{filtered.length}</strong> transaksi
          </span>
          <span className="tabular-nums">
            Total lunas terfilter:{" "}
            <strong className="text-accent-soft">{formatRupiah(paidTotal)}</strong>
          </span>
        </div>
      </section>

      {/* Transactions List / Table */}
      {transactions.length === 0 ? (
        <div className="rounded-[20px] border border-night-rule bg-night-2 p-8 text-center">
          <h2 className="font-serif text-[22px] text-paper">
            Belum ada transaksi tercatat
          </h2>
          <p className="mt-1.5 text-[14px] text-night-muted">
            Catat pesanan pertama melalui halaman kasir untuk melihat riwayat di sini.
          </p>
          <Button asChild className="mt-5">
            <Link href="/kasir">Buka Halaman Kasir</Link>
          </Button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-[20px] border border-night-rule bg-night-2 p-8 text-center">
          <h2 className="font-serif text-[22px] text-paper">
            Tidak ada transaksi yang cocok
          </h2>
          <p className="mt-1.5 text-[14px] text-night-muted">
            Ubah rentang tanggal, status, atau kata kunci pencarian Anda.
          </p>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setSearch("");
              setStatusFilter("all");
              setStartDate("");
              setEndDate("");
            }}
            className="mt-4"
          >
            Reset Filter
          </Button>
        </div>
      ) : (
        <>
          {/* Mobile card layout (zero horizontal overflow) */}
          <div className="flex flex-col gap-3 sm:hidden">
            {filtered.map((tx) => (
              <button
                key={tx.id}
                type="button"
                onClick={() => {
                  setSelectedTx(tx);
                  setVoidOpen(false);
                  setVoidError(null);
                }}
                className="flex w-full flex-col gap-2 rounded-[14px] border border-night-rule bg-night-2 p-4 text-left transition-colors hover:bg-night-3/60"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[13px] font-semibold text-paper">
                    {tx.nomor}
                  </span>
                  <Badge variant={tx.status === "paid" ? "paid" : "void"}>
                    {labelStatusTransaksi(tx.status)}
                  </Badge>
                </div>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[12px] text-night-muted">
                    {formatTanggalWib(tx.created_at)}
                  </span>
                  <span className="font-semibold tabular-nums text-paper">
                    {formatRupiah(tx.total)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[12px] text-night-text">
                  <span>Kasir: {tx.kasir_nama}</span>
                  <span>{labelMetodeBayar(tx.metode_bayar)}</span>
                </div>
              </button>
            ))}
          </div>

          {/* Desktop/tablet table */}
          <div className="hidden sm:block overflow-hidden rounded-[20px] border border-night-rule bg-night-2">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-night-rule text-[10px] font-semibold uppercase tracking-[0.06em] text-night-muted">
                  <th className="px-5 py-3.5">Nomor Transaksi</th>
                  <th className="px-5 py-3.5">Waktu (WIB)</th>
                  <th className="px-5 py-3.5">Kasir</th>
                  <th className="px-5 py-3.5">Metode</th>
                  <th className="px-5 py-3.5 text-right">Total</th>
                  <th className="px-5 py-3.5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-night-rule">
                {filtered.map((tx) => (
                  <tr
                    key={tx.id}
                    onClick={() => {
                      setSelectedTx(tx);
                      setVoidOpen(false);
                      setVoidError(null);
                    }}
                    className="cursor-pointer transition-colors hover:bg-night-3/50"
                  >
                    <td className="px-5 py-3.5 font-mono text-[13px] text-paper">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedTx(tx);
                          setVoidOpen(false);
                          setVoidError(null);
                        }}
                        className="text-left underline-offset-4 hover:underline"
                      >
                        {tx.nomor}
                      </button>
                    </td>
                    <td className="px-5 py-3.5 text-[13px] text-night-muted">
                      {formatTanggalWib(tx.created_at)}
                    </td>
                    <td className="px-5 py-3.5 text-[14px] text-night-text">
                      {tx.kasir_nama}
                    </td>
                    <td className="px-5 py-3.5 text-[14px] text-night-text">
                      {labelMetodeBayar(tx.metode_bayar)}
                    </td>
                    <td className="px-5 py-3.5 text-right text-[15px] font-semibold tabular-nums text-paper">
                      {formatRupiah(tx.total)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Badge variant={tx.status === "paid" ? "paid" : "void"}>
                        {labelStatusTransaksi(tx.status)}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Detail & Reprint / Void Dialog */}
      <Dialog
        open={Boolean(selectedTx)}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedTx(null);
            setVoidOpen(false);
            setVoidReason("");
            setVoidError(null);
          }
        }}
      >
        <DialogContent>
          {selectedTx && (
            <div className="flex flex-col gap-5">
              <DialogHeader>
                <div className="flex items-center gap-2.5">
                  <Badge variant={selectedTx.status === "paid" ? "paid" : "void"}>
                    {labelStatusTransaksi(selectedTx.status)}
                  </Badge>
                  <span className="font-mono text-[13px] text-night-muted">
                    {selectedTx.nomor}
                  </span>
                </div>
                <DialogTitle className="mt-1">Detail Transaksi</DialogTitle>
                <DialogDescription>
                  {formatTanggalWib(selectedTx.created_at)} WIB · Kasir:{" "}
                  {selectedTx.kasir_nama}
                </DialogDescription>
              </DialogHeader>

              {selectedTx.status === "void" && selectedTx.void_reason && (
                <div className="rounded-[14px] border border-danger/40 bg-danger-tint px-4 py-3 text-[13px] text-danger-text">
                  <p className="font-semibold">Transaksi Dibatalkan (Void)</p>
                  <p className="mt-0.5">Alasan: {selectedTx.void_reason}</p>
                </div>
              )}

              <div className="rounded-[14px] border border-night-rule bg-night p-4">
                <p className="mb-2.5 text-[10px] font-semibold uppercase tracking-[0.06em] text-night-muted">
                  Rincian Pesanan
                </p>
                <ul className="flex flex-col gap-2.5 divide-y divide-night-rule/70">
                  {(selectedTx.items ?? []).map((item) => (
                    <li key={item.id} className="pt-2.5 first:pt-0">
                      <div className="flex items-baseline justify-between gap-2 text-[14px]">
                        <span className="font-medium text-paper">
                          {item.nama_snapshot}
                        </span>
                        <span className="font-semibold tabular-nums text-paper">
                          {formatRupiah(item.subtotal)}
                        </span>
                      </div>
                      <div className="mt-0.5 flex items-center justify-between text-[12px] text-night-muted tabular-nums">
                        <span>
                          {item.qty} x {formatRupiah(item.harga_snapshot)}
                        </span>
                        {item.catatan && (
                          <span className="italic text-accent-soft">
                            &ldquo;{item.catatan}&rdquo;
                          </span>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>

                <div className="mt-4 flex flex-col gap-1.5 border-t border-dashed border-night-rule pt-3 text-[13px]">
                  <div className="flex justify-between text-night-text">
                    <span>Subtotal</span>
                    <span className="tabular-nums">{formatRupiah(selectedTx.subtotal)}</span>
                  </div>
                  {selectedTx.diskon > 0 && (
                    <div className="flex justify-between text-night-muted">
                      <span>Diskon</span>
                      <span className="tabular-nums">-{formatRupiah(selectedTx.diskon)}</span>
                    </div>
                  )}
                  <div className="flex justify-between pt-1 text-[16px] font-semibold text-paper">
                    <span>Total</span>
                    <span className="tabular-nums">{formatRupiah(selectedTx.total)}</span>
                  </div>
                  <div className="flex justify-between text-night-text">
                    <span>Bayar ({labelMetodeBayar(selectedTx.metode_bayar)})</span>
                    <span className="tabular-nums">{formatRupiah(selectedTx.uang_diterima)}</span>
                  </div>
                  <div className="flex justify-between text-night-text">
                    <span>Kembalian</span>
                    <span className="tabular-nums text-success">
                      {formatRupiah(selectedTx.kembalian)}
                    </span>
                  </div>
                </div>
              </div>

              {voidOpen && user.role === "owner" && selectedTx.status === "paid" ? (
                <form onSubmit={handleVoidSubmit} className="flex flex-col gap-3 rounded-[14px] border border-danger/40 bg-night p-4">
                  <label
                    htmlFor="void-reason-input"
                    className="text-[13px] font-medium text-paper"
                  >
                    Alasan Pembatalan (Wajib)
                  </label>
                  <Input
                    id="void-reason-input"
                    value={voidReason}
                    onChange={(e) => setVoidReason(e.target.value)}
                    placeholder="Contoh: salah input pesanan pelanggan"
                    maxLength={240}
                    autoFocus
                  />
                  {voidError && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 text-[13px] text-danger-text"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                      <span>{voidError}</span>
                    </div>
                  )}
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      onClick={() => {
                        setVoidOpen(false);
                        setVoidError(null);
                      }}
                      disabled={voidLoading}
                      className="flex-1"
                    >
                      Batal
                    </Button>
                    <Button
                      type="submit"
                      variant="destructive"
                      disabled={voidLoading}
                      className="flex-1"
                    >
                      {voidLoading ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          <span>Memproses...</span>
                        </>
                      ) : (
                        "Konfirmasi Void"
                      )}
                    </Button>
                  </div>
                </form>
              ) : (
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <Button
                    size="lg"
                    onClick={() => handleReprint(selectedTx)}
                    className="flex-1"
                  >
                    <Printer className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                    <span>Cetak Ulang (Salinan)</span>
                  </Button>
                  {user.role === "owner" && selectedTx.status === "paid" && (
                    <Button
                      variant="outline"
                      onClick={() => setVoidOpen(true)}
                      className="h-[52px] border-danger/50 text-danger-text hover:bg-danger-tint"
                    >
                      <Ban className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                      <span>Void</span>
                    </Button>
                  )}
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <ReceiptPrintPortal
        transaction={printTarget}
        isReprint={true}
        store={store}
      />
    </div>
  );
}
