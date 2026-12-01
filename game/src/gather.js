// Emberhollow — gathering: chopping trees, mining rocks, picking berries and
// cutting fiber, plus hunting a rabbit with the axe. Every harvest is a real
// interaction: walk close, aim, swing, and the node answers with a yield.
import { PLAYER, GATHER, SCORE } from './config.js';
import { addItem } from './player.js';
import { spawnParticles, spawnFloater } from './world.js';

function nearestNode(list, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const node of list) {
    const d = Math.hypot(node.x - x, node.y - y);
    if (d < bestD) { best = node; bestD = d; }
  }
  return best;
}

/**
 * Find what the player's swing can hit right now: the NEAREST of every
 * candidate — a wolf biting you always wins over a tree behind it, because
 * combat must read instantly. Returns { kind, target } or null.
 */
export function findSwingTarget(game, px, py) {
  const { world } = game;
  const reach = PLAYER.reach;
  const candidates = [];
  const add = (kind, list, pad) => {
    for (const target of list) {
      const d = Math.hypot(target.x - px, target.y - py);
      if (d < reach + pad) candidates.push({ kind, target, d });
    }
  };
  add('wolf', world.wolves.filter((w) => w.alive), 14);
  add('rabbit', world.rabbits.filter((r) => r.alive), 8);
  add('tree', world.trees, 26);
  add('rock', world.rocks, 22);
  add('bush', world.bushes.filter((b) => b.berries > 0), 18);
  add('tuft', world.tufts.filter((t) => t.fiber > 0), 12);
  if (candidates.length === 0) return null;
  candidates.sort((a, b) => a.d - b.d);
  return candidates[0];
}

/** Resolve one axe swing against the target found by findSwingTarget. */
export function applySwing(game, hit) {
  const { world, player } = game;
  const { kind, target } = hit;
  if (kind === 'tree') {
    target.hits -= 1;
    spawnParticles(world, target.x, target.y - 30, 10, '#b07a3e', 160, 0.7, 4);
    spawnParticles(world, target.x, target.y - 50, 6, '#3f6b44', 120, 0.9, 4);
    game.audio.chop();
    if (target.hits <= 0) {
      addItem(player, 'wood', GATHER.treeWood, world);
      spawnParticles(world, target.x, target.y - 40, 22, '#b07a3e', 220, 1.0, 5);
      world.trees.splice(world.trees.indexOf(target), 1);
      game.audio.pickup();
    }
    return 'chop';
  }
  if (kind === 'rock') {
    target.hits -= 1;
    spawnParticles(world, target.x, target.y - 12, 8, '#9a9aa2', 150, 0.6, 4);
    game.audio.chop();
    if (target.hits <= 0) {
      addItem(player, 'stone', GATHER.rockStone, world);
      spawnParticles(world, target.x, target.y - 14, 18, '#8d8d94', 210, 0.9, 5);
      world.rocks.splice(world.rocks.indexOf(target), 1);
      game.audio.pickup();
    }
    return 'chop';
  }
  if (kind === 'bush') {
    const take = Math.min(2, target.berries);
    target.berries -= take;
    addItem(player, 'berry', take, world);
    spawnParticles(world, target.x, target.y - 14, 8, '#c94f6d', 110, 0.8, 3);
    game.audio.pickup();
    return 'pick';
  }
  if (kind === 'tuft') {
    const take = Math.min(2, target.fiber);
    target.fiber -= take;
    addItem(player, 'fiber', take, world);
    spawnParticles(world, target.x, target.y - 8, 8, '#c9b458', 110, 0.8, 3);
    game.audio.pickup();
    return 'pick';
  }
  if (kind === 'rabbit') {
    target.alive = false;
    world.rabbits.splice(world.rabbits.indexOf(target), 1);
    addItem(player, 'rawMeat', 1, world);
    player.rabbitsCaught += 1;
    player.score += SCORE.perRabbit;
    spawnParticles(world, target.x, target.y, 10, '#cbb9a0', 140, 0.7, 4);
    game.audio.thump();
    return 'hunt';
  }
  if (kind === 'wolf') {
    target.health -= 1;
    target.flashT = 0.18;
    target.knockX = (target.x - player.x) * 0.4;
    target.knockY = (target.y - player.y) * 0.4;
    spawnParticles(world, target.x, target.y, 8, '#ff5340', 170, 0.6, 4);
    game.audio.hit();
    if (target.health <= 0) {
      target.alive = false;
      world.wolves.splice(world.wolves.indexOf(target), 1);
      addItem(player, 'pelt', 1, world);
      player.wolvesBeaten += 1;
      player.score += SCORE.perWolf;
      spawnFloater(world, target.x, target.y - 20, 'Shade driven off! +150', '#ffd23c');
      game.audio.wolfDown();
    }
    return 'hit';
  }
  return null;
}

/** The nearest thing the player could gather, for the "Press E" hint. */
export function nearestGatherable(game) {
  const { world, player } = game;
  const reach = PLAYER.reach;
  const tree = nearestNode(world.trees, player.x, player.y, reach + 26);
  if (tree) return { kind: 'tree', label: 'Chop tree', target: tree };
  const rock = nearestNode(world.rocks, player.x, player.y, reach + 22);
  if (rock) return { kind: 'rock', label: 'Mine rock', target: rock };
  const bush = nearestNode(world.bushes.filter((b) => b.berries > 0), player.x, player.y, reach + 18);
  if (bush) return { kind: 'bush', label: 'Pick berries', target: bush };
  const tuft = nearestNode(world.tufts.filter((t) => t.fiber > 0), player.x, player.y, reach + 12);
  if (tuft) return { kind: 'tuft', label: 'Cut fiber grass', target: tuft };
  const fire = world.campfires.find((f) =>
    Math.hypot(f.x - player.x, f.y - player.y) < 110 && player.inv.rawMeat > 0);
  if (fire) return { kind: 'cook', label: 'Cook meat at the fire', target: fire };
  return null;
}
