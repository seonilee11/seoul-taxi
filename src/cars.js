import * as THREE from 'three';
import { surfacePaint, surfaceRubber } from './surface.js';
const FONT = '"Noto Sans CJK KR","Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';

// 가상의 세단. 앞은 -Z, 단위는 m. [z, 반폭, 윗면 높이, 아랫면 높이]
const BODY = [
  [2.43, 0.70, 0.88, 0.50], [2.425, 0.78, 0.95, 0.44], [2.39, 0.85, 1.015, 0.40], [2.30, 0.893, 1.05, 0.38], [2.1, 0.915, 1.066, 0.36],
  [1.75, 0.925, 1.07, 0.32], [1.2, 0.93, 1.03, 0.21], [0.5, 0.93, 0.985, 0.2], [-0.5, 0.93, 0.965, 0.2], [-1.05, 0.93, 0.965, 0.2],
  [-1.5, 0.925, 0.92, 0.21], [-1.95, 0.905, 0.845, 0.22], [-2.22, 0.86, 0.765, 0.25], [-2.36, 0.79, 0.70, 0.29], [-2.42, 0.68, 0.62, 0.36],
];
const CABIN = [ // [z, 윗면 높이]
  [1.86, 1.0], [1.62, 1.12], [1.3, 1.265], [1.0, 1.375], [0.75, 1.43], [0.4, 1.462], [0, 1.47], [-0.3, 1.455], [-0.5, 1.42], [-0.8, 1.29], [-1.1, 1.13], [-1.35, 0.98], [-1.42, 0.93],
];
function smoothTable(tab, n) {
  const pts = tab.map((r) => r.slice(1)), z = tab.map((r) => r[0]), out = [];
  for (let i = 0; i <= n; i++) {
    const u = (i / n) * (tab.length - 1), k = Math.min(tab.length - 2, Math.floor(u)), t = u - k;
    const P = (a) => Math.max(0, Math.min(tab.length - 1, a));
    const cr = (a, b, c, d) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
    out.push([z[k] + (z[k + 1] - z[k]) * t, ...pts[0].map((_, j) => cr(pts[P(k - 1)][j], pts[k][j], pts[k + 1][j], pts[P(k + 2)][j]))]);
  }
  return out;
}
function loft(rings, zs) {
  const p = [], idx = [], m = rings[0].length;
  rings.forEach((r, i) => r.forEach(([x, y]) => p.push(x, y, zs[i])));
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + ((j + 1) % m), c = a + m, d = b + m; idx.push(a, c, b, b, c, d); }
  for (const [ri, flip] of [[0, 0], [rings.length - 1, 1]]) {
    const c = p.length / 3; let sx = 0, sy = 0; rings[ri].forEach(([x, y]) => { sx += x; sy += y; }); p.push(sx / m, sy / m, zs[ri]);
    for (let j = 0; j < m; j++) { const a = ri * m + j, b = ri * m + ((j + 1) % m); flip ? idx.push(c, b, a) : idx.push(c, a, b); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const mirror = (h) => [...h, ...h.slice(1, -1).reverse().map(([x, y]) => [-x, y])];
function bodyGeo() {
  const st = smoothTable(BODY, 70);
  const sec = [[0, 0], [0.5, 0], [0.86, 0], [0.95, 0.03], [0.975, 0.1], [0.985, 0.25], [1, 0.42], [1, 0.56], [0.988, 0.68], [0.975, 0.77], [0.955, 0.85], [0.92, 0.915], [0.86, 0.955], [0.74, 0.98], [0.5, 0.994], [0.25, 1], [0, 1]];
  return loft(st.map(([, w, t, b]) => mirror(sec.map(([a, k]) => [a * w, b + (t - b) * k]))), st.map((s) => s[0]));
}
function cabinGeo() {
  const st = smoothTable(CABIN, 60), base = 0.9;
  const sec = [[0, 0], [1, 0], [0.97, 0.25], [0.93, 0.5], [0.885, 0.72], [0.84, 0.86], [0.77, 0.94], [0.62, 0.98], [0.35, 0.997], [0, 1]];
  return loft(st.map(([, t]) => { const h = t - base, w = 0.865; const nar = 1 - 0.0 * h; return mirror(sec.map(([a, k]) => { const full = (k * h) / 0.57; const aa = a >= 0.84 ? 1 - full * 0.27 : a * (1 - full * 0.12); return [Math.min(a, aa) * w * nar, base + h * k]; })); }), st.map((s) => s[0]));
}

// 차체 색 구획을 위치로 나눈다: 유리, 램프, 문틈, 하단 범퍼, 바퀴집
function paintMaterial(color) {
  const m = new THREE.MeshLambertMaterial({ color });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO; varying vec3 vON;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position; vON=normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vO; varying vec3 vON;
      float ln(float d,float w){float a=fwidth(d);return 1.-smoothstep(w,w+a*1.2,abs(d));}
      float rng(float x,float a,float b){float e=fwidth(x)+1e-4;return smoothstep(a-e,a+e,x)*(1.-smoothstep(b-e,b+e,x));}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 glow=vec3(0.);
      { vec3 p=vO; float ax=abs(p.x); vec3 n=normalize(vON);
        float arch=min(length(vec2(p.z-1.40,p.y-.33)),length(vec2(p.z+1.42,p.y-.33)));
        if(ax>.6&&arch<.385&&p.y<.80) discard;
        vec3 blk=vec3(.018), gls=vec3(.035,.05,.06);
        #ifdef CABIN
          float side=step(.62,abs(n.x));
          float sg=side*rng(p.y,1.005,1.375)*rng(p.z,-1.17+(p.y-1.)*1.75,1.42-(p.y-1.)*1.35);
          float bp=rng(p.z,.10,.19)+rng(p.z,1.0,1.04);
          float rg=(1.-side)*step(.8,p.z)*rng(p.y,1.075,1.385)*(1.-smoothstep(.0,.012,ax-(.735-(p.y-1.05)*.42)));
          float fg=(1.-side)*step(p.z,-.4)*rng(p.y,.96,1.40)*(1.-smoothstep(.0,.012,ax-(.75-(p.y-1.)*.42)));
          float g=max(sg,max(rg,fg));
          float edge=max(side*rng(p.y,.985,1.395)*rng(p.z,-1.21+(p.y-1.)*1.75,1.46-(p.y-1.)*1.35),0.);
          diffuseColor.rgb=mix(diffuseColor.rgb,blk,edge);
          diffuseColor.rgb=mix(diffuseColor.rgb,gls,g*(1.-side*min(bp,1.)));
          diffuseColor.rgb=mix(diffuseColor.rgb,blk*2.,rg*ln(mod(p.y,.036)-.018,.0012)*.8);
        #else
          float rear=step(2.0,p.z), front=step(p.z,-2.0), sd=step(.7,abs(n.x));
          float door=(ln(p.z+1.02,.003)+ln(p.z-.13,.003)+ln(p.z-1.0+max(0.,.62-p.y)*.45,.003))*step(.3,p.y)*sd;
          float trunk=rear*(ln(ax-.70,.003)*step(.62,p.y)+ln(p.y-.62,.003)*step(ax,.70));
          float hood=step(p.z,-1.2)*ln(ax-.74+(p.z+1.2)*-.10,.003)*step(.7,n.y);
          diffuseColor.rgb*=1.-.8*clamp(door+trunk+hood,0.,1.);
          float hd=sd*rng(p.y,.80,.825)*(rng(p.z,-.10,.09)+rng(p.z,.78,.97));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55),hd);
          diffuseColor.rgb=mix(diffuseColor.rgb,blk*1.6,max(step(p.y,.30),rear*step(p.y,.47)*step(ax,.80)));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.02,.02),rear*rng(p.y,.50,.53)*rng(ax,.58,.74));
          float cut=.40+(p.y-.76)*.5;
          float lamp=step(1.98,p.z)*rng(p.y,.745+smoothstep(.45,.9,ax)*.02,.885)*step(cut,ax);
          float barL=rear*rng(p.y,.838,.856);
          float inner=lamp*(rng(p.y,.848,.866)+rng(p.y,.772,.790)+rng(ax,cut+.02,cut+.035));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.008,.01),max(lamp,rear*rng(p.y,.828,.866)));
          glow+=vec3(.95,.05,.03)*max(inner,barL*.8);
          float hl=step(p.z,-1.98)*rng(p.y,.60,.70)*step(.46,ax);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.85),hl); glow+=vec3(.9,.9,.82)*hl*.5;
          diffuseColor.rgb=mix(diffuseColor.rgb,blk,front*rng(p.y,.36,.56)*step(ax,.60)*(1.-ln(mod(p.y,.05)-.025,.004)*.7));
        #endif
      }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=glow;');
  };
  return m;
}
const finish = (m, k) => { surfacePaint(m, k); return m; };
const G = {};
function shared() {
  if (G.body) return G;
  G.body = bodyGeo(); G.cabin = cabinGeo();
  const prof = [[0.2, -0.11], [0.3, -0.112], [0.325, -0.1], [0.334, -0.07], [0.334, 0.07], [0.325, 0.1], [0.3, 0.112], [0.2, 0.11], [0.2, -0.11]].map((a) => new THREE.Vector2(...a));
  G.tire = new THREE.LatheGeometry(prof, 36); G.tire.rotateZ(Math.PI / 2);
  const s = new THREE.Shape(); s.absarc(0, 0, 0.225, 0, 6.2832);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.2832, h = new THREE.Path(), w = 0.2; h.moveTo(Math.cos(a - w * 0.55) * 0.075, Math.sin(a - w * 0.55) * 0.075); h.lineTo(Math.cos(a - w) * 0.195, Math.sin(a - w) * 0.195); h.lineTo(Math.cos(a + w) * 0.195, Math.sin(a + w) * 0.195); h.lineTo(Math.cos(a + w * 0.55) * 0.075, Math.sin(a + w * 0.55) * 0.075); s.holes.push(h); }
  G.rim = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.008, bevelSegments: 1, curveSegments: 24 }); G.rim.rotateY(Math.PI / 2); G.rim.translate(0.07, 0, 0);
  G.hub = new THREE.CylinderGeometry(0.215, 0.215, 0.1, 24); G.hub.rotateZ(Math.PI / 2);
  G.under = new THREE.BoxGeometry(1.2, 0.36, 4.0); G.under.translate(0, 0.52, 0);
  G.mirror = new THREE.SphereGeometry(0.12, 16, 10); G.mirror.scale(0.95, 0.62, 0.55);
  G.mTire = new THREE.MeshLambertMaterial({ color: '#17181a' }); G.mRim = new THREE.MeshLambertMaterial({ color: '#b9bcc0' }); G.mDark = new THREE.MeshLambertMaterial({ color: '#0c0d0e' }); surfaceRubber(G.mTire); surfaceRubber(G.mDark);
  return G;
}
function labelTex(w, h, bg, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle'; draw(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

export function makeCar(color, { taxi = false, suv = false } = {}) {
  const g = shared(), root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const mb = paintMaterial(color), mc = paintMaterial(color); mc.defines = { CABIN: 1 }; finish(mb, 'body'); finish(mc, 'cabin');
  body.add(new THREE.Mesh(g.body, mb), new THREE.Mesh(g.cabin, mc), new THREE.Mesh(g.under, g.mDark));
  for (const s of [-1, 1]) { const m = new THREE.Mesh(g.mirror, new THREE.MeshLambertMaterial({ color })); m.position.set(s * 0.97, 1.02, -0.86); body.add(m); }
  if (suv) { body.scale.set(1.02, 1.14, 0.97); }
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.11, 0.015), new THREE.MeshLambertMaterial({
    map: labelTex(520, 110, taxi ? '#f3c31c' : '#f4f4f0', (c, w, h) => { c.fillStyle = '#141414'; c.font = `700 74px ${FONT}`; c.fillText(taxi ? '서울 00 바 0000' : '000 가 0000', w / 2, h / 2 + 4, w - 40); c.strokeStyle = '#141414'; c.lineWidth = 4; c.strokeRect(5, 5, w - 10, h - 10); }) }));
  plate.position.set(0, 0.56, 2.437); body.add(plate);
  const wheels = [];
  for (const [x, z] of [[-0.82, 1.4], [0.82, 1.4], [-0.82, -1.42], [0.82, -1.42]]) {
    const st = new THREE.Group(), sp = new THREE.Group(); st.position.set(x, 0.334, z); if (x < 0) st.scale.x = -1;
    sp.add(new THREE.Mesh(g.tire, g.mTire), new THREE.Mesh(g.hub, g.mDark), new THREE.Mesh(g.rim, g.mRim)); st.add(sp); root.add(st); wheels.push({ st, sp, front: z < 0 });
  }
  if (taxi) {
    const sh = new THREE.Shape(), w = 0.36, h = 0.17; sh.moveTo(-w, 0); sh.lineTo(w, 0); sh.quadraticCurveTo(w, h * 0.9, w * 0.78, h); sh.lineTo(-w * 0.78, h); sh.quadraticCurveTo(-w, h * 0.9, -w, 0);
    const cap = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.16, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 }), new THREE.MeshLambertMaterial({ color: '#f5ead0', emissive: '#6b5524' }));
    cap.position.set(0, 1.485, -0.06); body.add(cap);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.035, 0.24), g.mDark); base.position.set(0, 1.475, 0.02); body.add(base);
    const face = labelTex(512, 128, '#f7ecd2', (c, W, H) => { c.fillStyle = '#23262b'; c.font = `900 104px ${FONT}`; c.fillText('택 시', W / 2, H / 2 + 6); });
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.128), new THREE.MeshLambertMaterial({ map: face, emissive: '#fff', emissiveMap: face, emissiveIntensity: 0.35 }));
    lab.position.set(0, 1.572, 0.1145); body.add(lab); root.userData.cap = [cap, lab];
  }
  root.userData = { ...root.userData, body, wheels, paint: [mb, mc] };
  return root;
}

// 시내버스(가상 노선)
export function makeBus(color = '#2f62ad') {
  const root = new THREE.Group(), W = 1.25, H = 3.1, L = 5.4;
  const m = new THREE.MeshLambertMaterial({ color });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vO; float rng(float x,float a,float b){float e=fwidth(x)+1e-4;return smoothstep(a-e,a+e,x)*(1.-smoothstep(b-e,b+e,x));}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 glow=vec3(0.); { vec3 p=vO; float ax=abs(p.x); float sd=step(1.2,ax);
        float win=sd*rng(p.y,1.45,2.55)*rng(p.z,-5.,5.)*(1.-rng(mod(p.z+5.,1.45),1.38,1.45));
        float rr=(1.-sd)*step(5.2,p.z), rw=rr*rng(p.y,1.75,2.55)*step(ax,.98);
        float fr=(1.-sd)*step(p.z,-5.2)*rng(p.y,1.1,2.8)*step(ax,1.12);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.035,.05,.06),max(win,max(rw,fr)));
        float gr=rr*rng(p.y,.75,1.35)*step(ax,.72); diffuseColor.rgb*=1.-gr*.55*step(.5,fract(p.y*14.));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.02),step(p.y,.42));
        float lp=rr*rng(ax,.98,1.12)*rng(p.y,.8,1.3); glow+=vec3(.8,.04,.03)*lp*step(.25,fract(p.y*5.)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.18,.01,.01),lp);
        float arch=min(length(vec2(p.z-3.,p.y-.48)),length(vec2(p.z+2.9,p.y-.48))); if(sd>.5&&arch<.56) diffuseColor.rgb=vec3(.012);
      }`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=glow;');
  };
  finish(m, 'bus');
  const s = new THREE.Shape(), r = 0.16; s.moveTo(-W, 0.32); s.lineTo(W, 0.32); s.lineTo(W, H - r); s.quadraticCurveTo(W, H, W - r, H); s.lineTo(-W + r, H); s.quadraticCurveTo(-W, H, -W, H - r); s.lineTo(-W, 0.32);
  const g = new THREE.ExtrudeGeometry(s, { depth: L * 2 - 0.12, bevelSize: 0.05, bevelThickness: 0.06, bevelSegments: 3, bevelOffset: -0.05 }); g.translate(0, 0, -L + 0.06);
  root.add(new THREE.Mesh(g, m));
  const tx = labelTex(512, 96, '#15181c', (c, w, h) => { c.fillStyle = '#ffb43a'; c.font = `800 70px ${FONT}`; c.fillText('000  시청 방면', w / 2, h / 2 + 4); });
  const lab = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.28), new THREE.MeshLambertMaterial({ map: tx, emissive: '#fff', emissiveMap: tx, emissiveIntensity: 0.4 })); lab.position.set(0, 2.76, L + 0.012); root.add(lab);
  const { tire, mTire } = shared(), wheels = [];
  for (const [x, z] of [[-1.08, 3], [1.08, 3], [-1.08, -2.9], [1.08, -2.9]]) { const st = new THREE.Group(), sp = new THREE.Group(); st.position.set(x, 0.48, z); st.scale.set(1.35, 1.44, 1.44); sp.add(new THREE.Mesh(tire, mTire)); st.add(sp); root.add(st); wheels.push({ st, sp, front: false }); }
  root.userData = { body: root, wheels, bus: true };
  return root;
}
