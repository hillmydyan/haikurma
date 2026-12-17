# Kurmabot (`hai.kurmagroup.com`)

Web App analitik dan asisten **Decision AI** untuk kreator TikTok Affiliate (fokus Fase 1: **Video & Showcase**).

## Fitur Utama
- **Halaman Publik & Kepatuhan App Review:** `/` (Landing Page publik tanpa login wall), `/privacy-policy`, dan `/terms-of-service` yang tertaut langsung di footer.
- **Koneksi API Resmi TikTok (OAuth 2.0 + AES-256-GCM Token Encryption):**
  - **TikTok Display API** (`developers.tiktok.com`): Sinkronisasi video, `view_count`, `like_count`, `comment_count`, dan `share_count` (mendukung Sandbox & Production).
  - **TikTok Shop Affiliate Creator API** (`partner.tiktokshop.com`): Siap disambungkan setelah *approval* app ISV dengan dokumen PT (NPWP Badan, NIB, Akta).
  - **CSV Affiliate Importer:** Upload laporan order affiliate dari TikTok Creator Center sebagai *fallback* langsung jalan.
- **Dashboard Analitik:** Ringkasan GMV, Komisi Pending vs Settled, Total Views, Grafik Tren Harian, Tabel Video x Penjualan (dengan RPM per 1.000 views), dan Performa Produk + Refund Rate.
- **Komisi & Withdrawal Ledger:** Pantau saldo siap tarik dan catat riwayat penarikan dana ke rekening/e-wallet.
- **Decision AI Chat:** Mendukung **Gemini API** maupun **9Router (OpenClaw)** (*OpenAI-compatible*), menggunakan *database-grounded tool calling* agar AI membaca data riil sebelum memberi rekomendasi.

## Panduan Setup Lokal

1. **Salin Environment Variables**
   ```bash
   cp .env.example .env
   ```
   Isi `DATABASE_URL` dengan connection string PostgreSQL dari **Supabase** (atau PostgreSQL lokal/VPS), lalu generate kunci acak untuk `AUTH_SECRET` dan `TOKEN_ENCRYPTION_KEY`:
   ```bash
   openssl rand -hex 32
   ```

2. **Push Skema Database ke Supabase / PostgreSQL**
   ```bash
   npx prisma db push
   ```

3. **Konfigurasi AI Provider**
   - Untuk **Gemini API**: set `AI_PROVIDER="gemini"`, `AI_API_KEY="..."`, `AI_MODEL="gemini-2.5-flash"`.
   - Untuk **9Router (OpenClaw)**: set `AI_PROVIDER="openai_compatible"`, `AI_BASE_URL="http://localhost:20128/v1"`, `AI_API_KEY="..."`, `AI_MODEL="..."`.

4. **Jalankan Server Development**
   ```bash
   npm run dev
   ```
   Buka `http://localhost:3000`.

## URL untuk Pengajuan TikTok Developer & Partner Center (`hai.kurmagroup.com`)
- **Official Website URL:** `https://hai.kurmagroup.com`
- **Privacy Policy URL:** `https://hai.kurmagroup.com/privacy-policy`
- **Terms of Service URL:** `https://hai.kurmagroup.com/terms-of-service`
- **TikTok Display Redirect URI:** `https://hai.kurmagroup.com/api/oauth/tiktok/callback`
- **TikTok Shop Redirect URI:** `https://hai.kurmagroup.com/api/oauth/tiktok-shop/callback`
