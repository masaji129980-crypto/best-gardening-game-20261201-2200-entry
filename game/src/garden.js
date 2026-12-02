// Sunnypatch Garden's rules and state, with no drawing and no browser in it:
// plots and beds, seeds and coins, water and soil, seasons and the day's end.
// Every action returns whether it worked and says why in state.message, so
// the loop can play a sound and the screen can show the reason.
import { CROPS, DAYS_PER_SEASON, GARDEN, SEASONS, START_COINS, TOTAL_DAYS, WATER, WEED_CHANCE } from './config.js';

export const EVENT_PLANT = 1;
export const EVENT_WATER = 2;
export const EVENT_HARVEST = 4;
export const EVENT_DAY = 8;
export const EVENT_OVER = 16;
export const EVENT_WEED = 32;
export const EVENT_BUY = 64;
export const EVENT_REFILL = 128;

export function seasonOf(day) {
  return SEASONS[Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON))];
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export function plotRect(bed, plot) {
  return {
    x: GARDEN.originX + plot * (GARDEN.plotWidth + GARDEN.plotGapX),
    y: GARDEN.originY + bed * (GARDEN.plotHeight + GARDEN.plotGapY),
    width: GARDEN.plotWidth,
    height: GARDEN.plotHeight,
  };
}

export function plotAt(x, y) {
  for (let bed = 0; bed < GARDEN.beds; bed += 1) {
    for (let plot = 0; plot < GARDEN.plotsPerBed; plot += 1) {
      const r = plotRect(bed, plot);
      if (x >= r.x && x < r.x + r.width && y >= r.y && y < r.y + r.height) return { bed, plot };
    }
  }
  return null;
}

export function createGarden(random) {
  const plots = [];
  for (let index = 0; index < GARDEN.beds * GARDEN.plotsPerBed; index += 1) {
    plots.push({ crop: -1, growth: 0, moisture: 0, weed: false });
  }
  const seeds = {};
  const harvested = {};
  for (const crop of CROPS) {
    seeds[crop.id] = crop.seedStart;
    harvested[crop.id] = 0;
  }
  const state = {
    day: 1,
    coins: START_COINS,
    coinsEarned: 0,
    seeds,
    harvested,
    can: WATER.canCapacity,
    selected: 0,
    cursor: { bed: 0, plot: 0 },
    plots,
    message: 'Welcome to Sunnypatch Garden!',
    over: false,
    lastDawn: [],
  };

  function plotAtCursor() {
    return state.plots[state.cursor.bed * GARDEN.plotsPerBed + state.cursor.plot];
  }

  function reset() {
    state.day = 1;
    state.coins = START_COINS;
    state.coinsEarned = 0;
    state.can = WATER.canCapacity;
    state.selected = 0;
    state.cursor = { bed: 0, plot: 0 };
    state.message = 'Welcome to Sunnypatch Garden!';
    state.over = false;
    state.lastDawn = [];
    for (const crop of CROPS) {
      state.seeds[crop.id] = crop.seedStart;
      state.harvested[crop.id] = 0;
    }
    for (const plot of state.plots) {
      plot.crop = -1;
      plot.growth = 0;
      plot.moisture = 0;
      plot.weed = false;
    }
  }

  function isMature(plot) {
    return plot.crop >= 0 && plot.growth >= 1;
  }

  function sellPrice(cropIndex) {
    const crop = CROPS[cropIndex];
    return seasonOf(state.day) === crop.favourite ? Math.round(crop.sell * 1.5) : crop.sell;
  }

  /** Plant the selected seed in the cursor plot. */
  function plant() {
    const plot = plotAtCursor();
    const crop = CROPS[state.selected];
    if (plot.weed) {
      state.message = 'Clear the weed first!';
      return 0;
    }
    if (plot.crop >= 0) {
      state.message = isMature(plot) ? 'Ready to harvest — click it!' : 'Something is already growing here.';
      return 0;
    }
    if (state.seeds[crop.id] <= 0) {
      state.message = `No ${crop.name} seeds left — buy more in the shop.`;
      return 0;
    }
    state.seeds[crop.id] -= 1;
    plot.crop = state.selected;
    plot.growth = 0;
    plot.moisture = Math.max(plot.moisture, 20);
    state.message = `Planted ${crop.name}. Water it so it grows!`;
    return EVENT_PLANT;
  }

  /** Splash the watering can on the cursor plot. */
  function water() {
    const plot = plotAtCursor();
    if (state.can <= 0) {
      state.message = 'The can is empty — refill at the well (R).';
      return 0;
    }
    if (plot.crop < 0 && !plot.weed) {
      state.message = 'Nothing to water here — plant a seed first.';
      return 0;
    }
    state.can -= 1;
    plot.moisture = Math.min(100, plot.moisture + WATER.splash);
    state.message = plot.weed ? 'Watered the weed? It loves that. Clear it instead!' : 'Splish! The soil drinks it in.';
    return EVENT_WATER;
  }

  /** Pick a ripe crop from the cursor plot. */
  function harvest() {
    const plot = plotAtCursor();
    if (plot.crop < 0) {
      state.message = 'Nothing to pick here.';
      return 0;
    }
    if (!isMature(plot)) {
      const crop = CROPS[plot.crop];
      state.message = `${crop.name} is still growing (${Math.floor(plot.growth * 100)}%).`;
      return 0;
    }
    const crop = CROPS[plot.crop];
    const price = sellPrice(plot.crop);
    state.coins += price;
    state.coinsEarned += price;
    state.harvested[crop.id] += 1;
    plot.crop = -1;
    plot.growth = 0;
    state.message = `Harvested ${crop.name} for ${price} coins!`;
    return EVENT_HARVEST;
  }

  /** Pull the weed out of the cursor plot. */
  function clearWeed() {
    const plot = plotAtCursor();
    if (!plot.weed) return 0;
    plot.weed = false;
    state.message = 'Weed cleared. The bed is ready again.';
    return EVENT_WEED;
  }

  /** Buy one seed of the given crop, when the purse allows. */
  function buySeed(cropIndex) {
    const crop = CROPS[cropIndex];
    if (state.coins < crop.seedCost) {
      state.message = `Not enough coins for a ${crop.name} seed (${crop.seedCost}).`;
      return 0;
    }
    state.coins -= crop.seedCost;
    state.seeds[crop.id] += 1;
    state.selected = cropIndex;
    state.message = `Bought a ${crop.name} seed for ${crop.seedCost} coins.`;
    return EVENT_BUY;
  }

  /** Fill the can at the well, free of charge. */
  function refillCan() {
    if (state.can >= WATER.canCapacity) {
      state.message = 'The can is already full.';
      return 0;
    }
    state.can = WATER.canCapacity;
    state.message = 'Can refilled at the well. Splish splash!';
    return EVENT_REFILL;
  }

  /**
   * End the day: every watered crop grows toward ripe (twice as fast in its
   * favourite season), the soil dries a little, and a weed may sprout on an
   * empty bed. Returns EVENT_DAY, or EVENT_DAY | EVENT_OVER on the last day.
   */
  function endDay() {
    if (state.over) return 0;
    const dawn = [];
    const season = seasonOf(state.day);
    for (const plot of state.plots) {
      if (plot.crop >= 0 && !isMature(plot)) {
        if (plot.moisture >= WATER.growthNeeds) {
          const crop = CROPS[plot.crop];
          const boost = season === crop.favourite ? 2 : 1;
          plot.growth = Math.min(1, plot.growth + boost / crop.growDays);
          if (isMature(plot)) dawn.push(`${crop.name} ripened!`);
        } else {
          dawn.push('A thirsty crop stayed put — water it.');
        }
      }
      plot.moisture = Math.max(0, plot.moisture - WATER.nightlyLoss);
      if (plot.crop < 0 && !plot.weed && random() < WEED_CHANCE) {
        plot.weed = true;
        dawn.push('A weed sprouted overnight.');
      }
    }
    state.lastDawn = [...new Set(dawn)].slice(0, 3);
    state.can = WATER.canCapacity;
    state.day += 1;
    if (state.day > TOTAL_DAYS) {
      state.over = true;
      state.message = 'The last season ends. What a harvest!';
      return EVENT_DAY | EVENT_OVER;
    }
    state.message = `Day ${state.day} of ${seasonOf(state.day)} — the garden wakes up.`;
    return EVENT_DAY;
  }

  /** The one action the cursor plot wants: clear, harvest, plant, or water. */
  function act() {
    const plot = plotAtCursor();
    if (plot.weed) return clearWeed();
    if (isMature(plot)) return harvest();
    if (plot.crop >= 0) return water();
    return plant();
  }

  reset();
  return { state, reset, plant, water, harvest, clearWeed, buySeed, refillCan, endDay, act, isMature, sellPrice };
}
