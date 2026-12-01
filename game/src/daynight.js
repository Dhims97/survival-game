// Emberhollow — the day-night clock: the rhythm that decides what is safe.
// Day is for gathering, dusk is the warning, night belongs to the shades.
// Surviving a night earns a new day — and a harder night after it.
import { DAY_LENGTH, SCORE } from './config.js';
import { phaseOf, spawnFloater, setMessage } from './world.js';
import { spawnNightWolves } from './creatures.js';

export function stepDayNight(game, dt) {
  const { world, player } = game;
  const before = phaseOf(world);
  world.dayT += dt / DAY_LENGTH;
  if (world.dayT >= 1) {
    world.dayT -= 1;
    world.day += 1;
    player.daysSurvived = world.day - 1;
    player.score += SCORE.perDay;
    spawnFloater(world, player.x, player.y - 46, `Day ${world.day} — you survived the night! +${SCORE.perDay}`, '#ffd23c');
    game.audio.dawn();
  }
  const after = phaseOf(world);
  if (before !== after) {
    if (after === 'dusk') {
      setMessage(world, 'Dusk falls — gather what you need, the shades are coming.');
      game.audio.dusk();
    }
    if (after === 'night') {
      const count = spawnNightWolves(game);
      setMessage(world, `Night ${world.day} — ${count} shade wolves are hunting!`);
      world.shake = 0.4;
      game.audio.night();
    }
    if (after === 'dawn') {
      setMessage(world, `Dawn breaks over the hollow. Day ${world.day} begins.`);
    }
  }
}

/** Short label for the HUD clock: "Day 2 · Night" plus a 0..1 dial position. */
export function clockLabel(world) {
  return { day: world.day, phase: phaseOf(world), t: world.dayT };
}
