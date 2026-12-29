/**
 * SIGAP PBD — server pengajuan laporan ke pengawas (Google Apps Script).
 * Data disimpan di Google Drive akun yang memasang skrip ini:
 *   - Spreadsheet "SIGAP PBD - Data" (lembar Pengawas, Binaan, Laporan)
 *   - Folder "SIGAP PBD - Berkas" (isi laporan dan tanda tangan, satu file per sekolah/pengawas)
 * Cara pasang: lihat PASANG-SERVER.md. Jalankan fungsi setup() sekali, lalu Deploy sebagai Web app
 * (Execute as: Me, Who has access: Anyone).
 */

var TZ = 'Asia/Jakarta';

function setup() {
  var P = PropertiesService.getScriptProperties();
  if (!P.getProperty('SHEET_ID')) {
    var ss = SpreadsheetApp.create('SIGAP PBD - Data');
    var sh = ss.getSheets()[0]; sh.setName('Pengawas'); sh.appendRow(['nip', 'nama', 'kodeHash', 'ttdFileId', 'dibuat']);
    ss.insertSheet('Binaan').appendRow(['npsn', 'nip', 'ditambah']);
    ss.insertSheet('Laporan').appendRow(['npsn', 'namaSekolah', 'status', 'diajukan', 'hash', 'fileId', 'verif', 'diperbarui']);
    P.setProperty('SHEET_ID', ss.getId());
  }
  if (!P.getProperty('FOLDER_ID')) P.setProperty('FOLDER_ID', DriveApp.createFolder('SIGAP PBD - Berkas').getId());
  Logger.log('Siap. Spreadsheet: ' + P.getProperty('SHEET_ID') + ' · Folder: ' + P.getProperty('FOLDER_ID'));
}

/* ---------- dasar ---------- */
function ss_() { return SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SHEET_ID')); }
function folder_() { return DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty('FOLDER_ID')); }
function sheet_(n) { return ss_().getSheetByName(n); }
function rows_(n) { var v = sheet_(n).getDataRange().getValues(); var h = v.shift(); return v.map(function (r, i) { var o = { _row: i + 2 }; h.forEach(function (k, j) { var x = r[j]; o[k] = x instanceof Date ? Utilities.formatDate(x, TZ, "yyyy-MM-dd'T'HH:mm:ss") : String(x == null ? '' : x); }); return o; }); }
function now_() { return "'" + Utilities.formatDate(new Date(), TZ, "yyyy-MM-dd'T'HH:mm:ss"); } // tanda ' agar disimpan sebagai teks
function today_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'); }
function sha_(t) { return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, t, Utilities.Charset.UTF_8).map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join(''); }
function npsn_(x) { x = String(x || '').trim(); if (!/^[0-9A-Za-z]{8}$/.test(x)) throw new Error('NPSN harus 8 karakter.'); return x; }
function tulis_(nama, isi, idLama) {
  if (idLama) { try { var f = DriveApp.getFileById(idLama); f.setContent(isi); return idLama; } catch (e) {} }
  return folder_().createFile(nama, isi, MimeType.PLAIN_TEXT).getId();
}
function baca_(id) { try { return id ? DriveApp.getFileById(id).getBlob().getDataAsString() : ''; } catch (e) { return ''; } }

function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function doGet() { return out_({ ok: true, app: 'SIGAP PBD', versi: 1 }); }
function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var q = JSON.parse(e.postData.contents || '{}');
    var f = API[q.aksi]; if (!f) throw new Error('Aksi tidak dikenal.');
    lock.waitLock(20000);
    var r = f(q); r.ok = true; return out_(r);
  } catch (err) { return out_({ ok: false, pesan: String(err && err.message || err) }); }
  finally { try { lock.releaseLock(); } catch (e) {} }
}

/* ---------- pengawas ---------- */
function pengawas_(q) {
  var nip = String(q.nip || '').replace(/\s/g, '');
  var p = rows_('Pengawas').filter(function (r) { return r.nip === nip; })[0];
  if (!p || p.kodeHash !== sha_(nip + ':' + q.kode)) throw new Error('NIP atau kode masuk salah.');
  return p;
}
function binaan_(nip) { return rows_('Binaan').filter(function (r) { return r.nip === nip; }).map(function (r) { return r.npsn; }); }
function laporan_(npsn) { return rows_('Laporan').filter(function (r) { return r.npsn === npsn; })[0]; }
function wajibBinaan_(p, npsn) { if (binaan_(p.nip).indexOf(npsn) < 0) throw new Error('Sekolah ini bukan binaan Anda.'); }

var API = {
  /* ===== sekolah ===== */
  ajukan: function (q) {
    var npsn = npsn_(q.npsn); if (!q.data || !q.hash) throw new Error('Data laporan kosong.');
    var L = laporan_(npsn); var sh = sheet_('Laporan');
    var id = tulis_('laporan-' + npsn + '.json', q.data, L && L.fileId);
    var row = ["'" + npsn, String(q.nama || ''), 'diajukan', now_(), "'" + q.hash, id, '', now_()];
    if (L) sh.getRange(L._row, 1, 1, row.length).setValues([row]); else sh.appendRow(row);
    return API.status({ npsn: npsn });
  },
  status: function (q) {
    var npsn = npsn_(q.npsn); var L = laporan_(npsn);
    var b = rows_('Binaan').filter(function (r) { return r.npsn === npsn; })[0];
    var pg = b ? rows_('Pengawas').filter(function (r) { return r.nip === b.nip; })[0] : null;
    var o = { status: L ? L.status : 'belum', diajukan: L ? L.diajukan : '', hash: L ? L.hash : '', pengawas: pg ? pg.nama : '' };
    if (L && L.status === 'disetujui' && L.verif) { var v = JSON.parse(L.verif); v.ttd = baca_(v.ttdFileId); delete v.ttdFileId; o.verif = v; }
    return o;
  },

  /* ===== pengawas ===== */
  pDaftar: function (q) {
    var nip = String(q.nip || '').replace(/\s/g, ''); if (!/^\d{8,20}$/.test(nip)) throw new Error('NIP tidak valid.');
    if (String(q.kode || '').length < 6) throw new Error('Kode masuk minimal 6 karakter.');
    if (!String(q.nama || '').trim()) throw new Error('Nama pengawas wajib diisi.');
    if (rows_('Pengawas').some(function (r) { return r.nip === nip; })) throw new Error('NIP ini sudah terdaftar. Silakan masuk.');
    sheet_('Pengawas').appendRow(["'" + nip, String(q.nama).trim(), sha_(nip + ':' + q.kode), '', now_()]);
    return { nama: String(q.nama).trim(), nip: nip, ttd: '' };
  },
  pMasuk: function (q) { var p = pengawas_(q); return { nama: p.nama, nip: p.nip, ttd: baca_(p.ttdFileId) }; },
  pProfil: function (q) {
    var p = pengawas_(q); var sh = sheet_('Pengawas');
    if (String(q.nama || '').trim()) sh.getRange(p._row, 2).setValue(String(q.nama).trim());
    if (q.ttd != null) sh.getRange(p._row, 4).setValue(q.ttd ? tulis_('ttd-' + p.nip + '.txt', q.ttd, p.ttdFileId) : '');
    return API.pMasuk(q);
  },
  pTambah: function (q) {
    var p = pengawas_(q); var npsn = npsn_(q.npsn);
    var b = rows_('Binaan').filter(function (r) { return r.npsn === npsn; })[0];
    if (b && b.nip === p.nip) return API.pSekolah(q);
    if (b) { var lain = rows_('Pengawas').filter(function (r) { return r.nip === b.nip; })[0]; throw new Error('NPSN ' + npsn + ' sudah terdaftar sebagai binaan ' + (lain ? lain.nama : 'pengawas lain') + '. Hubungi admin bila perlu dipindahkan.'); }
    sheet_('Binaan').appendRow(["'" + npsn, "'" + p.nip, now_()]);
    return API.pSekolah(q);
  },
  pHapus: function (q) {
    var p = pengawas_(q); var npsn = npsn_(q.npsn);
    var b = rows_('Binaan').filter(function (r) { return r.npsn === npsn && r.nip === p.nip; })[0];
    if (b) sheet_('Binaan').deleteRow(b._row);
    return API.pSekolah(q);
  },
  pSekolah: function (q) {
    var p = pengawas_(q); var L = rows_('Laporan');
    return { sekolah: binaan_(p.nip).map(function (n) { var l = L.filter(function (r) { return r.npsn === n; })[0]; return { npsn: n, nama: l ? l.namaSekolah : '', status: l ? l.status : 'belum', diajukan: l ? l.diajukan : '', diperbarui: l ? l.diperbarui : '' }; }) };
  },
  pAmbil: function (q) {
    var p = pengawas_(q); var npsn = npsn_(q.npsn); wajibBinaan_(p, npsn);
    var L = laporan_(npsn); if (!L) throw new Error('Sekolah ini belum mengajukan laporan.');
    return { data: baca_(L.fileId), hash: L.hash, status: L.status, diajukan: L.diajukan, verif: L.verif ? JSON.parse(L.verif) : null };
  },
  pSetujui: function (q) {
    var p = pengawas_(q); var npsn = npsn_(q.npsn); wajibBinaan_(p, npsn);
    var L = laporan_(npsn); if (!L) throw new Error('Sekolah ini belum mengajukan laporan.');
    if (L.hash !== q.hash) throw new Error('Sekolah mengajukan ulang laporan yang berbeda. Muat ulang laporan lalu periksa kembali.');
    var v = { status: 'disetujui', nama: p.nama, nip: p.nip, tgl: today_(), nilai: q.nilai || [], catatan: q.catatan || [], rekom: String(q.rekom || ''), hash: L.hash, ttdFileId: p.ttdFileId };
    var sh = sheet_('Laporan'); sh.getRange(L._row, 3).setValue('disetujui'); sh.getRange(L._row, 7).setValue(JSON.stringify(v)); sh.getRange(L._row, 8).setValue(now_());
    return API.pSekolah(q);
  },
  pBatal: function (q) {
    var p = pengawas_(q); var npsn = npsn_(q.npsn); wajibBinaan_(p, npsn);
    var L = laporan_(npsn); if (!L) throw new Error('Laporan tidak ditemukan.');
    var sh = sheet_('Laporan'); sh.getRange(L._row, 3).setValue('diajukan'); sh.getRange(L._row, 7).setValue(''); sh.getRange(L._row, 8).setValue(now_());
    return API.pSekolah(q);
  }
};
