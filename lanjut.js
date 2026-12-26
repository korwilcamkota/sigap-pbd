/* SIGAP PBD — Langkah Analisis Lanjutan: profil, 8 SNP, SWOT, SPMI, rekomendasi program,
   program kerja kepala sekolah, 7 KAIH, dan saran. Isian otomatis dari data Rapor; sekolah memilih/mengubah. */
(function () {
'use strict';
const G = () => window.SIGAP;
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const n1 = x => Math.abs(x).toLocaleString('id-ID', { maximumFractionDigits: 2 });

const OPSI = {
  lingk: ['Pusat kota', 'Permukiman padat penduduk', 'Dekat kawasan industri/pabrik', 'Dekat pasar/kawasan perdagangan', 'Pinggiran kota/semi pedesaan', 'Lingkungan religius/pesantren'],
  ortu: ['Pekerja pabrik/buruh', 'Pedagang/wiraswasta', 'ASN/karyawan', 'Campuran'],
  unggul: ['Religius/keagamaan', 'Literasi', 'Numerasi/olimpiade sains', 'Seni dan budaya', 'Olahraga', 'Pramuka', 'Lingkungan hidup/Adiwiyata', 'Sekolah ramah anak', 'Pendidikan inklusif', 'Digital/TIK', 'Bahasa Inggris'],
  fasilitas: ['Perpustakaan', 'Laboratorium komputer', 'UKS', 'Lapangan olahraga', 'Musala', 'Kebun sekolah/greenhouse', 'Ruang kesenian'],
  snp: [
    { n: 'Standar Kompetensi Lulusan', k: ['A.1', 'A.2', 'A.3', 'D.19'], f: ['Pembelajaran belum terdiferensiasi sesuai kemampuan murid', 'Pembiasaan membaca/berhitung belum rutin', 'Dukungan belajar di rumah terbatas', 'Program pembiasaan karakter/7 KAIH belum terjadwal'] },
    { n: 'Standar Isi', k: ['D.1.4', 'D.1.5'], f: ['KSP belum ditelaah ulang', 'Guru belum memahami CP/ATP', 'Bahan ajar bahasa daerah terbatas'] },
    { n: 'Standar Proses', k: ['D.1.1', 'D.1.2', 'D.1.3', 'D.2', 'D.4', 'D.6', 'D.8', 'D.10', 'D.18'], f: ['Metode pembelajaran masih berpusat pada guru', 'Manajemen kelas/disiplin positif belum konsisten', 'Komunitas belajar belum rutin', 'TPPK belum optimal', 'Layanan murid berkebutuhan khusus belum memadai'] },
    { n: 'Standar Penilaian', k: ['D.1.6'], f: ['Asesmen diagnostik belum dilakukan', 'Hasil asesmen belum dipakai untuk perbaikan pembelajaran', 'Umpan balik kepada murid terbatas'] },
    { n: 'Standar Pendidik dan Tenaga Kependidikan', k: ['C.3', 'C.4'], f: ['Pelatihan belum sesuai kebutuhan guru', 'Guru merangkap/jumlah guru kurang', 'Pemanfaatan Rumah Pendidikan belum optimal'] },
    { n: 'Standar Sarana dan Prasarana', k: ['E.6', 'E.7'], f: ['Rasio buku belum terpenuhi', 'Ruang rusak/kurang layak', 'Sanitasi belum memadai', 'Perawatan belum terjadwal'] },
    { n: 'Standar Pengelolaan', k: ['D.3', 'E.1', 'E.5', 'E.8'], f: ['Supervisi akademik belum berkelanjutan', 'Peran komite/orang tua belum optimal', 'Kebijakan sekolah belum tersosialisasi'] },
    { n: 'Standar Pembiayaan', k: ['E.2', 'E.3'], f: ['Anggaran pengembangan guru belum dialokasikan', 'Perencanaan anggaran belum berbasis data', 'Pelaporan belum tepat waktu'] }
  ],
  kondisi: ['Sesuai data Rapor', 'Lebih baik dari data', 'Lebih buruk dari data', 'Perlu data tambahan'],
  swotS: ['Guru kompak dan kolaboratif', 'Kepala sekolah aktif melakukan pembinaan', 'Komite aktif', 'Budaya religius kuat', 'Lokasi strategis', 'Prestasi lomba murid', 'Hubungan baik dengan orang tua'],
  swotW: ['Jumlah guru kurang/merangkap', 'Banyak guru mendekati pensiun', 'Ruang dan lahan terbatas', 'Administrasi belum digital', 'Partisipasi orang tua rendah'],
  swotO: ['Dukungan komite dan orang tua', 'Program pelatihan PBG Kabupaten Kudus', 'Bakti Pendidikan Djarum Foundation', 'Program peningkatan mutu Disdikpora (mis. CERMAT)', 'Kegiatan gugus/KKG', 'Platform Rumah Pendidikan', 'Kerja sama perguruan tinggi', 'Dukungan pemerintah desa/kelurahan dan tokoh masyarakat', 'Kerja sama puskesmas', 'BOS Kinerja'],
  swotT: ['Jumlah murid baru menurun/persaingan', 'Penggunaan gawai berlebihan', 'Pendampingan belajar di rumah kurang', 'Mutasi atau pensiun guru', 'Perubahan kebijakan', 'Risiko bencana (banjir)', 'Pengaruh lingkungan luar sekolah (perundungan, rokok)', 'Masalah gizi dan kesehatan'],
  status: ['Sudah berjalan', 'Sebagian', 'Belum'],
  spmi: [
    { n: 'Pemetaan mutu', auto: 'Sudah: analisis Rapor Pendidikan dalam laporan ini' },
    { n: 'Perencanaan peningkatan mutu', auto: 'Sudah: RKJP dan rancangan ARKAS dalam laporan ini' },
    { n: 'Pelaksanaan rencana peningkatan mutu', key: '3', b: ['SK TPMPS', 'Jadwal kegiatan', 'Notulen komunitas belajar', 'Dokumentasi kegiatan'] },
    { n: 'Evaluasi/monitoring pelaksanaan', key: '4', b: ['Instrumen supervisi', 'Laporan evaluasi semester', 'Rapat evaluasi bersama komite', 'Hasil asesmen sumatif'] },
    { n: 'Penetapan standar mutu baru', key: '5', b: ['Revisi KSP', 'SK standar mutu', 'Target mutu tahun berikutnya', 'Rencana tindak lanjut'] }
  ],
  tpmps: ['Sudah ada SK dan aktif', 'Ada SK tetapi belum aktif', 'Belum ada'],
  target: ['Kategori naik satu tingkat', 'Skor naik ≥5 poin', 'Skor naik ≥10 poin', 'Proporsi murid di bawah kompetensi minimum turun', 'Tidak ada kasus baru (iklim keamanan)', 'Kegiatan terlaksana 100%'],
  ukur: ['Rapor Pendidikan tahun berikutnya', 'Asesmen diagnostik/sumatif', 'Survei lingkungan belajar internal', 'Jurnal 7 KAIH', 'Observasi kelas/supervisi', 'Daftar hadir/notulen komunitas belajar'],
  kepsek: [
    { n: 'Penguatan pembelajaran mendalam', p: ['D.1', 'D.2'] },
    { n: 'Peningkatan literasi dan numerasi', p: ['A.1', 'A.2'] },
    { n: 'Pembinaan karakter dan 7 KAIH', p: ['A.3', 'D.19', 'D.8'] },
    { n: 'Sekolah aman dan ramah anak', p: ['D.4', 'D.6', 'D.10', 'E.5'] },
    { n: 'Pengembangan kompetensi guru melalui komunitas belajar', p: ['C.3', 'C.4', 'D.2', 'E.2.1'] },
    { n: 'Supervisi akademik berkelanjutan', p: ['D.3', 'D.1'] },
    { n: 'Kemitraan orang tua dan komite', p: ['E.1'] },
    { n: 'Tata kelola keuangan transparan dan digital', p: ['E.2', 'E.3'] },
    { n: 'Pemeliharaan sarana prasarana', p: ['E.6', 'E.7'] },
    { n: 'Penguatan budaya mutu (SPMI)', p: [] }
  ],
  waktu: ['Semester 1', 'Semester 2', 'Sepanjang tahun'],
  kaih: [
    { n: 'Jurnal kebiasaan harian', k: ['D.19.1', 'D.19.2', 'D.19.3', 'D.19.4', 'D.19.5', 'D.19.6', 'D.19.7'], semua: true },
    { n: 'Senam pagi/olahraga bersama', k: ['D.19.3'] },
    { n: 'Salat duha/berjamaah atau ibadah sesuai agama', k: ['D.19.2'] },
    { n: 'Kantin sehat/bekal sehat', k: ['D.19.4'] },
    { n: 'Gerakan membaca 15 menit', k: ['D.19.5'] },
    { n: 'Kerja bakti dan kegiatan sosial', k: ['D.19.6'] },
    { n: 'Kesepakatan jam tidur dan bangun bersama orang tua', k: ['D.19.1', 'D.19.7'] },
    { n: 'Apresiasi murid berkebiasaan baik', k: ['D.19.1', 'D.19.2', 'D.19.3', 'D.19.4', 'D.19.5', 'D.19.6', 'D.19.7'], semua: true }
  ],
  saran: ['Memperkuat supervisi akademik', 'Melibatkan orang tua secara rutin', 'Memanfaatkan Rumah Pendidikan', 'Memperluas kemitraan eksternal', 'Digitalisasi administrasi', 'Memperkuat TPMPS']
};

/* ---------- state ---------- */
function def() {
  return { profil: { lingk: [], ortu: '', unggul: [], fasilitas: [] }, snp: {}, swot: { S: [], W: [], O: [], T: [] }, spmi: { s3: '', b3: [], s4: '', b4: [], s5: '', b5: [], tpmps: '' }, rek: {}, kepsek: { prog: [], waktu: {} }, kaih: { prog: [] }, saran: [], lain: {}, init: {} };
}
const cocok = (kode, pre) => kode === pre || kode.startsWith(pre + '.');
function ensure() {
  const S = G().S; const d = def();
  if (!S.lanjut) S.lanjut = d;
  const L = S.lanjut;
  Object.keys(d).forEach(k => { if (L[k] == null) L[k] = d[k]; });
  ['profil', 'swot', 'spmi', 'kepsek', 'kaih'].forEach(k => Object.keys(d[k]).forEach(j => { if (L[k][j] == null) L[k][j] = d[k][j]; }));
  for (let i = 0; i < 8; i++) if (!L.snp[i]) L.snp[i] = { kondisi: '', faktor: [] };
  if (!S.rapor) return L;
  const pil = S.pilihan;
  pil.forEach(p => {
    if (L.rek[p.id]) return;
    const i = G().indByKode(p.kode) || {};
    const t = i.kategori === 'Kurang' ? ['Kategori naik satu tingkat'] : /^D\.4/.test(p.kode) ? ['Tidak ada kasus baru (iklim keamanan)'] : ['Skor naik ≥5 poin'];
    const u = ['Rapor Pendidikan tahun berikutnya'];
    if (/^A\.[12]/.test(p.kode)) u.push('Asesmen diagnostik/sumatif');
    else if (/^D\.19/.test(p.kode)) u.push('Jurnal 7 KAIH');
    else if (/^(D\.1|D\.2|D\.3)/.test(p.kode)) u.push('Observasi kelas/supervisi');
    else if (/^(C\.|E\.2\.1)/.test(p.kode)) u.push('Daftar hadir/notulen komunitas belajar');
    else if (/^D\./.test(p.kode)) u.push('Survei lingkungan belajar internal');
    L.rek[p.id] = { target: t, ukur: u };
  });
  /* RKJM 4 tahun: program per indikator prioritas, target awal = skor Rapor + 3 poin/tahun (skala 0–10: +0,3) */
  if (!L.rkjm) L.rkjm = {};
  pil.forEach(p => {
    if (L.rkjm[p.id]) return;
    const x = G().indByKode(p.kode) || {}; const base = x.skor == null ? null : +x.skor;
    const kecil = base != null && base <= 10 && !x.persen, step = kecil ? 0.3 : 3, maks = kecil ? 10 : 100;
    const t = [1, 2, 3, 4].map(y => base == null ? '' : String(Math.min(maks, Math.round((base + step * y) * 100) / 100)).replace('.', ','));
    const akar = (p.akar || []).map(a => a.label.replace(/^[A-E]\.[\d.]+\s*/, '')).filter(Boolean);
    L.rkjm[p.id] = { program: `Penguatan ${(x.nama || p.kode).toLowerCase()}${akar.length ? ' melalui perbaikan ' + akar.slice(0, 2).join(' dan ').toLowerCase() : ''}`, base: x.skorT || '', t, th: '1111' };
  });
  if (!L.init.swot) { const a = swotAuto(); L.swot.S = a.S.slice(0, 5).map(x => x.kode); L.swot.W = a.W.slice(0, 6).map(x => x.kode); L.init.swot = true; }
  if (!L.init.kepsek && pil.length) {
    const prog = []; OPSI.kepsek.forEach((o, i) => { if (o.p.some(pre => pil.some(p => cocok(p.kode, pre)))) prog.push(i); });
    if (!prog.includes(5) && prog.length < 4) prog.push(5);
    L.kepsek.prog = [...new Set(prog)].slice(0, 4).concat(9); L.init.kepsek = true;
  }
  if (!L.init.kaih) {
    const kat = k => (G().indByKode(k) || {}).kategori;
    let pr = OPSI.kaih.map((o, i) => (!o.semua && o.k.some(k => kat(k) === 'Kurang')) ? i : -1).filter(i => i >= 0);
    if (!pr.length) pr = OPSI.kaih.map((o, i) => (!o.semua && o.k.some(k => kat(k) === 'Sedang')) ? i : -1).filter(i => i >= 0);
    L.kaih.prog = [0, ...pr]; L.init.kaih = true;
  }
  if (!L.init.saran && pil.length) {
    const ada = re => pil.some(p => re.test(p.kode)); const s = [];
    if (ada(/^(A\.[12]|D\.[123])(\.|$)/)) s.push(0);
    if (ada(/^(E\.1|D\.19|A\.3)(\.|$)/)) s.push(1);
    if (ada(/^(C\.|D\.2|E\.2\.1)/)) s.push(2);
    if (ada(/^(E\.[67]|D\.4)(\.|$)/)) s.push(3);
    if (ada(/^E\.3/)) s.push(4);
    s.push(5); L.saran = s.map(i => OPSI.saran[i]); L.init.saran = true;
  }
  return L;
}

/* ---------- analisis berbasis data ---------- */
const lbl = i => `${i.kode} ${i.nama} (${i.kategori || 'nilai'} ${i.skorT}${i.delta ? (i.delta > 0 ? ', naik ' : ', turun ') + n1(i.delta) : ''})`;
function swotAuto() {
  const L = G().indSD().filter(i => i.kategori && i.kategori !== 'Tidak tersedia' && i.kode.split('.').length <= 3);
  const S = L.filter(i => i.kategori === 'Baik' && (i.delta || 0) >= 5).sort((a, b) => b.delta - a.delta)
    .concat(L.filter(i => i.kategori === 'Baik' && !((i.delta || 0) >= 5) && i.kode.split('.').length === 2 && !((i.delta || 0) <= -5)));
  const W = L.filter(i => i.kategori === 'Kurang').sort((a, b) => (a.kode.split('.').length - b.kode.split('.').length) || ((a.delta || 0) - (b.delta || 0)))
    .concat(L.filter(i => i.kategori !== 'Kurang' && (i.delta || 0) <= -5).sort((a, b) => a.delta - b.delta));
  const uniq = arr => arr.filter((x, i, a) => a.findIndex(y => y.kode === x.kode) === i).filter((x, i, a) => !a.some(y => y !== x && x.kode.startsWith(y.kode + '.'))); // buang anak bila induknya ada
  return { S: uniq(S).slice(0, 12), W: uniq(W).slice(0, 12) };
}
const isKode = v => /^[A-E]\.\d/.test(v);
const lainList = key => String((G().S.lanjut.lain || {})[key] || '').split(/;|\n/).map(x => x.trim()).filter(Boolean);
function swotTeks(q) { // daftar teks S/W/O/T terpilih
  const L = ensure(); const g = G();
  return L.swot[q].map(v => isKode(v) ? (g.indByKode(v) ? lbl(g.indByKode(v)) : v) : v).concat(lainList('swot' + q));
}
function snpRingkas() {
  const g = G(); const L = ensure();
  return OPSI.snp.map((s, idx) => {
    const utama = s.k.map(k => g.indByKode(k)).filter(Boolean);
    const anak = g.indSD().filter(i => s.k.some(k => i.kode.startsWith(k + '.')));
    const semua = utama.concat(anak).filter(i => i.kategori && i.kategori !== 'Tidak tersedia');
    const hit = { Baik: 0, Sedang: 0, Kurang: 0, NA: 0 }; utama.forEach(i => { if (hit[i.kategori] != null) hit[i.kategori]++; else hit.NA++; });
    const tersedia = utama.filter(i => i.kategori && i.kategori !== 'Tidak tersedia');
    const status = !tersedia.length ? 'Data tidak tersedia' : semua.some(i => i.kategori === 'Kurang') ? 'Perlu perbaikan' : semua.some(i => i.kategori === 'Sedang' || (i.delta || 0) <= -10) ? 'Perlu penguatan' : 'Baik';
    const lemah = semua.filter(i => i.kategori === 'Kurang').concat(semua.filter(i => i.kategori !== 'Kurang' && (i.delta || 0) <= -10).sort((a, b) => a.delta - b.delta));
    const kuat = semua.filter(i => i.kategori === 'Baik' && (i.delta || 0) >= 5).sort((a, b) => b.delta - a.delta);
    const st = L.snp[idx] || {};
    const faktor = (st.faktor || []).concat(lainList('snp' + idx));
    const prior = g.S.pilihan.filter(p => s.k.some(k => cocok(p.kode, k) || cocok(k, p.kode)));
    const akarPrior = prior.flatMap(p => p.akar.map(a => a.label));
    let teks = `${s.n} diwakili ${utama.length} indikator utama (${s.k.join(', ')}).`;
    if (!tersedia.length) teks += ' Data indikator pada standar ini tidak tersedia di Rapor Pendidikan, sehingga sekolah perlu melengkapi data melalui survei atau pengisian instrumen pada periode berikutnya.';
    else {
      const parts = []; ['Baik', 'Sedang', 'Kurang'].forEach(k => { if (hit[k]) parts.push(`${hit[k]} ${k}`); }); if (hit.NA) parts.push(`${hit.NA} tidak tersedia`);
      teks += ` Kategori indikator utama: ${parts.join(', ')}.`;
      if (lemah.length) teks += ` Hal yang perlu perhatian: ${lemah.slice(0, 3).map(i => `${i.kode} ${i.nama} (${i.kategori}${(i.delta || 0) < 0 ? ', turun ' + n1(i.delta) : ''})`).join('; ')}.`;
      if (kuat.length) teks += ` Capaian yang menguat: ${kuat.slice(0, 2).map(i => `${i.kode} ${i.nama} (naik ${n1(i.delta)})`).join('; ')}.`;
    }
    const kond = st.kondisi || 'Sesuai data Rapor';
    if (kond === 'Lebih baik dari data') teks += ' Menurut pengamatan sekolah, kondisi nyata lebih baik daripada yang tergambar dalam data.';
    else if (kond === 'Lebih buruk dari data') teks += ' Menurut pengamatan sekolah, kondisi nyata lebih berat daripada yang tergambar dalam data.';
    else if (kond === 'Perlu data tambahan') teks += ' Sekolah menilai perlu data tambahan untuk memastikan kondisi pada standar ini.';
    else if (tersedia.length) teks += ' Sekolah menilai data tersebut sesuai dengan kondisi nyata.';
    if (faktor.length) teks += ` Faktor penyebab yang diidentifikasi sekolah: ${faktor.map(x => x.charAt(0).toLowerCase() + x.slice(1)).join('; ')}.`;
    else if (akarPrior.length) teks += ` Akar masalah dari refleksi sekolah: ${akarPrior.slice(0, 3).join('; ')}.`;
    return { idx, n: s.n, k: s.k, utama, status, teks, kondisi: kond, faktor, prior };
  });
}
function kegNama(p) { return G().S.kegiatan.filter(k => k.pilihanId === p.id).map(k => G().istilah(k.nama)).filter(Boolean); }
function pendek(t, n = 90) { t = String(t || ''); return t.length > n ? t.slice(0, n).replace(/\s+\S*$/, '') + '…' : t; }
function strategi() {
  const g = G(); const L = ensure();
  const S = swotTeks('S'), W = swotTeks('W'), O = swotTeks('O'), T = swotTeks('T');
  const nm = t => t.replace(/\s*\((Baik|Sedang|Kurang|nilai)[^)]*\)\s*$/, '');
  const out = { SO: [], WO: [], ST: [], WT: [] };
  for (let i = 0; i < Math.min(2, S.length); i++) out.SO.push(`Memanfaatkan ${nm(S[i])}${O.length ? ' bersama ' + O[i % O.length].toLowerCase() : ''} untuk mempertahankan dan menularkan praktik baik ke indikator lain.`);
  g.S.pilihan.forEach((p, i) => { const x = g.indByKode(p.kode) || {}; const ks = kegNama(p); out.WO.push(`Membenahi ${p.kode} ${x.nama || ''} melalui ${ks.length ? ks.slice(0, 2).map(k => pendek(k, 80)).join(' dan ') : 'kegiatan benahi pada RKJP'}${O.length ? ', dengan dukungan ' + O[i % O.length].toLowerCase() : ''}.`); });
  for (let i = 0; i < Math.min(2, T.length); i++) out.ST.push(`Menggunakan ${S.length ? nm(S[i % S.length]) : 'kekuatan sekolah'} untuk mengantisipasi ${T[i].toLowerCase()}.`);
  for (let i = 0; i < Math.min(2, T.length, W.length); i++) out.WT.push(`Mengurangi kelemahan ${nm(W[i])} agar tidak diperparah oleh ${T[i].toLowerCase()}.`);
  if (!out.ST.length && S.length) out.ST.push('Ancaman belum dipilih sekolah; strategi ST disusun setelah sekolah menetapkan ancaman.');
  return out;
}
function rekRows() {
  const g = G(); const L = ensure();
  return g.S.pilihan.map(p => { const r = L.rek[p.id] || { target: [], ukur: [] }; const x = g.indByKode(p.kode) || {};
    const keg = g.S.kegiatan.filter(k => k.pilihanId === p.id);
    return { p, x, keg: kegNama(p).map(k => pendek(k, 180)), target: r.target.concat(lainList('rekT_' + p.id)), ukur: r.ukur.concat(lainList('rekU_' + p.id)), pj: [...new Set(keg.map(k => k.pj).filter(Boolean))].join(', '), waktu: [...new Set(keg.map(k => k.waktu).filter(Boolean))].join(', ') }; });
}
function kepsekRows() {
  const g = G(); const L = ensure();
  const rows = L.kepsek.prog.map(i => { const o = OPSI.kepsek[i]; if (!o) return null;
    const ind = o.p.map(k => g.indByKode(k)).filter(Boolean).map(x => `${x.kode} ${x.nama} (${x.kategori || '–'})`);
    const pil = o.p.length ? g.S.pilihan.filter(p => o.p.some(pre => cocok(p.kode, pre))) : g.S.pilihan;
    const keg = pil.flatMap(p => kegNama(p));
    return { n: o.n, ind: o.p.length ? ind : ['Semua indikator prioritas'], keg: o.p.length ? keg.map(k => pendek(k, 110)) : ['Pemantauan seluruh kegiatan RKJP melalui siklus SPMI'], waktu: L.kepsek.waktu[i] || 'Sepanjang tahun' }; }).filter(Boolean);
  lainList('kepsek').forEach(t => rows.push({ n: t, ind: ['Ditetapkan sekolah'], keg: [], waktu: 'Sepanjang tahun' }));
  return rows;
}
function kaihRows() {
  const g = G(); const L = ensure();
  const rows = L.kaih.prog.map(i => { const o = OPSI.kaih[i]; if (!o) return null;
    const ks = o.k.map(k => g.indByKode(k)).filter(Boolean);
    const sas = o.semua ? 'Seluruh tujuh kebiasaan' + (g.indByKode('D.19') ? ` (D.19: ${g.indByKode('D.19').kategori || '–'} ${g.indByKode('D.19').skorT})` : '') : ks.map(x => `${x.kode} ${x.nama} (${x.kategori || '–'} ${x.skorT})`).join('\n');
    return { n: o.n, sasaran: sas || '–' }; }).filter(Boolean);
  lainList('kaih').forEach(t => rows.push({ n: t, sasaran: 'Ditetapkan sekolah' }));
  return rows;
}
function saranTeks() {
  const g = G(); const L = ensure();
  const pr = g.S.pilihan.map(p => p.kode).join(', ');
  const M = {
    'Memperkuat supervisi akademik': `Kepala sekolah melaksanakan supervisi akademik yang terjadwal dan berkelanjutan, dengan fokus pada pembelajaran yang berkaitan dengan indikator prioritas (${pr}), disertai umpan balik dan pendampingan tindak lanjut bagi guru.`,
    'Melibatkan orang tua secara rutin': 'Sekolah melibatkan orang tua secara rutin melalui pertemuan kelas, paguyuban, dan komunikasi berkala agar program sekolah, termasuk pembiasaan 7 KAIH dan pendampingan belajar di rumah, berjalan selaras.',
    'Memanfaatkan Rumah Pendidikan': 'Guru memanfaatkan Rumah Pendidikan untuk pelatihan mandiri, referensi perangkat ajar, dan berbagi praktik baik dalam komunitas belajar sekolah.',
    'Memperluas kemitraan eksternal': 'Sekolah memperluas kemitraan dengan pemerintah desa/kelurahan, puskesmas, perguruan tinggi, dunia usaha, dan program Disdikpora untuk mendukung kegiatan benahi yang tidak seluruhnya dapat dibiayai BOSP.',
    'Digitalisasi administrasi': 'Sekolah menata administrasi secara digital, termasuk dokumen perencanaan, bukti pelaksanaan, dan pelaporan anggaran, agar mudah dipantau dan dipertanggungjawabkan.',
    'Memperkuat TPMPS': 'Tim Penjamin Mutu Pendidikan Sekolah (TPMPS) diperkuat dengan pembagian tugas yang jelas untuk memantau pelaksanaan RKJP, mengumpulkan bukti, dan menyusun evaluasi setiap semester.'
  };
  return L.saran.map(s => M[s] || s).concat(lainList('saran'));
}

/* ---------- tampilan ---------- */
function chips(path, opts, sel, o = {}) {
  const tipe = o.radio ? 'radio' : 'checkbox'; const nm = 'c_' + path.replace(/\W/g, '_');
  return `<div class="chips">${opts.map(([v, t, sub]) => { const on = o.radio ? sel === v : (sel || []).includes(v); return `<label class="chip ${on ? 'on' : ''}"><input type="${tipe}" name="${nm}" data-chip="${esc(path)}" ${o.radio ? 'data-radio="1"' : ''} value="${esc(v)}" ${on ? 'checked' : ''}><span>${esc(t)}${sub ? `<small>${esc(sub)}</small>` : ''}</span></label>`; }).join('')}</div>`;
}
const strOpts = a => a.map(x => [x, x]);
function lainInput(key, ph) { const v = (G().S.lanjut.lain || {})[key] || ''; return `<input class="lain" type="text" data-p="lanjut.lain.${esc(key)}" value="${esc(v)}" placeholder="${esc(ph || 'Lainnya (isi sendiri; pisahkan dengan titik koma)')}" aria-label="Lainnya">`; }
const pill = k => `<span class="pill ${k === 'Tidak tersedia' || !k ? 'na' : k}">${esc(k || '–')}</span>`;

function render() {
  const g = G(); const S = g.S; const v = document.getElementById('view');
  if (!S.rapor) { v.innerHTML = `<h1>Langkah 6 · Analisis Lanjutan</h1><div class="notice warn">Unggah file Rapor terlebih dahulu di Langkah 2.</div>`; return; }
  const L = ensure(); const full = L.tampil === 'semua';
  const modeBtn = `<div class="modebar"><span class="small">${full ? 'Menampilkan semua bagian.' : 'Versi ringkas: hanya bagian yang perlu diisi sekolah.'}</span> <button class="btn sm" type="button" data-lanjutmode="${full ? 'ringkas' : 'semua'}">${full ? 'Tampilkan versi ringkas' : 'Tampilkan semua bagian'}</button></div>`;
  const h0 = `<h1>Langkah 6 · Analisis Lanjutan</h1>
  <p class="lead">${full ? 'Bagian ini melengkapi laporan PBD: profil, pemetaan 8 SNP, SWOT, SPMI, rekomendasi program, program kerja kepala sekolah, dan 7 KAIH. Isian awal disusun otomatis dari data Rapor dan pilihan di langkah sebelumnya. <b>Klik pilihan yang sesuai kondisi sekolah</b>; gunakan kotak “Lainnya” bila pilihan belum ada.' : 'Cukup <b>klik pilihan yang sesuai kondisi sekolah</b> pada tiga bagian di bawah ini. Bagian lain laporan (8 SNP, target program, program kepala sekolah, 7 KAIH, saran) <b>sudah terisi otomatis dari data Rapor</b> dan boleh dibiarkan.'}</p>${modeBtn}`;
  v.innerHTML = h0 + badan(full, false);
}
/* isi bagian Analisis Lanjutan; embed = disisipkan di halaman Lengkapi (alur ringkas) */
function badan(full, embed) {
  const g = G(); const S = g.S; const L = ensure(); let h = '';
  h += `<div class="card sec"><h2>${full ? 'A' : '1'}. Profil sekolah</h2>
    <div class="q">Lingkungan sekolah <span class="small">(pilih 1–2)</span></div>${chips('lanjut.profil.lingk', strOpts(OPSI.lingk), L.profil.lingk)}${lainInput('lingk')}
    <div class="q">Pekerjaan orang tua yang dominan</div>${chips('lanjut.profil.ortu', strOpts(OPSI.ortu), L.profil.ortu, { radio: true })}${lainInput('ortu', 'Lainnya (isi sendiri)')}
    <div class="q">Keunggulan/program unggulan</div>${chips('lanjut.profil.unggul', strOpts(OPSI.unggul), L.profil.unggul)}${lainInput('unggul')}
    <div class="q">Fasilitas yang dimiliki</div>${chips('lanjut.profil.fasilitas', strOpts(OPSI.fasilitas), L.profil.fasilitas)}${lainInput('fasilitas')}</div>`;

  if (full) {
  h += `<div class="card sec"><h2>B. Pemetaan 8 Standar Nasional Pendidikan</h2><p class="small">Indikator Rapor dikelompokkan ke standar terkait. Pilih apakah data sesuai kondisi nyata dan centang faktor penyebab bila standar perlu dibenahi.</p>`;
  snpRingkas().forEach(s => {
    const cls = s.status === 'Baik' ? 'Baik' : s.status === 'Perlu penguatan' ? 'Sedang' : s.status === 'Perlu perbaikan' ? 'Kurang' : 'na';
    h += `<div class="snp"><div class="snp-h"><b>${s.idx + 1}. ${esc(s.n)}</b> <span class="pill ${cls}">${esc(s.status)}</span></div>
      <div class="small">${s.utama.map(i => `${esc(i.kode)} ${esc(i.nama)}: ${esc(i.kategori || '–')}${i.delta ? ` (${i.delta > 0 ? '▲' : '▼'} ${n1(i.delta)})` : ''}`).join(' · ') || 'Indikator tidak ditemukan di Rapor'}</div>
      <div class="q">Kondisi nyata dibanding data</div>${chips(`lanjut.snp.${s.idx}.kondisi`, strOpts(OPSI.kondisi), L.snp[s.idx].kondisi || 'Sesuai data Rapor', { radio: true })}
      <div class="q">Faktor penyebab</div>${chips(`lanjut.snp.${s.idx}.faktor`, strOpts(OPSI.snp[s.idx].f), L.snp[s.idx].faktor)}${lainInput('snp' + s.idx)}</div>`;
  });
  h += `</div>`;
  }

  const a = swotAuto();
  const kodeOpts = arr => arr.map(i => [i.kode, `${i.kode} ${i.nama}`, `${i.kategori} ${i.skorT}${i.delta ? (i.delta > 0 ? ' ▲' : ' ▼') + n1(i.delta) : ''}`]);
  h += `<div class="card sec"><h2>${full ? 'C. Analisis SWOT' : '2. Peluang dan ancaman (SWOT)'}</h2>
    ${full ? '' : `<p class="small">Kekuatan (${L.swot.S.length}) dan kelemahan (${L.swot.W.length}) sudah dipilih otomatis dari data Rapor. Pilih <b>peluang</b> dan <b>ancaman</b> yang dihadapi sekolah.</p>`}
    <div class="swot">${full ? `<div><div class="q">Kekuatan (S) dari data Rapor</div>${chips('lanjut.swot.S', kodeOpts(a.S), L.swot.S)}<div class="q">Kekuatan lain</div>${chips('lanjut.swot.S', strOpts(OPSI.swotS), L.swot.S)}${lainInput('swotS')}</div>
    <div><div class="q">Kelemahan (W) dari data Rapor</div>${chips('lanjut.swot.W', kodeOpts(a.W), L.swot.W)}<div class="q">Kelemahan lain</div>${chips('lanjut.swot.W', strOpts(OPSI.swotW), L.swot.W)}${lainInput('swotW')}</div>` : ''}
    <div><div class="q">Peluang (O)</div>${chips('lanjut.swot.O', strOpts(OPSI.swotO), L.swot.O)}${lainInput('swotO')}</div>
    <div><div class="q">Ancaman (T)</div>${chips('lanjut.swot.T', strOpts(OPSI.swotT), L.swot.T)}${lainInput('swotT')}</div></div>
    ${full ? '' : '<!--'}<div class="q">Strategi yang tersusun otomatis</div>${(() => { const st = strategi(); return ['SO', 'WO', 'ST', 'WT'].map(k => `<div class="small"><b>${k}:</b> ${st[k].length ? st[k].map(esc).join(' ') : '<i>pilih butir S/W/O/T terlebih dahulu</i>'}</div>`).join(''); })()}${full ? '' : '-->'}</div>`;

  if (full) {
  h += `<div class="card sec"><h2>D. Rekomendasi program: target dan alat ukur</h2>`;
  S.pilihan.forEach(p => { const x = g.indByKode(p.kode) || {}; const r = L.rek[p.id];
    h += `<div class="snp"><div class="snp-h"><b>${esc(p.kode)} ${esc(x.nama || '')}</b> ${pill(x.kategori)} <span class="small">skor ${esc(x.skorT || '')}</span></div>
    <div class="q">Target</div>${chips(`lanjut.rek.${p.id}.target`, strOpts(OPSI.target), r.target)}${lainInput('rekT_' + p.id, 'Target lain (isi sendiri)')}
    <div class="q">Alat ukur</div>${chips(`lanjut.rek.${p.id}.ukur`, strOpts(OPSI.ukur), r.ukur)}${lainInput('rekU_' + p.id, 'Alat ukur lain (isi sendiri)')}</div>`; });
  h += `</div>`;

  const T0 = +(S.identitas.tahun || new Date().getFullYear() + 1);
  h += `<div class="card sec"><h2>D2. Rencana Kerja Jangka Menengah (RKJM) ${T0}–${T0 + 3}</h2><p class="small">Target awal disusun otomatis: skor Rapor ditambah 3 poin per tahun. Sesuaikan dengan kesepakatan tim, lalu centang tahun pelaksanaan program.</p>`;
  S.pilihan.forEach(p => { const x = g.indByKode(p.kode) || {}; const r = L.rkjm[p.id]; if (!r) return;
    h += `<div class="snp"><div class="snp-h"><b>${esc(p.kode)} ${esc(x.nama || '')}</b> <span class="small">skor awal ${esc(r.base || '–')}</span></div>
      <div class="field"><label>Program RKJM</label><textarea data-p="lanjut.rkjm.${p.id}.program" style="min-height:44px">${esc(r.program)}</textarea></div>
      <div class="grid rkjm">${[0, 1, 2, 3].map(n => `<div class="field"><label>Target ${T0 + n}</label><input type="text" inputmode="decimal" data-p="lanjut.rkjm.${p.id}.t.${n}" value="${esc(r.t[n])}"><label class="small"><input type="checkbox" data-rkjmth="${p.id}|${n}" ${r.th[n] === '1' ? 'checked' : ''}> dilaksanakan</label></div>`).join('')}</div></div>`; });
  h += `</div>`;

  h += `<div class="card sec"><h2>E. Program kerja kepala sekolah</h2><p class="small">Pilih 3–5 program. Program yang berkaitan dengan indikator prioritas sudah dicentang.</p>
    ${chips('lanjut.kepsek.prog', OPSI.kepsek.map((o, i) => [String(i), o.n, o.p.length ? 'Acuan: ' + o.p.join(', ') : 'Acuan: semua prioritas']), L.kepsek.prog.map(String))}${lainInput('kepsek')}
    ${L.kepsek.prog.length ? `<div class="q">Waktu pelaksanaan</div><div class="grid">${L.kepsek.prog.map(i => `<div class="field"><label>${esc(OPSI.kepsek[i].n)}</label><select data-p="lanjut.kepsek.waktu.${i}">${OPSI.waktu.map(w => `<option ${(L.kepsek.waktu[i] || 'Sepanjang tahun') === w ? 'selected' : ''}>${w}</option>`).join('')}</select></div>`).join('')}</div>` : ''}
    ${L.kepsek.prog.length > 5 ? '<div class="msg warn">Lebih dari 5 program. Sebaiknya fokus pada 3–5 program.</div>' : ''}</div>`;

  const d19 = g.indByKode('D.19');
  h += `<div class="card sec"><h2>F. Program pembiasaan 7 KAIH</h2>
    <p class="small">${d19 ? `Capaian D.19 sekolah: ${esc(d19.kategori)} (${esc(d19.skorT)}). ` : ''}Program untuk kebiasaan yang berkategori Kurang sudah dicentang.</p>
    ${chips('lanjut.kaih.prog', OPSI.kaih.map((o, i) => [String(i), o.n, o.semua ? 'Semua kebiasaan' : o.k.map(k => { const x = g.indByKode(k); return x ? `${x.nama}: ${x.kategori || '–'}` : k; }).join(', ')]), L.kaih.prog.map(String))}${lainInput('kaih')}</div>`;

  }
  h += `<div class="card sec"><h2>${full ? 'G' : '3'}. Evaluasi SPMI</h2><p class="small">Langkah 1 dan 2 sudah terpenuhi oleh laporan ini. Isi status langkah 3–5${full ? ' dan bukti yang tersedia' : ''}.</p>`;
  OPSI.spmi.forEach((s, i) => { if (s.auto && !full) return; h += `<div class="snp"><div class="snp-h"><b>Langkah ${i + 1}. ${esc(s.n)}</b></div>`;
    if (s.auto) h += `<div class="small">${esc(s.auto)}</div>`;
    else h += `<div class="q">Status</div>${chips('lanjut.spmi.s' + s.key, strOpts(OPSI.status), L.spmi['s' + s.key], { radio: true })}${full ? `<div class="q">Bukti tersedia</div>${chips('lanjut.spmi.b' + s.key, strOpts(s.b), L.spmi['b' + s.key])}${lainInput('spmiB' + s.key, 'Bukti lain (isi sendiri)')}` : ''}`;
    h += `</div>`; });
  h += `<div class="q">Tim Penjamin Mutu Pendidikan Sekolah (TPMPS)</div>${chips('lanjut.spmi.tpmps', strOpts(OPSI.tpmps), L.spmi.tpmps, { radio: true })}</div>`;

  if (full) h += `<div class="card sec"><h2>H. Penekanan saran</h2>${chips('lanjut.saran', strOpts(OPSI.saran), L.saran)}${lainInput('saran', 'Saran lain (isi sendiri; pisahkan dengan titik koma)')}</div>`;
  else {
    const sn = snpRingkas(); const nPerbaikan = sn.filter(x => x.status === 'Perlu perbaikan').length;
    h += `<div class="card sec auto"><h2>Sudah terisi otomatis</h2><ul class="small">
      <li>Pemetaan 8 SNP: ${nPerbaikan} standar perlu perbaikan, kondisi dianggap sesuai data Rapor.</li>
      <li>Target dan alat ukur untuk ${S.pilihan.length} indikator prioritas, serta RKJM 4 tahun (target +3 poin per tahun).</li>
      <li>Program kerja kepala sekolah: ${L.kepsek.prog.map(i => esc(OPSI.kepsek[i].n)).join(', ') || '–'}.</li>
      <li>Program 7 KAIH: ${L.kaih.prog.map(i => esc(OPSI.kaih[i].n)).join(', ') || '–'}.</li>
      <li>Saran: ${L.saran.map(esc).join(', ') || '–'}.</li></ul>
      ${embed ? '<button class="btn sm" type="button" data-mode="rinci" data-ke="5">Lihat atau ubah semua bagian (mode rinci)</button>' : '<button class="btn sm" type="button" data-lanjutmode="semua">Lihat atau ubah semua bagian</button>'}</div>`;
  }
  return h;
}

/* pilihan chip */
document.addEventListener('change', e => {
  const t = e.target; if (!t.dataset || t.dataset.chip == null) return;
  e.stopImmediatePropagation();
  G().tandai();
  const g = G(); const ks = t.dataset.chip.split('.'); let o = g.S;
  for (let i = 0; i < ks.length - 1; i++) { if (o[ks[i]] == null) o[ks[i]] = {}; o = o[ks[i]]; }
  const last = ks[ks.length - 1]; let val = t.value;
  if (/^lanjut\.(kepsek|kaih)\.prog$/.test(t.dataset.chip)) val = +val;
  if (t.dataset.radio) o[last] = val;
  else { const arr = Array.isArray(o[last]) ? o[last] : (o[last] = []); const i = arr.indexOf(val); if (t.checked && i < 0) arr.push(val); if (!t.checked && i >= 0) arr.splice(i, 1); }
  const y = window.scrollY; g.render(); window.scrollTo(0, y);
}, true);

document.addEventListener('change', e => {
  const t = e.target; if (!t.dataset || !t.dataset.rkjmth) return;
  const [pid, n] = t.dataset.rkjmth.split('|'); const r = (ensure().rkjm || {})[pid]; if (!r) return;
  const a = r.th.split(''); a[+n] = t.checked ? '1' : '0'; r.th = a.join(''); G().tandai(); G().save();
});
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-lanjutmode]'); if (!b) return;
  const g = G(); ensure().tampil = b.dataset.lanjutmode; g.render(); window.scrollTo(0, 0);
});

function rkjmRows() {
  const g = G(); const L = ensure();
  return g.S.pilihan.map(p => ({ p, x: g.indByKode(p.kode) || {}, r: L.rkjm[p.id] })).filter(o => o.r);
}
window.SIGAP_LANJUT = { OPSI, ensure, render, rkjmRows, htmlRingkas: () => badan(false, true), snpRingkas, swotTeks, strategi, rekRows, kepsekRows, kaihRows, saranTeks, lainList };
})();
