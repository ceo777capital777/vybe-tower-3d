/* Dependency-free equirectangular panorama renderer with a GPU path and CPU perspective fallback. */
(function(root){
"use strict";
const PI=Math.PI,TAU=PI*2,clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
function basis(yaw,pitch,vFov,aspect){
 const sy=Math.sin(yaw),cy=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch),t=Math.tan(vFov/2);
 return {right:[cy,0,sy],up:[-sy*sp,cp,cy*sp],forward:[sy*cp,sp,-cy*cp],tx:t*aspect,ty:t};
}
function create(initialCanvas){
let el=initialCanvas,gl=null,ctx=null,css=false,program,tex,uniforms={},data=null,imW=0,imH=0,lastSize='',iw=0,ih=0,frame=null,src='',sourceImage=null,viewWidth=1,viewHeight=1,ready=false;
try{gl=el.getContext('webgl',{antialias:false,alpha:false,desynchronized:true})||el.getContext('experimental-webgl',{antialias:false,alpha:false})}catch{}
const vs='attribute vec2 aPos;varying vec2 vUv;void main(){vUv=aPos;gl_Position=vec4(aPos,0.,1.);}';
const fs='precision highp float;varying vec2 vUv;uniform vec3 uRight,uUp,uForward;uniform vec2 uLens;uniform sampler2D uTex;uniform float uWide;uniform vec2 uCenter,uSpan;void main(){vec3 d=normalize(uForward+vUv.x*uLens.x*uRight+vUv.y*uLens.y*uUp);float lon=atan(d.x,-d.z);float lat=asin(clamp(d.y,-1.,1.));if(uWide>.5){lon=uCenter.x+vUv.x*uSpan.x*.5;lat=clamp(uCenter.y+vUv.y*uSpan.y*.5,-1.570796,1.570796);}vec2 uv=vec2(fract(lon/6.28318530718+.5),.5-lat/3.14159265359);gl_FragColor=texture2D(uTex,uv);}';
function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
try{if(gl){program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vs));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);const a=gl.getAttribLocation(program,'aPos');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);['uRight','uUp','uForward','uLens','uTex','uWide','uCenter','uSpan'].forEach(n=>uniforms[n]=gl.getUniformLocation(program,n));gl.activeTexture(gl.TEXTURE0);tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.uniform1i(uniforms.uTex,0);}}catch(e){console.warn('Panorama GPU unavailable',e.message);gl=null;const next=el.cloneNode();el.replaceWith(next);el=next}
if(!gl){try{ctx=el.getContext('2d',{alpha:false,desynchronized:true})}catch{}if(!ctx){css=true;const d=document.createElement('div');d.id='pano-canvas';d.className='pano-fallback';d.style.backgroundSize='auto 140%';d.setAttribute('role','img');d.setAttribute('aria-label','Панорама помещения');el.replaceWith(d);el=d}}
function setImage(img){
 src=img.src;sourceImage=img;imW=img.naturalWidth;imH=img.naturalHeight;ready=true;
 if(gl){gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img)}
 else if(ctx){const off=document.createElement('canvas');off.width=imW;off.height=imH;const c=off.getContext('2d',{willReadFrequently:true});c.drawImage(img,0,0);data=c.getImageData(0,0,imW,imH).data}
 else el.style.backgroundImage='url("'+img.src+'")';
}
function size(detail){
 const r=el.getBoundingClientRect();viewWidth=Math.max(1,r.width);viewHeight=Math.max(1,r.height);
 let d=gl?Math.min(devicePixelRatio||1,2.0):detail?Math.min(1.05,1000/viewWidth,850/viewHeight):Math.min(.78,690/viewWidth,540/viewHeight);if(css)return;
 let w=Math.max(1,Math.round(viewWidth*d)),h=Math.max(1,Math.round(viewHeight*d));let s=w+'x'+h;if(s!==lastSize){el.width=w;el.height=h;lastSize=s;iw=w;ih=h;if(gl)gl.viewport(0,0,w,h);else frame=ctx.createImageData(w,h)}
}
// Perspective reprojection of the 360° texture, with bilinear interpolation.
function wideParams(state){const y=Math.min(PI*.96,state.fov*2.5),x=Math.min(TAU*.91,y*viewWidth/viewHeight);return{x,y,pitch:clamp(state.pitch,-(PI-y)/2,(PI-y)/2)}}
function draw(state,detail=true){
 if(!ready)return;size(detail);
 const b=basis(state.yaw,state.pitch,state.fov,viewWidth/viewHeight),wide=wideParams(state);
 if(gl){gl.uniform3fv(uniforms.uRight,b.right);gl.uniform3fv(uniforms.uUp,b.up);gl.uniform3fv(uniforms.uForward,b.forward);gl.uniform2f(uniforms.uLens,b.tx,b.ty);gl.uniform1f(uniforms.uWide,state.wide?1:0);gl.uniform2f(uniforms.uCenter,state.yaw,wide.pitch);gl.uniform2f(uniforms.uSpan,wide.x,wide.y);gl.drawArrays(gl.TRIANGLES,0,6);return}
 if(css){el.style.backgroundPosition=((state.yaw/TAU+.5)*100%100+100)%100+'% '+(50-state.pitch*25)+'%';return}
 if(!data)return;
 if(state.wide&&sourceImage){
   const sw=wide.x/TAU*imW,sh=wide.y/PI*imH,sy=(.5-wide.pitch/PI)*imH-sh/2;
   let sx=((state.yaw/TAU+.5)*imW-sw/2)%imW;if(sx<0)sx+=imW;
   const first=Math.min(sw,imW-sx),dw=iw*first/sw;
   ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(sourceImage,sx,sy,first,sh,0,0,dw,ih);
   if(first<sw)ctx.drawImage(sourceImage,0,sy,sw-first,sh,dw,0,iw-dw,ih);
   return;
 }
 const dst=frame.data,rx=b.right,up=b.up,fw=b.forward;const sx=2*b.tx/iw,sy=2*b.ty/ih,fx=-b.tx+sx*.5;
 for(let y=0;y<ih;y++){
   const vy=b.ty-(y+.5)*sy,baseX=fw[0]+up[0]*vy,baseY=fw[1]+up[1]*vy,baseZ=fw[2]+up[2]*vy;
   let dx=baseX+rx[0]*fx,dz=baseZ+rx[2]*fx,dy=baseY;
   const dxx=rx[0]*sx,dzz=rx[2]*sx;
   for(let x=0;x<iw;x++,dx+=dxx,dz+=dzz){
     const u=(Math.atan2(dx,-dz)/TAU+.5)*imW-.5,v=(.5-Math.atan2(dy,Math.sqrt(dx*dx+dz*dz))/PI)*imH-.5;
     const ix=Math.floor(u),iy=clamp(Math.floor(v),0,imH-1),tx=u-ix,ty=clamp(v-iy,0,1),ax=(ix+imW)%imW,bx=(ax+1)%imW,by=Math.min(iy+1,imH-1);
     let a=(iy*imW+ax)*4,b=(iy*imW+bx)*4,c=(by*imW+ax)*4,d=(by*imW+bx)*4,o=(y*iw+x)*4;
     for(let k=0;k<3;k++)dst[o+k]=(data[a+k]*(1-tx)+data[b+k]*tx)*(1-ty)+(data[c+k]*(1-tx)+data[d+k]*tx)*ty;dst[o+3]=255;
   }
 }
 ctx.putImageData(frame,0,0);
}
function project(yaw,pitch,state){
 if(state.wide){const w=wideParams(state),d=Math.atan2(Math.sin(yaw-state.yaw),Math.cos(yaw-state.yaw));return{x:(.5+d/w.x)*viewWidth,y:(.5-(pitch-w.pitch)/w.y)*viewHeight}}
 let b=basis(state.yaw,state.pitch,state.fov,viewWidth/viewHeight),d=[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],z=dot(d,b.forward);
 if(z<.02)return null;return{x:(.5+dot(d,b.right)/(z*b.tx)*.5)*viewWidth,y:(.5-dot(d,b.up)/(z*b.ty)*.5)*viewHeight};
}
return {element:el,mode:gl?'WebGL panorama':ctx?'Canvas panorama':'Image panorama',setImage,draw,project};
}
root.PanoRenderer={create,basis};
})(window);
