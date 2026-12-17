import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Bot,
  CheckCircle2,
  ShieldCheck,
  Video,
  Wallet,
} from "lucide-react";
import { PublicFooter } from "@/components/PublicFooter";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      {/* Top Navbar */}
      <header className="border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-base font-bold text-white shadow-sm">
              K
            </span>
            <div>
              <span className="text-lg font-bold tracking-tight text-slate-900">
                Kurmabot
              </span>
              <span className="ml-2 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                Creator AI
              </span>
            </div>
          </Link>

          <nav className="flex items-center gap-4 text-sm">
            <Link
              href="/privacy-policy"
              className="hidden text-slate-600 hover:text-slate-900 sm:inline"
            >
              Privacy Policy
            </Link>
            <Link
              href="/terms-of-service"
              className="hidden text-slate-600 hover:text-slate-900 sm:inline"
            >
              Terms of Service
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 font-semibold text-white shadow-sm transition hover:bg-emerald-700"
            >
              <span>Masuk ke Aplikasi</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-6 py-16 sm:py-24">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <div>
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Platform Analitik Kreator Resmi oleh Kurma Group</span>
              </div>
              <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl sm:leading-tight">
                Pantau Penjualan Affiliate, Komisi &amp; Views Video dengan{" "}
                <span className="text-emerald-600">Asisten AI</span>
              </h1>
              <p className="mt-5 text-base leading-relaxed text-slate-600 sm:text-lg">
                Kurmabot membantu kreator affiliate menggabungkan metrik performa video
                organik, order video &amp; showcase, status komisi{" "}
                <em>pending vs settled</em>, serta analisis Chat AI berbasis data riil
                untuk menentukan konten dan produk yang paling menguntungkan.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
                >
                  <span>Mulai Gunakan Kurmabot</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/chat"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
                >
                  <span>Buka Chat AI</span>
                </Link>
              </div>

              <div className="mt-8 grid grid-cols-2 gap-3 text-xs text-slate-600 sm:grid-cols-3">
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <span>OAuth API Resmi</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <span>Enkripsi Token AES-256</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <span>AI Anti-Halusinasi</span>
                </div>
              </div>
            </div>

            {/* Preview Card */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2">
                  <Bot className="h-5 w-5 text-emerald-600" />
                  <span className="text-sm font-bold text-slate-900">
                    Contoh Analisis Kurmabot AI
                  </span>
                </div>
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                  Data-Grounded
                </span>
              </div>

              <div className="space-y-4 text-sm">
                <div className="ml-8 rounded-2xl rounded-tr-sm bg-emerald-600 px-4 py-3 text-white">
                  &ldquo;Video mana yang views-nya ramai minggu ini tapi belum menghasilkan
                  order, dan berapa komisi siap tarik?&rdquo;
                </div>
                <div className="mr-4 rounded-2xl rounded-tl-sm border border-slate-200 bg-slate-50 px-4 py-3 text-slate-700">
                  <p className="font-semibold text-slate-900">
                    Ringkasan Data Akun Anda (7 Hari Terakhir):
                  </p>
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-xs leading-relaxed">
                    <li>
                      <strong>Saldo Settled Siap Tarik:</strong> Rp 2.450.000 (Pending:
                      Rp 890.000)
                    </li>
                    <li>
                      <strong>Video Views Tinggi / 0 Order:</strong> &ldquo;Review
                      Blender Portable&rdquo; (24.500 views) — disarankan perjelas CTA
                      keranjang kuning di 5 detik pertama.
                    </li>
                    <li>
                      <strong>Produk Terbaik:</strong> Serum Wajah 30ml (RPM Rp
                      18.400 / 1.000 views, retur 0%).
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Feature Grid */}
        <section className="border-t border-slate-200 bg-white py-16">
          <div className="mx-auto max-w-6xl px-6">
            <div className="mb-10 max-w-2xl">
              <h2 className="text-2xl font-bold text-slate-900">
                Fitur Utama untuk Kreator Affiliate
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Dirancang khusus untuk memantau performa konten Video &amp; Showcase
                hingga komisi cair ke rekening.
              </p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 p-5">
                <Video className="mb-3 h-6 w-6 text-emerald-600" />
                <h3 className="font-semibold text-slate-900">Views &amp; Engagement</h3>
                <p className="mt-1.5 text-sm text-slate-600">
                  Sinkronisasi daftar video, views, likes, komentar, dan share langsung
                  melalui OAuth resmi TikTok Display API.
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 p-5">
                <BarChart3 className="mb-3 h-6 w-6 text-emerald-600" />
                <h3 className="font-semibold text-slate-900">Penjualan Video &amp; Showcase</h3>
                <p className="mt-1.5 text-sm text-slate-600">
                  Gabungkan data order affiliate dengan metrik video untuk mengetahui
                  komisi per 1.000 views (RPM) dan rasio retur produk.
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 p-5">
                <Wallet className="mb-3 h-6 w-6 text-emerald-600" />
                <h3 className="font-semibold text-slate-900">Komisi &amp; Penarikan</h3>
                <p className="mt-1.5 text-sm text-slate-600">
                  Pantau komisi pending vs settled serta catat riwayat pencairan dana
                  untuk melihat sisa saldo siap tarik secara akurat.
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 p-5">
                <Bot className="mb-3 h-6 w-6 text-emerald-600" />
                <h3 className="font-semibold text-slate-900">Decision AI Chat</h3>
                <p className="mt-1.5 text-sm text-slate-600">
                  Tanya jawab langsung dengan asisten AI yang membaca angka riil di
                  database untuk rekomendasi konten &amp; produk.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
