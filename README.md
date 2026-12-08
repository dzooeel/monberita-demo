# MonBerita (Demo)

Aplikasi web monitoring dan verifikasi berita fenomena sosial ekonomi untuk 4 tema: **Ketenagakerjaan**, **Kemiskinan**, **Ketimpangan**, dan **IDI (Indeks Demokrasi Indonesia)**.

Versi ini adalah demo standalone yang bisa langsung dijalankan tanpa setup database atau `.env`. Seluruh data menggunakan data dummy dan perubahannya disimpan sementara di `sessionStorage` browser. Perubahan tetap tersimpan saat pindah halaman atau refresh, lalu kembali ke data awal saat logout, tutup tab, atau klik tombol **Reset Demo**.

## Akun Demo

Di halaman `/login` sudah ada tombol masuk cepat 1-klik, atau bisa login manual:

- **Super Admin:** `superadmin` / `demo123`
- **Verifikator:** `verifikator_rina` / `demo123` (opsi lain: `verifikator_dimas`, `verifikator_nadia`, `verifikator_budi`, sandi sama `demo123`)

## Yang Ada di Demo Ini

- **Beranda (`/`):** Ringkasan KPI, distribusi 17 sektor KBLI, arah dampak indikator, progres verifikator, dan cuplikan berita terbaru. Angkanya ikut berubah sesuai editan di sesi aktif.
- **Verifikasi Berita (`/verifications`):** Tabel verifikasi lintas tema dengan filter multi-bulan/status/relevansi/pencarian, edit inline, shortcut keyboard (`1–9`, `Tab`, `Esc`), tambah manual, pindah sektor, sinkronisasi otomatis lintas tema saat memilih lebih dari satu indikator terdampak, tempat sampah (restore/hapus permanen), riwayat export per akun, dan export file Excel (`.xlsx`) pakai `ExcelJS`.
- **Kelola Kata Kunci (`/keywords`):** Atur kata kunci per tema & sektor, penyaring wilayah, simpan/pulihkan baseline, jadwal penarikan, dan simulasi tarik berita dengan progress streaming.
- **Riwayat Penarikan (`/crawl-logs`):** Status scheduler dan log hasil penarikan (termasuk hasil simulasi baru). Hapus log khusus Super Admin.
- **Kelola Admin (`/users`):** Tambah, edit, nonaktifkan, dan hapus akun (khusus Super Admin).
- **Lainnya:** Mode terang/gelap, ubah kata sandi, mode maintenance (Super Admin), proteksi route & RBAC lewat `src/proxy.ts`.

## Tech Stack

- Next.js 16 (App Router) & React 19
- TypeScript
- Tailwind CSS v4
- ExcelJS (untuk generate `.xlsx`)
- Lucide React

## Cara Menjalankan

Pastikan Node.js 20+ sudah terpasang:

```bash
npm install
npm run dev
```

Lalu buka `http://localhost:3000`.

Untuk build produksi:

```bash
npm run build
npm run start
```

Untuk deploy ke Vercel, cukup import repo ini dan langsung deploy tanpa perlu menambahkan environment variable.

## Catatan

Semua berita, tautan sumber (`berita-demo.example.id`), log penarikan, dan akun di dalam proyek ini adalah data dummy untuk keperluan demo.
