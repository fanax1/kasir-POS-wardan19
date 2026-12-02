import { computeDashboardSummary } from "@/lib/dashboard-calc";
import {
  MENU_IMAGES_BUCKET,
  getSupabaseConfig,
  hasServiceRoleKey,
} from "@/lib/env";
import { getWibParts } from "@/lib/format";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type {
  Category,
  DashboardSummary,
  MenuItem,
  PaymentMethod,
  Transaction,
  TransactionItem,
  TransactionStatus,
  UserProfile,
  UserRole,
} from "@/types/database";

export interface CreateTransactionInput {
  items: {
    menu_item_id: string;
    qty: number;
    catatan?: string;
  }[];
  diskon: number;
  metode_bayar: PaymentMethod;
  uang_diterima: number;
}

export interface TransactionFilter {
  startDate?: string; // YYYY-MM-DD (WIB)
  endDate?: string; // YYYY-MM-DD (WIB)
  search?: string;
  status?: TransactionStatus | "all";
  kasirId?: string;
}

type RawCategoryJoin = { id: string; nama: string; is_active?: boolean } | null;
type RawKasirJoin = { id: string; nama: string } | { id: string; nama: string }[] | null;

function extractStoragePathFromPublicUrl(publicUrl: string): string | null {
  try {
    const { url } = getSupabaseConfig();
    const prefix = `${url.replace(/\/$/, "")}/storage/v1/object/public/${MENU_IMAGES_BUCKET}/`;
    if (!publicUrl.startsWith(prefix)) return null;
    return decodeURIComponent(publicUrl.slice(prefix.length));
  } catch {
    return null;
  }
}

async function removeStorageImageIfOwned(fotoUrl: string | null | undefined) {
  if (!fotoUrl) return;
  const storagePath = extractStoragePathFromPublicUrl(fotoUrl);
  if (!storagePath) return;

  const supabase = await createClient();
  await supabase.storage.from(MENU_IMAGES_BUCKET).remove([storagePath]);
}

function mapMenuRow(
  row: Omit<MenuItem, "harga" | "category"> & {
    harga: number | string;
    category?: RawCategoryJoin;
  }
): MenuItem {
  return {
    id: row.id,
    category_id: row.category_id,
    nama: row.nama,
    harga: Number(row.harga),
    is_available: row.is_available,
    foto_url: row.foto_url ?? null,
    created_at: row.created_at,
    category: row.category
      ? { id: row.category.id, nama: row.category.nama }
      : undefined,
  };
}

function mapTransactionRow(row: {
  id: string;
  nomor: string;
  kasir_id: string;
  subtotal: number | string;
  diskon: number | string;
  total: number | string;
  metode_bayar: PaymentMethod;
  uang_diterima: number | string;
  kembalian: number | string;
  status: TransactionStatus;
  void_reason: string | null;
  created_at: string;
  kasir?: RawKasirJoin;
  items?: Array<{
    id: string;
    transaction_id: string;
    menu_item_id: string | null;
    nama_snapshot: string;
    harga_snapshot: number | string;
    qty: number;
    catatan: string | null;
    subtotal: number | string;
  }>;
}): Transaction {
  const kasirObj = Array.isArray(row.kasir) ? row.kasir[0] : row.kasir;

  return {
    id: row.id,
    nomor: row.nomor,
    kasir_id: row.kasir_id,
    kasir_nama: kasirObj?.nama ?? "Kasir",
    subtotal: Number(row.subtotal),
    diskon: Number(row.diskon),
    total: Number(row.total),
    metode_bayar: row.metode_bayar,
    uang_diterima: Number(row.uang_diterima),
    kembalian: Number(row.kembalian),
    status: row.status,
    void_reason: row.void_reason ?? null,
    created_at: row.created_at,
    items: (row.items ?? []).map(
      (item): TransactionItem => ({
        id: item.id,
        transaction_id: item.transaction_id,
        menu_item_id: item.menu_item_id,
        nama_snapshot: item.nama_snapshot,
        harga_snapshot: Number(item.harga_snapshot),
        qty: Number(item.qty),
        catatan: item.catatan ?? "",
        subtotal: Number(item.subtotal),
      })
    ),
  };
}

export async function listCategories(includeInactive = false): Promise<Category[]> {
  const supabase = await createClient();
  let query = supabase
    .from("categories")
    .select("id, nama, urutan, is_active, created_at")
    .order("urutan", { ascending: true })
    .order("nama", { ascending: true });

  if (!includeInactive) {
    query = query.eq("is_active", true);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []) as Category[];
}

export async function createCategory(input: {
  nama: string;
  urutan: number;
}): Promise<Category> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("categories")
    .insert({ nama: input.nama.trim(), urutan: input.urutan, is_active: true })
    .select("id, nama, urutan, is_active, created_at")
    .single();
  if (error) throw new Error(error.message);
  return data as Category;
}

export async function updateCategory(
  id: string,
  input: { nama?: string; urutan?: number; is_active?: boolean }
): Promise<Category> {
  const supabase = await createClient();
  const payload: Record<string, unknown> = {};
  if (input.nama !== undefined) payload.nama = input.nama.trim();
  if (input.urutan !== undefined) payload.urutan = input.urutan;
  if (input.is_active !== undefined) payload.is_active = input.is_active;

  const { data, error } = await supabase
    .from("categories")
    .update(payload)
    .eq("id", id)
    .select("id, nama, urutan, is_active, created_at")
    .single();
  if (error) throw new Error(error.message);
  return data as Category;
}

export async function listMenuItems(options?: {
  includeUnavailable?: boolean;
  includeInactive?: boolean;
}): Promise<MenuItem[]> {
  const includeUnavailable = options?.includeUnavailable ?? true;
  const includeInactive = options?.includeInactive ?? false;

  const supabase = await createClient();
  let query = supabase
    .from("menu_items")
    .select("id, category_id, nama, harga, is_available, foto_url, created_at, category:categories(id, nama, is_active)")
    .order("nama", { ascending: true });

  if (!includeUnavailable) {
    query = query.eq("is_available", true);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);

  const rows = (data ?? []) as unknown as Array<
    Omit<MenuItem, "harga" | "category"> & {
      harga: number | string;
      category?: RawCategoryJoin;
    }
  >;

  return rows
    .filter((item) => (includeInactive ? true : item.category?.is_active !== false))
    .map(mapMenuRow);
}

export async function createMenuItem(input: {
  nama: string;
  category_id: string;
  harga: number;
  is_available: boolean;
  foto_url?: string | null;
}): Promise<MenuItem> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("menu_items")
    .insert({
      nama: input.nama.trim(),
      category_id: input.category_id,
      harga: Math.round(input.harga),
      is_available: input.is_available,
      foto_url: input.foto_url?.trim() || null,
    })
    .select("id, category_id, nama, harga, is_available, foto_url, created_at, category:categories(id, nama)")
    .single();
  if (error) throw new Error(error.message);

  return mapMenuRow(
    data as unknown as Omit<MenuItem, "harga" | "category"> & {
      harga: number | string;
      category?: RawCategoryJoin;
    }
  );
}

export async function updateMenuItem(
  id: string,
  input: {
    nama?: string;
    category_id?: string;
    harga?: number;
    is_available?: boolean;
    foto_url?: string | null;
  }
): Promise<MenuItem> {
  const supabase = await createClient();

  let previousFotoUrl: string | null = null;
  if (input.foto_url !== undefined) {
    const { data: existing } = await supabase
      .from("menu_items")
      .select("foto_url")
      .eq("id", id)
      .single();
    previousFotoUrl = existing?.foto_url ?? null;
  }

  const payload: Record<string, unknown> = {};
  if (input.nama !== undefined) payload.nama = input.nama.trim();
  if (input.category_id !== undefined) payload.category_id = input.category_id;
  if (input.harga !== undefined) payload.harga = Math.round(input.harga);
  if (input.is_available !== undefined) payload.is_available = input.is_available;
  if (input.foto_url !== undefined) payload.foto_url = input.foto_url?.trim() || null;

  const { data, error } = await supabase
    .from("menu_items")
    .update(payload)
    .eq("id", id)
    .select("id, category_id, nama, harga, is_available, foto_url, created_at, category:categories(id, nama)")
    .single();
  if (error) throw new Error(error.message);

  if (
    input.foto_url !== undefined &&
    previousFotoUrl &&
    previousFotoUrl !== (input.foto_url?.trim() || null)
  ) {
    await removeStorageImageIfOwned(previousFotoUrl);
  }

  return mapMenuRow(
    data as unknown as Omit<MenuItem, "harga" | "category"> & {
      harga: number | string;
      category?: RawCategoryJoin;
    }
  );
}

export async function deleteMenuItem(id: string): Promise<void> {
  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("menu_items")
    .select("foto_url")
    .eq("id", id)
    .single();

  const { error } = await supabase.from("menu_items").delete().eq("id", id);
  if (error) {
    if (error.code === "23503") {
      throw new Error(
        "Menu sudah pernah tercatat di riwayat transaksi. Tandai stok habis jika tidak ingin dijual."
      );
    }
    throw new Error(error.message);
  }

  await removeStorageImageIfOwned(existing?.foto_url);
}

export async function createTransaction(
  user: UserProfile,
  input: CreateTransactionInput
): Promise<Transaction> {
  if (!input.items.length) {
    throw new Error("Keranjang masih kosong.");
  }

  const supabase = await createClient();

  const menuIds = Array.from(new Set(input.items.map((item) => item.menu_item_id)));
  const { data: menus, error: menuErr } = await supabase
    .from("menu_items")
    .select("id, nama, harga, is_available, category:categories(is_active)")
    .in("id", menuIds);

  if (menuErr) {
    throw new Error(menuErr.message);
  }

  const menuMap = new Map(
    (menus ?? []).map((m) => [
      m.id,
      m as unknown as {
        id: string;
        nama: string;
        harga: number | string;
        is_available: boolean;
        category?: { is_active?: boolean } | null;
      },
    ])
  );

  let subtotal = 0;
  const snapshots: Array<{
    menu_item_id: string;
    nama_snapshot: string;
    harga_snapshot: number;
    qty: number;
    catatan: string;
    subtotal: number;
  }> = [];

  for (const reqItem of input.items) {
    if (!Number.isInteger(reqItem.qty) || reqItem.qty <= 0) {
      throw new Error("Jumlah item harus minimal 1.");
    }

    const menu = menuMap.get(reqItem.menu_item_id);
    if (!menu || menu.category?.is_active === false) {
      throw new Error("Menu tidak ditemukan atau kategorinya sudah dinonaktifkan.");
    }
    if (!menu.is_available) {
      throw new Error(`Menu "${menu.nama}" sedang habis.`);
    }

    const hargaSnapshot = Math.round(Number(menu.harga));
    const lineSubtotal = hargaSnapshot * reqItem.qty;
    subtotal += lineSubtotal;

    snapshots.push({
      menu_item_id: menu.id,
      nama_snapshot: menu.nama,
      harga_snapshot: hargaSnapshot,
      qty: reqItem.qty,
      catatan: (reqItem.catatan ?? "").trim(),
      subtotal: lineSubtotal,
    });
  }

  const diskon = Math.max(0, Math.round(input.diskon || 0));
  if (diskon > subtotal) {
    throw new Error("Diskon tidak boleh melebihi subtotal.");
  }

  const total = subtotal - diskon;
  let uangDiterima = total;
  let kembalian = 0;

  if (input.metode_bayar === "tunai") {
    uangDiterima = Math.round(input.uang_diterima || 0);
    if (uangDiterima < total) {
      throw new Error("Uang diterima kurang dari total pembayaran.");
    }
    kembalian = uangDiterima - total;
  }

  // Omit `nomor` so the PostgreSQL BEFORE INSERT trigger generates WRD-YYYYMMDD-XXXX
  const { data: txRow, error: txErr } = await supabase
    .from("transactions")
    .insert({
      kasir_id: user.id,
      subtotal,
      diskon,
      total,
      metode_bayar: input.metode_bayar,
      uang_diterima: uangDiterima,
      kembalian,
      status: "paid",
    })
    .select("id")
    .single();

  if (txErr || !txRow) {
    throw new Error(txErr?.message || "Gagal menyimpan transaksi.");
  }

  const { error: itemsErr } = await supabase.from("transaction_items").insert(
    snapshots.map((item) => ({
      transaction_id: txRow.id,
      menu_item_id: item.menu_item_id,
      nama_snapshot: item.nama_snapshot,
      harga_snapshot: item.harga_snapshot,
      qty: item.qty,
      catatan: item.catatan,
      subtotal: item.subtotal,
    }))
  );

  if (itemsErr) {
    // Attempt cleanup of orphaned header row if line items failed to insert
    if (hasServiceRoleKey()) {
      const admin = createAdminClient();
      await admin.from("transactions").delete().eq("id", txRow.id);
    } else {
      await supabase.from("transactions").delete().eq("id", txRow.id);
    }
    throw new Error(itemsErr.message);
  }

  const saved = await getTransactionById(user, txRow.id);
  if (!saved) {
    throw new Error("Transaksi tersimpan tetapi gagal dibaca kembali.");
  }
  return saved;
}

const TRANSACTION_SELECT =
  "id, nomor, kasir_id, subtotal, diskon, total, metode_bayar, uang_diterima, kembalian, status, void_reason, created_at, kasir:profiles(id, nama), items:transaction_items(id, transaction_id, menu_item_id, nama_snapshot, harga_snapshot, qty, catatan, subtotal)";

export async function listTransactions(
  user: UserProfile,
  filters: TransactionFilter = {}
): Promise<Transaction[]> {
  const supabase = await createClient();
  let query = supabase
    .from("transactions")
    .select(TRANSACTION_SELECT)
    .order("created_at", { ascending: false })
    .limit(500);

  if (user.role !== "owner") {
    query = query.eq("kasir_id", user.id);
  } else if (filters.kasirId && filters.kasirId !== "all") {
    query = query.eq("kasir_id", filters.kasirId);
  }

  if (filters.status && filters.status !== "all") {
    query = query.eq("status", filters.status);
  }

  if (filters.startDate) {
    query = query.gte("created_at", `${filters.startDate}T00:00:00+07:00`);
  }
  if (filters.endDate) {
    query = query.lte("created_at", `${filters.endDate}T23:59:59.999+07:00`);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);

  let mapped = ((data ?? []) as unknown as Parameters<typeof mapTransactionRow>[0][]).map(
    mapTransactionRow
  );

  if (filters.search?.trim()) {
    const q = filters.search.trim().toLowerCase();
    mapped = mapped.filter(
      (tx) =>
        tx.nomor.toLowerCase().includes(q) ||
        tx.kasir_nama.toLowerCase().includes(q)
    );
  }

  return mapped;
}

export async function getTransactionById(
  user: UserProfile,
  id: string
): Promise<Transaction | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("transactions")
    .select(TRANSACTION_SELECT)
    .eq("id", id)
    .single();

  if (error || !data) return null;
  const tx = mapTransactionRow(
    data as unknown as Parameters<typeof mapTransactionRow>[0]
  );
  if (user.role !== "owner" && tx.kasir_id !== user.id) return null;
  return tx;
}

export async function voidTransaction(
  user: UserProfile,
  id: string,
  reason: string
): Promise<Transaction> {
  if (user.role !== "owner") {
    throw new Error("Hanya Owner yang dapat membatalkan transaksi.");
  }
  const cleanReason = reason.trim();
  if (cleanReason.length < 3) {
    throw new Error("Alasan pembatalan minimal 3 karakter.");
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("transactions")
    .update({
      status: "void",
      void_reason: cleanReason,
    })
    .eq("id", id)
    .eq("status", "paid")
    .select(TRANSACTION_SELECT)
    .single();

  if (error || !data) {
    throw new Error(error?.message || "Gagal membatalkan transaksi.");
  }
  return mapTransactionRow(
    data as unknown as Parameters<typeof mapTransactionRow>[0]
  );
}

async function fetchTransactionsInRange(
  startIso: string,
  endIso: string
): Promise<Transaction[]> {
  const supabase = await createClient();
  const pageSize = 1000;
  const allRows: Transaction[] = [];
  let from = 0;

  while (true) {
    const { data, error } = await supabase
      .from("transactions")
      .select(TRANSACTION_SELECT)
      .gte("created_at", startIso)
      .lte("created_at", endIso)
      .order("created_at", { ascending: false })
      .range(from, from + pageSize - 1);

    if (error) throw new Error(error.message);
    const batch = (
      (data ?? []) as unknown as Parameters<typeof mapTransactionRow>[0][]
    ).map(mapTransactionRow);

    allRows.push(...batch);
    if (batch.length < pageSize) break;
    from += pageSize;
  }

  return allRows;
}

export async function getDashboardSummary(
  user: UserProfile,
  year: number,
  month: number
): Promise<DashboardSummary> {
  if (user.role !== "owner") {
    throw new Error("Akses dashboard hanya untuk Owner.");
  }

  const nowWib = getWibParts(new Date());
  const startOfYear = `${year - 1}-12-31T00:00:00+07:00`;
  const endOfYear = `${year}-12-31T23:59:59.999+07:00`;

  const txs = await fetchTransactionsInRange(startOfYear, endOfYear);

  // If inspecting a past/future year, also fetch yesterday+today WIB for daily cards
  if (year !== nowWib.year) {
    const todayMidnight = new Date(`${nowWib.isoDate}T00:00:00+07:00`);
    const yesterdayIso = getWibParts(
      new Date(todayMidnight.getTime() - 24 * 60 * 60 * 1000)
    ).isoDate;
    const dailyTxs = await fetchTransactionsInRange(
      `${yesterdayIso}T00:00:00+07:00`,
      `${nowWib.isoDate}T23:59:59.999+07:00`
    );
    const seen = new Set(txs.map((t) => t.id));
    for (const dtx of dailyTxs) {
      if (!seen.has(dtx.id)) txs.push(dtx);
    }
  }

  const items = txs.flatMap((t) => t.items ?? []);
  return computeDashboardSummary(txs, items, year, month);
}

export async function listUsers(user: UserProfile): Promise<UserProfile[]> {
  if (user.role !== "owner") {
    throw new Error("Hanya Owner yang dapat mengelola pengguna.");
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, nama, role, is_active, created_at")
    .order("created_at", { ascending: true });

  if (error) throw new Error(error.message);

  const emailById = new Map<string, string>();
  if (hasServiceRoleKey()) {
    const admin = createAdminClient();
    const { data: authList } = await admin.auth.admin.listUsers({
      perPage: 1000,
    });
    for (const u of authList?.users ?? []) {
      if (u.email) emailById.set(u.id, u.email);
    }
  }

  return (data ?? []).map((p) => ({
    id: p.id,
    nama: p.nama,
    email: emailById.get(p.id),
    role: p.role === "owner" ? "owner" : "kasir",
    is_active: p.is_active,
    created_at: p.created_at,
  }));
}

export async function createStaffUser(
  actor: UserProfile,
  input: { nama: string; email: string; password: string; role: UserRole }
): Promise<UserProfile> {
  if (actor.role !== "owner") {
    throw new Error("Hanya Owner yang dapat menambah pengguna.");
  }

  const email = input.email.trim().toLowerCase();
  const nama = input.nama.trim();

  if (!hasServiceRoleKey()) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY belum diisi sehingga pembuatan akun baru dari panel belum tersedia."
    );
  }

  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: input.password,
    email_confirm: true,
    user_metadata: {
      nama,
      role: input.role,
    },
  });

  if (error || !data.user) {
    throw new Error(error?.message || "Gagal membuat akun pengguna.");
  }

  const { data: profile, error: profileErr } = await admin
    .from("profiles")
    .upsert(
      {
        id: data.user.id,
        nama,
        role: input.role,
        is_active: true,
      },
      { onConflict: "id" }
    )
    .select("id, nama, role, is_active, created_at")
    .single();

  if (profileErr || !profile) {
    throw new Error(profileErr?.message || "Akun dibuat tetapi profil gagal disimpan.");
  }

  return {
    id: profile.id,
    nama: profile.nama,
    email: data.user.email ?? email,
    role: profile.role === "owner" ? "owner" : "kasir",
    is_active: profile.is_active,
    created_at: profile.created_at,
  };
}

export async function setStaffActive(
  actor: UserProfile,
  targetId: string,
  isActive: boolean
): Promise<UserProfile> {
  if (actor.role !== "owner") {
    throw new Error("Hanya Owner yang dapat mengubah status pengguna.");
  }
  if (actor.id === targetId && !isActive) {
    throw new Error("Anda tidak dapat menonaktifkan akun Anda sendiri.");
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .update({ is_active: isActive })
    .eq("id", targetId)
    .select("id, nama, role, is_active, created_at")
    .single();

  if (error || !data) {
    throw new Error(error?.message || "Gagal memperbarui status pengguna.");
  }

  let email: string | undefined;
  if (hasServiceRoleKey()) {
    const admin = createAdminClient();
    const { data: authUser } = await admin.auth.admin.getUserById(targetId);
    email = authUser?.user?.email ?? undefined;
  }

  return {
    id: data.id,
    nama: data.nama,
    email,
    role: data.role === "owner" ? "owner" : "kasir",
    is_active: data.is_active,
    created_at: data.created_at,
  };
}

export async function resetStaffPassword(
  actor: UserProfile,
  targetId: string,
  newPassword: string
): Promise<void> {
  if (actor.role !== "owner") {
    throw new Error("Hanya Owner yang dapat mereset kata sandi.");
  }
  if (newPassword.length < 6) {
    throw new Error("Kata sandi baru minimal 6 karakter.");
  }

  if (!hasServiceRoleKey()) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY belum diisi sehingga reset kata sandi dari panel belum tersedia."
    );
  }

  const admin = createAdminClient();
  const { error } = await admin.auth.admin.updateUserById(targetId, {
    password: newPassword,
  });
  if (error) throw new Error(error.message);
}
