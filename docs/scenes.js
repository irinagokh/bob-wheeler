/* WHICH SCENES GO ON THE CUBE, and how they join up.
   Every scene starts and ends in the same resting pose, so any scene can follow any other without a jump.
   kind: rest = nothing to report · work = one of the five signals · special = the unlocked move · life = its own life
   from/to = seconds inside the drawing · loop = repeats until something else happens */
const REST={};
TILES.rest=t=>{const T=6,w=2*PI/T,gl=win(t,2.2,4.4,.3);return H(t,{lean:1.6*sin(w*t),sway:2.2*sin(w*2*t),squish:.12*sin(w*3*t),g:.95*gl,look:[8*sin((t-2.2)*2.85)*gl,-1],bl:gl>.3?7*gl:null})};
/* asked: straight up to the glass */
TILES.asked=t=>scene(5.7+t);
/* went wrong: the fire, then reborn */
TILES.wrong=t=>t<6.6?TILES.fire(1.1+t):TILES.reborn(t-6.6);
/* walking on snow: leaves on the left, comes back on the right, freezes when it notices you */
const flakes=t=>{let o='';for(let i=0;i<22;i++){const v=((t*.1*(1+i%3*.35)+i*.37)%1);o+=`<circle cx="${f((i*97%480)+12*sin(t+i))}" cy="${f(v*520-20)}" r="${f(3+i%3*1.6)}" fill="${PAPERC}"/>`}return o+`<path d="M0,466 H480" stroke="${PAPERC}" stroke-width="7" stroke-linecap="round"/>`};
TILES.snowwalk=t=>TILES.tiptoe(3+t)+flakes(t);
TILES.passing=t=>TILES.rollin(1.7+t);
/* running from danger: the cave bat is after it. Out on the left, back in from the right, twice */
const bat=(x,y,t,s)=>{const fp=sin(t*22);return`<g transform="translate(${f(x)},${f(y)}) scale(${s})" stroke="${PAPERC}" stroke-width="3" stroke-linejoin="round" fill="#EE2A6B"><path d="M-10,0 L-46,${f(-22*fp)} L-34,${f(8-8*fp)} L-22,${f(-4*fp)} L-12,10Z"/><path d="M10,0 L46,${f(-22*fp)} L34,${f(8-8*fp)} L22,${f(-4*fp)} L12,10Z"/><circle r="14"/><circle cx="-5" cy="-3" r="3" fill="${PAPERC}" stroke="none"/><circle cx="5" cy="-3" r="3" fill="${PAPERC}" stroke="none"/></g>`};
TILES.run=t=>{const kF=win(t,.1,1,.15),go=max(0,t-.9),V=430,L0=850,d=V*go,x0=240-d,end=2*L0/V,x=t<.9?240:go>=end?240:((x0+185)%L0+L0)%L0-185,on=t>.9&&go<end,ph=sin(t*24),bx=t<.9?lerp(620,430,sg(t,.1,.9)):x+190,gone=go>=end-.35;
 const L=P2.sneakL.map(q=>[...q]),R=mir(P2.sneakL);L[3][1]+=26*ph;R[3][1]-=26*ph;
 const done=go>=end?sg(go,end,end+.3):0,k=on?1:0,b=gone?'':bat(bx,150+16*sin(t*7),t,1.9);
 return b+H(t,{x,y:GY-(on?10*abs(ph):0),L:lp(A.restL,L,max(kF,k)*(1-done)),R:lp(A.restR,R,max(kF,k)*(1-done)),g:1.2*max(kF,k)*(1-done),look:[8,-5],bl:kF+k>.4?12:null,br:kF+k>.4?12:null,worry:1,mouth:kF+k>.4?'o':'smile',lean:-9*k*(1-done),sway:9*k,squish:-.1*k+.5*ringd(go,end,14)})};
const SCENES=[
 {name:'rest',     kind:'rest',   tile:'rest',    to:6, loop:true, in:0,out:0, title:'Resting'},
 {name:'asked',    kind:'work',   tile:'asked',   to:1.75, title:'1. You asked', means:'I heard you'},
 {name:'working',  kind:'work',   tile:'clock',   to:8, loop:true, title:'2. Working', means:'I am on it'},
 {name:'needs-you',kind:'work',   tile:'knock',   to:4, loop:true, title:'3. It needs you', means:'I have a question for you'},
 {name:'done',     kind:'work',   tile:'done',    to:4.6, title:'4. Done', means:'Finished, come and look'},
 {name:'big-done', kind:'work',   tile:'bigdone', to:9.4, title:'4, but big', means:'Something big is finished'},
 {name:'wrong',    kind:'work',   tile:'wrong',   to:13.4, title:'5. Something went wrong', means:'That did not work, starting again'},
 {name:'special',  kind:'special',tile:'secret',  to:7.8, title:'The special move', means:'Unlocked: you conquered something'},
 {name:'hero',     kind:'life',   tile:'hero',    to:8.4, title:'Being an action hero'},
 {name:'snorkel',  kind:'life',   tile:'snorkel', to:10, title:'Snorkelling'},
 {name:'dress-up', kind:'life',   tile:'dress',   to:10.15, title:'Dressing up'},
 {name:'cave',     kind:'life',   tile:'cave',    to:10, title:'The deep cave'},
 {name:'snow-walk',kind:'life',   tile:'snowwalk',to:6, title:'Walking on snow'},
 {name:'balloon',  kind:'life',   tile:'balloon', to:8.9, title:'A balloon ride'},
 {name:'annoyed',  kind:'life',   tile:'crossed', to:5.4, title:'Annoyed with you'},
 {name:'stars',    kind:'life',   tile:'stars',   to:7.95, title:'A wish on a shooting star'},
 {name:'run',      kind:'life',   tile:'run',     to:5.3, title:'Running from danger'},
 {name:'snow',     kind:'life',   tile:'snow',    to:6.9, title:'Playing in the snow'},
 {name:'rain',     kind:'life',   tile:'lookout', to:5, title:'Out in the rain'},
 {name:'heart',    kind:'life',   tile:'love',    to:5, title:'Sending you a heart'},
 {name:'proud',    kind:'life',   tile:'hips',    to:5.2, title:'Pleased with itself'},
 {name:'passing',  kind:'life',   tile:'passing', to:5, title:'Just passing'}];
