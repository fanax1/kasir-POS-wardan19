/**
 * Menghitung checksum CRC-16/CCITT-FALSE (polynomial 0x1021, initial value 0xFFFF)
 * dan mengembalikannya sebagai 4 digit heksadesimal huruf kapital.
 */
export function calculateCrc16CcittFalse(payload: string): string {
  const bytes = new TextEncoder().encode(payload);
  let crc = 0xffff;

  for (const byte of bytes) {
    crc ^= byte << 8;
    for (let bit = 0; bit < 8; bit += 1) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }

  return crc.toString(16).toUpperCase().padStart(4, "0");
}

/**
 * Mengonversi string QRIS Statis standar EMVCo menjadi QRIS Dinamis
 * dengan menyisipkan nominal transaksi (Tag 54) sebelum tag Country Code (5802ID).
 */
export function generateDynamicQris(staticQris: string, amount: number): string {
  const raw = staticQris.trim();
  if (raw.length < 20) {
    throw new Error("String QRIS statis tidak valid atau terlalu pendek.");
  }

  const nominal = Math.round(amount);
  if (!Number.isFinite(nominal) || nominal <= 0) {
    throw new Error("Nominal pembayaran QRIS harus lebih dari Rp 0.");
  }

  // 1. Hapus 4 karakter terakhir (checksum CRC lama setelah tag 6304)
  let body = raw.slice(0, -4);
  if (body.endsWith("6304")) {
    body = body.slice(0, -4);
  }

  // 2. Ubah Point of Initiation Method dari 010211 (statis) ke 010212 (dinamis)
  const dynamicBody = body.replace("010211", "010212");

  // 3. Sisipkan Tag 54 (Transaction Amount) tepat sebelum tag 5802ID
  const countryIdx = dynamicBody.indexOf("5802ID");
  if (countryIdx === -1) {
    throw new Error(
      "Format QRIS statis tidak valid: tag 5802ID tidak ditemukan."
    );
  }

  const amountStr = String(nominal);
  const amountLen = String(amountStr.length).padStart(2, "0");
  const tag54 = `54${amountLen}${amountStr}`;

  const beforeCountry = dynamicBody.slice(0, countryIdx);
  const fromCountry = dynamicBody.slice(countryIdx);

  // 4. Tambahkan kembali tag 6304 lalu hitung CRC-16/CCITT-FALSE
  const payloadWithCrcTag = `${beforeCountry}${tag54}${fromCountry}6304`;
  const crc = calculateCrc16CcittFalse(payloadWithCrcTag);

  return `${payloadWithCrcTag}${crc}`;
}
