// Dermavia Ultra Sensitive · «جدار بشرتك» — Brick Toy reel (1080×1920)
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makePost } from '/core/three/post.js';
import { clamp, seg, eio, eo, ss, lerp, hash, mulberry } from '/core/lib.js';
import { COL, BRICK, PLATE, brick, plate, mesh, brickGeo, plastic } from './bricks.js';
import { DUR, BRAND_DUR, PHARMACY, T, TXT, shotAt, q, qc, BEAT } from './story.js';
import { buildSet, wallLayout, groundY, TOP, WALL_TOP } from './set.js';
import { makePerson } from './actors.js';

const W = innerWidth || 1080, H = innerHeight || 1920;
const SS = parseFloat(new URLSearchParams(location.search).get('ss') ?? '1.5');
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(SS); renderer.setSize(W, H);
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('stage').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(38, W / H, .5, 3000);
const post = makePost(renderer, scene, camera, W, H, { ssaa: SS, ao: true, aoRadius: 3, aoThickness: 3, aoAmt: .9 });
post.bloom.strength = .12; post.bloom.threshold = 1.3;
post.vig.uniforms.amt.value = .32; post.vig.uniforms.warm.value = -.35; post.vig.uniforms.contrast.value = .24; post.vig.uniforms.sat.value = 1.1;

const set = await buildSet(scene);
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// —— the wall ——
const layout = wallLayout();
const wallPieces = layout.map(p => {
  const m = p.kind === 'brick' ? brick(p.w, p.d, COL.white) : plate(p.w, p.d, COL.cream);
  m.position.copy(p.slot); scene.add(m); return { ...p, m };
});
const gapPieces = wallPieces.filter(p => p.gap).sort((a, b) => a.slot.y - b.slot.y || a.slot.x - b.slot.x);

// —— collapse: pre-simulated rigid bodies (brush pushes the gap pieces backwards, −z) ——
const G = 300, SIM_DT = 1 / 240, SIM_T = 3.0, SAMPLE = 24;
const sim = (() => {
  const R = mulberry(31), corners = [-1, 1].flatMap(a => [-1, 1].flatMap(b => [-1, 1].map(c => V(a, b, c))));
  const _q = new THREE.Quaternion(), _v = V(0, 0, 0);
  const st = gapPieces.map(p => {
    const hgt = p.slot.y - TOP;
    return { p: p.slot.clone().add(V(0, p.h / 2, 0)), half: V(p.w / 2, p.h / 2, p.d / 2),
      v: V(2 + R() * 6, 3 + R() * 4, -(9 + hgt * 2.2 + R() * 5)), q: new THREE.Quaternion(),
      w: V(-(3 + R() * 5), (R() - .5) * 6, (R() - .5) * 5), rest: false, land: null };
  });
  const samples = [];
  for (let f = 0, n = Math.round(SIM_T / SIM_DT); f <= n; f++) {
    const tt = f * SIM_DT;
    if (f % (240 / SAMPLE) === 0) samples.push(st.map(s => [s.p.x, s.p.y, s.p.z, s.q.x, s.q.y, s.q.z, s.q.w]));
    for (const s of st) {
      if (s.rest) continue;
      s.v.y -= G * SIM_DT; s.p.addScaledVector(s.v, SIM_DT);
      const wl = s.w.length(); if (wl > 1e-5) { _q.setFromAxisAngle(_v.copy(s.w).divideScalar(wl), wl * SIM_DT); s.q.premultiply(_q); }
      let low = Infinity, lowC = null;
      for (const c of corners) { _v.set(c.x * s.half.x, c.y * s.half.y, c.z * s.half.z).applyQuaternion(s.q).add(s.p); if (_v.y < low) { low = _v.y; lowC = _v.clone(); } }
      const gy = groundY(lowC.x, lowC.z);
      if (low < gy) {
        if (s.land === null) s.land = tt;
        s.p.y += gy - low; if (s.v.y < 0) s.v.y *= -.3;
        s.v.x *= .7; s.v.z *= .7; s.w.multiplyScalar(.6);
        const up = V(0, 1, 0).applyQuaternion(s.q);
        const ax = [V(0, Math.sign(up.y) || 1, 0), V(Math.sign(up.x) || 1, 0, 0), V(0, 0, Math.sign(up.z) || 1)];
        const best = ax.reduce((a, b) => (Math.abs(up.dot(b)) > Math.abs(up.dot(a)) ? b : a));
        _q.setFromUnitVectors(up.clone(), best); s.q.premultiply(new THREE.Quaternion().slerp(_q, .06));
        if (s.v.length() < 2.5 && wl < 1.5 && tt > .5) {
          s.rest = true; s.v.set(0, 0, 0); s.w.set(0, 0, 0);
          _q.setFromUnitVectors(V(0, 1, 0).applyQuaternion(s.q), best); s.q.premultiply(_q);
          let lo = Infinity; for (const c of corners) { _v.set(c.x * s.half.x, c.y * s.half.y, c.z * s.half.z).applyQuaternion(s.q).add(s.p); lo = Math.min(lo, _v.y); }
          s.p.y += groundY(s.p.x, s.p.z) - lo;
        }
      }
    }
    for (let a = 0; a < st.length; a++) for (let c = a + 1; c < st.length; c++) {
      const A = st[a], B = st[c], dx = B.p.x - A.p.x, dz = B.p.z - A.p.z, dy = Math.abs(B.p.y - A.p.y), d = Math.hypot(dx, dz);
      if (dy < 1.3 && d < 2.4 && d > 1e-4 && (!A.rest || !B.rest)) {
        const push = (2.4 - d) * .5, nx = dx / d, nz = dz / d;
        if (!A.rest) { A.p.x -= nx * push; A.p.z -= nz * push; } if (!B.rest) { B.p.x += nx * push; B.p.z += nz * push; }
      }
    }
  }
  return { samples, lands: st.map(s => s.land ?? .3) };
})();
const _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion();
function placeGap(t) {   // t is world time (stepped)
  gapPieces.forEach((p, k) => {
    if (t < T.impact) { p.m.position.copy(p.slot); p.m.quaternion.identity(); return; }
    const f = clamp((t - T.impact) * SAMPLE, 0, sim.samples.length - 1), i = Math.floor(f), u = f - i, A = sim.samples[i][k], B = sim.samples[Math.min(i + 1, sim.samples.length - 1)][k];
    _qa.set(A[3], A[4], A[5], A[6]); _qb.set(B[3], B[4], B[5], B[6]); p.m.quaternion.copy(_qa.slerp(_qb, u));
    // mesh origin is the piece's bottom centre; the sim tracks the centre of mass
    const c = V(lerp(A[0], B[0], u), lerp(A[1], B[1], u), lerp(A[2], B[2], u)); p.m.position.copy(c.add(V(0, -p.h / 2, 0).applyQuaternion(p.m.quaternion)));
  });
}

// —— the pack: the real photo as a standing card (never redrawn, never recoloured) ——
const packTex = await new THREE.TextureLoader().loadAsync('ref/ultra.png'); packTex.colorSpace = THREE.SRGBColorSpace; packTex.anisotropy = 8;
const PACK_H = 22, PACK_W = PACK_H * 407 / 668;
const pack = new THREE.Mesh(new THREE.PlaneGeometry(PACK_W, PACK_H), new THREE.MeshBasicMaterial({ map: packTex, transparent: true, alphaTest: .5, toneMapped: false }));
pack.castShadow = true; scene.add(pack);
const PACK_AT = V(-7, PACK_H / 2, -13), PACK_FROM = V(-40, PACK_H / 2, -13);
const NOZZLE = V(PACK_AT.x + .18 * PACK_W, PACK_H * .88, PACK_AT.z + .5);   // the pump on the photo, where the rebuild pieces come from
function placePack(t) {
  const u = eo(seg(t, T.packIn, T.packIn + .55));
  pack.position.copy(PACK_FROM).lerp(PACK_AT, u); pack.rotation.y = .12; pack.visible = t >= T.packIn - .05;
}

// —— rebuild pieces: cream plates (Shea Butter) and magenta bricks (Panthenol) fly from the pump into the gap ——
const rebuild = gapPieces.map((p, i) => {
  const m = p.kind === 'brick' ? brick(p.w, p.d, COL.magenta) : plate(p.w, p.d, COL.cream); scene.add(m);
  return { m, slot: p.slot, t: T.snap(i), kind: p.kind };
});
function placeRebuild(t) {
  for (const r of rebuild) {
    const t0 = r.t - .45;
    r.m.visible = t >= t0;
    if (t < t0) continue;
    if (t < r.t) {
      const u = seg(t, t0, r.t), mid = NOZZLE.clone().lerp(r.slot, .5).add(V(0, 7, 2));
      const a = NOZZLE.clone().lerp(mid, u), b = mid.clone().lerp(r.slot, u); r.m.position.copy(a.lerp(b, u));
      r.m.rotation.set((1 - u) * 1.4, (1 - u) * 2.2, 0);
    } else {   // snap with a tiny overshoot (0.35 stud → 0 in ~4 frames)
      const k = seg(t, r.t, r.t + .17); r.m.position.copy(r.slot).add(V(0, (1 - k) * .35 * (k < 1 ? 1 : 0), 0)); r.m.rotation.set(0, 0, 0);
    }
  }
}

// —— irritants: translucent red bricks pour through the gap ——
const RED = (() => {
  const R = mulberry(77), out = [];
  for (let i = 0; i < 16; i++) {
    const dims = [[1, 2], [1, 1], [2, 2], [1, 3]][Math.floor(R() * 4)];
    const m = brick(dims[0], dims[1], COL.irritant, { trans: true }); scene.add(m);
    const start = V(1 + R() * 5, 17 + R() * 4, 4 + R() * 3), gap = V(1 + R() * 4.5, 2.6 + R() * 2.6, 0);
    const ang = -2.3 + R() * 2.9, rad = 2.6 + R() * 4.2, land = V(-2.5 + Math.cos(ang) * rad + 2, TOP, -6.5 + Math.sin(ang) * rad * .7 - 1);
    out.push({ m, start, gap, land, t0: T.pour + .15 + i * .13 + R() * .05, fly: .5 + R() * .15, ry: R() * Math.PI, h: BRICK });
  }
  return out;
})();
function placeRed(t) {
  for (const r of RED) {
    r.m.visible = t >= r.t0;
    if (!r.m.visible) continue;
    const u = seg(t, r.t0, r.t0 + r.fly);
    if (u < 1) {   // quadratic Bézier that passes through the gap at u=.5
      const ctrl = r.gap.clone().multiplyScalar(2).sub(r.start.clone().add(r.land).multiplyScalar(.5));
      const a = r.start.clone().lerp(ctrl, u), b = ctrl.clone().lerp(r.land, u); r.m.position.copy(a.lerp(b, u));
      r.m.rotation.set(u * 4, r.ry + u * 3, u * 2);
    } else {
      const k = t - r.t0 - r.fly; r.m.position.copy(r.land).add(V(0, Math.max(0, Math.sin(k * 14) * .5 * Math.exp(-k * 9)), 0)); r.m.rotation.set(0, r.ry, 0);
    }
  }
}

// —— the scrub brush (real scale: ~16 cm), wood back + bristles ——
const brush = (() => {
  const g = new THREE.Group();
  const wood = new THREE.Mesh(new RoundedBoxGeometry(20, 3.4, 7, 5, 1.4), new THREE.MeshStandardMaterial({ color: '#b98a5a', roughness: .55 })); wood.position.y = 3.2; g.add(wood);
  const bs = [];
  for (let i = 0; i < 14; i++) for (let j = 0; j < 4; j++) { const c = new THREE.CylinderGeometry(.42, .38, 3.2, 8); c.translate(-8.4 + i * 1.3, 0, -2.4 + j * 1.6); bs.push(c); }
  const bristles = new THREE.Mesh(mergeGeometries(bs), new THREE.MeshStandardMaterial({ color: '#efe6d2', roughness: .9 })); bristles.position.y = 0; g.add(bristles);
  g.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; });
  // brush lies on its side: bristles face the wall (−z)
  g.rotation.set(Math.PI / 2, 0, 0); scene.add(g); return g;
})();
function placeBrush(t) {
  const A = V(5, 4.2, 34), HIT = V(5, 4.2, 2.9), PUSH = V(5, 4.4, 1.7), OUT = V(9, 11, 36);
  brush.visible = t > T.brushIn - .05 && t < T.impact + 1.8;
  if (t < T.impact) brush.position.copy(A).lerp(HIT, eio(seg(t, T.brushIn, T.impact)) ** 1.6);
  else if (t < T.impact + .18) brush.position.copy(HIT).lerp(PUSH, eo(seg(t, T.impact, T.impact + .18)));
  else brush.position.copy(PUSH).lerp(OUT, eio(seg(t, T.impact + .35, T.impact + 1.6)));
}

// —— the person ——
const person = makePerson(); scene.add(person.root);
const HOME = V(-2.6, TOP, -6.4);
function personAt(t, hook) {
  const P = { x: HOME.x, y: TOP, z: HOME.z, ry: 0, blink: Math.floor(t * 12) % 41 === 0, red: .12, smile: .6 };
  const alarm = (amt, tt) => { P.armL = P.armR = [-.2, lerp(.1, 2.6, amt)]; P.wide = amt > .5; P.look = Math.sin(tt * 30) * .05 * amt; };
  if (hook) { alarm(1, t); P.red = 1; P.smile = -.9; P.bob = Math.abs(Math.sin(t * 9)) * .12; return P; }
  if (t < T.brushIn) { P.armL = P.armR = [0, .06]; P.look = Math.sin(t * 1.3) * .15; P.nod = -.05; }
  else if (t < T.impact) { P.look = -.45 * ss(seg(t, T.brushIn, T.brushIn + .4)); P.wide = true; P.smile = .1; P.armL = P.armR = [0, .15]; }
  else if (t < T.pour) {
    const u = seg(t, T.impact, T.impact + .4); P.z = HOME.z - eo(u) * 1.6; P.x = HOME.x - eo(u) * 1.2; P.y += Math.sin(u * Math.PI) * 1.1;
    alarm(ss(seg(t, T.impact, T.impact + .25)) * (1 - .6 * ss(seg(t, 8.4, 9.2))), t); P.red = lerp(.12, .45, seg(t, T.impact, T.pour)); P.smile = -.4;
  } else if (t < T.packIn) {
    P.z = HOME.z - 1.6 - eo(seg(t, T.pour + .9, T.pour + 1.4)) * .8; P.x = HOME.x - 1.2;
    alarm(ss(seg(t, T.pour + .5, T.pour + .9)), t); P.red = lerp(.45, 1, ss(seg(t, T.pour + .3, T.pour + 1.8))); P.smile = -.9; P.nod = -.1;
  } else if (t < T.reveal) {
    P.z = HOME.z - 2.4; P.x = HOME.x - 1.2;
    const k = seg(t, T.snap(0), T.snap(6)), calm = ss(k);
    P.armL = P.armR = [0, lerp(.9, .08, ss(seg(t, T.packIn, T.packIn + .6)))]; P.look = lerp(.55, .1, ss(seg(t, T.packIn + 1, T.snap(2))));
    P.red = lerp(1, .15, calm); P.smile = lerp(-.8, .7, calm);
    const lastSnap = [0, 1, 2, 3, 4, 5, 6].map(T.snap).filter(s => s <= t).pop();
    if (lastSnap) P.nod = .15 * Math.sin(seg(t, lastSnap, lastSnap + .3) * Math.PI);
  } else {
    P.z = HOME.z - 2.4; P.x = HOME.x - 1.2; P.red = .1; P.smile = 1;
    const u = seg(t, T.hop, T.hop + .42); P.y += Math.sin(u * Math.PI) * 1.4; P.armL = P.armR = [-.15, lerp(.1, 2.3, ss(seg(t, T.hop - .2, T.hop + .1)))];
  }
  return P;
}

// —— camera ——
const headW = () => V(HOME.x - 1.2, TOP + 7.6, HOME.z - 2.4);
function cam(t, st) {
  const [t0, t1, name] = st, u = seg(t, t0, t1);
  let pos, look, fov = 38, focus, aper = 800;
  switch (name) {
    case 'hook': pos = V(5.6, 3.6, 15).lerp(V(4.9, 4.2, 12), eio(u)); look = V(-2.9, 6.4, -6.6); focus = V(-2.6, 7, -6.4); aper = 650; fov = 36; break;
    case 'wall': {
      pos = V(15, 5.2, 25).lerp(V(9.5, 5.4, 27), eio(u)); look = V(-.5, 4.2, -1); fov = 36;
      const r = ss(seg(t, t0, t0 + .6)); focus = V(-2.6, 7, -6.4).lerp(V(1, 3.5, 0), r); aper = 700; break;
    }
    case 'impact': {
      pos = V(2.5, 9.5, -33); look = V(.5, 4.2, 0); fov = 40; focus = V(1, 4, -4); aper = 450;
      const sh = seg(t, T.impact, T.impact + .08) * (1 - seg(t, T.impact + .35, T.impact + .9)), fr = Math.floor(t * 24);
      pos.add(V(hash(fr) - .5, hash(fr + 99) - .5, hash(fr + 7) - .5).multiplyScalar(sh * 1.1)); break;
    }
    case 'gap': pos = V(7.5, 4.6, 17).lerp(V(5.4, 4.9, 11.5), eio(u)); look = V(-2, 4.6, -6.5); fov = 38; focus = V(-3.8, 6.5, -8.8); aper = 600; break;
    case 'rebuild': pos = V(-1, 15, 40).lerp(V(3.5, 15.5, 39), eio(u)); look = V(-1.5, 5.5, -6); fov = 42; focus = V(1.5, 3.8, 0); aper = 600; break;
    default: { const w = eio(seg(t, T.reveal, T.cta)); pos = V(3.5, 15.5, 39).lerp(V(14, 46, 62), w); look = V(-1.5, 5.5, -6).lerp(V(-3, 5, -8), w); fov = 40; focus = V(-1, 4, -3); aper = lerp(650, 350, w); }
  }
  camera.position.copy(pos); camera.fov = fov; camera.updateProjectionMatrix(); camera.lookAt(look);
  const k = set.key, span = name === 'reveal' ? 60 : 34;
  k.target.position.copy(focus); k.position.copy(focus).add(V(-60, 110, 50)); k.target.updateMatrixWorld();
  Object.assign(k.shadow.camera, { left: -span, right: span, top: span, bottom: -span }); k.shadow.camera.updateProjectionMatrix();
  post.dof.focus = camera.position.distanceTo(focus); post.dof.aper = aper; post.dof.maxCoc = 16;
}

// —— 2D layer: titles, ingredient cards, CTA, pharmacy card ——
const ov = document.getElementById('ov'); ov.width = W; ov.height = H; const g = ov.getContext('2d');
const F = (w, s) => `${w} ${s}px Baloo`;
function brickIcon(x, y, s, col) {
  g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = col; g.beginPath(); g.roundRect(0, 8, 58, 26, 5); g.fill();
  g.beginPath(); g.roundRect(7, 0, 18, 10, 3); g.roundRect(33, 0, 18, 10, 3); g.fill(); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, 28, 58, 6); g.restore();
}
// pop in on 12 fps steps, like a placed piece
const pop = (t, t0) => { const u = seg(q(t), t0, t0 + .25); return u < 1 ? .6 + .5 * Math.sin(u * Math.PI * .75) : 1; };
const vis = (t, iv) => t >= iv[0] && t < iv[1];
function pill(text, cy, t, t0, o = {}) {
  const size = o.size ?? 60, col = o.col ?? COL.magenta;
  g.save(); g.font = F(800, size); g.direction = 'rtl';
  const tw = g.measureText(text).width, pw = tw + 150, ph = size * 1.6;
  g.translate(W / 2, cy); const s = pop(t, t0); g.scale(s, s);
  g.fillStyle = 'rgba(18,20,26,.66)'; g.beginPath(); g.roundRect(-pw / 2, -ph / 2, pw, ph, ph / 2); g.fill();
  brickIcon(pw / 2 - 92, -17, 1, col);
  g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.textAlign = 'right'; g.fillText(text, pw / 2 - 112, 4);
  g.restore();
}
function card(name, text, cy, t, t0, col) {
  g.save(); g.direction = 'rtl'; g.font = F(800, 66); const nw = g.measureText(name).width; g.font = F(600, 50); const tw = g.measureText(text).width;
  const pw = Math.max(nw, tw) + 170, ph = 178; g.translate(W / 2, cy); const s = pop(t, t0); g.scale(s, s);
  g.fillStyle = 'rgba(18,20,26,.66)'; g.beginPath(); g.roundRect(-pw / 2, -ph / 2, pw, ph, 44); g.fill();
  brickIcon(pw / 2 - 96, -60, 1.05, col);
  g.textBaseline = 'middle'; g.textAlign = 'right';
  g.fillStyle = col; g.font = F(800, 66); g.direction = 'ltr'; g.textAlign = 'right'; g.fillText(name, pw / 2 - 118, -36);
  g.fillStyle = '#fff'; g.font = F(600, 50); g.direction = 'rtl'; g.fillText(text, pw / 2 - 40, 44);
  g.restore();
}
let shown = [];
function hud(t) {
  g.clearRect(0, 0, W, H); shown = [];
  const reg = (id, text, x0, y0, x1, y1) => shown.push({ id, text, x0, y0, x1, y1 });
  if (vis(t, TXT.hook.t)) { pill(TXT.hook.text, 330, t, 0, { size: 72 }); reg('hook', TXT.hook.text, 60, 250, 1020, 410); }
  for (const k of ['wall', 'scrub', 'irrit']) if (vis(t, TXT[k].t)) { pill(TXT[k].text, 1400, t, TXT[k].t[0]); reg(k, TXT[k].text, 100, 1350, 980, 1450); }
  if (vis(t, TXT.shea.t)) { card(TXT.shea.name, TXT.shea.text, 1270, t, TXT.shea.t[0], '#efe3c6'); reg('shea', TXT.shea.name + TXT.shea.text, 100, 1180, 980, 1360); }
  if (vis(t, TXT.panth.t)) { card(TXT.panth.name, TXT.panth.text, 1460, t, TXT.panth.t[0], '#ff4f8f'); reg('panth', TXT.panth.name + TXT.panth.text, 100, 1370, 980, 1550); }
  if (vis(t, TXT.prod.t)) { card(TXT.prod.name, TXT.prod.text, 1300, t, TXT.prod.t[0], '#ff4f8f'); reg('prod', TXT.prod.name + TXT.prod.text, 100, 1210, 980, 1390); }
  if (vis(t, TXT.tease.t)) { pill(TXT.tease.text, 1480, t, TXT.tease.t[0], { size: 48, col: '#efe3c6' }); reg('tease', TXT.tease.text, 100, 1440, 980, 1520); }
  if (t >= T.cta && t < BRAND_DUR) {
    const a = ss(seg(t, T.cta, T.cta + .5));
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, `rgba(12,14,20,${.35 * a})`); gr.addColorStop(.45, `rgba(12,14,20,${.78 * a})`); gr.addColorStop(1, `rgba(12,14,20,${.88 * a})`);
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.save(); g.globalAlpha = a; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl';
    brickIcon(W / 2 - 40, 640, 1.4, COL.magenta);
    g.fillStyle = '#fff'; g.font = F(800, 74); g.fillText('اسأل الصيدلاني عن', W / 2, 790);
    g.fillStyle = '#ff4f8f'; g.font = F(800, 96); g.direction = 'ltr'; g.fillText('Ultra Sensitive', W / 2, 900); g.direction = 'rtl';
    g.fillStyle = '#fff'; g.font = F(600, 58); g.fillText(PHARMACY ? 'متوفر بالصيدليات' : 'متوفر بالصيدليات بكل المحافظات', W / 2, 1030);
    g.fillStyle = 'rgba(255,255,255,.82)'; g.font = F(600, 42); g.fillText('ما لكيته؟ دزلنا واتساب', W / 2, 1180);
    g.direction = 'ltr'; g.font = F(800, 52); g.fillStyle = '#efe3c6'; g.fillText('0774 105 0454', W / 2, 1250); g.direction = 'rtl';
    g.fillStyle = 'rgba(255,255,255,.82)'; g.font = F(600, 42); g.fillText('وندلّك على أقرب صيدلية', W / 2, 1320);
    g.restore();
    reg('cta', 'اسأل الصيدلاني عن Ultra Sensitive', 100, 740, 980, 960);
    reg('cta2', PHARMACY ? 'متوفر بالصيدليات' : 'متوفر بالصيدليات بكل المحافظات', 100, 990, 980, 1070);
    reg('cta3', 'ما لكيته؟ دزلنا واتساب 0774 105 0454 وندلّك على أقرب صيدلية', 100, 1140, 980, 1350);
  }
  if (PHARMACY && t >= BRAND_DUR) {   // empty end card for the pharmacy's name and area
    g.fillStyle = '#f7f4ee'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 6; i++) brickIcon(W / 2 - 3 * 70 + i * 70 + 6, H - 470, .9, i % 2 ? COL.magenta : '#e6dcc4');
  }
}

function render(t0) {
  const st = shotAt(t0), hook = st[2] === 'hook', t = q(t0);
  const tw = hook ? 12.2 : t;   // the hook flashes forward to the irritated state
  placeGap(tw); placeRed(tw); placeBrush(tw); placePack(tw); placeRebuild(tw);
  person.pose(personAt(hook ? t : tw, hook));
  set.drop.visible = t > T.drip - .25 && t < T.drip + .1; set.drop.position.set(0, 21 - seg(t, T.drip - .25, T.drip) ** 2 * 21, 16);
  cam(t0, st);
  post.composer.render();
  hud(t0);
}

// —— sound events (for mix.py) ——
function events() {
  const ev = [], add = (type, t, o = {}) => ev.push({ type, t: +t.toFixed(3), ...o });
  add('pop', .02, { v: .6 }); add('click', qc(T.hookEnd), { v: .7 }); add('pop', qc(TXT.wall.t[0]), { v: .5 });
  add('whoosh', T.brushIn + .1, { v: .8, d: .5 }); add('scrape', T.impact - .05, { v: .9 }); add('crash', T.impact, { v: 1 });
  sim.lands.forEach((l, i) => add('clack', qc(T.impact + l), { v: .9 - i * .05 }));
  add('pop', qc(TXT.scrub.t[0]), { v: .5 }); add('whoosh', T.impact + .4, { v: .4, d: .6 });
  add('rattle', T.pour + .1, { d: 2.2, v: .7 });
  RED.forEach((r, i) => add('clack', qc(r.t0 + r.fly), { v: .55, pitch: 1.15 + (i % 3) * .07 }));
  add('pop', qc(TXT.irrit.t[0]), { v: .5 }); add('drip', T.drip, { v: .9 });
  add('slide', T.packIn, { d: .6, v: .8 });
  rebuild.forEach((r, i) => { add('whoosh', r.t - .42, { v: .35, d: .4 }); add('click', qc(r.t), { v: 1, pitch: r.kind === 'plate' ? .9 : 1.1 }); });
  add('ding', qc(rebuild[rebuild.length - 1].t) + .05, { v: .8 });
  add('pop', qc(TXT.prod.t[0]), { v: .5 }); add('clack', qc(T.hop + .42), { v: .5, pitch: 1.3 }); add('click', T.cta + .05, { v: .8 });
  if (PHARMACY) add('click', BRAND_DUR, { v: .6 });
  return ev.sort((a, b) => a.t - b.t);
}

const OFF = parseFloat(new URLSearchParams(location.search).get('off') ?? '0');   // render only the tail (pharmacy version shares the first part)
const TEXT_ONLY = new URLSearchParams(location.search).has('textonly');   // readcheck: skip the 3D pass
window.render = t => TEXT_ONLY ? hud(t + OFF) : render(t + OFF); window.DUR = DUR - OFF; window.EV = events();
window.TEXTS = t => { hud(t); return shown.map(s => ({ ...s })); };
await document.fonts.load(F(800, 60), 'بشرتك'); await document.fonts.load(F(600, 50), 'بشرتك'); await document.fonts.load(F(800, 60), 'Shea'); await document.fonts.load(F(600, 50), 'Shea');
render(parseFloat(new URLSearchParams(location.search).get('t') ?? '14'));
window.READY = true;
