/* SIGAP PBD — alamat server pengajuan ke pengawas (Google Apps Script Web App, akun kota.korwilcam).
   Bila dikosongkan, pengajuan daring nonaktif dan laporan diunduh tanpa verifikasi. */
window.SIGAP_API = 'https://script.google.com/macros/s/AKfycbw2QylQO5CJKbOEDctlfJ2dbCwwztgbGZ7aNweIlw_tU7_ls_fAHjcUbrgryDrJRdZUEw/exec';

/* Komponen besar (Excel, Word, ZIP) dimuat di belakang layar setelah halaman tampil, agar aplikasi cepat terbuka. */
window.muatLib = (function () {
  let janji = null;
  const satu = src => new Promise((ok, gagal) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { janji = null; gagal(new Error('Komponen gagal dimuat. Periksa internet lalu coba lagi.')); }; document.head.appendChild(s); });
  return function () {
    if (window.ExcelJS && window.docx && window.JSZip) return Promise.resolve();
    if (!janji) janji = Promise.all([window.ExcelJS || satu('lib/exceljs.min.js'), window.docx || satu('lib/docx.js'), window.JSZip || satu('lib/jszip.min.js')]);
    return janji;
  };
})();
if (!window.SIGAP_RINGAN) window.addEventListener('load', () => setTimeout(() => window.muatLib().catch(() => {}), 800));
