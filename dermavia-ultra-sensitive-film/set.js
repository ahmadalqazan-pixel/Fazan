// Set: a real bathroom counter (white stone top, tiled wall, chrome tap, folded towel) + tan baseplate + the brick wall
import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { COL, PLATE, BRICK, brick, plate, brickGeo } from './bricks.js';
import { mulberry } from '/core/lib.js';

export const M = 125;          // 1 m = 125 studs
export const TOP = .3;         // baseplate top
export const BP = { w: 28, d: 20 };
export const groundY = (x, z) => (Math.abs(x) < BP.w / 2 && Math.abs(z) < BP.d / 2) ? TOP : 0;

function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

export async function buildSet(scene) {
  const hdr = await new RGBELoader().loadAsync('/core/assets/polyhaven/photo_studio_loft_hall_2k.hdr');
  hdr.mapping = THREE.EquirectangularReflectionMapping;
  scene.environment = hdr; scene.background = new THREE.Color('#d9dbd8');
  scene.environmentIntensity = .45; scene.environmentRotation.y = 1.2;

  // counter: pale stone with faint grey veins
  const R = mulberry(5);
  const stone = canvasTex(1024, 1024, (x, w, h) => {
    x.fillStyle = '#ecebe6'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) {
      x.strokeStyle = `rgba(120,120,125,${.05 + R() * .08})`; x.lineWidth = .8 + R() * 2.5; x.beginPath();
      let px = R() * w, py = 0; x.moveTo(px, py);
      while (py < h) { px += (R() - .5) * 60; py += 20 + R() * 40; x.lineTo(px, py); }
      x.stroke();
    }
  });
  stone.wrapS = stone.wrapT = THREE.RepeatWrapping; stone.repeat.set(2, 2);
  const counter = new THREE.Mesh(new THREE.PlaneGeometry(500, 300), new THREE.MeshPhysicalMaterial({ map: stone, roughness: .32, clearcoat: .3, clearcoatRoughness: .25 }));
  counter.rotation.x = -Math.PI / 2; counter.position.set(0, 0, 60); counter.receiveShadow = true; scene.add(counter);

  // tiled wall: 10 cm white tiles (12.5 studs) with grey grout
  const tile = canvasTex(512, 512, (x, w, h) => {
    x.fillStyle = '#c9c9c4'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#f4f4f0'; x.beginPath(); x.roundRect(6, 6, w - 12, h - 12, 10); x.fill();
    const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(0,0,0,.04)'); x.fillStyle = g; x.fillRect(6, 6, w - 12, h - 12);
  });
  tile.wrapS = tile.wrapT = THREE.RepeatWrapping; tile.repeat.set(400 / 12.5, 200 / 12.5);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(400, 200), new THREE.MeshPhysicalMaterial({ map: tile, roughness: .18, clearcoat: .6, clearcoatRoughness: .1 }));
  wall.position.set(0, 100, -48); wall.receiveShadow = true; scene.add(wall);

  // chrome tap (real scale: ~25 cm tall) behind right
  const chrome = new THREE.MeshPhysicalMaterial({ color: '#d8dade', metalness: 1, roughness: .12, envMapIntensity: 1.4 });
  const tap = new THREE.Group(); tap.position.set(26, 0, -36); scene.add(tap);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.6, 2, 40), chrome); base.position.y = 1; tap.add(base);
  const col = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, 26, 40), chrome); col.position.y = 14; tap.add(col);
  const arc = new THREE.Mesh(new THREE.TorusGeometry(8, 2.3, 24, 48, Math.PI), chrome); arc.position.set(0, 27, 8); arc.rotation.y = Math.PI / 2; tap.add(arc);
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.3, 5, 32), chrome); spout.position.set(0, 24.5, 16); tap.add(spout);
  const lever = new THREE.Mesh(new RoundedBoxGeometry(2, 2, 12, 3, .8), chrome); lever.position.set(0, 25, -4); lever.rotation.x = .5; tap.add(lever);
  const drop = new THREE.Mesh(new THREE.SphereGeometry(.9, 16, 12), new THREE.MeshPhysicalMaterial({ color: '#fff', transmission: 1, roughness: 0, thickness: 1, ior: 1.33 }));
  drop.visible = false; tap.add(drop);

  // folded towel, soft grey-blue, far left
  const towel = new THREE.Mesh(new RoundedBoxGeometry(40, 9, 28, 6, 3.5), new THREE.MeshStandardMaterial({ color: '#c3ccd6', roughness: 1 }));
  towel.position.set(-46, 4.5, -26); towel.rotation.y = .25; scene.add(towel);
  const towel2 = towel.clone(); towel2.position.y = 13.4; towel2.rotation.y = .18; scene.add(towel2);

  for (const o of [tap, towel, towel2]) o.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; });

  // lights: warm key from upper left, softboxes for the plastic highlights
  const key = new THREE.DirectionalLight('#fff4e8', 3.0); key.position.set(-60, 110, 50); key.target.position.set(0, 0, 0);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0004; key.shadow.normalBias = .03; key.shadow.radius = 4;
  Object.assign(key.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 10, far: 400 }); scene.add(key, key.target);
  const fill = new THREE.DirectionalLight('#cfe0ff', .45); fill.position.set(60, 40, -50); scene.add(fill);
  RectAreaLightUniformsLib.init();
  const box = (col, I, w, h, p, at) => { const l = new THREE.RectAreaLight(col, I, w, h); l.position.set(...p); l.lookAt(...at); scene.add(l); return l; };
  box('#fff6ee', 6, 60, 40, [-45, 50, 50], [0, 4, 0]);
  box('#e4eeff', 8, 50, 25, [40, 40, -40], [0, 6, 0]);
  box('#fff6ee', 3, 40, 30, [10, 60, 30], [0, 4, 0]);

  // matte tan baseplate
  const bp = new THREE.Mesh(brickGeo(BP.w, BP.d, .3), new THREE.MeshPhysicalMaterial({ color: COL.base, roughness: .6, clearcoat: .1, clearcoatRoughness: .5 }));
  bp.receiveShadow = bp.castShadow = true; scene.add(bp);

  return { key, drop, tap };
}

// —— the wall: 12 studs wide (x −6..6), 2 deep, 4 brick courses with cream mortar plates between ——
// returns every piece with its slot; pieces in the gap (right side, upper courses) are marked
export function wallLayout() {
  const pieces = [];
  const A = [[-6, 4], [-2, 4], [2, 4]], B = [[-6, 2], [-4, 4], [0, 4], [4, 2]];
  let y = TOP;
  for (let r = 0; r < 4; r++) {
    for (const [x0, w] of (r % 2 ? B : A)) {
      const cx = x0 + w / 2;
      pieces.push({ kind: 'brick', w, d: 2, h: BRICK, slot: new THREE.Vector3(cx, y, 0), gap: r >= 1 && cx > 0.5 });
    }
    y += BRICK;
    if (r < 3) {
      for (const [x0, w] of [[-6, 6], [0, 6]]) {
        const cx = x0 + w / 2;
        pieces.push({ kind: 'plate', w, d: 2, h: PLATE, slot: new THREE.Vector3(cx, y, 0), gap: r >= 1 && cx > 0.5 });
      }
      y += PLATE;
    }
  }
  return pieces;
}
export const WALL_TOP = TOP + 4 * BRICK + 3 * PLATE;   // 6.3
