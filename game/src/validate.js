// Validasi kata dan penghitungan harga jual sebuah kata.
// Modul ini murni logika (tanpa DOM) supaya bisa diuji dari Node.
import { CONFIG } from './config.js';
import { WORDS } from './words.js';

/** Daftar kata sebagai Set untuk pengecekan cepat. */
const WORD_SET = new Set(WORDS);

/** Huruf-huruf sebuah kata, sebagai larik huruf kapital. */
export function lettersOf(word) {
  return word.toUpperCase().split('');
}

/** Apakah `word` ada di daftar kata Indonesia game ini? */
export function isWord(word) {
  return word.length >= CONFIG.minWordLength && WORD_SET.has(word.toLowerCase());
}

/**
 * Apakah `word` bisa dirangkai dari `rack` (larik huruf)? Tiap huruf di rak
 * hanya boleh dipakai sekali.
 */
export function canFormWord(word, rack) {
  const left = [...rack];
  for (const letter of lettersOf(word)) {
    const at = left.indexOf(letter);
    if (at === -1) return false;
    left.splice(at, 1);
  }
  return true;
}

/** Pengali harga jual menurut panjang kata. */
export function lengthMultiplier(word) {
  const len = Math.min(word.length, 8);
  return CONFIG.lengthBonus[len] ?? 1.0;
}

/**
 * Rincian harga jual sebuah kata: harga tiap huruf hari ini, jumlahnya,
 * pengali panjang kata, dan total yang dibayar. Huruf yang tidak punya
 * harga (tidak mungkin terjadi) dihitung 0.
 */
export function priceWord(word, prices) {
  const letters = lettersOf(word).map((letter) => ({
    letter,
    price: prices[letter] ?? 0,
  }));
  const sum = letters.reduce((total, entry) => total + entry.price, 0);
  const multiplier = lengthMultiplier(word);
  const total = Math.max(1, Math.round(sum * multiplier));
  return { word: word.toUpperCase(), letters, sum, multiplier, total };
}

/**
 * Kata terbaik (nilai jual tertinggi) yang bisa dirangkai dari `rack`,
 * atau null bila tidak ada. Dipakai penjamin rak dan autopilot screenshot.
 */
export function bestWordFrom(rack, prices) {
  let best = null;
  for (const word of WORDS) {
    if (word.length > rack.length) continue;
    if (!canFormWord(word, rack)) continue;
    const priced = priceWord(word, prices);
    if (best === null || priced.total > best.total) best = priced;
  }
  return best;
}
