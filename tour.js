'use strict';
const $=id=>document.getElementById(id);
const picture=name=>'visual-'+name+'.webp?v=3';
const R=(name,desc,x,y,img,opts={})=>({name,desc,x,y,img,...opts});
const D=(name,desc,x,y,img)=>R(name,desc,x,y,img,{detail:true});
const G=(name,desc,x,y,img)=>R(name,desc,x,y,img,{generated:true});
const spaces={
 tower:{mode:'tower',image:'tower',title:'Burj Al Waha',label:'ARCHITECTURAL CONCEPT',description:'Дубай · архитектурная визуализация',rooms:[]},
 '5A':{mode:'residence',image:'plan-5a',title:'The Garden',label:'5A · RESIDENCE',description:'1 спальня · отдельная ванная · открытая гостиная',generated:true,rooms:[
 G('Гостиная','Концепт интерьера с мягкой зоной',71,72,'interior-5a'),
 D('Спальня','Приватная спальня с панорамным остеклением',27,61,'detail-5a-bedroom'),
 D('Кухня','Остров и рабочая зона',69,31,'detail-5a-kitchen'),
 D('Столовая','Обеденный стол рядом с гостиной',69,49,'detail-5a-dining'),
 D('Ванная','Отдельная ванна и душевая',29,28,'detail-5a-bath')
 ]},
 '8B':{mode:'residence',image:'plan-8b',title:'The Terrace',label:'8B · RESIDENCE',description:'2 спальни · кухня-столовая · панорамный салон',generated:true,rooms:[
 G('Гостиная','Концепт открытой гостиной',76,59,'interior-8b'),
 D('Мастер-спальня','Основная спальня с видом на город',19,73,'detail-8b-master'),
 D('Гостевая спальня','Вторая приватная комната',18,29,'detail-8b-guest'),
 D('Кухня','Кухонный остров и рабочая зона',54,31,'detail-8b-kitchen'),
 D('Столовая','Круглый стол у окон',79,31,'detail-8b-dining'),
 D('Ванная','Центральная ванная комната',42,57,'detail-8b-bath')
 ]},
 '11B':{mode:'residence',image:'residence',title:'The Sky Diwan',label:'11B · RESIDENCE',description:'2 спальни · круглый салон · кухня и столовая',rooms:[
 R('Гостиная','Панорамный салон с камином',75.2,69,'living',{alt:'living-alt',angles:[90,120]}),
 R('Мастер-спальня','Спальня с приватной зоной',46.7,76.6,'master',{alt:'master-alt',angles:[39,137]}),
 D('Кухня и столовая','Открытая кухня и обеденная зона',27.7,19,'kitchen'),
 D('Гостевая спальня','Отдельная спальня',15.6,81.8,'guest'),
 D('SPA-ванная','Приватная ванная',40.8,54.7,'bath')
 ]},
 '18B':{mode:'residence',image:'plan-18b',title:'The Horizon',label:'18B · SKY RESIDENCE',description:'3 спальни · семейный салон · кухня и столовая',generated:true,rooms:[
 G('Семейный салон','Концепт панорамного интерьера',70,75,'interior-18b'),
 D('Мастер-спальня','Приватная спальня в верхней части плана',41,20,'detail-18b-master'),
 D('Спальня 2','Отдельная спальня с тёплыми материалами',21,46,'detail-18b-bedroom2'),
 D('Спальня 3','Третья приватная комната',26,76,'detail-18b-bedroom3'),
 D('Кухня','Просторная кухонная зона с островом',69,25,'detail-18b-kitchen'),
 D('Столовая','Большой стол для семьи',71,47,'detail-18b-dining'),
 D('Ванная','Ванная в приватном крыле',13,82,'detail-18b-bath')
 ]},
 PH20:{mode:'penthouse',image:'penthouse',title:'The Crown',label:'PH20 · PENTHOUSE',description:'Гранд-салон · SPA · приватный бар · мастер-спальня',rooms:[
 R('Гранд-салон','Пианино и панорамный вид',70,80.5,'salon',{alt:'salon-alt',angles:[95,127]}),
 R('SPA','Джакузи над городом',66.2,19,'spa',{alt:'spa-alt',angles:[95,41]}),
 D('Столовая','Большая обеденная зона',20.9,75,'dining'),
 D('Мастер-спальня','Приватная часть пентхауса',41.4,25.2,'pent-bedroom'),
 D('Приватный бар','Камень и тёплое дерево',52.5,50.8,'bar')
 ]},
 lobby:{mode:'lobby',image:'plan-lobby',title:'The Grand Lobby',label:'G · LOBBY',description:'Парадный холл · ресепшен · лаунж · лифты',generated:true,rooms:[
 G('Парадный холл','Двухсветное пространство с панорамным остеклением',50,87,'lobby-main'),
 G('Ресепшен','Приватная консьерж-зона с подсвеченным камнем',77,26,'lobby-reception'),
 G('Лаунж резидентов','Мягкая зона отдыха рядом с панорамным остеклением',31,65,'lobby-lounge'),
 G('Лифтовая группа','Бронзовые двери, камень и тёплое освещение',35,19,'lobby-elevator'),
 D('Лестница','Архитектурная лестница в парадном холле',11,32,'detail-lobby-stairs')
 ]},
 arrival:{mode:'arrival',image:'arrival',title:'Arrival',label:'G · ENTRANCE',description:'Входная группа · фонтан · приватный подъезд',rooms:[
 R('Вход в лобби','Концепт интерьера парадного холла',51,84,'lobby-main',{generated:true,link:'lobby'}),
 D('Фонтан','Парадная площадь и высадка гостей',69.1,91.8,'fountain'),
 D('Приватный подъезд','Крытая входная группа',86,80,'porte')
 ]}
};
let active='tower',currentRoom=0,roomAngle=0,transitionId=0,roomStart=0,roomReturn=null;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const roomDialog=$('room-dialog'),bookDialog=$('book-dialog'),video=$('transition');
const safeClose=d=>{if(d.open)d.close()};
const state=()=>spaces[active];
function floorMenu(open){$('floor-menu').hidden=!open;$('floor-toggle').setAttribute('aria-expanded',String(open))}
function renderMarkers(){
 $('hotspots').replaceChildren();$('space-rooms').replaceChildren();
 state().rooms.forEach((r,i)=>{
  const b=document.createElement('button');b.type='button';b.className='hotspot';b.style.left=r.x+'%';b.style.top=r.y+'%';b.setAttribute('aria-label','Открыть: '+r.name);b.textContent=String(i+1).padStart(2,'0');
  const preview=document.createElement('span');preview.className='preview';const img=new Image();img.src=picture(r.img);img.alt='';const title=document.createElement('b');title.textContent=String(i+1).padStart(2,'0')+' · '+r.name;const sub=document.createElement('small');sub.textContent=r.desc;preview.append(img,title,sub);b.append(preview);b.onclick=()=>openRoom(i,b);$('hotspots').append(b);
  const c=document.createElement('button');const thumb=new Image();thumb.src=picture(r.img);thumb.alt='';const copy=document.createElement('span'),name=document.createElement('b'),num=document.createElement('small');num.textContent=String(i+1).padStart(2,'0');name.textContent=r.name;copy.append(num,name);c.append(thumb,copy);c.onclick=()=>openRoom(i,c);$('space-rooms').append(c);
 });
}
function applyLight(value){
 const v=Number(value)||0;$('daylight').value=v;const minutes=17*60+15+Math.round(v*2.55);$('time-label').textContent=String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0')+(active==='11B'?'':' · симуляция');
 $('daylight').style.background='linear-gradient(90deg,#f3cb7c '+v+'%,#4c4a42 '+v+'%)';
 if(active==='11B'){$('scene-image').style.filter='brightness('+(1-.12*Math.min(v/60,1))+')';$('night-image').src=picture('night');$('night-image').style.opacity=v/100}
 else {$('scene-image').style.filter='brightness('+(1-v*.0056)+') saturate('+(1-v*.002)+')';$('night-image').style.opacity='0'}
}
function stopTransition(){transitionId++;video.pause();video.classList.remove('playing');video.removeAttribute('src');video.load()}
function playTransition(asset){
 if(!asset||reduced)return;const id=++transitionId;video.src='visual-'+asset+'.mp4';video.currentTime=0;
 const finish=()=>{if(id===transitionId){video.classList.remove('playing');video.pause()}};
 video.onended=finish;video.onerror=finish;video.onplaying=()=>{if(id===transitionId)video.classList.add('playing')};video.play().catch(finish);setTimeout(finish,2600)
}
function changeSpace(next,animate=true,updateURL=true){
 if(!Object.prototype.hasOwnProperty.call(spaces,next))return;
 const prev=active;stopTransition();safeClose(roomDialog);floorMenu(false);active=next;
 const s=state(),src=picture(s.image);const walk=$('walk-link');if(walk)walk.href='walk.html'+(next==='tower'?'':'?unit='+encodeURIComponent(next));$('experience').dataset.mode=s.mode;$('scene-image').src=src;$('scene-image').alt=s.title+' — '+s.description;$('scene-image').style.filter='';$('night-image').style.opacity='0';$('backdrop').style.backgroundImage='url("'+src+'")';
 $('brand-sub').textContent=s.label;document.title='Burj Al Waha — '+s.title;
 document.querySelectorAll('[data-nav]').forEach(b=>{const on=b.dataset.nav===(s.mode==='tower'?'residence':s.mode);b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))});
 $('tower-hit').hidden=s.mode!=='tower';$('tower-bottom').hidden=s.mode!=='tower';$('floor-select').hidden=s.mode==='tower';$('floor-value').textContent=(next==='lobby'?'Lobby':next==='arrival'?'Arrival':next);$('floor-value').insertAdjacentHTML('beforeend','<svg class="direction-icon" viewBox="0 0 24 24" width="1.2em" height="1.2em" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 9l6 6 6-6"/></svg>');$('time-controls').hidden=!['residence','penthouse'].includes(s.mode);$('space-bar').hidden=s.mode==='tower';
 $('space-label').textContent=s.label;$('space-title').textContent=s.title;$('space-description').textContent=s.description+(s.generated?' · концепт':'');
 document.querySelectorAll('[data-unit]').forEach(b=>{b.classList.toggle('current',b.dataset.unit===next);b.setAttribute('aria-current',b.dataset.unit===next?'true':'false')});
 renderMarkers();if(['residence','penthouse'].includes(s.mode))applyLight(0);$('experience').scrollTop=0;
 if(updateURL){const url=new URL(location.href);if(next==='tower')url.searchParams.delete('unit');else url.searchParams.set('unit',next);url.searchParams.delete('light');history.replaceState(null,'',url)}
 if(animate&&prev!==next){const clip=next==='11B'&&prev==='tower'?'approach':next==='PH20'&&prev==='11B'?'penthouse-approach':next==='arrival'?'arrival-approach':null;if(clip)playTransition(clip)}
}
function openRoom(index,trigger){
 const rooms=state().rooms;if(!rooms.length)return;currentRoom=(index+rooms.length)%rooms.length;roomAngle=0;const r=rooms[currentRoom];
 if(!roomDialog.open)roomReturn=trigger||document.activeElement;
 $('room-image').src=picture(r.img);$('room-image').alt=r.name+(r.detail?' — деталь планировки':' — визуализация интерьера');$('room-image').style.transform='none';$('room-alt').src=picture(r.alt||r.img);$('room-alt').style.opacity='0';$('room-alt').style.transform='none';
 $('room-title').textContent=r.name;$('room-description').textContent=r.desc;
 $('room-kicker').textContent=state().label+' · '+String(currentRoom+1).padStart(2,'0');
 $('photo-caption').hidden=!(r.detail||r.generated);$('photo-caption').textContent=r.detail?'Деталь планировки':'Концептуальная визуализация';$('angle-prev').hidden=!r.alt;$('angle-next').hidden=!r.alt;document.querySelector('.compass').hidden=!r.alt;
 $('room-photo').classList.toggle('detail-view',!!r.detail);$('room-photo').classList.toggle('pan-view',!!r.alt);
 $('room-counter').textContent=(currentRoom+1)+' / '+rooms.length;updateAngle(0);
 document.querySelectorAll('.hotspot,.space-rooms button').forEach(b=>b.classList.remove('selected'));$('hotspots').children[currentRoom]?.classList.add('selected');$('space-rooms').children[currentRoom]?.classList.add('selected');
 if(!roomDialog.open)roomDialog.showModal();
}
function updateAngle(n){
 const r=state().rooms[currentRoom];if(!r?.alt)return;
 roomAngle=Math.max(0,Math.min(1,n));$('room-alt').style.opacity=roomAngle;$('room-image').style.transform='scale('+(1+.035*roomAngle)+')';$('room-alt').style.transform='scale('+(1+.035*(1-roomAngle))+')';const angle=Math.round(r.angles[0]+(r.angles[1]-r.angles[0])*roomAngle);$('angle').textContent=angle+'°';$('compass-disc').style.transform='rotate('+(angle-90)+'deg)';
}
document.querySelectorAll('[data-nav]').forEach(b=>b.onclick=()=>changeSpace(({residence:state().mode==='residence'?active:'11B',penthouse:'PH20',arrival:'arrival',lobby:'lobby'})[b.dataset.nav]));
$('reset-view').onclick=()=>changeSpace('tower',false);$('tower-hit').onclick=$('explore').onclick=()=>changeSpace('11B');
$('floor-toggle').onclick=()=>floorMenu($('floor-menu').hidden);document.querySelectorAll('[data-unit]').forEach(b=>b.onclick=()=>changeSpace(b.dataset.unit));document.addEventListener('click',e=>{if(!$('floor-select').contains(e.target))floorMenu(false)});
$('daylight').oninput=e=>applyLight(e.target.value);$('sun').onclick=()=>applyLight(0);$('moon').onclick=()=>applyLight(100);
$('room-close').onclick=()=>safeClose(roomDialog);roomDialog.addEventListener('click',e=>{if(e.target===roomDialog){const b=roomDialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)safeClose(roomDialog)}});
roomDialog.addEventListener('close',()=>roomReturn?.focus({preventScroll:true}));$('prev-room').onclick=()=>openRoom(currentRoom-1);$('next-room').onclick=()=>openRoom(currentRoom+1);
$('angle-prev').onclick=()=>updateAngle(0);$('angle-next').onclick=()=>updateAngle(1);$('room-photo').addEventListener('pointerdown',e=>{if(!state().rooms[currentRoom]?.alt||e.target.closest('button'))return;roomStart=e.clientX;$('room-photo').setPointerCapture(e.pointerId)});
$('room-photo').addEventListener('pointermove',e=>{if(!$('room-photo').hasPointerCapture(e.pointerId))return;const delta=(roomStart-e.clientX)/$('room-photo').clientWidth;roomStart=e.clientX;updateAngle(roomAngle+delta*2.8)});
roomDialog.addEventListener('keydown',e=>{if(e.key==='ArrowRight')updateAngle(1);if(e.key==='ArrowLeft')updateAngle(0)});
document.querySelectorAll('[data-book]').forEach(b=>b.onclick=()=>{$('booking-summary').textContent='Выбрано: '+state().label+' · '+state().title+(roomDialog.open?' · '+state().rooms[currentRoom].name:'');bookDialog.showModal()});
$('book-close').onclick=()=>safeClose(bookDialog);$('book-form').onsubmit=e=>{e.preventDefault();const p=new FormData(e.target);const content='BURJ AL WAHA — ПАРАМЕТРЫ ПРОСМОТРА\nДемонстрационный проект; заявка не отправлена.\n\n'+$('booking-summary').textContent+'\nИмя: '+p.get('name')+'\nКонтакт: '+p.get('contact')+'\nФормат: '+p.get('viewing');const url=URL.createObjectURL(new Blob([content],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='viewing-preferences.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);safeClose(bookDialog)};
document.addEventListener('keydown',e=>{if(e.key==='Escape')floorMenu(false)});
const query=new URLSearchParams(location.search),requested=query.get('unit');
changeSpace(requested&&Object.prototype.hasOwnProperty.call(spaces,requested)?requested:'tower',false,false);if(query.get('light')==='night'&&['residence','penthouse'].includes(state().mode))applyLight(100);
