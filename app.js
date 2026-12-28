/* SIGAP PBD — aplikasi penyusunan RKJP dan rancangan ARKAS dari Rapor Pendidikan (SD).
   Semua pengolahan berjalan di peramban pengguna. Tanpa server, tanpa AI. */
(function () {
'use strict';
const D = window.SIGAP_DATA;
const STORE = 'sigap-pbd-v1';
const BULAN = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
const ASPEK = {1:'1. Pembelajaran tahun ajaran depan',2:'2. Pengembangan kompetensi PTK',3:'3. Pengelolaan sumber daya'};
const STEPS = ['Identitas','Rapor & Dasbor','Identifikasi & Refleksi','RKJP','Rancangan ARKAS','Analisis Lanjutan','Laporan & Unduh'];
const SMK = /^(A\.4|A\.5|A\.7|A\.8|D\.17)(\.|$)/;
// Batas aturan BOSP (Permendikdasmen 8/2026 Pasal 42). Ubah di sini jika juknis berganti.
const SUMBER = ['BOS Reguler', 'APBD Kabupaten', 'Sumbangan Komite/Orang Tua', 'Sumber lain'];
const isBOS = a => (a.sumber || 'BOS Reguler') === 'BOS Reguler';
const ATURAN = { bukuMin: 0.10, sarprasMax: 0.20, honorNegeri: 0.20, honorSwasta: 0.40, uraianMax: 500, kodeLarang: { '03.02.02': 'LKS tidak dibiayai dengan dana BOS (kebijakan Korwilcam Kota).' },
  kataKonsumsi: /konsumsi|makan|minum|snack|kudapan|nasi|jamuan|prasmanan|air mineral|teh kotak|roti|biskuit|kue/i,
  makanBerat: /nasi|makan siang|makan besar|prasmanan|snack box|kue basah|katering|catering/i,
  rekKonsumsi: '5.1.02.01.01.0043',
  syaratKonsumsi: 'Untuk pelatihan/IHT, rapat bersama komite, atau pertemuan orang tua' };
const isKonsumsi = a => a.kode === '06.05.06' || a.rek === ATURAN.rekKonsumsi || (!a.rek && ATURAN.kataKonsumsi.test(a.uraian || ''));
// SSH Kudus 2027 (Manajemen Aplikasi RKAS)
const SSH = (window.SIGAP_SSH && window.SIGAP_SSH.items) || [];
const SSHN = SSH.map(x => x[0].toLowerCase());
/* item SSH milik dinas lain yang tidak relevan untuk sekolah: disembunyikan dari saran kecuali dicari langsung */
const BUKAN_SEKOLAH = /reagen|larutan|sysmex|ekstraksi|stunting|rumah gizi|labkesmas|puskesmas|pasien|intravena|wing needle|\bkia\b|ambulance|ternak|pupuk|benih|bibit|dprd|retribusi|petani|dbhcht|mobil barang|kereta gandengan|mobil bus|lalu lintas|rambu rppj|videotron|pppk|kantong obat|phantom|torso|vitamin rambut|bunga tabur|parsel|mpp\b|\bekg\b|lomba desa|saluran kencing|cacar ikan|pembasi|pembasmi|pemutih kain|kendaraan khusus|mesin jahit|mesin obras|pompa air|\bpkk\b/;
const esc_re = t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function cariSSH(q, n = 15) {
  const w = String(q || '').toLowerCase().replace(/[()]/g, ' ').split(/\s+/).filter(x => x.length > 1).slice(0, 6); if (!w.length) return [];
  const re = w.map(x => new RegExp('(^|[^a-z0-9])' + esc_re(x)));
  const langsung = w.some(x => BUKAN_SEKOLAH.test(x));
  let out = []; for (let i = 0; i < SSH.length; i++) { const t = SSHN[i]; if (re.every(r => r.test(t)) && (langsung || !BUKAN_SEKOLAH.test(t))) out.push(i); }
  if (!out.length) for (let i = 0; i < SSH.length; i++) { const t = SSHN[i]; if (w.every(x => t.includes(x)) && (langsung || !BUKAN_SEKOLAH.test(t))) out.push(i); }
  out.sort((a, b) => (SSHN[b].startsWith(w[0]) - SSHN[a].startsWith(w[0])) || SSHN[a].length - SSHN[b].length);
  const seen = new Set(); out = out.filter(i => { const k = SSHN[i].replace(/\s*-\s*/g, '-') + '|' + SSH[i][1] + '|' + SSH[i][2]; if (seen.has(k)) return false; seen.add(k); return true; });
  return out.slice(0, n);
}
/* item "paling hemat": termurah di antara item sejenis dengan hasil teratas */
const jenisSSH = i => SSHN[i].split(/\s*-\s*/)[0].trim();
function hematSSH(hits) {
  if (hits.length < 2) return -1; const j = jenisSSH(hits[0]); const g = hits.filter(i => jenisSSH(i) === j); if (g.length < 2) return -1;
  return g.reduce((m, i) => SSH[i][2] < SSH[m][2] ? i : m, g[0]);
}
/* pilihan awal yang wajar untuk rincian baku yang belum menunjuk item SSH (bukan sekadar termurah) */
const DEF_SSH = [
  ['Rak/keranjang buku pojok baca', 'Rak Buku Anak - bahan multiplek finish HPL'],
  ['Obat-obatan dan bahan P3K', 'P3K - set, iodium'],
  ['Meja/kursi murid', 'Meja Kursi Siswa - Meja Kursi Siswa Single kayu jati'],
  ['Paket data', 'Paket Data Internet', true],
  ['Bahan presentasi/pameran', 'Cetak Banner - Bahan Flexi'],
  ['Proyektor/layar', 'Focusing Screen / Layar Proyektor - Screen Manual Pull Down 70"'],
  ['Peralatan sekolah', 'Kipas Angin-Dinding', true],
  ['Servis komputer/printer/proyektor', 'Pemeliharaan Sarana Kantor - Personal Komputer/Notebook'],
  ['Bahan habis pakai rumah tangga sekolah', 'Pembersih Lantai - Volume 4 Liter'],
  ['Buku ', 'Buku Cetak Perpustakaan-Buku Cetak', true],
  ['Honor proktor/teknisi asesmen', 'BOS - Proktor TKA (Tes Kemampuan Akademik)-Sesi I'],
  ['Bahan kegiatan minat baca', 'Kertas buffalo - ukuran folio'],
  ['Bahan kegiatan MPLS', 'Kertas buffalo - ukuran folio'],
  ['Domain dan hosting website', 'Langganan Internet Hosting'],
  ['Sewa genset', 'Sewa Genset / Diesel-Kecil', true]];
function terapkanDefault(a) {
  if (a.rek || !a.uraian) return false;
  const d = DEF_SSH.find(x => a.uraian.startsWith(x[0])); if (!d) return false;
  const pre = d[1].toLowerCase(); const i = SSHN.findIndex(t => d[2] ? t === pre : t.startsWith(pre)); if (i < 0) return false;
  const x = SSH[i]; Object.assign(a, { uraian: x[0], satuan: x[1], harga: String(x[2]), max: x[2], rek: x[3], jenis: x[4] === 'M' ? 'M' : 'BJ', est: false, otomatis: true });
  return true;
}

/* ---------------- state ---------------- */
const blank = () => ({
  app: 'SIGAP-PBD', v: 1, step: 0, disimpan: null,
  identitas: { nama: '', npsn: '', status: 'negeri', murid: '', rombel: '', pagu: '', tahun: '2027', kepsek: '', nipKepsek: '', pengawas: '', nipPengawas: '', tempat: 'Kudus', kecamatan: 'Kota', tanggal: '', ttdKepsek: '', ttdPengawas: '', logo: '', komite: '', bendahara: '', nipBendahara: '', tim: '', visi: '', misi: '', tujuan: '', tglVerif: '' },
  rapor: null, pilihan: [], kegiatan: [], arkas: [], honorCek: { asn: false, dapodik: false, nuptk: false, tpg: false }, catatanAI: '', lanjut: null
});
let S = load() || blank();
/* Sesuaikan isian ARKAS lama dengan SSH tahun berjalan: nama yang masih ada diperbarui batas harga & rekeningnya,
   nama yang sudah tidak ada dilepas dari SSH agar dipilih ulang. */
function sesuaikanSSH() {
  const ver = (window.SIGAP_SSH || {}).versi || '';
  if (!S || !S.arkas || S.sshVersi === ver) return 0;
  const nk = t => String(t || '').toLowerCase().replace(/\s*-\s*/g, '-').replace(/\s+/g, ' ').trim();
  const idx = new Map(); SSH.forEach(x => { const k = nk(x[0]) + '|' + String(x[1]).toLowerCase(); if (!idx.has(k)) idx.set(k, x); });
  let lepas = 0;
  S.arkas.forEach(a => {
    if (!a.rek) return;
    const x = idx.get(nk(a.uraian) + '|' + String(a.satuan || '').toLowerCase());
    if (x) { a.uraian = x[0]; a.max = x[2]; a.rek = x[3]; a.jenis = x[4] === 'M' ? 'M' : 'BJ'; }
    else { a.rek = ''; a.max = null; lepas++; }
  });
  S.sshVersi = ver;
  return lepas;
}
const lepasAwal = sesuaikanSSH();
if (S && S.arkas && S.defVersi !== 1) { S.arkas.forEach(terapkanDefault); S.defVersi = 1; }
let uid = Date.now() % 100000;
const nid = p => p + (++uid).toString(36);

function load() { try { const t = localStorage.getItem(STORE); return t ? JSON.parse(t) : null; } catch (e) { return null; } }
let saveT;
function save(diam) { if (!diam) S.diubah = new Date().toISOString(); clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(STORE, JSON.stringify(S)); } catch (e) {} }, 300); }

/* ---------------- helpers ---------------- */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = v => { if (v == null || v === '') return 0; if (typeof v === 'number') return v; const s = String(v).replace(/[^0-9,.-]/g, ''); const n = parseFloat(s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/\.(?=\d{3}(\D|$))/g, '')); return isNaN(n) ? 0 : n; };
const rp = n => 'Rp' + Math.round(n || 0).toLocaleString('id-ID');
const pct = (a, b) => b > 0 ? (a / b * 100) : 0;
const fmtPct = x => x.toLocaleString('id-ID', { maximumFractionDigits: 1 }) + '%';
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 2600); }
// Penyesuaian istilah untuk teks yang dihasilkan (bukan untuk nama resmi kode ARKAS)
function istilah(s) {
  return String(s || '')
    .replace(/\bKOSP\b/g, 'KSP')
    .replace(/\bKurikulum Merdeka\b/gi, 'Kurikulum Nasional')
    .replace(/\b(K13|KTSP|Kurikulum 2013)\b/g, 'Kurikulum Nasional')
    .replace(/Platform Merdeka Mengajar/gi, 'Rumah Pendidikan')
    .replace(/\bPMM\b/g, 'Rumah Pendidikan');
}
const norm = s => String(s || '').toLowerCase()
  .replace(/pendidik dan tenaga kependidikan/g, 'guru dan tenaga kependidikan').replace(/pendidik/g, 'guru').replace(/peserta didik/g, 'siswa').replace(/murid/g, 'siswa')
  .replace(/kelompok belajar/g, 'komunitas belajar').replace(/kemuridan/g, 'kesiswaan').replace(/proyek/g, 'projek').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
function sim(a, b) { // kemiripan berbasis kata (Dice)
  const A = new Set(norm(a).split(' ').filter(w => w.length > 2)), B = new Set(norm(b).split(' ').filter(w => w.length > 2));
  if (!A.size || !B.size) return 0; let i = 0; A.forEach(w => { if (B.has(w)) i++; }); return 2 * i / (A.size + B.size);
}
const PAD = new Map(D.padanan.map(p => [norm(p.n), p.k]));
const KODE_OK = Object.keys(D.codes).filter(k => !D.exclude.includes(k));
function kodeDariNama(n) {
  const k = PAD.get(norm(n)); if (k) return k;
  let best = null, bs = 0; KODE_OK.forEach(c => { const s = sim(n, D.codes[c].u); if (s > bs) { bs = s; best = c; } });
  return bs >= 0.45 ? best : null;
}
function indikatorPadanan(kode) { // cari baris Tabel C yang cocok dengan kode indikator, naik ke induk bila perlu
  let k = kode;
  while (k) {
    const hit = D.indikator.find(r => r.id.split(/,\s*/).includes(k) || r.id === k);
    if (hit) return hit;
    k = k.includes('.') && k.split('.').length > 2 ? k.split('.').slice(0, -1).join('.') : (k.split('.').length === 2 ? null : null);
  }
  return null;
}
const kodesDari = s => (String(s || '').match(/\d\d\.\d\d\.\d\d/g) || []);
const rambuKode = k => D.rambu[k] || '';

/* ---------------- membaca Excel Rapor ---------------- */
function cellText(c) {
  const v = c && c.value; if (v == null) return '';
  if (typeof v === 'object') { if (v.richText) return v.richText.map(r => r.text).join(''); if (v.text) return String(v.text); if (v.result != null) return String(v.result); if (v instanceof Date) return v.toISOString().slice(0, 10); }
  return String(v);
}
function parseDelta(s) { s = String(s || ''); const m = s.match(/(Naik|Turun)\s*([\d.,]+)/i); if (!m) return /tidak berubah/i.test(s) ? 0 : null; const n = num(m[2]); return /turun/i.test(m[1]) ? -n : n; }
function kategoriDari(c) { c = String(c || '').trim(); if (/^Baik/i.test(c)) return 'Baik'; if (/^Sedang/i.test(c)) return 'Sedang'; if (/^Kurang/i.test(c)) return 'Kurang'; if (/tidak tersedia/i.test(c)) return 'Tidak tersedia'; return ''; }
async function bacaRapor(file) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(await file.arrayBuffer());
  const find = re => wb.worksheets.find(w => re.test(w.name));
  const wsL = find(/LAPORAN\s*RAPOR/i), wsK = find(/KESELURUHAN/i), wsP = find(/PRIORITAS/i);
  if (!wsL || !wsP) throw new Error('Lembar "2. Laporan Rapor" atau "2.2 Rekom. Prioritas" tidak ditemukan. Pastikan file adalah unduhan Rapor PBD (Excel) dari Rapor Pendidikan.');
  const judul = cellText(wsL.getCell('A1'));
  const nama = (judul.match(/RAPOR PENDIDIKAN\s+(.+?)\s+TAHUN\s+(\d{4})/i) || [])[1] || '';
  const tahun = (judul.match(/TAHUN\s+(\d{4})/i) || [])[1] || '';
  let diperbarui = ''; wsL.getRow(5).eachCell(c => { const t = cellText(c); if (/diperbarui/i.test(t)) diperbarui = t; });
  // Laporan
  let hdr = 0; wsL.eachRow((r, i) => { if (!hdr && /^No$/i.test(cellText(r.getCell(1)).trim()) && /Indikator/i.test(cellText(r.getCell(2)))) hdr = i; });
  const ind = []; let induk = null;
  for (let i = hdr + 1; i <= wsL.rowCount; i++) {
    const r = wsL.getRow(i), kode = cellText(r.getCell(1)).trim(), b = cellText(r.getCell(2)).trim();
    if (!b && !kode) continue;
    if (!kode) { if (induk) (induk.proporsi = induk.proporsi || []).push({ nama: b, cap: cellText(r.getCell(3)).trim(), skor: cellText(r.getCell(4)).trim(), perubahan: cellText(r.getCell(6)).trim() }); continue; }
    if (!/^[A-E]\.\d/.test(kode)) continue;
    const parts = b.split(/\n/); const cap = cellText(r.getCell(3)).trim(), skorT = cellText(r.getCell(4)).trim(), perT = cellText(r.getCell(6)).trim();
    const o = { kode, nama: parts[0].trim(), def: parts.slice(1).join(' ').trim(), capaian: cap, kategori: kategoriDari(cap) || (/tidak tersedia/i.test(skorT) ? 'Tidak tersedia' : ''), skorT, skor: /tidak tersedia/i.test(skorT) ? null : num(skorT), persen: /%/.test(skorT), perubahan: perT, delta: parseDelta(perT), skorLalu: cellText(r.getCell(7)).trim(), defCap: cellText(r.getCell(5)).trim(), smk: SMK.test(kode), skorSaja: /\.skor$/.test(kode) };
    ind.push(o); if (!o.skorSaja) induk = o;
  }
  const bacaRekom = ws => {
    if (!ws) return [];
    let h = 0; ws.eachRow((r, i) => { if (!h && /^No$/i.test(cellText(r.getCell(1)).trim())) h = i; });
    const out = []; let last = {};
    for (let i = h + 2; i <= ws.rowCount; i++) {
      const r = ws.getRow(i); const g = j => cellText(r.getCell(j)).trim();
      if (!g(2) && !g(6) && !g(7)) continue;
      const row = { no: g(1), ind: g(2) || last.ind, cap: g(3) || last.cap, skor: g(4) || last.skor, akar1: g(5), akar2: g(6), keg: g(7), insp: g(8), link: g(9), arkasTeks: g(10) };
      row.indKode = (row.ind.match(/^([A-E]\.\d+(\.\d+)?)/) || [])[1] || '';
      row.akarKode = (row.akar2.match(/^([A-E]\.\d+(\.\d+)*)/) || [])[1] || '';
      row.arkas = row.arkasTeks.split(/\n|\s-\s/).map(x => x.replace(/^[-–•\s]+/, '').replace(/Kegiatan BOSP? Reguler/i, '').trim()).filter(x => x.length > 8);
      out.push(row); last = row;
    }
    return out;
  };
  return { file: file.name, nama, tahun, diperbarui, indikator: ind, rekomP: bacaRekom(wsP), rekomK: bacaRekom(wsK) };
}

/* ---------------- analisis ---------------- */
const indSD = () => (S.rapor ? S.rapor.indikator.filter(i => !i.smk && !i.skorSaja) : []);
const indByKode = k => S.rapor && S.rapor.indikator.find(i => i.kode === k);
function ringkas() {
  const L = indSD(); const c = { Baik: 0, Sedang: 0, Kurang: 0, 'Tidak tersedia': 0, naik: 0, turun: 0 };
  L.forEach(i => { if (c[i.kategori] != null) c[i.kategori]++; if (i.delta > 0) c.naik++; if (i.delta < 0) c.turun++; });
  return c;
}
function sorotan() { // Kurang atau turun >= 10 poin, di luar Rekomendasi Prioritas
  const pr = new Set(); (S.rapor ? S.rapor.rekomP : []).forEach(r => { pr.add(r.indKode); });
  const L = indSD().filter(i => (i.kategori === 'Kurang' || (i.delta != null && i.delta <= -10)) && !pr.has(i.kode));
  const ks = new Set(L.map(i => i.kode));
  return L.filter(i => { const par = i.kode.split('.').slice(0, -1).join('.'); return !(i.kode.split('.').length > 2 && ks.has(par)); });
}
function anakMasalah(k) { return indSD().filter(x => x.kode.startsWith(k + '.') && (x.kategori === 'Kurang' || x.kategori === 'Sedang' || (x.delta != null && x.delta < 0))); }
function akarOtomatis(k) {
  const subs = anakMasalah(k); const lbl = x => `${x.kode} ${x.nama} (${x.kategori || 'nilai'} ${x.skorT}${x.delta != null && x.delta < 0 ? ', turun ' + Math.abs(x.delta).toLocaleString('id-ID') : ''})`;
  const pilih = subs.filter(x => x.kategori === 'Kurang' || (x.delta != null && x.delta <= -10));
  const L = (pilih.length ? pilih : subs.length ? subs : [indByKode(k)]).filter(Boolean);
  return L.map(x => ({ id: x.kode, label: lbl(x) }));
}
function itemInspirasi(t) {
  return String(t || '').split(/\n?\s*(?:^|\n)\s*\d+\.\s+/).map(x => x.replace(/\s*Inspirasi benahi ini mendukung[\s\S]*$/i, '').replace(/\s+/g, ' ').trim()).filter(x => x.length > 15);
}
function alasanPilih(p) {
  const i = indByKode(p.kode); const a = [];
  if (p.sumber === 'prioritas') a.push('masuk Rekomendasi Prioritas Kemendikdasmen');
  if (i && i.kategori === 'Kurang') a.push('berkategori Kurang');
  if (i && i.delta != null && i.delta <= -5) a.push('turun ' + Math.abs(i.delta).toLocaleString('id-ID') + ' poin dari tahun 2025');
  if (p.sumber === 'manual' && !a.length) a.push('dipilih sekolah berdasarkan refleksi');
  return a.join(', ');
}
function hitung() {
  const pagu = num(S.identitas.pagu); const out = { pagu, total: 0, B: 0, P: 0, H: 0, sem1: 0, sem2: 0, perAspek: { 1: 0, 2: 0, 3: 0 }, perBulan: Array(12).fill(0), est: 0, panjang: 0, larang: [], kosong: 0, lewat: 0, nonSSH: 0, konsumsi: 0, konsumsiRp: 0, konsumsiBelum: 0, makanBerat: 0, semua: 0, nonBOS: 0, perSumber: {} };
  const kegMap = new Map(S.kegiatan.map(k => [k.id, k]));
  S.arkas.forEach(a => {
    const t = num(a.jumlah) * num(a.harga); out.semua += t;
    if (!isBOS(a)) { out.nonBOS += t; out.perSumber[a.sumber] = (out.perSumber[a.sumber] || 0) + t; } else {
      out.total += t; const rb = rambuKode(a.kode); if (rb) out[rb] += t;
      const bi = BULAN.indexOf(a.bulan); if (bi >= 0) { out.perBulan[bi] += t; if (bi < 6) out.sem1 += t; else out.sem2 += t; }
      const k = kegMap.get(a.kegiatanId); if (k) out.perAspek[k.aspek || 1] += t;
    }
    if (a.est) out.est++; if ((a.uraian || '').length > ATURAN.uraianMax) out.panjang++;
    if (ATURAN.kodeLarang[a.kode]) out.larang.push(a.kode);
    if (a.max && num(a.harga) > a.max) out.lewat++;
    if (!a.rek && !/^07\.12\.|^06\.07\./.test(a.kode)) out.nonSSH++;
    if (isKonsumsi(a)) { out.konsumsi++; out.konsumsiRp += t; if (!a.syaratOK) out.konsumsiBelum++; if (ATURAN.makanBerat.test(a.uraian || '')) out.makanBerat++; }
    if (!a.kode || !num(a.jumlah) || !num(a.harga) || !a.bulan) out.kosong++;
  });
  out.honorMax = S.identitas.status === 'swasta' ? ATURAN.honorSwasta : ATURAN.honorNegeri;
  return out;
}

/* ---------------- render ---------------- */
const view = () => $('#view');
/* Alur ringkas (bawaan): Identitas → Rapor → Lengkapi → Laporan. Alur rinci: 7 langkah lengkap. */
const STEPS_R = ['Identitas', 'Rapor', 'Lengkapi', 'Laporan & Unduh'];
const ringkasMode = () => (S.mode || 'ringkas') === 'ringkas';
const stepR = () => Math.max(0, Math.min(STEPS_R.length - 1, +S.stepR || 0));
function render() {
  $('#versi').textContent = 'v' + D.versi;
  $('#steps').innerHTML = stepsHtml();
  const R_ = ringkasMode(), n = R_ ? STEPS_R.length : STEPS.length, cur = R_ ? stepR() : S.step;
  $('#btnPrev').style.visibility = cur ? 'visible' : 'hidden';
  $('#btnNext').style.visibility = cur < n - 1 ? 'visible' : 'hidden';
  if (R_) [rIdentitas, rRapor, rLengkapi, rLaporan][cur]();
  else [rIdentitas, rRapor, rIdentifikasi, rRKJP, rARKAS, () => window.SIGAP_LANJUT.render(), rLaporan][S.step]();
  const h1 = view().querySelector('h1');
  if (h1 && cur < n - 1) h1.insertAdjacentHTML('afterend', `<div id="kurang">${kurangHtml()}</div>`);
  if (h1) h1.insertAdjacentHTML('beforebegin', ingatHtml());
  if (h1 && !R_) h1.insertAdjacentHTML('afterend', `<div class="modebar rinci"><span class="small">Mode rinci: semua langkah ditampilkan.</span> <button class="btn sm" type="button" data-mode="ringkas">Kembali ke alur ringkas</button></div>`);
  save(true);
}
/* langkah-langkah rinci yang dicakup oleh setiap langkah ringkas, untuk penanda kekurangan */
const CAKUP_R = [[0], [1], [4, 5], []];
function kurangNow() {
  if (ringkasMode()) { const c = stepR(); return disentuh(kunciR(c)) ? CAKUP_R[c].flatMap(i => kurang(i)) : null; }
  return disentuh(S.step) && S.step < 6 ? kurang(S.step) : null;
}
const kunciR = c => c === 2 ? 'L' : c;
function gantiMode(m, ke) {
  if (m === 'rinci') { const c = stepR(); S.step = ke != null ? +ke : [0, 1, 2, 6][c]; S.mode = 'rinci'; }
  else { const st = S.step; S.stepR = st <= 1 ? st : st === 6 ? 3 : 2; S.mode = 'ringkas'; }
  render(); window.scrollTo(0, 0);
}
function stepsHtml() {
  if (ringkasMode()) return STEPS_R.map((s, i) => { const n = disentuh(kunciR(i)) ? CAKUP_R[i].flatMap(j => kurang(j)).length : 0; return `<button type="button" class="step ${i === stepR() ? 'on' : ''} ${i < stepR() ? 'done' : ''}" data-gor="${i}"><b>Langkah ${i + 1}${n ? ` <span class="badge" title="${n} data utama belum lengkap">${n}</span>` : ''}</b>${s}</button>`; }).join('');
  return STEPS.map((s, i) => { const n = i < 6 && disentuh(i) ? kurang(i).length : 0; return `<button type="button" class="step ${i === S.step ? 'on' : ''} ${i < S.step ? 'done' : ''}" data-go="${i}"><b>Langkah ${i + 1}${n ? ` <span class="badge" title="${n} isian belum lengkap">${n}</span>` : ''}</b>${s}</button>`; }).join('');
}
/* ---------- daftar isian yang belum lengkap per langkah ---------- */
const NARA = [ // tingkat honor narasumber (Eselon III ke bawah) sesuai asal narasumber
  { t: 'Dari lingkungan Disdikpora Kudus', c: 'pengawas, kepala sekolah/guru sekolah lain, guru inti', re: /Narasumber\/ Pembahas.*Eselon III ke bawah.*Berasal dari Perangkat Daerah penyelenggara/i },
  { t: 'Dari instansi lain di Pemkab Kudus', c: 'puskesmas, dinas atau kecamatan lain', re: /Narasumber\/ Pembahas.*Eselon III ke bawah.*Berasal dari luar Perangkat Daerah Penyelenggara/i },
  { t: 'Dari luar Pemkab Kudus', c: 'dosen, praktisi, lembaga dari luar daerah', re: /Narasumber\/ Pembahas.*Eselon III ke bawah.*Berasal dari luar Pemerintah Kabupaten Kudus/i }
].map(x => Object.assign(x, { i: SSH.findIndex(y => x.re.test(y[0])) }));
const isNara = a => !a.rek && /narasumber/i.test((a.q || '') + ' ' + (a.uraian || ''));
function kurang(step) {
  const L = []; const I = S.identitas; const add = (t, sel) => L.push({ t, sel, go: step });
  if (step === 0) {
    if (!I.nama) add('Nama sekolah belum diisi', '[data-p="identitas.nama"]');
    if (!num(I.pagu)) add('Pagu BOSP belum diisi', '[data-p="identitas.pagu"]');
    if (!I.kepsek) add('Nama kepala sekolah belum diisi', '[data-p="identitas.kepsek"]');
    if (!I.pengawas) add('Nama pengawas sekolah belum diisi', '[data-p="identitas.pengawas"]');
  } else if (step === 1) {
    if (!S.rapor) add('File Rapor PBD belum diunggah', '#drop');
  } else if (!S.rapor) {
    return L;
  } else if (step === 2) {
    if (!S.pilihan.length) add('Belum ada indikator yang dipilih', '[data-pilih]');
    S.pilihan.forEach(p => { if (!p.akar.length) add(`${p.kode}: centang minimal satu akar masalah`, `[data-pilih="${p.kode}"]`); });
  } else if (step === 3) {
    const kos = S.kegiatan.map((k, ki) => ki).filter(ki => !String(S.kegiatan[ki].nama || '').trim());
    if (kos.length) add(`Nama kegiatan benahi masih kosong (${kos.length} kegiatan)`, `[data-p="kegiatan.${kos[0]}.nama"]`);
  } else if (step === 4) {
    const grp = (t, list, sel) => { if (list.length) add(`${t} (${list.length} ${sel.unit})`, sel.f(list[0])); };
    grp('Kode ARKAS belum dipilih', S.kegiatan.filter(k => k.biaya && !S.arkas.some(a => a.kegiatanId === k.id)), { unit: 'kegiatan', f: k => `[data-gantikode="${k.id}"]` });
    const idx = f => S.arkas.map((a, ai) => ai).filter(ai => f(S.arkas[ai]));
    const baris = { unit: 'baris' };
    grp('Asal narasumber belum dipilih', idx(a => isNara(a)), Object.assign({ f: ai => `[data-info="${ai}"]` }, baris));
    grp('Barang/jasa belum dipilih dari SSH', idx(a => !isNara(a) && !a.rek && !/^07\.12\.|^06\.07\./.test(a.kode)), Object.assign({ f: ai => `[data-p="arkas.${ai}.uraian"]` }, baris));
    grp('Jumlah belum diisi', idx(a => !num(a.jumlah)), Object.assign({ f: ai => `[data-p="arkas.${ai}.jumlah"]` }, baris));
    grp('Bulan belum dipilih', idx(a => !a.bulan), Object.assign({ f: ai => `[data-p="arkas.${ai}.bulan"]` }, baris));
    grp('Harga belum diisi', idx(a => !isNara(a) && !num(a.harga)), Object.assign({ f: ai => `[data-p="arkas.${ai}.harga"]` }, baris));
  } else if (step === 5) {
    const LJ = S.lanjut || {}; const pr = LJ.profil || {}; const sw = LJ.swot || {}; const sp = LJ.spmi || {};
    if (!((pr.lingk || []).length || pr.ortu || (pr.unggul || []).length)) add('Profil sekolah belum dipilih', '[data-chip="lanjut.profil.lingk"]');
    if (!(sw.O || []).length || !(sw.T || []).length) add('Peluang dan ancaman (SWOT) belum dipilih', `[data-chip="lanjut.swot.${(sw.O || []).length ? 'T' : 'O'}"]`);
    const spk = ['s3', 's4', 's5', 'tpmps'].find(k => !sp[k]);
    if (spk) add('Status SPMI/TPMPS belum lengkap', `[data-chip="lanjut.spmi.${spk}"]`);
  }
  return L;
}
function pendek(t, n) { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1) + '…' : t; }
function disentuh(step) { return !!(S.sentuh && S.sentuh[step]); }
function tandai() { if (!S.sentuh) S.sentuh = {}; S.sentuh[ringkasMode() ? kunciR(stepR()) : S.step] = true; }
function kurangHtml() {
  const L = kurangNow();
  if (!L) return ''; // tidak tampil sebelum pengguna mulai mengisi langkah ini
  if (!L.length) return '<div class="kurang ok">✓ Data utama di langkah ini sudah lengkap.</div>';
  return `<details class="kurang" open><summary>Data utama yang belum lengkap (${L.length})</summary><ul>${L.slice(0, 12).map(k => `<li><span>${esc(k.t)}</span> <button class="btn sm" type="button" data-perbaiki="${k.go}" data-sel="${esc(k.sel)}">Perbaiki</button></li>`).join('')}</ul>${L.length > 12 ? `<div class="small">dan ${L.length - 12} lainnya.</div>` : ''}</details>`;
}
function refreshKurang() { const k = $('#kurang'); if (k) k.innerHTML = kurangHtml(); const st = $('#steps'); if (st) st.innerHTML = stepsHtml(); }
function sorot(sel) {
  let el = null; try { el = document.querySelector(sel); } catch (e) {}
  if (!el) return;
  const box = el.closest('tr, .field, .ind, .snp, .card, .drop') || el;
  box.scrollIntoView({ behavior: 'smooth', block: 'center' });
  box.classList.add('sorot'); setTimeout(() => box.classList.remove('sorot'), 2500);
  if (/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName) && el.type !== 'checkbox' && el.type !== 'file') setTimeout(() => el.focus({ preventScroll: true }), 350);
}
/* ---------- susun otomatis ---------- */
function susunOtomatis() {
  if (!S.rapor) return;
  const awal = { p: S.pilihan.length, k: S.kegiatan.length, a: S.arkas.length };
  if (!S.pilihan.length) pilihPrioritas(S.rapor);
  siapkanKegiatan();
  const BLN = ['Februari', 'Maret', 'April', 'Mei', 'Agustus', 'September', 'Oktober'];
  const thn = S.identitas.tahun || '';
  S.kegiatan.forEach((k, i) => {
    const bln = BLN[i % BLN.length];
    if (!k.pj) k.pj = k.aspek === 3 ? 'Kepala sekolah dan bendahara' : k.aspek === 2 ? 'Kepala sekolah' : 'Kepala sekolah dan guru kelas';
    if (!k.waktu) k.waktu = `${bln} ${thn}`.trim();
    if (!k.biaya || S.arkas.some(a => a.kegiatanId === k.id)) return;
    const kode = (k.kodeSaran || []).find(c => KODE_OK.includes(c) && !ATURAN.kodeLarang[c]);
    if (!kode) return;
    tambahBaku(k.id, kode);
    S.arkas.forEach(a => { if (a.kegiatanId === k.id && !a.bulan) a.bulan = bln; });
  });
  if (window.SIGAP_LANJUT) window.SIGAP_LANJUT.ensure();
  S.autoInfo = { p: S.pilihan.length, k: S.kegiatan.length, a: S.arkas.length, baru: S.arkas.length - awal.a, waktu: new Date().toISOString() };
}
function pilihPrioritas(R) {
  const seen = new Set(); R.rekomP.forEach(r => { if (seen.has(r.indKode)) return; seen.add(r.indKode); const auto = R.rekomP.filter(x => x.indKode === r.indKode).map(x => ({ id: x.akarKode || x.akar2, label: x.akar2 })); S.pilihan.push({ id: nid('p'), kode: r.indKode, sumber: 'prioritas', akar: auto.filter((a, i, arr) => arr.findIndex(x => x.id === a.id) === i), refleksi: '' }); });
}
function field(label, path, val, opt = {}) {
  const id = 'f_' + path.replace(/\W/g, '_');
  if (opt.select) return `<div class="field"><label for="${id}">${label}</label><select id="${id}" data-p="${path}">${opt.select.map(([v, t]) => `<option value="${esc(v)}" ${String(val) === String(v) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>${opt.hint ? `<div class="hint">${opt.hint}</div>` : ''}</div>`;
  return `<div class="field"><label for="${id}">${label}</label><input id="${id}" type="${opt.type || 'text'}" data-p="${path}" value="${esc(val)}" ${opt.ph ? `placeholder="${esc(opt.ph)}"` : ''} ${opt.mode ? `inputmode="${opt.mode}"` : ''}>${opt.hint ? `<div class="hint">${opt.hint}</div>` : ''}</div>`;
}

function rIdentitas() {
  const I = S.identitas;
  view().innerHTML = `
  <h1>Langkah 1 · Identitas Sekolah</h1>
  <p class="lead">Isi data sekolah dan pagu BOSP. Pagu dipakai untuk menghitung rambu buku, sarpras, dan honor.</p>
  <div class="card"><div class="grid">
    ${field('Nama sekolah', 'identitas.nama', I.nama, { ph: 'SD Negeri ...' })}
    ${field('NPSN', 'identitas.npsn', I.npsn, { mode: 'numeric' })}
    ${field('Status sekolah', 'identitas.status', I.status, { select: [['negeri', 'Negeri (honor maks. 20%)'], ['swasta', 'Swasta (honor maks. 40%)']] })}
    ${field('Tahun anggaran ARKAS', 'identitas.tahun', I.tahun, { mode: 'numeric' })}
    ${field('Jumlah murid', 'identitas.murid', I.murid, { mode: 'numeric' })}
    ${field('Jumlah rombel', 'identitas.rombel', I.rombel, { mode: 'numeric' })}
    ${field('Kecamatan', 'identitas.kecamatan', I.kecamatan == null ? 'Kota' : I.kecamatan, { hint: 'Ditulis di halaman sampul laporan.' })}
    ${field('Pagu BOSP Reguler setahun (Rp)', 'identitas.pagu', I.pagu, { mode: 'numeric', ph: 'contoh: 150000000', hint: 'Lihat pagu di ARKAS. Jika belum ada, isi perkiraan.' })}
  </div>
  <div class="field" style="margin-top:12px"><label>Logo sekolah untuk halaman sampul (opsional)</label><input type="file" accept="image/png,image/jpeg" data-ttd="logo">${I.logo ? `<img class="sigimg" src="${I.logo}" alt="Logo sekolah"><button class="btn sm danger" data-hapusttd="logo" type="button">Hapus</button>` : ''}<div class="hint">PNG/JPG maks. 1,5 MB. Jika tidak diunggah, sampul tetap tersusun tanpa logo.</div></div></div>
  <div class="card"><h3>Pengesahan</h3><div class="grid">
    ${field('Nama kepala sekolah', 'identitas.kepsek', I.kepsek)}
    ${field('NIP kepala sekolah', 'identitas.nipKepsek', I.nipKepsek)}
    ${field('Nama pengawas sekolah', 'identitas.pengawas', I.pengawas)}
    ${field('NIP pengawas sekolah', 'identitas.nipPengawas', I.nipPengawas)}
    ${field('Tempat penandatanganan', 'identitas.tempat', I.tempat)}
    ${field('Tanggal penandatanganan', 'identitas.tanggal', I.tanggal, { type: 'date' })}
  </div>
  <div class="grid" style="margin-top:12px">
    <div class="field"><label>Scan tanda tangan kepala sekolah (opsional)</label><input type="file" accept="image/png,image/jpeg" data-ttd="ttdKepsek">${I.ttdKepsek ? `<img class="sigimg" src="${I.ttdKepsek}" alt="Tanda tangan kepala sekolah"><button class="btn sm danger" data-hapusttd="ttdKepsek" type="button">Hapus</button>` : ''}</div>
    <div class="field"><label>Scan tanda tangan pengawas (opsional)</label><input type="file" accept="image/png,image/jpeg" data-ttd="ttdPengawas">${I.ttdPengawas ? `<img class="sigimg" src="${I.ttdPengawas}" alt="Tanda tangan pengawas"><button class="btn sm danger" data-hapusttd="ttdPengawas" type="button">Hapus</button>` : ''}</div>
  </div><p class="small">Gunakan gambar PNG/JPG berlatar putih atau transparan. Gambar hanya disimpan di perangkat ini dan di File Kerja.</p></div>
  <details class="card opsional" ${I.komite || I.visi || I.tim ? 'open' : ''}><summary><h3>Data tambahan untuk laporan (opsional)</h3></summary>
  <p class="small">Dipakai di lembar pengesahan, lembar verifikasi, dan profil sekolah. Jika dikosongkan, laporan menampilkan titik-titik untuk diisi tangan.</p>
  <div class="grid">
    ${field('Nama ketua komite sekolah', 'identitas.komite', I.komite || '')}
    ${field('Tanggal verifikasi pengawas', 'identitas.tglVerif', I.tglVerif || '', { type: 'date' })}
    ${field('Nama bendahara BOS', 'identitas.bendahara', I.bendahara || '')}
    ${field('NIP bendahara', 'identitas.nipBendahara', I.nipBendahara || '')}
  </div>
  <div class="field"><label for="f_tim">Tim penyusun (satu orang per baris: Nama - Jabatan)</label><textarea id="f_tim" data-p="identitas.tim" placeholder="Contoh: Siti Aminah, S.Pd. - Ketua">${esc(I.tim || '')}</textarea></div>
  <div class="field"><label for="f_visi">Visi sekolah</label><textarea id="f_visi" data-p="identitas.visi" style="min-height:48px">${esc(I.visi || '')}</textarea></div>
  <div class="grid">
    <div class="field"><label for="f_misi">Misi sekolah (satu butir per baris)</label><textarea id="f_misi" data-p="identitas.misi">${esc(I.misi || '')}</textarea></div>
    <div class="field"><label for="f_tujuan">Tujuan sekolah (satu butir per baris)</label><textarea id="f_tujuan" data-p="identitas.tujuan">${esc(I.tujuan || '')}</textarea></div>
  </div></details>`;
}

function rRapor() {
  const R = S.rapor;
  let h = `<h1>Langkah 2 · Unggah Rapor dan Dasbor</h1>
  <p class="lead">Unggah file <b>Excel unduhan Rapor PBD</b> dari laman Rapor Pendidikan (berisi lembar Laporan Rapor, Rekomendasi Keseluruhan, Rekomendasi Prioritas, RKJP, dan ARKAS). File tidak dikirim ke mana pun.</p>
  <label class="drop" id="drop"><input type="file" id="fileRapor" accept=".xlsx" hidden>
    <b>${R ? 'Ganti file Rapor' : 'Klik atau seret file Rapor PBD (.xlsx) ke sini'}</b><div class="small">${R ? esc(R.file) : 'Contoh nama file: RAPOR-PBD-SD-....-DATA-2026.xlsx'}</div></label>`;
  if (R) {
    const c = ringkas(); const L = indSD();
    const lit = indByKode('A.1'), numr = indByKode('A.2');
    h += `<h2>Ringkasan Rapor ${esc(R.nama)} ${esc(R.tahun)}</h2><p class="small">${esc(R.diperbarui)} · ${L.length} indikator SD (indikator khusus SMK disaring).</p>
    <div class="stats">
      <div class="stat ok"><div class="n">${c.Baik}</div><div class="l">Indikator Baik</div></div>
      <div class="stat sd"><div class="n">${c.Sedang}</div><div class="l">Indikator Sedang</div></div>
      <div class="stat kr"><div class="n">${c.Kurang}</div><div class="l">Perlu intervensi (Kurang)</div></div>
      <div class="stat"><div class="n">${c['Tidak tersedia']}</div><div class="l">Tidak tersedia</div></div>
      <div class="stat"><div class="n" style="color:var(--ok)">${c.naik}</div><div class="l">Skor naik</div></div>
      <div class="stat"><div class="n" style="color:var(--bad)">${c.turun}</div><div class="l">Skor turun</div></div>
    </div>
    <div class="grid" style="margin-top:12px">
      ${[lit, numr, indByKode('A.3'), indByKode('D.1'), indByKode('D.19')].filter(Boolean).map(i => `<div class="card" style="margin:0"><div class="small">${esc(i.kode)}</div><h3>${esc(i.nama)}</h3><span class="pill ${pillCls(i.kategori)}">${esc(i.kategori || '–')}</span> <b>${esc(i.skorT)}</b> ${deltaHtml(i)}</div>`).join('')}
    </div>`;
    h += grafikBanding();
    h += autoCard();
    const so = sorotan();
    if (so.length) h += `<div class="notice warn" style="margin-top:14px"><b>${so.length} indikator perlu perhatian tetapi tidak ada di Rekomendasi Prioritas</b> (berkategori Kurang atau turun ≥10 poin): ${so.slice(0, 12).map(i => esc(i.kode + ' ' + i.nama)).join('; ')}${so.length > 12 ? '; …' : ''}. Indikator ini bisa dipilih di Langkah 3.</div>`;
    h += `<h2>Semua indikator</h2><div class="filters"><input type="text" id="cari" placeholder="Cari indikator…" value="${esc(rIdx.cari)}"><select id="fkat">${['Semua', 'Baik', 'Sedang', 'Kurang', 'Tidak tersedia', 'Turun'].map(k => `<option ${rIdx.kat === k ? 'selected' : ''}>${k}</option>`).join('')}</select></div>
    <div class="tbl-wrap" style="max-height:520px"><table><thead><tr><th>Kode</th><th>Indikator</th><th>Capaian</th><th class="num">Skor ${esc(R.tahun || "")}</th><th>Perubahan</th></tr></thead><tbody id="tbInd">${tabelInd()}</tbody></table></div>`;
  }
  view().innerHTML = h;
}
/* Grafik perbandingan skor indikator utama: tahun lalu vs tahun Rapor */
const banding = { urut: 'kode' };
function grafikBanding() {
  const R = S.rapor; const th = +R.tahun || 0;
  const lalu = i => { if (i.skor == null) return null; if (i.delta != null) return Math.round((+i.skor - i.delta) * 100) / 100; const v = parseFloat(String(i.skorLalu || '').replace(',', '.')); return isNaN(v) ? null : v; };
  let L = indSD().filter(i => i.kode.split('.').length === 2 && i.skor != null).map(i => ({ i, a: lalu(i), b: +i.skor }));
  if (!L.length) return '';
  const ada = L.filter(x => x.a != null), naik = ada.filter(x => x.b > x.a).length, turun = ada.filter(x => x.b < x.a).length;
  if (banding.urut === 'turun') L = [...L].sort((x, y) => (x.a == null) - (y.a == null) || (x.b - x.a) - (y.b - y.a));
  const f = v => v.toLocaleString('id-ID', { maximumFractionDigits: 2 });
  const row = ({ i, a, b }) => {
    const k = Math.max(a == null ? 0 : a, b) <= 10 ? 10 : 1, w = v => Math.max(1, Math.min(100, v * k)), d = a == null ? null : Math.round((b - a) * 100) / 100;
    return `<div class="bd-row" role="img" aria-label="${esc(i.kode + ' ' + i.nama)}: ${th || ''} ${f(b)}${a == null ? '' : ', tahun lalu ' + f(a)}">
      <div class="bd-lab"><b>${esc(i.kode)}</b> ${esc(i.nama)}${k === 10 ? ' <span class="small">(skala 0–10)</span>' : ''}</div>
      <div class="bd-bars">${a != null ? `<div class="bd-line"><div class="bd-track"><div class="bd-fill lama" style="width:${w(a)}%"></div></div><span>${f(a)}</span></div>` : ''}
        <div class="bd-line"><div class="bd-track"><div class="bd-fill ${pillCls(i.kategori)}" style="width:${w(b)}%"></div></div><span><b>${f(b)}</b></span></div></div>
      <div class="bd-d">${d == null ? '<span class="small">baru</span>' : d > 0 ? `<span class="up">▲ +${f(d)}</span>` : d < 0 ? `<span class="down">▼ ${f(-d)}</span>` : '<span class="small">tetap</span>'}</div></div>`;
  };
  return `<details class="card banding" ${banding.buka === false ? '' : 'open'} style="margin-top:14px"><summary><h3>Perbandingan skor indikator utama${th ? ` ${th - 1} dan ${th}` : ''}</h3></summary>
    <div class="bd-head"><span class="up">▲ ${naik} naik</span> <span class="down">▼ ${turun} turun</span>
      <span class="bd-key"><i class="lama"></i>${th ? th - 1 : 'Tahun lalu'}</span><span class="bd-key"><i class="Baik"></i>${th || 'Tahun ini'} (warna sesuai capaian)</span>
      <span class="bd-urut"><button class="btn sm ${banding.urut === 'kode' ? 'primary' : ''}" type="button" data-banding="kode">Urut kode</button> <button class="btn sm ${banding.urut === 'turun' ? 'primary' : ''}" type="button" data-banding="turun">Penurunan terbesar</button></span></div>
    <div class="bd">${L.map(row).join('')}</div></details>`;
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-banding]'); if (!b) return; banding.urut = b.dataset.banding; render(); });
document.addEventListener('toggle', e => { if (e.target.classList && e.target.classList.contains('banding')) banding.buka = e.target.open; }, true);
const rIdx = { cari: '', kat: 'Semua' };
const pillCls = k => k === 'Tidak tersedia' || !k ? 'na' : k;
const deltaHtml = i => i.delta == null ? '' : i.delta > 0 ? `<span class="up">▲ ${i.delta.toLocaleString('id-ID')}</span>` : i.delta < 0 ? `<span class="down">▼ ${Math.abs(i.delta).toLocaleString('id-ID')}</span>` : '<span class="small">tetap</span>';
function tabelInd() {
  const q = rIdx.cari.toLowerCase();
  return indSD().filter(i => (!q || (i.kode + ' ' + i.nama).toLowerCase().includes(q)) && (rIdx.kat === 'Semua' || (rIdx.kat === 'Turun' ? i.delta < 0 : i.kategori === rIdx.kat)))
    .map(i => `<tr><td><b>${esc(i.kode)}</b></td><td>${esc(i.nama)}</td><td>${i.kategori ? `<span class="pill ${pillCls(i.kategori)}">${esc(i.kategori)}</span>` : '<span class="small">nilai</span>'}</td><td class="num">${esc(i.skor == null ? '–' : i.skorT)}</td><td>${deltaHtml(i)}</td></tr>`).join('') || '<tr><td colspan="5" class="small">Tidak ada indikator yang cocok.</td></tr>';
}

function autoCard() {
  const A = S.autoInfo; const n5 = kurang(4).length, n6 = kurang(5).length;
  if (ringkasMode()) {
    if (!A) return `<div class="card autocard"><h3>Susun otomatis</h3><p>Rencana disusun otomatis dari data Rapor. Klik tombol di bawah bila belum tersusun.</p><button class="btn primary" id="btnAuto" type="button">Susun Otomatis</button></div>`;
    return `<div class="card autocard done"><h3>Rencana sudah tersusun otomatis</h3><ul class="small">
      <li>${A.p} indikator prioritas beserta akar masalahnya.</li>
      <li>${S.kegiatan.length} kegiatan benahi dan ${S.arkas.length} baris rincian ARKAS dengan harga SSH.</li>
      <li>Analisis lanjutan (8 SNP, SWOT, program kepala sekolah, 7 KAIH) terisi dari data.</li></ul>
      <p class="small">Langkah berikutnya: <b>lengkapi jumlah belanja, asal narasumber, dan kondisi sekolah</b> di satu halaman.</p>
      <div class="row-actions"><button class="btn primary" type="button" data-gor="2">Lanjut: Lengkapi Data</button><button class="btn" type="button" data-mode="rinci" data-ke="2">Periksa/ubah secara rinci</button></div></div>`;
  }
  if (!A) return `<div class="card autocard"><h3>Susun otomatis</h3><p>Satu klik untuk menyusun <b>Langkah 3 sampai 6</b> dari data Rapor: indikator prioritas, akar masalah, kegiatan benahi, contoh rincian ARKAS dengan harga SSH, dan analisis lanjutan. Setelah itu Anda tinggal <b>memeriksa dan melengkapi</b> isian yang ditandai.</p><button class="btn primary" id="btnAuto" type="button">Susun Otomatis</button></div>`;
  return `<div class="card autocard done"><h3>Hasil susun otomatis</h3><ul class="small">
    <li>Langkah 3: ${A.p} indikator prioritas beserta akar masalahnya.</li>
    <li>Langkah 4: ${A.k} kegiatan benahi, lengkap dengan penanggung jawab dan waktu (silakan disesuaikan).</li>
    <li>Langkah 5: ${S.arkas.length} baris rincian ARKAS. ${n5 ? `<b>${n5} isian perlu dilengkapi</b>, terutama jumlah dan asal narasumber.` : 'Semua baris sudah lengkap.'}</li>
    <li>Langkah 6: terisi otomatis. ${n6 ? `<b>${n6} pilihan</b> perlu diklik (profil, peluang/ancaman, SPMI).` : 'Sudah lengkap.'}</li></ul>
    <div class="row-actions"><button class="btn primary" type="button" data-go="2">Mulai periksa dari Langkah 3</button>${n5 ? '<button class="btn" type="button" data-go="4">Langsung ke Langkah 5</button>' : ''}<button class="btn sm" id="btnAuto" type="button" title="Melengkapi bagian yang masih kosong tanpa menghapus isian">Susun ulang bagian kosong</button></div></div>`;
}
function rLengkapi() {
  let h = `<h1>Langkah 3 · Lengkapi Data</h1>`;
  if (!S.rapor) { view().innerHTML = h + `<div class="notice warn">Unggah file Rapor terlebih dahulu di Langkah 2.</div>`; return; }
  if (!S.autoInfo && !S.arkas.length) { susunOtomatis(); }
  h += `<p class="lead">Halaman ini berisi <b>semua yang perlu diisi sekolah</b>. Indikator prioritas, akar masalah, kegiatan benahi, dan kode ARKAS sudah disusun otomatis dari data Rapor.</p>
  <div class="layout5"><div>
  <div class="card"><h2>A. Rincian belanja (ARKAS)</h2><p class="small">Isi <b>jumlah</b> dan <b>bulan</b> setiap baris. Untuk honor narasumber, klik asal narasumbernya. Ketik di kolom uraian bila ingin mengganti barang/jasa dari SSH ${esc((window.SIGAP_SSH || {}).versi || '')}.</p>`;
  const keg = S.kegiatan.filter(k => k.biaya);
  if (!keg.length) h += `<div class="notice">Tidak ada kegiatan yang membutuhkan biaya.</div>`;
  keg.forEach(k => {
    const p = S.pilihan.find(x => x.id === k.pilihanId) || {}; const rows = S.arkas.filter(a => a.kegiatanId === k.id);
    h += `<div class="lkeg"><div class="small">${esc(p.kode || '')} · ${esc(ASPEK[k.aspek] || '')}</div><h3>${esc(pendek(k.nama || '(kegiatan belum diberi nama)', 160))}</h3>`;
    if (!rows.length) h += `<div class="kodehead"><select data-gantikode="${esc(k.id)}" data-lama="" aria-label="Kode ARKAS">${kodeOptions('', k.kodeSaran || [])}</select></div><div class="small">Pilih kode ARKAS untuk kegiatan ini; rincian contoh akan terisi.</div>`;
    else h += `<div class="tbl-wrap rtw"><table class="rt"><thead><tr><th>Uraian (barang/jasa)</th><th>Bulan</th><th class="num">Jumlah</th><th>Satuan</th><th class="num">Harga satuan</th><th class="num">Total</th><th></th></tr></thead><tbody>${rows.map(a => barisHtml(a)).join('')}</tbody></table></div>`;
    h += `</div>`;
  });
  h += `</div><div class="card"><h2>B. Kondisi sekolah</h2><p class="small">Klik pilihan yang sesuai. Bagian lain analisis sudah terisi otomatis.</p></div>${window.SIGAP_LANJUT.htmlRingkas()}`;
  h += `<div class="card"><h3>Ingin menyesuaikan lebih jauh?</h3><p class="small">Mengganti indikator, akar masalah, refleksi, kegiatan benahi, kode ARKAS, atau bagian analisis lainnya dapat dilakukan di mode rinci. Semua isian tetap tersimpan.</p><button class="btn" type="button" data-mode="rinci" data-ke="2">Periksa/ubah secara rinci</button></div>`;
  h += `</div><aside class="side"><div class="card rambu" id="rambu">${rambuHtml()}</div></aside></div>`;
  view().innerHTML = h;
}
function rIdentifikasi() {
  if (!S.rapor) { view().innerHTML = `<h1>Langkah 3 · Identifikasi & Refleksi</h1><div class="notice warn">Unggah file Rapor terlebih dahulu di Langkah 2.</div>`; return; }
  const R = S.rapor; const groups = new Map();
  R.rekomP.forEach(r => { if (!groups.has(r.indKode)) groups.set(r.indKode, []); groups.get(r.indKode).push(r); });
  const sel = k => S.pilihan.find(p => p.kode === k);
  let h = `<h1>Langkah 3 · Identifikasi & Refleksi</h1>
  ${S.autoInfo ? '' : `<div class="notice">Ingin cepat? <button class="btn sm primary" id="btnAuto" type="button">Susun Otomatis</button> menyusun Langkah 3–6 sekaligus dari data Rapor.</div>`}
  <p class="lead">Pilih indikator yang akan dibenahi. Indikator dari <b>Rekomendasi Prioritas</b> sudah dicentang. Tambahkan indikator yang <b>Kurang atau turun tajam</b> walaupun tidak ada di rekomendasi. Isi refleksi berdasarkan kondisi nyata sekolah.</p>
  <h2>A. Rekomendasi Prioritas Kemendikdasmen</h2>`;
  groups.forEach((rows, k) => {
    const i = indByKode(k) || {}; const p = sel(k);
    h += `<div class="ind ${p ? 'sel' : ''}"><div class="ind-head"><input type="checkbox" data-pilih="${esc(k)}" data-sumber="prioritas" ${p ? 'checked' : ''} aria-label="Pilih ${esc(k)}"><div><b>${esc(rows[0].ind)}</b> <span class="pill ${pillCls(i.kategori)}">${esc(i.kategori || rows[0].cap)}</span> <span class="small">skor ${esc(rows[0].skor)}</span> ${deltaHtml(i)} <span class="pill src">Prioritas</span></div></div>`;
    if (p) h += akarHtml(p, rows.map(r => ({ id: r.akarKode || r.akar2, label: r.akar2, sub: r.keg })));
    h += `</div>`;
  });
  const so = sorotan();
  h += `<h2>B. Indikator yang perlu perhatian (di luar rekomendasi)</h2>`;
  h += so.length ? '' : `<p class="small">Tidak ada indikator Kurang atau turun ≥10 poin di luar rekomendasi.</p>`;
  so.forEach(i => {
    const p = sel(i.kode); const subs = anakMasalah(i.kode);
    h += `<div class="ind ${p ? 'sel' : ''}"><div class="ind-head"><input type="checkbox" data-pilih="${esc(i.kode)}" data-sumber="sorotan" ${p ? 'checked' : ''} aria-label="Pilih ${esc(i.kode)}"><div><b>${esc(i.kode)} ${esc(i.nama)}</b> <span class="pill ${pillCls(i.kategori)}">${esc(i.kategori || '–')}</span> <span class="small">skor ${esc(i.skorT)}</span> ${deltaHtml(i)}</div></div>`;
    if (p) h += akarHtml(p, (subs.length ? subs : [i]).map(x => ({ id: x.kode, label: `${x.kode} ${x.nama} (${x.kategori || 'nilai'} ${x.skorT}${x.delta != null && x.delta < 0 ? ', turun ' + Math.abs(x.delta).toLocaleString('id-ID') : ''})` })));
    h += `</div>`;
  });
  const man = S.pilihan.filter(p => p.sumber === 'manual');
  h += `<h2>C. Indikator lain pilihan sekolah</h2><div class="filters"><select id="tambahInd"><option value="">— pilih indikator dari Laporan Rapor —</option>${indSD().filter(i => !sel(i.kode)).map(i => `<option value="${esc(i.kode)}">${esc(i.kode + ' ' + i.nama + ' (' + (i.kategori || 'nilai') + ')')}</option>`).join('')}</select><button class="btn" id="btnTambahInd" type="button">Tambah</button></div>`;
  man.forEach(p => { const i = indByKode(p.kode) || {}; h += `<div class="ind sel"><div class="ind-head"><input type="checkbox" data-pilih="${esc(p.kode)}" data-sumber="manual" checked aria-label="Pilih ${esc(p.kode)}"><div><b>${esc(p.kode)} ${esc(i.nama)}</b> <span class="pill ${pillCls(i.kategori)}">${esc(i.kategori || '–')}</span> <span class="small">skor ${esc(i.skorT)}</span> ${deltaHtml(i)}</div></div>${akarHtml(p, akarOtomatis(p.kode).concat(anakMasalah(p.kode).length ? [] : []))}</div>`; });
  view().innerHTML = h;
}
function akarHtml(p, opts) {
  const pi = S.pilihan.indexOf(p);
  return `<div class="ind-body"><div class="small"><b>Akar masalah</b> (centang yang sesuai kondisi sekolah):</div><div class="akar">${opts.map(o => `<label><input type="checkbox" data-akar="${pi}" value="${esc(o.id)}" data-label="${esc(o.label)}" ${p.akar.some(a => a.id === o.id) ? 'checked' : ''}> <span>${esc(o.label)}${o.sub ? `<br><span class="small">${esc(istilah(o.sub)).slice(0, 220)}${o.sub.length > 220 ? '…' : ''}</span>` : ''}</span></label>`).join('')}</div>
  <div class="field" style="margin-top:8px"><label>Refleksi dan bukti lapangan sekolah</label><textarea data-p="pilihan.${pi}.refleksi" placeholder="Contoh: hasil observasi kelas menunjukkan …; diskusi guru menemukan …">${esc(p.refleksi)}</textarea></div></div>`;
}

function siapkanKegiatan() { // buat kegiatan awal untuk pilihan yang belum punya kegiatan
  S.pilihan.forEach(p => {
    if (S.kegiatan.some(k => k.pilihanId === p.id)) return;
    const R = S.rapor; const rows = R.rekomP.concat(R.rekomK).filter(r => r.indKode === p.kode);
    const akar = p.akar.length ? p.akar : [{ id: p.kode, label: p.kode }];
    akar.forEach(a => {
      const r = rows.find(x => (x.akarKode || x.akar2) === a.id);
      if (r) {
        const kodeSaran = [...new Set(r.arkas.map(kodeDariNama).filter(Boolean))];
        const items = itemInspirasi(r.insp).map(istilah);
        S.kegiatan.push({ id: nid('k'), pilihanId: p.id, akarId: a.id, nama: items[0] || istilah(r.keg), implementasi: '', insp: '', inspItems: items, konteks: istilah(r.keg), biaya: true, aspek: kodeSaran.some(k => k.startsWith('04.')) ? 2 : 1, pj: '', waktu: '', kodeSaran });
      } else {
        const t = indikatorPadanan(a.id) || indikatorPadanan(p.kode);
        const ks = t ? [...kodesDari(t.k), ...kodesDari(t.kp)] : [];
        S.kegiatan.push({ id: nid('k'), pilihanId: p.id, akarId: a.id, nama: t ? t.keg : '', implementasi: '', insp: '', biaya: t ? t.b === 'Ya' : true, aspek: ks[0] && ks[0].startsWith('04.') ? 2 : ks[0] && /^0[57]\./.test(ks[0]) ? 3 : 1, pj: '', waktu: '', kodeSaran: ks });
      }
    });
  });
  S.kegiatan = S.kegiatan.filter(k => S.pilihan.some(p => p.id === k.pilihanId));
  S.arkas = S.arkas.filter(a => S.kegiatan.some(k => k.id === a.kegiatanId && k.biaya));
}
function rRKJP() {
  if (!S.pilihan.length) { view().innerHTML = `<h1>Langkah 4 · RKJP</h1><div class="notice warn">Belum ada indikator yang dipilih. Kembali ke Langkah 3.</div>`; return; }
  siapkanKegiatan();
  let h = `<h1>Langkah 4 · Rencana Kerja Jangka Pendek (RKJP)</h1>
  <p class="lead">Rapikan kegiatan benahi untuk setiap akar masalah. Tulis rincian pelaksanaannya, tandai apakah butuh biaya, dan pilih aspek perencanaan. Tidak semua kegiatan membutuhkan biaya.</p>`;
  S.pilihan.forEach(p => {
    const i = indByKode(p.kode) || {};
    h += `<div class="card"><h3>${esc(p.kode)} ${esc(i.nama || '')} <span class="pill ${pillCls(i.kategori)}">${esc(i.kategori || '')}</span></h3><div class="small">Akar masalah: ${esc(p.akar.map(a => a.label).join('; ') || '–')}</div>`;
    S.kegiatan.filter(k => k.pilihanId === p.id).forEach(k => {
      const ki = S.kegiatan.indexOf(k);
      h += `<div class="keg"><div class="keg-grid">
        <div class="field" style="grid-column:1/-1"><label>Kegiatan benahi</label><textarea data-p="kegiatan.${ki}.nama" style="min-height:48px">${esc(k.nama)}</textarea></div>
        <div class="field" style="grid-column:1/-1"><label>Penjelasan implementasi kegiatan</label><textarea data-p="kegiatan.${ki}.implementasi" placeholder="Siapa, apa, berapa kali, kapan. Contoh: IHT 1 hari untuk 12 guru tentang …">${esc(k.implementasi)}</textarea>
          ${(k.inspItems || []).length ? `<details><summary>Pilihan kegiatan dari Rapor (${k.inspItems.length}) — klik “Pakai” untuk mengganti kegiatan benahi</summary>${k.konteks ? `<div class="small" style="margin-top:6px"><b>Mengapa penting:</b> ${esc(k.konteks)}</div>` : ''}${k.inspItems.map((x, j) => `<div class="insp"><button class="btn sm" type="button" data-pakai="${ki}|${j}">Pakai</button> ${esc(x)}</div>`).join('')}</details>` : ''}</div>
        ${field('Butuh biaya?', `kegiatan.${ki}.biaya`, k.biaya ? 'Ya' : 'Tidak', { select: [['Ya', 'Ya'], ['Tidak', 'Tidak']] })}
        ${field('Aspek perencanaan', `kegiatan.${ki}.aspek`, k.aspek, { select: Object.entries(ASPEK) })}
        ${field('Penanggung jawab', `kegiatan.${ki}.pj`, k.pj, { ph: 'Kepala sekolah / guru kelas …' })}
        ${field('Waktu pelaksanaan', `kegiatan.${ki}.waktu`, k.waktu, { ph: 'Juli–Desember 2027' })}
      </div><div class="row-actions"><button class="btn sm danger" data-hapuskeg="${esc(k.id)}" type="button">Hapus kegiatan</button></div></div>`;
    });
    h += `<button class="btn sm" data-tambahkeg="${esc(p.id)}" type="button">+ Tambah kegiatan untuk indikator ini</button></div>`;
  });
  view().innerHTML = h;
}

function kodeOptions(sel, saran) {
  const s = saran.filter(k => D.codes[k]);
  const opt = k => `<option value="${k}" ${k === sel ? 'selected' : ''}>${k} · ${esc(D.codes[k].u).slice(0, 95)}${rambuKode(k) ? ' [' + { B: 'Buku', P: 'Sarpras', H: 'Honor' }[rambuKode(k)] + ']' : ''}</option>`;
  return `<option value="">— pilih kode ARKAS —</option>${s.length ? `<optgroup label="Disarankan">${s.map(opt).join('')}</optgroup>` : ''}<optgroup label="Semua kode">${KODE_OK.filter(k => !s.includes(k)).map(opt).join('')}</optgroup>`;
}
function rARKAS() {
  const keg = S.kegiatan.filter(k => k.biaya);
  let h = `<h1>Langkah 5 · Rancangan ARKAS</h1>
  <p class="lead">Untuk setiap kegiatan berbiaya, pilih kode ARKAS lalu isi rincian belanja. Ketik nama barang/jasa di kolom uraian untuk memilih item dari <b>SSH Kabupaten Kudus 2027</b>; satuan, harga maksimal, dan kode rekening terisi otomatis. Untuk honor narasumber, pilih tingkat sesuai asal narasumber. Konsumsi hanya minuman/kudapan kemasan dari SSH dan wajib memenuhi syarat (pelatihan/IHT, rapat bersama komite, atau pertemuan orang tua).</p>
  <div class="layout5"><div>`;
  if (!keg.length) h += `<div class="notice warn">Belum ada kegiatan yang membutuhkan biaya. Atur di Langkah 4.</div>`;
  keg.forEach(k => {
    const p = S.pilihan.find(x => x.id === k.pilihanId) || {};
    const rows = S.arkas.filter(a => a.kegiatanId === k.id);
    const kodes = [...new Set(rows.map(a => a.kode))];
    h += `<div class="card"><div class="small">${esc(p.kode || '')} · ${esc(ASPEK[k.aspek] || '')}</div><h3>${esc(k.nama || '(kegiatan belum diberi nama)')}</h3>`;
    if (k.blokBaru || !kodes.length) kodes.push('');
    kodes.forEach(kd => {
      const rr = rows.filter(a => a.kode === kd);
      h += `<div class="kodeblok"><div class="kodehead"><select data-gantikode="${esc(k.id)}" data-lama="${esc(kd)}" aria-label="Kode ARKAS">${kodeOptions(kd, k.kodeSaran || [])}</select>
        ${kd ? `<button class="btn sm" data-isibaku="${esc(k.id)}" data-kode="${esc(kd)}" type="button">Isi contoh rincian</button><button class="btn sm" data-tambahbaris="${esc(k.id)}" data-kode="${esc(kd)}" type="button">+ Baris</button>` : ''}</div>
        ${kd && D.catatan[kd] ? `<div class="msg warn" style="margin-top:4px">${esc(D.catatan[kd])}</div>` : ''}
        ${kd && ATURAN.kodeLarang[kd] ? `<div class="notice bad" style="margin-top:6px">${esc(ATURAN.kodeLarang[kd])}</div>` : ''}`;
      if (rr.length) h += `<div class="tbl-wrap rtw" style="margin-top:8px"><table class="rt"><thead><tr><th>Uraian (barang/jasa)</th><th>Bulan</th><th class="num">Jumlah</th><th>Satuan</th><th class="num">Harga satuan</th><th class="num">Total</th><th></th></tr></thead><tbody>${rr.map(a => barisHtml(a)).join('')}</tbody></table></div>`;
      h += `</div>`;
    });
    h += `<div class="row-actions"><button class="btn sm" data-tambahkode="${esc(k.id)}" type="button">+ Tambah kode ARKAS lain</button></div></div>`;
  });
  h += `</div><aside class="side"><div class="card rambu" id="rambu">${rambuHtml()}</div></aside></div>`;
  view().innerHTML = h;
}
function barisHtml(a) {
  const ai = S.arkas.indexOf(a); const t = num(a.jumlah) * num(a.harga); const pj = (a.uraian || '').length;
  return `<tr data-row="${ai}"><td class="w-u" data-label="Uraian (barang/jasa)"><div class="ac"><input type="text" class="${!a.rek && !/^07\.12\.|^06\.07\./.test(a.kode) && !isNara(a) ? 'cek' : ''}" data-p="arkas.${ai}.uraian" data-ssh="${ai}" value="${esc(a.uraian)}" aria-label="Uraian" autocomplete="off" placeholder="Cek SSH: ketik nama barang/jasa lalu pilih dari daftar"></div>${pj > ATURAN.uraianMax ? `<div class="msg bad">${pj} karakter, maks. ${ATURAN.uraianMax}</div>` : ''}<div class="small" data-info="${ai}">${infoSSH(a)}</div><label class="sd small">Sumber dana <select data-p="arkas.${ai}.sumber" aria-label="Sumber dana">${SUMBER.map(x => `<option ${(a.sumber || 'BOS Reguler') === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label></td>
  <td class="w-b" data-label="Bulan"><select data-p="arkas.${ai}.bulan" aria-label="Bulan"><option value="">—</option>${BULAN.map(b => `<option ${a.bulan === b ? 'selected' : ''}>${b}</option>`).join('')}</select></td>
  <td class="w-j" data-label="Jumlah"><input type="text" inputmode="decimal" data-p="arkas.${ai}.jumlah" value="${esc(a.jumlah)}" aria-label="Jumlah"></td>
  <td class="w-s" data-label="Satuan"><input type="text" data-p="arkas.${ai}.satuan" value="${esc(a.satuan)}" aria-label="Satuan"></td>
  <td class="w-h" data-label="Harga satuan"><input type="text" inputmode="numeric" class="${a.est ? 'est' : ''} ${a.max && num(a.harga) > a.max ? 'lewat' : ''}" data-p="arkas.${ai}.harga" value="${esc(a.harga)}" aria-label="Harga satuan">${a.est ? '<div class="flag">perkiraan, sesuaikan SSH</div>' : ''}</td>
  <td class="num tot" data-label="Total" data-total="${ai}">${rp(t)}</td>
  <td class="aksi" style="white-space:nowrap"><button class="btn sm" data-salinbulan="${ai}" type="button" title="Salin ke bulan lain">+ Bulan</button> <button class="btn sm danger" data-hapusbaris="${ai}" type="button" aria-label="Hapus baris">✕</button></td></tr>`;
}
function saranHtml(a) {
  const ai = S.arkas.indexOf(a); const q = a.q || String(a.uraian || '').replace(/\(.*$/, '').trim();
  const hits = cariSSH(q, 30); const hm = hematSSH(hits);
  const top = hits.slice(0, 3); if (hm >= 0 && !top.includes(hm)) top[2] = hm;
  return `<div class="cekssh"><b>Cek SSH:</b> baris ini belum memakai item SSH. ${top.length ? 'Pilih saran berikut atau klik kotak uraian untuk mencari:' : 'Klik kotak uraian lalu ketik kata kunci untuk mencari.'}${top.length ? `<div class="cekssh-chips">${top.map(i => `<button class="btn sm" type="button" data-pilihssh="${ai}|${i}" title="${esc(SSH[i][0])}">${esc(SSH[i][0].length > 48 ? SSH[i][0].slice(0, 46) + '…' : SSH[i][0])} · ${rp(SSH[i][2])}${i === hm ? ' <em class="hemat">paling hemat</em>' : ''}</button>`).join('')}</div>` : ''}</div>`;
}
function infoSSH(a) {
  const jenis = a.jenis === 'M' ? 'Belanja modal' : 'Barang/jasa';
  const rb = rambuKode(a.kode) ? ' · rambu ' + { B: 'buku', P: 'sarpras', H: 'honor' }[rambuKode(a.kode)] : '';
  let h = jenis + rb;
  if (a.rek) h += ` · <b>SSH</b> ${esc(a.rek)} · batas ${rp(a.max)}${a.otomatis ? ' · <span class="small">pilihan awal otomatis, klik uraian untuk mengganti</span>' : ''}`;
  else if (!/^07\.12\.|^06\.07\./.test(a.kode) && !isNara(a)) h += saranHtml(a);
  if (isNara(a)) { const ai = S.arkas.indexOf(a); h += `<div class="nara"><div class="small"><b>Dari mana narasumbernya?</b> Klik salah satu, harga dan rekening terisi otomatis.</div>${NARA.filter(n => n.i >= 0).map((n, j) => `<button class="btn sm" type="button" data-nara="${ai}|${NARA.indexOf(n)}">${esc(n.t)} · ${rp(SSH[n.i][2])}/jam<small>${esc(n.c)}</small></button>`).join('')}</div>`; }
  if (a.max && num(a.harga) > a.max) h += `<div class="msg bad">Melebihi batas SSH ${rp(a.max)}. ARKAS akan menolak.</div>`;
  if (isKonsumsi(a)) {
    if (ATURAN.makanBerat.test(a.uraian || '')) h += '<div class="msg bad">Makan berat/nasi kotak/snack box tidak tersedia di SSH Kudus. Gunakan minuman atau kudapan kemasan dari SSH.</div>';
    const ai = S.arkas.indexOf(a);
    h += `<label class="syarat"><input type="checkbox" data-syarat="${ai}" ${a.syaratOK ? 'checked' : ''}> Konsumsi: ${ATURAN.syaratKonsumsi}</label>`;
  }
  return h;
}
function rambuHtml() {
  const c = hitung(); const pg = c.pagu;
  const item = (judul, nilai, batas, jenis) => {
    const p = pct(nilai, pg); const lim = batas * 100; let cls = 'ok', msg = '';
    if (!pg) { cls = ''; msg = 'Isi pagu di Langkah 1.'; }
    else if (jenis === 'min') { const kur = batas * pg - nilai; cls = kur > 0 ? 'warn' : 'ok'; msg = kur > 0 ? `Minimal ${rp(batas * pg)}. Kurang ${rp(kur)}, penuhi dari belanja buku rutin.` : 'Sudah memenuhi minimal 10%.'; }
    else { const sisa = batas * pg - nilai; cls = sisa < 0 ? 'bad' : p > lim * 0.8 ? 'warn' : 'ok'; msg = sisa < 0 ? `Melebihi batas ${rp(-sisa)}!` : `Batas ${rp(batas * pg)}. Sisa ruang ${rp(sisa)} untuk belanja rutin.`; }
    return `<div class="item"><div class="t"><span>${judul}</span><span>${fmtPct(p)}</span></div><div class="bar ${cls}"><i style="width:${Math.min(100, p / (jenis === 'min' ? lim : lim) * 100)}%"></i></div><div class="msg ${cls}">${rp(nilai)} · ${msg}</div></div>`;
  };
  const hon = S.arkas.some(a => rambuKode(a.kode) === 'H');
  const s1p = pct(c.sem1, c.total);
  let h = `<h3>Rambu BOSP</h3><div class="small">Pagu ${pg ? rp(pg) : '(belum diisi)'} · Permendikdasmen 8/2026${c.nonBOS ? `<br>Hanya menghitung belanja BOS Reguler. Sumber lain: ${rp(c.nonBOS)}.` : ''}</div>
  <div class="item"><div class="t"><span>Total kegiatan benahi</span><span>${fmtPct(pct(c.total, pg))}</span></div><div class="msg">${rp(c.total)}${pg ? ` · sisa ${rp(pg - c.total)} untuk belanja rutin` : ''}</div>${pg && c.total > pg ? '<div class="msg bad">Melebihi pagu!</div>' : ''}</div>
  ${item('Buku (min. 10%)', c.B, ATURAN.bukuMin, 'min')}
  ${item('Sarpras (maks. 20%)', c.P, ATURAN.sarprasMax, 'max')}
  ${item(`Honor (maks. ${c.honorMax * 100}%)`, c.H, c.honorMax, 'max')}
  <div class="item"><div class="t"><span>Rencana per tahap</span></div><div class="msg">Jan–Jun: ${rp(c.sem1)} (${fmtPct(s1p)})<br>Jul–Des: ${rp(c.sem2)}</div>${c.total && s1p < 30 ? '<div class="msg warn">Belanja paruh pertama kecil. Tahap 2 baru cair jika dana tahap 1 terpakai minimal 50%. Pertimbangkan memajukan sebagian kegiatan.</div>' : ''}</div>`;
  if (hon) h += `<div class="item cek"><div class="t"><span>Syarat honor (Pasal 43)</span></div>${[['asn', 'Bukan ASN'], ['dapodik', 'Tercatat di Dapodik'], ['nuptk', 'Memiliki NUPTK'], ['tpg', 'Belum menerima tunjangan profesi']].map(([k, t]) => `<label><input type="checkbox" data-honor="${k}" ${S.honorCek[k] ? 'checked' : ''}> ${t}</label>`).join('')}</div>`;
  if (c.larang.length) h += `<div class="item msg bad">Ada kode yang tidak boleh dibiayai: ${[...new Set(c.larang)].join(', ')}.</div>`;
  if (c.est) h += `<div class="item msg warn">${c.est} baris masih memakai harga perkiraan.</div>`;
  if (c.lewat) h += `<div class="item msg bad">${c.lewat} baris melebihi batas harga SSH.</div>`;
  if (c.nonSSH) h += `<div class="item msg warn">${c.nonSSH} baris belum dicocokkan dengan item SSH.</div>`;
  if (c.konsumsi) h += `<div class="item"><div class="t"><span>Konsumsi (syarat ketat)</span><span>${fmtPct(pct(c.konsumsiRp, c.pagu))}</span></div><div class="msg ${c.konsumsiBelum || c.makanBerat ? 'warn' : 'ok'}">${rp(c.konsumsiRp)} · ${c.konsumsi} baris${c.konsumsiBelum ? `, ${c.konsumsiBelum} belum dicentang syaratnya` : ', semua syarat dicentang'}${c.makanBerat ? `; ${c.makanBerat} baris makan berat (tidak ada di SSH)` : ''}. Tanpa batas persentase.</div></div>`;
  if (c.kosong) h += `<div class="item msg warn">${c.kosong} baris belum lengkap (kode, bulan, jumlah, atau harga).</div>`;
  return h;
}
function refreshRambu() { const r = $('#rambu'); if (r) r.innerHTML = rambuHtml(); refreshKurang(); }

function cekAkhir() {
  const c = hitung(); const I = S.identitas; const L = [];
  const add = (ok, t, lvl) => L.push({ ok, t, lvl: ok ? '' : (lvl || 'x') });
  add(I.nama && I.kepsek && I.pengawas, 'Identitas sekolah, kepala sekolah, dan pengawas terisi', 'w');
  add(!!S.rapor, 'File Rapor sudah diunggah');
  add(S.pilihan.length > 0, `${S.pilihan.length} indikator dipilih untuk dibenahi`);
  add(S.pilihan.every(p => p.akar.length), 'Setiap indikator punya akar masalah', 'w');
  add(S.kegiatan.length > 0, `${S.kegiatan.length} kegiatan benahi di RKJP (${S.kegiatan.filter(k => k.biaya).length} berbiaya)`);
  add(!c.kosong, c.kosong ? `${c.kosong} baris ARKAS belum lengkap` : `${S.arkas.length} baris rancangan ARKAS lengkap`, 'w');
  add(!!c.pagu, 'Pagu BOSP terisi', 'w');
  if (c.pagu) { add(c.total <= c.pagu, `Total kegiatan benahi ${rp(c.total)} (${fmtPct(pct(c.total, c.pagu))} pagu)`); add(c.P <= ATURAN.sarprasMax * c.pagu, 'Sarpras dalam batas 20%'); add(c.H <= c.honorMax * c.pagu, `Honor dalam batas ${c.honorMax * 100}%`); add(c.B >= ATURAN.bukuMin * c.pagu, c.B >= ATURAN.bukuMin * c.pagu ? 'Buku sudah ≥10%' : `Buku dari kegiatan benahi baru ${fmtPct(pct(c.B, c.pagu))}; sisanya wajib dari belanja buku rutin`, 'w'); }
  if (S.arkas.some(a => rambuKode(a.kode) === 'H')) add(Object.values(S.honorCek).every(Boolean), 'Syarat honor sudah dicentang semua', 'w');
  add(!c.larang.length, 'Tidak ada kode yang dilarang (LKS)');
  add(!c.est, c.est ? `${c.est} harga masih perkiraan, sesuaikan SSH` : 'Tidak ada harga perkiraan', 'w');
  add(!c.lewat, c.lewat ? `${c.lewat} baris melebihi batas harga SSH Kudus` : 'Semua harga dalam batas SSH');
  add(!c.nonSSH, c.nonSSH ? `${c.nonSSH} baris belum dicocokkan dengan item SSH` : 'Semua uraian cocok dengan item SSH', 'w');
  if (c.konsumsi) { add(!c.konsumsiBelum, c.konsumsiBelum ? `${c.konsumsiBelum} baris konsumsi belum dicentang syaratnya` : `Konsumsi ${rp(c.konsumsiRp)}: semua baris memenuhi syarat`, 'w'); add(!c.makanBerat, c.makanBerat ? `${c.makanBerat} baris konsumsi makan berat (tidak ada di SSH Kudus)` : 'Konsumsi hanya minuman/kudapan kemasan'); }
  add(!c.panjang, 'Uraian tidak melebihi 500 karakter');
  const LJ = S.lanjut; add(!!(LJ && (LJ.profil.lingk.length || LJ.profil.ortu || LJ.profil.unggul.length)), 'Profil sekolah (Analisis Lanjutan) diisi', 'w');
  add(!!(LJ && LJ.swot.O.length && LJ.swot.T.length), 'Peluang dan ancaman SWOT dipilih', 'w');
  add(!!(LJ && LJ.spmi.s3 && LJ.spmi.s4 && LJ.spmi.s5 && LJ.spmi.tpmps), 'Status SPMI dan TPMPS diisi', 'w');
  return L;
}
function rLaporan() {
  const L = cekAkhir();
  view().innerHTML = `<h1>Langkah ${ringkasMode() ? 4 : 7} · Laporan dan Unduhan</h1>
  <p class="lead">Periksa daftar berikut, lalu unduh dokumen. Kirim <b>Laporan Word</b> dan <b>File Kerja</b> kepada pengawas. Saat membuka Laporan di Word, jika muncul pertanyaan <i>“update the fields?”</i>, klik <b>Yes/Ya</b> agar nomor halaman di daftar isi terisi.</p>
  ${ringkasMode() ? `<div class="notice">Ingin memeriksa indikator, akar masalah, kegiatan, atau kode ARKAS secara rinci? <button class="btn sm" type="button" data-mode="rinci" data-ke="2">Buka mode rinci</button></div>` : ''}
  <div class="card"><h3>Pemeriksaan</h3><ul class="chk">${L.map(x => `<li class="${x.lvl}">${esc(x.t)}</li>`).join('')}</ul></div>
  <div class="card"><h3>Pratinjau</h3><p class="small">Baca isi laporan di layar sebelum diunduh. Jika ada yang kurang, kembali ke langkah terkait lalu buka pratinjau lagi.</p><div class="dl"><button class="btn" id="pvLaporan" type="button">Pratinjau Laporan PBD<small>Sampul, pengesahan, kata pengantar, daftar isi, BAB I–X</small></button><button class="btn" id="pvLampiran" type="button">Pratinjau RKJP dan ARKAS<small>Lampiran tabel</small></button></div></div>
  <div class="card"><h3>Unduh</h3><div class="dl">
    <button class="btn primary" id="dlLaporan" type="button">Laporan PBD (Word, A4)<small style="color:#dfe7f3">Format resmi: sampul, pengesahan, kata pengantar, daftar isi, BAB I–X</small></button>
    <button class="btn" id="dlLampiran" type="button">RKJP dan ARKAS (Word)<small>Lampiran tabel untuk rapat dan bendahara</small></button>
    <button class="btn" id="dlExcel" type="button">RKJP dan ARKAS (Excel)<small>Urutan kolom sama dengan isian ARKAS</small></button>
    ${S.rapor && S.rapor.berkas ? `<button class="btn" id="dlRapor" type="button">Rapor PBD resmi terisi (Excel)<small>File Rapor asli dengan lembar RKJP dan ARKAS terisi</small></button>` : S.rapor ? `<label class="btn" for="fileRaporAsli">Rapor PBD resmi terisi (Excel)<small>Pilih lagi file Rapor asli (.xlsx) untuk membuatnya</small><input type="file" id="fileRaporAsli" accept=".xlsx" hidden></label>` : ''}
    <button class="btn" id="dlKerja" type="button">File Kerja (.json)<small>Untuk melanjutkan atau dikirim ke pengawas</small></button>
  </div></div>
  <div class="card"><h3>Perkaya narasi dengan AI (opsional)</h3>
    <p class="small">Tombol ini menyalin prompt berisi ringkasan data sekolah (tanpa nama sekolah dan NPSN). Tempel ke Claude atau Gemini, lalu salin jawabannya ke kotak di bawah. Teks ini akan masuk ke laporan sebagai “Catatan Analisis Tambahan”. Periksa kembali isinya sebelum dipakai.</p>
    <button class="btn" id="salinPrompt" type="button">Salin prompt untuk AI</button>
    <div class="field" style="margin-top:10px"><label>Narasi tambahan dari AI (opsional)</label><textarea data-p="catatanAI" style="min-height:120px">${esc(S.catatanAI)}</textarea></div></div>`;
}

/* ---------------- interaksi ---------------- */
function setPath(path, val) {
  const ks = path.split('.'); let o = S; for (let i = 0; i < ks.length - 1; i++) { if (o[ks[i]] == null) o[ks[i]] = {}; o = o[ks[i]]; }
  const last = ks[ks.length - 1];
  if (ks[0] === 'kegiatan' && last === 'biaya') val = val === 'Ya';
  if (ks[0] === 'kegiatan' && last === 'aspek') val = +val;
  if (ks[0] === 'arkas' && last === 'harga') o.est = false;
  o[last] = val;
}
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'cari') { rIdx.cari = t.value; $('#tbInd').innerHTML = tabelInd(); return; }
  if (t.dataset.p) {
    setPath(t.dataset.p, t.value); save();
    if (t.dataset.ssh != null) { const a = S.arkas[+t.dataset.ssh]; if (a.rek) { a.rek = ''; a.max = null; } tampilSaran(t); }
    if (t.dataset.p.startsWith('arkas.')) { const ai = +t.dataset.p.split('.')[1]; const a = S.arkas[ai]; const inf = document.querySelector(`[data-info="${ai}"]`); if (inf) inf.innerHTML = infoSSH(a); const hi = document.querySelector(`[data-p="arkas.${ai}.harga"]`); if (hi) hi.classList.toggle('lewat', !!(a.max && num(a.harga) > a.max)); const td = document.querySelector(`[data-total="${ai}"]`); if (td) td.textContent = rp(num(a.jumlah) * num(a.harga)); if (t.classList.contains('est') && t.dataset.p.endsWith('harga')) { t.classList.remove('est'); const f = t.parentNode.querySelector('.flag'); if (f) f.remove(); } refreshRambu(); }
    if (t.dataset.p.startsWith('identitas.pagu')) {}
  }
});
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.dataset && t.dataset.ssh != null && !t.isConnected) return;
  if (t.id === 'fkat') { rIdx.kat = t.value; $('#tbInd').innerHTML = tabelInd(); return; }
  if (t.id === 'fileRapor' && t.files[0]) return muatRapor(t.files[0]);
  if (t.id === 'fileKerja' && t.files[0]) return bukaKerja(t.files[0]);
  if (t.id === 'fileRaporAsli' && t.files[0]) return unduhRaporTerisi(t.files[0]);
  if (t.dataset && (t.dataset.p || t.dataset.pilih || t.hasAttribute('data-akar') || t.hasAttribute('data-syarat') || t.dataset.gantikode || t.dataset.honor || t.dataset.ttd)) tandai();
  if (t.dataset.ttd && t.files[0]) {
    const f = t.files[0]; if (f.size > 1.5e6) { toast('Ukuran gambar terlalu besar (maks. 1,5 MB).'); return; }
    const r = new FileReader(); r.onload = () => { S.identitas[t.dataset.ttd] = r.result; render(); }; r.readAsDataURL(f); return;
  }
  if (t.dataset.pilih) {
    const k = t.dataset.pilih;
    if (t.checked) { const auto = t.dataset.sumber === 'prioritas' ? (S.rapor.rekomP.filter(r => r.indKode === k)).map(r => ({ id: r.akarKode || r.akar2, label: r.akar2 })) : akarOtomatis(k); S.pilihan.push({ id: nid('p'), kode: k, sumber: t.dataset.sumber, akar: auto.filter((a, i, arr) => arr.findIndex(x => x.id === a.id) === i), refleksi: '' }); }
    else { S.pilihan = S.pilihan.filter(p => p.kode !== k); }
    render(); return;
  }
  if (t.dataset.akar != null && t.dataset.akar !== undefined && t.hasAttribute('data-akar')) {
    const p = S.pilihan[+t.dataset.akar]; if (!p) return;
    if (t.checked) { if (!p.akar.some(a => a.id === t.value)) p.akar.push({ id: t.value, label: t.dataset.label }); } else p.akar = p.akar.filter(a => a.id !== t.value);
    S.kegiatan = S.kegiatan.filter(k => k.pilihanId !== p.id || p.akar.some(a => a.id === k.akarId) || !k.akarId);
    save(); refreshKurang(); return;
  }
  if (t.dataset.honor) { S.honorCek[t.dataset.honor] = t.checked; save(); return; }
  if (t.dataset.syarat != null && t.hasAttribute('data-syarat')) { const a = S.arkas[+t.dataset.syarat]; if (a) { a.syaratOK = t.checked; save(); refreshRambu(); } return; }
  if (t.dataset.gantikode) {
    const kid = t.dataset.gantikode, lama = t.dataset.lama, baru = t.value;
    if (lama) S.arkas.forEach(a => { if (a.kegiatanId === kid && a.kode === lama) { a.kode = baru; const b = (D.rincian[baru] || [])[0]; if (b) a.jenis = b.j; } });
    else if (baru) { const k = S.kegiatan.find(x => x.id === kid); if (k) k.blokBaru = false; if (ATURAN.kodeLarang[baru]) toast(ATURAN.kodeLarang[baru]); tambahBaku(kid, baru); }
    render(); return;
  }
  if (t.dataset.p) {
    setPath(t.dataset.p, t.value); save();
    if (/^kegiatan\.\d+\.(biaya|aspek)$/.test(t.dataset.p)) { S.arkas = S.arkas.filter(a => S.kegiatan.some(k => k.id === a.kegiatanId && k.biaya)); }
    if (t.dataset.p.startsWith('arkas.') || t.dataset.p.startsWith('identitas.')) refreshRambu(); else refreshKurang();
  }
});
/* saran SSH */
function tutupSaran() { document.querySelectorAll('.sug').forEach(x => x.remove()); }
function tampilSaran(inp) {
  tutupSaran(); const ai = +inp.dataset.ssh; const a = S.arkas[ai]; let q = inp.value;
  if ((!q || /\(.*\)/.test(q) || /cari item SSH/i.test(q)) && a.q) q = a.q;
  const hits = cariSSH(q); const hm = hematSSH(hits); const box = document.createElement('div'); box.className = 'sug';
  box.innerHTML = hits.length ? hits.map(i => `<button type="button" data-pilihssh="${ai}|${i}"><span>${esc(SSH[i][0])}${i === hm ? ' <em class="hemat">paling hemat</em>' : ''}</span><small>${esc(SSH[i][1])} · batas ${rp(SSH[i][2])} · ${esc(SSH[i][3])}${SSH[i][4] === 'M' ? ' · modal' : ''}</small></button>`).join('') : `<div class="small" style="padding:8px">Tidak ditemukan di SSH untuk “${esc(q)}”. Coba kata lain${q ? '' : ' (ketik minimal 2 huruf)'}.</div>`;
  inp.parentNode.appendChild(box);
}
document.addEventListener('focusin', e => { if (e.target.dataset && e.target.dataset.ssh != null) tampilSaran(e.target); });
document.addEventListener('mousedown', e => { const b = e.target.closest && e.target.closest('[data-pilihssh]'); if (b) { e.preventDefault(); const [ai, i] = b.dataset.pilihssh.split('|').map(Number); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); const a = S.arkas[ai], x = SSH[i]; Object.assign(a, { uraian: x[0], satuan: x[1], harga: String(x[2]), max: x[2], rek: x[3], jenis: x[4] === 'M' ? 'M' : 'BJ', est: false, otomatis: false }); tandai(); tutupSaran(); render(); return; } if (!(e.target.closest && e.target.closest('.ac'))) tutupSaran(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') tutupSaran(); });
function tambahBaku(kid, kode) {
  const base = D.rincian[kode] || [{ u: '', s: '', h: null, j: 'BJ' }];
  base.forEach(b => { const a = { id: nid('a'), kegiatanId: kid, kode, uraian: b.u, bulan: '', jumlah: '', satuan: b.s, harga: b.h == null ? '' : String(b.h), est: false, jenis: b.j, rek: b.rek || '', max: b.max || null, q: b.q || '' }; terapkanDefault(a); S.arkas.push(a); });
}
document.addEventListener('click', e => {
  const t = e.target.closest('button,[data-go]'); if (!t) return;
  const d = t.dataset;
  if (d.go != null) { S.step = +d.go; render(); window.scrollTo(0, 0); return; }
  if (d.gor != null) { S.stepR = +d.gor; render(); window.scrollTo(0, 0); return; }
  if (d.mode) { gantiMode(d.mode, d.ke); return; }
  if (d.perbaiki != null) { const st = +d.perbaiki; if (!ringkasMode() && st !== S.step) { S.step = st; render(); } sorot(d.sel); return; }
  if (d.nara) { const [ai, j] = d.nara.split('|').map(Number); const a = S.arkas[ai], x = SSH[NARA[j].i]; if (a && x) { Object.assign(a, { uraian: x[0], satuan: x[1], harga: String(x[2]), max: x[2], rek: x[3], jenis: 'BJ', est: false }); render(); toast('Honor narasumber: ' + NARA[j].t + ', ' + rp(x[2]) + ' per jam. Isi jumlah jam.'); } return; }
  if (d.hapusttd || d.tambahkeg || d.hapuskeg || d.pakai || d.isibaku || d.tambahbaris || d.tambahkode || d.salinbulan || d.hapusbaris || d.nara || t.id === 'btnTambahInd') tandai();
  if (d.hapusttd) { S.identitas[d.hapusttd] = ''; render(); return; }
  if (d.tambahkeg) { S.kegiatan.push({ id: nid('k'), pilihanId: d.tambahkeg, akarId: '', nama: '', implementasi: '', insp: '', biaya: true, aspek: 1, pj: '', waktu: '', kodeSaran: [] }); render(); return; }
  if (d.hapuskeg) { if (!confirmRingan('Hapus kegiatan ini beserta rincian ARKAS-nya?')) return; S.kegiatan = S.kegiatan.filter(k => k.id !== d.hapuskeg); S.arkas = S.arkas.filter(a => a.kegiatanId !== d.hapuskeg); render(); return; }
  if (d.pakai) { const [ki, j] = d.pakai.split('|').map(Number); const k = S.kegiatan[ki]; if (k) { k.nama = k.inspItems[j]; render(); } return; }
  if (d.isibaku) { tambahBaku(d.isibaku, d.kode); render(); return; }
  if (d.tambahbaris) { const b = (D.rincian[d.kode] || [])[0]; S.arkas.push({ id: nid('a'), kegiatanId: d.tambahbaris, kode: d.kode, uraian: '', bulan: '', jumlah: '', satuan: '', harga: '', est: false, jenis: b ? b.j : 'BJ' }); render(); return; }
  if (d.tambahkode) { const k = S.kegiatan.find(x => x.id === d.tambahkode); if (k) k.blokBaru = true; render(); return; }
  if (d.salinbulan) { const a = S.arkas[+d.salinbulan]; const c = Object.assign({}, a, { id: nid('a'), bulan: '' }); S.arkas.splice(+d.salinbulan + 1, 0, c); render(); return; }
  if (d.hapusbaris) { S.arkas.splice(+d.hapusbaris, 1); render(); return; }
  switch (t.id) {
    case 'btnNext': if (ringkasMode()) S.stepR = Math.min(STEPS_R.length - 1, stepR() + 1); else S.step = Math.min(STEPS.length - 1, S.step + 1); render(); window.scrollTo(0, 0); break;
    case 'btnPrev': if (ringkasMode()) S.stepR = Math.max(0, stepR() - 1); else S.step = Math.max(0, S.step - 1); render(); window.scrollTo(0, 0); break;
    case 'btnTambahInd': { const k = $('#tambahInd').value; if (!k) return; S.pilihan.push({ id: nid('p'), kode: k, sumber: 'manual', akar: akarOtomatis(k), refleksi: '' }); render(); break; }
    case 'btnSimpan': case 'dlKerja': simpanKerja(); { const n = $('#ingat'); if (n) n.remove(); } break;
    case 'btnNanti': try { localStorage.setItem(INGAT, String(Date.now() + 864e5)); } catch (e) {} { const n = $('#ingat'); if (n) n.remove(); } break;
    case 'btnBuka': $('#fileKerja').click(); break;
    case 'btnBaru': if (confirmRingan('Mulai baru? Isian yang belum disimpan sebagai File Kerja akan hilang.')) { S = blank(); render(); } break;
    case 'dlLaporan': window.SIGAP_EXPORT.laporan(S, false).catch(err); break;
    case 'dlLampiran': window.SIGAP_EXPORT.laporan(S, true).catch(err); break;
    case 'pvLaporan': try { window.SIGAP_EXPORT.pratinjau(S, false); } catch (x) { err(x); } break;
    case 'pvLampiran': try { window.SIGAP_EXPORT.pratinjau(S, true); } catch (x) { err(x); } break;
    case 'dlExcel': window.SIGAP_EXPORT.excel(S).catch(err); break;
    case 'dlRapor': unduhRaporTerisi(); break;
    case 'salinPrompt': salinPrompt(); break;
    case 'btnAuto': susunOtomatis(); render(); toast('Susun otomatis selesai. Periksa isian yang ditandai di setiap langkah.'); break;
  }
});
function confirmRingan(m) { try { return window.confirm(m); } catch (e) { return true; } }
const err = e => { console.error(e); toast('Gagal membuat file: ' + (e && e.message || e)); };
async function muatRapor(f) {
  try {
    toast('Membaca file Rapor…');
    const R = await bacaRapor(f);
    R.berkas = await keB64(f);
    const ganti = S.rapor && S.rapor.nama !== R.nama;
    S.rapor = R; S.diubah = new Date().toISOString();
    if (ganti || !S.pilihan.length) { S.pilihan = []; S.kegiatan = []; S.arkas = []; S.autoInfo = null; if (S.lanjut) S.lanjut.init = {}; }
    if (!S.identitas.nama && R.nama) S.identitas.nama = R.nama;
    if (!S.pilihan.length) pilihPrioritas(R);
    if (ringkasMode() && !S.arkas.length) susunOtomatis();
    render(); toast(`Rapor ${R.nama} terbaca: ${indSD().length} indikator.${ringkasMode() && S.autoInfo ? ' Rencana sudah tersusun otomatis.' : ''}`);
  } catch (e) { console.error(e); toast(e.message || 'File tidak dapat dibaca.'); }
}
async function keB64(f) { const u = new Uint8Array(await f.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); }
async function unduhRaporTerisi(fileAsli) {
  try {
    let baru = null;
    if (fileAsli) { baru = new Uint8Array(await fileAsli.arrayBuffer()); S.rapor.berkas = await keB64(fileAsli); save(); }
    const r = await window.SIGAP_RAPOR.raporTerisi(S, baru);
    toast(`Rapor terisi diunduh: ${r.rkjp} kegiatan RKJP dan ${r.arkas} baris ARKAS${r.nonBOS ? ` (${r.nonBOS} baris non-BOS tidak dimasukkan)` : ''}.`);
    if (fileAsli) render();
  } catch (e) { console.error(e); toast(e.message || 'Gagal membuat file Rapor terisi.'); }
}
/* Pengingat menyimpan File Kerja: muncul bila ada perubahan yang belum disimpan dan File Kerja terakhir lebih dari 1 hari lalu (atau belum pernah). "Nanti" menunda 1 hari di perangkat ini. */
const INGAT = 'sigap-pbd-ingat';
function ingatHtml() {
  if (!S.rapor || !S.diubah) return '';
  const now = Date.now(), ub = Date.parse(S.diubah), sv = S.disimpan ? Date.parse(S.disimpan) : 0;
  if (sv && ub <= sv + 5000) return '';
  if (sv && now - sv < 864e5) return '';
  let tunda = 0; try { tunda = +localStorage.getItem(INGAT) || 0; } catch (e) {}
  if (now < tunda) return '';
  const kapan = sv ? `File Kerja terakhir disimpan ${new Date(sv).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}.` : 'Isian ini belum pernah disimpan sebagai File Kerja.';
  return `<div class="notice warn ingat" id="ingat"><b>Simpan pekerjaan Anda.</b> ${kapan} Isian hanya tersimpan di peramban ini dan bisa hilang bila riwayat peramban dibersihkan. <span class="ingat-act"><button class="btn sm primary" type="button" id="dlKerja">Simpan File Kerja sekarang</button> <button class="btn sm" type="button" id="btnNanti">Nanti</button></span></div>`;
}
function simpanKerja() {
  S.disimpan = new Date().toISOString();
  const nama = (S.identitas.nama || 'sekolah').replace(/[^A-Za-z0-9 _-]/g, '').trim().replace(/\s+/g, '-');
  S.diubah = S.disimpan; save(true);
  unduh(new Blob([JSON.stringify(S)], { type: 'application/json' }), `SIGAP-PBD_${nama}_${(d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'))(new Date())}.json`);
  toast('File Kerja tersimpan. Kirim file ini ke pengawas atau buka lagi nanti.');
}
async function bukaKerja(f) {
  try { const o = JSON.parse(await f.text()); if (o.app !== 'SIGAP-PBD') throw new Error('Bukan File Kerja SIGAP PBD.'); S = Object.assign(blank(), o); S.identitas = Object.assign(blank().identitas, o.identitas || {}); S.diubah = o.disimpan || null; const lp = sesuaikanSSH(); save(true); render(); toast('File Kerja dibuka: ' + (S.identitas.nama || '') + (lp ? ` · ${lp} baris ARKAS memakai item SSH lama, pilih ulang dari SSH ${(window.SIGAP_SSH || {}).versi}` : '')); }
  catch (e) { toast(e.message || 'File Kerja tidak dapat dibuka.'); }
  $('#fileKerja').value = '';
}
function unduh(blob, nama) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nama; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }
function salinPrompt() {
  const c = hitung(); const R = S.rapor; if (!R) { toast('Unggah Rapor terlebih dahulu.'); return; }
  const lines = [];
  lines.push('Anda adalah konsultan manajemen pendidikan untuk Perencanaan Berbasis Data (PBD) sekolah dasar di Indonesia.');
  lines.push('Tulis narasi analisis formal dalam bahasa Indonesia (maksimal 900 kata) berisi: (1) analisis SWOT singkat berbasis data Rapor, (2) keterkaitan akar masalah dengan kegiatan benahi, (3) kesimpulan, evaluasi, saran perbaikan, dan langkah tindak lanjut sekolah.');
  lines.push('Aturan: jangan mengubah atau mengarang angka; gunakan istilah KSP (bukan KOSP), Kurikulum Nasional, dan Rumah Pendidikan (bukan PMM). Jangan menulis nama sekolah.');
  lines.push(''); lines.push(`DATA RAPOR PENDIDIKAN ${R.tahun} (jenjang SD):`);
  indSD().filter(i => i.kategori && i.kategori !== 'Tidak tersedia' && i.kode.split('.').length === 2).forEach(i => lines.push(`- ${i.kode} ${i.nama}: ${i.kategori}, skor ${i.skorT}${i.delta != null ? ', ' + i.perubahan : ''}`));
  const so = sorotan(); if (so.length) { lines.push(''); lines.push('Indikator Kurang/turun tajam di luar rekomendasi:'); so.forEach(i => lines.push(`- ${i.kode} ${i.nama}: ${i.kategori || ''} ${i.skorT} ${i.perubahan || ''}`)); }
  lines.push(''); lines.push('PRIORITAS DAN AKAR MASALAH:');
  S.pilihan.forEach(p => lines.push(`- ${p.kode} ${(indByKode(p.kode) || {}).nama || ''}; akar: ${p.akar.map(a => a.label).join('; ')}; refleksi sekolah: ${p.refleksi || '-'}`));
  lines.push(''); lines.push('RKJP (kegiatan benahi):');
  S.kegiatan.forEach(k => lines.push(`- ${k.nama} (${k.biaya ? 'berbiaya' : 'tanpa biaya'}; ${ASPEK[k.aspek]})${k.implementasi ? ': ' + k.implementasi : ''}`));
  lines.push(''); lines.push(`RANCANGAN ANGGARAN: total kegiatan benahi ${rp(c.total)}${c.pagu ? ' dari pagu ' + rp(c.pagu) : ''}; buku ${rp(c.B)}, sarpras ${rp(c.P)}, honor ${rp(c.H)}.`);
  const txt = istilah(lines.join('\n'));
  (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => toast('Prompt tersalin. Tempel di Claude atau Gemini.')).catch(() => { const ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); toast('Prompt tersalin.'); } catch (e) { toast('Gagal menyalin.'); } ta.remove(); });
}
// seret-lepas file rapor
document.addEventListener('dragover', e => { const d = e.target.closest && e.target.closest('#drop'); if (d) { e.preventDefault(); d.classList.add('over'); } });
document.addEventListener('dragleave', e => { const d = e.target.closest && e.target.closest('#drop'); if (d) d.classList.remove('over'); });
document.addEventListener('drop', e => { const d = e.target.closest && e.target.closest('#drop'); if (d) { e.preventDefault(); d.classList.remove('over'); const f = e.dataTransfer.files[0]; if (f) muatRapor(f); } });

window.SIGAP = { cariSSH, SSH, isKonsumsi, get S() { return S; }, hitung, indSD, indByKode, sorotan, alasanPilih, istilah, ringkas, ASPEK, BULAN, ATURAN, rambuKode, unduh, num, rp, fmtPct, pct, cekAkhir, render, save, esc, tandai, SUMBER, isBOS };
// render pertama setelah semua skrip (lanjut.js, export.js) termuat
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', render); else render();
if (lepasAwal) { save(); setTimeout(() => toast(`${lepasAwal} baris ARKAS memakai item SSH lama, pilih ulang dari SSH ${(window.SIGAP_SSH || {}).versi}`), 400); }
})();
