// 2D overlay: chapter card (plate over the scene), narration subtitles, name
// plates (S3 only), fades to black. Adapted from the demo's ui.js technique
// (Canvas2D overlay, Cinzel + Cormorant Garamond); the demo's LemoLab credit
// line is NOT carried over — a user's film has no LemoLab credit.
import { CARDS, T } from './story.js';

const cv = document.getElementById('ov'), g = cv.getContext('2d');
const W = 720, H = 1280;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const ss = x => { x = clamp(x); return x * x * (3 - 2 * x); };

export async function overlayReady() {
  await Promise.all([
    '500 26px Cinzel', '700 40px Cinzel',
    'italic 500 54px "Cormorant Garamond"', 'italic 500 44px "Cormorant Garamond"',
    '600 26px "Cormorant Garamond"',
  ].map(f => document.fonts.load(f)));
}

// —— 38 subtitle cues, verbatim from the canonical script (captions.json v2) ——
export const CUES = [
  [0.0, 1.92, 'Prabu Siliwangi itu'], [1.92, 3.58, 'bukan satu orang.'],
  [4.3, 5.66, 'Selama ini kita kira'], [6.28, 7.88, 'Siliwangi adalah satu'],
  [7.88, 9.32, 'raja legendaris dari'], [9.32, 9.96, 'Pajajaran,'],
  [10.6, 12.62, 'yang sakti dan abadi.'],
  [13.8, 15.5, 'Padahal Siliwangi'], [15.5, 16.32, 'bukan nama.'],
  [17.06, 18.92, 'Artinya Silih Wangi,'], [19.5, 20.8, 'pengganti Prabu Wangi.'],
  [21.6, 22.54, 'Prabu Wangi itu'], [22.54, 23.6, 'Linggabuana,'],
  [23.6, 25.7, 'raja Sunda yang gugur'],
  [25.7, 28.24, 'di Bubat tahun 1357,'], [28.96, 30.26, 'membela kehormatan'],
  [30.26, 31.1, 'kerajaannya.'],
  [32.2, 33.58, 'Setelah Prabu Wangi,'], [34.14, 35.36, 'raja-raja penerusnya'],
  [35.36, 36.8, 'disebut Silih Wangi.'],
  [37.52, 38.98, 'Ada delapan raja yang'], [38.98, 40.1, 'menyandang gelar itu.'],
  [40.72, 41.78, 'Yang paling terkenal'], [41.78, 43.18, 'adalah Sri Baduga'],
  [43.18, 43.98, 'Maharaja,'],
  [44.5, 46.54, 'yang memerintah 1482'], [46.54, 48.7, 'sampai 1521,'],
  [49.34, 50.7, 'dan membawa Pajajaran'], [50.7, 52.28, 'ke puncak kejayaannya.'],
  [53.32, 55.28, 'Jadi Siliwangi bukan'], [55.28, 55.92, 'satu orang,'],
  [56.48, 58.2, 'tapi gelar untuk para'], [58.2, 59.44, 'penerus Prabu Wangi.'],
  [60.08, 61.36, 'Menurutmu, dari'], [61.36, 62.46, 'delapan raja itu,'],
  [62.46, 64.24, 'siapa yang paling pantas'], [64.24, 65.44, 'disebut Siliwangi?'],
  [66.08, 67.04, 'Tulis di komentar.'],
];
export function cueAt(t) {
  return CUES.find(([a, b]) => t >= a - .35 && t < b + .45) || null;
}

// Thin gold line + diamond ornament
function ornament(cx, y, w, a) {
  g.save(); g.globalAlpha = a; g.strokeStyle = '#c9a863'; g.fillStyle = '#e2c989'; g.lineWidth = 1.5;
  for (const s of [-1, 1]) {
    const gr = g.createLinearGradient(cx, 0, cx + s * w, 0); gr.addColorStop(0, 'rgba(226,201,137,1)'); gr.addColorStop(1, 'rgba(226,201,137,0)');
    g.strokeStyle = gr; g.beginPath(); g.moveTo(cx + s * 12, y); g.lineTo(cx + s * w, y); g.stroke();
    g.beginPath(); g.arc(cx + s * 20, y, 2, 0, 7); g.fill();
  }
  g.beginPath(); g.moveTo(cx, y - 6); g.lineTo(cx + 6, y); g.lineTo(cx, y + 6); g.lineTo(cx - 6, y); g.closePath(); g.stroke();
  g.beginPath(); g.moveTo(cx, y - 2.5); g.lineTo(cx + 2.5, y); g.lineTo(cx, y + 2.5); g.lineTo(cx - 2.5, y); g.closePath(); g.fill();
  g.restore();
}
function spaced(text, x, y, sp) {
  const ws = [...text].map(c => g.measureText(c).width), tot = ws.reduce((a, b) => a + b, 0) + sp * (ws.length - 1);
  let cx = x - tot / 2; [...text].forEach((c, i) => { g.fillText(c, cx + ws[i] / 2, y); cx += ws[i] + sp; });
}

// —— Chapter card: centred plate OVER the scene (not a full-screen card) ——
function chapterCard(t) {
  const c = CARDS.find(c => t >= c.a && t < c.b);
  if (!c) return;
  const a = ss(seg(t, c.a, c.a + .4)) * (1 - ss(seg(t, c.b - .5, c.b)));
  if (a <= 0) return;
  const pw = 560, ph = 210, x = (W - pw) / 2, y = 470;
  g.save(); g.globalAlpha = a;
  g.fillStyle = 'rgba(10,12,24,.88)'; g.fillRect(x, y, pw, ph);
  g.strokeStyle = 'rgba(214,190,130,.9)'; g.lineWidth = 2; g.strokeRect(x + .5, y + .5, pw - 1, ph - 1);
  g.strokeStyle = 'rgba(214,190,130,.35)'; g.lineWidth = 1; g.strokeRect(x + 7.5, y + 7.5, pw - 15, ph - 15);
  for (const [cx, cy] of [[x, y], [x + pw, y], [x, y + ph], [x + pw, y + ph]]) {
    g.fillStyle = '#e2c989'; g.beginPath(); g.moveTo(cx, cy - 6); g.lineTo(cx + 6, cy); g.lineTo(cx, cy + 6); g.lineTo(cx - 6, cy); g.fill();
  }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#d8c28e'; g.font = '500 26px Cinzel'; spaced(c.num, W / 2, y + 52, 8);
  ornament(W / 2, y + 92, 150, 1);
  g.fillStyle = '#f3ead6'; g.font = 'italic 500 54px "Cormorant Garamond"';
  g.shadowColor = 'rgba(255,190,110,.35)'; g.shadowBlur = 18; g.fillText(c.name, W / 2, y + 148);
  g.restore();
}

// —— Subtitle: Cormorant italic, centred low on a soft dark band ——
function subtitle(t) {
  const c = cueAt(t);
  if (!c) return;
  const [a, b, text] = c;
  const al = ss(seg(t, a - .35, a)) * (1 - ss(seg(t, b, b + .45)));
  if (al <= 0) return;
  g.save(); g.globalAlpha = al; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.font = 'italic 500 44px "Cormorant Garamond"';
  const y = 1150, tw = g.measureText(text).width;
  const sh = g.createLinearGradient(0, y - 62, 0, y + 34);
  sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(.5, 'rgba(0,0,0,.38)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = sh; g.fillRect(W / 2 - tw / 2 - 90, y - 62, tw + 180, 96);
  g.shadowColor = 'rgba(0,0,0,.9)'; g.shadowBlur = 8; g.shadowOffsetY = 2;
  g.fillStyle = '#f6f0e2'; g.fillText(text, W / 2, y);
  g.restore();
}

// —— Name plates (S3 only): small gold-bordered plates above each key character's head.
// `names` = [{ text, x, y }] in screen pixels, computed by main.js from the 3D positions.
function namePlates(t, names) {
  if (!names || !names.length) return;
  if (t < 13.8 || t >= 16.3) return;
  const a = ss(seg(t, 13.8, 14.2)) * (1 - ss(seg(t, 15.9, 16.3)));
  if (a <= 0) return;
  g.save(); g.globalAlpha = a; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '600 26px "Cormorant Garamond"';
  for (const n of names) {
    const nw = g.measureText(n.text).width + 44;
    g.fillStyle = 'rgba(10,12,24,.95)'; g.fillRect(n.x - nw / 2, n.y - 22, nw, 44);
    g.strokeStyle = 'rgba(214,190,130,.9)'; g.lineWidth = 1.5; g.strokeRect(n.x - nw / 2 + .5, n.y - 21.5, nw - 1, 43);
    g.fillStyle = '#e8d5a4'; g.fillText(n.text, n.x, n.y + 1);
  }
  g.restore();
}

// —— Fades to black: after Bubat (31.1–32.2) and at the end (65.4–67.37) ——
function blackout(t) {
  let a = ss(seg(t, T.fadeS6[0], T.fadeS6[0] + .6)) * (1 - ss(seg(t, T.fadeS6[1] - .3, T.fadeS6[1] + .5)));
  a = Math.max(a, ss(seg(t, T.fadeEnd[0], T.fadeEnd[1] - .3)));
  if (a > 0) { g.fillStyle = `rgba(0,0,0,${a})`; g.fillRect(0, 0, W, H); }
}

export function drawOverlay(t, shot, names) {
  g.clearRect(0, 0, W, H);
  // Blackout FIRST: the C3 card (31.1–33.1) must stay visible over the
  // post-Bubat black (31.1–32.2) — drawing it before the blackout left the
  // 31.8 frame pure black — and the closing subtitle (66.08–67.04) must stay
  // readable over the end fade.
  blackout(t);
  subtitle(t);
  chapterCard(t);
  namePlates(t, names);
}
