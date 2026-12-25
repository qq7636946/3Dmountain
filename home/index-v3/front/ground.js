/* 四條河流向外海：地面的材質（2026-12-25）
   顏色、法線、遮罩是烘好的整張圖；近看才加岩石、草地的細紋。前面會接上 land.js 的 COMMON、FOGU、LIGHT。 */
import * as THREE from "three";
export const LAND_VS = /* glsl */`
in vec3 position; in vec4 aTile; uniform mat4 projectionMatrix, viewMatrix; uniform vec3 uCam; uniform float uRange[8], uP; uniform vec2 uMorph; out vec3 vP;
float H(vec2 w){ return texture(hT,huv(w)).r; }
vec2 slide(vec2 g,float k){ return aTile.xy+(g-fract(g*uP*.5)*2./uP*k)*aTile.z; }   /* 粗細交接時，單數的點滑到旁邊雙數的點上 */
void main(){ vec2 g=position.xy, w=aTile.xy+g*aTile.z; float h=H(w); int l=int(aTile.w); float r=uRange[l], d=distance(uCam,vec3(w.x,h*uRelief,w.y)), k=l==0?0.:clamp((d/r-uMorph.x)*uMorph.y,0.,1.);
  if(position.z>.5){ float e=.5/uP; vec2 a=slide(g-e,k), b=slide(g+vec2(e,-e),k), p=slide(g+vec2(-e,e),k), q=slide(g+e,k); float ha=H(a), hb=H(b), hp=H(p), hq=H(q); if(abs(ha-hq)<abs(hb-hp)){ w=(a+q)*.5; h=(ha+hq)*.5; } else { w=(b+p)*.5; h=(hb+hp)*.5; } }
  else if(k>0.){ w=slide(g,k); h=H(w); }
  vP=vec3(w.x,h*uRelief,w.y); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`;

export const LAND_FS = /* glsl */`
in vec3 vP; out vec4 C; uniform sampler2D colT,nrmT,shT,maskT,rockT,grassT,slateT,relT,meadT; uniform float uRock,uGreen,uSat,uDetail,uRingA,uKnoll; uniform vec4 uRing; uniform vec3 uRingC;
/* 岩壁近看（精細版）：全部從側面貼。先沿著視線在凹凸圖裡走幾步，找到真正看到的那一塊石頭，再拿顏色、凹凸方向、縫隙多暗。
   Nb 岩壁大致的方向；P 看到的點（會往石縫裡退一點）、r 石頭的紋、br 凹凸、ao 縫隙、sd 岩塊自己擋住的陽光、gw 碎紋、big 一大片一大片的差別 */
vec2 cA,cB,cAx,cAy,cBx,cBy,cH;
vec3 cl(sampler2D T,vec2 K,vec2 O){ vec3 r=vec3(0.); if(cH.x>0.) r+=textureGrad(T,cA*K+O,cAx*K,cAy*K).rgb*cH.x; if(cH.y>0.) r+=textureGrad(T,cB*K+O+.31,cBx*K,cBy*K).rgb*cH.y; return r; }
void cliff(vec3 V,vec3 Nb,float d,float close,out vec3 P,out vec3 r,out vec3 br,out float ao,out float sd,out float gw,out float big){
  vec2 h=pow(abs(Nb.xz)+1e-3,vec2(5.)); h/=h.x+h.y; h=max(h-.03,0.); h/=h.x+h.y; float y0=-(vP.y+.8*vn(vP.xz*.11)+.022*vP.x); const vec2 S=vec2(.150,.205), S2=vec2(.52,.61), S3=vec2(1.71,2.23);
  vec2 a=vec2(vP.z,y0), b=vec2(vP.x,y0), ax=dFdx(a), ay=dFdy(a), bx=dFdx(b), by=dFdy(b); bool X=h.x>h.y; vec2 q=X?a:b, qx=X?ax:bx, qy=X?ay:by, sh0=X?vec2(0.):vec2(.31); vec3 no=normalize(vec3(Nb.x,0.,Nb.z)); float c=max(dot(V,no),.30), D=.30*(1.-smoothstep(16.,38.,d))*smoothstep(.66,.34,abs(Nb.y))*smoothstep(1.7,.7,abs(V.y)/c), t=0.;   /* 只有直立的牆才往石縫裡走；斜坡、從上往下看的時候走會歪掉 */
 
  float lod=max(0.,.5*log2(max(dot(qx*S,qx*S),dot(qy*S,qy*S))*1048576.)); vec2 go=vec2(X?-V.z:-V.x,V.y)/c*D*S;
  if(D>.004){ float n=mix(12.,6.,smoothstep(5.,24.,d)), pt=0., pd=1.; for(float i=1.;i<=12.;i++){ if(i>n) break; float k=i/n, e=1.-textureLod(relT,q*S+sh0+go*k,lod).r-k; if(e<=0.){ t=mix(pt,k,pd/max(pd-e,1e-4)); break; } pt=k; pd=e; t=k; } }
  vec3 o=-V/c*D*t; P=vP+o; a+=vec2(o.z,-o.y); b+=vec2(o.x,-o.y);
  cA=a; cB=b; cAx=ax; cAy=ay; cBx=bx; cBy=by; cH=h;
  vec3 r1=cl(rockT,S,vec2(0.))-.5, r2=cl(rockT,S2,vec2(.17))-.5, r0=cl(rockT,vec2(.061,.047),vec2(.7))-.5; vec2 e1=cl(relT,S,vec2(0.)).rg, e2=cl(relT,S2,vec2(.17)).rg; r=r0*.7+r1+r2*mix(.40,.9,close); ao=mix(1.,e1.g*1.22,.95)*mix(1.,e2.g*1.25,mix(.25,.75,close));
  float tip=1.-smoothstep(4.,13.,d); if(tip>.01){ vec3 r3=cl(rockT,S3,vec2(.41))-.5; r+=r3*vec3(1.15,1.,1.)*tip; ao*=mix(1.,cl(relT,S3,vec2(.41)).g*1.25,.7*tip); }
  br=vec3(r.g*h.y,r.b*1.15,r.g*h.x); gw=cl(grassT,vec2(.42),vec2(0.)).r-.5; big=(h.x>0.?textureLod(grassT,a*.037,2.).r*h.x:0.)+(h.y>0.?textureLod(grassT,b*.037+.4,2.).r*h.y:0.)-.5;
  /* 岩塊擋住的陽光：往太陽的方向看幾步，前面的石頭比較凸就暗 */
  float cs=dot(uSunDir,no); sd=1.; if(cs>.02&&d<40.){ vec2 l=vec2(X?uSunDir.z:uSunDir.x,-uSunDir.y)/max(cs,.22)*.30*S, z=(X?a:b)*S+sh0; float h0=textureLod(relT,z,lod).r, m=0.; for(float i=1.;i<=4.;i++){ float k=i*i/16.; m=max(m,(textureLod(relT,z+l*k,lod).r-h0-k)*6.); } sd=1.-clamp(m,0.,1.)*(1.-smoothstep(24.,40.,d)); }
}
/* 草地（精細版）：真的一叢一叢的草從上面看。兩種大小、不同方向疊起來，看不出重複；遠的讀粗一點，慢慢移動時才不會一粒一粒閃 */
vec3 turf(vec2 p,float close){ const mat2 M=mat2(.829,.559,-.559,.829), L=mat2(.31,-.951,.951,.31); vec3 a=texture(meadT,p*.092,.6-.6*close).rgb-.5, b=texture(meadT,M*p*.215+.37,1.-close).rgb-.5; b.yz=b.yz*M; vec3 g=a*.95+b*mix(.55,.85,close); if(close>.01){ vec3 c=texture(meadT,L*p*.63+.71).rgb-.5; c.yz=c.yz*L; g+=c*.8*close; } return g; }
void main(){
  vec2 u=iuv(vP.xz); float sg=side_(vP.x), d=distance(uCam,vP), near=uDetail*(1.-smoothstep(45.,150.,d)), close=1.-smoothstep(8.,34.,d), near1=1.-smoothstep(5.,16.,d); vec3 g=vec3(0.), alb, sh=texture(shT,u).rgb, mk;
  if(uFine>.5){ g=turf(vP.xz,close); vec2 w=(g.yz*vec2(sg,1.)+g.r*.10)*(2.6/SIZE)*near*mix(1.,.30,near1)*(1.-.92*smoothstep(.35,.85,textureLod(maskT,u,1.5).r))*mix(1.,smoothstep(.25,.9,vP.y),uFirst), dx=dFdx(u), dy=dFdy(u); alb=textureGrad(colT,u+w,dx,dy).rgb; mk=textureGrad(maskT,u+w,dx,dy).rgb; } /* 底色圖放大以後是一團一團的：用草叢去推它，色塊的邊就是草的形狀；岩石不推 */
  else { alb=texture(colT,u).rgb; mk=texture(maskT,u).rgb; } float kn=0.; if(uKnoll>.5&&uDay>.01){ kn=smoothstep(8.,18.,uCam.y-vP.y)*uDay; kn*=smoothstep(2.6,3.4,vP.y)*smoothstep(1.,.82,sh.g); float z=kn>.01?log2(float(textureSize(shT,0).x)/2048.):0.; if(kn>.01) kn*=1.-smoothstep(.14,.30,textureLod(maskT,u,5.6).r); if(kn>.01){ vec3 a2=textureLod(shT,u,2.6+z).rgb; kn*=smoothstep(.52,.72,a2.b)*smoothstep(.08,.28,textureLod(shT,u,6.4+z).g-a2.g); } if(kn>.01){ alb=mix(alb,alb*textureLod(colT,u,5.5+z).rgb/max(textureLod(colT,u,3.+z).rgb,vec3(.012)),kn*.9); mk.r*=1.-.95*kn; sh.b=mix(sh.b,1.,kn*.5); } }   /* 從上面看：亮草地裡小土丘的背光面會像一顆一顆黑點。這幾塊當成半陰影的草坡，顏色取周圍的草；大片的影子和山壁不動 */
  vec2 nn=texture(nrmT,u).xy*2.-1.; nn.x*=sg;
  vec3 N=normalize(vec3(nn.x*uRelief,sqrt(max(.02,1.-dot(nn,nn))),nn.y*uRelief)), G=N; float rock=mk.r, moss=0., r_=0., crack=1., st=0., rao=1., rsd=1.; vec3 V=normalize(uCam-vP), Ng=normalize(cross(dFdx(vP),dFdy(vP))); float gy=abs(Ng.y), gz=smoothstep(.03,.30,abs(dot(V,Ng)));   /* gy 地面本身多平；gz 正看 1、掠著看 0：掠著看的時候細紋要收，不然變成一粒一粒的白點 */
  g*=mix(.40,1.,gz);
  if(kn>.01) N=normalize(mix(N,vec3(0.,1.,0.),kn*.80)); if(uFine>.5){ /* 底色、法線、天光都是由上往下的圖：直壁上改讀很粗的一級，只留大塊的明暗，直條的拉痕就沒有了 */
    vec2 q=textureLod(nrmT,u,1.).xy*2.-1.; q.x*=sg; vec3 Nb=normalize(vec3(q.x*uRelief,sqrt(max(.02,1.-dot(q,q))),q.y*uRelief)); st=max(smoothstep(.84,.60,Nb.y),smoothstep(.74,.54,gy)*smoothstep(.6,1.6,vP.y))*(1.-kn);
    if(st>.003){ float fa=smoothstep(14.,48.,d); vec3 c4=textureLod(colT,u,3.).rgb; const vec3 LM=vec3(.3,.59,.11); float l4=dot(textureLod(colT,u,mix(.8,1.1,fa)).rgb,LM), l0=dot(c4,LM); c4*=l4/max(l0,.02); c4=mix(c4,mix(vec3(.97,1.,1.05),vec3(.90,1.03,1.02),uDay)*l4,mix(.62,.35,uDay)*mk.r); alb=mix(alb,mix(vec3(.15),c4,1.05),st); sh.b=mix(sh.b,textureLod(shT,u,mix(1.4,1.2,fa)).b,st); N=normalize(mix(N,Nb,st)); G=N; } }
  if(near>.01&&uFine>.5){ /* 精細版的岩石：陡的地方從側面貼，平的地方由上往下貼板岩，兩種慢慢換 */
    vec3 P=vP,r=vec3(0.),br=vec3(0.); float gw=0.,big=0., up=smoothstep(.62,.90,G.y)*smoothstep(.50,.74,gy), any=step(.02,st+rock); if(any*(1.-up)>.01) cliff(V,G,d,close,P,r,br,rao,rsd,gw,big);
    vec3 g1=g; if(any*up>.01){ float s0=texture(slateT,vP.zx*.057+.2).r-.5, s1=texture(slateT,vP.xz*.17).r-.5, s2=texture(slateT,vP.zx*.61+.4).r-.5; vec3 f=vec3(s0*.8+s1+s2*mix(.4,1.,close),s1*.4+s0*.3,s2*.4+s0*.3); f*=mix(.30,1.,gz); r=mix(r,f,up); br=mix(br,vec3(s1,0.,s2)*.35*gz,up); rao=mix(rao,clamp(1.+(s1+s2)*.7*gz,.45,1.12),up); rsd=mix(rsd,1.,up); gw=mix(gw,g1.r,up); big=mix(big,vn(vP.xz*.45)*.5-.28,up); }
    rock=max(rock,st*smoothstep(-.05,.1,vP.y)); { float e=1.-abs(rock*2.-1.); rock=smoothstep(mix(.30,.40,near),mix(.70,.60,near),rock-(g.r*mix(1.15,.45,st)+r.b*.35)*step(.04,rock)); /* 草從崖頂蓋下來，邊緣是一叢一叢的 */
      float l=dot(alb,vec3(.3,.59,.11)); alb=mix(alb,l*mix(vec3(.80,1.13,.80),vec3(.87,1.05,1.06),rock),e*near*.85*(1.-.85*near1)); } float k=near*rock; r_=r.r;
    float gk=near*(1.-rock); alb*=clamp(1.+r.r*1.45*k,.25,2.1)*clamp(1.+g.r*2.1*gk,.22,2.3); alb*=mix(vec3(1.),mix(vec3(.80,.94,1.06),vec3(1.16,1.06,.74),smoothstep(-.30,.36,g.r)),gk*.8); crack=mix(1.,rao,k); N=normalize(N+br*1.5*k+vec3(g.g,0.,g.b)*1.15*gk);
    moss=k*smoothstep(.02,.34,br.y*1.15+gw*.70+big*1.9+(G.y-.30)*mix(.45,.62,uDay)-mix(.24,.14,uDay)); alb=mix(alb,mix(vec3(.052,.092,.048),vec3(.050,.094,.047),uDay)*(1.+1.9*gw)*(1.+1.6*big),moss*mix(.80,.86,uDay));
  } else if(near>.01){
    /* 岩壁：層理是水平的（跟著高度走），從兩個側面貼上去；頂面用另一張板岩 */
    vec2 h=pow(abs(N.xz)+1e-3,vec2(3.)); h/=h.x+h.y; float y=-(vP.y+.8*vn(vP.xz*.11)+.022*vP.x), up=smoothstep(.55,.86,N.y);
    vec2 a=vec2(vP.z,y), b=vec2(vP.x,y); vec3 r1=(texture(rockT,a*vec2(.150,.205)).rgb*h.x+texture(rockT,b*vec2(.150,.205)+.31).rgb*h.y)-.5, r2=(texture(rockT,a*vec2(.52,.61)+.17).rgb*h.x+texture(rockT,b*vec2(.52,.61)+.63).rgb*h.y)-.5;
    float sl=texture(slateT,vP.xz*.17).r-.5, s2=texture(slateT,vP.zx*.61+.4).r-.5; vec3 r0=(texture(rockT,a*vec2(.061,.047)+.7).rgb*h.x+texture(rockT,b*vec2(.061,.047)+.2).rgb*h.y)-.5; vec3 r=r0*.8+r1+r2*mix(.35,1.,close); float tip=1.-smoothstep(5.,15.,d); if(tip>.01){ vec3 r3=(texture(rockT,a*vec2(1.71,2.23)+.41).rgb*h.x+texture(rockT,b*vec2(1.71,2.23)+.83).rgb*h.y)-.5; r+=r3*vec3(1.15,1.0,1.0)*tip; } /* 貼著鏡頭的岩壁再加一層最細的石紋 */ r=mix(r,vec3(sl+s2*close,sl*.4,s2*.4),up*.8);
    vec3 g1=texture(grassT,vP.xz*.42).rgb-.5, g2=texture(grassT,vP.zx*1.37).rgb-.5, g3=texture(grassT,vP.xz*4.3+.2).rgb-.5; vec3 g=g1+g2*mix(.3,1.,close)+g3*close*close;
    rock=max(rock,uFirst*smoothstep(.76,.54,G.y)*step(-.05,vP.y)); /* 山道近看：陡的地方是岩石，碎石的紋從上面貼會拉成直條 */
    rock=smoothstep(.30,.70,rock+g1.r*.45-r1.b*.35*step(.08,rock)); /* 草和石頭的交界是碎的，不是糊的 */
    float k=near*rock; alb*=clamp(1.+r.r*mix(1.05,1.55,uDay)*k,.22,2.1)*clamp(1.+g.r*1.35*near*(1.-rock),.3,2.); crack=1.-mix(.55,.70,close)*k*smoothstep(-.06,-.42,r.r);
    vec3 br=vec3(r.g*h.y,r.b*1.15,r.g*h.x)*1.25, bg=vec3(g.g,0.,g.b)*.62; N=normalize(N+br*k+bg*near*(1.-rock));
    moss=k*smoothstep(.02,.34,r.b+(N.y-.42)*.55+g1.r*.5+(vn(vP.xz*.45)-.62)*.9); alb=mix(alb,vec3(.050,.092,.048)*(1.+1.2*g.r)*(.7+.9*vn(vP.xz*.9)),moss*.82);
  }
  if(uFine>.5&&uFirst*close>.01){ float fl=smoothstep(.30,.72,gy), lo=vP.y+g.r*.22, bk=uFirst*close*fl*(1.-smoothstep(.14,.44,lo)), gr=texture(grassT,vP.zx*1.37).r-.5, g2=texture(grassT,vP.xz*4.3+.2).r-.5;
    alb=mix(alb,vec3(.122,.131,.124)*clamp(1.+gr*1.5+g2*1.7,.30,2.1),bk*.66*(1.-moss)); alb*=mix(1.,.66,near1*uFirst*(1.-rock)*smoothstep(.14,.40,vP.y)*smoothstep(2.8,1.6,vP.y))*mix(1.,.52,uFirst*close*smoothstep(.17,.04,vP.y+(r_*.5+gr*fl)*.14)); }
  float lum=dot(alb,vec3(.3,.59,.11)); alb=mix(vec3(lum)*vec3(.94,1.02,1.),alb,uSat*mix(.80,1.,rock)); /* 草往山道的苔綠靠 */ alb=mix(alb,alb*vec3(.82,.98,1.10)+vec3(0.,.002,.006),uBlue*.75); alb*=mix(uGreen,uRock*mix(1.,.80,uDay),rock*(1.-moss));
  /* 影子：山道裡用即時算的（直壁上的邊才清楚）；從上面看、或遠處的平地改用烘好的柔影子。遠處的網格比真的地面低一點點，即時算會以為被擋住，草地上就一塊一塊黑 */
  float wet=mk.b*smoothstep(.55,.0,vP.y), under=smoothstep(.02,-.25,vP.y), pool=poolAt(vP.xz), s0=mix(sh.r,sh.g,uDay), fa=max(smoothstep(8.,26.,uCam.y-vP.y),smoothstep(24.,50.,d)*(1.-st)), s=mix(uFine>.5&&fa<.999?mix(litAt(vP)*rsd,s0,fa):s0,.76,kn*.9), soft=(1.-rock)*.22, nl=dot(N,uSunDir), ndl=max((nl+soft)/(1.+soft),0.);
  vec3 sunC=mix(uSunCool,uSunWarm,pool)*mix(1.-uPool*.80,1.14,pool)*uSun; float hem=N.y*.5+.5, ao=mix(mix(mix(.52,.40,uDay),.74,uFirst),1.,sh.b)*mix(crack,1.,mix(.45*(1.-uDay),.58,uFirst)); /* 山道裡暗處也看得到岩層 */
  vec3 skyc=mix(uSkyLow*.40,uSkyUp*.74,hem); skyc=mix(skyc,vec3(dot(skyc,vec3(.3,.5,.2)))*mix(vec3(.94,1.,1.10),vec3(.96,1.02,1.03),uFirst),.62-.22*uDay+.16*uFirst)*mix(1.,1.55,uDay); vec3 amb=uAmb*skyc*ao*mix(1.-uPool*.34,1.,pool)+uSkyUp*vec3(.08,.12,.17)*(1.-.6*hem)*exp(-max(vP.y,0.)*.28); /* 最後一項：水面往上反的藍光 */
  if(uFine>.5){ /* 天空不是到處一樣亮：靠太陽那一邊比較亮。岩壁的鼓起、凹進去和每一塊石頭的側面才有明暗 */
    float f=dot(N,normalize(vec3(uSunDir.x*.9,.42,uSunDir.z*.9)))*.5+.5; amb*=mix(1.,mix(.95,1.6,f*f*(3.-2.*f)),rock*mix(1.,.80,uDay))*(1.+.42*uDay*rock*(1.-s)); }
  vec3 col=alb*(sunC*ndl*s*2.75+amb);
  vec3 R=reflect(-V,N); col+=sunC*s*(pow(max(dot(R,uSunDir),0.),18.)*.05*rock*(1.-moss)+pow(max(dot(R,uSunDir),0.),60.)*.5*wet);
  /* 逆光時岩稜與草尖的一層薄光 */
  float back=max(dot(-V,uSunDir),0.); col+=sunC*pow(1.-max(dot(G,V),0.),4.)*pow(back,3.)*.30*s*mix(1.,smoothstep(.10,.55,G.y),uFirst)+alb*sunC*(1.-rock)*pow(back,4.)*.9*(1.-.5*uFirst)*s;
  if(uRingA>.002){ float r=length(vP.xz-uRing.xy)-uRing.z, fw=max(fwidth(r),1e-4); col=mix(col,uRingC,uRingA*(1.-smoothstep(.6,1.6,abs(r)/fw/1.1))*.95); }
  col*=mix(vec3(1.),vec3(.45,.62,.70),under); float a; col=hazeOn(col,vP,a); C=vec4(col,d);
}`;

/* 地面自己的數值 */
export const landUniforms = T => ({ colT: { value: T.colT }, nrmT: { value: T.nrmT }, shT: { value: T.shT }, tallT: { value: T.tallT }, relT: { value: T.relT }, uFine: T.uFine, uKnoll: T.uKnoll, maskT: { value: T.maskT }, rockT: { value: T.rockT }, grassT: { value: T.grassT }, meadT: { value: T.meadT }, slateT: { value: T.slateT }, uRing: { value: new THREE.Vector4(0, 0, 6, 0) }, uRingA: { value: 0 }, uRingC: { value: new THREE.Color(.86, .95, 1) } });
