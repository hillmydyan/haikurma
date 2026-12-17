import crypto from "node:crypto";
import assert from "node:assert/strict";
import test from "node:test";
import {
  decryptSecret,
  encryptSecret,
  generatePkcePair,
  signTikTokShopRequest,
} from "../src/lib/crypto.ts";
import { parseAffiliateCsv } from "../src/lib/csv-affiliate-parser.ts";
import { buildAppUrl, resolveExpiryDate } from "../src/lib/url.ts";

test("encryptSecret and decryptSecret roundtrip", () => {
  const original = "tiktok_secret_token_abc_123";
  const encrypted = encryptSecret(original);
  assert.notEqual(encrypted, original);
  assert.equal(encrypted.split(":").length, 3);
  const decrypted = decryptSecret(encrypted);
  assert.equal(decrypted, original);
});

test("signTikTokShopRequest returns deterministic 64-char hex HMAC-SHA256", () => {
  const sig1 = signTikTokShopRequest({
    appSecret: "my_secret",
    path: "/affiliate_creator/202410/orders/search",
    queryParams: { timestamp: 1700000000, app_key: "key123", page_size: 50 },
    bodyString: "{}",
  });
  const sig2 = signTikTokShopRequest({
    appSecret: "my_secret",
    path: "/affiliate_creator/202410/orders/search",
    queryParams: { page_size: 50, app_key: "key123", timestamp: 1700000000 },
    bodyString: "{}",
  });
  assert.equal(sig1.length, 64);
  assert.equal(sig1, sig2);
});

test("parseAffiliateCsv parses Indonesian & English headers and currency formats", () => {
  const csv = [
    "ID Pesanan,ID Produk,Nama Produk,Nama Toko,Sumber Konten,ID Video,Jumlah,Nilai Pesanan,Tarif Komisi,Estimasi Komisi,Komisi Aktual,Status Komisi,Waktu Pesanan",
    'ORD-1001,P-1,Serum Wajah,GlowShop,Video,7312345678901234567,2,"Rp 150.000",10%,Rp 15.000,Rp 15.000,Selesai,2026-12-01 10:00:00',
    'ORD-1002,P-2,Blender Mini,TechShop,Showcase,Etalase,1,"Rp 200.000",5%,Rp 10.000,0,Pending,2026-12-02 12:00:00',
    'ORD-1003,P-3,Kemeja Pria,StyleID,Video,Judul Video Lain,1,"Rp 100.000",8%,Rp 8.000,0,Dibatalkan,2026-12-03 14:00:00',
  ].join("\n");

  const { orders, skippedRows } = parseAffiliateCsv(csv);
  assert.equal(skippedRows, 0);
  assert.equal(orders.length, 3);

  assert.equal(orders[0].orderId, "ORD-1001");
  assert.equal(orders[0].contentType, "video");
  assert.equal(orders[0].videoId, "7312345678901234567");
  assert.equal(orders[0].orderAmount, 150000);
  assert.equal(orders[0].estimatedCommission, 15000);
  assert.equal(orders[0].actualCommission, 15000);
  assert.equal(orders[0].commissionStatus, "settled");

  assert.equal(orders[1].contentType, "showcase");
  assert.equal(orders[1].commissionStatus, "pending");

  assert.equal(orders[2].commissionStatus, "canceled");
  assert.equal(orders[2].actualCommission, 0);
});

test("resolveExpiryDate handles both Unix epoch seconds and relative TTL seconds", () => {
  assert.equal(resolveExpiryDate(null), null);
  assert.equal(resolveExpiryDate(0), null);

  const epochSec = 1_800_000_000;
  assert.equal(resolveExpiryDate(epochSec)?.getTime(), epochSec * 1000);

  const before = Date.now();
  const ttlDate = resolveExpiryDate(3600);
  const after = Date.now();
  assert.ok(ttlDate);
  assert.ok(ttlDate.getTime() >= before + 3_600_000 && ttlDate.getTime() <= after + 3_600_000);
});

test("buildAppUrl uses forwarded host when NEXT_PUBLIC_APP_URL is unset", () => {
  const prev = process.env.NEXT_PUBLIC_APP_URL;
  delete process.env.NEXT_PUBLIC_APP_URL;
  try {
    const req = new Request("http://localhost:3000/api/oauth/tiktok/callback", {
      headers: {
        "x-forwarded-host": "hai.kurmagroup.com",
        "x-forwarded-proto": "https",
      },
    });
    const result = buildAppUrl("/connections?success=ok", req);
    assert.equal(result.toString(), "https://hai.kurmagroup.com/connections?success=ok");
  } finally {
    if (prev !== undefined) process.env.NEXT_PUBLIC_APP_URL = prev;
  }
});

test("generatePkcePair generates valid verifier and SHA-256 hex code_challenge", () => {
  const { codeVerifier, codeChallenge } = generatePkcePair();
  assert.ok(codeVerifier.length >= 43 && codeVerifier.length <= 128);
  assert.match(codeVerifier, /^[A-Za-z0-9\-._~]+$/);
  const expectedHex = crypto.createHash("sha256").update(codeVerifier).digest("hex");
  assert.equal(codeChallenge, expectedHex);
  assert.equal(codeChallenge.length, 64);
});
