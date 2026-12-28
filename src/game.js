// 직접 운전하는 게임: 3분 영업. 손님을 태우고 목적지에 내려 준다
import { makeSound } from './sound.js';
const DEST = ['서울역', '홍대입구', '강남역', '종로3가', '잠실', '여의도', '이태원', '신촌', '왕십리', '노량진'];
const GUEST = [
  { say: '늦었어요, 빨리 가 주세요', kind: 'rush', tag: '급한 손님' },
  { say: '멀미가 있어요. 천천히 부탁드려요', kind: 'calm', tag: '멀미 손님' },
  { say: '편하게 가 주세요', kind: 'easy', tag: '느긋한 손님' },
];
const won = (n) => (n < 0 ? '-' : '') + Math.abs(Math.round(n)).toLocaleString('ko-KR') + '원', clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pick = (a) => a[(Math.random() * a.length) | 0];
export function startGame({ THREE, gl, cam, out, P, U, UM, L1, L2, V, START, PUD, same, opp, guest, zone, real, street, place, draw, resize }) {
  out.style.display = 'none'; document.body.prepend(gl.domElement);
  const el = (i) => document.getElementById(i), key = {};
  // ---------- 화면 크기와 자동 화질: 느린 기기에서는 선명도를 단계적으로 낮춘다 ----------
  let lv = 0, slow = 0, cnt = 0; const RATIO = [1.4, 1, 0.8, 0.62];
  const fit = () => { const w = innerWidth, h = innerHeight, a = Math.min(w / h, 1.9); gl.setPixelRatio(Math.min(devicePixelRatio, RATIO[lv])); gl.setSize(w, h); resize(); cam.aspect = w / h; cam.fov = a < 0.8 ? 60 : 46; cam.updateProjectionMatrix(); };
  addEventListener('resize', fit); fit();
  // ---------- 조작 ----------
  const map = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd', KeyA: 'l', KeyD: 'r', KeyW: 'u', KeyS: 'd' };
  addEventListener('keydown', (e) => { if (map[e.code]) { key[map[e.code]] = 1; e.preventDefault(); } }); addEventListener('keyup', (e) => { if (map[e.code]) key[map[e.code]] = 0; }); addEventListener('blur', () => { for (const k in key) key[k] = 0; });
  for (const k of ['l', 'r', 'u', 'd']) { const b = el('b' + k); b.addEventListener('pointerdown', (e) => { key[k] = 1; try { b.setPointerCapture(e.pointerId); } catch {} }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => { key[k] = 0; }); b.addEventListener('contextmenu', (e) => e.preventDefault()); }
  // ---------- 화면 설정 ----------
  const tech = [...document.querySelectorAll('#tech button')], setTech = (i, v) => { U.uR.value[i] = v ? 1e4 : 0; tech[i].setAttribute('aria-pressed', v); };
  tech.forEach((b, i) => { setTech(i, true); b.onclick = () => setTech(i, b.getAttribute('aria-pressed') !== 'true'); });
  { const b = el('real'); let on = true; const set = () => { real.set(on); UM.uTex.value = 1; street(on); b.setAttribute('aria-pressed', on); b.textContent = on ? '2편 모습: 힉스필드 표면' : '1편 모습: 코드만'; }; set(); b.onclick = () => { on = !on; set(); }; }
  let paused = false; el('set').onclick = () => { paused = !paused; el('panel').hidden = !paused; el('set').textContent = paused ? '계속 운전' : '화면 설정'; el('set').setAttribute('aria-expanded', paused); };
  // ---------- 소리 ----------
  let S = null, ac = null, sndOn = false; const sb = el('snd'), show = () => { sb.setAttribute('aria-pressed', sndOn); sb.textContent = sndOn ? '소리 켜짐' : '소리 꺼짐'; }; show();
  const sound = async (on) => { try { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); S = await makeSound(ac); } else ac.resume(); sndOn = on; S.out.gain.setTargetAtTime(on ? 1 : 0, ac.currentTime, 0.05); show(); } catch { ac = null; S = null; sb.textContent = '소리 없음'; } };
  sb.onclick = () => sound(!sndOn); document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });
  // ---------- 알림 ----------
  let tt = 0; const toast = (s, bad) => { const e = el('toast'); e.textContent = s; e.className = bad ? 'on bad' : 'on'; clearTimeout(tt); tt = setTimeout(() => { e.className = ''; }, 1700); };
  // ---------- 다른 차 ----------
  const traffic = []; for (const c of same) traffic.push(Object.assign(c, { live: 1, dir: 1, group: same })); for (const c of opp) traffic.push(Object.assign(c, { live: 1, dir: -1, group: opp }));
  for (const c of traffic) { c.bus = !!c.m.userData.bus; c.hl = c.bus ? 5.5 : 2.45; c.hw = c.bus ? 1.25 : 0.93; c.mass = c.bus ? 5 : 1; }
  const reset1 = (c, s) => { c.s = s; c.lane = (Math.random() < 0.5 && !c.bus ? L1 : L2) * c.dir; c.x = c.lane; c.base = c.dir > 0 ? 7.5 + Math.random() * 3 : 10.5 + Math.random() * 2.5; c.v = c.base; c.stun = c.wait = c.cool = c.vx = 0; c.pass = null; };
  const far = (g) => g.reduce((m, c) => Math.max(m, c.s), 0);
  const deal = () => { let a = P.s + 34, b = P.s + 55; for (const c of same) { reset1(c, a); a += (c.bus ? 38 : 28) + Math.random() * 22; } for (const c of opp) { reset1(c, b); b += 30 + Math.random() * 26; } };
  const me = { hl: 2.45, hw: 0.93 };
  function drive(dt) {
    for (const c of traffic) {
      if (c.dir > 0 ? c.s < P.s - 48 : c.s < P.s - 48) reset1(c, Math.max(P.s + (c.dir > 0 ? 150 : 210), far(c.group) + 26) + Math.random() * 34);
      else if (c.dir > 0 && c.s > P.s + 330) { reset1(c, P.s - 46); c.lane = c.x = (Math.abs(P.x - L1) < Math.abs(P.x - L2) ? L2 : L1); if (same.some((o) => o !== c && Math.abs(o.s - c.s) < 16)) reset1(c, far(same) + 30); }
      // 앞을 본다: 같은 차로의 앞차와 택시를 보고 미리 줄인다
      let gap = 1e3, ov = 0, byMe = false; const see = (s, x, v, hl, hw, mine) => { const d = (s - c.s) * c.dir; if (d > 0 && Math.abs(x - c.x) < hw + c.hw + 0.12) { const g = d - hl - c.hl; if (g < gap) { gap = g; ov = v * c.dir; byMe = mine; } } };
      for (const o of c.group) if (o !== c) see(o.s, o.x, o.v * o.dir, o.hl, o.hw, false); see(P.s, P.x, P.v, me.hl, me.hw, true);
      let want = c.base; if (gap < 5 + Math.max(0, c.v) * 1.5) want = gap < 2.2 ? 0 : clamp(ov + (gap - 3) * 0.5, 0, c.base);
      if (c.stun > 0) { c.stun -= dt; want = 0; }
      c.v += clamp(want - c.v, -10 * dt, 3.2 * dt);
      // 앞이 막혀 오래 기다리면 옆 차로가 비었을 때 돌아간다
      if (gap < 9 && c.v < c.base * 0.55 && c.stun <= 0) c.wait += dt; else c.wait = Math.max(0, c.wait - dt);
      if (c.wait > 1.1 && !c.bus) { const to = (Math.abs(c.lane) === L1 ? L2 : L1) * c.dir, free = c.group.every((o) => o === c || Math.abs(o.x - to) > 2 || Math.abs(o.s - c.s) > 11) && (Math.abs(P.x - to) > 2.1 || Math.abs(P.s - c.s) > 11); if (free) { c.lane = to; c.wait = 0; } else c.wait = 0.6; }
      const cap = c.v > 0.4 ? Math.min(1.9, c.v * 0.45 + 0.3) : 0, vx = clamp((c.lane - c.x) * 1.6, -cap, cap); c.x += (vx + c.vx) * dt; c.vx *= Math.exp(-dt * 5); c.yaw = -Math.atan2(vx * c.dir, Math.max(c.v, 5)) ; c.s += c.dir * c.v * dt; c.cool -= dt;
    }
  }
  // ---------- 충돌: 서로 튕기고 상대 차는 멈춘다 ----------
  let stuck = 0, touch = 0, hurt = 0, daze = 0, shake = 0, vx = 0;
  function crash(c, hard, side) { shake = Math.min(1, hard / 12); if (S && ac.state === 'running') S.bump?.(ac.currentTime, Math.min(1, hard / 14)); if (hurt > 0 || state !== 'pick' && state !== 'drop') return; hurt = 1.2; hits++; legHits++; money -= 1000; toast((side ? '옆을 긁었습니다 ' : '접촉 사고 ') + won(-1000), true); }
  function collide() {
    for (const c of traffic) {
      const ds = c.s - P.s, dx = c.x - P.x, ps = me.hl + c.hl - Math.abs(ds), px = me.hw + c.hw - Math.abs(dx);
      if (ps <= 0 || px <= 0) { // 아슬아슬하게 비켜 가면 보너스
        const sg = Math.sign(ds); if (c.pass != null && sg !== c.pass && px > -0.55 && px <= 0 && Math.abs(P.v - c.dir * c.v) > 7 && hurt <= 0 && state !== 'idle') { money += 300; near++; toast('아슬아슬하게 비켜 갔습니다 +300원'); } c.pass = sg; continue; }
      const vc = c.dir * c.v, rel = P.v - vc, sd = Math.sign(ds) || 1, w = c.mass / (1 + c.mass);
      if (px < ps * 0.55) { // 옆구리
        const sx = Math.sign(dx) || 1; let mv = px * w; const nx = clamp(P.x - sx * mv, -5.75, 5.75); mv = Math.abs(nx - P.x); P.x = nx; c.x += sx * (px - mv); const vs = Math.abs(vx) + 0.8; vx = -sx * 1.6; c.vx += (sx * 1.8) / c.mass; c.v *= 0.9; P.v *= 0.985; if (vs > 1.2 || Math.abs(rel) > 4) crash(c, 3 + Math.abs(rel) * 0.25, true);
      } else if (rel * sd > 2) { // 앞뒤로 세게
        const m = (P.v + c.mass * vc) / (1 + c.mass), e = 0.28, hard = Math.abs(rel); P.v = clamp(m - e * c.mass * rel / (1 + c.mass), -4.5, 24); c.v = clamp(c.dir * (m + (e * rel) / (1 + c.mass)), -2.5, 14); c.stun = 1.3; P.s -= sd * ps * w; c.s += sd * ps * (1 - w); daze = 0.3; P.hold = false; crash(c, hard, false);
      } else { touch = 0.25; P.s -= sd * ps; if (rel * sd > 0) P.v = sd > 0 ? Math.min(P.v, Math.max(0, vc)) : Math.max(P.v, Math.min(0, vc)); if (vc * sd < 0) { c.v = 0; c.stun = Math.max(c.stun, 0.4); } } // 천천히 닿으면 둘 다 선다: 끌고 가지 않는다
    }
  }
  // ---------- 영업 ----------
  let state = 'idle', t = 3, last = 0, left = 180, money = 0, trips = 0, hits = 0, near = 0, goal = 0, from = 0, legT = 0, par = 0, legHits = 0, fast = 0, who = GUEST[2], dest = '', pi = 0, best = 0; try { best = +localStorage.getItem('seoul-taxi-best') || 0; } catch {}
  const wipe = (msg, fn) => { const f = el('fade'); state = 'wait'; f.textContent = msg; f.className = 'on'; setTimeout(() => { fn(); setTimeout(() => { f.className = ''; }, 220); }, 850); };
  const leg = (kind) => { from = START + Math.random() * 80; goal = from + (kind === 'pick' ? 190 + Math.random() * 90 : 290 + Math.random() * 190); Object.assign(P, { s: from, x: L2, cx: L2, v: 7, yaw: 0, roll: 0, pitch: 0, pud: -99, hold: false }); vx = 0; daze = hurt = 0; pi = 0; while (pi < PUD.length && PUD[pi] < P.s + 3) pi++; deal(); legT = 0; legHits = 0; fast = 0; par = (goal - from) / 13.2 + 4; guest.visible = kind === 'pick'; guest.position.set(7.5, 0.15, -(goal + 1.6)); zone.position.set(5.2, 0, -goal); zone.visible = true; zone.userData.sign(kind === 'drop'); stuck = 0; state = kind; };
  const call = () => { who = pick(GUEST); dest = pick(DEST.filter((d) => d !== dest)); leg('pick'); el('say').textContent = '호출이 왔습니다. 노란 구역에 세워 태워 주세요'; };
  const ride = () => { leg('drop'); el('say').textContent = `${who.tag}: ${dest}, ${who.say}`; };
  const pay = () => { const fare = 4800 + Math.round((goal - from) * 0.08) * 100; let tip = who.kind === 'rush' ? Math.round(30 * clamp((par * 1.25 - legT) / (par * 0.35), 0, 1)) * 100 : who.kind === 'calm' ? Math.max(0, 2500 - legHits * 1000 - Math.round(fast * 5) * 100) : legHits ? 0 : 1000; money += fare + tip; trips++; const s = `${dest} 도착\n요금 ${won(fare)}${tip ? `\n팁 ${won(tip)}` : '\n팁 없음'}`; if (left <= 0) wipe(s, finish); else wipe(s, call); };
  const finish = () => { state = 'idle'; zone.visible = guest.visible = false; const rec = money > best; if (rec) { best = money; try { localStorage.setItem('seoul-taxi-best', best); } catch {} } el('t1').textContent = '오늘 영업 끝'; el('t2').textContent = `수입 ${won(money)}`; el('t3').textContent = `손님 ${trips}명 · 사고 ${hits}번 · 아슬아슬 ${near}번\n${rec ? '새 최고 기록입니다' : `최고 기록 ${won(best)}`}`; el('go').textContent = '다시 영업'; el('start').hidden = false; };
  el('go').onclick = () => { el('start').hidden = true; if (!ac) sound(true); money = trips = hits = near = 0; left = 180; call(); };
  if (best) el('t3').textContent += `\n최고 기록 ${won(best)}`;
  P.s = START + 60; P.x = P.cx = L2; P.v = V; deal(); zone.visible = guest.visible = false;
  // ---------- 매 순간 ----------
  let brake = 0; const base = new THREE.Vector3(), txt = {}, put = (i, v) => { if (txt[i] !== v) { txt[i] = v; el(i).textContent = v; } };
  function step(dt) {
    t += dt; const on = state === 'pick' || state === 'drop', demo = state === 'idle'; if (daze > 0) daze -= dt; hurt -= dt; shake *= Math.exp(-dt * 6);
    let k = on ? key : {}; if (daze > 0) k = {};
    // 정지했을 때는 가속을 누를 때까지 서 있고, 감속을 계속 누르면 후진한다
    if (k.d) { brake += dt; if (P.v > 0) { P.v = Math.max(0, P.v - 14 * dt); if (P.v === 0) { P.hold = true; brake = 0; } } else if (brake > 0.45) P.v = Math.max(-4.2, P.v - 4 * dt); } else { brake = 0; if (k.u) { P.hold = false; P.v = P.v < 0 ? Math.min(0, P.v + 14 * dt) || 0.01 : Math.min(24, P.v + 6.5 * dt); } else if (state === 'wait' || P.hold || P.v < 0) P.v = P.v < 0 ? Math.min(0, P.v + 7 * dt) : Math.max(0, P.v - 8 * dt); else P.v += clamp(V - P.v, -3 * dt, 4 * dt); }
    let sx = (k.r ? 1 : 0) - (k.l ? 1 : 0); if (demo) { sx = 0; P.x += (L2 - P.x) * dt; const f = same.filter((c) => c.s > P.s && Math.abs(c.x - P.x) < 2).reduce((m, c) => Math.min(m, c.s - P.s), 99); if (f < 22) P.v = Math.max(6, P.v - 6 * dt); }
    const pv = vx, sp = Math.abs(P.v); touch -= dt; stuck = sp < 0.6 && touch > 0 ? stuck + dt : 0; vx += (sx * Math.min(4.2, Math.max(sp * 0.4, touch > 0 ? 1.4 : 0)) - vx) * Math.min(1, dt * 5.5); P.x += vx * dt; if (Math.abs(P.x) > 5.75) { P.x = Math.sign(P.x) * 5.75; vx = 0; }
    P.s = Math.max(START - 12, P.s + P.v * dt); if (P.s === START - 12) P.v = Math.max(0, P.v); drive(dt); collide();
    if (demo && P.s > 560) { P.s = START + 60; deal(); }
    P.yaw += (-Math.atan2(vx, Math.max(sp, 4)) * (P.v < 0 ? -1 : 1) - P.yaw) * Math.min(1, dt * 9); P.roll += (((vx - pv) / Math.max(dt, 1e-3)) * 0.006 - P.roll) * Math.min(1, dt * 7); P.pitch += ((k.d && P.v > 0 ? -0.022 : k.u ? 0.014 : 0) - P.pitch) * Math.min(1, dt * 6); P.cx += (P.x - P.cx) * Math.min(1, dt * 3.4);
    while (pi < PUD.length && PUD[pi] < P.s + 1.4) { if (P.v > 5 && PUD[pi] > P.s - 3) { P.pud = t; if (S) S.splash(ac.currentTime, P.v); } pi++; }
    if (demo) { if (pi >= PUD.length) pi = 0; return; } if (!on) return;
    const was = left; left = Math.max(0, left - dt); if (was > 0 && left === 0) toast('영업 시간이 끝났습니다. 이번 손님까지만 모십니다'); legT += dt; if (P.v > 17.5) fast += dt;
    const d = goal - P.s; P.remain = Math.max(0, d);
    if (Math.abs(d) < 7.5 && P.v > -0.5 && P.v < 0.8 && P.x > 3.5) { P.v = 0; if (state === 'pick') { if (left <= 0) return wipe('영업을 마칩니다', finish); wipe(`${who.tag} 탑승\n${dest}까지`, ride); } else pay(); }
    else if (d < -75) { toast(state === 'pick' ? '손님이 다른 택시를 탔습니다' : '목적지를 너무 지나쳤습니다', true); if (state === 'drop') money -= 2000; state = 'wait'; setTimeout(() => (left <= 0 ? finish() : wipe('다음 호출을 받습니다', call)), 900); }
    else put('tip', stuck > 0.8 ? '막혔습니다. 옆으로 빠지거나 감속을 길게 눌러 후진하세요' : d < -7.5 ? '지나쳤습니다. 감속을 길게 눌러 후진하세요' : d < 75 ? (P.x < 3.5 ? '오른쪽 차로로 붙으세요' : d < 40 ? '노란 구역에 세우세요' : '곧 도착합니다. 속도를 줄이세요') : '');
  }
  window.G = { P, traffic, get state() { return state; }, get goal() { return goal; }, get money() { return money; }, get hits() { return hits; }, key, step, set left(v) { left = v; }, get lv() { return lv; } }; // 시험용
  gl.setAnimationLoop((now) => {
    const raw = now - last || 16; last = now; const dt = Math.min(0.05, raw / 1000);
    if (raw < 1500 && !paused) { slow += raw; if (++cnt === 50) { const m = slow / cnt; cnt = slow = 0; if (m > 36) { if (lv < 3) { lv++; fit(); } else if (m > 44 && U.uR.value[6]) setTech(6, false); } } }
    if (!paused && !window.HOLD) { for (let r = dt; r > 0; r -= 0.0167) step(Math.min(r, 0.0167)); }
    place(t); if (shake > 0.01) { cam.position.x += Math.sin(t * 71) * 0.07 * shake; cam.position.y += Math.sin(t * 93) * 0.05 * shake; }
    if (S && ac.state === 'running') S.update(ac.currentTime, { v: paused ? 0 : Math.abs(P.v), gas: key.d ? -1 : key.u ? 1 : 0, s: P.s, x: P.x, cars: paused ? [] : traffic });
    const o = (i) => +(U.uR.value[i] > 0); draw(t, { shadow: o(5), sss: o(7), spray: o(8), vol: o(9), mb: o(10), grade: o(11) });
    const act = state !== 'idle'; el('ui').className = act ? 'act' : ''; if (state !== 'pick' && state !== 'drop') put('tip', '');
    put('lbl', state === 'drop' ? `${dest}까지` : '손님까지'); put('dist', String(Math.round(P.remain || 0))); put('spd', String(Math.round(Math.abs(P.v) * 3.6))); put('time', `${(left / 60) | 0}:${String(Math.floor(left % 60)).padStart(2, '0')}`); put('won', won(money)); put('num', trips + '명'); el('bar').style.width = clamp((1 - (P.remain || 0) / Math.max(1, goal - from)) * 100, 0, 100) + '%';
  });
}
