"use client";

import { useEffect, useState } from "react";
import { PlusCircle, Trash2, Wallet } from "lucide-react";
import { formatDateId, formatRupiah } from "@/lib/format";

interface WithdrawalStatus {
  totalPending: number;
  totalSettled: number;
  totalCanceled: number;
  totalWithdrawn: number;
  availableToWithdraw: number;
  recentWithdrawals: Array<{
    id: string;
    amount: number;
    withdrawnAt: string;
    destination: string;
    referenceCode: string | null;
    notes: string | null;
  }>;
}

export function WithdrawalsClient() {
  const [data, setData] = useState<WithdrawalStatus | null>(null);
  const [amount, setAmount] = useState("");
  const [withdrawnAt, setWithdrawnAt] = useState(
    () => new Date().toISOString().slice(0, 10)
  );
  const [destination, setDestination] = useState("");
  const [referenceCode, setReferenceCode] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    const res = await fetch("/api/withdrawals");
    if (res.ok) {
      setData((await res.json()) as WithdrawalStatus);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");

    try {
      const res = await fetch("/api/withdrawals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: Number(amount),
          withdrawnAt,
          destination,
          referenceCode,
          notes,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error || "Gagal menyimpan penarikan");

      setAmount("");
      setDestination("");
      setReferenceCode("");
      setNotes("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/withdrawals?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      await load();
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Komisi &amp; Catatan Penarikan
        </h1>
        <p className="text-sm text-slate-600">
          Pantau komisi pending vs settled dan catat penarikan dana dari TikTok ke
          rekening/e-wallet Anda.
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Komisi Pending</p>
          <p className="mt-2 text-2xl font-bold text-amber-600">
            {formatRupiah(data?.totalPending ?? 0)}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Menunggu masa pengiriman/retur selesai
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Total Komisi Settled</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {formatRupiah(data?.totalSettled ?? 0)}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Batal/Refund: {formatRupiah(data?.totalCanceled ?? 0)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Total Sudah Ditarik</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {formatRupiah(data?.totalWithdrawn ?? 0)}
          </p>
          <p className="mt-1 text-xs text-slate-400">Sesuai Withdrawal Ledger</p>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-emerald-800">
              Estimasi Siap Tarik
            </p>
            <Wallet className="h-4 w-4 text-emerald-700" />
          </div>
          <p className="mt-2 text-2xl font-bold text-emerald-700">
            {formatRupiah(data?.availableToWithdraw ?? 0)}
          </p>
          <p className="mt-1 text-xs text-emerald-700">
            Settled dikurangi total penarikan
          </p>
        </div>
      </div>

      {/* Add Withdrawal Form */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-slate-900">
          <PlusCircle className="h-5 w-5 text-emerald-600" />
          <span>Catat Penarikan Komisi Baru</span>
        </h2>

        {error && (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Nominal (Rp)
            </label>
            <input
              type="number"
              required
              min={1}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="500000"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Tanggal Penarikan
            </label>
            <input
              type="date"
              required
              value={withdrawnAt}
              onChange={(e) => setWithdrawnAt(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Rekening / E-Wallet Tujuan
            </label>
            <input
              type="text"
              required
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              placeholder="BCA - 1234xxx / DANA"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Catatan / No. Ref (Opsional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Pencairan minggu ke-2"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-4">
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              {saving ? "Menyimpan..." : "Simpan Catatan Penarikan"}
            </button>
          </div>
        </form>
      </div>

      {/* History Table */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="mb-4 text-base font-bold text-slate-900">
          Riwayat Penarikan Tercatat
        </h2>
        {!data || data.recentWithdrawals.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">
            Belum ada catatan penarikan.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="py-2.5 pr-4">Tanggal</th>
                  <th className="px-3 py-2.5">Tujuan</th>
                  <th className="px-3 py-2.5">Catatan</th>
                  <th className="px-3 py-2.5 text-right">Nominal</th>
                  <th className="py-2.5 pl-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.recentWithdrawals.map((w) => (
                  <tr key={w.id}>
                    <td className="py-3 pr-4 text-slate-700">
                      {formatDateId(w.withdrawnAt)}
                    </td>
                    <td className="px-3 py-3 font-medium text-slate-900">
                      {w.destination}
                    </td>
                    <td className="px-3 py-3 text-slate-500">{w.notes || "-"}</td>
                    <td className="px-3 py-3 text-right font-semibold text-emerald-700">
                      {formatRupiah(w.amount)}
                    </td>
                    <td className="py-3 pl-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleDelete(w.id)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        title="Hapus catatan"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
