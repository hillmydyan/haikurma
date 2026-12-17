import { decryptSecret, encryptSecret, generatePkcePair } from "@/lib/crypto";
import { prisma } from "@/lib/prisma";

const TIKTOK_AUTH_URL = "https://www.tiktok.com/v2/auth/authorize/";
const TIKTOK_TOKEN_URL = "https://open.tiktokapis.com/v2/oauth/token/";
const TIKTOK_USER_INFO_URL =
  "https://open.tiktokapis.com/v2/user/info/?fields=open_id,union_id,avatar_url,display_name";
const TIKTOK_VIDEO_LIST_URL =
  "https://open.tiktokapis.com/v2/video/list/?fields=id,title,create_time,cover_image_url,share_url,duration,like_count,comment_count,share_count,view_count";

export interface TikTokDisplayConfig {
  clientKey: string;
  clientSecret: string;
  redirectUri: string;
  envMode: "sandbox" | "production";
}

export function getTikTokDisplayConfig(): TikTokDisplayConfig | null {
  const clientKey = process.env.TIKTOK_CLIENT_KEY?.trim();
  const clientSecret = process.env.TIKTOK_CLIENT_SECRET?.trim();
  const redirectUri =
    process.env.TIKTOK_REDIRECT_URI?.trim() ||
    `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/api/oauth/tiktok/callback`;
  const envMode =
    process.env.TIKTOK_ENV === "production" ? "production" : "sandbox";

  if (!clientKey || !clientSecret) return null;
  return { clientKey, clientSecret, redirectUri, envMode };
}

export function buildTikTokAuthorizeUrl(
  state: string,
  codeChallenge?: string
): string {
  const config = getTikTokDisplayConfig();
  if (!config) {
    throw new Error("TIKTOK_CLIENT_KEY dan TIKTOK_CLIENT_SECRET belum dikonfigurasi.");
  }

  const params = new URLSearchParams({
    client_key: config.clientKey,
    scope: "user.info.basic,video.list",
    response_type: "code",
    redirect_uri: config.redirectUri,
    state,
  });

  if (codeChallenge) {
    params.set("code_challenge", codeChallenge);
    params.set("code_challenge_method", "S256");
  }

  return `${TIKTOK_AUTH_URL}?${params.toString()}`;
}

export interface TikTokTokenResponse {
  access_token: string;
  expires_in: number;
  open_id: string;
  refresh_expires_in?: number;
  refresh_token?: string;
  scope?: string;
  token_type?: string;
  error?: string;
  error_description?: string;
}

export async function exchangeTikTokCode(
  code: string,
  codeVerifier?: string
): Promise<TikTokTokenResponse> {
  const config = getTikTokDisplayConfig();
  if (!config) {
    throw new Error("TikTok Display API credentials belum dikonfigurasi.");
  }

  const body = new URLSearchParams({
    client_key: config.clientKey,
    client_secret: config.clientSecret,
    code,
    grant_type: "authorization_code",
    redirect_uri: config.redirectUri,
  });
  if (codeVerifier) {
    body.set("code_verifier", codeVerifier);
  }

  const res = await fetch(TIKTOK_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });

  const data = (await res.json()) as TikTokTokenResponse;
  if (!res.ok || data.error || !data.access_token) {
    throw new Error(
      data.error_description || data.error || "Gagal menukar authorization code TikTok."
    );
  }
  return data;
}

export async function refreshTikTokToken(
  refreshToken: string
): Promise<TikTokTokenResponse> {
  const config = getTikTokDisplayConfig();
  if (!config) {
    throw new Error("TikTok Display API credentials belum dikonfigurasi.");
  }

  const body = new URLSearchParams({
    client_key: config.clientKey,
    client_secret: config.clientSecret,
    grant_type: "refresh_token",
    refresh_token: refreshToken,
  });

  const res = await fetch(TIKTOK_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });

  const data = (await res.json()) as TikTokTokenResponse;
  if (!res.ok || data.error || !data.access_token) {
    throw new Error(
      data.error_description || data.error || "Gagal me-refresh access token TikTok."
    );
  }
  return data;
}

export async function fetchTikTokUserInfo(accessToken: string): Promise<{
  open_id?: string;
  display_name?: string;
  avatar_url?: string;
}> {
  const res = await fetch(TIKTOK_USER_INFO_URL, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) return {};
  const json = (await res.json()) as {
    data?: { user?: { open_id?: string; display_name?: string; avatar_url?: string } };
  };
  return json.data?.user ?? {};
}

interface TikTokVideoItem {
  id: string;
  title?: string;
  create_time?: number;
  cover_image_url?: string;
  share_url?: string;
  duration?: number;
  like_count?: number;
  comment_count?: number;
  share_count?: number;
  view_count?: number;
}

async function getValidDisplayAccessToken(userId: string): Promise<string> {
  const conn = await prisma.tiktokConnection.findUnique({
    where: { userId_provider: { userId, provider: "tiktok_display" } },
  });
  if (!conn) {
    throw new Error("Akun TikTok Display API belum terhubung.");
  }

  const accessToken = decryptSecret(conn.accessTokenEnc);
  const needsRefresh =
    conn.expiresAt && conn.expiresAt.getTime() < Date.now() + 5 * 60 * 1000;

  if (!needsRefresh) {
    return accessToken;
  }

  if (!conn.refreshTokenEnc) {
    throw new Error("Token TikTok sudah kedaluwarsa. Silakan hubungkan ulang akun TikTok.");
  }

  const refreshToken = decryptSecret(conn.refreshTokenEnc);
  const refreshed = await refreshTikTokToken(refreshToken);

  await prisma.tiktokConnection.update({
    where: { id: conn.id },
    data: {
      accessTokenEnc: encryptSecret(refreshed.access_token),
      refreshTokenEnc: refreshed.refresh_token
        ? encryptSecret(refreshed.refresh_token)
        : conn.refreshTokenEnc,
      expiresAt: new Date(Date.now() + refreshed.expires_in * 1000),
      refreshExpiresAt: refreshed.refresh_expires_in
        ? new Date(Date.now() + refreshed.refresh_expires_in * 1000)
        : conn.refreshExpiresAt,
    },
  });

  return refreshed.access_token;
}

/**
 * Syncs recent public videos + view/engagement metrics from TikTok Display API (/v2/video/list/).
 */
export async function syncTikTokVideosForUser(userId: string): Promise<{
  syncedCount: number;
}> {
  const accessToken = await getValidDisplayAccessToken(userId);
  let cursor: number | undefined;
  let hasMore = true;
  let syncedCount = 0;
  const todayUtc = new Date();
  todayUtc.setUTCHours(0, 0, 0, 0);

  while (hasMore && syncedCount < 200) {
    const payload: { max_count: number; cursor?: number } = { max_count: 20 };
    if (cursor !== undefined) payload.cursor = cursor;

    const res = await fetch(TIKTOK_VIDEO_LIST_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const json = (await res.json()) as {
      data?: { videos?: TikTokVideoItem[]; cursor?: number; has_more?: boolean };
      error?: { code?: string; message?: string };
    };

    if (!res.ok || (json.error?.code && json.error.code !== "ok")) {
      throw new Error(json.error?.message || "Gagal mengambil daftar video dari TikTok API.");
    }

    const videos = json.data?.videos ?? [];
    for (const v of videos) {
      const createTime = v.create_time ? new Date(v.create_time * 1000) : new Date();
      const upserted = await prisma.video.upsert({
        where: { userId_videoId: { userId, videoId: v.id } },
        update: {
          title: v.title || "(Tanpa Judul)",
          shareUrl: v.share_url || null,
          coverImageUrl: v.cover_image_url || null,
          duration: v.duration ?? 0,
          viewCount: v.view_count ?? 0,
          likeCount: v.like_count ?? 0,
          commentCount: v.comment_count ?? 0,
          shareCount: v.share_count ?? 0,
          syncedAt: new Date(),
        },
        create: {
          userId,
          videoId: v.id,
          title: v.title || "(Tanpa Judul)",
          shareUrl: v.share_url || null,
          coverImageUrl: v.cover_image_url || null,
          duration: v.duration ?? 0,
          createTime,
          viewCount: v.view_count ?? 0,
          likeCount: v.like_count ?? 0,
          commentCount: v.comment_count ?? 0,
          shareCount: v.share_count ?? 0,
          syncedAt: new Date(),
        },
      });

      await prisma.videoMetricSnapshot.upsert({
        where: {
          videoRecordId_snapshotDate: {
            videoRecordId: upserted.id,
            snapshotDate: todayUtc,
          },
        },
        update: {
          viewCount: v.view_count ?? 0,
          likeCount: v.like_count ?? 0,
          commentCount: v.comment_count ?? 0,
          shareCount: v.share_count ?? 0,
        },
        create: {
          videoRecordId: upserted.id,
          snapshotDate: todayUtc,
          viewCount: v.view_count ?? 0,
          likeCount: v.like_count ?? 0,
          commentCount: v.comment_count ?? 0,
          shareCount: v.share_count ?? 0,
        },
      });

      syncedCount += 1;
    }

    hasMore = Boolean(json.data?.has_more) && videos.length > 0;
    cursor = json.data?.cursor;
  }

  await prisma.tiktokConnection.update({
    where: { userId_provider: { userId, provider: "tiktok_display" } },
    data: { lastSyncedAt: new Date() },
  });

  return { syncedCount };
}
