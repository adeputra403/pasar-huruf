// Pasar Huruf: semua masukan pemain — klik mouse dan keyboard.
// Satu-satunya tempat yang membaca klik dan tombol; logika tetap di game.js.
// `getGame` mengembalikan permainan yang sedang berjalan, supaya pendengar
// yang dipasang sekali tetap bekerja saat permainan baru dimulai.
import { buyLetter, clearWord, closeDay, pickLetter, sellWord, unpickLetter } from './game.js';

/**
 * Pasang semua pendengar masukan. `hooks` memberi tahu lapisan atas kapan
 * layar harus berganti (akhir hari / akhir permainan) dan kapan status
 * harus diumumkan ke pembaca layar.
 */
export function createInput(getGame, hooks) {
  const status = document.getElementById('status');
  const announce = (message) => { status.textContent = message; };

  function afterAction(message) {
    hooks.render();
    if (message) announce(message);
  }

  // Klik ubin rak: ambil huruf itu ke kata yang dirangkai.
  document.getElementById('rak').addEventListener('click', (event) => {
    const game = getGame();
    const tile = event.target.closest('[data-ambil]');
    if (tile === null || game.over) return;
    const index = Number.parseInt(tile.dataset.ambil, 10);
    const letter = game.rack[index];
    if (letter !== undefined && pickLetter(game, letter)) afterAction(`${letter} masuk ke kata.`);
  });

  // Klik kartu pasar: beli huruf itu seharga harga hari ini.
  document.getElementById('papan-pasar').addEventListener('click', (event) => {
    const game = getGame();
    const card = event.target.closest('[data-beli]');
    if (card === null || game.over) return;
    const letter = card.dataset.beli;
    if (buyLetter(game, letter)) afterAction(`Membeli huruf ${letter} seharga ${game.prices[letter]} koin.`);
    else afterAction(game.lastError);
  });

  document.getElementById('tombol-jual').addEventListener('click', () => {
    const game = getGame();
    const receipt = sellWord(game);
    if (receipt !== null) afterAction(`Terjual ${receipt.word} seharga ${receipt.total} koin.`);
    else afterAction(game.lastError);
  });

  document.getElementById('tombol-hapus').addEventListener('click', () => {
    const game = getGame();
    if (clearWord(game)) afterAction('Kata dibatalkan, huruf kembali ke rak.');
  });

  document.getElementById('tombol-tutup').addEventListener('click', () => {
    const game = getGame();
    if (closeDay(game)) hooks.dayClosed();
  });

  // Keyboard: ketik huruf, Enter jual, Backspace hapus satu huruf,
  // Escape batalkan kata, H tutup hari.
  document.addEventListener('keydown', (event) => {
    const game = getGame();
    if (game.over || document.getElementById('layar-main').style.display === 'none') return;
    if (event.key === 'Enter') {
      const receipt = sellWord(game);
      if (receipt !== null) afterAction(`Terjual ${receipt.word} seharga ${receipt.total} koin.`);
      else afterAction(game.lastError);
    } else if (event.key === 'Backspace') {
      if (unpickLetter(game)) afterAction('Satu huruf dikembalikan ke rak.');
      event.preventDefault();
    } else if (event.key === 'Escape') {
      if (clearWord(game)) afterAction('Kata dibatalkan, huruf kembali ke rak.');
    } else if (event.key === 'h' || event.key === 'H') {
      if (closeDay(game)) hooks.dayClosed();
    } else if (/^[a-zA-Z]$/.test(event.key)) {
      const letter = event.key.toUpperCase();
      if (pickLetter(game, letter)) afterAction(`${letter} masuk ke kata.`);
    }
  });

  return { announce };
}
