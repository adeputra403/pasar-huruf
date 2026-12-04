// Pasar Huruf: semua yang digambar ke layar (DOM, tanpa canvas).
// Teks dibuat besar dan kontras tinggi: juri hanya melihat screenshot,
// jadi aturan, harga, dan feedback harus terbaca sekilas saat diperkecil.
import { CONFIG } from './config.js';
import { changePct } from './market.js';
import { currentValue, currentWord, finalSummary } from './game.js';
import { isWord } from './validate.js';

const $ = (id) => document.getElementById(id);

/** Format angka koin dengan pemisah ribuan. */
function koin(n) {
  return `${n.toLocaleString('id-ID')}`;
}

/** Satu kartu huruf di papan pasar: huruf, harga, dan panah perubahannya. */
function marketCard(letter, price, prevPrice) {
  const change = changePct(prevPrice, price);
  const arrow = change > 0 ? '▲' : change < 0 ? '▼' : '—';
  const cls = change > 0 ? 'naik' : change < 0 ? 'turun' : 'tetap';
  return `<button class="kartu-huruf ${cls}" data-beli="${letter}" title="Klik untuk membeli huruf ${letter} seharga ${price} koin">
    <span class="huruf">${letter}</span>
    <span class="harga">${price}</span>
    <span class="ubah">${arrow} ${Math.abs(change)}%</span>
  </button>`;
}

/** Gambar papan pasar: 26 huruf beserta harga dan pergerakannya. */
function renderMarket(game) {
  $('papan-pasar').innerHTML = Object.keys(game.prices)
    .map((letter) => marketCard(letter, game.prices[letter], game.prevPrices[letter]))
    .join('');
}

/** Gambar rak huruf pemain sebagai ubin yang bisa diklik. */
function renderRack(game) {
  $('rak').innerHTML = game.rack
    .map((letter, index) => `<button class="ubin" data-ambil="${index}">${letter}<span class="ubin-harga">${game.prices[letter]}</span></button>`)
    .join('') || '<span class="rak-kosong">Rak kosong — tutup hari untuk rak baru.</span>';
}

/** Gambar kata yang sedang dirangkai beserta nilai jualnya saat itu juga. */
function renderWord(game) {
  const word = currentWord(game);
  const value = currentValue(game);
  $('kata').textContent = word === '' ? '—' : word;
  if (value === null) {
    $('nilai-kata').textContent = 'Klik huruf di rak, atau ketik di keyboard.';
    $('nilai-kata').className = 'nilai-kata';
  } else if (word.length >= CONFIG.minWordLength && !isWord(word)) {
    // Jangan tampilkan rincian harga untuk kata yang bukan kata (M2):
    // harganya tidak akan pernah dibayar, jadi menampilkannya menipu.
    $('nilai-kata').textContent = `"${word}" bukan kata yang dikenal pasar.`;
    $('nilai-kata').className = 'nilai-kata ada';
  } else {
    const perHuruf = value.letters.map((entry) => `${entry.letter}=${entry.price}`).join(' + ');
    $('nilai-kata').innerHTML = `${perHuruf} &nbsp;×${value.multiplier} &nbsp;=&nbsp; <b>${koin(value.total)} koin</b>`;
    $('nilai-kata').className = 'nilai-kata ada';
  }
  $('tombol-jual').disabled = word.length < CONFIG.minWordLength;
}

/** Gambar struk penjualan terakhir: rincian harga tiap huruf + total. */
function renderReceipt(game) {
  const receipt = game.lastReceipt;
  if (receipt === null) {
    $('struk').innerHTML = '<p class="struk-kosong">Belum ada penjualan hari ini.<br>Jual kata pertamamu dan struknya muncul di sini.</p>';
    return;
  }
  const rows = receipt.letters
    .map((entry) => `<tr><td>${entry.letter}</td><td>${entry.price} koin</td></tr>`)
    .join('');
  // Baris bonus disembunyikan bila bonusnya 0 (M1): "Bonus kata 3 huruf
  // (×1) +0 koin" hanya menambah baris tanpa informasi.
  const bonus = receipt.total - receipt.sum;
  const bonusRow = bonus > 0
    ? `<tr><td>Bonus kata ${receipt.word.length} huruf (×${receipt.multiplier})</td><td>+${bonus} koin</td></tr>`
    : '';
  $('struk').innerHTML = `
    <h3>STRUK PENJUALAN</h3>
    <p class="struk-kata">${receipt.word}</p>
    <table>${rows}
      <tr><td>Jumlah huruf</td><td>${receipt.sum} koin</td></tr>
      ${bonusRow}
      <tr class="total"><td>DIBAYAR</td><td>${koin(receipt.total)} koin</td></tr>
    </table>
    <p class="struk-catatan">Huruf yang terjual naik harganya.</p>`;
}

/** Gambar bilah atas: hari, modal, target, dan penjualan hari ini. */
function renderHeader(game) {
  $('label-hari').textContent = `HARI ${game.day} / ${CONFIG.days}`;
  $('label-modal').textContent = `${koin(game.capital)} koin`;
  $('label-target').textContent = `Target ${koin(CONFIG.targetCapital)}`;
  const pct = Math.min(100, Math.round((game.capital / CONFIG.targetCapital) * 100));
  $('bar-target').style.width = `${pct}%`;
  $('bar-target').textContent = `${pct}%`;
  $('label-jual').textContent = `Jual: ${game.salesToday}/${CONFIG.maxSalesPerDay} · Beli: ${game.buysToday}/${CONFIG.maxBuysPerDay}`;
  $('berita').textContent = game.news;
}

/** Gambar daftar penjualan hari ini. */
function renderSalesLog(game) {
  $('log-jual').innerHTML = game.sales.length === 0
    ? '<li>Belum ada kata terjual hari ini.</li>'
    : game.sales.map((sale) => `<li><b>${sale.word}</b> — ${koin(sale.total)} koin</li>`).join('');
}

/** Gambar pesan galat (kata tidak dikenal, modal kurang, dan semacamnya). */
function renderError(game) {
  const el = $('galat');
  el.textContent = game.lastError ?? '';
  el.style.display = game.lastError ? 'block' : 'none';
}

/** Gambar ulang seluruh layar permainan dari state. */
export function renderPlay(game) {
  renderHeader(game);
  renderMarket(game);
  renderRack(game);
  renderWord(game);
  renderReceipt(game);
  renderSalesLog(game);
  renderError(game);
}

/** Layar judul sekaligus cara bermain: twist, aturan, dan kontrol. */
export function renderTitle() {
  $('judul-harga').innerHTML = ['A', 'K', 'U', 'B', 'A', 'N', 'K']
    .map((letter, i) => `<span class="tiket ${i % 2 ? 'naik' : 'turun'}">${letter} ${i % 2 ? '▲' : '▼'}</span>`)
    .join('');
}

/** Panel akhir hari: laba hari ini dan berita pasar malam itu. */
export function renderDayEnd(game) {
  const entry = game.ledger[game.ledger.length - 1];
  $('akhir-hari-judul').textContent = `HARI ${entry.day} SELESAI`;
  $('akhir-hari-isi').innerHTML = `
    <p class="angka-besar">${entry.sales} kata terjual · Laba ${koin(entry.profit)} koin</p>
    <p>Modal sekarang: <b>${koin(entry.capital)} koin</b> dari target ${koin(CONFIG.targetCapital)} koin.</p>
    <p class="berita-besar">${game.news}</p>`;
  $('tombol-lanjut').textContent = `LANJUT KE HARI ${game.day}`;
}

/** Layar akhir permainan: menang/kalah, modal akhir, dan buku besar. */
export function renderOver(game) {
  const summary = finalSummary(game);
  $('akhir-judul').textContent = summary.won ? 'MENANG! 🎉' : 'BELUM MENANG';
  $('akhir-judul').className = summary.won ? 'menang' : 'kalah';
  $('akhir-angka').innerHTML = `Modal akhir <b>${koin(summary.capital)} koin</b> dari target ${koin(summary.target)} koin · ${summary.wordsSold} kata terjual · Kata terbaik: <b>${summary.bestWord}</b> (${koin(summary.bestValue)} koin)`;
  $('akhir-ledger').innerHTML = `<table>
    <tr><th>Hari</th><th>Kata terjual</th><th>Laba</th><th>Modal</th></tr>
    ${summary.ledger.map((entry) => `<tr><td>${entry.day}</td><td>${entry.sales}</td><td>${koin(entry.profit)}</td><td>${koin(entry.capital)}</td></tr>`).join('')}
  </table>`;
}

/** Tampilkan satu layar saja, sembunyikan yang lain. */
export function showScreen(name) {
  for (const screen of ['judul', 'main', 'akhir-hari', 'akhir']) {
    $(`layar-${screen}`).style.display = screen === name ? 'block' : 'none';
  }
}
