import * as THREE from 'three';

// 고정 시드 난수: 다시 렌더해도 항상 같은 거리가 나온다
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const FONT = '"Noto Sans CJK KR","Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';

export const ROAD_HALF = 6.9, WALK_END = 10.7;
export const START = 30, LENGTH = 900;
export const CROSS = [118, 352, 640]; // 횡단보도가 있는 교차로(진행 거리 m)

// ---------- 삼각형 모으개: 구간마다 한 덩어리로 묶어 그리기 횟수를 줄인다 ----------
class Bag {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.l = []; }
  quad(a, b, c, d, n, col, uv = [0, 0, 1, 1], lit = 0) {
    const [u0, v0, u1, v1] = uv;
    this.p.push(...a, ...b, ...c, ...a, ...c, ...d);
    for (let i = 0; i < 6; i++) { this.n.push(...n); this.c.push(col.r, col.g, col.b); this.l.push(lit); }
    this.u.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
  }
  box(x0, x1, y0, y1, z0, z1, col, lit = 0) {
    const Q = (a, b, c, d, n) => this.quad(a, b, c, d, n, col, undefined, lit);
    Q([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]);
    Q([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1]);
    Q([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0]);
    Q([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0]);
    Q([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0]);
    Q([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0]);
  }
  // 도로를 향한 면(좌우 벽)에 붙는 사각형. side=+1이면 오른쪽 건물
  wall(side, x, y0, y1, z0, z1, col, uv, lit) {
    if (side > 0) this.quad([x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], [-1, 0, 0], col, uv, lit);
    else this.quad([x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1], [1, 0, 0], col, uv, lit);
  }
  mesh(mat) {
    if (!this.p.length) return null;
    const g = new THREE.BufferGeometry();
    const f = (a, k) => new THREE.Float32BufferAttribute(a, k);
    g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3));
    g.setAttribute('color', f(this.c, 3)); g.setAttribute('uv', f(this.u, 2)); g.setAttribute('lit', f(this.l, 1));
    return new THREE.Mesh(g, mat);
  }
}

// ---------- 간판 (실존 상호 없이 업종 이름만) ----------
const NAMES = ['분식', '노래연습장', '약국', '치킨 호프', '24시 국밥', '부동산', '세탁소', '미용실', '당구장', '안경원', '철물점', '꽃집', '한의원', '만화카페', '인쇄 복사', '칼국수', '문구점', '정육점', '사진관', '피아노 학원', '떡볶이', '전당포', '중화요리', '태권도', '빵집', '전파사', '곱창', '치과', '독서실', '여관', '김밥', '다방'];
const VERT = ['노래방', '약국', '치킨', 'PC방', '국밥', '호프', '당구장', '미용실', '치과', '한의원', '모텔', '횟집', '학원', '안경', '분식', '사우나', '곱창', '만화방', '부동산', '커피', '족발', '냉면', '헬스', '태권도', '세탁', '찜질방', '정육', '인쇄', '볼링장', '다방', '순대', '빵집'];
const PAL = [['#b3261e', '#fff'], ['#f4f1ea', '#1d3f8f'], ['#1f4fa3', '#fff'], ['#f2c230', '#3a1a10'], ['#1c6b3f', '#fff'], ['#f4f1ea', '#b3261e'], ['#2a2a2e', '#ffd36b'], ['#6b2140', '#fff'], ['#f4f1ea', '#1c6b3f'], ['#e06a1f', '#fff']];
function signAtlas() {
  const S = 2048, cv = document.createElement('canvas'); cv.width = cv.height = S;
  const g = cv.getContext('2d'), r = rng(77);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 0; i < 32; i++) {
    const x = (i % 4) * 512, y = Math.floor(i / 4) * 128, [bg, fg] = PAL[Math.floor(r() * PAL.length)];
    g.fillStyle = bg; g.fillRect(x, y, 512, 128);
    g.fillStyle = fg;
    let fs = 92; g.font = `800 ${fs}px ${FONT}`;
    const w = g.measureText(NAMES[i]).width; if (w > 440) { fs *= 440 / w; g.font = `800 ${fs}px ${FONT}`; }
    g.fillText(NAMES[i], x + 256, y + 68);
  }
  for (let i = 0; i < 32; i++) {
    const x = (i % 16) * 128, y = 1024 + Math.floor(i / 16) * 512, [bg, fg] = PAL[Math.floor(r() * PAL.length)];
    g.fillStyle = bg; g.fillRect(x, y, 128, 512);
    g.fillStyle = fg;
    const t = [...VERT[i]], step = Math.min(118, 470 / t.length);
    g.font = `800 ${Math.min(98, step * 0.9)}px ${FONT}`;
    t.forEach((ch, k) => g.fillText(ch, x + 64, y + 256 + (k - (t.length - 1) / 2) * step + 4));
  }
  const tx = new THREE.CanvasTexture(cv);
  tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
  return tx;
}
const hUV = (i) => { const e = 0.002, c = i % 4, w = Math.floor(i / 4); return [c / 4 + e, 1 - (w + 1) / 16 + e, (c + 1) / 4 - e, 1 - w / 16 - e]; };
const vUV = (i) => { const e = 0.002, c = i % 16, w = Math.floor(i / 16); return [c / 16 + e, 0.5 - (w + 1) / 4 + e, (c + 1) / 16 - e, 0.5 - w / 4 - e]; };

export function buildWorld(scene) {
  const C = (h) => new THREE.Color(h), r = rng(2026);
  const mats = {
    solid: new THREE.MeshLambertMaterial({ vertexColors: true }),
    glass: new THREE.MeshLambertMaterial({ vertexColors: true }),
    sign: new THREE.MeshLambertMaterial({ vertexColors: true, map: signAtlas() }),
  };
  for (const k in mats) mats[k].defines = { HAS_LIT: 1 };
  const CH = 60, chunks = [];
  const at = (s) => chunks[Math.max(0, Math.floor(s / CH))] ??= { solid: new Bag(), glass: new Bag(), sign: new Bag() };
  const WALLS = ['#b9b2a6', '#a89c8c', '#8f6f5c', '#c4beb4', '#9aa0a3', '#a3806a', '#d0cabd', '#7f8488'].map(C);
  const TRIM = C('#5c5f63'), GL = C('#4d6473'), WHITE = C('#ffffff');

  for (const side of [-1, 1]) {
    let s = -20;
    while (s < LENGTH) {
      const w = 8 + r() * 7;
      const hit = CROSS.find((c) => s < c + 5 && s + w > c - 5);
      if (hit) { s = hit + 5; if (s < hit + 5) continue; }
      const b = at(s), F = 3.1 + r() * 0.3, floors = 3 + Math.floor(r() * 5), H = 3.7 + (floors - 1) * F + 0.7;
      const set = r() * 0.5, x = side * (WALL + set), xb = side * (WALL + set + 11), z0 = -(s + w - 0.25), z1 = -s;
      const wall = WALLS[Math.floor(r() * WALLS.length)].clone().offsetHSL(0, 0, (r() - 0.5) * 0.06);
      b.solid.box(Math.min(x, xb), Math.max(x, xb), 0, H, z0, z1, wall);
      // 층 사이 띠, 옥상 난간, 물탱크
      const lip = x - side * 0.09;
      for (let f = 1; f <= floors; f++) { const y = f === floors ? H - 0.35 : 3.7 + (f - 1) * F - 0.2; b.solid.box(Math.min(x, lip), Math.max(x, lip), y, y + 0.22, z0, z1, wall.clone().multiplyScalar(0.82)); }
      if (r() < 0.45) { const tx = x + side * 3; b.solid.box(tx - 1, tx + 1, H, H + 1.9, z0 + 2, z0 + 4, C(r() < 0.5 ? '#3d6b9c' : '#c9a227')); }
      // 창문
      const cols = Math.max(2, Math.round(w / 2.6)), style = r();
      for (let f = 1; f < floors; f++) for (let c = 0; c < cols; c++) {
        const cw = (w - 0.9) / cols, za = z0 + 0.4 + c * cw + 0.18, zb = za + cw - 0.36, y0 = 3.7 + (f - 1) * F + (style < 0.4 ? 0.35 : 0.85), y1 = 3.7 + f * F - 0.5;
        const lit = r() < 0.5 ? 0.35 + r() * 0.65 : 0;
        b.glass.wall(side, x - side * 0.03, y0, y1, za, zb, GL.clone().multiplyScalar(0.8 + r() * 0.4), undefined, lit);
        b.solid.box(Math.min(x, x - side * 0.06), Math.max(x, x - side * 0.06), y0, y1, (za + zb) / 2 - 0.03, (za + zb) / 2 + 0.03, TRIM);
        if (r() < 0.22) { const ax = x - side * 0.42; b.solid.box(Math.min(x, ax), Math.max(x, ax), y0 - 0.62, y0 - 0.08, za, za + 0.8, C('#d9d8d2')); }
      }
      // 1층 가게: 유리, 가로 간판, 차양
      const shops = w > 11 ? 2 : 1;
      for (let k = 0; k < shops; k++) {
        const sw = (w - 0.6) / shops, za = z0 + 0.2 + k * sw + 0.15, zb = za + sw - 0.3;
        b.glass.wall(side, x - side * 0.03, 0.25, 2.55, za, zb, GL, undefined, 0.6 + r() * 0.4);
        for (let m = 0; m <= 3; m++) { const zz = za + ((zb - za) * m) / 3; b.solid.box(Math.min(x, x - side * 0.07), Math.max(x, x - side * 0.07), 0, 2.6, zz - 0.04, zz + 0.04, TRIM); }
        const sx = x - side * 0.28, L = Math.min(zb - za, 5.2), zc = (za + zb) / 2;
        b.solid.box(Math.min(x, sx), Math.max(x, sx), 2.62, 3.58, zc - L / 2, zc + L / 2, TRIM);
        b.sign.wall(side, sx - side * 0.012, 2.66, 3.54, zc - L / 2 + 0.04, zc + L / 2 - 0.04, WHITE, hUV(Math.floor(r() * 32)), 1);
        if (r() < 0.35) { const ax = x - side * 1.3, col = C(['#8c2f27', '#2f5d46', '#2b4a73', '#c8842c'][Math.floor(r() * 4)]); b.solid.quad([x, 2.6, zb], [ax, 2.2, zb], [ax, 2.2, za], [x, 2.6, za], [-side * 0.3, 0.95, 0], col); b.solid.quad([x, 2.6, za], [ax, 2.2, za], [ax, 2.2, zb], [x, 2.6, zb], [side * 0.3, -0.95, 0], col); }
      }
      // 2층 이상 가로 간판
      for (let f = 1; f < floors; f++) if (r() < 0.42) {
        const y = 3.7 + (f - 1) * F - 0.12, L = 3 + r() * 1.6, zc = z0 + L / 2 + 0.3 + r() * Math.max(0, w - L - 0.8), sx = x - side * 0.2;
        b.solid.box(Math.min(x, sx), Math.max(x, sx), y, y + 0.8, zc - L / 2, zc + L / 2, TRIM);
        b.sign.wall(side, sx - side * 0.012, y + 0.03, y + 0.77, zc - L / 2 + 0.03, zc + L / 2 - 0.03, WHITE, hUV(Math.floor(r() * 32)), 1);
      }
      // 돌출 세로 간판: 달리는 쪽에서 정면으로 보인다
      const nv = 1 + Math.floor(r() * 2.6);
      let yy = 4.0;
      for (let k = 0; k < nv; k++) {
        const h = 2.6 + r() * 1.2, sw = h / 4 + 0.1; if (yy + h > H) break;
        const xa = x - side * 0.25, xc = xa - side * sw, zz = z1 - 0.4 - k * 0.05, lo = Math.min(xa, xc), hi = Math.max(xa, xc), uv = vUV(Math.floor(r() * 32));
        b.solid.box(lo, hi, yy, yy + h, zz - 0.26, zz, TRIM);
        b.sign.quad([lo + 0.03, yy + 0.03, zz + 0.01], [hi - 0.03, yy + 0.03, zz + 0.01], [hi - 0.03, yy + h - 0.03, zz + 0.01], [lo + 0.03, yy + h - 0.03, zz + 0.01], [0, 0, 1], WHITE, uv, 1);
        b.sign.quad([hi, yy, zz - 0.27], [lo, yy, zz - 0.27], [lo, yy + h, zz - 0.27], [hi, yy + h, zz - 0.27], [0, 0, -1], WHITE, uv, 1);
        yy += h + 0.35;
      }
      s += w;
    }
    // 보도와 연석, 가로등, 전봇대, 볼라드
    let a = -20;
    const seg = (s0, s1) => {
      for (let q = s0; q < s1; q += CH) {
        const e = Math.min(s1, q + CH), b = at(q), x0 = side * ROAD_HALF, xk = side * (ROAD_HALF + 0.18), x1 = side * 24;
        b.solid.box(Math.min(x0, xk), Math.max(x0, xk), 0, 0.16, -e, -q, C('#b5b3ad'));
        b.solid.box(Math.min(xk, x1), Math.max(xk, x1), 0, 0.15, -e, -q, C('#a39c92'));
      }
    };
    for (const c of CROSS) { seg(a, c - 4.6); a = c + 4.6; }
    seg(a, LENGTH);
    const clear = (q) => CROSS.every((c) => Math.abs(q - c) > 7);
    for (let q = side > 0 ? 6 : 20; q < LENGTH; q += 28) if (clear(q)) {
      const b = at(q).solid, x = side * 7.5, m = C('#4b5257');
      b.box(x - 0.07, x + 0.07, 0, 8.2, -q - 0.07, -q + 0.07, m);
      const e = x - side * 2.3; b.box(Math.min(x, e), Math.max(x, e), 8.1, 8.2, -q - 0.05, -q + 0.05, m);
      const h = e - side * 0.75; b.box(Math.min(e, h), Math.max(e, h), 8.05, 8.19, -q - 0.16, -q + 0.16, C('#d8d5cc'), 2);
    }
    for (let q = 12; q < LENGTH; q += 34) if (clear(q)) {
      const b = at(q).solid, x = side * 10.1;
      b.box(x - 0.14, x + 0.14, 0, 9.4, -q - 0.14, -q + 0.14, C('#8b8881'));
      b.box(x - 0.9, x + 0.9, 8.6, 8.72, -q - 0.06, -q + 0.06, C('#5d5a55'));
      b.box(x - 0.9, x + 0.9, 7.9, 8.0, -q - 0.06, -q + 0.06, C('#5d5a55'));
      b.box(x - 0.5, x - 0.12, 6.7, 7.6, -q - 0.22, -q + 0.22, C('#9a9c9a'));
    }
    for (let q = 2; q < LENGTH; q += 2.4) if (CROSS.some((c) => Math.abs(q - c) < 9 && Math.abs(q - c) > 4.8)) at(q).solid.box(side * 7.3 - 0.07, side * 7.3 + 0.07, 0.1, 0.95, -q - 0.07, -q + 0.07, C('#c98f2a'));
  }
  // 신호등
  for (const c of CROSS) for (const side of [-1, 1]) {
    const b = at(c).solid, z = -(c + 5.4), x = side * 7.4, e = side * 2.6, m = C('#3f454a');
    b.box(x - 0.1, x + 0.1, 0, 6.1, z - 0.1, z + 0.1, m); b.box(Math.min(x, e), Math.max(x, e), 5.9, 6.02, z - 0.06, z + 0.06, m);
    b.box(e - 0.65, e + 0.65, 5.45, 5.9, z - 0.1, z + 0.12, C('#1f2326'));
    ['#5a1c18', '#5a4a18', '#23c17a'].forEach((h, i) => b.box(e - 0.5 + i * 0.4, e - 0.24 + i * 0.4, 5.54, 5.8, z + 0.12, z + 0.14, C(h), i === 2 ? 3 : 0));
  }
  chunks.forEach((c, i) => { if (!c) return; for (const k of ['solid', 'glass', 'sign']) { const m = c[k].mesh(mats[k]); if (m) { m.userData.s = i * CH; scene.add(m); } } });

  // 전깃줄
  const wp = [];
  for (const side of [-1, 1]) for (const [dx, y] of [[-0.8, 8.7], [0, 8.7], [0.8, 8.7], [-0.6, 7.95], [0.6, 7.95]])
    for (let q = 12; q < LENGTH - 34; q += 34) for (let k = 0; k < 8; k++) {
      const p = (j) => { const u = j / 8; wp.push(side * 10.1 + dx, y - 4 * 0.55 * u * (1 - u), -(q + 34 * u)); };
      p(k); p(k + 1);
    }
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3));
  scene.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: '#33363a' })));

  buildTents(scene, mats);
  buildTrees(scene, r);
  const road = buildRoad(scene);
  const far = buildFar(scene);
  return { mats, road, far, chunks };
}
const WALL = WALK_END;

function buildTrees(scene, r) {
  const pos = [];
  for (const side of [-1, 1]) for (let q = side > 0 ? 14 : 9; q < LENGTH; q += 9.5) {
    if (CROSS.some((c) => Math.abs(q - c) < 9)) continue;
    if (side > 0 && q > 396 && q < 421) continue; // 포장마차 자리
    if (Math.abs(((q - (side > 0 ? 6 : 20)) % 28 + 28) % 28) < 1.6) continue;
    pos.push([side * 8.3, q + (r() - 0.5) * 0.02, 0.85 + r() * 0.35, r() * 6.28]);
  }
  const p = [], n = [], c = [], uv = [], lt = [], v = new THREE.Vector3(), col = new THREE.Color();
  const e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  // 잎: 작은 사각형 수백 장. 법선은 나무 중심에서 바깥으로 두어 부드럽게 보이게 한다
  const blobs = [[0, 4.6, 0, 1.45], [0.8, 4.0, 0.4, 1.0], [-0.8, 4.1, -0.3, 1.0], [0.2, 5.6, -0.2, 1.05], [-0.3, 3.8, 0.8, 0.9], [0.3, 4.2, -0.9, 0.95]];
  for (const [bx, by, bz, R] of blobs) for (let i = 0; i < 120; i++) {
    v.set(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1).normalize().multiplyScalar(R * (0.72 + r() * 0.3));
    const q = v.clone().add(new THREE.Vector3(bx, by, bz)), nn = q.clone().sub(new THREE.Vector3(0, 4.2, 0)).normalize();
    e1.set(r() - 0.5, r() - 0.5, r() - 0.5).normalize(); e2.copy(e1).cross(v).normalize(); e1.copy(e2).cross(v).normalize();
    const k = 0.24 + r() * 0.14, sd = Math.floor(r() * 90), rad = Math.min(1, q.clone().sub(new THREE.Vector3(0, 4.3, 0)).length() / 2.1); uv.push(0, 0, sd, 1, 0, sd, 1, 1, sd, 0, 0, sd, 1, 1, sd, 0, 1, sd); for (let m = 0; m < 6; m++) lt.push(rad);
     e1.multiplyScalar(k); e2.multiplyScalar(k * 0.8);
    const P = (a, b) => [q.x + e1.x * a + e2.x * b, q.y + e1.y * a + e2.y * b, q.z + e1.z * a + e2.z * b];
    const A = P(-1, 0), B = P(0, -1), D = P(1, 0), E = P(0, 1);
    p.push(...A, ...B, ...D, ...A, ...D, ...E);
    col.set('#5d7a3a').offsetHSL((r() - 0.6) * 0.05, 0, (r() - 0.5) * 0.12);
    for (let m = 0; m < 6; m++) { n.push(nn.x, nn.y, nn.z); c.push(col.r, col.g, col.b); }
  }
  const lg = new THREE.BufferGeometry();
  lg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); lg.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); lg.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); lg.setAttribute('leaf', new THREE.Float32BufferAttribute(uv, 3)); lg.setAttribute('lit', new THREE.Float32BufferAttribute(lt, 1));
  const tg = new THREE.CylinderGeometry(0.09, 0.15, 3.9, 8); tg.translate(0, 1.95, 0);
  // 거리별로 나눠 화면 밖 나무는 그리지 않는다
  const lm = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), tm = new THREE.MeshLambertMaterial({ color: '#6a5a4a' });
  lm.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 leaf; varying vec2 vUv2; varying float vSeed;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvUv2=leaf.xy; vSeed=leaf.z;'); };
  lm.defines = { HAS_LIT: 1 }; scene.userData.leaf = lm;
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  for (let k = 0; k * 60 < LENGTH; k++) {
    const set = pos.filter((a) => Math.floor(a[1] / 60) === k); if (!set.length) continue;
    for (const [g, m] of [[lg, lm], [tg, tm]]) {
      const im = new THREE.InstancedMesh(g, m, set.length);
      set.forEach(([x, q, s, a], i) => im.setMatrixAt(i, M.compose(new THREE.Vector3(x, 0.12, -q), Q.setFromAxisAngle(up, a), new THREE.Vector3(s, s, s))));
      im.computeBoundingSphere(); im.castShadow = true; im.userData.s = k * 60; scene.add(im);
    }
  }
}

function buildRoad(scene) {
  const g = new THREE.PlaneGeometry(60, LENGTH + 60, 1, 60); g.rotateX(-Math.PI / 2); g.translate(0, 0, -LENGTH / 2 + 30);
  const m = new THREE.MeshLambertMaterial({ color: '#8d8f91' });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vW;
      float bar(float x,float c,float w){float a=fwidth(x)*.75+1e-4;return 1.-smoothstep(w*.5-a,w*.5+a,abs(x-c));}
      float span(float x,float a,float b){float e=fwidth(x)*.75+1e-4;return smoothstep(a-e,a+e,x)*(1.-smoothstep(b-e,b+e,x));}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { float x=vW.x, s=-vW.z; float w=0., y=0.;
        float cr=1e3; ${CROSS.map((c) => `cr=min(cr,abs(s-${c.toFixed(1)}));`).join('')}
        float open=smoothstep(8.6,8.7,cr);
        y=max(bar(x,-.14,.11),bar(x,.14,.11))*open;
        float dash=mod(s,8.); w=bar(abs(x),3.45,.13)*span(dash,0.,3.)*open;
        w=max(w,bar(abs(x),6.45,.13)*open);
        w=max(w,bar(cr,7.4,.45)*span(x,.3,6.4)*step(0.,1.));
        w=max(w,span(cr,-1.,2.1)*span(mod(x+.45,.9),0.,.46)*span(x,-6.5,6.5));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80),w);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.52,.07),y);
      }`);
  };
  const road = new THREE.Mesh(g, m); scene.add(road); return road;
}

// 멀리 보이는 산 능선과 전망탑 실루엣. 카메라를 천천히 따라간다
function buildFar(scene) {
  const grp = new THREE.Group(), r = rng(9), sh = new THREE.Shape();
  sh.moveTo(-420, -20);
  for (let x = -420; x <= 420; x += 6) { const h = 92 * Math.exp(-(((x + 20) / 120) ** 2)) + 38 * Math.exp(-(((x - 190) / 110) ** 2)) + 42 * Math.exp(-(((x + 260) / 90) ** 2)); sh.lineTo(x, h + 8 + (r() - 0.5) * 2.2); }
  sh.lineTo(420, -20);
  const mat = new THREE.MeshBasicMaterial({ color: '#93a29f', fog: false });
  const haze = { value: new THREE.Color('#c9d2d8') }; // 능선 아래쪽은 도시 안개에 잠긴다
  mat.onBeforeCompile = (p) => { p.uniforms.haze = haze; p.vertexShader = p.vertexShader.replace('#include <common>', '#include <common>\nvarying float hy;').replace('#include <begin_vertex>', '#include <begin_vertex>\nhy=position.y;'); p.fragmentShader = p.fragmentShader.replace('#include <common>', '#include <common>\nvarying float hy; uniform vec3 haze;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb=mix(haze,diffuseColor.rgb,smoothstep(8.,88.,hy)*.9+.0);'); };
  grp.add(new THREE.Mesh(new THREE.ShapeGeometry(sh), mat));
  const cyl = (a, b, h, y, mat) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(a, b, h, 14), mat); m.position.set(-20, y, 1); grp.add(m); };
  const tower = new THREE.MeshBasicMaterial({ color: '#93a29f', fog: false });
  cyl(2.2, 3, 34, 116, tower); cyl(7, 5, 9, 134, tower); cyl(5, 6.5, 6, 141, tower); cyl(0.7, 1.4, 34, 160, tower);
  scene.add(grp); return { grp, mat, tower, haze };
}

// ---------- 포장마차 3동 ----------
function buildTents(scene, mats) {
  const t = new Bag(), f = new Bag(), C = (h) => new THREE.Color(h), O = C('#cf5a1c'), X0 = 7.42, X1 = 9.68, xm = 8.55, H = 2.05, HR = 2.62;
  for (let i = 0; i < 3; i++) {
    const c = -(402.0 + 6 * i), a = c - 2.35, b = c + 2.35, y0 = 0.15;
    t.quad([X0, y0, a], [X0, y0, b], [X0, H, b], [X0, H, a], [-1, 0, 0], O); t.quad([X1, y0, b], [X1, y0, a], [X1, H, a], [X1, H, b], [1, 0, 0], O);
    t.quad([X0, y0, b], [X1, y0, b], [X1, H, b], [X0, H, b], [0, 0, 1], O); t.quad([X1, y0, a], [X0, y0, a], [X0, H, a], [X1, H, a], [0, 0, -1], O);
    t.quad([X0, H, b], [X1, H, b], [xm, HR, b], [xm, HR, b], [0, 0, 1], O);
    const n = Math.hypot(HR - H, xm - X0), nx = (HR - H) / n, ny = (xm - X0) / n;
    t.quad([X0 - 0.15, H - 0.07, b + 0.12], [xm, HR, b + 0.12], [xm, HR, a - 0.12], [X0 - 0.15, H - 0.07, a - 0.12], [-nx, ny, 0], O); t.quad([xm, HR, b + 0.12], [X1 + 0.15, H - 0.07, b + 0.12], [X1 + 0.15, H - 0.07, a - 0.12], [xm, HR, a - 0.12], [nx, ny, 0], O);
    for (const [x, z] of [[X0, a], [X0, b], [X1, a], [X1, b]]) f.box(x - 0.03, x + 0.03, 0.15, H, z - 0.03, z + 0.03, C('#6d7074'));
    for (let k = 0; k < 3; k++) { const z = c - 1.4 + k * 1.3; f.box(7.16, 7.4, 0.15, 0.58, z - 0.13, z + 0.13, C(k % 2 ? '#2456a6' : '#b8322a')); }
  }
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), mesh = t.mesh(m); mesh.castShadow = true; scene.add(mesh, f.mesh(mats.solid)); scene.userData.tarp = m;
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 112; const g = cv.getContext('2d'); g.fillStyle = '#f3ead8'; g.fillRect(0, 0, 512, 112); g.fillStyle = '#b3261e'; g.font = `900 82px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('포장마차', 256, 60);
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; const lm = new THREE.MeshLambertMaterial({ map: tx, emissive: '#fff', emissiveMap: tx, emissiveIntensity: 0.12 });
  for (let i = 0; i < 3; i++) { const c = -(402.0 + 6 * i); const a = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.37), lm); a.position.set(xm, 2.2, c + 2.5); scene.add(a); const b = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.41), lm); b.position.set(7.2, 1.98, c); b.rotation.y = -Math.PI / 2; scene.add(b); }
}

// ---------- 예약 손님: 인도에 서서 손을 든다 ----------
export function makePassenger() {
  const g = new THREE.Group(), L = (c) => new THREE.MeshLambertMaterial({ color: c }), coat = L('#39506b'), pants = L('#24262b'), skin = L('#c99a78'), hair = L('#1b1714'), bag = L('#8a4a2a');
  const add = (geo, m, x, y, z, rx = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); g.add(o); return o; };
  for (const s of [-1, 1]) { add(new THREE.CapsuleGeometry(0.075, 0.62, 6, 12), pants, s * 0.095, 0.44, 0); add(new THREE.BoxGeometry(0.1, 0.08, 0.26), hair, s * 0.095, 0.04, -0.04); }
  const pts = [[0.17, 0.72], [0.235, 0.78], [0.225, 1.0], [0.215, 1.2], [0.205, 1.36], [0.13, 1.45], [0.07, 1.48]].map((p) => new THREE.Vector2(...p)); const torso = add(new THREE.LatheGeometry(pts, 22), coat, 0, 0, 0); torso.scale.z = 0.72;
  add(new THREE.CylinderGeometry(0.05, 0.06, 0.12, 12), skin, 0, 1.5, 0); const head = add(new THREE.SphereGeometry(0.108, 20, 16), skin, 0, 1.63, 0); head.scale.set(0.9, 1.12, 1); const h = add(new THREE.SphereGeometry(0.118, 20, 16, 0, 6.3, 0, 1.75), hair, 0, 1.65, 0.012, 0.3); h.scale.set(0.95, 1.08, 1.04);
  const mask = add(new THREE.SphereGeometry(0.09, 18, 12), L('#d9dcdf'), 0, 1.585, -0.032); mask.scale.set(0.88, 0.72, 0.95); add(new THREE.CylinderGeometry(0.1, 0.1, 0.014, 18), hair, 0, 1.685, -0.075);
  add(new THREE.CapsuleGeometry(0.055, 0.46, 6, 10), coat, 0.25, 1.1, 0, 0, 0.12); add(new THREE.SphereGeometry(0.05, 10, 8), skin, 0.285, 0.8, 0); add(new THREE.BoxGeometry(0.09, 0.26, 0.3), bag, 0.3, 0.72, 0);
  const arm = new THREE.Group(); arm.position.set(-0.2, 1.37, 0); const up = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.44, 6, 10), coat); up.position.y = 0.26; const hand = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), skin); hand.position.y = 0.58; hand.scale.set(1, 1.35, 0.6); arm.add(up, hand); g.add(arm); g.userData.arm = arm;
  return g;
}
