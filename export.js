/* SIGAP PBD — Laporan (Word A4 dan pratinjau layar) serta Excel RKJP/ARKAS.
   Isi laporan disusun sekali sebagai "model blok", lalu dirender ke Word atau ke HTML pratinjau. */
(function () {
'use strict';
const G = () => window.SIGAP; const D = window.SIGAP_DATA; const LJ = () => window.SIGAP_LANJUT;
const F = 'Times New Roman';
const A4 = { w: 11906, h: 16838 };
// margin dokumen resmi: kiri 4 cm, atas/kanan/bawah 3 cm (lanskap: atas 4 cm)
const MP = { top: 1701, bottom: 1701, left: 2268, right: 1701 }, ML = { top: 2268, bottom: 1701, left: 1701, right: 1701 };
const AW = { P: A4.w - MP.left - MP.right, L: A4.h - ML.left - ML.right }; // lebar isi sebenarnya
const W_P = 9638, W_L = 14570; // lebar rancangan tabel (diskalakan ke AW saat dirender)
const ROM = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const LET = 'ABCDEFGHIJKLMNOP';
const KECIL = new Set(['dan', 'atau', 'di', 'ke', 'dari', 'pada', 'yang', 'untuk', 'dengan', 'dalam', 'terhadap', 'oleh']);
const judul = t => t.split(' ').map((w, i) => (i && KECIL.has(w.toLowerCase())) ? w.toLowerCase() : (/^[a-z]/.test(w) ? w.charAt(0).toUpperCase() + w.slice(1) : w)).join(' ');
const romBab = t => String(t).replace(/BAB (\d+)/g, (m, n) => 'BAB ' + ROM[+n]);
const NAVY = '16325C', HEAD = 'DCE4F0', SOFT = 'F2F5FA', EST = 'FFF4CE';
const tgl = s => { try { const d = s ? new Date(s + 'T00:00:00') : new Date(); return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return s || ''; } };
const tglX = s => tgl(s);
const safeName = s => String(s || 'Sekolah').replace(/[^A-Za-z0-9 _-]/g, '').trim().replace(/\s+/g, ' ');
const RAMBU_T = { B: 'Buku', P: 'Sarpras', H: 'Honor' };
const rpn = n => Math.round(n || 0).toLocaleString('id-ID');
const ubah = x => x && x.delta != null && x.delta !== 0 ? `, ${x.delta > 0 ? 'naik' : 'turun'} ${String(Math.round(Math.abs(x.delta) * 100) / 100).replace('.', ',')} poin dibanding tahun sebelumnya` : '';
const kodeDari = t => (String(t || '').match(/^([A-E](?:\.\d+)+)/) || [])[1];
const tanpaKode = t => String(t || '').replace(/^[A-E](?:\.\d+)+\s*/, '');
const lc = t => /^Rapor Pendidikan/.test(t) ? t : String(t || '').replace(/(^|[\s(/-])([A-Z])([a-z])/g, (m, a, b, c) => a + b.toLowerCase() + c).replace(/\bindonesia\b/g, 'Indonesia').replace(/\bkudus\b/g, 'Kudus');
const low1 = s => s ? s.charAt(0).toLowerCase() + s.slice(1) : s;
const daftar = a => a.length <= 1 ? (a[0] || '') : a.length === 2 ? a.join(' dan ') : a.slice(0, -1).join(', ') + ', dan ' + a[a.length - 1];
const pendekK = t => t.length > 160 ? t.slice(0, 160).replace(/\s+\S*$/, '') + '…' : t;
const bul = a => a.length ? a.map(x => '• ' + x).join('\n') : '–';

function dataURLtoBytes(u) { const b = atob(u.split(',')[1]); const a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
function imgSize(u) { return new Promise(r => { const i = new Image(); i.onload = () => r({ w: i.naturalWidth, h: i.naturalHeight }); i.onerror = () => r({ w: 300, h: 100 }); i.src = u; }); }

/* ================= ANALISIS OTOMATIS DARI DATA (tanpa AI) ================= */
function analisis(S, c) {
  const g = G();
  const kaitan = S.pilihan.map(q => {
    const x = g.indByKode(q.kode) || {}; const ks = S.kegiatan.filter(k => k.pilihanId === q.id);
    const tanpa = ks.some(k => !k.akarId) ? [] : q.akar.filter(a => !ks.some(k => k.akarId === a.id));
    const cat = !ks.length ? 'Belum ada kegiatan benahi.' : !q.akar.length ? 'Akar masalah belum ditetapkan.' : tanpa.length ? `Belum ada kegiatan khusus untuk: ${tanpa.map(a => a.label).join('; ')}.` : ks.every(k => k.aspek === 2) ? 'Selaras, tetapi bertumpu pada peningkatan kompetensi. Perlu penerapan di kelas dan pemantauan.' : 'Selaras dengan akar masalah.';
    return [`${q.kode} ${x.nama || ''}`, bul(q.akar.map(a => a.label)), bul(ks.map(k => pendekK(g.istilah(k.nama)))), cat];
  });
  const evaluasi = [], saran = [], segera = [];
  const nB = S.kegiatan.filter(k => k.biaya); const belum = nB.filter(k => !S.arkas.some(a => a.kegiatanId === k.id && g.num(a.jumlah) * g.num(a.harga) > 0));
  evaluasi.push(belum.length ? `Anggaran belum selaras: ${belum.length} dari ${nB.length} kegiatan berbiaya belum memiliki nilai belanja.` : nB.length ? 'Seluruh kegiatan berbiaya sudah memiliki nilai belanja.' : 'Tidak ada kegiatan yang ditandai berbiaya.');
  const so = g.sorotan().filter(i => !S.pilihan.some(q => q.kode === i.kode));
  if (so.length) evaluasi.push(`Indikator yang perlu perhatian tetapi belum menjadi prioritas: ${daftar(so.slice(0, 6).map(i => `${i.kode} ${i.nama} (${i.kategori || '–'} ${i.skorT})`))}.`);
  const kosong = S.pilihan.filter(q => !String(q.refleksi || '').trim());
  if (kosong.length) evaluasi.push(`Refleksi sekolah belum diisi pada ${daftar(kosong.map(q => q.kode))}, sehingga akar masalah masih perlu diuji dengan kondisi nyata.`);
  const d19 = g.indByKode('D.19'); if (d19 && d19.kategori === 'Kurang' && d19.delta == null) evaluasi.push('D.19 berkategori Kurang dan tidak memiliki data perubahan, sehingga trennya belum dapat disimpulkan.');
  const e2 = g.indByKode('E.2'), e21 = g.indByKode('E.2.1'); if (e2 && e21 && e2.kategori === 'Baik' && e21.skor === 0) evaluasi.push(`Data anggaran perlu diverifikasi: E.2 berkategori Baik (${e2.skorT}), sedangkan E.2.1 bernilai ${e21.skorT}.`);
  const lemah = k => { const i = g.indByKode(k); return i && (i.kategori === 'Kurang' || (i.delta || 0) <= -10); };
  if (lemah('D.4.6')) saran.push('Menerapkan disiplin positif tanpa hukuman fisik dan memantau pelaksanaannya.');
  if (lemah('D.4.7') || lemah('D.4.8')) { saran.push('Menyusun prosedur pelaporan dan perlindungan murid sesuai Permendikdasmen Nomor 6 Tahun 2026 tentang Budaya Sekolah Aman dan Nyaman.'); }
  if (lemah('D.4.6') || lemah('D.4.7') || lemah('D.4.8')) segera.push('Segera menelusuri kondisi keamanan murid; setiap dugaan kekerasan ditangani tanpa menunggu jadwal program, sesuai ketentuan yang berlaku.');
  if (lemah('D.10.1') || lemah('D.10.2')) saran.push('Memetakan kebutuhan murid penyandang disabilitas serta murid cerdas dan bakat istimewa, lalu menerapkan pembelajaran berdiferensiasi.');
  if (lemah('E.7')) saran.push('Memprioritaskan perbaikan dan pemeliharaan fasilitas sesuai batas anggaran sarana prasarana.');
  return { kaitan, evaluasi, saran, segera };
}

function aspekVerif(S, c, pg, lj) {
  return [
      ['Indikator prioritas dipilih dari capaian Rapor Pendidikan', S.pilihan.length ? `${S.pilihan.length} indikator` : 'Belum ada'],
      ['Akar masalah teridentifikasi untuk setiap prioritas', S.pilihan.every(q => (q.akar || []).length) ? 'Lengkap' : 'Belum lengkap'],
      ['Kegiatan benahi menjawab akar masalah (RKJP)', `${S.kegiatan.length} kegiatan`],
      ['Rincian ARKAS memakai kode referensi dan SSH Kudus', c.nonSSH ? `${c.nonSSH} baris di luar SSH` : 'Sesuai'],
      ['Harga satuan tidak melebihi SSH', c.lewat ? `${c.lewat} baris melebihi` : 'Sesuai'],
      ['Rambu BOSP (buku, sarpras, honor)', !pg ? 'Pagu belum diisi' : [c.P <= .2 * pg, c.H <= c.honorMax * pg].every(Boolean) ? 'Sesuai' + (c.B < .1 * pg ? '; buku dipenuhi dari belanja rutin' : '') : 'Ada yang melebihi'],
      ['Tidak ada kegiatan yang dilarang', c.larang.length ? `${c.larang.length} baris` : 'Sesuai'],
      ['Program kerja dan rencana evaluasi', lj && (((S.lanjut || {}).kepsek || {}).prog || []).length ? 'Terisi' : 'Perlu dilengkapi']];
}
/* ================= MODEL LAPORAN ================= */
/* QR keabsahan: memuat alamat halaman cek + NPSN + kode dokumen (8 karakter awal sidik jari isi laporan yang disetujui) */
const CEK_URL = 'https://korwilcamkota.github.io/sigap-pbd/cek.html';
function qrInfo(npsn, hash) {
  const h = String(hash || '').toUpperCase(); const kode = h.slice(0, 4) + '-' + h.slice(4, 8);
  const url = `${CEK_URL}?n=${encodeURIComponent(npsn || '')}&k=${h.slice(0, 8)}`;
  let png = '', svg = '';
  if (window.qrcode) { try {
    const q = qrcode(0, 'M'); q.addData(url); q.make(); const n = q.getModuleCount(), c = 6, m = 2, sz = (n + m * 2) * c;
    const cv = document.createElement('canvas'); cv.width = cv.height = sz; const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, sz, sz); g.fillStyle = '#000';
    for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) g.fillRect((k + m) * c, (r + m) * c, c, c);
    png = cv.toDataURL('image/png'); svg = q.createSvgTag({ cellSize: 3, margin: 2, scalable: true });
  } catch (e) {} }
  return { kode, url, png, svg };
}
function model(S, lampiranSaja) {
  const g = G(); const R = S.rapor;
  /* data pengawas dari verifikasi di aplikasi pengawas (tanpa scan tanda tangan: persetujuan di akun pengawas menjadi pengesahannya);
     bila belum disetujui, nama dan NIP pengawas pembina diambil dari daftar NPSN, tanda tangan diisi tangan */
  const V = S.verif && S.verif.status === 'disetujui' ? S.verif : null;
  const Q = V ? qrInfo(S.identitas.npsn, V.hash) : null;
  const I = Object.assign({}, S.identitas, V ? { pengawas: V.nama || '', nipPengawas: V.nip || '', ttdPengawas: 'SETUJU', tglVerif: V.tgl || '', kodeDok: Q.kode, urlCek: Q.url, qrPng: Q.png, qrSvg: Q.svg } : (pb => ({ pengawas: pb, nipPengawas: (window.NIP_PENGAWAS || {})[pb] || '', ttdPengawas: '', tglVerif: '' }))(((window.SD_KOTA || {})[S.identitas.npsn] || [])[2] || ''));
  if (!R) throw new Error('Unggah Rapor terlebih dahulu.');
  const lj = LJ(); if (lj) lj.ensure();
  const c = g.hitung(); const nama = I.nama || R.nama; const ind = k => g.indByKode(k) || {};
  const secs = []; let cur; let h2i = 0;
  const sec = (o, x = {}) => { cur = Object.assign({ o, b: [] }, x); secs.push(cur); };
  const add = x => cur.b.push(x);
  const h1 = t => { h2i = 0; add({ t: 'h1', text: romBab(t), pb: !lampiranSaja && cur.b.length > 0 }); };
  const h2 = t => { t = t.replace(/^\d+(\.\d+)*\s+/, ''); add({ t: 'h2', text: lampiranSaja ? t : `${LET[h2i++]}. ${judul(t)}` }); };
  const p = (text, o = {}) => add(Object.assign({ t: 'p', text: typeof text === 'string' ? romBab(text) : text }, o));
  const list = (items, num) => items.length && add({ t: 'list', items, num });
  const tbl = (head, rows, w, o = {}) => add(Object.assign({ t: 'tbl', head, rows, w }, o));
  const pg = c.pagu;

  const idTbl = () => tbl(['Identitas', 'Keterangan'], [['Nama sekolah', nama], ['NPSN', I.npsn || '–'], ['Status', I.status === 'swasta' ? 'Swasta' : 'Negeri'], ['Jumlah murid / rombel', `${I.murid || '–'} murid / ${I.rombel || '–'} rombel`], ['Pagu BOSP Reguler', pg ? 'Rp' + rpn(pg) : '–'], ['Kepala sekolah', `${I.kepsek || '–'}${I.nipKepsek ? ' (NIP ' + I.nipKepsek + ')' : ''}`], ['Pengawas sekolah', `${I.pengawas || '–'}${I.nipPengawas ? ' (NIP ' + I.nipPengawas + ')' : ''}`], ...(I.komite ? [['Ketua komite sekolah', I.komite]] : []), ...(I.bendahara ? [['Bendahara BOS', `${I.bendahara}${I.nipBendahara ? ' (NIP ' + I.nipBendahara + ')' : ''}`]] : []), ['Sumber data', `${R.file}${R.diperbarui ? ' · ' + R.diperbarui : ''}`]], [2900, W_P - 2900], { size: 20 });
  if (lampiranSaja) {
    sec('P');
    add({ t: 'title', text: 'LAMPIRAN', size: 24 });
    add({ t: 'title', text: 'RENCANA KERJA JANGKA PENDEK (RKJP) DAN RANCANGAN ARKAS', size: 26 });
    add({ t: 'title', text: `${nama.toUpperCase()} · TAHUN ANGGARAN ${I.tahun}`, size: 24 });
    add({ t: 'title', text: `Berdasarkan Rapor Pendidikan Tahun ${R.tahun}`, size: 22, plain: true, after: 240 });
    idTbl();
  } else {
    /* halaman sampul */
    sec('C', { cover: true }); add({ t: 'cover' });
    /* bagian awal: pengesahan, kata pengantar, daftar isi (nomor halaman romawi) */
    sec('P', { num: 'roman' });
    add({ t: 'hc', text: 'LEMBAR PENGESAHAN' });
    p(`Laporan Perencanaan Berbasis Data (PBD) dan Rancangan ARKAS Tahun Anggaran ${I.tahun} ${nama} yang disusun berdasarkan Rapor Pendidikan Tahun ${R.tahun} telah diperiksa dan disahkan.`, { just: true });
    tbl(['Uraian', 'Keterangan'], [['Nama sekolah', nama], ['NPSN', I.npsn || '–'], ['Indikator prioritas', `${S.pilihan.length} indikator (${S.pilihan.map(q => q.kode).join(', ')})`], ['Kegiatan benahi', `${S.kegiatan.length} kegiatan, ${S.kegiatan.filter(k => k.biaya).length} berbiaya`], ['Anggaran kegiatan benahi', 'Rp' + rpn(c.total) + (pg ? ` (${g.fmtPct(g.pct(c.total, pg))} dari pagu Rp${rpn(pg)})` : '')]], [3200, W_P - 3200], { size: 22 });
    add({ t: 'sign' });
    add({ t: 'signOne', pos: 'C', lines: ['Mengetahui,', 'Ketua Komite Sekolah', I.komite || '(.............................)', ''] });
    /* lembar verifikasi pengawas */
    add({ t: 'hc', text: 'LEMBAR VERIFIKASI', pb: true });
    p(`Lembar ini diisi pengawas sekolah saat memverifikasi Laporan PBD dan rancangan ARKAS ${nama} Tahun Anggaran ${I.tahun}. Kolom “Hasil cek aplikasi” terisi otomatis dari data yang dimasukkan sekolah; kolom penilaian dan catatan diisi pengawas.`, { just: true });
    const vk = aspekVerif(S, c, pg, lj);
    tbl(['No', 'Aspek verifikasi', 'Hasil cek aplikasi', 'Penilaian pengawas', 'Catatan'], vk.map((r, i) => { const n = V && V.nilai ? V.nilai[i] : ''; return [i + 1, r[0], r[1], n === 'Sesuai' ? '☑ Sesuai\n☐ Perbaiki' : n === 'Perbaiki' ? '☐ Sesuai\n☑ Perbaiki' : '☐ Sesuai\n☐ Perbaiki', V && V.catatan ? V.catatan[i] || '' : '']; }), [550, 3300, 2000, 1750, W_P - 7600], { size: 18 });
    tbl(['Rekomendasi pengawas'], [[V && String(V.rekom || '').trim() ? String(V.rekom).trim() : '\n\n\n']], [W_P], { size: 20 });
    add({ t: 'signOne', pos: 'R', lines: [`${I.tempat || 'Kudus'}, ${I.tglVerif ? tglX(I.tglVerif) : '.............................'}`, 'Pengawas Sekolah', I.pengawas || '(.............................)', 'NIP ' + (I.nipPengawas || '')], ttd: 'ttdPengawas' });
    add({ t: 'hc', text: 'KATA PENGANTAR', pb: true });
    p(`Puji syukur ke hadirat Tuhan Yang Maha Esa atas limpahan rahmat-Nya sehingga Laporan Perencanaan Berbasis Data (PBD) dan Rancangan ARKAS ${nama} Tahun Anggaran ${I.tahun} dapat diselesaikan.`, { just: true, indent: true });
    p(`Laporan ini disusun berdasarkan Rapor Pendidikan Tahun ${R.tahun} sebagai dasar penyusunan Rencana Kerja Jangka Pendek (RKJP) dan Rencana Kegiatan dan Anggaran Sekolah (RKAS). Isinya meliputi profil sekolah, analisis capaian Rapor Pendidikan dan pemetaan delapan Standar Nasional Pendidikan, identifikasi masalah dan akar masalah, analisis SWOT, rekomendasi program, RKJP, rancangan ARKAS, program kerja kepala sekolah, serta evaluasi dan tindak lanjut.`, { just: true, indent: true });
    p(`Terima kasih kami sampaikan kepada pengawas sekolah, guru dan tenaga kependidikan, komite sekolah, orang tua murid, serta semua pihak yang telah berpartisipasi dalam proses refleksi dan penyusunan rencana ini.`, { just: true, indent: true });
    p(`Kami menyadari laporan ini masih memiliki kekurangan. Saran dan masukan sangat kami harapkan untuk perbaikan pada siklus perencanaan berikutnya. Semoga laporan ini bermanfaat bagi peningkatan mutu layanan pendidikan di ${nama}.`, { just: true, indent: true });
    add({ t: 'signKS' });
    add({ t: 'toc', pb: true });
    sec('P', { num: 'start' });
  }

  const rk = g.ringkas();
  if (!lampiranSaja) {
    /* BAB 1 */
    h1('BAB 1 PENDAHULUAN');
    h2('1.1 Latar belakang');
    p(`Perencanaan Berbasis Data (PBD) adalah proses menyusun rencana perbaikan layanan pendidikan berdasarkan data Rapor Pendidikan dan data lain yang dikumpulkan sekolah. Laporan ini disusun mengikuti siklus identifikasi, refleksi, dan benahi, kemudian dituangkan dalam Rencana Kerja Jangka Pendek (RKJP) dan rancangan Rencana Kegiatan dan Anggaran Sekolah (ARKAS) Tahun Anggaran ${I.tahun}.`, { just: true });
    p(`Rapor Pendidikan ${R.tahun} ${nama} memuat ${g.indSD().length} indikator jenjang SD: ${rk.Baik} berkategori Baik, ${rk.Sedang} Sedang, ${rk.Kurang} Kurang, dan ${rk['Tidak tersedia']} tidak tersedia. Data ini menjadi dasar penetapan ${S.pilihan.length} indikator prioritas yang dibenahi pada tahun anggaran ${I.tahun}.`, { just: true });
    h2('1.2 Tujuan');
    list([`Memetakan capaian mutu sekolah berdasarkan Rapor Pendidikan ${R.tahun} dan kondisi nyata sekolah.`, 'Mengidentifikasi masalah prioritas beserta akar masalahnya.', `Menyusun RKJP dan rancangan ARKAS Tahun Anggaran ${I.tahun} yang selaras dengan prioritas perbaikan.`, 'Menjadi dasar pemantauan dan evaluasi peningkatan mutu secara berkala.'], true);
    h2('1.3 Dasar hukum');
    list(['Undang-Undang Nomor 20 Tahun 2003 tentang Sistem Pendidikan Nasional.', 'Peraturan Pemerintah Nomor 57 Tahun 2021 tentang Standar Nasional Pendidikan sebagaimana telah diubah dengan Peraturan Pemerintah Nomor 4 Tahun 2022.', 'Permendikdasmen Nomor 6 Tahun 2026 tentang Budaya Sekolah Aman dan Nyaman.', 'Permendikbudristek Nomor 9 Tahun 2022 tentang Evaluasi Sistem Pendidikan oleh Pemerintah Pusat dan Pemerintah Daerah.', 'Permendikdasmen Nomor 8 Tahun 2026 tentang Petunjuk Teknis Pengelolaan Dana Bantuan Operasional Satuan Pendidikan.', 'Kode Referensi Kegiatan ARKAS 4 dan Standar Satuan Harga (SSH) Kabupaten Kudus Tahun 2027.'], true);

    /* BAB 2 */
    h1('BAB 2 PROFIL SEKOLAH');
    h2('Identitas sekolah'); idTbl();
    h2('Kondisi lingkungan dan potensi sekolah');
    const L = S.lanjut || {}; const pr = L.profil || {}; const ll = k => lj ? lj.lainList(k) : [];
    let t = `${nama} adalah sekolah dasar ${I.status === 'swasta' ? 'swasta' : 'negeri'}${I.npsn ? ' dengan NPSN ' + I.npsn : ''}${I.murid ? `, melayani ${I.murid} murid${I.rombel ? ' dalam ' + I.rombel + ' rombongan belajar' : ''}` : ''}.`;
    const lingk = (pr.lingk || []).concat(ll('lingk')); if (lingk.length) t += ` Sekolah berada di lingkungan ${daftar(lingk.map(low1))}.`;
    const ortu = [pr.ortu].filter(Boolean).concat(ll('ortu'));
    if (ortu.length) t += ortu[0] === 'Campuran' ? ' Pekerjaan orang tua murid beragam.' : ` Sebagian besar orang tua murid bekerja sebagai ${daftar(ortu.map(low1))}.`;
    p(t, { just: true });
    const ung = (pr.unggul || []).concat(ll('unggul')), fas = (pr.fasilitas || []).concat(ll('fasilitas'));
    if (ung.length) p(`Keunggulan dan program unggulan sekolah: ${daftar(ung.map(low1))}.`, { just: true });
    if (fas.length) p(`Fasilitas pendukung yang dimiliki: ${daftar(fas.map(low1))}.`, { just: true });
    if (!lingk.length && !ortu.length && !ung.length && !fas.length) p('Data lingkungan, keunggulan, dan fasilitas belum diisi sekolah pada Langkah Analisis Lanjutan.', { it: true });
    const baris = t => String(t || '').split(/\n+/).map(x => x.replace(/^\s*[-•*\d.)]+\s*/, '').trim()).filter(Boolean);
    if (I.visi || I.misi || I.tujuan) {
      h2('Visi, misi, dan tujuan sekolah');
      if (I.visi) { p([{ text: 'Visi: ', bold: true }, { text: I.visi.trim() }], { just: true }); }
      if (baris(I.misi).length) { p('Misi:', { bold: true, keepNext: true }); list(baris(I.misi), true); }
      if (baris(I.tujuan).length) { p('Tujuan:', { bold: true, keepNext: true }); list(baris(I.tujuan), true); }
    }
    if (baris(I.tim).length) {
      h2('Tim penyusun');
      tbl(['No', 'Nama', 'Jabatan dalam tim'], baris(I.tim).map((x, i) => { const m = x.split(/\s+[-–]\s+/); return [i + 1, m[0], m.slice(1).join(' – ') || '–']; }), [600, 4300, W_P - 4900], { size: 20 });
    }
    h2('Gambaran umum capaian Rapor Pendidikan');
    tbl(['Baik', 'Sedang', 'Kurang', 'Tidak tersedia', 'Skor naik', 'Skor turun'], [[rk.Baik, rk.Sedang, rk.Kurang, rk['Tidak tersedia'], rk.naik, rk.turun]], Array(6).fill(Math.floor(W_P / 6)), { size: 20, center: true });

    /* BAB 3 */
    h1('BAB 3 ANALISIS RAPOR PENDIDIKAN');
    const utama = g.indSD().filter(i => i.kode.split('.').length === 2);
    h2('3.1 Indikator utama');
    tbl(['Kode', 'Indikator', 'Capaian', `Skor ${R.tahun}`, 'Perubahan'], utama.map(i => [i.kode, i.nama, i.kategori || '–', i.skor == null ? 'Tidak tersedia' : i.skorT, i.perubahan || '–']), [800, 4200, 1300, 1400, W_P - 7700], { size: 18 });
    const lit = ind('A.1'), nm = ind('A.2');
    const prop = i => (i.proporsi || []).map(x => `${x.cap.toLowerCase()} kompetensi minimum ${x.skor}`).join(', ');
    if (lit.kode || nm.kode) {
      h2('3.2 Literasi dan numerasi');
      const sub = k => g.indSD().filter(i => i.kode.startsWith(k + '.') && i.skor != null);
      const ext = k => { const s = sub(k); if (!s.length) return ''; const lo = s.slice().sort((a, b) => a.skor - b.skor)[0], up = s.filter(i => (i.delta || 0) <= -3).sort((a, b) => a.delta - b.delta)[0]; const kc = t => t.toLowerCase().replace(/\(l(\d)\)/g, '(L$1)'); return ` Kompetensi terendah pada ${kc(lo.nama)} (${lo.skorT})${up ? `; penurunan terbesar pada ${kc(up.nama)} (turun ${Math.abs(up.delta).toLocaleString('id-ID')})` : ''}.`; };
      if (lit.kode) p(`Kemampuan literasi berkategori ${lit.kategori || '–'} (${lit.skorT}, ${lit.perubahan || 'tanpa data perubahan'}).${prop(lit) ? ' Sebaran murid: ' + prop(lit) + '.' : ''}${ext('A.1')}`, { just: true });
      if (nm.kode) p(`Kemampuan numerasi berkategori ${nm.kategori || '–'} (${nm.skorT}, ${nm.perubahan || 'tanpa data perubahan'}).${prop(nm) ? ' Sebaran murid: ' + prop(nm) + '.' : ''}${ext('A.2')}`, { just: true });
    }
    const kaih = g.indSD().filter(i => /^D\.19(\.|$)/.test(i.kode));
    if (kaih.length) {
      h2('3.3 Tujuh Kebiasaan Anak Indonesia Hebat (D.19)');
      tbl(['Kode', 'Kebiasaan', 'Capaian', 'Skor'], kaih.map(i => [i.kode, i.nama, i.kategori || '–', i.skorT]), [1100, 4300, 1700, W_P - 7100], { size: 18 });
      const lw = kaih.filter(i => i.kode !== 'D.19' && i.kategori === 'Kurang').map(i => i.nama.toLowerCase());
      if (lw.length) p(`Kebiasaan yang masih berkategori Kurang: ${daftar(lw)}. Pembiasaan ini dikuatkan melalui program sekolah dan pelibatan orang tua (lihat BAB 9).`, { just: true, before: 80 });
    }
    if (lj) {
      h2('3.4 Pemetaan pada 8 Standar Nasional Pendidikan');
      const sn = lj.snpRingkas();
      tbl(['No', 'Standar', 'Indikator Rapor', 'Status', 'Kondisi nyata'], sn.map(s => [s.idx + 1, s.n.replace('Standar ', ''), s.utama.map(i => `${i.kode} ${i.nama}: ${i.kategori || '–'}`).join('\n') || '–', s.status, s.kondisi]), [600, 1800, 4100, 1500, W_P - 8000], { size: 18 });
      sn.forEach(s => p([{ text: `${s.idx + 1}. ${s.n}. `, bold: true }, { text: s.teks }], { just: true, before: 60 }));
    }
    const so = g.sorotan();
    if (so.length) {
      h2(lj ? '3.5 Indikator yang perlu perhatian di luar rekomendasi' : '3.4 Indikator yang perlu perhatian di luar rekomendasi');
      p('Indikator berikut berkategori Kurang atau turun 10 poin atau lebih, tetapi tidak tercantum dalam Rekomendasi Prioritas Kemendikdasmen:', { just: true });
      tbl(['Kode', 'Indikator', 'Capaian', 'Skor', 'Perubahan'], so.map(i => [i.kode, i.nama, i.kategori || '–', i.skorT, i.perubahan || '–']), [1000, 4200, 1200, 1300, W_P - 7700], { size: 18 });
    }

    /* BAB 4 */
    h1('BAB 4 IDENTIFIKASI MASALAH DAN AKAR MASALAH');
    p(`Identifikasi masalah dilakukan dengan membaca Rekomendasi Prioritas Rapor Pendidikan, indikator berkategori Kurang atau menurun tajam, serta refleksi warga sekolah. Akar masalah ditelusuri hingga indikator turunan yang menjadi penyebab langsung.`, { just: true });
    tbl(['No', 'Indikator masalah', 'Akar masalah', 'Refleksi dan bukti sekolah'], S.pilihan.map((q, i) => { const x = ind(q.kode); return [i + 1, `${q.kode} ${x.nama || ''}\n${x.kategori || ''} ${x.skorT || ''}${x.delta ? '\n' + x.perubahan : ''}`, bul(q.akar.map(a => a.label)), g.istilah(q.refleksi) || '–']; }), [600, 2500, 3500, W_P - 6600], { size: 18 });
    h2('Uraian masalah dan akar masalah');
    S.pilihan.forEach(q => {
      const x = ind(q.kode); const ak = q.akar.map(a => ({ a, y: ind(kodeDari(a.label)) || {} }));
      const ada = ak.filter(o => o.y.skor != null); const lemah = ada.length > 1 ? ada.reduce((m, o) => +o.y.skor < +m.y.skor ? o : m, ada[0]) : null;
      p([{ text: `${q.kode} ${x.nama || ''}. `, bold: true }, { text: `Capaian indikator ini berada pada kategori ${lc(x.kategori || 'belum tersedia')}${x.skorT ? ` dengan skor ${x.skorT}` : ''}${ubah(x)}. ` +
        (ak.length ? `Penelusuran pada indikator turunan menunjukkan bahwa capaian tersebut berkaitan dengan ${daftar(ak.map(o => `${lc(tanpaKode(o.a.label))}${o.y.skorT ? ` (${o.y.kategori ? lc(o.y.kategori) + ', ' : ''}skor ${o.y.skorT})` : ''}`))}. ` : '') +
        (lemah ? `Akar masalah dengan capaian terendah adalah ${lc(tanpaKode(lemah.a.label))}, sehingga menjadi sasaran utama kegiatan benahi. ` : '') +
        (x.kategori === 'Kurang' ? 'Kondisi ini perlu segera ditangani karena berpengaruh langsung pada mutu layanan dan hasil belajar murid.' : x.delta != null && x.delta < 0 ? 'Penurunan ini menjadi tanda awal yang perlu dihentikan sebelum kategori capaian ikut turun.' : 'Perbaikan diarahkan agar capaian naik ke kategori berikutnya.') }], { just: true });
    });

    /* BAB 5 */
    h1('BAB 5 PRIORITAS DAN ANALISIS SWOT');
    h2('5.1 Penetapan prioritas');
    p(`Sekolah menetapkan ${S.pilihan.length} indikator sebagai prioritas perbaikan dengan pertimbangan berikut:`, { keepNext: true });
    tbl(['No', 'Indikator prioritas', 'Capaian', 'Alasan dipilih'], S.pilihan.map((q, i) => { const x = ind(q.kode); return [i + 1, `${q.kode} ${x.nama || ''}`, `${x.kategori || '–'} ${x.skorT || ''}`, g.alasanPilih(q) || '–']; }), [600, 3500, 1700, W_P - 5800], { size: 18 });
    if (lj) {
      h2('5.2 Matriks SWOT');
      const sS = lj.swotTeks('S'), sW = lj.swotTeks('W'), sO = lj.swotTeks('O'), sT = lj.swotTeks('T');
      p('Kekuatan dan kelemahan disusun dari indikator Rapor Pendidikan (kategori dan perubahan skor) serta penilaian sekolah; peluang dan ancaman ditetapkan sekolah.', { just: true, it: true });
      tbl(['Kekuatan (Strengths)', 'Kelemahan (Weaknesses)'], [[bul(sS), bul(sW)]], [W_P / 2, W_P / 2], { size: 18 });
      add({ t: 'gap' });
      tbl(['Peluang (Opportunities)', 'Ancaman (Threats)'], [[bul(sO), bul(sT)]], [W_P / 2, W_P / 2], { size: 18 });
      const pot = a => a.slice(0, 2).map(t => lc(tanpaKode(String(t).replace(/\s*\(.*\)\s*$/, ''))));
      p(`Matriks tersebut menunjukkan bahwa kekuatan sekolah terutama terletak pada ${daftar(pot(sS)) || 'capaian yang stabil'}, sedangkan kelemahan yang paling menentukan adalah ${daftar(pot(sW)) || 'indikator prioritas yang belum optimal'}. ${sO.length ? `Peluang yang dapat dimanfaatkan antara lain ${daftar(pot(sO))}` : 'Peluang dari lingkungan sekolah perlu digali lebih lanjut'}${sT.length ? `, sementara ancaman yang perlu diantisipasi adalah ${daftar(pot(sT))}.` : '.'} Karena prioritas perbaikan berangkat dari kelemahan, strategi WO (memanfaatkan peluang untuk menutup kelemahan) menjadi arah utama, didukung strategi SO untuk mempertahankan capaian yang sudah baik.`, { just: true, before: 120 });
      h2('5.3 Strategi');
      const st = lj.strategi();
      tbl(['Strategi', 'Uraian'], [['SO (kekuatan–peluang)', bul(st.SO)], ['WO (kelemahan–peluang)', bul(st.WO)], ['ST (kekuatan–ancaman)', bul(st.ST)], ['WT (kelemahan–ancaman)', bul(st.WT)]], [2300, W_P - 2300], { size: 18 });
    }

    /* BAB 6 */
    h1('BAB 6 REKOMENDASI PROGRAM');
    p('Setiap indikator prioritas dijabarkan menjadi program/kegiatan benahi dengan target dan alat ukur keberhasilan. Rincian pelaksanaan tercantum pada RKJP (BAB 7) dan pembiayaannya pada rancangan ARKAS (BAB 8).', { just: true });
    if (lj) tbl(['No', 'Prioritas', 'Program/kegiatan benahi', 'Target', 'Alat ukur', 'Penanggung jawab / waktu'], lj.rekRows().map((r, i) => [i + 1, `${r.p.kode} ${r.x.nama || ''}`, bul(r.keg), bul(r.target), bul(r.ukur), [r.pj, r.waktu].filter(Boolean).join('\n') || '–']), [600, 1600, 2600, 1550, 1550, W_P - 7900], { size: 17 });

    h2('Keterkaitan akar masalah dengan kegiatan benahi');
    tbl(['Prioritas', 'Akar masalah', 'Kegiatan benahi', 'Catatan kesesuaian'], analisis(S, c).kaitan, [1700, 2500, 3200, W_P - 7400], { size: 18 });
    const perP = S.pilihan.map(q => { const kg = S.kegiatan.filter(k => k.pilihanId === q.id); return { q, b: S.arkas.filter(a => kg.some(k => k.id === a.kegiatanId)).reduce((t, a) => t + g.num(a.jumlah) * g.num(a.harga), 0) }; }).filter(o => o.b);
    if (c.semua && perP.length) {
      const asp = [1, 2, 3].filter(n => c.perAspek[n]).map(n => `${lc(String(g.ASPEK[n]).replace(/^\d+\.\s*/, ''))} ${g.fmtPct(g.pct(c.perAspek[n], c.total))}`);
      p(`Anggaran kegiatan benahi sebesar Rp${rpn(c.semua)} terbagi untuk ${daftar(perP.map(o => `${o.q.kode} Rp${rpn(o.b)} (${g.fmtPct(g.pct(o.b, c.semua))})`))}.${c.total ? ` Bagian yang bersumber dari BOS Reguler${pg ? ` (${g.fmtPct(g.pct(c.total, pg))} dari pagu)` : ''} terbagi menurut aspek perencanaan: ${daftar(asp)}; ${g.fmtPct(g.pct(c.sem1, c.total))} dibelanjakan pada semester 1 dan ${g.fmtPct(g.pct(c.sem2, c.total))} pada semester 2.` : ''}`, { just: true, before: 120 });
    }

  }

  /* RKJP & ARKAS (lanskap) */
  sec('L');
  h1(lampiranSaja ? 'A. RENCANA KERJA JANGKA PENDEK (RKJP)' : 'BAB 7 RENCANA KERJA JANGKA PENDEK (RKJP)');
  const rkjpRows = []; let no = 0;
  S.pilihan.forEach(q => {
    const x = ind(q.kode); rkjpRows.push({ group: `${q.kode} ${x.nama || ''} (${x.kategori || ''} ${x.skorT || ''})` });
    S.kegiatan.filter(k => k.pilihanId === q.id).forEach(k => { const ak = q.akar.find(a => a.id === k.akarId); rkjpRows.push([++no, ak ? ak.label : q.akar.map(a => a.label).join('; '), g.istilah(k.nama), g.istilah(k.implementasi) || '–', k.biaya ? 'Ya' : 'Tidak', g.ASPEK[k.aspek] || '', k.pj || '–', k.waktu || '–']); });
  });
  const wj = S.kegiatan.filter(k => k.wajib);
  if (wj.length) { rkjpRows.push({ group: 'Kegiatan wajib rambu BOSP (belanja buku minimal 10%)' }); wj.forEach(k => rkjpRows.push([++no, 'Rambu BOSP: belanja buku minimal 10% dana BOSP', g.istilah(k.nama), g.istilah(k.implementasi) || '–', k.biaya ? 'Ya' : 'Tidak', g.ASPEK[k.aspek] || '', k.pj || '–', k.waktu || '–'])); }
  tbl(['No', 'Akar masalah', 'Kegiatan benahi', 'Penjelasan implementasi', 'Biaya?', 'Aspek perencanaan', 'Penanggung jawab', 'Waktu'], rkjpRows, [560, 2200, 2800, 2900, 950, 1850, 1600, W_L - 12860], { size: 17 });

  h1(lampiranSaja ? 'B. RANCANGAN ARKAS' : 'BAB 8 RANCANGAN ARKAS');
  if (!lampiranSaja) h2('8.1 Rincian kegiatan dan anggaran');
  p('Urutan kolom mengikuti isian Kertas Kerja ARKAS 4. Uraian, satuan, harga maksimal, dan kode rekening mengacu pada SSH Kabupaten Kudus 2027. Baris berlatar kuning perlu diperiksa: harga perkiraan atau melebihi batas SSH.', { size: 19, it: true });
  const aRows = []; no = 0;
  [1, 2, 3].forEach(asp => {
    const ks = S.kegiatan.filter(k => k.biaya && (k.aspek || 1) === asp); const rows = S.arkas.filter(a => ks.some(k => k.id === a.kegiatanId));
    if (!rows.length) return;
    aRows.push({ group: g.ASPEK[asp] }); let sub = 0;
    ks.forEach(k => { const ar = S.arkas.filter(a => a.kegiatanId === k.id); if (ar.length) aRows.push({ group: 'Kegiatan benahi: ' + pendekK(g.istilah(k.nama)), sub: true }); ar.forEach((a, j) => { const t = g.num(a.jumlah) * g.num(a.harga); sub += t; aRows.push({ cells: [++no, a.kode, (D.codes[a.kode] || {}).u || '', a.uraian, a.bulan, a.jumlah, a.satuan, rpn(g.num(a.harga)) + (a.est ? '*' : '') + (a.max && g.num(a.harga) > a.max ? ' (>SSH)' : ''), rpn(t), (a.jenis === 'M' ? 'Modal' : 'Barang/Jasa') + (a.rek ? '\n' + a.rek : '') + (g.rambuKode(a.kode) ? '\n(' + RAMBU_T[g.rambuKode(a.kode)] + ')' : '') + (g.isKonsumsi(a) ? '\n(Konsumsi' + (a.syaratOK ? ', syarat ✓' : ', syarat belum dicentang') + ')' : '') + (g.isBOS(a) ? '' : '\nSumber: ' + a.sumber)], est: a.est || (a.max && g.num(a.harga) > a.max) }); }); });
    aRows.push({ cells: ['', 'Subtotal ' + g.ASPEK[asp], '', '', '', '', '', '', rpn(sub), ''], bold: true, fill: SOFT });
  });
  aRows.push({ cells: ['', 'TOTAL KEGIATAN BENAHI', '', '', '', '', '', '', rpn(c.semua), ''], bold: true, fill: HEAD });
  tbl(['No', 'Kode', 'Kegiatan ARKAS', 'Uraian', 'Bulan', 'Jml', 'Satuan', 'Harga satuan (Rp)', 'Total (Rp)', 'Jenis belanja / rekening'], aRows, [560, 1250, 2100, 2450, 1200, 650, 1100, 1500, 1600, W_L - 12410], { size: 16, right: [5, 7, 8], estCol: 7 });

  /* penutup (potret) */
  sec('P');
  if (c.nonBOS) {
    if (lampiranSaja) h1('C. RENCANA ANGGARAN PER SUMBER DANA'); else h2('Rencana anggaran per sumber dana');
    const sd = [['BOS Reguler', c.total], ...Object.entries(c.perSumber)];
    tbl(['No', 'Sumber dana', 'Jumlah (Rp)', 'Persentase'], [...sd.map((x, i) => [i + 1, x[0], rpn(x[1]), g.fmtPct(g.pct(x[1], c.semua))]), { cells: ['', 'Jumlah', rpn(c.semua), '100%'], bold: true, fill: SOFT }], [600, 3600, 2000, W_P - 6200], { size: 20, right: [2, 3] });
    p('Rambu BOSP di bawah ini hanya menghitung belanja yang bersumber dari BOS Reguler.', { it: true, size: 19 });
    add({ t: 'gap' });
  }
  if (lampiranSaja) h1((c.nonBOS ? 'D' : 'C') + '. PEMENUHAN RAMBU BOSP'); else h2('Pemenuhan rambu BOSP');
  const pp = v => pg ? g.fmtPct(g.pct(v, pg)) : '–'; const st = (ok, t) => ok ? 'Sesuai' : t;
  tbl(['Aturan', 'Batas', 'Rencana dari kegiatan benahi', 'Persentase', 'Keterangan'], [
    ['Penyediaan buku', 'Minimal 10%', 'Rp' + rpn(c.B), pp(c.B), !pg ? '–' : c.B >= .1 * pg ? 'Sudah memenuhi' : 'Kurang Rp' + rpn(.1 * pg - c.B) + ', dipenuhi dari belanja buku rutin'],
    ['Pemeliharaan sarpras', 'Maksimal 20%', 'Rp' + rpn(c.P), pp(c.P), !pg ? '–' : st(c.P <= .2 * pg, 'Melebihi batas') + '; sisa ruang Rp' + rpn(Math.max(0, .2 * pg - c.P))],
    ['Pembayaran honor', `Maksimal ${c.honorMax * 100}%`, 'Rp' + rpn(c.H), pp(c.H), !pg ? '–' : st(c.H <= c.honorMax * pg, 'Melebihi batas') + '; sisa ruang Rp' + rpn(Math.max(0, c.honorMax * pg - c.H))],
    ...(c.konsumsi ? [['Konsumsi (syarat ketat)', 'Tanpa batas %', 'Rp' + rpn(c.konsumsiRp), pp(c.konsumsiRp), (c.konsumsiBelum ? c.konsumsiBelum + ' baris belum memenuhi syarat' : 'Semua baris memenuhi syarat') + '; hanya pelatihan/IHT, rapat bersama komite, atau pertemuan orang tua']] : []),
    ['Total kegiatan benahi', 'Pagu Rp' + (pg ? rpn(pg) : '–'), 'Rp' + rpn(c.total), pp(c.total), pg ? 'Sisa Rp' + rpn(pg - c.total) + ' untuk belanja operasional rutin' : '–']
  ], [1900, 1500, 2000, 1650, W_P - 7050], { size: 18 });
  add({ t: 'gap' });
  p(`Rencana per tahap penyaluran: Januari–Juni Rp${rpn(c.sem1)} dan Juli–Desember Rp${rpn(c.sem2)}. Penyaluran tahap 2 mensyaratkan dana tahap 1 telah digunakan paling sedikit 50%.`, { just: true });
  if (S.arkas.some(a => g.rambuKode(a.kode) === 'H')) { const h = S.honorCek; p(`Syarat penerima honor (Pasal 43): bukan ASN ${h.asn ? '✓' : '–'}, tercatat di Dapodik ${h.dapodik ? '✓' : '–'}, memiliki NUPTK ${h.nuptk ? '✓' : '–'}, belum menerima tunjangan profesi ${h.tpg ? '✓' : '–'}.`, { just: true }); }

  if (!lampiranSaja) {
    /* BAB 9 */
    h1('BAB 9 PROGRAM KERJA KEPALA SEKOLAH');
    if (lj) {
      const kr = lj.kepsekRows();
      h2('9.1 Program prioritas kepala sekolah');
      if (kr.length) { p(`Kepala sekolah menetapkan ${kr.length} program kerja yang mengawal pelaksanaan rencana peningkatan mutu:`, { keepNext: true }); tbl(['No', 'Program', 'Indikator acuan', 'Kegiatan RKJP terkait', 'Waktu'], kr.map((r, i) => [i + 1, r.n, r.ind.join('\n') || '–', bul(r.keg.slice(0, 4)), r.waktu]), [600, 2000, 2500, W_P - 6500, 1400], { size: 17 }); }
      else p('Program kerja kepala sekolah belum dipilih.', { it: true });
      const kh = lj.kaihRows();
      h2('9.2 Program pembiasaan 7 Kebiasaan Anak Indonesia Hebat');
      if (kh.length) { tbl(['No', 'Program pembiasaan', 'Kebiasaan sasaran dan capaian Rapor'], kh.map((r, i) => [i + 1, r.n, r.sasaran]), [600, 3300, W_P - 3900], { size: 18 }); p('Program pembiasaan dilaksanakan sepanjang tahun, dipantau melalui jurnal kebiasaan, dan melibatkan orang tua agar kebiasaan berlanjut di rumah.', { just: true, before: 80 }); }
      else p('Program pembiasaan belum dipilih.', { it: true });
    }

    /* BAB 10 */
    h1('BAB 10 KESIMPULAN, EVALUASI, SARAN, DAN TINDAK LANJUT');
    h2('10.1 Kesimpulan');
    const nBiaya = S.kegiatan.filter(k => k.biaya).length;
    p(`Berdasarkan Rapor Pendidikan ${R.tahun}, ${nama} menetapkan ${S.pilihan.length} indikator prioritas (${S.pilihan.map(q => q.kode).join(', ')}) dengan ${S.kegiatan.length} kegiatan benahi, ${nBiaya} di antaranya membutuhkan biaya sebesar Rp${rpn(c.total)}${pg ? ' (' + g.fmtPct(g.pct(c.total, pg)) + ' dari pagu BOSP)' : ''}. Rencana ini mencakup aspek pembelajaran (Rp${rpn(c.perAspek[1])}), pengembangan kompetensi PTK (Rp${rpn(c.perAspek[2])}), dan pengelolaan sumber daya (Rp${rpn(c.perAspek[3])}).`, { just: true });
    if (lj) {
      const sn = lj.snpRingkas(); const hit = {}; sn.forEach(s => { hit[s.status] = (hit[s.status] || []).concat(s.n.replace('Standar ', '')); });
      const part = ['Baik', 'Perlu penguatan', 'Perlu perbaikan', 'Data tidak tersedia'].filter(k => hit[k]).map(k => `${k.toLowerCase()}: ${hit[k].length} standar (${hit[k].join(', ')})`);
      p(`Pemetaan pada delapan Standar Nasional Pendidikan menunjukkan status ${part.join('; ')}.`, { just: true });
    }
    h2('10.2 Evaluasi perencanaan');
    const an = analisis(S, c);
    list(an.evaluasi);
    p('Evaluasi dilakukan setiap akhir semester dengan alat ukur yang ditetapkan pada BAB 6. Hasil evaluasi dibahas bersama guru dan komite untuk menyesuaikan kegiatan pada semester berikutnya, dan dampaknya dibandingkan dengan capaian Rapor Pendidikan tahun berikutnya.', { just: true });
    h2('10.3 Saran');
    list([...an.saran, ...(lj ? lj.saranTeks() : [])], true);
    h2('10.4 Tindak lanjut');
    list([...an.segera, 'Menyosialisasikan hasil PBD, RKJP, dan rancangan anggaran kepada guru, tenaga kependidikan, dan komite sekolah dalam rapat penyusunan RKAS.',
      'Menyesuaikan harga satuan dengan Standar Satuan Harga Kabupaten Kudus dan melengkapi belanja operasional rutin hingga seluruh pagu teranggarkan.',
      'Bendahara menginput kegiatan ke Kertas Kerja ARKAS 4 sesuai kode referensi, rekening belanja, dan bulan pelaksanaan.',
      'Kepala sekolah memantau pelaksanaan kegiatan benahi melalui observasi kelas, refleksi guru, dan bukti hasil belajar murid.',
      'Pengawas sekolah melakukan pemantauan, penilaian, dan pembinaan (3P) atas pelaksanaan rencana.',
      'Mengevaluasi dampak kegiatan dengan membandingkan capaian pada Rapor Pendidikan tahun berikutnya.'], true);
    h2('10.5 Rencana monitoring dan evaluasi');
    p('Pelaksanaan RKJP dipantau dalam tiga tahap. Kolom realisasi dan catatan diisi sekolah pada saat monitoring.', { just: true });
    tbl(['Tahap', 'Waktu', 'Fokus monitoring', 'Realisasi', 'Catatan / tindak lanjut'], [
      ['Tahap 1', 'Maret–April', 'Kesiapan pelaksanaan kegiatan benahi, penyerapan dana tahap 1, dan perubahan awal praktik pembelajaran', '', ''],
      ['Tahap 2', 'Juli–Agustus', 'Ketercapaian kegiatan semester 1, penggunaan dana tahap 1 minimal 50%, dan penyesuaian rencana semester 2', '', ''],
      ['Tahap 3', 'November–Desember', 'Ketercapaian target tahunan, bukti hasil belajar murid, dan bahan PBD tahun berikutnya', '', '']], [1050, 1450, 3200, 1500, W_P - 7200], { size: 18 });
    const ubA = g.indSD().filter(i => i.delta != null && Math.abs(i.delta) >= 3);
    const ub = [...ubA.filter(i => i.delta < 0).sort((a, b) => a.delta - b.delta).slice(0, 8), ...ubA.filter(i => i.delta > 0).sort((a, b) => b.delta - a.delta).slice(0, 8)];
    if (ub.length) {
      p(`Sebagai bahan evaluasi awal, ${ubA.length} indikator berubah sedikitnya 3 poin dibandingkan Rapor Pendidikan tahun sebelumnya. Tabel berikut memuat paling banyak delapan penurunan dan delapan kenaikan terbesar:`, { just: true, keepNext: true, before: 80 });
      tbl(['No', 'Indikator', 'Skor lalu', `Skor ${R.tahun}`, 'Perubahan'], ub.map((i, n) => [n + 1, `${i.kode} ${i.nama}`, i.skorLalu || '–', i.skorT || '–', (i.delta > 0 ? '+' : '') + String(Math.round(i.delta * 100) / 100).replace('.', ',')]), [650, 4300, 1300, 1300, W_P - 7550], { size: 18 });
      const naik = ubA.filter(i => i.delta > 0).sort((a, b) => b.delta - a.delta), turun = ubA.filter(i => i.delta < 0).sort((a, b) => a.delta - b.delta);
      if (turun.length) p(`Penurunan terjadi pada ${turun.length} indikator, terbesar pada ${daftar(turun.slice(0, 3).map(i => low1(i.nama)))}. Indikator yang turun dan belum menjadi prioritas tetap dipantau agar tidak berlanjut pada tahun berikutnya.`, { just: true });
      if (naik.length) p(`Kenaikan terjadi pada ${naik.length} indikator, antara lain ${daftar(naik.slice(0, 3).map(i => low1(i.nama)))}. Praktik baik yang mendorong kenaikan ini perlu dipertahankan dan dibagikan kepada seluruh guru.`, { just: true });
    }
  }
  if (!lampiranSaja) {
    add({ t: 'hc', text: 'GLOSARIUM', pb: true });
    tbl(['Istilah', 'Pengertian'], [
      ['ARKAS', 'Aplikasi Rencana Kegiatan dan Anggaran Sekolah, tempat sekolah menyusun dan melaporkan penggunaan dana BOSP.'],
      ['BOSP', 'Bantuan Operasional Satuan Pendidikan, dana pemerintah untuk biaya operasional sekolah.'],
      ['Indikator prioritas', 'Indikator Rapor Pendidikan yang dipilih sekolah untuk dibenahi pada tahun anggaran berjalan.'],
      ['Kegiatan benahi', 'Kegiatan yang dirancang untuk mengatasi akar masalah indikator prioritas.'],
      ['PBD', 'Perencanaan Berbasis Data, siklus identifikasi, refleksi, dan benahi berdasarkan Rapor Pendidikan.'],
      ['Rapor Pendidikan', 'Laporan hasil evaluasi sistem pendidikan yang memuat capaian satuan pendidikan.'],
      ['RKAS', 'Rencana Kegiatan dan Anggaran Sekolah untuk satu tahun anggaran.'],
      ['RKJP', 'Rencana Kerja Jangka Pendek, rencana kerja satu tahun hasil PBD.'],
      ['SNP', 'Standar Nasional Pendidikan, kriteria minimal sistem pendidikan.'],
      ['SSH', 'Standar Satuan Harga, batas harga barang dan jasa yang ditetapkan pemerintah daerah.']], [2000, W_P - 2000], { size: 20 });
    add({ t: 'hc', text: 'DAFTAR PUSTAKA', pb: true });
    list(['Kementerian Pendidikan Dasar dan Menengah. (2026). Peraturan Menteri Pendidikan Dasar dan Menengah Nomor 8 Tahun 2026 tentang Petunjuk Teknis Pengelolaan Dana Bantuan Operasional Satuan Pendidikan. Jakarta: Kemendikdasmen.',
      'Kementerian Pendidikan, Kebudayaan, Riset, dan Teknologi. (2022). Peraturan Menteri Nomor 9 Tahun 2022 tentang Evaluasi Sistem Pendidikan oleh Pemerintah Pusat dan Pemerintah Daerah. Jakarta: Kemendikbudristek.',
      `Kementerian Pendidikan Dasar dan Menengah. (${R.tahun}). Rapor Pendidikan ${nama} Tahun ${R.tahun}. Jakarta: Kemendikdasmen.`,
      'Kementerian Pendidikan Dasar dan Menengah. (2026). Peraturan Menteri Pendidikan Dasar dan Menengah Nomor 6 Tahun 2026 tentang Budaya Sekolah Aman dan Nyaman. Jakarta: Kemendikdasmen.',
      'Pemerintah Kabupaten Kudus. (2026). Standar Satuan Harga Kabupaten Kudus Tahun Anggaran 2027. Kudus: Pemerintah Kabupaten Kudus.',
      'Republik Indonesia. (2021). Peraturan Pemerintah Nomor 57 Tahun 2021 tentang Standar Nasional Pendidikan. Jakarta: Sekretariat Negara.'], false);
  }
  if (lampiranSaja) add({ t: 'sign' });
  return { secs, nama, I, judul: (lampiranSaja ? 'RKJP dan ARKAS ' : 'Laporan PBD ') + nama };
}

/* ================= RENDER WORD ================= */
async function laporan(S, lampiranSaja) {
  await window.muatLib();
  const X = window.docx; const md = model(S, lampiranSaja); const { I, nama } = md; const R = S.rapor;
  const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, ShadingType, AlignmentType, BorderStyle, PageOrientation, Footer, PageNumber, NumberFormat, HeadingLevel, ImageRun, LevelFormat, VerticalAlign, Bookmark, PageReference, TabStopType, LeaderType } = X;
  const heads = []; md.secs.forEach(s => s.b.forEach(b => { if (b.t === 'h1' || b.t === 'h2' || b.t === 'hc') { b.bm = 'bab' + heads.length; heads.push(b); } }));
  const hrun = (b, sz) => {
    const m = b.t === 'h1' && String(b.text).match(/^(BAB [IVX]+) (.+)$/);
    const rs = m ? [run(m[1], { size: sz, bold: true }), new TextRun({ text: m[2], break: 1, font: F, size: sz, bold: true })] : [run(b.text, { size: sz, bold: true })];
    return b.bm ? [new Bookmark({ id: b.bm, children: rs })] : rs;
  };
  const B = { style: BorderStyle.SINGLE, size: 4, color: '666666' }; const borders = { top: B, bottom: B, left: B, right: B };
  const run = (t, o = {}) => new TextRun({ text: String(t == null ? '' : t), font: F, size: o.size > 24 ? o.size : 24, bold: o.bold, italics: o.it, color: o.color, underline: o.underline ? {} : undefined });
  const cell = (t, w, o = {}) => new TableCell({ borders, width: { size: Math.round(w), type: WidthType.DXA }, columnSpan: o.span, verticalAlign: VerticalAlign.TOP, shading: o.fill ? { fill: o.fill, type: ShadingType.CLEAR, color: 'auto' } : undefined, margins: { top: 40, bottom: 40, left: 80, right: 80 },
    children: String(t == null ? '' : t).split('\n').map(line => new Paragraph({ children: [run(line, { size: o.size, bold: o.bold })], alignment: o.right ? AlignmentType.RIGHT : o.center ? AlignmentType.CENTER : undefined, spacing: { after: 0, line: 240 } })) });
  const C = AlignmentType.CENTER;
  const cp = (t, o = {}) => new Paragraph({ alignment: C, children: [run(t, o)], spacing: { before: o.before || 0, after: o.after || 0 } });
  const img = async (u, h, maxW) => { const s = await imgSize(u); const w = Math.min(maxW, Math.round(s.w / s.h * h)); return new ImageRun({ data: dataURLtoBytes(u), type: /png/.test(u.slice(0, 30)) ? 'png' : 'jpg', transformation: { width: w, height: Math.round(w / (s.w / s.h)) } }); };
  const sig = async u => u === 'SETUJU' ? [...(I.qrPng ? [new Paragraph({ alignment: C, spacing: { before: 80, after: 0 }, children: [await img(I.qrPng, 80, 80)] })] : []), new Paragraph({ alignment: C, spacing: { before: 40, after: 0 }, children: [run('✓ Disetujui secara elektronik', { italics: true, size: 18 })] }), new Paragraph({ alignment: C, spacing: { before: 0, after: 0 }, children: [run('melalui aplikasi SIGAP PBD', { italics: true, size: 18 })] }), new Paragraph({ alignment: C, spacing: { before: 0, after: 120 }, children: [run('Kode dokumen: ' + (I.kodeDok || ''), { size: 18 })] })] : u ? [new Paragraph({ alignment: C, children: [await img(u, 70, 200)] })] : [new Paragraph({ children: [], spacing: { before: 1000 } })];
  const noB = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' }; const nb = { top: noB, bottom: noB, left: noB, right: noB };
  const sc = (lines, im, w) => new TableCell({ borders: nb, width: { size: w, type: WidthType.DXA }, children: [...lines.slice(0, 2).map(t => new Paragraph({ alignment: C, children: [run(t)], spacing: { after: 0 } })), ...im, ...lines.slice(2).map((t, i) => new Paragraph({ alignment: C, children: [run(t, { bold: i === 0, underline: i === 0 })], spacing: { after: 0 } }))] });
  const tempatTgl = `${I.tempat || 'Kudus'}, ${tgl(I.tanggal)}`;
  let inst = 0;
  const conv = async (blk, o, last) => {
    const AWd = AW[o === 'L' ? 'L' : 'P'];
    switch (blk.t) {
      case 'cover': {
        const th = (I.tanggal ? new Date(I.tanggal + 'T00:00:00') : new Date()).getFullYear();
        const G = I.logo ? 2080 : 4100; // jarak antarblok agar sampul terisi seimbang
        const out = [cp('LAPORAN', { size: 32, bold: true, before: 400 }), cp('PERENCANAAN BERBASIS DATA (PBD)', { size: 32, bold: true }), cp('DAN RANCANGAN ARKAS', { size: 32, bold: true }), cp(`TAHUN ANGGARAN ${I.tahun}`, { size: 32, bold: true, after: 200 }), cp(`Berdasarkan Rapor Pendidikan Tahun ${R.tahun}`, { size: 24, it: true, after: G })];
        if (I.logo) out.push(new Paragraph({ alignment: C, children: [await img(I.logo, 170, 220)], spacing: { after: G } }));
        out.push(cp('Disusun oleh:', { size: 24, after: 120 }), cp(nama.toUpperCase(), { size: 28, bold: true }), cp(I.npsn ? `NPSN ${I.npsn}` : ' ', { size: 24, after: G }));
        out.push(cp(nama.toUpperCase(), { size: 28, bold: true }), cp('DINAS PENDIDIKAN, KEPEMUDAAN DAN OLAHRAGA', { size: 28, bold: true }), cp(`KECAMATAN ${(I.kecamatan || 'Kota').toUpperCase()}, KABUPATEN ${(I.tempat || 'Kudus').toUpperCase()}`, { size: 28, bold: true }), cp(String(th), { size: 28, bold: true }));
        return out;
      }
      case 'title': return [new Paragraph({ alignment: C, children: [run(blk.text, { size: blk.size, bold: !blk.plain })], spacing: { after: blk.after || 0 } })];
      case 'hc': return [new Paragraph({ heading: HeadingLevel.HEADING_1, alignment: C, pageBreakBefore: !!blk.pb, children: hrun(blk, 28), spacing: { before: 0, after: 360 } })];
      case 'h1': return [new Paragraph({ heading: HeadingLevel.HEADING_1, alignment: C, pageBreakBefore: !!blk.pb, children: hrun(blk, 28), spacing: { before: 0, after: 360 }, keepNext: true })];
      case 'h2': return [new Paragraph({ heading: HeadingLevel.HEADING_2, children: hrun(blk, 24), spacing: { before: 240, after: 120 }, keepNext: true })];
      case 'gap': return [new Paragraph({ children: [], spacing: { after: 80 } })];
      case 'p': return [new Paragraph({ children: Array.isArray(blk.text) ? blk.text.map(r => run(r.text, { bold: r.bold })) : [run(blk.text, { size: blk.size, bold: blk.bold, it: blk.it })], alignment: blk.just ? AlignmentType.JUSTIFIED : undefined, indent: blk.indent ? { firstLine: 567 } : undefined, spacing: { before: blk.before || 0, after: blk.after == null ? 120 : blk.after, line: 360 }, keepNext: blk.keepNext })];
      case 'list': { const k = ++inst; return blk.items.map(t => new Paragraph({ children: [run(t)], numbering: { reference: blk.num ? 'n' : 'b', level: 0, instance: k }, alignment: AlignmentType.JUSTIFIED, spacing: { after: 60, line: 360 } })); }
      case 'toc': return [new Paragraph({ alignment: C, pageBreakBefore: !!blk.pb, children: [run('DAFTAR ISI', { size: 28, bold: true })], spacing: { after: 360 } }), ...heads.map(h => new Paragraph({ style: 'Isi', tabStops: [{ type: TabStopType.RIGHT, position: AW.P - 10, leader: LeaderType.DOT }], indent: h.t === 'h2' ? { left: 400 } : undefined, spacing: { before: h.t === 'h2' ? 0 : 100, after: 40 }, children: [run(h.text + '\t', { size: 24, bold: h.t !== 'h2' }), new PageReference(h.bm)] }))];
      case 'tbl': {
        const k = AWd / blk.w.reduce((a, b) => a + b, 0); const w = blk.w.map(x => Math.round(x * k)); const total = w.reduce((a, b) => a + b, 0); const sz = Math.max(18, blk.size || 20);
        const trs = [new TableRow({ tableHeader: true, cantSplit: true, children: blk.head.map((h, i) => cell(h, w[i], { fill: HEAD, bold: true, size: sz, center: true })) })];
        blk.rows.forEach(r => {
          if (r.group) { trs.push(new TableRow({ cantSplit: true, children: [cell(r.group, total, { span: w.length, fill: r.sub ? undefined : SOFT, bold: !r.sub, size: sz })] })); return; }
          const cells = r.cells || r; trs.push(new TableRow({ cantSplit: true, children: cells.map((v, i) => cell(v, w[i], { size: sz, center: blk.center, right: (blk.right || []).includes(i), bold: r.cells ? r.bold : false, fill: (r.est && blk.estCol === i) ? EST : (r.cells ? r.fill : undefined) })) }));
        });
        const tb = new Table({ width: { size: total, type: WidthType.DXA }, columnWidths: w, rows: trs });
        return last ? [tb] : [tb, new Paragraph({ children: [run('', { size: 2 })], spacing: { before: 0, after: 100, line: 20, lineRule: 'exact' } })];
      }
      case 'sign': {
        const W = AW.P / 2;
        return [new Paragraph({ children: [], spacing: { before: 240, after: 0 }, keepNext: true }),
          new Paragraph({ alignment: AlignmentType.RIGHT, children: [run(tempatTgl)], keepNext: true, spacing: { after: 120 } }),
          new Table({ width: { size: AW.P, type: WidthType.DXA }, columnWidths: [W, W], rows: [new TableRow({ cantSplit: true, children: [sc(['Mengetahui,', 'Pengawas Sekolah', I.pengawas || '(.............................)', 'NIP ' + (I.nipPengawas || '')], await sig(I.ttdPengawas), W), sc(['', 'Kepala Sekolah', I.kepsek || '(.............................)', 'NIP ' + (I.nipKepsek || '')], await sig(I.ttdKepsek), W)] })] })];
      }
      case 'signOne': {
        const W = AW.P / 2; const im = blk.ttd ? await sig(I[blk.ttd]) : [new Paragraph({ children: [], spacing: { before: 900 } })];
        const cel = sc(blk.lines.filter((x, i) => i < 3 || x), im, blk.pos === 'C' ? AW.P : W);
        const kos = new TableCell({ borders: nb, width: { size: W, type: WidthType.DXA }, children: [new Paragraph({ children: [] })] });
        return [new Paragraph({ children: [], spacing: { before: 240 }, keepNext: true }), new Table({ width: { size: AW.P, type: WidthType.DXA }, columnWidths: blk.pos === 'C' ? [AW.P] : [W, W], rows: [new TableRow({ cantSplit: true, children: blk.pos === 'C' ? [cel] : [kos, cel] })] })];
      }
      case 'signKS': {
        const W = AW.P / 2;
        return [new Paragraph({ children: [], spacing: { before: 240 } }), new Table({ width: { size: AW.P, type: WidthType.DXA }, columnWidths: [W, W], rows: [new TableRow({ cantSplit: true, children: [new TableCell({ borders: nb, width: { size: W, type: WidthType.DXA }, children: [new Paragraph({ children: [] })] }), sc([tempatTgl, 'Kepala Sekolah', I.kepsek || '(.............................)', 'NIP ' + (I.nipKepsek || '')], await sig(I.ttdKepsek), W)] })] })];
      }
    }
    return [];
  };
  const footer = new Footer({ children: [new Paragraph({ style: 'Isi', alignment: C, children: [new TextRun({ children: [PageNumber.CURRENT], font: F, size: 24 })] })] });
  const sections = [];
  for (const s of md.secs) {
    const ch = []; for (let i = 0; i < s.b.length; i++) ch.push(...await conv(s.b[i], s.o, i === s.b.length - 1));
    const page = s.o === 'L' ? { size: { width: A4.w, height: A4.h, orientation: PageOrientation.LANDSCAPE }, margin: ML } : { size: { width: A4.w, height: A4.h }, margin: MP };
    if (s.num === 'roman') page.pageNumbers = { start: 1, formatType: NumberFormat.LOWER_ROMAN };
    if (s.num === 'start') page.pageNumbers = { start: 1, formatType: NumberFormat.DECIMAL };
    sections.push({ properties: { page }, footers: s.cover ? undefined : { default: footer }, children: ch });
  }
  const doc = new Document({
    creator: 'SIGAP PBD', title: md.judul, features: { updateFields: !lampiranSaja },
    styles: { default: { document: { run: { font: F, size: 2 } } }, paragraphStyles: [
      { id: 'Isi', name: 'Isi', basedOn: 'Normal', run: { font: F, size: 24 } },
      { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: F, size: 28, bold: true, color: '000000' }, paragraph: { spacing: { before: 0, after: 360 }, keepNext: true, outlineLevel: 0 } },
      { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: F, size: 24, bold: true, color: '000000' }, paragraph: { spacing: { before: 240, after: 120 }, keepNext: true, outlineLevel: 1 } }] },
    numbering: { config: [
      { reference: 'n', levels: [{ level: 0, format: LevelFormat.DECIMAL, text: '%1.', alignment: AlignmentType.LEFT, style: { run: { font: F, size: 24 }, paragraph: { indent: { left: 480, hanging: 360 } } } }] },
      { reference: 'b', levels: [{ level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT, style: { run: { font: F, size: 24 }, paragraph: { indent: { left: 480, hanging: 360 } } } }] }] },
    sections
  });
  const blob = await Packer.toBlob(doc);
  G().unduh(blob, `${lampiranSaja ? 'RKJP dan ARKAS' : 'Laporan PBD'} ${safeName(nama)} TA ${I.tahun}.docx`);
}

/* ================= PRATINJAU LAYAR ================= */
function pratinjau(S, lampiranSaja) {
  const md = model(S, lampiranSaja); const I = md.I; const R = S.rapor;
  const e = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const br = s => e(s).replace(/\n/g, '<br>');
  const heads = []; md.secs.forEach(s => s.b.forEach(b => { if (b.t === 'h1' || b.t === 'h2' || b.t === 'hc') heads.push(b); }));
  const toc = []; let hid = 0;
  const tempatTgl = `${e(I.tempat || 'Kudus')}, ${e(tgl(I.tanggal))}`;
  const ttd = (u) => u === 'SETUJU' ? `<div style="margin:8px 0;font-size:.9em">${I.qrSvg ? `<div style="width:84px;margin:0 auto">${I.qrSvg}</div>` : ''}<i>✓ Disetujui secara elektronik<br>melalui aplikasi SIGAP PBD</i><br>Kode dokumen: ${e(I.kodeDok || '')}</div>` : u ? `<img src="${u}" alt="">` : '<div class="sp"></div>';
  const blk = b => {
    switch (b.t) {
      case 'cover': { const th = (I.tanggal ? new Date(I.tanggal + 'T00:00:00') : new Date()).getFullYear();
        return `<div class="pv-cover"><div class="t1">LAPORAN<br>PERENCANAAN BERBASIS DATA (PBD)<br>DAN RANCANGAN ARKAS<br>TAHUN ANGGARAN ${e(I.tahun)}</div><div class="t2">Berdasarkan Rapor Pendidikan Tahun ${e(R.tahun)}</div>${I.logo ? `<img src="${I.logo}" alt="Logo sekolah">` : '<div class="nologo"></div>'}<div>Disusun oleh:</div><div class="t3">${e(md.nama.toUpperCase())}</div><div>${I.npsn ? 'NPSN ' + e(I.npsn) : ''}</div><div class="t4">${e(md.nama.toUpperCase())}<br>DINAS PENDIDIKAN, KEPEMUDAAN DAN OLAHRAGA<br>KECAMATAN ${e((I.kecamatan || 'Kota').toUpperCase())}, KABUPATEN ${e((I.tempat || 'Kudus').toUpperCase())}<br>${th}</div></div>`; }
      case 'title': return `<div class="pv-title" style="font-size:${b.size / 2 + 2}px;${b.plain ? 'font-weight:400;color:#555;margin-bottom:14px' : ''}">${e(b.text)}</div>`;
      case 'hc': case 'h1': { const id = 'pv' + hid++; toc.push([id, b.text]); return `<h2 class="pv-h1" id="${id}">${e(b.text).replace(/^(BAB [IVX]+) /, '$1<br>')}</h2>`; }
      case 'h2': return `<h3 class="pv-h2">${e(b.text)}</h3>`;
      case 'gap': return '<div style="height:8px"></div>';
      case 'p': return `<p class="${b.just ? 'j' : ''}" style="${b.it ? 'font-style:italic;' : ''}${b.bold ? 'font-weight:700;' : ''}${b.indent ? 'text-indent:1cm;' : ''}">${Array.isArray(b.text) ? b.text.map(r => r.bold ? `<b>${e(r.text)}</b>` : e(r.text)).join('') : e(b.text)}</p>`;
      case 'list': return `<${b.num ? 'ol' : 'ul'}>${b.items.map(t => `<li>${e(t)}</li>`).join('')}</${b.num ? 'ol' : 'ul'}>`;
      case 'toc': return `<h2 class="pv-h1">DAFTAR ISI</h2><div class="pv-toc">${heads.map(h => `<div class="${h.t === 'h2' ? 'l2' : 'l1'}">${e(h.text)}</div>`).join('')}</div><p class="small">Nomor halaman tampil di file Word. Jika Word bertanya “update the fields?”, klik Yes/Ya.</p>`;
      case 'tbl': { const tot = b.w.reduce((a, c) => a + c, 0);
        return `<div class="pv-tw"><table class="pv-t" style="font-size:${Math.max(12, b.size / 2 + 3)}px"><colgroup>${b.w.map(x => `<col style="width:${(x / tot * 100).toFixed(1)}%">`).join('')}</colgroup><thead><tr>${b.head.map(h => `<th>${e(h)}</th>`).join('')}</tr></thead><tbody>${b.rows.map(r => r.group ? `<tr class="${r.sub ? 'sub' : 'grp'}"><td colspan="${b.w.length}">${e(r.group)}</td></tr>` : `<tr class="${r.bold ? 'tb' : ''}">${(r.cells || r).map((v, i) => `<td class="${(b.right || []).includes(i) ? 'r' : ''}${b.center ? ' c' : ''}${r.est && b.estCol === i ? ' est' : ''}">${br(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`; }
      case 'sign': return `<div class="pv-sign"><div class="r">${tempatTgl}</div><div class="cols"><div>Mengetahui,<br>Pengawas Sekolah${ttd(I.ttdPengawas)}<b>${e(I.pengawas || '(.............................)')}</b><br>NIP ${e(I.nipPengawas)}</div><div><br>Kepala Sekolah${ttd(I.ttdKepsek)}<b>${e(I.kepsek || '(.............................)')}</b><br>NIP ${e(I.nipKepsek)}</div></div></div>`;
      case 'signOne': return `<div class="pv-sign"><div class="cols"><div>${b.pos === 'C' ? '' : ''}</div><div>${e(b.lines[0])}<br>${e(b.lines[1])}${b.ttd ? ttd(I[b.ttd]) : '<br><br><br>'}<b>${e(b.lines[2])}</b>${b.lines[3] ? '<br>' + e(b.lines[3]) : ''}</div></div></div>`;
      case 'signKS': return `<div class="pv-sign"><div class="cols"><div></div><div>${tempatTgl}<br>Kepala Sekolah${ttd(I.ttdKepsek)}<b>${e(I.kepsek || '(.............................)')}</b><br>NIP ${e(I.nipKepsek)}</div></div></div>`;
    }
    return '';
  };
  const pages = [];
  md.secs.forEach(s => { let pg = []; const flush = () => { if (pg.length) pages.push(`<div class="pv-page ${s.o === 'L' ? 'land' : ''}">${pg.join('')}</div>`); pg = []; };
    s.b.forEach(b => { if (b.pb) flush(); pg.push(blk(b)); }); flush(); });
  const html = pages.join('');
  let ov = document.getElementById('pv'); if (ov) ov.remove();
  ov = document.createElement('div'); ov.id = 'pv'; ov.className = 'pv'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Pratinjau laporan');
  ov.innerHTML = `<div class="pv-bar"><b>Pratinjau: ${e(md.judul)}</b>${toc.length > 1 ? `<select id="pvToc" aria-label="Lompat ke bagian"><option value="">Lompat ke bagian…</option>${toc.map(([id, t]) => `<option value="${id}">${e(t)}</option>`).join('')}</select>` : ''}<span class="sp"></span><button class="btn primary sm" type="button" id="${lampiranSaja ? 'dlLampiran' : 'dlLaporan'}">Unduh Word</button><button class="btn sm" type="button" id="pvTutup">Tutup</button></div><div class="pv-body">${html}<p class="small" style="text-align:center;color:#fff">Pratinjau layar. Tata letak halaman di Word (A4) dapat sedikit berbeda.</p></div>`;
  document.body.appendChild(ov); document.body.style.overflow = 'hidden';
  const tutup = () => { ov.remove(); document.body.style.overflow = ''; document.removeEventListener('keydown', esc); };
  const esc = ev => { if (ev.key === 'Escape') tutup(); };
  ov.querySelector('#pvTutup').onclick = tutup; document.addEventListener('keydown', esc);
  const sel = ov.querySelector('#pvToc'); if (sel) sel.onchange = () => { const t = ov.querySelector('#' + sel.value); if (t) t.scrollIntoView({ behavior: 'smooth' }); sel.value = ''; };
}

async function excel(S) {
  await window.muatLib();
  const g = G(); const I = S.identitas; const R = S.rapor; if (!R) throw new Error('Unggah Rapor terlebih dahulu.');
  const nama = I.nama || R.nama; const c = g.hitung();
  const wb = new ExcelJS.Workbook(); wb.creator = 'SIGAP PBD';
  const hdrStyle = r => r.eachCell(x => { x.font = { bold: true, color: { argb: 'FFFFFFFF' }, name: 'Arial', size: 10 }; x.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF16325C' } }; x.alignment = { wrapText: true, vertical: 'middle' }; x.border = bd; });
  const bd = { top: { style: 'thin', color: { argb: 'FF9AA5B1' } }, bottom: { style: 'thin', color: { argb: 'FF9AA5B1' } }, left: { style: 'thin', color: { argb: 'FF9AA5B1' } }, right: { style: 'thin', color: { argb: 'FF9AA5B1' } } };
  const body = r => r.eachCell({ includeEmpty: true }, x => { x.font = x.font && x.font.bold ? x.font : { name: 'Arial', size: 10 }; x.alignment = Object.assign({ wrapText: true, vertical: 'top' }, x.alignment || {}); x.border = bd; });
  const titel = (ws, t, cols) => { ws.addRow([t]).font = { bold: true, size: 13, name: 'Arial', color: { argb: 'FF16325C' } }; ws.addRow([`${nama} · NPSN ${I.npsn || '-'} · TA ${I.tahun} · Rapor Pendidikan ${R.tahun}`]).font = { name: 'Arial', size: 10 }; ws.addRow([]); ws.mergeCells(1, 1, 1, cols); ws.mergeCells(2, 1, 2, cols); };
  const page = ws => { ws.pageSetup = { orientation: 'landscape', paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: .5, right: .5, top: .6, bottom: .6, header: .3, footer: .3 } }; };

  // RKJP
  const w1 = wb.addWorksheet('RKJP'); titel(w1, 'LEMBAR RENCANA KERJA JANGKA PENDEK (RKJP)', 9);
  w1.columns = [{ width: 5 }, { width: 30 }, { width: 32 }, { width: 38 }, { width: 44 }, { width: 10 }, { width: 26 }, { width: 22 }, { width: 18 }];
  hdrStyle(w1.addRow(['No', 'Identifikasi (indikator prioritas)', 'Akar masalah', 'Kegiatan benahi', 'Penjelasan implementasi', 'Butuh biaya?', 'Aspek perencanaan', 'Penanggung jawab', 'Waktu']));
  let no = 0;
  S.pilihan.forEach(p => { const x = g.indByKode(p.kode) || {}; S.kegiatan.filter(k => k.pilihanId === p.id).forEach(k => { const ak = p.akar.find(a => a.id === k.akarId); body(w1.addRow([++no, `${p.kode} ${x.nama || ''} (${x.kategori || ''} ${x.skorT || ''})`, ak ? ak.label : p.akar.map(a => a.label).join('; '), g.istilah(k.nama), g.istilah(k.implementasi), k.biaya ? 'Ya' : 'Tidak', g.ASPEK[k.aspek], k.pj, k.waktu])); }); });
  w1.views = [{ state: 'frozen', ySplit: 4 }]; page(w1);

  // ARKAS
  const w2 = wb.addWorksheet('ARKAS'); titel(w2, 'LEMBAR KERJA RANCANGAN ARKAS (urutan isian Kertas Kerja ARKAS 4, harga SSH Kudus 2027)', 17);
  w2.columns = [{ width: 5 }, { width: 32 }, { width: 10 }, { width: 34 }, { width: 18 }, { width: 12 }, { width: 40 }, { width: 11 }, { width: 8 }, { width: 11 }, { width: 14 }, { width: 15 }, { width: 14 }, { width: 10 }, { width: 22 }, { width: 22 }, { width: 18 }];
  hdrStyle(w2.addRow(['No', 'Kegiatan benahi', 'Kode kegiatan', 'Kegiatan ARKAS', 'Kode rekening (SSH)', 'Jenis belanja', 'Uraian (maks. 500 karakter)', 'Bulan', 'Jumlah', 'Satuan', 'Harga satuan', 'Total', 'Batas SSH', 'Rambu', 'Aspek', 'Catatan', 'Sumber dana']));
  no = 0; const first = w2.rowCount + 1;
  S.kegiatan.filter(k => k.biaya).forEach(k => S.arkas.filter(a => a.kegiatanId === k.id).forEach(a => {
    const lewat = a.max && g.num(a.harga) > a.max;
    const r = w2.addRow([++no, g.istilah(k.nama), a.kode, (D.codes[a.kode] || {}).u || '', a.rek || '', a.jenis === 'M' ? 'Modal' : 'Barang/Jasa', a.uraian, a.bulan, g.num(a.jumlah), a.satuan, g.num(a.harga), null, a.max || null, RAMBU_T[g.rambuKode(a.kode)] || '', g.ASPEK[k.aspek], lewat ? 'Melebihi batas SSH' : g.isKonsumsi(a) ? ('Konsumsi: ' + (a.syaratOK ? 'syarat terpenuhi' : 'SYARAT BELUM DICENTANG')) : a.est ? 'Harga perkiraan' : (!a.rek && !/^07\.12\.|^06\.07\./.test(a.kode) ? 'Belum dicocokkan dengan SSH' : '')]);
    r.getCell(17).value = a.sumber || 'BOS Reguler';
    r.getCell(12).value = { formula: `I${r.number}*K${r.number}`, result: g.num(a.jumlah) * g.num(a.harga) };
    body(r); r.getCell(11).numFmt = '#,##0'; r.getCell(12).numFmt = '#,##0'; r.getCell(13).numFmt = '#,##0'; if (a.est || lewat) r.getCell(11).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: lewat ? 'FFFDE8E6' : 'FFFFF4CE' } };
  }));
  const last = w2.rowCount; const tr = w2.addRow(['', 'TOTAL', '', '', '', '', '', '', '', '', '', null]); tr.getCell(12).value = { formula: last >= first ? `SUM(L${first}:L${last})` : '0', result: c.semua }; tr.getCell(12).numFmt = '#,##0'; tr.font = { bold: true, name: 'Arial', size: 10 }; body(tr);
  w2.views = [{ state: 'frozen', ySplit: 4 }]; page(w2);

  // Rambu
  const w3 = wb.addWorksheet('Rambu BOSP'); titel(w3, 'PEMENUHAN RAMBU BOSP (Permendikdasmen 8/2026)', 5);
  w3.columns = [{ width: 28 }, { width: 16 }, { width: 20 }, { width: 14 }, { width: 50 }];
  hdrStyle(w3.addRow(['Aturan', 'Batas', 'Rencana kegiatan benahi', 'Persentase', 'Keterangan']));
  const pg = c.pagu; const rr = (a, b, v, k) => { const r = w3.addRow([a, b, v, pg ? v / pg : 0, k]); r.getCell(3).numFmt = '#,##0'; r.getCell(4).numFmt = '0.0%'; body(r); };
  const pr = w3.addRow(['Pagu BOSP Reguler', '', pg, '', '']); pr.getCell(3).numFmt = '#,##0'; body(pr);
  rr('Penyediaan buku', 'Min. 10%', c.B, pg ? (c.B >= .1 * pg ? 'Sudah memenuhi' : 'Kurang ' + Math.round(.1 * pg - c.B).toLocaleString('id-ID') + ', penuhi dari belanja buku rutin') : '');
  rr('Pemeliharaan sarpras', 'Maks. 20%', c.P, pg ? (c.P <= .2 * pg ? 'Sesuai' : 'Melebihi batas') : '');
  rr('Pembayaran honor', `Maks. ${c.honorMax * 100}%`, c.H, pg ? (c.H <= c.honorMax * pg ? 'Sesuai' : 'Melebihi batas') : '');
  if (c.konsumsi) rr('Konsumsi (syarat ketat)', 'Tanpa batas %', c.konsumsiRp, c.konsumsiBelum ? c.konsumsiBelum + ' baris belum memenuhi syarat' : 'Semua baris memenuhi syarat');
  rr('Total kegiatan benahi', 'Pagu', c.total, pg ? 'Sisa ' + Math.round(pg - c.total).toLocaleString('id-ID') + ' untuk belanja rutin' : '');
  page(w3);

  // Per bulan
  const w4 = wb.addWorksheet('Per Bulan'); titel(w4, 'REKAP RENCANA PER BULAN, BOS REGULER (bantuan menyusun Anggaran Kas Bulanan)', 3);
  w4.columns = [{ width: 16 }, { width: 18 }, { width: 14 }];
  hdrStyle(w4.addRow(['Bulan', 'Total (Rp)', 'Tahap']));
  g.BULAN.forEach((b, i) => { const r = w4.addRow([b, c.perBulan[i], i < 6 ? 'Tahap 1 (Jan–Jun)' : 'Tahap 2 (Jul–Des)']); r.getCell(2).numFmt = '#,##0'; body(r); });
  const tb = w4.addRow(['Total', c.total, '']); tb.getCell(2).numFmt = '#,##0'; tb.font = { bold: true, name: 'Arial', size: 10 }; body(tb); page(w4); w4.pageSetup.orientation = 'portrait';

  const buf = await wb.xlsx.writeBuffer();
  g.unduh(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), `RKJP dan ARKAS ${safeName(nama)} TA ${I.tahun}.xlsx`);
}

window.SIGAP_EXPORT = { aspekVerif: S => { const g = G(); const c = g.hitung(); const lj = LJ(); if (lj) lj.ensure(); return aspekVerif(S, c, c.pagu, lj); }, laporan, excel, pratinjau, model };
})();
