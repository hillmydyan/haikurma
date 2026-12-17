import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { encryptSecret } from "@/lib/crypto";
import { prisma } from "@/lib/prisma";
import {
  exchangeTikTokCode,
  fetchTikTokUserInfo,
  getTikTokDisplayConfig,
  syncTikTokVideosForUser,
} from "@/lib/tiktok-display";
import { buildAppUrl } from "@/lib/url";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.redirect(buildAppUrl("/login", req));
  }

  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code");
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
  const savedState = cookieStore.get("tiktok_oauth_state")?.value;
  const codeVerifier = cookieStore.get("tiktok_code_verifier")?.value;
  cookieStore.delete("tiktok_oauth_state");
  cookieStore.delete("tiktok_code_verifier");

  if (!code || !state || !savedState || state !== savedState) {
    return NextResponse.redirect(
      buildAppUrl("/chat?integrations=open&error=OAuth+state+tidak+valid+atau+kedaluwarsa", req)
    );
  }

  try {
    const config = getTikTokDisplayConfig();
    const tokenData = await exchangeTikTokCode(code, codeVerifier);
    const userInfo = await fetchTikTokUserInfo(tokenData.access_token);

    await prisma.tiktokConnection.upsert({
      where: { userId_provider: { userId: user.id, provider: "tiktok_display" } },
      update: {
        openId: userInfo.open_id || tokenData.open_id,
        displayName: userInfo.display_name || "Akun TikTok",
        avatarUrl: userInfo.avatar_url || null,
        accessTokenEnc: encryptSecret(tokenData.access_token),
        refreshTokenEnc: tokenData.refresh_token
          ? encryptSecret(tokenData.refresh_token)
          : null,
        expiresAt: new Date(Date.now() + tokenData.expires_in * 1000),
        refreshExpiresAt: tokenData.refresh_expires_in
          ? new Date(Date.now() + tokenData.refresh_expires_in * 1000)
          : null,
        scope: tokenData.scope || "user.info.basic,video.list",
        envMode: config?.envMode || "sandbox",
      },
      create: {
        userId: user.id,
        provider: "tiktok_display",
        openId: userInfo.open_id || tokenData.open_id,
        displayName: userInfo.display_name || "Akun TikTok",
        avatarUrl: userInfo.avatar_url || null,
        accessTokenEnc: encryptSecret(tokenData.access_token),
        refreshTokenEnc: tokenData.refresh_token
          ? encryptSecret(tokenData.refresh_token)
          : null,
        expiresAt: new Date(Date.now() + tokenData.expires_in * 1000),
        refreshExpiresAt: tokenData.refresh_expires_in
          ? new Date(Date.now() + tokenData.refresh_expires_in * 1000)
          : null,
        scope: tokenData.scope || "user.info.basic,video.list",
        envMode: config?.envMode || "sandbox",
      },
    });

    // Initial sync right after connect
    try {
      await syncTikTokVideosForUser(user.id);
    } catch (syncErr) {
      console.warn("Initial video sync warning:", syncErr);
    }

    return NextResponse.redirect(
      buildAppUrl("/chat?integrations=open&success=Akun+TikTok+berhasil+terhubung", req)
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal menghubungkan TikTok";
    return NextResponse.redirect(
      buildAppUrl(`/chat?integrations=open&error=${encodeURIComponent(message)}`, req)
    );
  }
}
