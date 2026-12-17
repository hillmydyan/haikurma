import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { syncTikTokVideosForUser } from "@/lib/tiktok-display";
import { syncTikTokShopAffiliateOrders } from "@/lib/tiktok-shop";

/**
 * Background auto-sync endpoint for scheduled cron jobs (VPS cron / Vercel Cron).
 * Protects access using CRON_SECRET via `Authorization: Bearer <CRON_SECRET>` or `x-cron-secret`.
 */
export async function POST(req: Request) {
  return handleCronSync(req);
}

export async function GET(req: Request) {
  return handleCronSync(req);
}

async function handleCronSync(req: Request) {
  const cronSecret = process.env.CRON_SECRET?.trim();
  if (!cronSecret) {
    return NextResponse.json(
      { error: "CRON_SECRET belum dikonfigurasi di environment." },
      { status: 503 }
    );
  }

  const authHeader = req.headers.get("authorization") || "";
  const bearerToken = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";
  const headerSecret = req.headers.get("x-cron-secret")?.trim() || "";

  if (bearerToken !== cronSecret && headerSecret !== cronSecret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const connections = await prisma.tiktokConnection.findMany({
    select: { userId: true, provider: true },
  });

  const results: Array<{
    userId: string;
    provider: string;
    ok: boolean;
    syncedCount?: number;
    error?: string;
  }> = [];

  for (const conn of connections) {
    try {
      if (conn.provider === "tiktok_display") {
        const res = await syncTikTokVideosForUser(conn.userId);
        results.push({
          userId: conn.userId,
          provider: conn.provider,
          ok: true,
          syncedCount: res.syncedCount,
        });
      } else if (conn.provider === "tiktok_shop_creator") {
        const res = await syncTikTokShopAffiliateOrders(conn.userId);
        results.push({
          userId: conn.userId,
          provider: conn.provider,
          ok: true,
          syncedCount: res.syncedCount,
        });
      }
    } catch (err) {
      results.push({
        userId: conn.userId,
        provider: conn.provider,
        ok: false,
        error: err instanceof Error ? err.message : "Sync gagal",
      });
    }
  }

  const successCount = results.filter((r) => r.ok).length;
  return NextResponse.json({
    ok: true,
    totalConnections: connections.length,
    successCount,
    failedCount: results.length - successCount,
    results,
  });
}
