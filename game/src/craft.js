// Emberhollow — crafting and building: torches, campfires, palisade walls and
// snares. Crafting is the answer to danger: light and walls against the night,
// snares and fire against hunger. Each build is placed in the world and stays.
import { RECIPES, BUILD, SCORE } from './config.js';
import { hasCost, payCost } from './player.js';
import { spawnParticles, spawnFloater, setMessage } from './world.js';

export const CRAFT_ORDER = ['torch', 'campfire', 'wall', 'snare'];

/** Can the player afford this recipe right now? */
export function canCraft(player, key) {
  return hasCost(player, RECIPES[key].cost);
}

function costText(cost) {
  return Object.entries(cost)
    .map(([item, n]) => `${n} ${item}`)
    .join(' + ');
}

/**
 * Craft `key`. Torches go straight into the player's hands; campfires, walls
 * and snares are placed in front of the player (or at the mouse, when given).
 * Returns true when something was actually built.
 */
export function craft(game, key, at) {
  const { world, player } = game;
  const recipe = RECIPES[key];
  if (!recipe || !canCraft(player, key)) {
    if (recipe) setMessage(world, `Need ${costText(recipe.cost)} to make a ${recipe.label}.`);
    return false;
  }
  payCost(player, recipe.cost);
  player.crafted += 1;
  player.score += SCORE.perCraft;
  game.audio.craft();
  if (key === 'torch') {
    player.torches += 1;
    spawnFloater(world, player.x, player.y - 34, 'Torch lit — the dark steps back', '#ffd23c');
    spawnParticles(world, player.x, player.y - 20, 14, '#ff9a3c', 120, 0.9, 4);
    return true;
  }
  const px = at ? at.x : player.x + player.facing * 64;
  const py = at ? at.y : player.y + 30;
  if (key === 'campfire') {
    world.campfires.push({ x: px, y: py, lit: true, flicker: world.rng() * 10 });
    spawnParticles(world, px, py - 10, 24, '#ff9a3c', 150, 1.1, 5);
    spawnFloater(world, px, py - 44, 'Campfire built — shades keep away', '#ffd23c');
    return true;
  }
  if (key === 'wall') {
    world.walls.push({ x: px, y: py, health: BUILD.wallHealth, maxHealth: BUILD.wallHealth });
    spawnParticles(world, px, py - 16, 12, '#b07a3e', 120, 0.8, 4);
    spawnFloater(world, px, py - 40, 'Palisade raised', '#d9a05b');
    return true;
  }
  if (key === 'snare') {
    world.snares.push({ x: px, y: py, timer: BUILD.snareCatchSeconds, caught: false });
    spawnParticles(world, px, py - 6, 8, '#c9b458', 90, 0.8, 3);
    spawnFloater(world, px, py - 30, 'Snare set — a rabbit will come', '#c9b458');
    return true;
  }
  return false;
}

/** Snares tick down and catch a rabbit; cooked meat finishes at a campfire. */
export function stepBuilds(game, dt) {
  const { world, player } = game;
  for (const snare of world.snares) {
    if (snare.caught) continue;
    snare.timer -= dt;
    if (snare.timer <= 0) {
      snare.caught = true;
      player.inv.rawMeat += 1;
      player.rabbitsCaught += 1;
      player.score += SCORE.perRabbit;
      spawnFloater(world, snare.x, snare.y - 30, 'Snare caught a rabbit! +1 Raw Meat', '#ffd98a');
      spawnParticles(world, snare.x, snare.y - 8, 10, '#cbb9a0', 120, 0.8, 4);
      game.audio.pickup();
    }
  }
  // A snare that caught something stays on the ground until the player walks over it.
  for (let i = world.snares.length - 1; i >= 0; i -= 1) {
    const snare = world.snares[i];
    if (snare.caught && Math.hypot(snare.x - player.x, snare.y - player.y) < 40) {
      world.snares.splice(i, 1);
    }
  }
  // Cooking: stand by a campfire with raw meat and it slowly becomes a meal.
  if (player.inv.rawMeat > 0 && player.cookT === undefined) player.cookT = 0;
  const nearFire = world.campfires.find((f) => Math.hypot(f.x - player.x, f.y - player.y) < 130);
  if (nearFire && player.inv.rawMeat > 0) {
    player.cookT = (player.cookT ?? 0) + dt;
    if (player.cookT >= BUILD.cookSeconds) {
      player.cookT = 0;
      player.inv.rawMeat -= 1;
      player.inv.cookedMeat += 1;
      spawnFloater(world, player.x, player.y - 34, 'Cooked Meat ready — warm and filling', '#ffd23c');
      game.audio.craft();
    }
  } else {
    player.cookT = 0;
  }
}
