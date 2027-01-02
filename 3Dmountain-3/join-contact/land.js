/* 山谷到地球（2027-01-02 第二版）：加入我們那一頁的場景。頭前溪的河谷、台灣島、整顆地球，是同一個空間，鏡頭可以從溪谷一路拉到太空。
   山是用公開高程資料，再算過雨水和河流怎麼切出來的；樹、陰影、天光都先用光線追蹤算好，烤在貼圖裡，這裡只把它立起來、加上空氣。
   單位：1 ＝ 10 公里；x 往東、z 往南、y 往上；原點在頭前溪上游（北緯 24.634、東經 121.130），地面在原點和球面相切。
   地球的圖：NASA Earth Observatory, Blue Marble Next Generation（和首頁同一張） */
import { mist } from "./mist.js?v=1";
import { FLOCK } from "./flock.js?v=1";
const V = "?v=1", R0 = 637.1, AX = .3180313, BX = .578323, AY = .3313465, BY = .4575677;     // 山谷那張圖：越靠近飛行路線越細
const LB = [-11.2668, -8.1363, 20.9688, 39.0156], WB = [-23.1262, -10.7574, 44, 44], GEO = [24.634, 121.130];   // 整座島、附近的海在這個空間的位置；原點的緯度、經度
const sun = (az, el) => { const a = az * Math.PI / 180, e = el * Math.PI / 180; return [Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)]; }, SUN = sun(250, 27);
const HEAD = `#version 300 es
precision highp float;precision highp sampler2D;
uniform mat4 VP;uniform vec3 eye,sun,gsun;uniform float T;uniform vec4 mood;   // mood：x 太空的樣子 y 太空的雲 z 雲海 w 空氣
const float R=${R0};const vec4 LB=vec4(${LB}),WB=vec4(${WB.map(v => v.toFixed(4))});
float un(sampler2D b,sampler2D d,vec2 g){float c=(textureLod(d,g,0.).r*255.-128.)/127.;return(textureLod(b,g,0.).r+sign(c)*c*c*420.)*1e-4;}
vec2 vale(vec2 g){return vec2(sinh((g.x-${BX})/${AX}),-1.1*sinh((1.-g.y-${BY})/${AY}));}
vec2 unvale(vec2 x){return vec2(${AX}*asinh(x.x)+${BX},1.-${BY}-${AY}*asinh(-x.y/1.1));}
`;
const DECK = `
/* 積雲場：一塊 25.6 公里、可以無縫接下去的排法；順著溪谷留空，其他地方一群一群 */
uniform sampler2D fs,near;
float cover(vec2 x){vec2 a=vec2(.34,.62),b=vec2(-2.3,-2.7),q=x-a,e=b-a;float h=clamp(dot(q,e)/dot(e,e),0.,1.),d=length(q-e*h)-1.25*(1.-smoothstep(.5,2.3,length(x-vec2(.40,.75))));float n=textureLod(near,x/vec2(23.,17.)+.37,1.).r,g=textureLod(near,x/vec2(9.7,7.3)+.18,1.5).r;
return smoothstep(.16,.62,d+n*.4-.10)*mix(.45+.60*smoothstep(.02,.22,g),1.3*smoothstep(.06,.34,textureLod(near,x/vec2(104.,78.)+vec2(.52,.56),0.).r),smoothstep(4.,9.,length(x)));}
float shade(vec2 x,float y){x+=sun.xz/sun.y*max(.06-y,.02);return 1.-(1.-textureLod(fs,x/2.56,0.).r)*.72*min(1.,cover(x));}
`;
const COL = `
/* 空氣：越遠、越低，藍得越多；往上就薄 */
float thick(float a,float b,float t){a=max(a,0.)/.52;b=max(b,0.)/.52;float k=abs(a-b)<.02?exp(-a):(exp(-b)-exp(-a))/(a-b);return t*10.*k;}
vec3 day(vec3 d){float c=max(d.y,0.),g=max(0.,dot(d,sun));vec3 a=mix(vec3(.40,.59,.84),vec3(.040,.140,.385),pow(c,.38));a=mix(a,vec3(.86,.84,.80),pow(1.-c,9.)*(.30+.34*pow(g,2.)));return a*.84+vec3(1.,.80,.56)*(pow(g,7.)*.20+pow(g,60.)*.55);}
vec3 air(vec3 c,vec3 d,float a,float b,float t){float f=1.-exp(-pow(thick(a,b,t)*mood.w/46.,1.25));float g=max(0.,dot(normalize(d.xz+1e-5),normalize(sun.xz)));vec3 h=mix(mix(vec3(.13,.27,.44),vec3(.36,.52,.70),f),vec3(.74,.66,.56),g*g*f*.42);return c*(1.-f)+h*f*.92;}
vec3 tm(vec3 x){x=max(x,0.)*.72;x=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);return pow(clamp(x,0.,1.),vec3(.4545));}
vec3 dith(vec3 c){return c+(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;}`;
const QUAD = `#version 300 es
out vec2 v;void main(){v=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(v,1.,1.);}`;
/* 天空、海、地球：一條視線直接算打到球面哪裡，不用任何面 */
const SEA = HEAD + DECK + COL + `
in vec2 v;out vec4 C;uniform mat3 cam;uniform vec4 lens,ball;uniform vec2 S;uniform sampler2D wide,base,asia,cloud,wave,far;
/* 天邊那一排積雲：從 18 公里外看過去，光線追蹤算好的 */
vec4 bank(vec3 d){float a=1.-smoothstep(.55,1.1,eye.y);if(a<.01)return vec4(0.);float dip=sqrt(2.*max(eye.y,0.)/R),e=asin(clamp(d.y,-1.,1.))+dip;vec2 u=vec2((atan(d.x,-d.z)+.5585)/2.0944+.5,1.-((e-.0436)/.22907+.5));if(min(min(u.x,u.y),1.-max(u.x,u.y))<=0.)return vec4(0.);vec4 t=textureLod(far,u,0.);return vec4(tm(t.rgb*1.5),t.a*a);}
const vec2 GEO=vec2(radians(${GEO[0]}),radians(${GEO[1]}));const float PI=3.14159265;
/* 太空的背景和地球邊緣那一圈光：和首頁的地球同一組數字 */
vec3 space(float g){vec3 c=mix(vec3(.205,.345,.475),vec3(.040,.105,.185),pow(smoothstep(-.02,.86,g),.55));vec2 q=(v*.5+.5-ball.xy)*vec2(S.x/S.y,1.);float h=max(g,0.),s=pow(clamp(.5+.5*dot(normalize(q),normalize(vec2(-.74,.67))),0.,1.),5.);
vec3 l=vec3(.88,.955,1.)*(exp(-h/.011)*.62+exp(-h/.042)*.38)*1.08*s+vec3(.52,.74,.95)*(exp(-h/.095)*.60+exp(-h/.30)*.40)*.66*s;return 1.-(1.-c)*(1.-min(l,1.));}
vec4 globe(vec3 n,vec3 d){float sl=sin(GEO.x),cl=cos(GEO.x),z=n.y*sl-n.z*cl,y=n.y*cl+n.z*sl;return vec4(degrees(GEO.y+atan(n.x,y)),degrees(asin(clamp(z,-1.,1.))),0.,0.);}
void main(){vec3 d=normalize(cam*vec3((v*lens.xy+lens.zw),-1.));float b=dot(vec3(eye.x,eye.y+R,eye.z),d),c=dot(eye.xz,eye.xz)+eye.y*(eye.y+2.*R),q=b*b-c,fq=max(fwidth(q),1e-5);
vec2 bq=(v*.5+.5-ball.xy)*vec2(S.x/S.y,1.);float g=length(bq)-ball.z;vec3 sky=vec3(0.);if(b>0.||q<fq){float e=(R+eye.y)*sqrt(max(0.,1.-pow(b/(R+eye.y),2.)))-R;   // 沒有打到地球的視線，離地面最近有多高
 vec3 lo=vec3(0.);if(mood.x<.999){vec3 dd=normalize(vec3(d.x,max(d.y+sqrt(2.*max(eye.y,0.)/R)*.96,0.),d.z));lo=day(dd);float th=exp(-max(eye.y-.45,0.)/1.9);if(th<.995){float gl=max(0.,dot(normalize(d.xz+1e-5),normalize(sun.xz)));vec3 sp=vec3(.010,.030,.070)+vec3(.20,.42,.72)*exp(-max(e,0.)/1.15)*(.45+.75*gl)+vec3(.95,.90,.84)*exp(-max(e,0.)/.34)*(.28+.8*gl);lo=mix(sp,lo,th);}lo=tm(lo);vec4 k=bank(d);lo=mix(lo,k.rgb,k.a);}
 sky=mood.x>.001?mix(lo,space(g),mood.x):lo;}
if(b>0.||q<0.){C=vec4(dith(sky),1.);return;}
float t=c/(-b+sqrt(q));vec3 p=eye+d*t;vec2 x=p.xz;float r2=dot(x,x)/(R*R);vec3 n=vec3(p.x,p.y+R,p.z)/R;x*=1.+min(r2,.2)/6.;vec2 dx=dFdx(x),dy=dFdy(x);float fp=length(dx)+length(dy);
/* 顏色：島附近的海 → 東亞 → 整顆地球 */
vec2 u=(x-WB.xy)/WB.zw,e=min(u,1.-u);float in1=r2<.02?smoothstep(.0,.15,min(e.x,e.y)):0.;vec3 col=vec3(0.);if(in1>0.)col=textureGrad(wide,u,dx/WB.zw,dy/WB.zw).rgb;
vec4 ll=vec4(0.);if(in1<1.||mood.x>.001){ll=globe(n,d);vec2 uv=vec2(ll.x/360.+.5,.5-ll.y/180.),w=vec2((ll.x-87.968)/66.026,(44.995-ll.y)/43.97),we=min(w,1.-w),gx=dFdx(uv),gy=dFdy(uv);if(abs(gx.x)>.5)gx.x-=sign(gx.x);if(abs(gy.x)>.5)gy.x-=sign(gy.x);
 float k=smoothstep(0.,.12,min(we.x,we.y));vec3 f=vec3(0.);if(k<1.)f=textureGrad(base,uv,gx,gy).rgb;if(k>0.)f=mix(f,textureGrad(asia,w,gx*vec2(5.4524,4.0937),gy*vec2(5.4524,4.0937)).rgb,k);col=mix(f,col,in1*(1.-mood.x));}
float wet=smoothstep(.002,.022,col.b-col.g*.86),gl=max(0.,dot(n,sun));vec3 o;
if(mood.x<.999){vec3 w=mix(vec3(.0052,.0265,.0440),col*vec3(.50,.72,.80),smoothstep(.15,3.,eye.y)*.75+.25);w=mix(col,w,wet);
 float k1=1.-smoothstep(.01,.10,fp),k2=1.-smoothstep(.0012,.012,fp),k3=1.-smoothstep(.0002,.002,fp);vec2 s=vec2(0.);if(k1>0.)s+=(texture(wave,x*.21+vec2(T*.0012,-T*.0008)).rg-.5)*k1*.5;if(k2>0.)s+=(texture(wave,x.yx*1.7+vec2(-T*.0062,T*.0047)).rg-.5)*.8*k2;if(k3>0.)s+=(texture(wave,x*9.1+vec2(T*.019,T*.012)).rg-.5)*.9*k3;
 vec3 N=normalize(vec3(-s.x*.34,1.,-s.y*.34)),h=normalize(sun-d);float cs=max(dot(N,-d),0.),fr=.02+.98*pow(1.-cs,5.);fr=min(fr,.46);vec3 rd=reflect(d,N);rd.y=abs(rd.y)+.10;float far=smoothstep(1.5,26.,t);float sp=pow(max(0.,dot(N,h)),mix(320.,46.,far))*mix(2.2,.62,far);
 o=mix(w*3.1*(.35+.65*sun.y),day(normalize(rd))*.82,fr*wet)+vec3(1.,.86,.66)*sp*wet*.85;
 if(mood.y>.01&&mood.x<.99){vec2 cu=(x-sun.xz/sun.y*.12)/vec2(104.,78.)+vec2(.52,.56);vec2 ce=min(cu,1.-cu);float sh=textureLod(near,cu,2.).r;o*=1.-.45*smoothstep(.10,.6,sh)*mood.y*smoothstep(0.,.20,min(ce.x,ce.y));}
 if(t<24.)o*=mix(1.,shade(p.xz,0.),mood.z);
 o=air(o,d,eye.y,0.,t);o=tm(o);vec4 k=bank(d);o=mix(o,k.rgb,k.a);}
if(mood.x>.001){ /* 太空：和首頁的地球同一套光和雲 */
 float f=clamp(dot(n,-d),0.,1.),dy_=smoothstep(-.26,.66,dot(n,gsun));vec3 a=pow(col,vec3(.4545)),s=a*(.65+.52*dy_)+vec3(.006,.017,.033);float wa=smoothstep(0.,.055,a.b-a.g),sp=max(dot(n,normalize(gsun-d)),0.);s+=vec3(.69,.88,1.)*wa*(.092*pow(sp,22.)+.13*pow(sp,132.));
 vec2 cu=vec2(ll.x/360.+.5+.402+T*.0004,.5+ll.y/180.-.030);vec2 cx=dFdx(cu),cy=dFdy(cu);if(abs(cx.x)>.5)cx.x-=sign(cx.x);if(abs(cy.x)>.5)cy.x-=sign(cy.x);cu.y=1.-cu.y;vec2 nz=(texture(near,vec2(ll.x,ll.y)/vec2(31.,26.)).rr-.35)*.006;float ca=textureGrad(cloud,cu+nz,cx,cy).r,le=textureGrad(cloud,cu+vec2(-.0032,-.004)+nz,cx*2.5,cy*2.5).r,ve=textureLod(cloud,cu+vec2(.31,.07),3.6).r;
 vec2 tw=(ll.xy-vec2(121.,23.7))/vec2(5.2,5.6);float fe=smoothstep(0.,.22,f)*(1.-.86*(1.-smoothstep(.06,1.,dot(tw,tw))));float gr=(1.-mood.x)*1.15,co=smoothstep(.11+gr,1.+gr*.25,ca*.83+ve*.28+(texture(near,vec2(ll.x,ll.y)/vec2(23.,19.)+.3).r-.3)*.42-.07),cl=(co+(1.-co)*.17*ve*mood.x)*.84*fe,li=clamp(1.-(le-ca)*.61,.57,1.12)*(.49+.51*dy_)*.95;
 s*=1.-smoothstep(.2,.87,le)*.22*fe;s=mood.x<.999?mix(o,s,mood.x):s;s=mix(s,mix(vec3(.45,.58,.73),vec3(.95,.98,1.),min(1.,li)),cl);float fa=1.-f;s=mix(s,vec3(.69,.846,.984),fa*fa*.63*(.4+.6*dy_)*mood.x);s=mix(s,vec3(.72,.902,1.),pow(fa,12.)*(.27+.62*dy_)*mood.x);o=s+vec3(.36,.45,.52)*pow(fa,32.)*dy_*mood.x;}
if(q<fq)o=mix(sky,o,clamp(q/fq,0.,1.));C=vec4(dith(o),1.);}`;
/* 山：格子立起來；山谷那一塊細很多。遠近不同用不同粗細，換的時候奇數的點慢慢滑到偶數的點上，不會跳一下 */
const TILE_V = HEAD + `
layout(location=0) in vec3 a;layout(location=1) in vec4 o;uniform float kind;uniform vec3 cell;uniform sampler2D vb,vh,lb,lh;out vec2 g;out vec4 w;
void main(){g=o.xy+(a.xy-fract(a.xy*cell.z*.5)*2./cell.z*o.z)*cell.xy;vec2 x;float y;if(kind<.5){x=vale(g);y=un(vb,vh,g);vec2 e=min(g,1.-g);float k=smoothstep(0.,.03,min(e.x,e.y));if(k<1.)y=mix(un(lb,lh,(x-LB.xy)/LB.zw),y,k);}else{x=LB.xy+g*LB.zw;y=un(lb,lh,g);}
float q=y-a.z*cell.x*(kind<.5?.25:1.6);if(kind<.5){vec2 e=min(g,1.-g);float k=min(e.x,e.y);q=k<.001?y-.012:q;q-=.004*(1.-smoothstep(0.,.02,k));}w=vec4(x.x,q-dot(x,x)/(2.*R),x.y,y);gl_Position=VP*vec4(w.xyz,1.);}`;
const TILE_F = HEAD + DECK + COL + `
in vec2 g;in vec4 w;out vec4 C;uniform float kind,fade;uniform sampler2D map,crown,wave,land,valley;
/* 山谷以外的山：借山谷那張細圖的山稜紋理（光的方向一樣），近看才不會糊；兩份錯開半格互相蓋住接縫 */
float ridge(vec2 q,vec2 s,vec2 gx,vec2 gy){vec2 a=vec2(-1.62,.30)+fract(q)*s,j=vec2(${AX}/sqrt(1.+a.x*a.x),${AY}/sqrt(1.21+a.y*a.y)),u=unvale(a);const vec3 K=vec3(.3,.6,.1);return dot(textureGrad(valley,u,gx*j,gy*j).rgb,K)/(dot(textureLod(valley,u,4.6).rgb,K)+.003);}
void main(){vec4 t=texture(map,g);if(kind>.5){vec2 q=unvale(w.xz),e=min(q,1.-q);if(min(e.x,e.y)>.03)discard;}float a=smoothstep(.06,.34,t.a);if(a<.02)discard;vec3 d=w.xyz-eye;float z=length(d);d/=z;vec3 c=t.rgb;if(kind<.5&&z>3.)c=mix(c,texture(land,(w.xz-LB.xy)/LB.zw).rgb,smoothstep(3.,7.5,z));c*=1.3;vec3 N0=cross(dFdy(w.xyz),dFdx(w.xyz));float nl=length(N0);N0=nl>0.?N0/nl:vec3(0.,1.,0.);vec3 tw=N0*N0;tw*=tw;tw/=max(tw.x+tw.y+tw.z,1e-4);
vec2 P=w.xz*1e4;float lum=dot(c,vec3(.3,.6,.1)),on=smoothstep(.82,.97,t.a),tree=smoothstep(.02,.22,(c.g-c.r)/(c.g+.004))*smoothstep(-.06,.14,(c.g-c.b)/(c.g+.004))*(1.-smoothstep(.10,.24,lum))*on;vec2 gx=dFdx(w.xz),gy=dFdy(w.xz);
if(kind>.5&&z<11.&&tree>.02){const vec2 s=vec2(1.32,1.22);vec2 q=w.xz/s,e=abs(fract(q)-.5);float m=smoothstep(.20,.46,max(e.x,e.y)),r=m<.01?ridge(q,s,gx,gy):m>.99?ridge(q+.5,s,gx,gy):mix(ridge(q,s,gx,gy),ridge(q+.5,s,gx,gy),m);c*=mix(1.,clamp(r,.3,1.8),tree*.9*(1.-smoothstep(6.,11.,z)));}
/* 靠近的時候補上一棵一棵的樹、河床的石頭和水紋 */
if(z<9.){float yh=w.w*1e4,n=(texture(crown,P/1536.).r*tw.y+texture(crown,vec2(P.y,yh)/1536.).r*tw.x+texture(crown,vec2(P.x,yh)/1536.+.37).r*tw.z)*3.2;n*=.74+.52*texture(wave,P/1370.).b;c*=mix(1.,n,tree*.84*(1.-smoothstep(4.,9.,z)));float s=texture(wave,P/210.).b*.6+texture(wave,P.yx/67.).b*.4;float gr=(1.-tree)*on;c*=mix(1.,.66+.68*s,gr*(1.-smoothstep(1.5,6.,z)));c=mix(c,vec3(dot(c,vec3(.35,.5,.15)))*vec3(.95,1.,1.07),gr*.78*(1.-smoothstep(.03,.16,lum)));
 float wa=(1.-on)*step(.3,t.a);if(wa>.01){vec2 r=(texture(wave,P/260.+vec2(T*.010,-T*.014)).rg-.5)+(texture(wave,P.yx/97.+vec2(-T*.02,T*.017)).rg-.5)*.7;vec3 N=normalize(vec3(-r.x*.20,1.,-r.y*.20));float f=.02+.98*pow(1.-max(dot(N,-d),0.),5.);vec3 rd=reflect(d,N);rd.y=abs(rd.y)+.05;c=mix(c,day(normalize(rd))*(.30+2.2*min(lum,.25)),min(f,.6)*wa);vec2 D=normalize(vec2(-.72,-.70));float al=dot(P,D),ac=dot(P,vec2(D.y,-D.x));float gl=texture(wave,vec2(al/900.-T*.045,ac/300.)).r*texture(wave,vec2(al/410.-T*.09,ac/170.+.4)).g;c+=vec3(.42,.52,.56)*smoothstep(.30,.50,gl)*wa*smoothstep(.02,.10,lum)*.55;}}
if(mood.y>.01){vec2 cu=(w.xz-sun.xz/sun.y*.12)/vec2(104.,78.)+vec2(.52,.56);c*=1.-.5*smoothstep(.10,.6,textureLod(near,cu,1.).r)*mood.y;c*=1.+.35*mood.y;}
c*=mix(1.,shade(w.xz,w.w),mood.z);
C=vec4(dith(tm(air(c,d,eye.y,w.w,z))),a*fade);}`;
/* 太空看到的雲：一張薄薄的弧面 */
const AIR_V = HEAD + `
layout(location=0) in vec2 a;out vec2 x;out vec3 w;void main(){x=vec2(-1.,11.)+a*vec2(52.,39.);w=vec3(x.x,.35-dot(x,x)/(2.*R),x.y);gl_Position=VP*vec4(w,1.);}`;
const AIR_F = HEAD + COL + `
in vec2 x;in vec3 w;out vec4 C;uniform sampler2D near,crown;
void main(){vec3 d=w-eye;float t=length(d);d/=t;vec2 u=x/vec2(104.,78.)+vec2(.52,.56);float k=texture(near,u).r,l=textureLod(near,u+normalize(sun.xz)*.0035,1.).r;vec2 e=min(u,1.-u);float ed=smoothstep(0.,.20,min(e.x,e.y));vec2 i=(x-vec2(-.9,11.2))/vec2(9.,19.);float over=1.-.72*(1.-smoothstep(.35,1.,dot(i,i)));vec2 j=x-vec2(12.6,23.5);j=vec2(dot(j,vec2(.695,-.719))/8.6,dot(j,vec2(-.719,-.695))/6.2);over*=smoothstep(.55,1.25,dot(j,j));   // 開場標題後面那塊海留空，字才乾淨

/* 還不夠遠的時候補上一團一團的雲頂，不然放大會糊 */
float D=1.-smoothstep(18.,52.,t),v=mix(1.,texture(crown,x/13.,.9).r*1.9+texture(crown,x.yx/29.+.3,.6).r*1.3,D);float gr=1.-mood.y,a=smoothstep(.05+.05*D+gr*.62,.62-.16*D+gr*.58,k*(.35+.65*v))*ed*over*smoothstep(0.,.12,mood.y);if(a<.004)discard;vec3 c=mix(vec3(.24,.34,.48),vec3(1.20,1.09,.97),clamp(.26+(k-l)*2.7+k*.60,0.,1.));c*=mix(vec3(1.),mix(vec3(.50,.58,.70),vec3(1.02),clamp(v*.72,0.,1.)),D*.9);C=vec4(tm(air(c,d,eye.y,.35,t)),a*.94);}`;

/* 一朵一朵的積雲：每一朵都用光線追蹤從 5 個俯角拍過，鏡頭升高就換下一個角度；兩張疊在同一個框裡，邊緣對得上，看不出換圖 */
const KN = FLOCK.box.length, FLOCK_V = HEAD + DECK + `
layout(location=0) in vec2 a;layout(location=1) in vec4 o;layout(location=2) in float up;uniform vec4 Q[${KN * 10}];uniform vec2 mid[${KN}];out vec4 g,f;flat out vec2 k;
void main(){int i=int(o.w);float n=fract(o.w),z=0.,v=1.-smoothstep(7.,8.6,length(o.xy));gl_Position=vec4(2.,2.,2.,1.);if(v<.01)return;v*=smoothstep(n*.86,n*.86+.12,cover(o.xy)*mood.z);
vec3 c=vec3(o.x,mid[i].x+up+mid[i].y*o.z-dot(o.xy,o.xy)/(2.*R),o.y),d=c-eye;z=length(d);d/=z;v*=smoothstep(.20,.62,z);if(v<.01)return;
float e=degrees(asin(clamp(-d.y,-1.,1.))),p=clamp(e<21.?(e-8.)/13.:e<35.?1.+(e-21.)/14.:e<50.?2.+(e-35.)/15.:3.+(e-50.)/16.,0.,4.);int j=int(min(p,3.)),q=(i*5+j)*2;float t=smoothstep(.15,.85,p-float(j));
vec4 b=mix(Q[q],Q[q+2],t)*o.z;vec3 r=normalize(vec3(-d.z,0.,d.x)),u=cross(r,d),w=c+r*mix(b.x,b.z,a.x)+u*mix(b.y,b.w,a.y);vec2 h=vec2(a.x,1.-a.y);g=vec4(Q[q+1].xy+h*Q[q+1].zw,Q[q+3].xy+h*Q[q+3].zw);k=vec2(t,v);f=vec4(d,z);
gl_Position=VP*vec4(w,1.);vec4 m=VP*vec4(w-d*min((b.z-b.x)*.45,z*.5),1.);gl_Position.z=m.z/m.w*gl_Position.w;}`;
const FLOCK_F = HEAD + COL + `
in vec4 g,f;flat in vec2 k;out vec4 C;uniform sampler2D flock;
void main(){vec4 A=texture(flock,g.xy),B=texture(flock,g.zw);float a=mix(A.a,B.a,k.x);if(a*k.y<.006)discard;vec3 c=mix(A.rgb*A.a,B.rgb*B.a,k.x)/max(a,1e-3);C=vec4(dith(tm(air(c*1.5,f.xyz,eye.y,.18,f.w))),a*k.y);}`;

const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
const nap = ms => new Promise(r => setTimeout(r, ms)), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = v => { const l = Math.hypot(...v); return v.map(a => a / l); };

export async function land(gl, { phone, dir, step = () => { } }) {
  const ext = gl.getExtension("EXT_texture_filter_anisotropic"), par = gl.getExtension("KHR_parallel_shader_compile"), P = {};
  const begin = (name, vs, fs) => { const p = gl.createProgram(), L = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([k, s]) => { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); return o; }); gl.linkProgram(p); P[name] = { p, L, u: {} }; };
  begin("sea", QUAD, SEA); begin("tile", TILE_V, TILE_F); begin("air", AIR_V, AIR_F); begin("flock", FLOCK_V, FLOCK_F);
  const fog = mist(gl, fs => { begin("mist", QUAD, fs); return P.mist; }, (q, o) => set(q, o));
  const UNIT = { vale: 0, valley: 0, land: 1, vb: 2, vh: 3, lb: 4, lh: 5, wide: 6, base: 7, asia: 8, cloud: 9, wave: 10, near: 11, crown: 12, flock: 13, fs: 14, far: 15 };
  const ready = async q => { if (par) while (!gl.isContextLost() && !gl.getProgramParameter(q.p, par.COMPLETION_STATUS_KHR)) await nap(8); if (!gl.getProgramParameter(q.p, gl.LINK_STATUS)) throw Error(q.L.map(o => gl.getShaderInfoLog(o)).join("") + gl.getProgramInfoLog(q.p)); gl.useProgram(q.p); for (let i = 0, n = gl.getProgramParameter(q.p, gl.ACTIVE_UNIFORMS); i < n; i++) { const k = gl.getActiveUniform(q.p, i).name; q.u[k] = gl.getUniformLocation(q.p, k); if (k in UNIT) gl.uniform1i(q.u[k], UNIT[k]); } };
  const get = async f => { const r = await (window.__EARLY__?.[new URL(f, location.href).href] || fetch(f)), q = r?.ok ? r : await fetch(f); if (!q.ok) throw Error(q.status + " " + f); return q; };
  const tex = (unit, im, { rep = 0, mip = true, fmt = "SRGB8_ALPHA8", an = 1, raw = null, lod = 0 } = {}) => {
    const t = gl.createTexture(), T = gl.TEXTURE_2D; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(T, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texStorage2D(T, mip ? Math.floor(Math.log2(Math.max(im.width, im.height))) + 1 : 1, gl[fmt], im.width, im.height);
    raw ? gl.texSubImage2D(T, 0, 0, 0, im.width, im.height, gl.RED, gl.FLOAT, raw) : gl.texSubImage2D(T, 0, 0, 0, fmt === "R8" ? gl.RED : gl.RGBA, gl.UNSIGNED_BYTE, im);
    gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(T, gl.TEXTURE_WRAP_S, rep === 4 ? gl.MIRRORED_REPEAT : rep ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(T, gl.TEXTURE_WRAP_T, rep === 2 ? gl.REPEAT : rep > 2 ? gl.MIRRORED_REPEAT : gl.CLAMP_TO_EDGE);
    if (mip) gl.generateMipmap(T); if (lod) gl.texParameteri(T, gl.TEXTURE_MAX_LOD, lod); if (ext && an > 1) gl.texParameterf(T, ext.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(phone ? 4 : an, gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT))); im.close?.(); return t;
  };
  const m = phone ? "-m" : "", L = { vale: [dir + "land/vale" + m + ".webp" + V, { an: 8 }], land: [dir + "land/land" + m + ".webp" + V, { an: 4 }], vh: [dir + "land/vale-h.webp" + V, { fmt: "R8", mip: false }], lh: [dir + "land/land-h.webp" + V, { fmt: "R8", mip: false }], wide: [dir + "land/sea.webp" + V, {}], crown: [dir + "land/crown.webp" + V, { fmt: "R8", rep: 2, an: 8 }], wave: [dir + "land/wave.webp" + V, { fmt: "RGBA8", rep: 2, an: 4 }], far: [dir + "land/far" + m + ".webp" + V, { mip: false, rep: 0 }], flock: [dir + "land/flock" + m + ".webp" + V, { an: 2, lod: 4 }], fs: [dir + "land/flock-s.webp" + V, { fmt: "R8", rep: 2, mip: false }], near: [dir + "land/cloud.webp" + V, { fmt: "R8", rep: 4, an: 4 }], base: ["index3/earth-base-1792.webp", { rep: 1, an: 2 }], asia: ["index3/earth-asia-1536.webp", { an: 2 }], cloud: ["versions/rise-smooth-20261215/images/world/clouds-2k.jpg", { fmt: "R8", rep: 3, an: 2 }] }; let got = 0;
  const B = { vb: ["vale-b.bin", 144, 160], lb: ["land-b.bin", 122, 227] }, all = Object.keys(L).length + Object.keys(B).length, hm = {};
  await Promise.all([...Object.entries(L).map(async ([k, [f, o]]) => { const im = await createImageBitmap(await (await get(f)).blob(), { premultiplyAlpha: "none", colorSpaceConversion: "none" }); await nap(0); tex(UNIT[k], im, o); step(++got / all); }),
    ...Object.entries(B).map(async ([k, [f, w, h]]) => { const a = new Uint16Array(await (await get(dir + "land/" + f + V)).arrayBuffer()), q = new Float32Array(w * h); for (let i = 0; i < q.length; i++) q[i] = a[i] / 12 - 50; hm[k] = q; tex(UNIT[k], { width: w, height: h }, { fmt: "R16F", mip: false, raw: q }); step(++got / all); }), ...Object.values(P).map(ready)]);

  gl.useProgram(P.mist.p); gl.uniform1i(P.mist.u.cloud, UNIT.near);
  gl.useProgram(P.flock.p); gl.uniform4fv(P.flock.u["Q[0]"], new Float32Array(FLOCK.box.flatMap((b, i) => b.flatMap((r, q) => [...r, ...(phone ? FLOCK.uvm : FLOCK.uv)[i][q]])))); gl.uniform2fv(P.flock.u["mid[0]"], new Float32Array(FLOCK.mid.flat()));

  /* 一塊一塊的地：看得到的才畫，近的細、遠的粗；四邊往下垂一點，粗細交界不會有縫 */
  const mesh = n => { const v = [], ix = [], at = (i, j) => j * (n + 1) + i; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) v.push(i / n, j / n, 0); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = at(i, j), b = a + 1, c = at(i, j + 1), d = c + 1; ix.push(a, c, d, a, d, b); }
    const edge = L => { const s = v.length / 3; for (const [i, j] of L) v.push(i / n, j / n, 1); L.forEach(([i, j], q) => { if (q) { const [pi, pj] = L[q - 1]; ix.push(at(pi, pj), s + q - 1, at(i, j), at(i, j), s + q - 1, s + q); } }); }, run = [...Array(n + 1).keys()]; edge(run.map(i => [i, 0])); edge(run.map(i => [i, n])); edge(run.map(i => [0, i])); edge(run.map(i => [n, i]));
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); const ins = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ins); gl.bufferData(gl.ARRAY_BUFFER, 512 * 16, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(1, 1);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW); gl.bindVertexArray(null); return { vao, ins, n: ix.length, q: n, list: new Float32Array(512 * 4), c: 0 }; };
  const LOD = [64, 32, 16, 8].map(mesh), tiles = [[], []], CELL = [[1 / 18, 1 / 20], [1 / 12, 1 / 22]], seen = [], fx = u => Math.sinh((u - BX) / AX), fz = v => -1.1 * Math.sinh((1 - v - BY) / AY);
  const put = (k, u, v, du, dv, x0, x1, z0, z1) => { const X = (x0 + x1) / 2, Z = (z0 + z1) / 2; tiles[k].push({ u, v, X, Z, Y: .12 - (X * X + Z * Z) / (2 * R0), s: Math.max(x1 - x0, z1 - z0), r: Math.hypot(x1 - x0, z1 - z0) / 2 + .16 }); };
  for (let j = 0; j < 20; j++) for (let i = 0; i < 18; i++) put(0, i / 18, j / 20, 1 / 18, 1 / 20, fx(i / 18), fx((i + 1) / 18), fz(j / 20), fz((j + 1) / 20));
  const VX = [fx(0), fx(1), fz(0), fz(1)]; for (let j = 0; j < 22; j++) for (let i = 0; i < 12; i++) { const x0 = LB[0] + i / 12 * LB[2], x1 = x0 + LB[2] / 12, z0 = LB[1] + j / 22 * LB[3], z1 = z0 + LB[3] / 22; if (x0 > VX[0] && x1 < VX[1] && z0 > VX[2] && z1 < VX[3]) continue; put(1, i / 12, j / 22, 1 / 12, 1 / 22, x0, x1, z0, z1); }
  const empty = gl.createVertexArray(), disc = (() => { const n = 48, v = [], ix = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) v.push(i / n * 2 - 1, j / n * 2 - 1); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; ix.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); } const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW); gl.bindVertexArray(null); return { vao, n: ix.length }; })();
  /* 積雲排好位置：鏡頭這一段幾乎都朝同一個方向，從遠到近排一次就好，之後不用再排 */
  /* 雲底跟著山高走：附近最高的山頭再往上一點，雲才不會被山切到 */
  const peak = (x, z, r) => { let t = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const u = Math.round((x + i * r / 2 - LB[0]) / LB[2] * 122 - .5), v = Math.round((z + j * r / 2 - LB[1]) / LB[3] * 227 - .5); if (u >= 0 && v >= 0 && u < 122 && v < 227) t = Math.max(t, hm.lb[v * 122 + u]); } return t * 1e-4; };
  const herd = (() => { const P2 = 2.56, L = FLOCK.list, o = []; let q = 9; const rnd = () => { q = q + 0x6D2B79F5 | 0; let t = Math.imul(q ^ q >>> 15, 1 | q); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    for (let j = -4; j < 4; j++) for (let i = -4; i < 4; i++) for (let n = 0; n < L.length; n += 4) { const x = i * P2 + L[n], z = j * P2 + L[n + 1], a = rnd(), b = rnd(); if (Math.hypot(x, z) < 8.6) { const k = L[n + 2] * (.92 + .16 * a); o.push([x, z, k, L[n + 3] + b * .99, Math.max(0, peak(x, z, .24 * k) - .035)]); } }
    const ya = -28 * Math.PI / 180, kx = Math.sin(ya), kz = -Math.cos(ya); o.sort((a, b) => b[0] * kx + b[1] * kz - a[0] * kx - a[1] * kz);
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(o.flat()), gl.STATIC_DRAW); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 20, 0); gl.vertexAttribDivisor(1, 1); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 20, 16); gl.vertexAttribDivisor(2, 1); gl.bindVertexArray(null); return { vao, n: o.length }; })();
  let w = 1, h = 1; const st = { tris: 0, tiles: 0 };
  const set = (q, o) => { for (const k in o) { const l = q.u[k]; if (!l) continue; const v = o[k]; typeof v === "number" ? gl.uniform1f(l, v) : v.length === 16 ? gl.uniformMatrix4fv(l, false, v) : v.length === 9 ? gl.uniformMatrix3fv(l, false, v) : gl[`uniform${v.length}fv`](l, v); } };
  return {
    st, SUN, size(a, b) { w = a; h = b; },
    /* c ＝ {at:[x,y,z] 看哪裡（y ＝ 離那裡的地面多高）, far 多遠, yaw 朝哪（0 ＝ 北、90 ＝ 東）, pitch 往下幾度, fov 上下幾度, off:[往右, 往上] 主角偏離正中央多少, mood:[太空的樣子, 太空的雲, 雲海, 空氣]} */
    view(c) {
      const k = Math.PI / 180, ya = c.yaw * k, pi = c.pitch * k, cp = Math.cos(pi), f = [Math.sin(ya) * cp, -Math.sin(pi), -Math.cos(ya) * cp], r = [Math.cos(ya), 0, Math.sin(ya)], up = [Math.sin(ya) * Math.sin(pi), cp, -Math.cos(ya) * Math.sin(pi)], at = c.at;
      const eye = [at[0] - f[0] * c.far, at[1] - (at[0] * at[0] + at[2] * at[2]) / (2 * R0) - f[1] * c.far, at[2] - f[2] * c.far], ty = Math.tan(c.fov * k / 2), tx = ty * w / h, ox = -(c.off?.[0] || 0) * 2, oy = -(c.off?.[1] || 0) * 2;
      const nr = Math.max(.02, Math.min(4, eye[1] * .08)), fr = Math.max(60, eye[1] * 12), pr = new Float32Array([1 / tx, 0, 0, 0, 0, 1 / ty, 0, 0, ox, oy, -(fr + nr) / (fr - nr), -1, 0, 0, -2 * fr * nr / (fr - nr), 0]);
      const vw = new Float32Array([r[0], up[0], -f[0], 0, r[1], up[1], -f[1], 0, r[2], up[2], -f[2], 0, -dot(r, eye), -dot(up, eye), dot(f, eye), 1]);
      /* 地球在畫面上的圓：中心、半徑（高 ＝ 1） */
      const q = [-eye[0], -R0 - eye[1], -eye[2]], dz = dot(q, f), D = Math.hypot(...q), ball = dz > R0 ? [.5 + dot(q, r) / dz / tx * .5 - ox * .5, .5 + dot(q, up) / dz / ty * .5 - oy * .5, Math.tan(Math.asin(R0 / D)) / ty * .5, 1] : [.5, -9, 1, 0];
      return { f, r, up, eye, ty, tx, ox, oy, VP: mul(pr, vw), ball };
    },
    draw(c, T, to = null) {
      const { f, r, up, eye, ty, tx, ox, oy, VP, ball } = this.view(c), g = unit([0, 1, 2].map(i => -r[i] * .55 + up[i] * .62 - f[i] * .56)), hi = c.mood[0], all = { VP, eye, sun: SUN, gsun: g, T, mood: c.mood };
      gl.bindFramebuffer(gl.FRAMEBUFFER, to); gl.viewport(0, 0, w, h); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
      /* 1 天空、海、地球 */
      gl.useProgram(P.sea.p); gl.bindVertexArray(empty); set(P.sea, { ...all, cam: new Float32Array([...r, ...up, -f[0], -f[1], -f[2]]), lens: [tx, ty, ox * tx, oy * ty], ball, S: [w, h] }); gl.drawArrays(gl.TRIANGLES, 0, 3); st.tris = st.tiles = 0;
      gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      /* 2 山 */
      if (hi < .999) { gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.useProgram(P.tile.p); const pxs = h / (2 * ty), lim = phone ? [760, 370, 180] : [560, 270, 130];
        for (const kind of [0, 1]) { for (const l of LOD) l.c = 0; seen.length = 0;
          for (const t of tiles[kind]) { const x = t.X - eye[0], y = t.Y - eye[1], z = t.Z - eye[2], dz = x * f[0] + y * f[1] + z * f[2]; if (dz < -t.r) continue; const q = Math.max(dz, .001), sx = (x * r[0] + z * r[2]) / tx - ox * q, sy = (x * up[0] + y * up[1] + z * up[2]) / ty - oy * q; if (Math.abs(sx) > q + t.r / tx * 1.45 || Math.abs(sy) > q + t.r / ty * 1.45) continue;
            t.d = Math.hypot(x, y, z); seen.push(t); }
          seen.sort((a, b) => a.d - b.d); for (const t of seen) { const e = t.s * pxs / Math.max(.05, t.d - t.r), i = e > lim[0] ? 0 : e > lim[1] ? 1 : e > lim[2] ? 2 : 3, l = LOD[i], j = l.c++ * 4; l.list[j] = t.u; l.list[j + 1] = t.v; l.list[j + 2] = i < 3 ? Math.max(0, Math.min(1, 1 - (e / lim[i] - 1) / .6)) : 0; st.tiles++; }
          set(P.tile, { ...all, kind, fade: 1 - hi }); gl.uniform1i(P.tile.u.map, kind ? UNIT.land : UNIT.vale);
          for (const l of LOD) if (l.c) { gl.uniform3f(P.tile.u.cell, ...CELL[kind], l.q); gl.bindVertexArray(l.vao); gl.bindBuffer(gl.ARRAY_BUFFER, l.ins); gl.bufferSubData(gl.ARRAY_BUFFER, 0, l.list, 0, l.c * 4); gl.drawElementsInstanced(gl.TRIANGLES, l.n, gl.UNSIGNED_SHORT, 0, l.c); st.tris += l.n / 3 * l.c; } } gl.disable(gl.DEPTH_TEST); }
      /* 3 積雲 */
      if (c.mood[2] > .01) { gl.enable(gl.DEPTH_TEST); gl.depthMask(false); gl.useProgram(P.flock.p); set(P.flock, all); gl.bindVertexArray(herd.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, herd.n); gl.disable(gl.DEPTH_TEST); gl.depthMask(true); }
      /* 4 太空看到的雲 */
      if (c.mood[1] > .01) { gl.useProgram(P.air.p); gl.bindVertexArray(disc.vao); set(P.air, all); gl.drawElements(gl.TRIANGLES, disc.n, gl.UNSIGNED_SHORT, 0); }
      if (c.mist) fog.draw([w, h], c.mist, empty);
      gl.bindVertexArray(null); gl.disable(gl.BLEND);
    }
  };
}
