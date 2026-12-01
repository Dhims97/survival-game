// Emberhollow — the player: movement, vitals, inventory and the axe swing.
// The player is Ash, a wanderer with a lantern, trying to see another dawn.
import { PLAYER, FOOD, SCORE } from './config.js';
import { clampToWorld, spawnFloater } from './world.js';

export function createPlayer(world) {
  return {
    x: WORLD_CENTER_X,
    y: WORLD_CENTER_Y,
    vx: 0, vy: 0,
    facing: 1,
    moving: false,
    sprinting: false,
    health: PLAYER.maxHealth,
    hunger: PLAYER.maxHunger,
    warmth: PLAYER.maxWarmth,
    inv: { wood: 0, stone: 0, fiber: 0, berry: 0, rawMeat: 0, cookedMeat: 0, pelt: 0 },
    torches: 0,
    swingT: 0,
    swingTarget: null,
    hurtT: 0,
    walkCycle: 0,
    score: 0,
    gathered: 0,
    crafted: 0,
    wolvesBeaten: 0,
    rabbitsCaught: 0,
    daysSurvived: 0,
  };
}

const WORLD_CENTER_X = 1280;
const WORLD_CENTER_Y = 800;

export function addItem(player, item, count, world) {
  player.inv[item] = (player.inv[item] ?? 0) + count;
  player.gathered += count;
  player.score += SCORE.perGather * count;
  if (world) spawnFloater(world, player.x, player.y - 30, `+${count} ${labelOf(item)}`, '#ffd98a');
}

export function labelOf(item) {
  return {
    wood: 'Wood', stone: 'Stone', fiber: 'Fiber', berry: 'Berry',
    rawMeat: 'Raw Meat', cookedMeat: 'Cooked Meat', pelt: 'Shade Pelt',
  }[item] ?? item;
}

export function hasCost(player, cost) {
  return Object.entries(cost).every(([item, n]) => (player.inv[item] ?? 0) >= n);
}

export function payCost(player, cost) {
  for (const [item, n] of Object.entries(cost)) player.inv[item] -= n;
}

export function eatBerry(player, world) {
  if (player.inv.berry <= 0) return false;
  player.inv.berry -= 1;
  player.hunger = Math.min(PLAYER.maxHunger, player.hunger + FOOD.berryHunger);
  if (world) spawnFloater(world, player.x, player.y - 30, `+${FOOD.berryHunger} Hunger`, '#ff9ab0');
  return true;
}

export function eatCookedMeat(player, world) {
  if (player.inv.cookedMeat <= 0) return false;
  player.inv.cookedMeat -= 1;
  player.hunger = Math.min(PLAYER.maxHunger, player.hunger + FOOD.cookedMeatHunger);
  player.health = Math.min(PLAYER.maxHealth, player.health + FOOD.cookedMeatHeal);
  if (world) spawnFloater(world, player.x, player.y - 30, `+${FOOD.cookedMeatHunger} Hunger  +${FOOD.cookedMeatHeal} Health`, '#ffd23c');
  return true;
}

/** Move the player with the input axes; returns true while moving. */
export function stepPlayer(player, input, dt, world) {
  const ax = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const ay = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const len = Math.hypot(ax, ay) || 1;
  const sprint = input.sprint && player.hunger > 5;
  const speed = PLAYER.speed * (sprint ? PLAYER.sprintMultiplier : 1);
  player.moving = ax !== 0 || ay !== 0;
  player.sprinting = sprint && player.moving;
  player.x += (ax / len) * speed * dt * (player.moving ? 1 : 0);
  player.y += (ay / len) * speed * dt * (player.moving ? 1 : 0);
  const clamped = clampToWorld(player.x, player.y, PLAYER.radius + 6);
  player.x = clamped.x;
  player.y = clamped.y;
  if (ax !== 0) player.facing = ax > 0 ? 1 : -1;
  if (player.moving) player.walkCycle += dt * (sprint ? 13 : 9);
  if (player.swingT > 0) player.swingT -= dt;
  if (player.hurtT > 0) player.hurtT -= dt;
  return player.moving;
}

/** Drain hunger and warmth, and hurt the player when a vital hits zero. */
export function stepVitals(player, world, dt) {
  const night = world && world.dayT >= 0.61;
  const nearFire = world && world.campfires.some(
    (f) => Math.hypot(f.x - player.x, f.y - player.y) < 190);
  player.hunger -= (player.sprinting ? PLAYER.hungerSprintDrain : PLAYER.hungerDrain) * dt;
  if (night) {
    if (nearFire || player.torches > 0) {
      player.warmth = Math.min(PLAYER.maxWarmth,
        player.warmth + (nearFire ? PLAYER.warmthFireGain : PLAYER.warmthFireGain * 0.35) * dt);
    } else {
      player.warmth -= PLAYER.warmthNightDrain * dt;
    }
  } else {
    player.warmth = Math.min(PLAYER.maxWarmth, player.warmth + PLAYER.warmthDayGain * dt);
  }
  if (player.hunger <= 0) {
    player.hunger = 0;
    player.health -= PLAYER.starveDamage * dt;
  }
  if (player.warmth <= 0) {
    player.warmth = 0;
    player.health -= PLAYER.freezeDamage * dt;
  }
  player.health = Math.max(0, player.health);
}

/** The axe swing: returns the point the axe head reaches this frame. */
export function swingPoint(player) {
  const reach = 52;
  const angle = player.swingT > 0
    ? -0.9 + (1 - player.swingT / PLAYER.swingSeconds) * 1.8
    : 0;
  const base = player.facing > 0 ? 0 : Math.PI;
  return {
    x: player.x + Math.cos(base + angle * player.facing) * reach,
    y: player.y + Math.sin(base + angle * player.facing) * reach - 8,
    angle: base + angle * player.facing,
  };
}

export function startSwing(player) {
  if (player.swingT <= 0) player.swingT = PLAYER.swingSeconds;
}
