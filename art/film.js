/* TURNS SCENES INTO PICTURES. A scene is: a short way in from the resting pose, the scene itself, a short way out.
   Looping scenes are two parts on the cube: name.in, then name (repeats). They end with the cube's quick fade */
const FPS=24, IN=.3;
const take=(fn,t)=>{CAP=[];const s=fn(t),c=CAP[0];CAP=null;return{s,t:c&&c[0],p:c&&c[1]}};
const NUM=['x','y','s','drop','sy','rot','lean','g','shut','ant','worry','sway','squish','mus','gL','gR','dy','gt'],DEF={x:240,y:GY,s:S0,sy:1};
const mixPts=(a,b,k)=>a.map((q,i)=>[lerp(q[0],b[i][0],k),lerp(q[1],b[i][1],k)]);
const props=(s,k)=>k<.02||!s?'':`<g opacity="${k.toFixed(2)}">${s.replace('\u0001','')}</g>`;
function blend(a,b,k){
 if(k<=0)return a.s.replace('\u0001',()=>a.p?H(a.t,a.p):'');if(k>=1)return blend(b,a,0);
 if(!a.p||!b.p)return blend(k<.5?a:b,a,0);
 const p={...(k<.5?a.p:b.p)};for(const n of NUM){const d=DEF[n]??0;p[n]=lerp(a.p[n]??d,b.p[n]??d,k)}
 p.L=lp(a.p.L||A.restL,b.p.L||A.restL,k);p.R=lp(a.p.R||A.restR,b.p.R||A.restR,k);p.look=[0,1].map(i=>lerp((a.p.look||[0,0])[i],(b.p.look||[0,0])[i],k));
 for(const n of['bl','br'])p[n]=(a.p[n]==null&&b.p[n]==null)?null:lerp(a.p[n]??0,b.p[n]??0,k);
 delete p.spin;const A1=outline(a.t,a.p),B1=outline(b.t,b.p);
 /* only the helper itself carries over; things around it fade out and in */
 return props(a.s,1-k*2)+H(0,p,[mixPts(A1[0],B1[0],k),mixPts(A1[1],B1[1],k)])+props(b.s,k*2-1)}
const restPose=()=>take(TILES.rest,0);
/* parts(scene) -> [{name, pictures:[fn]}] ; scene time of picture i is known, so sounds can be lined up */
function parts(s){const fn=TILES[s.tile],n=round(s.to*FPS),m=(s.in??IN)*FPS|0,o=(s.out??IN)*FPS|0,e=ease;
 const way=(from,to,c)=>[...Array(c)].map((_,i)=>()=>blend(from(),to(),e((i+1)/(c+1))));
 const first=()=>take(fn,0),last=()=>take(fn,(n-1)/FPS);
 const seam=round(.6*FPS);
 const body=[...Array(n)].map((_,i)=>()=>{const c=take(fn,i/FPS);
  if(!s.loop||i<n-seam||!c.p)return blend(c,c,0);
  /* loop seam: everything repeats by itself except the breathing outline, so ease that back to where it began */
  const k=e((i-n+seam)/seam),a=outline(c.t,c.p),b=outline(c.t-s.to,c.p);return c.s.replace('\u0001',()=>H(c.t,c.p,[mixPts(a[0],b[0],k),mixPts(a[1],b[1],k)]))});
 const wi=way(restPose,first,m),wo=way(last,restPose,o);
 return s.loop?[...(m?[{name:s.name+'.in',p:wi}]:[]),{name:s.name,p:body}]:[{name:s.name,p:[...wi,...body,...wo]}]}
