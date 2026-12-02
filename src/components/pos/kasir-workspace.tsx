"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Search, ShoppingBag, X } from "lucide-react";
import { CartPanel } from "@/components/pos/cart-panel";
import { MenuCard } from "@/components/pos/menu-card";
import { PaymentDialog } from "@/components/pos/payment-dialog";
import {
  ReceiptPrintPortal,
  type StorePrintMeta,
} from "@/components/receipt-print";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useCartStore } from "@/stores/cart-store";
import type { Category, MenuItem, Transaction } from "@/types/database";

interface KasirWorkspaceProps {
  categories: Category[];
  menuItems: MenuItem[];
  store: StorePrintMeta;
}

export function KasirWorkspace({
  categories,
  menuItems,
  store,
}: KasirWorkspaceProps) {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [mobileCartOpen, setMobileCartOpen] = useState(false);
  const [printTarget, setPrintTarget] = useState<Transaction | null>(null);

  const {
    items,
    diskon,
    addItem,
    incrementItem,
    decrementItem,
    removeItem,
    updateNote,
    setDiscount,
    clearCart,
  } = useCartStore();

  useEffect(() => {
    if (!mobileCartOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileCartOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileCartOpen]);

  const filteredMenu = useMemo(() => {
    const q = search.trim().toLowerCase();
    return menuItems.filter((m) => {
      if (selectedCategory !== "all" && m.category_id !== selectedCategory) {
        return false;
      }
      if (q && !m.nama.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [menuItems, selectedCategory, search]);

  const qtyById = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of items) {
      map.set(item.menu_item_id, item.qty);
    }
    return map;
  }, [items]);

  const subtotal = items.reduce((s, i) => s + i.harga * i.qty, 0);
  const total = Math.max(0, subtotal - Math.min(diskon, subtotal));
  const totalQty = items.reduce((s, i) => s + i.qty, 0);

  const handlePrint = (tx: Transaction) => {
    setPrintTarget(tx);
    requestAnimationFrame(() => {
      setTimeout(() => {
        window.print();
      }, 60);
    });
  };

  return (
    <>
      <div className="flex flex-col md:flex-row gap-6 md:h-[calc(100dvh-108px)]">
        {/* Left panel: search, category chips, tag menu grid */}
        <section
          aria-label="Daftar menu"
          className="flex flex-1 min-w-0 flex-col gap-4 md:overflow-hidden"
        >
          <div className="flex flex-col gap-3 shrink-0">
            <div className="flex items-center justify-between gap-3">
              <h1 className="font-serif text-[28px] sm:text-[32px] leading-[1.1] tracking-[-0.02em] text-paper">
                Kasir
              </h1>
              <span className="text-[12px] text-night-muted tabular-nums">
                {filteredMenu.length} menu tampil
              </span>
            </div>

            <div className="relative">
              <Search
                className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-night-muted"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <label htmlFor="kasir-menu-search" className="sr-only">
                Cari menu
              </label>
              <Input
                id="kasir-menu-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari menu warkop..."
                className="pl-11 pr-11"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Hapus pencarian"
                  className="absolute right-1.5 top-1/2 inline-flex h-[40px] w-[40px] -translate-y-1/2 items-center justify-center rounded-full text-night-muted hover:text-paper"
                >
                  <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                </button>
              )}
            </div>

            {/* Category chip bar */}
            <div
              role="tablist"
              aria-label="Kategori menu"
              className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={selectedCategory === "all"}
                onClick={() => setSelectedCategory("all")}
                className={cn(
                  "h-[44px] shrink-0 select-none rounded-full px-4 text-[14px] font-medium transition-all duration-150 active:scale-95",
                  selectedCategory === "all"
                    ? "bg-accent text-paper shadow-sm"
                    : "border border-night-rule bg-night-2 text-night-text hover:border-emerald-500/50 hover:bg-night-3 hover:text-paper"
                )}
              >
                Semua
              </button>
              {categories.map((cat) => {
                const active = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedCategory(cat.id)}
                    className={cn(
                      "h-[44px] shrink-0 select-none rounded-full px-4 text-[14px] font-medium transition-all duration-150 active:scale-95",
                      active
                        ? "bg-accent text-paper shadow-sm"
                        : "border border-night-rule bg-night-2 text-night-text hover:border-emerald-500/50 hover:bg-night-3 hover:text-paper"
                    )}
                  >
                    {cat.nama}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Menu tag grid */}
          <div className="flex-1 overflow-y-auto pt-1.5 pb-28 md:pb-2 md:pr-1">
            {menuItems.length === 0 ? (
              <div className="rounded-[20px] border border-night-rule bg-night-2 p-8 text-center">
                <p className="font-serif text-[20px] text-paper">
                  Belum ada menu aktif
                </p>
                <p className="mt-1.5 text-[14px] text-night-muted">
                  Minta Owner untuk menambahkan menu terlebih dahulu.
                </p>
              </div>
            ) : filteredMenu.length === 0 ? (
              <div className="rounded-[20px] border border-night-rule bg-night-2 p-8 text-center">
                <p className="font-serif text-[20px] text-paper">
                  Menu tidak ditemukan
                </p>
                <p className="mt-1.5 text-[14px] text-night-muted">
                  Coba kata kunci lain atau tampilkan semua kategori.
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setSearch("");
                    setSelectedCategory("all");
                  }}
                  className="mt-4"
                >
                  Reset Filter
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                {filteredMenu.map((item) => (
                  <MenuCard
                    key={item.id}
                    item={item}
                    qtyInCart={qtyById.get(item.id) ?? 0}
                    onAdd={addItem}
                  />
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Right panel: receipt cart on tablet/desktop */}
        <aside
          aria-label="Keranjang transaksi"
          className="hidden md:block w-[340px] lg:w-[390px] shrink-0 h-full"
        >
          <CartPanel
            items={items}
            diskon={diskon}
            onIncrement={incrementItem}
            onDecrement={decrementItem}
            onRemove={removeItem}
            onUpdateNote={updateNote}
            onChangeDiscount={setDiscount}
            onClear={clearCart}
            onCheckout={() => setPaymentOpen(true)}
          />
        </aside>
      </div>

      {/* Mobile bottom summary bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-night-rule bg-night-2/95 px-4 py-3 backdrop-blur-[4px] md:hidden">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setMobileCartOpen(true)}
            className="flex min-h-[48px] flex-1 items-center gap-3 rounded-[14px] bg-night px-3.5 py-2 text-left"
          >
            <ShoppingBag
              className="h-5 w-5 shrink-0 text-accent-soft"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <div className="min-w-0">
              <span className="block text-[11px] font-medium text-night-muted">
                {totalQty > 0 ? `${totalQty} item (lihat struk)` : "Keranjang kosong"}
              </span>
              <span className="block font-serif text-[20px] leading-tight tabular-nums text-paper">
                {formatRupiah(total)}
              </span>
            </div>
          </button>

          <Button
            size="lg"
            disabled={items.length === 0}
            onClick={() => setPaymentOpen(true)}
            className="shrink-0 px-6"
          >
            Bayar
          </Button>
        </div>
      </div>

      {/* Mobile bottom sheet cart */}
      {mobileCartOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="fixed inset-0 bg-black/75"
            onClick={() => setMobileCartOpen(false)}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Struk pesanan"
            className="fixed inset-x-0 bottom-0 flex max-h-[88dvh] flex-col rounded-t-[20px] bg-night-2 shadow-2xl"
          >
            <div className="flex items-center justify-end px-4 pt-3">
              <button
                type="button"
                onClick={() => setMobileCartOpen(false)}
                aria-label="Tutup keranjang"
                className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-full text-night-muted hover:bg-night-3 hover:text-paper"
              >
                <X className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-hidden">
              <CartPanel
                items={items}
                diskon={diskon}
                onIncrement={incrementItem}
                onDecrement={decrementItem}
                onRemove={removeItem}
                onUpdateNote={updateNote}
                onChangeDiscount={setDiscount}
                onClear={clearCart}
                onCheckout={() => {
                  setMobileCartOpen(false);
                  setPaymentOpen(true);
                }}
                showSerratedEdge={false}
              />
            </div>
          </div>
        </div>
      )}

      <PaymentDialog
        open={paymentOpen}
        onOpenChange={setPaymentOpen}
        items={items}
        diskon={diskon}
        onSuccess={() => {
          clearCart();
        }}
        onPrintTransaction={handlePrint}
      />

      <ReceiptPrintPortal
        transaction={printTarget}
        isReprint={false}
        store={store}
      />
    </>
  );
}
