# Pendaftaran Pengurus Ikatan Persaudaraan Lima Lima Lima

Aplikasi web publik mandiri untuk pendaftaran calon pengurus **Ikatan Persaudaraan Lima Lima Lima** (IP 555) dengan tema **Dark Modern** yang elegan dan responsif untuk perangkat komputer maupun ponsel.

Sistem ini berdiri sendiri sebagai Single Page Application (SPA) berbasis **React 19 + TypeScript + Vite + Tailwind CSS v4** yang siap di-deploy secara hostless / serverless (misalnya di **hostless.cloud**, Vercel, Netlify, atau Cloudflare Pages) dan terhubung langsung ke **Supabase** via Edge Function `daftar-calon-pengurus`.

---

## 🌟 Fitur Utama

1. **Halaman Pembuka Publik (Tanpa Login):**
   - Tampilan hero bertema *Dark Modern* (Navy, Slate, aksen Cyan & Light Blue).
   - Tombol utama **DAFTAR** yang langsung mengarahkan ke halaman formulir.

2. **Formulir Permohonan Pengurus (6 Bagian):**
   - **Bagian 1 — Identitas Pemohon:** Nama lengkap, NIK (16 digit angka), alamat domisili, nomor HP / WhatsApp, dan bidang usaha.
   - **Bagian 2 — Tingkat & Wilayah Kepengurusan:** Pilihan DPD (Provinsi), DPC (Kabupaten/Kota), DPS (Kecamatan), dan DPSS (Desa/Kelurahan) dengan dropdown bertingkat dinamis berbasis tabel `wilayah` di Supabase.
   - **Bagian 3 — Jabatan yang Diajukan:** Pilihan 17 posisi jabatan resmi organisasi dari tabel `master_jabatan` di Supabase.
   - **Bagian 4 — Dokumen Pemohon:** Unggahan Foto Diri dan Foto KTP asli (maks 5 MB, format JPG/PNG) dengan pratinjau instan lokal yang aman.
   - **Bagian 5 — Pernyataan Pemohon:** Teks kesediaan resmi 4 poin (struktur DPSS, anggota binaan & KUB, akses pemasaran, dan modal usaha/pembinaan).
   - **Bagian 6 — Tanda Tangan Digital:** Area kanvas interaktif yang responsif terhadap sentuhan jari di ponsel maupun kursor mouse di komputer, dapat dihapus ulang, dan diekspor ke file PNG.

3. **Integrasi Backend:**
   - Pengiriman berkas `multipart/form-data` ke Edge Function Supabase `daftar-calon-pengurus`.
   - Tidak melakukan *insert* langsung ke tabel data internal dan tidak membuat akun login pemohon.

---

## 🚀 Memulai Pengembangan Lokal

### 1. Prasyarat
- Node.js versi 18 ke atas
- npm (atau pnpm / yarn)

### 2. Instalasi Dependensi
```bash
npm install
```

### 3. Konfigurasi Environment
Salin file template environment:
```bash
copy .env.example .env.local
```

Buka file `.env.local` dan isi dengan kredensial Supabase Anda:
```env
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key
```

> [!WARNING]
> Gunakan **Anon / Public Key**. Jangan pernah memasukkan `sb_secret_` atau `service_role` key ke dalam frontend.

### 4. Menjalankan Server Pengembangan
```bash
npm run dev
```
Buka browser pada alamat `http://localhost:5173`.

### 5. Build Produksi
```bash
npm run build
```
Output build akan dihasilkan di folder `dist/` dan siap diunggah ke penyedia hosting statis.

---

## 📦 Panduan Deployment ke GitHub & hostless.cloud

Panduan langkah demi langkah untuk push repositori ke GitHub dan deploy ke **hostless.cloud** dapat dibaca pada file:
👉 **[DEPLOYMENT.md](./DEPLOYMENT.md)**

---

## 🔒 Keamanan & Privasi
- File `.env`, `.env.local`, dan direktori `node_modules/` serta `dist/` dilindungi oleh `.gitignore` dan tidak akan ter-commit ke repositori Git.
- Foto KTP diproses secara lokal di browser selama pratinjau sebelum dikirimkan ke Edge Function backend yang aman.

---

## 📄 Lisensi
Hak Cipta © 2025 Ikatan Persaudaraan Lima Lima Lima.
