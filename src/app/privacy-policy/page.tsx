import Link from "next/link";
import { PublicFooter } from "@/components/PublicFooter";

export const metadata = {
  title: "Privacy Policy — Kurmabot",
  description: "Kebijakan Privasi penggunaan aplikasi Kurmabot dan integrasi API TikTok.",
};

export default function PrivacyPolicyPage() {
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
            <h1 className="text-3xl font-bold text-slate-900">Privacy Policy</h1>
            <p className="mt-1 text-sm text-slate-500">
              Terakhir diperbarui: 14 Desember 2026 · Berlaku untuk Kurmabot (
              <code>hai.kurmagroup.com</code>)
            </p>
          </div>

          <section className="space-y-2 text-sm leading-relaxed text-slate-700">
            <h2 className="text-lg font-semibold text-slate-900">
              1. Identitas Pengelola Data
            </h2>
            <p>
              Kurmabot dikelola dan dioperasikan oleh <strong>Kurma Group</strong> melalui
              layanan web resmi di <code>https://hai.kurmagroup.com</code>. Kebijakan
              Privasi ini menjelaskan bagaimana kami mengumpulkan, menggunakan,
              menyimpan, dan melindungi data pengguna termasuk data yang diperoleh melalui
              API resmi TikTok (<em>TikTok Login Kit</em>, <em>TikTok Display API</em>,
              dan <em>TikTok Shop Creator API</em>).
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-slate-700">
            <h2 className="text-lg font-semibold text-slate-900">
              2. Data yang Kami Kumpulkan
            </h2>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <strong>Data Akun Aplikasi:</strong> Nama, alamat email, dan kata sandi
                terenkripsi (<em>hashed</em>) untuk autentikasi pengguna di Kurmabot.
              </li>
              <li>
                <strong>Data Akun TikTok (Display API &amp; Login Kit):</strong>{" "}
                <code>open_id</code>, nama tampilan, foto profil, serta daftar video
                publik beserta statistiknya (judul, tautan video, waktu publikasi,{" "}
                <code>view_count</code>, <code>like_count</code>,{" "}
                <code>comment_count</code>, dan <code>share_count</code>) sesuai izin
                OAuth (<code>user.info.basic</code>, <code>video.list</code>) yang Anda
                setujui.
              </li>
              <li>
                <strong>Data Penjualan &amp; Komisi Affiliate:</strong> Informasi order
                affiliate, produk terjual, nilai GMV, estimasi komisi, status komisi (
                <em>pending</em>, <em>settled</em>, <em>canceled</em>), serta catatan
                penarikan komisi yang Anda unggah atau sinkronkan melalui API resmi.
              </li>
              <li>
                <strong>Riwayat Chat AI:</strong> Pertanyaan dan hasil analisis yang Anda
                buat di fitur Decision AI Chat.
              </li>
            </ul>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-slate-700">
            <h2 className="text-lg font-semibold text-slate-900">
              3. Tujuan Penggunaan Data
            </h2>
            <p>Kami hanya menggunakan data Anda untuk:</p>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                Menampilkan dashboard analitik performa video, penjualan affiliate, dan
                status komisi milik Anda sendiri.
              </li>
              <li>
                Menjawab pertanyaan analitik melalui fitur Chat AI dengan mengambil data
                agregat dan metrik riil milik akun Anda (tanpa menggunakan data Anda untuk
                melatih model AI publik pihak ketiga).
              </li>
              <li>
                Menjaga sesi otorisasi OAuth melalui mekanisme <em>token refresh</em> yang
                aman.
              </li>
            </ul>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-slate-700">
            <h2 className="text-lg font-semibold text-slate-900">
              4. Keamanan &amp; Penyimpanan Data
            </h2>
            <p>
              Seluruh komunikasi menggunakan protokol terenkripsi HTTPS. Seluruh{" "}
              <em>access token</em> dan <em>refresh token</em> OAuth TikTok dienkripsi
              menggunakan standar <strong>AES-256-GCM</strong> sebelum disimpan di
              database PostgreSQL kami. Kami tidak pernah menjual, menyewakan, atau
              membagikan data pribadi maupun data analitik TikTok Anda kepada pihak ketiga
              untuk tujuan periklanan.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-slate-700">
            <h2 className="text-lg font-semibold text-slate-900">
              5. Hak Pengguna, Pencabutan Akses &amp; Penghapusan Data
            </h2>
            <p>
              Anda memegang kendali penuh atas data Anda. Kapan saja, Anda dapat:
            </p>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                Memutuskan koneksi akun TikTok dan menghapus seluruh data video/order
                tersimpan langsung melalui halaman <strong>Connections</strong> di dalam
                aplikasi.
              </li>
              <li>
                Mencabut izin aplikasi Kurmabot langsung dari pengaturan keamanan di
                aplikasi TikTok Anda.
              </li>
              <li>
                Mengajukan penghapusan akun permanen dengan menghubungi kami di{" "}
                <a
                  href="mailto:support@kurmagroup.com"
                  className="font-medium text-emerald-700 underline"
                >
                  support@kurmagroup.com
                </a>
                .
              </li>
            </ul>
          </section>
        </article>
      </main>

      <PublicFooter />
    </div>
  );
}
