// Emberhollow — rendering: the hollow itself, its creatures and its HUD, all
// drawn in one hand-painted canvas style. The HUD shares the world's art:
// wood, leaf and lantern-gold, so the screen reads as one place.
import { FIELD, WORLD, PALETTE, PLAYER, RECIPES, FOOD } from './config.js';
import { phaseOf, lightLevel, isNight } from './world.js';
import { CRAFT_ORDER, canCraft } from './craft.js';
import { labelOf } from './player.js';
import { nearestGatherable } from './gather.js';

const INV_ORDER = ['wood', 'stone', 'fiber', 'berry', 'rawMeat', 'cookedMeat', 'pelt'];
const INV_ICON = { wood: '🪵', stone: '🪨', fiber: '🌾', berry: '🫐', rawMeat: '🍖', cookedMeat: '🍗', pelt: '🎭' };
const INV_SHORT = { wood: 'Wood', stone: 'Stone', fiber: 'Fiber', berry: 'Berry', rawMeat: 'Raw', cookedMeat: 'Cooked', pelt: 'Pelt' };

export function createCamera() {
  return { x: 1280, y: 800 };
}

export function updateCamera(camera, player, dt) {
  const tx = Math.max(FIELD.width / 2, Math.min(WORLD.width - FIELD.width / 2, player.x));
  const ty = Math.max(FIELD.height / 2, Math.min(WORLD.height - FIELD.height / 2, player.y));
  const k = Math.min(1, dt * 5);
  camera.x += (tx - camera.x) * k;
  camera.y += (ty - camera.y) * k;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, frac, color, label, icon) {
  ctx.fillStyle = 'rgba(10, 14, 8, 0.62)';
  roundRect(ctx, x, y, w, h, 6);
  ctx.fill();
  ctx.fillStyle = color;
  roundRect(ctx, x + 2, y + 2, Math.max(0, (w - 4) * Math.max(0, Math.min(1, frac))), h - 4, 4);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, h, 6);
  ctx.stroke();
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 12px ' + 'system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${icon} ${label} ${Math.ceil(frac * 100)}`, x + 8, y + h / 2 + 0.5);
}

export function render(game) {
  const { ctx, world, player, camera, screen } = game;
  const W = FIELD.width;
  const H = FIELD.height;
  ctx.clearRect(0, 0, W, H);
  ctx.save();
  const shakeX = world.shake > 0 ? (world.rng() - 0.5) * world.shake * 14 : 0;
  const shakeY = world.shake > 0 ? (world.rng() - 0.5) * world.shake * 14 : 0;
  const camX = camera.x - W / 2 + shakeX;
  const camY = camera.y - H / 2 + shakeY;
  ctx.translate(-camX, -camY);
  drawGround(ctx, world, camX, camY);
  drawPond(ctx, world);
  drawNodes(ctx, world, camX, camY);
  drawBuilds(ctx, world);
  drawCreatures(ctx, world);
  drawPlayer(ctx, game);
  drawParticles(ctx, world);
  drawWeather(ctx, world, camX, camY);
  ctx.restore();
  drawLighting(ctx, game, camX, camY);
  drawHud(ctx, game);
  if (screen === 'title') drawTitle(ctx, game);
  if (screen === 'paused') drawPaused(ctx, game);
  if (screen === 'over') drawGameOver(ctx, game);
}

function drawGround(ctx, world, camX, camY) {
  const x0 = Math.max(0, camX - 60);
  const y0 = Math.max(0, camY - 60);
  const x1 = Math.min(WORLD.width, camX + FIELD.width + 60);
  const y1 = Math.min(WORLD.height, camY + FIELD.height + 60);
  // Grass base with a whisper of texture: faint darker patches, never a grid.
  ctx.fillStyle = PALETTE.grass;
  ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  const cell = 200;
  ctx.fillStyle = 'rgba(24, 38, 18, 0.10)';
  for (let gy = Math.floor(y0 / cell) * cell; gy < y1; gy += cell) {
    for (let gx = Math.floor(x0 / cell) * cell; gx < x1; gx += cell) {
      if (((gx / cell + gy / cell) % 2 + 2) % 2 === 0) ctx.fillRect(gx, gy, cell, cell);
    }
  }
  // Grass blades and flowers in view.
  for (const blade of world.grassBlades) {
    if (blade.x < x0 || blade.x > x1 || blade.y < y0 || blade.y > y1) continue;
    const sway = Math.sin(world.time * 1.4 + blade.phase) * 1.6;
    ctx.strokeStyle = 'rgba(116, 145, 79, 0.85)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(blade.x, blade.y);
    ctx.lineTo(blade.x + blade.lean + sway, blade.y - blade.len);
    ctx.stroke();
  }
  for (const flower of world.flowers) {
    if (flower.x < x0 || flower.x > x1 || flower.y < y0 || flower.y > y1) continue;
    ctx.fillStyle = flower.color;
    ctx.beginPath();
    ctx.arc(flower.x, flower.y - 3, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3f6b34';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(flower.x, flower.y);
    ctx.lineTo(flower.x, flower.y - 3);
    ctx.stroke();
  }
  // World edge: the hollow is ringed by dark pines.
  ctx.fillStyle = PALETTE.pineDark;
  ctx.fillRect(0, 0, WORLD.width, 26);
  ctx.fillRect(0, WORLD.height - 26, WORLD.width, 26);
  ctx.fillRect(0, 0, 26, WORLD.height);
  ctx.fillRect(WORLD.width - 26, 0, 26, WORLD.height);
}

function drawPond(ctx, world) {
  const p = world.pond;
  ctx.fillStyle = PALETTE.sand;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, p.rx + 16, p.ry + 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.water;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(93, 138, 168, 0.7)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i += 1) {
    const wob = Math.sin(world.time * 0.8 + i * 2.1) * 6;
    ctx.beginPath();
    ctx.ellipse(p.x - 40 + i * 40, p.y - 30 + i * 28, 34 - i * 6, 9, 0, 0.2 + wob * 0.01, Math.PI - 0.2);
    ctx.stroke();
  }
}

function drawNodes(ctx, world, camX, camY) {
  const x0 = camX - 120, y0 = camY - 120;
  const x1 = camX + FIELD.width + 120, y1 = camY + FIELD.height + 120;
  const inView = (o) => o.x > x0 && o.x < x1 && o.y > y0 && o.y < y1;
  for (const tuft of world.tufts) {
    if (!inView(tuft) || tuft.fiber <= 0) continue;
    ctx.strokeStyle = '#c9b458';
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(tuft.x + i * 5, tuft.y);
      ctx.quadraticCurveTo(tuft.x + i * 7, tuft.y - 12, tuft.x + i * 9, tuft.y - 18);
      ctx.stroke();
    }
  }
  for (const bush of world.bushes) {
    if (!inView(bush)) continue;
    ctx.fillStyle = PALETTE.berryBush;
    ctx.beginPath();
    ctx.arc(bush.x, bush.y - 8, 20 * bush.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#35602c';
    ctx.beginPath();
    ctx.arc(bush.x - 8, bush.y - 2, 12 * bush.size, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < bush.berries; i += 1) {
      const a = (i / 4) * Math.PI * 2 + 0.5;
      ctx.fillStyle = PALETTE.berry;
      ctx.beginPath();
      ctx.arc(bush.x + Math.cos(a) * 12, bush.y - 8 + Math.sin(a) * 9, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  for (const rock of world.rocks) {
    if (!inView(rock)) continue;
    const s = rock.size;
    ctx.fillStyle = PALETTE.rockDark;
    ctx.beginPath();
    ctx.ellipse(rock.x, rock.y + 4, 22 * s, 12 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.rock;
    ctx.beginPath();
    ctx.ellipse(rock.x - 3, rock.y - 2, 20 * s, 14 * s, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b5b5bc';
    ctx.beginPath();
    ctx.ellipse(rock.x - 8, rock.y - 7, 7 * s, 4 * s, -0.4, 0, Math.PI * 2);
    ctx.fill();
    if (rock.hits < 3) {
      ctx.strokeStyle = 'rgba(30, 30, 36, 0.6)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(rock.x - 6, rock.y - 12);
      ctx.lineTo(rock.x + 2, rock.y - 2);
      ctx.lineTo(rock.x - 2, rock.y + 6);
      ctx.stroke();
    }
  }
  for (const tree of world.trees) {
    if (!inView(tree)) continue;
    const s = tree.size;
    const sway = Math.sin(world.time * 0.9 + tree.sway) * 2;
    // Shadow.
    ctx.fillStyle = 'rgba(20, 30, 16, 0.3)';
    ctx.beginPath();
    ctx.ellipse(tree.x, tree.y + 4, 26 * s, 9 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.trunk;
    ctx.fillRect(tree.x - 4 * s, tree.y - 26 * s, 8 * s, 28 * s);
    if (tree.kind === 'pine') {
      ctx.fillStyle = PALETTE.pine;
      for (let i = 0; i < 3; i += 1) {
        const w = (44 - i * 11) * s;
        const y = tree.y - (18 + i * 22) * s;
        ctx.beginPath();
        ctx.moveTo(tree.x + sway * (i + 1) * 0.4, y - 26 * s);
        ctx.lineTo(tree.x - w / 2 + sway * (i + 1) * 0.4, y);
        ctx.lineTo(tree.x + w / 2 + sway * (i + 1) * 0.4, y);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = PALETTE.pineLight;
      ctx.beginPath();
      ctx.moveTo(tree.x + sway * 1.2, tree.y - 92 * s);
      ctx.lineTo(tree.x - 10 * s + sway * 1.2, tree.y - 62 * s);
      ctx.lineTo(tree.x + 10 * s + sway * 1.2, tree.y - 62 * s);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = PALETTE.oak;
      ctx.beginPath();
      ctx.arc(tree.x + sway, tree.y - 52 * s, 30 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.oakLight;
      ctx.beginPath();
      ctx.arc(tree.x - 14 * s + sway, tree.y - 62 * s, 16 * s, 0, Math.PI * 2);
      ctx.arc(tree.x + 14 * s + sway, tree.y - 62 * s, 16 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    if (tree.hits < 3) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(tree.x - 8, tree.y - 20);
      ctx.lineTo(tree.x + 2, tree.y - 12);
      ctx.stroke();
      if (tree.hits < 2) {
        ctx.beginPath();
        ctx.moveTo(tree.x + 6, tree.y - 22);
        ctx.lineTo(tree.x - 2, tree.y - 12);
        ctx.stroke();
      }
    }
  }
}

function drawBuilds(ctx, world) {
  for (const snare of world.snares) {
    ctx.strokeStyle = snare.caught ? '#ffd23c' : '#c9b458';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(snare.x, snare.y, 14, 8, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(snare.x, snare.y);
    ctx.lineTo(snare.x + 10, snare.y - 12);
    ctx.stroke();
    if (snare.caught) {
      ctx.fillStyle = '#cbb9a0';
      ctx.beginPath();
      ctx.arc(snare.x, snare.y - 4, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  for (const wall of world.walls) {
    ctx.fillStyle = 'rgba(20, 30, 16, 0.3)';
    ctx.beginPath();
    ctx.ellipse(wall.x, wall.y + 6, 30, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a5a2e';
    ctx.fillRect(wall.x - 26, wall.y - 34, 52, 36);
    ctx.fillStyle = '#b07a3e';
    for (let i = 0; i < 4; i += 1) {
      ctx.fillRect(wall.x - 24 + i * 13, wall.y - 34, 10, 36);
      ctx.fillStyle = '#8a5a2e';
      ctx.fillRect(wall.x - 24 + i * 13, wall.y - 34, 2, 36);
      ctx.fillStyle = '#b07a3e';
    }
    ctx.fillStyle = '#6e4a22';
    ctx.fillRect(wall.x - 28, wall.y - 38, 56, 6);
    if (wall.health < wall.maxHealth) {
      ctx.fillStyle = 'rgba(10, 14, 8, 0.6)';
      ctx.fillRect(wall.x - 26, wall.y - 48, 52, 6);
      ctx.fillStyle = '#e5534b';
      ctx.fillRect(wall.x - 25, wall.y - 47, 50 * (wall.health / wall.maxHealth), 4);
    }
  }
  for (const fire of world.campfires) {
    const flick = Math.sin(world.time * 11 + fire.flicker) * 3 + Math.sin(world.time * 23) * 1.5;
    ctx.fillStyle = 'rgba(20, 30, 16, 0.35)';
    ctx.beginPath();
    ctx.ellipse(fire.x, fire.y + 6, 34, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.rockDark;
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(fire.x + Math.cos(a) * 22, fire.y + Math.sin(a) * 8, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.trunk;
    ctx.fillRect(fire.x - 16, fire.y - 4, 32, 5);
    ctx.fillRect(fire.x - 14, fire.y - 2, 28, 5);
    const h = 34 + flick;
    ctx.fillStyle = PALETTE.ember;
    ctx.beginPath();
    ctx.moveTo(fire.x - 13, fire.y - 4);
    ctx.quadraticCurveTo(fire.x - 8, fire.y - h * 0.7, fire.x, fire.y - h);
    ctx.quadraticCurveTo(fire.x + 8, fire.y - h * 0.7, fire.x + 13, fire.y - 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.fire;
    ctx.beginPath();
    ctx.moveTo(fire.x - 8, fire.y - 4);
    ctx.quadraticCurveTo(fire.x - 5, fire.y - h * 0.55, fire.x, fire.y - h * 0.72);
    ctx.quadraticCurveTo(fire.x + 5, fire.y - h * 0.55, fire.x + 8, fire.y - 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.fireCore;
    ctx.beginPath();
    ctx.ellipse(fire.x, fire.y - 8, 5, 9 + flick * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCreatures(ctx, world) {
  for (const rabbit of world.rabbits) {
    if (!rabbit.alive) continue;
    const hop = Math.sin(world.time * 10 + rabbit.x) * 2;
    ctx.fillStyle = 'rgba(20, 30, 16, 0.3)';
    ctx.beginPath();
    ctx.ellipse(rabbit.x, rabbit.y + 4, 12, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.rabbit;
    ctx.beginPath();
    ctx.ellipse(rabbit.x, rabbit.y - 4 + hop * 0.4, 11, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(rabbit.x - 8, rabbit.y - 8 + hop * 0.4, 3, 7, -0.3, 0, Math.PI * 2);
    ctx.ellipse(rabbit.x - 3, rabbit.y - 9 + hop * 0.4, 3, 7, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2c2f36';
    ctx.beginPath();
    ctx.arc(rabbit.x + 7, rabbit.y - 6 + hop * 0.4, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const wolf of world.wolves) {
    if (!wolf.alive) continue;
    const flash = wolf.flashT > 0;
    ctx.fillStyle = 'rgba(20, 30, 16, 0.4)';
    ctx.beginPath();
    ctx.ellipse(wolf.x, wolf.y + 6, 18, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = flash ? '#8a5a6a' : PALETTE.wolf;
    ctx.beginPath();
    ctx.ellipse(wolf.x, wolf.y - 4, 20, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(wolf.x + 16, wolf.y - 12, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(wolf.x + 10, wolf.y - 18);
    ctx.lineTo(wolf.x + 13, wolf.y - 28);
    ctx.lineTo(wolf.x + 17, wolf.y - 19);
    ctx.closePath();
    ctx.moveTo(wolf.x + 18, wolf.y - 19);
    ctx.lineTo(wolf.x + 22, wolf.y - 28);
    ctx.lineTo(wolf.x + 25, wolf.y - 18);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(wolf.x - 18, wolf.y - 2);
    ctx.lineTo(wolf.x - 32, wolf.y - 10);
    ctx.lineTo(wolf.x - 30, wolf.y + 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.wolfEye;
    ctx.beginPath();
    ctx.arc(wolf.x + 18, wolf.y - 14, 2.4, 0, Math.PI * 2);
    ctx.arc(wolf.x + 22, wolf.y - 13, 2.4, 0, Math.PI * 2);
    ctx.fill();
    if (wolf.health < 3) {
      ctx.fillStyle = 'rgba(10, 14, 8, 0.6)';
      ctx.fillRect(wolf.x - 14, wolf.y - 34, 28, 5);
      ctx.fillStyle = '#e5534b';
      ctx.fillRect(wolf.x - 13, wolf.y - 33, 26 * (wolf.health / 3), 3);
    }
  }
}

function drawPlayer(ctx, game) {
  const { world, player } = game;
  const bob = player.moving ? Math.sin(player.walkCycle) * 2.5 : Math.sin(world.time * 2) * 1;
  const flicker = player.hurtT > 0 && Math.floor(world.time * 14) % 2 === 0;
  ctx.fillStyle = 'rgba(20, 30, 16, 0.35)';
  ctx.beginPath();
  ctx.ellipse(player.x, player.y + 8, 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  if (flicker) return;
  // Lantern glow behind the figure.
  const glow = ctx.createRadialGradient(player.x, player.y - 10, 4, player.x, player.y - 10, 60);
  glow.addColorStop(0, 'rgba(255, 210, 60, 0.35)');
  glow.addColorStop(1, 'rgba(255, 210, 60, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(player.x, player.y - 10, 60, 0, Math.PI * 2);
  ctx.fill();
  // Cloak body.
  ctx.fillStyle = PALETTE.cloak;
  ctx.beginPath();
  ctx.moveTo(player.x - 11, player.y + 8);
  ctx.quadraticCurveTo(player.x - 13, player.y - 12 + bob, player.x, player.y - 16 + bob);
  ctx.quadraticCurveTo(player.x + 13, player.y - 12 + bob, player.x + 11, player.y + 8);
  ctx.closePath();
  ctx.fill();
  // Hood and face.
  ctx.fillStyle = '#5a3570';
  ctx.beginPath();
  ctx.arc(player.x, player.y - 18 + bob, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath();
  ctx.arc(player.x + player.facing * 3, player.y - 17 + bob, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2c2f36';
  ctx.beginPath();
  ctx.arc(player.x + player.facing * 5, player.y - 18 + bob, 1.4, 0, Math.PI * 2);
  ctx.fill();
  // Axe in hand, swinging.
  const swing = player.swingT > 0 ? (1 - player.swingT / 0.32) : 0;
  const armAngle = player.facing > 0 ? -0.6 + swing * 1.9 : Math.PI + 0.6 - swing * 1.9;
  const hx = player.x + Math.cos(armAngle) * 22;
  const hy = player.y - 6 + bob + Math.sin(armAngle) * 22;
  ctx.strokeStyle = '#6b4a2f';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(player.x + player.facing * 8, player.y - 4 + bob);
  ctx.lineTo(hx, hy);
  ctx.stroke();
  ctx.fillStyle = '#c3d0dd';
  ctx.beginPath();
  ctx.arc(hx, hy, 5, 0, Math.PI * 2);
  ctx.fill();
  // Torch in the other hand, when lit.
  if (player.torches > 0) {
    const tx = player.x - player.facing * 12;
    const ty = player.y - 12 + bob;
    ctx.strokeStyle = '#6b4a2f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(tx, ty + 8);
    ctx.lineTo(tx, ty - 6);
    ctx.stroke();
    ctx.fillStyle = PALETTE.fire;
    ctx.beginPath();
    ctx.ellipse(tx, ty - 10, 4, 7 + Math.sin(world.time * 12) * 1.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    if (p.glow) {
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 8;
    }
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  }
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const f of world.floaters) {
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
    ctx.globalAlpha = 1;
  }
}

function drawWeather(ctx, world, camX, camY) {
  if (world.weather.kind === 'rain') {
    ctx.strokeStyle = 'rgba(154, 184, 208, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (const drop of world.weather.rain) {
      if (drop.x < camX - 20 || drop.x > camX + FIELD.width + 20
        || drop.y < camY - 20 || drop.y > camY + FIELD.height + 20) continue;
      ctx.moveTo(drop.x, drop.y);
      ctx.lineTo(drop.x - 4, drop.y + drop.len);
    }
    ctx.stroke();
  }
  // Drifting cloud shadows.
  for (const cloud of world.clouds) {
    ctx.fillStyle = `rgba(20, 30, 50, ${cloud.shade})`;
    ctx.beginPath();
    ctx.ellipse(cloud.x, cloud.y, cloud.w / 2, 34, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawLighting(ctx, game, camX, camY) {
  const { world, player } = game;
  const light = lightLevel(world);
  if (light < 0.97) {
    const night = isNight(world);
    ctx.fillStyle = night ? PALETTE.nightOverlay : PALETTE.duskOverlay;
    ctx.globalAlpha = (1 - light) * 0.82;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.globalAlpha = 1;
    // Lantern-gold pools around every flame and the player's lantern.
    ctx.globalCompositeOperation = 'lighter';
    const pools = [];
    for (const fire of world.campfires) pools.push({ x: fire.x - camX, y: fire.y - camY, r: 250 });
    if (player.torches > 0) pools.push({ x: player.x - camX, y: player.y - camY, r: 165 });
    pools.push({ x: player.x - camX, y: player.y - camY, r: 80 });
    for (const pool of pools) {
      const g = ctx.createRadialGradient(pool.x, pool.y, 8, pool.x, pool.y, pool.r);
      g.addColorStop(0, 'rgba(255, 170, 60, 0.34)');
      g.addColorStop(0.6, 'rgba(255, 150, 50, 0.12)');
      g.addColorStop(1, 'rgba(255, 150, 50, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(pool.x, pool.y, pool.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  // Red vignette while hurt or when a wolf is close.
  const nearWolf = world.wolves.some((w) => Math.hypot(w.x - player.x, w.y - player.y) < 220);
  if (player.hurtT > 0 || nearWolf) {
    const strength = player.hurtT > 0 ? 0.35 : 0.18;
    const g = ctx.createRadialGradient(
      FIELD.width / 2, FIELD.height / 2, FIELD.height * 0.32,
      FIELD.width / 2, FIELD.height / 2, FIELD.height * 0.75);
    g.addColorStop(0, 'rgba(229, 83, 75, 0)');
    g.addColorStop(1, `rgba(229, 83, 75, ${strength})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }
}

function drawHud(ctx, game) {
  const { world, player, screen } = game;
  if (screen === 'title') return;
  const pad = 14;
  // Vitals, top left.
  bar(ctx, pad, pad, 210, 24, player.health / PLAYER.maxHealth, '#e5534b', 'Health', '❤');
  bar(ctx, pad, pad + 30, 210, 24, player.hunger / PLAYER.maxHunger, '#f2a94c', 'Hunger', '🍖');
  bar(ctx, pad, pad + 60, 210, 24, player.warmth / PLAYER.maxWarmth, '#6db7e8', 'Warmth', '🔥');
  // Day + clock dial, top centre.
  const phase = phaseOf(world);
  const phaseName = { dawn: 'Dawn', day: 'Day', dusk: 'Dusk', night: 'Night' }[phase];
  ctx.fillStyle = 'rgba(10, 14, 8, 0.62)';
  roundRect(ctx, FIELD.width / 2 - 110, pad, 220, 44, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  roundRect(ctx, FIELD.width / 2 - 110, pad, 220, 44, 8);
  ctx.stroke();
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`Day ${world.day} · ${phaseName}`, FIELD.width / 2, pad + 14);
  // Sun/moon dial.
  const dialX = FIELD.width / 2;
  const dialY = pad + 33;
  ctx.strokeStyle = '#8a8a6a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(dialX, dialY, 0, 0, 0);
  ctx.beginPath();
  ctx.moveTo(dialX - 78, dialY);
  ctx.lineTo(dialX + 78, dialY);
  ctx.stroke();
  const dialPos = dialX - 78 + world.dayT * 156;
  ctx.fillStyle = phase === 'night' ? '#e8e8f2' : '#ffd23c';
  ctx.beginPath();
  ctx.arc(dialPos, dialY, 6, 0, Math.PI * 2);
  ctx.fill();
  // Score, top right.
  ctx.fillStyle = 'rgba(10, 14, 8, 0.62)';
  roundRect(ctx, FIELD.width - 224, pad, 210, 44, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  roundRect(ctx, FIELD.width - 224, pad, 210, 44, 8);
  ctx.stroke();
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`Score ${player.score}`, FIELD.width - 28, pad + 14);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText(`Best ${game.best}  ·  Wolves ${player.wolvesBeaten}`, FIELD.width - 28, pad + 32);
  // Inventory bar, bottom left.
  const invY = FIELD.height - 56;
  let ix = pad;
  ctx.font = 'bold 13px system-ui, sans-serif';
  for (const item of INV_ORDER) {
    const count = player.inv[item] ?? 0;
    const w = 74;
    ctx.fillStyle = count > 0 ? 'rgba(30, 36, 24, 0.85)' : 'rgba(30, 36, 24, 0.45)';
    roundRect(ctx, ix, invY, w, 42, 8);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    roundRect(ctx, ix, invY, w, 42, 8);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = count > 0 ? PALETTE.text : PALETTE.muted;
    ctx.fillText(`${INV_ICON[item]} ${INV_SHORT[item]}`, ix + w / 2, invY + 14);
    ctx.fillStyle = count > 0 ? PALETTE.accent : PALETTE.muted;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(`${count}`, ix + w / 2, invY + 31);
    ctx.font = 'bold 13px system-ui, sans-serif';
    ix += w + 6;
  }
  // Craft panel, bottom right.
  const panelW = 268;
  const panelH = 34 + CRAFT_ORDER.length * 30;
  const px = FIELD.width - panelW - pad;
  const py = FIELD.height - panelH - pad;
  ctx.fillStyle = 'rgba(30, 36, 24, 0.88)';
  roundRect(ctx, px, py, panelW, panelH, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  roundRect(ctx, px, py, panelW, panelH, 8);
  ctx.stroke();
  ctx.fillStyle = PALETTE.accent;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('CRAFT  (keys 1–4)', px + 12, py + 16);
  CRAFT_ORDER.forEach((key, i) => {
    const recipe = RECIPES[key];
    const ok = canCraft(player, key);
    const y = py + 32 + i * 30;
    ctx.fillStyle = ok ? PALETTE.text : PALETTE.muted;
    ctx.font = '13px system-ui, sans-serif';
    const cost = Object.entries(recipe.cost).map(([item, n]) => `${n} ${labelOf(item)}`).join(' + ');
    ctx.fillText(`${recipe.key}  ${recipe.label}`, px + 12, y);
    ctx.textAlign = 'right';
    ctx.fillText(cost, px + panelW - 12, y);
    ctx.textAlign = 'left';
  });
  // Cook progress at a campfire.
  if (player.cookT > 0 && player.inv.rawMeat > 0) {
    ctx.fillStyle = 'rgba(10, 14, 8, 0.7)';
    roundRect(ctx, FIELD.width / 2 - 110, FIELD.height - 110, 220, 22, 6);
    ctx.fill();
    ctx.fillStyle = PALETTE.fire;
    roundRect(ctx, FIELD.width / 2 - 108, FIELD.height - 108, 216 * (player.cookT / 3), 18, 4);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = '12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Cooking meat…', FIELD.width / 2, FIELD.height - 99);
  }
  // Message banner.
  if (world.message) {
    ctx.fillStyle = 'rgba(10, 14, 8, 0.72)';
    const mw = ctx.measureText(world.message).width + 36;
    roundRect(ctx, FIELD.width / 2 - mw / 2, 66, mw, 30, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.accent;
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(world.message, FIELD.width / 2, 82);
  }
  // Context hint: what E does right here.
  const hint = nearestGatherable(game);
  if (hint && screen === 'play') {
    ctx.fillStyle = 'rgba(10, 14, 8, 0.72)';
    roundRect(ctx, FIELD.width / 2 - 110, FIELD.height - 104, 220, 26, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = '13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`[E] ${hint.label}   ·   [Q] eat berry   ·   [F] eat meal`, FIELD.width / 2, FIELD.height - 91);
  }
  drawWolfMarkers(ctx, game);
}

function drawWolfMarkers(ctx, game) {
  const { world, player, camera } = game;
  const camX = camera.x - FIELD.width / 2;
  const camY = camera.y - FIELD.height / 2;
  for (const wolf of world.wolves) {
    if (!wolf.alive) continue;
    const sx = wolf.x - camX;
    const sy = wolf.y - camY;
    if (sx > -20 && sx < FIELD.width + 20 && sy > -20 && sy < FIELD.height + 20) continue;
    const cx = Math.max(24, Math.min(FIELD.width - 24, sx));
    const cy = Math.max(90, Math.min(FIELD.height - 90, sy));
    const angle = Math.atan2(sy - cy, sx - cx);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.fillStyle = PALETTE.danger;
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.lineTo(-8, -8);
    ctx.lineTo(-8, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = PALETTE.danger;
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', cx, cy - 14);
  }
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(12, 16, 10, 0.82)';
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 14);
  ctx.stroke();
}

function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(8, 12, 20, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  panel(ctx, FIELD.width / 2 - 340, 110, 680, 470);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.accent;
  ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.fillText('EMBERHOLLOW', FIELD.width / 2, 180);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText('A survival game — gather by day, build by dusk, endure the night.', FIELD.width / 2, 214);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '15px system-ui, sans-serif';
  const lines = [
    'WASD / arrows — move      Shift — sprint      Mouse — aim & swing the axe',
    'E — gather / cook      Q — eat a berry      F — eat cooked meat',
    '1–4 — craft torch, campfire, palisade, snare      P — pause      M — mute',
    '',
    'Wood, stone and fiber become torches, campfires and walls.',
    'Snares catch rabbits. Campfires cook meat and keep the shades away.',
    'Each night more shade wolves come. Warmth, hunger and health are all yours to lose.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, FIELD.width / 2, 252 + i * 26));
  ctx.fillStyle = PALETTE.accent;
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('Click to begin — survive as many nights as you can', FIELD.width / 2, 520);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(`Best score: ${game.best}   ·   An original game — no copied art, names or music`, FIELD.width / 2, 552);
}

function drawPaused(ctx, game) {
  ctx.fillStyle = 'rgba(8, 12, 20, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  panel(ctx, FIELD.width / 2 - 200, FIELD.height / 2 - 80, 400, 160);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText('Paused', FIELD.width / 2, FIELD.height / 2 - 22);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Press P to keep surviving', FIELD.width / 2, FIELD.height / 2 + 16);
  ctx.fillText('R — restart from day 1', FIELD.width / 2, FIELD.height / 2 + 44);
}

function drawGameOver(ctx, game) {
  const { player } = game;
  ctx.fillStyle = 'rgba(8, 6, 14, 0.66)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  panel(ctx, FIELD.width / 2 - 300, 150, 600, 380);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.danger;
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText('The hollow keeps you', FIELD.width / 2, 220);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText(`You survived ${player.daysSurvived} night${player.daysSurvived === 1 ? '' : 's'} and gathered ${player.gathered} things.`, FIELD.width / 2, 262);
  ctx.fillText(`${player.crafted} things built · ${player.wolvesBeaten} shades driven off · ${player.rabbitsCaught} rabbits caught.`, FIELD.width / 2, 292);
  ctx.fillStyle = PALETTE.accent;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(`Score ${player.score}`, FIELD.width / 2, 342);
  ctx.fillStyle = game.best > 0 && player.score >= game.best ? PALETTE.accent : PALETTE.muted;
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText(player.score >= game.best && player.score > 0 ? 'A new best — the lantern burns brighter.' : `Best score ${game.best}`, FIELD.width / 2, 374);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillText('Press R to try again — dawn always comes back', FIELD.width / 2, 432);
}
