# SIGAP PBD

Aplikasi web untuk kepala sekolah SD: menyusun **RKJP** dan **rancangan ARKAS** dari file Excel unduhan **Rapor PBD (Rapor Pendidikan 2026)**.

Alamat: https://korwilcamkota.github.io/sigap-pbd/

- Berjalan sepenuhnya di peramban. File Rapor tidak dikirim ke server mana pun.
- Rambu BOSP sesuai Permendikdasmen 8/2026: buku minimal 10%, sarpras maksimal 20%, honor maksimal 20% (negeri) / 40% (swasta).
- Kode kegiatan sesuai Kode Referensi ARKAS 4; harga dan kode rekening sesuai SSH Kudus 2027.
- LKS tidak dianggarkan. Konsumsi hanya minuman/kudapan kemasan dari SSH dengan syarat ketat: pelatihan/IHT, rapat bersama komite, atau pertemuan orang tua (kebijakan Korwilcam Kota).
- Alur ringkas (v1.7, bawaan): Identitas → Rapor (rencana tersusun otomatis) → Lengkapi (satu halaman: jumlah/bulan belanja, asal narasumber, profil, peluang/ancaman, SPMI) → Laporan. Mode rinci 7 langkah tetap tersedia lewat tombol "Periksa/ubah secara rinci".
- Kemudahan (v1.6): tombol Susun Otomatis (Langkah 3–6 dari data Rapor), tombol asal narasumber untuk honor, panel "Yang belum lengkap" dengan tombol Perbaiki di setiap langkah, dan Analisis Lanjutan versi ringkas.
- Analisis Lanjutan (v1.3): profil sekolah, pemetaan 8 SNP, SWOT, rekomendasi program, program kerja kepala sekolah, 7 KAIH, SPMI, dan saran. Pilihan klik dengan kotak "Lainnya"; isian awal otomatis dari data Rapor.
- Unduhan: Laporan PBD format dokumen resmi (sampul dengan logo sekolah opsional, lembar pengesahan, kata pengantar, daftar isi, BAB I–X; Word A4, Times New Roman 12 pt, judul proporsional), RKJP dan ARKAS (Word dan Excel), File Kerja (.json). Tersedia pratinjau laporan di layar.

Isi folder:

| File | Fungsi |
|---|---|
| `index.html` | Halaman aplikasi |
| `style.css` | Tampilan |
| `app.js` | Langkah 1–5 dan 7, perhitungan rambu |
| `lanjut.js` | Langkah 6 Analisis Lanjutan (opsi, SNP, SWOT, SPMI, program kepala sekolah) |
| `export.js` | Pembuatan file Word dan Excel |
| `data.js` | Data acuan: kode ARKAS, rincian belanja baku, padanan kegiatan, padanan indikator |
| `ssh.js` | SSH Kabupaten Kudus 2027 dari Manajemen Aplikasi RKAS (4.959 item barang/jasa dan modal, harga maksimal, kode rekening). Ganti file ini bila SSH tahun baru terbit. |
| `lib/` | Pustaka ExcelJS 4.4.0 dan docx 8.5.0 (MIT) |

Angka batas aturan BOSP ada di bagian `ATURAN` pada `app.js` dan bisa diubah jika juknis berganti.

Korwilcam Kota, Disdikpora Kabupaten Kudus · versi 1.2, Desember 2026.
