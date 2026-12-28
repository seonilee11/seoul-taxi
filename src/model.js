// 2편: 힉스필드로 만든 택시 모델과 표면 그림을 게임 차체로 쓴다
import * as THREE from 'three';
import bin from './assets/taxi.bin'; import tA from './assets/taxi_albedo.jpg'; import tN from './assets/taxi_normal.jpg'; import tM from './assets/taxi_mr.jpg'; import tR from './assets/taxi_rear.jpg';
import lod from './assets/car_lod.bin'; import sShop from './assets/st_shop.jpg'; import sWin from './assets/st_win.jpg'; import sWall from './assets/st_wall.jpg'; import sGround from './assets/st_ground.jpg'; import sSign from './assets/st_sign.jpg'; import sTarp from './assets/st_tarp.jpg'; import sLeaf from './assets/st_leaf.webp';
import { surfaceModel, UM, U } from './surface.js';
const FONT = '"Noto Sans CJK KR","Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
const jobs = []; export const modelReady = () => Promise.all(jobs);
function tex(url, srgb) { const t = new THREE.Texture(), i = new Image(); jobs.push(new Promise((ok, no) => { i.onload = () => { t.image = i; t.needsUpdate = true; ok(); }; i.onerror = no; })); i.src = url; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
export function loadStreet() { for (const [k, u] of Object.entries({ tShop: sShop, tWin: sWin, tWall: sWall, tGround: sGround, tSign: sSign, tTarp: sTarp, tLeaf: sLeaf })) U[k].value = tex(u, true); }
function geo(bin) {
  const b = bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength), [nv, ni] = new Uint32Array(b, 0, 2); let o = 8;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b, o, nv * 3), 3)); o += nv * 12;
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(b, o, ni), 1)); o += ni * 4; g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(b, o, nv * 2), 2, true)); o += nv * 4;
  g.setAttribute('normal', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(new Int8Array(b, o, nv * 4), 4), 3, 0, true)); return g;
}
let maps, lodGeo; const plates = {};
export function makeModelTaxi(old, paint = null) {
  const g = paint ? (lodGeo ??= geo(lod)) : geo(bin);
  if (!maps) { const map = tex(tA, true); map.flipY = false; const nm = tex(tN); nm.flipY = false; const mr = tex(tM); mr.flipY = false; UM.tMR.value = mr; UM.tRear.value = tex(tR, true); maps = { map, nm }; }
  const { map, nm } = maps;
  const m = new THREE.MeshLambertMaterial({ map, normalMap: nm }); surfaceModel(m, paint);
  const grp = new THREE.Group(); grp.add(new THREE.Mesh(g, m));
  const label = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle'; draw(x, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const white = paint && !old.userData.cap; const pt = plates[white] ??= label(832, 176, (x, w, h) => { x.fillStyle = white ? '#e4e4de' : '#e0ab14'; x.fillRect(0, 0, w, h); const r = x.createLinearGradient(0, 0, 0, h); r.addColorStop(0, 'rgba(255,255,255,.12)'); r.addColorStop(1, 'rgba(60,30,0,.22)'); x.fillStyle = r; x.fillRect(0, 0, w, h); x.fillStyle = '#15130f'; x.font = `700 118px ${FONT}`; x.fillText(white ? '000 가 0000' : '서울 00 바 0000', w / 2, h / 2 + 6, w - 70); x.strokeStyle = '#15130f'; x.lineWidth = 6; x.strokeRect(9, 9, w - 18, h - 18); });
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.106), new THREE.MeshLambertMaterial({ map: pt })); plate.position.set(0.015, 0.818, 2.402); plate.rotation.x = 0.02; grp.add(plate);
  if (!paint) {
  const st = label(512, 160, (x, w, h) => { x.fillStyle = '#201c18'; x.font = `900 128px ${FONT}`; x.fillText('택 시', w / 2, h / 2 + 8); });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.106), new THREE.MeshLambertMaterial({ map: st, transparent: true, polygonOffset: true, polygonOffsetFactor: -4 })); sign.position.set(0.013, 1.541, 0.382); sign.rotation.x = -0.30; grp.add(sign);
  }
  // 기존 차체를 숨기고 새 차체를 끼운다. 바퀴와 물보라, 전조등은 그대로 이어서 쓴다
  const body = old.userData.body, keep = body.children.filter((c) => !c.userData.fx && !c.isPoints), under = keep[2], caps = paint && old.userData.cap ? keep.slice(-3) : []; body.add(grp);
  const wheels = old.userData.wheels, w0 = wheels.map((w) => [w.st.position.x, w.st.position.z]);
  return { grp, owner: old, set(on) { keep.forEach((c) => { c.visible = c === under || caps.includes(c) || !on; }); grp.visible = on; wheels.forEach((w, i) => { const [x, z] = w0[i]; w.st.position.x = on ? Math.sign(x) * 0.785 : x; w.st.position.z = on ? (z > 0 ? 1.4 : -1.386) : z; }); } };
}
