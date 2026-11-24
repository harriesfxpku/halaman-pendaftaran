# Panduan Deployment: GitHub ke hostless.cloud

Dokumen ini memuat panduan lengkap untuk melakukan version control menggunakan **Git / GitHub** dan deployment ke platform static/serverless hosting **hostless.cloud**.

---

## 1. Persiapan Repositori Git Lokal

Buka terminal (PowerShell atau Command Prompt) dan masuk ke direktori proyek:

```bash
cd "c:\Users\Jasahary\Downloads\SIMPATI New Version\pendaftaran-pengurus-555"
```

### A. Inisialisasi Git & Penamaan Branch Utama
```bash
git init -b main
```
*(Atau jika sudah terinisialisasi branch master: `git branch -M main`)*

### B. Memeriksa Status File
Pastikan file `.env`, `dist/`, dan `node_modules/` berstatus **Ignored**:
```bash
git status
```

### C. Staging dan Commit Pertama
```bash
git add .
git commit -m "feat: inisialisasi sistem pendaftaran pengurus 555 (tahap 1 & 2)"
```

---

## 2. Menghubungkan ke GitHub

1. Buat repository baru di [GitHub](https://github.com/new) dengan nama (contoh): `pendaftaran-pengurus-555`.
   - Pilih visibilitas: **Public** atau **Private**.
   - Jangan centang "Initialize with README" (karena sudah ada di lokal).
2. Hubungkan remote repository lokal ke GitHub dan lakukan push:

```bash
# Ganti URL di bawah sesuai URL repositori GitHub Anda:
git remote add origin https://github.com/<username-github>/pendaftaran-pengurus-555.git

# Push ke branch main
git push -u origin main
```

---

## 3. Pengaturan Deployment di hostless.cloud

1. Masuk ke dashboard **[hostless.cloud](https://hostless.cloud)**.
2. Pilih **Add New Project** / **Deploy from Git**.
3. Hubungkan akun GitHub Anda dan pilih repositori `pendaftaran-pengurus-555`.
4. Konfigurasikan **Build & Output Settings**:
   - **Framework Preset**: `Vite` (atau `Other`)
   - **Root Directory**: `./`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
   - **Install Command**: `npm install`
5. Tambahkan **Environment Variables** pada menu Settings proyek di `hostless.cloud`:

| Nama Variabel | Nilai | Catatan |
|---|---|---|
| `VITE_SUPABASE_URL` | `https://<project-ref>.supabase.co` | URL endpoint proyek Supabase |
| `VITE_SUPABASE_ANON_KEY` | `eyJhbGci...` | **Wajib Anonymous Public Key** (bukan secret key / service_role) |

> [!WARNING]
> Jangan pernah memasukkan key berawalan `sb_secret_` atau `service_role` ke Environment Variables di frontend hosting. Gunakan selalu **anon / publishable public key**.

6. Klik **Deploy**.
7. Setelah proses build selesai, aplikasi akan aktif dengan URL publik (misal: `https://pendaftaran-pengurus-555.hostless.app`).

---

## 4. Konfigurasi Routing SPA (Single Page Application)

Jika `hostless.cloud` menggunakan konfigurasi static routing untuk SPA, file `index.html` harus melayani seluruh request rute agar tidak terjadi 404 saat refresh.

Proyek ini telah dikonfigurasi sebagai Single Page Application dengan Vite (`base: '/'`). Jika platform Anda memerlukan file aturan redirect, berikut konfigurasinya:

- **Netlify / hostless with redirect file** (`_redirects` di folder `public/`):
  ```
  /*    /index.html   200
  ```
- **Vercel** (`vercel.json`):
  ```json
  {
    "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
  }
  ```

---

## 5. Ringkasan Verifikasi Pra-Deploy

- [x] `.gitignore` telah mengecualikan `.env`, `node_modules/`, dan `dist/`.
- [x] `.env.example` telah disiapkan dengan placeholder aman.
- [x] Tidak ada hardcoded secret key di dalam kode sumber.
- [x] `npm run build` lolos tanpa error.
- [x] Folder referensi `SIMPATI CORE SYSTEM` tidak terganggu sama sekali.
