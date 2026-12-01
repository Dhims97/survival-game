// Emberhollow — the game loop: title, play, pause and game over, plus the
// ?shot= staging hook the screenshots use. One fixed step (1/60 s) per update
// so the game plays the same on any display.
import { FIELD, STEP, DAY_LENGTH, BEST_KEY, GAME_NAME } from './config.js';
import { createWorld, stepWeather, stepWorldAmbient, phaseOf } from './world.js';
import { createPlayer, stepPlayer, stepVitals, startSwing, eatBerry, eatCookedMeat } from './player.js';
import { findSwingTarget, applySwing, nearestGatherable } from './gather.js';
import { craft, stepBuilds } from './craft.js';
import { stepCreatures } from './creatures.js';
import { stepDayNight } from './daynight.js';
import { createAudio } from './audio.js';
import { createInput, consumePressed } from './input.js';
import { createCamera, updateCamera, render } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get('seed') ?? '1', 10);
const seed = Number.isFinite(seedParam) ? seedParam : 1;
const shotName = params.get('shot');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;
  canvas.style.width = `${Math.floor(FIELD.width * scale)}px`;
  canvas.style.height = `${Math.floor(FIELD.height * scale)}px`;
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

const game = {
  ctx,
  world: createWorld(seed),
  player: null,
  camera: createCamera(),
  input: createInput(canvas),
  audio: createAudio(),
  screen: 'title',
  best: Number.parseInt(localStorage.getItem(BEST_KEY) ?? '0', 10) || 0,
  time: 0,
  nightAnnounced: false,
};
game.player = createPlayer(game.world);
game.camera.x = game.player.x;
game.camera.y = game.player.y;

function announce(text) {
  statusEl.textContent = text;
}

function startGame() {
  game.world = createWorld(seed);
  game.player = createPlayer(game.world);
  game.camera.x = game.player.x;
  game.camera.y = game.player.y;
  game.screen = 'play';
  game.audio.ensure();
  announce('Emberhollow — day 1. Gather wood, stone and fiber before dusk.');
}

function endGame() {
  game.screen = 'over';
  if (game.player.score > game.best) {
    game.best = game.player.score;
    localStorage.setItem(BEST_KEY, String(game.best));
  }
  announce(`Game over. Score ${game.player.score}. Best ${game.best}.`);
}

/** One fixed simulation step while playing. */
function stepPlay(dt) {
  const { world, player, input } = game;
  world.time += dt;
  stepDayNight(game, dt);
  stepWeather(world, dt);
  stepWorldAmbient(world, dt);
  stepPlayer(player, input, dt, world);
  stepVitals(player, world, dt);
  stepBuilds(game, dt);
  stepCreatures(game, dt);
  game.audio.setWind(world.weather.kind === 'rain' ? 0.8 : 0.25);
  // Mouse aim: the player faces the cursor.
  const camX = game.camera.x - FIELD.width / 2;
  const camY = game.camera.y - FIELD.height / 2;
  input.mouseWorldX = camX + (input.mouseX / canvas.clientWidth) * FIELD.width;
  input.mouseWorldY = camY + (input.mouseY / canvas.clientHeight) * FIELD.height;
  if (input.mouseWorldX < player.x - 8) player.facing = -1;
  if (input.mouseWorldX > player.x + 8) player.facing = 1;
  // Swing on click or Space, once per press.
  if (input.mouseDown && player.swingT <= 0) {
    startSwing(player);
    const hit = findSwingTarget(game, player.x, player.y);
    if (hit) applySwing(game, hit);
    else game.audio.noise(0.05, 0.12, 2400);
    input.mouseDown = false;
  }
  updateCamera(game.camera, player, dt);
  if (player.health <= 0) endGame();
}

function handleKeys(codes) {
  for (const code of codes) {
    if (code === 'KeyM') {
      game.audio.muted = !game.audio.muted;
      continue;
    }
    if (game.screen === 'title') {
      if (code === 'Enter' || code === 'Space') startGame();
      continue;
    }
    if (game.screen === 'over') {
      if (code === 'KeyR') startGame();
      continue;
    }
    if (code === 'KeyP') {
      game.screen = game.screen === 'paused' ? 'play' : 'paused';
      continue;
    }
    if (game.screen === 'paused') {
      if (code === 'KeyR') startGame();
      continue;
    }
    if (code === 'Space') {
      game.input.mouseDown = true;
    } else if (code === 'KeyE') {
      const hint = nearestGatherable(game);
      if (hint) {
        if (hint.kind === 'cook') {
          game.player.cookT = 3;
        } else {
          startSwing(game.player);
          applySwing(game, { kind: hint.kind, target: hint.target });
        }
      } else {
        startSwing(game.player);
      }
    } else if (code === 'KeyQ') {
      if (!eatBerry(game.player, game.world)) game.world.message = 'No berries — pick some from a bush.';
    } else if (code === 'KeyF') {
      if (!eatCookedMeat(game.player, game.world)) game.world.message = 'No cooked meat — cook raw meat at a campfire.';
    } else if (code === 'Digit1') craft(game, 'torch');
    else if (code === 'Digit2') craft(game, 'campfire');
    else if (code === 'Digit3') craft(game, 'wall');
    else if (code === 'Digit4') craft(game, 'snare');
  }
}

game.input.onClick = (x, y) => {
  game.audio.ensure();
  if (game.screen === 'title') {
    startGame();
    return;
  }
  if (game.screen === 'over') {
    startGame();
    return;
  }
  if (game.screen === 'paused') return;
  game.input.mouseDown = true;
};

let last = performance.now();
let accumulator = 0;
function frame(now) {
  const elapsed = Math.min(0.25, (now - last) / 1000);
  last = now;
  accumulator += elapsed;
  while (accumulator >= STEP) {
    accumulator -= STEP;
    // Keys are handled on every screen: title/over/paused need R and P just
    // as much as play needs E and 1-4.
    handleKeys(consumePressed(game.input));
    if (game.screen === 'play' && !game.frozen) {
      stepPlay(STEP);
    } else if (!game.frozen) {
      // The world still breathes behind the title and game-over screens.
      game.world.time += STEP;
      stepWeather(game.world, STEP);
      stepWorldAmbient(game.world, STEP);
    }
  }
  render(game);
  requestAnimationFrame(frame);
}

// Staged screenshot scenes (?shot=cover|day|night|result) reuse the real game:
// the same world, the same renderer, a fixed seed — a frame a player could see.
if (shotName) {
  const staged = stageShot(shotName, game.world, game.player, game);
  if (staged) {
    game.screen = staged.screen;
    game.frozen = staged.frozen === true;
    if (staged.player) game.player = staged.player;
    if (staged.world) game.world = staged.world;
    game.camera.x = game.player.x;
    game.camera.y = game.player.y;
    updateCamera(game.camera, game.player, 1);
  }
}

// Probe handle for local verification: state, vitals and a scripted-action hook.
window.__emberhollow = {
  game,
  state() {
    const { world, player, screen } = game;
    return {
      screen,
      day: world.day,
      phase: phaseOf(world),
      dayT: world.dayT,
      health: player.health,
      hunger: player.hunger,
      warmth: player.warmth,
      score: player.score,
      inv: { ...player.inv },
      wolves: world.wolves.length,
      campfires: world.campfires.length,
      walls: world.walls.length,
      trees: world.trees.length,
      playerX: player.x,
      playerY: player.y,
    };
  },
};

document.title = `${GAME_NAME} — a survival game`;
requestAnimationFrame(frame);
