// 표면 질감 3단계. 모든 무늬는 그림 파일 없이 수식으로 만든다.
// 1 절차적 노이즈: 색과 얼룩  2 노멀 맵: 요철에 따른 빛 반응  3 러프니스 맵: 젖은 곳만 반사
import { CROSS } from './world.js';
import { Color as THREE_Color } from 'three';

export const U = { uR: { value: new Array(12).fill(0) }, uT: { value: 0 }, uCar: { value: [] }, uDir: { value: new Array(8).fill(1) }, uYaw: { value: 0 }, uSh: { value: 0 }, tRef: { value: null }, mRef: { value: null }, uSss: { value: 0 }, uStR: { value: 0 }, uSR: { value: [0, 0, 0, 0, 0] }, tShop: { value: null }, tWin: { value: null }, tWall: { value: null }, tGround: { value: null }, tSign: { value: null }, tTarp: { value: null }, tLeaf: { value: null } }; // uR[i] = i번 기술이 적용된 반경(m)

const COMMON = /* glsl */ `
uniform float uR[12]; uniform float uT; uniform vec4 uCar[8]; uniform float uDir[8]; uniform float uYaw; uniform float uSh; uniform float uSss; uniform float uStR; uniform float uSR[5]; uniform sampler2D tShop,tWin,tWall,tGround,tSign,tTarp,tLeaf; varying vec2 vQ; uniform sampler2D tRef; uniform mat4 mRef; float gRough=1.; float gBoost=1.; varying vec3 vWP;
#ifdef HAS_LIT
varying float vLit;
#else
const float vLit=0.;
#endif
float gSharp=300.; vec3 gEmit=vec3(0.); float gAO=1.; float gFlat=0.;
float gGloss=0.; float gBump=0.; vec3 gN;
float SA=0.;
// 2편: 그림 묶음에서 한 칸을 골라 이음새 없이 되풀이해 읽는다
vec3 cell(sampler2D s,vec2 uv,vec2 c,vec2 n){vec2 m=mix(vec2(.014),vec2(.986),abs(fract(uv*.5)*2.-1.));return textureGrad(s,(c+m)/n,dFdx(uv)/n,dFdy(uv)/n).rgb;}
float amt(int i,float d){return clamp((uR[i]-d)/5.,0.,1.);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
const vec3 LG=vec3(-.72,.36,-.59);
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s/.9375;}
// 비 갠 흐린 하늘과 양옆 건물을 간단히 추적한 주변 풍경
vec3 envc(vec3 ro,vec3 rd){
  float up=max(rd.y,0.); vec3 sky=mix(vec3(.74,.80,.84),vec3(.40,.47,.53),pow(up,.6));
  if(rd.y<-.02) return vec3(.10,.10,.105);
  float ax=abs(rd.x)+1e-4,t=(10.7-sign(rd.x)*ro.x)/ax; float y=ro.y+t*rd.y,z=ro.z+t*rd.z;
  float c=floor(z/11.5),H=9.+9.*h21(vec2(c,sign(rd.x)*3.+7.));
  if(y<H&&t<260.){ vec3 w=mix(vec3(.17,.15,.13),vec3(.30,.28,.26),h21(vec2(c,5.))); vec2 g=fract(vec2(z/2.6,(y-.6)/3.2)); w=mix(w,vec3(.10,.14,.17),step(.16,g.x)*step(g.x,.84)*step(.25,g.y)*step(g.y,.8)*(1.-smoothstep(30.,90.,t))); return mix(w,sky,smoothstep(60.,260.,t)); }
  return sky;
}

float rectD(vec2 q,vec2 b,float r){vec2 d=abs(q)-b+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
vec2 carQ(int i,vec2 p){vec2 q=p-uCar[i].xy;if(i==0){float c=cos(uYaw),s=sin(uYaw);q=vec2(c*q.x-s*q.y,s*q.x+c*q.y);}return q;}
// 4 앰비언트 오클루전: 차와 지면, 벽과 보도가 만나는 구석의 음영을 거리로 계산한다
float carAO(vec2 p){float a=1.;for(int i=0;i<8;i++){vec2 q=carQ(i,p);if(abs(q.x)>4.||abs(q.y)>9.)continue;float d=rectD(q,uCar[i].wz-vec2(.06,.1),.3);a*=(1.-.90*(1.-smoothstep(-.42,.42,d)))*(1.-.34*(1.-smoothstep(-.2,1.7,d)));}return a;}
float clr(float s){float m=1e3;CROSSMIN return m;}
float treeAO(vec2 p){float sd=sign(p.x),s=-p.y,b=sd>0.?14.:9.;float q=b+9.5*floor((s-b)/9.5+.5);float f=mod(q-(sd>0.?6.:20.),28.);if(clr(q)<9.||f<1.6||f>26.4||(sd>0.&&q>396.&&q<421.))return 1.;float d=length(vec2(abs(p.x)-8.3,s-q));return (1.-.75*exp(-max(d-.12,0.)*4.5))*(1.-.30*(1.-smoothstep(.4,2.6,d)));}
// 6 부드러운 그림자: 가로등에서 차에 가려지는 정도. 멀어질수록 경계가 번진다
float lampSh(vec3 P,vec3 L){float s=1.;for(int i=0;i<8;i++){vec2 c=P.xz-uCar[i].xy;if(abs(c.x)>9.||abs(c.y)>16.)continue;bool bus=uCar[i].z>4.;for(int k=0;k<2;k++){float h=k==0?(bus?1.:.62):(bus?2.7:1.22);float u=(h-P.y)/(L.y-P.y);if(u<=0.)continue;vec2 q=carQ(i,P.xz+(L.xz-P.xz)*u);vec2 b=uCar[i].wz*(k==0||bus?vec2(1.):vec2(.80,.42));float w=.05+u*1.1;s*=1.-.9*(1.-smoothstep(-w,w,rectD(q,b,.3)));}}return mix(1.,s,uSh);}
vec3 shopC(float s){float c=floor(s/4.7),h=h21(vec2(c,41.));return h<.45?vec3(1.,.74,.46):h<.75?vec3(.92,.97,1.):h<.90?vec3(1.,.62,.42):vec3(.75,1.,.88);}
// 5 HDRI 하늘: 밤하늘, 불 켜진 창, 간판으로 이뤄진 주변광 지도
vec3 skyN(vec3 rd){float u=max(rd.y,0.);vec3 c=mix(vec3(.075,.050,.050),vec3(.005,.008,.019),pow(u,.36));float cl=fbm(rd.xz/(u+.22)*1.3+3.);return c*(.72+.75*smoothstep(.42,.75,cl));}
vec3 envn(vec3 ro,vec3 rd);
// 7 평면 반사: 도로 아래에서 거울로 본 장면을 물결만큼 흔들어 읽는다
vec3 planar(vec3 P,vec3 N){vec4 c=mRef*vec4(P,1.);vec2 u=c.xy/c.w+N.xz*vec2(.050,.085);float st=.0045+.020*gRough;vec3 s=vec3(0.);float w=0.;for(int i=-3;i<=3;i++){float k=exp(-float(i*i)*.18);s+=texture2D(tRef,clamp(u+vec2(0.,float(i)*st),.002,.998)).rgb*k;w+=k;}return s/w;}
vec3 envn(vec3 ro,vec3 rd){
  if(rd.y<-.02)return vec3(.012);
  float ax=abs(rd.x)+1e-4,sd=sign(rd.x),t=(10.7-sd*ro.x)/ax,y=ro.y+t*rd.y,z=ro.z+t*rd.z;vec3 sky=skyN(rd);
  float c=floor(z/11.5),H=9.+9.*h21(vec2(c,sd*3.+7.));if(y>H||t>260.)return sky;
  float k=floor(-z/4.7);vec3 w=vec3(.03,.028,.03),sc=shopC(-z);float r=h21(vec2(k,sd+3.));
  if(y<2.6)w=sc*.62*smoothstep(0.,1.6,y)*smoothstep(0.,.3,fract(-z/4.7));
  else if(y<3.6){float q=fract(-z/4.7);w=mix(vec3(.9,.16,.10),mix(vec3(.14,.26,.8),vec3(.95,.8,.6),step(.5,r)),step(.3,r))*.42*smoothstep(.1,.35,q)*(1.-smoothstep(.75,1.,q));}
  else{vec2 g=vec2(z/2.6,(y-.6)/3.2),f=fract(g);float on=step(.60,h21(floor(g)+sd*9.));w+=vec3(1.,.80,.55)*.42*on*step(.16,f.x)*step(f.x,.84)*step(.25,f.y)*step(f.y,.8);if(r>.72&&y<8.)w=mix(vec3(1.,.2,.15),vec3(.2,.9,.5),step(.86,r))*.7*step(.7,fract(-z/4.7));}
  return mix(w,sky,smoothstep(70.,260.,t)); }
const vec3 LC=vec3(1.,.76,.47);
// 밤 조명: 달빛 + 가로등 6개 + 가게 불빛 + 전조등과 후미등
vec3 nightE(vec3 P,vec3 N,vec3 R,float car,out vec3 sp){
  float s=-P.z,ax=abs(P.x);sp=vec3(0.);
  vec3 E=mix(vec3(.050,.044,.048),vec3(.020,.024,.038),clamp(N.y,0.,1.))*(1.-.3*SA);
  E+=shopC(s)*(1.-.42*SA)*(.62+.5*h21(vec2(floor(s/4.7),sign(P.x))))*exp(-max(10.7-ax,0.)*.42)*exp(-max(P.y-1.6,0.)*.42);
  for(int m=0;m<2;m++){float sd=m==0?1.:-1.,b=m==0?6.:20.,k0=floor((s-b)/28.+.5);
    for(int j=-1;j<=1;j++){float ls=b+28.*(k0+float(j));if(clr(ls)<7.)continue;vec3 L=vec3(sd*4.75,8.02,-ls),v=L-P;float d2=dot(v,v);vec3 l=v*inversesqrt(d2);float n=max(dot(N,l),0.);
      float e=78./(d2+4.)*smoothstep(.10,.62,l.y);float sh=1.;if(uSh>.001&&car<.5&&P.y<.4&&e>.03)sh=lampSh(P,L);E+=LC*n*e*sh*(1.-.50*car);
      float rl=max(dot(R,l),0.);sp+=LC*pow(rl,gSharp)*(gSharp+20.)*.0045*(1.-.45*car)*sh*step(.1,l.y); }}
  if(P.y<2.2)for(int i=0;i<8;i++){vec2 q=carQ(i,P.xz);if(abs(q.x)>7.||abs(q.y)>42.)continue;float b=uDir[i]*q.y-uCar[i].z,f=-uDir[i]*q.y-uCar[i].z;
    if(b>-1.)E+=vec3(1.,.05,.03)*1.5*smoothstep(-.9,1.6,b)*exp(-max(b,0.)*.55)*exp(-q.x*q.x*.42)*(1.-car);
    if(f>0.){float w=.95+f*.17;E+=vec3(1.,.93,.80)*1.7*exp(-(q.x*q.x)/(w*w))*smoothstep(.3,4.,f)*exp(-f*.075)*(1.-smoothstep(26.,40.,f))*mix(max(N.y,0.),max(uDir[i]*N.z,0.)*.8,step(.5,abs(N.z)));} }
  if(uSss>.001&&abs(P.z+408.0)<26.)for(int i=0;i<3;i++){vec3 v=vec3(8.55,1.6,-(402.0+6.*float(i)))-P;float d2=dot(v,v);E+=vec3(1.,.42,.11)*uSss*9.*(1.-.55*SA)/(d2+1.6)*(.35+.65*max(dot(N,v*inversesqrt(d2)),0.));}
  E+=vec3(1.,.90,.78)*.30*car*max(N.z,0.);
  return E; }
`.replace('CROSSMIN', CROSS.map((c) => `m=min(m,abs(s-${c.toFixed(1)}));`).join(''));

const ROAD = /* glsl */ `
float crackD(vec2 p){vec2 q=p*.55+vec2(vn(p*1.3),vn(p*1.3+9.))*.9;return abs(vn(q)-.5);}
float crackM(vec2 p){return smoothstep(.50,.62,fbm(p*.16+31.));}
vec4 patchR(vec2 p){ // 보수한 흔적: x=안쪽, y=가장자리 거리, z=밝기
  float c=floor(p.y/17.); vec2 o=vec2(mix(-5.6,5.6,h21(vec2(c,2.))),(c+.5)*17.+(h21(vec2(c,3.))-.5)*7.);
  vec2 b=vec2(.55+1.1*h21(vec2(c,4.)),1.1+3.2*h21(vec2(c,5.))),q=abs(p-o)-b; float e=max(q.x,q.y); return vec4(step(e,0.),abs(e),h21(vec2(c,6.)),0.); }
vec3 hole(vec2 p){ // 맨홀: 거리, 지역 좌표
  float c=floor(p.y/31.); vec2 o=vec2(h21(vec2(c,8.))<.5?5.0:-1.8,(c+.5)*31.+(h21(vec2(c,9.))-.5)*12.); vec2 q=p-o; return vec3(length(q),q); }
float roadH(vec2 p,float fine){
  float h=(vn(p*62.)*.55+vn(p*27.+5.)*1.1)*fine+vn(p*7.)*.9;
  float tl=abs(abs(p.x)-(abs(p.x)>3.45?5.0:1.78)); h-=smoothstep(.42,.12,abs(tl-.78))*1.2*(.6+.8*vn(p*vec2(9.,34.)));
  float c=crackD(p); h-=(1.-smoothstep(.0,.022,c))*crackM(p)*5.;
  vec4 r=patchR(p); h-=(1.-smoothstep(.0,.035,r.y))*3.; h+=r.x*.8;
  vec3 m=hole(p); float in_=step(m.x,.34); vec2 g=fract(m.yz*11.)-.5; h=mix(h,step(.0,g.x*g.y)*1.3,in_); h-=(1.-smoothstep(.0,.03,abs(m.x-.36)))*3.;
  return h; }
`;

function hook(mat, vert, colorCode, lightCode, extra = '', { car = 0, ao = '', road = false } = {}) {
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    prev?.call(mat, sh, r);
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec2 vQ;\n#ifdef HAS_LIT\nattribute float lit; varying float vLit;\n#endif').replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 wq=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        wq=instanceMatrix*wq;
      #endif
      vWP=(modelMatrix*wq).xyz; vQ=uv; }
      #ifdef HAS_LIT
        vLit=lit;
      #endif`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + COMMON + extra)
      .replace('#include <alphamap_fragment>', `float dC=distance(vWP,cameraPosition); float A1=amt(0,dC),A2=amt(1,dC),A3=amt(2,dC),A4=amt(3,dC),A5=amt(4,dC); SA=clamp((${({ glass: 'uSR[0]', sign: 'uSR[0]', road: 'uSR[2]', tarp: 'uSR[3]', leaf: 'uSR[4]' })[vert] || 'mix(uSR[2],uSR[1],step(10.6,abs(vWP.x)))'}-dC)/6.,0.,1.);\n${colorCode}\n#include <alphamap_fragment>`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\ngN=inverseTransformDirection(normal,viewMatrix);\n${lightCode}\nnormal=normalize((viewMatrix*vec4(gN,0.)).xyz);`)
      .replace('#include <opaque_fragment>', `
      { vec3 V=normalize(vWP-cameraPosition),Nr=normalize(mix(gN,vec3(0.,1.,0.),gFlat)),R=reflect(V,Nr); float nv=max(dot(-V,Nr),0.),F=(.03+.97*pow(max(1.-nv,0.),5.))*gGloss; float ao=1.; ${ao}
        gAO=mix(1.,ao,A4); outgoingLight=(outgoingLight-totalEmissiveRadiance)*gAO+totalEmissiveRadiance;
        ${road ? 'float A7=amt(6,dC); vec3 pl=A7>.001?planar(vWP,gN):vec3(0.); gBoost=mix(1.,2.1,A7);' : 'const float A7=0.; const vec3 pl=vec3(0.);'}
        vec3 day=outgoingLight+(gGloss>.001?mix(envc(vWP,R),pl,A7)*F*mix(1.,gAO,.7):vec3(0.));
        if(A5>.001){ vec3 sp,E=nightE(vWP,gN,R,${car.toFixed(1)},sp);
          float lit1=1.;
          #if NUM_DIR_LIGHTS > 0
          if(gN.y>.6&&uSh>.001){ float nd=max(dot(normal,directionalLights[0].direction),.05); lit1=clamp(dot(reflectedLight.directDiffuse,vec3(1.))/(dot(diffuseColor.rgb,vec3(1.))*.286*nd+1e-5),0.,1.); lit1=mix(1.,mix(.46,1.,lit1),uSh); }
          #endif
          vec3 n=diffuseColor.rgb*E*gAO*lit1+reflectedLight.directDiffuse*vec3(2.5,3.3,4.7)*mix(.22,1.,smoothstep(.45,.8,abs(gN.y)))*mix(1.,gAO,.6)+totalEmissiveRadiance*3.+gEmit;
          if(gGloss>.001) n+=((A7>.99?-log(1.-min(pl,vec3(.985)))/1.32:mix(envn(vWP,R),-log(1.-min(pl,vec3(.985)))/1.32,A7))*F*gBoost+sp*(F*1.6+.02*gGloss))*mix(1.,gAO,.8)*mix(1.,lit1,.45);
          n=1.-exp(-n*1.32); day=mix(day,n,A5); }
        outgoingLight=vec3(day.r>=0.&&day.r<9.?day.r:.02,day.g>=0.&&day.g<9.?day.g:.02,day.b>=0.&&day.b<9.?day.b:.02); }\n#include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => vert + (mat.defines?.CABIN || 0) + (mat.defines?.REPAINT || 0);
  mat.userData.hooked = true; mat.needsUpdate = true;
}

export function surfaceRoad(mat) {
  hook(mat, 'road', /* glsl */ `
  vec2 rp=vec2(vWP.x,-vWP.z); float fine=1.-smoothstep(9.,34.,dC); float gMark=0.;
  { vec3 flatC=diffuseColor.rgb; gMark=smoothstep(.36,.6,max(flatC.r,0.));
    float mac=fbm(rp*vec2(.32,.17)),st=fbm(vec2(rp.x*2.6,rp.y*.09)+3.);
    float lx=abs(abs(rp.x)-(abs(rp.x)>3.45?5.0:1.78)); float tr=1.-smoothstep(.18,.55,abs(lx-.78));
    vec3 a=vec3(.088,.090,.094)*(.62+.55*mac+.42*st); a*=1.+.16*tr;
    a*=mix(1.,.55+.5*vn(rp*46.)+.42*vn(rp*118.),fine); a+=vec3(.05,.049,.046)*smoothstep(.80,.93,vn(rp*31.+8.))*fine;
    if(SA>.001){ vec3 t1=cell(tGround,rp/2.3,vec2(0.,1.),vec2(2.)),t2=cell(tGround,rp.yx/5.1+.37,vec2(1.,1.),vec2(2.)); float pick=smoothstep(.42,.6,fbm(rp*.21+55.)); vec3 t=mix(t1,t2,pick); a=mix(a,t*vec3(1.0,1.0,1.04)*(.50+.50*mac+.12*tr)*.74,SA); }
    vec4 r=patchR(rp); a=mix(a,a*mix(.55,1.35,r.z),r.x); a*=1.-.6*(1.-smoothstep(.015,.05,r.y));
    a*=1.-.72*(1.-smoothstep(.0,.018+dC*.0006,crackD(rp)))*crackM(rp)*(1.-smoothstep(25.,60.,dC));
    a*=1.-.35*smoothstep(.62,.8,fbm(rp*.9+70.))*(1.-smoothstep(.0,.9,lx)); // 기름 얼룩
    vec3 m=hole(rp); if(m.x<.42){ float e=fwidth(m.x); a=mix(a,vec3(.075,.07,.066),1.-smoothstep(.34-e,.34+e,m.x)); a*=1.-.7*(1.-smoothstep(.01,.03+e,abs(m.x-.36))); }
    float worn=smoothstep(.30,.52,fbm(rp*vec2(3.2,2.1))+.22*vn(rp*19.)*fine); vec3 mk=flatC*(.62+.2*mac);
    a=mix(a,mk,gMark*mix(.35,1.,worn));
    diffuseColor.rgb=mix(flatC,a,A1); }`, /* glsl */ `
  { float e=max(.007,dC*.0016); float f2=1.-smoothstep(10.,40.,dC);
    float h0=roadH(rp,f2),hx=roadH(rp+vec2(e,0.),f2),hy=roadH(rp+vec2(0.,e),f2);
    vec2 gr=vec2(hx-h0,hy-h0)*(.007/e)*(1.-.45*SA); if(SA>.001){ float l=dot(cell(tGround,rp/2.3,vec2(0.,1.),vec2(2.)),vec3(.33)); vec3 px=dFdx(vWP),py=dFdy(vWP); gr+=SA*f2*2.2*(vec2(px.x,-px.z)*dFdx(l)/max(dot(px,px),1e-7)+vec2(py.x,-py.z)*dFdy(l)/max(dot(py,py),1e-7))*.02; }
    // 젖은 정도: 넓은 얼룩, 바퀴 자국, 길가 물고랑
    float wet=smoothstep(.30,.56,fbm(rp*vec2(.55,.20)+11.)+.10*smoothstep(4.6,6.6,abs(rp.x))-.05*vn(rp*3.));
    float pud=smoothstep(.475,.565,fbm(rp*vec2(.42,.17)+40.)+.07*smoothstep(5.2,6.7,abs(rp.x))+.17*(1.-smoothstep(9.,30.,abs(rp.y-356.))));
    float keep=1.-A3*max(pud*.96,wet*.45);
    vec3 n0=gN; gN=normalize(gN+vec3(-gr.x,0.,gr.y)*1.15*A2*keep);
    float rel=dot(gN-n0,LG); diffuseColor.rgb*=1.+A2*clamp(rel*1.9,-.62,1.1);
    gSharp=mix(26.,420.,pud); gRough=1.-pud; gFlat=mix(.55,.92,smoothstep(8.,40.,dC)); gGloss=A3*mix(.10,1.,max(wet*.72,pud))*(1.-.35*gMark);
    diffuseColor.rgb*=1.-A3*.45*max(wet,pud)*(1.-.5*gMark); }`, ROAD, { ao: 'ao=carAO(vWP.xz)*(1.-.42*exp(-max(6.9-abs(vWP.x),0.)*4.));', road: true });
}

export function surfaceSolid(mat) {
  hook(mat, 'solid', /* glsl */ `
  float kB=0.,kP=0.; vec2 sp=vec2(0.);
  { vec3 nn=normalize(cross(dFdx(vWP),dFdy(vWP))); float ax=abs(vWP.x);
    if(vWP.y<.2&&abs(nn.y)>.7&&ax>7.05){ // 보도블록과 노란 점자블록
      kP=1.; sp=vec2(ax,-vWP.z); float row=floor(sp.y/.12); vec2 q=vec2(sp.x/.24+.5*mod(row,2.),sp.y/.12),g=fract(q); float aa=1.-smoothstep(8.,26.,dC);
      float tac=step(8.95,ax)*step(ax,9.25); vec3 c=mix(vec3(.27,.255,.235),vec3(.33,.20,.155),step(.62,h21(floor(q)+3.)))*(.72+.5*h21(floor(q)))*(.7+.5*fbm(sp*.6));
      c=mix(c,vec3(.52,.34,.05)*(.7+.5*fbm(sp*2.)),tac); float jt=max(step(g.x,.045),step(g.y,.09)); c*=1.-.55*jt*aa*(1.-tac); if(SA>.001){ vec3 t=mix(cell(tGround,sp.yx/2.,vec2(0.,0.),vec2(2.)),cell(tGround,sp/1.2,vec2(1.,0.),vec2(2.)),tac); c=mix(c,t*(.55+.6*fbm(sp*.5))*mix(1.,.8,tac),SA); }
      diffuseColor.rgb=mix(diffuseColor.rgb,c,A1);
    } else if(ax>10.6&&abs(nn.y)<.5){ // 건물 벽: 붉은 색은 벽돌, 나머지는 물때 낀 콘크리트
      sp=vec2(abs(nn.x)>.5?vWP.z:vWP.x,vWP.y); vec3 b=diffuseColor.rgb; float red=step(.075,b.r-b.b); float row=floor(sp.y/.075); vec2 q=vec2(sp.x/.22+.5*mod(row,2.),sp.y/.075),g=fract(q); float aa=1.-smoothstep(12.,34.,dC); kB=red;
      vec3 br=b*(.62+.62*mix(.5,h21(floor(q)),aa)); br=mix(br,vec3(.42,.39,.35),max(step(g.x,.05),step(g.y,.14))*aa*.7);
      float st=fbm(vec2(sp.x*1.7,sp.y*.16)),gr=fbm(sp*.8+20.); vec3 co=b*(.60+.5*st+.24*gr); vec2 tl=fract(sp/vec2(1.2,.6)); co*=1.-.22*max(step(tl.x,.018),step(tl.y,.03))*aa;
      vec3 c=mix(co,br,red); if(SA>.001){ float id=h21(vec2(floor(b.g/b.r*48.),floor(b.b/b.r*48.))); vec2 cl=red>.5?vec2(1.,1.):id<.42?vec2(0.,1.):id<.75?vec2(0.,0.):vec2(1.,0.); vec3 t=cell(tWall,sp/(cl.x>.5&&cl.y<.5?3.6:2.9),cl,vec2(2.)); c=mix(c,t*mix(vec3(1.),b*2.3,.5)*(.62+.6*st),SA); }
      c*=.72+.28*smoothstep(0.,2.4,vWP.y); c*=1.-.3*smoothstep(.55,.8,st);
      diffuseColor.rgb=mix(b,c,A1);
    } else diffuseColor.rgb*=mix(1.,.72+.5*fbm(vWP.xy*2.+vWP.z),A1);
  }`, /* glsl */ `
  { float aa=1.-smoothstep(7.,24.,dC);
    if(kP>.5){ float row=floor(sp.y/.12); vec2 g=fract(vec2(sp.x/.24+.5*mod(row,2.),sp.y/.12))-.5; vec2 e=smoothstep(.36,.5,abs(g))*sign(g); vec2 t=fract(vec2(sp.x-8.95,sp.y)/.06)-.5; float tac=step(8.95,sp.x)*step(sp.x,9.25); e=mix(e,-t*4.*step(length(t),.34),tac);
      gN=normalize(gN+vec3(e.x*sign(vWP.x),0.,-e.y)*.55*aa*A2+vec3(vn(sp*30.)-.5,0.,vn(sp*30.+7.)-.5)*.6*aa*A2); diffuseColor.rgb*=1.+A2*clamp(dot(gN-vec3(0.,1.,0.),LG)*1.3,-.6,.8);
      gGloss=A3*(.12+.5*smoothstep(.48,.66,fbm(sp*.5+90.))); diffuseColor.rgb*=1.-.3*A3; }
    else if(abs(vWP.x)>10.6&&abs(gN.y)<.5){ float row=floor(sp.y/.075); vec2 g=fract(vec2(sp.x/.22+.5*mod(row,2.),sp.y/.075))-.5; vec2 e=smoothstep(.34,.5,abs(g))*sign(g)*kB; e+=(vec2(vn(sp*9.),vn(sp*9.+4.))-.5)*.7;
      vec3 n0=gN; gN=normalize(gN+(abs(gN.x)>.5?vec3(0.,e.y,e.x):vec3(e.x,e.y,0.))*.8*(1.-smoothstep(16.,46.,dC))*A2); diffuseColor.rgb*=1.+A2*clamp(dot(gN-n0,vec3(.2,.8,.4))*.9,-.5,.6); gGloss=A3*.06; }
    gSharp=40.; if(vLit>2.5)gEmit=diffuseColor.rgb*5.; else if(vLit>1.5)gEmit=vec3(1.,.86,.62)*step(gN.y,-.5)*5.+vec3(.5,.42,.3);
  }`, '', { ao: `{ float bx=abs(vWP.x); if(vWP.y<.22&&gN.y>.5)ao=(1.-.62*exp(-max(10.7-bx,0.)*1.5))*treeAO(vWP.xz); else if(bx>10.2)ao=.42+.58*smoothstep(0.,2.2,vWP.y); if(gN.y<-.5)ao*=.45; if(bx>10.6&&vWP.y>3.)ao*=.78+.22*smoothstep(.0,.55,fract((vWP.y-3.7)/3.25)); }` });
}

export const surfaceGlass = (mat) => hook(mat, 'glass', /* glsl */ `vec3 vCol=diffuseColor.rgb; diffuseColor.rgb*=mix(1.,.55+.6*fbm(vec2(vWP.z*.7,vWP.y*.4)),A1);`, /* glsl */ `
  { vec2 c=floor(vec2(vWP.z/1.3,vWP.y/3.2)); vec2 w=(vec2(h21(c),h21(c+4.))-.5)*.05+(vec2(vn(vWP.zy*1.1),vn(vWP.zy*1.1+8.))-.5)*.05; gN=normalize(gN+vec3(0.,w.y,w.x)*A2); diffuseColor.rgb*=1.-.5*A3; gGloss=A3*(1.-.35*SA);
    vec3 pic=vec3(0.); float sh2=step(vWP.y,2.6);
    if(SA>.001){ float id=h21(vec2(floor(vCol.r*4096.+.5),floor(vLit*4096.+.5))); vec2 q=clamp(vQ,0.,1.);
      if(sh2>.5){ float k=floor(id*8.),cx=mod(k,2.),cy=floor(k*.5); pic=textureGrad(tShop,vec2((cx+mix(.012,.985,q.x))/2.,(cy+mix(.03,.97,q.y))/4.),dFdx(q)/vec2(2.,4.),dFdy(q)/vec2(2.,4.)).rgb; }
      else { float k=floor(id*8.),row=floor(k*.5),col=mod(k,2.)*2.+mod(row+(vLit>.01?0.:1.),2.); pic=textureGrad(tWin,(vec2(col,3.-row)+mix(vec2(.03),vec2(.97),q))/4.,dFdx(q)/4.,dFdy(q)/4.).rgb; }
      diffuseColor.rgb=mix(diffuseColor.rgb,pic*.55,SA); }
    if(A5>.001&&vLit>.01){ vec3 V=normalize(vWP-cameraPosition); float t=(vWP.y<2.6?3.4:2.4)/max(abs(V.x),.06); vec3 h=vWP+V*min(t,9.); vec2 id=vec2(floor(-vWP.z/4.7),floor(vWP.y/3.2)); 
      if(vWP.y<2.6){ vec3 sc=shopC(-vWP.z); float top=smoothstep(2.3,3.1,h.y),fl=1.-smoothstep(.1,.5,h.y); vec2 g=vec2(h.z*1.5,h.y*1.9),f=fract(g); float it=h21(floor(g)); vec3 goods=mix(vec3(.9,.75,.55),vec3(it,h21(floor(g)+7.),h21(floor(g)+13.)),.28)*(.25+.75*it)*step(.10,f.y)*step(.07,f.x);
        float kd=step(.5,h21(vec2(id.x,77.))); vec3 plain=vec3(.62,.55,.47)*(.45+.55*smoothstep(.9,1.05,h.y))*(.75+.5*vn(h.zy*vec2(.9,.6))); vec3 c=mix(mix(plain,goods*.75,kd),vec3(1.15),top); c=mix(c,vec3(.30,.26,.22),fl); gEmit=c*sc*(.7+.8*vLit); }
      else { float up=smoothstep(1.2,3.,fract(vWP.y/3.25)*3.25+V.y*t); vec3 w=mix(vec3(1.,.72,.42),vec3(.80,.92,1.),step(.62,h21(id+3.))); float cur=.55+.45*smoothstep(.3,.7,vn(vec2(vWP.z*3.,id.y*9.))); gEmit=w*vLit*1.35*cur*(.5+.6*up); } gEmit=mix(gEmit,pic*pic*(sh2>.5?1.15:.8+.6*vLit)+pic*(sh2>.5?.28:.12),SA); } }`, '', { ao: 'ao=.62+.38*smoothstep(.2,1.6,vWP.y);' });

export const surfaceSign = (mat) => hook(mat, 'sign', /* glsl */ `diffuseColor.rgb*=mix(1.,.70+.42*fbm(vec2(vWP.z+vWP.x,vWP.y*.5)*1.6),A1*(1.-SA));`, `gGloss=A3*.35; gSharp=60.; float bx=1.; if(SA>.001){ bool hz=vMapUv.y>.5; vec2 k=hz?vec2(4.,16.):vec2(16.,4.),l=fract(vMapUv*k); vec2 u=hz?vec2(.507,.512)+l*vec2(.480,.478):vec2(.012,.012)+l*vec2(.474,.973); vec2 gs=hz?vec2(.480,.478):vec2(.474,.973); float L=dot(textureGrad(tSign,u,dFdx(vMapUv)*k*gs,dFdy(vMapUv)*k*gs).rgb,vec3(.333)); bx=mix(1.,pow(L*1.12,2.6),SA); } diffuseColor.rgb*=mix(1.,bx,.6); gEmit=diffuseColor.rgb*(1.5+.55*SA)*mix(1.,bx,.7)+vec3(.01);`);

// 차체: 하단 흙먼지, 도장면의 미세한 굴곡, 맑은 코팅 반사
export const surfacePaint = (mat, key = 'paint') => hook(mat, key, /* glsl */ `
  float lowT=1.-smoothstep(.30,.75,vWP.y); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.15,.13,.11)*(.6+.6*vn(vO.xz*9.+vO.y*7.)),A1*lowT*.55*smoothstep(.35,.7,fbm(vec2(vO.z+vO.x,vO.y*2.)*3.)+.1)); diffuseColor.rgb*=mix(1.,.93+.12*fbm(vO.xz*2.+vO.y),A1);`, /* glsl */ `
  { vec2 q=vO.zy*2.2+vO.x; gN=normalize(gN+(vec3(vn(q),vn(q+5.),vn(q+9.))-.5)*.035*A2); gGloss=A3*(1.-.75*lowT); diffuseColor.rgb*=1.-.12*A3; gSharp=700.; }`, '', { car: 1, ao: 'ao=mix(.22,1.,smoothstep(.18,.95,vWP.y+.25*max(gN.y,0.)))*(1.-.4*max(-gN.y,0.));' });
export const surfaceRubber = (mat) => hook(mat, 'rubber', '', `gGloss=A3*.12; gSharp=30.;`, '', { car: 1, ao: 'ao=mix(.38,1.,1.-smoothstep(.1,.62,vWP.y));' });

// 나뭇잎: 노이즈를 켜면 넓은 조각이 잔잎으로 갈라진다. vLit = 나무 중심에서의 거리(0~1)
export const surfaceLeaf = (mat) => hook(mat, 'leaf', /* glsl */ `
  if(SA>.5){ vec2 c=vec2(mod(vSeed,2.),mod(floor(vSeed*.5),2.)); vec4 t=texture2D(tLeaf,(c+vUv2)*.5); if(t.a<.42)discard; diffuseColor.rgb=t.rgb*vec3(.62,.60,.46)*(.72+.5*h21(vec2(vSeed,3.))); }
  else { vec2 g=vUv2*3.2,c=floor(g),f=fract(g)-.5; vec2 o=vec2(h21(c+vSeed),h21(c+vSeed+5.))-.5; float a=h21(c+vSeed+9.)*6.28; f-=o*.35; f=mat2(cos(a),-sin(a),sin(a),cos(a))*f; float d=length(f*vec2(1.,1.75))-.44;
    if(d>0.&&A1>.5&&dC<70.)discard; diffuseColor.rgb*=mix(1.,(.62+.75*h21(c+vSeed+2.)),A1); diffuseColor.rgb*=1.-.25*A1*(1.-smoothstep(.0,.03,abs(f.x)))*step(dC,16.); }`,
  `gGloss=A3*.10; gSharp=18.; if(uSss>.001){ float sd=sign(vWP.x),b=sd>0.?6.:20.,ls=b+28.*floor((-vWP.z-b)/28.+.5); float d=distance(vWP,vec3(sd*4.75,8.,-ls)); gEmit=diffuseColor.rgb*vec3(1.3,1.1,.35)*uSss*(1.-.62*SA)*(1.5*exp(-d*.30)+.5*exp(-max(vWP.y-2.4,0.)*.9)); }`, 'varying vec2 vUv2; varying float vSeed;', { ao: 'ao=mix(.24,1.,smoothstep(.35,1.,vLit))*(.62+.38*smoothstep(2.6,5.2,vWP.y));' });
export const surfacePlain = (mat) => hook(mat, 'plain', '', '', '', { car: 1 });

const pick = (n) => COMMON.slice(COMMON.indexOf(n), COMMON.indexOf('\n', COMMON.indexOf(n)));
export const NIGHT_SKY = `varying vec3 d; uniform float k; uniform vec3 day;\n${pick('float h21')}\n${pick('float vn(')}\n${pick('float fbm')}\n${pick('vec3 skyN')}
void main(){vec3 n=1.-exp(-skyN(normalize(d))*1.32); gl_FragColor=vec4(mix(day,n,k),1.);
#include <colorspace_fragment>
}`;

// 8 서브서피스 스캐터링: 천막 안 전구 빛이 천을 통과하며 퍼지고, 앉은 손님이 그림자로 비친다
export const surfaceTarp = (mat) => hook(mat, 'tarp', /* glsl */ `
  float tc=402.0+6.*floor((-vWP.z-399.0)/6.); vec2 fc=abs(gN0().x)>.5?vec2(-vWP.z-tc,vWP.y):vec2(vWP.x-8.55,vWP.y); diffuseColor.rgb*=mix(1.,.62+.6*fbm(fc*vec2(2.6,.9)+tc),A1); diffuseColor.rgb*=1.-.35*A1*(1.-smoothstep(.0,.025,abs(fract(fc.x/1.15+.5)-.5)));`, /* glsl */ `
  { float f0=vn(vec2(fc.x*5.5,fc.y*.7+tc)),f1=vn(vec2(fc.x*5.5+.12,fc.y*.7+tc)); gN=normalize(gN+(abs(gN.x)>.5?vec3(0.,0.,(f1-f0)*3.5):vec3((f1-f0)*3.5,0.,0.))*A2); gGloss=A3*.22; gSharp=24.;
    float S=amt(7,dC); diffuseColor.rgb*=mix(1.,.34,A5*(1.-S*.4)); if(S>.001){ float d=distance(vWP,vec3(8.55,1.75,-tc)); vec3 t=mix(vec3(1.55,.80,.26),vec3(.98,.17,.03),smoothstep(.75,2.4,d))*2.1*exp(-max(d-.9,0.)*.62)*(.72+.55*f0);
      float sil=0.; for(int i=0;i<2;i++){ vec2 q=fc-vec2(i==0?-.82:.72,0.); float hd=length((q-vec2(.04,1.30))*vec2(1.,.88))-.135; float bd=length(max(abs(q-vec2(0.,.62))-vec2(.13,.30),0.))-.13; float ds=min(hd,bd); sil=max(sil,1.-smoothstep(-.03,.10,ds)); }
      t*=1.-.72*sil*step(vWP.y,2.); t*=1.-.38*(1.-smoothstep(.0,.03,abs(fract(fc.x/1.15+.5)-.5))); t*=.55+.45*smoothstep(.15,.7,vWP.y); gEmit=t*S; }
    if(SA>.001){ vec3 g0=gN0(); vec2 u; if(abs(g0.y)>.5)u=vec2(fract(-vWP.z*.21),.04+.17*fract(abs(vWP.x-8.55)*.8)); else if(abs(g0.x)>.5)u=vec2(.5-fc.x/4.72,(vWP.y-.15)/1.92); else u=vec2(.5+fc.x/2.28*.66,(vWP.y-.15)/1.98); 
      vec3 p=texture2D(tTarp,clamp(u,.004,.996)).rgb; if(abs(g0.y)<=.5&&vWP.y>2.05)p=texture2D(tTarp,vec2(.3+fc.x*.1,.93)).rgb; diffuseColor.rgb=mix(diffuseColor.rgb,p*.5,SA); gEmit=mix(gEmit,(p*p*1.25+p*.22)*(abs(g0.y)>.5?.35:1.),SA*A5); } }`, 'vec3 gN0(){return normalize(cross(dFdx(vWP),dFdy(vWP)));}', { ao: 'ao=.5+.5*smoothstep(.15,.9,vWP.y);' });

// 2편 택시: 모델의 색 그림 위에, 뒤에서 본 사실적인 표면 그림을 투영해 덮는다. uTex = 표면 그림을 입힌 정도(0~1)
export const UM = { tMR: { value: null }, tRear: { value: null }, uTex: { value: 1 } };
export function surfaceModel(mat, paint = null) {
  if (paint) mat.defines = { REPAINT: 1 };
  hook(mat, 'model', /* glsl */ `
  { vec3 p=vO; float ax=abs(p.x); if(ax>.60&&min(length(vec2(p.z-1.40,p.y-.334)),length(vec2(p.z+1.386,p.y-.334)))<.352)discard;
    vec3 wp=vec3(p.x,p.y/4.145-.2,-(p.z+.0425)/4.145); puv=vec2(.5+p.x/(4.145*.62),.5+(wp.y*.97134+wp.z*.23770)/.62);
    vec3 r=texture2D(tRear,puv).rgb; float bg=smoothstep(.10,.03,max(r.r,max(r.g,r.b))-min(r.r,min(r.g,r.b)))*smoothstep(.45,.6,r.g);
    pw=smoothstep(.22,.45,dot(normalize(vON),vec3(0.,.2377,.9713)))*smoothstep(-1.3,-.9,p.z)*(1.-bg)*uTex; 
    vec3 plain=vec3(.62,.185,.030); float lum=dot(diffuseColor.rgb,vec3(.33)); vec3 flatC=mix(plain,vec3(.018),smoothstep(.11,.05,lum)); 
    vec3 base=mix(flatC,diffuseColor.rgb*vec3(1.05,.82,.62),uTex); vec3 rr=r*vec3(1.,.86,.72);
    diffuseColor.rgb=mix(base,rr,pw); float lp=step(.24,puv.y)*step(puv.y,.345)*step(.115,abs(puv.x-.5))*step(abs(puv.x-.5),.325); 
    lampG=lp*pw*smoothstep(.17,.05,r.g/max(r.r,.01))*smoothstep(.10,.5,r.r); float cr=smoothstep(1.462,1.485,p.y)*step(ax,.47)*step(abs(p.z-.22),.26); signG=cr*smoothstep(.12,.3,min(diffuseColor.r,diffuseColor.g)); if(cr>.5&&uTex<.99)diffuseColor.rgb=mix(vec3(.75,.62,.40),diffuseColor.rgb,uTex);
    #ifdef REPAINT
      { vec3 c=diffuseColor.rgb; float s=(c.r-c.b)/max(c.r,.004),gr=c.g/max(c.r,.004); float m=smoothstep(.45,.75,s)*smoothstep(.09,.17,gr)*(1.-lampG); float l=dot(c,vec3(.33)); diffuseColor.rgb=mix(c,uPaint*clamp(l/.20,.35,1.7),m); signG=0.; frontG=step(p.z,-1.75)*step(.5,p.y)*step(p.y,.80)*smoothstep(.22,.5,min(c.r,c.b)); }
    #endif
    drop=dot(r,vec3(.33)); }`, /* glsl */ `
  { vec3 g0=inverseTransformDirection(nonPerturbedNormal,viewMatrix); gN=normalize(mix(mix(g0,gN,uTex),g0,pw)); float rgh=texture2D(tMR,vMapUv).g; float dark=1.-smoothstep(.02,.07,dot(diffuseColor.rgb,vec3(.33))); float low=1.-smoothstep(.36,.46,vO.y);
    vec2 dg=vec2(dFdx(drop),dFdy(drop)); gN=normalize(gN+(normalize(dFdx(vWP)+1e-6)*dg.x+normalize(dFdy(vWP)+1e-6)*dg.y)*-2.2*pw);
    gGloss=A3*mix(.9,1.05-rgh,.35*uTex)*(1.-.8*low*dark); gSharp=mix(500.,240.,pw); gEmit=vec3(1.,.035,.02)*lampG*3.2+vec3(1.,.70,.36)*signG*.62+vec3(1.,.95,.85)*frontG*3.; totalEmissiveRadiance+=vec3(.7,.03,.02)*lampG*.35; }`,
  'uniform sampler2D tMR; uniform sampler2D tRear; uniform float uTex; varying vec3 vO; varying vec3 vON; vec2 puv; float pw=0.,lampG=0.,signG=0.,drop=0.,frontG=0.; uniform vec3 uPaint;', { car: 1, ao: 'ao=mix(.30,1.,smoothstep(.18,.85,vWP.y+.25*max(gN.y,0.)))*(1.-.4*max(-gN.y,0.));' });
  const h = mat.onBeforeCompile; mat.onBeforeCompile = (sh, r) => { h(sh, r); Object.assign(sh.uniforms, UM, { uPaint: { value: paint || new THREE_Color() } }); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO; varying vec3 vON;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position; vON=normal;'); };
}
