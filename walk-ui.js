(function(){
"use strict";
const $=id=>document.getElementById(id),clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),angleDiff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const renderer=WalkRenderer.create($('world'));
const qs=new URLSearchParams(location.search);
const preset=qs.get('unit');let floor=qs.has('floor')?clamp(Math.round(+qs.get('floor')||0),0,20):preset==='lobby'||preset==='arrival'?0:preset==='PH20'?20:preset?clamp(parseInt(preset,10)||11,1,20):11;
let world,cam={x:0,z:0,y:1.64,yaw:0,pitch:-.025},night=false,selectedRoom='',keys=new Set,joystick={x:0,y:0},path=[],pathGoal=null,last=performance.now(),lastDraw=0,lastState='',dirtyUntil=0,toastTimer,lookDir=0,active=false;
const floorGrid=$('floor-grid'),mapRooms=$('plan-rooms'),mapDot=$('map-dot'),roomList=$('rooms-list');
for(let n=20;n>=0;n--){let b=document.createElement('button');b.type='button';b.dataset.floor=n;b.setAttribute('aria-label',n===0?'Лобби, нулевой этаж':n===20?'Этаж 20, пентхаус':'Этаж '+n);b.setAttribute('aria-pressed','false');b.textContent=n===0?'G':n===20?'PH':String(n).padStart(2,'0');b.onclick=()=>loadFloor(n);floorGrid.append(b)}
const toast=(text)=>{let t=$('walk-toast');t.textContent=text;t.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('visible'),1900)};
function markDirty(){dirtyUntil=performance.now()+240}
function stop(){path=[];pathGoal=null;keys.clear();joyReset();lookDir=0}
function changeCamera(x,z,yaw=0){cam.x=x;cam.z=z;cam.yaw=yaw;cam.pitch=-.035;stop();markDirty();updateRoom(true)}
function saveLocation(){let u=new URL(location.href);u.searchParams.delete('unit');u.searchParams.set('floor',String(floor));history.replaceState(null,'',u)}
function loadFloor(n,initial=false){
floor=clamp(n,0,20);world=WalkWorld.build(floor);renderer.setWorld(world);const f=world.info;if($('photo-walk-link'))$('photo-walk-link').href='walk.html?floor='+floor;
document.title='Burj Al Waha — '+f.title+' · 3D';$('floor-number').textContent=floor===0?'G':floor===20?'PH20':String(floor).padStart(2,'0');$('floor-up').disabled=floor===20;$('floor-down').disabled=floor===0;
floorGrid.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.floor===floor)));
$('space-id').textContent=f.code+' · '+(floor===0?'ЛОББИ':'ЭТАЖ '+floor);
$('unit-code').textContent=f.code+' · '+(floor===0?'GRAND LOBBY':floor===20?'PENTHOUSE':floor>=16?'SKY RESIDENCE':'PRIVATE RESIDENCE');
$('unit-name').textContent=f.title;$('unit-description').textContent=f.description;$('unit-features').replaceChildren(...f.features.map(text=>{const s=document.createElement('span');s.textContent=text;return s}));
mapRooms.replaceChildren();roomList.replaceChildren();
for(const r of world.rooms){let a=document.createElement('button'),b=document.createElement('button');for(let el of [a,b]){el.type='button';el.dataset.room=r.id;el.textContent=r.name;el.setAttribute('aria-label','Перейти: '+r.name);el.onclick=()=>jumpTo(r)}
a.className='plan-room'+(r.type==='hall'?' corridor':'');a.style.left=(r.x1/world.width+.5)*100+'%';a.style.top=(r.z1/world.length+.5)*100+'%';a.style.width=(r.x2-r.x1)/world.width*100+'%';a.style.height=(r.z2-r.z1)/world.length*100+'%';mapRooms.append(a);roomList.append(b)}
const refs={0:'lobby',5:'5A',8:'8B',11:'11B',18:'18B',20:'PH20'};const near=floor<6?5:floor<10?8:floor<16?11:floor<20?18:20;
$('render-link').href='explore.html?unit='+(refs[floor]||refs[near]);$('render-link').innerHTML=refs[floor]?'Фотореалистичные визуализации <svg class="direction-icon" viewBox="0 0 24 24" width="1.2em" height="1.2em" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 19 19 5M9 5h10v10"/></svg>':'Референс визуализации похожего типа <svg class="direction-icon" viewBox="0 0 24 24" width="1.2em" height="1.2em" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 19 19 5M9 5h10v10"/></svg>';
const entry=world.rooms.find(r=>r.id===(floor===0?'hall':'living'));if(initial&&entry){changeCamera(...entry.spawn,entry.yaw)}else changeCamera(...world.nearest(...world.start),0);
saveLocation();renderer.render(cam);if(!initial)toast(floor===0?'Вы прибыли в лобби':'Этаж '+floor+' · '+f.title);
}
function roomAt(){return world.rooms.find(r=>cam.x>=r.x1-.025&&cam.x<=r.x2+.025&&cam.z>=r.z1-.025&&cam.z<=r.z2+.025)||world.rooms[0]}
function updateRoom(force=false){if(!world)return;const r=roomAt();if(force||r.id!==selectedRoom){selectedRoom=r.id;$('current-room').textContent=r.name;for(const b of [...mapRooms.children,...roomList.children]){b.classList.toggle('current',b.dataset.room===r.id);b.setAttribute('aria-current',b.dataset.room===r.id?'location':'false')}}
const left=mapRooms.offsetLeft+(cam.x/world.width+.5)*mapRooms.clientWidth;const top=mapRooms.offsetTop+(cam.z/world.length+.5)*mapRooms.clientHeight;mapDot.style.left=(left-4.5)+'px';mapDot.style.top=(top-4.5)+'px';mapDot.style.setProperty('--yaw',cam.yaw*180/Math.PI+'deg')
}
function jumpTo(r){changeCamera(...world.nearest(...r.spawn),r.yaw);toast(r.name);if(innerWidth<651){$('panel-toggle').setAttribute('aria-expanded','false');document.querySelector('.control-panel').classList.add('collapsed')}}
// Radius-aware movement, wall sliding, short path searches on a walkable grid.
function move(dx,dz){let ox=cam.x,oz=cam.z;if(world.inside(cam.x+dx,cam.z))cam.x+=dx;if(world.inside(cam.x,cam.z+dz))cam.z+=dz;return Math.hypot(cam.x-ox,cam.z-oz)}
function pathTo(x,z){
if(!world.inside(x,z))return null;
const sz=.27, nx=Math.ceil(world.width/sz),nz=Math.ceil(world.length/sz),originX=-world.width/2,originZ=-world.length/2,idx=(i,j)=>j*nx+i,grid=(x,z)=>[clamp(Math.round((x-originX)/sz),0,nx-1),clamp(Math.round((z-originZ)/sz),0,nz-1)],metric=(i,j)=>[originX+i*sz,originZ+j*sz],walkable=(i,j)=>i>=0&&i<nx&&j>=0&&j<nz&&world.inside(...metric(i,j));
function nearGrid(x,z){const [i,j]=grid(x,z);for(let r=0;r<4;r++)for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++)if(walkable(i+a,j+b))return[i+a,j+b];return null}
const a=nearGrid(cam.x,cam.z),b=nearGrid(x,z);if(!a||!b)return null;const start=idx(...a),goal=idx(...b),size=nx*nz;
const dist=new Float32Array(size).fill(Infinity),prev=new Int32Array(size).fill(-1),visited=new Uint8Array(size),todo=[start];dist[start]=0;
while(todo.length){let best=0,bscore=Infinity;for(let i=0;i<todo.length;i++){let p=todo[i],score=dist[p]+Math.hypot(p%nx-b[0],Math.floor(p/nx)-b[1]);if(score<bscore){best=i;bscore=score}}let k=todo.splice(best,1)[0];if(k===goal)break;if(visited[k])continue;visited[k]=1;let i=k%nx,j=Math.floor(k/nx);
for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){let u=i+di,v=j+dj;if(!walkable(u,v)||di&&dj&&(!walkable(i+di,j)||!walkable(i,j+dj)))continue;let kk=idx(u,v),d=dist[k]+Math.hypot(di,dj);if(d<dist[kk]){dist[kk]=d;prev[kk]=k;todo.push(kk)}}}
if(start!==goal&&prev[goal]<0)return null;let points=[[x,z]];for(let k=goal;k!==start&&k>=0;k=prev[k])points.push(metric(k%nx,Math.floor(k/nx)));points.push(metric(...a));points.reverse();
// Greedy straight-line reduction, validating clearance at regular intervals.
const clear=(a,b)=>{let l=Math.hypot(a[0]-b[0],a[1]-b[1]);for(let t=.06;t<l;t+=.10)if(!world.inside(a[0]+(b[0]-a[0])*t/l,a[1]+(b[1]-a[1])*t/l))return false;return true};
let result=[],from=[cam.x,cam.z];while(points.length){let i=points.length-1;while(i>0&&!clear(from,points[i]))i--;from=points[i];result.push(from);points.splice(0,i+1)}return result
}
function walkHere(x,z){if(!world.inside(x,z)){toast('Нажмите на свободный участок пола');return}const route=pathTo(x,z);if(!route){toast('Выберите свободный проход');return}path=route;pathGoal=[x,z];toast('Идём к выбранной точке')}
function joyReset(){joystick.x=joystick.y=0;$('joystick-handle').style.transform='translate(0px,0px)'}
const joy=$('joystick');let joyPointer=null;
function joyMove(e){let r=joy.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2,limit=r.width*.31,l=Math.hypot(dx,dy);if(l>limit){dx*=limit/l;dy*=limit/l}joystick.x=dx/limit;joystick.y=dy/limit;$('joystick-handle').style.transform='translate('+dx+'px,'+dy+'px)';path=[]}
joy.addEventListener('pointerdown',e=>{e.preventDefault();joyPointer=e.pointerId;joy.setPointerCapture(e.pointerId);joyMove(e)});joy.addEventListener('pointermove',e=>{if(joyPointer===e.pointerId)joyMove(e)});for(let event of ['pointerup','pointercancel','lostpointercapture'])joy.addEventListener(event,e=>{if(joyPointer===e.pointerId){joyPointer=null;joyReset()}});
let drag=null;
renderer.element.addEventListener('pointerdown',e=>{if(e.button!==undefined&&e.button!==0)return;e.preventDefault();renderer.element.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY,distance:0};path=[]});
renderer.element.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;let dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.distance+=Math.hypot(dx,dy);drag.x=e.clientX;drag.y=e.clientY;cam.yaw-=dx*.006;cam.pitch=clamp(cam.pitch+dy*.004,-1.12,1.12);markDirty()});
renderer.element.addEventListener('pointerup',e=>{if(!drag||drag.id!==e.pointerId)return;let dist=drag.distance;drag=null;if(dist<8){let r=renderer.element.getBoundingClientRect(),p=renderer.point(e.clientX-r.left,e.clientY-r.top,cam);if(p)walkHere(...p)}});renderer.element.addEventListener('pointercancel',()=>drag=null);
function heldLook(el,direction){el.addEventListener('pointerdown',e=>{e.preventDefault();el.setPointerCapture(e.pointerId);lookDir=direction;cam.yaw+=direction*.12;markDirty()});el.addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){cam.yaw+=direction*.12;markDirty()}});for(let t of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(t,()=>lookDir=0)}
heldLook($('look-left'),-1);heldLook($('look-right'),1);
const movementKeys=['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','ф','ц','ы','в'];
window.addEventListener('keydown',e=>{let k=e.key.toLowerCase();if(!active||!movementKeys.includes(k)||e.ctrlKey||e.metaKey||e.altKey)return;e.preventDefault();keys.add(k);path=[]});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',stop);document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
$('floor-up').onclick=()=>loadFloor(floor+1);$('floor-down').onclick=()=>loadFloor(floor-1);$('restart').onclick=()=>{changeCamera(...world.nearest(...world.start),0);toast('Вы у входа')};
$('light').onclick=()=>{night=!night;renderer.setNight(night);$('light').innerHTML=night?'<span>☾</span> Ночь':'<span>☀</span> День';$('light').setAttribute('aria-pressed',String(night));markDirty()};
$('fullscreen').onclick=async()=>{try{if(document.fullscreenElement){await document.exitFullscreen()}else if($('view').requestFullscreen){await $('view').requestFullscreen()}else{const p=document.querySelector('.control-panel');p.classList.toggle('collapsed');$('panel-toggle').setAttribute('aria-expanded',String(!p.classList.contains('collapsed')))}markDirty()}catch{toast('Полноэкранный режим недоступен')}};
$('panel-toggle').onclick=()=>{const p=document.querySelector('.control-panel'),collapsed=p.classList.toggle('collapsed');$('panel-toggle').setAttribute('aria-expanded',String(!collapsed));markDirty()};$('start').onclick=()=>{$('onboarding').hidden=true;active=true;markDirty();try{sessionStorage.setItem('walk-started','1')}catch{}};
try{if(sessionStorage.getItem('walk-started')){$('onboarding').hidden=true;active=true}}catch{}
if(matchMedia('(pointer:coarse)').matches)$('guide-input').textContent='Джойстик — ходьба · Свайп — обзор';
window.addEventListener('resize',()=>{markDirty();updateRoom(true)});
if('ResizeObserver'in window)new ResizeObserver(()=>{markDirty();updateRoom()}).observe($('view'));
$('render-mode').textContent=renderer.mode+' · 3D WALKTHROUGH · CONCEPT';
function animate(now){requestAnimationFrame(animate);if(!world||document.hidden){last=now;return}const dt=clamp((now-last)/1000,0,.065);last=now;let f=-joystick.y,r=joystick.x;if(keys.has('w')||keys.has('ц')||keys.has('arrowup'))f+=1;if(keys.has('s')||keys.has('ы')||keys.has('arrowdown'))f-=1;if(keys.has('d')||keys.has('в'))r+=1;if(keys.has('a')||keys.has('ф'))r-=1;
const turn=(keys.has('arrowright')?1:0)-(keys.has('arrowleft')?1:0)+lookDir;if(turn){cam.yaw+=turn*dt*1.6;markDirty()}
if(f||r){const l=Math.max(1,Math.hypot(f,r));move((Math.sin(cam.yaw)*f+Math.cos(cam.yaw)*r)*dt*2.35/l,(-Math.cos(cam.yaw)*f+Math.sin(cam.yaw)*r)*dt*2.35/l);markDirty()}
else if(path.length){let p=path[0],dx=p[0]-cam.x,dz=p[1]-cam.z,d=Math.hypot(dx,dz);if(d<.09){path.shift();if(!path.length)pathGoal=null}else{const goal=Math.atan2(dx,-dz);cam.yaw+=angleDiff(goal,cam.yaw)*Math.min(1,dt*4);let step=Math.min(d,dt*2.05);if(move(dx/d*step,dz/d*step)<step*.13){path=[];pathGoal=null;toast('Выберите другой проход')}}markDirty()}
const state=[cam.x,cam.z,cam.yaw,cam.pitch].map(n=>n.toFixed(3)).join(',');if(state!==lastState||now<dirtyUntil){if(now-lastDraw>(renderer.mode==='WebGL'?16:85)){renderer.render(cam,now);lastDraw=now;lastState=state;updateRoom()}}
}
loadFloor(floor,true);requestAnimationFrame(animate);
})();
