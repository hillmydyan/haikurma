"use client";

import { useMemo, useState } from "react";
import {
  Bot,
  Check,
  CheckCircle2,
  ChevronRight,
  FileSpreadsheet,
  Link2,
  RefreshCw,
  Search,
  Sparkles,
  Store,
  Trash2,
  Upload,
  Video,
  X,
} from "lucide-react";
import { formatDateId } from "@/lib/format";

export interface ConnectionItem {
  id: string;
  provider: string;
  openId: string | null;
  displayName: string | null;
  envMode: string;
  lastSyncedAt: string | null;
}

export interface ConnectionsState {
  connections: ConnectionItem[];
  stats: { videoCount: number; orderCount: number };
  envConfigured: { tiktokDisplay: boolean; tiktokShop: boolean };
}

export interface AiSkillItem {
  id: string;
  title: string;
  flow: string;
  prompt: string;
}

export const KURMABOT_SKILLS: AiSkillItem[] = [
  {
    id: "audit-viral-zero-order",
    title: "Audit video views tinggi 0 order",
    flow: "Scan views → Cek konversi → Saran CTA & produk",
    prompt:
      "Cari video saya yang views-nya tinggi tapi belum menghasilkan order, lalu jelaskan kemungkinan penyebab dan saran CTA/produknya.",
  },
  {
    id: "product-margin-refund",
    title: "Deteksi produk cuan & retur tinggi",
    flow: "Analisis order → Hitung refund rate → Rekomendasi push",
    prompt:
      "Analisis performa produk saya: mana yang komisinya paling menguntungkan dan mana yang refund rate-nya terlalu tinggi?",
  },
  {
    id: "commission-ready-check",
    title: "Pantau komisi pending vs settled",
    flow: "Cek order settled → Kurangi penarikan → Saldo siap tarik",
    prompt:
      "Berapa total komisi pending, komisi settled, yang sudah ditarik, dan estimasi saldo siap tarik saya saat ini?",
  },
  {
    id: "weekly-content-plan",
    title: "Rekomendasi konten & re-angle",
    flow: "Gabung views & RPM → Pola terbaik → Ide konten baru",
    prompt:
      "Evaluasi performa video & showcase 30 hari terakhir lalu buatkan rekomendasi konten dan produk yang harus saya fokuskan minggu ini.",
  },
];

const SAMPLE_CSV = `Order ID,Product ID,Product Name,Shop Name,Content Type,Content ID,Quantity,Order Amount,Commission Rate,Estimated Commission,Actual Commission,Settlement Status,Order Created Time,Settled Time
ORD-20261201-01,PROD-101,Serum Vitamin C 30ml,GlowStore ID,video,Review Serum Pagi,2,150000,12,18000,18000,Settled,2026-12-01 10:15:00,2026-12-08 09:00:00
ORD-20261205-02,PROD-205,Blender Portable Mini USB,HomeTech Official,showcase,Showcase Etalase,1,189000,10,18900,0,Pending,2026-12-05 14:30:00,
ORD-20261207-03,PROD-101,Serum Vitamin C 30ml,GlowStore ID,video,Review Serum Pagi,1,75000,12,9000,0,Canceled,2026-12-07 19:20:00,`;

type TabFilter = "semua" | "aplikasi" | "skill" | "terpasang";

interface IntegrationsModalProps {
  open: boolean;
  onClose: () => void;
  connectionsState: ConnectionsState | null;
  installedSkillIds: string[];
  onToggleSkill: (skillId: string) => void;
  onRunSkill: (skill: AiSkillItem) => void;
  onRefreshConnections: () => Promise<void>;
  statusMsg: string;
  errorMsg: string;
  setStatusMsg: (msg: string) => void;
  setErrorMsg: (msg: string) => void;
}

export function IntegrationsModal({
  open,
  onClose,
  connectionsState,
  installedSkillIds,
  onToggleSkill,
  onRunSkill,
  onRefreshConnections,
  statusMsg,
  errorMsg,
  setStatusMsg,
  setErrorMsg,
}: IntegrationsModalProps) {
  const [tab, setTab] = useState<TabFilter>("semua");
  const [search, setSearch] = useState("");
  const [syncing, setSyncing] = useState("");
  const [importing, setImporting] = useState(false);
  const [showCsvPanel, setShowCsvPanel] = useState(false);
  const [csvFile, setCsvFile] = useState<File | null>(null);

  const displayConn = connectionsState?.connections.find(
    (c) => c.provider === "tiktok_display"
  );
  const shopConn = connectionsState?.connections.find(
    (c) => c.provider === "tiktok_shop_creator"
  );

  const connectedCount =
    (displayConn ? 1 : 0) +
    (shopConn ? 1 : 0) +
    ((connectionsState?.stats.orderCount ?? 0) > 0 && !shopConn ? 1 : 0);

  const q = search.trim().toLowerCase();

  const filteredSkills = useMemo(() => {
    return KURMABOT_SKILLS.filter((s) => {
      if (tab === "aplikasi") return false;
      if (tab === "terpasang" && !installedSkillIds.includes(s.id)) return false;
      if (!q) return true;
      return (
        s.title.toLowerCase().includes(q) || s.flow.toLowerCase().includes(q)
      );
    });
  }, [tab, q, installedSkillIds]);

  const showDisplayApp =
    (tab === "semua" || tab === "aplikasi" || (tab === "terpasang" && Boolean(displayConn))) &&
    (!q || "tiktok akun display api video views".includes(q));

  const showShopApp =
    (tab === "semua" || tab === "aplikasi" || (tab === "terpasang" && Boolean(shopConn))) &&
    (!q || "tiktok shop seller center affiliate management order komisi".includes(q));

  const hasCsvData = (connectionsState?.stats.orderCount ?? 0) > 0;
  const showCsvApp =
    (tab === "semua" || tab === "aplikasi" || (tab === "terpasang" && hasCsvData)) &&
    (!q || "csv import laporan affiliate creator center excel".includes(q));

  if (!open) return null;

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
      await onRefreshConnections();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Sinkronisasi gagal");
    } finally {
      setSyncing("");
    }
  }

  async function handleDisconnect(provider: string) {
    setStatusMsg("");
    setErrorMsg("");
    const res = await fetch(
      `/api/connections?provider=${encodeURIComponent(provider)}&deleteData=false`,
      { method: "DELETE" }
    );
    if (res.ok) {
      setStatusMsg("Koneksi diputuskan.");
      await onRefreshConnections();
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
      const res = await fetch("/api/affiliate/import", { method: "POST", body: form });
      const json = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) throw new Error(json.error || "Gagal import CSV");
      setStatusMsg(json.message || "Berhasil import CSV");
      setCsvFile(null);
      await onRefreshConnections();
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
      await onRefreshConnections();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Gagal import contoh data");
    } finally {
      setImporting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="flex items-center justify-between px-6 pt-5 pb-3">
          <h2 className="text-lg font-bold text-slate-900">Integrasi</h2>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setTab("terpasang")}
              className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-200"
            >
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <span>{connectedCount} tersambung</span>
              <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup modal integrasi"
              className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Search & Filter Tabs */}
        <div className="space-y-3 border-b border-slate-100 px-6 pb-4">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari aplikasi, skill, atau sumber data"
              className="w-full rounded-full border border-slate-200 bg-slate-50 py-2 pr-4 pl-10 text-sm text-slate-800 outline-none focus:border-emerald-500 focus:bg-white"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: "semua", label: "Semua" },
                { id: "aplikasi", label: "Aplikasi" },
                { id: "skill", label: "Skill" },
                { id: "terpasang", label: "Terpasang" },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`rounded-full px-3.5 py-1 text-xs font-semibold transition ${
                  tab === item.id
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {statusMsg && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
              {statusMsg}
            </div>
          )}
          {errorMsg && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
              {errorMsg}
            </div>
          )}

          {/* Skill andalan */}
          {filteredSkills.length > 0 && (
            <section>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-xs font-semibold text-slate-500">Skill andalan</h3>
                <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                  <Sparkles className="h-3 w-3 text-emerald-600" />
                  Klik Pasang untuk pintasan di Chat
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {filteredSkills.map((skill) => {
                  const installed = installedSkillIds.includes(skill.id);
                  return (
                    <div
                      key={skill.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 transition hover:border-slate-300 hover:bg-white"
                    >
                      <button
                        type="button"
                        onClick={() => onRunSkill(skill)}
                        className="flex min-w-0 flex-1 items-center gap-3 text-left"
                      >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white">
                          <Bot className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold text-slate-900">
                            {skill.title}
                          </div>
                          <div className="truncate text-[11px] text-slate-500">
                            {skill.flow}
                          </div>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleSkill(skill.id)}
                        className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                          installed
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        {installed ? (
                          <span className="inline-flex items-center gap-1">
                            <Check className="h-3 w-3" />
                            Terpasang
                          </span>
                        ) : (
                          "Pasang"
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Aplikasi */}
          {(showDisplayApp || showShopApp || showCsvApp) && (
            <section>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-xs font-semibold text-slate-500">Aplikasi</h3>
                <span className="text-[11px] text-slate-400">
                  {connectionsState?.stats.videoCount ?? 0} video ·{" "}
                  {connectionsState?.stats.orderCount ?? 0} order tersimpan
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {/* TikTok Display API */}
                {showDisplayApp && (
                  <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white">
                          <Video className="h-4 w-4" />
                        </span>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm font-semibold text-slate-900">
                              Akun TikTok
                            </span>
                            {displayConn && (
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                            )}
                          </div>
                          <p className="text-xs text-slate-500">
                            {displayConn
                              ? `${displayConn.displayName || displayConn.openId} · Sync ${
                                  displayConn.lastSyncedAt
                                    ? formatDateId(displayConn.lastSyncedAt)
                                    : "belum"
                                }`
                              : "Tarik video, views, likes & komentar via Display API"}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-2">
                      {displayConn ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleSync("tiktok_display")}
                            disabled={syncing === "tiktok_display"}
                            className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                          >
                            <RefreshCw
                              className={`h-3 w-3 ${
                                syncing === "tiktok_display" ? "animate-spin" : ""
                              }`}
                            />
                            <span>Sync</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDisconnect("tiktok_display")}
                            className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                          >
                            <Trash2 className="h-3 w-3" />
                            <span>Putuskan</span>
                          </button>
                        </>
                      ) : (
                        <a
                          href="/api/oauth/tiktok/connect"
                          className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100"
                        >
                          <Link2 className="h-3.5 w-3.5 text-emerald-600" />
                          <span>Sambungkan</span>
                        </a>
                      )}
                    </div>
                  </div>
                )}

                {/* TikTok Shop / Seller Center */}
                {showShopApp && (
                  <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
                          <Store className="h-4 w-4" />
                        </span>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm font-semibold text-slate-900">
                              TikTok Shop / Seller Center
                            </span>
                            {shopConn && (
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                            )}
                          </div>
                          <p className="text-xs text-slate-500">
                            {shopConn
                              ? `${shopConn.displayName || shopConn.openId} (${shopConn.envMode})`
                              : connectionsState?.envConfigured.tiktokShop
                                ? "Kredensial Partner Center siap dihubungkan"
                                : "Butuh TIKTOK_SHOP_APP_KEY dari partner.tiktokshop.com"}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-2">
                      {shopConn ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleSync("tiktok_shop_creator")}
                            disabled={syncing === "tiktok_shop_creator"}
                            className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                          >
                            <RefreshCw
                              className={`h-3 w-3 ${
                                syncing === "tiktok_shop_creator" ? "animate-spin" : ""
                              }`}
                            />
                            <span>Sync</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDisconnect("tiktok_shop_creator")}
                            className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                          >
                            <Trash2 className="h-3 w-3" />
                            <span>Putuskan</span>
                          </button>
                        </>
                      ) : (
                        <a
                          href="/api/oauth/tiktok-shop/connect"
                          className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100"
                        >
                          <Link2 className="h-3.5 w-3.5 text-emerald-600" />
                          <span>Sambungkan</span>
                        </a>
                      )}
                    </div>
                  </div>
                )}

                {/* CSV Affiliate Importer */}
                {showCsvApp && (
                  <div className="sm:col-span-2 rounded-2xl border border-slate-200 p-4">
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                      <div className="flex items-start gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                          <FileSpreadsheet className="h-4 w-4" />
                        </span>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm font-semibold text-slate-900">
                              Laporan CSV TikTok Creator Center
                            </span>
                            {hasCsvData && (
                              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                                {connectionsState?.stats.orderCount} order
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500">
                            Fallback instan untuk data penjualan &amp; komisi sebelum
                            approval Partner Center selesai
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={handleImportSample}
                          disabled={importing}
                          className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          Muat 3 Data Uji
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowCsvPanel((v) => !v)}
                          className="rounded-full bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                        >
                          {showCsvPanel ? "Tutup Upload" : "Upload CSV"}
                        </button>
                      </div>
                    </div>

                    {showCsvPanel && (
                      <form
                        onSubmit={handleUploadCsv}
                        className="mt-4 flex flex-col gap-2.5 border-t border-slate-100 pt-3 sm:flex-row"
                      >
                        <input
                          type="file"
                          accept=".csv,text/csv"
                          onChange={(e) => setCsvFile(e.target.files?.[0] ?? null)}
                          className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-600 file:px-3 file:py-1 file:text-xs file:font-semibold file:text-white"
                        />
                        <button
                          type="submit"
                          disabled={!csvFile || importing}
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                        >
                          <Upload className="h-3.5 w-3.5" />
                          <span>{importing ? "Mengimpor..." : "Import CSV"}</span>
                        </button>
                      </form>
                    )}
                  </div>
                )}
              </div>
            </section>
          )}

          {filteredSkills.length === 0 && !showDisplayApp && !showShopApp && !showCsvApp && (
            <div className="py-10 text-center text-sm text-slate-400">
              Tidak ada integrasi atau skill yang cocok.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
