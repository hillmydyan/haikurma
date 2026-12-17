"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  FileSpreadsheet,
  Link2,
  RefreshCw,
  Trash2,
  Upload,
} from "lucide-react";
import { formatDateId } from "@/lib/format";

interface ConnectionItem {
  id: string;
  provider: string;
  openId: string | null;
  displayName: string | null;
  envMode: string;
  lastSyncedAt: string | null;
}

interface ConnectionsState {
  connections: ConnectionItem[];
  stats: { videoCount: number; orderCount: number };
  envConfigured: { tiktokDisplay: boolean; tiktokShop: boolean };
}

const SAMPLE_CSV = `Order ID,Product ID,Product Name,Shop Name,Content Type,Content ID,Quantity,Order Amount,Commission Rate,Estimated Commission,Actual Commission,Settlement Status,Order Created Time,Settled Time
ORD-20261201-01,PROD-101,Serum Vitamin C 30ml,GlowStore ID,video,Review Serum Pagi,2,150000,12,18000,18000,Settled,2026-12-01 10:15:00,2026-12-08 09:00:00
ORD-20261205-02,PROD-205,Blender Portable Mini USB,HomeTech Official,showcase,Showcase Etalase,1,189000,10,18900,0,Pending,2026-12-05 14:30:00,
ORD-20261207-03,PROD-101,Serum Vitamin C 30ml,GlowStore ID,video,Review Serum Pagi,1,75000,12,9000,0,Canceled,2026-12-07 19:20:00,`;

export function ConnectionsClient({
  initialError,
  initialSuccess,
}: {
  initialError?: string;
  initialSuccess?: string;
}) {
  const [state, setState] = useState<ConnectionsState | null>(null);
  const [statusMsg, setStatusMsg] = useState<string>(initialSuccess || "");
  const [errorMsg, setErrorMsg] = useState<string>(initialError || "");
  const [syncing, setSyncing] = useState<string>("");
  const [importing, setImporting] = useState<boolean>(false);
  const [csvFile, setCsvFile] = useState<File | null>(null);

  async function load() {
    const res = await fetch("/api/connections");
    if (res.ok) {
      const json = (await res.json()) as ConnectionsState;
      setState(json);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleSync(provider: string) {
    setSyncing(provider);
    setStatusMsg("");
    setErrorMsg("");
    try {
      const res = await fetch("/api/connections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider }),
      });
      const json = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) throw new Error(json.error || "Sinkronisasi gagal");
      setStatusMsg(json.message || "Sinkronisasi selesai");
      await load();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Sinkronisasi gagal");
    } finally {
      setSyncing("");
    }
  }

  async function handleDisconnect(provider: string, deleteData: boolean) {
    setStatusMsg("");
    setErrorMsg("");
    const res = await fetch(
      `/api/connections?provider=${encodeURIComponent(provider)}&deleteData=${deleteData}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      setStatusMsg("Koneksi diputuskan.");
      await load();
    }
  }

  async function handleUploadCsv(e: React.FormEvent) {
    e.preventDefault();
    if (!csvFile) return;
    setImporting(true);
    setStatusMsg("");
    setErrorMsg("");

    try {
      const form = new FormData();
      form.append("file", csvFile);
      const res = await fetch("/api/affiliate/import", {
        method: "POST",
        body: form,
      });
      const json = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) throw new Error(json.error || "Gagal import CSV");
      setStatusMsg(json.message || "Berhasil import CSV");
      setCsvFile(null);
      await load();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Gagal import CSV");
    } finally {
      setImporting(false);
    }
  }

  async function handleImportSample() {
    setImporting(true);
    setStatusMsg("");
    setErrorMsg("");
    try {
      const res = await fetch("/api/affiliate/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ csvText: SAMPLE_CSV }),
      });
      const json = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) throw new Error(json.error || "Gagal import contoh data");
      setStatusMsg(json.message || "Contoh data berhasil diimpor");
      await load();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Gagal import contoh data");
    } finally {
      setImporting(false);
    }
  }

  const displayConn = state?.connections.find((c) => c.provider === "tiktok_display");
  const shopConn = state?.connections.find((c) => c.provider === "tiktok_shop_creator");

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Settings &amp; Koneksi Akun
          </h1>
          <p className="text-sm text-slate-600">
            Hubungkan akun TikTok dan TikTok Shop Seller Center Anda untuk mulai
            tanya jawab di Chat AI, atau impor CSV laporan affiliate.
          </p>
        </div>
        <Link
          href="/chat"
          className="inline-flex items-center gap-1.5 self-start rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Kembali ke Chat AI</span>
        </Link>
      </div>

      {statusMsg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {errorMsg}
        </div>
      )}

      {/* OAuth Cards */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* TikTok Display API */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                developers.tiktok.com
              </span>
              <h2 className="mt-2 text-lg font-bold text-slate-900">
                Akun TikTok (Display API)
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Menarik daftar video, <code>view_count</code>, <code>like_count</code>,
                komentar, dan share akun kreator Anda.
              </p>
            </div>
            {displayConn && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Terhubung
              </span>
            )}
          </div>

          <div className="mt-4 rounded-xl bg-slate-50 p-3.5 text-xs text-slate-600">
            {displayConn ? (
              <div className="space-y-1">
                <div>
                  <strong>Akun:</strong> {displayConn.displayName || displayConn.openId}
                </div>
                <div>
                  <strong>Mode:</strong> {displayConn.envMode.toUpperCase()} ·{" "}
                  <strong>Total Video Tersimpan:</strong> {state?.stats.videoCount ?? 0}
                </div>
                <div>
                  <strong>Sync Terakhir:</strong>{" "}
                  {displayConn.lastSyncedAt
                    ? formatDateId(displayConn.lastSyncedAt)
                    : "Belum pernah"}
                </div>
              </div>
            ) : (
              <div>
                Status Env:{" "}
                {state?.envConfigured.tiktokDisplay ? (
                  <span className="font-semibold text-emerald-700">
                    Client Key Siap
                  </span>
                ) : (
                  <span className="font-semibold text-amber-700">
                    Isi TIKTOK_CLIENT_KEY &amp; TIKTOK_CLIENT_SECRET di .env
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            {displayConn ? (
              <>
                <button
                  type="button"
                  onClick={() => handleSync("tiktok_display")}
                  disabled={syncing === "tiktok_display"}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${
                      syncing === "tiktok_display" ? "animate-spin" : ""
                    }`}
                  />
                  <span>Sync Video Sekarang</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDisconnect("tiktok_display", false)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Putuskan Koneksi</span>
                </button>
              </>
            ) : (
              <a
                href="/api/oauth/tiktok/connect"
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <Link2 className="h-3.5 w-3.5" />
                <span>Connect TikTok Display API</span>
              </a>
            )}
          </div>
        </div>

        {/* TikTok Shop Partner Center */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                partner.tiktokshop.com
              </span>
              <h2 className="mt-2 text-lg font-bold text-slate-900">
                TikTok Shop / Seller Center
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Menarik order affiliate Video &amp; Showcase, estimasi komisi, dan
                status <em>settled</em> otomatis setelah app disetujui TikTok.
              </p>
            </div>
            {shopConn && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Terhubung
              </span>
            )}
          </div>

          <div className="mt-4 rounded-xl bg-slate-50 p-3.5 text-xs text-slate-600">
            {shopConn ? (
              <div className="space-y-1">
                <div>
                  <strong>Akun:</strong> {shopConn.displayName || shopConn.openId}
                </div>
                <div>
                  <strong>Mode:</strong> {shopConn.envMode.toUpperCase()} ·{" "}
                  <strong>Total Order Tersimpan:</strong> {state?.stats.orderCount ?? 0}
                </div>
              </div>
            ) : (
              <div>
                Status Env:{" "}
                {state?.envConfigured.tiktokShop ? (
                  <span className="font-semibold text-emerald-700">App Key Siap</span>
                ) : (
                  <span className="font-semibold text-amber-700">
                    Menunggu TIKTOK_SHOP_APP_KEY (pakai Import CSV di bawah dulu)
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            {shopConn ? (
              <>
                <button
                  type="button"
                  onClick={() => handleSync("tiktok_shop_creator")}
                  disabled={syncing === "tiktok_shop_creator"}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${
                      syncing === "tiktok_shop_creator" ? "animate-spin" : ""
                    }`}
                  />
                  <span>Sync Order Affiliate</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDisconnect("tiktok_shop_creator", false)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Putuskan</span>
                </button>
              </>
            ) : (
              <a
                href="/api/oauth/tiktok-shop/connect"
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <Link2 className="h-3.5 w-3.5" />
                <span>Connect TikTok Shop / Seller Center</span>
              </a>
            )}
          </div>
        </div>
      </div>

      {/* CSV Importer */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="h-5 w-5 text-emerald-600" />
              <h2 className="text-lg font-bold text-slate-900">
                Import Laporan CSV Affiliate (Mode Cepat / Fallback)
              </h2>
            </div>
            <p className="mt-1 text-sm text-slate-600">
              Ekspor laporan order affiliate dari TikTok Creator Center dalam format{" "}
              <code>.csv</code> lalu upload di sini. Upload ulang tidak akan menggandakan
              order.
            </p>
          </div>
          <button
            type="button"
            onClick={handleImportSample}
            disabled={importing}
            className="shrink-0 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            Muat 3 Contoh Data Uji
          </button>
        </div>

        <form onSubmit={handleUploadCsv} className="mt-5 flex flex-col gap-3 sm:flex-row">
          <input
            type="file"
            accept=".csv,text/csv"
            onChange={(e) => setCsvFile(e.target.files?.[0] ?? null)}
            className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-600 file:px-3 file:py-1 file:text-xs file:font-semibold file:text-white"
          />
          <button
            type="submit"
            disabled={!csvFile || importing}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            <Upload className="h-4 w-4" />
            <span>{importing ? "Mengimpor..." : "Upload & Import CSV"}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
