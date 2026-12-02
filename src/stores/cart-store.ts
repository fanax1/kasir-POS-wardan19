"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { MenuItem } from "@/types/database";

export interface CartItem {
  menu_item_id: string;
  nama: string;
  harga: number;
  qty: number;
  catatan: string;
}

interface CartState {
  items: CartItem[];
  diskon: number;
  addItem: (menu: MenuItem) => void;
  incrementItem: (menuItemId: string) => void;
  decrementItem: (menuItemId: string) => void;
  removeItem: (menuItemId: string) => void;
  updateNote: (menuItemId: string, note: string) => void;
  setDiscount: (diskon: number) => void;
  clearCart: () => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      diskon: 0,
      addItem: (menu) =>
        set((state) => {
          if (!menu.is_available) return state;
          const existing = state.items.find(
            (i) => i.menu_item_id === menu.id
          );
          if (existing) {
            return {
              items: state.items.map((i) =>
                i.menu_item_id === menu.id ? { ...i, qty: i.qty + 1 } : i
              ),
            };
          }
          return {
            items: [
              ...state.items,
              {
                menu_item_id: menu.id,
                nama: menu.nama,
                harga: menu.harga,
                qty: 1,
                catatan: "",
              },
            ],
          };
        }),
      incrementItem: (menuItemId) =>
        set((state) => ({
          items: state.items.map((i) =>
            i.menu_item_id === menuItemId ? { ...i, qty: i.qty + 1 } : i
          ),
        })),
      decrementItem: (menuItemId) =>
        set((state) => ({
          items: state.items
            .map((i) =>
              i.menu_item_id === menuItemId ? { ...i, qty: i.qty - 1 } : i
            )
            .filter((i) => i.qty > 0),
        })),
      removeItem: (menuItemId) =>
        set((state) => ({
          items: state.items.filter((i) => i.menu_item_id !== menuItemId),
        })),
      updateNote: (menuItemId, note) =>
        set((state) => ({
          items: state.items.map((i) =>
            i.menu_item_id === menuItemId ? { ...i, catatan: note } : i
          ),
        })),
      setDiscount: (diskon) =>
        set({
          diskon: Math.max(0, Math.round(Number.isFinite(diskon) ? diskon : 0)),
        }),
      clearCart: () => set({ items: [], diskon: 0 }),
    }),
    {
      name: "wardan-pos-cart-v1",
      storage: createJSONStorage(() => sessionStorage),
    }
  )
);
