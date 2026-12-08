// Timeline (seconds) — full film, 10 shots, 67.37 s (Charon master).
// Cuts only at inter-sentence silences: 3.58–4.30 · 12.62–13.80 · 20.80–21.60 ·
// 31.10–32.20 · 52.28–53.32 · 59.44–60.08 (from Whisper word-timing).
export const DUR = 67.37;
export const SHOTS = [
  { id: 's1', a: 0, b: 3.6, set: 'pakuan' },
  { id: 's2', a: 3.6, b: 12.6, set: 'pakuan' },
  { id: 's3', a: 12.6, b: 16.3, set: 'aula' },
  { id: 's4', a: 16.3, b: 20.8, set: 'aula' },
  { id: 's5', a: 20.8, b: 25.7, set: 'bubat' },   // 20.8–21.6 card; 21.6–23.6 peta; 23.6–25.7 road
  { id: 's6', a: 25.7, b: 31.1, set: 'bubat' },
  { id: 's7', a: 31.1, b: 40.1, set: 'pakuan' },
  { id: 's8', a: 40.1, b: 52.3, set: 'bangun' },
  { id: 's9', a: 52.3, b: 59.4, set: 'pakuan' },
  { id: 's10', a: 59.4, b: 67.37, set: 'pakuan' },
];
export const shotAt = t => SHOTS.find(s => t >= s.a && t < s.b) || SHOTS[SHOTS.length - 1];

// Event timestamps (story.js T, demo pattern): light/keypose events inside shots.
export const T = {
  lampS4: 17.1,        // hanging lamp lights as the crown is received (start of "Artinya…")
  mapA: 21.6, mapB: 23.6,   // top-down map insert inside S5
  dimS6: 28.2,         // Bubat light starts dimming → fade to black 31.1–32.2
  lampsS7: [32.6, 33.6, 34.6, 35.6, 36.6, 37.6, 38.6, 39.6],  // 8 lamps, one per king
  fadeS6: [31.1, 32.2],
  fadeEnd: [65.4, 67.37],
};
// Chapter cards (drawn as a centred plate OVER the scene, 2 s hold).
export const CARDS = [
  { id: 'c1', a: 3.6, b: 5.6, num: 'CHAPTER  I', name: 'Satu Nama' },
  { id: 'c2', a: 20.8, b: 22.6, num: 'CHAPTER  II', name: 'Bubat 1357' },
  { id: 'c3', a: 31.1, b: 33.1, num: 'CHAPTER  III', name: 'Delapan Raja' },
];
