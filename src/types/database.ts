export type UserRole = "owner" | "kasir";

export type PaymentMethod = "tunai" | "qris" | "transfer";

export type TransactionStatus = "paid" | "void";

export interface UserProfile {
  id: string;
  nama: string;
  email?: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
}

export interface Category {
  id: string;
  nama: string;
  urutan: number;
  is_active: boolean;
  created_at: string;
}

export interface MenuItem {
  id: string;
  category_id: string | null;
  nama: string;
  harga: number;
  is_available: boolean;
  foto_url: string | null;
  created_at: string;
  category?: {
    id: string;
    nama: string;
  };
}

export interface TransactionItem {
  id: string;
  transaction_id: string;
  menu_item_id: string | null;
  nama_snapshot: string;
  harga_snapshot: number;
  qty: number;
  catatan: string | null;
  subtotal: number;
}

export interface Transaction {
  id: string;
  nomor: string;
  kasir_id: string;
  kasir_nama: string;
  subtotal: number;
  diskon: number;
  total: number;
  metode_bayar: PaymentMethod;
  uang_diterima: number;
  kembalian: number;
  status: TransactionStatus;
  void_reason: string | null;
  created_at: string;
  items?: TransactionItem[];
}

export interface DashboardSummary {
  year: number;
  month: number;
  todayRevenue: number;
  yesterdayRevenue: number;
  todayCount: number;
  todayVoidCount: number;
  todayAverage: number;
  topMenuToday: {
    nama: string;
    qty: number;
  } | null;
  monthlySeries: {
    month: number;
    label: string;
    revenue: number;
    count: number;
  }[];
  topMenusInMonth: {
    nama: string;
    qty: number;
    revenue: number;
  }[];
  revenueByCashier: {
    kasir_id: string;
    kasir_nama: string;
    count: number;
    revenue: number;
  }[];
}
