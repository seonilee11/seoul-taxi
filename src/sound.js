// 6단계: 힉스필드 효과음 5종. 게임과 영상 제작이 같은 코드를 쓴다
import engine from './assets/sfx_engine.mp3'; import tyre from './assets/sfx_tyre.mp3'; import city from './assets/sfx_city.mp3'; import splash from './assets/sfx_splash.mp3'; import pass from './assets/sfx_pass.mp3';
const LOOP = { engine: 4.3, tyre: 3.8, city: 4.1 }, GEAR = [0, 4.6, 9.4, 15, 25], PEAK = 0.712;
export async function makeSound(ac, dest = ac.destination) {
  const buf = {}; await Promise.all(Object.entries({ engine, tyre, city, splash, pass }).map(async ([k, b]) => { buf[k] = await ac.decodeAudioData(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }));
  const limit = ac.createDynamicsCompressor(); limit.threshold.value = -9; limit.ratio.value = 6; limit.attack.value = 0.004; limit.release.value = 0.18; const out = ac.createGain(); out.gain.value = 0; out.connect(limit); const post = ac.createGain(); post.gain.value = 1.12; limit.connect(post); post.connect(dest);
  const bus = {}; for (const k of ['engine', 'tyre', 'city', 'hit']) { bus[k] = ac.createGain(); const g = ac.createGain(); g.gain.value = { engine: 0.36, tyre: 0.5, city: 0.42, hit: 2.1 }[k]; bus[k].connect(g); g.connect(out); }
  const L = {}; for (const [k, T] of Object.entries(LOOP)) { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf[k]; s.loop = true; s.loopStart = 0.15; s.loopEnd = 0.15 + T; g.gain.value = 0; s.connect(g); g.connect(bus[k]); s.start(0, 0.15); L[k] = { s, g }; }
  const shot = (k, at, gain, rate, p0, p1) => { const s = ac.createBufferSource(), g = ac.createGain(), p = ac.createStereoPanner(); s.buffer = buf[k]; s.playbackRate.value = rate; g.gain.value = gain; p.pan.setValueAtTime(p0, at); p.pan.linearRampToValueAtTime(p1, at + 1.2 / rate); s.connect(g); g.connect(p); p.connect(bus.hit); s.start(at); };
  const armed = new WeakMap();
  return {
    out, bus,
    // v 속도(m/s), gas 1 가속 / 0 유지 / -1 감속, s 위치, x 차로, cars 주변 차, near 포장마차 거리
    update(at, { v, gas, s, x, cars }) {
      let i = 0; while (i < 3 && v > GEAR[i + 1]) i++; const f = (v - GEAR[i]) / (GEAR[i + 1] - GEAR[i]);
      const set = (p, val, tc) => p.setTargetAtTime(val, at, tc);
      set(L.engine.s.playbackRate, 0.62 + (i ? 0.2 : 0) + f * (i ? 0.42 : 0.6) + (gas > 0 ? 0.06 : 0), 0.09); set(L.engine.g.gain, (gas > 0 ? 1 : gas < 0 ? 0.42 : 0.7) * (0.6 + 0.4 * Math.min(1, v / 8)), 0.1);
      set(L.tyre.s.playbackRate, 0.84 + 0.2 * Math.min(1.5, v / 14), 0.1); set(L.tyre.g.gain, Math.pow(Math.min(1.4, v / 14), 1.4), 0.12);
      set(L.city.g.gain, 0.62 + 0.75 * Math.exp(-(((s - 408) / 20) ** 2)), 0.3);
      for (const c of cars) if (c.s != null) {
        const ds = c.s - s, rel = v - (c.x > 0 ? c.v : -c.v), big = c.m.userData.bus, rate = (big ? 0.74 : 1) * Math.min(1.3, 0.8 + rel / 60), eta = rel > 1.5 ? ds / rel : 99;
        if (ds > 3 && eta > PEAK / rate) armed.set(c, 1); else if (armed.get(c) && ds > 0 && eta <= PEAK / rate) { armed.set(c, 0); const side = Math.sign(c.x - x), d = Math.abs(c.x - x); shot('pass', at, (big ? 1.1 : 0.85) * Math.min(1, 3.4 / Math.max(d, 2)) * Math.min(1, 0.35 + rel / 24), rate, side * 0.25, side * 0.9); }
      }
    },
    bump(at, k) { const o = ac.createOscillator(), g = ac.createGain(), n = ac.createBufferSource(), ng = ac.createGain(); o.frequency.setValueAtTime(130, at); o.frequency.exponentialRampToValueAtTime(42, at + 0.16); g.gain.setValueAtTime(0.5 * k + 0.12, at); g.gain.exponentialRampToValueAtTime(0.001, at + 0.28); o.connect(g); g.connect(bus.hit); o.start(at); o.stop(at + 0.3); n.buffer = buf.splash; n.playbackRate.value = 0.55; ng.gain.setValueAtTime(0.5 * k + 0.1, at); ng.gain.exponentialRampToValueAtTime(0.001, at + 0.22); n.connect(ng); ng.connect(bus.hit); n.start(at); n.stop(at + 0.25); },
    splash(at, v) { shot('splash', at, 0.95 * Math.min(1, v / 13), 0.92 + 0.16 * ((at * 7.3) % 1), -0.12, 0.12); },
  };
}
