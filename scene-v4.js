/* VYBE — self-contained WebGL architectural renderer. Original procedural geometry. */
(function(){
'use strict';
let canvas=document.getElementById('scene'),gl=null,ctx=null,svg=null;
try{gl=canvas.getContext('webgl',{antialias:true,alpha:true,premultipliedAlpha:false})}catch(e){}
if(!gl){
try{ctx=canvas.getContext('2d')}catch(e){}
if(!ctx){const next=canvas.cloneNode();canvas.replaceWith(next);canvas=next;try{ctx=canvas.getContext('2d')}catch(e){}}
if(!ctx){svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.id='scene';svg.setAttribute('role','img');svg.setAttribute('aria-label','Интерактивная трёхмерная модель резиденции');canvas.replaceWith(svg);canvas=svg}
}
const V=(x,y,z)=>[x,y,z],add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,n)=>a.map(v=>v*n),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>mul(a,1/(Math.hypot(...a)||1)),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rgb=(hex)=>{let n=parseInt(hex.replace('#',''),16);return[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255]};
const shader=(type,source)=>{let s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};
let prog,buffer;const loc={};
if(gl){prog=gl.createProgram();
gl.attachShader(prog,shader(gl.VERTEX_SHADER,'attribute vec3 aPos,aNormal,aColor;attribute float aGlow;uniform vec3 uEye,uRight,uUp,uForward;uniform vec2 uSize;varying vec3 vPos,vNormal,vColor;varying float vGlow,vDepth;void main(){vec3 p=aPos-uEye;float d=dot(p,uForward);gl_Position=vec4(dot(p,uRight)/uSize.x,dot(p,uUp)/uSize.y,(d-2.0)/150.0*2.0-1.0,1.0);vPos=aPos;vNormal=aNormal;vColor=aColor;vGlow=aGlow;vDepth=d;}'));
gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,'precision mediump float;varying vec3 vPos,vNormal,vColor;varying float vGlow,vDepth;uniform float uNight,uCity;uniform vec3 uEye;void main(){vec3 n=normalize(vNormal);vec3 l=normalize(vec3(-0.65,0.9,0.55));float d=max(0.0,dot(n,l));float diffuse=0.76+0.34*d;vec3 day=vColor*diffuse;vec3 night=vColor*vec3(0.37,0.49,0.58)*(0.65+0.45*d);vec3 col=mix(day,night,uNight);col=mix(col,vec3(1.,0.78,0.43),clamp(vGlow*(0.2+0.8*uNight),0.,1.));float fog=clamp((vDepth-55.)/68.,0.,0.82)*uCity;vec3 fogColor=mix(vec3(0.71,0.78,0.77),vec3(0.14,0.24,0.29),uNight);col=mix(col,fogColor,fog);gl_FragColor=vec4(col,1.);}'));
gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));gl.useProgram(prog);
['aPos','aNormal','aColor','aGlow'].forEach(n=>loc[n]=gl.getAttribLocation(prog,n));['uEye','uRight','uUp','uForward','uSize','uNight','uCity'].forEach(n=>loc[n]=gl.getUniformLocation(prog,n));
buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);for(const [n,size,offset] of [['aPos',3,0],['aNormal',3,3],['aColor',3,6],['aGlow',1,9]]){gl.enableVertexAttribArray(loc[n]);gl.vertexAttribPointer(loc[n],size,gl.FLOAT,false,40,offset*4)}
gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.clearColor(0,0,0,0);}
let vertices=[],polys=[],dirty=true,lastFrame="",count=0,scene='tower',floor=18,unit=1,selectedRoom='living',night=0,nightGoal=0,auto=false,rooms=[],cam={az:.66,el:.15,scale:18.8,target:[0,14.4,0]},goal={...cam,target:[...cam.target]},basis={},size={w:1,h:1},nightMode=false;const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let seed=1;function rand(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
function poly(points,co,g,n){const color=typeof co==='string'?rgb(co):co,normal=n||norm(cross(sub(points[1],points[0]),sub(points[2],points[0])));let center=[0,0,0];for(const p of points)center=add(center,p);center=mul(center,1/points.length);polys.push({points,color,normal,center,glow:g,light:Math.max(0,dot(normal,norm([-.65,.9,.55])))})}
function tri(a,b,c,co,g=0,n=null){if(!gl){poly([a,b,c],co,g,n);return}const color=typeof co==='string'?rgb(co):co,normal=n||norm(cross(sub(b,a),sub(c,a)));for(const p of [a,b,c])vertices.push(...p,...normal,...color,g)}
function quad(a,b,c,d,co,g=0,n=null){if(!gl){poly([a,b,c,d],co,g,n);return}tri(a,b,c,co,g,n);tri(a,c,d,co,g,n)}
function box(x,y,z,w,h,d,co,g=0,angle=0){const c=Math.cos(angle),s=Math.sin(angle),p=(a,b,k)=>[x+a*c+k*s,y+b,z-a*s+k*c],a=p(-w/2,-h/2,-d/2),b=p(w/2,-h/2,-d/2),cc=p(w/2,h/2,-d/2),dd=p(-w/2,h/2,-d/2),e=p(-w/2,-h/2,d/2),f=p(w/2,-h/2,d/2),gg=p(w/2,h/2,d/2),hh=p(-w/2,h/2,d/2);quad(a,dd,cc,b,co,g);quad(e,f,gg,hh,co,g);quad(a,e,hh,dd,co,g);quad(b,cc,gg,f,co,g);quad(dd,hh,gg,cc,co,g);quad(a,b,f,e,co,g)}
function cylinder(x,y,z,r,h,co,segments=12,taper=1,g=0){for(let i=0;i<segments;i++){let a=2*Math.PI*i/segments,b=2*Math.PI*(i+1)/segments,pt=(ang,R,Y)=>[x+Math.cos(ang)*R,Y,z+Math.sin(ang)*R],p=pt(a,r,y-h/2),q=pt(b,r,y-h/2),u=pt(b,r*taper,y+h/2),v=pt(a,r*taper,y+h/2);quad(p,v,u,q,co,g);tri([x,y+h/2,z],u,v,co,g,[0,1,0]);tri([x,y-h/2,z],p,q,co,g,[0,-1,0])}}
function tree(x,z,scale=1){box(x,.5*scale,z,.12*scale,1*scale,.12*scale,'796a50');for(let i=0;i<5;i++){let a=i*1.256;let xx=x+Math.sin(a)*.25*scale,zz=z+Math.cos(a)*.25*scale;cylinder(xx,1.15*scale,zz,.42*scale,.65*scale,i%2?'718d6f':'607d67',6,.35)}}
function palm(x,z){cylinder(x,1.05,z,.12,2.1,'9e8e73',8,.55);for(let i=0;i<7;i++){const a=i*Math.PI*2/7,dx=Math.sin(a),dz=Math.cos(a);box(x+dx*.44,2.05,z+dz*.44,.2,.08,1.05,'547f6c',0,a)}}
function tower(){
seed=161;const stone='b9b8a8',trim='e4dfcb',steel='627575',dark='3d6268';
box(0,-.17,0,192,.3,192,'b2c4c0');box(0,-.02,0,78,.07,75,'a7b9b2');
for(let j=0;j<13;j++){let x=-60+j*10;box(x,.05,-25,7.8,.12,28,'a8b6ae');box(x,.07,28,8,.12,17,'b1bdb5');}
for(let i=0;i<(svg?26:55);i++){let a=rand()*Math.PI*2,dist=26+rand()*39,x=Math.cos(a)*dist,z=Math.sin(a)*dist,h=1+rand()*10;if(Math.abs(x)<20 && z>0)continue;let w=2+rand()*4,d=2+rand()*4;box(x,h/2,z,w,h,d,['9caca8','899e9e','b0b9b1','92a5a4'][i%4]);box(x,h+.1,z,w+.1,.18,d+.1,'b6c1b8');for(let k=1;k<h;k+=svg?2:.85)box(x,k,z+d/2+.03,w*.8,.08,.08,'778f91',rand()>.86?.6:0)}
box(0,.02,0,25,.15,26,'d7d3c4');box(0,.13,0,17,.16,23,'d3caba');box(0,.25,0,13,.30,14,'aaa99d');
box(0,.68,0,11.8,.85,10.8,'b8b2a1');box(0,1.22,0,12.6,.30,11.6,trim);box(0,1.78,0,10.5,1.0,9.7,dark);
for(let s of [-1,1])for(let i=-4;i<=4;i++){box(i*1.16,1.79,s*4.9,.13,1.08,.14,trim);box(s*5.25,1.79,i*1.03,.14,1.08,.13,trim)}
box(0,2.39,0,12,.23,10.8,trim);
for(let f=1;f<=26;f++){
const y=2.48+(f-.5)*1.0,t=(f-1)/25,w=10.4-1.8*t,d=8.9-1.4*t,cx=.8*t,cz=-.38*t,sel=f===floor;
const glass=sel?'8c8268':f%4===0?'5b8589':'608287',edge=sel?'ecd5a2':trim,glow=sel?.73:0;
box(cx,y,cz,w,.80,d,glass,sel?.1:0);box(cx,y-.475,cz,w+.84,.12,d+.82,edge,glow);box(cx,y+.44,cz,w+.84,.1,d+.82,edge,glow);
for(let i=0,N=svg?6:10;i<N;i++){let xx=cx-w/2+.25+i*(w-.5)/(N-1);for(let s of [-1,1]){const color=sel?'c8b58c':(rand()>.52?'73999b':'547b80');box(xx,y,cz+s*(d/2+.025),(w-.7)/N,.71,.05,color,sel?.2:rand()>.87?.82:0);box(xx+(w-.5)/(N*2-1),y,cz+s*(d/2+.06),.039,.80,.08,steel)}}
for(let i=0,N=svg?5:8;i<N;i++){let zz=cz-d/2+.26+i*(d-.52)/(N-1);for(let s of [-1,1]){box(cx+s*(w/2+.025),y,zz,.055,.72,(d-.8)/N,sel?'a69470':(rand()>.5?'77979a':'4b7077'),sel?.22:rand()>.89?.78:0);box(cx+s*(w/2+.05),y,zz+(d-.5)/(N*2),.08,.76,.045,steel)}}
for(let s of [-1,1]){box(cx+s*(w/2-.16),y,cz+d/2+.11,.18,.84,.13,stone);box(cx+s*(w/2-.16),y,cz-d/2-.11,.18,.84,.13,stone);box(cx,y+.24,cz+s*(d/2+.36),w+.45,.036,.07,sel?'d6c196':'98acaa',sel?.3:0)}
// Offset terraces give the facade a recognizable terraced silhouette.
if(f%6===0||f===26){box(cx+w/2+.40,y-.37,cz+.1,1.3,.16,d+.8,trim);for(let i=0;i<3;i++){box(cx+w/2+.75,y-.22,cz-d/3+i*d/3,.55,.24,.68,'a7a78c');cylinder(cx+w/2+.75,y+.03,cz-d/3+i*d/3,.24,.36,'78937b',6,.35)}}
}
const top=28.65;box(.8,top,-.38,9.7,.3,8.5,trim);box(.6,top+.5,-.4,6.7,.8,4.2,'a7aa9c');box(.6,top+.98,-.4,7.3,.18,4.8,trim);box(.6,top+1.25,-.4,5.1,.42,3.8,'68848a');
for(let i=0;i<5;i++){box(-2.2+i*1.4,top+1.25,1.75,.12,.65,.12,trim);box(-2.2+i*1.4,top+1.55,1.05,.14,.12,1.6,trim)}
// Reflecting pool and landscaped podium.
box(0,.25,9.6,11.7,.13,4.2,'ece5d1');box(0,.34,9.6,10.9,.08,3.35,'79a7aa');for(let i=0;i<15;i++)box(-5+i*.72,.39,9.6,.035,.01,3.1,'a2c2bd');for(let i=0;i<4;i++){box(-4+i*2.7,.45,12.2,1.55,.18,.62,'e8e4d7');box(-4+i*2.7,.6,12.42,1.55,.43,.13,'e8e4d7')}
for(let s of [-1,1]){box(s*8,.15,0,3.6,.18,19.5,'a4b09a');for(let i=0;i<5;i++)palm(s*8.6,-7.2+i*3.7);for(let i=0;i<2;i++)tree(s*10,8+i*3,.85)}
box(0,.09,15.2,12.8,.12,1.25,'dbd8cb');for(let i=0;i<5;i++)box(-4.8+i*2.4,.15,15.2,.08,.03,1.3,'b5b4a7')
}
const palette={wall:'d8d1c1',wood:'aa8265',floor:'d1bca6',cloth:'eee8dc',cushion:'bdab91',dark:'515a55',marble:'e8e4d9',green:'6d8b72',glass:'86a5a5'};
function wall(x,z,w,d,h=1.13){box(x,h/2+.06,z,w,h,d,palette.wall);box(x,h+.07,z,w+.03,.045,d+.03,'b7aa94')}
function sofa(x,z,w=2.5,a=0){const p=(xx,zz)=>[x+xx*Math.cos(a)+zz*Math.sin(a),z-xx*Math.sin(a)+zz*Math.cos(a)];function part(xx,y,zz,ww,hh,dd,c){let q=p(xx,zz);box(q[0],y,q[1],ww,hh,dd,c,0,a)}part(0,.24,0,w,.40,.96,palette.cloth);part(0,.63,-.39,w,.55,.24,palette.cloth);part(-w/2+.13,.53,0,.26,.38,.95,palette.cloth);part(w/2-.13,.53,0,.26,.38,.95,palette.cloth);for(let i=0;i<3;i++)part((i-1)*w*.26,.48,.02,w*.24,.12,.68,i===0?'c4a98b':'e0d7c8')}
function bed(x,z,w=1.55){box(x,.23,z,w,.36,2.04,palette.wood);box(x,.47,z,w-.08,.30,1.94,palette.cloth);box(x,.64,z-.9,w+.10,.85,.16,'b2a18c');box(x,.66,z+.32,w-.07,.13,1.02,'aaa78c');for(let i of [-1,1])box(x+i*w*.22,.68,z-.55,w*.37,.14,.38,'f4f0e5')}
function plant(x,z){cylinder(x,.23,z,.19,.4,'bc9e7c',10,.8);for(let i=0;i<4;i++)cylinder(x+Math.cos(i*1.57)*.09,.61,z+Math.sin(i*1.57)*.09,.16,.53,'769379',6,.25)}
function chair(x,z,a=0){box(x,.32,z,.44,.47,.44,'b59a79',0,a);box(x,.65,z-.16,.44,.42,.12,'cdb79b',0,a)}
function apartment(){
const W=unit===0?10:unit===1?12:14,D=9,half=W/2,backZ=-2.3,bdCount=unit+1,bathW=unit===0?2:2.5;
box(0,-.13,0,W+.34,.25,D+.34,'b1a695');box(0,.015,0,W,.05,D,palette.floor);
for(let i=0;i<Math.ceil(W/.25);i++)box(-half+i*.25,.048,0,.011,.007,D,'b69f86');
wall(-half,0,.16,D);wall(half,0,.16,D);wall(0,-D/2,W,.16);
const backWidth=W-bathW,bw=backWidth/bdCount;
for(let i=0;i<bdCount;i++){let left=-half+i*bw,x=left+bw/2;let id='bed'+(i+1);rooms.push({id,name:bdCount>1?'Спальня '+(i+1):'Спальня',pos:[x,.88,-2.16],desc:'Спокойное приватное пространство с натуральными материалами и встроенным хранением.'});if(i>0)wall(left,-2.3,.13,4.4);wall(left+bw*.32,-.13,bw*.64,.13);box(x,.065,-2.3,bw-.6,.035,3.6,'c4b8aa');bed(x,-2.55,Math.min(1.65,bw*.67));box(x-bw*.34,.25,-3.15,.42,.44,.46,'ae9277');box(x+bw*.34,.25,-3.15,.42,.44,.46,'ae9277');box(x,.55,-4.06,bw*.79,.94,.52,'a69178');}
const bathX=half-bathW/2;wall(half-bathW,-2.3,.13,4.4);wall(bathX,-.13,bathW-.78,.13);rooms.push({id:'bath',name:'Ванная',pos:[bathX,.9,-2.2],desc:'Лаконичная ванная комната с каменными поверхностями и отдельной душевой зоной.'});
box(bathX,.055,-2.3,bathW-.15,.055,4.25,'dedbd1');for(let i=0;i<4;i++)box(bathX,.09,-3.8+i*.85,bathW-.15,.012,.014,'b7b9b1');
const baths=unit===0?1:unit===1?2:3;for(let i=1;i<baths;i++)wall(bathX,-4.4+4.25*i/baths,bathW-.12,.11,.80);
for(let i=0;i<baths;i++){let z=-4.4+(i+.5)*4.25/baths;box(bathX-.47,.39,z,.62,.7,.43,'e6e5dc');box(bathX-.47,.77,z,.72,.10,.53,'f1eee5');cylinder(bathX+.48,.19,z,.22,.33,'f1eee2',12);box(bathX+.48,.46,z-.14,.39,.39,.12,'e6e6de')}
const kitchenW=unit===0?3.5:3.75,kx=-half+kitchenW/2,lx=(kitchenW)/2;
rooms.unshift({id:'living',name:'Гостиная',pos:[lx,.8,2.55],desc:'Открытая гостиная, мягкая мебель, обеденная зона и выход на панорамную террасу.'},{id:'kitchen',name:'Кухня',pos:[kx,.9,2.05],desc:'Кухонный остров, встроенная техника и натуральная каменная столешница.'});
box(kx,.46,.38,kitchenW-.25,.90,.63,palette.wood);box(kx,.94,.38,kitchenW-.18,.10,.71,palette.marble);box(kx-kitchenW*.32,.998,.38,.60,.025,.42,'505c5b');for(let i=0;i<4;i++)cylinder(kx-kitchenW*.32+(i%2-.5)*.24,1.025,.38+(Math.floor(i/2)-.5)*.16,.065,.014,'242e2c',10);
box(kx,.45,2.32,1.9,.84,.85,palette.wood);box(kx,.91,2.32,2.02,.11,.95,palette.marble);for(let i of [-1,1])chair(kx+i*.55,3.05);
box(lx,.067,2.38,Math.min(4.4,W-kitchenW-.8),.05,3.2,'c2b5a2');sofa(lx,1.07,Math.min(3.2,W-kitchenW-1));sofa(half-.75,2.33,1.7,-Math.PI/2);box(lx,.29,2.6,1.48,.46,.81,'ad9275');box(lx,.54,2.6,1.56,.075,.89,palette.marble);box(lx,.35,4.02,2.45,.62,.40,'9e866d');box(lx,1.03,4.05,1.7,.78,.08,'333d3e');plant(half-.58,.52);
if(W>10){cylinder(-.65,.55,2.2,.60,.08,palette.wood,20);cylinder(-.65,.28,2.2,.1,.54,palette.dark);chair(-1.28,2.2,Math.PI/2);chair(-.1,2.2,-Math.PI/2)}
// Continuous terrace with low architectural glazing and planters.
box(0,-.09,5.3,W+.28,.17,1.55,'c1b7a5');for(let i=0;i<Math.ceil(W/.4);i++)box(-half+i*.4,.014,5.3,.018,.012,1.5,'9f9e91');
for(let i=0;i<Math.ceil(W/1.2);i++){let x=-half+.25+i*1.2;box(x,.39,6.01,1.1,.72,.045,'9fb9b5');box(x,.75,6.01,1.1,.045,.055,'ddd9cb');box(x-.53,.39,6.01,.04,.74,.06,'898f89')}
box(-half+.65,.32,5.35,1.2,.53,.60,'b1a78f');box(half-.65,.32,5.35,1.2,.53,.60,'b1a78f');plant(-half+.65,5.35);plant(half-.65,5.35);
for(let i=-half+.6;i<half;i+=1.2){box(i,.27,4.44,1.1,.42,.045,'92aba8');box(i,.49,4.44,1.1,.045,.045,'a7aaa1')}
}
function build(){vertices=[];polys=[];rooms=[];if(scene==='tower')tower();else apartment();if(gl){gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);count=vertices.length/10;vertices=[]}dirty=true}
function defaultCamera(){const mobile=innerWidth<=760;if(scene==='tower')return{az:.68,el:.16,scale:mobile?20:18.8,target:[0,mobile?14.1:14.2,0]};if(scene==='plan')return{az:.58,el:.72,scale:mobile?10.3:10.1,target:[0,.12,.4]};const r=rooms.find(x=>x.id===selectedRoom)||rooms[0];return{az:.55,el:.52,scale:mobile?5.4:5.0,target:r?[r.pos[0],.45,r.pos[2]]:[0,.5,1]}}
function resize(){const rect=canvas.getBoundingClientRect(),previous=size,DPR=Math.min(devicePixelRatio||1,2);size={w:rect.width||1,h:rect.height||1};const w=Math.round(size.w*DPR),h=Math.round(size.h*DPR);if(svg){if(previous.w!==size.w||previous.h!==size.h){svg.setAttribute('viewBox','0 0 '+size.w+' '+size.h);dirty=true}return}if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;if(gl)gl.viewport(0,0,w,h);dirty=true}}
function project(p){const v=sub(p,basis.eye);return{x:size.w/2+dot(v,basis.right)/basis.hw*size.w/2,y:size.h/2-dot(v,basis.up)/basis.hh*size.h/2}}
function updateMarkers(){const label=document.getElementById('floor-label');label.hidden=scene!=='tower';if(scene==='tower'){const y=2.48+(floor-.5),t=(floor-1)/25,w=10.4-1.8*t,d=8.9-1.4*t,x=.8*t,z=-.38*t;let points=[[x+w/2+.47,y,z+d/2],[x+w/2+.47,y,z-d/2],[x-w/2-.47,y,z+d/2],[x-w/2-.47,y,z-d/2]].map(project);let p=points.sort((a,b)=>b.x-a.x)[0];label.style.left=(p.x+3)+'px';label.style.top=(p.y-13)+'px'}
for(const b of document.querySelectorAll('.room-marker')){const r=rooms.find(r=>r.id===b.dataset.room);if(!r)continue;const p=project(r.pos);b.style.left=p.x+'px';b.style.top=p.y+'px';b.hidden=scene!=='plan'||p.x<12||p.x>size.w-12||p.y<25||p.y>size.h-25}}
function drawFallback(){
const pixel=canvas.width/size.w;if(ctx){ctx.setTransform(pixel,0,0,pixel,0,0);ctx.clearRect(0,0,size.w,size.h)}const paths=[];
const visible=[],eye=basis.eye,f=basis.forward;
for(const p of polys){
if(dot(p.normal,f)>=-.015)continue;
const center=sub(p.center,eye),depth=dot(center,f);if(depth<0||depth>156)continue;
const pts=p.points.map(project),xs=pts.map(pt=>pt.x),ys=pts.map(pt=>pt.y);
if(Math.min(...xs)>size.w+2||Math.max(...xs)<-2||Math.min(...ys)>size.h+2||Math.max(...ys)<-2)continue;
const large=(scene==='tower'&&p.normal[1]>.8&&p.center[1]<.28&&Math.max(...xs)-Math.min(...xs)>size.w*1.1)||(scene!=='tower'&&p.normal[1]>.8&&p.center[1]<.12);
visible.push({p,pts,depth:large?200-p.center[1]*20:depth});
}
visible.sort((a,b)=>b.depth-a.depth);
for(const {p,pts,depth} of visible){
const d=.76+.34*p.light,nd=.65+.45*p.light,fog=scene==='tower'?clamp((Math.min(depth,125)-55)/68,0,.82):0,glow=clamp(p.glow*(.2+.8*night),0,1);
const warm=[1,.78,.43],nightScale=[.37,.49,.58],fogDay=[.71,.78,.77],fogNight=[.14,.24,.29];
const c=p.color.map((v,i)=>{let color=v*d*(1-night)+v*nightScale[i]*nd*night;color=color*(1-glow)+warm[i]*glow;return Math.round(clamp(color*(1-fog)+(fogDay[i]*(1-night)+fogNight[i]*night)*fog,0,1)*255)});
const color='rgb('+c.join(',')+')';if(svg){paths.push('<polygon points="'+pts.map(q=>q.x.toFixed(1)+','+q.y.toFixed(1)).join(' ')+'" fill="'+color+'" stroke="'+color+'" stroke-width=".55"/>');continue}ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(pts[0].x,pts[0].y);for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i].x,pts[i].y);ctx.closePath();ctx.fill();ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=.55;ctx.stroke()
}if(svg)svg.innerHTML=paths.join('')
}
let lastSVG=0;function animate(){requestAnimationFrame(animate);if(svg&&Date.now()-lastSVG<100)return;if(svg)lastSVG=Date.now();resize();if(document.hidden)return;if(auto)goal.az+=.004;const k=reduced?1:.11;for(let key of ['az','el','scale'])cam[key]+=(goal[key]-cam[key])*k;cam.target=cam.target.map((x,i)=>x+(goal.target[i]-x)*k);night+=(nightGoal-night)*.08;
const offset=[Math.sin(cam.az)*Math.cos(cam.el)*54,Math.sin(cam.el)*54,Math.cos(cam.az)*Math.cos(cam.el)*54],eye=add(cam.target,offset),f=norm(sub(cam.target,eye)),r=norm(cross(f,[0,1,0])),u=norm(cross(r,f));
let hh=cam.scale,hw=hh*size.w/size.h;basis={eye,forward:f,right:r,up:u,hw,hh};const frame=[cam.az,cam.el,cam.scale,...cam.target,night,size.w,size.h].map(v=>v.toFixed(3)).join(',');if(!dirty&&frame===lastFrame)return;lastFrame=frame;dirty=false;if(gl){gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform3fv(loc.uEye,eye);gl.uniform3fv(loc.uRight,r);gl.uniform3fv(loc.uUp,u);gl.uniform3fv(loc.uForward,f);gl.uniform2f(loc.uSize,hw,hh);gl.uniform1f(loc.uNight,night);gl.uniform1f(loc.uCity,scene==='tower'?1:0);gl.drawArrays(gl.TRIANGLES,0,count)}else drawFallback();updateMarkers()}
function rayHit(x,y){if(scene!=='tower'||!basis.eye)return 0;let orig=add(add(basis.eye,mul(basis.right,(x/size.w*2-1)*basis.hw)),mul(basis.up,(1-y/size.h*2)*basis.hh)),d=basis.forward,best=Infinity,hit=0;for(let n=1;n<=26;n++){const t=(n-1)/25,w=10.4-1.8*t,dep=8.9-1.4*t,cx=.8*t,cz=-.38*t,cy=2.48+n-.5,min=[cx-w/2-.45,cy-.5,cz-dep/2-.45],max=[cx+w/2+.45,cy+.5,cz+dep/2+.45];let lo=0,hi=Infinity;for(let a=0;a<3;a++){if(Math.abs(d[a])<1e-6){if(orig[a]<min[a]||orig[a]>max[a])lo=Infinity;continue}let l=(min[a]-orig[a])/d[a],h=(max[a]-orig[a])/d[a];lo=Math.max(lo,Math.min(l,h));hi=Math.min(hi,Math.max(l,h))}if(lo<=hi&&lo<best){best=lo;hit=n}}return hit}
let pointers=new Map(),last,travel=0,pinch=0;
canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);last=[e.clientX,e.clientY];travel=0;pinch=0;auto=false;window.dispatchEvent(new CustomEvent('vybe:auto',{detail:false}))});
canvas.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;let p=[e.clientX,e.clientY];pointers.set(e.pointerId,p);if(pointers.size===2){let a=[...pointers.values()],distance=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]);if(pinch)goal.scale=clamp(goal.scale*pinch/distance,2.8,32);pinch=distance;travel=20;last=p;return}const dx=p[0]-last[0],dy=p[1]-last[1];travel+=Math.abs(dx)+Math.abs(dy);goal.az-=dx*.009;goal.el=clamp(goal.el+dy*.007,.03,1.42);last=p});
canvas.addEventListener('pointerup',e=>{if(pointers.size===1&&travel<7){let rect=canvas.getBoundingClientRect(),n=rayHit(e.clientX-rect.x,e.clientY-rect.y);if(n)window.dispatchEvent(new CustomEvent('vybe:floor',{detail:n}))}pointers.delete(e.pointerId);pinch=0});canvas.addEventListener('pointercancel',e=>pointers.delete(e.pointerId));
canvas.addEventListener('wheel',e=>{e.preventDefault();goal.scale=clamp(goal.scale*Math.exp(e.deltaY*.001),2.8,32)},{passive:false});
window.VybeScene={renderer:gl?'WebGL':ctx?'Canvas 3D':'SVG 3D',setView(v){scene=v;build();goal=defaultCamera();cam.scale=Math.max(cam.scale,goal.scale);return rooms},setFloor(n){floor=n;if(scene==='tower')build()},setUnit(n){unit=n;build();if(scene!=='tower'){if(!rooms.some(r=>r.id===selectedRoom))selectedRoom='living';goal=defaultCamera()}return rooms},setRoom(id){selectedRoom=id;if(scene==='room')goal=defaultCamera()},setNight(v){nightMode=v;nightGoal=v?1:0},zoom(f){goal.scale=clamp(goal.scale*f,2.8,32)},reset(){goal=defaultCamera()},toggleRotate(){auto=!auto;return auto},getRooms(){return rooms},getView(){return scene}};
build();goal=defaultCamera();cam={...goal,target:[...goal.target]};animate();
})();
