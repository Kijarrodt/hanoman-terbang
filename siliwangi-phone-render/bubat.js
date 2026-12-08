// Set 3 — Jalan ke Bubat / gerbang Majapahit. Dirt road, dry grass, a brick
// gate far down the road, red Majapahit torches at the gate, ONE unlit Sunda
// lantern mid-road. Cold grey-blue fog, murky dusk sky — but lifted mid-tones
// so it stays readable, never black mud. Used by S5 (20.8-25.7) and S6 (25.7-31.1).
// NOTE on S5: shot.id 's5' here handles ONLY lt >= 2.8 (23.6-25.7, the road
// walk); peta.js handles lt 0-2.8 of the same shot (21.6-23.6, the map insert).
import * as THREE from 'three';
import { PX, ramp, hex, texOf, ground, woodPlanks, cobbles, rock, billboard, glow, fbm, h2 } from './px.js';
import { mat, mesh, box, mats, crate, barrel, fire, ridge } from './kit.js';
import { sky, particles, flick } from './fx.js';
import { makeSunda } from './chars_sunda.js';
import { track, seg, ss } from './lib.js';

// —— Dirt road texture (jalan tanah, not paving): brown fbm + speckles ——
function dirtTex() {
  const P = new PX(96, 96);
  const D = ramp(['#241a10', '#3a2a18', '#54381f', '#6e4a2a', '#8a6238'], .45);
  P.fill((x, y) => {
    let v = .45 + (fbm(x * .12, y * .12, 8) - .5) * .5;
    if (h2(x, y, 4) > .94) v += .25;
    if (h2(x, y, 9) > .97) v -= .3;
    return D(v, x, y);
  });
  return P.done();
}

// —— Brick texture (red-brown Majapahit brick, offset courses) ——
function brickTex() {
  const P = new PX(96, 96);
  const B = ramp(['#3a1a12', '#5a2418', '#7a3020', '#96503a'], .45);
  P.fill((x, y) => {
    const row = Math.floor(y / 6), yy = y % 6, off = (row % 2) * 8, xx = (x + off) % 16;
    if (yy === 0 || xx === 0) return hex('#241009');
    return B(.5 + (row % 3 === 0 ? .12 : 0) + ((x * 13 + y * 7) % 5 === 0 ? -.15 : 0), x, y);
  });
  return P.done();
}

// —— Dry grass tuft (golden-brown, murky dusk) ——
function tuftTex() {
  const P = new PX(16, 16);
  const G = ramp(['#3a2f1c', '#5a4a26', '#7a6232', '#a8905a'], .45);
  for (const [x0, hgt, lean] of [[3, 12, -1], [6, 14, 0], [9, 11, 1], [12, 13, 0], [5, 9, 1], [11, 9, -1]]) {
    for (let y = 0; y < hgt; y++) P.set(x0 + Math.round(lean * y / hgt), 15 - y, G(.5 + y / hgt * .4, x0, y));
  }
  P.outline(.3);
  return texOf(P.done());
}

// —— Bare dead tree (dark branches, no leaves) ——
function deadTreeTex() {
  const P = new PX(48, 72);
  const B = ramp(['#14100c', '#241a12', '#3a2a1a'], .45);
  P.line(24, 71, 24, 30, B(.6, 0, 0)); P.line(23, 71, 23, 32, B(.4, 0, 0));
  P.line(24, 44, 12, 26, B(.6, 0, 0)); P.line(24, 38, 36, 20, B(.6, 0, 0));
  P.line(24, 50, 34, 36, B(.5, 0, 0)); P.line(24, 34, 16, 22, B(.5, 0, 0));
  P.line(12, 26, 8, 16, B(.7, 0, 0)); P.line(36, 20, 40, 10, B(.7, 0, 0));
  P.line(34, 36, 40, 28, B(.6, 0, 0)); P.line(16, 22, 12, 12, B(.6, 0, 0));
  P.outline(.3);
  return texOf(P.done());
}

const WALK = ['w0', 'w1', 'w2', 'w3'];
const walkFrame = (t, ph = 0) => WALK[Math.floor(t * 9 + ph) % 4];   // 4-frame cycle @ 9 fps — the sprite STEPS, it never slides

export function buildBubat() {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#5f6a78', 0.014);   // one fog colour: cold grey-blue, thin enough to stay readable
  const SK = sky({ top: '#232c44', mid: '#4a5568', hor: '#9a7a5e', moonDir: new THREE.Vector3(-.4, .25, -.8), moonCol: '#e8c090', moonI: .9 });
  scene.add(SK.mesh);

  // —— Light rig: dusk sun low behind the gate (backlight) + cool hemi + cool fill ——
  // Mid-tones lifted on purpose: hemi 1.15 and a cool fill keep the road readable
  const hemi = new THREE.HemisphereLight('#8a94a8', '#3a2f28', 1.15); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#d8a070', 1.0);
  sun.position.set(-8, 6, -14); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -20; sun.shadow.camera.right = 20; sun.shadow.camera.top = 20; sun.shadow.camera.bottom = -20;
  sun.shadow.camera.near = 1; sun.shadow.camera.far = 60; sun.shadow.bias = -0.0004;
  scene.add(sun);
  // Cool front directional (no decay): the only light that reaches the
  // sprites' camera-facing sides — the dusk sun is behind them. Without it
  // the walkers and the guards read as black silhouettes.
  const front = new THREE.DirectionalLight('#8a9cc0', 0.55); front.position.set(2, 8, 12); scene.add(front);
  const fill = new THREE.PointLight('#aab8cc', 0.9, 12, 2); scene.add(fill);

  const MM = mats();

  // —— Ground: dry grass + dirt; the road is a separate strip (ground tiles every 4 m) ——
  const gnd = mat(ground(96, 96, {
    grass: ['#3a2f1c', '#5a4a26', '#7a6232', '#8a7a44', '#a8905a'],
    dirt: ['#2a2018', '#4a3826', '#6a4e30', '#8a6a42'],
    seed: 31,
  }));
  const groundMesh = mesh(new THREE.PlaneGeometry(70, 70).rotateX(-Math.PI / 2), gnd);
  scene.add(groundMesh);
  const roadMat = mat(dirtTex());
  const road = box(3.4, .06, 26, roadMat, { cast: false }); road.position.set(0, 0, -2); scene.add(road);
  // Wheel ruts: two darker strips pressed into the road
  const rutMat = mat(cobbles(48, 48, { cols: ['#1c140e', '#33241a', '#4a3423'], seed: 15 }));
  for (const x of [-0.9, 0.9]) { const r = box(.5, .02, 26, rutMat, { cast: false }); r.position.set(x, .06, -2); scene.add(r); }

  // —— Dry grass tufts flanking the road (incl. foreground tufts near the camera path) ——
  const TT = tuftTex();
  const tufts = [[-2.4, 7.6, 1.0], [2.6, 8.0, 1.0], [-2.8, 5.2, .9], [2.9, 5.6, .9], [-2.3, 2.0, 1.0], [2.5, 1.6, .9], [-3.0, -1.0, 1.1], [3.1, -1.6, 1.0], [-2.6, -4.5, .9], [2.7, -5.0, 1.0], [-3.2, -8.0, 1.1], [3.0, -8.6, 1.0], [-2.2, 9.6, .9], [2.4, 9.8, .9]];
  for (const [x, z, s] of tufts) {
    const t = billboard(TT, .9 * s, .9 * s, { shadow: false });
    t.position.set(x, 0, z); scene.add(t);
  }

  // —— Distant hill silhouettes behind the gate + one on the far (-x) side,
  // in the S5 side camera's background (otherwise the horizon is a flat tan band) ——
  const hill1 = ridge(60, 7, '#3a4456', 4); hill1.position.set(0, 0, -22); scene.add(hill1);
  const hill2 = ridge(50, 5, '#4a5468', 9); hill2.position.set(-4, 0, -19); scene.add(hill2);
  const hill3 = ridge(50, 6, '#4a5468', 21); hill3.rotation.y = Math.PI / 2; hill3.position.set(-24, 0, 2); scene.add(hill3);

  // —— The Majapahit gate: two brick pillars + lintel + tiered cap + red banner ——
  // S6 FIX (Kartika: "gerbangnya tidak jelas"): the old gate (z -13, 7.8 m tall,
  // 7.4 m wide) was geometrically OUT of the S6 frame — its cap sat +26° above
  // the view axis (half-fov 17°), the right pillar 11.4° off-axis (half-hfov
  // 9.75°), and at 22 m from the camera with focus on Ling it blurred into
  // one red column. The gate now stands at z -7.5, 6.4 m tall / 5.8 m wide,
  // so both pillars + lintel + tiered cap fit the 9:16 frame from the S6
  // camera (verified: cap top +16.8° vs half-vfov 19° at fov 38; cap edges
  // within ±10.7° vs half-hfov 11°). S5 is unaffected: from its lateral camera
  // the gate is ~42° off-axis, still out of frame.
  const brick = mat(brickTex());
  for (const x of [-2.0, 2.0]) { const p = box(1.3, 4.2, 1.3, brick); p.position.set(x, 0, -7.5); scene.add(p); }
  // v3 (Kartika: "Atap gerbang melayang"): AKAR MASALAH — `box()` di
  // kit.js menaruh y posisi di TEPI BAWAH (geometri ditranslasi h/2), jadi
  // lintel di y 4,7 membentang 4,7–5,7 sementara pilar hanya sampai 4,2:
  // celah langit 0,5 m antara puncak pilar dan bawah lintel, atap
  // mengambang. Perbaikan: lintel y 4,7→4,2 (4,2–5,2, duduk TEPAT di atas
  // pilar), cap y 5,55→5,2 (5,2–5,9), capTop y 6,15→5,9 (5,9–6,4) — tiap
  // lapis bersentuhan tanpa celah, total tinggi tetap 6,4 m. Panji ikut
  // turun y 1,55→1,35 (1,35–4,2) supaya ujungnya bertemu bawah lintel.
  // Cap juga diganti ke MM.roof3 (sirap lebih terang, seperti perbaikan
  // atap istana v2) supaya atap tidak lagi massa gelap.
  const lintel = box(5.6, 1.0, 1.1, brick); lintel.position.set(0, 4.2, -7.5); scene.add(lintel);
  const cap = box(5.8, .7, 1.6, MM.roof3); cap.position.set(0, 5.2, -7.5); scene.add(cap);
  const capTop = box(4.4, .5, 1.2, MM.roof2); capTop.position.set(0, 5.9, -7.5); scene.add(capTop);
  const banTex = (() => {
    const P = new PX(16, 48);
    const R = ramp(['#4a0d0d', '#7a1616', '#a8231a', '#c23a22'], .45);
    P.fill((x, y) => { if (x < 1 || x > 14 || y < 1) return R(.9, x, y); if (y > 44) return null; return R(.55 + (x > 8 ? .12 : 0) - (y / 48) * .2, x, y); });
    P.outline(.3);
    return texOf(P.done());
  })();
  // NOTE: billboard() anchors at the BOTTOM (position.y = bottom edge) —
  // the v2 value 4.4 made the banner span 4.4–7.25, poking above the cap
  // (6.4) and out of the frame. y 1.55 hangs it from the lintel (bottom
  // 4.2) down to 1.55, inside the gate opening.
  const ban = billboard(banTex, .95, 2.85, { shadow: true }); ban.position.set(0, 1.35, -6.8); scene.add(ban); // v3: ujung atas (4,2) bertemu bawah lintel

  // —— Red Majapahit torches flanking the gate (the danger practicals) ——
  // Moved with the gate (z -11.5 → -6.5, x ±3.3 → ±2.9): they frame the
  // pillars (outer edge 2.65) and wash the brick warm.
  const torches = [];
  for (const [i, x] of [[0, -2.9], [1, 2.9]]) {
    const pole = box(.12, 2.4, .12, MM.beam, { cast: false }); pole.position.set(x, 0, -6.5); scene.add(pole);
    const fl = fire(.95, { i: 3.4, seed: i * 3 }); fl.position.set(x, 2.4, -6.5); scene.add(fl);
    const halo = glow('#ff5a2a', 1.5, 1); halo.position.set(x, 2.75, -6.5); scene.add(halo);
    const li = new THREE.PointLight('#ff5a2a', 6, 10, 2);
    if (i === 0) { li.castShadow = true; li.shadow.bias = -0.004; li.shadow.mapSize.set(1024, 1024); }
    li.position.set(x, 2.8, -6.2); scene.add(li);
    torches.push({ flame: fl, halo, light: li, base: 6, seed: i * 3.7 });
  }

  // —— ONE unlit Sunda lantern mid-road (dead, tilted — the Sunda light is out) ——
  // At (1.45, 4.2): on the road's right edge, clear of the right guard
  // (at x 1.1) in the S6 frame — at x 1.2 the pole overlapped him.
  // S6 FIX: with the S6 camera pulled back, the lantern pole (2.1 m tall at
  // 7.5 m from the camera) would loom in front of the right guard, dead on
  // the view axis — it is hidden in S6 only (S5 keeps it).
  const lantern = [];
  const lanPole = box(.1, 2.1, .1, MM.beam, { cast: false }); lanPole.position.set(1.45, 0, 4.2); lanPole.rotation.z = .06; scene.add(lanPole); lantern.push(lanPole);
  const lanHead = new THREE.Mesh(new THREE.BoxGeometry(.26, .34, .26),
    new THREE.MeshStandardMaterial({ color: '#1c1a20', roughness: .9 }));
  lanHead.position.set(1.51, 2.2, 4.2); lanHead.rotation.z = .08; scene.add(lanHead); lantern.push(lanHead);
  const lanCap = new THREE.Mesh(new THREE.ConeGeometry(.24, .18, 4),
    new THREE.MeshStandardMaterial({ color: '#241a12', roughness: .9 }));
  lanCap.rotation.y = Math.PI / 4; lanCap.position.set(1.51, 2.45, 4.2); scene.add(lanCap); lantern.push(lanCap);

  // —— Dead tree + rocks at the roadside ——
  // The tree stood at (-3.6, -6), 38° off the S5 side camera's axis — out of
  // frame; the S5 still was an empty brown band. It now stands at (-3.8, 4.0),
  // inside the visible wedge, a vertical accent left of the walkers.
  const DT = deadTreeTex();
  const dt = billboard(DT, 2.6, 3.9, { shadow: true }); dt.position.set(-3.8, 0, 4.0); scene.add(dt);
  const rockMat = mat(rock(96, 96, { seed: 7, cols: ['#2a241c', '#4a4030', '#6a5c44', '#8a7a58', '#a89468'] }));
  for (const [x, z, w, h, d, ry] of [[-2.9, 4.4, 1.0, .7, .8, .4], [3.0, 3.2, .9, .6, .8, 1.1], [-3.1, -2.6, .7, .5, .6, .8]]) {
    const r = box(w, h, d, rockMat); r.position.set(x, 0, z); r.rotation.y = ry; scene.add(r);
  }

  // —— Cold dust drifting across the road ——
  const dust = particles(60, (i, t, o) => {
    o.x = ((i * 7.3) % 16) - 8 + Math.sin(t * .12 + i) * .7 + t * .05 % 2;
    o.y = ((i * 3.1) % 5) + .3 + Math.sin(t * .18 + i * 2) * .3;
    o.z = ((i * 5.7) % 24) - 14 + Math.cos(t * .1 + i) * .4;
    o.a = .14 + .1 * Math.sin(t * .8 + i * 1.7); o.s = .05 + (i % 3) * .02; o.r = .62; o.g = .68; o.b = .78;
  }, { soft: 1 });
  scene.add(dust);

  // —— Characters ——
  const ling = makeSunda('linggabuana'); ling.root.position.set(0, 0, 6); scene.add(ling.root);
  const row = [1, 4].map((v, i) => {
    const c = makeSunda('penerus', v); c.root.position.set(i ? 0.6 : -0.7, 0, 7.3 + i * 1.3); scene.add(c.root); return c;
  });
  const guards = [0, 1].map(v => {
    // Close to Ling (z 0.6, only 1.4 m behind him): near the focus plane, so
    // the lowered spears stay sharp instead of blurring into the dark.
    const c = makeSunda('penjaga', v); c.root.position.set(v ? 1.1 : -1.1, 0, 0.6); scene.add(c.root); return c;
  });

  // Camera tracks.
  // S5: LATERAL tracking — camera due side of the road (x 8.5), looking
  // across at the group; the walk direction (-z) runs screen-right, so Ling
  // is centred, the retinue trails screen-left behind him, and the road
  // runs diagonally. Camera z follows lz (lz+2.5), lookAt z follows lz.
  // (The first version put the camera at x 3.4 beside Ling at 5.6 m: he
  // filled 42% of the frame and the retinue fell outside it.)
  // S5: camera CLOSER to the road (x 9.5 → 6.0, y 3.6 → 2.9) — at 9.5 m the
  // walkers were ~30% of frame and the road a thin band in empty brown; at
  // ~6 m they fill ~43% and the road band reads. (The gate stays out of S5
  // by geometry: from any camera near the walkers it is >20° off-axis while
  // the 9:16 horizontal half-fov is only ~10° — S6 is the gate shot.)
  const camP5 = track([[0, [6.8, 2.9, 8.5]], [2.1, [6.8, 2.9, 6.6]]]);   // x 6.0 → 6.8: at 6.0 the trailing successor fell off the left edge; the retinue is also tightened below
  const camL5 = track([[0, [0, 1.0, 6.5]], [2.1, [0, 1.0, 4.6]]]);
  // S6: v2 (Kartika: "gerbangnya tidak jelas") — the old close camera
  // (10.5→8.5 m, fov 34, lookAt at Ling) put the gate top +26° above the
  // view axis and the right pillar 11.4° off-axis: the gate never entered
  // the frame. New staging: camera pulled back and raised (13.5→11.0 m,
  // y 4.6→4.2), lookAt lifted toward the gate (y 2.2→2.0, z -0.5), fov 38
  // in S6 — the whole gate (cap top +16.8° vs half-vfov 19°; cap edges
  // ±10.7° vs half-hfov 11°) fits, Ling stays ~23–28% of frame, both
  // guards sit 6.5–8° off-axis. The push-in is kept (13.5→11.0 m).
  const camP6 = track([[0, [2.0, 4.6, 13.5]], [5.4, [1.2, 4.2, 11.0]]]);
  const camL6 = track([[0, [0.2, 2.2, -0.5]], [5.4, [0.2, 2.0, -0.5]]]);

  function idleFrame(t, ph = 0) {
    return ((t + ph) % 3 < .15) ? 'blink' : 'idle' + (Math.floor((t + ph) * 1.4) % 2);
  }

  function update(t, shot, cam, post) {
    const lt = t - shot.a;
    cam.up.set(0, 1, 0);   // defensive: peta.js sets cam.up to (0,0,-1); restore it here
    const is6 = shot.id === 's6';
    // —— S6 dimming curve: light fades toward the end of the shot, never a hard cut ——
    const dim = is6 ? 1 - 0.55 * ss(seg(lt, 2.2, 5.4)) : 1;
    hemi.intensity = 1.15 * dim; sun.intensity = 1.0 * dim;
    // S6 FIX (guards were black silhouettes): the old fill (0.9, decay 2)
    // delivered ~0.02 at 6 m, and front 0.55·dim ≈ 0.4 could not lift the
    // very dark redDark palette. In S6 the front light is raised to 0.95
    // (exempt from dim) and the fill becomes a real warm camera-side fill
    // (5.0, decay 1) — guards' backs read as dark red, not black, while
    // the dusk mood is kept by the dimmed hemi/sun. S5 keeps old values.
    front.intensity = is6 ? 0.95 : 0.55 * dim;
    fill.intensity = is6 ? 5 : 0.9 * dim;
    fill.decay = is6 ? 1 : 2;
    // S6 FIX: hide the mid-road lantern in S6 (see build note above).
    lantern.forEach(m => { m.visible = !is6; });
    SK.u.k.value = 0.55 + 0.45 * dim;
    const fl = flick(t, 2.0);
    for (const T of torches) {
      T.flame.userData.update(t, cam, dim);
      T.light.intensity = T.base * fl * dim;
      T.halo.material.opacity = .85 * fl * dim;
    }

    if (is6) {
      cam.position.set(...camP6(lt)); cam.fov = 38; cam.updateProjectionMatrix(); cam.lookAt(...camL6(lt));
      // The right guard is FLIPPED so his lowered spear points image-left,
      // toward Ling — otherwise both spears would point the same way and the
      // right one would aim off the road.
      guards.forEach((c, i) => { c.root.visible = true; c.frame('spearDown'); c.face(cam, i === 1); });
      row.forEach(c => c.root.visible = false);
      // Ling arrives (last steps) then raises his palm in refusal
      if (lt < 0.6) {
        const z = 3.2 - (lt / 0.6) * 1.2;
        ling.root.position.set(0, 0, z); ling.frame(walkFrame(t)); ling.face(cam);
      } else {
        ling.root.position.set(0, 0, 2.0); ling.frame('refuse'); ling.face(cam);
      }
      post.dof.focus = cam.position.distanceTo(new THREE.Vector3(0, 1.35, 2.0));
    } else {
      // S5 road walk, lt >= 2.8 only (peta.js owns lt 0-2.8 of this shot)
      const wt = Math.max(0, lt - 2.8);   // walk time
      cam.position.set(...camP5(wt)); cam.fov = 36; cam.updateProjectionMatrix(); cam.lookAt(...camL5(wt));
      guards.forEach(c => c.root.visible = false);
      const lz = 6.0 - wt * 0.9;   // ~0.9 m/s toward the gate
      ling.root.position.set(0, 0, lz); ling.frame(walkFrame(t)); ling.face(cam);
      // Loose group, not single file: the retinue trails behind Ling, one
      // to each side, so all three read in the side-tracking frame.
      // Tightened (±0.65, +0.8/+1.5) — the loose version (±0.9, +1.0/+2.0)
      // put the trailing successor off the left edge at the closer S5 camera.
      row.forEach((c, i) => {
        c.root.visible = true;
        c.root.position.set(i ? 0.65 : -0.65, 0, lz + 0.8 + i * 0.7);
        c.frame(walkFrame(t, 1 + i * 2)); c.face(cam);
      });
      post.dof.focus = cam.position.distanceTo(new THREE.Vector3(0, 1.1, lz));
    }
    // S6 FIX (gate blurred to mush): the gate sits ~19 m from the camera
    // while focus is on Ling at ~10 m — at aper 200 / maxCoc 22 the brick
    // courses dissolve. In S6 the DOF is loosened (aper 130, maxCoc 16):
    // the gate stays soft but structured, the tilt-shift feel survives.
    post.dof.aper = is6 ? 130 : 200; post.dof.maxCoc = is6 ? 16 : 22;
    fill.position.set(1.5, 3.0, is6 ? 6.5 : 8.0);
    dust.userData.update(t);
  }
  return { scene, update, ling, row, guards };
}
