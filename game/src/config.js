// Sunnypatch Garden — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Days in a season, seasons in a game, and the coin target for a golden harvest. */
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const DAYS_PER_SEASON = 5;
export const TOTAL_DAYS = SEASONS.length * DAYS_PER_SEASON;
export const COIN_TARGET = 500;

/** The garden: 4 beds of 6 plots each. */
export const GARDEN = {
  beds: 4,
  plotsPerBed: 6,
  plotWidth: 118,
  plotHeight: 84,
  plotGapX: 14,
  plotGapY: 16,
  originX: 232,
  originY: 118,
};

/**
 * Crops, each with its own schedule and payoff. `growDays` is how many watered
 * dawns it needs to ripen; `favourite` is the season where it grows twice as
 * fast and sells for half as much again. Winter is harsh: only Emberpepper
 * loves it, so the last season forces a real choice about what to plant.
 */
export const CROPS = [
  { id: 'sunberry', name: 'Sunberry', key: '1', seedCost: 3, sell: 8, growDays: 2, favourite: 'Summer', colour: '#f2b705', leaf: '#3f9e4d', seedStart: 4 },
  { id: 'cloudcarrot', name: 'Cloudcarrot', key: '2', seedCost: 5, sell: 14, growDays: 3, favourite: 'Autumn', colour: '#e8702a', leaf: '#57a773', seedStart: 3 },
  { id: 'moonmelon', name: 'Moonmelon', key: '3', seedCost: 10, sell: 32, growDays: 5, favourite: 'Spring', colour: '#2ec4b6', leaf: '#2f7d5b', seedStart: 2 },
  { id: 'emberpepper', name: 'Emberpepper', key: '4', seedCost: 8, sell: 24, growDays: 4, favourite: 'Winter', colour: '#d7263d', leaf: '#4c956c', seedStart: 1 },
];

/** Water: what one splash adds, what a plot loses overnight, and the can's size. */
export const WATER = {
  splash: 60,
  nightlyLoss: 25,
  canCapacity: 6,
  growthNeeds: 30,
};

/** A weed may sprout on an empty plot at dawn; clearing it is one click. */
export const WEED_CHANCE = 0.12;

/** Starting purse. */
export const START_COINS = 20;

/** Where the best harvest is kept between visits (this browser only). */
export const BEST_KEY = 'sunnypatch-garden.best';

export const PALETTE = {
  backdrop: '#20301f',
  skyTop: '#aee3f5',
  skyBottom: '#e8f7d9',
  soil: '#6b4a2f',
  soilDark: '#54371f',
  soilWet: '#4a2f1c',
  furrow: '#7d5a3a',
  bedEdge: '#8a6b45',
  panel: '#fff8e7',
  panelEdge: '#d9c49a',
  text: '#2e3a24',
  muted: '#6b7a5e',
  coin: '#f2b705',
  water: '#3fa7d6',
  weed: '#5c8a3a',
  cursor: '#ffffff',
  night: 'rgba(16, 24, 64, 0.28)',
};

/** Season tints for the sky, so the calendar on screen matches the field. */
export const SEASON_SKY = {
  Spring: ['#b8e6a3', '#fdf6d8'],
  Summer: ['#8fd0f0', '#fef3c7'],
  Autumn: ['#f2c184', '#fbeed3'],
  Winter: ['#b9c8e8', '#eef2f8'],
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
