import * as THREE from 'three';
import { buildWorld, makePassenger, START, rng } from './world.js';
import { makeSpray, headBeams, lampBeams, makeHalo, makePost } from './fx.js';
import { makeCar, makeBus } from './cars.js';
import { makeEp2 } from './ep2.js';
import { startGame } from './game.js';
import { makeSound } from './sound.js';
import { makeModelTaxi, modelReady, loadStreet } from './model.js';
import { U, UM, NIGHT_SKY, surfaceRoad, surfaceSolid, surfaceGlass, surfaceSign, surfaceLeaf, surfacePlain, surfaceTarp } from './surface.js';

const FONT = '"Noto Sans CJK KR","Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
const FILM = /film|ep2|render/.test(location.hash), F2 = /ep2|render/.test(location.hash);
const L1 = 1.78, L2 = 5.0, V = 13.9; // 차로 중심(m), 시속 50km

// 기술 12개 스위치. 1단계에서는 자리만 잡아 두고 이후 단계에서 하나씩 채운다
export const TECH = ['절차적 노이즈', '노멀 맵', '러프니스 맵', '앰비언트 오클루전', 'HDRI 하늘', '부드러운 그림자', '평면 반사', '서브서피스 스캐터링', '파티클', '볼류메트릭 라이트', '모션 블러', '컬러 그레이드'];

const scene = new THREE.Scene(), SKY = new THREE.Color('#c9d2d8');
scene.background = SKY; scene.fog = new THREE.Fog(SKY, 70, 330);
scene.add(new THREE.HemisphereLight('#ffffff', '#c4c4c4', 2.5));
const sun = new THREE.DirectionalLight('#ffffff', 0.9); sun.position.set(-0.75, 0.85, 0.35); scene.add(sun);
const cam = new THREE.PerspectiveCamera(60, 9 / 16, 0.1, 1500);
const gl = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: FILM, powerPreference: 'high-performance' });
gl.outputColorSpace = THREE.SRGBColorSpace;
const world = buildWorld(scene);
surfaceRoad(world.road.material); surfaceSolid(world.mats.solid); surfaceGlass(world.mats.glass); surfaceSign(world.mats.sign); surfaceLeaf(scene.userData.leaf); surfaceTarp(scene.userData.tarp);
// 하늘 돔: 낮의 단색에서 도시 불빛이 번진 밤하늘로
const dome = new THREE.Mesh(new THREE.SphereGeometry(1300, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: { k: { value: 0 }, day: { value: SKY } }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: NIGHT_SKY }));
dome.renderOrder = -10; dome.frustumCulled = false; scene.add(dome);
// 밤의 주광(달빛) 그림자
gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap;
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 3.2; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.intensity = 0; Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 34, bottom: -34, near: 1, far: 140 }); scene.add(sun.target);
const DAYFOG = SKY.clone(), NFOG = new THREE.Color(0.052, 0.040, 0.044), SUN0 = new THREE.Vector3(-0.75, 0.85, 0.35), SUN1 = new THREE.Vector3(0.84, 0.66, 0.16), sv = new THREE.Vector3(), ax = new THREE.Vector3(), ay = new THREE.Vector3(), tg = new THREE.Vector3();
const C0 = new THREE.Color('#93a29f'), C1 = new THREE.Color(0.007, 0.010, 0.017), C2 = new THREE.Color(0.16, 0.34, 0.52);
function light(sh) { // 기술 5, 6의 전역 상태
  const u = Math.min(1, U.uR.value[4] / 380), k = u * u * (3 - 2 * u);
  dome.material.uniforms.k.value = k; dome.position.copy(cam.position); scene.fog.color.copy(DAYFOG).lerp(NFOG, k); world.far.mat.color.copy(C0).lerp(C1, k); world.far.haze.value.copy(scene.fog.color); world.far.tower.color.copy(C0).lerp(C2, k);
  U.uSh.value = sh; sun.shadow.intensity = sh; sun.shadow.autoUpdate = sh > 0;
  sv.copy(SUN0).lerp(SUN1, k).normalize(); ax.set(0, 0, 1).cross(sv).normalize(); ay.copy(sv).cross(ax);
  tg.set(1, 0, -P.s - 18); const q = 68 / 2048, a = Math.round(tg.dot(ax) / q) * q - tg.dot(ax), b = Math.round(tg.dot(ay) / q) * q - tg.dot(ay); tg.addScaledVector(ax, a).addScaledVector(ay, b);
  sun.target.position.copy(tg); sun.position.copy(tg).addScaledVector(sv, 70);
  const near = [...same, ...opp].filter((c) => c.m.visible).map((c) => ({ c, d: Math.abs(c.s - P.s - 12) })).sort((a, b) => a.d - b.d).slice(0, 7);
  const cars = U.uCar.value; while (cars.length < 8) cars.push(new THREE.Vector4());
  cars[0].set(P.x, -P.s, 2.43, 0.93); U.uDir.value[0] = 1; U.uYaw.value = P.yaw;
  for (let i = 0; i < 7; i++) { const n = near[i]?.c, bus = n?.m.userData.bus; if (n) { cars[i + 1].set(n.x, -n.s, bus ? 5.4 : 2.43, bus ? 1.25 : 0.93); U.uDir.value[i + 1] = n.x > 0 ? 1 : -1; } else cars[i + 1].set(0, 1e5, 1, 1); }
}
const taxi = makeCar('#dc7a26', { taxi: true }); scene.add(taxi); const real = makeModelTaxi(taxi); real.set(false);

// ---------- 영상용 주행표: 시간만 넣으면 항상 같은 위치가 나온다 ----------
const STOP0 = 40, STOP1 = 44;
const speedAt = (t) => (t < STOP0 ? V : t < STOP1 ? (V * (STOP1 - t)) / (STOP1 - STOP0) : 0);
const distAt = (t) => { const a = Math.min(t, STOP0) - 3, b = Math.max(0, Math.min(t, STOP1) - STOP0), D = STOP1 - STOP0; return START + V * a + V * (b - (b * b) / (2 * D)); };
const GOAL = distAt(STOP1);
const LANES = [[-9, L2], [3.8, L2], [6.0, L1], [9.3, L1], [11.5, L2], [16.2, L2], [18.4, L1], [24.4, L1], [26.6, L2], [31.8, L2], [34.0, L1], [38.2, L1], [40.6, 5.4], [99, 5.4]];
if (F2) LANES.splice(0, LANES.length, [-9, L2], [34.0, L2], [35.9, L1], [38.4, L1], [40.6, 5.4], [99, 5.4]); // 2편: 가게와 천막이 잘 보이는 오른쪽 차로로 달린다
const laneAt = (t) => { for (let i = 0; i < LANES.length - 1; i++) { const [a, x] = LANES[i], [b, y] = LANES[i + 1]; if (t <= b) { let u = (t - a) / (b - a); u = u * u * u * (u * (u * 6 - 15) + 10); return x + (y - x) * u; } } return L2; };

// 같은 방향 차량: [차로, 추월 시각, 차]. 모두 시속 29km로 달려 서로 부딪히지 않는다
const SLOW = 8;
const same = [[L2, 7.4, makeBus()], [L1, 13.8, makeCar('#e9eaea')], [F2 ? L1 : L2, 21, makeCar('#3b4046', { suv: true })], [L1, F2 ? 33.1 : 29.2, makeCar('#a9adb0')], [L2, 36.2, makeCar('#1d2023')], [L2, 47, makeCar('#e4e2dc', { suv: true })], [L1, 52, makeCar('#27406b')]]
  .map(([x, tm, m]) => { scene.add(m); return { x, s0: distAt(3) + V * (tm - 3) - SLOW * tm, v: SLOW, m, max: tm === 36.2 ? GOAL - 17 : 1e9 }; });
const cars2 = []; loadStreet(); const PC = ['#c9cbcc', '#0d0f12', '#5b6167', '#8f9396', '#101a30', '#d9d7d0', '#2a2d31'];
const r = rng(5), opp = [];
{ let s = 40; const cols = ['#e9eaea', '#2a2d31', '#8d9297', '#dc7a26', '#b8bbbd', '#22304a', '#dcdad4'];
  for (let i = 0; i < 13; i++) { s += 46 + r() * 34; const bus = i === 4 || i === 9, tx = i === 3 || i === 8; const m = bus ? makeBus(i === 4 ? '#3a7d44' : '#2f62ad') : makeCar(tx ? '#dc7a26' : cols[i % cols.length], { taxi: tx, suv: i % 3 === 1 }); m.rotation.y = Math.PI; scene.add(m); opp.push({ x: i % 3 === 0 || bus ? -L2 : -L1, s0: s + 40, v: 12, m }); } }
[...same, ...opp].forEach(({ m }, i) => { if (!m.userData.bus) cars2.push(makeModelTaxi(m, m.userData.cap ? new THREE.Color('#c9661a') : new THREE.Color(PC[i % PC.length]))); }); const street = (on) => { cars2.forEach((c) => c.set(on)); U.uStR.value = on ? 1e4 : 0; U.uSR.value.fill(on ? 1e4 : 0); }; street(false);
const spin = (m, d, steer = 0) => m.userData.wheels.forEach((w) => { w.sp.rotation.x = (-d / 0.334) * (w.st.scale.x < 0 ? 1 : 1); if (w.front) w.st.rotation.y = steer; });

const guest = makePassenger(); guest.position.set(7.5, 0.15, -(GOAL + 4.3)); guest.rotation.y = -2.5; scene.add(guest); guest.traverse((o) => { o.castShadow = true; });
// 정차 구역: 바닥에 칠한 노란 점선 네모 (게임에서만 보인다)
const zone = new THREE.Group(); { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.62, 0.08), polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6, fog: false }), q = (w, l, x, z) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, l), m); o.rotation.x = -Math.PI / 2; o.position.set(x, 0.02, z); o.userData.fx = 1; zone.add(o); };
  for (let i = 0; i < 6; i++) for (const x of [-1.35, 1.35]) q(0.16, 1.5, x, -6.25 + i * 2.5); for (const z of [-7, 7]) q(2.86, 0.16, 0, z); // 승차장 표지: 기둥과 불 켜진 판
  const mk = (t) => { const c = document.createElement('canvas'); c.width = 256; c.height = 320; const x = c.getContext('2d'); x.fillStyle = '#f2a21c'; x.fillRect(0, 0, 256, 320); x.fillStyle = '#17130c'; x.textAlign = 'center'; x.font = `900 92px ${FONT}`; x.fillText('택시', 128, 130); x.font = `800 66px ${FONT}`; x.fillText(t, 128, 244); const k = new THREE.CanvasTexture(c); k.colorSpace = THREE.SRGBColorSpace; k.anisotropy = 8; return k; };
  const maps = [mk('타는 곳'), mk('내리는 곳')], bm = new THREE.MeshBasicMaterial({ map: maps[0], fog: false }), post0 = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 3.1, 10), new THREE.MeshBasicMaterial({ color: '#1b1d22' })), face = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.2, 0.1), [post0.material, post0.material, post0.material, post0.material, bm, bm]);
  post0.position.set(2.15, 1.55, -3.2); face.position.set(2.15, 3.1, -3.2); zone.add(post0, face); zone.userData.sign = (drop) => { bm.map = maps[drop ? 1 : 0]; };
  zone.visible = false; scene.add(zone); }
// 물보라, 전조등, 빛 번짐
const fxA = { spray: 0, vol: 0 }, sprays = [], beams = [], lamps = lampBeams(scene), carHalo = makeHalo(80); scene.add(carHalo);
for (const c of [{ m: taxi, main: true }, ...same, ...opp]) { const bus = c.m.userData.bus, p = makeSpray(c.main ? 4200 : bus ? 700 : 420, c.main ? 0.06 : 0.2); if (bus) { p.material.uniforms.uW.value = 1.1; p.material.uniforms.uZ.value.set(3, -2.9); } c.m.add(p); sprays.push({ p, c }); const b = headBeams(bus); c.m.add(b); beams.push({ b, c }); }
scene.traverse((o) => { if (!o.isMesh || o.userData.fx) return; o.receiveShadow = true; if (o.material.isMeshLambertMaterial && !o.material.userData.hooked) surfacePlain(o.material); });
for (const m of [taxi, ...same.map((c) => c.m), ...opp.map((c) => c.m)]) m.traverse((o) => { o.castShadow = !o.userData.fx; });
// 물웅덩이: 밟는 순간 물이 크게 튀고 효과음이 난다
const PUD = []; { const q = rng(77); for (let s = distAt(3) + 22; s < GOAL - 30; s += 44 + q() * 30) PUD.push(s); } PUD.push(...(F2 ? [31.6, 37.6, 39.0] : [31.9, 34.3]).map(distAt)); PUD.sort((a, b) => a - b);
const P = { t: 3, s: 0, x: L2, v: V, yaw: 0, roll: 0, pitch: 0, cx: L2, remain: 0 };
function filmPose(t) {
  const e = 0.04, x = laneAt(t), dx = (laneAt(t + e) - laneAt(t - e)) / (2 * e), ddx = (laneAt(t + e) - 2 * x + laneAt(t - e)) / (e * e), v = speedAt(t);
  Object.assign(P, { t, s: distAt(t), x, v, yaw: -Math.atan2(dx, Math.max(v, 3)), roll: ddx * 0.012, pitch: v < V && v > 0 ? -0.012 : 0, remain: Math.max(0, GOAL - distAt(t)) });
  let c = 0, w = 0; for (let k = 0; k < 14; k++) { const q = Math.exp(-k * 0.22); c += laneAt(t - k * 0.06) * q; w += q; } P.cx = c / w; P.pud = filmPud(t); // 카메라가 살짝 늦게 따라온다
}
const filmPud = (t) => { const s = PUD.filter((p) => p <= distAt(t) + 1.4).pop(); return s == null ? -99 : t - (distAt(t) + 1.4 - s) / V; };
const look = new THREE.Vector3();
function place(t) {
  taxi.position.set(P.x, 0, -P.s); taxi.rotation.y = P.yaw;
  const b = taxi.userData.body, bump = Math.sin(P.s * 1.9) * 0.004 + Math.sin(P.s * 4.7 + 1) * 0.0025; b.position.y = bump * Math.min(1, P.v / 6); b.rotation.z = P.roll; b.rotation.x = P.pitch + bump * 0.25;
  spin(taxi, P.s, P.yaw * 0.5);
  for (const c of same) { if (!c.live) c.s = Math.min(c.s0 + c.v * t, c.max); else { c.m.rotation.y = c.yaw || 0; c.m.visible = c.s - P.s < 300 && c.s < 885; } c.m.position.set(c.x, 0, -c.s); spin(c.m, c.s); }
  for (const c of opp) { if (c.live) c.m.rotation.y = Math.PI + (c.yaw || 0); else c.s = c.s0 + 60 * 13 * Math.ceil((P.s - 60 - (c.s0 - c.v * t)) / 780) - c.v * t; c.m.position.set(c.x, 0, -c.s); c.m.visible = c.s - P.s < 300 && c.s < 885; spin(c.m, -c.s); }
  const k = Math.min(1, P.v / V), sh = (Math.sin(t * 7.3) * 0.006 + Math.sin(t * 12.7) * 0.004) * k;
  const ox = 0.62 * P.cx + 0.38 * P.x;
  let e = FILM ? Math.min(1, Math.max(0, (t - 42.2) / 3.6)) : 0; e = e * e * (3 - 2 * e); // 도착하면 손님 쪽으로 천천히 다가간다
  cam.position.set(ox * 0.96 + sh + 1.05 * e, 2.08 + sh * 0.7 - 0.25 * e, -P.s + 7.9 - 1.3 * e); look.set(ox * 0.97 + (P.x - P.cx) * 0.3 + 0.55 * e, 1.5 + 0.05 * e, -P.s - 14); if (window.CLOSE) { const c = window.CLOSE; cam.position.set(P.x + c[0], c[1], -P.s + c[2]); look.set(P.x + c[3], c[4], -P.s + 1); } if (window.EYE) { const e = window.EYE; cam.position.x += e[0]; cam.position.y += e[1]; cam.position.z += e[2]; look.x += e[3]; look.y += e[4]; look.z += e[5]; } cam.lookAt(look);
  guest.userData.arm.rotation.z = 0.32 + Math.sin(t * 5.2) * 0.16;
  world.far.grp.position.set(cam.position.x * 0.9, 0, cam.position.z - 900 + P.s * 0.25);
}

// ---------- 한 장 그리기: 반사 → 본 장면 → 모션 블러와 색 보정 ----------
let post = null; const cam2 = new THREE.PerspectiveCamera(), BIAS = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1), mRef = new THREE.Matrix4(), refRT = new THREE.WebGLRenderTarget(540, 960, { type: THREE.HalfFloatType }); U.mRef.value = mRef;
const dummy = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); dummy.needsUpdate = true; const caps = [];
scene.traverse((o) => { if (o.userData.cap) o.userData.cap.forEach((m) => caps.push([m.material, m.material.emissive.clone(), m.material.emissiveIntensity])); });
const fxObjs = []; scene.traverse((o) => { if (o.userData.fx) fxObjs.push(o); });
function draw(t, A) { // A: 전역 세기 {shadow, sss, spray, vol, mb, grade}
  light(A.shadow); U.uSss.value = A.sss; caps.forEach(([m, c, i]) => { m.emissive.copy(c); m.emissiveIntensity = i * (1 + 0.2 * A.sss); });
  const px = (gl.getDrawingBufferSize(new THREE.Vector2()).y / 2) / Math.tan((cam.fov * Math.PI) / 360);
  for (const { p, c } of sprays) { p.visible = A.spray > 0 && c.m.visible && (c.main || Math.abs(c.s - P.s - 20) < 48); const u = p.material.uniforms; u.uT.value = t + (c.main ? 0 : c.x); u.uA.value = A.spray; u.uPx.value = px; if (c.main) u.uP.value = U.uStR.value > 0 ? P.pud ?? -99 : -99; u.uV.value = Math.max(0, c.main ? P.v : !c.live && c.s >= c.max ? 0 : c.v) / 13.9; }
  let h = 0; const hp = carHalo.geometry.attributes; const put = (x, y, z, r, gg, b, s) => { if (h < 80) { hp.position.setXYZ(h, x, y, z); hp.aC.setXYZW(h, r, gg, b, s); h++; } };
  for (const { b, c } of beams) { const vis = A.vol > 0 && c.m.visible && (c.main || Math.abs(c.s - P.s - 30) < 75); b.visible = vis; const u = b.userData.mat.uniforms; u.uA.value = A.vol; u.uT.value = t; if (vis && !c.main) { const op = c.x < 0, L = c.m.userData.bus ? 5.45 : 2.5, w = c.m.userData.bus ? 1.02 : 0.68; for (const q of [-w, w]) { if (op) put(c.x + q, c.m.userData.bus ? 0.85 : 0.65, -c.s + L, 1, 0.94, 0.8, 1.5); else put(c.x + q, 0.83, -c.s + L, 1, 0.09, 0.05, 0.75); } } }
  if (A.vol > 0) { const z = -P.s + 2.5; for (const q of [-0.66, 0.66]) put(P.x + q * Math.cos(P.yaw), 0.83, z, 1, 0.08, 0.05, 0.8); put(P.x, 1.57, -P.s + 0.16, 1, 0.70, 0.34, 0.5); }
  carHalo.geometry.setDrawRange(0, h); hp.position.needsUpdate = hp.aC.needsUpdate = true; carHalo.material.uniforms.uA.value = A.vol * 0.8; carHalo.material.uniforms.uPx.value = lamps.halo.material.uniforms.uPx.value = px;
  lamps.mat.uniforms.uA.value = A.vol; lamps.mat.uniforms.uT.value = t; lamps.halo.material.uniforms.uA.value = A.vol; lamps.halo.visible = carHalo.visible = A.vol > 0;
  U.tRef.value = dummy;
  if (U.uR.value[6] > 0) {
    cam2.copy(cam, false); cam2.position.y = -cam.position.y; cam2.up.set(0, 1, 0); cam2.lookAt(look.x, -look.y, look.z); cam2.updateMatrixWorld(); mRef.multiplyMatrices(BIAS, cam2.projectionMatrix).multiply(cam2.matrixWorldInverse);
    const vis = fxObjs.map((o) => o.visible); fxObjs.forEach((o) => { o.visible = false; }); world.road.visible = false; dome.position.copy(cam2.position); gl.setRenderTarget(refRT); gl.render(scene, cam2); dome.position.copy(cam.position); world.road.visible = true; fxObjs.forEach((o, i) => { o.visible = vis[i]; });
    U.tRef.value = refRT.texture; sun.shadow.autoUpdate = false;
  }
  gl.setRenderTarget(post.rt); gl.render(scene, cam); post.run(cam, U, Math.max(0, P.v), (window.MB ?? (U.uStR.value > 0 ? 0.017 : 0.030)) * A.mb, A.grade, t);
}

// ---------- 화면 글자 ----------
const W = 1080, H = 1920, out = document.getElementById('c'), g = out.getContext('2d');
const ease = (u) => 1 - Math.pow(1 - Math.min(1, Math.max(0, u)), 3);
function text(s, x, y, size, w, color, align = 'left') { g.font = `${w} ${size}px ${FONT}`; g.textAlign = align; g.fillStyle = color; g.fillText(s, x, y); }
const shadow = (a, b = 14) => { g.shadowColor = `rgba(0,0,0,${a})`; g.shadowBlur = b; g.shadowOffsetY = 2; };
function hud() {
  g.textBaseline = 'alphabetic'; shadow(0.45);
  text('예약 손님까지', 72, 236, 32, 500, '#fff'); const d = Math.round(P.remain); text(String(d), 70, 322, 88, 800, '#fff'); const w = g.measureText(String(d)).width; text('m', 78 + w, 322, 44, 600, '#fff');
  text('km/h', W - 72, 322, 36, 500, '#fff', 'right'); text(String(Math.round(P.v * 3.6)), W - 172, 322, 88, 800, '#fff', 'right');
  g.shadowColor = 'transparent'; const u = 1 - P.remain / (GOAL - distAt(3)); g.fillStyle = 'rgba(255,255,255,.38)'; g.fillRect(72, 350, W - 144, 5); g.fillStyle = '#f08a2c'; g.fillRect(72, 350, (W - 144) * Math.min(1, Math.max(0, u)), 5);
}
const CAPS = [[3.1, 6.4, ['그냥 만들어 달라고 하면', '이렇게 나옵니다'], '처음 결과'], [6.5, 9.95, ['감탄사 말고', '정확한 이름이 필요합니다'], '"더 진짜처럼" ✕']];
// 기술 이름 자막: 10초부터 2.5초마다 하나씩
const T0 = 10, STEP = 2.5, READY = 12; // READY = 지금까지 구현한 기술 수
const DESC = ['종이 바닥이 아스팔트로', '갈라진 틈이 살아나고', '젖은 자리만 빛납니다', '차가 땅에 붙고', '도시의 밤빛이 내려오고', '가로수가 길을 덮습니다', '고인 물에 간판이 뜨고', '포장마차가 빛을 머금습니다', '바퀴가 물을 가르고', '전조등이 밤을 뚫습니다', '이제야 속도가 붙고', '마지막은 색입니다'];
for (let i = 0; i < READY; i++) CAPS.push([T0 + i * STEP, T0 + (i + 1) * STEP - 0.05, [TECH[i], DESC[i]], (i + 1) + ' / 12', true]);
// 자막이 뜨고 0.35초 뒤, 차에서 앞쪽으로 번져 나가며 적용된다
const radiusAt = (t, i) => { const u = t - (T0 + i * STEP + 0.35); return i >= READY || u < 0 ? 0 : u > 1 ? 1e4 : 420 * u * u * u + 45 * u; };
function caption(t) {
  for (const [a, b, lines, tag, tech] of CAPS) if (t >= a && t < b) {
    const k = ease((t - a) / 0.28) * ease((b - t) / 0.18); g.globalAlpha = k; shadow(0.55, 20); const y = 520 + (1 - k) * 14;
    text(tag, W / 2, y, 40, 600, '#ffd9b0', 'center'); if (tech) { text(lines[0], W / 2, y + 100, 88, 800, '#fff', 'center'); text(lines[1], W / 2, y + 172, 46, 500, '#fff', 'center'); } else lines.forEach((l, i) => text(l, W / 2, y + 88 + i * 84, 68, 800, '#fff', 'center')); g.globalAlpha = 1; g.shadowColor = 'transparent';
  }
}

if (FILM) {
  out.width = W; out.height = H; gl.setPixelRatio(1); gl.setSize(W, H, false);
  post = makePost(gl, W, H, 4);
  const sm = (u) => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); };
  const render = (t, n) => { // n: 앞에서부터 켤 기술 수. null이면 시간표대로
    filmPose(t); place(t); U.uT.value = t; for (let i = 0; i < 12; i++) U.uR.value[i] = n == null ? radiusAt(t, i) : i < n ? 1e4 : 0;
    const a = (i, d = 0.7) => (n == null ? sm((t - (T0 + i * STEP + 0.35)) / d) : +(n > i)); draw(t, { shadow: a(5), sss: a(7, 1), spray: a(8, 0.6), vol: a(9, 0.8), mb: a(10, 0.5), grade: a(11, 0.9) });
  };
  const title = (a, b, t, fn) => { if (t < a || t >= b) return; const k = ease((t - a) / 0.28) * ease((b - t) / 0.18); g.globalAlpha = k; shadow(0.6, 22); fn((1 - k) * 14); g.globalAlpha = 1; g.shadowColor = 'transparent'; };
  window.frame = (t, ui = true, q = 0.93, force = null) => {
    if (force != null) { render(t, force); g.drawImage(gl.domElement, 0, 0); return out.toDataURL('image/jpeg', q); }
    if (t < 3) { // 첫 장면: 완성 화면
      render(t + 27.2, 12); g.drawImage(gl.domElement, 0, 0);
      title(0.0, 2.95, t + 0.28, (y) => { text('Claude가 코드로 만든', W / 2, 560 + y, 60, 700, '#fff', 'center'); text('서울 택시', W / 2, 686 + y, 132, 900, '#fff', 'center'); });
      return out.toDataURL('image/jpeg', q);
    }
    render(t, null); g.drawImage(gl.domElement, 0, 0);
    const A = 40.2, B = 43.7; // 처음과 지금을 같은 화면에서 비교
    if (t >= A && t < B) {
      const x = Math.round(W * 0.5 * (ease((t - A) / 0.55) - ease((t - (B - 0.45)) / 0.45))); if (x > 2) { render(t, 0); g.save(); g.beginPath(); g.rect(0, 0, x, H); g.clip(); g.drawImage(gl.domElement, 0, 0); g.restore(); g.fillStyle = '#fff'; g.fillRect(x - 3, 0, 6, H); }
      if (x > W * 0.42) { shadow(0.6, 16); text('처음', x / 2, 1500, 52, 800, '#fff', 'center'); text('지금', x + (W - x) / 2, 1500, 52, 800, '#fff', 'center'); g.shadowColor = 'transparent'; }
    }
    if (ui) { if (t < 44.2) { g.globalAlpha = Math.min(1, Math.max(0, (44.2 - t) / 0.3)); hud(); g.globalAlpha = 1; } caption(t); }
    title(40.35, 43.75, t, (y) => { text('같은 길', W / 2, 560 + y, 60, 600, '#fff', 'center'); text('단어 열두 개 차이', W / 2, 668 + y, 98, 900, '#fff', 'center'); });
    title(44.1, 60, t, (y) => { text("댓글에 '택시'", W / 2, 440 + y, 112, 900, '#fff', 'center'); text('열두 단어 지시문을 보내드립니다', W / 2, 530 + y, 50, 600, '#fff', 'center'); });
    return out.toDataURL('image/jpeg', q);
  };
  if (F2) window.frame2 = makeEp2({ W, H, g, gl, out, U, UM, P, cam, THREE, render, place, text, shadow, ease, sm, title, hud, real, cars2, street });
  window.mix = async (a, b, on) => { // 영상용 소리: 게임과 같은 규칙으로 한 번에 계산
    const ac = new OfflineAudioContext(2, Math.round((b - a) * 48000), 48000), S = await makeSound(ac), log = []; S.out.gain.value = 1;
    for (const [k, t0] of Object.entries(on)) { S.bus[k].gain.setValueAtTime(0, 0); S.bus[k].gain.setValueAtTime(0, Math.max(0, t0 - a)); S.bus[k].gain.linearRampToValueAtTime(1, Math.max(0, t0 - a) + 0.25); }
    let last = null; for (let t = a; t < b; t += 1 / 60) { filmPose(t); place(t); S.update(t - a, { v: P.v, gas: t > 40 ? -1 : 0.2, s: P.s, x: P.x, cars: [...same, ...opp] }); if (last != null && P.pud > -90 && P.pud > last + 0.5) { S.splash(t - a, P.v); log.push(+t.toFixed(2)); } last = P.pud; }
    const r = await ac.startRendering(), l = r.getChannelData(0), q = r.getChannelData(1), o = new Int16Array(l.length * 2); for (let i = 0; i < l.length; i++) { o[i * 2] = Math.max(-1, Math.min(1, l[i])) * 32767; o[i * 2 + 1] = Math.max(-1, Math.min(1, q[i])) * 32767; }
    const u = new Uint8Array(o.buffer); let z = ''; for (let i = 0; i < u.length; i += 32768) z += String.fromCharCode(...u.subarray(i, i + 32768)); return { log, pcm: btoa(z) };
  };
  window.stats = () => ({ tri: gl.info.render.triangles, calls: gl.info.render.calls, goal: GOAL - distAt(3) });
  window.ep2 = (on, tex, st) => { real.set(!!on); UM.uTex.value = tex; street(!!st); }; modelReady().then(() => { window.ready = true; });
} else {
  const resize = () => { const d = gl.getDrawingBufferSize(new THREE.Vector2()); post ? post.size(d.x, d.y) : (post = makePost(gl, d.x, d.y, 4)); refRT.setSize((d.x / 2) | 0, (d.y / 2) | 0); };
  startGame({ THREE, gl, cam, out, P, U, UM, L1, L2, V, START, PUD, same, opp, guest, zone, real, street, place, draw, resize });
}
