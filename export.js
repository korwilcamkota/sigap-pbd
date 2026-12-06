/* SIGAP PBD — pembuatan Laporan Word dan Excel RKJP/ARKAS */
(function () {
'use strict';
const G = () => window.SIGAP; const D = window.SIGAP_DATA;
const F = 'Arial';
const FOLIO = { w: 12189, h: 18709 }; const M = 1134; // folio 21,5 x 33 cm, margin 2 cm
const NAVY = '16325C', HEAD = 'DCE4F0', SOFT = 'F2F5FA', EST = 'FFF4CE';
const tgl = s => { try { const d = s ? new Date(s + 'T00:00:00') : new Date(); return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return s || ''; } };
const safeName = s => String(s || 'Sekolah').replace(/[^A-Za-z0-9 _-]/g, '').trim().replace(/\s+/g, ' ');
const RAMBU_T = { B: 'Buku', P: 'Sarpras', H: 'Honor' };

function dataURLtoBytes(u) { const b = atob(u.split(',')[1]); const a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
function imgSize(u) { return new Promise(r => { const i = new Image(); i.onload = () => r({ w: i.naturalWidth, h: i.naturalHeight }); i.onerror = () => r({ w: 300, h: 100 }); i.src = u; }); }

async function laporan(S, lampiranSaja) {
  const X = window.docx; const g = G(); const I = S.identitas; const R = S.rapor;
  if (!R) throw new Error('Unggah Rapor terlebih dahulu.');
  const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, ShadingType, AlignmentType, BorderStyle, PageOrientation, Footer, PageNumber, HeadingLevel, ImageRun, LevelFormat, VerticalAlign, PageBreak } = X;
  const c = g.hitung();
  const B = { style: BorderStyle.SINGLE, size: 4, color: '8C99AD' }; const borders = { top: B, bottom: B, left: B, right: B };
  const run = (t, o = {}) => new TextRun({ text: String(t == null ? '' : t), font: F, size: o.size || 22, bold: o.bold, italics: o.it, color: o.color, underline: o.underline ? {} : undefined });
  const P = (t, o = {}) => new Paragraph({ children: Array.isArray(t) ? t : [run(t, o)], alignment: o.align || (o.just ? AlignmentType.JUSTIFIED : undefined), spacing: { before: o.before || 0, after: o.after == null ? 120 : o.after, line: 288 }, keepNext: o.keepNext, numbering: o.num ? { reference: o.num, level: 0 } : undefined, indent: o.indent });
  const H1 = t => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [run(t, { size: 26, bold: true, color: NAVY })], spacing: { before: 280, after: 120 }, keepNext: true });
  const H2 = t => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [run(t, { size: 23, bold: true, color: NAVY })], spacing: { before: 200, after: 80 }, keepNext: true });
  const cell = (t, w, o = {}) => new TableCell({ borders, width: { size: w, type: WidthType.DXA }, columnSpan: o.span, verticalAlign: VerticalAlign.TOP, shading: o.fill ? { fill: o.fill, type: ShadingType.CLEAR, color: 'auto' } : undefined, margins: { top: 50, bottom: 50, left: 90, right: 90 },
    children: String(t == null ? '' : t).split('\n').map(line => new Paragraph({ children: [run(line, { size: o.size || 19, bold: o.bold })], alignment: o.right ? AlignmentType.RIGHT : o.center ? AlignmentType.CENTER : undefined, spacing: { after: 0, line: 252 } })) });
  const table = (head, rows, widths, o = {}) => {
    const total = widths.reduce((a, b) => a + b, 0);
    const trs = [new TableRow({ tableHeader: true, cantSplit: true, children: head.map((h, i) => cell(h, widths[i], { fill: HEAD, bold: true, size: o.size || 19 })) })];
    rows.forEach(r => {
      if (r.group) { trs.push(new TableRow({ cantSplit: true, children: [cell(r.group, total, { span: widths.length, fill: SOFT, bold: true, size: o.size || 19 })] })); return; }
      const cells = r.cells || r; trs.push(new TableRow({ cantSplit: true, children: cells.map((v, i) => cell(v, widths[i], { size: o.size || 19, right: (o.right || []).includes(i), bold: r.cells ? r.bold : false, fill: (r.est && (o.estCol === i)) ? EST : (r.cells ? r.fill : undefined) })) }));
    });
    return new Table({ width: { size: total, type: WidthType.DXA }, columnWidths: widths, rows: trs });
  };
  const gap = () => P('', { after: 80 });
  const rpn = n => Math.round(n || 0).toLocaleString('id-ID');
  const W_P = FOLIO.w - 2 * M, W_L = FOLIO.h - 2 * M;
  const nama = I.nama || R.nama;
  const footer = new Footer({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [run(`SIGAP PBD · ${nama} · Halaman `, { size: 16, color: '666666' }), new TextRun({ children: [PageNumber.CURRENT], font: F, size: 16, color: '666666' })] })] });
  const ind = k => g.indByKode(k) || {};

  /* ---- bagian potret ---- */
  const A = [];
  A.push(P(lampiranSaja ? 'LAMPIRAN' : 'LAPORAN', { size: 24, bold: true, align: AlignmentType.CENTER, after: 0 }));
  A.push(P(lampiranSaja ? 'RENCANA KERJA JANGKA PENDEK (RKJP) DAN RANCANGAN ARKAS' : 'PERENCANAAN BERBASIS DATA (PBD) DAN RANCANGAN ARKAS', { size: 26, bold: true, align: AlignmentType.CENTER, color: NAVY, after: 0 }));
  A.push(P(`${nama.toUpperCase()} · TAHUN ANGGARAN ${I.tahun}`, { size: 24, bold: true, align: AlignmentType.CENTER, after: 60 }));
  A.push(P(`Berdasarkan Rapor Pendidikan Tahun ${R.tahun}`, { align: AlignmentType.CENTER, after: 240, color: '444444' }));
  const idRows = [['Nama sekolah', nama], ['NPSN', I.npsn || '–'], ['Status', I.status === 'swasta' ? 'Swasta' : 'Negeri'], ['Jumlah murid / rombel', `${I.murid || '–'} murid / ${I.rombel || '–'} rombel`], ['Pagu BOSP Reguler', c.pagu ? 'Rp' + rpn(c.pagu) : '–'], ['Kepala sekolah', `${I.kepsek || '–'}${I.nipKepsek ? ' (NIP ' + I.nipKepsek + ')' : ''}`], ['Pengawas sekolah', `${I.pengawas || '–'}${I.nipPengawas ? ' (NIP ' + I.nipPengawas + ')' : ''}`], ['Sumber data', `${R.file}${R.diperbarui ? ' · ' + R.diperbarui : ''}`]];
  A.push(table(['Identitas', 'Keterangan'], idRows, [3000, W_P - 3000], { size: 20 }));

  if (!lampiranSaja) {
    A.push(H1('BAB 1 PENDAHULUAN'));
    A.push(P(`Perencanaan Berbasis Data (PBD) adalah proses menyusun rencana perbaikan layanan pendidikan berdasarkan data Rapor Pendidikan dan data lain yang dikumpulkan sekolah. Laporan ini disusun mengikuti siklus identifikasi, refleksi, dan benahi, kemudian dituangkan dalam Rencana Kerja Jangka Pendek (RKJP) dan rancangan Rencana Kegiatan dan Anggaran Sekolah (ARKAS) Tahun Anggaran ${I.tahun}.`, { just: true }));
    A.push(P('Penganggaran mengacu pada Permendikdasmen Nomor 8 Tahun 2026 tentang Petunjuk Teknis Pengelolaan Dana BOSP: penyediaan buku paling sedikit 10%, pemeliharaan sarana dan prasarana paling banyak 20%, dan pembayaran honor paling banyak 20% (negeri) atau 40% (swasta) dari alokasi BOS Reguler. Kode kegiatan mengacu pada Kode Referensi Kegiatan ARKAS 4.', { just: true }));

    A.push(H1('BAB 2 RINGKASAN CAPAIAN RAPOR PENDIDIKAN'));
    const rk = g.ringkas();
    A.push(P(`Dari ${g.indSD().length} indikator jenjang SD, ${rk.Baik} berkategori Baik, ${rk.Sedang} Sedang, ${rk.Kurang} Kurang, dan ${rk['Tidak tersedia']} tidak tersedia. Sebanyak ${rk.naik} indikator mengalami kenaikan skor dan ${rk.turun} indikator mengalami penurunan dibanding tahun 2025.`, { just: true }));
    const utama = g.indSD().filter(i => i.kode.split('.').length === 2);
    A.push(H2('2.1 Indikator utama'));
    A.push(table(['Kode', 'Indikator', 'Capaian', 'Skor 2026', 'Perubahan'], utama.map(i => [i.kode, i.nama, i.kategori || '–', i.skor == null ? 'Tidak tersedia' : i.skorT, i.perubahan || '–']), [900, 4300, 1300, 1300, W_P - 7800], { size: 18 }));
    const lit = ind('A.1'), nm = ind('A.2');
    const prop = i => (i.proporsi || []).map(p => `${p.cap.toLowerCase()} kompetensi minimum ${p.skor}`).join(', ');
    if (lit.kode || nm.kode) {
      A.push(H2('2.2 Literasi dan numerasi'));
      if (lit.kode) A.push(P(`Kemampuan literasi berkategori ${lit.kategori || '–'} (${lit.skorT}, ${lit.perubahan || 'tanpa data perubahan'}).${prop(lit) ? ' Sebaran murid: ' + prop(lit) + '.' : ''}`, { just: true }));
      if (nm.kode) A.push(P(`Kemampuan numerasi berkategori ${nm.kategori || '–'} (${nm.skorT}, ${nm.perubahan || 'tanpa data perubahan'}).${prop(nm) ? ' Sebaran murid: ' + prop(nm) + '.' : ''}`, { just: true }));
    }
    const kaih = g.indSD().filter(i => /^D\.19(\.|$)/.test(i.kode));
    if (kaih.length) {
      A.push(H2('2.3 Tujuh Kebiasaan Anak Indonesia Hebat (D.19)'));
      A.push(table(['Kode', 'Kebiasaan', 'Capaian', 'Skor'], kaih.map(i => [i.kode, i.nama, i.kategori || '–', i.skorT]), [1100, 4400, 1600, W_P - 7100], { size: 18 }));
      const low = kaih.filter(i => i.kode !== 'D.19' && i.kategori === 'Kurang').map(i => i.nama);
      if (low.length) A.push(P(`Kebiasaan yang masih berkategori Kurang: ${low.join(', ')}. Pembiasaan ini perlu dikuatkan melalui program sekolah dan pelibatan orang tua.`, { just: true, before: 80 }));
    }
    const so = g.sorotan();
    if (so.length) {
      A.push(H2('2.4 Indikator yang perlu perhatian di luar rekomendasi'));
      A.push(P('Indikator berikut berkategori Kurang atau turun 10 poin atau lebih, tetapi tidak tercantum dalam Rekomendasi Prioritas Kemendikdasmen:', { just: true }));
      A.push(table(['Kode', 'Indikator', 'Capaian', 'Skor', 'Perubahan'], so.map(i => [i.kode, i.nama, i.kategori || '–', i.skorT, i.perubahan || '–']), [1000, 4300, 1200, 1300, W_P - 7800], { size: 18 }));
    }

    A.push(H1('BAB 3 PRIORITAS PERBAIKAN DAN AKAR MASALAH'));
    A.push(P(`Sekolah menetapkan ${S.pilihan.length} indikator sebagai prioritas perbaikan:`, { keepNext: true }));
    A.push(table(['No', 'Indikator prioritas', 'Akar masalah', 'Refleksi dan bukti sekolah', 'Alasan dipilih'], S.pilihan.map((p, i) => { const x = ind(p.kode); return [i + 1, `${p.kode} ${x.nama || ''}\n${x.kategori || ''} ${x.skorT || ''}`, p.akar.map(a => a.label).join('\n') || '–', g.istilah(p.refleksi) || '–', g.alasanPilih(p) || '–']; }), [500, 2300, 2500, 2600, W_P - 7900], { size: 18 }));
  }

  /* ---- bagian lanskap: RKJP & ARKAS ---- */
  const L = [];
  L.push(H1(lampiranSaja ? 'A. RENCANA KERJA JANGKA PENDEK (RKJP)' : 'BAB 4 RENCANA KERJA JANGKA PENDEK (RKJP)'));
  const rkjpRows = []; let no = 0;
  S.pilihan.forEach(p => {
    const x = ind(p.kode); rkjpRows.push({ group: `${p.kode} ${x.nama || ''} (${x.kategori || ''} ${x.skorT || ''})` });
    S.kegiatan.filter(k => k.pilihanId === p.id).forEach(k => { const ak = p.akar.find(a => a.id === k.akarId); rkjpRows.push([++no, ak ? ak.label : p.akar.map(a => a.label).join('; '), g.istilah(k.nama), g.istilah(k.implementasi) || '–', k.biaya ? 'Ya' : 'Tidak', g.ASPEK[k.aspek] || '', k.pj || '–', k.waktu || '–']); });
  });
  L.push(table(['No', 'Akar masalah', 'Kegiatan benahi', 'Penjelasan implementasi', 'Biaya?', 'Aspek perencanaan', 'Penanggung jawab', 'Waktu'], rkjpRows, [500, 2600, 3300, 3900, 800, 1900, 1700, W_L - 14700], { size: 18 }));

  L.push(H1(lampiranSaja ? 'B. RANCANGAN ARKAS' : 'BAB 5 RANCANGAN ARKAS'));
  L.push(P('Urutan kolom mengikuti isian Kertas Kerja ARKAS 4. Uraian, satuan, harga maksimal, dan kode rekening mengacu pada SSH Kabupaten Kudus 2026 (Manajemen Aplikasi RKAS). Baris berlatar kuning perlu diperiksa: harga perkiraan atau melebihi batas SSH.', { size: 20, it: true }));
  const aRows = []; no = 0;
  [1, 2, 3].forEach(asp => {
    const ks = S.kegiatan.filter(k => k.biaya && (k.aspek || 1) === asp); const rows = S.arkas.filter(a => ks.some(k => k.id === a.kegiatanId));
    if (!rows.length) return;
    aRows.push({ group: g.ASPEK[asp] }); let sub = 0;
    ks.forEach(k => S.arkas.filter(a => a.kegiatanId === k.id).forEach((a, j) => { const t = g.num(a.jumlah) * g.num(a.harga); sub += t; aRows.push({ cells: [++no, j ? '' : g.istilah(k.nama).slice(0, 200), a.kode, (D.codes[a.kode] || {}).u || '', a.uraian, a.bulan, a.jumlah, a.satuan, rpn(g.num(a.harga)) + (a.est ? '*' : '') + (a.max && g.num(a.harga) > a.max ? ' (>SSH)' : ''), rpn(t), (a.jenis === 'M' ? 'Modal' : 'Barang/Jasa') + (a.rek ? '\n' + a.rek : '') + (g.rambuKode(a.kode) ? '\n(' + RAMBU_T[g.rambuKode(a.kode)] + ')' : '') + (g.isKonsumsi(a) ? '\n(Konsumsi' + (a.syaratOK ? ', syarat ✓' : ', syarat belum dicentang') + ')' : '')], est: a.est || (a.max && g.num(a.harga) > a.max) }); }));
    aRows.push({ cells: ['', 'Subtotal ' + g.ASPEK[asp], '', '', '', '', '', '', '', rpn(sub), ''], bold: true, fill: SOFT });
  });
  aRows.push({ cells: ['', 'TOTAL KEGIATAN BENAHI', '', '', '', '', '', '', '', rpn(c.total), ''], bold: true, fill: HEAD });
  L.push(table(['No', 'Kegiatan benahi', 'Kode', 'Kegiatan ARKAS', 'Uraian', 'Bulan', 'Jml', 'Satuan', 'Harga satuan (Rp)', 'Total (Rp)', 'Jenis belanja / rekening'], aRows, [450, 2400, 1000, 2400, 2700, 1050, 550, 950, 1250, 1350, W_L - 14100], { size: 17, right: [6, 8, 9], estCol: 8 }));

  /* ---- bagian potret penutup ---- */
  const Z = [];
  Z.push(H1(lampiranSaja ? 'C. PEMENUHAN RAMBU BOSP' : 'BAB 6 PEMENUHAN RAMBU BOSP'));
  const pg = c.pagu; const pp = v => pg ? g.fmtPct(g.pct(v, pg)) : '–';
  const st = (ok, t) => ok ? 'Sesuai' : t;
  Z.push(table(['Aturan', 'Batas', 'Rencana dari kegiatan benahi', 'Persentase', 'Keterangan'], [
    ['Penyediaan buku', 'Minimal 10%', 'Rp' + rpn(c.B), pp(c.B), !pg ? '–' : c.B >= .1 * pg ? 'Sudah memenuhi' : 'Kurang Rp' + rpn(.1 * pg - c.B) + ', dipenuhi dari belanja buku rutin'],
    ['Pemeliharaan sarpras', 'Maksimal 20%', 'Rp' + rpn(c.P), pp(c.P), !pg ? '–' : st(c.P <= .2 * pg, 'Melebihi batas') + '; sisa ruang Rp' + rpn(Math.max(0, .2 * pg - c.P))],
    ['Pembayaran honor', `Maksimal ${c.honorMax * 100}%`, 'Rp' + rpn(c.H), pp(c.H), !pg ? '–' : st(c.H <= c.honorMax * pg, 'Melebihi batas') + '; sisa ruang Rp' + rpn(Math.max(0, c.honorMax * pg - c.H))],
    ...(c.konsumsi ? [['Konsumsi (syarat ketat)', 'Tanpa batas %', 'Rp' + rpn(c.konsumsiRp), pp(c.konsumsiRp), (c.konsumsiBelum ? c.konsumsiBelum + ' baris belum memenuhi syarat' : 'Semua baris memenuhi syarat') + '; hanya pelatihan/IHT, rapat bersama komite, atau pertemuan orang tua']] : []),
    ['Total kegiatan benahi', 'Pagu Rp' + (pg ? rpn(pg) : '–'), 'Rp' + rpn(c.total), pp(c.total), pg ? 'Sisa Rp' + rpn(pg - c.total) + ' untuk belanja operasional rutin' : '–']
  ], [2200, 1500, 2100, 1300, W_P - 7100], { size: 18 }));
  Z.push(gap());
  Z.push(P(`Rencana per tahap penyaluran: Januari–Juni Rp${rpn(c.sem1)} dan Juli–Desember Rp${rpn(c.sem2)}. Penyaluran tahap 2 mensyaratkan dana tahap 1 telah digunakan paling sedikit 50%.`, { just: true }));
  if (S.arkas.some(a => g.rambuKode(a.kode) === 'H')) { const h = S.honorCek; Z.push(P(`Syarat penerima honor (Pasal 43): bukan ASN ${h.asn ? '✓' : '–'}, tercatat di Dapodik ${h.dapodik ? '✓' : '–'}, memiliki NUPTK ${h.nuptk ? '✓' : '–'}, belum menerima tunjangan profesi ${h.tpg ? '✓' : '–'}.`, { just: true })); }

  if (!lampiranSaja) {
    Z.push(H1('BAB 7 KESIMPULAN DAN TINDAK LANJUT'));
    const nBiaya = S.kegiatan.filter(k => k.biaya).length;
    Z.push(P(`Berdasarkan Rapor Pendidikan ${R.tahun}, ${nama} menetapkan ${S.pilihan.length} indikator prioritas (${S.pilihan.map(p => p.kode).join(', ')}) dengan ${S.kegiatan.length} kegiatan benahi, ${nBiaya} di antaranya membutuhkan biaya sebesar Rp${rpn(c.total)}${pg ? ' (' + g.fmtPct(g.pct(c.total, pg)) + ' dari pagu BOSP)' : ''}. Rencana ini mencakup aspek pembelajaran (Rp${rpn(c.perAspek[1])}), pengembangan kompetensi PTK (Rp${rpn(c.perAspek[2])}), dan pengelolaan sumber daya (Rp${rpn(c.perAspek[3])}).`, { just: true }));
    Z.push(P('Langkah tindak lanjut sekolah:', { bold: true, keepNext: true, after: 60 }));
    ['Menyosialisasikan hasil PBD, RKJP, dan rancangan anggaran kepada guru, tenaga kependidikan, dan komite sekolah dalam rapat penyusunan RKAS.',
     'Menyesuaikan harga satuan dengan Standar Satuan Harga Kabupaten Kudus dan melengkapi belanja operasional rutin hingga seluruh pagu teranggarkan.',
     'Bendahara menginput kegiatan ke Kertas Kerja ARKAS 4 sesuai kode referensi, rekening belanja, dan bulan pelaksanaan.',
     'Kepala sekolah memantau pelaksanaan kegiatan benahi melalui observasi kelas, refleksi guru, dan bukti hasil belajar murid.',
     'Pengawas sekolah melakukan pemantauan, penilaian, dan pembinaan (3P) atas pelaksanaan rencana.',
     'Mengevaluasi dampak kegiatan dengan membandingkan capaian pada Rapor Pendidikan tahun berikutnya.'].forEach(t => Z.push(P(t, { num: 'n', after: 60 })));
    if ((S.catatanAI || '').trim()) { Z.push(H2('Catatan analisis tambahan')); g.istilah(S.catatanAI).split(/\n+/).filter(Boolean).forEach(t => Z.push(P(t, { just: true }))); }
  }

  /* ---- pengesahan ---- */
  Z.push(new Paragraph({ children: [], spacing: { before: 360, after: 0 }, keepNext: true }));
  const sig = async (u) => { if (!u) return [new Paragraph({ children: [], spacing: { before: 900 } })]; const s = await imgSize(u); const h = 70, w = Math.min(200, Math.round(s.w / s.h * h)); return [new Paragraph({ alignment: AlignmentType.CENTER, children: [new ImageRun({ data: dataURLtoBytes(u), type: /png/.test(u.slice(0, 30)) ? 'png' : 'jpg', transformation: { width: w, height: h } })] })]; };
  const noB = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' }; const nb = { top: noB, bottom: noB, left: noB, right: noB };
  const sc = (lines, img) => new TableCell({ borders: nb, width: { size: W_P / 2, type: WidthType.DXA }, children: [...lines.slice(0, 2).map(t => new Paragraph({ alignment: AlignmentType.CENTER, children: [run(t)], spacing: { after: 0 } })), ...img, ...lines.slice(2).map((t, i) => new Paragraph({ alignment: AlignmentType.CENTER, children: [run(t, { bold: i === 0, underline: i === 0 })], spacing: { after: 0 } }))] });
  Z.push(P(`${I.tempat || 'Kudus'}, ${tgl(I.tanggal)}`, { align: AlignmentType.RIGHT, keepNext: true }));
  Z.push(new Table({ width: { size: W_P, type: WidthType.DXA }, columnWidths: [W_P / 2, W_P / 2], rows: [new TableRow({ cantSplit: true, children: [sc(['Mengetahui,', 'Pengawas Sekolah', I.pengawas || '(.............................)', 'NIP ' + (I.nipPengawas || '')], await sig(I.ttdPengawas)), sc(['', 'Kepala Sekolah', I.kepsek || '(.............................)', 'NIP ' + (I.nipKepsek || '')], await sig(I.ttdKepsek))] })] }));

  const port = { size: { width: FOLIO.w, height: FOLIO.h }, margin: { top: M, bottom: M, left: M, right: M } };
  const land = { size: { width: FOLIO.w, height: FOLIO.h, orientation: PageOrientation.LANDSCAPE }, margin: { top: M, bottom: M, left: M, right: M } };
  const doc = new Document({
    creator: 'SIGAP PBD', title: (lampiranSaja ? 'RKJP dan ARKAS ' : 'Laporan PBD ') + nama,
    styles: { default: { document: { run: { font: F, size: 22 } } }, paragraphStyles: [
      { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: F, size: 26, bold: true, color: NAVY }, paragraph: { spacing: { before: 280, after: 120 }, keepNext: true, outlineLevel: 0 } },
      { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: F, size: 23, bold: true, color: NAVY }, paragraph: { spacing: { before: 200, after: 80 }, keepNext: true, outlineLevel: 1 } }] },
    numbering: { config: [{ reference: 'n', levels: [{ level: 0, format: LevelFormat.DECIMAL, text: '%1.', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 480, hanging: 320 } } } }] }] },
    sections: [{ properties: { page: port }, footers: { default: footer }, children: A }, { properties: { page: land }, footers: { default: footer }, children: L }, { properties: { page: port }, footers: { default: footer }, children: Z }]
  });
  const blob = await Packer.toBlob(doc);
  g.unduh(blob, `${lampiranSaja ? 'RKJP dan ARKAS' : 'Laporan PBD'} ${safeName(nama)} TA ${I.tahun}.docx`);
}

async function excel(S) {
  const g = G(); const I = S.identitas; const R = S.rapor; if (!R) throw new Error('Unggah Rapor terlebih dahulu.');
  const nama = I.nama || R.nama; const c = g.hitung();
  const wb = new ExcelJS.Workbook(); wb.creator = 'SIGAP PBD';
  const hdrStyle = r => r.eachCell(x => { x.font = { bold: true, color: { argb: 'FFFFFFFF' }, name: 'Arial', size: 10 }; x.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF16325C' } }; x.alignment = { wrapText: true, vertical: 'middle' }; x.border = bd; });
  const bd = { top: { style: 'thin', color: { argb: 'FF9AA5B1' } }, bottom: { style: 'thin', color: { argb: 'FF9AA5B1' } }, left: { style: 'thin', color: { argb: 'FF9AA5B1' } }, right: { style: 'thin', color: { argb: 'FF9AA5B1' } } };
  const body = r => r.eachCell({ includeEmpty: true }, x => { x.font = x.font && x.font.bold ? x.font : { name: 'Arial', size: 10 }; x.alignment = Object.assign({ wrapText: true, vertical: 'top' }, x.alignment || {}); x.border = bd; });
  const titel = (ws, t, cols) => { ws.addRow([t]).font = { bold: true, size: 13, name: 'Arial', color: { argb: 'FF16325C' } }; ws.addRow([`${nama} · NPSN ${I.npsn || '-'} · TA ${I.tahun} · Rapor Pendidikan ${R.tahun}`]).font = { name: 'Arial', size: 10 }; ws.addRow([]); ws.mergeCells(1, 1, 1, cols); ws.mergeCells(2, 1, 2, cols); };
  const page = ws => { ws.pageSetup = { orientation: 'landscape', paperSize: 14, fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: .5, right: .5, top: .6, bottom: .6, header: .3, footer: .3 } }; };

  // RKJP
  const w1 = wb.addWorksheet('RKJP'); titel(w1, 'LEMBAR RENCANA KERJA JANGKA PENDEK (RKJP)', 9);
  w1.columns = [{ width: 5 }, { width: 30 }, { width: 32 }, { width: 38 }, { width: 44 }, { width: 10 }, { width: 26 }, { width: 22 }, { width: 18 }];
  hdrStyle(w1.addRow(['No', 'Identifikasi (indikator prioritas)', 'Akar masalah', 'Kegiatan benahi', 'Penjelasan implementasi', 'Butuh biaya?', 'Aspek perencanaan', 'Penanggung jawab', 'Waktu']));
  let no = 0;
  S.pilihan.forEach(p => { const x = g.indByKode(p.kode) || {}; S.kegiatan.filter(k => k.pilihanId === p.id).forEach(k => { const ak = p.akar.find(a => a.id === k.akarId); body(w1.addRow([++no, `${p.kode} ${x.nama || ''} (${x.kategori || ''} ${x.skorT || ''})`, ak ? ak.label : p.akar.map(a => a.label).join('; '), g.istilah(k.nama), g.istilah(k.implementasi), k.biaya ? 'Ya' : 'Tidak', g.ASPEK[k.aspek], k.pj, k.waktu])); }); });
  w1.views = [{ state: 'frozen', ySplit: 4 }]; page(w1);

  // ARKAS
  const w2 = wb.addWorksheet('ARKAS'); titel(w2, 'LEMBAR KERJA RANCANGAN ARKAS (urutan isian Kertas Kerja ARKAS 4, harga SSH Kudus 2026)', 16);
  w2.columns = [{ width: 5 }, { width: 32 }, { width: 10 }, { width: 34 }, { width: 18 }, { width: 12 }, { width: 40 }, { width: 11 }, { width: 8 }, { width: 11 }, { width: 14 }, { width: 15 }, { width: 14 }, { width: 10 }, { width: 22 }, { width: 22 }];
  hdrStyle(w2.addRow(['No', 'Kegiatan benahi', 'Kode kegiatan', 'Kegiatan ARKAS', 'Kode rekening (SSH)', 'Jenis belanja', 'Uraian (maks. 500 karakter)', 'Bulan', 'Jumlah', 'Satuan', 'Harga satuan', 'Total', 'Batas SSH', 'Rambu', 'Aspek', 'Catatan']));
  no = 0; const first = w2.rowCount + 1;
  S.kegiatan.filter(k => k.biaya).forEach(k => S.arkas.filter(a => a.kegiatanId === k.id).forEach(a => {
    const lewat = a.max && g.num(a.harga) > a.max;
    const r = w2.addRow([++no, g.istilah(k.nama), a.kode, (D.codes[a.kode] || {}).u || '', a.rek || '', a.jenis === 'M' ? 'Modal' : 'Barang/Jasa', a.uraian, a.bulan, g.num(a.jumlah), a.satuan, g.num(a.harga), null, a.max || null, RAMBU_T[g.rambuKode(a.kode)] || '', g.ASPEK[k.aspek], lewat ? 'Melebihi batas SSH' : g.isKonsumsi(a) ? ('Konsumsi: ' + (a.syaratOK ? 'syarat terpenuhi' : 'SYARAT BELUM DICENTANG')) : a.est ? 'Harga perkiraan' : (!a.rek && !/^07\.12\.|^06\.07\./.test(a.kode) ? 'Belum dicocokkan dengan SSH' : '')]);
    r.getCell(12).value = { formula: `I${r.number}*K${r.number}`, result: g.num(a.jumlah) * g.num(a.harga) };
    body(r); r.getCell(11).numFmt = '#,##0'; r.getCell(12).numFmt = '#,##0'; r.getCell(13).numFmt = '#,##0'; if (a.est || lewat) r.getCell(11).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: lewat ? 'FFFDE8E6' : 'FFFFF4CE' } };
  }));
  const last = w2.rowCount; const tr = w2.addRow(['', 'TOTAL', '', '', '', '', '', '', '', '', '', null]); tr.getCell(12).value = { formula: last >= first ? `SUM(L${first}:L${last})` : '0', result: c.total }; tr.getCell(12).numFmt = '#,##0'; tr.font = { bold: true, name: 'Arial', size: 10 }; body(tr);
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
  const w4 = wb.addWorksheet('Per Bulan'); titel(w4, 'REKAP RENCANA PER BULAN (bantuan menyusun Anggaran Kas Bulanan)', 3);
  w4.columns = [{ width: 16 }, { width: 18 }, { width: 14 }];
  hdrStyle(w4.addRow(['Bulan', 'Total (Rp)', 'Tahap']));
  g.BULAN.forEach((b, i) => { const r = w4.addRow([b, c.perBulan[i], i < 6 ? 'Tahap 1 (Jan–Jun)' : 'Tahap 2 (Jul–Des)']); r.getCell(2).numFmt = '#,##0'; body(r); });
  const tb = w4.addRow(['Total', c.total, '']); tb.getCell(2).numFmt = '#,##0'; tb.font = { bold: true, name: 'Arial', size: 10 }; body(tb);

  const buf = await wb.xlsx.writeBuffer();
  g.unduh(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), `RKJP dan ARKAS ${safeName(nama)} TA ${I.tahun}.xlsx`);
}

window.SIGAP_EXPORT = { laporan, excel };
})();
