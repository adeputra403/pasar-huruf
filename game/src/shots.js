// Adegan screenshot di balik ?shot=start|play|sell|end.
// Tiap adegan memainkan aturan sungguhan dari keadaan baru dengan
// benih tetap, jadi bingkainya adalah permainan nyata dan benih yang sama
// selalu memberi bingkai yang sama — bukan gambar yang dibuat-buat.
import { CONFIG } from './config.js';
import { buyLetter, closeDay, createGame, pickLetter, sellWord } from './game.js';
import { bestWordFrom } from './validate.js';

/** Benih acak deterministik (mulberry32) dari satu angka. */
export function seededRandom(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Rangkai kata terbaik dari rak ke kata yang sedang dibangun (belum dijual). */
function formBestWord(game) {
  const best = bestWordFrom(game.rack, game.prices);
  if (best === null) return false;
  for (const letter of best.word) pickLetter(game, letter);
  return true;
}

/** Jual kata terbaik dari rak, sekali. */
function sellBestWord(game) {
  if (!formBestWord(game)) return false;
  return sellWord(game) !== null;
}

/** Autopilot serakah satu hari: jual sampai 3 kata terbaik, lalu tutup hari. */
function playGreedyDay(game) {
  for (let sale = 0; sale < CONFIG.maxSalesPerDay; sale += 1) {
    let best = bestWordFrom(game.rack, game.prices);
    if (best === null && game.buysToday < CONFIG.maxBuysPerDay) {
      let bestBuy = null;
      for (const letter of Object.keys(game.prices)) {
        if (game.capital < game.prices[letter]) continue;
        const cand = bestWordFrom([...game.rack, letter], game.prices);
        if (cand !== null && (bestBuy === null || cand.total - game.prices[letter] > bestBuy.net)) {
          bestBuy = { letter, net: cand.total - game.prices[letter] };
        }
      }
      if (bestBuy !== null && bestBuy.net > 15) {
        buyLetter(game, bestBuy.letter);
        best = bestWordFrom(game.rack, game.prices);
      }
    }
    if (best === null) break;
    sellBestWord(game);
  }
  closeDay(game);
}

/**
 * Siapkan adegan bernama dan kembalikan layar yang harus digambar.
 * start: layar judul. play: hari 1, satu kata terjual dan satu kata sedang
 * dirangkai. sell: hari 2, struk penjualan baru terlihat dan harga bergerak.
 * end: permainan 5 hari penuh yang dimainkan autopilot sampai selesai.
 */
export function stageShot(name, seed) {
  const random = seededRandom(seed);
  if (name === 'play') {
    const game = createGame(random);
    sellBestWord(game);
    formBestWord(game);
    return { game, screen: 'main' };
  }
  if (name === 'sell') {
    const game = createGame(random);
    sellBestWord(game);
    closeDay(game);
    sellBestWord(game);
    return { game, screen: 'main' };
  }
  if (name === 'end') {
    const game = createGame(random);
    while (!game.over) playGreedyDay(game);
    return { game, screen: 'akhir' };
  }
  const game = createGame(random);
  return { game, screen: 'judul' };
}
