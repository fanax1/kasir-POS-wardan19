"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireOwner } from "@/lib/auth";
import {
  createStaffUser,
  resetStaffPassword,
  setStaffActive,
} from "@/lib/repository";
import type { UserProfile } from "@/types/database";

const createUserSchema = z.object({
  nama: z.string().trim().min(2, "Nama minimal 2 karakter.").max(80),
  email: z.string().trim().email("Format email tidak valid."),
  password: z.string().min(6, "Kata sandi minimal 6 karakter.").max(72),
  role: z.enum(["kasir", "owner"]),
});

export async function createStaffUserAction(
  payload: z.infer<typeof createUserSchema>
): Promise<{ ok: true; user: UserProfile } | { ok: false; error: string }> {
  try {
    const actor = await requireOwner();
    const parsed = createUserSchema.safeParse(payload);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Data pengguna tidak valid.",
      };
    }

    const user = await createStaffUser(actor, parsed.data);
    revalidatePath("/pengguna");
    return { ok: true, user };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Gagal menambah pengguna.",
    };
  }
}

export async function toggleStaffActiveAction(
  targetId: string,
  isActive: boolean
): Promise<{ ok: true; user: UserProfile } | { ok: false; error: string }> {
  try {
    const actor = await requireOwner();
    const user = await setStaffActive(actor, targetId, isActive);
    revalidatePath("/pengguna");
    return { ok: true, user };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Gagal mengubah status pengguna.",
    };
  }
}

const resetPwdSchema = z.object({
  targetId: z.string().min(1),
  newPassword: z.string().min(6, "Kata sandi baru minimal 6 karakter.").max(72),
});

export async function resetStaffPasswordAction(
  payload: z.infer<typeof resetPwdSchema>
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const actor = await requireOwner();
    const parsed = resetPwdSchema.safeParse(payload);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Kata sandi tidak valid.",
      };
    }
    await resetStaffPassword(actor, parsed.data.targetId, parsed.data.newPassword);
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Gagal mereset kata sandi.",
    };
  }
}
