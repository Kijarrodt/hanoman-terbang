// Set 4 — Insert peta top-down Sunda (±3 dtk, dipakai 21.6-23.6 di dalam S5).
// A wooden game board: pixel terrain (green/brown), a gold palace icon for
// Pakuan, a red gate icon for Bubat, a dirt road between them, ONE glow marker
// travelling Pakuan -> Bubat over the 3 seconds. Straight top-down camera.
// This is an ILLUSTRATION, not an accurate map: no other place names, no
// small unreadable text — there is no text in this scene at all.
// NOTE: this set owns lt 0-2.8 of shot 's5'; bubat.js owns lt >= 2.8.
import * as THREE from 'three';
import { PX, ramp, hex, texOf, fbm, h2, glow } from './px.js';
import { mat, mesh, box, mats } from './kit.js';
import { sky, particles } from './fx.js';
import { track, seg, ss } from './lib.js';

// Board size (metres) and the road curve — the terrain texture and the moving
// marker both use roadX(z), so the marker always rides exactly on the road.
// The board is sized to the 9:16 frame: at camera height 16.5 the visible
// window is 5.6 m wide x 10.0 m tall, so the board (5.2 x 8.0 incl. frame)
// fits with a margin. (The first version was 7 x 10.5 and cropped on all sides.)
const BW = 4.8, BH = 7.6, HL = 3.0;
const roadX = z => 0.6 * Math.sin(((HL - z) / (2 * HL)) * Math.PI * 0.9) - 0.12 * ((HL - z) / (2 * HL));
const PAKUAN = { x: 0, z: HL };
const BUBAT = { x: 0.08, z: -HL };

// —— Pixel terrain: green/brown land, a river on the left, the dirt road ——
// Canvas top row = far edge (-z); canvas bottom = near edge (+z).
function terrainTex() {
  const W = 115, H = 182, P = new PX(W, H);
  const G = ramp(['#2a4420', '#3f6028', '#557a36', '#6a9448', '#8ab05e'], .45);
  const D = ramp(['#3a2f1c', '#5a4a2e', '#7a6238', '#967a48'], .45);
  const Wtr = ramp(['#1c3a5a', '#2a5a8a', '#3a7ab0', '#6aa8d0'], .45);
  P.fill((x, y) => {
    const wx = (x / W) * BW - BW / 2, wz = (y / H) * BH - BH / 2;
    // River: a blue band winding down the left side
    const riverX = -1.7 + 0.35 * Math.sin(wz * 0.6);
    if (Math.abs(wx - riverX) < 0.28) return Wtr(.6 + fbm(x * .2, y * .2, 4) * .3, x, y);
    // Road: dirt, following roadX(z)
    if (Math.abs(wx - roadX(wz)) < 0.26) return D(.5 + (fbm(x * .3, y * .3, 5) - .5) * .4, x, y);
    // Hills: brown at the far edges
    if (Math.abs(wx) > 2.1 || Math.abs(wz) > 3.4) return D(.35 + fbm(x * .1, y * .1, 6) * .4, x, y);
    // Land: green with fbm patches + darker forest clusters
    let v = .35 + fbm(x * .08, y * .08, 2) * .55;
    if (fbm(x * .05 + 9, y * .05, 7) > .62) v -= .25;
    return G(v, x, y);
  });
  return texOf(P.done());
}

// —— Gold palace icon (Pakuan), flat, drawn pixel by pixel ——
function palaceIconTex() {
  const P = new PX(32, 32);
  const G = ramp(['#7a5a24', '#b88c3e', '#e6c26a', '#ffe9a8'], .22);
  const W = ramp(['#4a3018', '#6a4826', '#8a6238'], .45);
  P.poly([[4, 14], [16, 4], [28, 14]], (x, y) => G(.7 + (y / 14) * .2, x, y));   // roof
  P.poly([[8, 20], [16, 13], [24, 20]], (x, y) => G(.8, x, y));                  // upper roof
  P.rect(7, 14, 18, 12, W(.6, 0, 0)); P.rect(7, 14, 18, 1, W(.9, 0, 0));
  P.rect(14, 20, 4, 6, G(.9, 0, 0));                                            // gold door
  P.rect(9, 17, 3, 3, G(.7, 0, 0)); P.rect(20, 17, 3, 3, G(.7, 0, 0));          // windows
  P.outline(.3);
  return texOf(P.done());
}

// —— Red brick gate icon (Bubat), flat ——
function gateIconTex() {
  const P = new PX(32, 32);
  const B = ramp(['#5a2418', '#7a3020', '#96503a'], .45);
  const G = ramp(['#7a5a24', '#b88c3e', '#e6c26a'], .22);
  P.rect(5, 8, 6, 20, B(.6, 0, 0)); P.rect(21, 8, 6, 20, B(.6, 0, 0));          // pillars
  P.rect(5, 8, 22, 4, B(.8, 0, 0));                                             // lintel
  P.poly([[3, 8], [16, 1], [29, 8]], (x, y) => B(.75, x, y));                    // cap
  P.rect(13, 12, 6, 16, G(.5, 0, 0));                                           // gate opening (dark gold)
  P.rect(14, 13, 4, 14, hex('#241009'));
  P.outline(.3);
  return texOf(P.done());
}

export function buildPeta() {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#d8cbb0', 0.004);   // one fog colour: pale neutral, barely there at this range
  const SK = sky({ top: '#7ab0d8', mid: '#b8d0c0', hor: '#e8dcc0', moonDir: new THREE.Vector3(.4, .6, .3), moonCol: '#fff3c0', moonI: .8 });
  scene.add(SK.mesh);

  // —— Light rig: bright neutral day (this is a board on a table, not a place) ——
  scene.add(new THREE.HemisphereLight('#fff4e0', '#5a4a3a', 1.3));
  const sun = new THREE.DirectionalLight('#fff0c0', 1.6); sun.position.set(4, 10, 6); scene.add(sun);

  const MM = mats();

  // —— The board: dark wood frame + terrain + thin gold inner border ——
  const frame = box(BW + .4, .3, BH + .4, MM.plankDark); frame.position.set(0, -0.15, 0); scene.add(frame);
  const terrain = new THREE.Mesh(
    new THREE.PlaneGeometry(BW, BH).rotateX(-Math.PI / 2),
    new THREE.MeshStandardMaterial({ map: terrainTex(), roughness: .92 }));
  terrain.position.set(0, 0.16, 0); terrain.receiveShadow = true; scene.add(terrain);
  const goldMat = new THREE.MeshStandardMaterial({ color: '#b88c3e', roughness: .6, metalness: .2 });
  for (const [w, d, x, z] of [[BW + .1, .08, 0, -BH / 2 - .02], [BW + .1, .08, 0, BH / 2 + .02], [.08, BH + .1, -BW / 2 - .02, 0], [.08, BH + .1, BW / 2 + .02, 0]]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, .04, d), goldMat);
    b.position.set(x, 0.17, z); scene.add(b);
  }

  // —— Place markers (flat icons lying on the board) + their static halos ——
  const palace = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: palaceIconTex(), transparent: true, alphaTest: .5 }));
  palace.position.set(PAKUAN.x, 0.2, PAKUAN.z); scene.add(palace);
  const palaceGlow = glow('#ffd76a', 1.5, 1); palaceGlow.position.set(PAKUAN.x, 0.35, PAKUAN.z); palaceGlow.material.opacity = .5; scene.add(palaceGlow);
  const gate = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 1.05).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: gateIconTex(), transparent: true, alphaTest: .5 }));
  gate.position.set(BUBAT.x, 0.2, BUBAT.z); scene.add(gate);
  const gateGlow = glow('#ff5a2a', 1.3, 1); gateGlow.position.set(BUBAT.x, 0.35, BUBAT.z); gateGlow.material.opacity = .4; scene.add(gateGlow);

  // —— THE travelling marker: a gold dot + halo riding the road Pakuan -> Bubat ——
  const dot = new THREE.Mesh(new THREE.CircleGeometry(.2, 12).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: '#ffe9a8', fog: false }));
  dot.position.set(PAKUAN.x, 0.24, PAKUAN.z); scene.add(dot);
  const marker = glow('#ffd76a', 1.2, 1); marker.position.set(PAKUAN.x, 0.4, PAKUAN.z); scene.add(marker);

  // —— Faint dust above the board ——
  const dust = particles(40, (i, t, o) => {
    o.x = ((i * 7.3) % 7) - 3.5 + Math.sin(t * .12 + i) * .4;
    o.y = .5 + ((i * 3.1) % 2) + Math.sin(t * .2 + i * 2) * .2;
    o.z = ((i * 5.7) % 10) - 5 + Math.cos(t * .1 + i) * .3;
    o.a = .14 + .08 * Math.sin(t * .8 + i * 1.7); o.s = .05 + (i % 3) * .02; o.r = 1; o.g = .85; o.b = .55;
  }, { soft: 1 });
  scene.add(dust);

  // Camera: straight top-down, drifting almost imperceptibly.
  // Height 16.5 puts the whole board (5.2 x 8.0 incl. frame) inside the
  // 5.6 x 10.0 m visible window.
  const camP = track([[0, [0, 16.5, 0.02]], [2.8, [0.25, 16.5, 0.02]]]);
  const camL = track([[0, [0, 0, 0]], [2.8, [0.1, 0, 0]]]);

  function update(t, shot, cam, post) {
    const lt = t - shot.a;
    // True top-down: looking straight down makes the view direction parallel
    // to the default up (0,1,0), which degenerates lookAt into a random roll
    // (the first still came out rotated ~20°). Point up at -z instead, so
    // Bubat sits at the top of the frame and Pakuan at the bottom.
    cam.up.set(0, 0, -1);
    // Smooth travel: eased 0 -> 1 across the 3 s insert (lt 0-2.8 of shot s5)
    const p = ss(seg(lt, 0.15, 2.65));
    const z = PAKUAN.z + (BUBAT.z - PAKUAN.z) * p;
    const x = roadX(z);
    dot.position.set(x, 0.24, z);
    marker.position.set(x, 0.4, z);
    marker.material.opacity = .65 + .3 * Math.sin(t * 6);   // gentle pulse, never a jump
    marker.scale.setScalar(1.2 * (1 + .12 * Math.sin(t * 6)));
    palaceGlow.material.opacity = .5 + .12 * Math.sin(t * 2.2);
    gateGlow.material.opacity = .4 + .1 * Math.sin(t * 2.2 + 2);
    cam.position.set(...camP(lt)); cam.fov = 34; cam.updateProjectionMatrix(); cam.lookAt(...camL(lt));
    post.dof.focus = 16.5; post.dof.aper = 200; post.dof.maxCoc = 22;
    dust.userData.update(t);
  }
  return { scene, update, marker, dot };
}
