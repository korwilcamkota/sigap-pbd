/* SIGAP PBD — Unduh file Rapor PBD resmi dengan lembar "3. Lembar Kerja RKJP" dan "4. Lembar Kerja ARKAS" terisi.
   File asli disunting langsung pada XML-nya (JSZip) sehingga lembar lain, format, gambar, dan tautan tetap utuh. */
(function () {
'use strict';
const G = () => window.SIGAP; const D = window.SIGAP_DATA;
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const X = v => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const tgl = s => { try { const d = s ? new Date(s + 'T00:00:00') : new Date(); return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return s || ''; } };

async function raporTerisi(S, berkasBaru) {
  await window.muatLib();
  const g = G(); const R = S.rapor; const I = S.identitas;
  if (!R) throw new Error('Unggah Rapor terlebih dahulu.');
  const data = berkasBaru || (R.berkas ? unb64(R.berkas) : null);
  if (!data) throw new Error('File Rapor asli belum tersimpan. Pilih lagi file Rapor asli (.xlsx).');
  if (!window.JSZip) throw new Error('Komponen pengolah file tidak termuat.');
  let zip; try { zip = await JSZip.loadAsync(data); } catch (e) { throw new Error('File bukan Rapor Excel (.xlsx) yang valid.'); }
  const baca = async n => { const f = zip.file(n); if (!f) throw new Error('Struktur file Rapor tidak dikenali (' + n + ').'); return f.async('string'); };
  const wb = await baca('xl/workbook.xml'), rels = await baca('xl/_rels/workbook.xml.rels');
  const lembar = re => {
    const tag = (wb.match(/<sheet [^>]*>/g) || []).find(x => re.test((x.match(/name="([^"]*)"/) || [])[1] || ''));
    if (!tag) throw new Error('Lembar kerja RKJP/ARKAS tidak ditemukan di file Rapor.');
    const rid = tag.match(/r:id="([^"]+)"/)[1]; const rel = (rels.match(/<Relationship [^>]*>/g) || []).find(x => x.includes(`Id="${rid}"`));
    const t = rel.match(/Target="([^"]+)"/)[1]; return t.startsWith('/') ? t.slice(1) : 'xl/' + t;
  };
  const cs = (ref, st, v) => `<c r="${ref}" s="${st}" t="inlineStr"><is><t xml:space="preserve">${X(v)}</t></is></c>`;
  const cn = (ref, st, v) => `<c r="${ref}" s="${st}"><v>${Number(v) || 0}</v></c>`;
  const sty = (xml, ref, def) => (xml.match(new RegExp(`<c r="${ref}"[^>]*?s="(\\d+)"`)) || [])[1] || def;
  const setCell = (xml, ref, baru) => { const re = new RegExp(`<c r="${ref}"(?:[^>]*?/>|[^>]*?>[\\s\\S]*?</c>)`); return re.test(xml) ? xml.replace(re, baru) : xml; };
  const tinggi = pas => { const b = Math.max(1, ...pas.map(([t, w]) => String(t == null ? '' : t).split('\n').reduce((n, p) => n + Math.max(1, Math.ceil(p.length / (w * 0.95))), 0))); return Math.max(20.1, b * 13 + 6); };
  const row = (n, ht, cells) => `<row r="${n}" ht="${ht.toFixed(2)}" customHeight="1">${cells.join('')}</row>`;
  // ganti baris dari..sampai dengan baris baru; baris sesudahnya, merge, dan dimensi digeser
  const ganti = (xml, dari, sampai, baru) => {
    const rows = xml.match(/<sheetData>([\s\S]*)<\/sheetData>/)[1].match(/<row r="\d+"[\s\S]*?<\/row>|<row r="\d+"[^>]*\/>/g) || [];
    const d = baru.length - (sampai - dari + 1); const nomor = x => +x.match(/<row r="(\d+)"/)[1];
    const geser = x => x.replace(/<(row|c) r="([A-Z]*)(\d+)"/g, (m, k, kol, n) => `<${k} r="${kol}${+n + d}"`).replace(/<f>([^<]*)<\/f>/g, (m, f) => `<f>${f.replace(/([A-Z]+)(\d+)/g, (q, c, n) => +n > sampai ? c + (+n + d) : q)}</f>`);
    const isi = [...rows.filter(x => nomor(x) < dari), ...baru, ...rows.filter(x => nomor(x) > sampai).map(geser)].join('');
    let out = xml.replace(/<sheetData>[\s\S]*<\/sheetData>/, () => `<sheetData>${isi}</sheetData>`);
    out = out.replace(/<mergeCell ref="([A-Z]+)(\d+):([A-Z]+)(\d+)"/g, (m, a, n1, b, n2) => +n1 > sampai ? `<mergeCell ref="${a}${+n1 + d}:${b}${+n2 + d}"` : m);
    out = out.replace(/<dimension ref="([A-Z]+\d+):([A-Z]+)(\d+)"/, (m, a, b, n) => `<dimension ref="${a}:${b}${+n + d}"`);
    return { xml: out, d };
  };
  const geserGambar = async (pathSheet, mulai0, d, ubahTeks) => { // mulai0: baris (0-based) pertama yang ikut bergeser
    const fr = zip.file(pathSheet.replace('worksheets/', 'worksheets/_rels/') + '.rels'); if (!fr) return;
    const tg = ((await fr.async('string')).match(/Target="\.\.\/drawings\/([^"]+)"/) || [])[1]; const fd = tg && zip.file('xl/drawings/' + tg); if (!fd) return;
    let x = await fd.async('string');
    if (d) x = x.replace(/<xdr:row>(\d+)<\/xdr:row>/g, (m, n) => +n >= mulai0 ? `<xdr:row>${+n + d}</xdr:row>` : m);
    if (ubahTeks) x = ubahTeks(x);
    zip.file('xl/drawings/' + tg, x);
  };
  const ind = k => g.indByKode(k) || {};
  const pil = id => S.pilihan.find(p => p.id === id) || {};
  const keg = S.pilihan.flatMap(p => S.kegiatan.filter(k => k.pilihanId === p.id)).concat(S.kegiatan.filter(k => k.wajib));

  /* --- 3. Lembar Kerja RKJP --- */
  const pR = lembar(/RKJP/i); let a = await baca(pR);
  a = setCell(a, 'C7', cs('C7', sty(a, 'C7', '0'), I.nama || R.nama || ''));
  a = setCell(a, 'C8', cs('C8', sty(a, 'C8', '0'), I.npsn || ''));
  const sR = ['A', 'B', 'C', 'D', 'E', 'F'].map(c => sty(a, c + '13', '0'));
  const bR = (keg.length ? keg : [null]).map((k, i) => {
    const n = 13 + i; if (!k) return row(n, 20.1, [cn(`A${n}`, sR[0], 1), ...['B', 'C', 'D', 'E', 'F'].map((c, j) => cs(c + n, sR[j + 1], ''))]);
    const p = pil(k.pilihanId); const ak = (p.akar || []).find(x => x.id === k.akarId);
    const v = [k.wajib ? 'Rambu BOSP: belanja buku minimal 10% dana BOSP' : `${p.kode || ''} ${ind(p.kode).nama || ''}`.trim(), k.wajib ? '–' : ak ? ak.label : (p.akar || []).map(x => x.label).join('; '), g.istilah(k.nama), g.istilah(k.implementasi) || '', k.biaya ? 'Ya' : 'Tidak'];
    return row(n, tinggi([[v[0], 34.9], [v[1], 29.9], [v[2], 34.1], [v[3], 72]]), [cn(`A${n}`, sR[0], i + 1), ...['B', 'C', 'D', 'E', 'F'].map((c, j) => cs(c + n, sR[j + 1], v[j]))]);
  });
  const hR = ganti(a, 13, 16, bR); zip.file(pR, hR.xml);
  const kab = (I.tempat || 'Kudus');
  await geserGambar(pR, 16, hR.d, x => x
    .replace('[Nama Daerah], [tanggal] [bulan] [tahun]', X(`${kab}, ${tgl(I.tanggal)}`))
    .replace(/<a:t> \[Nama Satuan\]<\/a:t>/, `<a:t> ${X(I.nama || R.nama || '')}</a:t>`)
    .replace(/(<xdr:oneCellAnchor>(?:(?!<\/xdr:oneCellAnchor>)[\s\S])*?<xdr:col>4<\/xdr:col>(?:(?!<\/xdr:oneCellAnchor>)[\s\S])*?<a:t>Nama Lengkap:)(<\/a:t>)/, (m, p1, p2) => `${p1} ${X(I.kepsek || '')}${p2}`)
    .replace(/(<xdr:oneCellAnchor>(?:(?!<\/xdr:oneCellAnchor>)[\s\S])*?<xdr:col>4<\/xdr:col>(?:(?!<\/xdr:oneCellAnchor>)[\s\S])*?<a:t>NIP: )(<\/a:t>)/, (m, p1, p2) => `${p1}${X(I.nipKepsek || '')}${p2}`)
    .replace(/(<xdr:oneCellAnchor>(?:(?!<\/xdr:oneCellAnchor>)[\s\S])*?<xdr:col>0<\/xdr:col>(?:(?!<\/xdr:oneCellAnchor>)[\s\S])*?<a:t>Nama Lengkap:)(<\/a:t>)/, (m, p1, p2) => `${p1} ${X(I.komite || '')}${p2}`)
    .replace(/<a:t>\(<\/a:t>((?:(?!<a:t>)[\s\S])*?)<a:t>Jika ada\)<\/a:t>/, (m, mid) => I.nipKepsek ? `<a:t></a:t>${mid}<a:t></a:t>` : m)
    .replace(/<a:t>\(dapat ditandatangani oleh pihak yang relevan[^<]*<\/a:t>/, m => I.komite ? '<a:t>Ketua Komite Sekolah</a:t>' : m));

  /* --- 4. Lembar Kerja ARKAS (hanya belanja bersumber BOS Reguler) --- */
  const pA = lembar(/ARKAS/i); let k = await baca(pA);
  const sA = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'].map(c => sty(k, c + '9', '0'));
  // gaya angka ribuan: salin gaya sel isian lalu beri format #,##0
  let stl = await baca('xl/styles.xml'); const mx = stl.match(/<cellXfs count="(\d+)">([\s\S]*?)<\/cellXfs>/);
  const xfs = mx[2].match(/<xf [^>]*?(?:\/>|>[\s\S]*?<\/xf>)/g) || []; const asal = xfs[+sA[8]] || xfs[0];
  const xfUang = asal.replace(/numFmtId="\d+"/, 'numFmtId="3"').replace(/<xf /, '<xf applyNumberFormat="1" ').replace(/horizontal="left"/, 'horizontal="right"');
  const sUang = xfs.length; stl = stl.replace(mx[0], `<cellXfs count="${xfs.length + 1}">${mx[2]}${xfUang}</cellXfs>`); zip.file('xl/styles.xml', stl);
  const B = window.SIGAP.BULAN;
  const isi = keg.flatMap(kg => S.arkas.filter(x => x.kegiatanId === kg.id && (x.sumber || 'BOS Reguler') === 'BOS Reguler').sort((p, q) => B.indexOf(p.bulan) - B.indexOf(q.bulan)).map(y => ({ kg, y })));
  const bA = (isi.length ? isi : [null]).map((e, i) => {
    const n = 9 + i; if (!e) return row(n, 20.1, [cn(`A${n}`, sA[0], 1), ...'BCDEFGHIJ'.split('').map((c, j) => cs(c + n, sA[j + 1], ''))]);
    const { kg, y } = e; const jml = g.num(y.jumlah), hrg = g.num(y.harga); const kd = `${y.kode} ${(D.codes[y.kode] || {}).u || ''}`.trim();
    return row(n, tinggi([[g.istilah(kg.nama), 29], [g.istilah(kg.implementasi), 29.9], [kd, 34.1], [y.uraian, 33.4]]), [cn(`A${n}`, sA[0], i + 1), cs(`B${n}`, sA[1], g.istilah(kg.nama)), cs(`C${n}`, sA[2], g.istilah(kg.implementasi) || ''), cs(`D${n}`, sA[3], kd), cs(`E${n}`, sA[4], y.uraian), cs(`F${n}`, sA[5], y.bulan), cn(`G${n}`, sA[6], jml), cs(`H${n}`, sA[7], y.satuan), cn(`I${n}`, sUang, hrg), `<c r="J${n}" s="${sUang}"><f>G${n}*I${n}</f><v>${jml * hrg}</v></c>`]);
  });
  const hA = ganti(k, 9, 12, bA); zip.file(pA, hA.xml); await geserGambar(pA, 12, hA.d);

  const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const nm = String(I.nama || R.nama || 'Sekolah').replace(/[^A-Za-z0-9 _-]/g, '').trim().replace(/\s+/g, ' ');
  g.unduh(blob, `Rapor PBD ${nm} terisi RKJP ARKAS.xlsx`);
  return { rkjp: keg.length, arkas: isi.length, nonBOS: S.arkas.length - isi.length };
}
window.SIGAP_RAPOR = { raporTerisi };
})();
