import * as THREE from './vendor/three.module.js';
const viewer=document.querySelector('#panorama'),select=document.querySelector('#photo'),previous=document.querySelector('#previous'),next=document.querySelector('#next'),original=document.querySelector('#original'),fallback=document.querySelector('#fallback'),status=document.querySelector('#status'),position=document.querySelector('#position'),progress=document.querySelector('#progress'),veil=document.querySelector('#veil');
const photoBase='/human-rights-panorama/',photoFiles=["CAM_20261127142222_0030_D.webp","CAM_20261127142244_0031_D.webp","CAM_20261127142306_0032_D.webp","CAM_20261127142321_0033_D.webp","CAM_20261127142335_0034_D.webp","CAM_20261127142355_0035_D.webp","CAM_20261127142410_0036_D.webp","CAM_20261127142427_0037_D.webp","CAM_20261127142444_0038_D.webp","CAM_20261127142458_0039_D.webp","CAM_20261127142512_0040_D.webp","CAM_20261127142527_0041_D.webp","CAM_20261127142542_0042_D.webp","CAM_20261127142601_0043_D.webp","CAM_20261127142616_0044_D.webp","CAM_20261127142641_0045_D.webp","CAM_20261127142659_0046_D.webp","CAM_20261127142717_0047_D.webp","CAM_20261127142738_0048_D.webp","CAM_20261127142801_0049_D.webp","CAM_20261127142823_0050_D.webp","CAM_20261127142846_0051_D.webp","CAM_20261127142914_0052_D.webp","CAM_20261127143009_0053_D.webp","CAM_20261127143044_0054_D.webp","CAM_20261127143103_0055_D.webp","CAM_20261127143149_0056_D.webp","CAM_20261127143215_0057_D.webp","CAM_20261127143237_0058_D.webp","CAM_20261127143259_0059_D.webp","CAM_20261127143316_0060_D.webp","CAM_20261127143333_0061_D.webp","CAM_20261127143352_0062_D.webp","CAM_20261127143412_0063_D.webp","CAM_20261127143428_0064_D.webp","CAM_20261127143447_0065_D.webp","CAM_20261127143521_0066_D.webp","CAM_20261127143553_0067_D.webp","CAM_20261127143610_0068_D.webp","CAM_20261127143626_0069_D.webp","CAM_20261127143644_0070_D.webp","CAM_20261127143700_0071_D.webp","CAM_20261127143722_0072_D.webp","CAM_20261127143739_0073_D.webp","CAM_20261127143754_0074_D.webp","CAM_20261127143811_0075_D.webp","CAM_20261127143836_0076_D.webp","CAM_20261127143852_0077_D.webp","CAM_20261127143909_0078_D.webp","CAM_20261127143924_0079_D.webp","CAM_20261127143941_0080_D.webp","CAM_20261127143957_0081_D.webp","CAM_20261127144011_0082_D.webp","CAM_20261127144026_0083_D.webp","CAM_20261127144043_0084_D.webp"],label=i=>String(i+1).padStart(2,'0'),baseStops=photoFiles.map((file,i)=>({label:label(i),file,url:photoBase+file+'?v=tripod-removed-65-v2',endpoint:i===0?'입구':i===photoFiles.length-1?'끝':''}));

const shelfFiles={
  31:["CAM_20261126162656_0030_D.webp","CAM_20261126162720_0031_D.webp"],
  37:["CAM_20261126162745_0032_D.webp","CAM_20261126162804_0033_D.webp"],
  43:["CAM_20261126162829_0034_D.webp","CAM_20261126162848_0035_D.webp"],
  49:["CAM_20261126162912_0036_D.webp","CAM_20261126162939_0037_D.webp"],
  55:["CAM_20261126163000_0038_D.webp","CAM_20261126163019_0039_D.webp"],
};
const stops=baseStops.flatMap((base,index)=>{
  const number=index+1;
  const routeStop={...base,routeNumber:number,endpoint:number===1?'입구':'',intoShelf:false};
  const steps=(shelfFiles[number]||[]).map((file,stepIndex)=>({
    label:number+'-'+(stepIndex+1),file,url:photoBase+file+'?v=tripod-removed-65-v2',routeNumber:number,
    endpoint:number===photoFiles.length&&stepIndex===1?'끝':'',
    intoShelf:true,shelfStep:stepIndex+1,
  }));
  return [routeStop,...steps];
});
const camera=new THREE.PerspectiveCamera(76,1,.1,200);
const scene=new THREE.Scene(),loader=new THREE.TextureLoader();
let renderer,material,flatCanvas,flatContext,flatImage,yaw=Math.PI,pitch=0,drag,dragMoved=false,photo=0,request=0,wheelRemainder=0,wheelQueue=0,wheelRunning=false,displayedPreviewTexture=null;
let branchOrigin=null;
const textureJobs=new Map(),imageJobs=new Map();
const previewJobs=new Map();
const keepPrevious=window.innerWidth>700&&(navigator.deviceMemory===undefined||navigator.deviceMemory>4);
let loadingTimer;

function isFacingShelf(){
  const turnFromRoute=Math.abs(Math.atan2(Math.sin(yaw-Math.PI),Math.cos(yaw-Math.PI)));
  return turnFromRoute>=Math.PI/4&&turnFromRoute<=Math.PI*3/4;
}

function isFacingShelfExit(){
  if(!branchOrigin)return false;
  const outwardYaw=branchOrigin.inwardYaw+Math.PI;
  const angle=Math.atan2(Math.sin(yaw-outwardYaw),Math.cos(yaw-outwardYaw));
  return Math.abs(angle)<=Math.PI/3;
}

function render(){
  if(renderer){
    camera.rotation.set(pitch,yaw,0,'YXZ');
    renderer.render(scene,camera);
  }else if(flatImage&&flatContext){
    const w=flatCanvas.width,h=flatCanvas.height,im=flatImage;
    const sw=im.width*76/360,sh=Math.min(im.height,sw*h/w);
    let sx=(((yaw-Math.PI)/(2*Math.PI)+.22)%1+1)%1*im.width-sw/2;
    const sy=THREE.MathUtils.clamp((.5-pitch/Math.PI)*im.height-sh/2,0,im.height-sh);
    flatContext.clearRect(0,0,w,h);
    if(sx<0){
      const left=-sx;
      flatContext.drawImage(im,im.width-left,sy,left,sh,0,0,w*left/sw,h);
      flatContext.drawImage(im,0,sy,sw-left,sh,w*left/sw,0,w*(sw-left)/sw,h);
    }else if(sx+sw>im.width){
      const left=im.width-sx;
      flatContext.drawImage(im,sx,sy,left,sh,0,0,w*left/sw,h);
      flatContext.drawImage(im,0,sy,sw-left,sh,w*left/sw,0,w*(sw-left)/sw,h);
    }else flatContext.drawImage(im,sx,sy,sw,sh,0,0,w,h);
  }
}

function getTexture(index){
  if(textureJobs.has(index))return textureJobs.get(index);
  const job=new Promise((resolve,reject)=>loader.load(stops[index].url,texture=>{
    try{
      texture.colorSpace=THREE.SRGBColorSpace;
      texture.generateMipmaps=false;
      texture.minFilter=THREE.LinearFilter;
      renderer.initTexture(texture);
      resolve(texture);
    }catch(error){
      texture.dispose();
      reject(error);
    }
  },undefined,reject));
  textureJobs.set(index,job);
  job.catch(()=>{if(textureJobs.get(index)===job)textureJobs.delete(index)});
  return job;
}

function getImage(index){
  if(imageJobs.has(index))return imageJobs.get(index);
  const job=new Promise((resolve,reject)=>{
    const image=new Image();
    image.decoding='async';
    image.onload=async()=>{
      try{await image.decode()}catch{/* onload also supplies a usable image. */}
      resolve(image);
    };
    image.onerror=reject;
    image.src=stops[index].url;
  });
  imageJobs.set(index,job);
  job.catch(()=>{if(imageJobs.get(index)===job)imageJobs.delete(index)});
  return job;
}

function getPreviewImage(index){
  if(previewJobs.has(index))return previewJobs.get(index);
  const job=new Promise((resolve,reject)=>{
    const image=new Image();image.decoding='async';
    image.onload=async()=>{try{await image.decode()}catch{}resolve(image)};
    image.onerror=reject;
    image.src=photoBase+stops[index].file.replace('.webp','_preview.webp')+'?v=tripod-removed-65-v2';
  });
  previewJobs.set(index,job);job.catch(()=>{if(previewJobs.get(index)===job)previewJobs.delete(index)});return job;
}

function preparePreviewNeighbors(index){
  const keep=new Set();
  for(let i=Math.max(0,index-2);i<Math.min(stops.length,index+7);i++){keep.add(i);getPreviewImage(i).catch(()=>{})}
  for(const key of previewJobs.keys())if(!keep.has(key))previewJobs.delete(key);
}

function prepareNeighbors(index){
  const retained=new Set([index]);
  if(index+1<stops.length)retained.add(index+1);
  if(keepPrevious&&index>0)retained.add(index-1);
  const cache=renderer?textureJobs:imageJobs;
  for(const [key,job] of cache){
    if(retained.has(key))continue;
    cache.delete(key);
    if(renderer)job.then(texture=>texture.dispose(),()=>{});
  }
  // Prepare the next image, including its GPU upload, while this photo is being viewed.
  if(index+1<stops.length){
    const job=renderer?getTexture(index+1):getImage(index+1);
    job.catch(()=>{});
  }
}

function showFallback(stop,token){
  fallback.alt='인권자료실 '+(stop.endpoint||('사진 '+stop.label+(stop.shelfStep?' · 서가 안쪽 '+stop.shelfStep+'걸음':'')));
  fallback.onload=()=>{if(token===request)status.textContent=''};
  fallback.onerror=()=>{if(token===request)status.textContent='사진을 불러오지 못했습니다. 원본 링크를 이용해 주세요.'};
  fallback.hidden=false;
  fallback.src=stop.url;
  veil.classList.remove('cover');
}

async function showPhoto(index,{exitToCorridor=false}={}){
  if(index<0||index>=stops.length)return;
  const token=++request,stop=stops[index],previousStop=stops[photo];
  if(stop.intoShelf&&(!previousStop?.intoShelf||previousStop.routeNumber!==stop.routeNumber)){
    branchOrigin={routeNumber:stop.routeNumber,yaw,pitch};
    // The shelf panoramas were shot with their forward axis turned relative to the aisle photos.
    // Aim 90 degrees past the previous branch view so the wall between shelves is centered.
    yaw=Math.atan2(Math.sin(yaw+Math.PI*1.5),Math.cos(yaw+Math.PI*1.5));
    pitch=0;
    branchOrigin.inwardYaw=yaw;
  }else if(!stop.intoShelf&&previousStop?.intoShelf&&branchOrigin){
    yaw=exitToCorridor?Math.PI:branchOrigin.yaw;
    pitch=exitToCorridor?0:branchOrigin.pitch;
    branchOrigin=null;
  }
  photo=index;
  preparePreviewNeighbors(index);
  select.value=String(index);
  position.textContent=stop.label+' / '+stops.length;
  progress.style.width=((index+1)/stops.length*100)+'%';
  previous.disabled=index===0;
  next.disabled=index===stops.length-1&&!stop.intoShelf;
  original.href=stop.url;
  clearTimeout(loadingTimer);
  status.textContent='';
  loadingTimer=setTimeout(()=>{if(token===request)status.textContent='사진 '+stop.label+' 불러오는 중…'},180);
  if(!renderer){
    getPreviewImage(index).then(image=>{if(token!==request)return;flatImage=image;fallback.hidden=true;render()}).catch(()=>{});
    getImage(index).then(image=>{
      if(token!==request)return;
      clearTimeout(loadingTimer);
      flatImage=image;
      fallback.hidden=true;
      render();
      status.textContent='';
      prepareNeighbors(index);
    },()=>{if(token===request){clearTimeout(loadingTimer);showFallback(stop,token)}});
    return;
  }
  // Let the lightweight preview appear while scrolling. Skip downloading full
  // panoramas for stops passed over by the wheel before the image is requested.
  const fullJob=wheelRunning
    ?new Promise(resolve=>setTimeout(resolve,90)).then(()=>token===request?getTexture(index):null)
    :getTexture(index);
  fullJob.catch(()=>{});
  let previewShown=false,quickTexture;
  try{
    const preview=await getPreviewImage(index);
    if(token!==request)return;
    quickTexture=new THREE.Texture(preview);
    quickTexture.colorSpace=THREE.SRGBColorSpace;quickTexture.generateMipmaps=false;quickTexture.minFilter=THREE.LinearFilter;quickTexture.needsUpdate=true;
    const oldPreview=displayedPreviewTexture;
    material.color.setHex(0xffffff);material.map=quickTexture;material.needsUpdate=true;fallback.hidden=true;render();previewShown=true;
    displayedPreviewTexture=quickTexture;
    oldPreview?.dispose();
    clearTimeout(loadingTimer);status.textContent='';
    const texture=await fullJob;
    if(!texture||token!==request)return;
    clearTimeout(loadingTimer);
    // Hold the direction the visitor is looking at while stepping between camera positions.
    material.color.setHex(0xffffff);
    material.map=texture;
    material.needsUpdate=true;
    fallback.hidden=true;
    render();
    status.textContent='';
    if(displayedPreviewTexture===quickTexture){displayedPreviewTexture=null;quickTexture.dispose()}
    prepareNeighbors(index);
  }catch{
    if(token===request){clearTimeout(loadingTimer);if(!previewShown)showFallback(stop,token)}
  }
}

select.replaceChildren(...stops.map((s,i)=>{
  const option=document.createElement('option');
  option.value=String(i);
  option.textContent=s.endpoint?s.label+' · '+s.endpoint:s.shelfStep?'사진 '+s.label+' · 서가 안쪽 '+s.shelfStep+'걸음':'사진 '+s.label;
  return option;
}));

try{renderer=new THREE.WebGLRenderer({antialias:true})}catch{/* Use a canvas panorama when WebGL is unavailable. */}
if(renderer){
  const sphere=new THREE.SphereGeometry(100,48,32);
  sphere.scale(-1,1,1);
  material=new THREE.MeshBasicMaterial({color:0x202a34});
  scene.add(new THREE.Mesh(sphere,material));
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
}else{
  flatCanvas=document.createElement('canvas');
  flatContext=flatCanvas.getContext('2d');
}
if(renderer||flatContext){
  const canvas=renderer?renderer.domElement:flatCanvas;
  viewer.append(canvas);
  function turn(x,y){
    yaw+=x*.005;
    pitch=THREE.MathUtils.clamp(pitch+y*.005,-1.5,1.5);
    render();
  }
  canvas.addEventListener('click',event=>{
    if(dragMoved||event.pointerType!=='mouse'||document.pointerLockElement===canvas)return;
    viewer.focus({preventScroll:true});
    try{canvas.requestPointerLock?.()?.catch(()=>{})}catch{/* Dragging still works. */}
  });
  document.addEventListener('mousemove',event=>{
    if(document.pointerLockElement===canvas)turn(event.movementX,event.movementY);
  });
  canvas.addEventListener('pointerdown',event=>{
    if(!event.isPrimary||event.button!==0||document.pointerLockElement===canvas)return;
    viewer.focus({preventScroll:true});
    dragMoved=false;
    drag={id:event.pointerId,x:event.clientX,y:event.clientY};
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove',event=>{
    if(drag?.id!==event.pointerId)return;
    const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
    dragMoved ||= Math.abs(dx)+Math.abs(dy)>1;
    turn(dx,dy);
    drag.x=event.clientX;drag.y=event.clientY;
  });
  canvas.addEventListener('lostpointercapture',()=>{drag=null});
  new ResizeObserver(()=>{
    camera.aspect=viewer.clientWidth/Math.max(1,viewer.clientHeight);
    camera.updateProjectionMatrix();
    if(renderer)renderer.setSize(viewer.clientWidth,viewer.clientHeight,false);
    else{
      flatCanvas.width=viewer.clientWidth;
      flatCanvas.height=viewer.clientHeight;
    }
    render();
  }).observe(viewer);
}

function move(step){
  const stop=stops[photo];
  if(step>0&&stop.intoShelf){
    if(isFacingShelfExit()){
      showPhoto(photo-1,{exitToCorridor:stop.shelfStep===1});
    }else if(stop.shelfStep===1){
      showPhoto(photo+1);
    }else{
      status.textContent='서가 끝입니다. 통로 쪽으로 돌아서 전진하면 나갈 수 있습니다.';
    }
    return;
  }
  if(step>0&&!stop.intoShelf&&shelfFiles[stop.routeNumber]){
    if(isFacingShelf()){
      showPhoto(photo+1);
    }else{
      const nextIndex=photo+shelfFiles[stop.routeNumber].length+1;
      if(nextIndex<stops.length)showPhoto(nextIndex);
      else status.textContent=`서가 안쪽을 바라보면 ${stop.routeNumber}-1, ${stop.routeNumber}-2 사진으로 이어집니다.`;
    }
    return;
  }
  if(step<0&&!stop.intoShelf){
    const previousStop=stops[photo-1];
    if(previousStop?.intoShelf&&!isFacingShelf()){
      const baseIndex=photo-1-shelfFiles[previousStop.routeNumber].length;
      showPhoto(baseIndex);
      return;
    }
  }
  showPhoto(photo+step);
}
viewer.addEventListener('wheel',event=>{
  if(event.ctrlKey||!event.deltaY||event.target.closest('select'))return;
  event.preventDefault();
  const delta=event.deltaMode===1?event.deltaY*16:event.deltaMode===2?event.deltaY*viewer.clientHeight:event.deltaY;
  wheelRemainder+=delta;
  while(Math.abs(wheelRemainder)>=60&&Math.abs(wheelQueue)<8){
    const step=wheelRemainder>0?-1:1;wheelRemainder+=step*60;wheelQueue+=step;
  }
  if(!wheelRunning&&wheelQueue){
    wheelRunning=true;
    const drain=()=>{
      if(!wheelQueue){wheelRunning=false;return}
      const step=Math.sign(wheelQueue);wheelQueue-=step;move(step);
      setTimeout(drain,55);
    };
    drain();
  }
},{passive:false});
viewer.addEventListener('keydown',event=>{
  if(event.target.matches('button,select,a'))return;
  if(['ArrowUp','w','W'].includes(event.key)){event.preventDefault();move(1)}
  else if(['ArrowDown','s','S'].includes(event.key)){event.preventDefault();move(-1)}
  else if(['ArrowLeft','a','A'].includes(event.key)){event.preventDefault();yaw-=.18;render()}
  else if(['ArrowRight','d','D'].includes(event.key)){event.preventDefault();yaw+=.18;render()}
});
const footerToggle=document.querySelector('#tourFooterToggle'),footerControls=document.querySelector('#tourControls');
footerToggle.addEventListener('click',()=>{
  const expanded=footerToggle.getAttribute('aria-expanded')!=='true';
  footerControls.hidden=!expanded;
  footerToggle.setAttribute('aria-expanded',String(expanded));
  const label=expanded?'하단 메뉴 접기':'하단 메뉴 펼치기';
  footerToggle.setAttribute('aria-label',label);
  footerToggle.title=label;
});
previous.addEventListener('click',()=>move(-1));
next.addEventListener('click',()=>move(1));
select.addEventListener('change',()=>showPhoto(Number(select.value)));
showPhoto(0);
