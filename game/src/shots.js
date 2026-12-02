// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh garden for a fixed number of days, steered by a
// simple autopilot (harvest the ripe, plant the season's favourite where a
// seed is spare, water everything thirsty), so each frame is what a real game
// looks like and the same seed always gives the same frame.
import { CROPS, GARDEN } from './config.js';
import { seasonOf } from './garden.js';
import { SCREEN_DAWN, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_DAYS = 2;
const PLAY_DAY = 8;
const TOTAL_PLOTS = GARDEN.beds * GARDEN.plotsPerBed;

function setCursor(state, index) {
  state.cursor = { bed: Math.floor(index / GARDEN.plotsPerBed), plot: index % GARDEN.plotsPerBed };
}

/** Pick the best seed for a plot: the season's favourite when one is spare, else rotate. */
function chooseSeed(garden, index) {
  const { state } = garden;
  const season = seasonOf(state.day);
  const favourite = CROPS.findIndex((crop) => crop.favourite === season);
  if (favourite >= 0 && state.seeds[CROPS[favourite].id] > 0) return favourite;
  for (let offset = 0; offset < CROPS.length; offset += 1) {
    const candidate = (index + state.day + offset) % CROPS.length;
    if (state.seeds[CROPS[candidate].id] > 0) return candidate;
  }
  return -1;
}

/** One full day of gardening, the way a keen player would spend it. */
function autopilotDay(garden) {
  const { state } = garden;
  // Stock up first: a gardener with no seeds plants nothing.
  for (let cropIndex = 0; cropIndex < CROPS.length; cropIndex += 1) {
    const crop = CROPS[cropIndex];
    while (state.seeds[crop.id] < 4 && state.coins >= crop.seedCost + 5) garden.buySeed(cropIndex);
  }
  for (let index = 0; index < TOTAL_PLOTS; index += 1) {
    setCursor(state, index);
    const plot = state.plots[index];
    if (plot.weed) garden.clearWeed();
    else if (garden.isMature(plot)) garden.harvest();
  }
  for (let index = 0; index < TOTAL_PLOTS; index += 1) {
    setCursor(state, index);
    const plot = state.plots[index];
    if (plot.crop < 0 && !plot.weed) {
      const seed = chooseSeed(garden, index);
      if (seed >= 0) {
        state.selected = seed;
        garden.plant();
      }
    }
  }
  for (let index = 0; index < TOTAL_PLOTS; index += 1) {
    setCursor(state, index);
    const plot = state.plots[index];
    if (plot.crop >= 0 && plot.moisture < 60) {
      if (state.can <= 0) garden.refillCan();
      garden.water();
    }
  }
  garden.endDay();
}

/** Park the gardener beside a ripe crop, can in hand, for the play shot. */
function parkBesideRipe(garden) {
  const { state } = garden;
  for (let index = 0; index < TOTAL_PLOTS; index += 1) {
    if (garden.isMature(state.plots[index])) {
      setCursor(state, index);
      return;
    }
  }
  setCursor(state, 7);
}

/**
 * Set `garden` to the named scene (start, play or end; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, garden) {
  const { state } = garden;
  garden.reset();
  if (name !== 'play' && name !== 'end') {
    for (let day = 0; day < START_DAYS; day += 1) autopilotDay(garden);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'end') {
    while (!state.over) autopilotDay(garden);
    return { screen: SCREEN_OVER, best: state.coinsEarned };
  }
  while (state.day < PLAY_DAY && !state.over) autopilotDay(garden);
  // One more morning of work on the play day itself, so the shot shows fresh
  // sprouts beside half-grown plants and ripe ones ready to pick.
  autopilotDay(garden);
  // Undo the day-end that autopilotDay did, so the frame is mid-day: the
  // garden keeps the day's planting and watering, the calendar still says
  // the play day, and the gardener is out in the beds.
  state.day = PLAY_DAY;
  state.over = false;
  state.message = `Day ${PLAY_DAY} of ${seasonOf(PLAY_DAY)} — the garden is in full leaf.`;
  parkBesideRipe(garden);
  return { screen: SCREEN_PLAY, best: state.coinsEarned };
}
