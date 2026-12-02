"use client";

import React, { useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import {
  formatRupiah,
  formatTanggalWib,
  labelMetodeBayar,
} from "@/lib/format";
import type { Transaction } from "@/types/database";

export interface StorePrintMeta {
  name: string;
  address: string;
  phone: string;
}

interface ReceiptPrintPortalProps {
  transaction: Transaction | null;
  isReprint?: boolean;
  store: StorePrintMeta;
}

const emptySubscribe = () => () => {};

function DashedRule() {
  return (
    <div
      style={{
        borderTop: "1px dashed #000000",
        margin: "4px 0",
        width: "100%",
      }}
    />
  );
}

export function ReceiptPrintPortal({
  transaction,
  isReprint = false,
  store,
}: ReceiptPrintPortalProps) {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  if (!isClient || !transaction) return null;

  const content = (
    <div id="receipt-print-portal" aria-hidden="true">
      {isReprint && (
        <div
          style={{
            textAlign: "center",
            fontWeight: 700,
            marginBottom: "4px",
            letterSpacing: "0.04em",
          }}
        >
          *** SALINAN ***
        </div>
      )}

      <div style={{ textAlign: "center", fontWeight: 700, fontSize: "13px" }}>
        {store.name.toUpperCase()}
      </div>
      <div style={{ textAlign: "center", fontSize: "10px" }}>{store.address}</div>
      {store.phone && (
        <div style={{ textAlign: "center", fontSize: "10px" }}>
          Telp: {store.phone}
        </div>
      )}

      <DashedRule />

      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <span>No:</span>
        <span>{transaction.nomor}</span>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <span>Tgl:</span>
        <span>{formatTanggalWib(transaction.created_at)}</span>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <span>Kasir:</span>
        <span>{transaction.kasir_nama}</span>
      </div>

      {transaction.status === "void" && (
        <div
          style={{
            textAlign: "center",
            fontWeight: 700,
            marginTop: "3px",
            border: "1px solid #000",
            padding: "1px 0",
          }}
        >
          STATUS: VOID / BATAL
        </div>
      )}

      <DashedRule />

      <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
        {(transaction.items ?? []).map((item) => (
          <div key={item.id}>
            <div style={{ fontWeight: 600 }}>{item.nama_snapshot}</div>
            {item.catatan && (
              <div style={{ fontSize: "10px" }}>Catatan: {item.catatan}</div>
            )}
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>
                {item.qty} x {formatRupiah(item.harga_snapshot)}
              </span>
              <span>{formatRupiah(item.subtotal)}</span>
            </div>
          </div>
        ))}
      </div>

      <DashedRule />

      {transaction.diskon > 0 && (
        <>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span>Subtotal</span>
            <span>{formatRupiah(transaction.subtotal)}</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span>Diskon</span>
            <span>-{formatRupiah(transaction.diskon)}</span>
          </div>
        </>
      )}

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          fontWeight: 700,
          fontSize: "12px",
          marginTop: "2px",
        }}
      >
        <span>TOTAL</span>
        <span>{formatRupiah(transaction.total)}</span>
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          marginTop: "2px",
        }}
      >
        <span>Bayar ({labelMetodeBayar(transaction.metode_bayar)})</span>
        <span>{formatRupiah(transaction.uang_diterima)}</span>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <span>Kembalian</span>
        <span>{formatRupiah(transaction.kembalian)}</span>
      </div>

      <DashedRule />

      <div style={{ textAlign: "center", marginTop: "4px" }}>
        Terima kasih sudah mampir.
      </div>
      <div style={{ textAlign: "center", fontSize: "10px" }}>
        Simpan struk sebagai bukti pembayaran.
      </div>
    </div>
  );

  return createPortal(content, document.body);
}
