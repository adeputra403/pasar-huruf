// Pasar Huruf: satu-satunya tempat aturan main ditulis sebagai angka.
// Ubah angka di sini untuk menyeimbangkan ekonomi; logika di market.js,
// rack.js, validate.js dan game.js hanya membaca dari sini.
export const CONFIG = {
  // Modal awal dan target akhir (koin). Target 650: setelah perbaikan P1
  // (huruf terjual naik min +1) dan P4 (rak kadang dibibit kata panjang),
  // autopilot serakah menang 169/300 (56%) dan ceroboh 13/300 (4,3%) —
  // setara desain awal (53% / 3,7%) pada target 500.
  startCapital: 100,
  targetCapital: 650,
  // Jumlah hari pasar dalam satu permainan.
  days: 5,
  // Huruf di rak setiap pagi, dan batas aksi per hari.
  rackSize: 8,
  maxSalesPerDay: 3,
  maxBuysPerDay: 2,
  // Panjang kata terpendek yang boleh dijual.
  minWordLength: 3,
  // Harga awal tiap huruf, menurut kelangkaannya dalam bahasa Indonesia.
  // Vokal murah dan melimpah; huruf langka mahal.
  initialPrices: {
    A: 4, I: 4, U: 4, E: 4, O: 4,
    N: 6, R: 6, T: 6, S: 6, K: 6, L: 6, M: 6, D: 6, G: 6, B: 6, P: 6, H: 6,
    C: 10, Y: 10, J: 10, W: 10, F: 10, V: 10,
    Q: 20, X: 20, Z: 20,
  },
  // Bobot pengundian huruf untuk rak: makin besar, makin sering muncul.
  // Urutannya mengikuti frekuensi huruf dalam bahasa Indonesia.
  dealWeights: {
    A: 14, E: 11, N: 10, I: 9, T: 8, R: 8, S: 7, U: 7, K: 6, M: 6, L: 5,
    O: 5, D: 5, G: 4, P: 4, B: 4, H: 3, Y: 3, C: 2, J: 2, W: 2, F: 1,
    V: 1, Z: 1, X: 1, Q: 1,
  },
  // Pengali harga jual menurut panjang kata: kata panjang lebih untung.
  lengthBonus: { 3: 1.0, 4: 1.1, 5: 1.25, 6: 1.4, 7: 1.6, 8: 1.6 },
  // Setelah sebuah kata terjual, harga huruf yang dipakai naik karena
  // permintaan (persen), huruf lain melayang sedikit (persen, acak ±).
  soldLetterRisePct: 8,
  idleDriftPct: 3,
  // Pergerakan harga semalam: tiap huruf melayang dalam rentang ini (persen).
  overnightDriftPct: 12,
  // Harga terendah sebuah huruf: tidak pernah di bawah ini.
  minPrice: 1,
  // Berita pasar: satu berita dipilih tiap malam, menaikkan atau
  // menurunkan satu kelompok huruf sebesar persen ini.
  newsEvents: [
    { text: 'VOKAL MEROKET! Harga A, I, U, E, O naik 25%.', letters: ['A', 'I', 'U', 'E', 'O'], pct: 25 },
    { text: 'HURUF LANGKA ANJLOK! Harga Q, X, Z turun 20%.', letters: ['Q', 'X', 'Z'], pct: -20 },
    { text: 'KONSONAN NAIK DAUN! Harga konsonan umum naik 10%.', letters: ['N', 'R', 'T', 'S', 'K', 'L', 'M', 'D', 'G', 'B', 'P', 'H'], pct: 10 },
    { text: 'BURSA LESU. Semua harga turun 5%.', letters: 'ALL', pct: -5 },
    { text: 'DEMAN HURUF C, J, Y, W NAIK! Harga naik 15%.', letters: ['C', 'J', 'Y', 'W', 'F', 'V'], pct: 15 },
    { text: 'PANEN HURUF! Semua harga turun 8%, saatnya borong.', letters: 'ALL', pct: -8 },
  ],
};
