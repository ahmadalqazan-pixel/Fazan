// "In this skin" — blocky 3D story Reel for Rozex Plus. Deterministic: window.renderAt(t) draws frame at t seconds.
import * as THREE from './node_modules/three/build/three.module.js';

const W = 1080, H = 1920;
const TL = await (await fetch('timeline.json')).json();
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(50, W / H, 0.05, 400);

// ---------- helpers ----------
const ease = x => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);
const lerp = (a, b, k) => a + (b - a) * k;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, metalness: 0, ...o });
function box(w, h, d, m, x = 0, y = 0, z = 0, parent) {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof m === 'object' && !Array.isArray(m) && !m.isMaterial ? mat(m) : (typeof m === 'number' ? mat(m) : m));
  b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; if (parent) parent.add(b); return b;
}
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }

// ---------- faces ----------
const SKIN = '#f2c9a0';
const faceCache = {};
function face(expr, girl) {
  const k = expr + (girl ? 'g' : '');
  if (faceCache[k]) return faceCache[k];
  return faceCache[k] = canvasTex(256, 256, (g) => {
    g.fillStyle = SKIN; g.fillRect(0, 0, 256, 256);
    g.fillStyle = '#2a1d17'; g.strokeStyle = '#2a1d17'; g.lineCap = 'round'; g.lineWidth = 9;
    const eye = (x) => { rr(g, x - 9, 102, 18, 34, 9); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 3, 112, 4, 0, 7); g.fill(); g.fillStyle = '#2a1d17'; };
    if (expr === 'sleep') {
      for (const x of [88, 168]) { g.beginPath(); g.arc(x, 112, 16, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); }
      g.beginPath(); g.arc(128, 168, 8, 0, 7); g.lineWidth = 6; g.stroke();
    } else if (expr === 'shock') {
      for (const x of [88, 168]) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, 118, 24, 0, 7); g.fill(); g.lineWidth = 5; g.stroke(); g.fillStyle = '#2a1d17'; g.beginPath(); g.arc(x, 120, 8, 0, 7); g.fill(); }
      g.beginPath(); g.ellipse(128, 182, 12, 16, 0, 0, 7); g.fill();
    } else if (expr === 'worried') {
      eye(88); eye(168); g.lineWidth = 7;
      g.beginPath(); g.moveTo(66, 84); g.lineTo(104, 74); g.stroke(); g.beginPath(); g.moveTo(190, 84); g.lineTo(152, 74); g.stroke();
      g.beginPath(); g.moveTo(104, 180); g.quadraticCurveTo(116, 168, 128, 180); g.quadraticCurveTo(140, 192, 152, 180); g.stroke();
    } else if (expr === 'smile') {
      g.lineWidth = 9; for (const x of [88, 168]) { g.beginPath(); g.arc(x, 124, 15, 1.1 * Math.PI, 1.9 * Math.PI); g.stroke(); }
      g.beginPath(); g.arc(128, 158, 28, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
    } else { // neutral
      eye(88); eye(168); g.lineWidth = 8;
      g.beginPath(); g.arc(128, 160, 20, 0.25 * Math.PI, 0.75 * Math.PI); g.stroke();
    }
    if (girl) {
      g.fillStyle = 'rgba(240,120,120,.35)'; g.beginPath(); g.ellipse(64, 158, 20, 11, 0, 0, 7); g.ellipse(192, 158, 20, 11, 0, 0, 7); g.fill();
      if (expr !== 'sleep' && expr !== 'smile') { g.lineWidth = 5; g.strokeStyle = '#2a1d17'; for (const s of [-1, 1]) { const x = s < 0 ? 88 : 168; g.beginPath(); g.moveTo(x + s * 10, 104); g.lineTo(x + s * 20, 94); g.stroke(); } }
    }
  });
}

// ---------- characters ----------
function makeChar({ shirt, pants, hair, shoes = 0x2b2b33, girl = false }) {
  const g = new THREE.Group();
  const skin = mat(SKIN);
  const legs = [];
  for (const s of [-1, 1]) {
    const p = new THREE.Group(); p.position.set(s * 0.22, 0.85, 0); g.add(p);
    box(0.42, 0.72, 0.44, mat(pants), 0, -0.36, 0, p); box(0.44, 0.16, 0.5, mat(shoes), 0, -0.78, 0.03, p);
    legs.push(p);
  }
  const torso = box(0.92, 0.86, 0.48, mat(shirt), 0, 1.28, 0, g);
  if (!girl) { // hoodie pocket + strings
    box(0.5, 0.2, 0.02, mat(new THREE.Color(shirt).multiplyScalar(0.8)), 0, 1.0, 0.25, g);
  } else {
    box(0.98, 0.18, 0.52, mat(new THREE.Color(shirt).multiplyScalar(0.85)), 0, 0.92, 0, g); // skirt hem
  }
  const arms = [];
  for (const s of [-1, 1]) {
    const p = new THREE.Group(); p.position.set(s * 0.66, 1.62, 0); g.add(p);
    box(0.38, 0.62, 0.42, mat(shirt), 0, -0.28, 0, p); box(0.36, 0.22, 0.4, skin, 0, -0.68, 0, p);
    arms.push(p);
  }
  const headP = new THREE.Group(); headP.position.set(0, 1.71, 0); g.add(headP);
  const fm = new THREE.MeshStandardMaterial({ map: face('neutral', girl), roughness: 0.8 });
  const head = box(0.78, 0.74, 0.74, [skin, skin, skin, skin, fm, skin], 0, 0.38, 0, headP);
  const hm = mat(hair);
  box(0.84, 0.2, 0.82, hm, 0, 0.82, -0.02, headP);
  box(0.84, 0.5, 0.16, hm, 0, 0.55, -0.36, headP);
  box(0.84, 0.14, 0.12, hm, 0, 0.7, 0.36, headP);
  box(0.1, 0.4, 0.8, hm, -0.42, 0.6, 0, headP); box(0.1, 0.4, 0.8, hm, 0.42, 0.6, 0, headP);
  if (girl) {
    box(0.84, 0.9, 0.16, hm, 0, 0.22, -0.4, headP);
    box(0.12, 0.8, 0.5, hm, -0.44, 0.25, -0.15, headP); box(0.12, 0.8, 0.5, hm, 0.44, 0.25, -0.15, headP);
    box(0.3, 0.12, 0.12, mat(0xff7aa8), 0.25, 0.86, 0.3, headP); // hair clip
  } else {
    box(0.22, 0.14, 0.1, hm, -0.2, 0.62, 0.4, headP); box(0.2, 0.18, 0.1, hm, 0.12, 0.6, 0.41, headP); // spiky fringe
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  const c = { g, legs, arms, headP, fm, girl, expr: 'neutral' };
  c.setFace = (e) => { if (c.expr !== e) { c.expr = e; fm.map = face(e, girl); fm.needsUpdate = true; } };
  c.rest = () => { legs.forEach(l => l.rotation.set(0, 0, 0)); arms.forEach(a => a.rotation.set(0, 0, 0)); headP.rotation.set(0, 0, 0); };
  c.walk = (ph, amp = 0.55) => { const s = Math.sin(ph) * amp; legs[0].rotation.x = s; legs[1].rotation.x = -s; arms[0].rotation.x = -s * 0.8; arms[1].rotation.x = s * 0.8; };
  return c;
}

// ---------- textures ----------
const corkTex = canvasTex(512, 320, (g, w, h) => {
  g.fillStyle = '#b88a57'; g.fillRect(0, 0, w, h);
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 2400; i++) { g.fillStyle = r() > .5 ? 'rgba(90,55,25,.35)' : 'rgba(240,200,150,.3)'; g.fillRect(r() * w, r() * h, 2 + r() * 3, 2 + r() * 3); }
});
const signTex = canvasTex(512, 512, (g) => {
  g.fillStyle = '#fff'; g.beginPath(); g.arc(256, 256, 240, 0, 7); g.fill();
  // two fingers pinching a little red spot
  g.save(); g.translate(256, 256);
  g.fillStyle = '#e9b48a'; g.strokeStyle = '#8a5a3a'; g.lineWidth = 8;
  rr(g, -150, -120, 120, 62, 31); g.fill(); g.stroke();
  rr(g, -150, 58, 120, 62, 31); g.fill(); g.stroke();
  rr(g, -230, -110, 110, 220, 40); g.fill(); g.stroke();
  g.fillStyle = '#e0354b'; g.beginPath(); g.arc(30, 0, 34, 0, 7); g.fill();
  g.fillStyle = '#ff8a95'; g.beginPath(); g.arc(20, -10, 10, 0, 7); g.fill();
  g.restore();
  g.strokeStyle = '#d62030'; g.lineWidth = 46; g.beginPath(); g.arc(256, 256, 214, 0, 7); g.stroke();
  g.beginPath(); g.moveTo(105, 105); g.lineTo(407, 407); g.stroke();
});
const photoTex = canvasTex(400, 480, (g) => {
  g.fillStyle = '#f4efe4'; g.fillRect(0, 0, 400, 480);
  const gr = g.createLinearGradient(0, 0, 0, 360); gr.addColorStop(0, '#9c8466'); gr.addColorStop(1, '#5f4c38');
  g.fillStyle = gr; g.fillRect(24, 24, 352, 352);
  g.save(); g.beginPath(); g.rect(24, 24, 352, 352); g.clip();
  for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#d8c5a2' : '#b89e78'; g.beginPath(); g.moveTo(24 + i * 40, 40); g.lineTo(64 + i * 40, 40); g.lineTo(44 + i * 40, 80); g.fill(); }
  g.strokeStyle = '#d8c5a2'; g.lineWidth = 3; g.beginPath(); g.moveTo(24, 40); g.lineTo(376, 40); g.stroke();
  // blocky girl, smiling, party hat
  g.fillStyle = '#3a2c20'; g.fillRect(118, 136, 164, 190);
  g.fillStyle = '#e4cfae'; g.fillRect(132, 150, 136, 128);
  g.fillStyle = '#3a2c20'; g.fillRect(126, 130, 148, 30);
  g.fillStyle = '#2a1d17'; g.lineWidth = 7; g.strokeStyle = '#2a1d17'; g.lineCap = 'round';
  for (const x of [172, 228]) { g.beginPath(); g.arc(x, 210, 10, 1.1 * Math.PI, 1.9 * Math.PI); g.stroke(); }
  g.beginPath(); g.arc(200, 236, 22, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
  g.fillStyle = '#c7a982'; g.beginPath(); g.moveTo(170, 132); g.lineTo(230, 132); g.lineTo(200, 64); g.fill();
  g.fillStyle = '#efe2c6'; g.beginPath(); g.arc(200, 62, 9, 0, 7); g.fill();
  g.fillStyle = '#8c7457'; g.fillRect(110, 290, 180, 90);
  g.restore();
  g.fillStyle = 'rgba(80,60,30,.12)'; g.fillRect(24, 24, 352, 352);
  g.fillStyle = '#6b5a45'; g.font = '30px "Lilita One"'; g.textAlign = 'center'; g.fillText('the party', 200, 430);
});
const paperTex = canvasTex(128, 160, (g) => { g.fillStyle = '#fbfaf5'; g.fillRect(0, 0, 128, 160); g.fillStyle = '#b9b9b9'; for (let i = 0; i < 7; i++) g.fillRect(14, 22 + i * 18, 70 + (i * 37 % 30), 6); });
const clockTex = canvasTex(256, 256, (g) => {
  g.fillStyle = '#f7f4ea'; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fill(); g.lineWidth = 12; g.strokeStyle = '#2a2a33'; g.stroke();
  g.fillStyle = '#2a2a33'; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.fillRect(128 + Math.sin(a) * 96 - 4, 128 - Math.cos(a) * 96 - 4, 8, 8); }
});
const labelTex = canvasTex(1024, 512, (g) => {
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 1024, 512); g.translate(256, 0);
  g.fillStyle = '#1b1b1b'; g.font = 'bold 54px Arial'; g.textAlign = 'center'; g.fillText('DERMAVIA', 256, 120);
  g.fillStyle = '#76b82a'; g.fillRect(126, 160, 260, 130);
  g.fillStyle = '#fff'; g.font = 'bold 60px Arial'; g.fillText('ROZEX', 256, 218); g.fillText('PLUS', 256, 278);
  g.fillStyle = '#4a2a6a'; g.font = 'bold 62px Arial'; g.fillText('CREAM', 256, 370);
  g.fillStyle = '#76b82a'; g.font = '56px Arial'; g.fillText('KREM', 256, 430);
});

// ---------- lights ----------
const hemi = new THREE.HemisphereLight(0xcfe8ff, 0x6a8a5a, 1.2); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff2dd, 2.4); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 120 });
sun.shadow.bias = -0.0005; scene.add(sun, sun.target);
const flash = new THREE.SpotLight(0xfff3d6, 0, 22, 0.42, 0.55, 1.2); flash.castShadow = true; flash.shadow.mapSize.set(1024, 1024); flash.shadow.bias = -0.001;
scene.add(flash, flash.target);
const warm = new THREE.PointLight(0xffb066, 0, 12, 1.6); scene.add(warm);
const moon = new THREE.DirectionalLight(0x6f8cff, 0); scene.add(moon, moon.target);

// ---------- TOWN (origin) ----------
const town = new THREE.Group(); scene.add(town);
box(300, 0.2, 300, 0x7ccf5a, 0, -0.1, -60, town);
box(8, 0.22, 300, 0x4a4f5a, 0, -0.08, -60, town);
for (let z = 60; z > -200; z -= 6) box(0.3, 0.24, 2.4, 0xf2f2f2, 0, -0.06, z, town);
for (const s of [-1, 1]) box(3, 0.3, 300, 0xd9dde2, s * 5.5, -0.05, -60, town);
const pastel = [0xf7a8c4, 0xa8e6cf, 0xffe08a, 0xc5b3f0, 0x9fd3f5, 0xffc29b];
const winMats = [];
let hi = 0;
for (const s of [-1, 1]) for (let z = 20; z > -170; z -= 10) {
  const col = pastel[(hi++) % pastel.length], h = 5 + (hi * 7 % 4);
  const hx = s * 13;
  box(7, h, 7, col, hx, h / 2, z, town);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(5.6, 3, 4), mat(0x5b6bb5)); roof.rotation.y = Math.PI / 4; roof.position.set(hx, h + 1.5, z); roof.castShadow = true; town.add(roof);
  for (const wy of [1.8, 3.8]) if (wy < h - 0.8) for (const wz of [-1.8, 1.8]) {
    const wm = mat(0xdff1ff, { emissive: 0x000000 }); winMats.push(wm);
    box(0.1, 1.2, 1.2, wm, hx - s * 3.52, wy, z + wz, town);
  }
  box(0.1, 2, 1.2, mat(0x8a5a3a), hx - s * 3.52, 1, z, town);
  // tree
  box(0.5, 2, 0.5, 0x7a5232, s * 8, 1, z - 5, town);
  box(2.4, 2, 2.4, 0x3fae4a, s * 8, 2.8, z - 5, town); box(1.6, 1.4, 1.6, 0x56c25e, s * 8.3, 4.1, z - 5.2, town);
  // bunting post
  if (hi % 3 === 0) { box(0.18, 4.2, 0.18, 0x3a3a44, s * 7, 2.1, z + 2, town); box(0.6, 0.3, 0.6, 0xfff1b0, s * 7, 4.3, z + 2, town); }
}
// skyline backdrop
for (let i = 0; i < 26; i++) { const x = -60 + i * 4.8, h = 14 + (i * 13 % 22); box(4, h, 4, pastel[i % 6], x, h / 2, -230 - (i % 3) * 6, town); }
// notice board
const board = new THREE.Group(); board.position.set(-7.4, 0, -8); board.rotation.y = Math.PI / 2 - 0.25; town.add(board);
for (const s of [-1, 1]) box(0.25, 3.8, 0.25, 0x6b4428, s * 2.3, 1.9, 0, board);
box(5, 3, 0.2, new THREE.MeshStandardMaterial({ map: corkTex, roughness: 1 }), 0, 2.6, 0, board);
box(5.6, 0.25, 0.7, 0x5b6bb5, 0, 4.25, 0.1, board);
const signM = new THREE.Mesh(new THREE.CircleGeometry(0.85, 48), new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.6 })); signM.position.set(1.15, 2.7, 0.12); board.add(signM);
const photoM = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 1.5), new THREE.MeshStandardMaterial({ map: photoTex, roughness: 0.9 })); photoM.position.set(-1.0, 2.65, 0.12); photoM.rotation.z = 0.04; board.add(photoM);
const pin = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), mat(0xd62030, { roughness: 0.3 })); pin.position.set(-1.0, 3.32, 0.18); board.add(pin);
for (const [x, y, r] of [[-2.0, 1.5, -0.08], [0.1, 1.45, 0.06], [2.0, 1.5, 0.1]]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.7), new THREE.MeshStandardMaterial({ map: paperTex })); p.position.set(x, y, 0.11); p.rotation.z = r; board.add(p); }

// ---------- HOUSE interior (x = 100) ----------
const house = new THREE.Group(); house.position.x = 100; scene.add(house);
// bedroom: 8 x 8 centred at origin of house
box(8, 0.2, 8, 0x8a6a4a, 0, -0.1, 0, house);
box(8, 4, 0.2, 0x2f5fb8, 0, 2, -4, house); box(0.2, 4, 8, 0x2f5fb8, -4, 2, 0, house);
box(8, 0.6, 0.22, 0x23498f, 0, 0.3, -3.9, house);
const winB = box(1.8, 1.6, 0.05, mat(0x16224a, { emissive: 0x24366e, emissiveIntensity: 0.7 }), 1.6, 2.4, -3.88, house);
box(0.25, 2.2, 0.15, 0x1d3a7a, 0.55, 2.3, -3.8, house); box(0.25, 2.2, 0.15, 0x1d3a7a, 2.65, 2.3, -3.8, house);
// bed along the back-left
const bed = new THREE.Group(); bed.position.set(-1.6, 0, -1.2); house.add(bed);
box(2.2, 0.5, 4.2, 0xdfe3ea, 0, 0.35, 0, bed); box(2.4, 1.3, 0.25, 0x9aa3b5, 0, 0.65, -2.1, bed);
box(1.4, 0.3, 0.8, 0xffffff, 0, 0.72, -1.55, bed);
const blanket = box(2.26, 0.5, 2.8, 0x2e9c8a, 0, 0.9, 0.55, bed);
// nightstand + lamp + flashlight
box(1, 1, 1, 0x7a5232, 0.25, 0.5, -3.1, house);
box(0.25, 0.6, 0.25, 0xd6d0c0, 0.05, 1.3, -3.2, house); box(0.6, 0.4, 0.6, 0xf2e6c4, 0.05, 1.75, -3.2, house);
const torch = new THREE.Group(); house.add(torch);
{ const b = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.5, 16), mat(0x2b2b33, { roughness: 0.4 })); b.rotation.z = Math.PI / 2; torch.add(b);
  const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.1, 0.18, 16), mat(0x3a3a44, { roughness: 0.3 })); hd.rotation.z = -Math.PI / 2; hd.position.x = 0.32; torch.add(hd);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.13, 20), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff3d6, emissiveIntensity: 0 })); lens.rotation.y = Math.PI / 2; lens.position.x = 0.42; torch.add(lens); torch.lens = lens; }
torch.traverse(o => { if (o.isMesh) o.castShadow = true; });
// clock
const clock = new THREE.Group(); clock.position.set(-3.88, 2.9, -1.8); clock.rotation.y = Math.PI / 2; house.add(clock);
clock.add(new THREE.Mesh(new THREE.CircleGeometry(0.42, 40), new THREE.MeshStandardMaterial({ map: clockTex })));
const hHand = box(0.05, 0.22, 0.02, 0x2a2a33, 0, 0.1, 0.02, clock), mHand = box(0.035, 0.32, 0.02, 0x2a2a33, 0, 0.15, 0.03, clock);
const sHand = new THREE.Group(); clock.add(sHand); box(0.015, 0.34, 0.02, 0xd62030, 0, 0.16, 0.04, sHand);
hHand.geometry.translate(0, 0, 0); // hand pivots handled by rotation of groups below
const hP = new THREE.Group(), mP = new THREE.Group(); clock.add(hP, mP); clock.remove(hHand, mHand); hP.add(hHand); mP.add(mHand);
// bedroom door → hallway runs along -x? keep it simple: hallway is its own corridor at house.z = -20 along -z
const hall = new THREE.Group(); hall.position.set(0, 0, -20); house.add(hall);
box(3.4, 0.2, 16, 0x6b4f36, 0, -0.1, -6, hall);
box(1.4, 0.03, 13, 0xb8963a, 0, 0.02, -5.5, hall); // runner rug
for (const s of [-1, 1]) {
  box(0.2, 3.4, 16, 0x56627e, s * 1.7, 1.7, -6, hall); box(0.24, 1.1, 16, 0xdfe3ea, s * 1.66, 0.55, -6, hall);
  box(0.26, 0.08, 16, 0xffffff, s * 1.64, 1.12, -6, hall);
  for (const z of [-3, -8]) { box(0.12, 2.5, 1.3, 0x22305a, s * 1.58, 1.25, z, hall); box(0.14, 0.12, 0.12, 0xc9a23a, s * 1.5, 1.2, z + 0.45, hall); }
  box(0.08, 0.9, 1.2, 0x15151a, s * 1.6, 2.3, -5.5, hall);
}
box(3.4, 0.2, 16, 0x3c4660, 0, 3.4, -6, hall);
// end wall with the bathroom door at z = -14
const doorP = new THREE.Group(); doorP.position.set(-0.6, 0, -13.85); hall.add(doorP);
const door = box(1.2, 2.5, 0.1, 0xf1f1ee, 0.6, 1.27, 0, doorP);
const knob = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), mat(0xc9a23a, { roughness: 0.25, metalness: 0.6 })); knob.position.set(1.05, 1.2, 0.09); doorP.add(knob);
const gap = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.06), new THREE.MeshBasicMaterial({ color: 0xffb066 })); gap.rotation.x = -Math.PI / 2; gap.position.set(0, 0.015, -13.7); hall.add(gap);
// cut the doorway: the end wall above is drawn as three pieces instead of one
box(1.1, 3.4, 0.2, 0x56627e, -1.15, 1.7, -14, hall); box(1.1, 3.4, 0.2, 0x56627e, 1.15, 1.7, -14, hall); box(1.2, 0.9, 0.2, 0x56627e, 0, 2.95, -14, hall);
// bathroom behind it
const bath = new THREE.Group(); bath.position.set(0, 0, -17); hall.add(bath);
box(6, 0.2, 6, 0xe9eef0, 0, -0.1, 0, bath);
box(6, 3.4, 0.2, 0x9fd8cf, 0, 1.7, -3, bath); for (const s of [-1, 1]) box(0.2, 3.4, 6, 0x9fd8cf, s * 3, 1.7, 0, bath);
box(1.8, 0.9, 0.8, 0xffffff, 0, 0.45, -2.5, bath); box(0.7, 0.08, 0.5, 0xd6e4ea, 0, 0.92, -2.45, bath);
box(1.6, 1.3, 0.06, mat(0xbcd8e8, { roughness: 0.15, metalness: 0.4, emissive: 0x2a3a44 }), 0, 2.1, -2.88, bath);
box(1.8, 0.1, 0.4, 0xffffff, 1.9, 1.6, -2.75, bath);
box(0.2, 0.35, 0.2, 0xff9ab8, 1.6, 1.82, -2.75, bath); box(0.16, 0.45, 0.16, 0x8fd0ff, 2.15, 1.87, -2.75, bath);
const bulb = box(0.9, 0.18, 0.18, mat(0xfff0d0, { emissive: 0xffc888, emissiveIntensity: 1.5 }), 0, 2.95, -2.75, bath);

// product bottle
function makeBottle() {
  const g = new THREE.Group();
  const lm = new THREE.MeshStandardMaterial({ map: labelTex, roughness: 0.35 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.72, 40, 1, false), [lm, mat(0xffffff, { roughness: 0.3 }), mat(0xffffff)]);
  body.position.y = 0.36; g.add(body);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.1, 32), mat(0xe8e8e8, { roughness: 0.25 })); collar.position.y = 0.77; g.add(collar);
  const pump = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.24, 32), mat(0xf6f6f6, { roughness: 0.2, transparent: true, opacity: 0.85 })); pump.position.y = 0.94; g.add(pump);
  const nz = box(0.16, 0.08, 0.28, 0xffffff, 0, 1.1, 0.06, g);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); body.rotation.y = Math.PI;
  return g;
}
const bottle = makeBottle(); scene.add(bottle);

// cast
const hero = makeChar({ shirt: 0xff8a3d, pants: 0x34405e, hair: 0x4a2e1f });
const sister = makeChar({ shirt: 0x9b6bd6, pants: 0x9b6bd6, hair: 0x2c1a12, girl: true });
scene.add(hero.g, sister.g);

// ---------- captions ----------
const cap = document.getElementById('cap');
function caption(t) {
  if (t >= TL.card) { cap.style.opacity = 0; return; }
  let cur = null;
  for (let i = 0; i < TL.words.length; i++) {
    const w = TL.words[i], next = TL.words[i + 1];
    const end = Math.min(next ? next.t0 : 1e9, w.t1 + 0.5);
    if (t >= w.t0 && t < end) { cur = w; break; }
  }
  if (!cur) { cap.style.opacity = 0; return; }
  if (cap.textContent !== cur.w) cap.textContent = cur.w;
  const k = Math.min(1, (t - cur.t0) / 0.09);
  cap.style.opacity = 1; cap.style.transform = `translate(-50%,-50%) scale(${lerp(1.18, 1, k)})`;
}
const card = document.getElementById('card');

// ---------- shots ----------
function day(on) {
  scene.background = new THREE.Color(on ? 0x8fd0ff : 0x070b1c);
  scene.fog = on ? new THREE.Fog(0x8fd0ff, 60, 200) : new THREE.Fog(0x070b1c, 10, 40);
  town.visible = on; renderer.toneMappingExposure = on ? 1.05 : 1.35;
  hemi.intensity = on ? 1.25 : 0.75; hemi.color.set(on ? 0xcfe8ff : 0x4c64b8); hemi.groundColor.set(on ? 0x6a8a5a : 0x101425);
  sun.intensity = on ? 2.6 : 0; sun.castShadow = on;
  moon.intensity = on ? 0 : 1.6; flash.intensity = 0; flash.angle = 0.42; warm.intensity = 0; torch.lens.material.emissiveIntensity = 0;
  winMats.forEach(m => m.emissive.set(on ? 0x000000 : 0xffcf6a));
}
function look(p, t) { cam.position.copy(p); cam.lookAt(t); }
function holdTorch(c) { // put the flashlight in the right hand, pointing forward
  const hand = c.arms[1]; hand.updateWorldMatrix(true, false);
  const p = V(0, -0.7, 0.25).applyMatrix4(hand.matrixWorld);
  torch.parent !== scene && scene.attach(torch);
  torch.position.copy(p);
  const dir = V(0, -0.2, 1).applyQuaternion(c.g.quaternion).normalize();
  torch.lookAt(p.clone().add(dir)); torch.rotateY(-Math.PI / 2);
  flash.position.copy(p); flash.target.position.copy(p.clone().add(dir.clone().multiplyScalar(6)));
  flash.intensity = 60; torch.lens.material.emissiveIntensity = 3;
}
function resetTorch() { if (torch.parent !== house) house.attach(torch); torch.position.set(0.55, 1.08, -2.95); torch.rotation.set(0, 0.6, 0); }

const SHOT = {
  1(u, lt) { // day street drone glide
    day(true); sun.position.set(20, 40, 25); sun.target.position.set(0, 0, -10);
    hero.g.position.set(-5.2, 0.1, lerp(6, 2, u)); hero.g.rotation.y = Math.PI; hero.walk(lt * 7); hero.setFace('neutral');
    look(V(lerp(3, -1.5, ease(u)), lerp(16, 3.2, ease(u)), lerp(34, 11, ease(u))), V(-2.5, lerp(0, 1.6, ease(u)), lerp(-30, -6, ease(u))));
  },
  2(u, lt) { // notice board, hero walks past and stops
    day(true); sun.position.set(20, 40, 25);
    const k = ease(u * 1.6);
    hero.g.position.set(-5.0, 0.1, lerp(-5.5, -10.4, k)); hero.g.rotation.y = lerp(Math.PI, Math.PI + 0.95, ease((u - 0.45) * 3));
    k < 1 ? hero.walk(lt * 7) : hero.rest(); hero.setFace(u > 0.55 ? 'worried' : 'neutral');
    const bp = board.getWorldPosition(V());
    look(V(lerp(-0.6, -1.8, ease(u)), 3.0, lerp(-2.6, -4.4, ease(u))), V(bp.x + 0.3, 2.3, bp.z - 0.8));
  },
  3(u) { // push in on the faded photo
    day(true); hemi.intensity = 0.9;
    const pp = photoM.getWorldPosition(V()), n = V(0, 0, 1).applyQuaternion(board.quaternion);
    look(pp.clone().add(n.clone().multiplyScalar(lerp(3.2, 1.45, ease(u)))).add(V(0, 0.05, 0)), pp);
    hero.g.position.set(-5.3, 0.1, -5.6);
  },
  4(u, lt) { // night, asleep
    day(false); moon.position.set(102, 6, 2); moon.target.position.set(98, 0, -2);
    resetTorch(); laySleep(); hero.setFace('sleep');
    hero.headP.rotation.z = Math.sin(lt * 1.3) * 0.04;
    look(V(100 + lerp(1.8, 1.3, u), lerp(5.2, 4.4, u), lerp(2.4, 1.2, u)), V(98.4, 0.9, -2.0));
  },
  5(u, lt, T) { // eyes snap open on the first "Squeeze"
    day(false); moon.position.set(102, 6, 2); moon.target.position.set(98, 0, -2);
    resetTorch(); laySleep();
    const open = T >= TL.squeeze1 - 0.1;
    hero.setFace(T < TL.heard ? 'sleep' : open ? 'shock' : 'neutral');
    const shake = open ? Math.sin(lt * 60) * 0.01 * Math.max(0, 1 - (T - TL.squeeze1) * 3) : 0;
    look(V(98.4 + lerp(0.6, 0.25, ease(u)) + shake, lerp(2.4, 1.85, ease(u)), lerp(-1.4, -1.9, ease(u))), V(98.4, 1.2, -2.75));
  },
  6(u, lt) { // stand, grab the flashlight
    day(false); moon.position.set(102, 6, 2); moon.target.position.set(98, 0, -2);
    hero.rest(); hero.setFace('worried');
    hero.g.position.set(99.5, 0.1, -2.75); hero.g.rotation.set(0, Math.PI / 2, 0);
    const reach = ease(u * 2.2);
    hero.arms[1].rotation.x = -lerp(0.2, 1.3, reach);
    if (u < 0.42) resetTorch(); else { hero.arms[1].rotation.x = -1.3; hero.g.updateMatrixWorld(true); holdTorch(hero); }
    look(V(lerp(103.4, 103.0, u), 2.6, lerp(0.9, 0.4, u)), V(99.9, 1.4, -2.8));
  },
  7(u, lt) { // hallway: walking toward the glowing door
    day(false); scene.fog = new THREE.Fog(0x070b1c, 6, 26); hemi.intensity = 0.5;
    warm.position.set(100, 1.6, -20 - 15.5); warm.intensity = 14;
    hero.g.position.set(100, 0.1, -20 - lerp(0.5, 7.5, u)); hero.g.rotation.set(0, Math.PI, 0); hero.walk(lt * 5.5, 0.45); hero.setFace('worried');
    hero.g.updateMatrixWorld(true); hero.arms[1].rotation.x = -1.2; hero.g.updateMatrixWorld(true); holdTorch(hero);
    doorP.rotation.y = 0;
    const hp = hero.g.position;
    look(V(hp.x + 0.75, 2.9, hp.z + 4.6), V(hp.x - 0.1, 1.3, hp.z - 6));
  },
  8(u, lt, T) { // close on the handle, then the worried face
    day(false); scene.fog = new THREE.Fog(0x070b1c, 6, 26); hemi.intensity = 0.5;
    warm.position.set(100, 1.6, -35.5); warm.intensity = 14 + Math.sin(lt * 9) * 2;
    hero.rest(); hero.g.position.set(100.05, 0.1, -32.3); hero.g.rotation.set(0, Math.PI, 0); hero.setFace('worried');
    hero.arms[0].rotation.x = u < 0.5 ? -lerp(0.2, 1.2, ease(u * 2)) : -0.2; hero.arms[1].rotation.x = -1.1; hero.g.updateMatrixWorld(true); holdTorch(hero);
    doorP.rotation.y = 0;
    if (u < 0.5) look(V(100.95, 1.25, -32.9), V(100.45, 1.2, -33.85));
    else { const k = ease((u - 0.5) * 2); cam.fov = 72; cam.updateProjectionMatrix(); look(V(lerp(100.45, 100.25, k), 2.3, lerp(-33.55, -33.7, k)), V(100.05, 2.05, -32.3)); }
  },
  9(u, lt) { // door opens: sister at the mirror
    day(false); hemi.intensity = 0.55; scene.fog = null;
    warm.position.set(100, 2.6, -37.5); warm.intensity = 22;
    doorP.rotation.y = -lerp(0, 1.7, ease(u * 2.2));
    hero.rest(); hero.g.position.set(100.05, 0.1, -32.4); hero.g.rotation.set(0, Math.PI, 0); hero.arms[1].rotation.x = -1.1; hero.g.updateMatrixWorld(true); holdTorch(hero); flash.intensity = 25;
    sister.rest(); sister.g.position.set(100, 0.1, -38.9); sister.g.rotation.set(0, lerp(Math.PI, 0, ease((u - 0.55) * 4)), 0);
    sister.arms[0].rotation.set(-2.1, 0, -0.45); sister.arms[1].rotation.set(-2.1, 0, 0.45);
    sister.setFace(u > 0.6 ? 'shock' : 'neutral');
    look(V(100.35, 2.05, lerp(-31.4, -33.6, ease(u))), V(100, 1.9, -38.9));
  },
  10(u, lt) { // hand over the bottle; she lowers her hands and smiles
    day(false); hemi.intensity = 0.6; scene.fog = null;
    warm.position.set(100, 2.6, -37.5); warm.intensity = 24; doorP.rotation.y = -1.7;
    if (torch.parent !== house) resetTorch();
    sister.rest(); sister.g.position.set(100.35, 0.1, -38.5); sister.g.rotation.set(0, -0.42, 0);
    const lower = ease((u - 0.35) * 3);
    sister.arms[0].rotation.set(lerp(-2.1, -0.9, lower), 0, lerp(-0.45, 0, lower)); sister.arms[1].rotation.set(lerp(-2.1, 0, lower), 0, lerp(0.45, 0, lower));
    sister.setFace(u < 0.4 ? 'shock' : 'smile');
    hero.rest(); hero.g.position.set(99.55, 0.1, -36.7); hero.g.rotation.set(0, 2.72, 0); hero.setFace(u < 0.4 ? 'neutral' : 'smile');
    const give = ease(u * 2.5); hero.arms[0].rotation.x = -lerp(0.3, 1.35, give);
    hero.g.updateMatrixWorld(true);
    // bottle in hero's hand, then in hers
    const handOf = (c, i) => { c.arms[i].updateWorldMatrix(true, false); return V(0, -0.82, 0.18).applyMatrix4(c.arms[i].matrixWorld); };
    bottle.visible = true; bottle.rotation.set(0, -0.42, 0); bottle.scale.setScalar(0.85);
    if (u < 0.5) {
      bottle.position.copy(handOf(hero, 0)).add(V(0, -0.55, 0));
      look(V(lerp(101.25, 101.1, u), 2.45, lerp(-34.4, -34.6, u)), V(100.2, 1.6, -38.2));
    } else { // close-up: she holds it, lit from the front
      hero.g.visible = false; // the camera stands where he was
      sister.arms[0].rotation.set(-1.15, 0, 0.25); sister.arms[1].rotation.set(-1.15, 0, -0.25);
      const f = V(-0.41, 0, 0.91), k = ease((u - 0.5) * 2);
      bottle.position.copy(sister.g.position).add(f.clone().multiplyScalar(0.62)).add(V(0, 0.95, 0));
      const c = bottle.position.clone().add(f.clone().multiplyScalar(lerp(2.6, 2.1, k))).add(V(0.2, 0.75, 0));
      look(c, bottle.position.clone().add(V(0, 0.8, 0)));
      flash.position.copy(c); flash.target.position.copy(bottle.position); flash.intensity = 7; flash.angle = 0.6;
    }
  },
  11(u) { // end card over a dim bathroom
    SHOT[10](1, 9);
    cam.fov = 66; cam.updateProjectionMatrix(); look(V(101.0, 2.45, -34.8), V(100.2, 1.6, -38.2));
  },
};
function laySleep() {
  hero.rest(); hero.g.position.set(98.4, 0.85, -0.65); hero.g.rotation.set(-Math.PI / 2, 0, 0);
  hero.arms[0].rotation.z = -0.1; hero.arms[1].rotation.z = 0.1;
}

window.renderAt = (T) => {
  const s = TL.shots.find(s => T >= s.start && T < s.end) || TL.shots.at(-1);
  const lt = T - s.start, u = Math.min(1, lt / (s.end - s.start));
  if (cam.fov !== 50) { cam.fov = 50; cam.updateProjectionMatrix(); }
  hero.rest(); sister.g.visible = s.id >= 9; bottle.visible = false; hero.g.rotation.set(0, 0, 0); hero.g.visible = s.id !== 3;
  const sa = T * Math.PI * 2 / 60; sHand.rotation.z = -sa * 60 / 60 * 6; mP.rotation.z = -2.1 - T * 0.01; hP.rotation.z = -0.4;
  SHOT[s.id](u, lt, T);
  caption(T);
  const ck = Math.max(0, Math.min(1, (T - TL.card) / 0.45));
  card.style.opacity = ck; card.style.transform = `translateY(${(1 - ease(ck)) * 40}px)`;
  renderer.render(scene, cam);
};
await document.fonts.ready;
window.ready = true;
