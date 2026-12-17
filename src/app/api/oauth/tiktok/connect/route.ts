import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { generatePkcePair } from "@/lib/crypto";
import { buildTikTokAuthorizeUrl, getTikTokDisplayConfig } from "@/lib/tiktok-display";
import { buildAppUrl } from "@/lib/url";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.redirect(buildAppUrl("/login", req));
  }

  const config = getTikTokDisplayConfig();
  if (!config) {
    return NextResponse.redirect(
      buildAppUrl(
        "/chat?integrations=open&error=TIKTOK_CLIENT_KEY+atau+TIKTOK_CLIENT_SECRET+belum+diisi+di+.env",
        req
      )
    );
  }

  const state = crypto.randomBytes(24).toString("hex");
  const { codeVerifier, codeChallenge } = generatePkcePair();
  const cookieStore = await cookies();
  cookieStore.set("tiktok_oauth_state", state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 600,
  });
  cookieStore.set("tiktok_code_verifier", codeVerifier, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 600,
  });

  const url = buildTikTokAuthorizeUrl(state, codeChallenge);
  return NextResponse.redirect(url);
}
