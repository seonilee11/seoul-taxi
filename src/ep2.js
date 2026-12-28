// 2편 영상: 1편 화면에서 시작해 힉스필드 그림을 한 종류씩 입힌다
import carSheet from './assets/st_carsheet.jpg'; import sShop from './assets/st_shop.jpg'; import sWall from './assets/st_wall.jpg'; import sGround from './assets/st_ground.jpg'; import sTarp from './assets/st_tarp.jpg';
export const END = 44;
// 영상 시각 → 주행 시각. 27.6초 뒤 두 번만 장면을 자른다
export const route = (f) => (f < 3 ? f + 30.4 : f < 33.8 ? f + 6 : f < 38 ? f - 11.8 : f + 3);
const T = { car: 6.4, shape: 7.7, skin: 9.6, shop: 12.6, wall: 15.6, road: 18.4, leaf: 19.8, tarp: 21.1, cars: 24.6, snd: 27.6, cmp: 33.8, end: 38 };
export const SND = { engine: 29.0, tyre: 29.8, city: 30.5, hit: 31.2 };
const STEP = [[T.car, T.shape, '택시', '1편은 도형을 이어 붙인 차'], [T.shape, T.skin, '택시', '그림 4장으로 입체 모델을'], [T.skin, T.shop, '택시', '빗물 맺힌 도장까지'], [T.shop, T.wall, '가게와 창문', '유리 너머 가게 안이 보입니다'], [T.wall, T.road, '건물 벽', '벽돌, 타일, 콘크리트'], [T.road, T.tarp, '길과 나무', '갈라진 아스팔트와 잎'], [T.tarp, T.cars, '포장마차', '손님이 앉고 김이 오릅니다'], [T.cars, T.snd, '주변 차', '같은 모델에 색만 바꿔서']];
const NO = [1, 1, 1, 2, 3, 4, 5, 6];
const SOUND = [[T.snd, SND.engine, '소리 없음'], [SND.engine, SND.tyre, '엔진'], [SND.tyre, SND.city, '젖은 타이어'], [SND.city, SND.hit, '밤거리'], [SND.hit, T.cmp, '물웅덩이']];
// 카메라: [시각, 위치 x y z, 시선 x y z] 기본 카메라에 더하는 값
const EYE = [[0, 0, 0, 0, 0, 0, 0], [6.3, 0, 0, 0, 0, 0, 0], [7.2, 0.25, -0.5, -2.1, -0.1, -0.75, 7], [12.0, -0.35, -0.42, -2.0, 0.25, -0.7, 7], [13.0, -0.9, -0.25, 0.4, 6.2, 0.5, 0], [15.3, -0.9, -0.25, 0.4, 6.6, 0.6, 0], [16.2, -0.6, -0.3, 0.6, 4.6, 4.2, 0], [18.1, -0.6, -0.3, 0.6, 4.6, 4.2, 0], [18.9, -0.9, -0.55, 0.5, -1.6, -1.7, 0], [19.6, -0.9, -0.55, 0.5, -1.6, -1.7, 0], [20.3, -0.7, -0.35, 0.4, 3.2, 1.9, 0], [20.9, -0.7, -0.3, 0.4, 3.6, 1.6, 0], [21.9, 1.3, -0.5, 0.2, 2.9, -0.2, 0], [23.6, 1.5, -0.55, 0, 4.2, 0, 0], [24.3, 1.4, -0.5, 0, 5.4, 0.1, 0], [25.0, -0.6, 0.15, 0.3, -1.8, -0.1, 0], [27.0, -0.6, 0.15, 0.3, -1.6, -0.1, 0], [27.6, 0, 0, 0, 0, 0, 0], [99, 0, 0, 0, 0, 0, 0]];
const PICS = [[7.75, 9.5, carSheet, 340, 191], [12.95, 15.5, sShop, 250, 250], [15.95, 18.3, sWall, 270, 270], [18.75, 20.9, sGround, 270, 270], [21.5, 24.4, sTarp, 350, 197]];
export function makeEp2({ W, H, g, gl, U, UM, P, cam, THREE, render, text, shadow, ease, sm, title, hud, real, cars2, street, out }) {
  const load = (u) => { const i = new Image(); i.src = u; return i; }, imgs = PICS.map((p) => load(p[2])), v3 = new THREE.Vector3();
  let bars = null; window.setBars = (b) => { bars = b; };
  const rad = (u) => (u < 0 ? 0 : u > 1.1 ? 1e4 : 300 * u * u * u + 38 * u);
  const state = (car, r, rc, on) => { street(false); real.set(car > 0); UM.uTex.value = car > 1 ? 1 : 0; for (let i = 0; i < 5; i++) U.uSR.value[i] = r[i]; cars2.forEach((c) => c.set(rc(c))); U.uStR.value = on ? 1 : 0; };
  const ALL = [1e4, 1e4, 1e4, 1e4, 1e4], NONE = [0, 0, 0, 0, 0], yes = () => true, no = () => false;
  const paint = (f) => { render(route(f), 12); };
  const blit = () => g.drawImage(gl.domElement, 0, 0);
  const wipe = (f, a, d, before, after) => { const u = sm((f - a) / d), x = Math.round(W * u); if (u > 0) { after(); paint(f); blit(); } if (u < 1) { before(); paint(f); g.save(); g.beginPath(); g.rect(x, 0, W - x, H); g.clip(); blit(); g.restore(); if (x > 0) { g.fillStyle = '#fff'; g.fillRect(x - 3, 0, 6, H); } } };
  const spot = (x, y, z) => { v3.set(x, y, z).applyMatrix4(real.grp.matrixWorld).project(cam); return [(v3.x * 0.5 + 0.5) * W, (0.5 - v3.y * 0.5) * H]; };
  const callout = (f, a, b, p, dx, dy, label) => { if (f < a || f >= b) return; const k = ease((f - a) / 0.3) * ease((b - f) / 0.2), [x, y] = spot(...p), tx = x + dx * k, ty = y + dy * k; g.globalAlpha = k; g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y); g.lineTo(tx, ty); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 10, 0, 7); g.fill(); shadow(0.6, 14); text(label, tx, ty + (dy < 0 ? -18 : 48), 42, 700, '#fff', 'center'); g.shadowColor = 'transparent'; g.globalAlpha = 1; };
  const eyeAt = (f) => { let i = 0; while (EYE[i + 1][0] <= f) i++; const a = EYE[i], b = EYE[i + 1], u = sm((f - a[0]) / (b[0] - a[0])); return a.slice(1).map((v, k) => v + (b[k + 1] - v) * u); };
  return (f, q = 0.95, raw = false) => {
    window.EYE = eyeAt(f); window.MB = f >= T.shop && f < T.snd ? 0.006 : f >= 6.3 && f < T.shop ? 0.014 : f >= T.cmp && f < T.end ? 0.017 : undefined;
    const taxiOn = f >= T.skin ? 2 : f >= T.shape ? 1 : 0, r = [rad(f - T.shop - 0.45), rad(f - T.wall - 0.45), rad(f - T.road - 0.45), rad(f - T.tarp - 1.3), rad(f - T.leaf - 0.2)], u = f - T.cars - 0.5, rc = (c) => { const d = Math.abs(c.owner.position.z + P.s); return u > 0 && d < 170 * u; };
    if (f < 3 || (f >= T.snd && f < T.cmp) || f >= T.end) { state(2, ALL, yes, true); paint(f); blit(); }
    else if (f >= T.cmp) {
      const x = Math.round(W * 0.5 * (ease((f - T.cmp) / 0.6))); state(2, ALL, yes, true); paint(f); blit();
      if (x > 2) { state(0, NONE, no, false); paint(f); g.save(); g.beginPath(); g.rect(0, 0, x, H); g.clip(); blit(); g.restore(); g.fillStyle = '#fff'; g.fillRect(x - 3, 0, 6, H); }
    } else if (f >= T.shape && f < T.shape + 0.55) wipe(f, T.shape, 0.55, () => state(0, NONE, no, false), () => state(1, NONE, no, false));
    else if (f >= T.skin && f < T.skin + 0.65) wipe(f, T.skin, 0.65, () => state(1, NONE, no, false), () => state(2, NONE, no, false));
    else { state(taxiOn, r, rc, f > T.road + 1); paint(f); blit(); }
    { const k = f < 3 ? 1 : f >= T.end ? sm((f - 39.8) / 0.4) : 1, q = g.createLinearGradient(0, 300, 0, 760); q.addColorStop(0, 'rgba(6,8,14,0)'); q.addColorStop(0.3, `rgba(6,8,14,${0.42 * k})`); q.addColorStop(0.65, `rgba(6,8,14,${0.36 * k})`); q.addColorStop(1, 'rgba(6,8,14,0)'); g.fillStyle = q; g.fillRect(0, 300, W, 460); }
    // 글자
    title(-0.3, 2.95, f, (y) => { text('힉스필드로 다시 입힌', W / 2, 540 + y, 60, 700, '#fff', 'center'); text('서울 택시 2편', W / 2, 668 + y, 118, 900, '#fff', 'center'); });
    title(3.1, T.car - 0.05, f, (y) => { text('여기가 1편', W / 2, 530 + y, 88, 900, '#fff', 'center'); text('전부 코드로만 그린 화면', W / 2, 606 + y, 46, 600, '#fff', 'center'); });
    STEP.forEach(([a, b, h, s], i) => { if (f < a || f >= b) return; const same = i > 0 && NO[i] === NO[i - 1], next = NO[i + 1] === NO[i], k = (same ? 1 : ease((f - a) / 0.28)) * (next ? 1 : ease((b - f) / 0.18)), ks = ease((f - a) / 0.28) * ease((b - f) / 0.18), y = 440 + (1 - k) * 14; shadow(0.6, 20); g.globalAlpha = k; text(NO[i] + ' / 7', W / 2, y, 40, 600, '#ffd9b0', 'center'); text(h, W / 2, y + 98, 88, 800, '#fff', 'center'); g.globalAlpha = ks; text(s, W / 2, y + 168, 46, 600, '#fff', 'center'); g.globalAlpha = 1; g.shadowColor = 'transparent'; });
    PICS.forEach(([a, b, , w, h], i) => { if (f < a || f >= b) return; const k = ease((f - a) / 0.35) * ease((b - f) / 0.2), x = 64 - (1 - k) * 40, y = 660; g.globalAlpha = k; shadow(0.5, 24); g.fillStyle = '#fff'; g.fillRect(x - 6, y - 6, w + 12, h + 12); g.shadowColor = 'transparent'; g.drawImage(imgs[i], x, y, w, h); shadow(0.7, 12); text('힉스필드 그림', x, y + h + 46, 32, 700, '#fff'); g.shadowColor = 'transparent'; g.globalAlpha = 1; });
    callout(f, 10.4, 12.2, [0.42, 1.12, 1.75], 120, -170, '빗물'); callout(f, 10.7, 12.2, [-0.66, 0.92, 2.3], -70, 330, '후미등'); callout(f, 11.0, 12.2, [0.015, 0.77, 2.42], 150, 300, '글씨는 코드로');
    SOUND.forEach(([a, b, s], i) => { if (f < a || f >= b) return; const last = i === SOUND.length - 1, k = i ? 1 : ease((f - a) / 0.28), ks = ease((f - a) / 0.16) * (last ? ease((b - f) / 0.18) : 1), ko = last ? ease((b - f) / 0.18) : k; shadow(0.6, 20); g.globalAlpha = ko; text('7 / 7', W / 2, 440, 40, 600, '#ffd9b0', 'center'); text('효과음', W / 2, 538, 88, 800, '#fff', 'center'); g.globalAlpha = ks; text(s, W / 2, 612, 50, 700, '#fff', 'center'); g.globalAlpha = 1; g.shadowColor = 'transparent'; });
    if (bars && f >= T.snd && f < T.cmp) { const n = bars.length, p = ((f - T.snd) / (T.cmp - T.snd)) * n, y = 1560; g.globalAlpha = ease((f - T.snd) / 0.3) * ease((T.cmp - f) / 0.18); for (let i = 0; i < n; i++) { const h = i < p ? Math.max(3, bars[i] * 84) : 1.5; g.fillStyle = i < p ? '#fff' : 'rgba(255,255,255,.5)'; g.fillRect(90 + (i * 900) / n, y - h, 900 / n - 4, h * 2); } g.globalAlpha = 1; }
    if (f >= T.cmp + 0.5 && f < T.end) { g.globalAlpha = ease((f - T.cmp - 0.5) / 0.3); shadow(0.65, 18); text('1편', W * 0.25, 1540, 64, 800, '#fff', 'center'); text('2편', W * 0.75, 1540, 64, 800, '#fff', 'center'); g.shadowColor = 'transparent'; g.globalAlpha = 1; }
    title(T.cmp + 0.4, T.end - 0.1, f, (y) => { text('게임은 그대로', W / 2, 480 + y, 60, 600, '#fff', 'center'); text('겉만 바꿨습니다', W / 2, 588 + y, 98, 900, '#fff', 'center'); });
    title(40.1, 60, f, (y) => { text("댓글에 '간판'", W / 2, 440 + y, 112, 900, '#fff', 'center'); text('그림과 소리 지시문을 보내드립니다', W / 2, 530 + y, 48, 600, '#fff', 'center'); });
    if (f >= 3 && f < T.cmp && false) hud();
    window.EYE = null; window.MB = undefined; return raw ? out : out.toDataURL('image/jpeg', q);
  };
}
