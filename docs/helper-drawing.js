/* HOW THE HELPER IS DRAWN. Every scene is a function of time that returns one picture.
   Same drawing code as the mood board "The helper in the cube", so the cube shows the same character. */

let CAP=null,POSE=null,BODY_COLOUR='#3A49EC';/* the cube swaps the three strong colours itself, so the pictures are drawn once, in its own colours */const $=i=>document.getElementById(i), {sin,cos,PI,abs,max,min,floor,round,hypot,exp}=Math;
const BASE={rasp:'#EE2A6B',blue:'#2E3BD9',lime:'#D4EE68',navy:'#141A5B',paper:'#F4F5FE'};
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x), lerp=(a,b,k)=>a+(b-a)*k, sg=(t,a,b)=>ease((t-a)/(b-a)), win=(t,a,b,f=.35)=>sg(t,a,a+f)*(1-sg(t,b-f,b));
const lp=(A,B,k)=>A.map((p,i)=>[lerp(p[0],B[i][0],k),lerp(p[1],B[i][1],k)]);
const f=v=>(+v).toFixed(1), path=p=>'M'+p.map(q=>f(q[0])+','+f(q[1])).join(' L');
/* grain tile and hand-wobbled body outline, made once */
const gc=document.createElement('canvas');gc.width=gc.height=128;const gx=gc.getContext('2d');let sd=7;const rnd=()=>(sd=sd*16807%2147483647)/2147483647;
gx.fillStyle='#fff';for(let i=0;i<2600;i++){gx.globalAlpha=.25+rnd()*.6;gx.fillRect(rnd()*128,rnd()*128,1.3,1.3)}
$('defs').innerHTML=`<pattern id="gr" width="128" height="128" patternUnits="userSpaceOnUse"><image href="${gc.toDataURL()}" width="128" height="128"/></pattern>
<radialGradient id="toy" cx=".36" cy=".3" r=".85"><stop offset="0" stop-color="#8F9BFF"/><stop offset=".38" stop-color="#3B49EA"/><stop offset="1" stop-color="#1B2399"/></radialGradient>
<linearGradient id="lamp" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#F3FF9C" stop-opacity=".75"/><stop offset="1" stop-color="#F3FF9C" stop-opacity="0"/></linearGradient>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF8FB1"/><stop offset="1" stop-color="#FFE3A8"/></linearGradient>
<linearGradient id="desk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFD0B8"/><stop offset="1" stop-color="#FFB899"/></linearGradient>`;
const D0='M0,-372 C60,-372 150,-190 150,-150 C150,-112 90,-104 0,-104 C-90,-104 -150,-112 -150,-150 C-150,-190 -60,-372 0,-372 Z';
const pe=document.createElementNS('http://www.w3.org/2000/svg','path');pe.setAttribute('d',D0);
const N=90,LEN=pe.getTotalLength(),BODY=path([...Array(N)].map((_,i)=>{const q=pe.getPointAtLength(LEN*i/N);return[q.x+.9*sin(i*.7)+.7*sin(i*1.33+2),q.y+.9*cos(i*.56+1)+.6*sin(i*1.47)]}))+' Z';
/* fluid body: the outline is rebuilt every frame so the blob can breathe, bulge, squash and stretch */
const PTS=[...Array(N)].map((_,i)=>{const q=pe.getPointAtLength(LEN*i/N);return[q.x,q.y]});
const blobPts=(t,sway,squish,o={})=>PTS.map(([x,y],i)=>{const h=(-104-y)/268,a=Math.atan2(y+215,x),d=1+.04*sin(3*a+t*2.3)+.03*sin(2*a-t*1.6+1)+.015*sin(5*a+t*3.1);
 x*=d*(1+squish*(1-h)*.28);y=-215+(y+215)*d+squish*h*34;x+=sway*4*h*(1-h)+sway*.25*h;
 if(o.mus){const m=o.mus,hh=max(0,min(1,h));x=x*(1-.32*m*(1-hh)**2)+Math.sign(x)*m*78*sin(PI*hh)**1.3*min(1,hh/.3)}
 if(o.k){const dv=o.k+o.dev*(.55*sin(2*a+o.ph)+.4*sin(3*a-o.ph*.7+1));x*=dv;y=-215+(y+215)*dv}
 return[x+.9*sin(i*.7)+.7*sin(i*1.33+2),y+.9*cos(i*.56+1)+.6*sin(i*1.47)]});
const blob=(t,sway,squish,o)=>path(blobPts(t,sway,squish,o))+' Z';
/* arm poses from the original */
const A={restL:[[-118,-170],[-160,-150],[-190,-140],[-176,-70]],upL:[[-118,-170],[-170,-200],[-206,-220],[-190,-306]],watchL:[[-116,-172],[-170,-160],[-214,-150],[-322,-204]],
tapR:[[124,-140],[40,-112],[-90,-118],[-190,-262]],bellyL:[[-118,-170],[-96,-128],[-60,-120],[-10,-128]],sweepR:[[118,-170],[190,-150],[260,-130],[318,-110]],backL:[[-118,-170],[-170,-150],[-220,-150],[-262,-196]],
cheekL:[[-118,-170],[-178,-200],[-150,-168],[-84,-158]],waveR:[[118,-170],[180,-220],[236,-250],[262,-326]],outR:[[118,-170],[180,-170],[240,-176],[292,-190]]};
for(const k of['rest','up','cheek','out','back'])for(const[a,b]of[['L','R'],['R','L']])if(A[k+a]&&!A[k+b])A[k+b]=A[k+a].map(p=>[-p[0],p[1]]);
const reach=(d,x,y,b=26)=>{const s=[118*d,-170],dx=x-s[0],dy=y-s[1],l=hypot(dx,dy)||1,n=[-dy/l*b*d,dx/l*b*d];return[s,[s[0]+dx*.33+n[0],s[1]+dy*.33+n[1]],[s[0]+dx*.66+n[0],s[1]+dy*.66+n[1]],[x,y]]};
/* one pose, ported from the original helper drawing. P palette, wr wheel radius, over/under extra drawing in body units */
function bot(st){
 const P={...BASE,...st.P},ink=P.ink||P.navy,wc=P.wheel||P.rasp,s=st.s||1,g=st.g||0,rot=st.rot||0,lean=st.lean||0,sy=st.sy||1,wr=st.wr||32,up=wr-32,cy=-(wr+8);
 const L=st.L||A.restL,R=st.R||A.restR,look=st.look||[0,0],shut=st.shut||0,a=rot*PI/180,bx=-268*sin(a),by=-372+268*cos(a),gv=min(1,g),gy=40*g,gr=o=>P.flat?'':` opacity="${o}"`;
 const arm=p=>`<path d="${path(p)}" stroke="${P.paper}" stroke-width="34"/><path d="${path(p)}" stroke="${P.rasp}" stroke-width="24"/>`+(P.flat?'':`<path d="${path(p)}" stroke="url(#gr)" stroke-width="24" opacity=".28"/>`);
 const hand=(p,gl=0)=>`<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${f(21+15*gl)}" fill="${gl>.5?P.lime:P.rasp}" stroke="${P.paper}" stroke-width="5"/>`;
 let eyes='';
 if(gv>.05){const ry=22*gv*(1-shut);eyes=`<g transform="translate(0,${f((1-gv)*30)})" opacity="${gv.toFixed(2)}">`;
  for(const x of[-36,36])eyes+=shut<.95?`<ellipse cx="${x}" cy="-268" rx="19" ry="${f(max(ry,.1))}" fill="${P.paper}"/><circle cx="${f(x+look[0])}" cy="${f(-266+look[1])}" r="${f(10*gv*(1-shut))}" fill="${P.navy}"/>`:'';
  if(shut>.05)eyes+=`<path d="M-54,-266 q18,-16 36,0 M18,-266 q18,-16 36,0" stroke="${P.paper}" stroke-width="7" fill="none" stroke-linecap="round" opacity="${shut}"/>`;eyes+='</g>'}
 const brow=(x,u,tl=0)=>u==null?'':`<path d="M${x},${f(-302-u*.5+tl)} Q${x+25},${f(-316-u*1.2)} ${x+50},${f(-302-u*.5-tl)}" stroke="${ink}" stroke-width="11" fill="none" stroke-linecap="round"/>`;
 const my=-158+8*gv,mouth={smile:`<path d="M-24,${my} q24,16 48,-4"/>`,flat:`<path d="M-20,${my+6} h40"/>`,big:`<path d="M-28,${my-8} q28,34 56,0 Z" fill="${ink}"/>`,o:`<ellipse cx="0" cy="${my+4}" rx="11" ry="14" fill="${ink}"/>`}[st.mouth||'smile'];
 const aL=arm(L)+hand(L[3],st.gL),aR=arm(R)+hand(R[3],st.gR),an=st.ant||0;
 return `<g transform="translate(${f(st.x)},${f(st.y)}) scale(${s})">
<circle cy="${cy}" r="${wr}" fill="none" stroke="${wc}" stroke-width="16"/>${P.flat?'':`<circle cy="${cy}" r="${wr}" fill="none" stroke="url(#gr)" stroke-width="16" opacity=".3"/>`}
${wr>40?`<g transform="rotate(${f(st.spin||0)} 0 ${cy})" stroke="${wc}" stroke-width="5">${[0,45,90,135].map(d=>`<path d="M${-wr},${cy} H${wr}" transform="rotate(${d} 0 ${cy})"/>`).join('')}</g>`:''}
<circle cy="${cy-wr}" r="6" fill="${P.dot||P.paper}" transform="rotate(${f(st.spin||0)} 0 ${cy})"/>
<g transform="rotate(${f(lean)} 0 ${cy}) translate(0,${f((st.dy||0)-up)})">
<path d="M${f(bx)},${f(by-8+(st.drop||0))} L0,${-40+0}" stroke="${P.post||P.blue}" stroke-width="16"/><circle cy="-40" r="12" fill="${P.post||P.blue}"/>
<g transform="translate(0,${f(st.drop||0)}) rotate(${f(rot)} 0 -372) translate(0,-104) scale(1,${sy.toFixed(3)}) translate(0,104)" stroke-linecap="round" stroke-linejoin="round">${st.under||''}
<path d="M0,-368 v-34" stroke="${wc}" stroke-width="7"/><circle cy="-408" r="15" fill="${wc}"/>${an?`<circle cy="-408" r="${f(15+7*an)}" fill="${P.lime}" opacity="${an.toFixed(2)}"/>`:''}
<g fill="none">${st.frontL?'':aL}${st.frontR?'':aR}</g>
<path d="${st.B||BODY}" fill="${P.body||P.blue}" ${P.line?`stroke="${P.line}" stroke-width="7"`:''}/>${P.flat?'':`<path d="${st.B||BODY}" fill="url(#gr)" opacity=".34"/>`}${P.shine||''}${st.O||''}
${eyes}${brow(-62,st.bl,9*(st.worry||0))}${brow(12,st.br,-9*(st.worry||0))}
<g transform="translate(0,${f(gy)}) rotate(${f(st.gt||0)} 0 -230)"><circle cx="-42" cy="-230" r="33" fill="${P.navy}" stroke="${P.paper}" stroke-width="8"/><circle cx="42" cy="-230" r="33" fill="${P.navy}" stroke="${P.paper}" stroke-width="8"/><path d="M-10,-232 h20" stroke="${P.paper}" stroke-width="8"/><path d="M-56,-242 l16,22 M28,-242 l16,22" stroke="${P.glint||P.lime}" stroke-width="6"/></g>
<g stroke="${ink}" stroke-width="7" fill="none">${mouth}</g>${st.mid||''}<g fill="none">${st.frontL?aL:''}${st.frontR?aR:''}</g>${st.over||''}</g></g></g>`}
const spinOf=x=>x*180/(32*PI);

/* ---- the helper in the cube: black background, Irina's own movements on one wheel ---- */
const LINEC='#2FA89A';
const FLUID=!/rigid/.test(location.hash),WOB=1;const DUR=12,GY=455,S0=.9,PAPERC='#F4F5FE';
const pose={visor:[[118,-170],[190,-230],[150,-292],[70,-300]],guardL:[[-118,-170],[-176,-128],[-128,-104],[-62,-150]],glassL:[[-118,-170],[-178,-200],[-152,-270],[-100,-318]],hugL:[[-118,-170],[-96,-128],[-60,-120],[34,-150]]};
for(const k of['guard','glass','hug'])pose[k+'R']=pose[k+'L'].map(p=>[-p[0],p[1]]);
const heart=(x,y,s,c='#FF8FB5')=>`<path transform="translate(${f(x)},${f(y)}) scale(${f(s)})" d="M0,38 C-62,0 -38,-44 0,-14 C38,-44 62,0 0,38 Z" fill="${c}" stroke="${PAPERC}" stroke-width="7" stroke-linejoin="round"/>`;
const plus=(x,y,r)=>`<g transform="translate(${f(x)},${f(y)}) rotate(${f(r)})" stroke-linecap="round" fill="none"><path d="M-20,0H20M0,-20V20" stroke="${PAPERC}" stroke-width="20"/><path d="M-20,0H20M0,-20V20" stroke="#D4EE68" stroke-width="12"/></g>`;
let sd2=5;const rr=()=>(sd2=sd2*16807%2147483647)/2147483647;const BITS=[...Array(26)].map((_,i)=>[rr()*6.283,30+rr()*80,['#EE2A6B','#D4EE68','#F4F5FE','#FFE08A','#8FC4FF'][i%5],7+rr()*8,rr()]);
const bits=(t,t0,ox,oy,tx,ty)=>{if(t<t0||t>t0+1)return'';let o='';for(const[a,R,c,z,d]of BITS){const e=sg(t,t0,t0+.3),b=sg(t,t0+.35+d*.2,t0+.95);if(b>=1)continue;let x=ox+cos(a)*R*e,y=oy+sin(a)*R*e;x+=(tx-x)*b;y+=(ty-y)*b;const q=z*(1-.5*b);o+=`<rect x="${f(x-q/2)}" y="${f(y-q/2)}" width="${f(q)}" height="${f(q)}" fill="${c}" transform="rotate(${f(a*57+t*120)} ${f(x)} ${f(y)})"/>`}return o};
const fx=t=>lerp(-150,240,sg(t,0,1.1))+400*sg(t,11.1,12)**2+64*sin((t-3.55)*2*PI/1.3)*win(t,3.4,5.6,.22);
function scene(t){
 let x=240,y=GY,s=S0,drop=0,sy=1,rot=0,lean=0,g=0,look=[0,0],L=A.restL,R=A.restR,mouth='smile',bl=null,br=null,shut=0,ant=0,fL=false,fR=false,mid='',worry=0,extra='',front='';
 // roll in, brake with a wobble; roll out at the end
 const kin=sg(t,0,1.1);x=lerp(-150,240,kin);lean+=9*sin(PI*min(1,t/1.1));if(t>1.1)lean-=8*exp(-(t-1.1)*3)*sin((t-1.1)*11);
 const kout=sg(t,11.1,12)**2;x+=400*kout;lean+=10*sg(t,11.1,11.5);
 // lookout: glasses down, hand over the eyes, look both ways
 const kL=win(t,1.5,3.0,.3);if(kL>0){g=1.05*kL;R=lp(R,pose.visor,kL);fR=kL>.5;const w=sin((t-1.5)*4.2);look=[9*w*kL,0];lean+=5*w*kL;bl=br=6*kL}
 // rain appears out of the black while it shelters its glasses
 const kR=win(t,1.25,3.2,.35);if(kR>0)for(let i=0;i<16;i++){const u=((t*1.5+i*.37)%1),dx=(i*97%480),dy=u*540-30;extra+=`<path d="M${f(dx)},${f(dy)} l-5,18" stroke="#8FC4FF" stroke-width="6" stroke-linecap="round" opacity="${f(kR)}"/>`}
 // startled
 const kS=win(t,2.95,3.5,.14);if(kS>0){g=max(g,1.2*kS);mouth=kS>.4?'o':mouth;L=lp(L,A.cheekL,kS);R=lp(R,A.cheekR,kS);fL=fR=kS>.5;bl=br=12*kS;worry=1;look=[8,-8]}
 // the Tyson squat: body drops down its post, fists up, weave by rolling under the flying plus signs
 const kQ=win(t,3.4,5.6,.22);if(kQ>0){drop=62*kQ;sy=1-.15*kQ;L=lp(L,pose.guardL,kQ);R=lp(R,pose.guardR,kQ);fL=fR=kQ>.5;g=max(g,1.2*kQ);look=[0,-8];bl=14*kQ;br=14*kQ;worry=0;mouth=kQ>.5?'flat':mouth;const w=sin((t-3.55)*2*PI/1.3);x+=64*w*kQ;lean+=11*w*kQ}
 if(t>3.5&&t<4.25)extra+=plus(lerp(520,-40,(t-3.5)/.75),128,-t*300);
 const HX=352,HY=128;if(t>4.5&&t<4.95)extra+=plus(lerp(520,HX,(t-4.5)/.45),HY,-t*300);
 const kP=win(t,4.86,5.2,.08);if(kP>0){R=lp(R,reach(1,(HX-22-x)/s,(HY+18-y)/s-drop,24),kP);mouth='big'}
 if(t>=4.95&&t<5.1)extra+=`<circle cx="${HX}" cy="${HY}" r="${f(20+(t-4.95)*400)}" fill="none" stroke="${PAPERC}" stroke-width="6" opacity="${f(1-(t-4.95)/.15)}"/>`;
 // come right up to the glass and peer out
 const kG=win(t,5.75,7.35,.4);if(kG>0){s=S0+.72*kG;y=GY+150*kG;L=lp(L,pose.glassL,kG);R=lp(R,pose.glassR,kG);fL=fR=kG>.5;g=max(g,1.15*kG);look=[9*sin(t*4.2)*kG,2];mouth=kG>.5?'big':mouth;bl=br=8*kG}
 // a heart drifts down: catch it, hug it, sway like a bell
 const kC=win(t,7.7,8.75,.3),kH=win(t,8.6,10.05,.25);
 if(kC>0&&kH<.5){g=max(g,kC);look=[0,-9];L=lp(L,reach(-1,-40,-250,-20),kC*(1-kH));R=lp(R,reach(1,40,-250,-20),kC*(1-kH));fL=fR=true;mouth='o'}
 if(kH>0){L=lp(L,pose.hugL,kH);R=lp(R,pose.hugR,kH);fL=fR=true;g=max(g,kH);shut=kH;rot=10*sin((t-8.6)*5)*kH;mouth='big';ant=kH*(.8+.2*sin(t*10))}
 if(t>7.6&&t<8.62){const k=sg(t,7.6,8.62);front+=heart(240+sin(t*5)*14*(1-k),lerp(-40,GY-S0*196,k),S0*.95)}
 if(t>=8.62&&t<10.02)mid=heart(0,-196,1+.07*sin(t*9));
 // hop: the heart turns to pixels and flies into the antenna
 const kJ=t>10&&t<10.6?sin(PI*(t-10)/.6):0;if(kJ>0){y-=105*kJ;drop=-26*kJ;L=lp(L,A.upL,min(1,kJ*2));R=lp(R,A.upR,min(1,kJ*2));mouth='big'}
 const kD=win(t,10.6,10.9,.1);if(kD>0){drop=24*kD;sy=1-.09*kD}
 ant=max(ant,win(t,10.3,11.2,.25));if(t>10.6&&t<11.2)mouth='big';
 const antY=y-s*(408-drop);
 extra+=(t<5.7?bits(t,4.95,HX,HY,x,antY):'')+bits(t,10.02,240,GY-S0*196,x,antY-60);
 // jelly: the middle lags behind when it rolls, it bulges in the squat, stretches in the hop, and wobbles after braking and landing
 const vel=(fx(t)-fx(t-.1))/.1,ring=(t0,w)=>t>t0?exp(-(t-t0)*3.2)*sin((t-t0)*w):0;
 const sway=max(-17,min(17,-vel*.085))+9*ring(1.1,13)+rot*.5,squish=kQ*.7+kD*1.1-.45*kJ+.5*ring(10.72,15)+.25*ring(1.1,12)+.12*kH*sin(t*9)+(WOB?0:0);
 return extra+H(t,{sway,squish,x,y,s,drop,sy,rot,lean,g,look,L,R,mouth,bl,br,shut,ant,frontL:fL,frontR:fR,mid,worry,spin:spinOf((x-240)/S0),})+front}
/* ---- mood board tiles: every tile is the cube's view, black = clear glass ---- */
const TEAL='#2FA89A',cl=(v,a,b)=>max(a,min(b,v)),mir=p=>p.map(q=>[-q[0],q[1]]);
const LINE=o=>({k:1.006,dev:.032,...o});
const outline=(t,p)=>{const sw=p.sway||0,sq=p.squish||0;return[blobPts(t,sw,sq,{mus:p.mus}),blobPts(t+.12,sw*.9,sq,LINE({ph:t*.7,mus:p.mus}))]};
/* H draws the helper in one pose. shapes = ready-made outlines, used when two moments are blended */
const H=(t,p={},shapes)=>{if(CAP){CAP.push([t,p]);return '\u0001'}
 const[b,l]=shapes||outline(t,p),x=p.x??240,s=p.s??S0;
 POSE=[round(x/2),round(((p.y??GY)-s*(230-(p.drop||0)))/2)]; /* where the body is, so the crayon grain can move with it */
 return bot({x,y:GY,s:S0,spin:spinOf((x-240)/S0),...p,B:path(b)+' Z',O:`<path d="${path(l)} Z" fill="none" stroke="${TEAL}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`,P:{blue:BODY_COLOUR}})};
const rain=(k,t)=>{let o='';for(let i=0;i<16;i++){const u=((t*1.5+i*.37)%1),dx=(i*97%480),dy=u*540-30;o+=`<path d="M${f(dx)},${f(dy)} l-5,18" stroke="#8FC4FF" stroke-width="6" stroke-linecap="round" opacity="${f(k)}"/>`}return o};
const star=(x,y,s,r)=>{let d='';for(let i=0;i<10;i++){const a=i*PI/5-PI/2,q=i%2?17:40;d+=(i?'L':'M')+f(cos(a)*q)+','+f(sin(a)*q)}return`<path transform="translate(${f(x)},${f(y)}) rotate(${f(r)}) scale(${f(s)})" d="${d}Z" fill="#D4EE68" stroke="${PAPERC}" stroke-width="7" stroke-linejoin="round"/>`};
const ringd=(u,t0,w)=>u>t0?exp(-(u-t0)*3.2)*sin((u-t0)*w):0;
const P2={flexL:[[-118,-170],[-196,-178],[-222,-236],[-176,-292]],loveL:[[-118,-170],[-210,-300],[-110,-452],[-14,-372]],crossL:[[-118,-170],[-150,-118],[-50,-110],[52,-150]],crossR:[[118,-170],[150,-118],[50,-104],[-52,-136]],
 hipL:[[-118,-170],[-196,-200],[-214,-150],[-112,-130]],sneakL:[[-118,-170],[-176,-206],[-196,-262],[-150,-286]],catchL:[[-118,-170],[-170,-196],[-196,-226],[-214,-250]]};
const WARM=['#EE2A6B','#FF8A3D','#FFD66B'];
const flames=(lv,t,js)=>{let o='';for(const j of js){const hj=lv*[820,470,230][j];if(hj<2)continue;let d='M-10,490';for(let x=-10;x<=490;x+=14){const y=480-hj*(.62+.38*abs(sin(x*.021+t*(1.6+j*.5)+j*1.7))**.8*(.7+.3*sin(x*.05-t*3+j)));d+=' L'+x+','+f(y)}d+=' L490,490Z';o+=`<path d="${d}" fill="${WARM[j]}"/><path d="${d}" fill="url(#gr)" opacity=".3"/>`}return o};
const EMB=[...Array(30)].map((_,i)=>[20+rr()*440,250+rr()*210,WARM[i%3],6+rr()*8,rr()]);
const TILES={
rollin(t){const u=t%5,fxx=u=>lerp(-150,240,sg(u,0,1.2))+420*sg(u,4,5)**2,x=fxx(u);let lean=9*sin(PI*min(1,u/1.2))+10*sg(u,4,4.4);if(u>1.2)lean-=8*exp(-(u-1.2)*3)*sin((u-1.2)*11);
 const k=win(u,1.7,3.7,.3),R=lp(A.restR,A.waveR,k);R[3]=[R[3][0]+18*sin(u*12)*k,R[3][1]];
 return H(t,{x,lean,R,mouth:k>.3?'big':'smile',sway:cl(-(fxx(u)-fxx(u-.1))/.1*.085,-17,17)+9*ringd(u,1.2,13),squish:.25*ringd(u,1.2,12)})},
lookout(t){const u=t%5,k=win(u,.5,4.5,.4),w=sin((u-.5)*3.2);return rain(1,t)+H(t,{g:1.05*k,R:lp(A.restR,pose.visor,k),frontR:k>.5,look:[9*w*k,0],lean:5*w*k,bl:k>.2?6*k:null,br:k>.2?6*k:null,sway:3*w*k})},
glass(t){return scene(5.7+(t%1.75))},
plus(t){return scene(3.35+(t%2.4))},
heart(t){return scene(7.5+(t%3.5))},
love(t){const u=t%5,k=win(u,.5,4.5,.4),L=lp(A.restL,P2.loveL,k);let o='';for(let i=0;i<3;i++){const p=((u-1.3)/1.5+i/3)%1;if(u<1.3||u>4.2)continue;o+=`<g opacity="${f(1-p*p)}">${heart(240+16*sin(p*6+i*2),74-56*p,.34+.4*p)}</g>`}
 return H(t,{y:GY+10,s:.8,L,R:mir(L),frontL:k>.5,frontR:k>.5,g:k,shut:k,mouth:k>.4?'big':'smile',rot:5*sin(t*3)*k,sway:2.5*sin(t*3)*k})+o},
flex(t){const u=t%5,kS=win(u,.2,4.8,.3),k=win(u,1.2,4.4,.3),pm=.5+.5*sin((u-1.2)*7),kg=win(u,.4,1.3,.2);
 const FL=[P2.flexL[0],P2.flexL[1],[-222,-236-10*pm],[-176+34*pm,-292+10*pm]],L=lp(A.restL,FL,k);
 return star(378,112,kS*(1+.08*sin(t*6)),t*40)+H(t,{L,R:mir(L),g:1.1*kg,look:[8,-8],bl:k>.2?18*pm*k:(kg>.2?8:null),br:k>.2?18*(1-pm)*k:(kg>.2?8:null),mouth:k>.3?'big':'smile',drop:-10*k,squish:-.15*pm*k})},
crossed(t){const u=t%6,kg=win(u,2.2,3.8,.25),R=P2.crossR.map(q=>[...q]);R[3][1]+=7*max(0,sin(t*9));const x=240+12*sin(t*1.3);
 return H(t,{x,L:P2.crossL,R,frontL:true,frontR:true,mouth:'flat',g:1.2*kg,look:[9,0],bl:kg>.2?18*kg:null,lean:-3,sway:-12*1.3*cos(t*1.3)*.085*3})},
hips(t){const w=sin(t*2.4);return H(t,{L:P2.hipL,R:mir(P2.hipL),frontL:true,frontR:true,rot:6*w,drop:-8,sy:1.04,mouth:'big',ant:.6+.4*sin(t*4),bl:8,br:8,sway:3*w})},
tiptoe(t){const u=t%6,m=u<2.2?u:u<3.2?2.2:u-1,sp=m/5*6,i=floor(sp),fr=sp-i,e=min(1,fr*1.6),x=lerp(580,-100,(i+ease(e))/6),hop=sin(PI*e),kf=win(u,2.15,3.25,.12);
 const L=P2.sneakL.map(q=>[...q]),R=mir(P2.sneakL);L[3][1]+=14*(i%2?hop:-hop);R[3][1]+=14*(i%2?-hop:hop);
 return H(t,{x,y:GY-14*hop*(1-kf),drop:-18,sy:1.05,lean:-5*(1-kf),L,R,g:1.2*kf,bl:kf>.3?12:null,br:kf>.3?12:null,mouth:kf>.4?'o':'flat',sway:6*hop*(1-kf),squish:-.2})},
snow(t){const u=t%7,k=sg(u,.3,4.2)*(u<4.75?1:0),kc=win(u,.8,4.3,.4),sh=win(u,4.5,5.3,.15),rot=13*sin((u-4.5)*20)*sh;let o='';
 for(let i=0;i<24;i++){const v=((t*.11*(1+i%3*.35)+i*.37)%1);o+=`<circle cx="${f((i*97%480)+12*sin(t+i))}" cy="${f(v*520-20)}" r="${4+i%3*2}" fill="${PAPERC}" opacity=".9"/>`}
 if(u>4.7)for(let i=0;i<6;i++){const d=u-4.7,y=130+10*i%30+620*d*d;if(y<490)o+=`<circle cx="${f(240+(i-2.5)*34*(1+d*1.5))}" cy="${f(y)}" r="${9+i%3*3}" fill="${PAPERC}"/>`}
 const cap=k>.02?`<g transform="translate(0,-372) scale(${f(.3+.7*k)},${k.toFixed(2)}) translate(0,372)"><path d="M-52,-296 C-50,-350 -30,-388 0,-388 C30,-388 50,-350 52,-296 C36,-310 18,-300 0,-306 C-18,-300 -36,-312 -52,-296Z" fill="${PAPERC}" stroke="none"/></g>`:'';
 const hx=240+S0*-214,hy=GY+S0*-250-22;
 return H(t,{L:lp(A.restL,P2.catchL,kc),g:max(kc,sh),look:[-7*kc,-8*kc],mouth:sh>.2||u>5.3&&u<6.4?'big':kc>.5?'o':'smile',rot,sway:rot*.5,over:cap,squish:.2*ringd(u,5.2,14)})+(kc>.3?`<circle cx="${f(hx)}" cy="${f(hy)}" r="${f(7*kc)}" fill="${PAPERC}"/>`:'')+o},
fire(t){const u=t%9,lv=sg(u,1,5)*(1-sg(u,6.2,7.8)),x=lerp(-150,240,sg(u,0,.9)),kN=win(u,1.3,2.5,.2),kF=win(u,2.4,4.6,.25),fl=sin(u*16);let o=flames(lv,t,[0]);
 if(u<5.2){let L=lp(A.restL,A.cheekL,kN),R=lp(A.restR,A.cheekR,kN);if(kF>0){L=lp(L,lp(A.outL,A.upL,.5+.5*fl),kF);R=lp(R,lp(A.outR,A.upR,.5-.5*fl),kF)}
  o+=H(t,{x,L,R,frontL:kN>.5&&kF<.3,frontR:kN>.5&&kF<.3,g:1.2*max(kN,kF),gt:8*kN,worry:1,bl:kN+kF>.3?12:null,br:kN+kF>.3?12:null,look:[0,6],mouth:kN+kF>.4?'o':'smile',lean:9*sin(PI*min(1,u/.9))*(u<.9?1:0)+3*fl*kF,dy:-8*abs(fl)*kF,sway:4*fl*kF})}
 o+=flames(lv,t,[1,2]);const ke=win(u,5.6,8.9,.6);
 if(ke>0)for(const[ex,ey,c,z,d]of EMB){const yy=ey-((u*30*(1+d))%120)+60;o+=`<rect x="${f(ex+8*sin(u*2+d*9))}" y="${f(yy)}" width="${f(z)}" height="${f(z)}" fill="${c}" opacity="${f(ke*(.5+.5*sin(u*5+d*20)**2))}"/>`}
 return o},
reborn(t){const u=t%8;let o='';for(const[ex,ey,c,z,d]of EMB){const b=sg(u,.3+d*.9,2.3);if(b>=1||u>3)continue;const x0=ex+8*sin(u*2+d*9),q=z*(1-.4*b);o+=`<rect x="${f(lerp(x0,240,b))}" y="${f(lerp(ey,GY-90,b))}" width="${f(q)}" height="${f(q)}" fill="${c}"/>`}
 if(u<1.5)return o;const kc=1-sg(u,3.15,3.35),kJ=u>3.2&&u<3.9?sin(PI*(u-3.2)/.7):0,kD=win(u,4.3,6.7,.3),w=sin(u*7),fxx=u=>240+420*sg(u,7,8)**2,x=fxx(u);
 let L=lp(A.upL,pose.hugL,kc),R=lp(A.upR,pose.hugR,kc);if(u>3.9){const a=u<4.3?sg(u,3.9,4.3):1;L=lp(A.upL,lp(A.restL,A.upL,kD*(.5+.5*w)),a);R=lp(A.upR,lp(A.restR,A.upR,kD*(.5-.5*w)),a)}
 if(u>=3.2&&u<3.6)o+=`<circle cx="240" cy="${GY-170}" r="${f(40+(u-3.2)*520)}" fill="none" stroke="${PAPERC}" stroke-width="6" opacity="${f(1-(u-3.2)/.4)}"/>`;
 return o+H(t,{x,s:lerp(.3,S0,sg(u,1.5,2.8)),y:GY-70*kJ,drop:70*kc-20*kJ+22*win(u,3.9,4.2,.1),sy:1-.28*kc+.06*kJ,L,R,frontL:kc>.5,frontR:kc>.5,g:kc,shut:kc,mouth:kc>.5?'smile':'big',
  rot:4*sin(u*5)*kc+11*w*kD,ant:u>3.2?win(u,3.2,6.8,.3):0,lean:10*sg(u,7,7.4),squish:.8*kc-.45*kJ+.5*ringd(u,3.95,15),sway:5.5*w*kD+cl(-(fxx(u)-fxx(u-.1))/.1*.085,-17,17)})}
};
let VAR=4;const PEEK=[[-118,-170],[-172,-150],[-136,-196],[-80,-200]];
const TYP=[[[3.3,-1,0],[3.55,1,0],[3.8,-1,0],[4.0,1,0]],[],[[3.4,-1,1],[3.78,1,1]],[0,1,2,3,4,5].map(i=>[3.62+i*.09,i%2?1:-1,3]),[[2.5,-1,0],[2.85,1,0],[3.2,-1,0],[3.5,-1,2],[3.56,1,2],...[0,1,2,3,4,5].map(i=>[3.74+i*.08,i%2?1:-1,3])]];const TDU=[.22,.3,.14,.1];
const TYS=[[0,1,2,3,4].map(i=>1.4+.4*i),[0,1,2,3,4,5,6].map(i=>1.3+.4*i),[0,1,2,3,4,5,6,7].map(i=>1.34+.275*i),[1.6,2.4,3.2],[1.4,1.8,2.2]];
function tys(t,v){const u=t%8,S=.72,kOn=sg(u,.8,1)*(1-sg(u,6.4,6.65)),kQ=win(u,1,4.25,.2),GL=v==1||v==2?PEEK:pose.guardL;
 let x=240,drop=62*kQ,sy=1-.15*kQ,rot=0,lean=0,s=S,squish=.7*kQ,sway=0,y=GY,L=lp(A.restL,GL,kQ),R=lp(A.restR,mir(GL),kQ),gL=kOn,gR=kOn,mouth=kQ>.5?'flat':'smile',extra='',shake=0;
 if(v==0){const k=win(u,1.2,3.2,.25),ph=(u-1.2)*2*PI/.8;x+=80*sin(ph)*k;lean=11*sin(ph)*k;sway=-9*cos(ph)*k}
 if(v==1){const k=win(u,1.1,4.1,.25),ph=(u-1.1)*2*PI/.8;x+=55*sin(ph)*k;drop=lerp(drop,28+46*cos(ph)**2,k);rot=-9*sin(ph)*k;sway=-8*cos(ph)*k;s=S*(.72+.3*sg(u,1.1,4.1)*(1-sg(u,7,7.9)))}
 if(v==2){const k=win(u,1.2,3.4,.25),ph=(u-1.2)*2*PI/.55;rot=17*sin(ph)*k;sway=10*sin(ph)*k;drop+=16*abs(cos(ph))*k}
 if(v==4){const k=win(u,1.2,2.4,.25),ph=(u-1.2)*2*PI/.8;x+=80*sin(ph)*k;lean=11*sin(ph)*k;sway=-9*cos(ph)*k;s=S*(.74+.3*sg(u,2.3,3.5)*(1-sg(u,7,7.9)));lean+=-3*win(u,2.4,4.2,.2)}
 if(v==3){const k=win(u,1.2,3.6,.3),ph=(u-1.2)*2*PI/1.6;x+=92*sin(ph)*k;lean=14*sin(ph)*k;sway=-7*cos(ph)*k;squish+=.3*abs(sin(ph))*k;x+=3*sin(u*60)*win(u,4.2,4.6,.05)}
 for(const[t0,d,ty]of TYP[v]){const du=TDU[ty],k=u>t0&&u<t0+du?sin(PI*(u-t0)/du):0;if(k>0){const tg=ty?reach(d,-d*70,-236,-30):reach(d,d*16,-222,10),gs=kOn*(1+(ty==1?.7:1.7)*k);if(d<0){L=lp(L,tg,k);gL=gs}else{R=lp(R,tg,k);gR=gs}if(ty==1){rot+=-d*10*k;sway+=-d*8*k}}
  const a=u-(t0+du/2);if(a>0&&a<.22){shake+=(ty==3?4:6)*(1-a/.22)*(ty==1?1.6:1);extra+=`<circle cx="${f(x+(ty==1?-d*60:d*(ty==2?34:14)))}" cy="${f(GY-s*170)}" r="${f(36+a*320)}" fill="none" stroke="${PAPERC}" stroke-width="6" opacity="${f(1-a/.22)}"/>`}}
 const kW=win(u,4.2,4.65,.12);if(kW>0){drop=lerp(drop,88,kW);sy=lerp(sy,.76,kW);squish=lerp(squish,.95,kW);R=lp(R,[[118,-170],[176,-124],[160,-84],[112,-104]],kW);L=lp(L,GL,kW)}
 const kU=u>4.6&&u<5.2?sin(PI*(u-4.6)/.6):0,kUp=win(u,4.6,5.15,.08);
 if(kUp>0){R=lp(R,[[118,-170],[150,-260],[110,-380],[70,-470]],kUp);gR=kOn*(1+.9*kUp);L=lp(L,GL,kUp);y-=80*kU;drop=lerp(drop,-24,kUp);sy=lerp(sy,1.08,kUp);squish=-.45*kUp;mouth='big';rot*=1-kUp}
 const a=u-4.75;if(a>0&&a<.5){shake+=13*(1-a/.5);extra+=star(x+56,44,2.6*sin(PI*min(1,a/.5)),a*240)}
 extra+=bits(u,4.78,x+56,44,240,GY-S*408-20);
 const kV=win(u,5.15,6.5,.2),pv=sin(u*11);if(kV>0){L=lp(L,lp(A.outL,A.upL,.6+.4*pv),kV);R=lp(R,lp(A.outR,A.upR,.6-.4*pv),kV);mouth='big'}
 const kF=win(u,1,5.1,.2),fr=kQ>.5||kUp>.3||kW>.3,o=extra+H(t,{x,y,s,drop,sy,rot,L,R,gL,gR,frontL:fr,frontR:fr,g:1.1*kF,look:[0,-4],bl:kF>.3?12:null,br:kF>.3?12:null,worry:-1,
  mouth:u>6.8&&u<7.8?'o':mouth,lean,dy:-10*abs(pv)*kV,ant:max(win(u,.8,1.3,.1),win(u,4.7,6.5,.2)),squish:squish+.5*ringd(u,5.2,15),sway});
 return`<g transform="translate(${f(shake*sin(u*90))},${f(shake*cos(u*70))})">${o}</g>`+(u>.8&&u<1.02?`<rect width="480" height="480" fill="${PAPERC}" opacity="${f(.85*(1-(u-.8)/.22))}"/>`:'')}
TILES.secret=t=>tys(t,VAR);
const vsw=(fxx,u)=>cl(-(fxx(u)-fxx(u-.1))/.1*.085,-17,17);
TILES.snorkel=function(t){const u=t%10,S=.8,kw=sg(u,.3,2.4)*(1-sg(u,8.2,9.8)),surf=lerp(520,62,kw),y=min(GY,surf+S*400+8*sin(t*2.2)),fl=sg(GY-y,2,40),fxx=u=>240+70*sin((u-2.5)*.9)*win(u,2.5,8,.5),x=fxx(u),kS=sg(u,.2,.6)*(1-sg(u,9.4,9.8));
 let o='',d='',d2='';for(let X=-10;X<=490;X+=20){const yy=surf+6*sin(X*.03+t*2.5)+3*sin(X*.07-t*1.7);d+=(d?' L':'M')+X+','+f(yy);d2+=(d2?' L':'M')+X+','+f(yy+16+3*sin(X*.05+t))}
 o+=`<path d="${d2}" fill="none" stroke="#8FC4FF" stroke-width="4" opacity=".4" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#8FC4FF" stroke-width="6" stroke-linecap="round"/>`;
 let fx0=240;for(let i=0;i<3;i++){const dir=i%2?-1:1,p=((t*60*(1+i*.3)+i*170)%640)-80,X=dir>0?p:480-p,Y=[250,335,415][i]+8*sin(t*2+i),c=['#D4EE68','#EE2A6B','#FFD66B'][i];if(i==0)fx0=X;if(Y<surf+30)continue;
  o+=`<g transform="translate(${f(X)},${f(Y)}) scale(${dir},1)" opacity="${f(kw)}" stroke="${PAPERC}" stroke-width="4" stroke-linejoin="round"><path d="M-22,0 L-42,${f(-13+4*sin(t*14+i))} L-42,${f(13+4*sin(t*14+i))}Z" fill="${c}"/><ellipse rx="24" ry="13" fill="${c}"/><circle cx="12" cy="-3" r="3" fill="#141A5B" stroke="none"/></g>`}
 if(fl>.5)for(let i=0;i<5;i++){const p=(t*.5+i*.2)%1,by=lerp(y-20,surf,p);if(by>surf+8)o+=`<circle cx="${f(x+(i-2)*30+8*sin(p*9+i))}" cy="${f(by)}" r="${5+i%3*2}" fill="none" stroke="#8FC4FF" stroke-width="3"/>`}
 const pd=sin(t*3),tube=`<g opacity="${f(kS)}" fill="none"><path d="M26,-150 q70,6 86,-70 V-438" stroke="${PAPERC}" stroke-width="22"/><path d="M26,-150 q70,6 86,-70 V-412" stroke="#EE2A6B" stroke-width="13"/><path d="M112,-412 v-26" stroke="#D4EE68" stroke-width="13"/></g>`;
 return o+H(t,{x,y,s:S,g:max(fl,kS),look:[cl((fx0-x)/25,-9,9),4],L:lp(A.restL,lp(A.outL,A.backL,.5+.5*pd),fl),R:lp(A.restR,lp(A.outR,A.backR,.5-.5*pd),fl),lean:6*sin(t*1.1)*fl,spin:spinOf((x-240)/S0)+t*240*fl,mouth:'o',over:tube,squish:-.1*fl,sway:vsw(fxx,u)})};
TILES.cave=function(t){const u=t%10,S=.66,x=200,th=-PI/2+.2+.75*sin(2*PI*u/5),ax=x,ay=GY-S*394,hw=.44,pt=a=>f(ax+760*cos(a))+','+f(ay+760*sin(a)),beam=`${f(ax)},${f(ay)} ${pt(th-hw)} ${pt(th+hw)}`;
 let o=`<clipPath id="cvc"><polygon points="${beam}"/></clipPath><polygon points="${beam}" fill="#F3FF9C" opacity=".3"/><g clip-path="url(#cvc)">`;
 for(let i=0;i<4;i++){const sx=i*200-(u*40%400)+60,len=i%2?120:200,d=`M${f(sx-50)},-5 L${f(sx-14)},${len*.6} L${f(sx+4)},${len} L${f(sx+18)},${len*.55} L${f(sx+52)},-5Z`;o+=`<path d="${d}" fill="#FFB899" stroke="${PAPERC}" stroke-width="5" stroke-linejoin="round"/><path d="${d}" fill="url(#gr)" opacity=".3"/>`}
 o+='</g>';[[70,250],[404,96],[348,268],[112,84],[440,350]].forEach(([ex,ey],i)=>{let da=Math.atan2(ey-ay,ex-ax)-th;if(abs(da)<hw+.06||sin(u*1.3+i*2)>.93)return;const lk=cl((x-ex)/60,-2,2);
  o+=[-11,11].map(q=>`<circle cx="${ex+q}" cy="${ey}" r="7" fill="${PAPERC}"/><circle cx="${f(ex+q+lk)}" cy="${ey+1}" r="3" fill="#141A5B"/>`).join('')});
 const kS2=win(u,5.5,6.4,.15),kWv=win(u,6.5,8,.3);let L=lp(A.restL,A.cheekL,kS2),R=lp(A.restR,A.cheekR,kS2);if(kWv>0){R=lp(R,A.waveR,kWv);R[3]=[R[3][0]+18*sin(u*12)*kWv,R[3][1]]}
 o+=H(t,{x,s:S,drop:14*(1-kWv),L,R,frontL:kS2>.5,frontR:kS2>.5,g:1.1,look:kS2+kWv>.3?[8,-6]:[9*cos(th),9*sin(th)],bl:kS2>.3?12:null,br:kS2>.3?12:null,worry:1,mouth:kS2>.4?'o':kWv>.4?'big':'flat',lean:4,ant:1,spin:spinOf(u*40/S),sway:-2+1.5*sin(t*3),gt:8*kS2});
 if(u>5.3&&u<8.3){const bx=lerp(540,-60,(u-5.3)/3),by=150+30*sin(u*5),fp=sin(u*22);o+=`<g transform="translate(${f(bx)},${f(by)}) scale(1.9)" stroke="${PAPERC}" stroke-width="3" stroke-linejoin="round" fill="#EE2A6B"><path d="M-10,0 L-46,${f(-22*fp)} L-34,${f(8-8*fp)} L-22,${f(-4*fp)} L-12,10Z"/><path d="M10,0 L46,${f(-22*fp)} L34,${f(8-8*fp)} L22,${f(-4*fp)} L12,10Z"/><circle r="14"/><circle cx="-5" cy="-3" r="3" fill="${PAPERC}" stroke="none"/><circle cx="5" cy="-3" r="3" fill="${PAPERC}" stroke="none"/></g>`}
 return o};
TILES.clock=function(t){const u=t%8,S=.66,tk=floor(u*2),e=ease(min(1,(u*2-tk)*3)),ang=(tk-1+e)*22.5,kA=0,side=tk%2?1:-1,kLk=win(u,2,4.2,.3),hp=abs(sin(u*10))*kA,cx=240+5*sin(u*60)*kA,cy=100;
 let c=`<g transform="translate(${f(cx)},${cy})"><circle r="66" fill="#D4EE68" stroke="${PAPERC}" stroke-width="7"/><circle r="66" fill="url(#gr)" opacity=".3"/>`;
 for(let i=0;i<12;i++)c+=`<path d="M0,${i%3?-56:-58} V${i%3?-50:-44}" stroke="#141A5B" stroke-width="${i%3?4:7}" stroke-linecap="round" transform="rotate(${i*30})"/>`;
 c+=`<path d="M0,0 V-26" stroke="#141A5B" stroke-width="9" stroke-linecap="round" transform="rotate(${f(300+ang/12)})"/><path d="M0,6 V-44" stroke="#141A5B" stroke-width="6" stroke-linecap="round" transform="rotate(${f(ang)})"/><circle r="7" fill="#EE2A6B"/></g>`;
 if(kA>.3)c+=[-1,1].map(d=>`<path d="M${240+d*84},${cy-30} q${d*16},30 0,60 M${240+d*102},${cy-42} q${d*22},42 0,84" fill="none" stroke="#EE2A6B" stroke-width="6" stroke-linecap="round" opacity="${f(kA*(.5+.5*sin(u*30)))}"/>`).join('');
 return c+H(t,{s:S,rot:10*side*(2*e-1)*(1-kA),sway:5*side*(2*e-1)*(1-kA),g:max(kLk,kA),look:[0,-9],bl:kA>.3?12:null,br:kA>.3?12:null,L:lp(A.restL,A.upL,kA),R:lp(A.restR,A.upR,kA),mouth:kA>.4?'big':'smile',y:GY-26*hp,ant:kA,squish:-.2*hp})};
TILES.balloon=function(t){const u=t%9,S=.6,kd=sg(u,0,1.5),kg=sg(u,1.2,1.8)*(1-sg(u,6.3,6.8)),kl=sg(u,1.9,4.2),pop=u>=5.6,kf=sg(u,5.6,6)**2,fxx=u=>240+40*sin((min(u,5.6)-1.9)*.9)*sg(u,1.9,4.2)*(1-sg(u,7.3,8.8)),x=fxx(u),y=GY-80*kl*(1-kf),hx=x+S*150,hy=y-S*400;
 let o='',ex=hx,ey=hy;if(u<1.8){ex=lerp(300,hx,kd);ey=lerp(-130,hy,kd)}const bx=ex+6*sin(t*2),by=ey-116;
 if(!pop)o+=`<path d="M${f(ex)},${f(ey)} Q${f(ex+8*sin(t*3))},${f(ey-30)} ${f(bx)},${f(by+58)}" fill="none" stroke="${PAPERC}" stroke-width="3"/><path d="M${f(bx-7)},${f(by+64)} L${f(bx)},${f(by+52)} L${f(bx+7)},${f(by+64)}Z" fill="#D4EE68"/><ellipse cx="${f(bx)}" cy="${f(by)}" rx="46" ry="56" fill="#D4EE68" stroke="${PAPERC}" stroke-width="6"/><ellipse cx="${f(bx)}" cy="${f(by)}" rx="46" ry="56" fill="url(#gr)" opacity=".3"/>`;
 else{o+=bits(u,5.6,hx,hy-116,x,GY-S*408);const a=u-5.6;if(a<.3)o+=`<circle cx="${f(hx)}" cy="${f(hy-116)}" r="${f(40+a*400)}" fill="none" stroke="${PAPERC}" stroke-width="6" opacity="${f(1-a/.3)}"/>`}
 const air=kl*(1-kf),kSh=win(u,6.6,8.4,.3),wv=sin(u*8);let R=lp(A.restR,reach(1,150,-400,-20),kg),L=lp(A.restL,A.waveL||mir(A.waveR),air*(u<5.6?1:0));if(air>.3&&u<5.6)L[3]=[L[3][0]+16*wv,L[3][1]];
 if(kSh>0){L=lp(L,[[-118,-170],[-176,-190],[-226,-214],[-250,-256]],kSh);R=lp(R,[[118,-170],[176,-190],[226,-214],[250,-256]],kSh)}
 return o+H(t,{x,y,s:S,L,R,rot:7*sin(u*3)*air,drop:-10*air,g:pop&&u<8.6?1.2*(1-sg(u,8.2,8.6)):kd*(1-kl)*1.1,look:[kd<1?4:0,-9],bl:pop&&u<8.2?12:null,br:pop&&u<8.2?12:null,worry:pop&&u<6.6?1:0,mouth:pop?(u<6.6?'o':kSh>.4?'smile':'flat'):air>.3?'big':kd>.5?'o':'smile',
  spin:spinOf((x-240)/S0)+u*90*air,squish:-.3*air+.6*ringd(u,6,15),sway:vsw(fxx,u)+3.5*sin(u*3)*air})};
TILES.stars=function(t){const u=t%8,S=.72;let o='',lk=[0,-9];for(let i=0;i<9;i++)o+=`<circle cx="${(i*131+40)%480}" cy="${(i*67+30)%300}" r="${f(2.2+1.6*sin(t*2+i*1.9))}" fill="${PAPERC}"/>`;
 [.6,2.2,3.5].forEach((t0,i)=>{const p=(u-t0)/.75;if(p<0||p>1)return;const X=lerp(520,-60,p),Y=lerp(30+i*50,190+i*40,p);lk=[cl((X-240)/22,-9,9),-8];o+=`<path d="M${f(X)},${f(Y)} l90,-25" stroke="${PAPERC}" stroke-width="5" stroke-linecap="round" opacity=".8"/>`+star(X,Y,.42,u*300)});
 const aY=GY-S*408,p4=(u-4.5)/.9;if(p4>0&&p4<1){const k=ease(p4),X=lerp(430,240,k),Y=lerp(-20,aY,k*k);lk=[cl((X-240)/22,-9,9),-9];o+=`<path d="M${f(X)},${f(Y)} l${f(40*(1-k))},${f(-50*(1-k))}" stroke="${PAPERC}" stroke-width="5" stroke-linecap="round" opacity=".8"/>`+star(X,Y,.42,u*300)}
 const kP=win(u,.5,4.4,.3),kWs=win(u,5.4,7.5,.3),L0=lp(A.restL,reach(-1,-230,-330,20),kP);
 if(kWs>0)for(let i=0;i<4;i++){const a=i*PI/2+u*1.5,r=34+8*sin(u*6+i);o+=`<path d="M-7,0H7M0,-7V7" transform="translate(${f(240+r*cos(a))},${f(aY+r*sin(a))})" stroke="#D4EE68" stroke-width="4" stroke-linecap="round" opacity="${f(kWs)}"/>`}
 return o+H(t,{s:S,g:max(kP,kWs,win(u,4.3,5.5,.2)),look:lk,L:lp(L0,A.bellyL,kWs),R:lp(A.restR,mir(A.bellyL),kWs),frontL:kWs>.5,frontR:kWs>.5,shut:kWs,mouth:kWs>.4?'smile':kP>.3?'o':'smile',rot:4*sin(u*3)*kWs,sway:2*sin(u*3)*kWs,ant:u>5.35?1-sg(u,7.2,7.9):0,bl:kP>.3&&kWs<.2?8:null,br:kP>.3&&kWs<.2?8:null})};
TILES.knock=function(t){const u=t%4,kK=win(u,.5,2.3,.15),kn=max(0,sin(u*2*PI*2.4))*kK,R=lp(pose.glassR,reach(1,70,-236,-18),kK*(.55+.45*kn));let o='';
 if(kK>.5){const ph=(u*2.4)%1;if(ph>.25&&ph<.7)o+=`<circle cx="345" cy="240" r="${f(16+(ph-.25)*120)}" fill="none" stroke="${PAPERC}" stroke-width="5" opacity="${f(1-(ph-.25)/.45)}"/>`}
 return H(t,{s:S0+.72,y:GY+150,L:pose.glassL,R,frontL:true,frontR:true,g:1.2,look:[0,2],bl:u>2.3?20:8,br:8,mouth:u>2.3?'flat':'o',lean:2*sin(u*PI/2),sway:kn*2})+o};
const peak=(x,y,k,w=30)=>k<.03?'':`<path transform="translate(${x},${y})" d="M${-w},6 C${-w},${f(-k*84)} ${w},${f(-k*84)} ${w},6Z" fill="#EE2A6B" stroke="${PAPERC}" stroke-width="5" stroke-linejoin="round"/>`;
TILES.done=function(t){const u=t%4.8,kF=win(u,.4,4.1,.3),pk=sg(u,1,1.15)*(1+.5*ringd(u,1.15,18))*(1-sg(u,3.7,4.1)),kK=win(u,1.9,3.0,.2),bx=240+S0*157,by=GY-S0*200;let o='';
 if(u>1&&u<1.3)o+=`<circle cx="${f(bx)}" cy="${f(by)}" r="${f(14+(u-1)*200)}" fill="none" stroke="${PAPERC}" stroke-width="5" opacity="${f(1-(u-1)/.3)}"/>`;
 if(u>2.4&&u<3.6){const p=(u-2.4)/1.2;o+=`<g opacity="${f(1-p*p)}">${heart(bx-30+10*sin(p*7),by-40-70*p,.3+.25*p)}</g>`}
 return H(t,{R:lp(A.restR,mir(P2.flexL),kF),L:lp(A.restL,P2.hipL,kF),frontL:kF>.5,under:peak(157,-188,pk*.5,22),g:kK,look:[9,-3],shut:.0,mouth:kK>.4?'o':kF>.3?'big':'smile',bl:kF>.3?10+6*sin(u*9):null,br:kF>.3?10-6*sin(u*9):null,lean:5*kK,sway:13*kK,ant:win(u,1,3.7,.2)})+o};
TILES.bigdone=function(t){const u=t%9.5,S=.62,m=sg(u,.8,1.5)*(1+.25*ringd(u,1.5,16))*(1-sg(u,6.9,7.3)),k1=win(u,1.5,3.3,.25),k2=win(u,3.2,4.7,.25),k3=win(u,4.6,6.9,.25),kK=win(u,5.2,6.1,.2),sh=win(u,6.2,6.9,.1)*sin(u*50)*3,kB=win(u,7.7,9.2,.3),pm=sin(u*8);
 const BL=[[-118,-170],[-286,-196],[-300,-270],[-250+16*pm,-326]],LAT=[[-118,-170],[-256,-214],[-266,-140],[-176,-118]];
 let L=lp(lp(lp(A.restL,BL,k1),LAT,k2),LAT,k3),R=lp(lp(lp(A.restR,mir(BL),k1),mir(LAT),k2),mir(BL),k3);if(kB>0){L=lp(L,A.bellyL,kB)}
 let o='';[[70,120],[410,96],[54,300],[430,280]].forEach(([X,Y],i)=>{const z=m*(.3+.22*sin(u*6+i*1.7));if(z>.05)o+=star(X,Y,z,u*60+i*30)});
 if(u>6.9&&u<7.5)for(const d of[-1,1]){const a=u-6.9;o+=`<path d="M${240+d*(150+a*160)},${GY-200} q${d*20},-14 ${d*40},0 M${240+d*(140+a*160)},${GY-150} q${d*20},-14 ${d*40},0" fill="none" stroke="${PAPERC}" stroke-width="5" stroke-linecap="round" opacity="${f(1-a/.6)}"/>`}
 if(u>5.6&&u<6.7){const p=(u-5.6)/1.1;o+=`<g opacity="${f(1-p*p)}">${heart(240+S*150,GY-S*250-60*p,.28+.25*p)}</g>`}
 return o+H(t,{x:240+sh,s:S,mus:m*(1+.12*k2),L,R,frontL:k2>.5||k3>.5||kB>.5,frontR:k2>.5,under:peak(-226,-198,m*k1,34)+peak(226,-198,m*max(k1,k3),34),g:max(kK,kB),look:kK>.2?[9,-3]:[0,5],mouth:kK>.4?'o':sh?'flat':m>.5?'big':'smile',
  bl:m>.5?10+6*pm:null,br:m>.5?10-6*pm:null,lean:4*kK,drop:-16*m,squish:-.2*m+.6*ringd(u,7.3,15),sway:12*kK,ant:m})+''};
const band=(k,t)=>k<.03?'':`<g transform="translate(0,-326) scale(${f(k)})" fill="none" stroke-linecap="round"><path d="M34,2 q${f(34+6*sin(t*9))},${f(-14+8*sin(t*7))} 74,${f(10+10*sin(t*8))}" stroke="${PAPERC}" stroke-width="17"/><path d="M34,6 q${f(26+6*sin(t*8+1))},${f(16+8*sin(t*6))} 58,${f(40+10*sin(t*7+2))}" stroke="${PAPERC}" stroke-width="17"/><path d="M-36,4 Q0,-12 36,4" stroke="${PAPERC}" stroke-width="27"/>
<path d="M34,2 q${f(34+6*sin(t*9))},${f(-14+8*sin(t*7))} 74,${f(10+10*sin(t*8))}" stroke="#EE2A6B" stroke-width="10"/><path d="M34,6 q${f(26+6*sin(t*8+1))},${f(16+8*sin(t*6))} 58,${f(40+10*sin(t*7+2))}" stroke="#EE2A6B" stroke-width="10"/><path d="M-36,4 Q0,-12 36,4" stroke="#EE2A6B" stroke-width="19"/><circle cx="36" cy="4" r="9" fill="#EE2A6B" stroke="none"/></g>`;
TILES.hero=function(t){const u=t%8.5,S=.72,X=190,kT=win(u,.9,1.9,.25),kB=sg(u,1.4,1.6)*(1+.3*ringd(u,1.6,18))*(1-sg(u,6.9,7.1)),kS=win(u,1.9,6.9,.2),kG=sg(u,2.6,2.8)*(1-sg(u,6.7,6.9)),fire=u>3.2&&u<5.6,kF=win(u,3.2,5.6,.15),rc=fire?sin(u*38):0,kBl=win(u,5.8,6.6,.15);
 let L=lp(A.restL,[[-118,-170],[-170,-250],[-120,-330],[-44,-330]],kT),R=lp(A.restR,[[118,-170],[170,-250],[120,-330],[44,-330]],kT);
 L=lp(L,[[-118,-170],[-140,-120],[-90,-110],[-30,-150]],kG);R=lp(R,[[118,-170],[150,-140],[120,-150],[84,-186]],kG);
 const gun=kG<.03?'':`<g transform="translate(20,-170) rotate(${f(-14-3*rc*kF-30*kBl)}) scale(${f(kG)})" stroke="${PAPERC}" stroke-width="6" stroke-linejoin="round"><rect x="-74" y="-18" width="150" height="36" rx="10" fill="#D4EE68"/><rect x="70" y="-9" width="80" height="18" rx="6" fill="#141A5B"/><rect x="-30" y="14" width="26" height="40" rx="6" fill="#EE2A6B"/><circle cx="-44" cy="0" r="8" fill="#EE2A6B" stroke="none"/></g>`;
 const mx=X+S*168,my=GY-S*208;let o='';
 if(fire){for(let i=0;i<6;i++){const p=((u-3.2)/.9+i/6)%1;if(u-3.2<p*.9)continue;o+=plus(mx+p*330,my-p*70+14*sin(i*2.4),u*500+i*60)}o+=star(mx+6,my-2,.5+.25*rc,u*400)}
 if(kBl>.3)o+=`<path d="M${f(X+S*120)},${f(GY-S*262)} q-8,-16 4,-28 q10,-12 0,-26" fill="none" stroke="${PAPERC}" stroke-width="4" stroke-linecap="round" opacity="${f(kBl*.8)}"/>`;
 const g=`<g transform="translate(${f(2*rc*kF)},0)">${H(t,{x:X-6*kF,s:S,L,R,frontL:kT>.5||kG>.5,frontR:kT>.5||kG>.5,over:band(kB,t)+gun,g:1.1*kS,look:kBl>.3?[5,2]:[8,-2],bl:kS>.3?12:null,br:kS>.3?12:null,worry:-1,mouth:kF>.4?'big':kBl>.4?'o':kS>.4?'flat':'smile',lean:-7*kF,drop:14*kS,squish:.2*kS,sway:-4*kF+1.5*rc*kF})}</g>`;
 return g+o};
const OUT=[
 {n:'top hat',o:()=>`<g stroke="${PAPERC}" stroke-width="6" stroke-linejoin="round"><rect x="-30" y="-446" width="60" height="78" rx="4" fill="#141A5B"/><rect x="-52" y="-376" width="104" height="14" rx="7" fill="#141A5B"/><rect x="-30" y="-398" width="60" height="12" fill="#EE2A6B" stroke="none"/><path d="M0,-126 L-32,-144 V-108Z M0,-126 L32,-144 V-108Z" fill="#EE2A6B"/><circle cy="-126" r="7" fill="#D4EE68" stroke="none"/></g>`},
 {n:'woolly hat and scarf',o:t=>`<g stroke="${PAPERC}" stroke-width="6" stroke-linejoin="round"><path d="M-64,-296 C-56,-350 -30,-388 0,-388 C30,-388 56,-350 64,-296 Q0,-316 -64,-296Z" fill="#D4EE68"/><path d="M-64,-296 Q0,-316 64,-296" fill="none" stroke="#EE2A6B" stroke-width="14"/><circle cy="-396" r="18" fill="${PAPERC}" stroke="none"/><path d="M-128,-140 Q0,-116 128,-140" fill="none" stroke="${PAPERC}" stroke-width="34"/><path d="M-128,-140 Q0,-116 128,-140" fill="none" stroke="#EE2A6B" stroke-width="24"/><path d="M70,-128 q${f(10+6*sin(t*4))},40 0,74" fill="none" stroke="#EE2A6B" stroke-width="22" stroke-linecap="round"/></g>`},
 {n:'cape',u:t=>`<path d="M-112,-200 L112,-200 L${f(200+14*sin(t*5))},${f(-70+10*sin(t*6))} Q0,${f(-30+12*sin(t*4))} ${f(-200+14*sin(t*5+1))},${f(-70+10*sin(t*6+2))}Z" fill="#EE2A6B" stroke="${PAPERC}" stroke-width="6" stroke-linejoin="round"/>`,o:()=>`<path d="M0,-128 l14,24 28,4 -20,20 5,28 -27,-13 -27,13 5,-28 -20,-20 28,-4Z" transform="translate(0,6) scale(.8)" fill="#D4EE68" stroke="${PAPERC}" stroke-width="6" stroke-linejoin="round"/>`},
 {n:'chef hat',o:()=>`<g stroke="${PAPERC}" stroke-width="5" fill="${PAPERC}"><circle cx="-30" cy="-424" r="30"/><circle cx="30" cy="-424" r="30"/><circle cy="-444" r="34"/><rect x="-40" y="-410" width="80" height="50" rx="6"/><path d="M-40,-372 h80" stroke="#141A5B" stroke-width="5"/></g>`},
 {n:'party hat',o:()=>`<g stroke-linejoin="round"><path d="M-44,-340 L0,-470 L44,-340 Q0,-356 -44,-340Z" fill="#D4EE68" stroke="${PAPERC}" stroke-width="6"/><path d="M-30,-382 Q0,-394 30,-382 M-16,-424 Q0,-430 16,-424" fill="none" stroke="#EE2A6B" stroke-width="12"/><circle cy="-474" r="15" fill="#EE2A6B" stroke="${PAPERC}" stroke-width="5"/></g>`},
 {n:'headband',o:t=>band(1,t)}];
TILES.dress=function(t){const D=1.7,u=t%(D*OUT.length),i=floor(u/D),v=u-i*D,O=OUT[i],kp=sg(v,0,.18)*(1-sg(v,D-.15,D)),hop=v<.3?sin(PI*v/.3):0,w=sin(t*3),S=.7;let o='';
 if(v<.3)o+=`<circle cx="240" cy="${GY-S*240}" r="${f(60+v*500)}" fill="none" stroke="${PAPERC}" stroke-width="5" opacity="${f(1-v/.3)}"/>`;
 const wrap=s=>s?`<g transform="translate(0,-240) scale(${f(kp)}) translate(0,240)">${s}</g>`:'';
 return o+H(t,{s:S,y:GY-26*hop,L:lp(P2.hipL,A.outL,.5+.5*sin(t*2+i)),R:mir(P2.hipL),frontR:true,over:wrap(O.o?O.o(t):''),under:wrap(O.u?O.u(t):''),rot:5*w,sway:2.5*w,mouth:'big',bl:8,br:8,squish:-.3*hop+.4*ringd(v,.3,15)})};