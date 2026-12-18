/* Space Crayon sounds: every sound is made live with Web Audio, so there are no sound files.
   Browsers only allow sound after the first click, tap or key press on the page.
   SpaceSound.set({ on, vol, music }) changes the settings; the other functions play one sound. */
(function (G) {
'use strict';
let ac = null, out, sfx, music, echo, noiseBuf, engine = null, ambOn = false;
const st = { on: true, vol: 0.7, music: true };

function init() {
  if (ac) return true;
  const AC = G.AudioContext || G.webkitAudioContext; if (!AC) return false;
  ac = new AC();
  const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
  out = ac.createGain(); out.gain.value = 0; comp.connect(out); out.connect(ac.destination);
  sfx = ac.createGain(); sfx.connect(comp);
  music = ac.createGain(); music.gain.value = 0; music.connect(comp);
  /* a soft space echo: three fixed repeats, no feedback loop (a loop can ring forever in some browsers) */
  const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400; lp.Q.value = 0.5; lp.connect(comp);
  echo = ac.createGain(); echo.gain.value = 0.5;
  [[0.33, 0.38], [0.66, 0.14], [0.99, 0.05]].forEach(([dt, g]) => { const d = ac.createDelay(1), v = ac.createGain(); d.delayTime.value = dt; v.gain.value = g; echo.connect(d); d.connect(v); v.connect(lp); });
  noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
  const ch = noiseBuf.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
  return true;
}
function apply() {
  if (!ac) return; const t = ac.currentTime;
  out.gain.setTargetAtTime(st.on ? st.vol : 0, t, 0.05);
  music.gain.setTargetAtTime(st.music ? 0.55 : 0, t, 0.4);
  if (st.on && st.music && ac.state === 'running') ambient();
}
function unlock() {
  if (!st.on || !init()) return;
  if (ac.state === 'suspended') ac.resume().then(apply); else apply();
}
['pointerdown', 'keydown', 'touchstart'].forEach(e => addEventListener(e, unlock, { passive: true }));
const ready = () => st.on && ac && ac.state === 'running';

function chain(o) {
  const g = ac.createGain(); let n = g;
  if (o.pan) { const p = ac.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, o.pan)); g.connect(p); n = p; }
  n.connect(o.bus || sfx); if (o.echo) n.connect(echo);
  return g;
}
function shape(v, t, o) {
  const a = o.a || 0.01, dur = o.dur || 0.1, rel = o.rel || 0.1;
  v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(o.peak || 0.3, t + a); v.gain.setTargetAtTime(0.0001, t + a + dur, rel);
  return t + a + dur + rel * 6;
}
function tone(o) {
  if (!ready()) return;
  const t = ac.currentTime + (o.t || 0), osc = ac.createOscillator(), v = ac.createGain();
  osc.type = o.type || 'sine'; osc.frequency.setValueAtTime(o.f, t);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + (o.slide || (o.a || 0.01) + (o.dur || 0.1)));
  osc.connect(v); v.connect(chain(o)); osc.start(t); osc.stop(shape(v, t, o));
}
function noise(o) {
  if (!ready()) return;
  const t = ac.currentTime + (o.t || 0), src = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain();
  src.buffer = noiseBuf; src.loop = true;
  f.type = o.ft || 'bandpass'; f.Q.value = o.q || 1; f.frequency.setValueAtTime(o.f, t);
  if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + (o.slide || (o.a || 0.01) + (o.dur || 0.1)));
  src.connect(f); f.connect(v); v.connect(chain(o)); src.start(t, Math.random() * 1.5); src.stop(shape(v, t, o));
}

/* calm background: a slow chord with a drifting filter, plus the odd twinkle */
function ambient() {
  if (ambOn) return; ambOn = true;
  const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500; lp.Q.value = 0.7; lp.connect(music);
  const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 0.05; lg.gain.value = 260; lfo.connect(lg); lg.connect(lp.frequency); lfo.start();
  [110, 164.81, 220, 261.63, 329.63].forEach((f, i) => [0, 4].forEach(dt => {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = i % 2 ? 'triangle' : 'sine'; o.frequency.value = f; o.detune.value = dt + (i - 2) * 1.5; g.gain.value = 0.035;
    o.connect(g); g.connect(lp); o.start();
  }));
  const notes = [880, 1046.5, 1174.66, 1318.51, 1567.98, 1760];
  (function twinkle() {
    if (ready() && st.music) tone({ f: notes[(Math.random() * notes.length) | 0], peak: 0.05, a: 0.02, dur: 0.05, rel: 0.6, bus: music, echo: true, pan: Math.random() * 1.6 - 0.8 });
    setTimeout(twinkle, 2500 + Math.random() * 4000);
  })();
}

const SpaceSound = {
  set(o) { Object.assign(st, o); if (st.on) unlock(); else apply(); },
  /* a new ship joins: quick rising sparkle, whoosh and a low boom (short notes, no echo, so no long ringing beep) */
  join() {
    [392, 523.25, 659.25, 783.99].forEach((f, i) => tone({ f, type: 'triangle', t: i * 0.06, a: 0.01, peak: 0.07, dur: 0.05, rel: 0.07 }));
    noise({ f: 300, to: 5000, q: 0.8, a: 0.25, peak: 0.22, dur: 0.3, rel: 0.15 });
    tone({ f: 110, to: 40, peak: 0.5, dur: 0.25, rel: 0.15, slide: 0.5 });
  },
  pop(pan) { tone({ f: 220, to: 1200, a: 0.005, peak: 0.25, dur: 0.08, rel: 0.08, pan, slide: 0.12 }); tone({ f: 1567.98, type: 'triangle', t: 0.08, peak: 0.08, dur: 0.1, rel: 0.3, pan, echo: true }); },
  bonk(pan) { tone({ f: 330, to: 110, type: 'triangle', peak: 0.28, dur: 0.08, rel: 0.08, pan, slide: 0.2 }); noise({ f: 900, ft: 'lowpass', peak: 0.2, dur: 0.04, rel: 0.05, pan }); },
  meteor(pan) { noise({ f: 4000, to: 500, q: 2, a: 0.05, peak: 0.09, dur: 0.4, rel: 0.2, pan, slide: 0.6 }); },
  shower() { noise({ f: 200, to: 3000, q: 0.7, a: 1.2, peak: 0.18, dur: 0.5, rel: 0.6 }); tone({ f: 880, to: 440, a: 0.05, peak: 0.07, dur: 1, rel: 0.5, echo: true, slide: 1.5 }); },
  flare() { noise({ f: 90, ft: 'lowpass', a: 1, peak: 0.5, dur: 1.5, rel: 0.8 }); [55, 55.8].forEach(f => tone({ f, type: 'sawtooth', a: 1, peak: 0.07, dur: 1.6, rel: 0.6 })); },
  wave() { noise({ f: 150, to: 2500, q: 0.6, a: 0.08, peak: 0.4, dur: 0.7, rel: 0.8, slide: 1.2 }); tone({ f: 80, to: 35, peak: 0.5, dur: 0.4, rel: 0.5, slide: 1 }); },
  hole() { tone({ f: 42, a: 1.5, peak: 0.6, dur: 7.5, rel: 0.6 }); tone({ f: 63.5, type: 'triangle', a: 2, peak: 0.1, dur: 7, rel: 0.6 }); noise({ f: 120, to: 400, ft: 'lowpass', a: 2, peak: 0.25, dur: 6.5, rel: 0.8, slide: 8 }); },
  suck(pan) { tone({ f: 900, to: 60, a: 0.02, peak: 0.2, dur: 0.5, rel: 0.2, pan, slide: 0.7 }); },
  close() { tone({ f: 60, to: 200, peak: 0.5, dur: 0.2, rel: 0.3, slide: 0.3 }); noise({ f: 2000, to: 200, ft: 'lowpass', peak: 0.3, dur: 0.1, rel: 0.3, slide: 0.4 }); },
  shutter() { noise({ f: 3000, ft: 'highpass', peak: 0.35, dur: 0.02, rel: 0.03 }); noise({ f: 1800, ft: 'highpass', t: 0.07, peak: 0.25, dur: 0.02, rel: 0.04 }); },
  chime() { tone({ f: 659.25, type: 'triangle', peak: 0.09, dur: 0.04, rel: 0.06 }); tone({ f: 880, type: 'triangle', t: 0.09, peak: 0.09, dur: 0.04, rel: 0.07 }); },
  ding(pan) { tone({ f: 987.77, type: 'triangle', peak: 0.05, dur: 0.04, rel: 0.12, pan }); },
  leave(pan) { tone({ f: 660, to: 220, peak: 0.1, dur: 0.3, rel: 0.2, pan, slide: 0.4 }); },
  /* rocket rumble that grows with the number of players pressing a direction */
  engine(n) {
    if (!ready()) return;
    if (!engine) {
      const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
      src.buffer = noiseBuf; src.loop = true; f.type = 'lowpass'; f.frequency.value = 380; g.gain.value = 0;
      src.connect(f); f.connect(g); g.connect(sfx); src.start(); engine = g;
    }
    engine.gain.setTargetAtTime(Math.min(0.22, n * 0.08), ac.currentTime, 0.08);
  }
};
G.SpaceSound = SpaceSound;
})(window);
