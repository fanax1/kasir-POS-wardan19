# Wardan POS (Warkop Andalan 19)

Aplikasi Point of Sale (POS) berbasis web untuk Warkop Andalan 19 menggunakan Next.js App Router, TypeScript, Tailwind CSS, Zustand, Recharts, dan Supabase.

## Fitur Utama

- **Autentikasi & Otorisasi Peran**: `Owner` dan `Kasir` dengan perlindungan di middleware, Server Actions, dan Row Level Security (RLS) PostgreSQL.
- **Kasir (`/kasir`)**: Pencarian menu cepat, filter kategori horizontal, kartu menu bergaya tag harga, keranjang real-time (Zustand + `sessionStorage`), catatan per item, diskon nominal, pembayaran Tunai/QRIS/Transfer dengan tombol nominal cepat dan hitung kembalian.
- **Nota Thermal 58mm**: Cetak langsung lewat Browser Print API (`@media print`, `@page { size: 58mm auto; margin: 0; }`) dan cetak ulang dengan label `*** SALINAN ***`.
- **Riwayat Transaksi (`/riwayat`)**: Filter tanggal WIB, pencarian nomor transaksi (`WRD-YYYYMMDD-0001`), detail snapshot item, pembatalan (Void) dengan alasan wajib oleh Owner, serta ekspor CSV (`/api/transactions/export`).
- **Dashboard Owner (`/dashboard`)**: Ringkasan harian (omzet, jumlah transaksi, rata-rata nilai transaksi, menu terlaris), grafik omzet bulanan (Recharts) dengan pemilih tahun/bulan, menu terlaris bulanan, dan omzet per kasir.
- **Manajemen Menu & Pengguna (`/menu`, `/pengguna`)**: Kelola kategori dan menu (tambah, ubah, status tersedia/habis, soft-disable), serta kelola akun kasir dan reset kata sandi.

## Menjalankan Secara Lokal

### 1. Mode Demo Lokal (Langsung Jalan Tanpa Setup Eksternal)

Jika `.env.local` belum diisi, aplikasi otomatis berjalan dalam **Mode Demo Lokal** menggunakan penyimpanan file `.data/wardan-pos.json`:

```bash
npm install
npm run dev
```

Buka `http://localhost:3000`. Akun bawaan Demo Lokal:
- Owner: `owner@wardan19.id` / `owner123`
- Kasir: `kasir@wardan19.id` / `kasir123`

### 2. Mode Produksi dengan Supabase

1. Salin `.env.example` menjadi `.env.local` dan isi `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, dan `SUPABASE_SERVICE_ROLE_KEY`.
2. Jalankan migrasi SQL pada proyek Supabase Anda dari `supabase/migrations/001_init.sql`, lalu opsional jalankan `supabase/seed.sql` untuk kategori & menu awal.
3. Buat akun Owner pertama di Supabase Auth (Dashboard -> Authentication -> Users) dengan `user_metadata`: `{"nama": "Owner Warkop", "role": "owner"}` (atau ubah `role` menjadi `'owner'` di tabel `profiles`).

## Panduan Setup Printer Thermal 58mm

1. Hubungkan printer thermal 58mm ke perangkat kasir dan atur sebagai printer default di OS.
2. Saat dialog print browser muncul pertama kali:
   - Pilih printer thermal 58mm.
   - Atur **Margins** ke `None`.
   - Matikan opsi **Headers and footers**.
3. Untuk alur kasir lebih cepat di Windows/ChromeOS, jalankan Chrome dengan flag `--kiosk-printing`.
