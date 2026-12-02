"use client";

import React, { useState } from "react";
import { MessageSquarePlus, Minus, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatRupiah } from "@/lib/format";
import type { CartItem } from "@/stores/cart-store";

interface CartPanelProps {
  items: CartItem[];
  diskon: number;
  onIncrement: (menuItemId: string) => void;
  onDecrement: (menuItemId: string) => void;
  onRemove: (menuItemId: string) => void;
  onUpdateNote: (menuItemId: string, note: string) => void;
  onChangeDiscount: (diskon: number) => void;
  onClear: () => void;
  onCheckout: () => void;
  showSerratedEdge?: boolean;
}

function SerratedBottomEdge() {
  return (
    <svg
      viewBox="0 0 360 12"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="block h-3 w-full shrink-0 text-night-2"
    >
      <path
        d="M0 0 H360 L351 12 L342 0 L333 12 L324 0 L315 12 L306 0 L297 12 L288 0 L279 12 L270 0 L261 12 L252 0 L243 12 L234 0 L225 12 L216 0 L207 12 L198 0 L189 12 L180 0 L171 12 L162 0 L153 12 L144 0 L135 12 L126 0 L117 12 L108 0 L99 12 L90 0 L81 12 L72 0 L63 12 L54 0 L45 12 L36 0 L27 12 L18 0 L9 12 L0 0 Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function CartPanel({
  items,
  diskon,
  onIncrement,
  onDecrement,
  onRemove,
  onUpdateNote,
  onChangeDiscount,
  onClear,
  onCheckout,
  showSerratedEdge = true,
}: CartPanelProps) {
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);

  const subtotal = items.reduce((sum, item) => sum + item.harga * item.qty, 0);
  const safeDiscount = Math.min(Math.max(0, diskon), subtotal);
  const total = Math.max(0, subtotal - safeDiscount);
  const totalQty = items.reduce((sum, item) => sum + item.qty, 0);

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-1 min-h-0 flex-col rounded-t-[20px] border border-b-0 border-night-rule bg-night-2">
        {/* Receipt header */}
        <div className="flex items-center justify-between gap-2 border-b border-dashed border-night-rule px-5 py-4">
          <div>
            <h2 className="font-serif text-[22px] leading-tight text-paper">
              Struk Pesanan
            </h2>
            <p className="text-[12px] text-night-muted">
              {totalQty > 0 ? `${totalQty} item dipilih` : "Belum ada item"}
            </p>
          </div>
          {items.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={onClear}
              className="h-[44px] px-3.5 text-[13px]"
            >
              Kosongkan
            </Button>
          )}
        </div>

        {/* Receipt line items */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {items.length === 0 ? (
            <div className="flex h-full min-h-[180px] flex-col items-center justify-center text-center px-4">
              <p className="font-serif text-[18px] text-paper">
                Keranjang masih kosong
              </p>
              <p className="mt-1.5 text-[13px] text-night-muted max-w-[240px]">
                Ketuk kartu menu di sebelah kiri untuk menambahkan pesanan ke struk.
              </p>
            </div>
          ) : (
            <ul className="flex flex-col divide-y divide-night-rule/70">
              {items.map((item) => {
                const lineSubtotal = item.harga * item.qty;
                const isEditingNote = editingNoteId === item.menu_item_id;

                return (
                  <li key={item.menu_item_id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-baseline gap-2">
                      <span className="text-[15px] font-medium text-paper">
                        {item.nama}
                      </span>
                      <span
                        aria-hidden="true"
                        className="flex-1 border-b border-dotted border-night-rule"
                      />
                      <span className="text-[15px] font-semibold tabular-nums text-paper shrink-0">
                        {formatRupiah(lineSubtotal)}
                      </span>
                    </div>

                    <div className="mt-0.5 flex items-center justify-between text-[12px] text-night-muted">
                      <span className="tabular-nums">
                        {formatRupiah(item.harga)} / porsi
                      </span>
                      {item.catatan && !isEditingNote && (
                        <span className="truncate max-w-[180px] italic text-accent-soft">
                          &ldquo;{item.catatan}&rdquo;
                        </span>
                      )}
                    </div>

                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onDecrement(item.menu_item_id)}
                          aria-label={`Kurangi ${item.nama}`}
                          className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-full border border-night-rule bg-night text-paper transition-colors hover:bg-night-3"
                        >
                          <Minus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                        </button>
                        <span
                          aria-label={`Jumlah ${item.nama}`}
                          className="min-w-[32px] text-center text-[15px] font-semibold tabular-nums text-paper"
                        >
                          {item.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => onIncrement(item.menu_item_id)}
                          aria-label={`Tambah ${item.nama}`}
                          className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-full border border-night-rule bg-night text-paper transition-colors hover:bg-night-3"
                        >
                          <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                        </button>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            setEditingNoteId(isEditingNote ? null : item.menu_item_id)
                          }
                          aria-label={`Catatan untuk ${item.nama}`}
                          className="inline-flex h-[44px] items-center gap-1.5 rounded-full px-3 text-[12px] font-medium text-night-text transition-colors hover:bg-night-3 hover:text-paper"
                        >
                          <MessageSquarePlus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                          <span>{item.catatan ? "Ubah catatan" : "Catatan"}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemove(item.menu_item_id)}
                          aria-label={`Hapus ${item.nama}`}
                          className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-full text-night-muted transition-colors hover:bg-danger-tint hover:text-danger-text"
                        >
                          <Trash2 className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    {isEditingNote && (
                      <div className="mt-2">
                        <label
                          htmlFor={`note-${item.menu_item_id}`}
                          className="sr-only"
                        >
                          Catatan item {item.nama}
                        </label>
                        <Input
                          id={`note-${item.menu_item_id}`}
                          value={item.catatan}
                          onChange={(e) =>
                            onUpdateNote(item.menu_item_id, e.target.value)
                          }
                          onKeyDown={(e) => {
                            if (e.key === "Enter") setEditingNoteId(null);
                          }}
                          placeholder="Contoh: tanpa gula, es sedikit"
                          maxLength={120}
                          className="h-[42px] bg-night text-[13px]"
                        />
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Receipt footer summary pinned at bottom */}
        <div className="border-t border-dashed border-night-rule bg-night-2 px-5 py-4">
          <div className="flex items-center justify-between gap-3 text-[13px] text-night-text">
            <span>Subtotal</span>
            <span className="font-medium tabular-nums">{formatRupiah(subtotal)}</span>
          </div>

          <div className="mt-2.5 flex items-center justify-between gap-3">
            <label
              htmlFor="cart-discount-input"
              className="text-[13px] text-night-muted"
            >
              Diskon (Rp)
            </label>
            <Input
              id="cart-discount-input"
              type="number"
              min={0}
              max={subtotal}
              step={500}
              disabled={items.length === 0}
              value={diskon === 0 ? "" : diskon}
              onChange={(e) => onChangeDiscount(Number(e.target.value || 0))}
              placeholder="0"
              className="h-[40px] w-[140px] bg-night text-right text-[14px] font-medium tabular-nums"
            />
          </div>

          <div className="mt-3 flex items-baseline justify-between gap-2 border-t border-night-rule pt-3">
            <span className="text-[12px] font-semibold uppercase tracking-[0.06em] text-night-muted">
              Total
            </span>
            <span className="font-serif text-[38px] sm:text-[44px] leading-[1.05] tracking-[-0.02em] tabular-nums text-paper">
              {formatRupiah(total)}
            </span>
          </div>

          <Button
            size="lg"
            disabled={items.length === 0}
            onClick={onCheckout}
            className="mt-4 w-full"
          >
            Bayar
          </Button>
        </div>
      </div>

      {showSerratedEdge && <SerratedBottomEdge />}
    </div>
  );
}
