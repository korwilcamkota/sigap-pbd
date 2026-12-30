/* SIGAP PBD — aplikasi pengawas: masuk dengan NIP + kode, daftarkan NPSN sekolah binaan,
   periksa laporan yang diajukan, isi lembar verifikasi, lalu setujui. */
(function () {
'use strict';
const G = () => window.SIGAP; const EX = () => window.SIGAP_EXPORT;
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const SESI = 'sigap-pengawas';
let sesi = null; try { sesi = JSON.parse(sessionStorage.getItem(SESI) || 'null'); } catch (e) {}
let tab = 'binaan', daftar = [], periksa = null, daftarBaru = false;
const toast = m => { m = String(m).replace(/kode masuk/gi, 'kata sandi'); const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 3500); };
const tglIndo = t => { if (!t) return '–'; t = String(t).replace(/^'/, '').replace(/\s*\(.*\)\s*$/, ''); const d = new Date(t.length <= 10 ? t + 'T00:00:00' : t); return isNaN(d) ? t : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }); };
const rp = n => 'Rp' + Math.round(n || 0).toLocaleString('id-ID');
const STATUS = { belum: ['Belum mengajukan', 'na'], diajukan: ['Menunggu persetujuan', 'Sedang'], disetujui: ['Disetujui', 'Baik'] };
const pill = s => { const x = STATUS[s] || [s, 'na']; return `<span class="pill ${x[1]}">${esc(x[0])}</span>`; };
const api = (aksi, q) => G().api(aksi, Object.assign({ nip: sesi && sesi.nip, kode: sesi && sesi.kode }, q));
function simpanSesi() { try { if (sesi) sessionStorage.setItem(SESI, JSON.stringify(sesi)); else sessionStorage.removeItem(SESI); } catch (e) {} }

function render() {
  $('#pgVersi').textContent = 'v' + window.SIGAP_DATA.versi;
  const v = $('#pgView');
  if (!String(window.SIGAP_API || '').trim()) { $('#pgTab').innerHTML = ''; $('#pgAksi').innerHTML = ''; v.innerHTML = `<h1>Aplikasi pengawas</h1><div class="notice warn">Server pengajuan belum diaktifkan oleh admin, sehingga aplikasi pengawas belum dapat dipakai. Sekolah tetap dapat mengunduh laporan tanpa verifikasi.</div>`; return; }
  if (!sesi) { $('#pgTab').innerHTML = ''; $('#pgAksi').innerHTML = ''; v.innerHTML = masukHtml(); return; }
  $('#pgAksi').innerHTML = `<span class="small" style="color:#dfe7f3;align-self:center">${esc(sesi.nama)}</span><a class="btn ghost small-hide" href="panduan/Panduan-SIGAP-PBD-untuk-Pengawas.docx" download="Panduan SIGAP PBD untuk Pengawas.docx">Panduan</a><button class="btn ghost" id="pgKeluar" type="button">Keluar</button>`;
  $('#pgTab').innerHTML = [['binaan', 'Sekolah binaan'], ['profil', 'Profil dan tanda tangan']].map(([k, t], i) => `<button type="button" class="step ${tab === k || (k === 'binaan' && tab === 'periksa') ? 'on' : ''}" data-tab="${k}"><b>Menu ${i + 1}</b><span>${t}</span></button>`).join('');
  v.innerHTML = tab === 'profil' ? profilHtml() : tab === 'periksa' && periksa ? periksaHtml() : binaanHtml();
}

function masukHtml() {
  return `<h1>${daftarBaru ? 'Daftar sebagai pengawas' : 'Masuk pengawas'}</h1>
  <div class="notice">Baru pertama kali? <a href="panduan/Panduan-SIGAP-PBD-untuk-Pengawas.docx" download="Panduan SIGAP PBD untuk Pengawas.docx"><b>Unduh Panduan untuk Pengawas</b></a> (Word, 1 halaman).</div>
  <p class="lead">${daftarBaru ? 'Daftar sekali dengan NIP. Buat kata sandi minimal 6 karakter dan simpan baik-baik; kata sandi ini dipakai setiap kali masuk.' : 'Masuk dengan NIP dan kata sandi yang dibuat saat mendaftar.'}</p>
  <div class="card" style="max-width:520px"><div class="grid" style="grid-template-columns:1fr">
    ${daftarBaru ? `<div class="field"><label for="pgNama">Nama lengkap dan gelar</label><input id="pgNama" type="text" autocomplete="name"></div>` : ''}
    <div class="field"><label for="pgNip">NIP</label><input id="pgNip" type="text" inputmode="numeric" autocomplete="username"></div>
    <div class="field"><label for="pgKode">Kata sandi</label><input id="pgKode" type="password" autocomplete="${daftarBaru ? 'new-password' : 'current-password'}"></div>
    ${daftarBaru ? `<div class="field"><label for="pgKode2">Ulangi kata sandi</label><input id="pgKode2" type="password" autocomplete="new-password"></div>` : ''}
  </div><div class="row-actions" style="margin-top:12px"><button class="btn primary" id="pgMasuk" type="button">${daftarBaru ? 'Daftar' : 'Masuk'}</button>
  <button class="btn" id="pgGanti" type="button">${daftarBaru ? 'Sudah punya akun? Masuk' : 'Belum punya akun? Daftar'}</button></div></div>`;
}
async function masuk() {
  const nip = $('#pgNip').value.replace(/\s/g, ''), kode = $('#pgKode').value;
  try {
    let o;
    if (daftarBaru) {
      if (kode !== $('#pgKode2').value) { toast('Kata sandi dan ulangannya tidak sama.'); return; }
      o = await G().api('pDaftar', { nip, kode, nama: $('#pgNama').value });
    } else o = await G().api('pMasuk', { nip, kode });
    sesi = { nip: o.nip || nip, kode, nama: o.nama, ttd: o.ttd || '' }; simpanSesi(); daftarBaru = false; tab = 'binaan';
    await muatDaftar(); if (!sesi.ttd) toast('Unggah scan tanda tangan di menu Profil agar tercetak di laporan.');
  } catch (e) { toast(e.message); }
}

async function muatDaftar() { try { daftar = (await api('pSekolah', {})).sekolah || []; } catch (e) { toast(e.message); if (/(kode masuk|kata sandi) salah/i.test(e.message)) { sesi = null; simpanSesi(); } } render(); }
const SD_KOTA = Object.fromEntries(Object.entries(window.SD_KOTA || {}).map(([k, v]) => [k, v[0]]));
const namaSD = (n, x) => SD_KOTA[n] || (x && x.nama) || '';
function binaanHtml() {
  const urut = [...daftar].sort((a, b) => { const x = namaSD(a.npsn, a), y = namaSD(b.npsn, b); return (!x - !y) || (x || a.npsn).localeCompare(y || b.npsn, 'id', { numeric: true, sensitivity: 'base' }); });
  const n = s => daftar.filter(x => x.status === s).length;
  return `<h1>Sekolah binaan</h1>
  <p class="lead">Masukkan NPSN sekolah binaan. Laporan yang diajukan sekolah dengan NPSN tersebut akan muncul di sini untuk diperiksa dan disetujui.</p>
  <div class="card"><div class="filters"><input id="pgNpsn" type="text" inputmode="numeric" maxlength="8" placeholder="NPSN 8 digit" aria-label="NPSN sekolah binaan" style="max-width:220px"><span id="pgNamaSD" class="small" style="align-self:center"></span><button class="btn primary" id="pgTambah" type="button">Tambahkan sekolah binaan</button><button class="btn" id="pgSegar" type="button">Muat ulang</button></div>
  <p class="small">${daftar.length} sekolah · ${n('diajukan')} menunggu persetujuan · ${n('disetujui')} disetujui · ${n('belum')} belum mengajukan</p></div>
  <div class="card">${daftar.length ? `<div class="tbl-wrap"><table><thead><tr><th>NPSN</th><th>Nama sekolah</th><th>Status</th><th>Diajukan</th><th></th></tr></thead><tbody>${urut.map(x => `<tr>
    <td>${esc(x.npsn)}</td><td>${esc(namaSD(x.npsn, x) || '–')}</td><td>${pill(x.status)}</td><td>${esc(x.diajukan ? tglIndo(x.diajukan) : '–')}</td>
    <td style="white-space:nowrap">${x.status !== 'belum' ? `<button class="btn sm primary" type="button" data-periksa="${esc(x.npsn)}">${x.status === 'disetujui' ? 'Lihat' : 'Periksa'}</button> ` : ''}<button class="btn sm danger" type="button" data-hapus="${esc(x.npsn)}">Hapus</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="small">Belum ada sekolah binaan. Tambahkan NPSN di atas.</p>'}</div>`;
}

async function bukaPeriksa(npsn) {
  try {
    toast('Memuat laporan…');
    const o = await api('pAmbil', { npsn });
    const st = G().pakaiState(JSON.parse(o.data));
    const lj = window.SIGAP_LANJUT; if (lj) lj.ensure();
    periksa = { npsn, hash: o.hash, status: o.status, diajukan: o.diajukan, verif: o.verif, aspek: EX().aspekVerif(st) };
    tab = 'periksa'; render(); window.scrollTo(0, 0);
  } catch (e) { toast(e.message); }
}
function periksaHtml() {
  const g = G(); const S = g.S; const I = S.identitas; const c = g.hitung(); const P = periksa; const V = P.verif || {};
  const pg = c.pagu; const pc = n => pg ? ` (${g.fmtPct(g.pct(n, pg))})` : '';
  const def = r => /^(Sesuai|Lengkap|Terisi|Tersedia)/.test(r[1]) || /indikator$|kegiatan$/.test(r[1]) ? 'Sesuai' : 'Perbaiki';
  return `<div class="row-actions"><button class="btn sm" type="button" data-tab="binaan">← Kembali ke daftar sekolah</button></div>
  <h1>${esc(I.nama || S.rapor.nama)} <span class="small">NPSN ${esc(P.npsn)}</span></h1>
  <p class="lead">${pill(P.status)} Diajukan ${esc(tglIndo(P.diajukan))}${P.status === 'disetujui' ? ` · disetujui ${esc(tglIndo(V.tgl))}` : ''}.</p>
  <div class="card"><h3>Ringkasan</h3><div class="tbl-wrap"><table><tbody>
    <tr><td>Kepala sekolah</td><td>${esc(I.kepsek || '–')}${I.nipKepsek ? ' · NIP ' + esc(I.nipKepsek) : ''}</td></tr>
    <tr><td>Indikator prioritas</td><td>${esc(S.pilihan.map(p => p.kode).join(', ') || '–')}</td></tr>
    <tr><td>Kegiatan benahi</td><td>${S.kegiatan.length} kegiatan (${S.kegiatan.filter(k => k.biaya).length} berbiaya)</td></tr>
    <tr><td>Anggaran kegiatan benahi (BOS)</td><td>${rp(c.total)}${pg ? ` dari pagu ${rp(pg)}${pc(c.total)}` : ''}</td></tr>
    <tr><td>Buku · Sarpras · Honor</td><td>${rp(c.B)}${pc(c.B)} · ${rp(c.P)}${pc(c.P)} · ${rp(c.H)}${pc(c.H)}</td></tr>
  </tbody></table></div>
  <div class="row-actions" style="margin-top:10px"><button class="btn primary" type="button" id="pvLaporan">Pratinjau Laporan PBD lengkap</button></div></div>
  <div class="card"><h3>Lembar verifikasi</h3><p class="small">Kolom "Hasil cek aplikasi" terisi otomatis dari data sekolah. Tentukan penilaian setiap aspek, tambahkan catatan bila perlu, lalu tulis rekomendasi. Isian ini tercetak di lembar verifikasi laporan.</p>
  <div class="tbl-wrap"><table class="verif"><thead><tr><th>No</th><th>Aspek verifikasi</th><th>Hasil cek aplikasi</th><th>Penilaian</th><th>Catatan</th></tr></thead><tbody>
  ${P.aspek.map((r, i) => { const n = (V.nilai || [])[i] || def(r); return `<tr><td>${i + 1}</td><td>${esc(r[0])}</td><td>${esc(r[1])}</td>
    <td style="white-space:nowrap"><label><input type="radio" name="vn${i}" value="Sesuai" ${n === 'Sesuai' ? 'checked' : ''}> Sesuai</label><br><label><input type="radio" name="vn${i}" value="Perbaiki" ${n === 'Perbaiki' ? 'checked' : ''}> Perbaiki</label></td>
    <td><input type="text" data-vc="${i}" value="${esc((V.catatan || [])[i] || '')}" aria-label="Catatan aspek ${i + 1}"></td></tr>`; }).join('')}
  </tbody></table></div>
  <div class="field" style="margin-top:10px"><label for="pgRekom">Rekomendasi pengawas</label><textarea id="pgRekom" style="min-height:80px">${esc(V.rekom || '')}</textarea></div>
  ${sesi.ttd ? '' : '<div class="notice warn">Tanda tangan Anda belum diunggah. Laporan tetap dapat disetujui, tetapi kolom tanda tangan pengawas akan kosong. Unggah di menu Profil.</div>'}
  <div class="row-actions">${P.status === 'disetujui' ? `<button class="btn primary" id="pgSetujui" type="button">Simpan perubahan penilaian</button><button class="btn danger" id="pgBatal" type="button">Batalkan persetujuan</button>` : `<button class="btn primary" id="pgSetujui" type="button">Setujui laporan</button>`}</div></div>`;
}
async function setujui() {
  const n = periksa.aspek.map((r, i) => { const x = document.querySelector(`input[name="vn${i}"]:checked`); return x ? x.value : ''; });
  if (n.some(x => !x)) { toast('Lengkapi penilaian setiap aspek.'); return; }
  const cat = periksa.aspek.map((r, i) => ($(`[data-vc="${i}"]`) || {}).value || '');
  try {
    daftar = (await api('pSetujui', { npsn: periksa.npsn, hash: periksa.hash, nilai: n, catatan: cat, rekom: $('#pgRekom').value })).sekolah || daftar;
    toast('Laporan disetujui. Sekolah sekarang dapat mengunduh laporan.'); tab = 'binaan'; periksa = null; render();
  } catch (e) { toast(e.message); }
}
async function batal() {
  if (!confirm('Batalkan persetujuan laporan ini? Sekolah tidak dapat mengunduh laporan terverifikasi sampai disetujui lagi.')) return;
  try { daftar = (await api('pBatal', { npsn: periksa.npsn })).sekolah || daftar; toast('Persetujuan dibatalkan.'); tab = 'binaan'; periksa = null; render(); } catch (e) { toast(e.message); }
}

function profilHtml() {
  return `<h1>Profil dan tanda tangan</h1><p class="lead">Nama, NIP, dan tanda tangan ini otomatis masuk ke lembar pengesahan dan lembar verifikasi setiap laporan yang Anda setujui.</p>
  <div class="card" style="max-width:640px"><div class="grid">
    <div class="field"><label for="pgPNama">Nama lengkap dan gelar</label><input id="pgPNama" type="text" value="${esc(sesi.nama)}"></div>
    <div class="field"><label>NIP</label><input type="text" value="${esc(sesi.nip)}" disabled></div></div>
    <div class="field" style="margin-top:12px"><label for="pgTtd">Scan tanda tangan (PNG/JPG, latar putih atau transparan)</label><input id="pgTtd" type="file" accept="image/png,image/jpeg">${sesi.ttd ? `<img class="sigimg" src="${sesi.ttd}" alt="Tanda tangan pengawas">` : ''}</div>
    <div class="row-actions" style="margin-top:12px"><button class="btn primary" id="pgSimpanProfil" type="button">Simpan profil</button>${sesi.ttd ? '<button class="btn sm danger" id="pgHapusTtd" type="button">Hapus tanda tangan</button>' : ''}</div></div>`;
}
function kecilkan(file) { // perkecil gambar tanda tangan agar ringan disimpan
  return new Promise((res, rej) => { const fr = new FileReader(); fr.onerror = rej; fr.onload = () => { const im = new Image(); im.onerror = rej; im.onload = () => { const s = Math.min(1, 600 / im.width); const cv = document.createElement('canvas'); cv.width = Math.round(im.width * s); cv.height = Math.round(im.height * s); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); res(cv.toDataURL('image/png')); }; im.src = fr.result; }; fr.readAsDataURL(file); });
}
async function simpanProfil(ttd) {
  try {
    const q = { nama: ($('#pgPNama') || {}).value || sesi.nama }; if (ttd !== undefined) q.ttd = ttd;
    const o = await api('pProfil', q); sesi.nama = o.nama; sesi.ttd = o.ttd || ''; simpanSesi(); toast('Profil tersimpan.'); render();
  } catch (e) { toast(e.message); }
}

document.addEventListener('click', async e => {
  const t = e.target.closest('button'); if (!t) return; const d = t.dataset;
  if (t.id === 'pgMasuk') return masuk();
  if (t.id === 'pgGanti') { daftarBaru = !daftarBaru; return render(); }
  if (t.id === 'pgKeluar') { sesi = null; simpanSesi(); daftar = []; periksa = null; return render(); }
  if (d.tab) { tab = d.tab; periksa = tab === 'periksa' ? periksa : null; render(); if (tab === 'binaan') muatDaftar(); return; }
  if (t.id === 'pgSegar') return muatDaftar();
  if (t.id === 'pgTambah') { const n = $('#pgNpsn').value.trim(); if (!/^[0-9A-Za-z]{8}$/.test(n)) { toast('NPSN harus 8 karakter.'); return; } try { daftar = (await api('pTambah', { npsn: n })).sekolah || []; toast((SD_KOTA[n] || 'Sekolah') + ' ditambahkan ke daftar binaan.'); render(); } catch (x) { toast(x.message); } return; }
  if (d.hapus) { if (!confirm(`Hapus NPSN ${d.hapus} dari daftar sekolah binaan? Laporan sekolah tidak ikut terhapus.`)) return; try { daftar = (await api('pHapus', { npsn: d.hapus })).sekolah || []; render(); } catch (x) { toast(x.message); } return; }
  if (d.periksa) return bukaPeriksa(d.periksa);
  if (t.id === 'pgSetujui') return setujui();
  if (t.id === 'pgBatal') return batal();
  if (t.id === 'pgSimpanProfil') return simpanProfil();
  if (t.id === 'pgHapusTtd') return simpanProfil('');
});
document.addEventListener('change', async e => { if (e.target.id === 'pgTtd' && e.target.files[0]) { try { simpanProfil(await kecilkan(e.target.files[0])); } catch (x) { toast('Gambar tidak dapat dibaca.'); } } });
document.addEventListener('input', e => { if (e.target.id !== 'pgNpsn') return; const v = e.target.value.trim(), o = $('#pgNamaSD'); if (!o) return;
  const ada = daftar.some(x => x.npsn === v);
  o.innerHTML = v.length < 8 ? '' : SD_KOTA[v] ? `<b>${esc(SD_KOTA[v])}</b>${ada ? ' · sudah ada di daftar' : ''}` : 'NPSN tidak ada di daftar SD Kecamatan Kota. Nama muncul setelah sekolah mengajukan laporan.'; });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.closest && e.target.closest('#pgView') && (e.target.id === 'pgKode' || e.target.id === 'pgKode2')) masuk(); });

render(); if (sesi) muatDaftar();
})();
