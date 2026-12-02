// The person behind the wall: built only from bricks (no minifigure silhouette), cheeks that redden with irritation
import * as THREE from 'three';
import { COL, BRICK, PLATE, brick, plate, mesh, roundGeo, plastic } from './bricks.js';

export const HIP = PLATE + 2 * BRICK;                 // 2.8
export const SHOULDER = HIP + PLATE + 2 * BRICK;      // 5.6
export const ARM_L = 3 * BRICK;

export function makePerson() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const legs = [-.5, .5].map(x => {
    const g = new THREE.Group(); g.position.set(x, HIP, 0); body.add(g);
    for (let i = 0; i < 2; i++) { const b = brick(1, 1, COL.navy); b.position.y = -HIP + PLATE + i * BRICK; g.add(b); }
    const f = plate(1, 2, COL.dgray); f.position.set(0, -HIP, .3); g.add(f);
    return g;
  });
  const hip = plate(2, 2, COL.navy); hip.position.y = HIP; body.add(hip);
  for (let i = 0; i < 2; i++) { const b = brick(2, 2, COL.white); b.position.y = HIP + PLATE + i * BRICK; body.add(b); }
  const badge = plate(1, 1, COL.magenta, { tile: true }); badge.rotation.x = Math.PI / 2; badge.position.set(.45, HIP + PLATE + 1.6, 1.02); body.add(badge);
  const arms = [-1.5, 1.5].map(x => {
    const g = new THREE.Group(); g.position.set(x, SHOULDER - .1, 0); body.add(g);
    for (let i = 0; i < 3; i++) { const b = mesh(roundGeo(.5), i === 0 ? COL.skin : COL.white); b.position.y = -ARM_L + i * BRICK; g.add(b); }
    return { g };
  });
  const collar = plate(2, 2, COL.white); collar.position.y = SHOULDER; body.add(collar);
  const head = new THREE.Group(); head.position.set(0, SHOULDER + PLATE, 0); body.add(head);
  const face = mesh(roundGeo(1, BRICK * 2), COL.skin); face.scale.set(1.08, 1, 1.08); head.add(face);
  const hair = mesh(roundGeo(1, PLATE), '#3b2a22'); hair.scale.set(1.12, 1, 1.12); hair.position.y = BRICK * 2 - .05; head.add(hair);
  const eyeMat = new THREE.MeshStandardMaterial({ color: '#1b1b1f', roughness: .3 });
  const eyes = [-.38, .38].map(ex => { const e = new THREE.Mesh(new THREE.SphereGeometry(.15, 16, 12), eyeMat); e.position.set(ex, BRICK * 1.15, 1.04); head.add(e); return e; });
  // cheeks: small round tiles whose colour runs from skin to irritation red
  const cheekMat = new THREE.MeshPhysicalMaterial({ color: COL.skin, roughness: .35, clearcoat: .8 });
  const cheeks = [-.62, .62].map(cx => { const c = new THREE.Mesh(new THREE.CylinderGeometry(.27, .27, .08, 24), cheekMat); c.rotation.set(Math.PI / 2, cx * .55, 0, 'YXZ');c.position.set(cx, BRICK * .78, .98); head.add(c); return c; });
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(.22, .045, 8, 24, Math.PI), eyeMat); mouth.position.set(0, BRICK * .62, 1.06); head.add(mouth);
  root.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });

  const cSkin = new THREE.Color(COL.skin), cRed = new THREE.Color('#d8342a');
  // pose: arm = [forward/back x, side raise z]; legs swing; red 0..1; smile −1 (frown) .. 1
  function pose(p) {
    root.position.set(p.x, p.y ?? 0, p.z); root.rotation.y = p.ry ?? 0;
    body.position.y = p.bob ?? 0; body.rotation.x = p.lean ?? 0;
    legs[0].rotation.x = p.legs?.[0] ?? 0; legs[1].rotation.x = p.legs?.[1] ?? 0;
    const aL = p.armL ?? [0, 0], aR = p.armR ?? [0, 0];
    arms[0].g.rotation.set(aL[0], 0, -aL[1]); arms[1].g.rotation.set(aR[0], 0, aR[1]);
    head.rotation.set(p.nod ?? 0, p.look ?? 0, p.tilt ?? 0);
    eyes.forEach(e => e.scale.set(1, p.blink ? .15 : (p.wide ? 1.35 : 1), 1));
    cheekMat.color.copy(cSkin).lerp(cRed, p.red ?? 0);
    const sm = p.smile ?? .6; mouth.rotation.z = sm >= 0 ? Math.PI : 0; mouth.scale.set(1, Math.max(.35, Math.abs(sm)), 1);
    mouth.position.y = BRICK * (sm >= 0 ? .66 : .5);
  }
  return { root, pose };
}
