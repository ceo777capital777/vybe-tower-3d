(function(root){
"use strict";
const norm=v=>{let l=Math.hypot(...v)||1;return v.map(x=>x/l)},dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
function cameraBasis(cam,aspect){let p=cam.pitch,cy=Math.cos(cam.yaw),sy=Math.sin(cam.yaw),cp=Math.cos(p);return{eye:[cam.x,cam.y||1.64,cam.z],forward:[sy*cp,Math.sin(p),-cy*cp],right:[cy,0,sy],up:[-sy*Math.sin(p),cp,cy*Math.sin(p)],aspect,tan:Math.tan((aspect<.85?78:70)*Math.PI/360)}}
function create(canvas){
let gl=null,ctx=null,svg=null,world=null,w=1,h=1,lastSize='',program,buf,loc={},night=0,lastDraw=0,dpr=1,count=0;
try{gl=canvas.getContext('webgl',{antialias:true,alpha:false,desynchronized:true})||canvas.getContext('experimental-webgl',{antialias:true,alpha:false})}catch(e){}
const vsrc=`attribute vec3 aPos,aNormal,aColor;attribute float aMat,aGlow;
uniform vec3 uEye,uForward,uRight,uUp;uniform vec2 uLens;
varying vec3 vPos,vNormal,vColor;varying float vMat,vGlow,vDepth;
void main(){vec3 p=aPos-uEye;float d=dot(p,uForward);float n=.045,f=180.;gl_Position=vec4(dot(p,uRight)/uLens.x,dot(p,uUp)/uLens.y,((f+n)/(f-n))*d-2.*f*n/(f-n),d);vPos=aPos;vNormal=aNormal;vColor=aColor;vMat=aMat;vGlow=aGlow;vDepth=d;}`;
const fsrc=`precision highp float;varying vec3 vPos,vNormal,vColor;varying float vMat,vGlow,vDepth;uniform vec3 uEye;uniform float uNight,uZ;
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
void main(){vec3 n=normalize(vNormal);vec3 p=vPos;vec3 base=vColor;float tex=0.;
vec2 uv=abs(n.y)>.5?p.xz:(abs(n.x)>.5?p.zy:p.xy);
if(vMat>.5&&vMat<1.5){float vein=pow(.5+.5*sin(uv.x*7.+uv.y*3.+4.*noise(uv*2.7)+1.2*noise(uv*9.)),18.);tex=.035*(noise(uv*20.)-.5)-.12*vein;}
else if(vMat>1.5&&vMat<2.5){tex=.065*sin(uv.x*44.+3.*noise(uv*vec2(4.,.7)))+.035*(noise(uv*14.)-.5);}
else if(vMat>3.5){tex=.022*(noise(uv*95.)-.5)+.028*(noise(uv*8.)-.5);}
else tex=.018*(noise(uv*36.)-.5);
base=clamp(base+tex,0.,1.);
float interior=step(-uZ-.19,p.z)*step(-.30,p.y);
float win=exp(-max(0.,p.z+uZ)*.16);float sky=max(0.,dot(n,normalize(vec3(.12,.75,-.7))));
float bounced=max(0.,dot(n,normalize(vec3(-.6,.8,.42))));
float daylight=.56+.25*sky+.13*bounced+.20*win;
float lamplight=.49+.24*max(0.,n.y)+.08*bounced;
float outdoor=.78+.30*sky;
float l=mix(outdoor,daylight,interior);l=mix(l,mix(.32,lamplight,interior),uNight);
vec3 col=base*l*mix(vec3(1.05,1.,.91),vec3(1.03,.82,.59),uNight*interior);
if(vMat>2.5&&vMat<3.5){vec3 eyeDir=normalize(uEye-p);vec3 refl=normalize(vec3(-.32,.81,-.49)+eyeDir);float spec=pow(max(0.,dot(n,refl)),16.);col+=vec3(.39,.30,.18)*spec*(1.+uNight*.2);}
float ao=1.-.15*interior*exp(-max(0.,p.y)*5.);col*=ao;
col=mix(col,base*0.55+vec3(.92,.66,.30)*.60,clamp(vGlow*(.72+uNight*.30),0.,1.));
float fog=clamp((vDepth-40.)/115.,0.,.75)*(1.-interior);vec3 fogc=mix(vec3(.77,.77,.71),vec3(.14,.20,.27),uNight);col=mix(col,fogc,fog);
gl_FragColor=vec4(pow(clamp(col,0.,1.),vec3(.90)),1.);}`;
function shader(type,src){let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
try{if(gl){program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vsrc));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fsrc));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);
for(const [n,s,o] of [['aPos',3,0],['aNormal',3,3],['aColor',3,6],['aMat',1,9],['aGlow',1,10]]){let a=gl.getAttribLocation(program,n);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,s,gl.FLOAT,false,44,o*4)}
for(const n of ['uEye','uForward','uRight','uUp','uLens','uNight','uZ']) loc[n]=gl.getUniformLocation(program,n);gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);
}}catch(err){console.warn('WebGL renderer unavailable; using perspective fallback',err.message);gl=null;const next=canvas.cloneNode();canvas.replaceWith(next);canvas=next}
if(!gl){try{ctx=canvas.getContext('2d',{alpha:false})}catch(e){}if(!ctx){svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.id='world';svg.classList.add('world-canvas');svg.setAttribute('role','img');svg.setAttribute('aria-label','Перспективная интерактивная трехмерная модель');canvas.replaceWith(svg);canvas=svg}}
function setWorld(wrld){world=wrld;if(gl){gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,world.vertices,gl.STATIC_DRAW);count=world.vertices.length/11}lastDraw=0}
function updateSize(){const r=canvas.getBoundingClientRect();w=Math.max(1,r.width);h=Math.max(1,r.height);dpr=gl?Math.min(devicePixelRatio||1,1.7):Math.min(1,850/w,680/h);let size=[Math.round(w*dpr),Math.round(h*dpr)].join('x');if(size!==lastSize){lastSize=size;if(svg)svg.setAttribute('viewBox','0 0 '+w+' '+h);else{canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);if(gl)gl.viewport(0,0,canvas.width,canvas.height)}}}
function toCam(v,b){const p=sub(v,b.eye);return[dot(p,b.right),dot(p,b.up),dot(p,b.forward)]}
function clip(pts){const out=[];for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length],ia=a[2]>.055,ib=b[2]>.055;if(ia)out.push(a);if(ia!==ib){let t=(.055-a[2])/(b[2]-a[2]);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,.055])}}return out}
// Software triangle rasterizer with a per-pixel depth buffer, for devices without WebGL.
let pixels=null,depthBuffer=null,frameData=null,pw=0,ph=0;
function rasterize(a,b,c,color){
 const x0=a[0],y0=a[1],x1=b[0],y1=b[1],x2=c[0],y2=c[1];
 const area=(x1-x0)*(y2-y0)-(y1-y0)*(x2-x0);if(Math.abs(area)<.001)return;
 const left=Math.max(0,Math.floor(Math.min(x0,x1,x2))),right=Math.min(pw-1,Math.ceil(Math.max(x0,x1,x2))),top=Math.max(0,Math.floor(Math.min(y0,y1,y2))),bottom=Math.min(ph-1,Math.ceil(Math.max(y0,y1,y2)));
 if(left>right||top>bottom)return;
 const inv=1/area,du=(y2-y0)*inv,dv=-(x2-x0)*inv,eu=-(y1-y0)*inv,ev=(x1-x0)*inv;
 const d0=a[2],d1=b[2]-d0,d2=c[2]-d0,delta=du*d1+eu*d2;
 for(let y=top;y<=bottom;y++){
  let u=(left+.5-x0)*du+(y+.5-y0)*dv,v=(left+.5-x0)*eu+(y+.5-y0)*ev,z=d0+u*d1+v*d2;
  let idx=y*pw+left;
  for(let x=left;x<=right;x++,idx++,u+=du,v+=eu,z+=delta){if(u>=-.0001&&v>=-.0001&&u+v<=1.0001&&z>depthBuffer[idx]){depthBuffer[idx]=z;pixels[idx]=color}}
 }
}
function paintFallback(b){
 const isCanvas=!!ctx, sky=night?'#26303b':'#c6c7bf';let commands=svg?['<rect width="100%" height="100%" fill="'+sky+'"/>']:null;
 if(isCanvas){
  if(pw!==canvas.width||ph!==canvas.height){pw=canvas.width;ph=canvas.height;frameData=ctx.createImageData(pw,ph);pixels=new Uint32Array(frameData.data.buffer);depthBuffer=new Float32Array(pw*ph)}
  depthBuffer.fill(0);
  for(let y=0;y<ph;y++){const t=y/ph;const r=night?Math.round(20+t*50):Math.round(157+t*73),g=night?Math.round(30+t*34):Math.round(180+t*54),bl=night?Math.round(45+t*21):Math.round(197+t*29);pixels.fill((0xff000000|(bl<<16)|(g<<8)|r)>>>0,y*pw,(y+1)*pw)}
 }
 const q=[],sun=norm([-.25,.76,-.55]);const px=h/2/b.tan;
 for(const f of world.faces){const dp=sub(f.center,b.eye);if(dot(f.normal,dp)>.04)continue;const c=dot(dp,b.forward);if(c<-8||c>155)continue;
  let pts=f.pts.map(v=>toCam(v,b));if(pts.every(v=>v[2]<=.055))continue;if(pts.some(v=>v[2]<=.055))pts=clip(pts);if(pts.length<3)continue;
  const xy=pts.map(v=>[w/2+v[0]*px/v[2],h/2-v[1]*px/v[2],1/v[2]]);let minX=Math.min(...xy.map(p=>p[0])),maxX=Math.max(...xy.map(p=>p[0])),minY=Math.min(...xy.map(p=>p[1])),maxY=Math.max(...xy.map(p=>p[1]));
  if(minX>w||maxX<0||minY>h||maxY<0)continue;
  if(maxX-minX<.5&&maxY-minY<.5)continue;
  const inside=f.center[2]>-world.length/2-.2&&f.center[1]>-.3;const win=Math.exp(-Math.max(0,f.center[2]+world.length/2)*.16);
  let l=inside?.60+.23*Math.max(0,dot(f.normal,sun))+.14*win:.83+.22*Math.max(0,dot(f.normal,sun));
  if(night)l=inside?.56+.14*Math.max(0,f.normal[1]):.33;const glow=f.g*.8;
  // Baked diffuse, weak metallic highlights and atmospheric haze.
  if(f.m===3)l+=.08*Math.max(0,dot(f.normal,norm(sub(b.eye,f.center))));
  if(inside)l*=1-.11*Math.exp(-Math.max(0,f.center[1])*5);
  const fog=inside?0:clamp((c-40)/125,0,.65);
  const color=f.col.map((v,i)=>Math.round(clamp(Math.pow(clamp(v*l*(night?(inside?[1.1,.89,.67]:[.7,.84,1.08])[i]:1)+glow*[.35,.27,.15][i],0,1),.9)*(1-fog)+fog*(night?[.14,.20,.27]:[.76,.78,.74])[i],0,1)*255));
  if(isCanvas){const p=xy.map(v=>[v[0]*pw/w,v[1]*ph/h,v[2]]),packed=(0xff000000|(color[2]<<16)|(color[1]<<8)|color[0])>>>0;for(let i=1;i<p.length-1;i++)rasterize(p[0],p[i],p[i+1],packed)}
  else{let dep=pts.reduce((a,v)=>a+v[2],0)/pts.length;if(!inside)dep+=1000;else if(Math.abs(f.normal[1])>.8&&(f.center[1]<.011||f.center[1]>world.height-.06))dep+=500;else if(Math.abs(f.normal[1])>.8&&f.center[1]<.065)dep+=300;q.push({xy,dep,color:'rgb('+color.join(',')+')'})}
 }
 if(isCanvas)ctx.putImageData(frameData,0,0);
 else{q.sort((a,b)=>b.dep-a.dep);for(const r of q){const p=r.xy.map(v=>v.slice(0,2).map(t=>Math.round(clamp(t,-20000,20000))).join(',')).join(' ');commands.push('<polygon points="'+p+'" fill="'+r.color+'" stroke="'+r.color+'" stroke-width=".65"/>')}svg.innerHTML=commands.join('')}
}
function render(cam,now=performance.now()){if(!world)return;updateSize();const b=cameraBasis(cam,w/h);if(gl){gl.clearColor(...(night?[.105,.15,.22,1]:[.70,.75,.77,1]));gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform3fv(loc.uEye,b.eye);gl.uniform3fv(loc.uForward,b.forward);gl.uniform3fv(loc.uRight,b.right);gl.uniform3fv(loc.uUp,b.up);gl.uniform2f(loc.uLens,b.tan*b.aspect,b.tan);gl.uniform1f(loc.uNight,night);gl.uniform1f(loc.uZ,world.length/2);gl.drawArrays(gl.TRIANGLES,0,count)}else if(now-lastDraw>(svg?95:45)||lastDraw===0){paintFallback(b);lastDraw=now}}
function point(x,y,cam){const b=cameraBasis(cam,w/h),ndcX=(x/w*2-1)*b.tan*b.aspect,ndcY=(1-y/h*2)*b.tan,d=b.forward.map((v,i)=>v+b.right[i]*ndcX+b.up[i]*ndcY);if(d[1]>=-.035)return null;const t=-b.eye[1]/d[1];if(t>30)return null;return[b.eye[0]+d[0]*t,b.eye[2]+d[2]*t]}
return{element:canvas,mode:gl?'WebGL':ctx?'Canvas 3D':'SVG 3D',setWorld,render,point,setNight(v){night=v?1:0;lastDraw=0}};
}
root.WalkRenderer={create,cameraBasis};
})(window);
