'use strict';
const $=id=>document.getElementById(id);
const picture=name=>'visual-'+name+'.webp?v=2';
const scenes={
  tower:{image:'tower',brand:'DUBAI HILLS • GOLF VIEW',alt:'Bronze and glass tower overlooking Dubai Hills at sunset'},
  residence:{image:'residence',brand:'11B • THE SKY DIWAN',alt:'Open furnished residence with living room, kitchen, bedrooms and bath'},
  penthouse:{image:'penthouse',brand:'THE CROWN • PENTHOUSE',alt:'Penthouse floor with a circular lounge, panoramic spa, dining room and bar'},
  arrival:{image:'arrival',brand:'ARRIVAL • LOBBY',alt:'The tower entrance, fountain court and private portico'}
};
const roomData={
 residence:[
  {name:'Living room',desc:'Golf & Burj view',x:75.2,y:69,img:'living',alt:'living-alt',angles:[90,120]},
  {name:'Master bedroom',desc:'Walk-in & spa bath',x:46.7,y:76.6,img:'master',alt:'master-alt',angles:[39,137]},
  {name:'Kitchen & dining',desc:'Open living and dining',x:27.7,y:19,img:'kitchen',detail:true},
  {name:'Guest bedroom',desc:'A calm private retreat',x:15.6,y:81.8,img:'guest',detail:true},
  {name:'Spa bath',desc:'Private bathroom',x:40.8,y:54.7,img:'bath',detail:true}
 ],
 penthouse:[
  {name:'Grand salon',desc:'Piano lounge • Dubai view',x:70,y:80.5,img:'salon',alt:'salon-alt',angles:[95,127]},
  {name:'Spa',desc:'Jacuzzi over Dubai',x:66.2,y:19,img:'spa',alt:'spa-alt',angles:[95,41]},
  {name:'Dining room',desc:'Entertaining & dining',x:20.9,y:75,img:'dining',detail:true},
  {name:'Master suite',desc:'Private penthouse suite',x:41.4,y:25.2,img:'pent-bedroom',detail:true},
  {name:'Private bar',desc:'Marble and warm wood',x:52.5,y:50.8,img:'bar',detail:true}
 ],
 arrival:[
  {name:'Entrance',desc:'Double-height lobby',x:51,y:84,img:'entrance',detail:true},
  {name:'Fountain court',desc:'Drop-off by the water',x:69.1,y:91.8,img:'fountain',detail:true},
  {name:'Porte-cochère',desc:'Private driveway',x:86,y:80,img:'porte',detail:true}
 ]
};
let mode='tower',floor='11B',currentRoom=0,roomAngle=0,transitionId=0;let roomStart=0,roomReturn=null;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const roomDialog=$('room-dialog'),bookDialog=$('book-dialog'),video=$('transition');
const safeClose=d=>{if(d.open)d.close()};
function floorMenu(open){$('floor-menu').hidden=!open;$('floor-toggle').setAttribute('aria-expanded',String(open))}
function renderMarkers(){
 $('hotspots').replaceChildren();$('arrival-cards').replaceChildren();
 const rooms=roomData[mode]||[];
 rooms.forEach((r,i)=>{
  const b=document.createElement('button');b.type='button';b.className='hotspot';b.style.left=r.x+'%';b.style.top=r.y+'%';b.setAttribute('aria-label','Open '+r.name);b.textContent=String(i+1).padStart(2,'0');
  const preview=document.createElement('span');preview.className='preview';const img=new Image();img.src=picture(r.img);img.alt='';const title=document.createElement('b');title.textContent=String(i+1).padStart(2,'0')+' · '+r.name;const sub=document.createElement('small');sub.textContent=r.desc;preview.append(img,title,sub);b.append(preview);b.onclick=()=>openRoom(i,b);$('hotspots').append(b);
  if(mode==='arrival'){const c=document.createElement('button');const thumb=new Image();thumb.src=picture(r.img);thumb.alt='';const copy=document.createElement('span'),name=document.createElement('b'),desc=document.createElement('small');name.textContent=r.name;desc.textContent=r.desc;copy.append(name,desc);c.append(thumb,copy);c.onclick=()=>openRoom(i,c);$('arrival-cards').append(c)}
 });
}
function applyLight(value){
 const v=Number(value)||0;$('daylight').value=v;let hours=17+Math.floor((Math.round(v*2.55)+15)/60);const mins=(15+Math.round(v*2.55))%60;$('time-label').textContent=(hours>12?hours-12:hours)+':'+String(mins).padStart(2,'0')+' PM';$('daylight').style.background='linear-gradient(90deg,#f3cb7c '+v+'%,#4c4a42 '+v+'%)';
 if(mode==='residence'){
  // Two authentic sunset/night reference frames, cross-faded continuously.
  $('scene-image').style.filter='brightness('+(1-.12*Math.min(v/60,1))+')';
  $('night-image').src=picture('night');$('night-image').style.opacity=v/100;
 } else {$('scene-image').style.filter='';$('night-image').style.opacity='0'}
}
function stopTransition(){transitionId++;video.pause();video.classList.remove('playing');video.removeAttribute('src');video.load()}
function playTransition(asset){
 if(!asset||reduced)return;const id=++transitionId;video.src='visual-'+asset+'.mp4';video.currentTime=0;
 const finish=()=>{if(id===transitionId){video.classList.remove('playing');video.pause()}};
 video.onended=finish;video.onerror=finish;video.onplaying=()=>{if(id===transitionId)video.classList.add('playing')};video.play().catch(finish);setTimeout(finish,2600)
}
function changeMode(next,animate=true,nextFloor){
 if(!scenes[next])return;
 const prev=mode;stopTransition();safeClose(roomDialog);floorMenu(false);mode=next;
 floor=nextFloor||(next==='penthouse'?'PH20':next==='arrival'?'Arrival':next==='residence'?'11B':'11B');
 const s=scenes[mode],src=picture(s.image);$('experience').dataset.mode=mode;$('scene-image').src=src;$('scene-image').alt=s.alt;$('scene-image').style.filter='';$('night-image').style.opacity='0';$('backdrop').style.backgroundImage='url("'+src+'")';
 $('brand-sub').textContent=mode==='residence'?floor+' • '+(floor==='11B'?'THE SKY DIWAN':floor==='18B'?'THE HORIZON':'RESIDENCES'):s.brand;
 document.querySelectorAll('[data-nav]').forEach(b=>{const on=b.dataset.nav===(mode==='tower'?'residence':mode);b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))});
 $('tower-hit').hidden=mode!=='tower';$('tower-bottom').hidden=mode!=='tower';$('floor-select').hidden=mode==='tower';$('floor-value').textContent=floor;$('floor-value').insertAdjacentHTML('beforeend','<svg class="direction-icon" viewBox="0 0 24 24" width="1.2em" height="1.2em" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 9l6 6 6-6"/></svg>');$('time-controls').hidden=mode!=='residence';$('arrival-info').hidden=mode!=='arrival';
 document.querySelectorAll('[data-floor]').forEach(b=>b.classList.toggle('current',b.dataset.floor===floor));
 renderMarkers();if(mode==='residence')applyLight(0);$('experience').scrollTop=0;
 if(animate&&prev!==mode){const clip=mode==='residence'&&prev==='tower'?'approach':mode==='penthouse'?'penthouse-approach':mode==='arrival'?'arrival-approach':null;if(clip)playTransition(clip)}
}
function openRoom(index,trigger){
 const rooms=roomData[mode];if(!rooms?.length)return;currentRoom=(index+rooms.length)%rooms.length;roomAngle=0;const r=rooms[currentRoom];
 if(!roomDialog.open)roomReturn=trigger||document.activeElement;
 $('room-image').src=picture(r.img);$('room-image').alt=r.name+(r.detail?' — detail of the architectural plan':' — interior view');$('room-alt').src=picture(r.alt||r.img);$('room-alt').style.opacity='0';
 $('room-title').textContent=r.name;$('room-description').textContent=r.desc;
 $('room-kicker').textContent=(mode==='penthouse'?'THE CROWN • PENTHOUSE':mode==='residence'?floor+' • THE SKY DIWAN':'BURJ AL WAHA • ARRIVAL')+' · ROOM '+String(currentRoom+1).padStart(2,'0');
 $('photo-caption').hidden=!r.detail;$('photo-caption').textContent=mode==='arrival'?'Architectural detail':'Floor plan detail';$('angle-prev').hidden=!r.alt;$('angle-next').hidden=!r.alt;document.querySelector('.compass').hidden=!r.alt;
 $('room-counter').textContent=(currentRoom+1)+' / '+rooms.length;updateAngle(0);
 document.querySelectorAll('.hotspot').forEach((b,i)=>b.classList.toggle('selected',i===currentRoom));if(!roomDialog.open)roomDialog.showModal();
}
function updateAngle(n){
 const r=roomData[mode]?.[currentRoom];if(!r?.alt)return;
 roomAngle=Math.max(0,Math.min(1,n));$('room-alt').style.opacity=roomAngle;$('room-image').style.transform='scale('+(1+.035*roomAngle)+')';$('room-alt').style.transform='scale('+(1+.035*(1-roomAngle))+')';const angle=Math.round(r.angles[0]+(r.angles[1]-r.angles[0])*roomAngle);$('angle').textContent=angle+'°';$('compass-disc').style.transform='rotate('+(angle-90)+'deg)';
}
document.querySelectorAll('[data-nav]').forEach(b=>b.onclick=()=>changeMode(b.dataset.nav));
$('home').onclick=$('reset-view').onclick=()=>changeMode('tower',false);$('tower-hit').onclick=$('explore').onclick=()=>changeMode('residence');
$('floor-toggle').onclick=()=>floorMenu($('floor-menu').hidden);document.querySelectorAll('[data-floor]').forEach(b=>b.onclick=()=>changeMode(b.dataset.category,true,b.dataset.floor));document.addEventListener('click',e=>{if(!$('floor-select').contains(e.target))floorMenu(false)});
$('daylight').oninput=e=>applyLight(e.target.value);$('sun').onclick=()=>applyLight(0);$('moon').onclick=()=>applyLight(100);
$('room-close').onclick=()=>safeClose(roomDialog);roomDialog.addEventListener('click',e=>{if(e.target===roomDialog){const b=roomDialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)safeClose(roomDialog)}});
roomDialog.addEventListener('close',()=>roomReturn?.focus());$('prev-room').onclick=()=>openRoom(currentRoom-1);$('next-room').onclick=()=>openRoom(currentRoom+1);
$('angle-prev').onclick=()=>updateAngle(0);$('angle-next').onclick=()=>updateAngle(1);$('room-photo').addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;roomStart=e.clientX;$('room-photo').setPointerCapture(e.pointerId)});
$('room-photo').addEventListener('pointermove',e=>{if(!$('room-photo').hasPointerCapture(e.pointerId))return;const delta=(roomStart-e.clientX)/$('room-photo').clientWidth;roomStart=e.clientX;updateAngle(roomAngle+delta*2.8)});
roomDialog.addEventListener('keydown',e=>{if(e.key==='ArrowRight')updateAngle(1);if(e.key==='ArrowLeft')updateAngle(0)});
document.querySelectorAll('[data-book]').forEach(b=>b.onclick=()=>{$('booking-summary').textContent='Selected: '+(mode==='tower'?'Burj Al Waha — overview':floor+' · '+(mode==='penthouse'?'Penthouse':mode==='arrival'?'Arrival':'Residence'))+(roomDialog.open?' · '+roomData[mode][currentRoom].name:'');bookDialog.showModal()});
$('book-close').onclick=()=>safeClose(bookDialog);$('book-form').onsubmit=e=>{e.preventDefault();const p=new FormData(e.target);const content='BURJ AL WAHA — VIEWING PREFERENCES\nConcept only; no booking submitted.\n\n'+$('booking-summary').textContent+'\nName: '+p.get('name')+'\nContact: '+p.get('contact')+'\nPreference: '+p.get('viewing');const url=URL.createObjectURL(new Blob([content],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='viewing-preferences.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);safeClose(bookDialog)};
document.addEventListener('keydown',e=>{if(e.key==='Escape')floorMenu(false)});
changeMode('tower',false);
