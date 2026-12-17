import Link from "next/link";
import { PublicFooter } from "@/components/PublicFooter";

export const metadata = {
  title: "Terms of Service — Kurmabot",
  description: "Syarat dan Ketentuan layanan Kurmabot.",
};

export default function TermsOfServicePage() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-4">
          <Link href="/" className="text-lg font-bold text-slate-900">
            Kurmabot
          </Link>
          <Link href="/" className="text-sm font-medium text-emerald-700 hover:underline">
            ← Kembali ke Beranda
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-12">
        <article className="space-y-6 rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">Terms of Service</h1>
            <p className="mt-1 text-sm text-slate-500">
              Terakhir diperbarui: 14 Desember 2026 · Berlaku untuk Kurmabot (
              <code>hai.kurmagroup.com</code>)
            </p>
          </div>

          <section className="space-y-2 text-sm leading-relaxed text-slate-700">
            <h2 className="text-lg font-semibold text-slate-900">1. Ruang Lingkup Layanan</h2>
            <p>
              Dengan mengakses atau menggunakan <strong>Kurmabot</strong> (dikelola oleh{" "}
              <strong>Kurma Group</strong>), Anda menyetujui Syarat dan Ketentuan ini.
              Kurmabot adalah platform analitik kreator untuk memantau statistik video,
              performa penjualan affiliate, pelacakan status komisi, dan konsultasi
              berbasis AI.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-slate-700">
            <h2 className="text-lg font-semibold text-slate-900">
              2. Integrasi API Resmi &amp; Kepatuhan Platform
            </h2>
            <p>
              Kurmabot mengakses data TikTok Anda semata-mata melalui antarmuka OAuth resmi
              yang Anda setujui atau laporan CSV yang Anda unggah sendiri. Pengguna wajib
              mematuhi seluruh Syarat Layanan TikTok dan TikTok Shop yang berlaku. Kurmabot
              tidak melakukan scraping tidak sah, tidak menyimpan kata sandi akun TikTok
              Anda, dan tidak memiliki akses untuk mengeksekusi penarikan dana keuangan dari
              akun TikTok Anda.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-slate-700">
            <h2 className="text-lg font-semibold text-slate-900">
              3. Sifat Rekomendasi AI &amp; Akurasi Finansial
            </h2>
            <p>
              Rekomendasi yang dihasilkan oleh fitur Decision AI Chat bersifat pendukung
              keputusan analitik berdasarkan data historis yang tersedia di database.
              Angka final settlement komisi dan pencairan dana tetap mengacu pada sistem
              resmi TikTok Creator Center / TikTok Shop.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-slate-700">
            <h2 className="text-lg font-semibold text-slate-900">
              4. Keamanan Akun &amp; Penghentian Layanan
            </h2>
            <p>
              Anda bertanggung jawab menjaga kerahasiaan kredensial login Kurmabot Anda.
              Kami berhak menangguhkan akses apabila ditemukan penyalahgunaan sistem,
              pelanggaran hukum, atau pelanggaran kebijakan API mitra platform.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-slate-700">
            <h2 className="text-lg font-semibold text-slate-900">5. Kontak</h2>
            <p>
              Untuk pertanyaan terkait layanan atau kepatuhan hukum, silakan hubungi{" "}
              <a
                href="mailto:support@kurmagroup.com"
                className="font-medium text-emerald-700 underline"
              >
                support@kurmagroup.com
              </a>
              .
            </p>
          </section>
        </article>
      </main>

      <PublicFooter />
    </div>
  );
}
