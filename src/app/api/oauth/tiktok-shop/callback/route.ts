import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { encryptSecret } from "@/lib/crypto";
import { prisma } from "@/lib/prisma";
import {
  exchangeTikTokShopCode,
  getTikTokShopConfig,
  syncTikTokShopAffiliateOrders,
} from "@/lib/tiktok-shop";
import { buildAppUrl, resolveExpiryDate } from "@/lib/url";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.redirect(buildAppUrl("/login", req));
  }

  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code") || searchParams.get("auth_code");
  const state = searchParams.get("state");
  const errorParam = searchParams.get("error");
  const errorDesc = searchParams.get("error_description");

  if (errorParam) {
    return NextResponse.redirect(
      buildAppUrl(
        `/chat?integrations=open&error=${encodeURIComponent(errorDesc || errorParam)}`,
        req
      )
    );
  }

  const cookieStore = await cookies();
  const savedState = cookieStore.get("tiktok_shop_oauth_state")?.value;
  cookieStore.delete("tiktok_shop_oauth_state");

  if (!code || !state || !savedState || state !== savedState) {
    return NextResponse.redirect(
      buildAppUrl("/chat?integrations=open&error=OAuth+state+TikTok+Shop+tidak+valid", req)
    );
  }

  try {
    const config = getTikTokShopConfig();
    const tokenData = await exchangeTikTokShopCode(code);

    await prisma.tiktokConnection.upsert({
      where: {
        userId_provider: { userId: user.id, provider: "tiktok_shop_creator" },
      },
      update: {
        openId: tokenData.open_id || null,
        displayName: tokenData.seller_name || "TikTok Shop Creator",
        accessTokenEnc: encryptSecret(tokenData.access_token),
        refreshTokenEnc: tokenData.refresh_token
          ? encryptSecret(tokenData.refresh_token)
          : null,
        expiresAt: resolveExpiryDate(tokenData.access_token_expire_in),
        refreshExpiresAt: resolveExpiryDate(tokenData.refresh_token_expire_in),
        envMode: config?.envMode || "sandbox",
      },
      create: {
        userId: user.id,
        provider: "tiktok_shop_creator",
        openId: tokenData.open_id || null,
        displayName: tokenData.seller_name || "TikTok Shop Creator",
        accessTokenEnc: encryptSecret(tokenData.access_token),
        refreshTokenEnc: tokenData.refresh_token
          ? encryptSecret(tokenData.refresh_token)
          : null,
        expiresAt: resolveExpiryDate(tokenData.access_token_expire_in),
        refreshExpiresAt: resolveExpiryDate(tokenData.refresh_token_expire_in),
        envMode: config?.envMode || "sandbox",
      },
    });

    try {
      await syncTikTokShopAffiliateOrders(user.id);
    } catch (syncErr) {
      console.warn("Initial shop affiliate sync warning:", syncErr);
    }

    return NextResponse.redirect(
      buildAppUrl("/chat?integrations=open&success=TikTok+Shop+Seller+Center+berhasil+terhubung", req)
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal menghubungkan TikTok Shop";
    return NextResponse.redirect(
      buildAppUrl(`/chat?integrations=open&error=${encodeURIComponent(message)}`, req)
    );
  }
}
