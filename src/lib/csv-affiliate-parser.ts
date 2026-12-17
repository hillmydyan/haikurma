import Papa from "papaparse";

export interface ParsedAffiliateOrder {
  orderId: string;
  productId: string;
  productName: string;
  shopName: string | null;
  contentType: "video" | "showcase" | "live" | "other";
  videoId: string | null;
  contentRef: string | null;
  quantity: number;
  orderAmount: number;
  commissionRate: number;
  estimatedCommission: number;
  actualCommission: number;
  commissionStatus: "pending" | "settled" | "canceled";
  orderCreatedAt: Date;
  settledAt: Date | null;
}

function pickField(row: Record<string, string>, candidates: string[]): string {
  const keys = Object.keys(row);
  for (const candidate of candidates) {
    const normalizedCandidate = candidate.toLowerCase().trim();
    const match = keys.find((k) => k.toLowerCase().trim() === normalizedCandidate);
    if (match && row[match] !== undefined && row[match] !== "") {
      return String(row[match]).trim();
    }
  }
  for (const candidate of candidates) {
    const normalizedCandidate = candidate.toLowerCase().trim();
    const partial = keys.find((k) =>
      k.toLowerCase().trim().includes(normalizedCandidate)
    );
    if (partial && row[partial] !== undefined && row[partial] !== "") {
      return String(row[partial]).trim();
    }
  }
  return "";
}

function parseNumber(raw: string): number {
  if (!raw) return 0;
  // Remove currency labels (Rp, IDR, $, %), whitespace
  let cleaned = raw.replace(/[^\d.,-]/g, "");
  if (!cleaned) return 0;

  // Handle Indonesian formatting like 125.000 or 125.000,50
  const dotCount = (cleaned.match(/\./g) || []).length;
  const commaCount = (cleaned.match(/,/g) || []).length;

  if (dotCount > 0 && commaCount > 0) {
    if (cleaned.lastIndexOf(",") > cleaned.lastIndexOf(".")) {
      cleaned = cleaned.replace(/\./g, "").replace(",", ".");
    } else {
      cleaned = cleaned.replace(/,/g, "");
    }
  } else if (dotCount > 1) {
    cleaned = cleaned.replace(/\./g, "");
  } else if (commaCount === 1) {
    const parts = cleaned.split(",");
    if (parts[1] && parts[1].length === 3) {
      cleaned = cleaned.replace(",", "");
    } else {
      cleaned = cleaned.replace(",", ".");
    }
  } else if (dotCount === 1) {
    const parts = cleaned.split(".");
    if (parts[1] && parts[1].length === 3) {
      cleaned = cleaned.replace(".", "");
    }
  }

  const num = Number(cleaned);
  return Number.isFinite(num) ? num : 0;
}

function parseDateSafe(raw: string): Date | null {
  if (!raw) return null;
  const parsed = new Date(raw);
  if (!Number.isNaN(parsed.getTime())) return parsed;

  // DD/MM/YYYY or DD-MM-YYYY fallback
  const m = raw.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})(?:\s+(\d{1,2}):(\d{2}))?/);
  if (m) {
    const day = Number(m[1]);
    const month = Number(m[2]) - 1;
    const year = Number(m[3]);
    const hour = m[4] ? Number(m[4]) : 0;
    const minute = m[5] ? Number(m[5]) : 0;
    const d = new Date(year, month, day, hour, minute);
    if (!Number.isNaN(d.getTime())) return d;
  }
  return null;
}

function normalizeContentType(raw: string): "video" | "showcase" | "live" | "other" {
  const s = raw.toLowerCase();
  if (s.includes("showcase") || s.includes("etalase") || s.includes("shop")) {
    return "showcase";
  }
  if (s.includes("live")) return "live";
  if (s.includes("video") || s.includes("short")) return "video";
  return "video";
}

function normalizeCommissionStatus(raw: string): "pending" | "settled" | "canceled" {
  const s = raw.toLowerCase();
  if (
    s.includes("settle") ||
    s.includes("selesai") ||
    s.includes("cair") ||
    s.includes("dibayar") ||
    s.includes("paid") ||
    s.includes("completed")
  ) {
    return "settled";
  }
  if (
    s.includes("cancel") ||
    s.includes("batal") ||
    s.includes("refund") ||
    s.includes("kembali") ||
    s.includes("ineligible")
  ) {
    return "canceled";
  }
  return "pending";
}

/**
 * Parses TikTok Creator Center / Affiliate Center CSV exports into normalized AffiliateOrder records.
 */
export function parseAffiliateCsv(csvText: string): {
  orders: ParsedAffiliateOrder[];
  skippedRows: number;
} {
  const result = Papa.parse<Record<string, string>>(csvText, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.replace(/^\uFEFF/, "").trim(),
  });

  const orders: ParsedAffiliateOrder[] = [];
  let skippedRows = 0;

  for (const row of result.data) {
    const orderId = pickField(row, [
      "order id",
      "id pesanan",
      "no pesanan",
      "order_id",
      "order no",
    ]);
    const productName = pickField(row, [
      "product name",
      "nama produk",
      "product",
      "item name",
    ]);

    if (!orderId || !productName) {
      skippedRows += 1;
      continue;
    }

    const productId =
      pickField(row, ["product id", "id produk", "product_id", "sku id"]) ||
      productName.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 48);

    const shopName =
      pickField(row, ["shop name", "nama toko", "seller name", "store"]) || null;

    const rawContentType = pickField(row, [
      "content type",
      "sumber konten",
      "channel",
      "source",
      "jenis konten",
    ]);
    const contentType = normalizeContentType(rawContentType);

    const contentRef =
      pickField(row, [
        "content id",
        "video id",
        "id video",
        "content title",
        "judul video",
        "video title",
      ]) || null;

    const videoId =
      contentType === "video" && contentRef && /^\d{10,}$/.test(contentRef)
        ? contentRef
        : null;

    const quantity = Math.max(
      1,
      Math.round(parseNumber(pickField(row, ["quantity", "jumlah", "qty"]))) || 1
    );

    const orderAmount = parseNumber(
      pickField(row, [
        "order amount",
        "payment amount",
        "gmv",
        "nilai pesanan",
        "total pembayaran",
        "harga",
      ])
    );

    const commissionRate = parseNumber(
      pickField(row, ["commission rate", "tarif komisi", "persentase komisi", "rate"])
    );

    const estimatedCommission = parseNumber(
      pickField(row, [
        "estimated commission",
        "estimasi komisi",
        "commission",
        "komisi",
      ])
    );

    const actualCommissionRaw = parseNumber(
      pickField(row, [
        "actual commission",
        "komisi aktual",
        "settled commission",
        "komisi cair",
      ])
    );

    const statusRaw = pickField(row, [
      "settlement status",
      "order status",
      "status komisi",
      "status pesanan",
      "status",
    ]);
    const commissionStatus = normalizeCommissionStatus(statusRaw);

    const actualCommission =
      commissionStatus === "settled"
        ? actualCommissionRaw || estimatedCommission
        : commissionStatus === "canceled"
          ? 0
          : actualCommissionRaw;

    const orderCreatedAt =
      parseDateSafe(
        pickField(row, [
          "order created time",
          "created time",
          "waktu pesanan",
          "tanggal pesanan",
          "order time",
        ])
      ) ?? new Date();

    const settledAt = parseDateSafe(
      pickField(row, ["settled time", "settlement time", "waktu cair", "tanggal cair"])
    );

    orders.push({
      orderId,
      productId,
      productName,
      shopName,
      contentType,
      videoId,
      contentRef,
      quantity,
      orderAmount,
      commissionRate,
      estimatedCommission,
      actualCommission,
      commissionStatus,
      orderCreatedAt,
      settledAt,
    });
  }

  return { orders, skippedRows };
}
