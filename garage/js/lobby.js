// หน้าเล่นกับเพื่อน: รายชื่อห้องที่เปิดอยู่ และกริดสตาร์ตที่รถของทุกคนจอดรอ
import { LEVELS, POWERS, RIVALS, byId, specOf } from './data.js';
import { TRACKS } from './track.js';
import { MAX, cleanName, openCar, packCar } from './net.js';
import { $, el, ICON } from './ui.js';
import { A } from './audio.js';

const pic = t => `url("${new URL(`img/${t.id}.jpg`, document.baseURI)}")`;
export function makeLobby({ net, G, save, thumbs, on }) {
  const head = $('#online .o-top'), body = $('#online .o-body'), cache = new Map(); let sig = '', note = '';
  const photo = d => { const k = JSON.stringify(d); if (!cache.has(k)) { if (cache.size > 40) cache.clear(); cache.set(k, thumbs().car?.(openCar(d)) || ''); } return cache.get(k); };
  const img = (src, cls) => { const i = new Image(); i.alt = ''; i.className = cls || ''; i.draggable = false; if (src) i.src = src; return i; };
  const btn = (txt, cls, f) => { const b = el('button', cls, txt); b.onclick = () => { A.play('tap'); f(); }; return b; };
  const seg = (label, list, cur, pick) => { const s = el('div', 'seg'); s.setAttribute('role', 'radiogroup'); s.setAttribute('aria-label', label); for (const [k, n] of list) { const b = btn(n, '', () => pick(k)); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', k === cur); s.append(b); } return s; };
  const invite = () => { const w = document.createElement('claude-share'); w.hidden = true; w.append(el('button', 'ghost', 'เชิญเพื่อน')); return w; };
  const steps = () => { const o = el('ol', 'o-how'); for (const t of ['กดปุ่มแชร์ของหน้านี้ใน Claude แล้วใส่อีเมลเพื่อนเพื่อเชิญ', 'เพื่อนเปิดลิงก์เกม โดยเข้าสู่ระบบ Claude ด้วยอีเมลนั้น', 'เพื่อนกด "เล่นกับเพื่อน" แล้วจะเห็นห้องของคุณในรายการ']) o.append(el('li', '', t)); return o; };

  // ---------- ยังไม่ได้อยู่ในห้อง ----------
  function nameBox() { const l = el('label', 'o-name', 'ชื่อที่เพื่อนจะเห็น'), i = el('input'); i.id = 'o-nick'; i.maxLength = 14; i.autocomplete = 'off'; i.value = G.nick; i.oninput = () => { G.nick = i.value; save(); }; l.append(i); return l; }
  const named = f => () => { if (!cleanName(G.nick)) { note = 'ใส่ชื่อก่อน เพื่อนจะได้รู้ว่าใคร'; sig = ''; render(); $('#o-nick')?.focus(); return; } note = ''; net.profile(G.nick, G.cars[G.cur]); f(); };
  function viewOff() {
    const d = el('div', 'o-sheet o-msg'), wait = net.state === 'wait' || net.state === 'idle';
    if (wait) d.append(el('h3', '', 'กำลังต่อห้องออนไลน์'), el('p', '', 'รอสักครู่ ปกติไม่เกิน 10 วินาที'));
    else { d.append(el('h3', '', 'ต่อห้องออนไลน์ไม่ได้'), el('p', '', net.why === 'revoked' ? 'สิทธิ์เข้าเกมนี้เพิ่งถูกเปลี่ยน ถามเจ้าของเกมแล้วเปิดลิงก์ใหม่อีกครั้ง' : 'ต้องเปิดเกมจากลิงก์ claude.ai เข้าสู่ระบบ Claude และเป็นคนที่เจ้าของเกมเชิญด้วยอีเมล ถ้าเปิดจากลิงก์สาธารณะเฉย ๆ จะแข่งกับคอมได้อย่างเดียว')); const r = el('div', 'o-row'); r.append(btn('ลองต่อใหม่', 'big', () => net.open()), btn('แข่งกับคอม', 'ghost', on.solo)); d.append(r); }
    return [d];
  }
  function viewLobby(m) {
    const a = el('div', 'o-sheet'), b = el('div', 'o-list'); a.append(nameBox(), btn(net.busy ? 'กำลังเปิดห้อง' : 'ตั้งห้องใหม่', 'big', named(() => net.create()))); a.querySelector('.big').disabled = net.busy; if (m.note) a.append(el('p', 'warn', m.note));
    const h = el('div', 'o-row'); h.append(el('h4', '', 'ชวนเพื่อนยังไง'), invite()); a.append(h, steps());
    b.append(el('h3', '', 'ห้องที่เปิดอยู่')); if (!m.rooms.length) b.append(el('p', 'o-none', m.around ? `ยังไม่มีห้อง แต่มีคนเปิดเกมอยู่อีก ${m.around} เครื่อง ตั้งห้องได้เลย` : 'ยังไม่มีห้อง ตั้งห้องใหม่แล้วชวนเพื่อนเข้ามา'));
    if (!m.rooms.length) { const road = el('div', 'o-grid small'), row = el('div', 'slots'); for (let i = 0; i < MAX; i++) row.append(box(i ? null : { name: cleanName(G.nick) || 'คุณ', d: packCar(G.cars[G.cur]), st: 'room', me: true, host: true }, i, { ps: [1], cfg: {} })); road.append(row); b.append(road); }
    for (const r of m.rooms) { const c = el('button', 'o-room'); c.style.setProperty('--img', pic(TRACKS[r.tr])); const t = el('span', 'tx'); t.append(el('b', '', `ห้องของ${r.host}`), el('small', '', `${TRACKS[r.tr].name}  ${r.n} คน${r.busy ? '  กำลังแข่งอยู่ เข้าไปรอรอบหน้าได้' : r.n >= MAX ? '  เต็มกริดแล้ว เข้าไปรอได้' : ''}`)); c.append(el('span', 'im'), t, el('em', '', 'เข้าห้อง')); c.disabled = net.busy; c.onclick = () => { A.play('tap'); named(() => net.enter(r.id))(); }; b.append(c); }
    return [a, b];
  }
  // ---------- ในห้อง ----------
  const ST = { garage: 'กำลังแต่งรถ', load: 'กำลังโหลดสนาม', race: 'ยังแข่งอยู่' };
  function box(p, i, m) {
    const d = el('div', 'slot'); if (!p) { const bot = m.cfg.bots && i < MAX, r = bot ? RIVALS[i - m.ps.length] : null; d.classList.add('free'); if (r) { d.append(img(photo(packCar(r.design)), 'car'), el('b', '', r.name), el('small', '', 'คอม')); } else d.append(el('b', '', 'ว่าง'), el('small', '', 'รอเพื่อน')); return d; }
    d.append(img(photo(p.d), 'car')); const pw = byId(POWERS, openCar(p.d).power), ic = el('span', 'ic'); ic.innerHTML = ICON[pw.id]; ic.style.background = pw.col; ic.title = pw.name; const n = el('b', '', p.name); d.append(ic, n, el('small', '', p.away ? 'สลับไปแอปอื่น' : ST[p.st] || (p.host ? 'หัวหน้าห้อง' : p.ready ? 'พร้อม' : 'ยังไม่พร้อม'))); d.classList.toggle('me', p.me); d.classList.toggle('ok', !p.away && !ST[p.st] && (p.ready || p.host)); return d;
  }
  function viewRoom(m) {
    const road = el('div', 'o-grid'), side = el('div', 'o-sheet o-side'); const row = el('div', 'slots'); for (let i = 0; i < MAX; i++) row.append(box(m.ps[i], i, m)); road.append(row); const more = m.ps.length - MAX; if (more > 0) road.append(el('p', 'o-wait', `รอรอบหน้า: ${m.ps.slice(MAX).map(p => p.name).join(', ')}`));
    const me = m.ps.find(p => p.me), T = TRACKS[m.cfg.tr];
    // รถของฉัน
    const cars = el('div', 'o-cars'); G.cars.forEach((c, i) => { const over = specOf(c).over, b = btn('', '', () => { G.cur = i; save(); on.car(); render(); }); b.setAttribute('aria-pressed', i === G.cur); b.setAttribute('aria-label', `ใช้รถคันที่ ${i + 1}`); b.disabled = over; b.append(img(photo(packCar(c)))); if (over) b.append(el('small', '', 'หนักเกิน')); cars.append(b); }); const fix = btn('แต่งรถ', 'ghost', on.garage); const h1 = el('div', 'o-row'); h1.append(el('h4', '', 'รถของฉัน'), fix); side.append(h1, cars);
    // สนาม
    side.append(el('h4', '', m.host ? 'สนาม' : `สนาม: ${T.name}`)); if (m.host) { const g = el('div', 'o-tracks'); TRACKS.forEach((t, i) => { const b = btn('', '', () => net.setCfg({ tr: i })); b.style.setProperty('--img', pic(t)); b.setAttribute('aria-pressed', i === m.cfg.tr); b.append(el('b', '', t.name)); g.append(b); }); side.append(g); } else { const v = el('div', 'o-pic'); v.style.setProperty('--img', pic(T)); side.append(v); }
    const lv = byId(LEVELS, m.cfg.lv); if (m.host) { const t = el('button', 'tog'); t.setAttribute('role', 'switch'); t.setAttribute('aria-checked', m.cfg.bots); t.append(el('span', '', 'เติมคอมให้ครบ 6 คัน'), el('i')); t.onclick = () => { A.play('tap'); net.setCfg({ bots: !m.cfg.bots }); }; side.append(t); if (m.cfg.bots) side.append(seg('ความโหดของคอม', LEVELS.map(l => [l.id, l.name]), m.cfg.lv, k => net.setCfg({ lv: k }))); } else side.append(el('p', 'o-sub', m.cfg.bots ? `เติมคอมให้ครบ 6 คัน ระดับ${lv.name}` : 'แข่งกันเองล้วน ไม่มีคอม'));
    // ปุ่มหลัก
    const others = m.ps.filter(p => !p.me), not = others.filter(p => !p.ready || p.st !== 'room').length, busy = others.some(p => p.st === 'race' || p.st === 'load'), f = el('div', 'o-go'); if (m.note) f.append(el('p', 'warn', m.note));
    if (m.host) { f.append(el('p', 'o-sub', !others.length ? 'ยังไม่มีเพื่อนในห้อง ชวนให้เปิดลิงก์เกมแล้วกด "เล่นกับเพื่อน"' : busy ? 'เพื่อนบางคนยังแข่งไม่จบ' : not ? `ยังไม่พร้อม ${not} คน` : 'ทุกคนพร้อมแล้ว')); const b = btn('ออกตัว', 'big', () => net.start()); b.disabled = !others.length && !m.cfg.bots || busy; f.append(b); if (!others.length) f.append(invite()); }
    else { f.append(el('p', 'o-sub', busy && m.ps.some(p => p.host && p.st !== 'room') ? 'รอบนี้ยังแข่งไม่จบ รอรอบหน้า' : me?.ready ? 'รอหัวหน้าห้องกดออกตัว' : 'กดพร้อมเมื่อเลือกรถเสร็จ')); const b = btn(me?.ready ? 'ยกเลิกพร้อม' : 'พร้อมแล้ว', me?.ready ? 'big wait' : 'big', () => { net.status('room', !me?.ready); render(); }); f.append(b); }
    side.append(f); return [road, side];
  }
  function model() { const r = net.state === 'room'; return { s: net.state, w: net.why, b: net.busy, note: note || net.err || (net.state === 'lobby' && net.why === 'cut' ? 'หลุดจากห้อง เข้าใหม่ได้เลย' : ''), rooms: r ? 0 : net.rooms(), around: r ? 0 : net.around(), ps: r ? net.players() : 0, cfg: r ? net.cfg : 0, host: r && net.isHost(), car: r ? [G.cur, G.cars.map(packCar)] : 0 }; }
  let was = 0;
  function render() {
    if (document.body.dataset.screen !== 'online') { sig = ''; return; } const m = model(), s = JSON.stringify(m); if (s === sig) return; const f = document.activeElement, key = f && body.contains(f) ? [...body.querySelectorAll('button,input')].indexOf(f) : -1, typing = f?.id === 'o-nick', keep = m.s === sigState ? body.scrollTop : 0; if (typing && m.s === 'lobby') { const L = viewLobby(m); body.children[1]?.replaceWith(L[1]); sig = s; return; }
    sig = s; sigState = m.s; const inRoom = m.s === 'room', host = inRoom && m.ps.find(p => p.host); head.querySelector('h2').textContent = inRoom ? (host ? `ห้องของ${host.name}` : 'ห้องแข่ง') : 'เล่นกับเพื่อน'; head.querySelector('.back').textContent = inRoom ? 'ออกจากห้อง' : 'กลับอู่'; body.className = 'o-body ' + (inRoom ? 'room' : m.s === 'lobby' ? 'lobby' : 'off');
    body.replaceChildren(...(inRoom ? viewRoom(m) : m.s === 'lobby' ? viewLobby(m) : viewOff())); body.scrollTop = keep; if (key >= 0) body.querySelectorAll('button,input')[key]?.focus({ preventScroll: true });
    const n = inRoom ? m.ps.length : 0; if (inRoom && was && n > was) A.play('crate'); was = n;
  }
  let sigState = '';
  return { render, clear: () => { note = ''; sig = ''; } };
}
