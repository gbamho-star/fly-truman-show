// The set: a pastel seaside town under a dome. Everything static is merged into two meshes for speed.
import * as T from './lib/three.module.min.js';
export const DOME = 74, LAND = 53, DOOR = {x: 0, z: -DOME + 3};
export const solids = [];              // {x,z,hx,hz}: things you cannot walk through
export const places = {home: {x: -10, z: -3.6}, cafe: {x: -10, z: 3.8}, shop: {x: 10, z: -3.6}, park: {x: 10, z: 10}};
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

export class Batch {
  constructor() { this.p = []; this.n = []; this.c = []; }
  add(geo, color, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), new T.Vector3(sx, sy, sz)));
    const c = new T.Color(color), P = g.attributes.position.array, N = g.attributes.normal.array;
    for (let i = 0; i < P.length; i += 3) { this.p.push(P[i], P[i+1], P[i+2]); this.n.push(N[i], N[i+1], N[i+2]); this.c.push(c.r, c.g, c.b); }
    return this;
  }
  box(color, w, h, d, x, y, z, ry = 0) { return this.add(BOX, color, x, y, z, ry, 0, 0, w, h, d); }
  mesh(mat) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    const m = new T.Mesh(g, mat || new T.MeshLambertMaterial({vertexColors: true})); m.castShadow = m.receiveShadow = true; return m;
  }
}
const BOX = new T.BoxGeometry(1, 1, 1), CYL = new T.CylinderGeometry(1, 1, 1, 10), BALL = new T.IcosahedronGeometry(1, 2), CONE = new T.ConeGeometry(1, 1, 10);
const ROOF = (() => { const s = new T.Shape(); s.moveTo(-.5, 0); s.lineTo(.5, 0); s.lineTo(0, 1); const g = new T.ExtrudeGeometry(s, {depth: 1, bevelEnabled: false}); g.translate(0, 0, -.5); return g; })();

function sign(text, w, h, bg, fg) {
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); g.strokeStyle = fg; g.lineWidth = 8; g.strokeRect(12, 12, c.width - 24, c.height - 24);
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; let s = c.height * .55; do { g.font = `italic 700 ${s}px Georgia`; s -= 2; } while (g.measureText(text).width > 440);
  g.fillText(text, 256, c.height / 2 + 4); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
  return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({map: t}));
}

export function buildWorld(scene) {
  const b = new Batch(), win = new Batch(), lamps = new Batch(), W = {};
  // ground, beach, sea
  b.add(CYL, '#e9d6a8', 0, -.35, 0, 0, 0, 0, LAND + 3, .5, LAND + 3); const flat = (c, w, d, x, z, y) => b.box(c, w, .06, d, x, y, z);
  const disc = new T.CylinderGeometry(1, 1, 1, 72);
  b.add(disc, '#8dbb68', 0, -.3, 0, 0, 0, 0, 47, .5, 47);
  const sea = new T.Mesh(new T.CircleGeometry(DOME, 72), new T.MeshLambertMaterial({color: '#3fa7b5'})); sea.rotation.x = -Math.PI / 2; sea.position.y = -.45; scene.add(sea);
  // streets every 20 units
  for (const r of [-40, -20, 0, 20, 40]) {
    const half = Math.sqrt(46 * 46 - r * r);
    flat('#cfc8bb', 8.6, half * 2, r, 0, -.045); flat('#cfc8bb', half * 2, 8.6, 0, r, -.042);
  }
  for (const r of [-40, -20, 0, 20, 40]) {
    const half = Math.sqrt(46 * 46 - r * r);
    flat('#6d7075', 5.4, half * 2, r, 0, -.022); flat('#6d7075', half * 2, 5.4, 0, r, -.02);
    for (let q = -half + 2; q < half; q += 3) { if (Math.abs(((q + 60) % 20) - 0) < 3 || Math.abs(((q + 60) % 20) - 20) < 3) continue; flat('#f3e9c6', .16, 1.3, r, q, .0); flat('#f3e9c6', 1.3, .16, q, r, .002); }
  }
  // pier to the edge of the world
  for (let z = -LAND + 1; z > DOOR.z; z -= .7) b.box(rnd() > .5 ? '#a58561' : '#b39470', 4.6, .14, .6, 0, -.05, z);
  for (let z = -LAND; z > DOOR.z; z -= 4) for (const s of [-2.3, 2.3]) b.box('#f4f0e6', .18, 1.1, .18, s, .45, z);

  const pastel = ['#f7c9b8', '#fbe3a6', '#bfe0d2', '#c6d8ee', '#f4d4e2', '#fdf3df', '#d9cdea'], roofs = ['#b85c4a', '#5b7d8c', '#8a6a55', '#6f8a6a'];
  const house = (x, z, face, w, h, d, col, roof, solid = true) => {
    const put = (geo, c, lx, y, lz, sx, sy, sz, t = b, ry = 0) => { const s = Math.sin(face), k = Math.cos(face); t.add(geo, c, x + lx * k + lz * s, y, z - lx * s + lz * k, face + ry, 0, 0, sx, sy, sz); };
    put(BOX, col, 0, h / 2, 0, w, h, d); put(ROOF, roof, 0, h, 0, w + .9, w * .42, d + .9); put(BOX, '#fff', 0, .2, 0, w + .15, .4, d + .15);
    put(BOX, '#7d4a3a', 0, 1.1, d / 2 + .03, 1.3, 2.2, .1); put(BOX, '#fff', 0, 2.3, d / 2 + .05, 1.7, .16, .16); put(BOX, '#ddd3c2', 0, .12, d / 2 + .7, 2, .24, 1.4);
    for (let y = 1.7; y < h - .4; y += 2.4) for (const lx of [-w * .33, w * .33]) for (const f of [1, -1]) { put(BOX, '#fff', lx, y, f * (d / 2 + .02), 1.35, 1.45, .1); put(BOX, '#fff', lx, y, f * (d / 2 + .06), 1.08, 1.18, .08, win); }
    if (h > 4) { put(BOX, '#fff', 0, 4.1, d / 2 + .02, 1.35, 1.45, .1); put(BOX, '#fff', 0, 4.1, d / 2 + .06, 1.08, 1.18, .08, win); }
    const turned = Math.abs(Math.sin(face)) > .5; if (solid) solids.push({x, z, hx: (turned ? d : w) / 2, hz: (turned ? w : d) / 2});
  };
  const tree = (x, z, s = 1) => { b.add(CYL, '#8a6a4c', x, 1.1 * s, z, 0, 0, 0, .18 * s, 2.2 * s, .18 * s); for (const [dx, dy, dz, r] of [[0, 2.9, 0, 1.25], [.7, 2.5, .3, .85], [-.6, 2.6, -.4, .9]]) b.add(BALL, dy > 2.7 ? '#6fa558' : '#5b9150', x + dx * s, dy * s, z + dz * s, 0, 0, 0, r * s, r * s, r * s); };
  const palm = (x, z) => { const h = 4.5 + rnd() * 2; b.add(CYL, '#a98a63', x, h / 2, z, 0, 0, .05, .16, h, .16); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; b.add(CONE, '#5f9d5a', x + Math.sin(a) * 1.1, h - .15, z + Math.cos(a) * 1.1, a, 1.9, 0, .3, 2.6, .07); } };
  const fence = (x0, z0, x1, z1) => { const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / .45); for (let i = 0; i <= n; i++) b.box('#fffdf6', .14, .8, .14, x0 + (x1 - x0) * i / n, .4, z0 + (z1 - z0) * i / n); b.box('#fffdf6', Math.abs(x1 - x0) + .1, .1, Math.abs(z1 - z0) + .1, (x0 + x1) / 2, .55, (z0 + z1) / 2); };
  // blocks
  for (const cx of [-30, -10, 10, 30]) for (const cz of [-30, -10, 10, 30]) {
    if (Math.hypot(cx, cz) > 44 || (cx === 10 && cz === 10)) continue;
    const face = cz > 0 ? Math.PI : 0;                 // front doors face the middle street
    if (cx === -10 && cz === -10) { house(cx, cz, 0, 6.4, 5.2, 5.4, '#fbe3a6', '#b85c4a'); fence(-15, -5.2, -11.5, -5.2); fence(-8.5, -5.2, -5, -5.2); tree(-14, -13.5, .9); continue; }
    if (cx === -10 && cz === 10) { house(cx, cz, face, 9, 4.4, 6, '#bfe0d2', '#5b7d8c'); continue; }
    if (cx === 10 && cz === -10) { house(cx, cz, 0, 9, 4.6, 6, '#c6d8ee', '#8a6a55'); continue; }
    const two = rnd() > .4;
    if (two) for (const s of [-3, 3]) house(cx + s, cz + (rnd() - .5), face, 4.6, rnd() > .5 ? 5.4 : 3.6, 5.4, pastel[rnd() * 7 | 0], roofs[rnd() * 4 | 0]);
    else house(cx, cz, face, 7.4, 6.6, 6.6, pastel[rnd() * 7 | 0], roofs[rnd() * 4 | 0]);
    tree(cx + 4.6, cz + (cz > 0 ? 4.6 : -4.6), .7 + rnd() * .4); if (rnd() > .4) tree(cx - 4.4, cz + (cz > 0 ? 4.4 : -4.4), .7 + rnd() * .3);
  }
  for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283 + .12; if (Math.abs(Math.sin(a)) < .12 && Math.cos(a) < 0) continue; palm(Math.sin(a) * 49, Math.cos(a) * 49); }
  // café terrace and shop signs
  for (const x of [-13, -10, -7]) { b.add(CYL, '#fff', x, .75, 5, 0, 0, 0, .6, .07, .6); b.add(CYL, '#8b8f92', x, .37, 5, 0, 0, 0, .06, .75, .06); b.add(CYL, '#8b8f92', x, 1.6, 5, 0, 0, 0, .04, 1.8, .04); b.add(CONE, x === -10 ? '#fffaf0' : '#e2705f', x, 2.6, 5, 0, 0, 0, 1.4, .55, 1.4); }
  const s1 = sign('The Sugar Bowl', 5, 1, '#fff6e2', '#b0493a'); s1.position.set(-10, 3.7, 6.75); s1.rotation.y = Math.PI; scene.add(s1);
  const s2 = sign('Mosca & Son, Grocers', 5.4, 1, '#27495a', '#fbe3a6'); s2.position.set(10, 3.7, -6.75); scene.add(s2);
  // park: fountain, benches, trees
  flat('#7fb35c', 12, 12, 10, 10, .01); b.add(CYL, '#e8e0d0', 10, .3, 10, 0, 0, 0, 1.9, .6, 1.9); b.add(CYL, '#58b9c6', 10, .58, 10, 0, 0, 0, 1.65, .08, 1.65); b.add(CYL, '#e8e0d0', 10, .9, 10, 0, 0, 0, .25, 1.4, .25); solids.push({x: 10, z: 10, hx: 1.7, hz: 1.7});
  for (const [x, z] of [[5.6, 14.6], [14.6, 14.6], [14.6, 5.6]]) tree(x, z, 1.15); for (const x of [7, 13]) { b.box('#a4734c', 1.8, .1, .55, x, .5, 14.6); b.box('#a4734c', 1.8, .5, .08, x, .85, 14.9); b.box('#555', .1, .5, .5, x - .7, .25, 14.6); b.box('#555', .1, .5, .5, x + .7, .25, 14.6); }
  // street lamps, each with a tiny hidden camera
  for (const x of [-24, -16, -4, 4, 16, 24]) for (const z of [-24, -4, 4, 24]) { b.add(CYL, '#33424a', x, 1.8, z, 0, 0, 0, .07, 3.6, .07); lamps.add(BALL, '#fff', x, 3.75, z, 0, 0, 0, .27, .27, .27); b.box('#111', .16, .12, .26, x, 3.2, z); }
  scene.add(b.mesh());
  W.winMat = new T.MeshLambertMaterial({vertexColors: true, color: '#7f9fb0', emissive: '#ffc766', emissiveIntensity: 0}); const wm = win.mesh(W.winMat); wm.castShadow = false; scene.add(wm);
  W.lampMat = new T.MeshLambertMaterial({color: '#fff4d8', emissive: '#ffd27a', emissiveIntensity: 0}); const lm = lamps.mesh(W.lampMat); lm.castShadow = false; scene.add(lm);
  // the dome: a painted sky with visible panel seams
  W.sky = new T.ShaderMaterial({side: T.BackSide, uniforms: {sun: {value: new T.Vector3(0, 1, 0)}, day: {value: 1}, grey: {value: 0}}, vertexShader: 'varying vec3 p; void main(){ p=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 p; uniform vec3 sun; uniform float day, grey;
    float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5);} float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    void main(){ vec3 d=normalize(p); float y=max(d.y,0.); vec3 c=mix(vec3(.80,.90,.93),vec3(.27,.58,.82),pow(y,.6)); vec3 nt=mix(vec3(.10,.13,.25),vec3(.02,.03,.09),y);
      float low=smoothstep(.35,.0,abs(sun.y)); c=mix(c,mix(vec3(.98,.68,.45),vec3(.45,.42,.65),y*1.6),low*.75); vec2 q=d.xz/(d.y+.35)*2.4; float cl=smoothstep(.52,.75,n(q)*.6+n(q*2.3)*.3+n(q*5.)*.1)*smoothstep(.02,.2,y);
      c=mix(c,vec3(1.,.98,.95),cl*.8); c=mix(c,vec3(.55,.6,.64),grey*.8); nt+=step(.9975,h(floor(d.xz/(d.y+.4)*90.)))*vec3(.9)*y; c=mix(nt,c,day);
      float s=dot(d,normalize(sun)); c+=vec3(1.,.93,.75)*(smoothstep(.9965,.9975,s)+.25*pow(max(s,0.),60.))*step(-.05,sun.y)*(1.-grey*.7); float m=dot(d,normalize(-sun)); c=mix(c,vec3(.93,.94,.86),smoothstep(.9972,.998,m)*(1.-day));
      float a=atan(d.x,d.z)/6.28318*40., e=asin(clamp(d.y,-1.,1.))/1.5708*10.; float g=min(abs(fract(a+.5)-.5)*max(.1,cos(e*.157))*2.,abs(fract(e+.5)-.5)*2.2); c*=1.-.09*(1.-smoothstep(.0,.03,g));
      gl_FragColor=vec4(c,1.); #include <colorspace_fragment>
    }`.replace('gl_FragColor=vec4(c,1.); #include', 'gl_FragColor=vec4(c*c,1.);\n#include')});
  scene.add(new T.Mesh(new T.SphereGeometry(DOME, 64, 32), W.sky));
  // the exit
  const ex = new Batch(); for (let i = 0; i < 6; i++) ex.box('#cfe0e6', 3, .35, .6, 0, .1 + i * .3, DOOR.z + 1.5 - i * .45); ex.box('#10151a', 1.9, 3.2, .1, 0, 3.4, DOOR.z - 1.2); scene.add(ex.mesh());
  W.doorGlow = new T.Mesh(new T.PlaneGeometry(1.6, 2.9), new T.MeshBasicMaterial({color: '#10151a'})); W.doorGlow.position.set(0, 3.35, DOOR.z - 1.1); scene.add(W.doorGlow);
  const es = sign('EXIT', 1.5, .5, '#0c3a22', '#8dffb7'); es.position.set(0, 5.4, DOOR.z - 1.1); scene.add(es);
  W.doorLight = new T.PointLight('#fff3cf', 0, 40, 1.2); W.doorLight.position.set(0, 4, DOOR.z + 2); scene.add(W.doorLight);
  // light
  W.sunLight = new T.DirectionalLight('#fff', 2.4); W.sunLight.castShadow = true; W.sunLight.shadow.mapSize.set(1024, 1024); Object.assign(W.sunLight.shadow.camera, {left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 140}); W.sunLight.shadow.bias = -.0006; W.sunLight.shadow.normalBias = .05;
  W.hemi = new T.HemisphereLight('#cfe8f5', '#b59f78', 1.3); W.homeLight = new T.PointLight('#ffcf82', 0, 18, 1.4); W.homeLight.position.set(-10, 3, -4.5); scene.add(W.sunLight, W.sunLight.target, W.hemi, W.homeLight);
  W.update = (hour, focus, grey, doorLit) => {
    const a = (hour - 6) / 24 * Math.PI * 2, sun = new T.Vector3(Math.cos(a) * .8, Math.sin(a), .45).normalize(), day = T.MathUtils.smoothstep(sun.y, -.15, .15);
    W.sky.uniforms.sun.value.copy(sun); W.sky.uniforms.day.value = day; W.sky.uniforms.grey.value = grey;
    const l = sun.y > -.02 ? sun.clone() : sun.clone().negate(); l.y = Math.max(l.y, .25); W.sunLight.position.copy(focus).addScaledVector(l, 60); W.sunLight.target.position.copy(focus);
    const warm = T.MathUtils.smoothstep(Math.abs(sun.y), 0, .45); W.sunLight.color.set('#9fb6ff').lerp(new T.Color('#ffb273').lerp(new T.Color('#fff4e0'), warm), day); W.sunLight.intensity = (.55 + day * 2.1) * (1 - grey * .5); W.hemi.intensity = .4 + day * 1.1;
    W.winMat.emissiveIntensity = (1 - day) * .95; W.lampMat.emissiveIntensity = (1 - day) * 1.3; W.homeLight.intensity = (1 - day) * 30; sea.material.color.set('#1b4a63').lerp(new T.Color('#3fa7b5'), day);
    W.doorGlow.material.color.set(doorLit ? '#fff6d8' : '#10151a'); W.doorLight.intensity = doorLit ? 60 : 0; W.day = day;
  };
  return W;
}
