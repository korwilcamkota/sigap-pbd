# SIGAP PBD

Aplikasi web untuk kepala sekolah SD: menyusun **RKJP** dan **rancangan ARKAS** dari file Excel unduhan **Rapor PBD (Rapor Pendidikan 2026)**.

Alamat: https://korwilcamkota.github.io/sigap-pbd/

- Berjalan sepenuhnya di peramban. File Rapor tidak dikirim ke server mana pun.
- Rambu BOSP sesuai Permendikdasmen 8/2026: buku minimal 10%, sarpras maksimal 20%, honor maksimal 20% (negeri) / 40% (swasta).
- Kode kegiatan sesuai Kode Referensi ARKAS 4; harga dan kode rekening sesuai SSH Kudus 2026.
- LKS tidak dianggarkan. Konsumsi hanya minuman/kudapan kemasan dari SSH dengan syarat ketat: pelatihan/IHT, rapat bersama komite, atau pertemuan orang tua (kebijakan Korwilcam Kota).
- Unduhan: Laporan PBD (Word), RKJP dan ARKAS (Word dan Excel), File Kerja (.json).

Isi folder:

| File | Fungsi |
|---|---|
| `index.html` | Halaman aplikasi |
| `style.css` | Tampilan |
| `app.js` | Langkah 1–6 dan perhitungan rambu |
| `export.js` | Pembuatan file Word dan Excel |
| `data.js` | Data acuan: kode ARKAS, rincian belanja baku, padanan kegiatan, padanan indikator |
| `ssh.js` | SSH Kabupaten Kudus 2026 dari Manajemen Aplikasi RKAS (4.959 item barang/jasa dan modal, harga maksimal, kode rekening). Ganti file ini bila SSH tahun baru terbit. |
| `lib/` | Pustaka ExcelJS 4.4.0 dan docx 8.5.0 (MIT) |

Angka batas aturan BOSP ada di bagian `ATURAN` pada `app.js` dan bisa diubah jika juknis berganti.

Korwilcam Kota, Disdikpora Kabupaten Kudus · versi 1.2, Desember 2026.
