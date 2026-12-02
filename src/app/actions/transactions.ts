"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireOwner, requireUser } from "@/lib/auth";
import { createTransaction, voidTransaction } from "@/lib/repository";
import type { Transaction } from "@/types/database";

const createTxSchema = z.object({
  items: z
    .array(
      z.object({
        menu_item_id: z.string().min(1),
        qty: z.number().int().positive("Jumlah item minimal 1."),
        catatan: z.string().max(120).optional(),
      })
    )
    .min(1, "Keranjang tidak boleh kosong."),
  diskon: z.number().int().min(0, "Diskon tidak boleh negatif."),
  metode_bayar: z.enum(["tunai", "qris", "transfer"]),
  uang_diterima: z.number().int().min(0),
});

export async function createTransactionAction(
  payload: z.infer<typeof createTxSchema>
): Promise<{ ok: true; transaction: Transaction } | { ok: false; error: string }> {
  try {
    const user = await requireUser();
    const parsed = createTxSchema.safeParse(payload);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Data transaksi tidak valid.",
      };
    }

    const transaction = await createTransaction(user, parsed.data);
    revalidatePath("/kasir");
    revalidatePath("/riwayat");
    revalidatePath("/dashboard");
    return { ok: true, transaction };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Gagal menyimpan transaksi.",
    };
  }
}

const voidTxSchema = z.object({
  transactionId: z.string().min(1),
  reason: z.string().trim().min(3, "Alasan pembatalan minimal 3 karakter.").max(240),
});

export async function voidTransactionAction(
  payload: z.infer<typeof voidTxSchema>
): Promise<{ ok: true; transaction: Transaction } | { ok: false; error: string }> {
  try {
    const owner = await requireOwner();
    const parsed = voidTxSchema.safeParse(payload);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Alasan pembatalan wajib diisi.",
      };
    }

    const transaction = await voidTransaction(
      owner,
      parsed.data.transactionId,
      parsed.data.reason
    );
    revalidatePath("/riwayat");
    revalidatePath("/dashboard");
    return { ok: true, transaction };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Gagal membatalkan transaksi.",
    };
  }
}
