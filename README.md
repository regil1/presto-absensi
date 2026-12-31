# Presto — Sistem Absen Mahasiswa Berbasis QR Code (v5)

Pemisahan peran yang rapi antara **Admin**, **Dosen**, dan **Mahasiswa**, dilengkapi **Panel Pembuatan Akun** oleh Admin agar setiap dosen dan mahasiswa punya kredensial login sendiri:
- **Admin (`manajemen.html`)**:
  - **Panel Pembuatan Akun**: membuat akun login baru untuk **Dosen** (NIP + nama + prodi + password) dan **Mahasiswa** (NIM + nama + prodi + semester + password), serta reset/ubah password & aktif/nonaktif akun.
  - **Penetapan Mata Kuliah**: menetapkan matkul ke dosen pengampu, soft delete & restore.
  - **Data Master Dosen & Mahasiswa**: edit, soft delete, dan restore.
- **Dosen (`kelas.html`)**: hanya melihat **mata kuliah miliknya sendiri**, mengelola QR sesi, melihat daftar absensi di matkul tersebut, mengoreksi status, dan mengarsipkan absensi.
- **Mahasiswa (`kelas.html`)**: melihat matkul yang tersedia, mengisi kehadiran (QR + GPS) atau mengajukan izin/sakit untuk dirinya sendiri.

## Akun Awal (diatur di `.env`)
- **Admin**: `199001012015041001` / `admin123`
- **Dosen 1 (seed)**: `198204152008012004` / `dosen123`
- **Dosen 2 (seed)**: `198809122014031002` / `dosen123`
- **Mahasiswa (seed)**: `462025611079` / `mhs123`

## Cara Menjalankan
```bash
npm install
npm start
```
Buka `http://localhost:3000`.


## Deploy Cepat ke Render (Untuk Ujian / Demo)
1. Push isi folder `presto-absensi-v5-render` ke repository GitHub (pastikan `.env` tidak ikut ter-commit).
2. Di dashboard Render, pilih **New -> Blueprint** (membaca `render.yaml`) atau **New -> Web Service**.
3. Jika pakai Web Service manual:
   - **Runtime / Environment**: Node
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Health Check Path**: `/api/health`
4. Isi Environment Variables: `NODE_ENV=production`, `SESSION_SECRET`, `ADMIN_ID`, `ADMIN_PASS`, serta akun seed `DOSEN_ID`, `DOSEN_PASS`, `DOSEN2_ID`, `DOSEN2_PASS`, `MHS_ID`, `MHS_PASS`.
5. Catatan ujian: karena data masih in-memory, buka link sekali sebelum ujian agar tidak cold start dan simpan catatan akun seed jika instance sempat sleep/restart.
