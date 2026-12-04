// Rak huruf: pengundian huruf tiap pagi, dengan satu janji — rak yang
// dibagikan selalu bisa merangkai minimal satu kata dari daftar kata.
// Modul ini murni logika (tanpa DOM) supaya bisa diuji dari Node.
import { CONFIG } from './config.js';
import { WORDS } from './words.js';
import { bestWordFrom } from './validate.js';

const LETTERS = Object.keys(CONFIG.dealWeights);
const WEIGHTS = LETTERS.map((letter) => CONFIG.dealWeights[letter]);
const TOTAL_WEIGHT = WEIGHTS.reduce((sum, weight) => sum + weight, 0);

/** Satu huruf acak, ditimbang frekuensi huruf bahasa Indonesia. */
export function drawLetter(random) {
  let roll = random() * TOTAL_WEIGHT;
  for (let index = 0; index < LETTERS.length; index += 1) {
    roll -= WEIGHTS[index];
    if (roll <= 0) return LETTERS[index];
  }
  return LETTERS[LETTERS.length - 1];
}

/** Satu rak acak berisi `size` huruf. */
function drawRack(size, random) {
  const rack = [];
  for (let index = 0; index < size; index += 1) rack.push(drawLetter(random));
  return rack;
}

/**
 * Bagikan satu rak: undi berulang sampai ada kata yang bisa dirangkai.
 * Bila setelah sekian kali tidak ada, paksa masukkan huruf-huruf dari satu
 * kata acak — rak yang tidak bisa dimainkan tidak pernah dibagikan.
 */
export function dealRack(size, random) {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    const rack = drawRack(size, random);
    if (bestWordFrom(rack, CONFIG.initialPrices) !== null) return rack;
  }
  const word = WORDS[Math.floor(random() * WORDS.length)];
  const rack = drawRack(size, random);
  const needed = word.toUpperCase().split('');
  for (let index = 0; index < needed.length && index < rack.length; index += 1) {
    rack[index] = needed[index];
  }
  return rack;
}

/**
 * Isi ulang rak setelah penjualan: tiap huruf yang terjual diganti satu
 * huruf baru dari gudang. Diusahakan rak tetap bisa merangkai kata selama
 * penjualan hari itu masih tersisa.
 */
export function refillRack(game, count) {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const extra = [];
    for (let index = 0; index < count; index += 1) extra.push(drawLetter(game.random));
    const candidate = [...game.rack, ...extra];
    if (game.salesToday >= CONFIG.maxSalesPerDay || rackCanPlay(candidate, game.prices)) {
      game.rack = candidate;
      return;
    }
    if (attempt === 19) game.rack = candidate;
  }
}

/** Apakah rak ini bisa merangkai setidaknya satu kata? */
export function rackCanPlay(rack, prices) {
  return bestWordFrom(rack, prices) !== null;
}
