/* Original, procedural, metric-scale interior geometry. No external runtime. */
(function(root){
"use strict";
const PI=Math.PI, clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const titles=['The Grand Lobby','The Palm','The Courtyard','The Oasis','The Grove','The Garden','The Veranda','The Canopy','The Terrace','The Pavilion','The Solstice','The Sky Diwan','The Azure','The Meridian','The Panorama','The Vista','The Imperial','The Aurora','The Horizon','The Summit','The Crown'];
const palettes=[
{wall:'d5c6ae',wood:'8d6447',fabric:'e8ddc8',accent:'bda18b',stone:'d9cdb8',rug:'b9a78b'},
{wall:'e0d4c0',wood:'72523d',fabric:'efe4d2',accent:'939a7f',stone:'e4dbcb',rug:'b2a28d'},
{wall:'d8cbb5',wood:'a47750',fabric:'f0e2d0',accent:'b99b6f',stone:'e3d0b1',rug:'b8b09e'},
{wall:'d5c8b3',wood:'795742',fabric:'e0d1b9',accent:'a88b6d',stone:'d4c7b1',rug:'9c967f'}];
function info(n){n=clamp(Math.round(+n||0),0,20);let beds=n===0?0:n<=5?1:n<=15?2:n===20?3:3;
const code=n===0?'G':n===20?'PH20':n+(n<=5?'A':'B');
const special=n===0?'Ресепшен и лаунж':n===20?'Приватный SPA':n<=5?(n%2?'Кабинет':'Приватная столовая'):n%4===0?'Кухня-столовая':n%4===1?'Салон с мягкой зоной':n%4===2?'Обеденный салон':'Панорамная гостиная';
return{floor:n,code,title:titles[n],beds,palette:palettes[n%4],special,features:n===0?['Парадный холл','Консьерж','Лифты']:[(beds+' '+(beds===1?'спальня':'спальни')),special,n>=16?'Sky collection':'Private collection'],description:n===0?'Камень, бронза и двойная высота. Пространство встречи и отдыха.':n===20?'Верхний этаж: большой салон, спальни и приватная SPA-зона.':n<6?'Приватная резиденция с отдельной спальней, панорамным салоном и '+(n%2?'кабинетом.':'кухней-столовой.'):n<16?'Семейство резиденций с двумя спальнями, открытым салоном и индивидуальной меблировкой.':'Просторная семейная резиденция с тремя спальнями и панорамной зоной отдыха.'}}
const rgb=h=>[parseInt(h.slice(0,2),16)/255,parseInt(h.slice(2,4),16)/255,parseInt(h.slice(4,6),16)/255];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],sub=(a,b)=>a.map((v,i)=>v-b[i]),norm=a=>{let l=Math.hypot(...a)||1;return a.map(v=>v/l)};
function build(num){
const f=info(num),p=f.palette,H=f.floor===0?4.7:f.floor===20?3.8:3.05,W=f.floor===0?16:11.5+f.beds*1.1+(f.floor%5)*.24,L=f.floor===0?14:13.9+(f.floor%3)*.26,X=W/2,Z=L/2,C=1.3,split=-1.5,verts=[],faces=[],blocks=[],rooms=[];
const stone=p.stone,bronze='a98253',dark='4c392a',cream='f2e7d3',green='516b48',black='292823';
let seed=8391+f.floor*67211;const rnd=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
function tri(a,b,c,co,m=0,g=0,n=null){const col=Array.isArray(co)?co:rgb(co);n=n||norm(cross(sub(b,a),sub(c,a)));for(const v of [a,b,c])verts.push(...v,...n,...col,m,g);faces.push({pts:[a,b,c],normal:n,col,m,g,center:a.map((x,i)=>(x+b[i]+c[i])/3)});}
function quad(a,b,c,d,co,m=0,g=0,n=null){tri(a,b,c,co,m,g,n);tri(a,c,d,co,m,g,n)}
function box(x,y,z,w,h,d,co,m=0,g=0,a=0,collision=false){
const ca=Math.cos(a),sa=Math.sin(a),pt=(u,v,t)=>[x+u*ca+t*sa,y+v,z-u*sa+t*ca];
const A=pt(-w/2,-h/2,-d/2),B=pt(w/2,-h/2,-d/2),C=pt(w/2,h/2,-d/2),D=pt(-w/2,h/2,-d/2),E=pt(-w/2,-h/2,d/2),F=pt(w/2,-h/2,d/2),G=pt(w/2,h/2,d/2),J=pt(-w/2,h/2,d/2);
quad(A,D,C,B,co,m,g);quad(E,F,G,J,co,m,g);quad(A,E,J,D,co,m,g);quad(B,C,G,F,co,m,g);quad(D,J,G,C,co,m,g);quad(A,B,F,E,co,m,g);
if(collision)blocks.push({x,z,w:Math.abs(ca)*w+Math.abs(sa)*d,d:Math.abs(sa)*w+Math.abs(ca)*d});
}
function rounded(x,y,z,w,h,d,r,co,m=0,g=0,angle=0,collision=false){
r=Math.min(r,w/2-.001,d/2-.001);const pts=[];
for(let i=0;i<4;i++){let cx=(i===0||i===3?1:-1)*(w/2-r),cz=(i<2?1:-1)*(d/2-r),start=i*PI/2;for(let j=0;j<=4;j++){let a=start+j*PI/8;let u=cx+Math.cos(a)*r,v=cz+Math.sin(a)*r;pts.push([x+u*Math.cos(angle)+v*Math.sin(angle),z-u*Math.sin(angle)+v*Math.cos(angle)])}}
// Rounded rectangle perimeter in counterclockwise order, with caps.
for(let i=0;i<pts.length;i++){let a=pts[i],b=pts[(i+1)%pts.length],a0=[a[0],y-h/2,a[1]],b0=[b[0],y-h/2,b[1]],a1=[a[0],y+h/2,a[1]],b1=[b[0],y+h/2,b[1]];
quad(a0,a1,b1,b0,co,m,g);tri([x,y+h/2,z],b1,a1,co,m,g,[0,1,0]);tri([x,y-h/2,z],a0,b0,co,m,g,[0,-1,0]);}
if(collision)blocks.push({x,z,w:Math.abs(Math.cos(angle))*w+Math.abs(Math.sin(angle))*d,d:Math.abs(Math.sin(angle))*w+Math.abs(Math.cos(angle))*d});
}
function cyl(x,y,z,r,h,co,m=0,g=0,r2=r,n=24){for(let i=0;i<n;i++){let a=i*2*PI/n,b=(i+1)*2*PI/n,P=(t,R,Y)=>[x+Math.cos(t)*R,Y,z+Math.sin(t)*R],a0=P(a,r,y-h/2),b0=P(b,r,y-h/2),a1=P(a,r2,y+h/2),b1=P(b,r2,y+h/2);quad(a0,a1,b1,b0,co,m,g);tri([x,y+h/2,z],b1,a1,co,m,g,[0,1,0]);tri([x,y-h/2,z],a0,b0,co,m,g,[0,-1,0])}}
function wall(x,z,w,d){box(x,H/2,z,w,H,d,p.wall,0,0,0,true);box(x,.066,z,w+.035,.13,d+.035,p.wood,2);box(x,H-.10,z,w+.05,.15,d+.05,cream);if(w>d&&w>.8){box(x,1.03,z,w,.03,d+.008,bronze,3)}}
function doorwayX(x,z1,z2){const z=(z1+z2)/2,door=Math.min(1.34,z2-z1-.5);if(z-z1-door/2>.05)wall(x,(z1+z-door/2)/2,.14,z-z1-door/2);if(z2-z-door/2>.05)wall(x,(z+door/2+z2)/2,.14,z2-z-door/2);
box(x,(H+2.32)/2,z,.14,H-2.32,door,p.wall);for(let s of [-1,1])box(x,1.16,z+s*(door/2+.025),.20,2.32,.075,bronze,3);box(x,2.32,z,.20,.075,door+.15,bronze,3);return z;}
function room(id,name,x1,z1,x2,z2,type,spawn=null){const r={id,name,x1,z1,x2,z2,cx:(x1+x2)/2,cz:(z1+z2)/2,type,spawn:spawn||[(x1+x2)/2,(z1+z2)/2],yaw:0};rooms.push(r);return r}
function rug(x,z,w,d,c=p.rug,a=0){rounded(x,.026,z,w,.032,d,.15,c,4,0,a);rounded(x,.044,z,w-.19,.008,d-.19,.12,p.fabric,4,0,a)}
function sofa(x,z,w=2.7,a=0,style=0){
const tr=(u,v)=>[x+u*Math.cos(a)+v*Math.sin(a),z-u*Math.sin(a)+v*Math.cos(a)];
const add=(u,y,v,ww,hh,dd,r,co=p.fabric,m=4)=>{let q=tr(u,v);rounded(q[0],y,q[1],ww,hh,dd,r,co,m,0,a)};
add(0,.15,0,w-.12,.18,.89,.16,dark,2);add(0,.36,0,w,.39,1.01,.22);add(0,.72,.37,w,.51,.28,.14);
add(-w/2+.16,.64,0,.32,.49,1,.15);add(w/2-.16,.64,0,.32,.49,1,.15);let n=Math.max(1,Math.round((w-.6)/.83));for(let i=0;i<n;i++){let u=(i-(n-1)/2)*(w-.62)/n;add(u,.59,-.04,(w-.62)/n-.035,.13,.69,.15);add(u,.78,.26,(w-.62)/n-.12,.29,.17,.08,i===0?p.accent:p.fabric)}
blocks.push({x,z,w:Math.abs(Math.cos(a))*w+Math.abs(Math.sin(a)),d:Math.abs(Math.sin(a))*w+Math.abs(Math.cos(a))});
}
function chair(x,z,a=0,c=p.fabric){const sx=Math.sin(a),cz=Math.cos(a);rounded(x,.31,z,.68,.44,.69,.23,c,4,0,a);rounded(x+.26*sx,.64,z+.26*cz,.66,.55,.18,.09,c,4,0,a);for(let s of [-1,1])rounded(x+s*.29*cz,.61,z-s*.29*sx,.16,.29,.61,.07,c,4,0,a);blocks.push({x,z,w:.68,d:.68})}
function lowTable(x,z,rx=.65,co=stone){cyl(x,.18,z,rx*.41,.35,bronze,3,0,rx*.46);cyl(x,.38,z,rx,.095,co,1);blocks.push({x,z,w:rx*1.8,d:rx*1.8});cyl(x-.15,.47,z+.12,.14,.08,p.wood,2);cyl(x+.15,.52,z-.05,.075,.19,'ad8e64',1,0,.05,12)}
function consoleAt(x,z,w=1.7,a=0){rounded(x,.41,z,w,.76,.42,.055,p.wood,2,0,a,true);rounded(x,.84,z,w+.04,.07,.45,.04,stone,1,0,a);cyl(x,.99,z,.11,.25,bronze,3,0,.08,16)}
function plant(x,z,s=1){cyl(x,.23*s,z,.26*s,.46*s,'ab9273',1,0,.19*s);for(let i=0;i<9;i++){let a=i*2*PI/9,xx=x+Math.cos(a)*(.13+.11*rnd())*s,zz=z+Math.sin(a)*(.13+.11*rnd())*s;cyl(xx,.66*s,zz,.12*s,.46*s,i%3===0?'7b8b57':green,0,0,.025*s,7)}}
function lamp(x,z){cyl(x,.04,z,.22,.07,bronze,3);cyl(x,.8,z,.025,1.5,bronze,3);cyl(x,1.58,z,.24,.31,cream,4,.28,.17);cyl(x,1.41,z,.19,.035,'f9d99a',0,.85)}
function pendant(x,z,rad=.65){cyl(x,H-.12,z,.15,.13,bronze,3);cyl(x,H-.33,z,.014,.45,bronze,3);let y=H-.63;for(let i=0;i<28;i++){let a=i*2*PI/28,b=(i+1)*2*PI/28;let xx=x+Math.cos((a+b)/2)*rad,zz=z+Math.sin((a+b)/2)*rad;box(xx,y,zz,2*rad*Math.sin(PI/28)+.02,.04,.055,bronze,3,0,-(a+b)/2-PI/2);box(xx,y-.035,zz,2*rad*Math.sin(PI/28)+.012,.025,.038,'f9db9e',0,.94,-(a+b)/2-PI/2)}}
function lightStrip(x,z,w,d){box(x,H-.065,z,w,.028,d,'f0d7a4',0,.55)}
function panelWall(x,z,w,d){box(x,H*.51,z,w,H*.88,d,p.wood,2);for(let y=0;y<2;y++)box(x,H*(.17+.66*y),z,w+.02,.014,d+.02,bronze,3)}
function art(x,z,a=0){box(x,1.7,z,.98,.89,.065,bronze,3,0,a);box(x,1.7,z,.88,.79,.075,'b99f7b',4,0,a);const dx=Math.sin(a)*.045,dz=Math.cos(a)*.045;for(let i=0;i<5;i++){let q=-.33+i*.15;box(x+q*Math.cos(a)+dx,1.7+.17*Math.sin(i),z-q*Math.sin(a)+dz,.08,.28+(.1*i),.01,i%2?stone:'907259',4,0,a)}}
function bed(x,z,w=1.8,a=0){const pt=(u,v)=>[x+u*Math.cos(a)+v*Math.sin(a),z-u*Math.sin(a)+v*Math.cos(a)],b=(u,y,v,ww,hh,dd,co,m=4,r=.08)=>{let q=pt(u,v);rounded(q[0],y,q[1],ww,hh,dd,r,co,m,0,a)};
b(0,.23,0,w+.12,.40,2.13,p.wood,2);b(0,.51,0,w,.23,2.05,cream);b(0,.77,.94,w+.33,1.20,.20,p.fabric,4,.1);b(0,.70,-.31,w-.07,.13,1.2,p.accent);for(let s of [-1,1]){b(s*w*.23,.73,.60,w*.43,.14,.47,cream);let q=pt(s*(w/2+.38),.75);rounded(q[0],.37,q[1],.54,.70,.54,.055,p.wood,2);cyl(q[0],.88,q[1],.13,.25,'e9d8b8',4,.3)}
blocks.push({x,z,w:Math.abs(Math.cos(a))*w+2.28*Math.abs(Math.sin(a)),d:Math.abs(Math.sin(a))*w+2.28*Math.abs(Math.cos(a))});}
function kitchen(x,z,w,d){box(x,.45,z,w,.88,d,p.wood,2,0,0,true);box(x,.93,z,w+.08,.10,d+.08,stone,1);for(let i=1;i<Math.floor(w/.6);i++)box(x-w/2+i*w/Math.floor(w/.6),.48,z+d/2+.006,.009,.83,.008,bronze,3);box(x-w*.27,.99,z,.51,.025,.38,black,3);for(let i=0;i<4;i++)cyl(x-w*.27+(i%2-.5)*.23,1.008,z+(Math.floor(i/2)-.5)*.16,.061,.012,'51504b',3,0,.061,12);box(x+w*.24,.995,z,.42,.025,.31,'746c5d',3);cyl(x+w*.24,1.12,z-.16,.018,.25,bronze,3);}
function dining(x,z,scale=1){rounded(x,.75,z,1.56*scale,.09,.96*scale,.31,stone,1,0,0,true);cyl(x,.37,z,.19,.7,bronze,3);for(let s of [-1,1])for(let i of [-1,1])chair(x+i*.43*scale,z+s*.85*scale,s===-1?PI:0);for(let i=0;i<3;i++)cyl(x-.42+i*.42,.82,z,.09,.014,cream,1,0,.09,12);pendant(x,z,.51*scale);}
function vanity(x,z,w=1.3){box(x,.44,z,w,.77,.53,p.wood,2,0,0,true);box(x,.86,z,w+.05,.12,.58,stone,1);rounded(x,.96,z,.54,.18,.39,.12,'f1eee8',1);cyl(x,.99,z,.19,.026,'a79e8d',3);box(x,1.53,z-.24,w,.91,.055,bronze,3);box(x,1.53,z-.20,w-.08,.84,.025,'a9b5b1',3);cyl(x,1.21,z-.16,.02,.36,bronze,3);}
function tub(x,z){rounded(x,.33,z,1.55,.61,.85,.39,cream,1,0,0,true);rounded(x,.65,z,1.35,.03,.69,.28,'a5b3ac',3);cyl(x+.55,.69,z-.32,.026,.23,bronze,3);}
function toilet(x,z){rounded(x,.24,z,.48,.43,.69,.19,'f1eee7',1,0,0,true);rounded(x,.51,z,.45,.50,.23,.06,'f1eee7',1);rounded(x,.46,z+.1,.30,.03,.39,.13,'c9c5b8',1);}
const a=-X+.12,b=X-.12,c=-Z+.12,e=Z-.12;
box(0,-.055,0,W,.11,L,stone,1);box(0,H+.05,0,W,.1,L,'dbd2c2',0);
for(let x=-X+.4;x<X;x+=.95)box(x,.003,0,.012,.008,L,'a99e88',0);for(let z=-Z+.4;z<Z;z+=.95)box(0,.004,z,W,.008,.012,'a99e88',0);
// Rear wall, glazed front. Low sill and narrow bronze mullions keep the city visible.
wall(0,Z,W,.19);wall(-X,0,.18,L);wall(X,0,.18,L);
box(0,.14,-Z,W,.28,.17,stone,1);box(0,H-.16,-Z,W,.32,.18,p.wood,2);
for(let x=-X+.04;x<X+.05;x+=1.65){box(x,H/2,-Z,.085,H,.15,bronze,3);box(x,H/2,-Z+.1,.022,H,.02,'dfc498',3)}
box(0,.30,-Z,W,.04,.20,bronze,3);
// Drapery, millwork and illuminated cornices.
for(let s of [-1,1]){for(let i=0;i<10;i++)box(s*(X-.12-i*.066),H/2,-Z+.26,.068,H-.10,.14+(.04*(i%2)),i%2?'c4b498':'e0d1b6',4);box(s*(X-.06),H-.16,-Z+1.6,.16,.22,3.5,p.wood,2);lightStrip(s*(X-.20),0,.06,L-1)}
lightStrip(0,-Z+.22,W-.45,.045);lightStrip(0,Z-.21,W-.45,.045);
function exterior(){
const elevation= Math.max(0,f.floor*3.35);
box(0,-elevation-1.2,-37,200,.4,125,'838b65',0);box(0,-elevation-0.8,-25,130,.05,22,'647a53');box(-17,-elevation-.72,-17,25,.03,4,'c3bda5');box(16,-elevation-.72,-22,27,.02,3,'bcb399');
for(let i=0;i<35;i++){let tx=-65+rnd()*130,tz=-15-rnd()*43;let h=1.3+rnd()*2.5;cyl(tx,-elevation+h*.32,tz,.13,h*.65,'9b8a64',0,0,.07,6);cyl(tx,-elevation+h*.72,tz,.7+rnd()*.5,h*.62,'647d51',0,0,.23,8)}
for(let i=0;i<37;i++){let tx=-110+i*6.2+rnd()*4,tz=-61-rnd()*32,ht=7+rnd()*62,w=2.2+rnd()*4,d=3+rnd()*5,cy=-elevation+ht/2;
box(tx,cy,tz,w,ht,d,i%2?'788b91':'939c9e',0);box(tx,cy,tz+d/2+.03,w*.94,ht*.94,.055,'91a2a3',3);for(let k=1;k<ht;k+=2.9)box(tx,-elevation+k,tz+d/2+.07,w*.93,.10,.08,'b7b9b1',0);for(let j=0;j<3;j++)box(tx+(j-1)*w*.29,cy,tz+d/2+.09,.08,ht*.96,.06,'687e84',0);
}
const tx=-22,tz=-96,base=-elevation;for(let i=0;i<7;i++){let h=14-i*1.3;let y=base+i*10+7;box(tx,y,tz,7-i*.78,h,6-i*.65,'99aaa9',3)}cyl(tx,base+78,tz,.25,19,'b4bfbb',3,0,.04,8)
}
exterior();
if(f.floor===0){
room('hall','Парадный холл',a,c,b,-.3,'hall',[0,0]);room('reception','Ресепшен',a,-.3,-1.7,3.1,'reception',[-3.4,1.8]);room('lounge','Лаунж',1.7,-.3,b,3.1,'lounge',[3.5,1.6]);room('lift','Лифтовая группа',a,3.1,b,e,'lift',[0,4.6]);
rug(0,-3.3,5.6,4.2,'a7977e');cyl(0,.58,-3.1,1.1,.19,stone,1);cyl(0,.15,-3.1,.68,.3,bronze,3);blocks.push({x:0,z:-3.1,w:2.05,d:2.05});cyl(0,.90,-3.1,.17,.41,bronze,3);plant(0,-3.1,1.3);
for(let s of [-1,1]){box(s*(X-1.0),H/2,-.55,.74,H,.64,stone,1);box(s*(X-1),H/2,-.14,.11,H,.07,bronze,3);plant(s*(X-.7),-Z+.8,1.8);sofa(s*(X-1.3),-3.1,2.8,s*PI/2);lowTable(s*(X-2.6),-3.1,.63);}
rounded(-4.4,.62,2.8,4.2,1.13,1.03,.3,stone,1,0,0,true);rounded(-4.4,1.22,2.8,4.25,.1,1.08,.3,p.wood,2);for(let i=0;i<16;i++)box(-6.25+i*.24,.63,2.28,.07,.98,.04,bronze,3);
rug(4.4,1.52,4.5,3.6);sofa(4.4,2.7,3.1);chair(2.8,.6,-PI/2);chair(5.95,.6,PI/2);lowTable(4.4,1.1,.77);lamp(6.6,2.5);
for(let i=0;i<3;i++){let x=-3.6+i*3.6;box(x,1.26,Z-.17,1.8,2.5,.20,bronze,3);box(x,1.26,Z-.30,1.57,2.32,.07,'8f8170',3);box(x,1.26,Z-.35,.018,2.3,.018,dark,3);box(x+1.08,1.35,Z-.26,.1,.25,.07,'c9b181',3);box(x+1.08,1.43,Z-.31,.045,.06,.025,'ffe1a2',0,.9)}
pendant(0,-3.1,1.55);pendant(0,-3.1,.98);pendant(0,1.1,.72);for(let i=0;i<4;i++)lightStrip(-4.5+i*3,Z-1.2,1.5,.09)
}else{
const hall=room('hall','Прихожая',-C,split,C,e,'hall',[0,e-.95]);hall.yaw=0;
const living=room('living','Панорамный салон',a,c,0,split,'living',[-.40,split-.65]);living.yaw=-.48;
const diningRoom=room('dining','Кухня-столовая',0,c,b,split,'dining',[.45,split-.65]);diningRoom.yaw=.46;
const sideRooms=[];
const leftSplit=f.beds===1?3.6:f.beds===2?3.5:2.4,rightSplit=f.beds===1?3.7:3.2;
const definitions=[
{side:-1,start:split,end:leftSplit,type:'bed',id:'master',name:'Мастер-спальня'},
{side:-1,start:leftSplit,end:e,type:f.beds>=3?'bed':'bath',id:f.beds>=3?'bed2':'bath1',name:f.beds>=3?'Вторая спальня':'Ванная'},
{side:1,start:split,end:rightSplit,type:f.beds===1?'study':'bed',id:f.beds===1?'study':'guest',name:f.beds===1?(f.floor%2?'Кабинет':'Кухня-столовая'):(f.beds===3?'Третья спальня':'Гостевая спальня')},
{side:1,start:rightSplit,end:e,type:f.floor===20?'spa':f.beds===1?'bath': 'bath',id:f.floor===20?'spa':'bath2',name:f.floor===20?'Приватный SPA':f.beds===1?'Гостевая ванная':'Ванная / SPA'}];
for(let o of definitions){const x1=o.side<0?a:C,x2=o.side<0?-C:b;const dz=doorwayX(o.side*C,o.start,o.end);let r=room(o.id,o.name,x1,o.start,x2,o.end,o.type,[o.side*(C+.50),dz]);r.yaw=o.side*PI/2;sideRooms.push(r)}
for(let s of [-1,1]){let x=s*(X+C)/2;wall(x,split,X-C,.16);wall(x,s===-1?leftSplit:rightSplit,X-C,.16);box(s*(C-.14),H/2,Z-.35,.11,H,.47,p.wood,2);box(s*(C-.13),1.2,Z-.13,.035,2.1,.05,bronze,3)}
box(0,.025,Z-1.12,2.0,.04,2.0,p.rug,4);
for(let i=0;i<4;i++)lightStrip(0,split+.9+i*1.9,.8,.075);
box(0,1.25,Z-.09,1.65,2.50,.10,dark,2);box(0,1.25,Z-.16,1.52,2.39,.06,p.wood,2);box(.58,1.10,Z-.23,.06,.36,.065,bronze,3);
// Side bedrooms, bathrooms and studies, accessible from the hallway.
for(const r of sideRooms){const side=r.cx<0?-1:1,depth=r.z2-r.z1,width=r.x2-r.x1,outer=side<0?r.x1:r.x2;
box(r.cx,.008,r.cz,width-.12,.014,depth-.12,r.type==='bath'||r.type==='spa'?stone:p.wood,r.type==='bath'||r.type==='spa'?1:2);
if(r.type==='bed'){
// External-wall-aligned bed, clear path from corridor.
let px=side*(X-1.48),pz=r.cz;box(side*(X-.10),1.40,pz,.15,2.76,Math.min(depth-.28,3.15),p.wood,2);for(let i=0;i<8;i++)box(side*(X-.20),1.40,pz-1.15+i*.32,.055,2.76,.04,bronze,3);
const size=Math.min(1.8,depth-.7);rug(px-side*.35,pz,Math.min(width-.25,3.6),Math.min(depth-.20,2.9),p.rug);bed(px,pz,size,side*PI/2);
if(depth>3.5){consoleAt(r.cx,r.z1+.38,Math.min(width-.4,1.7),0);art(r.cx,r.z1+.11,0)}lamp(side*(X-.45),r.z2-.48);
}else if(r.type==='study'){
if(f.floor%2===0){kitchen(r.cx,r.z1+.50,width-.5,.82);dining(r.cx,r.cz+.42,.8);}
else{rug(r.cx,r.cz,Math.min(3.2,width-.3),Math.min(depth-.4,3.35));rounded(r.cx,.76,r.z1+.78,2.0,.12,.72,.08,stone,1,0,0,true);box(r.cx,.36,r.z1+.78,1.75,.71,.12,p.wood,2);chair(r.cx,r.z1+1.52,0);box(r.cx,.98,r.z1+.75,.52,.33,.05,black,3);box(r.cx,1.75,r.z1+.18,2.7,.12,.34,p.wood,2);sofa(r.cx,r.z2-.70,1.8);plant(outer-side*.50,r.z2-.7)}}
else {vanity(r.cx,r.z1+.45,Math.min(1.55,width*.47));if(r.type==='spa'||f.floor>=10){tub(outer-side*.92,r.z2-.65)}else{rounded(outer-side*.68,.06,r.z2-.70,1.12,.08,1.12,.05,'e4ded0',1);box(outer-side*.13,1.1,r.z2-.7,.04,2.1,1.1,bronze,3);box(outer-side*.27,1.81,r.z2-.7,.27,.055,.26,bronze,3)}
toilet(r.cx-side*.68,r.z2-.61);for(let i=0;i<3;i++)lightStrip(r.cx,r.z1+.5+i*(depth-1)/2,.3,.065)}
lightStrip(r.cx,r.cz,Math.min(width-.5,1.6),.08);
}
// Great room: balanced circular or straight salon, unobstructed center path to windows.
const left=-X*.48,right=X*.51,zL=split-2.95;
rug(left,zL,Math.min(4.7,X-.2),3.7,p.rug);
if(f.floor%4===3||f.floor===11||f.floor===20){sofa(left-.9,zL,2.6,-PI/2);sofa(left+.15,zL+1.23,2.6,0);chair(left+.97,zL-.8,PI/2);lowTable(left+.1,zL-.18,.66);}
else{sofa(left,zL+1.17,Math.min(3.2,X-.7));chair(left-1.14,zL-.75,-PI/3);chair(left+1.14,zL-.75,PI/3);lowTable(left,zL-.1,.69);}
pendant(left,zL,.72+(f.floor>=16?.18:0));lamp(-X+.48,split-.65);plant(-X+.52,-Z+.75,1.2);
consoleAt(-X+.36,zL-.1,2.5,PI/2);box(-X+.16,1.42,zL-.1,.075,.89,1.62,black,3);box(-X+.21,1.42,zL-.1,.026,.84,1.56,'48504d',3);
dining(right,split-2.3,1+(f.floor>=16?.10:0));kitchen(right,-Z+.92,Math.min(3.2,X-.5),.72);plant(X-.5,-Z+.6,1.05);plant(X-.45,split-.5);
lightStrip(left,split-.24,3.4,.055);lightStrip(right,split-.24,3.4,.055);
}
const start=f.floor===0?[0,Z-1.7]:[0,Z-.95];const inside=(x,z,r=.22)=>x>=-X+.17+r&&x<=X-.17-r&&z>=-Z+.17+r&&z<=Z-.17-r&&!blocks.some(b=>Math.abs(x-b.x)<b.w/2+r&&Math.abs(z-b.z)<b.d/2+r);
function nearest(x,z){if(inside(x,z))return[x,z];for(let a=.12;a<2.6;a+=.14)for(let i=0;i<32;i++){const t=i*PI/16,xx=x+Math.cos(t)*a,zz=z+Math.sin(t)*a;if(inside(xx,zz))return[xx,zz]}return start}
for(const r of rooms)r.spawn=nearest(...r.spawn);
return{info:f,vertices:new Float32Array(verts),faces,blocks,rooms,width:W,length:L,height:H,start,inside,nearest};
}
root.WalkWorld={info,build};
if(typeof module!=='undefined')module.exports=root.WalkWorld;
})(typeof window==='undefined'?globalThis:window);
