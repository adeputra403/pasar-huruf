// Pasar: harga tiap huruf dan cara harga itu bergerak.
// Modul ini murni logika (tanpa DOM) supaya bisa diuji dari Node.
import { CONFIG } from './config.js';

/** Harga awal: salinan dari config, supaya harga tidak bocor ke mana-mana. */
export function initialPrices() {
  return { ...CONFIG.initialPrices };
}

/** Naikkan atau turunkan `price` sebesar `pct` persen, dibulatkan, minimal minPrice. */
export function movePrice(price, pct) {
  const moved = Math.round(price * (1 + pct / 100));
  return Math.max(CONFIG.minPrice, moved);
}

/** Perubahan harga dalam persen, untuk panah naik/turun di papan pasar. */
export function changePct(before, after) {
  if (before <= 0) return 0;
  return Math.round(((after - before) / before) * 100);
}

/**
 * Setelah sebuah kata terjual: huruf yang dipakai naik karena permintaan,
 * huruf lain melayang sedikit secara acak. Mengembalikan peta harga baru
 * dan peta harga sebelum perubahan (untuk panah perubahannya).
 */
export function afterSale(prices, usedLetters, random) {
  const before = { ...prices };
  const after = { ...prices };
  for (const letter of Object.keys(after)) {
    if (usedLetters.includes(letter)) {
      // Kenaikan minimal +1 koin supaya selalu terlihat (P1): +8% dari
      // harga 4 dibulatkan jadi 4 (tidak naik), padahal struk dan aturan
      // menjanjikan "huruf yang terjual naik harganya".
      after[letter] = Math.max(movePrice(after[letter], CONFIG.soldLetterRisePct), after[letter] + 1);
    } else {
      const drift = (random() * 2 - 1) * CONFIG.idleDriftPct;
      after[letter] = movePrice(after[letter], drift);
    }
  }
  return { before, after };
}

/**
 * Pergerakan semalam: tiap huruf melayang acak, lalu satu berita pasar
 * menggerakkan satu kelompok huruf. Mengembalikan harga baru, harga
 * sebelum perubahan, dan teks berita malam itu.
 */
export function overnight(prices, random) {
  const before = { ...prices };
  const after = { ...prices };
  for (const letter of Object.keys(after)) {
    const drift = (random() * 2 - 1) * CONFIG.overnightDriftPct;
    after[letter] = movePrice(after[letter], drift);
  }
  const news = CONFIG.newsEvents[Math.floor(random() * CONFIG.newsEvents.length)];
  const targets = news.letters === 'ALL' ? Object.keys(after) : news.letters;
  for (const letter of targets) {
    after[letter] = movePrice(after[letter], news.pct);
  }
  return { before, after, news: news.text };
}

/** Harga sebuah huruf hari ini, atau 0 bila huruf tidak dikenal. */
export function priceOf(prices, letter) {
  return prices[letter] ?? 0;
}
