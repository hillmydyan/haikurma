import { decryptSecret, encryptSecret, signTikTokShopRequest } from "@/lib/crypto";
import { prisma } from "@/lib/prisma";
import { resolveExpiryDate } from "@/lib/url";

const SHOP_AUTH_BASE = "https://services.tiktokshop.com/open/authorize";
const SHOP_TOKEN_BASE = "https://auth.tiktok-shops.com/api/v2/token/get";
const SHOP_REFRESH_BASE = "https://auth.tiktok-shops.com/api/v2/token/refresh";
const SHOP_API_BASE = "https://open-api.tiktokglobalshop.com";

export interface TikTokShopConfig {
  appKey: string;
  appSecret: string;
  serviceId?: string;
  redirectUri: string;
  envMode: "sandbox" | "production";
}

export function getTikTokShopConfig(): TikTokShopConfig | null {
  const appKey = process.env.TIKTOK_SHOP_APP_KEY?.trim();
  const appSecret = process.env.TIKTOK_SHOP_APP_SECRET?.trim();
  const serviceId = process.env.TIKTOK_SHOP_SERVICE_ID?.trim();
  const redirectUri =
    process.env.TIKTOK_SHOP_REDIRECT_URI?.trim() ||
    `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/api/oauth/tiktok-shop/callback`;
  const envMode =
    process.env.TIKTOK_SHOP_ENV === "production" ? "production" : "sandbox";

  if (!appKey || !appSecret) return null;
  return { appKey, appSecret, serviceId, redirectUri, envMode };
}

export function buildTikTokShopAuthorizeUrl(state: string): string {
  const config = getTikTokShopConfig();
  if (!config) {
    throw new Error(
      "TIKTOK_SHOP_APP_KEY dan TIKTOK_SHOP_APP_SECRET belum dikonfigurasi."
    );
  }

  const params = new URLSearchParams({
    app_key: config.appKey,
    state,
    redirect_uri: config.redirectUri,
  });
  if (config.serviceId) {
    params.set("service_id", config.serviceId);
  }
  return `${SHOP_AUTH_BASE}?${params.toString()}`;
}

export async function exchangeTikTokShopCode(code: string): Promise<{
  access_token: string;
  refresh_token?: string;
  access_token_expire_in?: number;
  refresh_token_expire_in?: number;
  open_id?: string;
  seller_name?: string;
}> {
  const config = getTikTokShopConfig();
  if (!config) {
    throw new Error("TikTok Shop Partner Center credentials belum dikonfigurasi.");
  }

  const url = new URL(SHOP_TOKEN_BASE);
  url.searchParams.set("app_key", config.appKey);
  url.searchParams.set("app_secret", config.appSecret);
  url.searchParams.set("auth_code", code);
  url.searchParams.set("grant_type", "authorized_code");

  const res = await fetch(url.toString());
  const json = (await res.json()) as {
    code?: number;
    message?: string;
    data?: {
      access_token: string;
      refresh_token?: string;
      access_token_expire_in?: number;
      refresh_token_expire_in?: number;
      open_id?: string;
      seller_name?: string;
    };
  };

  if (!res.ok || json.code !== 0 || !json.data?.access_token) {
    throw new Error(json.message || "Gagal menukar auth_code TikTok Shop.");
  }
  return json.data;
}

export async function callTikTokShopApi<T>(params: {
  userId: string;
  path: string;
  method?: "GET" | "POST";
  query?: Record<string, string | number | undefined>;
  body?: unknown;
}): Promise<T> {
  const config = getTikTokShopConfig();
  if (!config) {
    throw new Error("TikTok Shop Partner Center credentials belum dikonfigurasi.");
  }

  const conn = await prisma.tiktokConnection.findUnique({
    where: { userId_provider: { userId: params.userId, provider: "tiktok_shop_creator" } },
  });
  if (!conn) {
    throw new Error("Akun TikTok Shop Creator belum terhubung.");
  }

  let accessToken = decryptSecret(conn.accessTokenEnc);
  if (
    conn.expiresAt &&
    conn.expiresAt.getTime() < Date.now() + 5 * 60 * 1000 &&
    conn.refreshTokenEnc
  ) {
    const refreshUrl = new URL(SHOP_REFRESH_BASE);
    refreshUrl.searchParams.set("app_key", config.appKey);
    refreshUrl.searchParams.set("app_secret", config.appSecret);
    refreshUrl.searchParams.set("refresh_token", decryptSecret(conn.refreshTokenEnc));
    refreshUrl.searchParams.set("grant_type", "refresh_token");
    const refreshRes = await fetch(refreshUrl.toString());
    const refreshJson = (await refreshRes.json()) as {
      code?: number;
      data?: {
        access_token?: string;
        refresh_token?: string;
        access_token_expire_in?: number;
      };
    };
    if (refreshJson.code === 0 && refreshJson.data?.access_token) {
      accessToken = refreshJson.data.access_token;
      await prisma.tiktokConnection.update({
        where: { id: conn.id },
        data: {
          accessTokenEnc: encryptSecret(accessToken),
          refreshTokenEnc: refreshJson.data.refresh_token
            ? encryptSecret(refreshJson.data.refresh_token)
            : conn.refreshTokenEnc,
          expiresAt:
            resolveExpiryDate(refreshJson.data.access_token_expire_in) ?? conn.expiresAt,
        },
      });
    }
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const queryParams: Record<string, string | number | undefined> = {
    app_key: config.appKey,
    timestamp,
    ...params.query,
  };
  const bodyString = params.body ? JSON.stringify(params.body) : "";
  const sign = signTikTokShopRequest({
    appSecret: config.appSecret,
    path: params.path,
    queryParams,
    bodyString,
  });

  const url = new URL(`${SHOP_API_BASE}${params.path}`);
  for (const [k, v] of Object.entries(queryParams)) {
    if (v !== undefined) url.searchParams.set(k, String(v));
  }
  url.searchParams.set("sign", sign);

  const res = await fetch(url.toString(), {
    method: params.method || "POST",
    headers: {
      "Content-Type": "application/json",
      "x-tts-access-token": accessToken,
    },
    body: params.method === "GET" ? undefined : bodyString || undefined,
  });

  const json = (await res.json()) as { code?: number; message?: string; data?: T };
  if (!res.ok || (json.code !== undefined && json.code !== 0)) {
    throw new Error(json.message || `TikTok Shop API error (${json.code ?? res.status})`);
  }
  return json.data as T;
}

/**
 * Syncs creator affiliate orders from TikTok Shop Partner Center once Affiliate Creator scopes are approved.
 * Uses the Affiliate Creator Orders search endpoint and upserts orders into AffiliateOrder.
 */
export async function syncTikTokShopAffiliateOrders(userId: string): Promise<{
  syncedCount: number;
}> {
  interface CreatorOrderLine {
    order_id?: string;
    create_time?: number;
    settled_time?: number;
    status?: string;
    skus?: Array<{
      product_id?: string;
      product_name?: string;
      shop_name?: string;
      quantity?: number;
      price?: { amount?: string };
      commission?: {
        rate?: string;
        estimated_amount?: string;
        actual_amount?: string;
      };
      content_type?: string;
      content_id?: string;
    }>;
  }

  const data = await callTikTokShopApi<{
    orders?: CreatorOrderLine[];
  }>({
    userId,
    path: "/affiliate_creator/202410/orders/search",
    method: "POST",
    query: { page_size: 50 },
    body: {},
  });

  let syncedCount = 0;
  for (const order of data?.orders ?? []) {
    const orderId = order.order_id;
    if (!orderId) continue;

    for (const sku of order.skus ?? []) {
      const productId = sku.product_id || "unknown";
      const rawStatus = (order.status || "").toLowerCase();
      const commissionStatus =
        rawStatus.includes("settle") || rawStatus.includes("complete")
          ? "settled"
          : rawStatus.includes("cancel") || rawStatus.includes("refund")
            ? "canceled"
            : "pending";

      const rawContent = (sku.content_type || "").toLowerCase();
      const contentType = rawContent.includes("showcase")
        ? "showcase"
        : rawContent.includes("live")
          ? "live"
          : "video";

      const estimated = Number(sku.commission?.estimated_amount || 0);
      const actual = Number(sku.commission?.actual_amount || 0);

      await prisma.affiliateOrder.upsert({
        where: {
          userId_orderId_productId: { userId, orderId, productId },
        },
        update: {
          productName: sku.product_name || "Produk TikTok Shop",
          shopName: sku.shop_name || null,
          contentType,
          videoId: contentType === "video" ? sku.content_id || null : null,
          contentRef: sku.content_id || null,
          quantity: sku.quantity ?? 1,
          orderAmount: Number(sku.price?.amount || 0),
          commissionRate: Number(sku.commission?.rate || 0),
          estimatedCommission: estimated,
          actualCommission: actual,
          commissionStatus,
          settledAt: order.settled_time ? new Date(order.settled_time * 1000) : null,
          source: "api",
        },
        create: {
          userId,
          orderId,
          productId,
          productName: sku.product_name || "Produk TikTok Shop",
          shopName: sku.shop_name || null,
          contentType,
          videoId: contentType === "video" ? sku.content_id || null : null,
          contentRef: sku.content_id || null,
          quantity: sku.quantity ?? 1,
          orderAmount: Number(sku.price?.amount || 0),
          commissionRate: Number(sku.commission?.rate || 0),
          estimatedCommission: estimated,
          actualCommission: actual,
          commissionStatus,
          orderCreatedAt: order.create_time
            ? new Date(order.create_time * 1000)
            : new Date(),
          settledAt: order.settled_time ? new Date(order.settled_time * 1000) : null,
          source: "api",
        },
      });
      syncedCount += 1;
    }
  }

  await prisma.tiktokConnection.update({
    where: { userId_provider: { userId, provider: "tiktok_shop_creator" } },
    data: { lastSyncedAt: new Date() },
  });

  return { syncedCount };
}
