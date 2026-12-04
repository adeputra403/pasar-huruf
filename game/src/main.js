// Boot dan satu-satunya putaran: layar judul, permainan, akhir hari,
// dan akhir permainan. ?seed=N menetapkan acak; ?shot=start|play|sell|end
// (dengan &seed=N) menyiapkan adegan itu, menggambarnya dua kali, lalu
// menyetel window.__shotReady untuk screenshot.
import { createGame } from './game.js';
import { createInput } from './input.js';
import { renderDayEnd, renderOver, renderPlay, renderTitle, showScreen } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

/** Gambar satu layar dari state permainan. */
function draw(game, screen) {
  if (screen === 'main') renderPlay(game);
  else if (screen === 'akhir-hari') renderDayEnd(game);
  else if (screen === 'akhir') renderOver(game);
  else renderTitle();
  showScreen(screen);
}

function runShot(name) {
  const { game, screen } = stageShot(name, seed);
  let painted = 0;
  function paint() {
    draw(game, screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const holder = { game: createGame(Math.random) };

  const hooks = {
    render() {
      draw(holder.game, 'main');
    },
    dayClosed() {
      const game = holder.game;
      if (game.over) {
        draw(game, 'akhir');
        input.announce(game.won ? 'Menang! Target tercapai.' : 'Permainan selesai. Target tidak tercapai.');
      } else {
        draw(game, 'akhir-hari');
        input.announce(`Hari ${game.day - 1} selesai.`);
      }
    },
  };
  const input = createInput(() => holder.game, hooks);

  function startGame() {
    holder.game = createGame(Math.random);
    draw(holder.game, 'main');
    input.announce('Pasar Huruf. Rangkai kata dari rak, lalu jual.');
  }

  renderTitle();
  showScreen('judul');
  document.getElementById('tombol-mulai').addEventListener('click', startGame);
  document.getElementById('tombol-lanjut').addEventListener('click', () => {
    draw(holder.game, 'main');
    input.announce(`Hari ${holder.game.day}.`);
  });
  document.getElementById('tombol-ulang').addEventListener('click', () => {
    startGame();
  });

  // Pembaca layar (dan siapa pun yang membaca teks halaman) mendengar
  // layar judul dan cara bermainnya.
  input.announce('Pasar Huruf. Bursa kata Indonesia. Tekan tombol mulai untuk berdagang.');
}

if (shot) runShot(shot);
else runGame();
