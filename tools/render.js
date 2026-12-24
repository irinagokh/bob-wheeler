// Draws every scene as 240x240 pictures (the cube's screen) into <out>/<part>/0000.png
// use: node render.js <out> [worker] [workers] [only,these]
const {chromium}=require(require('child_process').execSync('npm root -g').toString().trim()+'/playwright'),fs=require('fs'),path=require('path');
// grain: the crayon texture is left out here; the cube adds it itself (that saves two thirds of the space). Set GRAIN=1 to draw it in.
const [out,P=0,N=1,only]=process.argv.slice(2),art=f=>fs.readFileSync(path.join(__dirname,'../art',f),'utf8');
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'}),p=await b.newPage({viewport:{width:240,height:240}});
p.on('pageerror',e=>{console.log('ERR',e.message);process.exit(1)});
await p.setContent('<body style="margin:0;background:#000"><svg width="0" height="0" style="position:absolute"><defs id="defs"></defs></svg><svg id="S" viewBox="0 0 480 480" style="width:240px;height:240px;display:block"></svg></body>');
await p.addScriptTag({content:'{'+art('helper-drawing.js')+art('scenes.js')+art('film.js')+';window.SCENES=SCENES;window.PARTS=SCENES.flatMap(s=>parts(s).map(q=>({...q,scene:s.name})));window.show=(i,k)=>{POSE=null;document.getElementById("S").innerHTML=PARTS[i].p[k]();return POSE||[0,0]}}'});
if(!process.env.GRAIN)await p.evaluate(()=>document.getElementById('gr').innerHTML='');
const L=await p.evaluate(()=>PARTS.map(q=>({name:q.name,scene:q.scene,n:q.p.length})));
if(P==0){fs.mkdirSync(out,{recursive:true});fs.writeFileSync(out+'/parts.json',JSON.stringify({fps:24,parts:L,scenes:await p.evaluate(()=>SCENES)},null,1))}
const pose={};let c=0;for(let i=0;i<L.length;i++){if(only&&!only.split(',').includes(L[i].scene))continue;fs.mkdirSync(`${out}/${L[i].name}`,{recursive:true});for(let k=0;k<L[i].n;k++,c++){if(c%N!=P)continue;(pose[L[i].name]??={})[k]=await p.evaluate(([i,k])=>show(i,k),[i,k]);await p.screenshot({path:`${out}/${L[i].name}/${String(k).padStart(4,'0')}.png`})}}
fs.writeFileSync(`${out}/pose-${P}.json`,JSON.stringify(pose));console.log('done, worker',P);await b.close()})()
