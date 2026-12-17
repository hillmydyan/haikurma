import { prisma } from "@/lib/prisma";

export function resolveDateRange(startStr?: string, endStr?: string, defaultDays = 30) {
  const end = endStr ? new Date(endStr) : new Date();
  if (Number.isNaN(end.getTime())) {
    throw new Error("Format tanggal akhir tidak valid");
  }
  end.setHours(23, 59, 59, 999);

  const start = startStr ? new Date(startStr) : new Date(end);
  if (Number.isNaN(start.getTime())) {
    throw new Error("Format tanggal awal tidak valid");
  }
  if (!startStr) {
    start.setDate(start.getDate() - (defaultDays - 1));
  }
  start.setHours(0, 0, 0, 0);

  return { start, end };
}

export async function getSalesSummary(
  userId: string,
  startStr?: string,
  endStr?: string
) {
  const { start, end } = resolveDateRange(startStr, endStr, 30);

  const [orders, videos] = await Promise.all([
    prisma.affiliateOrder.findMany({
      where: {
        userId,
        orderCreatedAt: { gte: start, lte: end },
      },
    }),
    prisma.video.findMany({
      where: {
        userId,
        createTime: { gte: start, lte: end },
      },
    }),
  ]);

  let totalGmv = 0;
  let totalOrders = 0;
  let pendingCommission = 0;
  let settledCommission = 0;
  let canceledCommission = 0;
  let videoOrders = 0;
  let showcaseOrders = 0;
  let videoCommission = 0;
  let showcaseCommission = 0;

  for (const o of orders) {
    totalOrders += 1;
    if (o.commissionStatus === "canceled") {
      canceledCommission += o.estimatedCommission;
      continue;
    }

    totalGmv += o.orderAmount;
    const commValue =
      o.commissionStatus === "settled"
        ? o.actualCommission || o.estimatedCommission
        : o.estimatedCommission;

    if (o.commissionStatus === "settled") {
      settledCommission += commValue;
    } else {
      pendingCommission += commValue;
    }

    if (o.contentType === "showcase") {
      showcaseOrders += 1;
      showcaseCommission += commValue;
    } else {
      videoOrders += 1;
      videoCommission += commValue;
    }
  }

  let totalViews = 0;
  let totalLikes = 0;
  let totalComments = 0;
  let totalShares = 0;
  for (const v of videos) {
    totalViews += v.viewCount;
    totalLikes += v.likeCount;
    totalComments += v.commentCount;
    totalShares += v.shareCount;
  }

  const engagementRate =
    totalViews > 0
      ? Number((((totalLikes + totalComments + totalShares) / totalViews) * 100).toFixed(2))
      : 0;

  return {
    period: {
      start: start.toISOString().slice(0, 10),
      end: end.toISOString().slice(0, 10),
    },
    totalGmv,
    totalOrders,
    pendingCommission,
    settledCommission,
    canceledCommission,
    breakdownByContent: {
      video: { orders: videoOrders, commission: videoCommission },
      showcase: { orders: showcaseOrders, commission: showcaseCommission },
    },
    videoCount: videos.length,
    totalViews,
    totalLikes,
    engagementRate,
  };
}

export async function getVideoPerformanceList(params: {
  userId: string;
  startStr?: string;
  endStr?: string;
  sortBy?: "views" | "commission" | "orders" | "rpm";
  limit?: number;
}) {
  const { start, end } = resolveDateRange(params.startStr, params.endStr, 30);

  const [videos, orders] = await Promise.all([
    prisma.video.findMany({
      where: {
        userId: params.userId,
        createTime: { gte: start, lte: end },
      },
      orderBy: { createTime: "desc" },
    }),
    prisma.affiliateOrder.findMany({
      where: {
        userId: params.userId,
        orderCreatedAt: { gte: start, lte: end },
        commissionStatus: { not: "canceled" },
      },
    }),
  ]);

  const statsByVideoId = new Map<
    string,
    { orders: number; gmv: number; commission: number }
  >();
  const statsByTitle = new Map<
    string,
    { orders: number; gmv: number; commission: number }
  >();

  for (const o of orders) {
    const comm =
      o.commissionStatus === "settled"
        ? o.actualCommission || o.estimatedCommission
        : o.estimatedCommission;

    if (o.videoId) {
      const prev = statsByVideoId.get(o.videoId) ?? { orders: 0, gmv: 0, commission: 0 };
      statsByVideoId.set(o.videoId, {
        orders: prev.orders + 1,
        gmv: prev.gmv + o.orderAmount,
        commission: prev.commission + comm,
      });
    } else if (o.contentRef) {
      const key = o.contentRef.toLowerCase().trim();
      const prev = statsByTitle.get(key) ?? { orders: 0, gmv: 0, commission: 0 };
      statsByTitle.set(key, {
        orders: prev.orders + 1,
        gmv: prev.gmv + o.orderAmount,
        commission: prev.commission + comm,
      });
    }
  }

  const enriched = videos.map((v) => {
    const byId = statsByVideoId.get(v.videoId);
    const byTitle = statsByTitle.get(v.title.toLowerCase().trim());
    const agg = byId ?? byTitle ?? { orders: 0, gmv: 0, commission: 0 };
    const rpm =
      v.viewCount > 0 ? Number(((agg.commission / v.viewCount) * 1000).toFixed(0)) : 0;

    return {
      videoId: v.videoId,
      title: v.title,
      shareUrl: v.shareUrl,
      coverImageUrl: v.coverImageUrl,
      createTime: v.createTime.toISOString(),
      viewCount: v.viewCount,
      likeCount: v.likeCount,
      commentCount: v.commentCount,
      shareCount: v.shareCount,
      orders: agg.orders,
      gmv: agg.gmv,
      commission: agg.commission,
      rpm,
    };
  });

  const sortBy = params.sortBy || "commission";
  enriched.sort((a, b) => {
    if (sortBy === "views") return b.viewCount - a.viewCount;
    if (sortBy === "orders") return b.orders - a.orders;
    if (sortBy === "rpm") return b.rpm - a.rpm;
    return b.commission - a.commission;
  });

  return enriched.slice(0, params.limit ?? 50);
}

export async function getUnderperformingViralVideos(params: {
  userId: string;
  minViews?: number;
  maxOrders?: number;
}) {
  const start = new Date();
  start.setDate(start.getDate() - 365);
  const all = await getVideoPerformanceList({
    userId: params.userId,
    startStr: start.toISOString().slice(0, 10),
    limit: 100,
    sortBy: "views",
  });
  const minViews = params.minViews ?? 1000;
  const maxOrders = params.maxOrders ?? 0;

  return all.filter((v) => v.viewCount >= minViews && v.orders <= maxOrders).slice(0, 15);
}

export async function getProductPerformance(params: {
  userId: string;
  startStr?: string;
  endStr?: string;
  limit?: number;
}) {
  const { start, end } = resolveDateRange(params.startStr, params.endStr, 30);

  const orders = await prisma.affiliateOrder.findMany({
    where: {
      userId: params.userId,
      orderCreatedAt: { gte: start, lte: end },
    },
  });

  const map = new Map<
    string,
    {
      productId: string;
      productName: string;
      shopName: string | null;
      totalOrders: number;
      canceledOrders: number;
      gmv: number;
      netCommission: number;
      pendingCommission: number;
      settledCommission: number;
      contentTypes: Set<string>;
    }
  >();

  for (const o of orders) {
    const existing = map.get(o.productId) ?? {
      productId: o.productId,
      productName: o.productName,
      shopName: o.shopName,
      totalOrders: 0,
      canceledOrders: 0,
      gmv: 0,
      netCommission: 0,
      pendingCommission: 0,
      settledCommission: 0,
      contentTypes: new Set<string>(),
    };

    existing.totalOrders += 1;
    existing.contentTypes.add(o.contentType);

    if (o.commissionStatus === "canceled") {
      existing.canceledOrders += 1;
    } else {
      const comm =
        o.commissionStatus === "settled"
          ? o.actualCommission || o.estimatedCommission
          : o.estimatedCommission;
      existing.gmv += o.orderAmount;
      existing.netCommission += comm;
      if (o.commissionStatus === "settled") {
        existing.settledCommission += comm;
      } else {
        existing.pendingCommission += comm;
      }
    }

    map.set(o.productId, existing);
  }

  const list = Array.from(map.values()).map((item) => ({
    productId: item.productId,
    productName: item.productName,
    shopName: item.shopName,
    totalOrders: item.totalOrders,
    canceledOrders: item.canceledOrders,
    refundRatePercent:
      item.totalOrders > 0
        ? Number(((item.canceledOrders / item.totalOrders) * 100).toFixed(1))
        : 0,
    gmv: item.gmv,
    netCommission: item.netCommission,
    pendingCommission: item.pendingCommission,
    settledCommission: item.settledCommission,
    channels: Array.from(item.contentTypes),
  }));

  list.sort((a, b) => b.netCommission - a.netCommission);
  return list.slice(0, params.limit ?? 30);
}

export async function getCommissionAndWithdrawalStatus(userId: string) {
  const [orders, withdrawals] = await Promise.all([
    prisma.affiliateOrder.findMany({
      where: { userId },
      orderBy: { orderCreatedAt: "desc" },
    }),
    prisma.withdrawal.findMany({
      where: { userId },
      orderBy: { withdrawnAt: "desc" },
    }),
  ]);

  let totalPending = 0;
  let totalSettled = 0;
  let totalCanceled = 0;

  for (const o of orders) {
    if (o.commissionStatus === "canceled") {
      totalCanceled += o.estimatedCommission;
    } else if (o.commissionStatus === "settled") {
      totalSettled += o.actualCommission || o.estimatedCommission;
    } else {
      totalPending += o.estimatedCommission;
    }
  }

  const totalWithdrawn = withdrawals.reduce((sum, w) => sum + w.amount, 0);
  const availableToWithdraw = Math.max(0, totalSettled - totalWithdrawn);

  return {
    totalPending,
    totalSettled,
    totalCanceled,
    totalWithdrawn,
    availableToWithdraw,
    recentWithdrawals: withdrawals.slice(0, 15).map((w) => ({
      id: w.id,
      amount: w.amount,
      withdrawnAt: w.withdrawnAt.toISOString(),
      destination: w.destination,
      referenceCode: w.referenceCode,
      notes: w.notes,
    })),
  };
}

export async function getDailyTrends(
  userId: string,
  startStr?: string,
  endStr?: string
) {
  const { start, end } = resolveDateRange(startStr, endStr, 14);

  const [orders, videos] = await Promise.all([
    prisma.affiliateOrder.findMany({
      where: {
        userId,
        orderCreatedAt: { gte: start, lte: end },
        commissionStatus: { not: "canceled" },
      },
    }),
    prisma.video.findMany({
      where: {
        userId,
        createTime: { gte: start, lte: end },
      },
    }),
  ]);

  const bucket = new Map<
    string,
    { date: string; gmv: number; commission: number; orders: number; views: number }
  >();

  const cursor = new Date(start);
  while (cursor <= end) {
    const key = cursor.toISOString().slice(0, 10);
    bucket.set(key, { date: key, gmv: 0, commission: 0, orders: 0, views: 0 });
    cursor.setDate(cursor.getDate() + 1);
  }

  for (const o of orders) {
    const key = o.orderCreatedAt.toISOString().slice(0, 10);
    const row = bucket.get(key);
    if (row) {
      row.orders += 1;
      row.gmv += o.orderAmount;
      row.commission +=
        o.commissionStatus === "settled"
          ? o.actualCommission || o.estimatedCommission
          : o.estimatedCommission;
    }
  }

  for (const v of videos) {
    const key = v.createTime.toISOString().slice(0, 10);
    const row = bucket.get(key);
    if (row) {
      row.views += v.viewCount;
    }
  }

  return Array.from(bucket.values());
}
