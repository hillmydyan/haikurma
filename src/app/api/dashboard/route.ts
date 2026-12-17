import { NextResponse } from "next/server";
import {
  getCommissionAndWithdrawalStatus,
  getDailyTrends,
  getProductPerformance,
  getSalesSummary,
  getVideoPerformanceList,
} from "@/lib/analytics";
import { getCurrentUser } from "@/lib/auth";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const startDate = searchParams.get("startDate") || undefined;
    const endDate = searchParams.get("endDate") || undefined;

    const [summary, trends, videos, products, withdrawalStatus] = await Promise.all([
      getSalesSummary(user.id, startDate, endDate),
      getDailyTrends(user.id, startDate, endDate),
      getVideoPerformanceList({
        userId: user.id,
        startStr: startDate,
        endStr: endDate,
        sortBy: "commission",
        limit: 20,
      }),
      getProductPerformance({
        userId: user.id,
        startStr: startDate,
        endStr: endDate,
        limit: 20,
      }),
      getCommissionAndWithdrawalStatus(user.id),
    ]);

    return NextResponse.json({
      summary,
      trends,
      videos,
      products,
      withdrawalStatus,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal memuat dashboard";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
