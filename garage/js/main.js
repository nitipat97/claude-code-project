// ตัวควบคุมหลัก: บันทึกข้อมูล สลับหน้าจอ วงรอบวาดภาพ
import { TRACKS } from './track.js';
import { PRESETS, RIVALS, LEVELS, byId, cleanDesign, specOf } from './data.js';
import { makeView } from './view.js';
import { makeGarage, makeThumbs } from './garage3d.js';
import { makeRace } from './race.js';
import { makeUI, $, fmt } from './ui.js';
import { A } from './audio.js';
import { bind, poll, setAuto } from './input.js';
import { Online } from './net.js';
import { RaceSync } from './sync.js';
import { makeLobby } from './lobby.js';

const KEY = 'garage-race-1', touch = matchMedia('(pointer: coarse)').matches || new URLSearchParams(location.search).has('touch'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
document.body.classList.toggle('touch', touch);
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }, sv = read();
const G = { cars: [0, 1, 4].map((p, i) => cleanDesign(sv.cars?.[i] || structuredClone(PRESETS[p]))), cur: sv.cur in [0, 1, 2] ? sv.cur : 0, tab: 'body', joint: 'head', track: TRACKS[sv.track] ? sv.track : 0, level: LEVELS.some(l => l.id === sv.level) ? sv.level : 'easy', best: sv.best && typeof sv.best === 'object' ? sv.best : {}, nick: typeof sv.nick === 'string' ? sv.nick.slice(0, 14) : `นักซิ่ง ${10 + Math.floor(Math.random() * 90)}`, opts: { sfx: true, music: true, auto: touch, q: 'auto', ...sv.opts } };
const save = () => { profile(); try { localStorage.setItem(KEY, JSON.stringify({ cars: G.cars, cur: G.cur, track: G.track, level: G.level, best: G.best, nick: G.nick, opts: G.opts })); } catch (e) { /* โหมดส่วนตัว: เล่นได้แต่ไม่จำ */ } };
const nextFrame = () => new Promise(r => { let d = 0; const f = () => { if (!d) { d = 1; r(); } }; requestAnimationFrame(() => setTimeout(f, 0)); setTimeout(f, 120); });

const sleep = ms => new Promise(r => setTimeout(r, ms));

let V, garage, UI, lobby, RV = null, screen = 'load', cup = null, busy = false, free = { x: 0, y: 0, w: 1, h: 1 };
// ---------- เล่นกับเพื่อน ----------
let drawn = 0; const net = new Online({ changed: () => { if (drawn || !UI) return; drawn = 1; setTimeout(() => { drawn = 0; lobby?.render(); badge(); if (RV?.Y && net.state !== 'room') toOnline(); }, 60); }, race: g => pull(g) });
function profile() { const c = G.cars[G.cur]; if (net && !specOf(c).over) net.profile(G.nick, c); }
function badge() { const r = net.state === 'room', n = r ? 0 : net.rooms().length, b = $('#to-online'), i = b.querySelector('i'); b.hidden = r; i.hidden = !n; i.textContent = n ? `${n} ห้อง` : ''; $('#to-tracks').textContent = r ? 'กลับห้อง' : 'เลือกสนาม'; }
function toOnline() { drop(); UI.unpause(); showGarage(); A.song('garage'); if (net.state === 'room') net.status('room', false); lobby.clear(); go('online'); lobby.render(); if (net.state === 'none' || net.state === 'idle') net.open(); }
async function pull(g) { net.status('load', false); while (busy) await sleep(80); if (net.g === g) { UI.unpause(); cup = null; await startRace(g); } }
const X = {
  G, save, look: (y, p) => garage?.look(y, p), changed: w => { save(); garage.set(G.cars[G.cur], w); }, demo: id => { A.skill(id); if (id === 'slam') setTimeout(() => A.play('slam'), 850); garage.demo(id); }, start: () => startRace(), opts: () => { A.sfx = G.opts.sfx; A.music = G.opts.music; A.sync(); setAuto(!!G.opts.auto); if (V && V.q !== G.opts.q) { V.setQ(G.opts.q); if (screen === 'garage' || screen === 'tracks') showGarage(); } save(); },
};
const showGarage = () => V.show(garage.sc, { flat: true, bloom: [.12, .3, 1.6], vig: 0 });
const measure = () => { const r = $('.g-free').getBoundingClientRect(); free = r.width > 20 && r.height > 20 ? { x: r.left, y: r.top, w: r.width, h: r.height } : { x: 0, y: 0, w: innerWidth, h: innerHeight }; };
const go = s => { screen = s; UI.show(s); if (s === 'garage' || s === 'tracks') { UI.garage(); requestAnimationFrame(measure); } if (s === 'tracks') UI.tracks(); };

function pauseRace() { if (screen !== 'race' || !RV || RV.paused || RV.over) return; if (RV.Y) { UI.pause(true, { online: true, resume, quit: toOnline }); return; } RV.paused = true; A.engine(false); UI.pause(true, { resume, restart: () => { UI.unpause(); startRace(); }, quit: () => { UI.unpause(); cup = null; toGarage(); } }); }
function resume() { UI.unpause(); if (RV) RV.paused = false; inp.clear?.(); }
function drop() { net.driver = net.packet = null; net.fast = false; if (RV) { RV.dispose(); RV = null; } }
function toGarage() { drop(); showGarage(); A.song('garage'); go('garage'); garage.look(.62, .24); }

async function startRace(g) {
  if (busy || !g && specOf(G.cars[G.cur]).over) return; busy = true; A.wake(); const def = TRACKS[g ? g.track : cup ? cup.order[cup.at] : G.track]; UI.load(cup ? `สนามที่ ${cup.at + 1} จาก 4: ${def.name}` : def.name, `img/${def.id}.jpg`); await nextFrame(); await nextFrame(); drop();
  try {
    const d = structuredClone(G.cars[G.cur]), me = { name: d.name.trim() || 'รถของฉัน', design: d, ai: false }, rv = RIVALS.map(r => ({ ...r, ai: true })); for (let i = rv.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [rv[i], rv[j]] = [rv[j], rv[i]]; } const at = 3, entries = [...rv.slice(0, at), me, ...rv.slice(at)];
    let p = .1; const step = async () => { UI.prog(p += .16); await nextFrame(); }; const q = new URLSearchParams(location.search);
    const online = g && { time: () => net.raceTime(), now: () => net.now(), sync: S => new RaceSync({ S, id: g.id, grid: g.grid, me: net.me, first: g.host, get: k => net.peer(k), linked: () => net.link }) };
    RV = await makeRace(V, def, { entries: g ? g.entries : entries, level: g ? g.level : byId(LEVELS, G.level), laps: g?.laps || +q.get('laps') || undefined, seed: g?.seed, hud: UI.H, pause: step, online }); RV.still = calm; if (q.has('demo')) RV.S.me.ai = true;
    V.show(RV.sc, { exposure: RV.W.S.exposure, bloom: RV.W.S.bloom }); UI.prog(.86); await nextFrame(); if (V.r.compileAsync) await Promise.race([V.r.compileAsync(RV.sc, V.cam), new Promise(r => setTimeout(r, 6000))]); UI.hudInit(RV); V.render(); UI.prog(1); await nextFrame();
    if (g) { const Y = RV.Y; net.driver = () => Y.host; net.packet = t => Y.pack(t); net.fast = true; net.loaded(); while (net.g === g && net.room && !net.goAt) { const n = net.waiting(); UI.say(n ? `รอเพื่อนโหลดสนามอีก ${n} คน` : 'พร้อมแล้ว กำลังปล่อยตัว'); await sleep(60); } if (net.g !== g || !net.room) { UI.loaded(); busy = false; toOnline(); return; } }
    screen = 'race'; UI.show('race'); A.song(def.id); inp.clear?.();
  } catch (e) { console.error(e); if (g) { UI.loaded(); busy = false; toOnline(); return; } drop(); toGarage(); $('.go .warn').textContent = 'เปิดสนามไม่สำเร็จ ลองตั้งภาพเป็น "เบาเครื่อง" แล้วเริ่มใหม่'; }
  UI.loaded(); busy = false;
}
const PTS = [10, 7, 5, 3, 2, 1], tally = () => RV.S.results().map(r => ({ ...r, name: r.c.name + (r.c.out ? ' (คอมขับแทน)' : ''), paint: r.c.design.paint, me: r.c === RV.S.me }));
function finish() {
  const S = RV.S, me = S.me, def = RV.T.def, res = tally(); A.engine(false); const b = G.best[def.id] || {}, nl = !b.lap || me.best < b.lap; G.best[def.id] = { rank: Math.min(b.rank || 9, me.rank), lap: nl ? me.best : b.lap }; save(); screen = 'result';
  const sub = `${def.name} ระดับ${byId(LEVELS, G.level).name}${nl ? ` สถิติรอบใหม่ ${fmt(me.best)}` : ''}`;
  if (RV.Y) { UI.unpause(); UI.result(res, me, { live: true, title: me.rank === 1 ? 'ที่หนึ่ง!' : `เข้าที่ ${me.rank}`, sub: `${def.name}  แข่งออนไลน์${nl ? `  สถิติรอบใหม่ ${fmt(me.best)}` : ''}`, btns: [['กลับห้อง', toOnline, 'big'], ['ออกจากห้อง', () => { net.leave(); toOnline(); }]] }); return; }
  if (cup) { res.forEach((r, i) => { const k = r.me ? 'me' : r.name, q = cup.pts[k] ||= { name: r.name, paint: r.paint, me: r.me, pts: 0, kills: 0, wrecks: 0, best: 0 }; q.add = PTS[i]; q.pts += PTS[i]; q.kills += r.kills; q.wrecks += r.wrecks; q.best = r.best; }); cup.at++; const rows = Object.values(cup.pts).sort((x, y) => y.pts - x.pts), last = cup.at >= 4, my = rows.findIndex(r => r.me) + 1; const next = () => startRace(); UI.result(rows, me, { cup: true, title: last ? (my === 1 ? 'ได้แชมป์ถ้วย!' : `จบถ้วยที่อันดับ ${my}`) : `เข้าที่ ${me.rank}`, sub: last ? 'รวมคะแนนครบ 4 สนาม' : `${sub} คะแนนรวมหลังสนามที่ ${cup.at}`, btns: last ? [['กลับอู่', () => { cup = null; toGarage(); }, 'big']] : [[`ไปสนามที่ ${cup.at + 1}`, next, 'big'], ['เลิกแข่งถ้วย', () => { cup = null; toGarage(); }]] }); return; }
  UI.result(res, me, { title: me.rank === 1 ? 'ที่หนึ่ง!' : `เข้าที่ ${me.rank}`, sub, btns: [['แข่งอีกครั้ง', () => startRace(), 'big'], ['เลือกสนาม', () => { toGarage(); go('tracks'); }], ['แต่งรถ', toGarage]] });
}

const inp = { active: () => screen === 'race' && !!RV, pause: () => (RV.paused || UI.menu() ? resume() : pauseRace()), reset: () => { if (!RV.paused && !RV.S.me.net) RV.S.reset(RV.S.me); }, stick: $('.stick'), knob: $('.knob'), buttons: document.querySelectorAll('.act') };
const IDLE = { steer: 0, gas: 0, brake: 0 }; let tableT = 0, cutT = 0;
function online(dt) { net.tick(); cutT = net.link ? 0 : cutT + dt; if (cutT > 2) { cutT = .01; UI.H.toast('เน็ตหลุด กำลังต่อใหม่', 'warn'); } if (screen === 'result' && (tableT += dt) > .4) { tableT = 0; const me = RV.S.me; UI.rows(tally(), me, { live: true }); const h = $('#result h2'), t = me.rank === 1 ? 'ที่หนึ่ง!' : `เข้าที่ ${me.rank}`; if (h.textContent !== t) h.textContent = t; } }
let last = performance.now();
function frame(t) {
  requestAnimationFrame(frame); const dt = Math.min(.25, Math.max(.001, (t - last) / 1000)); last = t; if (busy || document.hidden || window.__game.hold) return;
  if (screen === 'garage' || screen === 'tracks') { garage.update(Math.min(dt, .06), free, calm); if (screen === 'garage') { UI.placeSpots(garage.spots(), free); V.render(); } }
  else if (RV) { if (RV.paused && !V.dirty) return; const i = poll(Math.min(dt, .05)); RV.update(dt, RV.Y && UI.menu() ? IDLE : i); UI.hud(dt); if (RV.Y) online(dt); if (!RV.paused) V.tune(dt); V.render(); if (screen === 'race' && RV.over > 3.4) finish(); }
}

(async () => {
  const ls = $('#load'); try {
    V = makeView($('#view'), touch); UI = makeUI(X); UI.load('กำลังแกะกล่องชิ้นส่วน'); await Promise.race([Promise.all(['italic 800 40px K2D', '700 20px K2D', '500 20px K2D'].map(f => document.fonts.load(f, 'กขABC123'))), new Promise(r => setTimeout(r, 3500))]).catch(() => { });
    V.q = G.opts.q; V.resize(); garage = makeGarage(V); garage.onSnap = () => A.play('snap'); UI.prog(.3); await nextFrame(); let n = 0; UI.thumbs = await makeThumbs(async () => { UI.prog(.3 + .65 * Math.min(1, ++n / 38)); if (n % 3 === 0) await nextFrame(); });
  } catch (e) { console.error(e); ls.classList.add('on'); ls.querySelector('p').textContent = 'เบราว์เซอร์นี้เปิดภาพสามมิติไม่ได้ ลองอัปเดตเบราว์เซอร์ หรือเปิดการเร่งด้วยฮาร์ดแวร์ แล้วเข้าใหม่'; return; }
  lobby = makeLobby({ net, G, save, thumbs: () => UI.thumbs, on: { solo: () => go('tracks'), garage: () => { net.status('garage', false); go('garage'); }, car: () => { garage.set(G.cars[G.cur], []); UI.garage(); net.status('room'); } } }); setInterval(() => net.tick(), 100); net.open(); profile(); badge();
  X.opts(); showGarage(); go('garage'); measure(); garage.set(G.cars[G.cur], calm ? [] : 'all'); bind(inp); UI.loaded(); A.song('garage');
  $('#to-tracks').onclick = () => { A.play('tap'); if (net.state === 'room') toOnline(); else go('tracks'); }; $('#to-online').onclick = () => { A.play('tap'); toOnline(); }; $('#o-back').onclick = () => { A.play('tap'); if (net.state === 'room') { net.leave(); lobby.clear(); lobby.render(); } else go('garage'); }; addEventListener('pagehide', () => net.leave()); $('#t-back').onclick = () => { A.play('tap'); go('garage'); }; $('#t-go').onclick = () => { cup = null; startRace(); }; $('#t-cup').onclick = () => { cup = { order: [0, 1, 2, 3], at: 0, pts: {} }; startRace(); }; $('#h-pause').onclick = pauseRace; $('#g-opt').onclick = () => { A.play('tap'); UI.pause(false, { resume: () => UI.unpause() }); };
  $('#pause').addEventListener('click', e => { if (e.target.id === 'pause') { if (screen === 'race') resume(); else UI.unpause(); } }); addEventListener('keydown', e => { if (e.key === 'Escape' && screen !== 'race') UI.unpause(); });
  const wake = () => A.wake(); addEventListener('pointerdown', wake); addEventListener('keydown', wake); addEventListener('contextmenu', e => { if (screen === 'race') e.preventDefault(); });
  let g = null; const cv = $('#view'); cv.addEventListener('pointerdown', e => { if (screen !== 'garage') return; g = { x: e.clientX, y: e.clientY, a: garage.tyaw, p: garage.tp }; garage.drag = true; cv.setPointerCapture?.(e.pointerId); }); cv.addEventListener('pointermove', e => { if (!g) return; garage.tyaw = g.a - (e.clientX - g.x) * .009; garage.tp = Math.min(1.1, Math.max(-.02, g.p + (e.clientY - g.y) * .006)); garage.idle = 0; }); const up = () => { g = null; garage.drag = false; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('lostpointercapture', up);
  addEventListener('resize', () => { V.resize(); measure(); if (RV?.paused) V.render(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { if (RV?.Y) net.away(true); else pauseRace(); A.sleep(true); } else { A.sleep(false); last = performance.now(); if (RV?.Y) net.away(false); } }); cv.addEventListener('webglcontextlost', e => { e.preventDefault(); UI.load('การ์ดจอหยุดทำงานชั่วคราว โหลดหน้านี้ใหม่อีกครั้ง'); });
  requestAnimationFrame(t => { last = t; frame(t); }); window.__game = { G, V, net, get RV() { return RV; }, get screen() { return screen; }, garage, UI, start: startRace, go, finish }; document.body.dataset.ready = '1';
})();
