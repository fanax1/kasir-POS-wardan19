import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  formatTanggalWib,
  labelMetodeBayar,
  labelStatusTransaksi,
} from "@/lib/format";
import { listTransactions } from "@/lib/repository";
import type { TransactionStatus } from "@/types/database";

function csvCell(value: string | number): string {
  const str = String(value);
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
  }

  const { searchParams } = request.nextUrl;
  const startDate = searchParams.get("startDate") || undefined;
  const endDate = searchParams.get("endDate") || undefined;
  const search = searchParams.get("search") || undefined;
  const statusParam = searchParams.get("status");
  const status: TransactionStatus | "all" =
    statusParam === "paid" || statusParam === "void" ? statusParam : "all";

  const transactions = await listTransactions(user, {
    startDate,
    endDate,
    search,
    status,
  });

  const headers = [
    "Nomor Transaksi",
    "Tanggal (WIB)",
    "Kasir",
    "Metode Bayar",
    "Subtotal",
    "Diskon",
    "Total",
    "Uang Diterima",
    "Kembalian",
    "Status",
    "Alasan Void",
    "Daftar Item",
  ];

  const rows = transactions.map((tx) => {
    const itemsText = (tx.items ?? [])
      .map((i) => `${i.qty}x ${i.nama_snapshot}`)
      .join("; ");

    return [
      csvCell(tx.nomor),
      csvCell(formatTanggalWib(tx.created_at)),
      csvCell(tx.kasir_nama),
      csvCell(labelMetodeBayar(tx.metode_bayar)),
      csvCell(tx.subtotal),
      csvCell(tx.diskon),
      csvCell(tx.total),
      csvCell(tx.uang_diterima),
      csvCell(tx.kembalian),
      csvCell(labelStatusTransaksi(tx.status)),
      csvCell(tx.void_reason ?? ""),
      csvCell(itemsText),
    ].join(",");
  });

  const csvBody = "\uFEFF" + [headers.join(","), ...rows].join("\r\n");

  return new NextResponse(csvBody, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="wardan-transaksi-${startDate ?? "semua"}.csv"`,
    },
  });
}
