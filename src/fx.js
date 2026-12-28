import * as THREE from 'three';
import { rng, CROSS, LENGTH } from './world.js';

const NOISE = `float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}`;
const ADD = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };

// ---------- 9 파티클: 바퀴가 튀기는 물방울과 물안개. 시간만으로 위치가 정해져 언제나 같은 결과가 나온다 ----------
export function makeSpray(n, mist) {
  const r = rng(n + 3), a = []; for (let i = 0; i < n; i++) a.push(i / n < mist ? 1 : 0, r(), r(), r());
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(a, 4));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uV: { value: 1 }, uA: { value: 0 }, uPx: { value: 1600 }, uW: { value: 0.84 }, uZ: { value: new THREE.Vector2(1.4, -1.42) }, uN: { value: 1 }, uP: { value: -99 } },
    vertexShader: `attribute vec4 aS; uniform float uT,uV,uA,uPx,uW,uP; uniform vec2 uZ; varying float vA; varying vec3 vC; varying float vM;
    float h(float x){return fract(sin(x*91.345)*47453.5453);}
    void main(){ float life=aS.x>.5?1.05:.34+.34*aS.y; float q=uT/life+aS.w, c=floor(q), age=fract(q)*life, k=age/life;
      float a=h(aS.y+c*.37),b=h(aS.z+c*.71),d=h(aS.w*3.1+c*.53),e=h(a+b*7.);
      float born=(c-aS.w)*life-uP, B=born>0.?exp(-born*5.5):0.; float sx=a<.5?-1.:1.; float z0=e<.68?uZ.x:uZ.y; vec3 p; float s;
      if(aS.x>.5){ p=vec3(sx*uW+(b-.5)*.5+sx*age*.55*b,.10+age*(.25+.55*d),z0+.25+uV*13.9*age*.62); s=(.26+1.5*k)*(1.+.5*B); vA=(.14+.16*B)*uA*(1.-k)*smoothstep(0.,.12,k)*uV; }
      else { float vy=(.9+2.6*b*b)*(1.+.75*B); p=vec3(sx*uW+(d-.5)*.22+sx*((b*1.9*d+.1)*1.5+B*(1.2+2.8*d))*age,.05+vy*age-4.9*age*age,z0+.18+uV*13.9*age*(.35+.45*d)); s=(.016+.034*e*e)*(1.+.7*B); vA=.75*uA*(1.-k)*step(.0,p.y)*uV; }
      vM=aS.x; float red=smoothstep(2.3,3.4,p.z)*exp(-(p.z-2.4)*.42);
      vC=mix(vec3(.42,.42,.46),vec3(.60,.52,.42),d*.6)+vec3(.85,.05,.03)*red*.22; if(aS.x>.5)vC*=.85;
      vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=clamp(s*uPx/max(-mv.z,.4),1.2,420.); if(-mv.z<1.1)vA*=smoothstep(.5,1.1,-mv.z); }`,
    fragmentShader: `varying float vA; varying vec3 vC; varying float vM; ${NOISE}
    void main(){ vec2 c=gl_PointCoord-.5; float d=length(c)*2.; float a=vM>.5?pow(max(1.-d,0.),1.6)*(.55+.9*vn(gl_PointCoord*4.+vA*80.)):1.-smoothstep(.45,1.,d); if(a*vA<.002)discard; gl_FragColor=vec4(vC,a*vA); }` });
  const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 5; p.userData.fx = 1; return p;
}

// ---------- 10 볼류메트릭 라이트: 전조등과 가로등 빛기둥 ----------
function coneGeo(len, r0, r1) { const g = new THREE.CylinderGeometry(r0, r1, len, 28, 10, true); g.translate(0, -len / 2, 0); return g; }
function coneMat(color, power, fall, inst) {
  return new THREE.ShaderMaterial({ ...ADD, side: THREE.DoubleSide, uniforms: { uA: { value: 0 }, uC: { value: new THREE.Color(...color) }, uT: { value: 0 } },
    vertexShader: `varying vec3 vP,vN; varying float vU; void main(){ vU=uv.y; vec4 p=vec4(position,1.); vec3 n=normal;
      ${inst ? 'p=instanceMatrix*p; n=mat3(instanceMatrix)*n;' : ''} vP=(modelMatrix*p).xyz; vN=normalize(mat3(modelMatrix)*n); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`,
    fragmentShader: `varying vec3 vP,vN; varying float vU; uniform float uA,uT; uniform vec3 uC; ${NOISE}
    void main(){ vec3 V=normalize(cameraPosition-vP); float e=pow(abs(dot(normalize(vN),V)),1.7),u=1.-vU; float n=.55+.9*vn(vec2(vP.x*.8+vP.z*.55,vP.y*1.2-uT*.25))*vn(vec2(vP.z*.35+uT*.2,vP.y*.7));
      float a=e*exp(-u*${fall.toFixed(1)})*(1.-smoothstep(.72,1.,u))*smoothstep(0.,.02,u)*n*${power.toFixed(2)}*uA*${inst ? 'smoothstep(5.,15.,distance(cameraPosition,vP))' : 'smoothstep(.6,2.2,distance(cameraPosition,vP))'}; gl_FragColor=vec4(uC*a,1.); }` });
}
export function headBeams(bus) {
  const g = coneGeo(20, 0.10, 3.4), grp = new THREE.Group(), m = coneMat([1, 0.93, 0.78], 1.35, 2.3); grp.userData.mat = m;
  for (const s of [-1, 1]) { const c = new THREE.Mesh(g, m); c.rotation.x = Math.PI / 2 - 0.035; c.position.set(s * (bus ? 0.95 : 0.68), bus ? 0.85 : 0.65, bus ? -5.4 : -2.36); c.userData.fx = 1; c.renderOrder = 6; c.frustumCulled = false; grp.add(c); }
  return grp;
}
export function lampBeams(scene) {
  const at = []; const ok = (q) => CROSS.every((c) => Math.abs(q - c) > 7);
  for (const side of [1, -1]) for (let q = side > 0 ? 6 : 20; q < LENGTH; q += 28) if (ok(q)) at.push([side * 4.75, 8.02, -q]);
  const m = coneMat([1, 0.74, 0.44], 0.21, 1.9, true), im = new THREE.InstancedMesh(coneGeo(8, 0.16, 3.3), m, at.length), M = new THREE.Matrix4();
  at.forEach((p, i) => im.setMatrixAt(i, M.makeTranslation(...p))); im.frustumCulled = false; im.renderOrder = 6; im.userData.fx = 1; scene.add(im);
  const halo = makeHalo(at.length); at.forEach((p, i) => { halo.geometry.attributes.position.setXYZ(i, p[0], p[1] - 0.06, p[2]); halo.geometry.attributes.aC.setXYZW(i, 1, 0.76, 0.46, 1.5); }); scene.add(halo);
  return { mat: m, halo };
}
export function makeHalo(n) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(new Float32Array(n * 4), 4));
  const p = new THREE.Points(g, new THREE.ShaderMaterial({ ...ADD, uniforms: { uA: { value: 0 }, uPx: { value: 1600 } },
    vertexShader: `attribute vec4 aC; uniform float uA,uPx; varying vec3 vC; void main(){ vec4 mv=viewMatrix*vec4(position,1.); mv.xyz*=.985; gl_Position=projectionMatrix*mv; gl_PointSize=clamp(aC.w*uPx/max(-mv.z,1.),0.,440.); vC=aC.rgb*uA*smoothstep(2.,7.,-mv.z)*exp(mv.z*.006); }`,
    fragmentShader: `varying vec3 vC; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=pow(max(1.-d,0.),3.)*.75; gl_FragColor=vec4(vC*a,1.); }` }));
  p.frustumCulled = false; p.renderOrder = 7; p.userData.fx = 1; return p;
}

// ---------- 11 모션 블러, 12 컬러 그레이드 ----------
export function makePost(gl, w, h, samples = 4) {
  const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples }); rt.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
  const mk = (d) => new THREE.WebGLRenderTarget(Math.max(1, w / d | 0), Math.max(1, h / d | 0), { type: THREE.HalfFloatType, depthBuffer: false });
  const b = [mk(4), mk(4), mk(12), mk(12)], mb = mk(1);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; const sc = new THREE.Scene(); sc.add(quad);
  const VS = 'varying vec2 vUv; void main(){vUv=uv; gl_Position=vec4(position.xy,0.,1.);}';
  const M = (u, f) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: u, vertexShader: VS, fragmentShader: 'varying vec2 vUv;\n' + f });
  const blur = M({ tD: { value: rt.depthTexture }, tC: { value: rt.texture }, iVP: { value: new THREE.Matrix4() }, VP: { value: new THREE.Matrix4() }, cz: { value: 0 }, uV: { value: 0 }, uK: { value: 0 }, uCar: { value: [] }, uDir: { value: [] }, uYaw: { value: 0 } }, `
    uniform sampler2D tC,tD; uniform mat4 iVP,VP; uniform float cz,uV,uK,uYaw; uniform vec4 uCar[8]; uniform float uDir[8];
    vec3 W(vec2 u){vec4 p=iVP*vec4(vec3(u,texture2D(tD,u).r)*2.-1.,1.);return p.xyz/p.w;}
    bool taxi(vec3 p){vec2 q=p.xz-uCar[0].xy;float c=cos(uYaw),s=sin(uYaw);q=vec2(c*q.x-s*q.y,s*q.x+c*q.y);return abs(q.x)<1.14&&abs(q.y)<2.55&&p.y>.025&&p.y<1.75;}
    void main(){ vec4 c0=texture2D(tC,vUv); vec3 P=W(vUv); if(uK<.001||taxi(P)){gl_FragColor=c0;return;}
      float v=uV; for(int i=1;i<8;i++){vec2 q=abs(P.xz-uCar[i].xy);if(q.x<uCar[i].w+.15&&q.y<uCar[i].z+.15&&P.y>.03&&P.y<3.3)v=uV-uDir[i]*(uDir[i]>0.?min(uV,8.):12.);}
      vec3 Q=P;Q.z=min(P.z+v*uK,cz-1.); vec4 q=VP*vec4(Q,1.); vec2 d=q.xy/q.w*.5+.5-vUv; if(q.w<.1)d=vec2(0.); float L=length(d);if(L>.085)d*=.085/L; if(L<.0006){gl_FragColor=c0;return;}
      float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5; vec4 s=vec4(0.);float w=0.;
      for(int i=0;i<13;i++){vec2 u=vUv+d*((float(i)+j)/12.-.5);if(u.x<0.||u.y<0.||u.x>1.||u.y>1.||taxi(W(u)))continue;s+=texture2D(tC,u);w+=1.;}
      gl_FragColor=w>0.?s/w:c0; }`);
  const bright = M({ tC: { value: null } }, 'uniform sampler2D tC; void main(){vec3 c=texture2D(tC,vUv).rgb; if(!(c.r>=0.&&c.g>=0.&&c.b>=0.&&c.r+c.g+c.b<40.))c=vec3(0.); float m=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*smoothstep(.50,.98,m),1.);}');
  const gauss = M({ tC: { value: null }, d: { value: new THREE.Vector2() } }, 'uniform sampler2D tC; uniform vec2 d; void main(){vec3 s=vec3(0.);float w=0.;for(int i=-7;i<=7;i++){float k=exp(-float(i*i)/18.);s+=texture2D(tC,vUv+d*float(i)).rgb*k;w+=k;}gl_FragColor=vec4(s/w,1.);}');
  const fin = M({ tC: { value: null }, b0: { value: b[0].texture }, b1: { value: b[2].texture }, uG: { value: 0 }, uT: { value: 0 } }, `
    uniform sampler2D tC,b0,b1; uniform float uG,uT;
    float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    void main(){ vec3 c=texture2D(tC,vUv).rgb; if(uG>.001){ vec3 g=c+texture2D(b0,vUv).rgb*.34+texture2D(b1,vUv).rgb*.42; g=1.-exp(-g*1.12); g=g/(1.-exp(-1.12*1.25));
        float l=dot(g,vec3(.2126,.7152,.0722)); g=mix(vec3(l),g,1.16); vec3 sh=vec3(.72,.98,1.20),hi=vec3(1.09,1.0,.90); g*=mix(sh,hi,smoothstep(.02,.42,l));
        g=max(g-.006,0.); g=mix(g,g*g*(3.-2.*min(g,1.)),.55); vec2 q=vUv-.5; g*=1.-.62*smoothstep(.28,.78,length(q*vec2(.95,.80))); g+=(h(gl_FragCoord.xy+fract(uT)*917.)-.5)*.010; c=mix(c,max(g,0.),uG); }
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`);
  const pass = (m, t) => { quad.material = m; gl.setRenderTarget(t); gl.render(sc, cam); };
  return { rt, blur, fin, size(W, H) { rt.setSize(W, H); mb.setSize(W, H); b.forEach((t, i) => t.setSize(Math.max(1, W / (i < 2 ? 4 : 12) | 0), Math.max(1, H / (i < 2 ? 4 : 12) | 0))); },
    run(camera, U, v, k, grade, t) {
      let src = rt; const a = gl.shadowMap.autoUpdate; gl.shadowMap.autoUpdate = false;
      if (k > 0.0001) { const u = blur.uniforms; u.VP.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); u.iVP.value.copy(u.VP.value).invert(); u.cz.value = camera.position.z; u.uV.value = v; u.uK.value = k; u.uCar.value = U.uCar.value; u.uDir.value = U.uDir.value; u.uYaw.value = U.uYaw.value; pass(blur, mb); src = mb; }
      if (grade > 0.001) { bright.uniforms.tC.value = src.texture; pass(bright, b[0]); for (const [f, x, y] of [[0, 1, 0], [1, 0, 1]]) { gauss.uniforms.tC.value = b[f].texture; gauss.uniforms.d.value.set(x / b[0].width, y / b[0].height); pass(gauss, b[1 - f]); }
        gauss.uniforms.tC.value = b[0].texture; gauss.uniforms.d.value.set(1 / b[2].width, 0); pass(gauss, b[3]); gauss.uniforms.tC.value = b[3].texture; gauss.uniforms.d.value.set(0, 1 / b[2].height); pass(gauss, b[2]); }
      fin.uniforms.tC.value = src.texture; fin.uniforms.uG.value = grade; fin.uniforms.uT.value = t; pass(fin, null); gl.shadowMap.autoUpdate = a; } };
}
