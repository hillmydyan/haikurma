import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getTikTokDisplayConfig, syncTikTokVideosForUser } from "@/lib/tiktok-display";
import { getTikTokShopConfig, syncTikTokShopAffiliateOrders } from "@/lib/tiktok-shop";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [connections, videoCount, orderCount] = await Promise.all([
    prisma.tiktokConnection.findMany({
      where: { userId: user.id },
      select: {
        id: true,
        provider: true,
        openId: true,
        displayName: true,
        avatarUrl: true,
        scope: true,
        envMode: true,
        lastSyncedAt: true,
        expiresAt: true,
        updatedAt: true,
      },
    }),
    prisma.video.count({ where: { userId: user.id } }),
    prisma.affiliateOrder.count({ where: { userId: user.id } }),
  ]);

  return NextResponse.json({
    connections,
    stats: { videoCount, orderCount },
    envConfigured: {
      tiktokDisplay: Boolean(getTikTokDisplayConfig()),
      tiktokShop: Boolean(getTikTokShopConfig()),
    },
  });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as { provider?: string };
    if (body.provider === "tiktok_display") {
      const result = await syncTikTokVideosForUser(user.id);
      return NextResponse.json({
        ok: true,
        message: `Berhasil menyinkronkan ${result.syncedCount} video dari TikTok Display API.`,
        ...result,
      });
    }

    if (body.provider === "tiktok_shop_creator") {
      const result = await syncTikTokShopAffiliateOrders(user.id);
      return NextResponse.json({
        ok: true,
        message: `Berhasil menyinkronkan ${result.syncedCount} order affiliate dari TikTok Shop API.`,
        ...result,
      });
    }

    return NextResponse.json({ error: "Provider tidak dikenal" }, { status: 400 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Sinkronisasi gagal";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const provider = searchParams.get("provider");
  const deleteData = searchParams.get("deleteData") === "true";

  if (!provider) {
    return NextResponse.json({ error: "Parameter provider wajib diisi" }, { status: 400 });
  }

  await prisma.tiktokConnection.deleteMany({
    where: { userId: user.id, provider },
  });

  if (deleteData) {
    if (provider === "tiktok_display") {
      await prisma.video.deleteMany({ where: { userId: user.id } });
    } else if (provider === "tiktok_shop_creator") {
      await prisma.affiliateOrder.deleteMany({ where: { userId: user.id } });
    }
  }

  return NextResponse.json({ ok: true });
}
