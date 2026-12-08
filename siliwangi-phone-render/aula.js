// Set 2 — Aula istana (interior). Cold blue ambient, dark edges, ONE warm
// hanging lamp above the crown-handover point. Used by S3 (12.6-16.3) and
// S4 (16.3-20.8). Portrait-first: plank floor in the bottom third, tall
// windows + columns stacked upward, dark ceiling.
// S4 native move: the lamp ignites at lt≈0.8 (start of "Artinya…") and its
// swing makes the shadows sway across the floor.
import * as THREE from 'three';
import { PX, ramp, hex, texOf, woodPlanks, glow, billboard } from './px.js';
import { mat, mesh, box, mats, crate, barrel } from './kit.js';
import { sky, particles, flick, beamCard } from './fx.js';
import { makeSunda } from './chars_sunda.js';
import { track, seg, ss } from './lib.js';

// —— Cold tall window (moonlight blue, NOT the warm windowMat): frame + panes ——
function coldWindowTex() {
  const P = new PX(16, 40), F = ramp(['#0c0a10', '#1c1418', '#33241c']), G = ramp(['#1c2a44', '#3a5478', '#6a8ab0', '#a8c0d8']);
  P.fill((x, y) => {
    const fr = x === 0 || x === 15 || y === 0 || y === 39 || x === 7 || x === 8 || y === 13 || y === 14 || y === 26 || y === 27;
    if (fr) return F(y === 0 || x === 0 ? .9 : .4, x, y);
    const v = .75 - (y / 40) * .45 + (x > 8 ? .08 : 0);   // brighter at the top
    return G(v, x, y);
  });
  return P.done();
}

// —— Deep-red carpet with a gold border, drawn once, spanning the whole rug ——
function carpetTex() {
  const P = new PX(48, 88);
  const R = ramp(['#2a0a08', '#4a1410', '#6e1e16', '#8a2a20'], .45);
  const G = ramp(['#7a5a24', '#b88c3e', '#e6c26a'], .22);
  P.fill((x, y) => {
    const border = x < 3 || x > 44 || y < 3 || y > 84;
    const inner = x < 6 || x > 41 || y < 6 || y > 81;
    if (border) return G(.8, x, y);
    if (inner) return R(.25, x, y);
    let v = .55 + ((x * 7 + y * 3) % 5 === 0 ? .12 : 0);
    return R(v, x, y);
  });
  return texOf(P.done());
}

export function buildAula() {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#0d1526', 0.016);   // one fog colour for the set: cold ink-blue
  const SK = sky({ top: '#0a1226', mid: '#16233c', hor: '#2a3450', moonDir: new THREE.Vector3(-.4, .3, -.6), moonCol: '#8aa0c8', moonI: .6 });
  scene.add(SK.mesh);

  // —— Light rig: cold blue ambient (big) vs ONE warm practical (small) ——
  // Front lights do the work: directional lights don't decay, so a cool
  // front directional + strong hemi keep the sprite fronts readable; the
  // moon through the windows is a backlight and cannot light them.
  const hemi = new THREE.HemisphereLight('#33456a', '#120c10', 1.25); scene.add(hemi);
  const moon = new THREE.DirectionalLight('#7a9ac8', 0.9); moon.position.set(-6, 7, -8); scene.add(moon);
  const front = new THREE.DirectionalLight('#9ab0d0', 1.1); front.position.set(3, 9, 14); scene.add(front);
  const fill = new THREE.PointLight('#8a9cc0', 6, 11, 2); scene.add(fill);   // cool front fill so the sprites stay readable

  const MM = mats();

  // —— Floor: dark planks + red carpet under the handover point ——
  const floorMat = mat(woodPlanks(96, 96, { cols: ['#1a100c', '#2e1d14', '#452a1b', '#5c3a24', '#74492b'], pw: 6, len: 48, seed: 5 }));
  const floor = mesh(new THREE.PlaneGeometry(18, 16).rotateX(-Math.PI / 2), floorMat);
  floor.position.set(0, 0, 1.5); scene.add(floor);
  const carpet = new THREE.Mesh(
    new THREE.BoxGeometry(3.0, .05, 5.5).translate(0, .025, 0),
    new THREE.MeshStandardMaterial({ map: carpetTex(), roughness: .95 }));
  carpet.castShadow = carpet.receiveShadow = true; carpet.position.set(-0.1, 0, 2.2); scene.add(carpet);

  // —— Back wall + side walls (dark wood) ——
  const backWall = box(16, 6.5, .4, MM.plankDark); backWall.position.set(0, 0, -4.6); scene.add(backWall);
  const sideL = box(.4, 6.5, 10, MM.plankDark); sideL.position.set(-7.2, 0, .4); scene.add(sideL);
  const sideR = box(.4, 6.5, 10, MM.plankDark); sideR.position.set(7.2, 0, .4); scene.add(sideR);
  // Ceiling beams (dark, high — only their lower edges catch the lamp)
  for (const z of [-3, 0, 3]) { const b = box(15, .4, .5, MM.beam, { cast: false }); b.position.set(0, 5.9, z); scene.add(b); }

  // —— Tall cold windows on the back wall + faint blue shafts ——
  // The 9:16 wedge is narrow (half-width only ~2.4 m at the back wall), so the
  // windows sit at ±2.2 / 0 — any wider and they leave the frame.
  const winTex = texOf(coldWindowTex());
  const winMat = new THREE.MeshStandardMaterial({ map: winTex, emissiveMap: winTex, emissive: new THREE.Color('#ffffff'), emissiveIntensity: .6, roughness: .6 });
  const shafts = [];
  for (const x of [-2.2, 0, 2.2]) {
    const q = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 3.2), winMat);
    q.position.set(x, 2.0, -4.38); scene.add(q);
    const sill = box(1.5, .1, .25, MM.beam, { cast: false }); sill.position.set(x, .35, -4.3); scene.add(sill);
    if (x !== 0) {   // the centre window sits behind the kings; shafts only from the side windows
      const sh = beamCard(7, .5, 1.6, '#5a7ab0', { k: .10, fall: 1.4 });
      sh.userData.origin = new THREE.Vector3(x, 3.4, -4.3);
      sh.userData.dir = new THREE.Vector3(-Math.sign(x) * .25, -.55, 1).normalize();
      scene.add(sh); shafts.push(sh);
    }
  }

  // —— Columns: two pairs inside the visible wedge, flanking the centre window ——
  for (const [x, z] of [[-1.1, -3.0], [1.1, -3.0], [-1.1, -0.5], [1.1, -0.5]]) {
    const c = box(.5, 5.2, .5, MM.beam); c.position.set(x, 0, z); scene.add(c);
    const cap = box(.75, .25, .75, MM.beam, { cast: false }); cap.position.set(x, 5.2, z); scene.add(cap);
    const base = box(.75, .3, .75, MM.beam, { cast: false }); base.position.set(x, 0, z); scene.add(base);
  }

  // —— Props at the edges (kept inside the visible wedge) ——
  const c1 = crate(.8); c1.position.set(-2.4, 0, -3.6); scene.add(c1);
  const b1 = barrel(.35, .9); b1.position.set(2.4, 0, -3.4); scene.add(b1);
  const c2 = crate(.7); c2.position.set(1.5, 0, 1.0); scene.add(c2);

  // —— THE hanging lamp: chain + head, swaying from a ceiling anchor above (-0.1, 2.2) ——
  // Head hangs at y 2.8: low enough to stay inside the S4 push-in frame (the
  // top of that frame at the lamp's distance is ~y 3.0), just above the crowns.
  const lampAnchor = new THREE.Group(); lampAnchor.position.set(-0.1, 5.9, 2.2); scene.add(lampAnchor);
  const chain = box(.07, 3.1, .07, MM.beam, { cast: false }); chain.position.set(0, -3.1, 0); lampAnchor.add(chain);
  const lampHead = new THREE.Mesh(new THREE.BoxGeometry(.34, .4, .34),
    new THREE.MeshBasicMaterial({ color: '#ffc06a' }));
  lampHead.position.set(0, -3.1, 0); lampAnchor.add(lampHead);
  const lampShade = new THREE.Mesh(new THREE.ConeGeometry(.42, .3, 4),
    new THREE.MeshStandardMaterial({ color: '#4a2e1a', roughness: .9 }));
  lampShade.rotation.y = Math.PI / 4; lampShade.position.set(0, -2.88, 0); lampAnchor.add(lampShade);
  const lampHalo = glow('#ffb45e', 1.7, 1); lampHalo.position.set(0, -3.1, 0); lampAnchor.add(lampHalo);
  const lampLight = new THREE.PointLight('#ffb45e', .5, 9, 2);
  lampLight.castShadow = true; lampLight.shadow.bias = -0.004; lampLight.shadow.mapSize.set(1024, 1024);
  lampLight.position.set(0, -3.1, 0); lampAnchor.add(lampLight);

  // —— THE shared crown (S4 only): a real prop billboard at the handover point ——
  // The sprite's own 5 px miniCrown bloomed to a dot at the S4 distance and the
  // handover did not read. This 0.34 m prop (band + 3 spikes + jewels) sits
  // between the two sprite planes (Ling 2.2 / Baduga 2.28), its bottom in
  // their hands, so it reads as ONE crown held by two hands. It occludes the
  // miniCrown behind it (same screen spot, bigger) — no double crown.
  const crownTex = (() => {
    const P = new PX(14, 10);
    const G = ramp(['#7a5a1c', '#b88c2e', '#e8c25a', '#ffe9a0'], .22);
    P.poly([[0, 10], [0, 7], [14, 7], [14, 10]], (x, y) => G(.8, x, y));   // band
    P.poly([[1, 7], [3, 1], [5, 7]], (x, y) => G(.9, x, y));               // left spike
    P.poly([[5, 7], [7, 0], [9, 7]], (x, y) => G(1, x, y));                // centre spike
    P.poly([[9, 7], [11, 1], [13, 7]], (x, y) => G(.9, x, y));             // right spike
    P.set(7, 8, '#c23a22'); P.set(3, 8, '#c23a22'); P.set(11, 8, '#c23a22'); // jewels
    P.outline(.3);
    return texOf(P.done());
  })();
  const crownProp = billboard(crownTex, .34, .22, { em: crownTex, emCol: '#ffcf6a', emI: 1.0, shadow: false });
  crownProp.position.set(-0.25, .84, 2.24); crownProp.visible = false; scene.add(crownProp);

  // —— Cold dust motes, drifting in the window light ——
  const dust = particles(70, (i, t, o) => {
    o.x = ((i * 7.3) % 12) - 6 + Math.sin(t * .1 + i) * .5;
    o.y = ((i * 3.1) % 5) + .4 + Math.sin(t * .16 + i * 2) * .25;
    o.z = ((i * 5.7) % 9) - 4 + Math.cos(t * .08 + i) * .35;
    o.a = .16 + .1 * Math.sin(t * .8 + i * 1.7); o.s = .045 + (i % 3) * .018; o.r = .65; o.g = .75; o.b = .95;
  }, { soft: 1 });
  scene.add(dust);

  // —— Characters ——
  const ling = makeSunda('linggabuana'); ling.root.position.set(-0.45, 0, 2.0); scene.add(ling.root);
  const baduga = makeSunda('baduga'); baduga.root.position.set(0.55, 0, 2.35); scene.add(baduga.root);

  // Camera tracks (medium-high 3/4 from the front; S4 pushes in CLOSE on the
  // crown — the first S4 still (kings 34% of frame) did not read as a handover,
  // so the push ends at ~3.8 m: the kings fill ~74% of frame height and the
  // lamp head leaves the top edge, leaving its light, not its glow block)
  const camP3 = track([[0, [0.7, 4.4, 10.2]], [3.7, [0.5, 4.2, 9.6]]]);
  const camL3 = track([[0, [-0.1, 1.5, 2.2]], [3.7, [0, 1.4, 2.2]]]);
  const camP4 = track([[0, [0.35, 3.9, 7.8]], [4.5, [0.0, 2.9, 5.6]]]);
  const camL4 = track([[0, [-0.12, 1.25, 2.2]], [4.5, [-0.12, 1.15, 2.25]]]);

  function idleFrame(t, ph = 0) {
    return ((t + ph) % 3 < .15) ? 'blink' : 'idle' + (Math.floor((t + ph) * 1.4) % 2);
  }
  // Hand-measured handover geometry (sprite frame 34x50, SPX 1/30):
  // 'give' miniCrown centre = px (20, 23) -> (+0.10 m, 0.90 m) from Ling's root.
  // 'reach' left hand centre = px (6, 23) -> (-0.367 m, 0.90 m) from Baduga's root.
  // Same height; Baduga's left hand meets the crown when baduga.x = ling.x + 0.467.
  // BUT the unflipped 'reach' arm runs IN FRONT of the crown (Baduga's plane
  // is closer to the camera) and hides all but its peaks — verified in the
  // no-DOF still. So Baduga is FLIPPED in S3/S4: his mirrored right hand
  // (offset -0.283 m) lands on the crown's right tip, the crown stays fully
  // visible, and he faces Linggabuana — the two kings face each other.
  const CROWN = new THREE.Vector3(-0.25, 1.20, 2.2);
  const _v = new THREE.Vector3();

  function update(t, shot, cam, post) {
    const lt = t - shot.a;
    cam.up.set(0, 1, 0);   // defensive: peta.js sets cam.up to (0,0,-1); restore it here
    const is4 = shot.id === 's4';
    // —— Lamp: dim in S3, IGNITES at lt≈0.8 in S4 (start of "Artinya…") ——
    const ignite = is4 ? ss(seg(lt, 0.8, 1.4)) : 0;
    const lampK = is4 ? .12 + .88 * ignite : .12;   // S3: faint ember; S4: full blaze
    const fl = flick(t, 1.3);
    lampLight.intensity = (is4 ? 4.5 : 0.08) * (is4 ? (.35 + .65 * ignite) : 1) * fl;
    // S3: the unlit lamp is a dark amber lump (head almost black, halo ~off).
    // NOTE: setHex converts sRGB->linear, so a 0.12 factor still renders as
    // sRGB ~0.38 — the truly-dark factor is 0.02. S4: it burns bright once lit.
    lampHalo.material.opacity = (is4 ? .14 + .8 * lampK : .03) * fl;
    lampHalo.scale.setScalar(1.3 * (0.45 + 0.55 * lampK));   // was 1.7: the halo + bloom made a giant yellow block in the S4 still
    lampHead.material.color.setHex(0xffc06a).multiplyScalar(is4 ? 0.3 + 0.6 * lampK : 0.02);
    crownProp.visible = is4;   // the shared crown exists only in S4
    // Swing: the lamp sways once lit, so the shadows swing across the floor (native move)
    lampAnchor.rotation.z = 0.055 * Math.sin(t * .9) * (is4 ? ignite : 0.15);
    lampAnchor.rotation.x = 0.03 * Math.sin(t * .63 + 1) * (is4 ? ignite : 0.15);

    if (is4) {
      cam.position.set(...camP4(lt)); cam.fov = 33; cam.updateProjectionMatrix(); cam.lookAt(...camL4(lt));
      // S4 keypose sequence (instant cuts, pose is data):
      // lt 0-0.8  Ling 'give' (bowed, offering) — Baduga watches, idle
      // lt 0.8-2.2 Baduga 'reach', stepping in (two discrete staging cuts)
      // lt 2.2+   SHARED HOLD: Baduga's left hand ON the crown (x = ling.x + 0.467)
      ling.root.position.set(-0.35, 0, 2.2);
      ling.frame('give'); ling.face(cam);
      if (lt < 0.8) { baduga.root.position.set(0.30, 0, 2.28); baduga.frame(idleFrame(t)); }
      else if (lt < 2.2) { baduga.root.position.set(0.22, 0, 2.28); baduga.frame('reach'); }
      else { baduga.root.position.set(0.12, 0, 2.28); baduga.frame('reach'); }
      baduga.face(cam, true);   // flipped: faces Ling, mirrored hand on the crown
      post.dof.focus = cam.position.distanceTo(CROWN);
    } else {
      cam.position.set(...camP3(lt)); cam.fov = 36; cam.updateProjectionMatrix(); cam.lookAt(...camL3(lt));
      // S3 keypose sequence (instant cuts):
      // lt 0-1.2  Ling idle (+blink) — Baduga idle
      // lt 1.2-2.4 Ling 'point' FLIPPED (arm back toward himself: "bukan nama [ini]")
      // lt 2.4+   Ling 'point' toward Baduga (arm to the right, at Baduga)
      ling.root.position.set(-0.45, 0, 2.0);
      baduga.root.position.set(0.55, 0, 2.35);
      if (lt < 1.2) { ling.frame(idleFrame(t)); }
      else if (lt < 2.4) { ling.frame('point'); }
      else { ling.frame('point'); }
      ling.face(cam, lt >= 1.2 && lt < 2.4);   // flip only for the self-point
      baduga.frame(idleFrame(t, .8)); baduga.face(cam, true);   // flipped: faces Ling
      post.dof.focus = cam.position.distanceTo(_v.set(-0.45, 1.5, 2.0));
    }
    post.dof.aper = 200; post.dof.maxCoc = 22;
    // Window shafts always aim from their window toward the floor; faint blue
    for (const sh of shafts) sh.userData.aim(sh.userData.origin, sh.userData.dir, cam);
    fill.position.set(0, 2.6, 7.2);
    dust.userData.update(t);
  }
  return { scene, update, ling, baduga };
}
