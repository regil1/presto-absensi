<<<<<<< HEAD
# Presto — Sistem Absen Mahasiswa Berbasis QR Code 
=======
# Presto — Sistem Absensi Mahasiswa Berbasis QR Code (v5)
>>>>>>> 3ba6d6f (READ.me baru)

Aplikasi web absensi akademik berbasis **Node.js (Express)**, **Vanilla JS**, dan **Tailwind CSS** dengan pemisahan hak akses (**RBAC**) antara **Admin**, **Dosen**, dan **Mahasiswa**. Versi v5 dilengkapi panel pembuatan akun oleh Admin, penetapan mata kuliah ke dosen pengampu, QR sesi dinamis, serta validasi GPS (simulasi radius kampus).

<<<<<<< HEAD
## Akun Awal (diatur di `.env`)
- **Admin**: `199001012015041001` / `admin123`
- **Dosen 1 (seed)**: `198204152008012004` / `dosen123`
- **Dosen 2 (seed)**: `198809122014031002` / `dosen1234`
- **Mahasiswa (seed)**: `462025611079` / `mhs123`
=======
> **Catatan Penting:** Penyimpanan data, akun, dan token sesi pada v5 masih **in-memory** (volatile). Jika proses server berhenti atau *restart*, perubahan data selama sesi akan kembali ke kondisi awal.
>>>>>>> 3ba6d6f (READ.me baru)

---

## Ringkasan Fitur & Peran (RBAC)

- **Admin (`/manajemen.html`)**
  - Membuat akun login baru untuk **Dosen** dan **Mahasiswa**, reset kata sandi, serta mengaktifkan/menonaktifkan akun.
  - Menetapkan mata kuliah ke dosen pengampu, *soft delete*, dan *restore*.
  - Mengelola data master dosen dan mahasiswa (edit, *soft delete*, *restore*).
- **Dosen (`/kelas.html`)**
  - Hanya melihat dan mengelola mata kuliah yang diampunya.
  - Membuka/menutup sesi, merotasi kode QR dinamis, mengoreksi status kehadiran, dan mengarsipkan absensi.
- **Mahasiswa (`/kelas.html`)**
  - Melihat mata kuliah yang tersedia.
  - Melakukan *check-in* kehadiran (kode QR + status radius kampus) atau mengajukan **Izin / Sakit**.
- **Dashboard (`/dashboard.html`)**
  - Ringkasan statistik sesuai peran serta daftar hari libur publik via endpoint proxy `/api/holidays`.
- **Health Check (`/api/health`)**
  - Endpoint pengecekan status server untuk *monitoring* atau *health check*.

---

## Alur Kerja Sistem (Singkat)

1. **Seed Akun dari Environment**: Saat server menyala, akun awal dimuat dari variabel lingkungan (`ADMIN_*`, `DOSEN_*`, `DOSEN2_*`, `MHS_*`).
2. **Autentikasi**: Pengguna login di `/index.html` untuk menerima *Bearer token* yang disimpan di `localStorage`.
3. **Otorisasi RBAC**: Middleware di backend membatasi akses endpoint sesuai peran dan kepemilikan mata kuliah (dosen hanya bisa mengelola kelas miliknya).
4. **Sesi & Absensi**: Dosen mengaktifkan sesi dan menampilkan kode QR; mahasiswa memasukkan kode dengan validasi radius kampus, atau mengirim pengajuan izin/sakit.

---

## Struktur Folder

```text
├── package.json
├── render.yaml
├── public/
│   ├── index.html          # Halaman login
│   ├── dashboard.html      # Ringkasan & hari libur
│   ├── kelas.html          # Sesi QR, absensi & pengajuan izin/sakit
│   ├── manajemen.html      # Panel akun & master data (Admin)
│   ├── css/custom.css
│   └── js/                 # api.js, auth.js, dashboard.js, kelas.js, manajemen.js
└── server/
    ├── server.js           # Express server, auth, RBAC, API & /api/health
    ├── data.js             # Data awal (in-memory)
    └── validators.js       # Validasi input
```

---

## Menjalankan Secara Lokal

### 1. Pasang Dependensi
```bash
npm install
```

### 2. Siapkan Environment Variables
Atur kredensial awal di shell atau file `.env` lokal (**jangan commit `.env` ke Git**):

```bash
export NODE_ENV=production
export PORT=3000
export SESSION_SECRET="ganti-dengan-string-acak-panjang"
export ADMIN_ID="199001012015041001"
export ADMIN_PASS="admin123"
export DOSEN_ID="198204152008012004"
export DOSEN_PASS="dosen123"
export DOSEN2_ID="198809122014031002"
export DOSEN2_PASS="dosen1234"
export MHS_ID="462025611079"
export MHS_PASS="mhs123"
```

### 3. Jalankan Server
```bash
npm start
```
Buka `http://localhost:3000` lalu cek `http://localhost:3000/api/health`.

---

## Alur Demo Ujian Pakai Cloudflare Tunnel (Tanpa Kartu / Tanpa Cold Start)

Cocok jika Render meminta verifikasi kartu saat membuat layanan gratis dan kamu butuh URL HTTPS sementara untuk penguji:

1. **Terminal 1 (Server)**: Jalankan `npm start` (dengan env vars sudah terpasang).
2. **Terminal 2 (Tunnel)**:
   ```bash
   cloudflared tunnel --url http://localhost:3000
   ```
3. Salin URL `https://*.trycloudflare.com` yang muncul, buka `/api/health` sekali, lalu uji login **Admin**, **Dosen**, dan **Mahasiswa**.
4. Setelah ujian selesai, tekan `Ctrl+C` di kedua terminal dan rotasi `SESSION_SECRET` / password demo bila sempat dibagikan.

---

## Catatan Deploy ke Render (`render.yaml`)

- File `render.yaml` mendefinisikan Web Service Node (`buildCommand: npm install`, `startCommand: npm start`, `healthCheckPath: /api/health`, `NODE_ENV=production`, auto-generate `SESSION_SECRET`, dan variabel akun bertanda `sync: false`).
- Jika akun Render mewajibkan kartu untuk *deploy*, gunakan alur lokal + tunnel di atas untuk kebutuhan ujian singkat.

---

## Troubleshooting Cepat

- **`Error: Cannot find module 'dotenv'`**: Jalankan `npm install` di folder proyek sebelum `npm start`.
- **`fatal: not a git repository`**: Inisialisasi repo dulu dengan `git init`, `git branch -M main`, `git remote add origin <url>`, lalu `add`/`commit`/`push`.
- **Login gagal / 401**: Pastikan `*_ID` (6–20 digit angka) dan `*_PASS` (minimal 4 karakter) sudah ter-set sebelum server dijalankan.