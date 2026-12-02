"use server";

import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireOwner } from "@/lib/auth";
import { MENU_IMAGES_BUCKET } from "@/lib/env";
import {
  createCategory,
  createMenuItem,
  deleteMenuItem,
  updateCategory,
  updateMenuItem,
} from "@/lib/repository";
import { createClient } from "@/lib/supabase/server";
import type { Category, MenuItem } from "@/types/database";

const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const menuSchema = z.object({
  nama: z.string().trim().min(2, "Nama menu minimal 2 karakter.").max(80),
  category_id: z.string().min(1, "Kategori wajib dipilih."),
  harga: z.number().int().min(500, "Harga minimal Rp 500.").max(10_000_000),
  is_available: z.boolean(),
  foto_url: z.string().url("URL foto tidak valid.").nullable().optional(),
});

export async function uploadMenuImageAction(
  formData: FormData
): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  try {
    await requireOwner();
    const file = formData.get("file");
    if (!(file instanceof File) || file.size === 0) {
      return { ok: false, error: "File gambar tidak ditemukan." };
    }

    const ext = ALLOWED_IMAGE_TYPES[file.type];
    if (!ext) {
      return {
        ok: false,
        error: "Format gambar harus JPG, PNG, atau WebP.",
      };
    }

    if (file.size > MAX_IMAGE_BYTES) {
      return {
        ok: false,
        error: "Ukuran gambar maksimal 5 MB.",
      };
    }

    const arrayBuffer = await file.arrayBuffer();
    const filePath = `menus/${crypto.randomUUID()}.${ext}`;
    const supabase = await createClient();

    const { error: uploadError } = await supabase.storage
      .from(MENU_IMAGES_BUCKET)
      .upload(filePath, arrayBuffer, {
        contentType: file.type,
        cacheControl: "3600",
        upsert: false,
      });

    if (uploadError) {
      return { ok: false, error: `Gagal mengunggah gambar: ${uploadError.message}` };
    }

    const { data } = supabase.storage
      .from(MENU_IMAGES_BUCKET)
      .getPublicUrl(filePath);

    return { ok: true, url: data.publicUrl };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Gagal mengunggah gambar.",
    };
  }
}

export async function createMenuItemAction(
  payload: z.infer<typeof menuSchema>
): Promise<{ ok: true; item: MenuItem } | { ok: false; error: string }> {
  try {
    await requireOwner();
    const parsed = menuSchema.safeParse(payload);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Data menu tidak valid.",
      };
    }
    const item = await createMenuItem(parsed.data);
    revalidatePath("/menu");
    revalidatePath("/kasir");
    return { ok: true, item };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Gagal menambah menu.",
    };
  }
}

export async function updateMenuItemAction(
  id: string,
  payload: z.infer<typeof menuSchema>
): Promise<{ ok: true; item: MenuItem } | { ok: false; error: string }> {
  try {
    await requireOwner();
    const parsed = menuSchema.safeParse(payload);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Data menu tidak valid.",
      };
    }
    const item = await updateMenuItem(id, parsed.data);
    revalidatePath("/menu");
    revalidatePath("/kasir");
    return { ok: true, item };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Gagal memperbarui menu.",
    };
  }
}

export async function toggleMenuAvailableAction(
  id: string,
  isAvailable: boolean
): Promise<{ ok: true; item: MenuItem } | { ok: false; error: string }> {
  try {
    await requireOwner();
    const item = await updateMenuItem(id, { is_available: isAvailable });
    revalidatePath("/menu");
    revalidatePath("/kasir");
    return { ok: true, item };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Gagal mengubah ketersediaan menu.",
    };
  }
}

export async function deleteMenuItemAction(
  id: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await requireOwner();
    await deleteMenuItem(id);
    revalidatePath("/menu");
    revalidatePath("/kasir");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Gagal menghapus menu.",
    };
  }
}

const categorySchema = z.object({
  nama: z.string().trim().min(2, "Nama kategori minimal 2 karakter.").max(50),
  urutan: z.number().int().min(0).max(999),
});

export async function createCategoryAction(
  payload: z.infer<typeof categorySchema>
): Promise<{ ok: true; category: Category } | { ok: false; error: string }> {
  try {
    await requireOwner();
    const parsed = categorySchema.safeParse(payload);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Data kategori tidak valid.",
      };
    }
    const category = await createCategory(parsed.data);
    revalidatePath("/menu");
    revalidatePath("/kasir");
    return { ok: true, category };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Gagal menambah kategori.",
    };
  }
}

export async function updateCategoryAction(
  id: string,
  payload: { nama?: string; urutan?: number; is_active?: boolean }
): Promise<{ ok: true; category: Category } | { ok: false; error: string }> {
  try {
    await requireOwner();
    if (payload.nama !== undefined && payload.nama.trim().length < 2) {
      return { ok: false, error: "Nama kategori minimal 2 karakter." };
    }
    const category = await updateCategory(id, payload);
    revalidatePath("/menu");
    revalidatePath("/kasir");
    return { ok: true, category };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Gagal memperbarui kategori.",
    };
  }
}
