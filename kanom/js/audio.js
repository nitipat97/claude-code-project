// เสียงสังเคราะห์สด: ระนาด ฉิ่ง กลอง เหมียว
(function (root) {
  'use strict';
  let ac, out, mus, fx, timer, nextT = 0, step = 0;
  const A = { sfx: true, music: true };
  const SC = [0, 2, 4, 7, 9]; // เพนทาโทนิก
  const hz = n => 261.63 * Math.pow(2, (SC[(n % 5 + 5) % 5] + 12 * Math.floor(n / 5)) / 12);
  A.wake = () => {
    if (!ac) {
      const X = root.AudioContext || root.webkitAudioContext; if (!X) return;
      try { ac = new X(); } catch (e) { return; }
      out = ac.createDynamicsCompressor(); out.threshold.value = -14; out.connect(ac.destination);
      fx = ac.createGain(); fx.gain.value = .8; fx.connect(out); mus = ac.createGain(); mus.gain.value = 0; mus.connect(out);
      A.sync();
    }
    if (ac.state === 'suspended') ac.resume().catch(() => { });
  };
  A.sync = () => { if (!ac) return; mus.gain.setTargetAtTime(A.music ? .3 : 0, ac.currentTime, .25); if (A.music && !timer) { nextT = ac.currentTime + .1; timer = setInterval(tick, 90); } if (!A.music && timer) { clearInterval(timer); timer = 0; } };
  A.sleep = on => { if (!ac) return; if (on) ac.suspend().catch(() => { }); else ac.resume().catch(() => { }); };
  function tone(f, t, len, vol, type, to, end) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (end) o.frequency.exponentialRampToValueAtTime(end, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .004); g.gain.exponentialRampToValueAtTime(.0004, t + len); o.connect(g).connect(to); o.start(t); o.stop(t + len + .02); }
  let nb; const noise = (t, len, vol, f, q, to) => { if (!nb) { nb = ac.createBuffer(1, ac.sampleRate * .5, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0004, t + len); s.connect(b).connect(g).connect(to); s.start(t); s.stop(t + len); };
  const ranat = (n, t, v, to) => { const f = hz(n); tone(f, t, .5, v, 'sine', to); tone(f * 2.76, t, .12, v * .32, 'sine', to); tone(f * 5.4, t, .05, v * .16, 'sine', to); noise(t, .025, v * .5, 2300, 1.2, to); };
  const TUNE = ['5 . 7 8 . 7 5 .', '4 . 5 7 . 5 4 .', '2 . 4 5 . 7 5 4', '5 . . . 3 4 5 .', '7 . 8 9 . 8 7 .', '10 . 9 7 . 8 7 5', '4 . 5 7 5 4 2 .', '5 . . . . . . .'].join(' ').split(' ');
  const BASS = [0, 0, -1, 0, 2, 2, -1, 0];
  function tick() {
    if (!ac || ac.state !== 'running') return; const d = .215; if (nextT < ac.currentTime - .5) nextT = ac.currentTime + .05;
    while (nextT < ac.currentTime + .25) {
      const s = step % 64, bar = s >> 3, n = TUNE[s], v = (step >> 6) % 2;
      if (n !== '.') { ranat(+n, nextT, .26, mus); if (v && s % 4 === 0) ranat(+n - 5, nextT + d / 2, .13, mus); if (v && s % 8 === 5) { ranat(+n, nextT + d / 2, .1, mus); } }
      if (s % 8 === 0) { tone(hz(BASS[bar] - 5), nextT, .7, .26, 'triangle', mus); tone(120, nextT, .16, .3, 'sine', mus, 60); }
      if (s % 8 === 4) { tone(210, nextT, .09, .14, 'sine', mus, 130); tone(2350, nextT, .5, .035, 'sine', mus); tone(3320, nextT, .4, .025, 'sine', mus); }
      if (s % 8 === 0 && s) noise(nextT, .05, .06, 5200, 2, mus);
      nextT += d; step++;
    }
  }
  const go = f => (...a) => { if (!A.sfx || !ac || ac.state !== 'running') return; f(ac.currentTime + .005, ...a); };
  A.pick = go(t => ranat(7, t, .22, fx));
  A.drop = go((t, n) => { noise(t, .07, .5, 420, 1.1, fx); tone(170, t, .12, .5, 'sine', fx, 90); ranat(3 + n % 3, t, .25, fx); });
  A.back = go(t => tone(240, t, .14, .16, 'triangle', fx, 150));
  A.clear = go((t, n, combo) => { const b = 5 + Math.min(combo, 9); for (let i = 0; i < 4 + n * 2; i++) ranat(b + i, t + i * .052, .36, fx); if (n > 1) { tone(2350, t + .05, 1.1, .1, 'sine', fx); tone(3330, t + .05, .9, .07, 'sine', fx); } noise(t, .18, .22, 1800, .7, fx); });
  A.leaf = go(t => { noise(t, .16, .3, 3200, .8, fx); noise(t + .07, .12, .2, 4600, .8, fx); });
  A.perfect = go(t => { [5, 7, 9, 10, 12, 14, 15].forEach((n, i) => ranat(n, t + i * .08, .4, fx)); tone(130, t, 2.2, .4, 'sine', fx, 124); tone(262, t, 1.8, .16, 'sine', fx); });
  A.meow = go((t, up) => { const o = ac.createOscillator(), b = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; const p = up ? 1.25 : 1; o.frequency.setValueAtTime(480 * p, t); o.frequency.linearRampToValueAtTime(760 * p, t + .13); o.frequency.linearRampToValueAtTime(420 * p, t + .46); b.type = 'bandpass'; b.Q.value = 3.2; b.frequency.setValueAtTime(800, t); b.frequency.linearRampToValueAtTime(1900, t + .16); b.frequency.linearRampToValueAtTime(700, t + .46); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.3, t + .06); g.gain.setValueAtTime(.3, t + .22); g.gain.linearRampToValueAtTime(0, t + .5); o.connect(b).connect(g).connect(fx); o.start(t); o.stop(t + .52); });
  A.munch = go(t => { for (let i = 0; i < 5; i++) { noise(t + i * .13, .07, .34, 900 + i % 2 * 500, 1.4, fx); } });
  A.win = go(t => { [5, 7, 8, 10, 8, 10, 12, 15].forEach((n, i) => { ranat(n, t + i * .12, .4, fx); ranat(n - 5, t + i * .12, .2, fx); }); });
  A.star = go((t, i) => { ranat(10 + i * 2, t, .4, fx); tone(2350 + i * 300, t, .6, .06, 'sine', fx); });
  A.over = go(t => [8, 7, 5, 4, 2, 0].forEach((n, i) => ranat(n, t + i * .15, .34, fx)));
  A.click = go(t => ranat(5, t, .2, fx));
  root.Sound = A;
})(self);
