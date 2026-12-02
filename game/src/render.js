// Drawing only: the garden's state and the current screen in, pixels out. The
// 1280x720 playfield is scaled to fit the window and centred, the margin
// filled with the backdrop colour. Everything is drawn in code — flat shapes,
// canvas text and a little geometry — so the game loads no image at all.
import { COIN_TARGET, CROPS, FIELD, FONT, GARDEN, PALETTE, SEASONS, SEASON_SKY, TOTAL_DAYS, WATER } from './config.js';
import { dayInSeason, plotRect, seasonOf } from './garden.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_DAWN = 'dawn';

const HUD_H = 56;
const LEFT = { x: 8, y: 64, w: 208, h: 640 };
const RIGHT = { x: 1024, y: 64, w: 248, h: 640 };
const MSG = { x: 232, y: 516, w: 778, h: 44 };
const HINTS = { x: 232, y: 572, w: 778, h: 36 };
const PANEL = { width: 620, top: 150, line: 32, bottom: 76 };

function stageOf(plot) {
  if (plot.crop < 0) return -1;
  if (plot.growth >= 1) return 4;
  if (plot.growth >= 0.75) return 3;
  if (plot.growth >= 0.5) return 2;
  if (plot.growth >= 0.25) return 1;
  return 0;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function toLogical(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * FIELD.width,
      y: ((clientY - rect.top) / rect.height) * FIELD.height,
    };
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, weight) {
    const key = `${size}|${weight || ''}`;
    if (!fonts.has(key)) fonts.set(key, `${weight ? weight + ' ' : ''}${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align || 'left';
    context.fillText(value, x, y);
  }

  function roundRect(x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
  }

  function panelBox(x, y, w, h) {
    roundRect(x, y, w, h, 10);
    context.fillStyle = PALETTE.panel;
    context.fill();
    context.lineWidth = 2;
    context.strokeStyle = PALETTE.panelEdge;
    context.stroke();
  }

  function drawSky(season) {
    const sky = SEASON_SKY[season];
    const gradient = context.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, sky[0]);
    gradient.addColorStop(1, sky[1]);
    context.fillStyle = gradient;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // A lazy sun and two drifting clouds, placed by the day so they never repeat alike.
    context.fillStyle = '#fff3b0';
    context.beginPath();
    context.arc(955, 84, 26, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = 'rgba(255,255,255,0.85)';
    for (const [cx, cy, s] of [[180, 84, 1], [640, 66, 0.8], [860, 96, 0.7]]) {
      context.beginPath();
      context.ellipse(cx, cy, 46 * s, 14 * s, 0, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawHud(state) {
    context.fillStyle = 'rgba(46, 58, 36, 0.85)';
    context.fillRect(0, 0, FIELD.width, HUD_H);
    context.textBaseline = 'top';
    text('☀ Sunnypatch Garden', 16, 12, 26, '#fdf6d8', 'left', 'bold');
    text(`Coins: ${state.coins}`, 330, 14, 24, PALETTE.coin, 'left', 'bold');
    const season = seasonOf(state.day);
    const shownDay = Math.min(state.day, TOTAL_DAYS);
    text(`Day ${shownDay}/${TOTAL_DAYS} · ${season} ${dayInSeason(shownDay)}/5`, 560, 14, 24, '#eef1f5', 'left');
    const goal = Math.min(1, state.coinsEarned / COIN_TARGET);
    context.fillStyle = '#3a4a2e';
    roundRect(920, 16, 200, 20, 10);
    context.fill();
    context.fillStyle = PALETTE.coin;
    const fillWidth = Math.max(8, 200 * goal);
    roundRect(920, 16, fillWidth, 20, Math.min(10, fillWidth / 2));
    context.fill();
    text(`Goal ${state.coinsEarned}/${COIN_TARGET}`, 1268, 14, 20, '#eef1f5', 'right');
  }

  function seedCardRect(index) {
    return { x: LEFT.x + 10, y: LEFT.y + 34 + index * 102, w: LEFT.w - 20, h: 96 };
  }

  function drawSeedShop(state) {
    panelBox(LEFT.x, LEFT.y, LEFT.w, 452);
    context.textBaseline = 'top';
    text('Seed Shop', LEFT.x + 14, LEFT.y + 8, 20, PALETTE.text, 'left', 'bold');
    for (let index = 0; index < CROPS.length; index += 1) {
      const crop = CROPS[index];
      const r = seedCardRect(index);
      const selected = state.selected === index;
      roundRect(r.x, r.y, r.w, r.h, 8);
      context.fillStyle = selected ? '#fff3c4' : '#f7efdc';
      context.fill();
      context.lineWidth = selected ? 3 : 1;
      context.strokeStyle = selected ? PALETTE.coin : PALETTE.panelEdge;
      context.stroke();
      drawCropIcon(crop, r.x + 26, r.y + 50, 1.1, 4);
      text(`${crop.key} · ${crop.name}`, r.x + 52, r.y + 8, 16, PALETTE.text, 'left', 'bold');
      text(`${crop.growDays}d · ${crop.seedCost}c · sells ${crop.sell}c`, r.x + 52, r.y + 30, 15, PALETTE.muted, 'left');
      text(`♥ ${crop.favourite}`, r.x + 52, r.y + 50, 15, '#b3541e', 'left');
      text(`Seeds: ${state.seeds[crop.id]}`, r.x + 52, r.y + 70, 16, PALETTE.text, 'left', 'bold');
    }
    // Watering can gauge and the well.
    const canY = LEFT.y + 466;
    panelBox(LEFT.x, canY, LEFT.w, 86);
    text('Watering Can', LEFT.x + 14, canY + 8, 18, PALETTE.text, 'left', 'bold');
    for (let drop = 0; drop < WATER.canCapacity; drop += 1) {
      context.fillStyle = drop < state.can ? PALETTE.water : '#cfd8c2';
      context.beginPath();
      context.arc(LEFT.x + 26 + drop * 30, canY + 52, 10, 0, Math.PI * 2);
      context.fill();
    }
    text('Click the well (R) to refill', LEFT.x + 14, canY + 66, 13, PALETTE.muted, 'left');
    const wellY = LEFT.y + 566;
    panelBox(LEFT.x, wellY, LEFT.w, 74);
    text('The Well — refill free', LEFT.x + 14, wellY + 10, 17, PALETTE.text, 'left', 'bold');
    text('Press R or click here', LEFT.x + 14, wellY + 38, 14, PALETTE.muted, 'left');
  }

  function calendarRect(seasonIndex, dayIndex) {
    return { x: RIGHT.x + 48 + dayIndex * 36, y: RIGHT.y + 96 + seasonIndex * 30, w: 32, h: 24 };
  }

  function drawRightPanel(state) {
    panelBox(RIGHT.x, RIGHT.y, RIGHT.w, 640);
    context.textBaseline = 'top';
    text("Season's Calendar", RIGHT.x + 14, RIGHT.y + 8, 20, PALETTE.text, 'left', 'bold');
    for (let s = 0; s < SEASONS.length; s += 1) {
      const season = SEASONS[s];
      text(season.slice(0, 3), RIGHT.x + 12, RIGHT.y + 100 + s * 30, 14, PALETTE.muted, 'left', 'bold');
      for (let d = 0; d < 5; d += 1) {
        const r = calendarRect(s, d);
        const dayNumber = s * 5 + d + 1;
        const shownDay = Math.min(state.day, TOTAL_DAYS);
        const isToday = shownDay === dayNumber;
        const isPast = shownDay > dayNumber;
        roundRect(r.x, r.y, r.w, r.h, 5);
        context.fillStyle = isToday ? PALETTE.coin : isPast ? '#d9e2c8' : '#f2ecd8';
        context.fill();
        context.lineWidth = isToday ? 2 : 1;
        context.strokeStyle = isToday ? '#8a6d00' : PALETTE.panelEdge;
        context.stroke();
        text(String(d + 1), r.x + r.w / 2, r.y + 4, 14, PALETTE.text, 'center');
      }
    }
    // Favourite-season reminder.
    const fav = CROPS[state.selected];
    text(`♥ ${fav.name} loves ${fav.favourite}:`, RIGHT.x + 14, RIGHT.y + 228, 15, '#b3541e', 'left');
    text('grows 2× faster, sells +50%.', RIGHT.x + 14, RIGHT.y + 250, 15, PALETTE.muted, 'left');

    // Harvest inventory.
    text('Harvest Basket', RIGHT.x + 14, RIGHT.y + 286, 20, PALETTE.text, 'left', 'bold');
    for (let index = 0; index < CROPS.length; index += 1) {
      const crop = CROPS[index];
      const y = RIGHT.y + 316 + index * 26;
      context.fillStyle = crop.colour;
      context.beginPath();
      context.arc(RIGHT.x + 24, y + 8, 7, 0, Math.PI * 2);
      context.fill();
      text(`${crop.name}: ${state.harvested[crop.id]} picked`, RIGHT.x + 40, y, 16, PALETTE.text, 'left');
    }

    // The plot under the gardener.
    const plot = state.plots[state.cursor.bed * GARDEN.plotsPerBed + state.cursor.plot];
    text('This Plot', RIGHT.x + 14, RIGHT.y + 430, 20, PALETTE.text, 'left', 'bold');
    let info = 'Empty soil — plant a seed!';
    if (plot.weed) info = 'A weed! Click to clear it.';
    else if (plot.crop >= 0) {
      const crop = CROPS[plot.crop];
      info = plot.growth >= 1 ? `${crop.name} is ripe — harvest!` : `${crop.name} · ${Math.floor(plot.growth * 100)}% grown`;
    }
    text(info, RIGHT.x + 14, RIGHT.y + 460, 15, PALETTE.text, 'left');
    text(`Water in soil: ${Math.round(plot.moisture)}%`, RIGHT.x + 14, RIGHT.y + 484, 15, PALETTE.muted, 'left');

    // End Day button.
    const endY = RIGHT.y + 524;
    roundRect(RIGHT.x + 14, endY, RIGHT.w - 28, 52, 10);
    context.fillStyle = '#3f9e4d';
    context.fill();
    text('☾ End Day  (E)', RIGHT.x + RIGHT.w / 2, endY + 14, 22, '#ffffff', 'center', 'bold');
    text('Overnight: crops grow, soil dries', RIGHT.x + 14, endY + 62, 13, PALETTE.muted, 'left');
  }

  /** One crop plant at (cx, baseY): stage 0 is a sprout, 4 is ripe and laden. */
  function drawCropIcon(crop, cx, baseY, scale, stage) {
    const s = scale;
    context.strokeStyle = crop.leaf;
    context.fillStyle = crop.leaf;
    context.lineWidth = 3 * s;
    if (stage === 0) {
      context.beginPath();
      context.moveTo(cx, baseY);
      context.quadraticCurveTo(cx - 6 * s, baseY - 10 * s, cx - 10 * s, baseY - 14 * s);
      context.moveTo(cx, baseY);
      context.quadraticCurveTo(cx + 6 * s, baseY - 10 * s, cx + 10 * s, baseY - 14 * s);
      context.stroke();
      return;
    }
    const height = [0, 16, 26, 34, 38][stage] * s;
    context.beginPath();
    context.moveTo(cx, baseY);
    context.lineTo(cx, baseY - height);
    context.stroke();
    // Leaves.
    for (const [lx, ly, flip] of [[-1, 0.45, -1], [1, 0.6, 1], [-1, 0.75, -1]]) {
      context.beginPath();
      context.ellipse(cx + lx * 9 * s, baseY - height * ly, 8 * s, 4 * s, flip * 0.6, 0, Math.PI * 2);
      context.fill();
    }
    // The fruit itself, drawn per crop so each is recognisable at a glance.
    context.fillStyle = crop.colour;
    if (stage >= 2) {
      if (crop.id === 'sunberry') {
        for (const [fx, fy, fr] of [[-8, -height - 2, 5], [6, -height - 6, 5], [0, -height + 4, 4]]) {
          context.beginPath();
          context.arc(cx + fx * s, baseY + fy * s, fr * s, 0, Math.PI * 2);
          context.fill();
        }
      } else if (crop.id === 'cloudcarrot') {
        context.beginPath();
        context.moveTo(cx - 7 * s, baseY - 2 * s);
        context.lineTo(cx + 7 * s, baseY - 2 * s);
        context.lineTo(cx, baseY + 12 * s);
        context.closePath();
        context.fill();
      } else if (crop.id === 'moonmelon') {
        context.beginPath();
        context.arc(cx, baseY - height * 0.4, 13 * s, 0, Math.PI * 2);
        context.fill();
        context.strokeStyle = '#1d7a6e';
        context.lineWidth = 2 * s;
        context.beginPath();
        context.arc(cx, baseY - height * 0.4, 8 * s, 0, Math.PI * 2);
        context.stroke();
      } else {
        for (const [fx, fy] of [[-9, -height * 0.5], [8, -height * 0.7], [0, -height * 0.35]]) {
          context.beginPath();
          context.ellipse(cx + fx * s, baseY + fy * s, 4 * s, 8 * s, fx * 0.05, 0, Math.PI * 2);
          context.fill();
        }
      }
    }
    if (stage === 4) {
      // A ripe sparkle.
      context.fillStyle = '#ffffff';
      context.font = `${Math.round(12 * s)}px ${FONT}`;
      context.textAlign = 'center';
      context.fillText('✦', cx + 14 * s, baseY - height - 6 * s);
    }
  }

  function drawWeed(cx, baseY, s) {
    context.strokeStyle = PALETTE.weed;
    context.lineWidth = 3 * s;
    for (const lean of [-10, 0, 10]) {
      context.beginPath();
      context.moveTo(cx, baseY);
      context.quadraticCurveTo(cx + lean * 0.4 * s, baseY - 14 * s, cx + lean * s, baseY - 26 * s);
      context.stroke();
    }
  }

  function drawGardener(x, baseY, watering) {
    const s = 1;
    // Straw hat.
    context.fillStyle = '#e8c85a';
    context.beginPath();
    context.ellipse(x, baseY - 52, 20, 6, 0, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.arc(x, baseY - 54, 11, Math.PI, 0);
    context.fill();
    // Head and overalls.
    context.fillStyle = '#f2c9a0';
    context.beginPath();
    context.arc(x, baseY - 44, 10, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#4a7fb5';
    roundRect(x - 11, baseY - 36, 22, 24, 6);
    context.fill();
    context.fillStyle = '#3a3a3a';
    context.fillRect(x - 9, baseY - 12, 7, 12);
    context.fillRect(x + 2, baseY - 12, 7, 12);
    // The watering can, held out in front.
    context.save();
    context.translate(x + 14, baseY - 28);
    context.rotate(watering ? -0.7 : -0.15);
    context.fillStyle = PALETTE.water;
    roundRect(-8, -8, 20, 14, 4);
    context.fill();
    context.fillStyle = '#2b7ba0';
    context.fillRect(10, -4, 12, 4);
    context.beginPath();
    context.arc(-10, -2, 5, 0, Math.PI * 2);
    context.strokeStyle = '#2b7ba0';
    context.lineWidth = 2;
    context.stroke();
    context.restore();
  }

  function drawBeds(state, watering) {
    context.textBaseline = 'top';
    text('The Beds — click a plot to plant, water or harvest', GARDEN.originX, 84, 20, PALETTE.text, 'left', 'bold');
    for (let bed = 0; bed < GARDEN.beds; bed += 1) {
      for (let plot = 0; plot < GARDEN.plotsPerBed; plot += 1) {
        const r = plotRect(bed, plot);
        const cell = state.plots[bed * GARDEN.plotsPerBed + plot];
        const isCursor = state.cursor.bed === bed && state.cursor.plot === plot;
        // Soil: darker the wetter it is.
        const wet = cell.moisture / 100;
        context.fillStyle = wet > 0.3 ? PALETTE.soilWet : PALETTE.soil;
        roundRect(r.x, r.y, r.width, r.height, 8);
        context.fill();
        context.strokeStyle = PALETTE.bedEdge;
        context.lineWidth = 2;
        context.stroke();
        // Furrows.
        context.strokeStyle = PALETTE.furrow;
        context.lineWidth = 2;
        for (const fy of [r.y + 22, r.y + 44, r.y + 66]) {
          context.beginPath();
          context.moveTo(r.x + 8, fy);
          context.lineTo(r.x + r.width - 8, fy);
          context.stroke();
        }
        // Dry soil pebbles, placed by the plot so they never move.
        if (cell.moisture < 15 && cell.crop < 0) {
          context.fillStyle = 'rgba(0,0,0,0.22)';
          for (const [px, py, pr] of [[26 + bed * 7, 20 + plot * 3, 3], [78 - plot * 5, 52, 2], [52 + bed * 3, 68 - plot * 2, 2]]) {
            context.beginPath();
            context.arc(r.x + px, r.y + py, pr, 0, Math.PI * 2);
            context.fill();
          }
        }
        const cx = r.x + r.width / 2;
        const baseY = r.y + r.height - 12;
        if (cell.weed) drawWeed(cx, baseY, 1);
        else if (cell.crop >= 0) drawCropIcon(CROPS[cell.crop], cx, baseY, 1, stageOf(cell));
        // Moisture droplet, drawn as a shape so it never depends on a font.
        if (cell.moisture >= WATER.growthNeeds) {
          context.fillStyle = PALETTE.water;
          context.beginPath();
          context.moveTo(r.x + 12, r.y + 6);
          context.quadraticCurveTo(r.x + 19, r.y + 14, r.x + 12, r.y + 19);
          context.quadraticCurveTo(r.x + 5, r.y + 14, r.x + 12, r.y + 6);
          context.fill();
        }
        // Cursor ring and the gardener standing on it, can in hand.
        if (isCursor) {
          context.strokeStyle = PALETTE.cursor;
          context.lineWidth = 3;
          roundRect(r.x - 3, r.y - 3, r.width + 6, r.height + 6, 10);
          context.stroke();
          drawGardener(r.x + 30, r.y + r.height + 2, watering && cell.crop >= 0);
        }
      }
    }
  }

  function drawMessage(state) {
    panelBox(MSG.x, MSG.y, MSG.w, MSG.h);
    context.textBaseline = 'top';
    text(state.message, MSG.x + 14, MSG.y + 12, 18, PALETTE.text, 'left');
  }

  function drawHints() {
    context.textBaseline = 'top';
    text('Arrows move · Space plant / water / harvest · W water · 1–4 seeds · E end day · R refill · P pause · M sound', HINTS.x, HINTS.y + 8, 15, PALETTE.text, 'left');
  }

  function drawParticles(particles) {
    for (const p of particles) {
      context.fillStyle = `rgba(63, 167, 214, ${Math.max(0, p.life)})`;
      context.beginPath();
      context.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawPanel(title, lines, prompt) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(32, 48, 31, 0.45)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panel;
    roundRect(x, y, PANEL.width, height, 14);
    context.fill();
    context.lineWidth = 3;
    context.strokeStyle = PALETTE.panelEdge;
    context.stroke();
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 78, 46, PALETTE.text, 'center', 'bold');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + PANEL.top + index * PANEL.line, 21, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 36, 22, '#3f9e4d', 'center', 'bold');
  }

  const TITLE_LINES = [
    'Plant seeds, water the soil, harvest the ripe crops.',
    'Each crop loves one season — plant with the calendar,',
    'not against it. Earn 500 coins before Winter ends!',
    '',
  ];
  const PAUSED_LINES = ['The garden waits for you.'];

  function ratingFor(coins) {
    if (coins >= COIN_TARGET) return 'Golden Gardener!';
    if (coins >= Math.round(COIN_TARGET * 0.7)) return 'Fine Harvester';
    if (coins >= Math.round(COIN_TARGET * 0.4)) return 'Budding Gardener';
    return 'A Quiet Season';
  }

  /** Paint one frame: the field, then the HUD and panels, then a screen overlay. */
  function draw(state, screen, extra) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawSky(seasonOf(state.day));
    drawHud(state);
    drawSeedShop(state);
    drawRightPanel(state);
    drawBeds(state, extra.watering);
    drawParticles(extra.particles);
    drawMessage(state);
    drawHints();
    if (screen === SCREEN_TITLE) {
      TITLE_LINES[2] = `not against it. Earn ${COIN_TARGET} coins before Winter ends!`;
      TITLE_LINES[3] = `Best harvest yet: ${extra.best} coins`;
      drawPanel('Sunnypatch Garden', TITLE_LINES, 'Press Space or click to start');
      return;
    }
    if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', PAUSED_LINES, 'Press P to keep gardening');
      return;
    }
    if (screen === SCREEN_DAWN) {
      const lines = ['Overnight in the garden:', ...extra.dawnLines, ''];
      drawPanel(`Day ${state.day} dawns`, lines, 'Press Space to keep going');
      return;
    }
    if (screen === SCREEN_OVER) {
      const lines = [
        `You earned ${state.coinsEarned} coins across ${TOTAL_DAYS} days.`,
        `Harvested: ${Object.values(state.harvested).reduce((a, b) => a + b, 0)} crops in all.`,
        ratingFor(state.coinsEarned),
        `Best harvest yet: ${Math.max(extra.best, state.coinsEarned)} coins`,
      ];
      drawPanel('The Season Ends', lines, 'Press Space to plant again');
    }
  }

  /** Which UI control, if any, a logical point lands on. */
  function hitUI(x, y) {
    for (let index = 0; index < CROPS.length; index += 1) {
      const r = seedCardRect(index);
      if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return { kind: 'seed', index };
    }
    const wellY = LEFT.y + 566;
    if (x >= LEFT.x && x < LEFT.x + LEFT.w && y >= wellY && y < wellY + 74) return { kind: 'well' };
    const endY = RIGHT.y + 524;
    if (x >= RIGHT.x + 14 && x < RIGHT.x + RIGHT.w - 14 && y >= endY && y < endY + 52) return { kind: 'end-day' };
    return null;
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, toLogical, hitUI, view };
}
