// Emberhollow — every tuning number, colour and recipe in one place.
// The playfield is a fixed 1280x720 logical view into a larger world; the
// renderer scales it to the window, so no rule below depends on screen size.
export const FIELD = { width: 1280, height: 720 };
export const WORLD = { width: 2560, height: 1600 };

/** Fixed simulation step, in seconds: 60 updates a second whatever the display rate. */
export const STEP = 1 / 60;

/** One full day-night cycle, in seconds. Dawn 20 / day 70 / dusk 20 / night 70. */
export const DAY_LENGTH = 180;
export const PHASES = [
  { name: 'dawn', from: 0.0, to: 0.11, light: 0.75 },
  { name: 'day', from: 0.11, to: 0.5, light: 1.0 },
  { name: 'dusk', from: 0.5, to: 0.61, light: 0.55 },
  { name: 'night', from: 0.61, to: 1.0, light: 0.22 },
];

export const PLAYER = {
  radius: 16,
  speed: 205,
  sprintMultiplier: 1.45,
  reach: 78,
  swingSeconds: 0.32,
  maxHealth: 100,
  maxHunger: 100,
  maxWarmth: 100,
  /** Hunger drained per second while walking; sprinting drains faster. */
  hungerDrain: 0.42,
  hungerSprintDrain: 0.75,
  /** Warmth drained per second at night, regained near fire or by day. */
  warmthNightDrain: 1.1,
  warmthFireGain: 6,
  warmthDayGain: 1.2,
  starveDamage: 2.2,
  freezeDamage: 1.6,
};

export const GATHER = {
  treeHits: 3,
  treeWood: 3,
  rockHits: 3,
  rockStone: 3,
  bushBerries: 4,
  bushRegrowSeconds: 45,
  tuftFiber: 2,
  tuftRegrowSeconds: 30,
};

export const RECIPES = {
  torch: {
    label: 'Torch', key: '1', cost: { wood: 2, fiber: 1 },
    description: 'Carried light. Pushes the dark back and keeps you warm.',
  },
  campfire: {
    label: 'Campfire', key: '2', cost: { wood: 5, stone: 3 },
    description: 'A ring of stones and flame. Shades will not come near it. Cook meat beside it.',
  },
  wall: {
    label: 'Palisade Wall', key: '3', cost: { wood: 4 },
    description: 'A stout wooden wall. Shades chew through it, but it buys you time.',
  },
  snare: {
    label: 'Snare', key: '4', cost: { wood: 1, fiber: 2 },
    description: 'A loop of cord that catches a rabbit while you do other things.',
  },
};

export const BUILD = {
  campfireLight: 260,
  campfireSafeRadius: 200,
  torchLight: 170,
  wallHealth: 60,
  snareCatchSeconds: 25,
  cookSeconds: 3,
};

export const WOLF = {
  radius: 15,
  speed: 132,
  health: 3,
  damage: 9,
  attackSeconds: 0.9,
  /** Wolves spawned per night: 2 + this many per day survived. */
  basePerNight: 2,
  perDay: 1,
  /** How close a wolf must be to a campfire before it refuses to approach. */
  fireFear: 190,
};

export const RABBIT = {
  radius: 9,
  speed: 150,
  fleeRadius: 130,
};

export const FOOD = {
  berryHunger: 15,
  rawMeatHunger: 10,
  cookedMeatHunger: 42,
  cookedMeatHeal: 10,
};

export const SCORE = {
  perDay: 1000,
  perGather: 10,
  perCraft: 50,
  perWolf: 150,
  perRabbit: 40,
};

export const PALETTE = {
  grass: '#5d7a3f',
  grassDark: '#4a6334',
  grassLight: '#74914f',
  dirt: '#8a6b45',
  dirtDark: '#6e5436',
  pine: '#2e5233',
  pineDark: '#234028',
  pineLight: '#3f6b44',
  oak: '#4d7a35',
  oakLight: '#6a9a48',
  trunk: '#6b4a2f',
  rock: '#8d8d94',
  rockDark: '#6e6e75',
  berry: '#c94f6d',
  berryBush: '#3f6b34',
  water: '#3f6d8e',
  waterDark: '#2f5570',
  waterLight: '#5d8aa8',
  sand: '#c2a878',
  player: '#e8b64c',
  playerDark: '#8a5a2e',
  cloak: '#7a4a8a',
  wolf: '#3a3f4a',
  wolfDark: '#262a33',
  wolfEye: '#ff5340',
  rabbit: '#cbb9a0',
  fire: '#ff9a3c',
  fireCore: '#ffd23c',
  ember: '#ff6b2c',
  panel: '#1e2418',
  panelEdge: '#4a5a3a',
  text: '#f2edda',
  muted: '#b8b89a',
  accent: '#f2c94c',
  danger: '#e5534b',
  ok: '#7dc383',
  nightOverlay: '#0a1226',
  duskOverlay: '#2a1a3a',
  rain: '#9ab8d0',
  snow: '#e8f0f8',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const BEST_KEY = 'emberhollow.best';
export const GAME_NAME = 'Emberhollow';
