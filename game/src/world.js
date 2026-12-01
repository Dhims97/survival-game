// Emberhollow — the world: terrain, gather nodes, weather and particles.
// World generation is seeded, so the same seed always grows the same hollow.
import { WORLD, GATHER, PALETTE } from './config.js';
import { makeRng, floatBetween, intBetween, pick } from './random.js';

export function createWorld(seed) {
  const rng = makeRng(seed);
  const world = {
    seed,
    rng,
    time: 0,
    day: 1,
    /** 0..1 through the day: 0 dawn, 0.11 day, 0.5 dusk, 0.61 night. */
    dayT: 0.02,
    trees: [],
    rocks: [],
    bushes: [],
    tufts: [],
    flowers: [],
    grassBlades: [],
    pond: { x: 1980, y: 420, rx: 210, ry: 130 },
    campfires: [],
    walls: [],
    snares: [],
    torches: [],
    wolves: [],
    rabbits: [],
    particles: [],
    floaters: [],
    weather: { kind: 'clear', rain: [], intensity: 0, nextChange: 40 },
    clouds: [],
    message: null,
    messageT: 0,
    shake: 0,
  };
  scatterNodes(world, rng);
  scatterDecor(world, rng);
  spawnRabbits(world, 6);
  return world;
}

function farFromPond(world, x, y, pad) {
  const dx = (x - world.pond.x) / (world.pond.rx + pad);
  const dy = (y - world.pond.y) / (world.pond.ry + pad);
  return dx * dx + dy * dy > 1;
}

function scatterNodes(world, rng) {
  const margin = 90;
  for (let i = 0; i < 46; i += 1) {
    const x = floatBetween(rng, margin, WORLD.width - margin);
    const y = floatBetween(rng, margin, WORLD.height - margin);
    if (!farFromPond(world, x, y, 60)) continue;
    world.trees.push({
      kind: pick(rng, ['pine', 'pine', 'oak']),
      x, y,
      size: floatBetween(rng, 0.85, 1.3),
      hits: GATHER.treeHits,
      sway: rng() * Math.PI * 2,
    });
  }
  for (let i = 0; i < 26; i += 1) {
    const x = floatBetween(rng, margin, WORLD.width - margin);
    const y = floatBetween(rng, margin, WORLD.height - margin);
    if (!farFromPond(world, x, y, 40)) continue;
    world.rocks.push({
      x, y,
      size: floatBetween(rng, 0.8, 1.4),
      hits: GATHER.rockHits,
    });
  }
  for (let i = 0; i < 20; i += 1) {
    const x = floatBetween(rng, margin, WORLD.width - margin);
    const y = floatBetween(rng, margin, WORLD.height - margin);
    if (!farFromPond(world, x, y, 40)) continue;
    world.bushes.push({
      x, y,
      size: floatBetween(rng, 0.9, 1.25),
      berries: GATHER.bushBerries,
      regrow: 0,
    });
  }
  for (let i = 0; i < 34; i += 1) {
    const x = floatBetween(rng, margin, WORLD.width - margin);
    const y = floatBetween(rng, margin, WORLD.height - margin);
    if (!farFromPond(world, x, y, 30)) continue;
    world.tufts.push({ x, y, fiber: GATHER.tuftFiber, regrow: 0 });
  }
}

function scatterDecor(world, rng) {
  for (let i = 0; i < 60; i += 1) {
    const x = floatBetween(rng, 40, WORLD.width - 40);
    const y = floatBetween(rng, 40, WORLD.height - 40);
    if (!farFromPond(world, x, y, 20)) continue;
    world.flowers.push({
      x, y,
      color: pick(rng, ['#e8a0b4', '#f2d06b', '#c9a0e8', '#f2f2f2']),
      phase: rng() * Math.PI * 2,
    });
  }
  for (let i = 0; i < 420; i += 1) {
    world.grassBlades.push({
      x: floatBetween(rng, 20, WORLD.width - 20),
      y: floatBetween(rng, 20, WORLD.height - 20),
      lean: floatBetween(rng, -0.4, 0.4),
      len: floatBetween(rng, 5, 11),
      phase: rng() * Math.PI * 2,
    });
  }
  for (let i = 0; i < 7; i += 1) {
    world.clouds.push({
      x: floatBetween(rng, 0, WORLD.width),
      y: floatBetween(rng, 60, 500),
      w: floatBetween(rng, 220, 420),
      speed: floatBetween(rng, 6, 14),
      shade: floatBetween(rng, 0.05, 0.12),
    });
  }
}

export function spawnRabbits(world, count) {
  for (let i = 0; i < count; i += 1) {
    world.rabbits.push({
      x: floatBetween(world.rng, 200, WORLD.width - 200),
      y: floatBetween(world.rng, 200, WORLD.height - 200),
      vx: 0, vy: 0,
      hopT: world.rng() * 2,
      dir: world.rng() * Math.PI * 2,
      alive: true,
    });
  }
}

/** A puff of leaves, chips, sparks or blood at (x, y). */
export function spawnParticles(world, x, y, count, color, speed, life, size) {
  for (let i = 0; i < count; i += 1) {
    const a = world.rng() * Math.PI * 2;
    const s = speed * (0.4 + world.rng() * 0.8);
    world.particles.push({
      x, y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s - speed * 0.25,
      life: life * (0.6 + world.rng() * 0.7),
      maxLife: life,
      size: size * (0.6 + world.rng() * 0.8),
      color,
    });
  }
}

/** Floating "+3 Wood" style text that rises and fades. */
export function spawnFloater(world, x, y, text, color) {
  world.floaters.push({ x, y, text, color: color ?? PALETTE.text, life: 1.4, maxLife: 1.4 });
}

export function setMessage(world, text) {
  world.message = text;
  world.messageT = 3.2;
}

/** Advance weather: rain rolls in and out on a slow seeded schedule. */
export function stepWeather(world, dt) {
  const w = world.weather;
  w.nextChange -= dt;
  if (w.nextChange <= 0) {
    w.nextChange = 35 + world.rng() * 45;
    const roll = world.rng();
    if (w.kind === 'clear' && roll < 0.35) {
      w.kind = 'rain';
      w.intensity = 0.5 + world.rng() * 0.5;
    } else if (w.kind === 'rain' && roll < 0.55) {
      w.kind = 'clear';
      w.intensity = 0;
    }
  }
  if (w.kind === 'rain') {
    while (w.rain.length < 90 * w.intensity) {
      w.rain.push({
        x: world.rng() * WORLD.width,
        y: world.rng() * WORLD.height,
        speed: 620 + world.rng() * 220,
        len: 14 + world.rng() * 10,
      });
    }
  } else {
    w.rain.length = 0;
  }
  for (const drop of w.rain) {
    drop.y += drop.speed * dt;
    drop.x -= drop.speed * 0.22 * dt;
    if (drop.y > WORLD.height) {
      drop.y = -20;
      drop.x = world.rng() * WORLD.width;
    }
  }
  for (const cloud of world.clouds) {
    cloud.x += cloud.speed * dt;
    if (cloud.x - cloud.w > WORLD.width) cloud.x = -cloud.w;
  }
}

/** Regrow berries and fiber over time; decay particles and floaters. */
export function stepWorldAmbient(world, dt) {
  for (const bush of world.bushes) {
    if (bush.berries < GATHER.bushBerries) {
      bush.regrow += dt;
      if (bush.regrow >= GATHER.bushRegrowSeconds) {
        bush.berries = GATHER.bushBerries;
        bush.regrow = 0;
      }
    }
  }
  for (const tuft of world.tufts) {
    if (tuft.fiber <= 0) {
      tuft.regrow += dt;
      if (tuft.regrow >= GATHER.tuftRegrowSeconds) {
        tuft.fiber = GATHER.tuftFiber;
        tuft.regrow = 0;
      }
    }
  }
  for (let i = world.particles.length - 1; i >= 0; i -= 1) {
    const p = world.particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 320 * dt;
    if (p.life <= 0) world.particles.splice(i, 1);
  }
  for (let i = world.floaters.length - 1; i >= 0; i -= 1) {
    const f = world.floaters[i];
    f.life -= dt;
    f.y -= 26 * dt;
    if (f.life <= 0) world.floaters.splice(i, 1);
  }
  if (world.messageT > 0) {
    world.messageT -= dt;
    if (world.messageT <= 0) world.message = null;
  }
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 3);
  // Campfires crackle: a spark now and then, more when it rains.
  for (const fire of world.campfires) {
    if (world.rng() < dt * (world.weather.kind === 'rain' ? 22 : 9)) {
      spawnParticles(world, fire.x + (world.rng() - 0.5) * 22, fire.y - 6,
        1, pick(world.rng, [PALETTE.ember, PALETTE.fireCore, '#ffd98a']), 60, 0.7, 2.5);
    }
  }
  // Fireflies drift at night.
  if (isNight(world) && world.rng() < dt * 6) {
    world.particles.push({
      x: world.rng() * WORLD.width,
      y: world.rng() * WORLD.height,
      vx: (world.rng() - 0.5) * 24,
      vy: (world.rng() - 0.5) * 18,
      life: 2.5, maxLife: 2.5,
      size: 2.5,
      color: '#d8f28a',
      glow: true,
    });
  }
}

export function phaseOf(world) {
  const t = world.dayT;
  if (t < 0.11) return 'dawn';
  if (t < 0.5) return 'day';
  if (t < 0.61) return 'dusk';
  return 'night';
}

export function isNight(world) {
  return phaseOf(world) === 'night';
}

export function isDay(world) {
  const p = phaseOf(world);
  return p === 'day' || p === 'dawn';
}

/** 0 = pitch dark, 1 = full daylight, for the lighting pass. */
export function lightLevel(world) {
  const t = world.dayT;
  if (t < 0.11) return 0.75 + (t / 0.11) * 0.25;
  if (t < 0.5) return 1.0;
  if (t < 0.61) return 1.0 - ((t - 0.5) / 0.11) * 0.45;
  if (t < 0.66) return 0.55 - ((t - 0.61) / 0.05) * 0.33;
  if (t < 0.95) return 0.22;
  return 0.22 + ((t - 0.95) / 0.05) * 0.53;
}

/** Distance from a point to the nearest lit campfire, or Infinity. */
export function nearestFireDistance(world, x, y) {
  let best = Infinity;
  for (const fire of world.campfires) {
    best = Math.min(best, Math.hypot(fire.x - x, fire.y - y));
  }
  return best;
}

export function clampToWorld(x, y, radius) {
  return {
    x: Math.max(radius, Math.min(WORLD.width - radius, x)),
    y: Math.max(radius, Math.min(WORLD.height - radius, y)),
  };
}
