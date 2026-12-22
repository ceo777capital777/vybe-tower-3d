(function(){
"use strict";
const $=id=>document.getElementById(id),clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),PI=Math.PI,TAU=PI*2;
const renderer=PanoRenderer.create($('pano-canvas'));
const params=new URLSearchParams(location.search),preset=params.get('unit');
let floor=params.has('floor')?clamp(Math.round(+params.get('floor')||0),0,20):preset==='lobby'||preset==='arrival'?0:preset==='PH20'?20:preset?clamp(parseInt(preset,10)||11,1,20):11;
let current=null,world=null,rooms=[],historyRooms=[],token=0,sceneReady=false,loaded=new Map(),toastTimer,renderPending=false,detailPending=true,dragActive=false,lastRender=0,detailTimer;
const state={yaw:0,pitch:0,fov:.98,wide:true},floorGrid=$('floor-grid'),mapRooms=$('plan-rooms'),roomList=$('room-list'),hotspots=$('hotspots'),scene=$('view');
const imagePath=id=>'pano-'+id+'.webp?v=1',font=(ratio)=>ratio<.87?1.31:1.15;
let defaultFov=font((scene.clientWidth||1)/(scene.clientHeight||1));state.fov=defaultFov;
const roomAssets={hall:'hall',living:'living',dining:'dining',master:'master',guest:'guest',bed2:'guest',bath1:'bath',bath2:'bath',spa:'bath',study:'study',reception:'reception',lounge:'lounge',lift:'reception'};
function imageFor(r){
 if(floor===0)return r.id==='hall'?'lobby':roomAssets[r.id]||'lobby';
 if(r.id==='living')return floor<=5?'garden':floor>=16?'penthouse':floor%4===0?'dining':'living';
 if(r.id==='study'&&floor%2===0)return'dining';
 return roomAssets[r.id]||'hall';
}
function startYaw(r){if(r.id==='lift'&&floor===0)return .75;if(r.id==='reception')return -.08;if(r.id==='lounge')return 0;if(r.id==='bed2')return -.35;if(r.id==='bath2')return .28;if(r.id==='living'&&floor<=5)return .27;return 0}
function image(id){if(loaded.has(id))return loaded.get(id);const p=new Promise((resolve,reject)=>{const img=new Image();img.decoding='async';img.onload=()=>resolve(img);img.onerror=()=>{loaded.delete(id);reject(Error(id))};img.src=imagePath(id)});loaded.set(id,p);return p}
const toast=(text)=>{let t=$('scene-tip');t.textContent=text;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),2100)};
for(let n=20;n>=0;n--){const b=document.createElement('button');b.type='button';b.dataset.floor=n;b.setAttribute('aria-label',n===0?'Лобби, нулевой этаж':n===20?'Этаж 20, пентхаус':'Этаж '+n);b.setAttribute('aria-pressed','false');b.textContent=n===0?'G':n===20?'PH':String(n).padStart(2,'0');b.onclick=()=>loadFloor(n);floorGrid.append(b)}
function loadFloor(n,options={}){
 floor=clamp(n,0,20);world=WalkWorld.build(floor);const f=world.info;
 rooms=world.rooms.map(r=>({...r,asset:imageFor(r)}));historyRooms=[];current=null;
 $('floor-number').textContent=floor===0?'G':floor===20?'PH20':String(floor).padStart(2,'0');$('up').disabled=floor===20;$('down').disabled=floor===0;
 floorGrid.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.floor===floor)));
 $('unit-code').textContent=f.code+' · '+(floor===0?'GRAND LOBBY':floor===20?'PENTHOUSE':floor>=16?'SKY RESIDENCE':'PRIVATE RESIDENCE');
 $('unit-name').textContent=f.title;$('unit-description').textContent=f.description;$('floor-label').textContent=f.code+' · '+(floor===0?'GRAND LOBBY':'ЭТАЖ '+floor);
 $('rooms-count').textContent=rooms.length+' зон';
 $('free-link').href='walk-free.html?floor='+floor;
 const refs={0:'lobby',5:'5A',8:'8B',11:'11B',18:'18B',20:'PH20'},near=floor<6?5:floor<10?8:floor<16?11:floor<20?18:20;
 $('visual-link').href='explore.html?unit='+(refs[floor]||refs[near]);
 mapRooms.replaceChildren();roomList.replaceChildren();
 for(const r of rooms){
   const b=document.createElement('button');b.type='button';b.className='plan-room';b.dataset.room=r.id;b.textContent=r.name;b.setAttribute('aria-label','Перейти: '+r.name);b.style.left=(r.x1/world.width+.5)*100+'%';b.style.top=(r.z1/world.length+.5)*100+'%';b.style.width=(r.x2-r.x1)/world.width*100+'%';b.style.height=(r.z2-r.z1)/world.length*100+'%';b.onclick=()=>chooseRoom(r.id,{collapse:true});mapRooms.append(b);
   const card=document.createElement('button');card.type='button';card.className='room-card';card.dataset.room=r.id;card.setAttribute('aria-label','Посмотреть: '+r.name);const img=document.createElement('img');img.src=imagePath(r.asset);img.alt='';img.loading='lazy';const label=document.createElement('span');label.textContent=r.name;card.append(img,label);card.onclick=()=>chooseRoom(r.id,{collapse:true});roomList.append(card);
 }
 const requested=options.room&&rooms.some(r=>r.id===options.room)?options.room:floor===0?'hall':'living';chooseRoom(requested,{initial:true});
 if(options.collapse&&innerWidth<=650)collapsePanel(true);
}
function collapsePanel(value){$('panel').classList.toggle('collapsed',value);$('panel-toggle').setAttribute('aria-expanded',String(!value));queueRender(true)}
function updateURL(id){const u=new URL(location.href);u.searchParams.delete('unit');u.searchParams.set('floor',String(floor));u.searchParams.set('room',id);history.replaceState(null,'',u)}
function roomLinks(r){
 if(floor===0){const ids=r.id==='hall'?['reception','lounge','lift']:r.id==='reception'?['hall','lift','lounge']:r.id==='lift'?['hall','reception']:['hall','reception'];return ids.map((id,i)=>({id,yaw:[-.66,.85,2.1][i],pitch:[-.15,-.14,-.12][i]}))}
 if(r.id==='hall'){const ids=['living','master','dining','guest','study','bath1','bed2','bath2','spa'].filter(id=>rooms.some(r=>r.id===id));return ids.map((id,i)=>({id,yaw:[-.63,.68,1.35,-1.7,2.2,-2.36,2.9][i%7],pitch:[-.21,-.18,-.13,-.11,-.18,-.18,-.12][i%7]}))}
 if(r.id==='living')return[{id:'dining',yaw:.70,pitch:-.17},{id:'hall',yaw:-1.15,pitch:-.17}];
 if(r.id==='dining')return[{id:'living',yaw:.68,pitch:-.16},{id:'hall',yaw:-.83,pitch:-.15}];
 if(r.id==='master')return [{id:'hall',yaw:-.77,pitch:-.14},...(rooms.some(a=>a.id==='bath1')?[{id:'bath1',yaw:.81,pitch:-.18}]:[])];
 return [{id:'hall',yaw:-.80,pitch:-.16}];
}
function setHotspots(r){
 hotspots.replaceChildren();for(const link of roomLinks(r)){
   const target=rooms.find(x=>x.id===link.id);if(!target)continue;
   const b=document.createElement('button');b.type='button';b.className='hotspot';b.dataset.target=target.id;b.dataset.yaw=link.yaw;b.dataset.pitch=link.pitch;b.setAttribute('aria-label','Пройти: '+target.name);const circle=document.createElement('span');circle.className='hotspot-indicator';circle.innerHTML='<svg class="direction-icon" viewBox="0 0 24 24" width="1.2em" height="1.2em" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 19 19 5M9 5h10v10"/></svg>';const label=document.createElement('span');label.className='hotspot-label';label.textContent=target.name;b.append(circle,label);b.onclick=()=>chooseRoom(target.id);hotspots.append(b);
 }
}
function nextTarget(){if(!current)return null;const order=floor===0?['hall','reception','lift','lounge']:['living','dining','hall','master','bath1','guest','study','bed2','bath2','spa'];const available=order.filter(x=>rooms.some(r=>r.id===x));return rooms.find(r=>r.id===available[(available.indexOf(current.id)+1)%available.length])}
async function chooseRoom(id,options={}){
 const r=rooms.find(a=>a.id===id);if(!r)return;
 if(current?.id===id&&!options.initial){resetCamera();if(options.collapse&&innerWidth<651)collapsePanel(true);return}
 const request=++token;const previous=current;
 $('loading').classList.add('show');sceneReady=false;hotspots.replaceChildren();
 try{
   const img=await image(r.asset);if(request!==token)return;
   renderer.setImage(img);if(previous&&!options.back&&!options.initial)historyRooms.push(previous.id);
   current=r;state.yaw=startYaw(r);state.pitch=0;state.fov=font(scene.clientWidth/Math.max(1,scene.clientHeight));defaultFov=state.fov;
   $('room-name').textContent=r.name;$('scene-counter').textContent=String(rooms.indexOf(r)+1).padStart(2,'0')+' / '+String(rooms.length).padStart(2,'0');
   document.title='Burj Al Waha — '+world.info.title+' · '+r.name;
   for(const b of [...mapRooms.children,...roomList.children]){b.classList.toggle('current',b.dataset.room===id);b.setAttribute('aria-current',b.dataset.room===id?'location':'false')}
   setHotspots(r);const next=nextTarget();$('next-label').textContent=next?next.name:'Пройти дальше';$('next-room').disabled=!next;$('back-room').disabled=historyRooms.length===0;
   sceneReady=true;renderer.draw(state,true);updateHotspots();$('loading').classList.remove('show');updateURL(id);
   if(options.collapse&&innerWidth<651)collapsePanel(true);
   for(const l of roomLinks(r)){const dest=rooms.find(a=>a.id===l.id);if(dest)image(dest.asset).catch(()=>{})}
 }catch(e){if(request!==token)return;console.warn('Panorama unavailable',e.message);$('loading').classList.remove('show');sceneReady=!!previous;toast('Не удалось загрузить панораму. Выберите комнату ещё раз.')}
}
function updateHotspots(){
 const rect=scene.getBoundingClientRect();
 for(const b of hotspots.children){const p=renderer.project(+b.dataset.yaw,+b.dataset.pitch,state);b.hidden=!p||p.x<37||p.x>rect.width-37||p.y<65||p.y>rect.height-110;if(!b.hidden){b.style.left=p.x+'px';b.style.top=p.y+'px'}}
 $('compass-arrow').style.transform='rotate('+(-state.yaw*180/PI)+'deg)';
}
function queueRender(detail=false){
 detailPending=detailPending||detail;
 if(!renderPending){renderPending=true;requestAnimationFrame(()=>{renderPending=false;if(!sceneReady)return;renderer.draw(state,detailPending);detailPending=false;updateHotspots();lastRender=performance.now()})}
 if(!detail){clearTimeout(detailTimer);detailTimer=setTimeout(()=>queueRender(true),130)}
}
function resetCamera(){if(!current)return;state.yaw=startYaw(current);state.pitch=0;state.fov=defaultFov;queueRender(true)}
const pointers=new Map();let pinch=0;
renderer.element.addEventListener('pointerdown',e=>{if(e.button!==undefined&&e.button!==0)return;e.preventDefault();renderer.element.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);pinch=0;dragActive=true});
renderer.element.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;let last=pointers.get(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);if(pointers.size===2){let a=[...pointers.values()],d=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]);if(pinch>0)state.fov=clamp(state.fov*pinch/d,.55,1.60);pinch=d}else{const k=(state.fov/Math.max(270,scene.clientHeight))*1.28;state.yaw-= (e.clientX-last[0])*k;state.yaw=Math.atan2(Math.sin(state.yaw),Math.cos(state.yaw));state.pitch=clamp(state.pitch+(e.clientY-last[1])*k,-1.02,1.02)}queueRender(false)});
function release(e){pointers.delete(e.pointerId);pinch=0;dragActive=pointers.size>0;if(!dragActive)queueRender(true)}for(const event of ['pointerup','pointercancel','lostpointercapture'])renderer.element.addEventListener(event,release);
renderer.element.addEventListener('wheel',e=>{e.preventDefault();state.fov=clamp(state.fov*Math.exp(e.deltaY*.0011),.55,1.6);queueRender(false)},{passive:false});
$('zoom-in').onclick=()=>{state.fov=clamp(state.fov*.85,.55,1.60);queueRender(true)};
$('zoom-out').onclick=()=>{state.fov=clamp(state.fov*1.16,.55,1.60);queueRender(true)};
$('projection').onclick=()=>{state.wide=!state.wide;$('projection').setAttribute('aria-pressed',String(!state.wide));$('projection').textContent=state.wide?'⊙':'◈';toast(state.wide?'Широкий панорамный обзор':'Сферический обзор');queueRender(true)};
$('reset-camera').onclick=resetCamera;$('next-room').onclick=()=>{const r=nextTarget();if(r)chooseRoom(r.id)};
$('back-room').onclick=()=>{const id=historyRooms.pop();if(id)chooseRoom(id,{back:true})};
$('up').onclick=()=>loadFloor(floor+1);$('down').onclick=()=>loadFloor(floor-1);
$('panel-toggle').onclick=()=>collapsePanel(!$('panel').classList.contains('collapsed'));
$('map-toggle').onclick=()=>{const map=$('plan-map');map.hidden=!map.hidden;$('map-toggle').setAttribute('aria-expanded',String(!map.hidden));$('map-toggle').textContent=map.hidden?'Развернуть +':'Свернуть −'};
$('fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(scene.requestFullscreen)await scene.requestFullscreen();else if(innerWidth<=650)collapsePanel(!$('panel').classList.contains('collapsed'));else toast('Полноэкранный режим недоступен');queueRender(true)}catch{toast('Полноэкранный режим недоступен')}};
window.addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-'].includes(e.key))return;e.preventDefault();if(e.key==='ArrowLeft')state.yaw-=.12;if(e.key==='ArrowRight')state.yaw+=.12;if(e.key==='ArrowUp')state.pitch=clamp(state.pitch+.09,-1.02,1.02);if(e.key==='ArrowDown')state.pitch=clamp(state.pitch-.09,-1.02,1.02);if(e.key==='+')state.fov=clamp(state.fov*.9,.55,1.6);if(e.key==='-')state.fov=clamp(state.fov*1.1,.55,1.6);queueRender(true)});
window.addEventListener('resize',()=>queueRender(true));if('ResizeObserver'in window)new ResizeObserver(()=>queueRender(true)).observe(scene);
loadFloor(floor,{room:params.get('room')});
})();
