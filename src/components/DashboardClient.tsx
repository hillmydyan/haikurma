"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  Bot,
  Eye,
  ShoppingBag,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { formatDateId, formatNumber, formatRupiah } from "@/lib/format";

interface DashboardResponse {
  summary: {
    period: { start: string; end: string };
    totalGmv: number;
    totalOrders: number;
    pendingCommission: number;
    settledCommission: number;
    canceledCommission: number;
    breakdownByContent: {
      video: { orders: number; commission: number };
      showcase: { orders: number; commission: number };
    };
    videoCount: number;
    totalViews: number;
    totalLikes: number;
    engagementRate: number;
  };
  trends: Array<{
    date: string;
    gmv: number;
    commission: number;
    orders: number;
    views: number;
  }>;
  videos: Array<{
    videoId: string;
    title: string;
    shareUrl: string | null;
    createTime: string;
    viewCount: number;
    likeCount: number;
    commentCount: number;
    shareCount: number;
    orders: number;
    gmv: number;
    commission: number;
    rpm: number;
  }>;
  products: Array<{
    productId: string;
    productName: string;
    shopName: string | null;
    totalOrders: number;
    canceledOrders: number;
    refundRatePercent: number;
    gmv: number;
    netCommission: number;
    pendingCommission: number;
    settledCommission: number;
    channels: string[];
  }>;
  withdrawalStatus: {
    availableToWithdraw: number;
    totalSettled: number;
    totalWithdrawn: number;
  };
}

function computeStartDate(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - (days - 1));
  return d.toISOString().slice(0, 10);
}

const PRESET_OPTIONS = [
  { label: "Hari Ini", value: 1 },
  { label: "7 Hari", value: 7 },
  { label: "30 Hari", value: 30 },
  { label: "90 Hari", value: 90 },
] as const;

export function DashboardClient() {
  const [days, setDays] = useState<number | "custom">(30);
  const [customStart, setCustomStart] = useState<string>(() => computeStartDate(30));
  const [customEnd, setCustomEnd] = useState<string>(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>("");

  useEffect(() => {
    let active = true;
    async function load() {
      const startDate = days === "custom" ? customStart : computeStartDate(days);
      const endDate =
        days === "custom" ? customEnd : new Date().toISOString().slice(0, 10);

      if (!startDate || !endDate || startDate > endDate) {
        setError("Rentang tanggal tidak valid (tanggal awal harus <= tanggal akhir).");
        return;
      }

      setLoading(true);
      setError("");
      try {
        const res = await fetch(
          `/api/dashboard?startDate=${encodeURIComponent(startDate)}&endDate=${encodeURIComponent(endDate)}`
        );
        const json = (await res.json()) as DashboardResponse & { error?: string };
        if (!res.ok) throw new Error(json.error || "Gagal memuat data");
        if (active) setData(json);
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Gagal memuat dashboard");
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [days, customStart, customEnd]);

  const maxTrendCommission = Math.max(
    1,
    ...(data?.trends.map((t) => t.commission) ?? [1])
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Dashboard Kreator Affiliate
          </h1>
          <p className="text-sm text-slate-600">
            Fokus Fase 1: Video &amp; Showcase · Gabungan performa views dan komisi
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {PRESET_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setDays(opt.value)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                days === opt.value
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
              }`}
            >
              {opt.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setDays("custom")}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
              days === "custom"
                ? "bg-emerald-600 text-white shadow-xs"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
            }`}
          >
            Custom
          </button>
          {days === "custom" && (
            <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs">
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                aria-label="Tanggal mulai"
                className="text-slate-700 outline-none"
              />
              <span className="text-slate-400">–</span>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                aria-label="Tanggal akhir"
                className="text-slate-700 outline-none"
              />
            </div>
          )}
          <Link
            href="/chat"
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
          >
            <Bot className="h-3.5 w-3.5" />
            <span>Tanya AI</span>
          </Link>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : data ? (
        <>
          {/* Empty State Helper */}
          {data.summary.totalOrders === 0 && data.summary.videoCount === 0 && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-900">
              <p className="font-semibold">
                Belum ada data video atau order affiliate yang masuk.
              </p>
              <p className="mt-1 text-emerald-800">
                Hubungkan akun TikTok Display API atau upload laporan CSV dari TikTok
                Creator Center di halaman Connections agar dashboard dan Chat AI mulai
                bekerja.
              </p>
              <Link
                href="/connections"
                className="mt-3 inline-flex items-center gap-1 font-semibold text-emerald-700 underline"
              >
                <span>Buka Connections &amp; Import CSV</span>
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
          )}

          {/* KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Total Penjualan (GMV)</span>
                <ShoppingBag className="h-4 w-4 text-emerald-600" />
              </div>
              <div className="mt-2 text-2xl font-bold text-slate-900">
                {formatRupiah(data.summary.totalGmv)}
              </div>
              <p className="mt-1 text-xs text-slate-500">
                {formatNumber(data.summary.totalOrders)} order · Video{" "}
                {data.summary.breakdownByContent.video.orders} / Showcase{" "}
                {data.summary.breakdownByContent.showcase.orders}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Komisi Pending (Periode)</span>
                <TrendingUp className="h-4 w-4 text-amber-500" />
              </div>
              <div className="mt-2 text-2xl font-bold text-slate-900">
                {formatRupiah(data.summary.pendingCommission)}
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Batal/Refund: {formatRupiah(data.summary.canceledCommission)}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Estimasi Saldo Siap Tarik</span>
                <Wallet className="h-4 w-4 text-emerald-600" />
              </div>
              <div className="mt-2 text-2xl font-bold text-emerald-700">
                {formatRupiah(data.withdrawalStatus.availableToWithdraw)}
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Settled periode ini: {formatRupiah(data.summary.settledCommission)}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Total Views Video</span>
                <Eye className="h-4 w-4 text-sky-600" />
              </div>
              <div className="mt-2 text-2xl font-bold text-slate-900">
                {formatNumber(data.summary.totalViews)}
              </div>
              <p className="mt-1 text-xs text-slate-500">
                {data.summary.videoCount} video · Engagement {data.summary.engagementRate}%
              </p>
            </div>
          </div>

          {/* Trend Bars */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Tren Komisi Harian
                </h2>
                <p className="text-xs text-slate-500">
                  Perbandingan estimasi/aktual komisi harian (tidak termasuk order batal)
                </p>
              </div>
            </div>
            <div className="flex h-40 items-end gap-1.5 overflow-x-auto pb-2">
              {data.trends.map((t) => {
                const heightPct = Math.max(
                  4,
                  Math.round((t.commission / maxTrendCommission) * 100)
                );
                return (
                  <div
                    key={t.date}
                    className="group flex min-w-7 flex-1 flex-col items-center gap-1"
                    title={`${t.date}: Komisi ${formatRupiah(t.commission)} (${t.orders} order, ${formatNumber(t.views)} views)`}
                  >
                    <div className="flex h-32 w-full items-end">
                      <div
                        className="w-full rounded-t-md bg-emerald-500 transition group-hover:bg-emerald-600"
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span className="text-[10px] text-slate-400">
                      {t.date.slice(5)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Video x Sales Table */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="mb-1 text-base font-bold text-slate-900">
              Performa Video &amp; Efisiensi Komisi (RPM)
            </h2>
            <p className="mb-4 text-xs text-slate-500">
              Menggabungkan data Display API (views/likes) dengan penjualan affiliate
            </p>
            {data.videos.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">
                Belum ada data video pada periode ini.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="py-2.5 pr-4">Video</th>
                      <th className="px-3 py-2.5 text-right">Views</th>
                      <th className="px-3 py-2.5 text-right">Likes</th>
                      <th className="px-3 py-2.5 text-right">Order</th>
                      <th className="px-3 py-2.5 text-right">Komisi</th>
                      <th className="py-2.5 pl-3 text-right">RPM / 1K Views</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.videos.map((v) => (
                      <tr key={v.videoId} className="hover:bg-slate-50">
                        <td className="max-w-xs py-3 pr-4">
                          <div className="truncate font-medium text-slate-900">
                            {v.title}
                          </div>
                          <div className="text-xs text-slate-400">
                            {formatDateId(v.createTime)}
                          </div>
                        </td>
                        <td className="px-3 py-3 text-right font-medium">
                          {formatNumber(v.viewCount)}
                        </td>
                        <td className="px-3 py-3 text-right text-slate-600">
                          {formatNumber(v.likeCount)}
                        </td>
                        <td className="px-3 py-3 text-right font-medium">
                          {formatNumber(v.orders)}
                        </td>
                        <td className="px-3 py-3 text-right font-semibold text-emerald-700">
                          {formatRupiah(v.commission)}
                        </td>
                        <td className="py-3 pl-3 text-right text-slate-700">
                          {formatRupiah(v.rpm)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Product Performance Table */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="mb-1 text-base font-bold text-slate-900">
              Produk Terlaris (Video &amp; Showcase)
            </h2>
            <p className="mb-4 text-xs text-slate-500">
              Pantau komisi bersih serta tingkat pembatalan/retur per produk
            </p>
            {data.products.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">
                Belum ada data order produk pada periode ini.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="py-2.5 pr-4">Produk</th>
                      <th className="px-3 py-2.5">Kanal</th>
                      <th className="px-3 py-2.5 text-right">Order</th>
                      <th className="px-3 py-2.5 text-right">Retur</th>
                      <th className="px-3 py-2.5 text-right">GMV</th>
                      <th className="py-2.5 pl-3 text-right">Komisi Bersih</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.products.map((p) => (
                      <tr key={p.productId} className="hover:bg-slate-50">
                        <td className="max-w-xs py-3 pr-4">
                          <div className="truncate font-medium text-slate-900">
                            {p.productName}
                          </div>
                          {p.shopName && (
                            <div className="text-xs text-slate-400">{p.shopName}</div>
                          )}
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex flex-wrap gap-1">
                            {p.channels.map((ch) => (
                              <span
                                key={ch}
                                className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium capitalize text-slate-700"
                              >
                                {ch}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="px-3 py-3 text-right font-medium">
                          {formatNumber(p.totalOrders)}
                        </td>
                        <td className="px-3 py-3 text-right">
                          <span
                            className={`rounded-md px-2 py-0.5 text-xs font-medium ${
                              p.refundRatePercent >= 15
                                ? "bg-rose-50 text-rose-700"
                                : "bg-slate-100 text-slate-700"
                            }`}
                          >
                            {p.refundRatePercent}%
                          </span>
                        </td>
                        <td className="px-3 py-3 text-right text-slate-700">
                          {formatRupiah(p.gmv)}
                        </td>
                        <td className="py-3 pl-3 text-right font-semibold text-emerald-700">
                          {formatRupiah(p.netCommission)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      ) : null}
    </div>
  );
}
