// รวมการบังคับจากคีย์บอร์ด จอยเกม และจอยบนจอสัมผัส
const K = new Set(), clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const MAP = { left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'], gas: ['ArrowUp', 'KeyW'], brake: ['ArrowDown', 'KeyS'], drift: ['Space', 'ShiftLeft', 'ShiftRight'], fire: ['KeyJ', 'KeyZ'], trap: ['KeyK', 'KeyX'], power: ['KeyL', 'KeyC'], back: ['KeyB', 'KeyQ'] };
export const I = { steer: 0, gas: 0, brake: 0, drift: false, fire: false, trap: false, power: false, back: false, any: false };
export const T = { on: false, x: 0, y: 0, fire: false, trap: false, power: false, drift: false }; // จอสัมผัส
let kx = 0, tap = {}, auto = false; const hit = n => MAP[n].some(k => K.has(k));
export const setAuto = v => { auto = v; };
export function bind(o) {
  addEventListener('keydown', e => { if (!o.active()) return; if (e.code === 'Escape' || e.code === 'KeyP') { o.pause(); e.preventDefault(); return; } if (e.code === 'KeyR' && !e.repeat) o.reset(); if (Object.values(MAP).some(l => l.includes(e.code))) { K.add(e.code); tap.any = 1; e.preventDefault(); } if (e.code === 'Enter') tap.any = 1; });
  addEventListener('keyup', e => K.delete(e.code)); addEventListener('blur', () => { K.clear(); clear(); });
  const el = o.stick, kn = o.knob; let id = null, bx = 0, by = 0, R = 52;
  el.addEventListener('pointerdown', e => { if (id !== null || e.pointerType === 'mouse' && e.button) return; T.on = true; id = e.pointerId; el.setPointerCapture?.(id); const r = el.getBoundingClientRect(); R = Math.min(60, r.width * .2); bx = clamp(e.clientX, r.left + R + 6, r.right - R); by = clamp(e.clientY, r.top + R, r.bottom - R - 6); kn.style.setProperty('--x', bx - r.left + 'px'); kn.style.setProperty('--y', by - r.top + 'px'); kn.classList.add('on'); move(e); tap.any = 1; });
  const move = e => { if (e.pointerId !== id) return; let x = (e.clientX - bx) / R, y = (e.clientY - by) / R; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } T.x = x; T.y = y; kn.style.setProperty('--dx', x * R * .72 + 'px'); kn.style.setProperty('--dy', y * R * .72 + 'px'); };
  const end = e => { if (e.pointerId !== id) return; id = null; T.x = T.y = 0; kn.style.setProperty('--dx', '0px'); kn.style.setProperty('--dy', '0px'); kn.classList.remove('on'); }; el.addEventListener('pointermove', move); el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end); el.addEventListener('lostpointercapture', end);
  for (const b of o.buttons) { const n = b.dataset.act, off = () => { T[n] = false; b.classList.remove('down'); }; b.addEventListener('pointerdown', e => { e.preventDefault(); T[n] = true; tap[n] = 1; tap.any = 1; b.classList.add('down'); b.setPointerCapture?.(e.pointerId); }); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off); b.addEventListener('contextmenu', e => e.preventDefault()); }
  function clear() { id = null; T.x = T.y = 0; T.fire = T.trap = T.power = T.drift = false; } o.clear = clear;
}
export function poll(dt) {
  const kb = (hit('right') ? 1 : 0) - (hit('left') ? 1 : 0); kx += clamp(kb - kx, -dt * (kb ? 7.5 : 11), dt * (kb ? 7.5 : 11)); if (kb && Math.sign(kx) === -kb) kx = 0;
  let gx = 0, gg = 0, gb = 0, G = {}; for (const p of navigator.getGamepads?.() || []) { if (!p || !p.connected) continue; const b = i => !!p.buttons[i]?.pressed; gx = Math.abs(p.axes[0]) > .12 ? p.axes[0] : (b(15) ? 1 : 0) - (b(14) ? 1 : 0); gg = Math.max(p.buttons[7]?.value || 0, b(0) ? 1 : 0); gb = p.buttons[6]?.value || 0; G = { drift: b(5) || b(4), fire: b(2), trap: b(1), power: b(3), back: b(10) }; if (gg) tap.any = 1; break; }
  const tx = Math.sign(T.x) * Math.max(0, Math.abs(T.x) - .08) / .92; I.steer = clamp(kx + gx + Math.sign(tx) * Math.abs(tx) ** 1.25, -1, 1); I.brake = hit('brake') || gb > .2 || T.y > .74 && Math.abs(T.x) < .62 ? 1 : 0; I.gas = I.brake ? 0 : hit('gas') || gg || auto || T.y < -.35 ? 1 : 0;
  I.drift = hit('drift') || T.drift || !!G.drift; I.fire = hit('fire') || T.fire || !!G.fire; I.trap = hit('trap') || T.trap || !!G.trap || !!tap.trap; I.power = hit('power') || T.power || !!G.power || !!tap.power; I.back = hit('back') || !!G.back; I.any = !!tap.any; tap = {}; return I;
}
