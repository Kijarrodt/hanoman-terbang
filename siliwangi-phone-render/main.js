// Prabu Siliwangi — full film (2.5D Pixel Art). Vertical 720x1280, 60 fps.
// Page contract (demo main.js pattern): window.render(t) picks the shot, maps it
// to a set, points the DOF pass at that set's scene, resets post defaults, calls
// set.update(t, shot, camera, post, renderer), applies tilt-shift if ?tilt,
// renders the composer, then draws the 2D overlay (chapter card / subtitle /
// name plates / fades). One PerspectiveCamera is shared by all sets.
import * as THREE from 'three';
import { makePost } from './post_ts.js';
import { DUR, SHOTS, shotAt, T } from './story.js';
import { drawOverlay, overlayReady } from './ui.js';
import { buildPakuan } from './pakuan.js';
import { buildAula } from './aula.js';
import { buildBubat } from './bubat.js';
import { buildPeta } from './peta.js';
import { buildBangun } from './bangun.js';

const W = 720, H = 1280, Q = new URLSearchParams(location.search);
const SS = +(Q.get('ss') ?? 2);
// Tilt knobs, overridable per render for A/B (?tiltAmt=9&maxCoc=18). Defaults are
// the v2 values chosen after comparing frames (see LOOK.md).
const TILTAMT = +(Q.get('tiltAmt') ?? 9);
const MAXCOC = +(Q.get('maxCoc') ?? 18);
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('stage').appendChild(renderer.domElement);
const camera = new THREE.PerspectiveCamera(32, W / H, .3, 2000);
const sets = {
  pakuan: buildPakuan(),
  aula: buildAula(),
  bubat: buildBubat(),
  peta: buildPeta(),
  bangun: buildBangun(),
};
const post = makePost(renderer, sets.pakuan.scene, camera, W, H, { ssaa: SS });
post.bloom.strength = .55; post.bloom.radius = .75; post.bloom.threshold = .85;
const V = post.vig.uniforms; V.amt.value = .62; V.warm.value = .1; V.contrast.value = .2; V.sat.value = 1.05;
if (Q.has('nobloom')) post.bloom.enabled = false;
if (Q.has('nodof')) post.dof.maxCoc = 0;
renderer.domElement.style.width = W + 'px'; renderer.domElement.style.height = H + 'px';

// —— Which set is on screen at time t ——
// S5's first 3 s (21.6–23.6) are the top-down map insert; the road follows.
function setFor(t, shot) {
  if (shot.id === 's5' && t >= T.mapA && t < T.mapB) return sets.peta;
  return sets[shot.set];
}

// —— Tilt-shift: the sharp band follows the hero (Baduga, else Linggabuana) ——
const TILT = Q.has('tilt');
const _v = new THREE.Vector3();
function tiltCenter(S, shot) {
  let w = null;
  S.scene.traverse(o => { if (o.userData.char === 'baduga' && o.visible) w = o; });
  if (!w) S.scene.traverse(o => { if (o.userData.char === 'linggabuana' && o.visible) w = o; });
  if (!w) return .45;
  camera.updateMatrixWorld(); S.scene.updateMatrixWorld();
  w.getWorldPosition(_v); _v.y += shot.id === 's9' || shot.id === 's10' ? 1.55 : .7; _v.project(camera);
  return Math.min(.8, Math.max(.2, _v.y * .5 + .5));
}

// —— Name plates (S3 only): project the two key characters' heads to screen ——
function namePlateTargets(t, shot, S) {
  if (shot.id !== 's3' || t < 13.8 || t >= 16.3) return null;
  const out = [];
  for (const [key, label] of [['ling', 'LINGGABUANA'], ['baduga', 'SRI BADUGA']]) {
    const c = S[key];
    if (!c || !c.root.visible) continue;
    _v.copy(c.root.position); _v.y += 1.9; _v.project(camera);
    out.push({ text: label, x: (_v.x * .5 + .5) * W, y: (-_v.y * .5 + .5) * H - 30 });
  }
  return out.length ? out : null;
}

window.DUR = DUR;
window.render = t => {
  const shot = shotAt(t);
  const S = setFor(t, shot);
  post.dof.scene = S.scene; if (post.dof.ao) post.dof.ao.scene = S.scene;
  post.vig.uniforms.fade.value = 1; post.bloom.strength = .55; post.bloom.threshold = .85; renderer.toneMappingExposure = 1.15;
  V.warm.value = .1; V.sat.value = 1.05; V.amt.value = .62;
  // Defensive: peta.js sets cam.up to (0,0,-1) for its top-down view; reset before
  // every set update so a still rendered right after the map is not rolled.
  camera.up.set(0, 1, 0);
  S.update(t, shot, camera, post, renderer);
  if (TILT) {
    // The map insert reads best with no tilt blur (its icons sit at the frame edges).
    post.dof.tiltAmt = (shot.id === 's5' && t >= T.mapA && t < T.mapB) ? 0 : TILTAMT;
    post.dof.tiltC = tiltCenter(S, shot);
    post.dof.tiltW = (shot.id === 's9' || shot.id === 's10') ? .045 : .075;
    post.dof.tiltF = .3; post.dof.maxCoc = MAXCOC;
    V.sat.value *= 1.16; V.contrast.value = .28;
  }
  if (Q.has('nodof')) post.dof.maxCoc = 0;
  post.composer.render();
  drawOverlay(t, shot, namePlateTargets(t, shot, S));
};

// Fonts must load before the first frame, or chapter cards/subtitles fall back.
overlayReady().then(() => { window.READY = true; });
