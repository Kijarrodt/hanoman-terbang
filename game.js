// ============================================================================
//  HANOMAN TERBANG: MENCARI SANJIVANI — Meshy Earn "Game On" campaign
//  One-level 3D browser game (Three.js). No build step; host as static files.
// ============================================================================

// ============================================================================
//  MODEL_SWAP — HERO MODEL CONFIG (edit this block to swap the model)
//  ------------------------------------------------------------------------
//  The real hero model is a Meshy GLB (Hanoman statue/character). Drop the
//  file at the path below and the game will use it automatically.
//  If the GLB is missing or fails to load, the game falls back to the
//  built-in procedural placeholder Hanoman (never a blank screen).
// ============================================================================
const MODEL_SWAP = {
  // Path to the Meshy GLB, relative to this game's folder (index.html).
  // Expected final location: ~/workspace/meshy-game-on/hanoman.glb
  glbPath: '../hanoman.glb',
  // Second candidate tried if the first 404s (e.g. GLB copied into this folder).
  glbPathAlt: './hanoman.glb',
  // Scale applied to the loaded GLB (tune if the model is too big/small).
  // Model bbox longest side is ~1.9 units; 1.2x -> ~2.3 units in-game.
  scale: 1.2,
  // Position offset (in world units) added to the model inside the player group.
  positionOffset: { x: 0, y: 0, z: 0 },
  // Rotation (radians) applied to the model. Model forward should be -Z
  // (the direction of flight). Adjust rotationY if the model faces sideways.
  // VERIFIED from ortho renders (4 Des 2026): the Meshy Hanoman already
  // flies horizontally, face toward +Z, head up (+Y), back toward -Z.
  // rotationY = PI turns the face to -Z (direction of travel) so the
  // chase camera behind (+Z) sees his back. No X rotation needed.
  rotation: { x: 0, y: Math.PI, z: 0 },
  // If true, the placeholder is always used (for testing the placeholder).
  forcePlaceholder: false,
};
// ============================================================================

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// ------------------------------- Constants --------------------------------
const BOUNDS = { x: 6, yMin: 1.2, yMax: 9 };   // flight corridor
const LEVEL_LENGTH = 1200;                     // metres to the mountain gate
const LEAVES_TO_WIN = 8;
const MAX_HEARTS = 3;
const BASE_SPEED = 13;                         // world scroll speed (units/s)
const MAX_SPEED = 19;
const PLAYER_Z = 0;

// ------------------------------- Game state -------------------------------
const game = {
  state: 'menu',          // 'menu' | 'playing' | 'paused' | 'won' | 'lost'
  leaves: 0,
  hearts: MAX_HEARTS,
  distance: 0,
  score: 0,
  elapsed: 0,
  speed: BASE_SPEED,
  invulnerableUntil: 0,
  leafTimer: 0,
  arrowTimer: 0,
  gateSpawned: false,
  gatePassed: false,
};
// Exposed for automated testing / debugging (window.__game).
window.__game = game;

// ------------------------------- Renderer / scene -------------------------
const container = document.getElementById('game-container');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87bfe8);
scene.fog = new THREE.Fog(0x9fc8e8, 40, 190);

const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, 500);
camera.position.set(0, 4.6, 9.5);

// --- Responsive camera rig -----------------------------------------------
// Portrait phones (and the 720x1280 Short recording) have a narrow
// horizontal field of view, so the camera pulls back and widens its FOV
// until the whole flight corridor (x = +/-6) stays visible.
// Landscape keeps the closer, more dramatic framing.
const camRig = { fov: 62, z: 9.5 };
function applyAspect() {
  const aspect = window.innerWidth / window.innerHeight;
  const portrait = aspect < 0.9;
  document.body.classList.toggle('portrait', portrait);
  camRig.fov = portrait ? 78 : 62;
  camRig.z = portrait ? 13.5 : 9.5;
  camera.aspect = aspect;
  camera.fov = camRig.fov;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}
applyAspect();

const hemi = new THREE.HemisphereLight(0xcfe8ff, 0x3d5a3a, 0.95);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff2c8, 1.6);
sun.position.set(18, 30, 12);
sun.castShadow = true;
sun.shadow.camera.left = -25; sun.shadow.camera.right = 25;
sun.shadow.camera.top = 25; sun.shadow.camera.bottom = -25;
sun.shadow.mapSize.set(1024, 1024);
scene.add(sun);

// ------------------------------- Sky: sun disc + gradient dome -------------
function makeSky() {
  // Big gradient dome (BackSide) so the sky is never flat.
  const geo = new THREE.SphereGeometry(220, 16, 12);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      top: { value: new THREE.Color(0x2f6fb8) },
      mid: { value: new THREE.Color(0x87bfe8) },
      bot: { value: new THREE.Color(0xf6e3b4) },
    },
    vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `varying vec3 vP; uniform vec3 top; uniform vec3 mid; uniform vec3 bot;
      void main(){ float h = normalize(vP).y; vec3 c = h > 0.12 ? mix(mid, top, smoothstep(0.12, 0.7, h)) : mix(bot, mid, smoothstep(-0.15, 0.12, h)); gl_FragColor = vec4(c, 1.0); }`,
  });
  scene.add(new THREE.Mesh(geo, mat));

  // Sun disc
  const sunMesh = new THREE.Mesh(
    new THREE.CircleGeometry(9, 32),
    new THREE.MeshBasicMaterial({ color: 0xfff6c9, fog: false })
  );
  sunMesh.position.set(-60, 55, -180);
  sunMesh.lookAt(camera.position);
  scene.add(sunMesh);
}
makeSky();

// ------------------------------- Valley floor (scrolling texture) ---------
const groundTex = (() => {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#4a7a3f'; g.fillRect(0, 0, 256, 256);
  // grass mottling
  for (let i = 0; i < 900; i++) {
    g.fillStyle = `rgba(${40 + Math.random() * 50 | 0},${110 + Math.random() * 60 | 0},${40 + Math.random() * 40 | 0},0.5)`;
    g.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
  }
  // river band down the middle
  g.fillStyle = '#3f8fbf'; g.fillRect(112, 0, 32, 256);
  g.fillStyle = '#6fc3e8'; g.fillRect(118, 0, 20, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 24);
  return tex;
})();
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(90, 480),
  new THREE.MeshLambertMaterial({ map: groundTex })
);
ground.rotation.x = -Math.PI / 2;
ground.position.set(0, 0, -180);
ground.receiveShadow = true;
scene.add(ground);

// ------------------------------- Scenery pools ----------------------------
// Mountains (both valley walls), trees, rocks, clouds — all scroll + recycle.
const scenery = { mountains: [], trees: [], rocks: [], clouds: [] };
const MAT = {
  rock: new THREE.MeshLambertMaterial({ color: 0x8b909c }),
  rockDark: new THREE.MeshLambertMaterial({ color: 0x707684 }),
  snow: new THREE.MeshLambertMaterial({ color: 0xf4f8ff }),
  trunk: new THREE.MeshLambertMaterial({ color: 0x6b4423 }),
  pine: new THREE.MeshLambertMaterial({ color: 0x2c5e2e }),
  pine2: new THREE.MeshLambertMaterial({ color: 0x37703a }),
  cloud: new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.92 }),
  gold: new THREE.MeshLambertMaterial({ color: 0xd8a820, emissive: 0x554400 }),
};

function rand(a, b) { return a + Math.random() * (b - a); }

function makeMountain(side) {
  const g = new THREE.Group();
  const h = rand(20, 40), r = rand(12, 22);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), Math.random() < 0.5 ? MAT.rock : MAT.rockDark);
  cone.position.y = h / 2; cone.castShadow = true;
  g.add(cone);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.38, h * 0.3, 7), MAT.snow);
  cap.position.y = h * 0.88;
  g.add(cap);
  g.position.set(side * rand(21, 38), 0, rand(-190, 10));
  g.userData.parallax = rand(0.55, 0.8); // mountains scroll a bit slower
  scene.add(g);
  return g;
}
function makeTree() {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 1.4, 6), MAT.trunk);
  trunk.position.y = 0.7; trunk.castShadow = true;
  g.add(trunk);
  const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.3, 2.6, 7), Math.random() < 0.5 ? MAT.pine : MAT.pine2);
  c1.position.y = 2.4; c1.castShadow = true;
  g.add(c1);
  const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1.8, 7), MAT.pine2);
  c2.position.y = 3.6;
  g.add(c2);
  const s = rand(0.8, 1.7); g.scale.setScalar(s);
  g.position.set(rand(-13, 13), 0, rand(-190, 10));
  g.userData.parallax = 1;
  scene.add(g);
  return g;
}
function makeRock() {
  const m = new THREE.Mesh(new THREE.DodecahedronGeometry(rand(0.5, 1.4), 0), MAT.rockDark);
  m.position.set(rand(-13, 13), 0.4, rand(-190, 10));
  m.rotation.set(Math.random() * 3, Math.random() * 3, 0);
  m.castShadow = true;
  m.userData.parallax = 1;
  scene.add(m);
  return m;
}
function makeCloud() {
  const g = new THREE.Group();
  const n = 3 + (Math.random() * 3 | 0);
  for (let i = 0; i < n; i++) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(rand(1.6, 3.2), 10, 8), MAT.cloud);
    s.position.set(i * rand(1.6, 2.4) - n, rand(-0.4, 0.5), rand(-1, 1));
    s.scale.y = 0.55;
    g.add(s);
  }
  g.position.set(rand(-40, 40), rand(13, 24), rand(-190, 10));
  g.userData.parallax = rand(0.25, 0.45); // clouds drift slowly
  scene.add(g);
  return g;
}
for (let i = 0; i < 14; i++) scenery.mountains.push(makeMountain(i % 2 === 0 ? -1 : 1));
for (let i = 0; i < 26; i++) scenery.trees.push(makeTree());
for (let i = 0; i < 14; i++) scenery.rocks.push(makeRock());
for (let i = 0; i < 10; i++) scenery.clouds.push(makeCloud());

function scrollScenery(list, dt) {
  for (const obj of list) {
    obj.position.z += game.speed * (obj.userData.parallax ?? 1) * dt;
    if (obj.position.z > 14) {
      obj.position.z = rand(-200, -170);
      if (obj.userData.parallax !== undefined && obj.geometry === undefined) {
        // re-randomize lateral position on recycle for groups
        obj.position.x = obj.userData.parallax < 0.5
          ? rand(-40, 40) : (obj.position.x < 0 ? -rand(21, 38) : rand(21, 38));
      }
    }
  }
}

// ------------------------------- Speed lines (wind streaks) ---------------
const streaks = [];
{
  const streakMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35 });
  for (let i = 0; i < 22; i++) {
    const pts = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, rand(2.5, 5))];
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), streakMat);
    line.position.set(rand(-9, 9), rand(1, 11), rand(-70, 5));
    scene.add(line);
    streaks.push(line);
  }
}

// ------------------------------- Player: Hanoman --------------------------
const player = new THREE.Group();
player.position.set(0, 4, PLAYER_Z);
scene.add(player);
const playerTarget = new THREE.Vector3(0, 4, PLAYER_Z);
let playerModel = null;      // the visible model (GLB or placeholder)
let modelBobPhase = 0;

// --- Procedural placeholder Hanoman: stylized flying white monkey-warrior.
function buildPlaceholderHanoman() {
  const g = new THREE.Group();
  const fur = new THREE.MeshLambertMaterial({ color: 0xf5f2ea });
  const furShade = new THREE.MeshLambertMaterial({ color: 0xd9d2c2 });
  const gold = new THREE.MeshLambertMaterial({ color: 0xe8b923, emissive: 0x443300 });
  const red = new THREE.MeshLambertMaterial({ color: 0xc22a2a });
  const dark = new THREE.MeshLambertMaterial({ color: 0x2b2b33 });

  // Torso — horizontal, flying pose (head forward = -Z)
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.75, 6, 12), fur);
  torso.rotation.x = Math.PI / 2;
  torso.castShadow = true;
  g.add(torso);
  // Red sash
  const sash = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.09, 8, 16), red);
  sash.position.set(0, 0, 0.15);
  g.add(sash);
  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 12), fur);
  head.position.set(0, 0.12, -0.72);
  head.castShadow = true;
  g.add(head);
  // Snout / face
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), furShade);
  snout.position.set(0, 0.02, -1.0);
  snout.scale.set(1, 0.75, 0.8);
  g.add(snout);
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1a1a1a });
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), eyeMat);
    eye.position.set(sx * 0.14, 0.22, -1.0);
    g.add(eye);
  }
  // Gold crown (mukuta) — tall pointed crown
  const crown = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.62, 8), gold);
  crown.position.set(0, 0.62, -0.72);
  g.add(crown);
  const crownBase = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.32, 0.14, 8), gold);
  crownBase.position.set(0, 0.38, -0.72);
  g.add(crownBase);
  // Ears
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), furShade);
    ear.position.set(sx * 0.36, 0.14, -0.7);
    g.add(ear);
  }
  // Right arm forward, holding the mace (gada)
  const armR = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.5, 4, 8), fur);
  armR.position.set(0.5, -0.05, -0.55);
  armR.rotation.set(Math.PI / 2.4, 0, -0.5);
  g.add(armR);
  const maceHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.85, 8), dark);
  maceHandle.position.set(0.62, -0.02, -1.05);
  maceHandle.rotation.x = Math.PI / 2.3;
  g.add(maceHandle);
  const maceHead = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), gold);
  maceHead.position.set(0.66, 0.06, -1.42);
  maceHead.castShadow = true;
  g.add(maceHead);
  // Left arm trailing back
  const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.5, 4, 8), fur);
  armL.position.set(-0.5, -0.08, 0.45);
  armL.rotation.set(Math.PI / 2.6, 0, 0.6);
  g.add(armL);
  // Legs trailing with gold anklets
  for (const sx of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.55, 4, 8), fur);
    leg.position.set(sx * 0.22, -0.12, 0.72);
    leg.rotation.x = Math.PI / 2.1;
    g.add(leg);
    const anklet = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.045, 8, 14), gold);
    anklet.position.set(sx * 0.22, -0.14, 1.0);
    g.add(anklet);
  }
  // Long tail curving up behind
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0.6),
    new THREE.Vector3(0.15, 0.25, 1.1),
    new THREE.Vector3(0.35, 0.7, 1.35),
    new THREE.Vector3(0.55, 1.05, 1.2),
  ]);
  const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 12, 0.09, 8), furShade);
  tail.castShadow = true;
  g.add(tail);
  // Tail tuft
  const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), fur);
  tuft.position.set(0.55, 1.05, 1.2);
  g.add(tuft);

  g.rotation.x = -0.25; // slight nose-up flying attitude
  g.scale.setScalar(1.2); // placeholder reads a touch bigger on screen
  return g;
}

function usePlaceholder(reason) {
  if (playerModel) player.remove(playerModel);
  playerModel = buildPlaceholderHanoman();
  player.add(playerModel);
  console.info('[Hanoman] Using placeholder model:', reason);
  window.__game.modelUsed = 'placeholder';
}

async function loadHeroModel() {
  if (MODEL_SWAP.forcePlaceholder) { usePlaceholder('forcePlaceholder'); return; }
  const loader = new GLTFLoader();
  for (const path of [MODEL_SWAP.glbPath, MODEL_SWAP.glbPathAlt]) {
    try {
      const gltf = await loader.loadAsync(path);
      const model = gltf.scene;
      model.scale.setScalar(MODEL_SWAP.scale);
      model.position.set(MODEL_SWAP.positionOffset.x, MODEL_SWAP.positionOffset.y, MODEL_SWAP.positionOffset.z);
      model.rotation.set(MODEL_SWAP.rotation.x, MODEL_SWAP.rotation.y, MODEL_SWAP.rotation.z);
      model.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
      if (playerModel) player.remove(playerModel);
      playerModel = model;
      player.add(playerModel);
      console.info('[Hanoman] Loaded Meshy GLB:', path);
      window.__game.modelUsed = 'glb:' + path;
      return;
    } catch (e) {
      console.warn('[Hanoman] GLB not loaded from', path, '-', e?.message || e);
    }
  }
  usePlaceholder('GLB not found — placeholder in use until hanoman.glb arrives');
}
window.__game.modelUsed = 'pending';
// Show the placeholder immediately so the scene is never empty while the
// (19 MB) GLB downloads; swap to the GLB as soon as it loads.
usePlaceholder('startup — shown while the Meshy GLB loads');
loadHeroModel();

// ------------------------------- Leaves (collectibles) --------------------
const leaves = [];
const leafGeo = (() => {
  // Simple leaf outline shape
  const s = new THREE.Shape();
  s.moveTo(0, 0.55);
  s.bezierCurveTo(0.42, 0.25, 0.42, -0.25, 0, -0.55);
  s.bezierCurveTo(-0.42, -0.25, -0.42, 0.25, 0, 0.55);
  return new THREE.ShapeGeometry(s, 10);
})();
const leafMat = new THREE.MeshLambertMaterial({
  color: 0x39d353, emissive: 0x1d8a2a, side: THREE.DoubleSide,
});
const leafGlowMat = new THREE.SpriteMaterial({
  color: 0x7dff8a, transparent: true, opacity: 0.55, depthWrite: false,
});
function spawnLeaf() {
  const g = new THREE.Group();
  const leaf = new THREE.Mesh(leafGeo, leafMat);
  leaf.scale.setScalar(1.5);
  g.add(leaf);
  const glow = new THREE.Sprite(leafGlowMat);
  glow.scale.setScalar(2.6);
  g.add(glow);
  g.position.set(rand(-BOUNDS.x, BOUNDS.x), rand(BOUNDS.yMin + 0.5, BOUNDS.yMax - 0.5), -75);
  g.userData.phase = Math.random() * Math.PI * 2;
  scene.add(g);
  leaves.push(g);
}

// ------------------------------- Arrows (hazards) -------------------------
const arrows = [];
const rakshasas = [];
const arrowMat = new THREE.MeshLambertMaterial({ color: 0x3a2a1a });
const arrowTipMat = new THREE.MeshLambertMaterial({ color: 0x888888, emissive: 0x222222 });
function spawnArrow() {
  // A rakshasa silhouette appears at the valley edge, then fires.
  const side = Math.random() < 0.5 ? -1 : 1;
  const rk = new THREE.Group();
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.9, 2.6, 6),
    new THREE.MeshLambertMaterial({ color: 0x1c1420, emissive: 0x330000 }));
  body.position.y = 1.3;
  rk.add(body);
  const horns = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.9, 5),
    new THREE.MeshLambertMaterial({ color: 0xdddddd }));
  horns.position.y = 2.9;
  rk.add(horns);
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff2222 });
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 6), eyeMat);
    eye.position.set(sx * 0.25, 2.1, -0.75);
    rk.add(eye);
  }
  rk.position.set(side * rand(9, 12), 0, -55);
  rk.userData.life = 1.6;
  scene.add(rk);
  rakshasas.push(rk);

  // Arrow aimed at the player's current position
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.7, 6), arrowMat);
  shaft.rotation.x = Math.PI / 2;
  g.add(shaft);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.4, 6), arrowTipMat);
  tip.rotation.x = -Math.PI / 2;
  tip.position.z = -0.95;
  g.add(tip);
  const fletch = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.4, 4),
    new THREE.MeshLambertMaterial({ color: 0xaa2222 }));
  fletch.rotation.x = Math.PI / 2;
  fletch.position.z = 0.85;
  g.add(fletch);

  const start = new THREE.Vector3(side * rand(8, 11), rand(2, 8), -55);
  g.position.copy(start);
  const target = new THREE.Vector3(
    player.position.x + rand(-1, 1), player.position.y + rand(-1, 1), 0);
  const dir = target.clone().sub(start).normalize();
  g.lookAt(target);
  g.userData.vel = dir.multiplyScalar(30);
  scene.add(g);
  arrows.push(g);
}

// ------------------------------- Mountain gate (finish) -------------------
let gate = null;
function spawnGate() {
  gate = new THREE.Group();
  const goldMat = new THREE.MeshLambertMaterial({ color: 0xd8a820, emissive: 0x664400 });
  const redMat = new THREE.MeshLambertMaterial({ color: 0xb02020, emissive: 0x330000 });
  for (const sx of [-1, 1]) {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.7, 11, 10), redMat);
    pillar.position.set(sx * 6.5, 5.5, 0);
    pillar.castShadow = true;
    gate.add(pillar);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(16.5, 1.1, 1.1), goldMat);
  beam.position.set(0, 10.6, 0);
  beam.castShadow = true;
  gate.add(beam);
  const beam2 = new THREE.Mesh(new THREE.BoxGeometry(14, 0.8, 0.9), redMat);
  beam2.position.set(0, 8.9, 0);
  gate.add(beam2);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.2, 2.2, 4), goldMat);
  roof.position.set(0, 12.4, 0);
  roof.rotation.y = Math.PI / 4;
  gate.add(roof);
  const sign = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.4, 0.3), redMat);
  sign.position.set(0, 9.8, 0);
  gate.add(sign);
  gate.position.set(0, 0, -80);
  scene.add(gate);
}

// ------------------------------- HUD / DOM --------------------------------
const $ = (id) => document.getElementById(id);
const hudEl = $('hud'), leavesEl = $('leaves'), heartsEl = $('hearts'),
  distanceEl = $('distance'), scoreEl = $('score'), timerEl = $('timer'),
  flashEl = $('damage-flash'), pauseBtn = $('pause-btn');

function fmtTime(s) {
  const m = Math.floor(s / 60), ss = Math.floor(s % 60);
  return `${m}:${String(ss).padStart(2, '0')}`;
}
function updateHUD() {
  leavesEl.textContent = `🍃 Daun Sanjivani: ${game.leaves}/${LEAVES_TO_WIN}`;
  heartsEl.textContent = '❤'.repeat(game.hearts) + '🖤'.repeat(MAX_HEARTS - game.hearts);
  distanceEl.textContent = `Jarak: ${Math.floor(game.distance)} m`;
  scoreEl.textContent = `Skor: ${game.score}`;
  timerEl.textContent = `⏱ ${fmtTime(game.elapsed)}`;
}
function flashDamage() {
  flashEl.style.opacity = '1';
  setTimeout(() => { flashEl.style.opacity = '0'; }, 160);
}

// ------------------------------- Flow control -----------------------------
function startGame() {
  // Clear field
  for (const l of leaves) scene.remove(l);
  for (const a of arrows) scene.remove(a);
  for (const r of rakshasas) scene.remove(r);
  leaves.length = 0; arrows.length = 0; rakshasas.length = 0;
  if (gate) { scene.remove(gate); gate = null; }
  Object.assign(game, {
    state: 'playing', leaves: 0, hearts: MAX_HEARTS, distance: 0,
    score: 0, elapsed: 0, speed: BASE_SPEED, invulnerableUntil: 0,
    leafTimer: 0.4, arrowTimer: 4, gateSpawned: false, gatePassed: false,
  });
  player.position.set(0, 4, PLAYER_Z);
  playerTarget.set(0, 4, PLAYER_Z);
  $('menu-screen').classList.add('hidden');
  $('win-screen').classList.add('hidden');
  $('lose-screen').classList.add('hidden');
  hudEl.style.display = 'flex';
  pauseBtn.style.display = 'block';
  updateHUD();
}
function endGame(won) {
  game.state = won ? 'won' : 'lost';
  const bonus = won ? Math.max(0, Math.round((90 - game.elapsed)) * 10) : 0;
  game.score += bonus;
  const stats = `🍃 Daun: ${game.leaves}/${LEAVES_TO_WIN} &nbsp;•&nbsp; Jarak: ${Math.floor(game.distance)} m<br>⏱ Waktu: ${fmtTime(game.elapsed)} &nbsp;•&nbsp; Skor akhir: <b>${game.score}</b>${bonus ? ` (termasuk bonus waktu +${bonus})` : ''}`;
  if (won) { $('win-stats').innerHTML = stats; $('win-screen').classList.remove('hidden'); }
  else { $('lose-stats').innerHTML = stats; $('lose-screen').classList.remove('hidden'); }
  hudEl.style.display = 'none';
  pauseBtn.style.display = 'none';
  updateHUD();
}
function togglePause() {
  if (game.state === 'playing') { game.state = 'paused'; pauseBtn.textContent = '▶'; }
  else if (game.state === 'paused') { game.state = 'playing'; pauseBtn.textContent = '⏸'; }
}
$('start-btn').addEventListener('click', startGame);
$('win-restart-btn').addEventListener('click', startGame);
$('lose-restart-btn').addEventListener('click', startGame);
pauseBtn.addEventListener('click', togglePause);
document.addEventListener('visibilitychange', () => {
  if (document.hidden && game.state === 'playing') togglePause();
});

// ------------------------------- Input ------------------------------------
const keys = {};
window.addEventListener('keydown', (e) => {
  keys[e.key.toLowerCase()] = true;
  if (e.key === 'p' || e.key === 'P') togglePause();
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
  if (e.key === 'Enter' && (game.state === 'menu' || game.state === 'won' || game.state === 'lost')) startGame();
});
window.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });

// Touch / pointer drag steering
let pointerActive = false;
function pointerToTarget(clientX, clientY) {
  const nx = (clientX / window.innerWidth) * 2 - 1;      // -1..1
  const ny = (clientY / window.innerHeight) * 2 - 1;     // -1..1 (down positive)
  playerTarget.x = THREE.MathUtils.clamp(nx * 7.5, -BOUNDS.x, BOUNDS.x);
  playerTarget.y = THREE.MathUtils.clamp(5.1 - ny * 4.6, BOUNDS.yMin, BOUNDS.yMax);
}
renderer.domElement.addEventListener('pointerdown', (e) => {
  pointerActive = true;
  pointerToTarget(e.clientX, e.clientY);
});
window.addEventListener('pointermove', (e) => {
  if (pointerActive) pointerToTarget(e.clientX, e.clientY);
});
window.addEventListener('pointerup', () => { pointerActive = false; });

window.addEventListener('resize', applyAspect);

// ------------------------------- Main loop --------------------------------
const clock = new THREE.Clock();
const tmpV = new THREE.Vector3();

function updatePlaying(dt) {
  game.elapsed += dt;
  game.distance += game.speed * dt;
  game.speed = Math.min(MAX_SPEED, BASE_SPEED + game.distance * 0.004);
  game.score = game.leaves * 100 + Math.floor(game.distance);

  // Keyboard steering
  const kSpeed = 11;
  if (keys['arrowleft'] || keys['a']) playerTarget.x -= kSpeed * dt;
  if (keys['arrowright'] || keys['d']) playerTarget.x += kSpeed * dt;
  if (keys['arrowup'] || keys['w']) playerTarget.y += kSpeed * dt;
  if (keys['arrowdown'] || keys['s']) playerTarget.y -= kSpeed * dt;
  playerTarget.x = THREE.MathUtils.clamp(playerTarget.x, -BOUNDS.x, BOUNDS.x);
  playerTarget.y = THREE.MathUtils.clamp(playerTarget.y, BOUNDS.yMin, BOUNDS.yMax);

  // Smooth follow + banking
  player.position.lerp(playerTarget, 1 - Math.pow(0.001, dt));
  const bank = THREE.MathUtils.clamp((playerTarget.x - player.position.x) * -0.12, -0.5, 0.5);
  player.rotation.z += (bank - player.rotation.z) * Math.min(1, dt * 8);
  player.rotation.x = -0.25 + THREE.MathUtils.clamp((playerTarget.y - player.position.y) * 0.06, -0.2, 0.2);

  // Bobbing / flapping feel on the model
  modelBobPhase += dt * 6;
  if (playerModel) {
    playerModel.position.y = Math.sin(modelBobPhase) * 0.12;
    playerModel.rotation.z = Math.sin(modelBobPhase * 0.5) * 0.05;
  }

  // Camera follows the player softly (and eases to the rig distance)
  camera.position.x += (player.position.x * 0.55 - camera.position.x) * Math.min(1, dt * 3);
  camera.position.y += (player.position.y * 0.55 + 1.6 - camera.position.y) * Math.min(1, dt * 3);
  camera.position.z += (camRig.z - camera.position.z) * Math.min(1, dt * 3);
  camera.lookAt(player.position.x * 0.7, player.position.y + 0.4, -6);

  // Scroll world
  groundTex.offset.y += (game.speed * dt) / 20; // 480-length plane, 24 repeats
  scrollScenery(scenery.mountains, dt);
  scrollScenery(scenery.trees, dt);
  scrollScenery(scenery.rocks, dt);
  scrollScenery(scenery.clouds, dt);
  for (const s of streaks) {
    s.position.z += game.speed * 2.2 * dt;
    if (s.position.z > 12) { s.position.z = rand(-70, -60); s.position.x = rand(-9, 9); s.position.y = rand(1, 11); }
  }

  // Spawn leaves
  game.leafTimer -= dt;
  if (game.leafTimer <= 0) { spawnLeaf(); game.leafTimer = rand(0.9, 1.5); }
  // Spawn arrows (after a 4s grace period)
  game.arrowTimer -= dt;
  if (game.arrowTimer <= 0) { spawnArrow(); game.arrowTimer = rand(1.4, 2.2); }

  // Update leaves
  for (let i = leaves.length - 1; i >= 0; i--) {
    const l = leaves[i];
    l.position.z += game.speed * dt;
    l.rotation.y += dt * 2.2;
    l.position.y += Math.sin(game.elapsed * 3 + l.userData.phase) * dt * 0.9;
    tmpV.copy(l.position).sub(player.position);
    if (tmpV.length() < 1.7) {
      game.leaves++;
      scene.remove(l);
      leaves.splice(i, 1);
      updateHUD();
      if (game.leaves >= LEAVES_TO_WIN) { endGame(true); return; }
    } else if (l.position.z > 14) {
      scene.remove(l);
      leaves.splice(i, 1);
    }
  }

  // Update arrows
  const now = game.elapsed;
  for (let i = arrows.length - 1; i >= 0; i--) {
    const a = arrows[i];
    a.position.addScaledVector(a.userData.vel, dt);
    tmpV.copy(a.position).sub(player.position);
    if (tmpV.length() < 1.35) {
      scene.remove(a);
      arrows.splice(i, 1);
      if (now >= game.invulnerableUntil) {
        game.hearts--;
        game.invulnerableUntil = now + 1.5;
        flashDamage();
        updateHUD();
        if (game.hearts <= 0) { endGame(false); return; }
      }
    } else if (a.position.z > 14 || a.position.y < 0) {
      scene.remove(a);
      arrows.splice(i, 1);
    }
  }
  // Rakshasa silhouettes fade out
  for (let i = rakshasas.length - 1; i >= 0; i--) {
    const r = rakshasas[i];
    r.userData.life -= dt;
    r.position.z += game.speed * dt;
    if (r.userData.life <= 0 || r.position.z > 14) { scene.remove(r); rakshasas.splice(i, 1); }
  }

  // Gate
  if (!game.gateSpawned && game.distance >= LEVEL_LENGTH - 100) {
    spawnGate();
    game.gateSpawned = true;
  }
  if (gate) {
    gate.position.z += game.speed * dt;
    if (gate.position.z > 16) { scene.remove(gate); gate = null; }
  }
  if (game.distance >= LEVEL_LENGTH && !game.gatePassed) {
    game.gatePassed = true;
    endGame(true);
    return;
  }

  updateHUD();
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  if (game.state === 'playing') updatePlaying(dt);
  else if (game.state === 'menu') {
    // Gentle idle motion behind the menu: slow camera drift + clouds
    const t = clock.elapsedTime;
    camera.position.x = Math.sin(t * 0.08) * 2;
    camera.position.y = 4.6 + Math.sin(t * 0.15) * 0.5;
    camera.position.z += (camRig.z - camera.position.z) * Math.min(1, dt * 3);
    camera.lookAt(0, 3.5, -6);
    scrollScenery(scenery.clouds, 0.016);
    if (playerModel) {
      playerModel.position.y = Math.sin(t * 2) * 0.15;
      player.rotation.z = Math.sin(t * 0.6) * 0.06;
    }
  }
  renderer.render(scene, camera);
}
animate();
updateHUD();
console.info('[Hanoman] Game initialised. State:', game.state);
