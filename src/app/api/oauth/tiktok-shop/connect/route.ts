import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { buildTikTokShopAuthorizeUrl, getTikTokShopConfig } from "@/lib/tiktok-shop";
import { buildAppUrl } from "@/lib/url";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.redirect(buildAppUrl("/login", req));
  }

  const config = getTikTokShopConfig();
  if (!config) {
    return NextResponse.redirect(
      buildAppUrl(
        "/chat?integrations=open&error=TIKTOK_SHOP_APP_KEY+atau+TIKTOK_SHOP_APP_SECRET+belum+diisi",
        req
      )
    );
  }

  const state = crypto.randomBytes(24).toString("hex");
  const cookieStore = await cookies();
  cookieStore.set("tiktok_shop_oauth_state", state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 600,
  });

  const url = buildTikTokShopAuthorizeUrl(state);
  return NextResponse.redirect(url);
}
