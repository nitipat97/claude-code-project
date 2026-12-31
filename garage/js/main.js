// ตัวควบคุมหลัก: บันทึกข้อมูล สลับหน้าจอ วงรอบวาดภาพ
import { TRACKS } from './track.js';
import { PRESETS, RIVALS, LEVELS, byId, cleanDesign, specOf } from './data.js';
import { makeView } from './view.js';
import { makeGarage, makeThumbs } from './garage3d.js';
import { makeRace } from './race.js';
import { makeUI, $, fmt } from './ui.js';
import { A } from './audio.js';
import { bind, poll, setAuto } from './input.js';

const KEY = 'garage-race-1', touch = matchMedia('(pointer: coarse)').matches || new URLSearchParams(location.search).has('touch'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
document.body.classList.toggle('touch', touch);
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }, sv = read();
const G = { cars: [0, 1, 4].map((p, i) => cleanDesign(sv.cars?.[i] || structuredClone(PRESETS[p]))), cur: sv.cur in [0, 1, 2] ? sv.cur : 0, tab: 'body', joint: 'head', track: TRACKS[sv.track] ? sv.track : 0, level: LEVELS.some(l => l.id === sv.level) ? sv.level : 'easy', best: sv.best && typeof sv.best === 'object' ? sv.best : {}, opts: { sfx: true, music: true, auto: touch, q: 'auto', ...sv.opts } };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ cars: G.cars, cur: G.cur, track: G.track, level: G.level, best: G.best, opts: G.opts })); } catch (e) { /* โหมดส่วนตัว: เล่นได้แต่ไม่จำ */ } };
const nextFrame = () => new Promise(r => { let d = 0; const f = () => { if (!d) { d = 1; r(); } }; requestAnimationFrame(() => setTimeout(f, 0)); setTimeout(f, 120); });

let V, garage, UI, RV = null, screen = 'load', cup = null, busy = false, free = { x: 0, y: 0, w: 1, h: 1 };
const X = {
  G, save, look: (y, p) => garage?.look(y, p), changed: w => { save(); garage.set(G.cars[G.cur], w); }, demo: id => { A.play({ over: 'over', nitro: 'boost', shield: 'shield', slam: 'slam', warp: 'warp', emp: 'emp' }[id]); if (id === 'over') garage.open = 1.6; }, start: () => startRace(), opts: () => { A.sfx = G.opts.sfx; A.music = G.opts.music; A.sync(); setAuto(!!G.opts.auto); if (V && V.q !== G.opts.q) { V.setQ(G.opts.q); if (screen === 'garage' || screen === 'tracks') showGarage(); } save(); },
};
const showGarage = () => V.show(garage.sc, { flat: true, bloom: [.12, .3, 1.6], vig: 0 });
const measure = () => { const r = $('.g-free').getBoundingClientRect(); free = r.width > 20 && r.height > 20 ? { x: r.left, y: r.top, w: r.width, h: r.height } : { x: 0, y: 0, w: innerWidth, h: innerHeight }; };
const go = s => { screen = s; UI.show(s); if (s === 'garage' || s === 'tracks') { UI.garage(); requestAnimationFrame(measure); } if (s === 'tracks') UI.tracks(); };

function pauseRace() { if (screen !== 'race' || !RV || RV.paused || RV.over) return; RV.paused = true; A.engine(false); UI.pause(true, { resume, restart: () => { UI.unpause(); startRace(); }, quit: () => { UI.unpause(); cup = null; toGarage(); } }); }
function resume() { UI.unpause(); if (RV) RV.paused = false; inp.clear?.(); }
function drop() { if (RV) { RV.dispose(); RV = null; } }
function toGarage() { drop(); showGarage(); A.song('garage'); go('garage'); garage.look(.62, .24); }

async function startRace() {
  if (busy || specOf(G.cars[G.cur]).over) return; busy = true; A.wake(); const def = TRACKS[cup ? cup.order[cup.at] : G.track]; UI.load(cup ? `สนามที่ ${cup.at + 1} จาก 4: ${def.name}` : def.name, `img/${def.id}.jpg`); await nextFrame(); await nextFrame(); drop();
  try {
    const d = structuredClone(G.cars[G.cur]), me = { name: d.name.trim() || 'รถของฉัน', design: d, ai: false }, rv = RIVALS.map(r => ({ ...r, ai: true })); for (let i = rv.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [rv[i], rv[j]] = [rv[j], rv[i]]; } const at = 3, entries = [...rv.slice(0, at), me, ...rv.slice(at)];
    let p = .1; const step = async () => { UI.prog(p += .16); await nextFrame(); }; const q = new URLSearchParams(location.search);
    RV = await makeRace(V, def, { entries, level: byId(LEVELS, G.level), laps: +q.get('laps') || undefined, hud: UI.H, pause: step }); RV.still = calm; if (q.has('demo')) RV.S.me.ai = true;
    V.show(RV.sc, { exposure: RV.W.S.exposure, bloom: RV.W.S.bloom }); UI.prog(.86); await nextFrame(); if (V.r.compileAsync) await Promise.race([V.r.compileAsync(RV.sc, V.cam), new Promise(r => setTimeout(r, 6000))]); UI.hudInit(RV); V.render(); UI.prog(1); await nextFrame();
    screen = 'race'; UI.show('race'); A.song(def.id); inp.clear?.();
  } catch (e) { console.error(e); drop(); toGarage(); $('.go .warn').textContent = 'เปิดสนามไม่สำเร็จ ลองตั้งภาพเป็น "เบาเครื่อง" แล้วเริ่มใหม่'; }
  UI.loaded(); busy = false;
}
const PTS = [10, 7, 5, 3, 2, 1];
function finish() {
  const S = RV.S, me = S.me, def = RV.T.def, res = S.results().map(r => ({ ...r, name: r.c.name, paint: r.c.design.paint, me: r.c === me })); A.engine(false); const b = G.best[def.id] || {}, nl = !b.lap || me.best < b.lap; G.best[def.id] = { rank: Math.min(b.rank || 9, me.rank), lap: nl ? me.best : b.lap }; save(); screen = 'result';
  const sub = `${def.name} ระดับ${byId(LEVELS, G.level).name}${nl ? ` สถิติรอบใหม่ ${fmt(me.best)}` : ''}`;
  if (cup) { res.forEach((r, i) => { const k = r.me ? 'me' : r.name, q = cup.pts[k] ||= { name: r.name, paint: r.paint, me: r.me, pts: 0, kills: 0, wrecks: 0, best: 0 }; q.add = PTS[i]; q.pts += PTS[i]; q.kills += r.kills; q.wrecks += r.wrecks; q.best = r.best; }); cup.at++; const rows = Object.values(cup.pts).sort((x, y) => y.pts - x.pts), last = cup.at >= 4, my = rows.findIndex(r => r.me) + 1; const next = () => startRace(); UI.result(rows, me, { cup: true, title: last ? (my === 1 ? 'ได้แชมป์ถ้วย!' : `จบถ้วยที่อันดับ ${my}`) : `เข้าที่ ${me.rank}`, sub: last ? 'รวมคะแนนครบ 4 สนาม' : `${sub} คะแนนรวมหลังสนามที่ ${cup.at}`, btns: last ? [['กลับอู่', () => { cup = null; toGarage(); }, 'big']] : [[`ไปสนามที่ ${cup.at + 1}`, next, 'big'], ['เลิกแข่งถ้วย', () => { cup = null; toGarage(); }]] }); return; }
  UI.result(res, me, { title: me.rank === 1 ? 'ที่หนึ่ง!' : `เข้าที่ ${me.rank}`, sub, btns: [['แข่งอีกครั้ง', () => startRace(), 'big'], ['เลือกสนาม', () => { toGarage(); go('tracks'); }], ['แต่งรถ', toGarage]] });
}

const inp = { active: () => screen === 'race' && !!RV, pause: () => (RV.paused ? resume() : pauseRace()), reset: () => { if (!RV.paused) RV.S.reset(RV.S.me); }, stick: $('.stick'), knob: $('.knob'), buttons: document.querySelectorAll('.act') };
let last = performance.now();
function frame(t) {
  requestAnimationFrame(frame); const dt = Math.min(.25, Math.max(.001, (t - last) / 1000)); last = t; if (busy || document.hidden || window.__game.hold) return;
  if (screen === 'garage' || screen === 'tracks') { garage.update(Math.min(dt, .06), free, calm); if (screen === 'garage') { UI.placeSpots(garage.spots(), free); V.render(); } }
  else if (RV) { if (RV.paused && !V.dirty) return; const i = poll(Math.min(dt, .05)); RV.update(dt, i); UI.hud(dt); V.render(); if (!RV.paused) V.tune(dt); if (screen === 'race' && RV.over > 3.4) finish(); }
}

(async () => {
  const ls = $('#load'); try {
    V = makeView($('#view'), touch); UI = makeUI(X); UI.load('กำลังแกะกล่องชิ้นส่วน'); await Promise.race([Promise.all(['italic 800 40px K2D', '700 20px K2D', '500 20px K2D'].map(f => document.fonts.load(f, 'กขABC123'))), new Promise(r => setTimeout(r, 3500))]).catch(() => { });
    V.q = G.opts.q; V.resize(); garage = makeGarage(V); garage.onSnap = () => A.play('snap'); UI.prog(.3); await nextFrame(); let n = 0; UI.thumbs = await makeThumbs(async () => { UI.prog(.3 + .65 * Math.min(1, ++n / 38)); if (n % 3 === 0) await nextFrame(); });
  } catch (e) { console.error(e); ls.classList.add('on'); ls.querySelector('p').textContent = 'เบราว์เซอร์นี้เปิดภาพสามมิติไม่ได้ ลองอัปเดตเบราว์เซอร์ หรือเปิดการเร่งด้วยฮาร์ดแวร์ แล้วเข้าใหม่'; return; }
  X.opts(); showGarage(); go('garage'); measure(); garage.set(G.cars[G.cur], calm ? [] : 'all'); bind(inp); UI.loaded(); A.song('garage');
  $('#to-tracks').onclick = () => { A.play('tap'); go('tracks'); }; $('#t-back').onclick = () => { A.play('tap'); go('garage'); }; $('#t-go').onclick = () => { cup = null; startRace(); }; $('#t-cup').onclick = () => { cup = { order: [0, 1, 2, 3], at: 0, pts: {} }; startRace(); }; $('#h-pause').onclick = pauseRace; $('#g-opt').onclick = () => { A.play('tap'); UI.pause(false, { resume: () => UI.unpause() }); };
  $('#pause').addEventListener('click', e => { if (e.target.id === 'pause') { if (screen === 'race') resume(); else UI.unpause(); } }); addEventListener('keydown', e => { if (e.key === 'Escape' && screen !== 'race') UI.unpause(); });
  const wake = () => A.wake(); addEventListener('pointerdown', wake); addEventListener('keydown', wake); addEventListener('contextmenu', e => { if (screen === 'race') e.preventDefault(); });
  let g = null; const cv = $('#view'); cv.addEventListener('pointerdown', e => { if (screen !== 'garage') return; g = { x: e.clientX, y: e.clientY, a: garage.tyaw, p: garage.tp }; garage.drag = true; cv.setPointerCapture?.(e.pointerId); }); cv.addEventListener('pointermove', e => { if (!g) return; garage.tyaw = g.a - (e.clientX - g.x) * .009; garage.tp = Math.min(1.1, Math.max(-.02, g.p + (e.clientY - g.y) * .006)); garage.idle = 0; }); const up = () => { g = null; garage.drag = false; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('lostpointercapture', up);
  addEventListener('resize', () => { V.resize(); measure(); if (RV?.paused) V.render(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { pauseRace(); A.sleep(true); } else { A.sleep(false); last = performance.now(); } }); cv.addEventListener('webglcontextlost', e => { e.preventDefault(); UI.load('การ์ดจอหยุดทำงานชั่วคราว โหลดหน้านี้ใหม่อีกครั้ง'); });
  requestAnimationFrame(t => { last = t; frame(t); }); window.__game = { G, V, get RV() { return RV; }, get screen() { return screen; }, garage, UI, start: startRace, go, finish }; document.body.dataset.ready = '1';
})();
