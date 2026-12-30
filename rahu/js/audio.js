// เสียงสังเคราะห์สดทั้งหมด: ระนาด กลอง ฉิ่ง เบส และเสียงการต่อสู้
'use strict';
const Snd = (() => {
  let ac, out, mus, fx, timer = 0, next = 0, step = 0, theme = -1, nb; const S = { music: true, sfx: true };
  const PENT = [0, 2, 4, 7, 9], MIN = [0, 3, 5, 7, 10];
  const hz = m => 440 * Math.pow(2, (m - 69) / 12), deg = (n, root, sc) => hz(root + sc[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5));
  S.wake = () => { if (!ac) { const X = window.AudioContext || window.webkitAudioContext; if (!X) return; try { ac = new X(); } catch (e) { return; } out = ac.createDynamicsCompressor(); out.threshold.value = -15; out.connect(ac.destination); mus = ac.createGain(); fx = ac.createGain(); fx.gain.value = .85; mus.gain.value = 0; mus.connect(out); fx.connect(out); S.sync(); } if (ac.state === 'suspended') ac.resume().catch(() => {}); };
  S.sync = () => { if (!ac) return; mus.gain.setTargetAtTime(S.music ? .32 : 0, ac.currentTime, .2); if (!timer) { next = ac.currentTime + .1; timer = setInterval(tick, 80); } };
  S.sleep = on => { if (ac) (on ? ac.suspend() : ac.resume()).catch(() => {}); };
  S.duck = v => { if (ac && S.music) mus.gain.setTargetAtTime(v, ac.currentTime, .06); };
  function tone(f, t, len, v, type, to, end) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (end) o.frequency.exponentialRampToValueAtTime(end, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.exponentialRampToValueAtTime(.0004, t + len); o.connect(g).connect(to); o.start(t); o.stop(t + len + .02); }
  function noise(t, len, v, f, q, to, type = 'bandpass', end) { if (!nb) { nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; s.loop = true; b.type = type; b.frequency.setValueAtTime(f, t); if (end) b.frequency.exponentialRampToValueAtTime(end, t + len); b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0004, t + len); s.connect(b).connect(g).connect(to); s.start(t, Math.random() * .5); s.stop(t + len); }
  const ranat = (f, t, v, to) => { tone(f, t, .42, v, 'triangle', to); tone(f * 2.76, t, .1, v * .3, 'sine', to); noise(t, .02, v * .4, 2600, 1.2, to); };
  const bass = (f, t, len, v, to) => { const o = ac.createOscillator(), b = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = f; b.type = 'lowpass'; b.frequency.setValueAtTime(900, t); b.frequency.exponentialRampToValueAtTime(180, t + len); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(b).connect(g).connect(to); o.start(t); o.stop(t + len + .02); };
  // ทำนองแต่งใหม่ ตัวเลข = ลำดับโน้ตในบันไดเสียงห้าเสียง
  const T = [
    { b: 138, r: 57, s: MIN, m: '5.67.5.4 5.7.8.7. 9.87.5.7 5.4.2... 5.67.5.4 8.7.9.8. 7.54.2.4 5.......', k: 'x..x..x.x..x.xx.', n: '....x.......x..x' },
    { b: 126, r: 62, s: PENT, m: '7..8.7.5 4..5.7.. 9..8.7.8 7....... 5..7.5.4 2..4.5.. 7.8.5.4. 5.......', k: 'x.....x.x.x.....', n: '....x.......x...' },
    { b: 112, r: 52, s: MIN, m: '5...7... 8.7.5... 4...5.7. 5....... 5...8... 9.8.7.5. 4.5.4.2. 0.......', k: 'x...x.x.x...x...', n: '....x..x....x...' },
    { b: 152, r: 55, s: PENT, m: '5.5.75.8 .8.7.5.7 9.9.89.7 .5.4.5.. 5.5.75.8 .9.10.9. 8.7.5.7. 5.5.5...', k: 'x.x.x.x.x.x.x.xx', n: '....x.......x...' },
    { b: 120, r: 59, s: MIN, m: '10...9.8 ....7... 8...7.5 ....4... 5...7.8 ....9... 8.7.5.4. 5.......', k: 'x.......x..x....', n: '....x.......x.x.' },
    { b: 132, r: 54, s: MIN, m: '5.4.5.7. ..5.7.8. 7.5.4.2. ..4.5... 8.7.8.9. ..8.7.5. 4.5.7.4. 5.......', k: 'x..x..x...x.x...', n: '......x.......x.' },
    { b: 146, r: 50, s: MIN, m: '5.5.8.5. 5.5.9.8. 5.5.8.5. 4.4.2.4. 5.5.8.5. 10.9.8.7 8.7.5.4. 5...5...', k: 'x.xxx.x.x.xxx.xx', n: '....x.......x...' },
    { b: 96, r: 57, s: MIN, m: '5.....7. 8...7... 5.....4. 2....... 4.....5. 7...5... 4..5..2. 0.......', k: 'x.........x.....', n: '................' },
  ].map(t => { const m = []; for (const w of t.m.split(' ')) { const a = w.replace(/10/g, 'A').split(''); for (let i = 0; i < 8; i++) m.push(a[i] === 'A' ? 10 : a[i] === '.' || a[i] === undefined ? null : +a[i]); } return Object.assign(t, { m }); });
  const WALK = [0, 0, -2, -1, 0, 1, -2, -1];
  S.play = i => { if (i === theme) return; theme = i; step = 0; if (ac) next = Math.max(next, ac.currentTime + .08); };
  function tick() {
    if (!ac || ac.state !== 'running' || theme < 0) return; const th = T[theme], d = 60 / th.b / 4; if (next < ac.currentTime - .4) next = ac.currentTime + .05;
    while (next < ac.currentTime + .22) {
      if (S.music) {
        const s = step % 128, h = s >> 1, bar = s >> 4, n = s % 2 === 0 ? th.m[h] : null, rep = (step >> 7) % 2, k = s % 16;
        if (n !== null && n !== undefined) { ranat(deg(n, th.r + 12, th.s), next, .3, mus); if (rep) ranat(deg(n + 2, th.r + 12, th.s), next + d, .13, mus); }
        if (k % 4 === 0 || (k % 4 === 3 && theme !== 7)) bass(deg(WALK[bar], th.r - 24, th.s), next, d * 1.9, theme === 7 ? .14 : .26, mus);
        if (th.k[k] === 'x') { tone(150, next, .16, .5, 'sine', mus, 44); }
        if (th.n[k] === 'x') { noise(next, .13, .34, 1900, .8, mus); tone(240, next, .09, .2, 'triangle', mus, 130); }
        if (k % 4 === 2 && theme !== 7) noise(next, .04, .1, 8200, 1, mus, 'highpass');
        if (s === 0) { tone(1480, next, 1.3, .06, 'sine', mus); tone(2210, next, 1, .04, 'sine', mus); }
      }
      next += d; step++;
    }
  }
  const go = f => (...a) => { if (!S.sfx || !ac || ac.state !== 'running') return; f(ac.currentTime + .003, ...a); };
  const X = {
    light: t => noise(t, .09, .22, 1500, .8, fx, 'bandpass', 3200), heavy: t => noise(t, .16, .34, 800, .7, fx, 'bandpass', 2400), whoosh: t => noise(t, .24, .34, 500, .8, fx, 'bandpass', 2800),
    hitL: t => { noise(t, .08, .7, 1700, .7, fx); tone(260, t, .09, .5, 'square', fx, 90); }, hitH: t => { noise(t, .17, .95, 900, .5, fx); tone(170, t, .2, .8, 'square', fx, 42); tone(90, t, .24, .8, 'sine', fx, 34); },
    block: t => { noise(t, .06, .4, 3300, 2, fx); tone(620, t, .07, .2, 'square', fx, 380); }, jump: t => tone(210, t, .12, .14, 'triangle', fx, 420), land: t => noise(t, .08, .26, 300, .8, fx),
    fire: t => { noise(t, .42, .6, 500, .5, fx, 'bandpass', 1900); tone(120, t, .3, .3, 'sawtooth', fx, 60); }, ice: t => { for (let i = 0; i < 4; i++) tone(2300 + i * 520, t + i * .03, .22, .12, 'triangle', fx); noise(t, .14, .3, 5200, 1, fx); }, bell: t => { for (const [m, v] of [[1, .4], [2.4, .22], [3.9, .13], [5.4, .07]]) tone(196 * m, t, 1.5 / m + .3, v, 'sine', fx); noise(t, .04, .4, 1200, .8, fx); },
    engine: t => { for (let i = 0; i < 5; i++) tone(74 + i * 13, t + i * .045, .06, .4, 'sawtooth', fx, 58); noise(t, .3, .26, 420, .8, fx); }, whip: t => { noise(t, .16, .24, 900, .9, fx, 'bandpass', 5200); noise(t + .15, .05, .7, 4200, .8, fx); }, shadow: t => { tone(320, t, .36, .26, 'sine', fx, 70); tone(334, t, .36, .2, 'sine', fx, 66); }, roar: t => { tone(110, t, .5, .44, 'sawtooth', fx, 48); noise(t, .45, .5, 320, .8, fx); },
    super: t => { tone(180, t, .7, .3, 'sawtooth', fx, 900); for (let i = 0; i < 6; i++) ranat(deg(5 + i, 69, PENT), t + i * .05, .3, fx); tone(1560, t + .3, 1.2, .1, 'sine', fx); }, ko: t => { X.hitH(t); X.bell(t + .02); tone(70, t, 1.1, .9, 'sine', fx, 26); }, throw: t => { X.hitH(t); X.land(t + .02); },
    tick: t => ranat(deg(7, 62, PENT), t, .16, fx), ok: t => { ranat(deg(7, 62, PENT), t, .26, fx); ranat(deg(9, 62, PENT), t + .06, .26, fx); }, no: t => ranat(deg(2, 62, PENT), t, .2, fx), gong: t => X.bell(t), type: t => noise(t, .015, .1, 2400, 2, fx), win: t => [5, 7, 8, 10, 12].forEach((n, i) => ranat(deg(n, 62, PENT), t + i * .11, .34, fx)),
  };
  S.fx = n => { if (X[n] && (!S.tap || S.tap(n))) go(X[n])(); };
  return S;
})();
