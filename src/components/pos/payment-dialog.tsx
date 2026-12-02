"use client";

import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Printer,
  QrCode,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "sonner";
import { createTransactionAction } from "@/app/actions/transactions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { formatRupiah, labelMetodeBayar } from "@/lib/format";
import { generateDynamicQris } from "@/lib/qris";
import { cn } from "@/lib/utils";
import type { CartItem } from "@/stores/cart-store";
import type { PaymentMethod, Transaction } from "@/types/database";

interface PaymentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: CartItem[];
  diskon: number;
  onSuccess: (tx: Transaction) => void;
  onPrintTransaction: (tx: Transaction) => void;
}

const METHODS: { value: PaymentMethod; label: string }[] = [
  { value: "tunai", label: "Tunai" },
  { value: "qris", label: "QRIS" },
  { value: "transfer", label: "Transfer" },
];

const QUICK_NOMINALS = [20_000, 50_000, 100_000];

function PaymentDialogBody({
  items,
  diskon,
  onClose,
  onSuccess,
  onPrintTransaction,
}: Omit<PaymentDialogProps, "open" | "onOpenChange"> & {
  onClose: () => void;
}) {
  const subtotal = items.reduce((sum, item) => sum + item.harga * item.qty, 0);
  const safeDiscount = Math.min(Math.max(0, diskon), subtotal);
  const total = Math.max(0, subtotal - safeDiscount);

  const [metode, setMetode] = useState<PaymentMethod>("tunai");
  const [cashInput, setCashInput] = useState<string>(String(total));
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedTx, setSavedTx] = useState<Transaction | null>(null);

  const staticQris = (process.env.NEXT_PUBLIC_QRIS_STATIC_STRING ?? "").trim();

  const qrisState = useMemo(() => {
    if (metode !== "qris") {
      return { value: null as string | null, warning: null as string | null };
    }
    if (!staticQris) {
      return {
        value: null,
        warning:
          "QRIS statis toko belum dikonfigurasi. Isi variabel NEXT_PUBLIC_QRIS_STATIC_STRING di file .env.local lalu muat ulang aplikasi.",
      };
    }
    if (total <= 0) {
      return {
        value: null,
        warning:
          "Nominal tagihan Rp 0 tidak dapat dibuatkan kode QRIS. Gunakan metode Tunai atau Transfer.",
      };
    }
    try {
      return {
        value: generateDynamicQris(staticQris, total),
        warning: null,
      };
    } catch (err) {
      return {
        value: null,
        warning:
          err instanceof Error
            ? err.message
            : "Format NEXT_PUBLIC_QRIS_STATIC_STRING tidak valid.",
      };
    }
  }, [metode, staticQris, total]);

  const parsedCash = Number(cashInput.replace(/\D/g, "") || "0");
  const kembalian = metode === "tunai" ? parsedCash - total : 0;
  const isCashEnough = metode !== "tunai" || parsedCash >= total;
  const isQrisReady = metode !== "qris" || Boolean(qrisState.value);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (!isCashEnough) {
      setErrorMsg("Uang diterima masih kurang dari total pembayaran.");
      return;
    }
    if (metode === "qris" && !qrisState.value) {
      setErrorMsg(
        qrisState.warning ?? "QRIS dinamis belum siap. Periksa konfigurasi QRIS."
      );
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    const result = await createTransactionAction({
      items: items.map((i) => ({
        menu_item_id: i.menu_item_id,
        qty: i.qty,
        catatan: i.catatan,
      })),
      diskon: safeDiscount,
      metode_bayar: metode,
      uang_diterima: metode === "tunai" ? parsedCash : total,
    });

    setSubmitting(false);

    if (!result.ok) {
      setErrorMsg(result.error);
      toast.error(result.error);
      return;
    }

    setSavedTx(result.transaction);
    onSuccess(result.transaction);

    toast.success(`Transaksi ${result.transaction.nomor} tersimpan`, {
      action: {
        label: "Cetak",
        onClick: () => onPrintTransaction(result.transaction),
      },
    });
  };

  if (savedTx) {
    return (
      <div className="flex flex-col gap-5">
        <DialogHeader>
          <div className="flex items-center gap-2 text-success">
            <CheckCircle2 className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            <span className="text-[12px] font-semibold uppercase tracking-[0.06em]">
              Transaksi Tersimpan
            </span>
          </div>
          <DialogTitle className="mt-1">Nota Siap Dicetak</DialogTitle>
          <DialogDescription>
            Nomor transaksi{" "}
            <span className="font-mono text-paper">{savedTx.nomor}</span>
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-[14px] border border-night-rule bg-night p-4">
          <div className="flex items-center justify-between text-[13px] text-night-text">
            <span>Metode Bayar</span>
            <span className="font-medium text-paper">
              {labelMetodeBayar(savedTx.metode_bayar)}
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between text-[14px] text-night-text">
            <span>Total Tagihan</span>
            <span className="font-semibold tabular-nums text-paper">
              {formatRupiah(savedTx.total)}
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between text-[14px] text-night-text">
            <span>Uang Diterima</span>
            <span className="tabular-nums text-paper">
              {formatRupiah(savedTx.uang_diterima)}
            </span>
          </div>
          <div className="mt-3 flex items-baseline justify-between border-t border-night-rule pt-3">
            <span className="text-[13px] text-night-muted">Kembalian</span>
            <span className="font-serif text-[30px] leading-none tabular-nums text-success">
              {formatRupiah(savedTx.kembalian)}
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          <Button
            size="lg"
            onClick={() => onPrintTransaction(savedTx)}
            className="w-full"
          >
            <Printer className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            <span>Cetak Nota</span>
          </Button>
          <Button variant="secondary" onClick={onClose} className="w-full">
            Transaksi Baru
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <DialogHeader>
        <DialogTitle>Pembayaran</DialogTitle>
        <DialogDescription>
          Periksa total pesanan lalu pilih metode pembayaran.
        </DialogDescription>
      </DialogHeader>

      {metode !== "qris" && (
        <div className="rounded-[14px] border border-night-rule bg-night p-4">
          <span className="text-[10px] font-semibold uppercase tracking-[0.06em] text-night-muted">
            Total Tagihan
          </span>
          <div className="mt-1 font-serif text-[36px] leading-none tracking-[-0.02em] tabular-nums text-paper">
            {formatRupiah(total)}
          </div>
          {safeDiscount > 0 && (
            <p className="mt-1.5 text-[12px] text-night-muted tabular-nums">
              Subtotal {formatRupiah(subtotal)}, diskon {formatRupiah(safeDiscount)}
            </p>
          )}
        </div>
      )}

      <div>
        <span className="mb-2 block text-[13px] font-medium text-night-text">
          Metode Pembayaran
        </span>
        <div className="grid grid-cols-3 gap-2">
          {METHODS.map((m) => {
            const active = metode === m.value;
            return (
              <button
                key={m.value}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setMetode(m.value);
                  setErrorMsg(null);
                }}
                className={cn(
                  "h-[46px] rounded-full border text-[14px] font-medium transition-all duration-150 active:scale-95",
                  active
                    ? "border-accent bg-accent text-paper"
                    : "border-night-rule bg-night text-night-text hover:bg-night-3"
                )}
              >
                {m.label}
              </button>
            );
          })}
        </div>
      </div>

      {metode === "tunai" ? (
        <div className="flex flex-col gap-3">
          <div>
            <label
              htmlFor="payment-cash-input"
              className="mb-1.5 block text-[13px] font-medium text-night-text"
            >
              Uang Diterima (Rp)
            </label>
            <Input
              id="payment-cash-input"
              type="number"
              min={0}
              step={500}
              value={cashInput}
              onChange={(e) => setCashInput(e.target.value)}
              className="h-[52px] bg-night text-[20px] font-semibold tabular-nums"
              autoFocus
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setCashInput(String(total))}
              className="h-[44px] rounded-full border border-night-rule bg-night px-4 text-[13px] font-medium text-accent-soft hover:bg-night-3"
            >
              Uang Pas
            </button>
            {QUICK_NOMINALS.map((nom) => (
              <button
                key={nom}
                type="button"
                onClick={() => setCashInput(String(nom))}
                className="h-[44px] rounded-full border border-night-rule bg-night px-4 text-[13px] font-medium tabular-nums text-night-text hover:bg-night-3 hover:text-paper"
              >
                {formatRupiah(nom)}
              </button>
            ))}
          </div>

          <div className="flex items-baseline justify-between rounded-[14px] border border-night-rule bg-night/70 px-4 py-3">
            <span className="text-[13px] text-night-muted">Kembalian</span>
            {isCashEnough ? (
              <span className="font-serif text-[28px] leading-none tabular-nums text-success">
                {formatRupiah(kembalian)}
              </span>
            ) : (
              <span className="text-[15px] font-semibold tabular-nums text-danger-text">
                Kurang {formatRupiah(Math.abs(kembalian))}
              </span>
            )}
          </div>
        </div>
      ) : metode === "qris" ? (
        <div className="flex flex-col items-center gap-3.5 rounded-[16px] border border-night-rule bg-night p-5 text-center">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-accent-soft">
            <QrCode className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            <span>WARKOP ANDALAN 19</span>
          </div>

          <div>
            <div className="font-serif text-[34px] leading-none tracking-[-0.02em] tabular-nums text-paper">
              {formatRupiah(total)}
            </div>
            {safeDiscount > 0 && (
              <p className="mt-1 text-[12px] text-night-muted tabular-nums">
                Subtotal {formatRupiah(subtotal)}, diskon {formatRupiah(safeDiscount)}
              </p>
            )}
          </div>

          {qrisState.value ? (
            <>
              <div className="rounded-xl bg-white p-4 shadow-md">
                <QRCodeSVG
                  value={qrisState.value}
                  size={196}
                  level="M"
                  bgColor="#ffffff"
                  fgColor="#111827"
                />
              </div>
              <p className="max-w-[260px] text-[12px] leading-relaxed text-accent-soft">
                Scan QRIS — Nominal otomatis muncul di aplikasi pembeli
              </p>
            </>
          ) : (
            <div
              role="alert"
              className="flex w-full items-start gap-2.5 rounded-[14px] border border-stamp/40 bg-stamp/10 px-4 py-3 text-left text-[13px] text-stamp"
            >
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span>{qrisState.warning}</span>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-[14px] border border-night-rule bg-night/70 px-4 py-3 text-[13px] text-night-text">
          Pembayaran non-tunai dicatat sebesar{" "}
          <span className="font-semibold tabular-nums text-paper">
            {formatRupiah(total)}
          </span>{" "}
          melalui {labelMetodeBayar(metode)}.
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-[14px] border border-danger/40 bg-danger-tint px-3.5 py-2.5 text-[13px] text-danger-text"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="flex gap-2.5 pt-1">
        <Button
          variant="outline"
          onClick={onClose}
          disabled={submitting}
          className="flex-1"
        >
          Batal
        </Button>
        <Button
          type="submit"
          size="lg"
          disabled={submitting || !isCashEnough || !isQrisReady}
          className="flex-[2]"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Menyimpan...</span>
            </>
          ) : metode === "qris" ? (
            "Konfirmasi Pembayaran Diterima"
          ) : (
            "Simpan & Selesai"
          )}
        </Button>
      </div>
    </form>
  );
}

export function PaymentDialog({
  open,
  onOpenChange,
  items,
  diskon,
  onSuccess,
  onPrintTransaction,
}: PaymentDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        {open && (
          <PaymentDialogBody
            items={items}
            diskon={diskon}
            onClose={() => onOpenChange(false)}
            onSuccess={onSuccess}
            onPrintTransaction={onPrintTransaction}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
