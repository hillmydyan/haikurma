# Product Requirements Document (PRD)
## Kurmabot — Web App Monitoring Penjualan, Komisi & Decision AI untuk Kreator Affiliate

- **Nama Aplikasi:** Kurmabot
- **Versi:** 1.1 (Updated sesuai keputusan review)
- **Tanggal:** 14 Desember 2026
- **Status:** Siap Implementasi (Milestone 1)
- **Domain Aplikasi:** `https://hai.kurmagroup.com` (subdomain dari `kurmagroup.com`)
- **Referensi UX:** [sellerbot.id](https://sellerbot.id) (konsep koneksi akun resmi via OAuth + Dashboard + Chat AI)

---

## 1. Ringkasan Eksekutif & Tujuan Produk

### 1.1 Latar Belakang
Kreator TikTok Affiliate perlu memantau banyak metrik yang tersebar di beberapa tempat: performa konten organik (*views*, *likes*, *comments*, *shares*) di aplikasi TikTok, serta data penjualan, estimasi komisi (*pending* vs *settled*), pembatalan/retur, dan pencairan komisi di *TikTok Creator Center*. Proses evaluasi manual menyulitkan kreator untuk mengambil keputusan cepat mengenai konten dan produk mana yang paling menghasilkan.

### 1.2 Tujuan Produk
Membangun **Web App berbasis AI** (menggunakan entitas PT agar memenuhi syarat verifikasi API resmi TikTok) yang memungkinkan kreator:
1. Menghubungkan akun TikTok secara resmi melalui OAuth.
2. Memantau **penjualan affiliate**, **status komisi & pencatatan penarikan**, serta **data video & views** dalam satu dashboard terpadu.
3. Berinteraksi dengan **Chat AI** yang terhubung langsung ke data riil di database untuk membantu **pengambilan keputusan** konten, pemilihan produk, dan proyeksi komisi.

### 1.3 Target Pengguna
- **Fase Awal (Internal/Pribadi):** Akun kreator affiliate milik sendiri / tim internal PT.
- **Kesiapan Publik (Untuk Lolos App Review):** Arsitektur web app dibangun memenuhi standar aplikasi publik (*Privacy Policy*, *Terms of Service*, landing page publik, alur OAuth standar) agar lolos *App Review* di portal developer TikTok.

---

## 2. Batasan Ekosistem & Strategi API Resmi TikTok

Karena kebutuhan mencakup **performa video organik** sekaligus **penjualan affiliate**, sistem harus mengintegrasikan **2 portal resmi TikTok yang berbeda**, disertai strategi *fallback* agar aplikasi tetap bisa langsung dipakai selama menunggu *approval* API produksi.

### 2.1 Dua Sumber API Resmi
| Portal | API & Scope | Data yang Diambil | Catatan Izin & Kepatuhan |
| :--- | :--- | :--- | :--- |
| **TikTok for Developers**<br>(`developers.tiktok.com`) | **Login Kit + Display API**<br>(`user.info.basic`, `video.list`) | Profil akun, daftar video, `view_count`, `like_count`, `comment_count`, `share_count`, `create_time`, `title`, `share_url` | Wajib punya domain terverifikasi, website publik (bukan *login wall*), PP & ToS terlihat di halaman utama. **Sandbox Mode** bisa langsung dipakai saat development. |
| **TikTok Shop Partner Center**<br>(`partner.tiktokshop.com`) | **Affiliate Creator API**<br>(`user_type = 1`) | Order affiliate, GMV, produk showcase, estimasi komisi (*pending*), komisi *settled*, status refund/retur, atribusi konten | Membutuhkan registrasi **App Developer (ISV)** dengan dokumen PT (**NPWP Badan, NIB, Akta Pendirian, SK Kemenkumham**) + email developer terpisah + proses *compliance review*. |

### 2.2 Batasan Fungsional yang Disepakati (Explicit Out-of-Scope)
1. **Tidak ada eksekusi penarikan dana (*auto-withdraw*) via API:** TikTok melarang penarikan dana oleh aplikasi pihak ketiga demi keamanan & aturan KYC/AML.
2. **Tidak ada API publik untuk mutasi rekening bank pribadi kreator:** Di TikTok Shop Open API, endpoint *Get Withdrawals* hanya tersedia untuk sisi *Seller (Toko)*, bukan dompet pribadi *Creator*.
   - **Solusi di PRD ini:** Fitur *"Pantau Narik Komisi"* diimplementasikan dengan melacak **komisi *pending* → *settled* (siap tarik)** dari data affiliate, ditambah modul **Log Penarikan (*Withdrawal Ledger*)** untuk mencatat pencairan ke rekening/e-wallet dan menghitung sisa saldo siap tarik.

### 2.3 Strategi Rilis Bertahap (Agar Tidak Terhambat Masa Review)
- **Fase 1 (MVP Langsung Pakai):**
  - Display API menggunakan **Sandbox Mode** `developers.tiktok.com` (akun TikTok pribadi ditambahkan sebagai *target user*).
  - Data penjualan & komisi affiliate mendukung **Upload/Import CSV atau Excel** yang diekspor dari *TikTok Creator Center* (selain struktur OAuth yang sudah disiapkan).
  - Dashboard, pelacakan komisi/penarikan, dan **Chat AI** sudah 100% berfungsi.
- **Fase 2 (Full Otomatis Produksi):**
  - Aktivasi kredensial produksi Display API dan *Affiliate Creator API* setelah lolos review TikTok.
  - Sinkronisasi otomatis terjadwal (*background cron*) menggantikan ketergantungan upload CSV manual.

---

## 3. Persyaratan Kepatuhan & Halaman Publik (Syarat App Review TikTok)

Untuk memenuhi syarat *App Review* `developers.tiktok.com` dan `partner.tiktokshop.com`:
1. **Penamaan Aplikasi:** Tidak menggunakan kata "TikTok" atau variasinya di nama aplikasi/brand (mengikuti *TikTok Brand Guidelines*).
2. **Halaman Utama Publik (`/`):**
   - Dapat diakses bebas **tanpa login** (tidak boleh langsung *redirect* ke halaman login).
   - Menjelaskan fitur aplikasi analitik & asisten AI untuk kreator secara jelas.
   - Menampilkan tombol **Masuk / Hubungkan Akun** ke aplikasi.
   - Menampilkan tautan langsung ke **Privacy Policy** dan **Terms of Service** di *footer* halaman utama (tidak tersembunyi di dalam *dropdown*).
3. **Halaman Privacy Policy (`/privacy-policy`) & Terms of Service (`/terms-of-service`):**
   - Menjelaskan secara spesifik cakupan data TikTok yang diambil (`user.info.basic`, `video.list`, data affiliate), tujuan pemrosesan (termasuk pemrosesan oleh AI untuk ringkasan analitik), enkripsi token, masa retensi, serta cara mencabut akses (*disconnect*) dan menghapus data.

---

## 4. User Flow Utama

### 4.1 Onboarding & Koneksi Data
1. User membuka Web App (`https://hai.kurmagroup.com`) dan login ke akun aplikasi (Email/Password atau Auth internal).
2. Di menu **Connections**, user menghubungkan:
   - **Akun TikTok (Display API):** Klik *Connect TikTok* → OAuth TikTok → token terenkripsi disimpan → sistem menarik daftar video & metrik *views* terbaru.
   - **Akun TikTok Shop Affiliate:**
     - *(Jika API Partner Center sudah approve)*: Klik *Connect TikTok Shop Creator* → OAuth Creator → tarik order & komisi otomatis.
     - *(Mode Fallback / Fase 1)*: Upload file CSV/Excel laporan order & komisi dari *TikTok Creator Center*.
3. Sistem melakukan *data matching* (mencocokkan video ID / judul / produk antara data video Display API dengan data order affiliate).

### 4.2 Monitoring & Pengambilan Keputusan via Chat AI
1. User membuka halaman **Dashboard** untuk melihat angka ringkasan harian/mingguan/bulanan.
2. User membuka halaman **AI Chat**, lalu mengetik pertanyaan natural (misal: *"Evaluasi performa video minggu ini dan kasih saran produk yang harus di-push"*).
3. Backend AI menerjemahkan pertanyaan menjadi pemanggilan *tool/query* terstruktur ke database, membaca angka riil, lalu menyajikan jawaban lengkap dengan data pendukung dan rekomendasi aksi.

### 4.3 Pelacakan Komisi & Penarikan
1. Setiap order affiliate masuk dengan status komisi (`estimated/pending`, `settled`, atau `canceled/refunded`).
2. Saat status komisi berubah menjadi `settled`, saldo masuk ke **Estimasi Saldo Siap Tarik**.
3. Ketika user melakukan penarikan dana di aplikasi TikTok, user mencatat nominal penarikan di menu **Withdrawals** (atau menandai pencairan), sehingga dashboard selalu akurat menampilkan saldo *settled* yang belum ditarik vs total yang sudah masuk rekening.

---

## 5. Spesifikasi Fitur Fungsional

### 5.1 Modul 1: Halaman Publik & Legal
- **Landing Page (`/`):** Hero section, ringkasan fitur (Monitoring Penjualan, Analitik Video, Pelacakan Komisi, AI Decision Assistant), CTA Login, Footer dengan link eksplisit ke `/privacy-policy` dan `/terms-of-service`.
- **Privacy Policy (`/privacy-policy`)** & **Terms of Service (`/terms-of-service`):** Halaman statis/MDX yang lengkap sesuai standar review TikTok.

### 5.2 Modul 2: Autentikasi & Koneksi API (`/connections`)
- Login user Web App (proteksi akses agar data pribadi tidak terbuka ke publik).
- Tombol **Connect TikTok Account** (OAuth 2.0 `developers.tiktok.com`, mendukung switch env `sandbox` / `production`).
- Tombol **Connect TikTok Shop Creator** (OAuth 2.0 `partner.tiktokshop.com` dengan HMAC-SHA256 signing).
- **Manual Sync Button** & indikator kapan terakhir kali data disinkronkan (`last_synced_at`).
- **CSV/Excel Affiliate Importer:** Upload laporan order affiliate dari *TikTok Creator Center* dengan validasi duplikasi (`order_id` upsert) agar data tidak ganda saat di-upload ulang.
- Fitur **Disconnect & Delete Data** (wajib untuk kepatuhan privasi TikTok).

### 5.3 Modul 3: Dashboard Analitik (`/dashboard`) — *Fokus Fase 1: Video & Showcase*
- **Filter Periode:** Hari ini, 7 hari, 30 hari, Custom Date Range.
- **KPI Summary Cards:**
  - Total Penjualan (GMV) & Jumlah Order (dari Video & Showcase)
  - Estimasi Komisi (*Pending* / Masa Tunggu)
  - Komisi *Settled* (Siap / Sudah Masuk Saldo)
  - Total Video *Views* & Rata-rata *Engagement Rate*
- **Grafik Tren Harian:** Perbandingan tren *Views* vs *Order/Komisi* harian.
- **Tabel Performa Video Terpadu:**
  - Kolom: Thumbnail/Judul Video, Tanggal Posting, *Views*, *Likes/Comments/Shares*, Jumlah Order Teratribusi, GMV, Komisi Bersih, dan **Commission per 1.000 Views (RPM)**.
- **Tabel Performa Produk (Showcase & Video):**
  - Produk terlaris, komisi kotor vs komisi bersih, serta persentase pembatalan/retur (*refund rate*).
  - *(Catatan: Data metrik LIVE Streaming dijadwalkan untuk pengembangan fase lanjutan setelah Video & Showcase stabil).*

### 5.4 Modul 4: Pelacakan Komisi & Penarikan (`/withdrawals`)
- **Ringkasan Keuangan Kreator:**
  - Total Komisi *Pending* (estimasi yang masih menunggu masa kirim/retur selesai).
  - Total Komisi *Canceled/Refunded* (komisi hangus akibat retur/batal).
  - Total Komisi *Settled* Kumulatif.
  - Total Sudah Ditarik (*Withdrawn*) vs **Sisa Estimasi Saldo Siap Tarik**.
- **Withdrawal Ledger:** Form tambah catatan penarikan (Tanggal, Nominal, Metode/Rekening tujuan, Catatan/Referensi) + riwayat penarikan.

### 5.5 Modul 5: AI Decision Chat (`/chat`)
- Antarmuka percakapan interaktif (sidebar riwayat chat + area chat + *quick prompt chips*).
- **Arsitektur Anti-Halusinasi (*Database-Grounded Tool Calling*):**
  AI wajib memanggil *tools* internal sebelum menjawab pertanyaan angka, antara lain:
  - `get_sales_summary(start_date, end_date)` — ringkasan GMV, order, komisi pending/settled/refund.
  - `get_top_videos(metric, start_date, end_date, limit)` — ranking video berdasarkan views, order, komisi, atau *conversion efficiency*.
  - `get_underperforming_viral_videos(min_views, max_orders)` — mendeteksi video views tinggi tapi konversi rendah untuk evaluasi CTA/produk.
  - `get_product_performance(start_date, end_date)` — produk paling menguntungkan dan deteksi produk dengan retur tinggi.
  - `get_commission_and_withdrawal_status()` — status saldo *settled*, *pending*, dan riwayat penarikan.
- **Contoh Output Keputusan AI:**
  - Mengidentifikasi pola konten yang paling menghasilkan konversi.
  - Merekomendasikan produk mana yang layak dibuatkan video ulang (*re-angle* / *follow-up video*).
  - Memberi peringatan dini jika ada lonjakan pembatalan/retur di produk tertentu.
  - Ringkasan eksekutif harian/mingguan siap baca.

---

## 6. Arsitektur Teknis & Keamanan (Usulan Implementasi)

### 6.1 Tech Stack
- **Framework Fullstack:** Next.js (App Router, TypeScript) + Tailwind CSS.
- **Database & ORM:** PostgreSQL via **Supabase** (tahap awal) + **Prisma ORM** — skema standar PostgreSQL sehingga portabel untuk dimigrasi ke **PostgreSQL di VPS** kapan saja.
- **AI Provider (Configurable):** Mendukung **Gemini API** langsung dan/atau **9Router (OpenClaw)** melalui adapter *OpenAI-compatible endpoint* (mendukung *function/tool calling* & *streaming response*).
- **Background Sync:** Cron job (VPS cron / Vercel Cron / worker) untuk refresh token dan sinkronisasi berkala setiap 1–6 jam.

### 6.2 Skema Database Inti
1. `users`: Akun pengguna Web App.
2. `tiktok_connections`: Menyimpan `provider` (`tiktok_display` | `tiktok_shop_creator`), `open_id`, `access_token` (terenkripsi AES-256-GCM), `refresh_token` (terenkripsi), `expires_at`, `scope`, `env_mode`.
3. `videos`: `video_id`, `title`, `share_url`, `cover_image_url`, `create_time`, `view_count`, `like_count`, `comment_count`, `share_count`, `synced_at`.
4. `video_metric_snapshots`: Histori pertumbuhan harian `view_count` & interaksi per video (untuk analisis tren AI).
5. `affiliate_orders`: `order_id`, `product_id`, `product_name`, `shop_name`, `video_id` (opsional/atribusi), `content_type` (`video` | `live` | `showcase`), `order_amount`, `commission_rate`, `estimated_commission`, `actual_commission`, `commission_status` (`pending` | `settled` | `canceled`), `order_created_at`, `settled_at`, `source` (`api` | `csv_import`).
6. `withdrawals`: `id`, `amount`, `withdrawn_at`, `destination`, `notes`.
7. `chat_sessions` & `chat_messages`: Menyimpan konteks percakapan AI dan metadata *tool calls*.

### 6.3 Keamanan & Kepatuhan Data
- Seluruh `access_token` dan `refresh_token` wajib dienkripsi di level aplikasi sebelum disimpan ke database.
- Endpoint API internal dilindungi session authentication dan validasi input (Zod).
- Aplikasi berjalan wajib di atas **HTTPS** pada domain/subdomain resmi.

---

## 7. Rencana Tahapan Pengerjaan (Milestones)

| Milestone | Fokus Pengerjaan | Hasil Utama |
| :--- | :--- | :--- |
| **M1: Fondasi & App Review Ready** | Setup Next.js + PostgreSQL/Prisma, Auth Web App, Landing Page publik, `/privacy-policy`, `/terms-of-service`, dan OAuth TikTok Display API (Sandbox). | Website siap diverifikasi di `developers.tiktok.com`; data video & *views* berhasil masuk ke DB. |
| **M2: Data Affiliate & Dashboard** | Modul CSV/Excel Importer laporan TikTok Affiliate, halaman Dashboard KPI + tabel Video vs Penjualan + modul *Withdrawal Ledger*. | Seluruh data penjualan, komisi (*pending/settled*), views, dan log penarikan bisa dipantau dalam satu web. |
| **M3: AI Decision Chat** | Integrasi LLM + *Function Calling Tools* ke DB, UI Chat bergaya Sellerbot, *quick prompts*, dan penyimpanan riwayat chat. | User bisa tanya jawab dengan AI berbasis data riil untuk pengambilan keputusan. |
| **M4: TikTok Shop API & Produksi** | Integrasi OAuth *Affiliate Creator API* (`partner.tiktokshop.com`) + *background auto-sync* + pengajuan *App Review* produksi di kedua portal TikTok. | Aplikasi berjalan otomatis penuh via API resmi produksi. |

---

## 8. Keputusan Terkonfirmasi & Langkah Berikutnya

Keputusan arsitektur & produk yang telah ditetapkan:
1. **Nama Aplikasi & Domain:** **Kurmabot** di `https://hai.kurmagroup.com` (sub-brand dari `kurmagroup.com`, memenuhi aturan penamaan tanpa kata "TikTok").
2. **AI Provider:** **Gemini API** dan/atau **9Router (OpenClaw)** melalui konfigurasi environment (`AI_PROVIDER`, `AI_BASE_URL`, `AI_API_KEY`, `AI_MODEL`).
3. **Database:** **Supabase PostgreSQL** untuk fase awal dengan Prisma ORM agar mudah dipindahkan ke **PostgreSQL VPS** saat scale-up.
4. **Fokus Scope Fase 1:** **Video & Showcase** terlebih dahulu (LIVE streaming masuk ke backlog fase berikutnya).

**Next Action:** Memulai **Milestone 1** — inisialisasi proyek Next.js + Prisma (Supabase) di workspace, membuat halaman publik `Kurmabot` (`/`), `/privacy-policy`, `/terms-of-service`, serta alur autentikasi & koneksi TikTok Display API (Sandbox).
