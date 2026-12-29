# Memasang server pengajuan SIGAP PBD (Google Apps Script)

Server ini menghubungkan aplikasi sekolah dengan aplikasi pengawas. Data tersimpan di Google Drive akun yang memasangnya (disarankan akun resmi Korwilcam Kota).

1. Buka https://script.google.com dengan akun Google Korwilcam, lalu klik **Proyek baru**. Beri nama `SIGAP PBD Server`.
2. Hapus isi `Code.gs`, lalu tempel seluruh isi file `server/Code.gs` dari repositori ini. Klik **Simpan**.
3. Pilih fungsi **setup** di daftar fungsi, lalu klik **Jalankan**. Izinkan akses Google Drive dan Spreadsheet saat diminta (pilih akun, *Advanced* → *Go to SIGAP PBD Server* → *Allow*). Setelah selesai, di Drive muncul spreadsheet **SIGAP PBD - Data** dan folder **SIGAP PBD - Berkas**.
4. Klik **Terapkan** (Deploy) → **Penerapan baru** → jenis **Aplikasi web**:
   - Jalankan sebagai: **Saya**
   - Yang memiliki akses: **Siapa saja**
   Klik **Terapkan**, lalu salin **URL aplikasi web** (berakhiran `/exec`).
5. Kirim URL tersebut kepada pengelola aplikasi untuk diisikan ke `config.js` (`window.SIGAP_API = 'URL'`). Setelah itu tombol **Ajukan ke pengawas** dan aplikasi pengawas aktif.

Catatan
- Bila `Code.gs` diperbarui, buka **Terapkan → Kelola penerapan → Edit → Versi: Versi baru → Terapkan** agar URL tetap sama.
- Admin dapat melihat atau memperbaiki data langsung di spreadsheet (misalnya memindahkan NPSN binaan ke pengawas lain di lembar **Binaan**, atau menghapus baris pengawas yang lupa kode masuk agar dapat mendaftar ulang).
- Kode masuk pengawas disimpan dalam bentuk sandi acak (hash), bukan teks asli.
