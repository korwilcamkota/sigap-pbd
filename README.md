# SIGAP PBD

Aplikasi web untuk kepala sekolah SD: menyusun **RKJP** dan **rancangan ARKAS** dari file Excel unduhan **Rapor PBD (Rapor Pendidikan 2026)**.

Alamat sekolah: https://korwilcamkota.github.io/sigap-pbd/ · Alamat pengawas: https://korwilcamkota.github.io/sigap-pbd/pengawas.html

Versi 2.0 (29 Desember 2026): satu alur 4 langkah, susun otomatis dari Rapor, narasi laporan otomatis tanpa AI, pengajuan dan verifikasi pengawas berdasarkan NPSN, dua unduhan (Laporan PBD Word dan Rapor Pendidikan terisi), serta panduan sekolah dan pengawas yang dapat diunduh dari aplikasi (folder `panduan`).

- Pengajuan ke pengawas (v1.9.5): di Langkah 4 sekolah menekan **Ajukan ke pengawas**; laporan terkirim berdasarkan NPSN. Pengawas membuka `pengawas.html`, mendaftar dengan NIP dan kata sandi, menambahkan NPSN sekolah binaan, memeriksa laporan (pratinjau lengkap), mengisi penilaian lembar verifikasi dan rekomendasi, lalu menyetujui. Setelah disetujui, nama, NIP, tanda tangan pengawas, tanggal verifikasi, dan penilaian otomatis masuk ke laporan, dan tombol unduh sekolah terbuka. Bila isi laporan berubah setelah disetujui, sekolah perlu mengajukan ulang. Untuk kondisi khusus tersedia unduh tanpa verifikasi. Server memakai Google Apps Script (`server/Code.gs`, panduan pasang di `server/PASANG-SERVER.md`); alamatnya diisi di `config.js`. Bila kosong, pengajuan daring nonaktif.
- Kegiatan wajib pengadaan buku (rambu belanja buku minimal 10%) selalu ada di RKJP dan ARKAS; jumlahnya boleh tidak diisi.
- Langkah 1: komite, bendahara, tim penyusun, visi, misi, dan tujuan menjadi isian wajib; isian pengawas (nama, NIP, tanda tangan, tanggal verifikasi) diisi pengawas di aplikasi pengawas.
- Berjalan di peramban. Isian sekolah hanya dikirim ke server Korwilcam (Google Apps Script) saat diajukan ke pengawas; file Excel Rapor asli tidak ikut dikirim.
- Rambu BOSP sesuai Permendikdasmen 8/2026: buku minimal 10%, sarpras maksimal 20%, honor maksimal 20% (negeri) / 40% (swasta).
- Kode kegiatan sesuai Kode Referensi ARKAS 4; harga dan kode rekening sesuai SSH Kudus 2027.
- LKS tidak dianggarkan. Konsumsi hanya minuman/kudapan kemasan dari SSH dengan syarat ketat: pelatihan/IHT, rapat bersama komite, atau pertemuan orang tua (kebijakan Korwilcam Kota).
- Pencocokan SSH lebih mudah (v1.8.2): rincian baku yang barangnya jelas langsung diberi pilihan awal SSH yang wajar (bisa diganti), baris yang belum cocok ditandai "Cek SSH" lengkap dengan saran item, item dinas lain yang tidak relevan untuk sekolah disembunyikan dari pencarian, dan item termurah di antara yang sejenis diberi tanda "paling hemat".
- Grafik perbandingan skor indikator utama tahun lalu dan tahun ini di Langkah 2 (bisa diurutkan per kode atau penurunan terbesar), serta pengingat menyimpan File Kerja bila ada perubahan yang belum disimpan lebih dari sehari (v1.8.1).
- Cara kerja yang diadaptasi dari aplikasi SIPBD (v1.8): unduh **file Rapor PBD resmi terisi** (lembar "3. Lembar Kerja RKJP" dan "4. Lembar Kerja ARKAS" diisi langsung di file Rapor asli, termasuk nama satuan, NPSN, tempat/tanggal, nama kepala sekolah, dan ketua komite), **sumber dana per baris** ARKAS (rambu BOSP hanya menghitung BOS Reguler), identitas opsional (komite, bendahara, tim penyusun, visi/misi/tujuan, tanggal verifikasi), serta bagian laporan tambahan: lembar verifikasi pengawas, rencana anggaran per sumber dana, rencana monitoring dan evaluasi 3 tahap dengan tabel perubahan skor, glosarium, dan daftar pustaka.
- Satu alur 4 langkah (v1.9.2): Identitas → Rapor (rencana tersusun otomatis) → Lengkapi → Laporan & Unduh. Langkah 3 mengikuti alur PBD: A indikator prioritas dan akar masalah, B kegiatan benahi (RKJP), C rincian belanja ARKAS (wajib, termasuk ganti/tambah kode), D kondisi sekolah (wajib), E analisis lanjutan lainnya. Bagian A, B, dan E sudah otomatis dan bisa dibuka-tutup (v1.9.4). Mode rinci 7 langkah dihapus.
- Kemudahan (v1.6): tombol Susun Otomatis (Langkah 3–6 dari data Rapor), tombol asal narasumber untuk honor, panel "Yang belum lengkap" dengan tombol Perbaiki di setiap langkah, dan Analisis Lanjutan versi ringkas.
- Analisis Lanjutan (v1.3): profil sekolah, pemetaan 8 SNP, SWOT, rekomendasi program, program kerja kepala sekolah, 7 KAIH, dan saran. Pilihan klik dengan kotak "Lainnya"; isian awal otomatis dari data Rapor.
- Analisis otomatis dari data (v1.9, tanpa AI): keterkaitan akar masalah dengan kegiatan benahi, evaluasi perencanaan, saran, dan tindak lanjut langsung masuk ke laporan.
- Unduhan (v1.9): Laporan PBD lengkap (Word A4, memuat RKJP dan ARKAS) dan file Rapor PBD resmi terisi (Excel). File Kerja disimpan dari tombol di bagian atas.

Isi folder:

| File | Fungsi |
|---|---|
| `index.html` | Halaman aplikasi |
| `style.css` | Tampilan |
| `app.js` | Langkah 1–5 dan 7, perhitungan rambu |
| `lanjut.js` | Langkah 6 Analisis Lanjutan (opsi, SNP, SWOT, program kepala sekolah) |
| `export.js` | Pembuatan file Word dan Excel |
| `pengawas.html`, `pengawas.js` | Aplikasi pengawas: sekolah binaan, pemeriksaan, verifikasi, persetujuan |
| `panduan/` | Panduan sekolah dan pengawas (Word) yang dapat diunduh dari aplikasi |
| `config.js` | Alamat server pengajuan (Google Apps Script) |
| `server/Code.gs` | Kode server Google Apps Script |
| `rapor-terisi.js` | Pengisian lembar RKJP dan ARKAS di file Rapor PBD asli |
| `data.js` | Data acuan: kode ARKAS, rincian belanja baku, padanan kegiatan, padanan indikator |
| `ssh.js` | SSH Kabupaten Kudus 2027 dari Manajemen Aplikasi RKAS (8.484 item barang/jasa dan modal, harga maksimal, kode rekening). Ganti file ini bila SSH tahun baru terbit. |
| `lib/` | Pustaka ExcelJS 4.4.0, docx 8.5.0, dan JSZip 3.10.1 (MIT) |

Angka batas aturan BOSP ada di bagian `ATURAN` pada `app.js` dan bisa diubah jika juknis berganti.

Korwilcam Kota, Disdikpora Kabupaten Kudus · versi 2.0, Desember 2026.
