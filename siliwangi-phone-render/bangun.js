// Set 5 — Pembangunan Pakuan. Rising wooden wall, moat, Lake Talaga (blue
// water + a column of light), rice fields behind, scaffolding, 3 workers.
// Bright day, pale green fog. Used by S8 (40.1-52.3): Baduga 'receive' then
// 'point' at the city; the camera rises and pulls back to the wide shot.
import * as THREE from 'three';
import { PX, ramp, hex, texOf, ground, woodPlanks, cobbles, rock, billboard, glow } from './px.js';
import { mat, mesh, box, mats, crate, barrel, ridge } from './kit.js';
import { sky, particles, flick, shaft } from './fx.js';
import { makeSunda } from './chars_sunda.js';
import { track, seg, ss } from './lib.js';

// —— Water texture (blue with light streaks), tileable along x ——
function waterTex() {
  const P = new PX(96, 48);
  const W = ramp(['#14324e', '#1e4a6e', '#2a6a96', '#4a96c0', '#8ac8e0'], .45);
  P.fill((x, y) => {
    let v = .45 + ((x * 5 + y * 11) % 7 === 0 ? .25 : 0) + ((y % 6 === 0) ? .12 : 0);
    if ((x + y * 3) % 13 === 0) v += .2;
    return W(v, x, y);
  });
  return P.done();
}

// —— Dry grass tuft ——
function tuftTex() {
  const P = new PX(16, 16);
  const G = ramp(['#2e4420', '#4a6428', '#7a8a3a', '#b89a4a'], .45);
  for (const [x0, hgt, lean] of [[3, 12, -1], [6, 14, 0], [9, 11, 1], [12, 13, 0], [5, 9, 1], [11, 9, -1]]) {
    for (let y = 0; y < hgt; y++) P.set(x0 + Math.round(lean * y / hgt), 15 - y, G(.5 + y / hgt * .4, x0, y));
  }
  P.outline(.3);
  return texOf(P.done());
}

export function buildBangun() {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#a8c8a0', 0.008);   // one fog colour: pale green
  const SK = sky({ top: '#2f6ab8', mid: '#79b4dc', hor: '#d8ecd8', moonDir: new THREE.Vector3(.4, .6, .3), moonCol: '#fff3c0', moonI: 1.4 });
  scene.add(SK.mesh);

  // —— Light rig: bright day sun + sky hemi + warm fill by the hero ——
  const sun = new THREE.DirectionalLight('#fff0c0', 2.2);
  sun.position.set(12, 18, 10); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -24; sun.shadow.camera.right = 24; sun.shadow.camera.top = 24; sun.shadow.camera.bottom = -24;
  sun.shadow.camera.near = 1; sun.shadow.camera.far = 70; sun.shadow.bias = -0.0004;
  scene.add(sun);
  scene.add(new THREE.HemisphereLight('#cfe8ff', '#4a5a3a', 1.25));
  const fill = new THREE.PointLight('#ffe8c0', 0.8, 10, 2); scene.add(fill);

  const MM = mats();

  // —— Ground: green fields + dirt work site ——
  const gnd = mat(ground(96, 96, {
    grass: ['#2a4420', '#3f6028', '#557a36', '#6a9448', '#8ab05e'],
    dirt: ['#3a2f1c', '#5a4a2e', '#7a6238', '#967a48'],
    seed: 41,
  }));
  const groundMesh = mesh(new THREE.PlaneGeometry(80, 80).rotateX(-Math.PI / 2), gnd);
  scene.add(groundMesh);

  // —— The rising wall (z=-4): posts always up; log rows appear one by one.
  // The centre bay (x -1.75..1.75) only ever gets 2 rows — an unfinished
  // gate gap. Lake Talaga sits on the axis behind it, so the lake and its
  // light column show THROUGH the gap in the pull-back wide; a full-height
  // wall would hide the flat lake entirely from any front camera.
  const wallGroup = new THREE.Group(); wallGroup.position.set(0, 0, -4); scene.add(wallGroup);
  for (const x of [-6.5, -3.25, -1.75, 1.75, 3.25, 6.5]) {
    const post = box(.55, 3.6, .55, MM.beam); post.position.set(x, 0, 0); wallGroup.add(post);
  }
  const wallRows = [];
  // Bays rise at different speeds, so the wall reads as construction in
  // stages, not a flat finished wall: left bay full height early, right
  // bay only 3 rows at the S8 still (lt 9.4), full by the end of the shot.
  for (let i = 0; i < 5; i++) {
    for (const [cx, base, step] of [[-4.375, 1.5, 1.6], [4.375, 4.0, 2.0]]) {
      const rowM = box(5.25, .5, .5, MM.plank);
      rowM.position.set(cx, 0.6 + i * 0.55, 0); rowM.visible = false;
      wallGroup.add(rowM); wallRows.push({ m: rowM, at: base + i * step });
    }
  }
  for (let i = 0; i < 2; i++) {   // centre bay: only 2 rows, the gate gap stays open
    const rowM = box(3.5, .5, .5, MM.plank);
    rowM.position.set(0, 0.6 + i * 0.55, 0); rowM.visible = false;
    wallGroup.add(rowM); wallRows.push({ m: rowM, at: 1.5 + i * 1.6 });
  }
  // A finished wall segment at the left, for contrast with the rising middle
  const doneSeg = box(3.2, 3.4, .5, MM.plank); doneSeg.position.set(-8.6, 0, -4); scene.add(doneSeg);
  const donePost = box(.55, 3.6, .55, MM.beam); donePost.position.set(-7.0, 0, -4); scene.add(donePost);

  // —— Scaffolding beside the wall (left + right) ——
  function makeScaf(x, z, postHalf = 1.2, plankW = 2.8, withRope = false) {
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    for (const px of [-postHalf, postHalf]) { const p = box(.18, 4.2, .18, MM.beam); p.position.set(px, 0, 0); g.add(p); }
    for (const y of [1.6, 3.0]) { const pl = box(plankW, .14, .7, MM.plank); pl.position.set(0, y, 0); g.add(pl); }
    const br = box(.14, 4.6, .14, MM.beam); br.position.set(0, 0, 0); br.rotation.z = .42; g.add(br);
    if (withRope) { const rp = box(.05, 2.6, .05, MM.beam, { cast: false }); rp.position.set(postHalf, 3.0, 0); rp.rotation.z = .5; g.add(rp); }
    return g;
  }
  makeScaf(-4.5, -2.4, 1.2, 2.8, true);
  makeScaf(4.3, -3.0, 0.9, 2.2, false);

  // —— Moat: a dug trench in front of the wall, water scrolling along it ——
  const trench = box(14, .12, 1.7, mat(cobbles(48, 48, { cols: ['#1c140e', '#33241a', '#4a3423'], seed: 21 })), { cast: false });
  trench.position.set(0, 0, -1.2); scene.add(trench);
  const waterT = texOf(waterTex(), { repeat: [6, 1] });
  const moat = new THREE.Mesh(new THREE.PlaneGeometry(13.6, 1.3).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ map: waterT, roughness: .35, metalness: .1 }));
  moat.position.set(0, 0.1, -1.2); moat.receiveShadow = true; scene.add(moat);

  // —— Lake Talaga (on the axis, behind the wall's gate gap): blue water +
  // a column of light + glow. Visible through the gap in the pull-back wide.
  const lakeT = texOf(waterTex(), { repeat: [3, 2] });
  const lake = new THREE.Mesh(new THREE.PlaneGeometry(7, 4.5).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ map: lakeT, roughness: .3, metalness: .15 }));
  lake.position.set(0, 0.06, -9); lake.receiveShadow = true; scene.add(lake);
  const col = shaft(7, .6, 2.4, '#cfe8ff', { k: .18, fall: 1.2 });   // was .3: the beam blew out into a giant white trapezoid in the S8 still
  col.position.set(0, 7.5, -9); scene.add(col);
  const lakeGlow = glow('#bfe0ff', 3.2, 1); lakeGlow.position.set(0, 0.5, -9); lakeGlow.material.opacity = .55; scene.add(lakeGlow);

  // —— Rice fields behind: NO separate terrace geometry — flat terraces
  // behind a 3.4 m wall are invisible from every S8 camera in 9:16 (the
  // sightline over the wall never reaches them). The green ground + the
  // ridge behind the wall carry the "sawah di belakang" read instead.
  // Distant hills behind the fields + lake
  const hill = ridge(70, 8, '#5a7a52', 12); hill.position.set(0, 0, -24); scene.add(hill);

  // —— Foreground: plank stack, crates, barrel, grass tufts ——
  // Moved inward (x ±4.8/3.6 → ±3.2/2.6, z 3.4–4.6 → 5.6–5.8): at the wide
  // pull-back they sat cut at the bottom corners as stray boxes; now they
  // read as one foreground cluster framing Baduga from below.
  for (let i = 0; i < 4; i++) { const pl = box(2.2, .18, .5, MM.plank); pl.position.set(2.6, i * .2, 5.6); scene.add(pl); }
  const c1 = crate(.8); c1.position.set(3.2, 0, 5.8); scene.add(c1);
  const b1 = barrel(.35, .9); b1.position.set(-3.2, 0, 5.8); scene.add(b1);
  const TT = tuftTex();
  for (const [x, z, s] of [[-2.6, 6.4, 1.0], [2.6, 6.8, 1.0], [-3.2, 5.0, .9], [1.8, 7.6, .9], [-5.6, 2.0, 1.0], [5.8, 1.4, .9]]) {
    const t = billboard(TT, .9 * s, .9 * s, { shadow: false });
    t.position.set(x, 0, z); scene.add(t);
  }
  const rockMat = mat(rock(96, 96, { seed: 7, cols: ['#2a241c', '#4a4030', '#6a5c44', '#8a7a58', '#a89468'] }));
  for (const [x, z, w, h, d, ry] of [[-2.2, 4.8, .9, .6, .7, .4], [5.4, 5.2, .8, .5, .6, 1.1]]) {
    const r = box(w, h, d, rockMat); r.position.set(x, 0, z); r.rotation.y = ry; scene.add(r);
  }

  // —— Busy-site props (S8 v2: "kurang rame") ——
  // Dirt mounds dug out of the moat, along its front edge
  for (const [x, z, s, ry] of [[-3.2, 0.1, 1.0, .3], [-1.2, 0.3, .8, 1.1], [1.4, 0.1, 1.1, .6], [3.2, 0.4, .9, 1.5]]) {
    const m = box(.95 * s, .45 * s, .8 * s, rockMat); m.position.set(x, 0, z); m.rotation.y = ry; scene.add(m);
  }
  // Brick stacks (red-brown) near the carriers
  const brickMat = mat(rock(96, 96, { seed: 11, cols: ['#3d1710', '#5e2418', '#7d3320', '#96503a', '#b06a48'] }));
  for (const [bx, bz] of [[2.6, -2.4], [-3.4, -2.0]]) {
    for (let l = 0; l < 3; l++) {
      const b = box(.95 - l * .08, .2, .55, brickMat);
      b.position.set(bx + (l % 2 ? .06 : -.04), l * .21, bz); b.rotation.y = (l % 2 ? .12 : -.08); scene.add(b);
    }
  }
  // Log pile (left mid-ground) + second plank stack (left foreground)
  for (let l = 0; l < 3; l++) {
    const lg = box(1.9 - l * .3, .26, .26, MM.beam);
    lg.position.set(-3.0, l * .27, 1.6); lg.rotation.y = .15 * (l % 2 ? 1 : -1); scene.add(lg);
  }
  for (let i = 0; i < 3; i++) { const pl = box(2.0, .18, .5, MM.plank); pl.position.set(-2.4, i * .2, 5.6); scene.add(pl); }
  // Hand cart (bed + 2 wheels + handles) with a crate on it, mid-ground right
  const cart = new THREE.Group(); cart.position.set(1.6, 0, 1.2); scene.add(cart);
  const bed = box(1.5, .12, .85, MM.plank); bed.position.set(0, .55, 0); cart.add(bed);
  const wheelGeo = new THREE.CylinderGeometry(.28, .28, .08, 12); wheelGeo.rotateX(Math.PI / 2);
  for (const wx of [-.55, .55]) { const wh = mesh(wheelGeo, MM.beam); wh.position.set(wx, .28, 0); cart.add(wh); }
  for (const hx of [-.25, .25]) { const hd = box(.05, .05, 1.1, MM.beam); hd.position.set(hx, .42, .85); cart.add(hd); }
  const cartCrate = crate(.5); cartCrate.position.set(.1, .62, 0); cart.add(cartCrate);
  // Mortar barrel for the mixing worker + stake for the hammer worker
  const mortar = barrel(.3, .7); mortar.position.set(-2.05, 0, 0.35); scene.add(mortar);
  const stake = box(.12, .55, .12, MM.beam); stake.position.set(1.5, 0, -3.5); stake.rotation.z = .08; scene.add(stake);

  // —— Bright pollen/dust ——
  const dust = particles(80, (i, t, o) => {
    o.x = ((i * 7.3) % 20) - 10 + Math.sin(t * .12 + i) * .6;
    o.y = ((i * 3.1) % 7) + .3 + Math.sin(t * .2 + i * 2) * .3;
    o.z = ((i * 5.7) % 20) - 10 + Math.cos(t * .1 + i) * .4;
    o.a = .22 + .14 * Math.sin(t * .9 + i * 1.7); o.s = .05 + (i % 3) * .02; o.r = 1; o.g = .92; o.b = .6;
  }, { soft: 1 });
  scene.add(dust);

  // —— Characters ——
  // 8 workers, each with its own activity cycle (acts) and phase (ph).
  // ph is chosen so that at the S8 still (t=49.5, floor(t/1.8)=27) every
  // worker shows its main activity pose, not its idle reset.
  const baduga = makeSunda('baduga'); baduga.root.position.set(0, 0, 3.2); scene.add(baduga.root);
  const workers = [
    { c: makeSunda('pekerja', 0), x: -2.2, z: -2.8, acts: ['lift', 'idle0'], ph: 1 },   // lifting a plank at the left scaffold
    { c: makeSunda('pekerja', 1), x: 2.5, z: -0.4, acts: ['pull', 'idle0'], ph: 1 },    // hauling a rope
    { c: makeSunda('pekerja', 2), x: -3.3, z: -1.0, acts: ['dig', 'idle0'], ph: 1 },    // digging the moat, left
    { c: makeSunda('pekerja', 0), x: 3.4, z: -1.6, acts: ['carry', 'carryStep'], ph: 1 }, // carrying bricks to the wall
    { c: makeSunda('pekerja', 1), x: 1.0, z: -3.2, acts: ['hammer', 'idle0'], ph: 1 },  // hammering a stake at the wall base
    { c: makeSunda('pekerja', 2), x: 0.2, z: -0.6, acts: ['dig', 'idle0'], ph: 1 },     // digging the moat, centre
    { c: makeSunda('pekerja', 0), x: -2.6, z: 0.2, acts: ['mix', 'idle0'], ph: 1 },     // stirring mortar at the barrel
    { c: makeSunda('pekerja', 1), x: 1.6, z: 2.1, acts: ['w0', 'w1', 'w2', 'w3'], ph: 0 }, // pushing the hand cart
  ].map(w => { w.c.root.position.set(w.x, 0, w.z); scene.add(w.c.root); return w; });

  // Camera: rising pull-back — hero close -> the whole city (wall, moat, lake, fields)
  const camP = track([[0, [0, 3.2, 8.5]], [5, [0, 5.5, 13]], [12.2, [0, 11, 24]]]);
  const camL = track([[0, [0, 1.3, 3.2]], [5, [0, 1.8, 0]], [12.2, [0, 2, -4]]]);
  const _v = new THREE.Vector3();

  function update(t, shot, cam, post) {
    const lt = t - shot.a;
    cam.up.set(0, 1, 0);   // defensive: peta.js sets cam.up to (0,0,-1); restore it here
    cam.position.set(...camP(lt)); cam.fov = 36; cam.updateProjectionMatrix(); cam.lookAt(...camL(lt));
    // Baduga keyposes (instant cuts): 'receive' (lt 0-4, crown in his hands) -> 'point' at the city
    baduga.frame(lt < 4 ? 'receive' : 'point'); baduga.face(cam);
    // Workers cycle their own activity (1.8 s per pose, phase-offset per
    // worker so the S8 still catches each one mid-activity, never idle)
    workers.forEach(w => { w.c.frame(w.acts[Math.floor(t / 1.8 + w.ph) % w.acts.length]); w.c.face(cam); });
    // The wall rises row by row, one row every ~1.6 s from lt 1.5 (side bays
    // to 5 rows; the centre gate gap stops at 2)
    wallRows.forEach(r => { r.m.visible = lt > r.at; });
    // Water flows: the moat texture scrolls; the lake column breathes
    waterT.offset.x = (t * 0.03) % 1;
    lakeT.offset.x = (t * 0.015) % 1;
    col.material.uniforms.k.value = .18 * flick(t, 4.1);   // was .3 — this line overwrites the constructor k every frame, so the first S8 fix (constructor only) had no visible effect
    lakeGlow.material.opacity = .5 + .12 * Math.sin(t * 1.4);
    // Focus: on Baduga early, then out to the city (wall/lake midpoint) as the camera pulls back
    const focusP = lt < 4 ? _v.set(0, 1.3, 3.2) : _v.set(0, 2, -4);
    post.dof.focus = cam.position.distanceTo(focusP);
    post.dof.aper = 200; post.dof.maxCoc = 22;
    fill.position.set(0.4, 2.0, 5.4);
    dust.userData.update(t);
  }
  return { scene, update, baduga, workers };
}
