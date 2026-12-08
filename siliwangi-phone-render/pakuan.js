// Set 1 — Halaman istana Pakuan (golden hour). Portrait-first diorama:
// floor in the bottom third, the palace stacked upward, narrow sky.
// Used by S1 (one king) and S9 (eight kings) — same set, same framing.
import * as THREE from 'three';
import { PX, ramp, hex, texOf, ground, woodPlanks, cobbles, rock, billboard, glow } from './px.js';
import { mat, mesh, box, house, mats, crate, barrel } from './kit.js';
import { sky, particles, flick } from './fx.js';
import { makeSunda } from './chars_sunda.js';
import { track, seg, ss } from './lib.js';
import { T } from './story.js';

// —— Pixel tree (billboard): trunk + layered canopy, gold rim on the sun side ——
function treeTex() {
  const P = new PX(48, 72);
  P.rect(21, 44, 6, 28, '#3a2416'); P.rect(22, 44, 2, 28, '#5c3a22');
  const G = ramp(['#1e2a16', '#2e4420', '#4a6428', '#7a8a3a', '#b89a4a'], .45);
  P.ellipse(24, 34, 20, 15, (x, y, dx, dy) => G(.55 - dx * .2 - dy * .3 + (dx > .5 ? .18 : 0), x, y));
  P.ellipse(16, 26, 12, 9, (x, y, dx, dy) => G(.6 - dy * .25, x, y));
  P.ellipse(33, 24, 11, 9, (x, y, dx, dy) => G(.68 - dy * .2 + (dx > .3 ? .15 : 0), x, y));
  P.ellipse(24, 16, 10, 7, (x, y, dx, dy) => G(.72 - dy * .2, x, y));
  P.outline(.3);
  return texOf(P.done());
}

// —— Red banner with a gold sun (Sunda): pole + cloth billboard ——
function bannerTex() {
  const P = new PX(16, 48);
  const R = ramp(['#4a0d0d', '#7a1616', '#a8231a', '#c23a22'], .45);
  P.fill((x, y) => {
    const edge = x < 1 || x > 14 || y < 1;
    if (edge) return R(.9, x, y);
    if (y > 44) return null;   // pointed bottom
    let v = .55 + (x > 8 ? .12 : 0) - (y / 48) * .2;
    return R(v, x, y);
  });
  // Gold sun disc + rays
  const G = ramp(['#7a5a24', '#b88c3e', '#e6c26a', '#ffe9a8'], .22);
  P.ellipse(8, 12, 4, 4, (x, y, dx, dy) => G(.8 - Math.abs(dx) * .2, x, y));
  for (let a = 0; a < 8; a++) { const dx = Math.round(Math.cos(a * Math.PI / 4) * 6), dy = Math.round(Math.sin(a * Math.PI / 4) * 6); P.set(8 + dx, 12 + dy, G(.9, 0, 0)); }
  P.outline(.3);
  return texOf(P.done());
}

export function buildPakuan() {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#c98a4e', 0.011);   // warm golden fog, one fog colour for the set
  const SK = sky({ top: '#2e3358', mid: '#8a5a48', hor: '#f0a54e', moonDir: new THREE.Vector3(-.5, .18, -.6), moonCol: '#ffd9a0', moonI: 1.6 });
  scene.add(SK.mesh);

  // —— Light rig: warm low sun (key, shadowed) + warm hemisphere + cool-ish front fill ——
  // Warm low sun from the FRONT-left: front walls + front roof slopes get direct
  // golden light (sun from behind left them in shade and the roofs read as black slabs).
  const sun = new THREE.DirectionalLight('#ffb060', 2.0);
  sun.position.set(-14, 16, 18); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -22; sun.shadow.camera.right = 22; sun.shadow.camera.top = 22; sun.shadow.camera.bottom = -22;
  sun.shadow.camera.near = 1; sun.shadow.camera.far = 60; sun.shadow.bias = -0.0004;
  scene.add(sun);
  scene.add(new THREE.HemisphereLight('#e8b070', '#3a2418', 1.1));
  const bounce = new THREE.DirectionalLight('#ffd9a0', 0.6); bounce.position.set(6, 8, 20); scene.add(bounce);

  // —— Ground: dry golden grass + dirt ——
  const gnd = mat(ground(96, 96, {
    grass: ['#3a2a14', '#5a4420', '#7a5c2a', '#9a7a3a', '#b8924a'],
    dirt: ['#2a1a10', '#4a3018', '#6a4826', '#8a6238'],
    seed: 21,
  }));
  const groundMesh = mesh(new THREE.PlaneGeometry(70, 70).rotateX(-Math.PI / 2), gnd);
  scene.add(groundMesh);

  // —— Wooden terrace (floor of the bottom third) ——
  const terraceMat = mat(woodPlanks(96, 96, { cols: ['#241610', '#3a2416', '#54341f', '#6e4526', '#8a5a35'], pw: 6, len: 48, seed: 2 }));
  const terrace = box(16, .3, 10, terraceMat); terrace.position.set(0, 0, 1); scene.add(terrace);
  const step = box(5, .15, 1.2, mat(cobbles(96, 96, { cols: ['#2a2018', '#4a3826', '#6a4e30', '#8a6a42'], seed: 6 })), { cast: false });
  step.position.set(0, 0, 6.6); scene.add(step);

  // —— Foreground (v2): the bottom quarter was empty blurred wash in S1/S9 —
  // a cobble path leads the eye from the frame edge to the hero, with rocks and
  // grass tufts at the sides. Still blurred by the tilt DOF, but now it reads as
  // foreground depth instead of an empty wash.
  const pathMat = mat(cobbles(96, 96, { cols: ['#2a2018', '#4a3826', '#6a4e30', '#8a6a42'], seed: 11 }));
  const path = box(3.6, .06, 7.5, pathMat, { cast: false }); path.position.set(0, 0, 10.4); scene.add(path);
  const rockMat = mat(rock(96, 96, { seed: 7, cols: ['#2a241c', '#4a4030', '#6a5c44', '#8a7a58', '#a89468'] }));
  // v2b: first placement (|x| 3.4–6.8) fell OUTSIDE the frame — at z 8–13 the visible
  // half-width is only ~2.5–3.3 m. Rocks/tufts must flank the path inside that wedge.
  for (const [x, z, w, h, d, ry] of [[-2.6, 8.2, 1.0, .7, .8, .4], [2.7, 8.8, .9, .6, .8, 1.1], [-2.2, 10.4, .7, .5, .6, .8], [2.4, 10.9, .8, .55, .7, .2]]) {
    const r = box(w, h, d, rockMat); r.position.set(x, 0, z); r.rotation.y = ry; scene.add(r);
  }
  const tuftTex = (() => {
    const P = new PX(16, 16);
    const G = ramp(['#2e4420', '#4a6428', '#7a8a3a', '#b89a4a'], .45);
    for (const [x0, hgt, lean] of [[3, 12, -1], [6, 14, 0], [9, 11, 1], [12, 13, 0], [5, 9, 1], [11, 9, -1]]) {
      for (let y = 0; y < hgt; y++) P.set(x0 + Math.round(lean * y / hgt), 15 - y, G(.5 + y / hgt * .4, x0, y));
    }
    P.outline(.3);
    return texOf(P.done());
  })();
  for (const [x, z, s] of [[-2.9, 7.6, .9], [2.9, 7.8, .9], [-1.9, 11.0, .8], [1.9, 11.4, .8], [-3.1, 9.4, 1.0], [3.1, 9.6, 1.0]]) {
    const t = billboard(tuftTex, .9 * s, .9 * s, { shadow: false });
    t.position.set(x, 0, z); scene.add(t);
  }

  // —— Palace: main hall + upper tier + side wings (stacked upward) ——
  const MM = mats();
  const hall = house({ x: 0, z: -7, w: 10, d: 6, h: 5, wall: 'wall', roof: 'roof3', door: -1.2, chimney: false });
  scene.add(hall);
  const upper = house({ x: 0, y: 5, z: -7, w: 6, d: 5, h: 3.2, wall: 'wall', roof: 'roof3', chimney: false, windows: [[-1.5, 1.8], [1.5, 1.8]] });
  scene.add(upper);
  scene.add(house({ x: -6.3, z: -4.5, w: 4.5, d: 5, h: 3.5, wall: 'wall3', roof: 'roof3', door: 0, chimney: false }));
  scene.add(house({ x: 6.3, z: -4.5, w: 4.5, d: 5, h: 3.5, wall: 'wall3', roof: 'roof3', door: 0, chimney: false }));

  // —— Trees (billboards) flanking the courtyard ——
  const TT = treeTex();
  for (const [x, z, s] of [[-4.9, -1.5, 1], [4.9, -2, 1.1], [-4.3, -3.2, .6], [4.3, -3.4, .6]]) {
    const t = billboard(TT, 3.2 * s, 4.8 * s, { shadow: true });
    t.position.set(x, 0, z); scene.add(t);
  }

  // —— Props at the palace base + terrace edge ——
  const c1 = crate(.8); c1.position.set(-4.2, .3, -3.2); scene.add(c1);
  const b1 = barrel(.35, .9); b1.position.set(4.2, .3, -3.4); scene.add(b1);
  const c2 = crate(.7); c2.position.set(4.4, .3, -2.4); scene.add(c2);
  const c3 = crate(.8); c3.position.set(-3.4, .3, 5.0); scene.add(c3);
  const b2 = barrel(.35, .9); b2.position.set(3.3, .3, 5.2); scene.add(b2);

  // —— Banners flanking the palace door ——
  const BT = bannerTex();
  for (const x of [-3.4, 3.4]) {
    const pole = box(.09, 3.1, .09, MM.beam, { cast: false }); pole.position.set(x, .3, -3.6); scene.add(pole);
    const b = billboard(BT, .95, 2.85, { shadow: true }); b.position.set(x, .3, -3.55); scene.add(b);
  }

  // —— Garden lamps (amber practicals): v2 — the front pair stood at x=±2.2, z=5.5,
  // in front of the S9 row (kings at x=±2.75) and covered kings 2 and 7. Moved out
  // to x=±4.9, z=5.0: outside the row span (±3.85), still foreground occluders at
  // the frame edges. Back pair flanks the palace. ——
  const lamps = [];
  for (const [i, x, z] of [[0, -4.9, 5.0], [1, 4.9, 5.0], [2, -4.5, -1], [3, 4.5, -1]]) {
    const pole = box(.12, 2.2, .12, MM.beam, { cast: false }); pole.position.set(x, .3, z); scene.add(pole);
    const head = new THREE.Mesh(new THREE.BoxGeometry(.22, .3, .22), new THREE.MeshBasicMaterial({ color: '#e8913a' }));
    head.position.set(x, 2.6, z); scene.add(head);
    const halo = glow('#ffc070', 1.0, .8); halo.position.copy(head.position); scene.add(halo);
    const li = new THREE.PointLight('#ff9d4a', 5, 8, 2);
    if (i < 2) { li.castShadow = true; li.shadow.bias = -0.004; li.shadow.mapSize.set(1024, 1024); }
    scene.add(li);
    lamps.push({ head: head.position.clone(), light: li, halo, seed: i * 3.7 });
  }

  // —— Golden dust motes ——
  const dust = particles(120, (i, t, o) => {
    o.x = ((i * 7.3) % 20) - 10 + Math.sin(t * .12 + i) * .6;
    o.y = ((i * 3.1) % 6.5) + .3 + Math.sin(t * .2 + i * 2) * .3;
    o.z = ((i * 5.7) % 14) - 6 + Math.cos(t * .1 + i) * .4;
    o.a = .22 + .14 * Math.sin(t * .9 + i * 1.7); o.s = .05 + (i % 3) * .02; o.r = 1; o.g = .78; o.b = .42;
  }, { soft: 1 });
  scene.add(dust);

  // —— Front fill (warm, ~2 m in front of the hero — billboards need it) ——
  const fill = new THREE.PointLight('#ffe0b8', 1.4, 9, 2); scene.add(fill);

  // —— Characters ——
  const hero = makeSunda('baduga'); hero.root.position.set(0, .3, 2); scene.add(hero.root);
  const rowX = [-3.85, -2.75, -1.65, -0.55, 1.65, 2.75, 3.85];   // 7 successors; Baduga takes x = 0.55 in S9
  const row = rowX.map((x, i) => { const c = makeSunda('penerus', i); c.root.position.set(x, .3, 2); c.root.visible = false; scene.add(c.root); return c; });
  // The rest of the cast exists for the look (model sheet) but stays out of these two shots
  const ling = makeSunda('linggabuana'); ling.root.position.set(-2.5, .3, 2); ling.root.visible = false; scene.add(ling.root);
  const workers = [0, 1, 2].map(v => { const c = makeSunda('pekerja', v); c.root.position.set(3 + v * 1.3, .3, 4.5); c.root.visible = false; scene.add(c.root); return c; });
  const guards = [0, 1].map(v => { const c = makeSunda('penjaga', v); c.root.position.set(-4 - v * 1.3, .3, 4.5); c.root.visible = false; scene.add(c.root); return c; });

  const camP1 = track([[0, [0, 11, 26]], [3.5, [0, 9.5, 22.5]]]);
  const camL1 = track([[0, [0, 3, -1]], [3.5, [0, 2.5, -1]]]);
  const camP2 = track([[0, [0, 10.5, 24.5]], [9, [0, 10, 24]]]);
  const camL2 = track([[0, [0, 2.5, -1]], [9, [0, 2.2, -1]]]);
  const camP7 = track([[0, [0, 13, 27]], [9, [0, 10, 23.5]]]);
  const camL7 = track([[0, [0, 3.5, 0]], [9, [0, 2, 0]]]);
  const camP9 = track([[0, [0, 11, 26]], [4.5, [0, 9.5, 22.5]]]);
  const camL9 = track([[0, [0, 3, -1]], [4.5, [0, 2.5, -1]]]);
  // S10 dive: low and close, but NOT so close the hero fills the frame — at fov 30
  // a 1.67 m sprite needs ~7.8 m distance to be ~40% of frame height.
  const camP10 = track([[0, [0, 11, 26]], [2, [0, 3.0, 11]], [8, [0, 2.8, 10.5]]]);
  const camL10 = track([[0, [0, 3, -1]], [2, [0, 1.6, 3.4]], [8, [0, 1.6, 3.4]]]);

  // Crown glow sprites above each king (S7: crowns light one by one, T.lampsS7).
  // Small (0.75) and capped at .55 opacity — at 1.1/1.0 the crowns blew out into
  // white blobs and the crown shape was lost (seen in the S9 test still).
  const crownGlows = [];
  for (let i = 0; i < 8; i++) {
    const gl = glow('#ffd98a', 0.75, 1.4); gl.visible = false; scene.add(gl); crownGlows.push(gl);
  }
  // Row order, left→right: 7 successors + Baduga at index 4 (x = .55).
  const rowAll = [row[0], row[1], row[2], row[3], hero, row[4], row[5], row[6]];

  function idleFrame(t, ph = 0) {
    return ((t + ph) % 3 < .15) ? 'blink' : 'idle' + (Math.floor((t + ph) * 1.4) % 2);
  }
  // Crown emissive level per king (S7: one crown lights per king at T.lampsS7[i]).
  // S10: the hero is close to the lens — his crown at 2.2 blows out white, so 1.4.
  function crownLevel(t, shot, i) {
    if (shot.id === 's7') return .5 + 1.7 * ss(seg(t, T.lampsS7[i], T.lampsS7[i] + .6));
    if (shot.id === 's10' && i === 4) return 1.4;
    return 2.2;
  }
  function setRow(t, shot, visible, cam) {
    row.forEach((c, i) => {
      c.root.visible = visible;
      if (!visible) return;
      c.frame(idleFrame(t, i * .37)); c.face(cam);
      const lvl = crownLevel(t, shot, i < 4 ? i : i + 1);
      c.mesh.material.emissiveIntensity = lvl;
    });
    hero.mesh.material.emissiveIntensity = crownLevel(t, shot, 4);
    crownGlows.forEach((gl, i) => {
      const lvl = crownLevel(t, shot, i);
      gl.visible = visible && lvl > .6;
      const rp = rowAll[i].root.position;
      gl.position.set(rp.x, rp.y + 1.45, rp.z);
      gl.material.opacity = Math.min(.55, (lvl - .5) / 1.7);
    });
  }

  function update(t, shot, cam, post) {
    const lt = t - shot.a;
    const id = shot.id;
    ling.root.visible = false; workers.forEach(c => c.root.visible = false); guards.forEach(c => c.root.visible = false);
    if (id === 's9') {
      cam.position.set(...camP9(lt)); cam.fov = 38; cam.updateProjectionMatrix(); cam.lookAt(...camL9(lt));
      hero.root.position.set(.55, .3, 2);
      setRow(t, shot, true, cam);
      hero.frame(idleFrame(t)); hero.face(cam);
      // Focus on Baduga's crown (the band narrows onto it in main.js)
      post.dof.focus = cam.position.distanceTo(hero.root.position.clone().setY(.3 + 1.55));
    } else if (id === 's2') {
      // One king alone, near-static drift; garden lamps light one by one behind him.
      cam.position.set(...camP2(lt)); cam.fov = 38; cam.updateProjectionMatrix(); cam.lookAt(...camL2(lt));
      hero.root.position.set(0, .3, 2);
      setRow(t, shot, false, cam);
      hero.frame(idleFrame(t)); hero.face(cam);
      post.dof.focus = cam.position.distanceTo(hero.root.position.clone().setY(.3 + .7));
    } else if (id === 's7') {
      // Eight kings; crowns (and glows) light one by one, in time with the sentence.
      cam.position.set(...camP7(lt)); cam.fov = 38; cam.updateProjectionMatrix(); cam.lookAt(...camL7(lt));
      hero.root.position.set(.55, .3, 2);
      setRow(t, shot, true, cam);
      hero.frame(idleFrame(t)); hero.face(cam);
      post.dof.focus = cam.position.distanceTo(hero.root.position.clone().setY(.3 + .7));
    } else if (id === 's10') {
      // Dive low and close: Baduga steps forward (lt 0–1.5), then invites with a raised palm, smiling.
      cam.position.set(...camP10(lt)); cam.fov = 30 + 8 * (1 - ss(seg(lt, 0, 2))); cam.updateProjectionMatrix(); cam.lookAt(...camL10(lt));
      const st = ss(seg(lt, 0, 1.5));
      hero.root.position.set(.55 - .35 * st, .3, 2 + 1.4 * st);
      setRow(t, shot, true, cam);
      hero.frame(lt < .7 ? 'step' : 'invite'); hero.face(cam);
      post.dof.focus = cam.position.distanceTo(hero.root.position.clone().setY(.3 + 1.55));
    } else {
      // S1: one king alone, slow push.
      cam.position.set(...camP1(lt)); cam.fov = 38; cam.updateProjectionMatrix(); cam.lookAt(...camL1(lt));
      hero.root.position.set(0, .3, 2);
      setRow(t, shot, false, cam);
      hero.frame(idleFrame(t)); hero.face(cam);
      post.dof.focus = cam.position.distanceTo(hero.root.position.clone().setY(.3 + .7));
    }
    post.dof.aper = 200; post.dof.maxCoc = 22;   // gentler than the demo's 350: the wide palace must keep its texture under the tilt band
    // Lamps breathe; light sits 0.45 m toward the camera from its head.
    // S2: lamps light one by one (4.3 + i*1.2 s); other shots: all lit.
    const toCam = new THREE.Vector3();
    for (let i = 0; i < lamps.length; i++) {
      const L = lamps[i];
      const f = flick(t, L.seed);
      const lit = id === 's2' ? ss(seg(t, 4.3 + i * 1.2, 5.3 + i * 1.2)) : 1;
      toCam.copy(cam.position).sub(L.head).setY(0).normalize();
      L.light.position.copy(L.head).addScaledVector(toCam, .45);
      L.light.intensity = 5 * f * lit;
      L.halo.material.opacity = .8 * f * lit; L.halo.scale.setScalar(1.0 * (0.9 + .1 * f));
    }
    fill.position.set(hero.root.position.x + .4, 1.9, hero.root.position.z + 2.2);
    dust.userData.update(t);
  }
  return { scene, update, hero, row, ling, workers, guards };
}
