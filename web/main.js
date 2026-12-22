import * as T from './lib/three.module.min.js';
import {buildWorld, solids, places, LAND, DOOR, Batch} from './world.js';
import {makeFly} from './flies.js';
const $ = id => document.getElementById(id), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), pick = a => a[Math.random() * a.length | 0], dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const renderer = new T.WebGLRenderer({canvas: $('view'), antialias: true, powerPreference: 'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio, 1)); renderer.shadowMap.enabled = true;
const scene = new T.Scene(), cam = new T.PerspectiveCamera(50, 1, .1, 300); const world = buildWorld(scene);
const resize = () => { renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }; addEventListener('resize', resize); resize();

// ---------- log ----------
function log(text, fromBrain) { const li = document.createElement('li'); li.textContent = text; if (fromBrain) li.className = 'brain'; $('log').append(li); while ($('log').children.length > 5) $('log').firstChild.remove(); setTimeout(() => li.remove(), 14000); }

// ---------- cast ----------
const truman = {name: 'Truman', x: -10, z: -2, h: Math.PI / 2, y: 0, speed: 0, turn: 0, look: 0, lookUp: 0, glance: 0, glanceAt: 6, air: 0, cool: 0, hunger: .5, fly: makeFly({shirt: '#4d83a8', extra: 'tie'})};
const actor = (name, role, look, base, lines) => ({name, role, base, lines, ...places[base], y: 0, h: 0, speed: 0, turn: 0, path: [], state: 'idle', wait: 3 + Math.random() * 8, last: -99, seen: 0, fly: makeFly(look)});
const cast = [
  actor('Buzz', 'best friend', {body: '#b57a45', hat: 'cap', shirt: '#e6ddc8'}, 'park', {hi: ['Truman! There he is.', 'I brought us a crumb to split.', 'I would never lie to you, pal.'], odd: ['A falling light? Planes drop things. Totally normal.', 'You look tired. Forget about it.'], night: ['Look at that sunset. They really outdid themselves. I mean, nature did.'], hungry: ['You look hungry. Try the Sugar Bowl!'], away: ['Whoa, why go to the pier? The pier is boring.']}),
  actor('Ruby', 'sweetheart', {body: '#c98d62', extra: 'bow', shirt: '#f2b8c6'}, 'cafe', {hi: ['I was hoping you would walk by.', 'Your wings look nice today.', 'Meet me by the fountain?'], odd: ['Did you hear that too? No. Nothing. Never mind.'], night: ['The stars are so evenly spaced tonight.'], hungry: ['Share a sugar cube with me?'], away: ['Truman… if you ever find a door, open it.']}),
  actor('Mr. Mosca', 'shopkeeper', {body: '#8f6a48', extra: 'apron', hat: 'boater'}, 'shop', {hi: ['Try new GlucoCubes! Twice the sugar!', 'Good morning! And good afternoon, and good night!', 'Fresh crumbs, straight from the… farm.'], odd: ['Probably just the weather. Buy an umbrella?'], night: ['We are always open. Always.'], hungry: ['A hungry customer! GlucoCubes, now in blue!'], away: ['The sea? Terrible reviews. Stay in town!']}),
  actor('Nettie', 'neighbour', {body: '#a9774f', hat: 'sun', shirt: '#cfe3b8'}, 'home', {hi: ['Lovely weather we have scheduled!', 'Same time as yesterday, dear!', 'Say hello to the lamp post for me.'], odd: ['Oh, my kitchen light falls down all the time.'], night: ['Off to bed now, dear. It is in the script.'], hungry: ['You are thin as a leg, dear. Eat!'], away: ['Come back from there, dear. Dragons.']}),
];
for (const f of [truman, ...cast]) scene.add(f.fly);
const vb = new Batch(); vb.box('#f3efe3', 2, 1.5, 2.6, 0, 1.25, -.5).box('#e2705f', 2.04, .5, 4.04, 0, .75, 0).box('#e2705f', 2, .6, 1.4, 0, 1.2, 1.2).box('#a9cbd6', 1.7, .55, .1, 0, 1.6, .84); for (const x of [-1, 1]) for (const z of [-1.2, 1.3]) vb.add(new T.CylinderGeometry(1, 1, 1, 14), '#222', x, .42, z, 0, 0, Math.PI / 2, .42, .25, .42);
const van = {x: 20, z: 0, y: 0, leg: 0, speed: 0, mesh: vb.mesh()}; scene.add(van.mesh); const ring = [[20, 20, 0], [-20, 20, -Math.PI / 2], [-20, -20, Math.PI], [20, -20, Math.PI / 2]];
const sugars = [], sugarMat = new T.MeshLambertMaterial({color: '#fff', emissive: '#6d88a0', emissiveIntensity: .35}); let lamp = null, sid = 0;
function dropSugar(x, z) { const p = {x, z}; slide(p, .6); if (Math.hypot(p.x, p.z) > LAND - 2) return; const m = new T.Mesh(new T.BoxGeometry(.7, .7, .7), sugarMat); m.castShadow = true; scene.add(m); sugars.push({id: 's' + sid++, x: p.x, z: p.z, y: 9, left: 1, mesh: m}); if (sugars.length > 12) scene.remove(sugars.shift().mesh); }
dropSugar(-7, 2); dropSugar(-13, 2.5);

// ---------- movement and walls ----------
function slide(o, r) {                         // pushes o out of walls; returns the wall normal if it touched one
  let hit = null;
  for (const s of solids) { const dx = o.x - s.x, dz = o.z - s.z, px = s.hx + r - Math.abs(dx), pz = s.hz + r - Math.abs(dz); if (px > 0 && pz > 0) { if (px < pz) { o.x += px * Math.sign(dx || 1); hit = {x: Math.sign(dx || 1), z: 0}; } else { o.z += pz * Math.sign(dz || 1); hit = {x: 0, z: Math.sign(dz || 1)}; } } }
  if (o.z < -LAND + 5 && Math.abs(o.x) < 2.6) { const c = clamp(o.x, -1.9, 1.9); if (c !== o.x) { hit = {x: -Math.sign(o.x), z: 0}; o.x = c; } if (o.z < DOOR.z + 1) { o.z = DOOR.z + 1; hit = {x: 0, z: 1}; } }
  else { const d = Math.hypot(o.x, o.z); if (d > LAND - 1) { hit = {x: -o.x / d, z: -o.z / d}; o.x *= (LAND - 1) / d; o.z *= (LAND - 1) / d; } }
  return hit;
}
const LINES = [-20, 0, 20], near = v => LINES.reduce((a, b) => Math.abs(b - v) < Math.abs(a - v) ? b : a);
function route(a, b) {                         // walk along the streets
  const onto = p => { const x = near(p.x), z = near(p.z); return Math.abs(p.x - x) < Math.abs(p.z - z) ? {x, z: p.z, v: 1} : {x: p.x, z, v: 0}; };
  const A = onto(a), Z = onto(b), out = [A];
  if (A.v && Z.v) { if (A.x !== Z.x) { const k = near((A.z + Z.z) / 2); out.push({x: A.x, z: k}, {x: Z.x, z: k}); } } else if (!A.v && !Z.v) { if (A.z !== Z.z) { const k = near((A.x + Z.x) / 2); out.push({x: k, z: A.z}, {x: k, z: Z.z}); } } else out.push(A.v ? {x: A.x, z: Z.z} : {x: Z.x, z: A.z});
  out.push(Z, {x: b.x, z: b.z}); return out;
}
let now = 0, hour = 8, day = 1, rain = 0, glitch = 0, odd = 0, doorLit = false, ended = false, nextScene = 6;
const bubbles = [];
function say(a, text) { const el = document.createElement('div'); el.className = 'bub'; const n = document.createElement('small'); n.textContent = a.name; el.append(n, text); $('bubbles').append(el); for (const b of bubbles) if (b.a === a) b.until = 0; bubbles.push({a, el, until: now + 5}); a.talk = now + 2.5; }
function cue(a) { a.state = 'cue'; a.path = []; a.repath = 0; a.until = now + 45; a.last = now; log(`Control room: “${a.name}, you're on. Go find him.”`); }
function stepActor(a, dt) {
  const d = dist(a, truman); let goal = null, sp = 2.1;
  if (glitch > 0) { const k = (glitch % 2.4) / 2.4; a.speed = k > .5 ? 2 : -2; a.x += Math.sin(a.h) * a.speed * dt; a.z += Math.cos(a.h) * a.speed * dt; slide(a, .5); return; }
  if (a.state === 'cue') {
    if (now > a.until) { a.state = 'idle'; a.wait = 1; }
    else if (d < 2.6) { a.state = 'chat'; a.until = now + 11; a.next = 0; }
    else if (d < 13) { goal = truman; sp = 2.7; } else { sp = 3.4; if (now > a.repath) { a.path = route(a, truman); a.repath = now + 4; } }
  } else if (a.state === 'chat') {
    if (now > a.until || d > 9) { a.state = 'idle'; a.wait = 0; } else {
      if (now > a.next) { a.next = now + 5.5; const L = a.lines, far = Math.hypot(truman.x, truman.z) > 44; say(a, pick(odd > now ? L.odd : far ? L.away : world.day < .4 ? L.night : truman.hunger > .75 ? L.hungry : L.hi)); }
      if (d > 2.4) goal = truman; else { a.turn = wrap(Math.atan2(truman.x - a.x, truman.z - a.z) - a.h) * 4; a.h += a.turn * dt; a.speed = 0; }
    }
  } else if (!a.path.length) { a.speed = 0; a.turn = 0; if ((a.wait -= dt) < 0) { const p = world.day < .3 ? places[a.base] : pick([places[a.base], pick(Object.values(places))]); a.path = route(a, {x: p.x + Math.random() * 5 - 2.5, z: p.z + (Math.random() - .5)}); a.wait = 6 + Math.random() * 14; } }
  if (!goal && a.path.length && a.state !== 'chat') { goal = a.path[0]; if (dist(a, goal) < .8) { a.path.shift(); goal = a.path[0]; } }
  if (goal) {
    a.turn = clamp(wrap(Math.atan2(goal.x - a.x, goal.z - a.z) - a.h) * 5, -5, 5); a.h += a.turn * dt; a.speed = sp; const ox = a.x, oz = a.z;
    a.x += Math.sin(a.h) * sp * dt; a.z += Math.cos(a.h) * sp * dt; slide(a, .5); for (const o of cast) if (o !== a && dist(o, a) < 1.2) { const q = Math.atan2(a.x - o.x, a.z - o.z); a.x += Math.sin(q) * dt * 2; a.z += Math.cos(q) * dt * 2; }
    a.stuck = Math.hypot(a.x - ox, a.z - oz) < sp * dt * .4 ? (a.stuck || 0) + dt : 0; if (a.stuck > 1.5) { a.path = route(a, places[a.base]); a.stuck = 0; }
  }
}

// ---------- planted thoughts: the director's idea becomes a secret nudge to his real neurons ----------
let idea = null;                               // {kind, text, target(), path, until}
const WORDS = {                                // first match wins
  escape: ['escape', 'leave', 'exit', 'door', 'freedom', 'free', 'outside', 'get out', 'run away', 'fake', 'real world', 'dome', 'pier', 'the sky', 'the sea', 'truth', 'actors'],
  panic: ['fly', 'jump', 'danger', 'scared', 'afraid', 'panic', 'help', 'take off', 'watch out'],
  eat: ['hungry', 'starving', 'eat', 'food', 'sugar', 'sweet', 'snack', 'lunch', 'dinner', 'breakfast'],
  job: ['work', 'job', 'money', 'boss', 'deliver', 'delivery', 'box', 'boxes'], sleep: ['sleep', 'sleepy', 'tired', 'nap', 'bed'], home: ['home', 'house'],
  Buzz: ['buzz', 'best friend', 'friend', 'friends', 'blue cap'], Ruby: ['ruby', 'love', 'sweetheart', 'girlfriend', 'kiss', 'pink bow'], 'Mr. Mosca': ['mosca', 'shop', 'shopping', 'buy', 'straw hat'], Nettie: ['nettie', 'neighbour', 'neighbor', 'white hat'],
  cafe: ['cafe', 'café', 'coffee'], park: ['park', 'fountain'], spin: ['dance', 'spin', 'party', 'circle', 'circles'], left: ['left'], right: ['right'], stop: ['stop', 'wait', 'stay', 'still', 'freeze', 'listen', 'relax'], walk: ['walk', 'go', 'explore', 'move', 'run']
};
function edits(a, b) { let p = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = q; } return p[b.length]; }
function understand(text) {
  const t = ' ' + text.toLowerCase().replace(/[’']/g, '').replace(/[^\p{L}\s]/gu, ' ').replace(/\s+/g, ' ').trim() + ' ';
  if (/ (dont|do not|never|shouldnt|should not|cant|cannot) /.test(t)) return 'stop';
  for (const [k, ws] of Object.entries(WORDS)) if (ws.some(w => t.includes(` ${w} `))) return k;
  for (const [k, ws] of Object.entries(WORDS)) if (ws.some(w => w.length > 5 && !w.includes(' ') && t.trim().split(' ').some(x => x.length > 4 && edits(x, w) <= 2))) return k;   // forgive typos
  return null;
}
const DOES = {job: 'going to work', escape: 'heading for the edge of the world', panic: 'taking off', eat: 'looking for sugar', sleep: 'having a nap', home: 'going home', cafe: 'going to the café', park: 'going to the park', spin: 'dancing', left: 'turning left', right: 'turning right', stop: 'standing still', walk: 'going for a walk'};
function plant(text) {
  text = text.trim().slice(0, 90); if (!text || ended) return null;
  const kind = understand(text), friend = cast.find(a => a.name === kind);
  mind = {key: 'planted', rank: 8.5, until: now + 4.5}; thought.firstChild.textContent = text; thought.lastChild.textContent = kind ? 'he thinks this was his idea' : 'just a passing thought'; show.thoughts.push('planted: ' + text);
  if (!kind) { idea = null; log('He thought it, but it gave his body nothing to do. Try escape, sugar, Ruby, home, sleep or fly.'); return null; }
  if (kind === 'job') { job.on = true; job.extra = now + 60; idea = null; jobB.textContent = 'Give him the day off'; log('Thought planted. He feels like working.'); return kind; }
  const secs = {escape: 180, panic: .7, sleep: 20, spin: 6, left: 1.2, right: 1.2, stop: 8, walk: 20}[kind] || 90;
  idea = {kind, text, until: now + secs, path: null, repath: 0, again: now + 12};
  if (kind === 'escape') { doorLit = true; const near3 = cast.filter(a => a.state === 'idle').sort((a, b) => dist(a, truman) - dist(b, truman))[0]; if (near3) { cue(near3); log(`Control room: “He's thinking about leaving! ${near3.name}, stop him!”`); } }
  if (kind === 'eat') { truman.hunger = Math.max(truman.hunger, .9); truman.full = false; if (!sugars.length) acts.sugar(); }
  if (kind === 'stop' && !friend) truman.speed = 0;
  log(`Thought planted. He is ${friend ? 'going to find ' + friend.name : DOES[kind]}.`); return kind;
}
function goalOf(k) {
  if (k === 'escape') return DOOR; if (k === 'home' || k === 'cafe' || k === 'park') return k === 'park' ? {x: 10, z: 6} : places[k];
  if (k === 'eat') return sugars.reduce((a, b) => !a || dist(b, truman) < dist(a, truman) ? b : a, null); return cast.find(a => a.name === k) || null;
}
function nudge(S, dt) {                        // steers by lighting up the same neurons a real moving target would
  const k = idea.kind, t = truman, goal = goalOf(k);
  if (now > idea.until) { idea = null; return; }
  if (k === 'sleep' || k === 'stop') { S.walk = S.seeL = S.seeR = 0; return; }
  if (k === 'panic') { S.loomL = S.loomR = 90; return; }
  S.walk = 80; S.seeL *= .2; S.seeR *= .2;
  if (k === 'spin' || k === 'left') { S.seeL = 45; return; } if (k === 'right') { S.seeR = 60; return; } if (!goal) return;
  const d = dist(goal, t); if (d < (k === 'escape' ? 0 : k === 'eat' ? 1.4 : 3.4)) { if (k !== 'eat') log('He got there, and has no idea why he came.'); idea = null; return; }
  steer(S, idea, goal, k);
}
function steer(S, idea, goal, k) {
  const t = truman, d = dist(goal, t);
  if (!idea.path || now > idea.repath) {
    idea.repath = now + 10;
    if (k === 'escape') { idea.path = t.z < -40 && Math.abs(t.x) < 4 ? [] : route(t, {x: 0, z: -44}); idea.path.push({x: 0, z: -57}, {x: 0, z: DOOR.z + 1}); }
    else idea.path = d < 10 ? [goal] : route(t, goal);
  }
  while (idea.path.length > 1 && dist(idea.path[0], t) < 2.2) idea.path.shift();
  const p = d < 10 && k !== 'escape' ? goal : idea.path[0], b = wrap(Math.atan2(p.x - t.x, p.z - t.z) - t.h);
  if (Math.abs(b) > .1) { const q = b > 0 ? 'seeL' : 'seeR'; S[q] = clamp(14 + Math.abs(b) * 34, 0, 60); seen[q] = 'goal'; }
  if (Math.abs(b) > 1.3) S.walk = 45;          // slow down for sharp corners
}

// ---------- his job: sugar deliveries from Mosca's shop to the café ----------
const job = {on: true, carrying: false, money: 0, boxes: 0, path: null, repath: 0, extra: 0, was: false};
const working = () => job.on && ((hour >= 9 && hour < 17) || job.extra > now) && !(truman.hunger > .9 && sugars.length);
function work(S) {
  const w = working(); if (w !== job.was) { job.was = w; job.path = null; if (w) log('Work time. Truman delivers sugar for Mosca & Son.'); else if (hour >= 17) log(`Shift over. He has earned $${job.money} so far.`); }
  if (!w || idea || S.sugar || truman.air > 0) return;
  const goal = job.carrying ? places.cafe : places.shop, d = dist(goal, truman);
  if (d < 2.6) {
    job.path = null; job.carrying = !job.carrying; const boss = cast[2], near = dist(boss, truman) < 9;
    if (job.carrying) { log('He picked up a box of sugar.'); if (near) say(boss, pick(['Careful with that. It is real sugar. Realish.', 'To the café, my boy!', 'Employee of the month! Every month!'])); }
    else { job.boxes++; job.money += 5; log(`Box ${job.boxes} delivered. He earned $5.`); if (dist(cast[1], truman) < 9) say(cast[1], pick(['Thank you, Truman! Right on cue.', 'More sugar? You are a star. I mean, a dear.'])); }
    return;
  }
  S.walk = 78; S.seeL *= .25; S.seeR *= .25; steer(S, job, goal, 'job');
}

// ---------- senses: what the world does to his neurons ----------
// He turns his head to what his seeing neurons react to, and now and then stops for a look round.
function lookAround(S, side, dt) {
  const t = truman, k = S.seeL > S.seeR ? 'seeL' : 'seeR', o = cast.find(a => a.name === seen[k]) || sugars.find(s => s.id === seen[k]); t.lookUp = 0;
  if (lamp && lamp.y > 1 && Math.hypot(lamp.x - t.x, lamp.z - t.z) < 14) { t.look = clamp(side(lamp), -1.2, 1.2); t.lookUp = .8; return; }
  const talker = cast.find(a => a.talk > now && dist(a, t) < 7);
  if (talker) t.look = clamp(side(talker), -1.2, 1.2); else if (o && S[k] > 6 && seen[k] !== 'goal') t.look = clamp(side(o), -1.2, 1.2);
  else if (t.glance > 0) { t.glance -= dt; t.look = Math.sin(t.glance * 2.1) * 1.15; t.lookUp = Math.max(0, Math.sin(t.glance * 1.3)) * .35; if (!idea) { S.walk = 0; S.seeL = S.seeR = 0; } }
  else { t.look = clamp(t.turn * .35, -.6, .6); if (now > t.glanceAt && t.air <= 0) { t.glance = 3; t.glanceAt = now + 14 + Math.random() * 14; } }
}
const habit = {}, seen = {}; let bump = {L: 0, R: 0}; const senses = {};
function sense(dt) {
  const S = {walk: 0, seeL: 0, seeR: 0, loomL: 0, loomR: 0, sugar: 0, windL: 0, windR: 0, hearL: 0, hearR: 0, touchL: 0, touchR: 0};
  const asleep = truman.asleep = (((hour > 22.3 || hour < 6) && !idea) || idea?.kind === 'sleep') && !ended;
  const side = o => wrap(Math.atan2(o.x - truman.x, o.z - truman.z) - truman.h);          // + is his left
  const look = (o, id, range, gain) => { const d = dist(o, truman), b = side(o); habit[id] = clamp((habit[id] || 0) + (d < 5 ? dt / 16 : -dt / 45), 0, 1); if (d > range || Math.abs(b) > 2.6 || Math.abs(b) < .12) return; const r = gain * 42 * (1 - .75 * d / range) * (1 - habit[id]) * Math.min(1, Math.abs(b) * 1.6); const k = b > 0 ? 'seeL' : 'seeR'; if (r > S[k]) { S[k] = r; seen[k] = id; } };
  if (!asleep) {
    S.walk = 60; for (const a of cast) if (Math.abs(a.speed) > .1 || a.state === 'chat') look(a, a.name, 17, 1);
    for (const s of sugars) if (s.y < 1) { if (!truman.full) look(s, s.id, 14, .35 + truman.hunger); if (dist(s, truman) < 1.5 && !truman.full && (!idea || idea.kind === 'eat')) { S.sugar = 100 * Math.min(1, .3 + truman.hunger * 1.5); S.walk = 0; S.seeL = S.seeR = 0; break; } }
    if (doorLit) look(DOOR, 'door', 200, 1.1); if (hour > 20) look(places.home, 'home', 60, .8);
  }
  if (idea && !S.sugar) nudge(S, dt); if (!asleep) { work(S); lookAround(S, side, dt); } else truman.look = truman.lookUp = 0;
  for (const o of [van, lamp]) if (o) { const d = Math.hypot(o.x - truman.x, o.z - truman.z, (o.y || 0)), v = o.pd ? (o.pd - d) / dt : 0; o.pd = d; o.ex = (o.ex || 0) * .7 + .3 * v / Math.max(d, 1); if (o.ex > .75 && d < 24) { const q = side(o) > 0 ? 'loomL' : 'loomR'; S[q] = Math.max(S[q], clamp(55 * o.ex, 0, 95)); } }
  for (const a of cast) if (a.talk > now && dist(a, truman) < 7) S[side(a) > 0 ? 'hearL' : 'hearR'] = 60;
  if (rain > 0) { S.windL = 45; S.windR = 45; }
  for (const k of ['L', 'R']) { S['touch' + k] = bump[k] > now ? 70 : 0; }
  Object.assign(senses, S);
}

// ---------- the brain link ----------
let M = null, online = false, load = 0, trim = 0, ws, lastSend = 0; const brain = $('brain'), bg = brain.getContext('2d'); let N = null;
function connect() {
  ws = new WebSocket(`ws://${location.host}/brain`); ws.onopen = () => { online = true; log('Brain connected. 138,639 neurons online.', true); };
  ws.onmessage = e => { const d = JSON.parse(e.data); M = d.m; load = d.load; flash(d.f); show.ticks++; show.maxActive = Math.max(show.maxActive, d.n); $('fire').textContent = `${d.n.toLocaleString()} neurons fired in the last 50 ms`; meters(); };
  ws.onclose = e => { online = false; M = null; $('fire').textContent = e.code === 4000 ? 'His brain is being used in another tab.' : 'Brain offline. Start start-show.bat again.'; if (e.code !== 4000) setTimeout(connect, 2000); };
}
const COL = ['#000', '#5aa9d6', '#f0c65a', '#d98cb3', '#ff7d5e'];
fetch('neurons.bin').then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }).then(b => {
  const n = new DataView(b).getUint32(0, true), asp = new DataView(b).getFloat32(4, true); N = {n, xy: new Uint16Array(b, 8, n * 2), c: new Uint8Array(b, 8 + n * 4, n)};
  brain.width = 532; brain.height = 280; const w = Math.min(520, 270 * asp), h = w / asp; N.px = new Float32Array(n * 2); for (let i = 0; i < n; i++) { N.px[i * 2] = N.xy[i * 2] ? 266 - w / 2 + N.xy[i * 2] / 65535 * w : -9; N.px[i * 2 + 1] = 140 - h / 2 + N.xy[i * 2 + 1] / 65535 * h; }
  const base = N.base = document.createElement('canvas'); base.width = 532; base.height = 280; const g = base.getContext('2d'); g.fillStyle = '#132026'; g.fillRect(0, 0, 532, 280); g.globalAlpha = .16; for (let c = 1; c < 5; c++) { g.fillStyle = COL[c]; for (let i = 0; i < n; i += 2) if (N.c[i] === c) g.fillRect(N.px[i * 2], N.px[i * 2 + 1], 1, 1); } bg.drawImage(base, 0, 0);
}).catch(() => { $('note').textContent = 'Could not load the brain picture.'; });
function flash(f) { if (!N?.base) return; bg.globalAlpha = .3; bg.drawImage(N.base, 0, 0); bg.globalAlpha = 1; for (const i of f) { bg.fillStyle = COL[N.c[i]]; bg.fillRect(N.px[i * 2] - 1, N.px[i * 2 + 1] - 1, 3, 3); } }
const MT = [['steerL', 'Turn left', 40], ['steerR', 'Turn right', 40], ['walk', 'Walk', 60], ['escape', 'Escape', 100], ['eat', 'Eat', 100]].map(([k, t, max]) => { const el = document.createElement('div'); el.className = 'm' + (k === 'escape' ? ' hot' : ''); el.innerHTML = `<span>${t}</span><i><b></b></i>`; $('meters').append(el); return {k, max, bar: el.querySelector('b')}; });
function meters() { for (const m of MT) m.bar.style.transform = `scaleX(${clamp((M?.[m.k] || 0) / m.max, 0, 1)})`; $('note').textContent = load > 1.1 ? 'This PC is a bit slow right now, so he thinks in slow motion.' : 'Real wiring from a real fruit fly. Bars show the neurons that move him.'; }

// ---------- his body: turns motor neurons into movement ----------
function stepTruman(dt) {
  const t = truman, m = online && M ? M : {steerL: 0, steerR: 0, walk: 0, escape: 0, eat: 0}; t.cool -= dt;
  const diff = m.steerL - m.steerR; if (m.walk > 5) trim += (clamp(diff, -15, 15) - trim) * dt / 60;      // slow trim, like straightening a bike
  t.turn = clamp((diff - trim) * .07, -2.6, 2.6); t.eating = m.eat > 15 && sugars.some(s => dist(s, t) < 1.6);
  if (m.escape > 45 && t.air <= 0 && t.cool < 0) { t.air = 2.2; t.cool = 6; odd = now + 25; show.escapes++; if (t.asleep) log('Something woke him.'); log('Giant fibre neurons fired. He took off!', true); hold = now + 6; }
  if (t.air > 0) { t.air -= dt; t.y = Math.sin(clamp(1 - t.air / 2.2, 0, 1) * Math.PI) * 4.2; t.speed = 6.5; } else { t.y = 0; t.speed = clamp((m.walk - 4) * .055, 0, 3) * (t.eating ? 0 : 1); }
  t.h = wrap(t.h + t.turn * dt); t.x += Math.sin(t.h) * t.speed * dt; t.z += Math.cos(t.h) * t.speed * dt;
  const hit = slide(t, .75);
  if (hit && t.speed > .1) { const l = wrap(Math.atan2(-hit.x, -hit.z) - t.h), s = l > 0 ? -1 : 1; if (Math.abs(l) < 1.6) { t.h += s * 1.9 * dt; bump[l > 0 ? 'L' : 'R'] = now + .2; } }   // body reflex: turn along the wall
  for (const a of cast) { const d = dist(a, t); if (d < 1.3 && d > .01 && t.y < 1) { const k = (1.3 - d) / d * .5; t.x += (t.x - a.x) * k; t.z += (t.z - a.z) * k; a.x -= (t.x - a.x) * k; a.z -= (t.z - a.z) * k; } }
  t.hunger = clamp(t.hunger + dt / 150, 0, 1); if (t.hunger < .08) t.full = true; if (t.hunger > .4) t.full = false;
  if (t.eating) { const s = sugars.find(s => dist(s, t) < 1.6); s.left -= dt / 6; t.hunger = clamp(t.hunger - dt / 7, 0, 1); if (!t.ate) { log('He tasted sugar. Feeding neuron MN9 fired.', true); show.meals++; } if (s.left <= 0) { scene.remove(s.mesh); sugars.splice(sugars.indexOf(s), 1); } } t.ate = t.eating || (t.ate && sugars.some(s => dist(s, t) < 2.5));
  if (t.z < DOOR.z + 2.2 && !ended) { ended = true; doorLit = false; idea = null; $('end').hidden = false; $('letgo').focus(); }
}
function stepVan(dt) { const [x, z, h] = ring[van.leg], tx = x - van.x, tz = z - van.z, d = Math.hypot(tx, tz), fx = tx / (d || 1), fz = tz / (d || 1); let go = 6.5; for (const o of [truman, ...cast]) { const a = (o.x - van.x) * fx + (o.z - van.z) * fz, s = Math.abs((o.x - van.x) * fz - (o.z - van.z) * fx); if (a > 0 && a < 5.5 && s < 2 && (o.y || 0) < 2) go = 0; } van.speed += clamp(go - van.speed, -22 * dt, 3 * dt); if (d < .3) { van.leg = (van.leg + 1) % 4; } else { const k = Math.min(d, van.speed * dt); van.x += fx * k; van.z += fz * k; van.mesh.rotation.y += wrap(Math.atan2(fx, fz) - van.mesh.rotation.y) * Math.min(1, dt * 5); } van.mesh.position.set(van.x, 0, van.z); }

// ---------- thoughts: a plain-words translation of the neurons that are firing ----------
const thought = document.createElement('div'); thought.id = 'thought'; thought.append(document.createElement('span'), document.createElement('small')); document.body.append(thought);
let thoughtsOn = true, mind = {key: '', until: 0, rank: 0};
const LOOKS = {Buzz: 'blue cap', Ruby: 'pink bow', 'Mr. Mosca': 'straw hat', Nettie: 'white hat'};
function think() {
  const S = senses, m = M; let r;                                   // [priority, key, neurons, lines]
  if (!online || !m) r = [0, 'off', '', []];
  else if (m.escape > 45) r = [9, 'escape', 'giant fibre neurons', ['BIG THING! UP! UP!', 'FALLING! FLY!', 'NO NO NO. GO!']];
  else if (truman.air > 0) r = [8, 'air', 'giant fibre just fired', ['Higher. Away from it.', 'Is it gone?']];
  else if (m.eat > 15) r = [7, 'eat', 'sugar taste and MN9 neurons', ['Sweet. Sweet. Sweet.', 'Oh. This is the good stuff.', 'More. More of this.']];
  else if (truman.asleep) r = [6, 'sleep', 'almost nothing firing', ['z z z']];
  else if (S.touchL || S.touchR) r = [5, 'touch', 'head bristle neurons', ['Bump. Go around.', 'Hard thing on my face.', 'Why does it stop here?']];
  else if (S.windL > 0) r = [4, 'rain', 'wind-sensing neurons', ['Wet. Why only here?', 'It follows me.']];
  else {
    const left = m.steerL - m.steerR - trim > 6, right = m.steerR - m.steerL + trim > 6, k = S.seeL > S.seeR ? 'left' : 'right', o = seen[k === 'left' ? 'seeL' : 'seeR'], sees = Math.max(S.seeL, S.seeR) > 6 && o !== 'goal' && (k === 'left' ? left : right);
    if (sees) { const what = LOOKS[o] ? `The ${LOOKS[o]}.` : o === 'door' ? 'A light. Far away.' : o === 'home' ? 'The warm window.' : 'Something small and white.'; r = [3, 'see' + o, `motion-spotting and ${k}-turn neurons`, [`${what} Turn ${k}.`, `${what} Closer.`]]; }
    else if (truman.glance > 0) r = [2.8, 'look', 'head turning, legs resting', ['What was that?', 'Has that lamp always had an eye?', 'Same street. Same people.']];
    else if (working() && !idea) r = [2.7, 'job', 'walking and turning neurons', job.carrying ? ['Box. Heavy. To the café.', 'Carry the sugar. Do not eat the sugar.'] : ['Back to the shop.', 'Another box. Always another box.']];
    else if (S.hearL || S.hearR) r = [2.5, 'hear', 'hearing neurons', ['Buzzing. It wants something.', 'That sound again.']];
    else if (m.walk > 12) r = [1, 'walk', 'walking neurons', ['Walk. Keep walking.', 'What is over there?', 'Legs go. I go.']];
    else r = [0, 'quiet', 'very little firing', ['…']];
  }
  if (idea && now > idea.again && r[0] < 5 && idea.kind !== 'stop') { idea.again = now + 12; mind = {key: 'planted', rank: 8.5, until: now + 3.5}; thought.firstChild.textContent = idea.text; thought.lastChild.textContent = 'he thinks this was his idea'; return; }
  const [rank, key, why, lines] = r;
  if (key === mind.key ? now > mind.until + 3 : (rank > mind.rank || now > mind.until)) {
    mind = {key, rank, until: now + 2.8}; const old = thought.firstChild.textContent, fresh = lines.filter(l => l !== old); thought.firstChild.textContent = pick(fresh.length ? fresh : lines) || ''; thought.lastChild.textContent = why; show.thoughts.push(key + ': ' + thought.firstChild.textContent); if (show.thoughts.length > 200) show.thoughts.shift();
  }
}
function placeThought(eyes) {
  let ok = thoughtsOn && !!thought.firstChild.textContent && !ended, x = innerWidth / 2, y = innerHeight * .4;
  if (!eyes) { v3.set(truman.x, truman.y + 2.35, truman.z).project(cam); ok &&= v3.z < 1 && Math.abs(v3.x) < 1 && Math.abs(v3.y) < 1.2; x = (v3.x + 1) / 2 * innerWidth; y = (1 - v3.y) / 2 * innerHeight; }
  thought.style.visibility = ok ? 'visible' : 'hidden'; const w = thought.offsetWidth, h = thought.offsetHeight;
  thought.style.transform = `translate(${clamp(x - w * .8, 8, Math.max(8, (y - h < $('brainbox').offsetTop + $('brainbox').offsetHeight ? $('brainbox').offsetLeft : innerWidth) - w - 8))}px,${Math.max(y - h - 26, 76)}px)`;
}

// ---------- props ----------
const lampMesh = new Batch().add(new T.CylinderGeometry(.35, .6, 1, 14), '#23282c', 0, .5, 0).add(new T.CylinderGeometry(.55, .55, .1, 14), '#fff3c4', 0, 0, 0).box('#444', 1.5, .1, .1, 0, .8, 0).mesh(); lampMesh.visible = false; scene.add(lampMesh);
const RN = 260, rainGeo = new T.BufferGeometry(), rp = new Float32Array(RN * 6), rs = Array.from({length: RN}, () => [Math.random() * 6.283, Math.sqrt(Math.random()) * 2.4, Math.random()]); rainGeo.setAttribute('position', new T.BufferAttribute(rp, 3)); const rainM = new T.LineSegments(rainGeo, new T.LineBasicMaterial({color: '#d8ecf5', transparent: true, opacity: .7})); rainM.frustumCulled = false; rainM.visible = false; scene.add(rainM);
function props(dt) {
  if (lamp) { if (lamp.y > 0) { lamp.v += 26 * dt; lamp.y = Math.max(0, lamp.y - lamp.v * dt); if (!lamp.y) { log('A stage light fell out of the sky.'); odd = now + 25; } } else if ((lamp.life -= dt) < 0) { lamp = null; lampMesh.visible = false; } if (lamp) { lampMesh.position.set(lamp.x, lamp.y, lamp.z); lampMesh.rotation.z = lamp.y ? 0 : 1.3; } }
  rainM.visible = rain > 0; if (rain > 0) { rain -= dt; rs.forEach(([a, r, o], i) => { const y = 10 - ((now * 1.7 + o) % 1) * 10, x = truman.x + Math.sin(a) * r, z = truman.z + Math.cos(a) * r; rp.set([x, y, z, x, y + .45, z], i * 6); }); rainGeo.attributes.position.needsUpdate = true; }
  for (const s of sugars) { if (s.y > .35) s.y = Math.max(.35, s.y - 9 * dt); s.mesh.position.set(s.x, s.y, s.z); s.mesh.scale.setScalar(.35 + .65 * Math.max(0, s.left)); }
  if (glitch > 0) glitch -= dt;
}

// ---------- cameras ----------
let camMode = 'auto', cur = 'follow', cut = 0, hold = 0, yaw = .7, pitch = .42, zoom = 9; const eye = new T.Vector3(), aim = new T.Vector3(); let snap = true;
const spots = [['Lamp post, Main Street', 4, 3.3, -4], ['Lamp post, Park Lane', 4, 3.3, 4], ['Lamp post, Home', -16, 3.3, -4], ['Café awning', -10, 3.1, 6.6], ['Shop sign', 10, 3.2, -6.5], ['Fountain', 10, 1.7, 8.1], ['Palm tree, west', -47, 4, 5], ['Pier post', 2.2, 1.6, -57], ['Lamp post, North', 4, 3.3, -24], ['Lamp post, South', -4, 3.3, 24], ['Lamp post, East', 24, 3.3, 4], ['Lamp post, West', -24, 3.3, 4]];
const NAMES = {auto: 'Auto director', follow: 'Follow', spy: 'Hidden cameras', friend: 'Friend cam', eyes: 'His eyes', dome: 'Dome'};
function camera(dt) {
  const t = truman; let m = camMode; if (m === 'auto') { if (now > cut) { cut = now + 7 + Math.random() * 5; cur = hold > now ? 'follow' : pick(['follow', 'follow', 'spy', 'spy', 'friend', 'dome']); if (cur === 'friend' && !cast.some(a => dist(a, t) < 10)) cur = 'follow'; if (cur === 'spy' && !spots.some(s => Math.hypot(s[1] - t.x, s[3] - t.z) < 18)) cur = 'follow'; snap = true; } if (hold > now && cur !== 'follow') { cur = 'follow'; snap = true; } m = cur; }
  let label = NAMES[m], fov = 50; const look = new T.Vector3(t.x, t.y + 1, t.z), p = new T.Vector3();
  if (m === 'follow') {                        // pull in, or swing round, rather than ending up inside a house
    const reach = yw => { let r = 2.5; for (; r < zoom; r += .4) { const x = t.x + Math.sin(yw) * Math.cos(pitch) * r, z = t.z + Math.cos(yw) * Math.cos(pitch) * r, y = t.y + 1 + Math.sin(pitch) * r; if (y < 9.5 && solids.some(s => Math.abs(x - s.x) < s.hx + .9 && Math.abs(z - s.z) < s.hz + .9)) break; } return Math.min(r, zoom); };
    if (!drag && reach(yaw) < Math.min(zoom, 5)) { const best = [.8, -.8, 1.6, -1.6, 2.4, -2.4, 3.1].map(o => yaw + o).find(yw => reach(yw) >= Math.min(zoom, 7)); if (best !== undefined) yaw = best; }
    const r = Math.max(2.5, reach(yaw) - .4 * (reach(yaw) < zoom)); p.set(t.x + Math.sin(yaw) * Math.cos(pitch) * r, t.y + 1 + Math.sin(pitch) * r, t.z + Math.cos(yaw) * Math.cos(pitch) * r);
  }
  if (m === 'dome') { p.set(t.x * .5 + 16, 34, t.z * .5 + 26); fov = 38; }
  if (m === 'spy') { const s = spots.reduce((a, b) => Math.hypot(b[1] - t.x, b[3] - t.z) < Math.hypot(a[1] - t.x, a[3] - t.z) ? b : a); p.set(s[1], s[2], s[3]); label = 'Hidden camera: ' + s[0]; fov = clamp(75 - p.distanceTo(look) * 2.2, 22, 70); if (camera.spot !== s) { camera.spot = s; snap = true; } }
  if (m === 'friend') { const a = cast.reduce((a, b) => dist(b, t) < dist(a, t) ? b : a); p.set(a.x + Math.sin(a.h) * .7, 1, a.z + Math.cos(a.h) * .7); label = `Button-cam: ${a.name}`; fov = 60; if (camera.who !== a) { camera.who = a; snap = true; } }
  if (m === 'eyes') { const q = t.h + t.look, u = t.lookUp; p.set(t.x + Math.sin(q) * .3, t.y + 1.8, t.z + Math.cos(q) * .3); look.set(p.x + Math.sin(q) * 5, p.y - .4 + Math.tan(u) * 5, p.z + Math.cos(q) * 5); fov = 85; }
  const k = snap ? 1 : 1 - Math.exp(-dt * (m === 'eyes' ? 14 : 6)); eye.lerp(p, k); aim.lerp(look, k); snap = false; cam.position.copy(eye); cam.lookAt(aim); if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
  truman.fly.visible = m !== 'eyes'; $('lens').className = m === 'spy' || m === 'friend' ? 'hidden-cam' : ''; if ($('camname').textContent !== label) $('camname').textContent = label;
}
const view = $('view'); let drag = null;
view.addEventListener('pointerdown', e => { drag = {x: e.clientX, y: e.clientY, moved: 0}; view.setPointerCapture(e.pointerId); });
view.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.moved += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY; if (drag.moved > 5) { yaw -= dx * .006; pitch = clamp(pitch + dy * .005, .08, 1.4); } });
view.addEventListener('pointerup', e => { if (drag && drag.moved <= 5) { const r = new T.Raycaster(); r.setFromCamera(new T.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), cam); const p = r.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), 0), new T.Vector3()); if (p && p.length() < LAND) { dropSugar(p.x, p.z); log('You dropped a sugar cube.'); } } drag = null; });
view.addEventListener('pointercancel', () => drag = null); view.addEventListener('wheel', e => { e.preventDefault(); zoom = clamp(zoom * Math.exp(e.deltaY * .001), 3.5, 28); }, {passive: false});

// ---------- director's desk ----------
$('plant').onsubmit = e => { e.preventDefault(); plant($('idea').value); $('idea').value = ''; };
const btn = (box, text, fn) => { const b = document.createElement('button'); b.textContent = text; b.onclick = () => fn(b); $(box).append(b); return b; };
const camBtns = Object.entries(NAMES).map(([k, t]) => { const b = btn('cams', t, () => { camMode = k; snap = true; cut = 0; camBtns.forEach(x => x.setAttribute('aria-pressed', x === b)); }); b.setAttribute('aria-pressed', k === camMode); return b; });
for (const t of ['Maybe I should escape', 'I am starving', 'I miss Ruby', 'I should go home', 'So sleepy', 'I must dance', 'FLY!', 'Stop. Listen.']) btn('ideas', t, () => plant(t));
for (const a of cast) btn('cues', `${a.name}, ${a.role}`, () => cue(a));
const acts = {
  sugar: () => { const s = Math.random() > .5 ? 1 : -1; dropSugar(truman.x + Math.sin(truman.h + s * .6) * 6, truman.z + Math.cos(truman.h + s * .6) * 6); log('Sugar cube dropped near him.'); },
  light: () => { const s = Math.random() > .5 ? 1.2 : -1.2; lamp = {x: truman.x + Math.sin(truman.h + s) * 2.6, z: truman.z + Math.cos(truman.h + s) * 2.6, y: 30, v: 4, life: 14}; lampMesh.visible = true; hold = now + 6; },
  rain: () => { rain = 14; log('Rain, but only on him.'); }, loop: () => { glitch = 9.6; odd = now + 25; log('The actors are stuck in a loop!'); },
  sun: () => { hour = world.day > .5 ? 19.6 : 6.2; log(world.day > .5 ? 'Cue the sunset.' : 'Cue the sun!'); }, door: () => { doorLit = !doorLit; habit.door = 0; log(doorLit ? 'The exit is lit. He might notice.' : 'The exit is dark again.'); }
};
btn('acts', 'Thoughts', b => { thoughtsOn = !thoughtsOn; b.setAttribute('aria-pressed', thoughtsOn); }).setAttribute('aria-pressed', true); btn('acts', 'Drop sugar', acts.sugar); btn('acts', 'Drop a stage light', acts.light); btn('acts', 'Rain on him', acts.rain); btn('acts', 'Loop the actors', acts.loop); const jobB = btn('acts', 'Give him the day off', b => { job.on = !job.on; job.extra = 0; if (!job.on) job.carrying = false; b.textContent = job.on ? 'Give him the day off' : 'Send him to work'; }); const sunB = btn('acts', 'Cue the sunset', acts.sun); const doorB = btn('acts', 'Light the exit', acts.door);
$('hidebrain').onclick = () => { const off = $('brainbody').classList.toggle('off'); $('hidebrain').textContent = off ? 'Show' : 'Hide'; };
const restart = () => { truman.x = -10; truman.z = -2; truman.h = Math.PI / 2; $('end').hidden = true; ended = false; snap = true; };
$('pull').onclick = () => { restart(); log('He woke up at home. It was all a dream, they said.'); };
$('letgo').onclick = () => { $('end').querySelector('h2').textContent = 'Good afternoon, good evening, and good night.'; $('end').querySelector('p').textContent = 'Truman left the dome. The world cheered.'; $('letgo').hidden = true; $('pull').textContent = 'Start a new season'; $('pull').onclick = () => location.reload(); };

// ---------- main loop ----------
const show = window.show = {job, plant, understand, get idea() { return idea; }, thoughts: [], truman, cast, van, sugars, senses, acts, spots, ticks: 0, escapes: 0, meals: 0, maxActive: 0, frames: 0, get M() { return M; }, get load() { return load; }, get trim() { return trim; }, cue, set hour(h) { hour = h; }, get hour() { return hour; }};
const v3 = new T.Vector3(), focus = new T.Vector3(); let prev = performance.now(), uiAt = 0;
function frame(ts) {
  requestAnimationFrame(frame); if (ts - prev < 30) return; const dt = clamp((ts - prev) / 1000, .001, .05); prev = ts; now += dt; show.frames++;
  if (!ended) {
    hour += dt / 15 * (truman.asleep ? 4 : 1); if (hour >= 24) { hour -= 24; day++; }
    for (const a of cast) stepActor(a, dt); stepVan(dt); sense(dt); stepTruman(dt); props(dt);
    if (now > nextScene) { nextScene = now + 22 + Math.random() * 14; if (!truman.asleep && !cast.some(a => a.state !== 'idle')) cue(cast.reduce((a, b) => a.last < b.last ? a : b)); }
  }
  if (ts - lastSend > 50 && ws?.readyState === 1 && !ended) { lastSend = ts; ws.send(JSON.stringify(senses)); }
  Object.assign(truman.fly.userData.pose, {look: truman.look, up: truman.lookUp, carry: job.carrying && !truman.eating && truman.air <= 0});
  for (const a of cast) Object.assign(a.fly.userData.pose, {look: dist(a, truman) < 8 ? clamp(wrap(Math.atan2(truman.x - a.x, truman.z - a.z) - a.h), -1.1, 1.1) : 0, wave: a.talk > now});
  for (const f of [truman, ...cast]) { f.fly.position.set(f.x, f.y, f.z); f.fly.rotation.y = f.h; f.fly.userData.animate(dt, f.speed, f.turn, f.air > 0, f.asleep, f.eating); }
  focus.set(truman.x, 0, truman.z); world.update(hour, focus, rain > 0 ? .5 : 0, doorLit); camera(dt); think(); placeThought(!truman.fly.visible);
  for (let i = bubbles.length - 1; i >= 0; i--) { const b = bubbles[i]; if (now > b.until) { b.el.remove(); bubbles.splice(i, 1); continue; } v3.set(b.a.x, 2.4, b.a.z).project(cam); const vis = v3.z < 1 && Math.abs(v3.x) < 1 && Math.abs(v3.y) < 1.1; b.el.style.visibility = vis ? 'visible' : 'hidden'; b.el.style.transform = `translate(${(v3.x + 1) / 2 * innerWidth}px,${(1 - v3.y) / 2 * innerHeight}px) translate(-50%,-100%)`; }
  if (ts - uiAt > 400) { uiAt = ts; $('clock').textContent = `Day ${day}, ${String(hour | 0).padStart(2, '0')}:${String(hour % 1 * 60 | 0).padStart(2, '0')}${truman.asleep ? ', asleep' : ''}, $${job.money} earned`; $('viewers').textContent = `${(1.5 + (odd > now ? .6 : 0) + Math.sin(now / 9) * .04).toFixed(2)} billion pretend viewers`; sunB.textContent = world.day > .5 ? 'Cue the sunset' : 'Cue the sun'; doorB.textContent = doorLit ? 'Turn off the exit' : 'Light the exit'; }
  renderer.render(scene, cam);
}
connect(); requestAnimationFrame(frame);
