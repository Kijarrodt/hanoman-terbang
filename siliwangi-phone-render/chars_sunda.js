// Pixel characters — SUNDA (Prabu Siliwangi): drawn procedurally pixel by pixel,
// same engine grammar as the demo (PX + ramp dz .22 + selout outline + atlas + billboard).
// Frame 34x50 px, SPX = 1/30 m/px (~1.67 m tall). Poses are data (tables below).
// NO demo characters are used here: Linggabuana / Sri Baduga / penerus / pekerja / penjaga
// are all drawn fresh in this file.
import * as THREE from 'three';
import { PX, ramp, hex, texOf, billboard, blob } from './px.js';

export const SPX = 1 / 30;
const FW = 34, FH = 50;

const R = {
  skin: ramp(['#8a5a3c', '#b87a52', '#dea282', '#f3c9a6'], .22),
  hair: ramp(['#120c08', '#241610', '#3a2418', '#54341f'], .22),
  grey: ramp(['#4a4648', '#7a7678', '#a8a4a4', '#d4d0cc'], .22),
  gold: ramp(['#3e2a10', '#7a5a24', '#b88c3e', '#e6c26a', '#ffe9a8'], .22),
  redBright: ramp(['#4a0d0d', '#7a1616', '#a8231a', '#d43a22', '#f06030'], .22),
  redBrick: ramp(['#3d1710', '#5e2418', '#7d3320', '#96503a', '#b06a48'], .22),
  redDark: ramp(['#200607', '#3d0d0f', '#571416', '#741d1d', '#8a2a28'], .22),
  brownWood: ramp(['#2a1a10', '#45301c', '#5f4526', '#7d5c34', '#9a7a48'], .22),
  brownLight: ramp(['#3a2a18', '#5c4630', '#7d6244', '#a08056', '#b89a6a'], .22),
  straw: ramp(['#6a5220', '#a08038', '#d4b25e', '#f0d48a'], .22),
  boot: ramp(['#1a100c', '#2e1d15', '#4a3022'], .22),
  steel: ramp(['#1c1c22', '#3a3a44', '#6a6a78', '#a8a8b8'], .22),
  woodDark: ramp(['#1a0f0b', '#2a1a12', '#3e2618', '#533420'], .22),
  rope: ramp(['#6a5a34', '#a08a54', '#d4bc7a'], .22),
};
const INK = hex('#1a1016');

// 8 sash hues — v2: HUE is the cue, not lightness. v1 sashes were all brown/grey
// and read identical in the S9 wide. Each variant also gets its own crown height
// and body height (table below), plus a sash-coloured gem on the crown band and
// a sash-coloured hem trim, so ≥5 of 8 stay distinguishable at ~90 px.
export const SASH = ['#8a3a1a', '#5a6e1e', '#2a4a6e', '#6e2a4a', '#1e6e5a', '#a06e1a', '#4a3a6e', '#6e7a5a'];
export const PENERUS_VARIANT = [
  { sash: 0, crownH: 0, tall: 0 }, { sash: 1, crownH: 2, tall: 2 },
  { sash: 2, crownH: 1, tall: 1 }, { sash: 3, crownH: 3, tall: 3 },
  { sash: 4, crownH: 0, tall: 2 }, { sash: 5, crownH: 2, tall: 0 },
  { sash: 6, crownH: 1, tall: 3 }, { sash: 7, crownH: 3, tall: 1 },
];

export const PALETTES = {
  linggabuana: ['#7d3320', '#96503a', '#b06a48', '#b88c3e', '#e6c26a', '#a8a4a4', '#dea282'],
  baduga: ['#a8231a', '#d43a22', '#f06030', '#b88c3e', '#e6c26a', '#ffe9a8', '#dea282'],
  penerus: ['#5f4526', '#7d5c34', '#9a7a48', '#b88c3e', '#e6c26a'],
  pekerja: ['#7d6244', '#a08056', '#b89a6a', '#d4b25e'],
  penjaga: ['#3d0d0f', '#571416', '#741d1d', '#3a3a44'],
};

// gold pixel that also goes into the emissive layer (crowns must bloom in S9)
function gold(P, E, x, y, v, ex, ey) { P.set(x, y, R.gold(v, x, y)); if (E) E.set(ex ?? x, ey ?? y, R.gold(Math.min(.99, v + .25), x, y)); }

// Mini crown held in the hands (receive / give / pass poses)
function miniCrown(P, E, x, y) {
  gold(P, E, x, y, .9); gold(P, E, x + 1, y, .7); gold(P, E, x + 2, y, .9); gold(P, E, x + 3, y, .7); gold(P, E, x + 4, y, .9);
  gold(P, E, x, y - 1, .95); gold(P, E, x + 2, y - 2, .99); gold(P, E, x + 4, y - 1, .95);
}

// One king/worker/guard drawing. S = style, p = pose params:
// { step 0..3 | null, arm, bob, blink, smile, shock, bow }
function drawKing(P, E, p, S) {
  const T = S.tall || 0;
  const bob = p.bob || 0, bow = p.bow ? 3 : 0;
  const hx = 16, hy = 11 - T + bob + bow;
  const top = 18 - T + bob + (p.bow ? 2 : 0), bot = 41;
  const tun = R[S.tunic];

  // —— Legs / boots ——
  const st = p.step ?? -1;
  const legs = st < 0 ? [[12, 0], [18, 0]] : [[[10, 0], [20, -1]], [[14, -1], [17, 0]], [[20, -1], [10, 0]], [[17, 0], [14, -1]]][st];
  legs.forEach(([lx, ly], i) => {
    const y0 = 40 - T;
    for (let y = y0; y < 48 + ly; y++) for (let x = lx; x < lx + 4; x++)
      P.set(x, y, R.boot(y > 44 + ly ? .35 : (i ? .6 : .9) - (x === lx ? .3 : 0), x, y));
    P.rect(lx, 47 + ly, 5, 1, R.boot(.1, 0, 0));
  });

  // —— Tunic (trapezoid, shaded by horizontal position, folds) ——
  const hem = p.hem || 0, hmL = 8 - hem, hmR = 25 + hem;
  P.poly([[10, top], [23, top], [hmR, bot], [hmL, bot]], (x, y) => {
    const u = (y - top) / Math.max(1, bot - top);
    const l = hmL * u + 10 * (1 - u), r = hmR * u + 23 * (1 - u), s = (x - l) / Math.max(1, r - l);
    let v = .62 - s * .45 + (1 - u) * .15;
    if ((x + (y >> 2)) % 5 === 0 && u > .25) v -= .18;   // folds
    if (s < .12) v += .12;
    return tun(v, x, y);
  });

  // —— Sash (diagonal band, successor kings) ——
  if (S.sash) {
    // v2: 3 px thick (was 2) + hem trim + crown gem — three colour cues, so the
    // successors stay distinguishable at ~90 px in the S9 wide
    for (let i = 0; i < 16; i++) {
      const x = 11 + i, y = top + 3 + Math.floor(i * .8);
      P.set(x, y, S.sash); P.set(x, y + 1, S.sash); P.set(x, y + 2, S.sash);
      P.set(x + 1, y + 1, S.sash); P.set(x + 1, y + 2, S.sash);
    }
    P.rect(9, 40, 16, 1, S.sash);   // hem trim in the sash colour
  }
  // —— Gold belt (Baduga only) ——
  if (S.belt) { P.rect(9, 29, 16, 2, R.gold(.8, 0, 0)); P.rect(17, 29, 3, 2, R.gold(.99, 0, 0)); }
  // —— Keris at the waist ——
  if (S.keris) {
    P.set(8, 27, R.gold(.9, 0, 0)); P.set(8, 28, R.gold(.6, 0, 0));
    P.set(9, 29, R.steel(.8, 0, 0)); P.set(8, 30, R.steel(.6, 0, 0)); P.set(9, 31, R.steel(.9, 0, 0)); P.set(8, 32, R.steel(.5, 0, 0)); P.set(9, 33, R.steel(.8, 0, 0));
  }

  // —— Head ——
  const back = !!S.back;
  if (back) {
    // Back of the head: hair covers everything, no face
    P.ellipse(hx, hy, 5.5, 6, (x, y, dx, dy) => R.hair(.55 - dy * .2, x, y));
    P.ellipse(hx, hy - 1, 5, 4, (x, y, dx, dy) => R.hair(.7 - dy * .15, x, y));
  } else {
    // Hair behind the face
    const HR = S.grey ? R.grey : R.hair;
    P.ellipse(hx - .5, hy - .5, 6, 6, (x, y, dx, dy) => HR(.6 - dy * .25, x, y));
    // Face (3/4, facing right)
    const fx = hx + 1, fy = hy + 1;
    P.ellipse(fx, fy, 4.6, 4.6, (x, y, dx, dy) => R.skin(.62 - dx * .1 - dy * .3 + (dx > .55 ? -.2 : 0), x, y));
    // Fringe + side hair; old kings: grey at the temples
    for (let x = Math.floor(fx - 4); x <= fx + 4; x++) {
      const d = 1 + ((x * 7) % 3 === 0 ? 1 : 0);
      for (let y = Math.floor(fy - 4.5); y < fy - 4.5 + d + 1; y++) P.set(x, y, HR(.55 + (x - fx) * .05, x, y));
    }
    for (let y = Math.floor(fy - 3); y < fy + 3; y++) P.set(Math.floor(fx - 4), y, HR(.35, 0, y));
    if (S.grey) { for (let y = Math.floor(fy - 3); y < fy + 2; y++) P.set(Math.floor(fx - 4), y, R.grey(.85, 0, y)); P.set(Math.floor(fx + 4), Math.floor(fy - 3), R.grey(.8, 0, 0)); }
    // Eyes
    const ey = Math.round(fy);
    if (p.blink) { P.set(Math.round(fx + 2), ey, R.skin(.2, 0, 0)); P.set(Math.round(fx - 1), ey, R.skin(.2, 0, 0)); }
    else if (p.shock) { P.set(Math.round(fx + 2), ey - 1, INK); P.set(Math.round(fx + 2), ey, INK); P.set(Math.round(fx - 1), ey - 1, INK); P.set(Math.round(fx - 1), ey, INK); }
    else { P.set(Math.round(fx + 2), ey, INK); P.set(Math.round(fx + 2), ey - 1, INK); P.set(Math.round(fx - 1), ey, INK); P.set(Math.round(fx - 1), ey - 1, INK); }
    P.set(Math.round(fx + 4), ey + 1, R.skin(.4, 0, 0));   // nose tip
    // Moustache
    if (S.moustache === 'thin') P.rect(Math.round(fx + 1), ey + 3, 4, 1, R.hair(.25, 0, 0));
    if (S.moustache === 'thick') { P.rect(Math.round(fx), ey + 3, 5, 2, R.hair(.2, 0, 0)); P.set(Math.round(fx), ey + 4, R.hair(.3, 0, 0)); }
    // Mouth
    if (p.smile) { P.set(Math.round(fx + 1), ey + 4, hex('#7a2a1a')); P.set(Math.round(fx + 2), ey + 5, hex('#7a2a1a')); P.set(Math.round(fx + 3), ey + 4, hex('#7a2a1a')); }
    else if (p.shock) P.set(Math.round(fx + 2), ey + 4, INK);
    else P.rect(Math.round(fx + 1), ey + 4, 2, 1, R.skin(.3, 0, 0));
  }

  // —— Straw hat (workers) — replaces the crown ——
  if (S.straw) {
    P.ellipse(hx, hy - 4, 8, 2.5, (x, y, dx, dy) => R.straw(.6 - Math.abs(dx) * .25, x, y));
    P.ellipse(hx, hy - 5.5, 4.5, 3, (x, y, dx, dy) => R.straw(.7 - dy * .2, x, y));
    P.rect(hx - 4, hy - 4, 9, 1, R.straw(.3, 0, 0));
  }

  // —— Crown (emissive: must bloom) ——
  if (!S.straw && !back && S.crown) {
    const ch = (S.crownH || 0);
    const bandY = hy - 7;
    for (let x = hx - 5; x <= hx + 5; x++) { gold(P, E, x, bandY, .85); gold(P, E, x, bandY + 1, .6); }
    gold(P, E, hx, bandY, .99);
    if (S.crown === 'circlet') { /* plain thin circlet: band only */ }
    if (S.crown === 'plain') {
      gold(P, E, hx - 4, bandY - 1, .95); gold(P, E, hx, bandY - 2 - ch, .99); gold(P, E, hx + 4, bandY - 1, .95);
      gold(P, E, hx - 2, bandY - 1, .9); gold(P, E, hx + 2, bandY - 1, .9);
      if (S.sash) { P.set(hx, bandY, S.sash); P.set(hx, bandY + 1, S.sash); }   // v2: sash-coloured gem in the band
    }
    if (S.crown === 'sun') {   // sun-motif crown: tall centre ray, stepped side rays
      const rays = [[-5, 1], [-3, 2], [-1, 3], [0, 4 + ch], [1, 3], [3, 2], [5, 1]];
      for (const [dx, h] of rays) for (let j = 0; j < h; j++) gold(P, E, hx + dx, bandY - 1 - j, .9 + j * .02);
      gold(P, E, hx, bandY - 1, .99); gold(P, E, hx, bandY - 2, .99);
    }
  }

  // —— Arms ——
  const arm = p.arm || 'low';
  const sleeve = (pts) => pts.forEach(([x, y]) => { P.set(x, y, tun(.55, x, y)); P.set(x, y + 1, tun(.3, x, y)); });
  const hand = (x, y) => P.rect(x, y, 2, 2, R.skin(.6, 0, 0));
  if (arm === 'low') { sleeve([[22, top + 2], [23, top + 4], [23, top + 7], [23, top + 10]]); hand(22, top + 11); if (!back) P.set(9, top + 9, R.skin(.35, 0, 0)); }
  if (arm === 'refuse') {   // one palm raised, refusing
    sleeve([[22, top + 2], [23, top], [24, top - 2], [25, top - 4]]); hand(24, top - 7);
    P.set(24, top - 8, R.skin(.75, 0, 0)); P.set(25, top - 8, R.skin(.75, 0, 0)); P.set(26, top - 8, R.skin(.75, 0, 0));
  }
  if (arm === 'receive') {  // two hands, crown between them
    sleeve([[22, top + 2], [23, top + 3], [24, top + 4], [25, top + 5]]); hand(25, top + 5);
    sleeve([[10, top + 2], [11, top + 4], [12, top + 5], [13, top + 6]]); hand(13, top + 6);
    miniCrown(P, E, 18, top + 3);
  }
  if (arm === 'give') {     // bowed, offering the crown in both hands
    sleeve([[22, top + 2], [23, top + 4], [24, top + 6], [25, top + 7]]); hand(25, top + 7);
    sleeve([[10, top + 2], [11, top + 4], [12, top + 6], [13, top + 7]]); hand(13, top + 7);
    miniCrown(P, E, 18, top + 4);
  }
  if (arm === 'reach') {   // both hands reaching forward to TAKE the crown — no crown drawn here; the giver holds the one crown (S4 handover: one crown, four hands)
    sleeve([[22, top + 2], [23, top + 3], [24, top + 4], [24, top + 4]]); hand(24, top + 4);
    sleeve([[10, top + 2], [9, top + 3], [7, top + 4], [6, top + 4]]); hand(5, top + 4);
  }
  if (arm === 'pass') {     // relay: one hand forward with the crown
    sleeve([[22, top + 2], [23, top + 3], [24, top + 4], [25, top + 5]]); hand(25, top + 5);
    miniCrown(P, E, 21, top + 2);
  }
  if (arm === 'point') {    // pointing at the city
    sleeve([[22, top + 2], [23, top + 2], [24, top + 3], [25, top + 3], [26, top + 3], [27, top + 3]]); hand(28, top + 3);
    P.set(30, top + 3, R.skin(.7, 0, 0));
  }
  if (arm === 'raise') {    // crown held high
    sleeve([[22, top + 1], [23, top - 1], [24, top - 3], [25, top - 5], [25, top - 7]]); hand(24, top - 10);
    miniCrown(P, E, 22, top - 14);
  }
  if (arm === 'lift') {     // both arms up, plank above the head
    sleeve([[22, top + 1], [23, top - 1], [24, top - 3]]); hand(23, top - 5);
    sleeve([[10, top + 1], [9, top - 1], [8, top - 3]]); hand(7, top - 5);
    P.rect(5, hy - 10, 23, 2, R.woodDark(.7, 0, 0)); P.rect(5, hy - 10, 23, 1, R.woodDark(.9, 0, 0));
  }
  if (arm === 'dig') {      // hoe down into the ground
    sleeve([[22, top + 2], [23, top + 5], [24, top + 8]]); hand(23, top + 9);
    P.line(24, top + 9, 30, top + 16, R.woodDark(.6, 0, 0));
    P.rect(29, top + 16, 4, 2, R.steel(.7, 0, 0));
  }
  if (arm === 'pull') {     // hauling a rope
    sleeve([[22, top + 2], [23, top + 3], [24, top + 4]]); hand(24, top + 4);
    sleeve([[10, top + 2], [11, top + 3], [12, top + 4]]); hand(12, top + 4);
    P.line(25, top + 4, 33, top + 1, R.rope(.7, 0, 0));
  }
  if (arm === 'carry') {  // both hands carrying a stack of bricks at chest
    sleeve([[22, top + 2], [23, top + 3], [24, top + 4], [25, top + 5]]); hand(25, top + 5);
    sleeve([[10, top + 2], [11, top + 4], [12, top + 5], [13, top + 6]]); hand(13, top + 6);
    P.rect(15, top + 1, 6, 2, R.redBrick(.6, 0, 0)); P.rect(15, top + 3, 6, 2, R.redBrick(.75, 0, 0)); P.rect(16, top + 5, 4, 2, R.redBrick(.5, 0, 0));
  }
  if (arm === 'hammer') {  // hammer raised overhead, about to strike a stake
    sleeve([[22, top + 2], [23, top - 1], [24, top - 4]]); hand(23, top - 6);
    P.line(24, top - 6, 28, top - 12, R.woodDark(.7, 0, 0));   // handle
    P.rect(27, top - 14, 4, 3, R.steel(.8, 0, 0));            // hammer head
  }
  if (arm === 'mix') {  // stirring a mortar barrel ahead
    sleeve([[22, top + 2], [23, top + 5], [24, top + 8]]); hand(23, top + 9);
    P.line(24, top + 9, 28, top + 15, R.woodDark(.6, 0, 0));  // stirring stick
  }
  if (arm === 'spear') {    // vertical spear at the side (guard, back to camera)
    // S6 FIX: the old 1 px woodDark shaft vanished against the dark-red
    // tunic and dark ground — the shaft is now light tan (rope) with a
    // darker edge line, so it reads as a spear at S6 distance.
    P.line(27, top - 2, 27, 48, R.rope(.7, 0, 0));
    P.line(28, top - 2, 28, 48, R.woodDark(.6, 0, 0));
    P.set(27, top - 4, R.steel(.9, 0, 0)); P.set(26, top - 3, R.steel(.7, 0, 0)); P.set(28, top - 3, R.steel(.7, 0, 0)); P.set(27, top - 3, R.steel(.8, 0, 0));
    sleeve([[22, top + 2], [23, top + 4], [24, top + 6], [25, top + 8]]); hand(25, top + 9);
  }
  if (arm === 'spearDown') {  // spear lowered across the road
    // S6 FIX: same as 'spear' — light-tan shaft + dark edge, steel tip.
    // S6 FIX 2: the shaft used to run the full sprite width (tip x 33),
    // so in the S6 still the tip landed right beside Linggabuana's face.
    // Shortened to x 27: the two lowered spears now stop ~0.65 m short of
    // Ling, leaving a gap where he stands refusing — blocking, not poking.
    P.line(6, top + 7, 27, top + 4, R.rope(.7, 0, 0));
    P.line(6, top + 8, 27, top + 5, R.woodDark(.6, 0, 0));
    P.set(27, top + 4, R.steel(.9, 0, 0)); P.set(26, top + 4, R.steel(.8, 0, 0));
    sleeve([[22, top + 2], [23, top + 4], [24, top + 5]]); hand(24, top + 5);
  }
}

// —— Styles ——
const STYLES = {
  linggabuana: { tunic: 'redBrick', crown: 'circlet', moustache: 'thin', grey: true, keris: true },
  baduga: { tunic: 'redBright', crown: 'sun', moustache: 'thick', keris: true, belt: true },
  penerus: (v) => ({ tunic: 'brownWood', crown: 'plain', crownH: PENERUS_VARIANT[v].crownH, sash: SASH[PENERUS_VARIANT[v].sash], tall: PENERUS_VARIANT[v].tall, keris: v % 2 === 0 }),
  pekerja: (v) => ({ tunic: 'brownLight', straw: true, moustache: v === 1 ? 'thin' : null }),
  penjaga: { tunic: 'redDark', back: true },
};

// —— Pose tables (name → params) ——
const WALK = {
  w0: { step: 0, arm: 'low', hem: 1 }, w1: { step: 1, arm: 'low', bob: -1 }, w2: { step: 2, arm: 'low', hem: -1 }, w3: { step: 3, arm: 'low', bob: -1 },
};
const TABLES = {
  linggabuana: {
    idle0: { arm: 'low' }, idle1: { arm: 'low', bob: 1 }, blink: { arm: 'low', blink: 1 },
    ...WALK, refuse: { arm: 'refuse' }, give: { arm: 'give', bow: 1 }, bow: { arm: 'low', bow: 1 },
    point: { arm: 'point' },
  },
  baduga: {
    idle0: { arm: 'low' }, idle1: { arm: 'low', bob: 1 }, blink: { arm: 'low', blink: 1 },
    ...WALK, receive: { arm: 'receive' }, point: { arm: 'point' }, raise: { arm: 'raise' },
    step: { step: 0, arm: 'low', smile: 1 }, smile: { arm: 'low', smile: 1 }, shock: { arm: 'low', shock: 1 },
    reach: { arm: 'reach' }, invite: { arm: 'refuse', smile: 1 },
  },
  penerus: {
    idle0: { arm: 'low' }, idle1: { arm: 'low', bob: 1 }, blink: { arm: 'low', blink: 1 },
    ...WALK, bow: { arm: 'low', bow: 1 }, pass: { arm: 'pass' },
  },
  pekerja: {
    idle0: { arm: 'low' }, idle1: { arm: 'low', bob: 1 }, blink: { arm: 'low', blink: 1 },
    ...WALK, lift: { arm: 'lift' }, dig: { arm: 'dig' }, pull: { arm: 'pull' },
    carry: { arm: 'carry' }, carryStep: { arm: 'carry', step: 0 },
    hammer: { arm: 'hammer' }, mix: { arm: 'mix' },
  },
  penjaga: {
    idle0: { arm: 'spear' }, idle1: { arm: 'spear', bob: 1 },
    w0: { step: 0, arm: 'spear' }, w1: { step: 1, arm: 'spear' }, spearDown: { arm: 'spearDown' },
  },
};

function atlas(table, draw) {
  const names = Object.keys(table), n = names.length;
  const P = new PX(FW * n, FH), E = new PX(FW * n, FH);
  names.forEach((k, i) => {
    const p1 = new PX(FW, FH), e1 = new PX(FW, FH);
    draw(p1, e1, table[k]); p1.outline(.3);
    for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) { const c = p1.get(x, y); if (c) P.set(i * FW + x, y, c); const e = e1.get(x, y); if (e) E.set(i * FW + x, y, e); }
  });
  const tex = texOf(P.done()), em = texOf(E.done());
  for (const t of [tex, em]) { t.repeat.set(1 / n, 1); }
  return { tex, em, names, n, canvas: P.c, emCanvas: E.c };
}

// kind: 'linggabuana' | 'baduga' | 'penerus' | 'pekerja' | 'penjaga'; variant: penerus 0-7, pekerja 0-2, penjaga 0-1
export function makeSunda(kind, variant = 0) {
  const S = typeof STYLES[kind] === 'function' ? STYLES[kind](variant) : STYLES[kind];
  const TB = TABLES[kind];
  const A = atlas(TB, (p1, e1, params) => drawKing(p1, e1, params, S));
  const mesh = billboard(A.tex, FW * SPX, FH * SPX, { em: A.em, emCol: '#ffffff', emI: 2.2 });
  const root = new THREE.Group(); root.add(mesh); root.userData.char = kind + (kind === 'penerus' || kind === 'pekerja' || kind === 'penjaga' ? variant : '');
  const sh = blob(.42, .55); sh.position.y = .015; root.add(sh);
  return {
    root, mesh, atlas: A, shadowBlob: sh, kind, variant, style: S,
    frame(name) { const i = A.names.indexOf(name); if (i < 0) throw new Error('frame ' + name); A.tex.offset.x = A.em.offset.x = i / A.n; },
    face(cam, flip = false) { root.rotation.y = Math.atan2(cam.position.x - root.position.x, cam.position.z - root.position.z); mesh.scale.x = flip ? -1 : 1; },
  };
}
export const FRAMES = Object.fromEntries(Object.entries(TABLES).map(([k, t]) => [k, Object.keys(t)]));
export { atlas, drawKing, TABLES, STYLES, FW, FH };
