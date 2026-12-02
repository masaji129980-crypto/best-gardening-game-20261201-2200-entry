// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The game moves between five screens: title,
// play, paused, the dawn report after a day ends, and the season's end.
// Water droplets are the only animation: a short burst when the can splashes.
//
// ?seed=N fixes the garden's weeds and weather. ?shot=start|play|end (with
// &seed=N) stages that scene instead of running the loop, paints it twice and
// sets window.__shotReady for a screenshot.
import { BEST_KEY, CROPS, GARDEN, STEP } from './config.js';
import { createRandom } from './random.js';
import { createGarden, EVENT_BUY, EVENT_DAY, EVENT_HARVEST, EVENT_OVER, EVENT_PLANT, EVENT_REFILL, EVENT_WATER, EVENT_WEED, plotAt, plotRect } from './garden.js';
import { ACTION_CONFIRM, ACTION_END_DAY, ACTION_MUTE, ACTION_PAUSE, ACTION_REFILL, ACTION_WATER, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_DAWN, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;
/** How long a watering burst lasts, in seconds. */
const WATER_BURST = 0.6;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const garden = createGarden(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();
const particles = [];
let watering = 0;

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, garden);
  let painted = 0;
  function paint() {
    renderer.draw(garden.state, scene.screen, { best: scene.best, watering: false, particles: [] });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and each harvest.
  function announce(message) {
    status.textContent = message;
  }

  function splashParticles() {
    const { state } = garden;
    const rect = plotRect(state.cursor.bed, state.cursor.plot);
    for (let index = 0; index < 14; index += 1) {
      particles.push({
        x: rect.x + 20 + Math.random() * (rect.width - 40),
        y: rect.y + 20 + Math.random() * (rect.height - 40),
        vy: 60 + Math.random() * 90,
        size: 2 + Math.random() * 3,
        life: 1,
      });
    }
  }

  function playSoundFor(events) {
    if (events & EVENT_PLANT) audio.plant();
    else if (events & EVENT_WATER) { audio.water(); watering = WATER_BURST; splashParticles(); }
    else if (events & EVENT_HARVEST) audio.harvest();
    else if (events & EVENT_BUY) audio.buy();
    else if (events & EVENT_WEED) audio.weed();
    else if (events & EVENT_REFILL) audio.refill();
    else if (events & EVENT_DAY) audio.day();
    else if (events === 0) audio.error();
  }

  function startGame() {
    garden.reset();
    particles.length = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Plant seeds, water them, harvest the ripe crops.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (garden.state.coinsEarned > best) {
      best = garden.state.coinsEarned;
      saveBest(best);
    }
    announce(`The season ends. You earned ${garden.state.coinsEarned} coins. Best ${best}.`);
  }

  function endDay() {
    const events = garden.endDay();
    playSoundFor(events);
    if (events & EVENT_OVER) endGame();
    else {
      screen = SCREEN_DAWN;
      announce(`Day ${garden.state.day} dawns. ${garden.state.lastDawn.join(' ')}`);
    }
  }

  function moveCursor(dx, dy) {
    const { state } = garden;
    state.cursor.plot = Math.min(GARDEN.plotsPerBed - 1, Math.max(0, state.cursor.plot + dx));
    state.cursor.bed = Math.min(GARDEN.beds - 1, Math.max(0, state.cursor.bed + dy));
  }

  function clickAt(x, y) {
    const { state } = garden;
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
      startGame();
      return;
    }
    if (screen === SCREEN_DAWN) {
      screen = SCREEN_PLAY;
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    const ui = renderer.hitUI(x, y);
    if (ui !== null) {
      if (ui.kind === 'seed') {
        if (state.selected === ui.index) playSoundFor(garden.buySeed(ui.index));
        else {
          state.selected = ui.index;
          state.message = `${CROPS[ui.index].name} selected — click a plot to plant. Click again to buy.`;
        }
      } else if (ui.kind === 'well') playSoundFor(garden.refillCan());
      else if (ui.kind === 'end-day') endDay();
      return;
    }
    const cell = plotAt(x, y);
    if (cell !== null) {
      state.cursor = cell;
      playSoundFor(garden.act());
    }
  }

  const input = createInput(canvas, (cx, cy) => renderer.toLogical(cx, cy), {
    onPoint(x, y) { clickAt(x, y); },
    onSelect(index) {
      if (screen !== SCREEN_PLAY) return;
      garden.state.selected = index;
      garden.state.message = `${CROPS[index].name} selected — click a plot to plant.`;
    },
  });

  function handleActions() {
    const actions = input.takeActions();
    for (const move of input.takeMoves()) {
      if (screen === SCREEN_PLAY) moveCursor(move.dx, move.dy);
    }
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      garden.state.message = muted ? 'Sound off.' : 'Sound on.';
    }
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
      if (actions & ACTION_CONFIRM) startGame();
      return;
    }
    if (screen === SCREEN_DAWN) {
      if (actions & (ACTION_CONFIRM | ACTION_END_DAY)) screen = SCREEN_PLAY;
      return;
    }
    if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    } else if (screen === SCREEN_PLAY) {
      if (actions & ACTION_END_DAY) endDay();
      else if (actions & ACTION_REFILL) playSoundFor(garden.refillCan());
      else if (actions & ACTION_WATER) playSoundFor(garden.water());
      else if (actions & ACTION_CONFIRM) playSoundFor(garden.act());
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP) accumulator -= STEP;
    } else {
      accumulator = 0;
    }
    // Droplets fall and fade.
    for (let index = particles.length - 1; index >= 0; index -= 1) {
      const p = particles[index];
      p.y += p.vy * STEP;
      p.life -= STEP * 1.6;
      if (p.life <= 0) particles.splice(index, 1);
    }
    if (watering > 0) watering = Math.max(0, watering - STEP);
    renderer.draw(garden.state, screen, { best, watering: watering > 0, particles, dawnLines: garden.state.lastDawn });
  }

  // Leaving the tab pauses a running game rather than letting a day end unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Sunnypatch Garden. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
