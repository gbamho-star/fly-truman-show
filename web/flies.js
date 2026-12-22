// The cast: human bodies, arms and legs, with fly heads and small wings. Everyone faces +z.
import * as T from './lib/three.module.min.js';
import {Batch} from './world.js';
const S = new T.SphereGeometry(1, 18, 12), C = new T.CylinderGeometry(1, 1, 1, 14), B = new T.BoxGeometry(1, 1, 1), K = new T.ConeGeometry(1, 1, 12), CAP = new T.CapsuleGeometry(1, 2, 4, 12);
const wingMat = new T.MeshLambertMaterial({color: '#e6f4fa', transparent: true, opacity: .45, side: T.DoubleSide, depthWrite: false});
const wingGeo = (() => { const s = new T.Shape(); s.moveTo(0, 0); s.bezierCurveTo(.35, -.05, .45, -.75, .2, -1.05); s.bezierCurveTo(0, -1.2, -.18, -.7, 0, 0); return new T.ShapeGeometry(s, 10); })();
export function makeFly({body = '#c08a4e', shirt = '#e6ddc8', pants = '#3d4a5c', hat, extra}) {
  const root = new T.Group(), rig = new T.Group(), b = new Batch(); root.add(rig);
  b.add(CAP, shirt, 0, 1.17, 0, 0, 0, 0, .25, .17, .17).add(S, pants, 0, .88, 0, 0, 0, 0, .235, .15, .17).add(C, '#3a2a1e', 0, .96, 0, 0, 0, 0, .238, .045, .178).add(C, body, 0, 1.52, 0, 0, 0, 0, .075, .16, .075);
  if (extra === 'tie') b.add(K, '#c8372d', 0, 1.22, .175, 0, Math.PI, 0, .06, .36, .025).box('#c8372d', .08, .06, .04, 0, 1.43, .15);
  if (extra === 'apron') b.box('#fdfbf4', .36, .62, .03, 0, 1.04, .185);
  rig.add(b.mesh());
  const head = new T.Group(), h = new Batch(); head.position.y = 1.58; rig.add(head);
  h.add(S, body, 0, .2, 0, 0, 0, 0, .23, .24, .21).add(C, '#6d4a2c', 0, .06, .2, 0, .5, 0, .035, .16, .035);
  for (const s of [-1, 1]) h.add(S, '#a8261f', s * .15, .24, .08, 0, 0, 0, .125, .165, .135).add(S, '#fff', s * .18, .31, .185, 0, 0, 0, .025, .03, .02).add(C, '#2b211a', s * .06, .46, .12, 0, .5, s * -.3, .012, .18, .012);
  if (extra === 'bow') for (const s of [-1, 1]) h.add(K, '#d43d6a', s * .1, .47, 0, 0, 0, s * Math.PI / 2, .09, .18, .06);
  if (hat === 'cap') h.add(S, '#2f6db3', 0, .37, 0, 0, 0, 0, .23, .13, .22).box('#2f6db3', .28, .03, .24, 0, .37, .25);
  if (hat === 'boater') h.add(C, '#f2dfa6', 0, .4, 0, 0, 0, 0, .34, .03, .34).add(C, '#f2dfa6', 0, .48, 0, 0, 0, 0, .2, .15, .2).add(C, '#b0493a', 0, .44, 0, 0, 0, 0, .205, .045, .205);
  if (hat === 'sun') h.add(C, '#fff', 0, .4, 0, 0, 0, 0, .4, .025, .4).add(S, '#fff', 0, .41, 0, 0, 0, 0, .21, .16, .21);
  head.add(h.mesh());
  const limb = (x, y, top, low, end, r, l1, l2, foot) => {           // shoulder or hip, then elbow or knee
    const a = new T.Group(), j = new T.Group(), u = new Batch(), d = new Batch(); a.position.set(x, y, 0); j.position.y = -l1;
    u.add(CAP, top, 0, -l1 / 2, 0, 0, 0, 0, r, l1 / 4 + .015, r); d.add(CAP, low, 0, -l2 / 2, 0, 0, 0, 0, r * .85, l2 / 4 + .015, r * .85);
    if (foot) d.box(end, .14, .1, .28, 0, -l2 - .02, .06); else d.add(S, end, 0, -l2 - .03, 0, 0, 0, 0, .065, .075, .065);
    a.add(u.mesh(), j); j.add(d.mesh()); rig.add(a); return {a, j};
  };
  const arms = [-1, 1].map(s => limb(s * .31, 1.4, shirt, body, body, .07, .29, .28)), legs = [-1, 1].map(s => limb(s * .12, .86, pants, pants, '#2b211a', .09, .4, .38, true));
  const wings = [-1, 1].map(s => { const w = new T.Mesh(wingGeo, wingMat); w.position.set(s * .08, 1.42, -.2); w.scale.x = s; rig.add(w); return w; });
  const crate = new Batch().add(B, '#c79a63', 0, 0, 0, 0, 0, 0, .5, .36, .36).box('#fff', .3, .16, .38, 0, 0, 0).mesh(); crate.position.set(0, 1.12, .43); crate.visible = false; rig.add(crate);
  let ph = Math.random() * 6; const pose = root.userData.pose = {look: 0, up: 0, wave: false, carry: false}; let ly = 0, lp = 0;
  root.userData.animate = (dt, speed, turn, air, asleep, eating) => {
    const mv = Math.min(1, Math.abs(speed) / 1.6 + Math.abs(turn) * .2), t = performance.now() / 1000, k = 1 - Math.exp(-dt * 9); ph += dt * (Math.abs(speed) * 3.4 + Math.abs(turn) * 1.2);
    ly += ((asleep ? 0 : pose.look) - ly) * k; lp += ((asleep ? 0 : eating ? .25 : -pose.up) - lp) * k; head.rotation.set(lp, ly, 0, 'YXZ');
    legs.forEach((l, i) => { const w = Math.sin(ph + i * Math.PI); l.a.rotation.x = air ? .5 : asleep ? 0 : -w * .6 * mv; l.j.rotation.x = air ? .9 : asleep ? 0 : Math.max(0, Math.cos(ph + i * Math.PI)) * .9 * mv; });
    arms.forEach((l, i) => {
      const s = i ? 1 : -1; let x = Math.sin(ph + i * Math.PI) * .55 * mv, z = s * .09, e = -.25 - .25 * mv;
      if (pose.carry) { x = -.75; z = -s * .12; e = -.75; } else if (eating && i) { x = -1.05; z = -.25; e = -1.75 + Math.sin(t * 8) * .18; } else if (pose.wave && i) { x = 0; z = 2.5 + Math.sin(t * 9) * .25; e = -.2; } else if (air) { x = 0; z = s * 1.9 + Math.sin(t * 20) * .2 * s; e = -.1; } else if (asleep) { x = 0; e = -.1; }
      l.a.rotation.x += (x - l.a.rotation.x) * k; l.a.rotation.z += (z - l.a.rotation.z) * k; l.j.rotation.x += (e - l.j.rotation.x) * k;
    });
    wings.forEach((w, i) => { const s = i ? 1 : -1; w.rotation.set(.18, s * (air ? .5 + Math.sin(t * 95) * .8 : -.25), s * (air ? 1.1 : .22)); });
    crate.visible = pose.carry && !asleep; rig.rotation.x = asleep ? -Math.PI / 2 : air ? .35 : 0; rig.position.set(0, asleep ? .24 : Math.abs(Math.sin(ph)) * .035 * mv, asleep ? .9 : 0);
  };
  return root;
}
