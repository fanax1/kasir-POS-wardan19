const WIB_TIMEZONE = "Asia/Jakarta";

const BULAN_PENDEK = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
] as const;

const BULAN_PANJANG = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
] as const;

export function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  const formatted = new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 0,
  }).format(Math.abs(safe));
  return safe < 0 ? `-Rp ${formatted}` : `Rp ${formatted}`;
}

export function formatCompactRupiah(amount: number): string {
  if (amount >= 1_000_000) {
    const jt = amount / 1_000_000;
    const str = Number.isInteger(jt) ? jt.toString() : jt.toFixed(1).replace(".", ",");
    return `Rp ${str} jt`;
  }
  if (amount >= 1_000) {
    return `Rp ${Math.round(amount / 1_000)} rb`;
  }
  return `Rp ${amount}`;
}

export function getWibParts(dateInput: Date | string = new Date()): {
  year: number;
  month: number;
  day: number;
  hour: string;
  minute: string;
  dateKey: string;
  isoDate: string;
} {
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: WIB_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);

  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? "00";

  const year = Number(get("year"));
  const month = Number(get("month"));
  const day = Number(get("day"));
  const hour = get("hour") === "24" ? "00" : get("hour");
  const minute = get("minute");
  const mm = String(month).padStart(2, "0");
  const dd = String(day).padStart(2, "0");

  return {
    year,
    month,
    day,
    hour,
    minute,
    dateKey: `${year}${mm}${dd}`,
    isoDate: `${year}-${mm}-${dd}`,
  };
}

// Formats UTC timestamp as "2 Des 2026, 14.35" in WIB
export function formatTanggalWib(dateInput: Date | string): string {
  const { year, month, day, hour, minute } = getWibParts(dateInput);
  const bulan = BULAN_PENDEK[month - 1] ?? "Jan";
  return `${day} ${bulan} ${year}, ${hour}.${minute}`;
}

export function formatTanggalPendekWib(dateInput: Date | string): string {
  const { year, month, day } = getWibParts(dateInput);
  const bulan = BULAN_PENDEK[month - 1] ?? "Jan";
  return `${day} ${bulan} ${year}`;
}

export function getNamaBulanPendek(month: number): string {
  return BULAN_PENDEK[month - 1] ?? "";
}

export function getNamaBulanPanjang(month: number): string {
  return BULAN_PANJANG[month - 1] ?? "";
}

export function labelMetodeBayar(metode: string): string {
  if (metode === "tunai") return "Tunai";
  if (metode === "qris") return "QRIS";
  if (metode === "transfer") return "Transfer";
  return metode;
}

export function labelStatusTransaksi(status: string): string {
  if (status === "paid") return "Lunas";
  if (status === "void") return "Void";
  return status;
}
