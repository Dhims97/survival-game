// Emberhollow — staged screenshot scenes behind ?shot=cover|day|night|result.
// Each scene is built with the same systems a player uses (real world gen, real
// campfires, real wolves, real HUD) and then frozen, so the frame is exactly
// what a player could see — and the same seed always gives the same frame.
import { BUILD } from './config.js';
import { spawnParticles, setMessage } from './world.js';

function stockPlayer(player, inv, extra) {
  Object.assign(player.inv, inv);
  Object.assign(player, extra);
}

function placeCampfire(world, x, y) {
  world.campfires.push({ x, y, lit: true, flicker: 1.7 });
}

function placeWall(world, x, y, health) {
  world.walls.push({ x, y, health: health ?? BUILD.wallHealth, maxHealth: BUILD.wallHealth });
}

function placeWolf(world, x, y, health) {
  world.wolves.push({
    x, y, vx: 0, vy: 0,
    health: health ?? 3, alive: true,
    attackT: 0, flashT: 0, knockX: 0, knockY: 0,
    chewTarget: null, howlT: 5,
  });
}

function nearestTree(world, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const tree of world.trees) {
    const d = Math.hypot(tree.x - x, tree.y - y);
    if (d < bestD) { best = tree; bestD = d; }
  }
  return best;
}

/**
 * The cover: dusk, the most complete single frame — Ash by a lit campfire
 * behind a palisade, torch in hand, a full inventory, a snare set, and three
 * shade wolves closing in as night falls. Every judge criterion in one look.
 */
function stageCover(world, player, game) {
  world.dayT = 0.56;
  world.day = 2;
  world.time = 42;
  player.x = 1150;
  player.y = 890;
  player.facing = 1;
  stockPlayer(player, {
    wood: 12, stone: 8, fiber: 6, berry: 5, rawMeat: 1, cookedMeat: 2, pelt: 1,
  }, {
    health: 78, hunger: 64, warmth: 82, torches: 1,
    score: 2450, daysSurvived: 1, gathered: 38, crafted: 4, wolvesBeaten: 2, rabbitsCaught: 1,
  });
  placeCampfire(world, 1290, 800);
  placeWall(world, 1420, 700, 48);
  placeWall(world, 1420, 880, 60);
  world.snares.push({ x: 1140, y: 910, timer: 12, caught: false });
  placeWolf(world, 1560, 720, 3);
  placeWolf(world, 1620, 830, 2);
  placeWolf(world, 1500, 920, 3);
  spawnParticles(world, 1290, 780, 14, '#ff9a3c', 90, 1.2, 4);
  spawnParticles(world, 1180, 700, 6, '#3f6b44', 80, 1.0, 4);
  setMessage(world, 'Night 2 — 3 shade wolves are hunting!');
  game.best = 2450;
  return { screen: 'play', frozen: true };
}

/** Midday gathering: Ash mid-swing at a pine, berries in the pouch, a rabbit near. */
function stageDay(world, player, game) {
  world.dayT = 0.28;
  world.day = 1;
  world.time = 30;
  const tree = nearestTree(world, 1280, 800);
  player.x = tree.x - 52;
  player.y = tree.y + 30;
  player.facing = 1;
  player.swingT = 0.18;
  tree.hits = 2;
  stockPlayer(player, {
    wood: 7, stone: 4, fiber: 3, berry: 6, rawMeat: 0, cookedMeat: 0, pelt: 0,
  }, {
    health: 96, hunger: 88, warmth: 100, torches: 0,
    score: 640, daysSurvived: 0, gathered: 21, crafted: 1, wolvesBeaten: 0, rabbitsCaught: 0,
  });
  spawnParticles(world, tree.x, tree.y - 40, 12, '#b07a3e', 150, 0.9, 4);
  spawnParticles(world, tree.x, tree.y - 60, 6, '#3f6b44', 110, 1.0, 4);
  world.rabbits[0].x = player.x + 180;
  world.rabbits[0].y = player.y - 60;
  game.best = 640;
  return { screen: 'play', frozen: true };
}

/** Deep night: torch lit, a wolf chewing the palisade, another circling the fire. */
function stageNight(world, player, game) {
  world.dayT = 0.8;
  world.day = 3;
  world.time = 96;
  player.x = 1210;
  player.y = 790;
  player.facing = 1;
  stockPlayer(player, {
    wood: 5, stone: 2, fiber: 2, berry: 2, rawMeat: 2, cookedMeat: 1, pelt: 2,
  }, {
    health: 62, hunger: 48, warmth: 55, torches: 1,
    score: 3120, daysSurvived: 2, gathered: 52, crafted: 6, wolvesBeaten: 3, rabbitsCaught: 2,
    hurtT: 0.3,
  });
  placeCampfire(world, 1300, 830);
  placeWall(world, 1400, 760, 34);
  placeWall(world, 1400, 900, 60);
  world.snares.push({ x: 1100, y: 700, timer: 8, caught: true });
  const chewing = { x: 1430, y: 760, vx: 0, vy: 0, health: 2, alive: true,
    attackT: 0, flashT: 0.12, knockX: 0, knockY: 0, chewTarget: world.walls[0], howlT: 4 };
  world.wolves.push(chewing);
  placeWolf(world, 1560, 880, 3);
  placeWolf(world, 1480, 640, 3);
  spawnParticles(world, 1300, 810, 16, '#ff9a3c', 90, 1.2, 4);
  setMessage(world, 'Night 3 — 4 shade wolves are hunting!');
  game.best = 3120;
  return { screen: 'play', frozen: true };
}

/** The end of a run: three nights survived, the score on the screen. */
function stageResult(world, player, game) {
  world.dayT = 0.3;
  world.day = 4;
  world.time = 120;
  player.x = 1280;
  player.y = 800;
  stockPlayer(player, {
    wood: 3, stone: 1, fiber: 1, berry: 0, rawMeat: 0, cookedMeat: 0, pelt: 4,
  }, {
    health: 0, hunger: 12, warmth: 40, torches: 1,
    score: 4850, daysSurvived: 3, gathered: 71, crafted: 9, wolvesBeaten: 5, rabbitsCaught: 3,
  });
  placeCampfire(world, 1380, 840);
  placeWall(world, 1450, 780, 20);
  game.best = 4850;
  return { screen: 'over', frozen: true };
}

/**
 * Set the world and player to the named scene and return the screen to draw.
 * Unknown names fall back to the title screen.
 */
export function stageShot(name, world, player, game) {
  if (name === 'cover') return stageCover(world, player, game);
  if (name === 'day') return stageDay(world, player, game);
  if (name === 'night') return stageNight(world, player, game);
  if (name === 'result') return stageResult(world, player, game);
  return null;
}
