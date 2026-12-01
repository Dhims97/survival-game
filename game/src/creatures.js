// Emberhollow — creatures: shade wolves that hunt at night, and rabbits that
// flee by day and feed the snares. Wolves fear campfire light and burn at dawn;
// a wall between wolf and prey is something the wolf must chew through first.
import { WOLF, RABBIT, WORLD, BUILD } from './config.js';
import { clampToWorld, isNight, spawnParticles } from './world.js';

export function spawnNightWolves(game) {
  const { world, player } = game;
  const count = WOLF.basePerNight + WOLF.perDay * (world.day - 1);
  for (let i = 0; i < count; i += 1) {
    const angle = world.rng() * Math.PI * 2;
    const dist = 620 + world.rng() * 260;
    const pos = clampToWorld(
      player.x + Math.cos(angle) * dist,
      player.y + Math.sin(angle) * dist,
      40);
    world.wolves.push({
      x: pos.x, y: pos.y,
      vx: 0, vy: 0,
      health: WOLF.health,
      alive: true,
      attackT: 0,
      flashT: 0,
      knockX: 0, knockY: 0,
      chewTarget: null,
      howlT: world.rng() * 2,
    });
  }
  return count;
}

function nearestWall(world, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const wall of world.walls) {
    const d = Math.hypot(wall.x - x, wall.y - y);
    if (d < bestD) { best = wall; bestD = d; }
  }
  return best;
}

function stepWolf(game, wolf, dt) {
  const { world, player } = game;
  if (wolf.flashT > 0) wolf.flashT -= dt;
  if (wolf.attackT > 0) wolf.attackT -= dt;
  if (wolf.howlT > 0) {
    wolf.howlT -= dt;
    if (wolf.howlT <= 0) {
      game.audio.howl();
      wolf.howlT = 9 + world.rng() * 8;
    }
  }
  // Knockback from the axe decays.
  wolf.x += wolf.knockX * dt * 4;
  wolf.y += wolf.knockY * dt * 4;
  wolf.knockX *= Math.max(0, 1 - dt * 6);
  wolf.knockY *= Math.max(0, 1 - dt * 6);

  const dx = player.x - wolf.x;
  const dy = player.y - wolf.y;
  const dist = Math.hypot(dx, dy) || 1;
  const fireDist = Math.min(
    ...world.campfires.map((f) => Math.hypot(f.x - wolf.x, f.y - wolf.y)),
    Infinity);
  // A wolf will not step into campfire light: it circles at the edge instead.
  const fear = fireDist < WOLF.fireFear;
  const wall = nearestWall(world, wolf.x, wolf.y, 70);
  if (wall && dist < 420 && !fear) {
    // Chew the wall that stands between wolf and prey.
    wolf.chewTarget = wall;
    wall.health -= dt * 9;
    if (world.rng() < dt * 6) {
      spawnParticles(world, wall.x, wall.y - 10, 3, '#b07a3e', 120, 0.5, 3);
    }
    if (wall.health <= 0) {
      world.walls.splice(world.walls.indexOf(wall), 1);
      spawnParticles(world, wall.x, wall.y - 14, 20, '#b07a3e', 200, 0.9, 5);
      game.audio.breakWood();
      wolf.chewTarget = null;
    }
    return;
  }
  wolf.chewTarget = null;
  let mx = dx / dist;
  let my = dy / dist;
  if (fear) {
    // Circle the fire's edge, keeping the prey in sight.
    const fx = world.campfires[0].x - wolf.x;
    const fy = world.campfires[0].y - wolf.y;
    const fd = Math.hypot(fx, fy) || 1;
    mx = -fy / fd * 0.6 + dx / dist * 0.4;
    my = fx / fd * 0.6 + dy / dist * 0.4;
  }
  const speed = fear ? WOLF.speed * 0.7 : WOLF.speed;
  wolf.x += mx * speed * dt;
  wolf.y += my * speed * dt;
  const clamped = clampToWorld(wolf.x, wolf.y, 24);
  wolf.x = clamped.x;
  wolf.y = clamped.y;
  // Bite when close enough.
  if (dist < 34 && wolf.attackT <= 0) {
    wolf.attackT = WOLF.attackSeconds;
    player.health -= WOLF.damage;
    player.hurtT = 0.5;
    world.shake = 0.6;
    game.audio.hurt();
    spawnParticles(world, player.x, player.y - 10, 10, '#ff5340', 180, 0.6, 4);
  }
}

function stepRabbit(game, rabbit, dt) {
  const { world, player } = game;
  rabbit.hopT -= dt;
  const dx = rabbit.x - player.x;
  const dy = rabbit.y - player.y;
  const dist = Math.hypot(dx, dy);
  if (dist < RABBIT.fleeRadius) {
    rabbit.dir = Math.atan2(dy, dx);
    rabbit.hopT = Math.min(rabbit.hopT, 0.4);
  }
  if (rabbit.hopT <= 0) {
    rabbit.hopT = 0.5 + world.rng() * 1.6;
    rabbit.dir = world.rng() * Math.PI * 2;
  }
  const hop = rabbit.hopT > 0.25 ? 1 : 0.25;
  rabbit.x += Math.cos(rabbit.dir) * RABBIT.speed * hop * dt * (dist < RABBIT.fleeRadius ? 1 : 0.4);
  rabbit.y += Math.sin(rabbit.dir) * RABBIT.speed * hop * dt * (dist < RABBIT.fleeRadius ? 1 : 0.4);
  const clamped = clampToWorld(rabbit.x, rabbit.y, 20);
  rabbit.x = clamped.x;
  rabbit.y = clamped.y;
}

/** Move every creature one step; dawn burns the shades away. */
export function stepCreatures(game, dt) {
  const { world } = game;
  for (const wolf of [...world.wolves]) {
    if (!wolf.alive) continue;
    if (!isNight(world)) {
      // Dawn: the shade burns away where it stands.
      spawnParticles(world, wolf.x, wolf.y - 8, 16, '#8a7fd8', 130, 1.0, 4);
      world.wolves.splice(world.wolves.indexOf(wolf), 1);
      continue;
    }
    stepWolf(game, wolf, dt);
  }
  for (const rabbit of world.rabbits) {
    if (rabbit.alive) stepRabbit(game, rabbit, dt);
  }
  // A few new rabbits wander in each dawn.
  if (world.rabbits.length < 5 && isNight(world) === false && world.rng() < dt * 0.05) {
    world.rabbits.push({
      x: world.rng() * WORLD.width,
      y: world.rng() * WORLD.height,
      vx: 0, vy: 0,
      hopT: 1,
      dir: world.rng() * Math.PI * 2,
      alive: true,
    });
  }
}
