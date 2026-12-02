"use client";

import React, { useState } from "react";
import Image from "next/image";
import {
  Coffee,
  Cookie,
  CupSoda,
  Flame,
  Plus,
  UtensilsCrossed,
} from "lucide-react";
import { formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { MenuItem } from "@/types/database";

interface MenuCardProps {
  item: MenuItem;
  qtyInCart: number;
  onAdd: (item: MenuItem) => void;
}

function CategoryPlaceholderIcon({
  categoryName,
  className,
}: {
  categoryName?: string;
  className?: string;
}) {
  const name = (categoryName ?? "").toLowerCase();
  if (name.includes("es") || name.includes("dingin")) {
    return <CupSoda className={className} strokeWidth={1.5} aria-hidden="true" />;
  }
  if (
    name.includes("mie") ||
    name.includes("makan") ||
    name.includes("nasi") ||
    name.includes("indomie")
  ) {
    return (
      <UtensilsCrossed className={className} strokeWidth={1.5} aria-hidden="true" />
    );
  }
  if (
    name.includes("gorengan") ||
    name.includes("camilan") ||
    name.includes("roti") ||
    name.includes("snack")
  ) {
    return <Cookie className={className} strokeWidth={1.5} aria-hidden="true" />;
  }
  if (name.includes("rokok")) {
    return <Flame className={className} strokeWidth={1.5} aria-hidden="true" />;
  }
  return <Coffee className={className} strokeWidth={1.5} aria-hidden="true" />;
}

export function MenuCard({ item, qtyInCart, onAdd }: MenuCardProps) {
  const [flashing, setFlashing] = useState(false);

  const handleClick = () => {
    if (!item.is_available) return;
    onAdd(item);
    setFlashing(false);
    requestAnimationFrame(() => setFlashing(true));
  };

  return (
    <button
      type="button"
      disabled={!item.is_available}
      onClick={handleClick}
      onAnimationEnd={() => setFlashing(false)}
      aria-label={
        item.is_available
          ? `Tambah ${item.nama}, ${formatRupiah(item.harga)}${
              qtyInCart > 0 ? `, di keranjang ${qtyInCart}` : ""
            }`
          : `${item.nama}, habis`
      }
      className={cn(
        "group relative flex h-full w-full select-none flex-col justify-between overflow-hidden rounded-xl border border-night-rule bg-night-2 text-left transition-all duration-200 ease-out",
        item.is_available
          ? "cursor-pointer hover:-translate-y-1 hover:border-emerald-500/70 hover:bg-night-3/60 hover:shadow-lg hover:shadow-emerald-950/30 active:scale-[0.97]"
          : "cursor-not-allowed opacity-55",
        qtyInCart > 0 &&
          item.is_available &&
          "border-emerald-500/60 ring-1 ring-emerald-500/20",
        flashing && "animate-tag-flash"
      )}
    >
      {/* Proportional 4:3 media container (image or matching category icon placeholder) */}
      <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-t-xl border-b border-night-rule bg-zinc-900/80">
        {item.foto_url ? (
          <Image
            src={item.foto_url}
            alt={item.nama}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
            className={cn(
              "object-cover object-center transition-transform duration-300 ease-out",
              item.is_available && "group-hover:scale-105"
            )}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-night via-zinc-900/90 to-night-3/60">
            <CategoryPlaceholderIcon
              categoryName={item.category?.nama}
              className={cn(
                "h-10 w-10 text-night-muted/70 transition-transform duration-300 ease-out",
                item.is_available &&
                  "group-hover:scale-105 group-hover:text-accent-soft"
              )}
            />
          </div>
        )}

        {/* Punched tag hole motif in top-right corner */}
        <span
          aria-hidden="true"
          className="absolute right-2.5 top-2.5 z-10 h-2.5 w-2.5 rounded-full border border-night-rule bg-night shadow-sm"
        />

        {/* Cart quantity badge when item is in cart */}
        {qtyInCart > 0 && item.is_available && (
          <span className="absolute left-2.5 top-2.5 z-10 inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-emerald-600 px-2 text-[11px] font-bold tabular-nums text-white shadow-md">
            {qtyInCart}x
          </span>
        )}
      </div>

      <div className="flex flex-1 w-full flex-col justify-between p-3.5">
        <div>
          {item.category?.nama && (
            <span className="block truncate text-[11px] font-medium text-night-muted">
              {item.category.nama}
            </span>
          )}
          <span className="mt-1 line-clamp-2 font-serif text-[16px] sm:text-[17px] leading-[1.25] tracking-[-0.005em] text-paper">
            {item.nama}
          </span>
        </div>

        <div className="mt-3.5 flex items-center justify-between gap-2">
          <span className="font-sans text-[14px] sm:text-[15px] font-semibold tabular-nums text-accent-soft">
            {formatRupiah(item.harga)}
          </span>

          {!item.is_available ? (
            <span className="rounded-full bg-night-3 px-2.5 py-1 text-[11px] font-semibold text-night-text">
              Habis
            </span>
          ) : (
            <span
              aria-hidden="true"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent text-paper shadow-sm transition-all duration-150 group-hover:bg-emerald-500 group-active:scale-90"
            >
              <Plus className="h-4 w-4" strokeWidth={2.25} />
            </span>
          )}
        </div>
      </div>
    </button>
  );
}
