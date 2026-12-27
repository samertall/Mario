import * as T from 'three';
import './style.css';
import { CanvasRenderer } from './fallback.js';
const $=id=>document.getElementById(id), scene=new T.Scene(), camera=new T.PerspectiveCamera(54,innerWidth/innerHeight,.1,250);
let renderer;
try { const canvas=document.createElement('canvas'),context=canvas.getContext('webgl2',{antialias:true,powerPreference:'high-performance'});if(!context)throw Error();renderer=new T.WebGLRenderer({canvas,context}); } catch { renderer=new CanvasRenderer(); document.documentElement.dataset.renderer='compatible'; }
renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;$('world').append(renderer.domElement);
scene.background=new T.Color('#b6c8b7');scene.fog=new T.FogExp2('#b6c8b7',.018);
scene.add(new T.HemisphereLight('#fff9ec','#405451',2.2));
const sun=new T.DirectionalLight('#ffe3a8',3.3);scene.add(sun);scene.add(sun.target);sun.position.set(-11,21,10);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-22,right:22,top:18,bottom:-18,near:1,far:65});sun.shadow.bias=-.0002;sun.shadow.normalBias=.035;
const world=new T.Group();scene.add(world);
let seed=9;function rand(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}const rr=(a,b)=>a+(b-a)*rand();
const mat=(c,rough=.85,metal=0)=>new T.MeshStandardMaterial({color:c,roughness:rough,metalness:metal});
const gold=mat('#d6aa52',.28,.6), dark=mat('#1c302d',.5,.4), ivory=mat('#dfdbbf',.55,.15), visor=new T.MeshStandardMaterial({color:'#133c43',roughness:.18,metalness:.6,emissive:'#5ed6c4',emissiveIntensity:.3});
const crystalMat=new T.MeshStandardMaterial({color:'#f9e38c',emissive:'#ffbc3d',emissiveIntensity:1.55,roughness:.27,metalness:.4});
const crystalGeo=new T.OctahedronGeometry(.34,0), boxGeo=new T.BoxGeometry(1,1,1), sphereGeo=new T.SphereGeometry(1,16,12), treeGeo=new T.IcosahedronGeometry(1,1);
function mesh(geo,material,parent,x,y,z,sx=1,sy=sx,sz=sx,shadow=true){const m=new T.Mesh(geo,material);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=shadow;m.receiveShadow=true;parent.add(m);return m}
function box(parent,material,x,y,z,sx,sy,sz){return mesh(boxGeo,material,parent,x,y,z,sx,sy,sz)}
const levels=[
 {name:'The Verdant Reach',sky:'#8ccfe5',fog:'#c9e6e7',grass:'#67a958',rock:'#435366',leaf:'#186453',heights:[0,.35,1,.65,1.5,.9,1.6,1.1],gaps:[2,2.1,2.5,2.2,2.8,2.5,2.2]},
 {name:'The Amber Expanse',sky:'#d5b29b',fog:'#dbbba5',grass:'#b89050',rock:'#8e7765',leaf:'#9d6c39',heights:[0,.7,1.4,.4,1.7,.85,1.65,2.1],gaps:[2.4,2.5,2.8,2.7,3,2.8,2.7]},
 {name:'The Celestial Vault',sky:'#9aadc6',fog:'#a7bacd',grass:'#789ca0',rock:'#515f7d',leaf:'#496b78',heights:[0,.9,1.5,.9,2,1.25,2.2,2.6],gaps:[2.6,2.7,3,2.9,3.2,2.9,3.1]}
];
const player=new T.Group();scene.add(player);
const scarf=mat('#ff7617');
box(player,scarf,0,1.035,0,.57,.125,.63);
const tail=box(player,scarf,-.54,1,.15,.72,.11,.19);
tail.rotation.z=.18;
const torso=mesh(new T.CapsuleGeometry(.29,.33,5,12),ivory,player,0,.78,0,1.08,1,1);
box(player,dark,0,.55,0,.48,.12,.43);box(player,gold,0,.67,.26,.23,.13,.06);
mesh(sphereGeo,ivory,player,0,1.25,0,.35,.36,.33);mesh(sphereGeo,visor,player,.16,1.27,0,.26,.18,.3);
mesh(sphereGeo,gold,player,-.03,1.27,.31,.12,.13,.05);mesh(sphereGeo,gold,player,-.03,1.27,-.31,.12,.13,.05);
box(player,dark,-.31,.85,0,.22,.48,.43);box(player,gold,-.43,.86,0,.06,.33,.32);
const limbs=[];for(const z of [-.24,.24]){const leg=new T.Group();leg.position.set(0,.52,z);player.add(leg);mesh(new T.CapsuleGeometry(.105,.18,4,8),dark,leg,0,-.17,0);box(leg,ivory,.07,-.41,0,.31,.15,.23);limbs.push(leg)}for(const z of [-.36,.36]){const arm=new T.Group();arm.position.set(0,.93,z);player.add(arm);mesh(new T.CapsuleGeometry(.092,.24,4,8),gold,arm,0,-.18,0);mesh(sphereGeo,dark,arm,.02,-.35,0,.13,.14,.12);limbs.push(arm)}
let platforms=[],shards=[],hazards=[],gate,checkpointMesh,level=0,mode='intro',health=3,count=0,total=0,totalCollected=0,checkpoint=0,elapsed=0,finishX=0;let position=new T.Vector3(),velocity=new T.Vector3(),grounded=false,jumps=0,dashTime=0,dashReady=true,invulnerable=0,facing=1,pressed=new Set(),keys=new Set(),toastTimer;
const camTarget=new T.Vector3(), desiredCam=new T.Vector3();
function makeIsland(p,i,gr,rock,leaf){const g=new T.Group();world.add(g);let {x,y,w,d}=p;
box(g,gr,x,y-.22,0,w,.44,d);
const under=mesh(new T.CylinderGeometry(.87,.34,1,7,1),rock,g,x,y-1.6,0,w*.58,2.7,d*.6);under.rotation.y=.18;
for(let j=0;j<Math.ceil(w*2);j++){const rx=x+rr(-w*.48,w*.48),rz=(rand()>.5?1:-1)*rr(d*.43,d*.54);const r=mesh(treeGeo,rock,g,rx,y-rr(.45,1.25),rz,rr(.45,1.15),rr(.6,1.5),rr(.4,.8));r.rotation.set(rr(-.3,.3),rr(0,6),rr(-.3,.3))}
for(let j=0;j<Math.floor(w*3);j++){const xx=x+rr(-w*.46,w*.46),zz=rr(-d*.47,d*.47);const m=mesh(boxGeo,gr,g,xx,y+.025,zz,rr(.1,.3),rr(.07,.16),rr(.1,.3),false);m.rotation.y=rr(0,6)}
if(i%2===0){for(let j=0;j<2;j++){const xx=x+rr(-w*.32,w*.32),zz=-d*.35;mesh(new T.CylinderGeometry(.075,.15,1.5,6),mat('#64513a'),g,xx,y+.75,zz);for(let n=0;n<3;n++)mesh(treeGeo,leaf,g,xx+rr(-.48,.48),y+1.6+n*.3,zz+rr(-.25,.25),rr(.6,.95),rr(.65,.94),rr(.6,.85))}}
if(i%2===1){const stone=mat('#c5c6ae');for(const off of [-1,1]){box(g,stone,x+off*.9,y+.68,-d*.37,.5,1.36,.55);box(g,stone,x+off*.9,y+1.39,-d*.37,.7,.15,.66)}box(g,stone,x,y+1.58,-d*.37,2.6,.24,.68)}
for(let j=0;j<8;j++){const xx=x+rr(-w*.48,w*.48),zz=rr(-d*.47,d*.47);for(let k=0;k<3;k++){let blade=mesh(new T.ConeGeometry(.045,.28,3),leaf,g,xx+rr(-.09,.09),y+.13,zz+rr(-.09,.09),1,rr(.5,1.3),1,false);blade.rotation.z=rr(-.5,.5)}}
}
function build(n){
 const oldMats=new Set(),oldGeos=new Set();
 world.traverse(o=>{if(!o.isMesh)return;
 if(![dark,gold,ivory,visor,crystalMat].includes(o.material))oldMats.add(o.material);
 if(![crystalGeo,boxGeo,sphereGeo,treeGeo].includes(o.geometry))oldGeos.add(o.geometry)});
 for(const asset of [...oldMats,...oldGeos])asset.dispose();
 world.clear();invulnerable=dashTime=0;facing=1;player.visible=true;
 platforms=[];shards=[];hazards=[];seed=90+n*317;const L=levels[n];scene.background.set(L.sky);scene.fog.color.set(L.fog);const gr=mat(L.grass),rock=mat(L.rock),leaf=mat(L.leaf);const stone=mat('#c4bcb0');let x=0;
for(let i=0;i<8;i++){let w=i===0?10:i===7?11:rr(5.5,8);if(i>0){const prev=platforms[i-1];x=prev.x+prev.w/2+L.gaps[i-1]+w/2}let p={x,w,y:L.heights[i],d:i===0?6.5:5.7};platforms.push(p);makeIsland(p,i,gr,rock,leaf);
for(let j=0;j<(i===0?2:3);j++){const m=mesh(crystalGeo,crystalMat,world,x-w*.26+j*w*.25,p.y+.9, j===2?-1.4:j===1?1.1:0,1.15,1.45,1.15);shards.push({m,y:m.position.y,t:rr(0,6),taken:false})}
if(i>0&&i!==4&&i<7){const h=new T.Group();world.add(h);mesh(treeGeo,dark,h,0,0,0,.32,.32,.32);mesh(sphereGeo,crystalMat,h,.18,0,0,.1,.1,.1);const ring=mesh(new T.TorusGeometry(.45,.045,7,24),gold,h,0,0,0);ring.rotation.x=Math.PI/2;hazards.push({m:h,x:p.x,y:p.y+.52,phase:rr(0,6)})}
}
const cp=platforms[4];checkpointMesh=new T.Group();world.add(checkpointMesh);box(checkpointMesh,stone,cp.x,cp.y+.12,2,.8,.24,.75);mesh(new T.CylinderGeometry(.07,.1,1.2,8),gold,checkpointMesh,cp.x,cp.y+.8,2);mesh(crystalGeo,crystalMat,checkpointMesh,cp.x,cp.y+1.45,2,.68);
const end=platforms.at(-1);finishX=end.x+end.w*.23;gate=new T.Group();world.add(gate);gate.position.set(finishX,end.y,0);box(gate,stone,0,.13,0,1.65,.26,2.2);for(let z of [-.9,.9]){box(gate,stone,0,1.28,z,.48,2.4,.43);box(gate,gold,0,2.35,z,.6,.18,.6)}const portal=mesh(new T.TorusGeometry(.95,.11,10,40),gold,gate,0,1.55,0);portal.rotation.y=Math.PI/2;const core=mesh(new T.IcosahedronGeometry(.5,1),crystalMat,gate,0,1.55,0,.5,1.1,1.1);core.name='core';
for(let i=0;i<42;i++){let xx=rr(-30,finishX+65),zz=rr(-67,-10),yy=rr(-11,-1);const far=mesh(new T.ConeGeometry(1,1,5),mat(new T.Color(L.rock).lerp(new T.Color(L.fog),rr(.28,.65))),world,xx,yy,zz,rr(2,7),rr(6,23),rr(2,7),false);far.rotation.y=rr(0,6)}
const cloudMat=new T.MeshStandardMaterial({color:'#f4e9d8',roughness:1,transparent:true,opacity:.67,depthWrite:false});for(let i=0;i<38;i++){const xx=rr(-30,finishX+40),zz=rr(-35,14),yy=rr(-9,-5);for(let j=0;j<3;j++)mesh(sphereGeo,cloudMat,world,xx+j*1.6,yy+rr(-.4,.5),zz,rr(2,4),rr(.6,1.6),rr(1.7,3.6),false)}
total=shards.length;count=0;checkpoint=0;position.set(-3.9,levels[n].heights[0],0);velocity.set(0,0,0);grounded=true;jumps=0;dashReady=true;player.rotation.y=0;player.position.copy(position);camTarget.copy(position).add(new T.Vector3(3,.8,0));camera.position.copy(camTarget).add(new T.Vector3(-3,6.8,13.8));updateHUD();}
const icons={
 play:'<path fill="currentColor" d="M6 4L20 12 6 20Z"/>',
 map:'<path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6 3V6"/>',
 pad:'<path d="M7 5h10c3 0 4 4 5 11 0 4-3 4-5 1l-1-2H8l-1 2c-2 3-5 3-5-1C3 9 4 5 7 5Z M6 10h4m-2-2v4m7-1h.3m2-2h.3"/>',
 pause:'<path stroke-width="4" d="M8 5v14M16 5v14"/>',
 full:'<path d="M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5"/>',
 exit:'<path d="M9 4v5H4m16 0h-5V4M4 15h5v5m6 0v-5h5"/>',
 close:'<path d="M6 6l12 12M6 18 18 6"/>',
 timer:'<circle cx="12" cy="13.5" r="8"/><path d="M10 2h4m-2 8v4l2 1m4-8 2-2"/>',
 heart:'<path fill="currentColor" d="M12 21 3 12C-2 4 7 0 12 6 17 0 26 4 21 12Z"/>',
 dash:'<path d="m5 5 7 7-7 7m8-14 7 7-7 7"/>',jump:'<path d="m5 12 7-7 7 7m-14 7 7-7 7 7"/>'
};
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+icons[k]+'</svg>';
document.querySelectorAll('[data-i]').forEach(el=>el.innerHTML=icon(el.dataset.i));
for(let i=0;i<36;i++){
 const mote=document.createElement('i');
 mote.style.cssText='left:'+Math.random()*100+'%;top:'+Math.random()*110+'%;animation-delay:-'+Math.random()*10+'s';
 $('motes').append(mote);
}
let practice=false,closeAction,previousFocus;
const dialog=$('dialog');
const clock=s=>[Math.floor(s/60),Math.floor(s%60)].map(n=>String(n).padStart(2,'0')).join(':');
function showRecord(){
 try{const best=Number(localStorage.getItem('aurelBest'));$('record').hidden=!best;$('record').textContent='Best time  ·  '+clock(best)}catch{}
}
function clearInput(){keys.clear();pressed.clear()}
function hidePanel(){dialog.close();clearInput();previousFocus?.focus({preventScroll:true})}
function home(){
 mode='intro';hidePanel();$('app').classList.remove('playing');$('intro').hidden=false;
 $('hud').hidden=$('touch').hidden=true;$('toast').classList.remove('visible');showRecord();$('start').focus();
}
function start(n=0,training=false){
 level=n;practice=training;health=3;elapsed=totalCollected=0;build(n);setPlaying()
}
function setPlaying(){
 hidePanel();mode='playing';$('app').classList.add('playing');$('intro').hidden=true;
 $('hud').hidden=$('touch').hidden=false;document.activeElement?.blur();last=performance.now();
}
function toast(message){
 $('toast').textContent=message;$('toast').classList.add('visible');clearTimeout(toastTimer);
 toastTimer=setTimeout(()=>$('toast').classList.remove('visible'),1600)
}
function updateHUD(){
 const set=(id,v)=>{if($(id).textContent!==v)$(id).textContent=v};
 set('chapter',(practice?'Practice':'Chapter')+' 0'+(level+1)+' / 03');set('levelname',levels[level].name);
 set('crystals',count+' / '+total);set('time',clock(elapsed));
 set('goal',count<3?'Collect '+(3-count)+(count?' more':'')+' shard'+(count===2?'':'s'):'Reach the beacon →');
 if(Number($('health').dataset.hp)!==health){
 $('health').dataset.hp=health;$('health').innerHTML=Array.from({length:3},(_,i)=>'<span style="opacity:'+(i<health?1:.22)+'">'+icon('heart')+'</span>').join('');
 $('health').setAttribute('aria-label',health+' of 3 lives')}
 $('dash').classList.toggle('spent',!dashReady);
 $('progress').style.width=Math.max(0,Math.min(100,(position.x+3.9)/(finishX+3.9)*100))+'%';
}
function panel(state,title,desc,action,cb,back){
 if(!dialog.open)previousFocus=document.activeElement;
 mode=state;clearInput();closeAction=back;$('toast').classList.remove('visible');
 $('dialogTitle').textContent=title;$('dialogText').textContent=desc;
 $('dialogKicker').textContent=state==='paused'?levels[level].name:'Skybound Trials';
 $('dialogAction').textContent=action;$('dialogAction').onclick=cb;$('close').hidden=!back;
 $('controlsList').hidden=state!=='help';$('routes').hidden=state!=='routes';
 $('restart').hidden=state!=='paused';$('restart').textContent=practice?'Restart chapter':'Restart adventure';
 $('home').hidden=['help','routes'].includes(state);
 if(!dialog.open)dialog.showModal();
 (state==='routes'?$('routes').firstElementChild:$('dialogAction')).focus({preventScroll:true});
 dialog.scrollTop=0
}
function help(){
 const back=mode==='playing'?setPlaying:()=>{mode='intro';hidePanel()};
 panel('help','How to play','Collect three golden shards in each chapter, then reach the ring at the far end of the islands.','Got it',back,back)
}
function pause(){
 if(mode==='playing')panel('paused','Paused',clock(elapsed)+'   ·   '+count+' of '+total+' shards','Resume',setPlaying,setPlaying)
}
function retry(){practice?start(level,true):start()}
function gameOver(){panel('dead','Signal lost','You collected '+totalCollected+' shards in '+clock(elapsed)+'.','Try again',retry)}
function finish(){
 if(count<3){toast('Collect 3 shards to open the beacon');position.x-=1.5;return}
 const recap=count+' of '+total+' shards   ·   '+clock(elapsed);
 if(practice){panel('complete','Practice complete',recap,'Replay chapter',retry);return}
 if(level<2){panel('complete','Beacon restored',recap+' elapsed. Next up, '+levels[level+1].name+'.','Next chapter',()=>{health=3;build(++level);setPlaying()});return}
 let record='';
 try{const best=Number(localStorage.getItem('aurelBest'));if(!best||elapsed<best){localStorage.setItem('aurelBest',elapsed);record=' New personal best!'}}catch{}
 panel('won','Skybound legend','All three beacons restored. '+totalCollected+' shards in '+clock(elapsed)+'.'+record,'Play again',()=>start())
}
$('chapters').onclick=()=>{
 const back=()=>{mode='intro';hidePanel()};
 panel('routes','Choose chapter','Practice any chapter. Only full adventures count toward your best time.','Back',back,back)
};
levels.forEach((l,i)=>{const b=document.createElement('button');b.innerHTML='<b>0'+(i+1)+'</b>'+l.name+'<span>→</span>';b.onclick=()=>start(i,true);$('routes').append(b)});
$('start').onclick=()=>start();$('help').onclick=$('introHelp').onclick=help;
$('restart').onclick=retry;$('pause').onclick=pause;$('close').onclick=()=>closeAction?.();$('home').onclick=home;
dialog.oncancel=e=>{e.preventDefault();closeAction?.()};
$('full').hidden=!document.fullscreenEnabled;
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{toast('Fullscreen is unavailable')}};
document.onfullscreenchange=()=>{const out=!!document.fullscreenElement;$('full').innerHTML=icon(out?'exit':'full');$('full').ariaLabel=$('full').title=out?'Exit fullscreen':'Fullscreen'};
window.addEventListener('keydown',e=>{
 if(mode!=='playing'||e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.code==='Escape'){e.preventDefault();if(!e.repeat)pause();return}
 if(e.target instanceof HTMLButtonElement&&e.code==='Space')return;
 if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','ShiftLeft','ShiftRight'].includes(e.code))e.preventDefault();
 if(!keys.has(e.code)&&!e.repeat)pressed.add(e.code);keys.add(e.code)
});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',()=>{clearInput();pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
document.querySelectorAll('[data-key]').forEach(b=>{
 b.addEventListener('pointerdown',e=>{if(mode!=='playing')return;e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(b.dataset.key);pressed.add(b.dataset.key)});
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>keys.delete(b.dataset.key))
});
showRecord();
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
function physics(dt,t){elapsed+=dt;invulnerable=Math.max(0,invulnerable-dt);const input=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0),zinput=(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-(keys.has('KeyW')||keys.has('ArrowUp')?1:0);
if(input)facing=input;if(pressed.has('Space')&&(grounded||jumps<2)){velocity.y=grounded?9.6:8.2;jumps++;grounded=false}
if((pressed.has('ShiftLeft')||pressed.has('ShiftRight'))&&dashReady){dashTime=.19;dashReady=false;velocity.y=Math.max(velocity.y,1.3)}
if(dashTime>0){dashTime-=dt;velocity.x=facing*17;velocity.y=Math.max(velocity.y,-.35)}else velocity.x=T.MathUtils.lerp(velocity.x,input*7.5,Math.min(1,dt*11));
velocity.z=T.MathUtils.lerp(velocity.z,zinput*4.8,Math.min(1,dt*12));const oldY=position.y;velocity.y-=22*dt;position.addScaledVector(velocity,dt);position.x=Math.max(-4.75,position.x);grounded=false;for(let i=0;i<platforms.length;i++){const p=platforms[i];if(position.x>p.x-p.w/2-.16&&position.x<p.x+p.w/2+.16&&Math.abs(position.z)<p.d/2+.09&&oldY>=p.y-.055&&position.y<=p.y&&velocity.y<=0){position.y=p.y;velocity.y=0;grounded=true;jumps=0;dashReady=true;if(i>=4&&checkpoint===0){checkpoint=4;toast('Checkpoint activated')}}}
if(!grounded&&jumps===0&&velocity.y<0)jumps=1;
if(position.y<-8){invulnerable=0;hurt('Fell through the clouds');return}
for(const s of shards){if(!s.taken&&Math.abs(s.m.position.x-position.x)<.72&&Math.abs(s.m.position.z-position.z)<.72&&Math.abs(s.m.position.y-position.y-.75)<1){s.taken=true;s.m.visible=false;count++;totalCollected++;if(count===3)toast('Beacon unlocked!')}}
for(const h of hazards){h.m.position.set(h.x+Math.sin(t*1.5+h.phase)*1.25,h.y+.13*Math.sin(t*3+h.phase),Math.cos(t*1.4+h.phase)*1.6);if(h.m.position.distanceTo(new T.Vector3(position.x,position.y+.55,position.z))<.65)hurt('Guardian contact')}
if(mode!=='playing')return; if(position.x>=finishX-.5&&Math.abs(position.z)<1.2&&position.y>platforms.at(-1).y-.3&&position.y<platforms.at(-1).y+3)finish();
player.position.copy(position);player.rotation.y=T.MathUtils.lerp(player.rotation.y,facing===1?0:Math.PI,Math.min(1,dt*12));player.visible=invulnerable===0||Math.floor(invulnerable*12)%2===0;const stride=grounded?Math.sin(t*13)*Math.min(1,Math.abs(velocity.x)/5)*.8:0.35;limbs.forEach((m,i)=>m.rotation.z=stride*(i%2===0?1:-1)*(i<2?1:-1));
sun.position.set(position.x-11,21,10);sun.target.position.set(position.x+4,0,0);updateHUD();}

let last=performance.now();
function animate(now){
 requestAnimationFrame(animate);
 if(mode!=='playing')return;
 if(now<=last)return;const dt=Math.min(.05,(now-last)/1000);last=now;
 const t=elapsed;
 for(const s of shards)if(!s.taken){s.m.rotation.y=t*1.8+s.t;s.m.position.y=s.y+Math.sin(t*2.7+s.t)*.13}
 const core=gate.getObjectByName('core');core.rotation.x=t*.7;core.rotation.z=t*.4;
 tail.rotation.z=.15+Math.sin(t*8)*.13;
 physics(dt,t);
 const portrait=camera.aspect<.9;
 const zoom=portrait?Math.min(2.05,.88/camera.aspect):1;
 camTarget.lerp(new T.Vector3(position.x+(portrait?3.4:3),Math.max(position.y*.5,.1)+1,position.z*.4),1-Math.exp(-dt*6));
 desiredCam.set(-3.4,6.8,12.3).multiplyScalar(zoom).add(camTarget);
 camera.position.lerp(desiredCam,1-Math.exp(-dt*7));camera.lookAt(camTarget);
 pressed.clear();renderer.render(scene,camera)
}
requestAnimationFrame(animate);
function hurt(reason){
 if(invulnerable>0||mode!=='playing')return;
 health--;updateHUD();
 if(health<=0){gameOver();return}
 invulnerable=1.5;
 const p=platforms[checkpoint];
 position.set(p.x-p.w*.23,p.y+.12,0);velocity.set(0,0,0);
 grounded=false;jumps=0;dashReady=true;dashTime=0;
 toast(reason+' · Back at '+(checkpoint?'checkpoint':'start'))
}
