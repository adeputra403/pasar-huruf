// Pasar Huruf: mesin permainan — modal, hari, rak, jual-beli, dan berita pasar.
// Modul ini murni logika (tanpa DOM) supaya bisa diuji dari Node.
// Satu permainan: 5 hari. Tiap hari pemain merangkai kata dari rak huruf
// dan menjualnya di harga pasar hari itu; di akhir hari pasar bergerak
// semalam dan rak baru dibagikan. Menang bila modal mencapai target.
import { CONFIG } from './config.js';
import { afterSale, initialPrices, overnight, priceOf } from './market.js';
import { dealRack, refillRack } from './rack.js';
import { canFormWord, isWord, priceWord } from './validate.js';

/** Buat permainan baru dari sebuah fungsi acak (Math.random atau seeded). */
export function createGame(random) {
  const game = {
    random,
    day: 1,
    capital: CONFIG.startCapital,
    prices: initialPrices(),
    prevPrices: initialPrices(),
    rack: [],
    word: [],
    salesToday: 0,
    buysToday: 0,
    sales: [],
    bestSale: null,
    ledger: [],
    news: 'Bursa dibuka! Harga huruf hari ini tertera di papan pasar.',
    lastReceipt: null,
    lastError: null,
    over: false,
    won: false,
  };
  startDay(game);
  return game;
}

/** Bagikan rak hari ini dan nol-kan hitungan aksi harian. */
function startDay(game) {
  game.rack = dealRack(CONFIG.rackSize, game.random);
  game.word = [];
  game.salesToday = 0;
  game.buysToday = 0;
  game.sales = [];
  game.lastReceipt = null;
  game.lastError = null;
}

/** Huruf-huruf yang sedang dirangkai pemain, sebagai kata. */
export function currentWord(game) {
  return game.word.join('');
}

/** Nilai jual kata yang sedang dirangkai, atau null bila belum ada huruf. */
export function currentValue(game) {
  if (game.word.length === 0) return null;
  return priceWord(currentWord(game), game.prices);
}

/** Ambil satu huruf dari rak ke kata yang dirangkai. */
export function pickLetter(game, letter) {
  if (game.over) return false;
  const at = game.rack.indexOf(letter);
  if (at === -1) return false;
  game.rack.splice(at, 1);
  game.word.push(letter);
  game.lastError = null;
  return true;
}

/** Kembalikan huruf terakhir dari kata ke rak. */
export function unpickLetter(game) {
  if (game.over) return false;
  const letter = game.word.pop();
  if (letter === undefined) return false;
  game.rack.push(letter);
  game.lastError = null;
  return true;
}

/** Batalkan kata yang dirangkai: semua huruf kembali ke rak. */
export function clearWord(game) {
  if (game.over) return false;
  game.rack.push(...game.word);
  game.word = [];
  game.lastError = null;
  return true;
}

/**
 * Beli satu huruf dari papan pasar seharga harga hari ini. Huruf masuk rak.
 * Dibatasi 2 kali sehari supaya membeli tidak menggantikan merangkai kata.
 */
export function buyLetter(game, letter) {
  if (game.over) return false;
  if (game.buysToday >= CONFIG.maxBuysPerDay) {
    game.lastError = `Beli huruf sudah ${CONFIG.maxBuysPerDay}x hari ini.`;
    return false;
  }
  const price = priceOf(game.prices, letter);
  if (price <= 0 || game.capital < price) {
    game.lastError = 'Modal tidak cukup untuk membeli huruf itu.';
    return false;
  }
  game.capital -= price;
  game.buysToday += 1;
  game.rack.push(letter);
  game.lastError = null;
  return true;
}

/**
 * Jual kata yang sedang dirangkai. Kata harus ada di daftar kata dan
 * panjangnya cukup; penjualan dibatasi 3 kali sehari. Setelah terjual,
 * harga huruf yang dipakai naik (permintaan) dan struk penjualan dicatat.
 */
export function sellWord(game) {
  if (game.over) return null;
  const word = currentWord(game);
  if (word.length < CONFIG.minWordLength) {
    game.lastError = `Kata minimal ${CONFIG.minWordLength} huruf.`;
    return null;
  }
  if (game.salesToday >= CONFIG.maxSalesPerDay) {
    game.lastError = `Penjualan hari ini sudah ${CONFIG.maxSalesPerDay}x. Tutup hari untuk lanjut.`;
    return null;
  }
  if (!isWord(word)) {
    game.lastError = `"${word}" bukan kata Indonesia yang dikenal pasar.`;
    return null;
  }
  if (!canFormWord(word, [...game.rack, ...game.word])) {
    game.lastError = 'Huruf kata itu tidak semuanya dari rak.';
    return null;
  }
  const priced = priceWord(word, game.prices);
  game.capital += priced.total;
  game.salesToday += 1;
  game.sales.push({ word, total: priced.total });
  if (game.bestSale === null || priced.total > game.bestSale.total) {
    game.bestSale = { word, total: priced.total };
  }
  game.lastReceipt = priced;
  const moved = afterSale(game.prices, priced.letters.map((entry) => entry.letter), game.random);
  game.prevPrices = moved.before;
  game.prices = moved.after;
  game.word = [];
  refillRack(game, priced.letters.length);
  game.lastError = null;
  return priced;
}

/**
 * Tutup hari: catat laba hari ini, gerakkan pasar semalam dengan satu
 * berita, lalu bagikan rak hari berikutnya — atau akhiri permainan
 * setelah hari terakhir.
 */
export function closeDay(game) {
  if (game.over) return false;
  const dayProfit = game.sales.reduce((sum, sale) => sum + sale.total, 0);
  game.ledger.push({ day: game.day, sales: game.sales.length, profit: dayProfit, capital: game.capital });
  if (game.day >= CONFIG.days) {
    game.over = true;
    game.won = game.capital >= CONFIG.targetCapital;
    game.news = game.won
      ? 'Bursa ditutup — target tercapai!'
      : 'Bursa ditutup — target tidak tercapai.';
    return true;
  }
  const moved = overnight(game.prices, game.random);
  game.prevPrices = moved.before;
  game.prices = moved.after;
  game.news = moved.news;
  game.day += 1;
  startDay(game);
  return true;
}

/** Ringkasan akhir permainan untuk layar penutup. */
export function finalSummary(game) {
  const wordsSold = game.ledger.reduce((sum, entry) => sum + entry.sales, 0);
  return {
    capital: game.capital,
    target: CONFIG.targetCapital,
    won: game.won,
    days: CONFIG.days,
    wordsSold,
    bestWord: game.bestSale ? game.bestSale.word : '—',
    bestValue: game.bestSale ? game.bestSale.total : 0,
    ledger: game.ledger,
  };
}
