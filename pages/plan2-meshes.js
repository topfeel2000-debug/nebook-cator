import { createCallNumberLabelMaterials } from './call-number-label.js?v=20261030-v3';
import { createSwingGate } from './entrance-gate.js?v=20261216-gate-motor-v4';

import { GLTFLoader } from './vendor/GLTFLoader.js?v=20261021-characterfix3';

const counterDepth=.64;
export function circulationDeskBlocks(e,dx,dz){
  // Invert the group's -angle rotation. Only the two arms of the L are solid.
  const angle=(e.angle||0)*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
  const x=c*dx+s*dz+e.length/2,z=-s*dx+c*dz+e.width/2;
  return x>0&&x<e.length&&z>0&&z<e.width&&(x<counterDepth||z<counterDepth);
}

export function createMeshFactory(THREE){
  const boxGeometry=new THREE.BoxGeometry(1,1,1);
  const colors=['#7f4938','#31564f','#b28a55','#596879','#8a735a','#465047','#9b6254','#6d7758'].map(c=>new THREE.Color(c));
  const mat={
    wood:new THREE.MeshStandardMaterial({color:0xc79a60,roughness:.65}),
    woodLight:new THREE.MeshStandardMaterial({color:0xdab77e,roughness:.7}),
    wardrobeBody:new THREE.MeshStandardMaterial({color:0x9e714d,roughness:.78}),
    wardrobeFrame:new THREE.MeshStandardMaterial({color:0xa77951,roughness:.72}),
    wardrobeSlat:new THREE.MeshStandardMaterial({color:0xbb8a5c,roughness:.68}),
    wardrobeRecess:new THREE.MeshStandardMaterial({color:0x583b2a,roughness:.85}),
    wardrobeHandle:new THREE.MeshStandardMaterial({color:0x6c432d,roughness:.72}),
    studyDeskFrame:new THREE.MeshStandardMaterial({color:0xf1f2ef,metalness:.18,roughness:.5}),
    shelf:new THREE.MeshStandardMaterial({color:0x5b5f64,metalness:.12,roughness:.76}),
    roof:new THREE.MeshStandardMaterial({color:0x606469,metalness:.12,roughness:.76}),
    metal:new THREE.MeshStandardMaterial({color:0x66726e,metalness:.36,roughness:.58}),
    gateMetal:new THREE.MeshStandardMaterial({color:0xa4afb2,metalness:.78,roughness:.28}),
    gateRed:new THREE.MeshStandardMaterial({color:0xb73e43,roughness:.54,metalness:.03}),
    doorHardwareGold:new THREE.MeshStandardMaterial({color:0xc2a66e,metalness:.72,roughness:.34}),
    doorHinge:new THREE.MeshStandardMaterial({color:0x899294,metalness:.54,roughness:.42}),
    chair:new THREE.MeshStandardMaterial({color:0x4c5d53,roughness:.8}),
    white:new THREE.MeshStandardMaterial({color:0xe8e7df,roughness:.83}),
    fridgeMint:new THREE.MeshStandardMaterial({color:0x9bcfc0,roughness:.38,metalness:.06}),
    fridgeMintLight:new THREE.MeshStandardMaterial({color:0xa8d9cc,roughness:.34,metalness:.05}),
    fridgeSeam:new THREE.MeshStandardMaterial({color:0x7eaaa0,roughness:.48,metalness:.12}),
    black:new THREE.MeshStandardMaterial({color:0x303734,roughness:.75}),
    monitorScreen:new THREE.MeshStandardMaterial({color:0x31434b,emissive:0x0c1820,emissiveIntensity:.24,roughness:.18}),
    paper:new THREE.MeshStandardMaterial({color:0xf7f5ed,roughness:.92}),
    book:new THREE.MeshStandardMaterial({color:0xffffff,roughness:.84}),
    glass:new THREE.MeshStandardMaterial({color:0xa5c7cf,transparent:true,opacity:.22,roughness:.15,depthWrite:false,side:THREE.DoubleSide}),
    doorGlass:new THREE.MeshStandardMaterial({color:0xa5c7cf,transparent:true,opacity:.4,roughness:.2,depthWrite:false,side:THREE.DoubleSide}),
  };
  let wallGraphicTexture=null;
  const wallGraphicMaterials=new Map();
  const wallGraphicImage=new Image();
  wallGraphicImage.onload=()=>{
    const canvas=document.createElement('canvas');canvas.width=wallGraphicImage.naturalWidth;canvas.height=wallGraphicImage.naturalHeight;
    const context=canvas.getContext('2d');context.drawImage(wallGraphicImage,0,0);
    const pixels=context.getImageData(0,0,canvas.width,canvas.height);
    // Turn the white paper background into alpha while retaining the navy ink
    // and its antialiased edge. Keep the supplied lettering and crest intact.
    for(let i=0;i<pixels.data.length;i+=4){
      const ink=Math.min(1,(255-Math.min(pixels.data[i],pixels.data[i+1],pixels.data[i+2]))/232);
      pixels.data[i]=255;pixels.data[i+1]=255;pixels.data[i+2]=255;
      pixels.data[i+3]=Math.round(pixels.data[i+3]*ink);
    }
    context.putImageData(pixels,0,0);
    wallGraphicTexture=new THREE.CanvasTexture(canvas);wallGraphicTexture.colorSpace=THREE.SRGBColorSpace;wallGraphicTexture.anisotropy=8;
    for(const [material,opacity] of wallGraphicMaterials){material.map=wallGraphicTexture;material.opacity=opacity;material.needsUpdate=true;}
  };
  wallGraphicImage.src='/yu-emblem-wall.png';
  const monitorScreenMaterials=['/monitor-228-library-home.png','/yu-university-home.webp'].map(url=>{
    const texture=new THREE.TextureLoader().load(url);
    texture.colorSpace=THREE.SRGBColorSpace;
    texture.anisotropy=8;
    return new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide,toneMapped:false});
  });
  const screenIndexFor=entity=>{
    if(entity.screenVariant)return entity.screenVariant==='university'?1:0;
    const number=Number(entity.id?.match(/\d+(?!.*\d)/)?.[0]||0);
    return number%2;
  };
  function linkedMonitorScreen(width,height,entity){
    const university=screenIndexFor(entity)===1;
    const screen=new THREE.Mesh(new THREE.PlaneGeometry(width,height),monitorScreenMaterials[university?1:0].clone());
    screen.userData.interactiveDestination=university
      ?{url:'https://www.yu.ac.kr/',title:'영남대학교 홈페이지 (새 탭)'}
      :{url:'https://libs.yu.ac.kr/',title:'영남대학교 도서관 홈페이지 (새 탭)'};
    screen.userData.setPhotoHover=(active,strong=false)=>screen.material.color.setHex(active?(strong?0xffad36:0xffdfad):0xffffff);
    screen.name=university?'영남대학교 홈페이지 화면':'도서관 홈페이지 화면';
    return screen;
  };
  const foreignGuideTexture=new THREE.TextureLoader().load('/foreign-student-library-guide-a3.png');
  foreignGuideTexture.colorSpace=THREE.SRGBColorSpace;
  foreignGuideTexture.anisotropy=8;
  const foreignGuideFace=new THREE.MeshBasicMaterial({map:foreignGuideTexture,side:THREE.FrontSide,toneMapped:false});
  const purchaseGuideTexture=new THREE.TextureLoader().load('/book-purchase-guide-a3.png');
  purchaseGuideTexture.colorSpace=THREE.SRGBColorSpace;
  purchaseGuideTexture.anisotropy=8;
  const purchaseGuideFace=new THREE.MeshBasicMaterial({map:purchaseGuideTexture,side:THREE.FrontSide,toneMapped:false});
  function setGuideFaceHighlight(material,active,strong){
    material.color.setHex(active?(strong?0xffb34f:0xffe6ba):0xffffff);
  }
  const automaticDoorEmblemHalfTextures=[];
  const automaticDoorEmblemTexture=new THREE.TextureLoader().load('/automatic-door-emblem-white.png',texture=>{
    for(const halfTexture of automaticDoorEmblemHalfTextures){halfTexture.image=texture.image;halfTexture.needsUpdate=true;}
  });
  automaticDoorEmblemTexture.colorSpace=THREE.SRGBColorSpace;
  automaticDoorEmblemTexture.anisotropy=8;
  let accessibleEntranceTexture=null,accessibleSideCrop=.02/1.03;
  const accessibleEntranceFace=new THREE.MeshBasicMaterial({side:THREE.FrontSide,toneMapped:false});
  const accessibleEntranceImage=new Image();
  accessibleEntranceImage.onload=()=>{
    const canvas=document.createElement('canvas');
    canvas.width=accessibleEntranceImage.naturalWidth;canvas.height=accessibleEntranceImage.naturalHeight;
    const context=canvas.getContext('2d');context.drawImage(accessibleEntranceImage,0,0);
    const pixels=context.getImageData(0,0,canvas.width,canvas.height);
    // Lift the neutral gray lettering and the wheelchair plaque's white
    // surface together. The darker pictogram and olive backing stay intact.
    for(let i=0;i<pixels.data.length;i+=4){
      const r=pixels.data[i],g=pixels.data[i+1],b=pixels.data[i+2];
      const light=(r+g+b)/3,neutral=Math.max(r,g,b)-Math.min(r,g,b);
      if(light<=105||neutral>=55)continue;
      const lift=.92*Math.max(0,Math.min(1,(light-105)/50));
      for(let channel=0;channel<3;channel++)pixels.data[i+channel]=Math.round(pixels.data[i+channel]*(1-lift)+250*lift);
    }
    context.putImageData(pixels,0,0);
    accessibleEntranceTexture=new THREE.CanvasTexture(canvas);
    accessibleEntranceTexture.colorSpace=THREE.SRGBColorSpace;
    accessibleEntranceTexture.anisotropy=8;
    accessibleEntranceTexture.offset.set(accessibleSideCrop,0);
    accessibleEntranceTexture.repeat.set(1-2*accessibleSideCrop,1);
    accessibleEntranceFace.map=accessibleEntranceTexture;
    accessibleEntranceFace.needsUpdate=true;
  };
  accessibleEntranceImage.src='/accessible-entrance-sign.png';
  const mesh=(g,w,h,d,x,y,z,material)=>{const m=new THREE.Mesh(boxGeometry,material);m.scale.set(w,h,d);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;g.add(m);return m;};
  const cylinder=(g,rt,rb,h,x,y,z,material)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,18),material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;g.add(m);return m;};
  const labels=new Map();
  const photoStyleTableIds=new Set([
    'T-동-1','T-동-2','T-동-3','T-중-1','T-중-2',
    'F-277','F-278','F-279','F-342','F-371-HR-DESK',
  ]);
  function labelMaterial(text){
    if(labels.has(text))return labels.get(text);
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=160;
    const ctx=canvas.getContext('2d');ctx.fillStyle='#fff5f0';ctx.fillRect(0,0,512,160);ctx.strokeStyle='#ff9e66';ctx.lineWidth=10;ctx.strokeRect(5,5,502,150);
    ctx.fillStyle='#212124';ctx.font='bold 92px Malgun Gothic, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,256,82);
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
    const material=new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide});labels.set(text,material);return material;
  }
  const sideLabels=new Map();
  const placardMaterials=new Map();
  function placardTextMaterial(text,subtitle='',faceAspect=4){
    const key=subtitle?`${text}\n${subtitle}\n${faceAspect.toFixed(3)}`:text;
    if(placardMaterials.has(key))return placardMaterials.get(key);
    const circulationDesk=subtitle==='Circulation Desk';
    const bilingualCeiling=!!subtitle&&!circulationDesk;
    const canvas=document.createElement('canvas');canvas.width=1200;canvas.height=subtitle?Math.round(1200/faceAspect):300;
    const ctx=canvas.getContext('2d');ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle='#ffffff';ctx.textAlign='center';ctx.textBaseline='middle';
    let fontSize=circulationDesk?Math.round(canvas.height*.54):bilingualCeiling?Math.round(canvas.height*.56):['자료열람석','자료열람전용석','지정도서'].includes(text)?210:150;
    ctx.font=`bold ${fontSize}px Malgun Gothic, sans-serif`;
    const center=canvas.width/2,maxTextWidth=canvas.width-80;
    while(fontSize>24&&ctx.measureText(text).width>maxTextWidth){fontSize-=4;ctx.font=`bold ${fontSize}px Malgun Gothic, sans-serif`;}
    ctx.fillText(text,center,circulationDesk?canvas.height*.36:bilingualCeiling?canvas.height*.34:150,maxTextWidth);
    if(subtitle){ctx.font=circulationDesk?`${Math.round(canvas.height*.255)}px Segoe UI, sans-serif`:`${Math.round(canvas.height*.24)}px Segoe UI, sans-serif`;ctx.fillText(subtitle,center,canvas.height*.79,maxTextWidth);}
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;
    const material=new THREE.MeshBasicMaterial({map:texture,transparent:true,side:THREE.DoubleSide,depthWrite:false});
    placardMaterials.set(key,material);return material;
  }
  function standingPlacard(g,text,{width,height,baseY,supportHeight,depth=.035}={}){
    const gray=new THREE.MeshStandardMaterial({color:0x777d81,roughness:.78});
    const support=new THREE.MeshStandardMaterial({color:0x686e72,roughness:.72});
    mesh(g,width,height,depth,0,baseY+supportHeight+height/2,0,gray);
    for(const x of [-width*.3,width*.3])mesh(g,.035,supportHeight,.035,x,baseY+supportHeight/2,0,support);
    const textMat=placardTextMaterial(text);
    for(const side of [-1,1]){
      const face=new THREE.Mesh(new THREE.PlaneGeometry(width-.05,height-.045),textMat);
      face.position.set(0,baseY+supportHeight+height/2,side*(depth/2+.001));
      if(side<0)face.rotation.y=Math.PI;
      face.renderOrder=2;g.add(face);
    }
  }
  function createDenisLevyContentSign(entities,worldX,worldZ){
    const shelf=entities.find(e=>e.id==='S-138');
    if(!shelf)return null;
    const wall=entities.find(e=>e.kind==='concreteWall'&&e.id==='W-10-COPY-2')
      ??entities.find(e=>e.kind==='concreteWall'&&e.name?.replace(/\s/g,'')==='탕비실동쪽벽복제');
    const group=new THREE.Group();
    group.userData.entityId='DENIS-LEVY-CONTENT-SIGN';
    group.userData.entityKind='denisLevyContentSign';
    const width=.478,height=.636,depth=.028,frame=.024;
    const silver=new THREE.MeshStandardMaterial({color:0xc7c9ca,metalness:.72,roughness:.3});
    const darkSilver=new THREE.MeshStandardMaterial({color:0x73787b,metalness:.64,roughness:.38});
    mesh(group,width,height,depth,0,height/2,0,darkSilver);
    mesh(group,width-.012,height-.012,depth*.62,0,height/2,depth*.18,silver);
    const texture=new THREE.TextureLoader().load('/denis-levy-content-sign.webp');
    texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;
    const page=new THREE.Mesh(new THREE.PlaneGeometry(width-frame*2,height-frame*2),
      new THREE.MeshBasicMaterial({map:texture,color:new THREE.Color(1.3,1.3,1.3),toneMapped:false}));
    page.position.set(0,height/2,depth/2+.002);page.renderOrder=4;group.add(page);
    for(const x of [-width/2+frame/2,width/2-frame/2])mesh(group,frame,height,depth+.006,x,height/2,depth/2,silver);
    for(const y of [frame/2,height-frame/2])mesh(group,width,frame,depth+.006,0,y,depth/2,silver);

    // Turn the printed face (+Z) east before tilting it back around its
    // local X axis. A viewer looking west reads left to right towards north.
    let yaw=-THREE.MathUtils.degToRad(wall?.angle??90);
    if(Math.sin(yaw)<0)yaw+=Math.PI;
    const nx=Math.sin(yaw),nz=Math.cos(yaw),lean=THREE.MathUtils.degToRad(6);
    group.rotation.set(-lean,yaw,0,'YXZ');
    // Center over the shelf, keeping both top corners on the wall segment.
    // Older floor plans lack the copy, so use the shelf's back edge there.
    const x=worldX(wall??shelf),z=worldZ(wall??shelf);
    const limit=Math.max(0,((wall??shelf).length-width)/2);
    const along=THREE.MathUtils.clamp((worldX(shelf)-x)*nz-(worldZ(shelf)-z)*nx,-limit,limit);
    const offset=(wall?.width??0)/2+height*Math.sin(lean)+depth/2*Math.cos(lean);
    const roof=(shelf.baseLevel||0)+(shelf.height||2.38);
    group.position.set(x+nz*along+nx*offset,roof+depth/2*Math.sin(lean),z-nx*along+nz*offset);
    return group;
  }
  function standingSign(g,e){
    const width=e.length||1,height=e.height||.3,depth=e.width||.035;
    if(e.ceilingMounted){
      const ceilingY=e.ceilingY||3.3,boardTop=ceilingY-.36,boardCenter=boardTop-height/2;
      const board=new THREE.MeshStandardMaterial({color:0x777d81,roughness:.78});
      const wire=new THREE.MeshStandardMaterial({color:0x9da5a7,metalness:.68,roughness:.38});
      mesh(g,width,height,depth,0,boardCenter,0,board);
      for(const x of [-width*.38,width*.38]){
        mesh(g,.006,ceilingY-boardTop,.006,x,(boardTop+ceilingY)/2,0,wire);
        mesh(g,.026,.01,.026,x,ceilingY-.005,0,wire);
      }
      const faceWidth=width-.04,faceHeight=height-.025;
      const textMat=placardTextMaterial(e.text||e.name||'',e.subtitle||'',faceWidth/faceHeight);
      for(const side of [-1,1]){
        const face=new THREE.Mesh(new THREE.PlaneGeometry(faceWidth,faceHeight),textMat);
        face.position.set(0,boardCenter,side*(depth/2+.001));
        if(side<0)face.rotation.y=Math.PI;
        face.renderOrder=2;g.add(face);
      }
      return;
    }
    const baseY=e.mountHeight||0,baseLength=e.baseLength||Math.min(.58,width*.58),baseDepth=e.baseDepth||.17,baseThickness=e.baseThickness||.025;
    const supportHeight=e.supportHeight||.08;
    const supportSpread=e.supportSpread||width*.3;
    const base=new THREE.MeshStandardMaterial({color:0x777d81,roughness:.78});
    const support=new THREE.MeshStandardMaterial({color:0x686e72,roughness:.72});
    if(e.subtitle==='Circulation Desk'||e.text==='대출/반납'){
      g.userData.setPhotoHover=(active,strong=false)=>{
        base.color.setHex(active?(strong?0xffae37:0xa28a62):0x777d81);
        base.emissive.setHex(active?(strong?0xff8500:0x563c16):0);
        support.color.setHex(active?(strong?0xffbb55:0x927e5e):0x686e72);
      };
    }
    mesh(g,baseLength,baseThickness,baseDepth,0,baseY+baseThickness/2,0,base);
    mesh(g,width,height,depth,0,baseY+baseThickness+supportHeight+height/2,0,base);
    for(const x of [-supportSpread,supportSpread])mesh(g,.035,supportHeight,.035,x,baseY+baseThickness+supportHeight/2,0,support);
    const faceWidth=e.faceWidth||width-.05,faceHeight=e.faceHeight||height-.045;
    const textMat=placardTextMaterial(e.text||e.name||'',e.subtitle||'',faceWidth/faceHeight);
    for(const side of [-1,1]){
      const face=new THREE.Mesh(new THREE.PlaneGeometry(faceWidth,faceHeight),textMat);
      face.position.set(0,baseY+baseThickness+supportHeight+height/2,side*(depth/2+.001));
      if(side<0)face.rotation.y=Math.PI;
      face.renderOrder=2;g.add(face);
    }
  }
  function accessibilityEquipmentSign(g,e){
    const panelW=e.length||.23,panelH=(e.height||.39)-.045,baseY=e.mountHeight||.72;
    const baseW=panelW+.035,baseDepth=e.width||.085;
    const acrylic=new THREE.MeshStandardMaterial({color:0xf1eee9,roughness:.36,metalness:.02});
    const edge=new THREE.MeshStandardMaterial({color:0xd0cbc3,roughness:.47,metalness:.1});
    const dark=new THREE.MeshStandardMaterial({color:0x242426,roughness:.76});
    mesh(g,baseW,.042,baseDepth,0,baseY+.021,0,dark);
    mesh(g,panelW,panelH,.012,0,baseY+.042+panelH/2,0,acrylic);
    for(const x of [-panelW/2,panelW/2])mesh(g,.004,panelH,.017,x,baseY+.042+panelH/2,0,edge);

    const canvas=document.createElement('canvas');canvas.width=768;canvas.height=1140;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#f2efeb';ctx.fillRect(0,0,768,1140);
    ctx.strokeStyle='#42403e';ctx.lineWidth=8;
    ctx.beginPath();ctx.roundRect(75,58,618,1022,100);ctx.stroke();
    ctx.fillStyle='#161616';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='bold 55px Malgun Gothic, sans-serif';
    ctx.fillText('장애인용 보조공학기기',384,244,590);
    ctx.fillText('및 장비 이용 안내',384,307,590);
    ctx.font='32px Malgun Gothic, sans-serif';
    ctx.fillText('다음 기기를 이용할 때는 법학자료실',384,452,586);
    ctx.fillText('대출데스크로 문의하시기 바랍니다.',384,498,586);
    ctx.textAlign='left';ctx.font='37px Malgun Gothic, sans-serif';
    [
      '• 점자노트북','• 음성독서기','• 독서확대기','• 휴대용 독서확대기,',
      '• 한손 장애인용 특수키보드','• 특수 마우스','• 손바닥 타이핑 막대',
    ].forEach((line,index)=>ctx.fillText(line,110,615+index*62,560));
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;
    const face=new THREE.Mesh(new THREE.PlaneGeometry(panelW-.009,panelH-.012),new THREE.MeshBasicMaterial({map:texture,side:THREE.FrontSide,toneMapped:false}));
    face.position.set(0,baseY+.042+panelH/2,.0072);face.renderOrder=2;g.add(face);

    const baseCanvas=document.createElement('canvas');baseCanvas.width=768;baseCanvas.height=128;
    const baseCtx=baseCanvas.getContext('2d');baseCtx.fillStyle='#242426';baseCtx.fillRect(0,0,768,128);
    baseCtx.fillStyle='#b5a597';baseCtx.font='33px Segoe UI, sans-serif';baseCtx.textAlign='center';
    baseCtx.fillText('Yeungnam University   Law School Library',384,80,740);
    const baseTexture=new THREE.CanvasTexture(baseCanvas);baseTexture.colorSpace=THREE.SRGBColorSpace;
    const baseFace=new THREE.Mesh(new THREE.PlaneGeometry(baseW-.012,.033),new THREE.MeshBasicMaterial({map:baseTexture,side:THREE.FrontSide,toneMapped:false}));
    baseFace.position.set(0,baseY+.021,baseDepth/2+.001);g.add(baseFace);
  }
  function sterilizerPromoSign(g,e){
    const L=e.length||.51,H=e.height||.57,D=e.width||.13,Y=e.mountHeight||1.55;
    const scale=H/.57,baseHeight=.045*scale,panelHeight=H-.052*scale;
    const frame=new THREE.MeshStandardMaterial({color:0xe9e9e4,roughness:.54});
    const base=new THREE.MeshStandardMaterial({color:0x24252a,roughness:.69});
    mesh(g,L-.015*scale,baseHeight,D,0,Y+baseHeight/2,0,base).name='책소독기 팻말 받침대';
    mesh(g,L,panelHeight,.018*scale,0,Y+baseHeight+panelHeight/2,0,frame).name='책소독기 안내판';
    const canvas=document.createElement('canvas');canvas.width=720;canvas.height=720;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#e5e5e2';ctx.fillRect(0,0,720,720);
    ctx.fillStyle='#dedcda';ctx.fillRect(22,12,676,470);
    const backdrop=ctx.createLinearGradient(20,90,680,440);
    backdrop.addColorStop(0,'#343945');backdrop.addColorStop(.55,'#262a37');backdrop.addColorStop(1,'#62616b');
    ctx.fillStyle=backdrop;ctx.fillRect(32,65,656,355);
    ctx.fillStyle='#d6b75f';ctx.font='bold 79px Malgun Gothic, sans-serif';
    ctx.fillText('책 소독기',70,240,430);
    ctx.fillStyle='#f7f7f2';ctx.font='bold 59px Malgun Gothic, sans-serif';
    ctx.fillText('이용하세요.',147,314,370);
    // Blue porous sterilizing sponge, drawn rather than loading the photo.
    ctx.save();ctx.translate(548,230);ctx.rotate(-.12);
    ctx.fillStyle='#2167ae';ctx.beginPath();ctx.ellipse(0,-94,70,108,0,0,Math.PI*2);ctx.ellipse(0,95,73,111,0,0,Math.PI*2);ctx.fill();
    let seed=47;for(let i=0;i<390;i++){
      seed=(seed*1664525+1013904223)>>>0;const x=(seed%145)-72;
      seed=(seed*1664525+1013904223)>>>0;const y=(seed%382)-191;
      if((x/72)**2+((Math.abs(y)-95)/112)**2>1)continue;
      ctx.fillStyle=i%3?'rgba(13,46,90,.35)':'rgba(143,184,211,.27)';
      ctx.beginPath();ctx.arc(x,y,1+i%3,0,Math.PI*2);ctx.fill();
    }
    ctx.fillStyle='#e8e9e6';ctx.beginPath();ctx.ellipse(-17,-116,27,37,.15,0,Math.PI*2);ctx.fill();ctx.restore();
    ctx.fillStyle='#c4c7c9';for(let i=0;i<25;i++){
      const x=45+i*25,y=653-(i%5)*11;
      ctx.beginPath();ctx.arc(x,y,3+i%4,0,Math.PI*2);ctx.fill();
    }
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;
    const face=new THREE.Mesh(new THREE.PlaneGeometry(L-.024*scale,panelHeight-.012*scale),
      new THREE.MeshBasicMaterial({map:texture,side:THREE.FrontSide,toneMapped:false}));
    face.position.set(0,Y+baseHeight+panelHeight/2,.0105*scale);face.renderOrder=2;g.add(face);
    const label=document.createElement('canvas');label.width=720;label.height=120;
    const labelCtx=label.getContext('2d');labelCtx.fillStyle='#24252a';labelCtx.fillRect(0,0,720,120);
    labelCtx.fillStyle='#bdb9b5';labelCtx.font='24px Segoe UI, sans-serif';labelCtx.textAlign='center';
    labelCtx.fillText('Yeungnam University',360,27,700);
    labelCtx.fillStyle='#eee9e2';labelCtx.font='72px Segoe UI, sans-serif';
    labelCtx.fillText('Law School Library',360,103,700);
    const labelTexture=new THREE.CanvasTexture(label);labelTexture.colorSpace=THREE.SRGBColorSpace;
    const labelFace=new THREE.Mesh(new THREE.PlaneGeometry(L-.032*scale,.045*scale),
      new THREE.MeshBasicMaterial({map:labelTexture,side:THREE.FrontSide,toneMapped:false}));
    labelFace.position.set(0,Y+baseHeight/2,D/2+.001);g.add(labelFace);
  }
  function baegiwonPlaque(g,e){
    const L=e.length||1.45,H=e.height||1.016,D=e.width||.035,Y=(e.mountHeight||.92)+H/2;
    const navy=new THREE.MeshStandardMaterial({color:0x173373,metalness:.2,roughness:.35});
    const bronze=new THREE.MeshStandardMaterial({color:0xb9a76a,metalness:.68,roughness:.3});
    mesh(g,L,H,D,0,Y,0,navy).name='배기원 도서관 동판 몸체';
    const rim=.016;
    for(const x of [-L/2+rim/2,L/2-rim/2])mesh(g,rim,H,D+.006,x,Y,0,bronze);
    for(const y of [Y-H/2+rim/2,Y+H/2-rim/2])mesh(g,L,rim,D+.006,0,y,0,bronze);
    const texture=new THREE.TextureLoader().load('/baegiwon-commemorative-plaque.webp');
    texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;
    const face=new THREE.Mesh(new THREE.PlaneGeometry(L-2*rim,H-2*rim),
      new THREE.MeshBasicMaterial({map:texture,side:THREE.FrontSide,toneMapped:false}));
    face.position.set(0,Y,D/2+.004);face.renderOrder=2;g.add(face);
    if(e.id==='W-06-BAEGIWON-PLAQUE'){
      // A tint alone barely shows on navy. Add warm light over the existing
      // face only during interaction, leaving picking and the texture intact.
      const glow=new THREE.Mesh(face.geometry,new THREE.MeshBasicMaterial({
        color:0xff6f0f,transparent:true,blending:THREE.AdditiveBlending,
        depthWrite:false,toneMapped:false,opacity:0
      }));
      glow.visible=false;
      glow.raycast=()=>{};
      glow.renderOrder=face.renderOrder+1;
      face.add(glow);
      g.userData.highlightOnPress=true;
      g.userData.setPhotoHover=(active,strong=false)=>{
        face.material.color.setHex(active?(strong?0xff972e:0xffbc4a):0xffffff);
        glow.visible=active;
        glow.material.opacity=active?(strong ? .45 : .32):0;
        navy.emissive.setHex(active?(strong?0xff5400:0xb84100):0);
        bronze.color.setHex(active?(strong?0xff4600:0xff6f0f):0xb9a76a);
        bronze.emissive.setHex(active?(strong?0xff4100:0xf55500):0);
      };
    }
  }
  function wallImageSign(g,e){
    const L=e.length||.34,H=e.height||1.016,D=e.width||.025,Y=(e.mountHeight||0)+H/2;
    const body=new THREE.Mesh(new THREE.BoxGeometry(L,H,D),
      new THREE.MeshStandardMaterial({color:0xfaf9f6,roughness:.72}));
    body.position.y=Y;body.castShadow=true;body.receiveShadow=true;
    body.name='법학자료실 간판 몸체';g.add(body);
    const texture=new THREE.TextureLoader().load(e.image||'/law-library-vertical-sign.png');
    texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;
    const face=new THREE.Mesh(new THREE.PlaneGeometry(L-.002,H-.002),
      new THREE.MeshBasicMaterial({map:texture,side:THREE.FrontSide,toneMapped:false}));
    face.name='법학자료실 간판 이미지';
    face.position.set(0,Y,D/2+.001);face.renderOrder=2;g.add(face);
  }
  function newArrivalSign(g,e){
    const width=e.length||.36,height=e.height||.42,depth=e.width||.022;
    const boardMaterial=new THREE.MeshStandardMaterial({color:0x343c42,roughness:.78});
    g.userData.setPhotoHover=(active,strong=false)=>{
      boardMaterial.emissive.setHex(active?(strong?0xff7b00:0x704018):0);
      boardMaterial.emissiveIntensity=active?(strong?.85:.35):0;
    };
    const canvas=document.createElement('canvas');canvas.width=480;canvas.height=560;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#f2eee4';ctx.fillRect(0,0,480,560);
    ctx.fillStyle='#7e2630';ctx.fillRect(48,40,270,38);
    ctx.fillStyle='#fff';ctx.font='bold 20px Arial,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('LAW LIBRARY',183,59);
    ctx.fillStyle='#413737';ctx.font='bold 52px Malgun Gothic,sans-serif';ctx.fillText('법학도서관',240,152);
    ctx.font='bold 44px Malgun Gothic,sans-serif';ctx.fillStyle='#403735';ctx.fillText('이번 주',240,233);
    ctx.font='bold 76px Malgun Gothic,sans-serif';ctx.fillStyle='#9f3835';ctx.fillText('신착도서',240,325);
    ctx.fillStyle='#77736d';ctx.font='22px Malgun Gothic,sans-serif';ctx.fillText('새로 들어온 책을 만나보세요',240,382);
    ctx.fillStyle='#d7d0c4';ctx.fillRect(60,430,360,2);
    for(let i=0;i<4;i++){
      const bx=102+i*73,bh=62+(i%2)*13;
      ctx.fillStyle=['#31566b','#a95748','#d4b16d','#5c735c'][i];ctx.fillRect(bx,492-bh,44,bh);
      ctx.fillStyle='#e8dfcc';ctx.fillRect(bx+6,492-bh+12,32,3);
    }
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;
    const posterMaterial=new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide});
    const setBoardHover=g.userData.setPhotoHover;
    g.userData.setPhotoHover=(active,strong=false)=>{
      setBoardHover(active,strong);
      posterMaterial.color.setHex(active?(strong?0xffaa36:0xffd899):0xffffff);
    };
    const sign=new THREE.Group();sign.rotation.x=-.16;sign.name='기울어진 신착도서 안내판';g.add(sign);
    mesh(sign,width,height,depth,0,height/2,0,boardMaterial).name='표지판 짙은 받침판';
    const poster=new THREE.Mesh(new THREE.PlaneGeometry(width-.07,height-.10),posterMaterial);
    poster.position.set(0,height/2,depth/2+.001);poster.name='법학도서관 이번 주 신착도서 안내';poster.renderOrder=2;sign.add(poster);
    mesh(sign,.24,.018,.075,0,.01,depth/2+.02,boardMaterial).name='비스듬한 표지판 받침';
  }
  function roundedRectShape(width,height,radius,y=0){
    const r=Math.min(radius,width/2,height/2),shape=new THREE.Shape();
    shape.moveTo(-width/2+r,y);shape.lineTo(width/2-r,y);shape.quadraticCurveTo(width/2,y,width/2,y+r);
    shape.lineTo(width/2,y+height-r);shape.quadraticCurveTo(width/2,y+height,-width/2+r,y+height);
    shape.lineTo(-width/2,y+height-r);shape.quadraticCurveTo(-width/2,y+height,-width/2,y+r);
    shape.quadraticCurveTo(-width/2,y,-width/2+r,y);return shape;
  }
  function retroMintFridge(g,e){
    const w=e.length,d=e.width,h=e.height||1.7,corner=Math.min(.08,w*.13,h*.05);
    const bodyShape=roundedRectShape(w,h,corner);
    const bodyGeometry=new THREE.ExtrudeGeometry(bodyShape,{depth:d,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.012,bevelThickness:.012,curveSegments:8});
    bodyGeometry.translate(0,0,-d/2);
    const body=new THREE.Mesh(bodyGeometry,mat.fridgeMint);body.position.y=.045;body.name='민트 레트로 냉장고 본체';body.castShadow=true;body.receiveShadow=true;g.add(body);
    const frontZ=d/2+.014,upperSeam=h*.61,doorW=w-.055;
    const lowerH=upperSeam-.055,upperY=upperSeam+.018,upperH=h-upperY-.035;
    const addDoor=(name,y,height,radius)=>{
      const geometry=new THREE.ShapeGeometry(roundedRectShape(doorW,height,radius,y));
      const panel=new THREE.Mesh(geometry,mat.fridgeMintLight);panel.position.z=frontZ;panel.name=name;panel.castShadow=false;g.add(panel);
    };
    addDoor('하단 냉장실 문',.068,lowerH,.048);
    addDoor('상단 냉동실 문',upperY,upperH,.05);
    mesh(g,doorW+.018,.012,.012,0,.045+upperSeam,d/2+.02,mat.fridgeSeam).name='냉장고 문 사이 금속 이음선';
    const handleMaterial=mat.gateMetal;
    for(const y of [h*.81,h*.42]){
      const handle=new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,.19,14),handleMaterial);
      handle.rotation.z=Math.PI/2;handle.position.set(0,y,d/2+.053);handle.name='가로형 은색 냉장고 손잡이';handle.castShadow=true;g.add(handle);
      for(const x of [-.071,.071])mesh(g,.018,.036,.026,x,y,d/2+.038,handleMaterial);
    }
    const footMaterial=mat.black;
    for(const x of [-w*.37,w*.37])for(const z of [-d*.37,d*.37]){
      const foot=new THREE.Mesh(new THREE.CylinderGeometry(.022,.027,.06,12),footMaterial);
      foot.position.set(x,.03,z);foot.name='냉장고 받침발';foot.castShadow=true;g.add(foot);
    }
  }
  const compartmentMaterials=new Map();
  function sideLabelMaterial(text){
    if(sideLabels.has(text))return sideLabels.get(text);
    const canvas=document.createElement('canvas');canvas.width=360;canvas.height=180;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle='#bd2634';ctx.fillRect(90,0,180,canvas.height);
    ctx.fillStyle='#fff';ctx.fillRect(86,0,4,canvas.height);ctx.fillRect(270,0,4,canvas.height);
    ctx.fillStyle='#fff';ctx.font='bold 84px Arial, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
    let fontSize=84;
    while(fontSize>12&&ctx.measureText(text).width>162){fontSize-=2;ctx.font=`bold ${fontSize}px Arial, sans-serif`;}
    ctx.fillText(text,180,91,162);
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
    const material=new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide});sideLabels.set(text,material);return material;
  }
  function addNumberSigns(g,e,length,depth){
    if(!e.number)return;
    const width=Math.min(.9,Math.max(.55,length*.14));
    for(const side of [-1,1]){
      const sign=new THREE.Mesh(new THREE.PlaneGeometry(width,.27),labelMaterial(e.number));
      sign.name=side<0?'서가번호 앞면':'서가번호 뒷면';
      sign.position.set(0,1.38,side*(depth/2+.014));
      if(side<0)sign.rotation.y=Math.PI;
      g.add(sign);
    }
    const single=!!e.shelfFaces,sideDepth=single?depth/2:depth,centerZ=single?-depth/4:0;
    const sideWidth=Math.max(.2,Math.min(.52,sideDepth-.05));
    for(const side of [-1,1]){
      const backing=new THREE.Mesh(boxGeometry,mat.paper);
      backing.scale.set(.015,.22,sideWidth);backing.position.set(side*(length/2+.0075),1.68,centerZ);
      backing.name=`${e.number} 측면 사인 1.5cm 받침판`;backing.castShadow=true;backing.receiveShadow=true;g.add(backing);
      const sign=new THREE.Mesh(new THREE.PlaneGeometry(sideWidth-.012,.20),sideLabelMaterial(e.number));
      sign.position.set(side*(length/2+.016),1.68,centerZ);
      sign.rotation.y=side*Math.PI/2;
      sign.name=`${e.number} 측면 사인 인쇄면`;
      g.add(sign);
    }
  }
  function addDivider(g,x,bottom,top,depth){
    const panelHeight=(top-bottom)*.5,panelDepth=Math.max(.05,depth-.02),near=-panelDepth/2,far=panelDepth/2;
    const shape=new THREE.Shape();shape.moveTo(near,0);shape.lineTo(far,0);shape.lineTo(far,panelHeight*.54);
    shape.bezierCurveTo(far-panelDepth*.08,panelHeight*.78,far-panelDepth*.30,panelHeight,0,panelHeight);
    shape.bezierCurveTo(near+panelDepth*.30,panelHeight,near+panelDepth*.08,panelHeight*.78,near,panelHeight*.54);shape.lineTo(near,0);
    const geometry=new THREE.ExtrudeGeometry(shape,{depth:.01,bevelEnabled:false,curveSegments:12});geometry.rotateY(-Math.PI/2);
    const m=new THREE.Mesh(geometry,mat.shelf);m.position.set(x,bottom,0);m.castShadow=true;g.add(m);
  }
  // Same packing, paper, covers and spine labels as overview 1.
  function makeShelfRandom(seedValue){let state=(Math.abs(Math.trunc(seedValue))%2147483646)||1;return()=>{state=(state*16807)%2147483647;return(state-1)/2147483646;};}
  const bookColors=colors,bookMaterial=mat.book,bookPaperBodyMaterial=mat.paper;
const displayCoverMaterials=new Map();
const designatedStickerMaterials=new Map();
function displayCoverMaterial(color){
  const key=color.getHex();if(!displayCoverMaterials.has(key))displayCoverMaterials.set(key,new THREE.MeshStandardMaterial({color,roughness:.78}));
  return displayCoverMaterials.get(key);
}
function designatedStickerMaterial(color){
  if(designatedStickerMaterials.has(color))return designatedStickerMaterials.get(color);
  const canvas=document.createElement('canvas');canvas.width=128;canvas.height=192;
  const ctx=canvas.getContext('2d');
  const palette=color==='pink'?{edge:'#ed1766',center:'#ff5b9a'}:{edge:'#0750bd',center:'#42aaf4'};
  ctx.fillStyle=palette.edge;ctx.fillRect(0,0,128,192);
  ctx.fillStyle=palette.center;ctx.fillRect(16,0,96,192);
  ctx.strokeStyle='rgba(255,255,255,.48)';ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(7,8,114,176,12);ctx.stroke();
  ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 39px Malgun Gothic, sans-serif';
  ctx.shadowColor='rgba(0,0,0,.18)';ctx.shadowBlur=2;ctx.fillText('지정',64,67);ctx.fillText('도서',64,128);
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;
  const material=new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide,toneMapped:false});
  designatedStickerMaterials.set(color,material);return material;
}
  const bookLabelMaterial=createCallNumberLabelMaterials(THREE);
  const shelfBoardThickness=.035;
  function shelfDividerPositions(w,bayCount){
    if(Number.isInteger(bayCount)&&bayCount>1)return Array.from({length:bayCount-1},(_,i)=>-w/2+.05+(w-.1)*(i+1)/bayCount);
    const dividers=[];for(let x=-w/2+1.05;x<w/2-.2;x+=1.05)dividers.push(x);return dividers;
  }
function makePaperTexture(){
  const canvas=document.createElement('canvas');canvas.width=64;canvas.height=256;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#f7f5ed';ctx.fillRect(0,0,64,256);
  ctx.strokeStyle='#d9d6ce';ctx.lineWidth=1;
  for(let y=3;y<256;y+=4){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(64,y);ctx.stroke();}
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;return texture;
}
const bookPageMaterial=new THREE.MeshStandardMaterial({map:makePaperTexture(),roughness:.92,side:THREE.DoubleSide});
function books(parent,w,d,shelfPositions,shelfId,sides=[-1,1],bayCount,shelfEntity=null){
  const rows=[[],[]],covers=[[],[]],labels=[[],[]],pageTops=[[],[]];
  const designatedStickers={pink:[],blue:[]};
  for(let level=0;level<shelfPositions.length;level++){
    const shelfY=shelfPositions[level],baseY=shelfY+shelfBoardThickness/2;
    for(const side of sides){
      const face=side===-1?0:1;
      const random=makeShelfRandom(shelfId*104729+level*1009+(side===1?37:79));
      const edgeInset=shelfEntity?.bookEdgeInset??.14;
      const start=-w/2+edgeInset,end=w/2-edgeInset,available=end-start;
      const fillRate=.55+random()*.30,targetLength=available*fillRate;
      const widths=[];let remaining=targetLength;
      while(remaining>.025){
        let thickness=.035+random()*.04;
        if(remaining-thickness<.025)thickness=remaining;
        else thickness=Math.min(thickness,remaining);
        widths.push(thickness);remaining-=thickness;
      }
      if(remaining>.005&&widths.length)widths[widths.length-1]+=remaining;
      // Preserve the original deterministic book count and geometry, then pack
      // those same books into the divider-bounded bays from left to right.
      for(let i=0;i<=widths.length;i++)random();
      const dividers=shelfDividerPositions(w,bayCount);
      const bays=[];let bayStart=start,bayEndLimit=end;
      if(!bayCount&&dividers.length&&end-(dividers[dividers.length-1]+.0175)<.25)bayEndLimit=dividers.pop()-.0175;
      for(const divider of dividers){
        const bayEnd=Math.min(bayEndLimit,divider-.0175);
        if(bayEnd>bayStart)bays.push({start:bayStart,end:bayEnd});
        bayStart=divider+.0175;
      }
      if(bayEndLimit>bayStart)bays.push({start:bayStart,end:bayEndLimit});
      const prefix=[0];for(const thickness of widths)prefix.push(prefix[prefix.length-1]+thickness);
      const bayTotal=bays.length,bookCount=widths.length;
      const dp=Array.from({length:bayTotal+1},()=>Array(bookCount+1).fill(Infinity));
      const prev=Array.from({length:bayTotal+1},()=>Array(bookCount+1).fill(-1));dp[0][0]=0;
      const desiredFill=Math.min(1,targetLength/bays.reduce((sum,bay)=>sum+bay.end-bay.start,0));
      for(let bayIndex=1;bayIndex<=bayTotal;bayIndex++){
        const bayWidth=bays[bayIndex-1].end-bays[bayIndex-1].start;
        const minEnd=bayIndex,maxEnd=bookCount-(bayTotal-bayIndex);
        for(let endIndex=minEnd;endIndex<=maxEnd;endIndex++){
          for(let startIndex=bayIndex-1;startIndex<endIndex;startIndex++){
            if(!Number.isFinite(dp[bayIndex-1][startIndex]))continue;
            const load=prefix[endIndex]-prefix[startIndex];
            if(load>bayWidth+.000001)continue;
            const cost=dp[bayIndex-1][startIndex]+(load/bayWidth-desiredFill)**2;
            if(cost<dp[bayIndex][endIndex]){dp[bayIndex][endIndex]=cost;prev[bayIndex][endIndex]=startIndex;}
          }
        }
      }
      const groups=Array.from({length:bayTotal},()=>[]);
      if(Number.isFinite(dp[bayTotal][bookCount])){
        let endIndex=bookCount;
        for(let bayIndex=bayTotal;bayIndex>0;bayIndex--){
          const startIndex=prev[bayIndex][endIndex];
          groups[bayIndex-1]=widths.slice(startIndex,endIndex);endIndex=startIndex;
        }
      }else{
        groups[0]=widths.slice();
      }
      for(let bayIndex=0;bayIndex<groups.length;bayIndex++){
        // The visible front is the +Z face; preserve its original left-to-right
        // packing. The rear (-Z) face is viewed in reverse, so start at +X there.
        const backFacing=side===-1;
        const visibleBayNumber=backFacing?bayTotal-bayIndex:bayIndex+1;
        let x=backFacing?bays[bayIndex].end:bays[bayIndex].start;
        for(const thickness of groups[bayIndex]){
          const centerX=x+(backFacing?-thickness/2:thickness/2);
          // Reserve a visible gap inside each packing slot. The covers and
          // printed labels must stay within their own book, even when adjacent
          // slots touch exactly and the camera views their spines obliquely.
          const bookWidth=Math.max(.012,thickness-.004);
          const height=.205+random()*.065,depth=Math.min(.22+random()*.06,Math.max(.05,d/2-.018));
          const centerZ=side*(d/2-depth/2-.012),centerY=baseY+height/2;
          const color=Math.floor(random()*bookColors.length);
          const isB01Front=shelfEntity?.id==='B01'&&backFacing;
          const displayRow=shelfPositions.length-level;
          const isFaceOutDisplayCell=isB01Front&&shelfEntity.frontDisplayCells?.some(cell=>cell.bay===visibleBayNumber&&cell.row===displayRow);
          if(!isFaceOutDisplayCell){
            rows[face].push({x:centerX,y:centerY,z:centerZ,w:bookWidth,h:height,d:depth});
            covers[face].push(
              {x:centerX,y:centerY+.006,z:centerZ+side*(depth/2+.003),w:bookWidth-.002,h:height+.012,d:.006,color},
              {x:centerX-bookWidth/2+.003,y:centerY+.006,z:centerZ,w:.006,h:height+.012,d:depth+.006,color},
              {x:centerX+bookWidth/2-.003,y:centerY+.006,z:centerZ,w:.006,h:height+.012,d:depth+.006,color}
            );
            pageTops[face].push({x:centerX,y:centerY-.006+(height-.012)/2+.001,z:centerZ,w:(bookWidth-.008)*.88,d:(depth-.008)*.88});
            // The cover's outer face is at d/2 - .006; keep the paper label just outside it.
            labels[face].push({x:centerX,y:baseY+height*.12,z:side*(d/2-.0055),w:Math.min(.034,bookWidth*.72),h:Math.min(.056,height*.22),d:.0005});
            if(isB01Front){
              const tone=visibleBayNumber<=2?'pink':'blue';
              const stickerSize=Math.min(.04,bookWidth*.82);
              designatedStickers[tone].push({x:centerX,y:baseY+height*.90,z:side*(d/2-.005),w:stickerSize,h:stickerSize});
            }
          }
          x+=backFacing?-thickness:thickness;
        }
      }
    }
  }
  const temp=new THREE.Object3D();
  for(let face=0;face<2;face++){
    if(!rows[face].length)continue;
    const volumes=new THREE.InstancedMesh(boxGeometry,bookPaperBodyMaterial,rows[face].length);volumes.name=face?'Exposed paper blocks back face':'Exposed paper blocks front face';volumes.castShadow=false;volumes.receiveShadow=false;
    rows[face].forEach((b,i)=>{temp.position.set(b.x,b.y-.006,b.z);temp.rotation.set(0,0,0);temp.scale.set(b.w-.008,b.h-.012,b.d-.008);temp.updateMatrix();volumes.setMatrixAt(i,temp.matrix);});
    volumes.instanceMatrix.needsUpdate=true;volumes.computeBoundingSphere();parent.add(volumes);
    const coverMesh=new THREE.InstancedMesh(boxGeometry,bookMaterial,covers[face].length);coverMesh.name=face?'Front and side covers back face':'Front and side covers front face';coverMesh.castShadow=false;coverMesh.receiveShadow=false;
    covers[face].forEach((b,i)=>{temp.position.set(b.x,b.y,b.z);temp.rotation.set(0,0,0);temp.scale.set(b.w,b.h,b.d);temp.updateMatrix();coverMesh.setMatrixAt(i,temp.matrix);coverMesh.setColorAt(i,bookColors[b.color]);});
    coverMesh.instanceMatrix.needsUpdate=true;if(coverMesh.instanceColor)coverMesh.instanceColor.needsUpdate=true;coverMesh.computeBoundingSphere();parent.add(coverMesh);
    const pages=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),bookPageMaterial,pageTops[face].length);pages.name=face?'Book page tops back face':'Book page tops front face';pages.castShadow=false;pages.receiveShadow=false;
    pageTops[face].forEach((b,i)=>{temp.position.set(b.x,b.y,b.z);temp.rotation.set(-Math.PI/2,0,0);temp.scale.set(b.w,b.d,1);temp.updateMatrix();pages.setMatrixAt(i,temp.matrix);});
    pages.instanceMatrix.needsUpdate=true;pages.computeBoundingSphere();parent.add(pages);
    const spineLabels=new THREE.InstancedMesh(boxGeometry,bookLabelMaterial,labels[face].length);spineLabels.name=face?'Spine labels back face':'Spine labels front face';spineLabels.castShadow=false;spineLabels.receiveShadow=false;
    labels[face].forEach((b,i)=>{temp.position.set(b.x,b.y,b.z);temp.rotation.set(0,face===0?Math.PI:0,0);temp.scale.set(b.w,b.h,b.d);temp.updateMatrix();spineLabels.setMatrixAt(i,temp.matrix);});
    spineLabels.instanceMatrix.needsUpdate=true;spineLabels.computeBoundingSphere();parent.add(spineLabels);
    if(face===0){
      for(const [tone,stickers] of Object.entries(designatedStickers)){
        if(!stickers.length)continue;
        const stickerMesh=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),designatedStickerMaterial(tone),stickers.length);
        stickerMesh.name=tone==='pink'?'B01 지정도서 스티커 · 왼쪽 두 련':'B01 지정도서 스티커 · 오른쪽 세 련';
        stickers.forEach((sticker,index)=>{
          temp.position.set(sticker.x,sticker.y,sticker.z);temp.rotation.set(0,Math.PI,0);temp.scale.set(sticker.w,sticker.h,1);temp.updateMatrix();stickerMesh.setMatrixAt(index,temp.matrix);
        });
        stickerMesh.instanceMatrix.needsUpdate=true;stickerMesh.computeBoundingSphere();parent.add(stickerMesh);
      }
    }
  }
}

function displayBooksInCells(g,e,positions){
  if(!Array.isArray(e.frontDisplayCells)||!e.shelfBays)return;
  const depth=e.width,side=-1,count=e.shelfBays;
  for(const cell of e.frontDisplayCells){
    const bayIndex=count-cell.bay,bayStart=-e.length/2+bayIndex*e.length/count,bayEnd=bayStart+e.length/count;
    const bookCount=cell.count||4,spacing=(bayEnd-bayStart)/bookCount,bookWidth=Math.min(.15,spacing*.78),bookHeight=.255;
    const shelfIndex=Math.max(0,positions.length-cell.row),bottom=positions[shelfIndex]+shelfBoardThickness/2;
    for(let index=0;index<bookCount;index++){
      const x=bayStart+spacing*(index+.5),color=bookColors[(index*3+cell.row+cell.bay)%bookColors.length];
      const book=new THREE.Group();book.position.set(x,bottom,side*(depth/2-.028));book.rotation.x=side<0?.24:-.24;g.add(book);
      mesh(book,bookWidth,bookHeight,.026,0,bookHeight/2,0,displayCoverMaterial(color));
    }
  }
}

  function addCompartmentNumbers(g,e,positions,outerLength=e.length){
    const count=e.shelfBays;
    if(!Number.isInteger(count)||count<2||!e.number)return;
    const atlasWidth=1024,tileHeight=32,atlasHeight=tileHeight*12,tileWidth=atlasWidth/count;
    const materialKey=`${e.number}:${count}`;
    let material=compartmentMaterials.get(materialKey);
    if(!material){
      const canvas=document.createElement('canvas');canvas.width=atlasWidth;canvas.height=atlasHeight;
      const ctx=canvas.getContext('2d');ctx.textAlign='center';ctx.textBaseline='middle';
      for(let face=0;face<2;face++)for(let row=0;row<6;row++)for(let bay=0;bay<count;bay++){
        const label=`${e.number}${face===0?'앞':'뒤'}-${bay+1}련-${String(row+1).padStart(2,'0')}`;
        let size=20;do{ctx.font=`bold ${size}px Malgun Gothic, sans-serif`;if(ctx.measureText(label).width<tileWidth-6)break;size--;}while(size>10);
        ctx.fillStyle='#eee9dc';ctx.shadowColor='#25272a';ctx.shadowBlur=2;
        ctx.fillText(label,(bay+.5)*tileWidth,(face*6+row+.5)*tileHeight);
      }
      const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;
      material=new THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,side:THREE.DoubleSide});
      compartmentMaterials.set(materialKey,material);
    }
    const coordinates=[],uvs=[];
    const addQuad=(xLeft,xRight,yBottom,yTop,z,uLeft,uRight,vBottom,vTop)=>{
      coordinates.push(xLeft,yBottom,z,xRight,yBottom,z,xRight,yTop,z,xLeft,yBottom,z,xRight,yTop,z,xLeft,yTop,z);
      uvs.push(uLeft,vBottom,uRight,vBottom,uRight,vTop,uLeft,vBottom,uRight,vTop,uLeft,vTop);
    };
    for(let face=0;face<2;face++){
      // Sit just 2 mm beyond the shelf lip to avoid a visible floating gap.
      const side=face===0?-1:1,z=side*(e.width/2+.002);
      for(let row=0;row<6;row++)for(let bay=0;bay<count;bay++){
        // At 90°, the east-facing front reads right-to-left in local X;
        // the west-facing back reads left-to-right in local X.
        const localBay=side<0?count-1-bay:bay;
        const minX=-e.length/2+localBay*e.length/count,maxX=-e.length/2+(localBay+1)*e.length/count;
        // Match the atlas tile's aspect ratio so the lettering is not stretched.
        const labelWidth=Math.min(tileWidth/tileHeight*.032,(maxX-minX)-.09);
        let xLeft=side<0?maxX-.025-labelWidth:minX+.055;
        let xRight=xLeft+labelWidth;
        // Bay spacing can use a slightly expanded interior length to preserve
        // the dividers after the end panels were thinned. Keep end-bay labels
        // inside the actual shelf footprint so the first front/back bay does
        // not hang over the shelf edge.
        const edgeInset=.055,minShelfX=-outerLength/2+edgeInset,maxShelfX=outerLength/2-edgeInset;
        if(side<0&&xRight>maxShelfX){xRight=maxShelfX;xLeft=xRight-labelWidth;}
        else if(side>0&&xLeft<minShelfX){xLeft=minShelfX;xRight=xLeft+labelWidth;}
        const y=positions[5-row],yBottom=y-.016,yTop=y+.016;
        const u0=bay/count,u1=(bay+1)/count,vTop=1-(face*6+row)/12,vBottom=1-(face*6+row+1)/12;
        addQuad(xLeft,xRight,yBottom,yTop,z,side<0?u1:u0,side<0?u0:u1,vBottom,vTop);
      }
    }
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(coordinates,3));
    geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geometry.computeBoundingSphere();
    const labels=new THREE.Mesh(geometry,material);labels.name=`${e.number} 앞뒤 련·단 번호`;labels.renderOrder=2;g.add(labels);
  }

  function standardShelf(g,e){
    const length=e.length,depth=e.width,levelScale=Math.max(.45,(e.height||2.38)/2.38),height=2.38*levelScale;
    const endPanel=.04;
    const interiorReferenceLength=length+(e.endPanelThicknessRevision===2?.12:e.endPanelThicknessRevision===1?.04:0);
    const single=!!e.shelfFaces;
    const body=new THREE.Group();g.add(body);
    const bodyDepth=single?depth/2:depth;
    body.position.z=single?-depth/4:0;
    const positions=Number.isInteger(e.shelfLevels)&&e.shelfLevels>0
      ?Array.from({length:e.shelfLevels},(_,index)=>.12+(height-.43-.12)*(e.shelfLevels===1?0:index/(e.shelfLevels-1)))
      :[.12,.47,.82,1.17,1.56,1.95].map(v=>v*levelScale);
    const roofThickness=.04,underside=height-roofThickness;
    for(const x of [-length/2+endPanel/2,length/2-endPanel/2])mesh(body,endPanel,height,bodyDepth,x,height/2,0,mat.wood);
    const shelfRoof=new THREE.Mesh(new THREE.BoxGeometry(Math.max(.1,length-2*endPanel),roofThickness,bodyDepth),[
      mat.roof,mat.roof,mat.roof,mat.wood,mat.roof,mat.roof
    ]);
    shelfRoof.position.set(0,underside+roofThickness/2,0);shelfRoof.name='shelf-roof';shelfRoof.castShadow=true;shelfRoof.receiveShadow=true;body.add(shelfRoof);
    for(const y of positions)mesh(body,Math.max(.1,length-2*endPanel),.035,bodyDepth,0,y,0,mat.shelf);
    for(let l=0;l<positions.length;l++){
      const bottom=positions[l]+.017,top=l+1<positions.length?positions[l+1]-.017:underside;
      for(const x of shelfDividerPositions(interiorReferenceLength,e.shelfBays))addDivider(body,x,bottom,top,bodyDepth);
    }
    if(/^[ABCD]\d\d$/.test(e.id)||e.antiTipPlates){
      const steel=new THREE.MeshStandardMaterial({color:0xb9bfc2,metalness:.42,roughness:.42,side:THREE.DoubleSide});
      const slotInterior=new THREE.MeshStandardMaterial({color:0x202427,roughness:.9});
      // Keep the plates flush with the back even on the shallow single-sided
      // shelf in the original floor plan.
      const plateZ=single?Math.min(0,bodyDepth/2+.018-.15/2):0;
      // Full-height 15 cm silver anti-tip plates, 1 cm thick, with real slots.
      for(const side of [-1,1]){
        const plateShape=roundedRectShape(.15,height,.01);
        const slotYs=[];
        for(let y=.09;y<height-.055;y+=.13){
          plateShape.holes.push(roundedRectShape(.065,.012,.006,y-.006));slotYs.push(y);
        }
        const plateGeometry=new THREE.ExtrudeGeometry(plateShape,{depth:.01,bevelEnabled:false,curveSegments:8});
        plateGeometry.rotateY(Math.PI/2);plateGeometry.translate(-.005,0,0);
        const plate=new THREE.Mesh(plateGeometry,steel);
        plate.position.set(side*(length/2+.005),0,plateZ);plate.name=`${e.id} 전도방지 은색 철판 · 15cm · 1cm`;
        plate.castShadow=true;plate.receiveShadow=true;body.add(plate);
        for(const y of slotYs)mesh(body,.001,.006,.052,side*(length/2+.002),y,plateZ,slotInterior).name=`${e.id} 철판 1자 슬롯 안쪽`;
      }
      const rails=e.antiTipContinuousRails;
      if(rails){
        const railY=height+.105,railRadius=.017;
        for(const [edgeIndex,localX] of rails.roofEnds.entries()){
          if(!Number.isFinite(localX))continue;
          // Sections meet within the same run, while the first and last
          // sections stop on their own roofs instead of reaching a wall.
          const span=rails.spans?.[edgeIndex]||rails;
          const z0=span.zStart,z1=span.zEnd;
          const pipe=new THREE.Mesh(new THREE.CylinderGeometry(railRadius,railRadius,Math.abs(z1-z0),10),steel);
          pipe.rotation.x=Math.PI/2;pipe.position.set(localX,railY,(z0+z1)/2);
          pipe.name=`${e.id} ${edgeIndex?'남':'북'}쪽 지붕 연속 커넥팅파이프`;
          pipe.castShadow=true;pipe.receiveShadow=true;body.add(pipe);
          // The elbow starts at the outside roof edge. Its rise and reach are
          // 60% of the former long support, a reduction of about 40%.
          const footX=Math.max(-length/2+.012,Math.min(length/2-.012,localX));
          for(const side of [-1,1]){
            const footZ=side*(bodyDepth/2-.012),pipeZ=side*Math.max(.01,bodyDepth/2-.138);
            const curve=new THREE.QuadraticBezierCurve3(
              new THREE.Vector3(footX,height+.007,footZ),
              new THREE.Vector3(footX,railY,footZ),
              new THREE.Vector3(localX,railY,pipeZ)
            );
            const bracket=new THREE.Mesh(new THREE.TubeGeometry(curve,20,.012,8,false),steel);
            bracket.name=`${e.id} 지붕 가장자리 곡선 커넥팅파이프 지지대`;
            bracket.castShadow=true;bracket.receiveShadow=true;body.add(bracket);
          }
        }
      }
    }
    if(single){const back=mesh(g,length,.98*height,.018,0,.49*height,.009,mat.wood);back.name='단식서가 뒤쪽 막음판';}
    books(g,interiorReferenceLength,depth,positions,e.source_ppt_id||e.id.length*1009,single?[-1]:[-1,1],e.shelfBays,e);
    const interiorEntity=interiorReferenceLength===length?e:{...e,length:interiorReferenceLength};
    displayBooksInCells(g,interiorEntity,positions);
    addCompartmentNumbers(g,interiorEntity,positions,length);
    addNumberSigns(g,e,length,depth);
  }
  function dvdPhotoDisplay(board,roofBottom){
    const display=new THREE.Group();
    display.name='빛과 소금 · DVD 전시서가 3';
    // +Z is the open aisle. The corrected roster has its own print, leaving
    // the shared poster regions and the retouched desk photo untouched.
    const poster=printMaterial('/yu-light-salt-2026.webp');
    const posterSize=[1345,758];
    const photos=[
      {name:'빛과 소금',material:poster,size:posterSize,crop:[659,16,686,324]},
      {name:'단체사진',material:printMaterial('/desk-296-group.webp'),size:[640,480],crop:[15.25,90,628*.971,387*.971]},
      {name:'이름 명단',material:printMaterial('/yu-light-salt-roster.webp'),size:[682,396],crop:[0,0,682,396]},
      {name:'명찰 사진',material:poster,size:posterSize,crop:[15,16,628,324]}
    ];
    const rim=.008,thickness=.014;
    const floorY=board.position.y+board.scale.y/2;
    const width=board.scale.x,depth=board.scale.z;
    const aspectSum=photos.reduce((sum,{crop:[,,w,h]})=>sum+w/h,0);
    // Keep the upper edges clear of the overhanging roof at eye level.
    const imageH=Math.min((roofBottom-floorY)*.82-2*rim,
      (width-(photos.length+1)*.022-2*rim*photos.length)/aspectSum);
    const outerH=imageH+2*rim,tilt=THREE.MathUtils.degToRad(8);
    const gap=(width-imageH*aspectSum-2*rim*photos.length)/(photos.length+1);
    display.position.set(0,floorY,board.position.z+depth/2-thickness-.002);
    let left=-width/2+gap;
    for(const {name,material,size:[tw,th],crop:[x,y,w,h]} of photos){
      const imageW=imageH*w/h,outerW=imageW+2*rim;
      const stand=new THREE.Group();
      stand.name=name;
      stand.position.x=left+outerW/2;
      display.add(stand);
      left+=outerW+gap;

      // The lower rear edge rests on the sixth shelf, just behind its lip.
      const frame=new THREE.Group();
      frame.rotation.x=-tilt;
      stand.add(frame);
      mesh(frame,outerW,outerH,thickness,0,outerH/2,thickness/2,mat.wardrobeRecess);
      mesh(frame,imageW+.005,imageH+.005,.001,0,outerH/2,thickness+.0005,mat.doorHardwareGold);
      const geometry=new THREE.PlaneGeometry(imageW,imageH);
      const uv=geometry.attributes.uv;
      for(let i=0;i<uv.count;i++){
        uv.setXY(i,(x+.5+uv.getX(i)*(w-1))/tw,1-(y+.5+(1-uv.getY(i))*(h-1))/th);
      }
      const print=new THREE.Mesh(geometry,material);
      print.name=name+' 인화면';
      print.position.set(0,outerH/2,thickness+.0015);
      frame.add(print);

      // A kickstand from the back of the print to the same shelf surface.
      const hinge=outerH*.64,rise=hinge*Math.cos(tilt),back=hinge*Math.sin(tilt);
      const foot=Math.min(outerH*.63,display.position.z-.01);
      const angle=Math.atan2(foot-back,rise);
      const leg=mesh(stand,.045,Math.hypot(rise,foot-back),.006,0,rise/2+.003*Math.sin(angle),-(back+foot)/2,mat.wardrobeBody);
      leg.rotation.x=angle;
      leg.name='접이식 받침';
    }
    return display;
  }
  function displayShelf(g,e){
    const length=e.length,depth=e.width,height=e.height||1.45;
    const dvd=e.name.includes('DVD'),periodical=e.name.includes('연간물');
    const levels=Math.max(1,Math.floor(e.shelfLevels||4));
    const side=dvd?mat.shelf:mat.wood;
    const coverColors=e.displayCoverPalette==='vibrant'
      ?[0xe53935,0x1976d2,0xffc107,0x2e7d32,0x8e24aa,0x00acc1,0xf4511e,0x3949ab,0xd81b60,0x6d4c41,0x7cb342,0x00897b]
      :e.displayCoverPalette==='neutral'
      ?[0x858585,0x929292,0xa0a0a0,0xadadad,0xb9b9b9,0xc6c6c6,0xd2d2d2,0xdedede,0xe9e9e9,0xf1f1f1,0x989898,0xb2b2b2,0xcccccc]
      :[0x9b3f35,0x315b73,0xc08a34,0x536b48,0x714d79,0x2d6661,0xa65d35,0x485a86,0x9b7650,0x4c555b];
    const covers=coverColors.map(color=>new THREE.MeshStandardMaterial({color,roughness:.72}));
    for(const x of [-length/2+.02,length/2-.02])mesh(g,.04,height,depth,x,height/2,0,side);
    mesh(g,length,.04,depth,0,.10,0,side);
    let topBoard;
    for(let k=1;k<levels;k++){
      const board=mesh(g,length-.08,.04,depth-.08,0,.18+k*(height-.28)/levels,0,dvd?mat.shelf:mat.woodLight);
      if(periodical)board.rotation.x=-.12;
      if(k===levels-1)topBoard=board;
    }
    const roof=mesh(g,length,.04,depth,0,height-.02,0,dvd?mat.roof:mat.wood);
    // Only the aisle-facing row changes. Keep the opposite face and the lower
    // tiers intact, and restore the DVDs when leaving free exploration.
    let topFront;
    if(e.id==='S-126'&&topBoard){
      topFront=new THREE.Group();
      topFront.name='DVD 전시서가 3 · 맨 윗칸 앞줄';
      g.add(topFront);
      const originalDepth=topBoard.scale.z;
      const lip=(depth-originalDepth)/2-.001;
      let display;
      g.userData.setPhotoDisplay=visible=>{
        // Bring just the front edge up to the side panels. This supports
        // the feet under the overhang without moving the back of the shelf.
        topBoard.scale.z=originalDepth+(visible?lip:0);
        topBoard.position.z=visible?lip/2:0;
        if(visible&&!display){
          display=dvdPhotoDisplay(topBoard,roof.position.y-roof.scale.y/2);
          g.add(display);
        }
        topFront.visible=!visible;
        if(display)display.visible=visible;
      };
    }
    const rowFor=(level,face)=>topFront&&level===levels-1&&face===1?topFront:g;
    if(e.displayBackPanel){
      const backFace=e.displayBackPanelFace===1?1:-1;
      const back=mesh(g,length-.06,height-.08,.018,0,height/2,backFace*(depth/2-.009),side);
      back.name='전시서가 뒷면 전체 막음판';
    }
    if(e.displayCovers){
      const step=(height-.28)/levels,coverHeight=Math.min(e.displayCoverHeight||.2,step*.88),count=e.displayCoverCountPerLevel||Math.max(6,Math.floor((length-.3)/.23)),spacing=(length-.3)/count,coverWidth=Math.min(.19,spacing*.9),faces=e.displayCoverBothSides?[-1,1]:[e.displayCoverFace===-1?-1:1];
      for(let level=0;level<levels;level++){
        const bottom=level===0?.08:.18+level*step;
        for(let i=0;i<count;i++){
          const colorIndex=(i*3+level*5)%covers.length;
          const x=-(count-1)*spacing/2+i*spacing,cover=covers[colorIndex];
          for(const face of faces){
            const standOffset=e.displayCoverCountPerLevel?(level===0?.04:.023):.045;
            const book=new THREE.Group();book.position.set(x,bottom+standOffset,face*(depth/2-(e.displayCoverInset??.025)));book.rotation.set(-.24,face<0?Math.PI:0,0);rowFor(level,face).add(book);
            book.name='전시형 책';
            mesh(book,coverWidth,coverHeight,.018,0,coverHeight/2,0,cover);
          }
        }
      }
    }
    if(dvd){
      const wallSide=e.id==='S-211'?1:0;
      const dvdBack=new THREE.MeshStandardMaterial({color:0x55585b,roughness:.78});
      if(wallSide)mesh(g,length-.08,height-.12,.025,0,height/2,depth/2-.018,dvdBack);
      const caseWidth=Math.min(.105,Math.max(.065,(length-.28)/12));
      const caseHeight=Math.min(.15,(height-.32)/Math.max(3,levels));
      const count=Math.max(4,Math.floor((length-.28)/(caseWidth+.014)));
      const firstX=-((count-1)*(caseWidth+.014))/2;
      for(let level=0;level<levels;level++){
        const bottom=level===0?.08:.18+level*(height-.28)/levels,y=bottom+.045+caseHeight/2;
        for(const face of (wallSide?[-1]:[-1,1]))for(let i=0;i<count;i++){
          const x=firstX+i*(caseWidth+.014),z=face*(depth/2-.068),cover=covers[(i*3+level*5+(face>0?2:0))%covers.length];
          const row=rowFor(level,face);
          mesh(row,caseWidth,caseHeight,.036,x,y,z,mat.black);
          mesh(row,caseWidth-.008,caseHeight-.008,.009,x,y,z+face*.023,cover);
          mesh(row,.009,caseHeight-.014,.004,x-caseWidth*.34,y,z+face*.03,mat.paper);
        }
      }
    }
  }
  function table(g,e){
    const L=e.length,W=e.width;
    if(photoStyleTableIds.has(e.id)){
      // Match the reference photo while retaining each table's own measured
      // footprint, position, rotation, and tabletop elevation.
      const topY=e.productModel==='photoStyleTable'?(e.height||.72):.7825,topThickness=.055,endX=L/2-.055,edgeZ=W/2-.07;
      mesh(g,L,topThickness,W,0,topY-topThickness/2,0,mat.woodLight);
      for(const x of [-endX,endX]){
        for(const z of [-edgeZ,edgeZ])mesh(g,.04,topY-.075,.04,x,(topY-.055)/2,z,mat.studyDeskFrame);
        mesh(g,.04,.045,W-.14,x,.045,0,mat.studyDeskFrame);
        mesh(g,.045,.045,W-.12,x,topY-.085,0,mat.studyDeskFrame);
      }
      mesh(g,L-.16,.035,.035,0,topY-.11,-edgeZ,mat.studyDeskFrame);
      mesh(g,L-.16,.035,.035,0,topY-.11,edgeZ,mat.studyDeskFrame);
      return;
    }
    mesh(g,L,.085,W,0,.74,0,mat.woodLight);
    for(const x of [-L/2+.13,L/2-.13])for(const z of [-W/2+.12,W/2-.12])mesh(g,.055,.71,.055,x,.355,z,mat.metal);
  }
  function chair(g,e){
    const L=e.length,W=e.width;
    mesh(g,L,.085,W,0,.43,0,mat.chair);mesh(g,L,.47,.065,0,.68,W/2-.03,mat.chair);
    for(const x of [-L/2+.055,L/2-.055])for(const z of [-W/2+.055,W/2-.055])mesh(g,.03,.4,.03,x,.2,z,mat.metal);
  }
  function humanRightsRoundChair(g,e){
    // Upholstered round seat and curved back, on four splayed wooden legs.
    // Reference footprint: 45 × 42–45 cm, seat 46 cm, overall height 78 cm.
    const body=new THREE.Group();body.scale.set((e.length||.45)/.45,(e.height||.78)/.78,(e.width||.45)/.45);g.add(body);
    const wood=new THREE.MeshStandardMaterial({color:0xa66e4c,roughness:.68});
    const cream=new THREE.MeshStandardMaterial({color:0xece7dd,roughness:.91});
    const seam=new THREE.MeshStandardMaterial({color:0xd5cbbd,roughness:.94});
    const tapered=(lower,upper,lowerRadius,upperRadius)=>{
      const a=new THREE.Vector3(...lower),b=new THREE.Vector3(...upper),direction=b.clone().sub(a);
      const leg=new THREE.Mesh(new THREE.CylinderGeometry(upperRadius,lowerRadius,direction.length(),12),wood);
      leg.position.copy(a).add(b).multiplyScalar(.5);
      leg.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction.normalize());
      leg.castShadow=true;leg.receiveShadow=true;body.add(leg);
    };
    for(const side of [-1,1]){
      tapered([side*.187,.013,-.194],[side*.153,.385,-.132],.012,.021);
      tapered([side*.187,.013,.213],[side*.153,.385,.136],.012,.021);
      // The rear legs continue upward as the visible wooden back supports.
      tapered([side*.153,.38,.136],[side*.187,.751,.242],.021,.016);
    }
    const seatBase=new THREE.Mesh(new THREE.CylinderGeometry(.203,.199,.018,36),wood);
    seatBase.scale.z=.94;seatBase.position.y=.386;seatBase.castShadow=true;body.add(seatBase);
    const seatOutline=new THREE.Shape();seatOutline.absellipse(0,0,.212,.195,0,Math.PI*2,false,0);
    const cushion=new THREE.Mesh(new THREE.ExtrudeGeometry(seatOutline,{depth:.06,bevelEnabled:true,bevelThickness:.01,bevelSize:.01,bevelSegments:3,curveSegments:24}),[cream,seam]);
    cushion.rotation.x=-Math.PI/2;cushion.position.y=.39;cushion.castShadow=true;cushion.receiveShadow=true;body.add(cushion);
    const backOutline=new THREE.Shape();
    backOutline.moveTo(-.172,0);
    backOutline.bezierCurveTo(-.219,.006,-.219,.044,-.207,.106);
    backOutline.lineTo(-.194,.181);
    backOutline.bezierCurveTo(-.178,.26,-.12,.251,0,.242);
    backOutline.bezierCurveTo(.12,.251,.178,.26,.194,.181);
    backOutline.lineTo(.207,.106);
    backOutline.bezierCurveTo(.219,.044,.219,.006,.172,0);
    backOutline.quadraticCurveTo(0,-.016,-.172,0);
    const back=new THREE.Mesh(new THREE.ExtrudeGeometry(backOutline,{depth:.036,bevelEnabled:true,bevelThickness:.008,bevelSize:.008,bevelSegments:3,curveSegments:12}),[cream,seam]);
    back.position.set(0,.512,.173);back.rotation.x=.13;back.castShadow=true;back.receiveShadow=true;body.add(back);
  }
  function cha4311AChair(g,e){
    // CHA4311A: 615 × 600 × 915 mm, seat 455 mm, armrests 670 mm.
    // +Z is the back of the chair, matching the other rotated reading chairs.
    const body=new THREE.Group();body.scale.set((e.length||.615)/.615,(e.height||.915)/.915,(e.width||.6)/.6);g.add(body);
    const steel=new THREE.MeshStandardMaterial({color:0xb0b6b6,metalness:.68,roughness:.34});
    const frame=new THREE.MeshStandardMaterial({color:0x242829,roughness:.78});
    const fabric=new THREE.MeshStandardMaterial({color:0x36393b,roughness:.95});
    const wheelMat=new THREE.MeshStandardMaterial({color:0x222526,roughness:.8});
    const hub=new THREE.MeshStandardMaterial({color:0x737c7e,metalness:.6,roughness:.48});
    const rod=(from,to,r,material)=>{
      const a=new THREE.Vector3(...from),b=new THREE.Vector3(...to),direction=b.clone().sub(a);
      const part=new THREE.Mesh(new THREE.CylinderGeometry(r,r,direction.length(),10),material);
      part.position.copy(a).add(b).multiplyScalar(.5);
      part.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction.normalize());
      part.castShadow=true;body.add(part);return part;
    };
    // Rounded upholstered seat, including the soft front lip.
    const seat=new THREE.Shape(),w=.51,d=.49,r=.065;
    seat.moveTo(-w/2+r,-d/2);seat.lineTo(w/2-r,-d/2);seat.quadraticCurveTo(w/2,-d/2,w/2,-d/2+r);
    seat.lineTo(w/2,d/2-r);seat.quadraticCurveTo(w/2,d/2,w/2-r,d/2);
    seat.lineTo(-w/2+r,d/2);seat.quadraticCurveTo(-w/2,d/2,-w/2,d/2-r);
    seat.lineTo(-w/2,-d/2+r);seat.quadraticCurveTo(-w/2,-d/2,-w/2+r,-d/2);
    const cushion=new THREE.Mesh(new THREE.ExtrudeGeometry(seat,{depth:.064,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.012,bevelThickness:.012,curveSegments:4}),fabric);
    cushion.rotation.x=-Math.PI/2;cushion.position.y=.39;cushion.castShadow=true;cushion.receiveShadow=true;body.add(cushion);
    mesh(body,.46,.018,.43,0,.389,0,frame);
    for(const side of [-1,1]){
      const x=side*.225;
      // Rear legs slope back and rest on plain feet; only the front legs roll.
      rod([x,.41,.17],[side*.255,.035,.292],.015,steel);
      // A slim rubber tip follows the rear leg's own profile, with no square pad protruding around it.
      rod([side*.255,.039,.292],[side*.257,.016,.298],.015,frame);
      rod([x,.40,-.185],[side*.233,.085,-.215],.015,steel);
      rod([side*.233,.085,-.215],[side*.233,.055,-.215],.012,steel);
      const caster=new THREE.Mesh(new THREE.CylinderGeometry(.046,.046,.054,16),wheelMat);
      caster.rotation.z=Math.PI/2;caster.position.set(side*.233,.046,-.217);caster.castShadow=true;body.add(caster);
      const cap=new THREE.Mesh(new THREE.CylinderGeometry(.019,.019,.056,12),hub);
      cap.rotation.z=Math.PI/2;cap.position.copy(caster.position);body.add(cap);
      // Thin silver supports and a short black arm pad at the drawing's 670 mm line.
      rod([side*.236,.43,-.1],[side*.29,.663,-.18],.012,steel);
      rod([side*.24,.47,.19],[side*.29,.663,.12],.011,steel);
      mesh(body,.06,.022,.34,side*.29,.67,-.025,frame);
    }
    rod([-.226,.386,-.15],[.226,.386,-.15],.01,steel);
    rod([-.23,.386,.17],[.23,.386,.17],.01,steel);
    // Slightly reclined mesh back in a substantial dark perimeter frame.
    const bottomL=[-.205,.465,.212],bottomR=[.205,.465,.212];
    const topL=[-.235,.887,.35],topR=[.235,.887,.35];
    const canvas=document.createElement('canvas');canvas.width=96;canvas.height=96;
    const ctx=canvas.getContext('2d');ctx.fillStyle='#363a3c';ctx.fillRect(0,0,96,96);
    ctx.strokeStyle='#53585a';ctx.lineWidth=.45;
    for(let p=0;p<=96;p+=6){ctx.beginPath();ctx.moveTo(p,0);ctx.lineTo(p,96);ctx.moveTo(0,p);ctx.lineTo(96,p);ctx.stroke();}
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
    const meshMaterial=new THREE.MeshStandardMaterial({map:texture,side:THREE.DoubleSide,roughness:1});
    const back=new THREE.Mesh(new THREE.BufferGeometry(),meshMaterial);
    back.geometry.setAttribute('position',new THREE.Float32BufferAttribute([...bottomL,...bottomR,...topL,...bottomR,...topR,...topL],3));
    back.geometry.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,0,1,1,0,1,1,0,1],2));
    back.geometry.computeVertexNormals();back.castShadow=true;body.add(back);
    for(const [a,b] of [[bottomL,topL],[bottomR,topR],[topL,topR],[bottomL,bottomR]])rod(a,b,.025,frame);
  }
  function denisSwivelArmchair(g,e){
    // Rounded, leg-free tub chair based on the supplied product image.
    // The source chairs' 615 × 600 × 915 mm bounds remain unchanged.
    const body=new THREE.Group();
    body.scale.set((e.length||.615)/.615,(e.height||.915)/.915,(e.width||.6)/.6);g.add(body);
    const cognac=e.denisSofaTone==='cognac';
    const upholstery=new THREE.MeshStandardMaterial({color:cognac?0x98502f:0xe9e2d8,roughness:.72,metalness:0});
    const piping=new THREE.MeshStandardMaterial({color:cognac?0xb87350:0xf4eee7,roughness:.78});
    const pedestal=new THREE.Mesh(new THREE.LatheGeometry([
      new THREE.Vector2(0,.012),new THREE.Vector2(.22,.012),new THREE.Vector2(.27,.024),
      new THREE.Vector2(.292,.06),new THREE.Vector2(.30,.12),new THREE.Vector2(.30,.33),
      new THREE.Vector2(.288,.38),new THREE.Vector2(.26,.414),new THREE.Vector2(0,.414),
    ],48),upholstery);
    pedestal.castShadow=true;pedestal.receiveShadow=true;body.add(pedestal);
    const seat=new THREE.Mesh(new THREE.LatheGeometry([
      new THREE.Vector2(0,.404),new THREE.Vector2(.22,.404),new THREE.Vector2(.27,.414),
      new THREE.Vector2(.292,.44),new THREE.Vector2(.294,.472),new THREE.Vector2(.28,.505),
      new THREE.Vector2(.245,.536),new THREE.Vector2(.18,.554),new THREE.Vector2(.08,.56),new THREE.Vector2(0,.56),
    ],48),upholstery);
    seat.castShadow=true;seat.receiveShadow=true;body.add(seat);
    const pipingRing=new THREE.Mesh(new THREE.TorusGeometry(.257,.0028,6,64),piping);
    pipingRing.rotation.x=Math.PI/2;pipingRing.position.y=.49;body.add(pipingRing);

    const segments=48,arc=2.02,innerX=.218,innerZ=.246,outerX=.292,outerZ=.308,bottomY=.408;
    const point=(theta,rX,rZ,y)=>new THREE.Vector3(Math.sin(theta)*rX,y,Math.cos(theta)*rZ);
    const addSurface=(rows,material)=>{
      const positions=[],indices=[];
      for(const row of rows)for(const p of row)positions.push(p.x,p.y,p.z);
      for(let row=0;row<rows.length-1;row++)for(let col=0;col<rows[row].length-1;col++){
        const a=row*rows[row].length+col,b=a+rows[row].length;
        indices.push(a,b,a+1,b,b+1,a+1);
      }
      const geometry=new THREE.BufferGeometry();
      geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setIndex(indices);geometry.computeVertexNormals();
      const panel=new THREE.Mesh(geometry,material);panel.castShadow=true;panel.receiveShadow=true;body.add(panel);return panel;
    };
    const innerRows=[],outerRows=[],topRows=[],bottomRows=[];
    const topPoints=[];
    for(let i=0;i<=segments;i++){
      const theta=-arc+2*arc*i/segments,edge=Math.abs(theta)/arc;
      const topY=.915-.14*Math.pow(edge,1.35);
      const innerBottom=point(theta,innerX,innerZ,bottomY),outerBottom=point(theta,outerX,outerZ,bottomY);
      const innerTop=point(theta,innerX,innerZ,topY),outerTop=point(theta,outerX,outerZ,topY);
      innerRows.push([innerBottom,innerTop]);outerRows.push([outerBottom,outerTop]);
      topRows.push([innerTop,outerTop]);bottomRows.push([innerBottom,outerBottom]);
      topPoints.push(point(theta,outerX,outerZ,topY+.001));
    }
    const shellMaterial=upholstery.clone();shellMaterial.side=THREE.DoubleSide;
    addSurface(innerRows,shellMaterial);addSurface(outerRows,shellMaterial);
    addSurface(topRows,shellMaterial);addSurface(bottomRows,shellMaterial);
    for(const index of [0,segments]){
      const rows=[[innerRows[index][0],outerRows[index][0]],[innerRows[index][1],outerRows[index][1]]];
      addSurface(rows,shellMaterial);
    }
    const topSeam=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(topPoints),64,.003,6,false),piping);
    topSeam.castShadow=true;body.add(topSeam);
  }
  function denisLeatherArmchair(g,e){
    // 700 × 770 × 770 mm frame chair with ivory seat, camel back, checked pillow,
    // and the four exposed black legs shown in the supplied reference.
    const body=new THREE.Group();
    body.scale.set((e.length||.7)/.7,(e.height||.77)/.77,(e.width||.77)/.77);g.add(body);
    const symmetricRoundedRect=(width,height,radius,y)=>{
      const r=Math.min(radius,width/2,height/2),shape=new THREE.Shape();
      shape.moveTo(-width/2+r,y);shape.lineTo(width/2-r,y);
      shape.quadraticCurveTo(width/2,y,width/2,y+r);
      shape.lineTo(width/2,y+height-r);shape.quadraticCurveTo(width/2,y+height,width/2-r,y+height);
      shape.lineTo(-width/2+r,y+height);shape.quadraticCurveTo(-width/2,y+height,-width/2,y+height-r);
      shape.lineTo(-width/2,y+r);shape.quadraticCurveTo(-width/2,y,-width/2+r,y);
      return shape;
    };
    const ivory=new THREE.MeshStandardMaterial({color:0xe9e2d8,roughness:.78});
    const camel=new THREE.MeshStandardMaterial({color:0xb7794d,roughness:.72});
    const black=new THREE.MeshStandardMaterial({color:0x242322,roughness:.58,metalness:.08});
    const leg=(from,to,r=.019)=>{
      const a=new THREE.Vector3(...from),b=new THREE.Vector3(...to),direction=b.clone().sub(a);
      const part=new THREE.Mesh(new THREE.CylinderGeometry(r*.82,r,direction.length(),12),black);
      part.position.copy(a).add(b).multiplyScalar(.5);part.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction.normalize());
      part.castShadow=true;part.receiveShadow=true;body.add(part);
    };
    mesh(body,.62,.12,.62,0,.345,0,ivory).name='안락의자 좌판 하부';
    for(const side of [-1,1])for(const rear of [-1,1]){
      const start=[side*.235,.34,rear*.225],end=[side*.27,.025,rear*.27];
      leg(start,end,.021);
    }
    const seatGeometry=new THREE.ExtrudeGeometry(symmetricRoundedRect(.65,.63,.115,-.315),{
      depth:.145,bevelEnabled:true,bevelSegments:4,steps:1,bevelSize:.022,bevelThickness:.025,curveSegments:10,
    });
    const seat=new THREE.Mesh(seatGeometry,ivory);seat.rotation.x=-Math.PI/2;seat.position.y=.31;seat.castShadow=true;seat.receiveShadow=true;body.add(seat);

    const backGeometry=new THREE.ExtrudeGeometry(symmetricRoundedRect(.53,.40,.15,-.20),{
      depth:.14,bevelEnabled:true,bevelSegments:5,steps:1,bevelSize:.035,bevelThickness:.03,curveSegments:12,
    });
    const back=new THREE.Mesh(backGeometry,camel);back.rotation.x=.12;back.position.set(0,.54,.26);back.castShadow=true;back.receiveShadow=true;body.add(back);

    const pillowCanvas=document.createElement('canvas');pillowCanvas.width=192;pillowCanvas.height=144;
    const ctx=pillowCanvas.getContext('2d');ctx.fillStyle='#f3f0e9';ctx.fillRect(0,0,192,144);
    const size=12,columns=192/size;
    for(let y=0;y<144;y+=size)for(let x=0;x<192;x+=size){
      const column=Math.floor(x/size),row=Math.floor(y/size);
      if((Math.min(column,columns-1-column)+row)%2===0){ctx.fillStyle='#292927';ctx.fillRect(x,y,size,size);}
    }
    const pillowTexture=new THREE.CanvasTexture(pillowCanvas);pillowTexture.colorSpace=THREE.SRGBColorSpace;pillowTexture.anisotropy=4;
    const pillowMaterial=new THREE.MeshStandardMaterial({map:pillowTexture,color:0xffffff,roughness:.94,side:THREE.DoubleSide});
    const pillowGeometry=new THREE.ExtrudeGeometry(symmetricRoundedRect(.32,.225,.035,-.1125),{
      depth:.06,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.012,bevelThickness:.012,curveSegments:8,
    });
    const pillow=new THREE.Mesh(pillowGeometry,pillowMaterial);pillow.rotation.x=.12;pillow.position.set(0,.59,.145);pillow.castShadow=true;pillow.receiveShadow=true;body.add(pillow);
  }
  function denisCafeArmchair(g,e){
    // Beige upholstered tub seat, curved back and arms, and four pale wooden legs.
    const body=new THREE.Group();
    body.scale.set((e.length||.6)/.6,(e.height||.75)/.75,(e.width||.6)/.6);g.add(body);
    const beige=new THREE.MeshStandardMaterial({color:0xc1b196,roughness:.83,side:THREE.DoubleSide});
    const cushion=new THREE.MeshStandardMaterial({color:0xcfc0a5,roughness:.9});
    const wood=new THREE.MeshStandardMaterial({color:0xb99565,roughness:.75});
    const seam=new THREE.MeshStandardMaterial({color:0xe2d3b8,roughness:.89});
    for(const side of [-1,1])for(const back of [-1,1]){
      const top=new THREE.Vector3(side*.205,.44,back*.19);
      const foot=new THREE.Vector3(side*.25,.025,back*.245);
      const direction=foot.clone().sub(top);
      const leg=new THREE.Mesh(new THREE.CylinderGeometry(.015,.024,direction.length(),12),wood);
      leg.position.copy(top).add(foot).multiplyScalar(.5);
      leg.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction.normalize());
      leg.castShadow=true;leg.receiveShadow=true;body.add(leg);
    }
    const base=new THREE.Mesh(new THREE.CylinderGeometry(.254,.245,.055,48),beige);
    base.position.y=.425;base.scale.z=.95;base.castShadow=true;body.add(base);
    const seat=new THREE.Mesh(new THREE.SphereGeometry(1,32,16),cushion);
    seat.scale.set(.245,.053,.228);seat.position.set(0,.472,-.022);
    seat.castShadow=true;seat.receiveShadow=true;body.add(seat);
    const segments=48,arc=2.13,innerX=.205,innerZ=.205,outerX=.282,outerZ=.274;
    const inner=[],outer=[],rim=[];
    for(let i=0;i<=segments;i++){
      const theta=-arc+2*arc*i/segments,edge=Math.abs(theta)/arc;
      const topY=.75-.13*Math.pow(edge,1.6);
      const point=(x,z,y)=>new THREE.Vector3(Math.sin(theta)*x,y,Math.cos(theta)*z);
      inner.push([point(innerX,innerZ,.455),point(innerX,innerZ,topY-.015)]);
      outer.push([point(outerX,outerZ,.45),point(outerX,outerZ,topY)]);
      rim.push(point(outerX,outerZ,topY+.001));
    }
    const surface=rows=>{
      const vertices=[],indices=[];
      for(const row of rows)for(const v of row)vertices.push(v.x,v.y,v.z);
      for(let i=0;i<rows.length-1;i++){
        const a=i*2,b=a+2;indices.push(a,b,a+1,b,b+1,a+1);
      }
      const geometry=new THREE.BufferGeometry();
      geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
      geometry.setIndex(indices);geometry.computeVertexNormals();
      const part=new THREE.Mesh(geometry,beige);part.castShadow=true;part.receiveShadow=true;body.add(part);
    };
    surface(inner);surface(outer);
    surface(inner.map((row,i)=>[row[1],outer[i][1]]));
    for(const i of [0,segments])surface([[inner[i][0],outer[i][0]],[inner[i][1],outer[i][1]]]);
    const piping=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rim),64,.003,6,false),seam);
    body.add(piping);
  }
  function roundTable(g,e){
    const radius=Math.max(.22,Math.min(e.length,e.width)/2),height=Math.max(.14,e.height??.75);
    if(e.productModel==='walnutPedestalTable'){
      const topThickness=.032;
      const humanRightsTable=['F-51','F-265','F-266'].includes(e.id);
      const topMaterial=humanRightsTable
        ?new THREE.MeshStandardMaterial({color:0xb98a5e,roughness:.72})
        :new THREE.MeshStandardMaterial({color:0xf5f5f3,roughness:.44});
      const wood=new THREE.MeshStandardMaterial({color:0x947052,roughness:.72});
      const rim=new THREE.MeshStandardMaterial({color:0x805a3f,roughness:.68});
      const addPart=(topRadius,bottomRadius,h,y,material,name)=>{
        const part=new THREE.Mesh(new THREE.CylinderGeometry(topRadius,bottomRadius,h,64),material);
        part.position.y=y;part.castShadow=true;part.receiveShadow=true;part.name=name;g.add(part);
      };
      addPart(radius,radius,topThickness,height-topThickness/2,topMaterial,humanRightsTable?'원목 원형 상판':'흰색 세라믹 원형 상판');
      addPart(radius-.006,radius-.006,.018,height-topThickness-.009,rim,'상판 오크색 테두리');
      const pedestalHeight=height-topThickness-.018-.024;
      addPart(radius*.26,radius*.48,pedestalHeight,.024+pedestalHeight/2,wood,'원뿔형 월넛 받침대');
      addPart(radius*.48,radius*.48,.024,.024,rim,'받침대 바닥 테두리');
      return;
    }
    const topThickness=Math.min(.07,height*.2),legBottom=.06,legTop=height-topThickness;
    cylinder(g,radius,radius,topThickness,0,height-topThickness/2,0,mat.woodLight);
    cylinder(g,.045,.07,Math.max(.02,legTop-legBottom),0,(legBottom+legTop)/2,0,mat.metal);
    cylinder(g,.28,.28,.04,0,.04,0,mat.metal);
  }
  function desk(g,e){
    const L=e.length,W=e.width;
    // The plan's desk is a tall L: its long run follows the eastern wall,
    // and the return runs toward the east at its northern end.
    mesh(g,L,.12,counterDepth,0,.98,-W/2+counterDepth/2,mat.white);
    mesh(g,counterDepth,.12,W-counterDepth,-L/2+counterDepth/2,.98,counterDepth/2,mat.white);
    mesh(g,L,.86,.1,0,.49,-W/2+.08,mat.white);
    mesh(g,.1,.86,W,-L/2+.08,.49,0,mat.white);
    mesh(g,.4,.3,.04,-L/2+.35,1.17,-W*.18,mat.black);
  }
  // Unlit prints retain the source exposure. The shelf and desk share the
  // same retouched group photo and one GPU texture across layout rebuilds.
  const prints=new Map();
  function printMaterial(url){
    if(!prints.has(url)){
      const map=new THREE.TextureLoader().load(url);
      map.colorSpace=THREE.SRGBColorSpace;
      map.anisotropy=8;
      prints.set(url,new THREE.MeshBasicMaterial({map,toneMapped:false}));
    }
    return prints.get(url);
  }
  function addDeskPrint(parent,url,width,y,z,name){
    const print=new THREE.Mesh(new THREE.PlaneGeometry(width,width*.75),printMaterial(url));
    print.name=name;
    print.position.set(0,y,z);
    parent.add(print);
  }
  function standingDeskPhoto(desk,length,top){
    const stand=new THREE.Group();
    stand.name='296번 책상 오른쪽 나무 액자';
    // On the published 270° desk, local +X points north and -Z points west.
    // Keep the short fallback desk's frame in front of the monitor.
    stand.position.set(Math.min(.65,length/2-.102),top,length<1.3?.17:-.10);
    stand.rotation.y=-THREE.MathUtils.degToRad(28);
    desk.add(stand);
    const frame=new THREE.Group();
    frame.rotation.x=-THREE.MathUtils.degToRad(15);
    stand.add(frame);
    mesh(frame,.18,.135,.011,0,.0675,.0055,mat.wardrobeHandle);
    addDeskPrint(frame,'/desk-296-group.webp',.168,.0675,.0113,'296번 단체사진');
    const leg=mesh(stand,.042,.10,.004,0,.0412,-.05,mat.wardrobeBody);
    leg.rotation.x=Math.atan2(.06,.08);
  }
  function leaningDeskPhoto(display,footTop,stemFront){
    const paper=new THREE.Group(),height=.123,tilt=THREE.MathUtils.degToRad(34);
    paper.name='296번 왼쪽 모니터 흰 종이액자';
    // Hinge at the bottom rear edge on the foot. The top rear edge touches
    // the stem and clears the bezel by just over five millimetres.
    paper.position.set(0,footTop,stemFront+height*Math.sin(tilt));
    paper.rotation.x=-tilt;
    display.add(paper);
    mesh(paper,.16,height,.0018,0,height/2,.0009,mat.book);
    addDeskPrint(paper,'/desk-296-print.webp',.148,.063,.0021,'296번 흰 테두리 사진');
  }
  function simpleDesk(g,e){
    const L=e.length,W=e.width,H=e.height||.72,top=.065,legH=H-top;
    mesh(g,L,top,W,0,H-top/2,0,mat.woodLight);
    for(const x of [-L/2+.07,L/2-.07])for(const z of [-W/2+.07,W/2-.07])mesh(g,.045,legH,.045,x,legH/2,z,mat.metal);
    mesh(g,L-.12,.035,.025,0,H-.18,-W/2+.07,mat.wood);
    if(e.id==='F-296-DESK')standingDeskPhoto(g,L,H);
  }
  function monitor(g,e){
    const L=Math.min(.45,e.length),W=Math.min(.32,e.width);
    const sourceId=e.id.split('-COPY-')[0];
    const lift=e.monitorMountLift??({'F-374':.09,'F-294':.35,'F-295':.35,'F-296':.02,'F-297':.02})[sourceId]??0;
    if(e.dualMonitor){
      // Each desk gets two ordinary widescreen monitors with its own stand.
      // Toe them in toward the reader; keep the screens and feet level.
      for(const side of [-1,1]){
        const display=new THREE.Group();
        display.name=side<0?'왼쪽 독립 모니터':'오른쪽 독립 모니터';
        display.position.x=side*.235;
        display.rotation.y=-side*THREE.MathUtils.degToRad(10);
        g.add(display);
        monitor(display,{...e,dualMonitor:false,screenVariant:side<0?'library':'university'});
      }
      return;
    }
    mesh(g,L,.3,.035,0,.98+lift,0,mat.black);
    const screen=linkedMonitorScreen(Math.max(.05,L-.032),.264,e);
    screen.position.set(0,.98+lift,.0182);screen.renderOrder=3;g.add(screen);
    // The stem overlaps both the display and the foot. Keep the foot slightly
    // forward, but extend it underneath the stem instead of leaving a gap.
    const stem=mesh(g,.025,.16,.025,0,.77+lift,0,mat.metal);
    const foot=mesh(g,W*.7,.025,.19*.7,0,.71+lift,.035,mat.metal);
    if(e.id==='F-296'&&e.screenVariant==='library'){
      leaningDeskPhoto(g,foot.position.y+foot.scale.y/2,stem.scale.z/2);
    }
  }
  function senseViewMagnifier(g,e){
    // A compact video magnifier: book stage, overhead camera and a screen with
    // blue controls. All dimensions are relative to the tabletop anchor.
    const body=new THREE.Group();body.scale.set((e.length||.44)/.44,(e.height||.53)/.53,(e.width||.42)/.42);g.add(body);
    const charcoal=new THREE.MeshStandardMaterial({color:0x17191b,roughness:.46});
    const graphite=new THREE.MeshStandardMaterial({color:0x2b2f34,roughness:.55});
    const silver=new THREE.MeshStandardMaterial({color:0xb7bdc1,metalness:.4,roughness:.37});
    const glass=new THREE.MeshStandardMaterial({color:0xdce4e7,metalness:.1,roughness:.24});
    const blue=new THREE.MeshStandardMaterial({color:0x39a9df,emissive:0x126ca3,emissiveIntensity:.2,roughness:.35});
    const eye=new THREE.MeshStandardMaterial({color:0x202934,metalness:.1,roughness:.18});
    mesh(body,.37,.024,.28,0,.024,.067,charcoal).name='센스뷰 책 받침대';
    mesh(body,.345,.008,.245,0,.041,.064,silver).name='독서확대기 원고판';
    mesh(body,.31,.003,.205,0,.047,.062,glass);
    mesh(body,.075,.034,.017,.125,.026,.207,blue).name='원고판 파란 조작 버튼';
    mesh(body,.24,.07,.14,.015,.114,-.055,graphite);
    const housing=new THREE.Mesh(new THREE.SphereGeometry(1,20,12),charcoal);
    housing.scale.set(.205,.055,.11);housing.position.set(0,.161,-.005);housing.castShadow=true;body.add(housing);
    mesh(body,.031,.24,.034,.09,.262,-.158,charcoal).name='화면 지지대';
    mesh(body,.35,.235,.027,.045,.405,-.145,charcoal).name='센스뷰 모니터';
    mesh(body,.335,.203,.003,.045,.421,-.129,silver);
    const screenFace=linkedMonitorScreen(.329,.196,{...e,screenVariant:'university'});
    screenFace.position.set(.045,.428,-.1267);body.add(screenFace);
    for(const x of [-.078,-.034,.01,.054,.098,.142]){
      const button=new THREE.Mesh(new THREE.SphereGeometry(.009,12,8),blue);
      button.scale.y=.65;button.position.set(x,.303,-.128);body.add(button);
    }
    mesh(body,.031,.27,.037,-.174,.271,-.113,charcoal).name='카메라 수직 암';
    mesh(body,.119,.026,.03,-.125,.423,-.113,graphite).name='카메라 연결 암';
    const camera=cylinder(body,.026,.029,.112,-.18,.439,-.058,silver);
    camera.rotation.x=Math.PI/2;
    const lens=cylinder(body,.016,.016,.006,-.18,.439,.003,eye);
    lens.rotation.x=Math.PI/2;
    mesh(body,.055,.025,.035,-.18,.469,-.058,charcoal).name='센스뷰 카메라';
  }
  function keyboard(g,e){
    const L=e.length,W=e.width,H=Math.max(.012,e.height??.045),keyHeight=Math.min(.012,H*.24);
    mesh(g,L,H,W,0,H/2,0,mat.black);
    const rows=4,cols=Math.max(5,Math.min(18,Math.round(L/.035)));
    for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
      const keyW=(L*.82)/cols,keyD=(W*.58)/rows;
      mesh(g,keyW*.72,keyHeight,keyD*.7,-L*.41+keyW*(col+.5),H+keyHeight/2,-W*.29+keyD*(row+.5),mat.white);
    }
  }
  function computerMouse(g,e){
    const L=e.length||.07,W=e.width||.1;
    const shell=new THREE.MeshStandardMaterial({color:0x343b3f,roughness:.58});
    const button=new THREE.MeshStandardMaterial({color:0x1c2428,roughness:.68});
    const mouse=new THREE.Mesh(new THREE.SphereGeometry(1,14,10),shell);
    mouse.scale.set(L/2,.013,W/2);mouse.position.y=.013;
    mouse.name='PC 마우스';mouse.castShadow=true;g.add(mouse);
    mesh(g,.002,.001,W*.32,0,.026,-W*.21,button).name='마우스 좌우 버튼 경계';
    const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.005,.005,.008,10),button);
    wheel.rotation.z=Math.PI/2;wheel.position.set(0,.029,-W*.25);wheel.name='마우스 휠';g.add(wheel);
  }
  function searchKiosk(g,e){
    const L=e.length||.7,W=e.width||.5,H=e.height||1.435;
    const silver=new THREE.MeshStandardMaterial({color:0xaeb4b7,metalness:.48,roughness:.46});
    const frame=new THREE.MeshStandardMaterial({color:0x858e92,metalness:.62,roughness:.4});
    const screen=new THREE.MeshStandardMaterial({color:0x26343e,metalness:.12,roughness:.24});
    const display=new THREE.MeshStandardMaterial({color:0x91b5c6,emissive:0x173544,emissiveIntensity:.25,roughness:.3});
    const wood=new THREE.MeshStandardMaterial({color:0xcda86e,roughness:.68});
    const wheelMat=new THREE.MeshStandardMaterial({color:0x343a3b,roughness:.78});
    // Tall silver-gray rear panel and side frame carry the monitor and desk.
    mesh(g,L*.88,H-.12,.035,0,H/2,-W/2+.04,silver);
    for(const x of [-L*.43,L*.43])mesh(g,.035,H-.08,.045,x,H/2,-W/2+.055,frame);
    for(let row=0;row<9;row++)for(const x of [-L*.37,L*.37]){
      const dot=new THREE.Mesh(new THREE.CylinderGeometry(.006,.006,.006,8),frame);dot.rotation.x=Math.PI/2;dot.position.set(x,.24+row*.125,-W/2+.062);g.add(dot);
    }
    // Wood-finish work surface, slide-out keyboard tray and lower PC shelf.
    mesh(g,L,.035,W*.66,0,.94,W*.10,wood);
    mesh(g,L*.76,.025,W*.38,0,.82,W*.29,frame);
    mesh(g,L*.9,.035,W*.58,0,.16,W*.01,wood);
    // All search stations need structural rails between the rear frame,
    // sliding keyboard tray and worktop, including the standard PC version.
    for(const x of [-L*.32,L*.32]){
      mesh(g,.03,.035,W*.72,x,.80,-W*.08,frame).name='키보드 받침 후면 연결 레일';
      mesh(g,.03,.13,.035,x,.875,W*.15,frame).name='키보드 받침 상판 연결대';
    }
    for(const x of [-L*.36,L*.36])
      mesh(g,.035,.05,W*.24,x,.16,-W*.32,frame).name='하단 목판 후면 연결 레일';
    if(!e.hideKioskMonitorAndTower){
      mesh(g,.20,.34,.30,-L*.07,.36,W*.015,new THREE.MeshStandardMaterial({color:0xe7e8e6,roughness:.55}));
      mesh(g,.022,.25,.25,-L*.07,.36,W*.17,frame);
      mesh(g,.11,.02,.02,-L*.07,.42,W*.326,mat.black);
      // Monitor on a short silver stem; its screen faces the user at the front.
      mesh(g,.035,.19,.035,0,1.055,-W*.16,frame);
      mesh(g,.43,.28,.045,0,1.245,-W*.11,frame);
      mesh(g,.397,.235,.01,0,1.247,-W*.11+.028,screen);
      mesh(g,.36,.20,.006,0,1.247,-W*.11+.035,display);
      const homepage=linkedMonitorScreen(.36,.20,e);
      homepage.position.set(0,1.247,-W*.11+.0385);
      homepage.renderOrder=3;g.add(homepage);
      mesh(g,.19,.018,.11,0,1.095,-W*.11,frame);
    }
    const keyMat=new THREE.MeshStandardMaterial({color:0x42494d,roughness:.72});
    mesh(g,.34,.012,.105,0,.847,W*.30,keyMat);
    for(let row=0;row<3;row++)for(let col=0;col<12;col++)mesh(g,.016,.003,.012,-.155+col*.028,.855,W*.27+row*.025,mat.white);
    if(!e.hideKioskMonitorAndTower){
      const mouse=new THREE.Group();mouse.position.set(L*.31,.8325,W*.30);g.add(mouse);
      computerMouse(mouse,{length:.065,width:.085});
    }
    const caster=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,.035,14),wheelMat);
    const wheelX=L*.36,wheelZ=W*.24;
    for(const x of [-wheelX,wheelX])for(const z of [-wheelZ,wheelZ]){
      mesh(g,.035,.11,.035,x,.11,z,frame).name='하단 선반과 바퀴 연결 지지대';
      const wheel=caster.clone();wheel.rotation.z=Math.PI/2;wheel.position.set(x,.035,z);g.add(wheel);
    }
  }
  function canonMfp(g,e){
    // +Z is the front. Keep the placed object's footprint and height; every
    // feature below scales with its existing editor dimensions.
    const L=e.length||.5,W=e.width||.556,H=(e.height||1.3)/1.16;
    const shell=new THREE.MeshStandardMaterial({color:0xf0f1ef,roughness:.68});
    const drawer=new THREE.MeshStandardMaterial({color:0xf8f8f6,roughness:.71});
    const side=new THREE.MeshStandardMaterial({color:0xcfd2d1,roughness:.73});
    const seam=new THREE.MeshStandardMaterial({color:0x949b9a,roughness:.8});
    const handle=new THREE.MeshStandardMaterial({color:0xbec3c2,roughness:.65});
    const black=new THREE.MeshStandardMaterial({color:0x1b1d1e,roughness:.65});
    const tray=new THREE.MeshStandardMaterial({color:0x27292b,roughness:.55});
    const screen=new THREE.MeshStandardMaterial({color:0x171b20,emissive:0x0b1925,emissiveIntensity:.18,roughness:.3});
    const iconColors=[0x59a4e8,0x7abe70,0xe4c55f,0xd9e9ee,0xf0ae66,0x8eb3e4];

    // Main cabinet and four separate paper drawers. Each drawer has a shallow
    // recessed central grip, as seen in the front reference.
    mesh(g,L*.96,H*.81,W*.92,0,H*.415,-W*.02,shell).name='복합기 본체';
    mesh(g,L*.94,H*.018,W*.91,0,H*.025,-W*.02,side);
    const drawerCenters=[.093,.166,.239,.312];
    for(let i=0;i<4;i++){
      const y=H*drawerCenters[i];
      mesh(g,L*.94,H*.068,W*.025,0,y,W*.465,drawer).name=`용지함 ${4-i}`;
      mesh(g,L*.94,H*.004,W*.03,0,y+H*.035,W*.478,seam);
      mesh(g,L*.17,H*.027,W*.006,0,y+H*.016,W*.482,handle).name='용지함 손잡이';
      mesh(g,L*.145,H*.005,W*.008,0,y+H*.03,W*.487,seam);
    }
    // Wide blank front fascia above the drawers and the exposed black output
    // cavity at upper left. The white right column stays in front of it.
    mesh(g,L*.94,H*.255,W*.025,0,H*.472,W*.462,drawer).name='복합기 정면 패널';
    mesh(g,L*.69,H*.22,W*.022,-L*.135,H*.775,W*.465,black).name='열린 출력구';
    mesh(g,L*.66,H*.012,W*.17,-L*.145,H*.689,W*.495,tray).name='검은 출력 받침';
    mesh(g,L*.70,H*.018,W*.086,-L*.135,H*.684,W*.515,black);
    mesh(g,L*.68,H*.024,W*.027,-L*.14,H*.688,W*.535,tray);
    mesh(g,L*.27,H*.235,W*.034,L*.35,H*.772,W*.465,drawer).name='출력구 오른쪽 기둥';
    mesh(g,L*.94,H*.031,W*.025,0,H*.895,W*.46,shell);

    // Side hatches, thin door seams and hinge/handle detail remain readable
    // from the oblique view without increasing the machine's footprint.
    mesh(g,L*.015,H*.83,W*.88,L*.486,H*.425,-W*.012,side);
    mesh(g,L*.017,H*.32,W*.58,L*.496,H*.56,-W*.10,shell).name='측면 점검 도어';
    for(const z of [-W*.39,W*.19])mesh(g,L*.019,H*.32,W*.004,L*.506,H*.56,z,seam);
    for(const y of [H*.40,H*.72])mesh(g,L*.02,H*.004,W*.59,L*.506,y,-W*.10,seam);
    mesh(g,L*.021,H*.042,W*.055,L*.508,H*.595,W*.095,handle);

    // Scanner housing, stepped lid and the raised automatic document feeder.
    mesh(g,L*.99,H*.071,W*.94,0,H*.934,-W*.02,shell).name='스캐너';
    mesh(g,L*.91,H*.016,W*.84,0,H*.979,-W*.035,side);
    mesh(g,L*.95,H*.078,W*.84,-L*.015,H*1.026,-W*.04,drawer).name='스캐너 덮개';
    mesh(g,L*.74,H*.028,W*.62,-L*.085,H*1.076,-W*.13,black);
    mesh(g,L*.47,H*.045,W*.35,-L*.22,H*1.101,-W*.11,tray).name='자동 급지부';
    const feeder=mesh(g,L*.54,H*.018,W*.41,-L*.16,H*1.13,-W*.13,black);
    feeder.rotation.x=-.12;
    const feederLip=mesh(g,L*.47,H*.012,W*.18,-L*.10,H*1.15,W*.065,tray);
    feederLip.rotation.x=-.12;

    // White bezel and slanted color touch display project over the opening.
    const display=mesh(g,L*.42,H*.104,W*.025,-L*.005,H*.927,W*.492,drawer);
    display.rotation.x=-.24;display.name='조작 화면 테두리';
    const glass=mesh(g,L*.385,H*.079,W*.008,-L*.005,H*.931,W*.509,screen);
    glass.rotation.x=-.24;glass.name='조작 화면';
    for(let row=0;row<2;row++)for(let col=0;col<3;col++){
      const color=new THREE.MeshBasicMaterial({color:iconColors[row*3+col]});
      const icon=mesh(g,L*.027,H*.009,W*.002,-L*.115+col*L*.11,H*(.949-row*.027),W*.518,color);
      icon.rotation.x=-.24;
    }
    // Small front branding and four low-profile casters.
    const brandCanvas=document.createElement('canvas');brandCanvas.width=256;brandCanvas.height=64;
    const ctx=brandCanvas.getContext('2d');ctx.clearRect(0,0,256,64);
    ctx.fillStyle='#292b2d';ctx.font='bold 44px Georgia, serif';ctx.textAlign='center';ctx.fillText('Canon',128,47);
    const brandTexture=new THREE.CanvasTexture(brandCanvas);brandTexture.colorSpace=THREE.SRGBColorSpace;
    const brand=new THREE.Mesh(new THREE.PlaneGeometry(L*.26,H*.035),new THREE.MeshBasicMaterial({map:brandTexture,transparent:true,side:THREE.DoubleSide}));
    brand.position.set(0,H*.535,W*.479);brand.name='Canon 로고';g.add(brand);
    for(const x of [-L*.39,L*.39])for(const z of [-W*.35,W*.35]){
      const wheel=cylinder(g,L*.024,L*.024,H*.017,x,H*.012,z,black);
      wheel.rotation.z=Math.PI/2;wheel.name='복합기 바퀴';
    }
  }
  function selfCheck3000(g,e){
    const L=e.length||.62,W=e.width||.56,H=e.height||1.48;
    const shell=new THREE.MeshStandardMaterial({color:0xf0f1ed,roughness:.65});
    const trim=new THREE.MeshStandardMaterial({color:0x737d80,metalness:.42,roughness:.42});
    const dark=new THREE.MeshStandardMaterial({color:0x24292c,roughness:.34});
    const display=new THREE.MeshStandardMaterial({color:0x68aab7,emissive:0x17434d,emissiveIntensity:.48,roughness:.28});
    const scan=new THREE.MeshStandardMaterial({color:0x90ccd1,emissive:0x245960,emissiveIntensity:.28,roughness:.24});
    mesh(g,L*.88,.08,W*.92,0,.045,0,shell);
    // The cabinet reaches into the upper tray so the two halves form one unit.
    mesh(g,L*.76,H*.57,W*.68,0,H*.315,-W*.035,shell);
    mesh(g,L*.84,.035,W*.72,0,H*.59,-W*.035,trim);
    mesh(g,L*.96,.075,W*.72,0,H*.61,W*.105,shell);
    mesh(g,L*.83,.014,W*.56,0,H*.61+.046,W*.105,scan);
    mesh(g,L*.68,.012,.014,0,H*.61+.055,W*.105+W*.25,trim);
    mesh(g,L*.62,H*.30,.06,0,H*.76,-W*.235,shell);
    const screenFrame=mesh(g,L*.69,.43,.065,0,H-.245,-W*.205,dark);screenFrame.rotation.x=-.08;
    const screen=mesh(g,L*.59,.34,.012,0,H-.238,-W*.165,display);screen.rotation.x=-.08;
    mesh(g,.11,.16,.09,L*.405,H-.43,-W*.19,dark);
    mesh(g,.075,.012,.012,L*.405,H-.405,-W*.135,scan);
    mesh(g,L*.20,.025,.012,0,H-.49,-W*.166,trim);
    mesh(g,L*.12,.012,.01,0,H-.49,-W*.157,scan);
    mesh(g,L*.35,.022,.018,0,H*.49,W*.34,trim);
    mesh(g,.055,.055,.012,-L*.34,H*.49,W*.35,scan);
    for(const x of [-L*.33,L*.33])mesh(g,.045,.06,.045,x,.08,W*.25,trim);
  }
  function gmFourSeatSofa(g,e){
    const L=e.length||3.44,W=e.width||.81;
    const upholstery=new THREE.MeshStandardMaterial({color:0x80664f,roughness:.82});
    const cushion=new THREE.MeshStandardMaterial({color:0xa48a6d,roughness:.9});
    const seam=new THREE.MeshStandardMaterial({color:0x6f5944,roughness:.86});
    const steel=new THREE.MeshStandardMaterial({color:0x303436,metalness:.5,roughness:.5});
    const seatW=(L-.5)/4;
    mesh(g,L-.16,.15,W*.66,0,.32,-W*.035,upholstery);
    for(let i=0;i<4;i++){
      const x=-L/2+.25+seatW*(i+.5);
      mesh(g,seatW-.025,.13,W*.57,x,.45,-W*.015,cushion);
      mesh(g,seatW-.03,.29,.13,x,.59,-W*.30,upholstery);
      mesh(g,seatW-.08,.012,.016,x,.63,-W*.215,seam);
    }
    for(const x of [-L/2+.12,L/2-.12]){
      mesh(g,.24,.38,W*.82,x,.43,0,upholstery);
      mesh(g,.19,.035,W*.66,x,.635,0,cushion);
    }
    for(const x of [-L/2+.13,-L/6,L/6,L/2-.13])for(const z of [-W*.34,W*.34])
      mesh(g,.045,.25,.045,x,.13,z,steel);
    mesh(g,L*.76,.035,.025,0,.25,-W*.43,steel);
  }
  function newspaperReadingStand(g,e){
    const L=e.length||.93,W=e.width||1.146,H=e.height||1.12;
    const wood=new THREE.MeshStandardMaterial({color:0xc9965d,roughness:.68});
    const woodEdge=new THREE.MeshStandardMaterial({color:0x98683d,roughness:.7});
    const steel=new THREE.MeshStandardMaterial({color:0xb8bec0,metalness:.72,roughness:.34});
    const darkSteel=new THREE.MeshStandardMaterial({color:0x33383a,metalness:.22,roughness:.55});
    const frontPanel=new THREE.MeshStandardMaterial({color:0xd7d9d8,metalness:.42,roughness:.52});
    // In this placed model +Z faces west; let the roller bed descend toward east.
    const topYAt=z=>H*.87+THREE.MathUtils.clamp(z/(W*.39),-1,1)*H*.05;

    // Four slim round legs support the perforated front and the roller bed.
    for(const x of [-L*.43,L*.43])for(const z of [-W*.43,W*.43]){
      const front=z>0,legTop=topYAt(z)-.04,legHeight=legTop-.035;
      const leg=new THREE.Mesh(new THREE.CylinderGeometry(.018,.024,legHeight,14),steel);
      leg.position.set(x,.035+legHeight/2,z);leg.castShadow=true;leg.receiveShadow=true;g.add(leg);
      const foot=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,.022,16),darkSteel);
      foot.position.set(x,.024,z);g.add(foot);
      if(front){
        const sleeveBottom=H*.38,sleeveTop=topYAt(z),sleeveHeight=sleeveTop-sleeveBottom;
        const sleeve=new THREE.Mesh(new THREE.CylinderGeometry(.038,.038,sleeveHeight,16),steel);
        sleeve.position.set(x,(sleeveTop+sleeveBottom)/2,z);sleeve.castShadow=true;g.add(sleeve);
      }
    }

    // Keep both wooden side boards at their original full span.
    const westZ=W/2;
    for(const side of [-1,1]){
      const sideSpan=W*.94;
      const eastZ=westZ-sideSpan,westTop=topYAt(westZ),eastTop=topYAt(eastZ);
      const sideShape=new THREE.Shape();
      sideShape.moveTo(0,H*.34);sideShape.lineTo(sideSpan,H*.52);sideShape.lineTo(sideSpan,eastTop);sideShape.lineTo(0,westTop);sideShape.closePath();
      const sideGeometry=new THREE.ExtrudeGeometry(sideShape,{depth:.028,bevelEnabled:false});
      sideGeometry.rotateY(Math.PI/2);sideGeometry.computeVertexNormals();
      const panel=new THREE.Mesh(sideGeometry,wood);
      panel.position.set(side<0?-L*.46:L*.46-.028,0,W/2);
      panel.castShadow=true;panel.receiveShadow=true;g.add(panel);
      const trimLength=Math.hypot(sideSpan,westTop-eastTop);
      const trim=mesh(g,.045,.032,trimLength,side*(L*.455),(westTop+eastTop)/2,0,woodEdge);
      trim.position.z=westZ-sideSpan/2;
      trim.rotation.x=-Math.atan2(westTop-eastTop,sideSpan);
    }

    // Matching white perforated plastic panels close the front and rear faces.
    const frontZ=W*.43,panelW=L*.84,panelH=H*.42,panelBottom=H*.34;
    for(const face of [-1,1]){
      const faceZ=face*frontZ;
      mesh(g,panelW,panelH,.032,0,panelBottom+panelH/2,faceZ,frontPanel);
    }
    const holeMaterial=new THREE.MeshBasicMaterial({color:0x34393a});
    const holeGeometry=new THREE.CircleGeometry(.0065,10);
    for(const face of [-1,1])for(let row=0;row<4;row++)for(let col=0;col<9;col++){
      const hole=new THREE.Mesh(holeGeometry,holeMaterial);
      hole.position.set(-panelW*.42+col*(panelW*.105),panelBottom+panelH*.22+row*(panelH*.19),face*(frontZ+.017));
      if(face<0)hole.rotation.y=Math.PI;
      g.add(hole);
    }

    // Ten freely turning aluminum rollers run across the stand, with dark end caps.
    const rollerCount=10,rollerLength=L*.78,rollerRadius=.014;
    for(let i=0;i<rollerCount;i++){
      const z=-W*.39+i*(W*.78/(rollerCount-1));
      const rollerY=topYAt(z);
      const roller=new THREE.Mesh(new THREE.CylinderGeometry(rollerRadius,rollerRadius,rollerLength,12),steel);
      roller.rotation.z=Math.PI/2;roller.position.set(0,rollerY,z);roller.castShadow=true;g.add(roller);
      for(const side of [-1,1]){
        const cap=new THREE.Mesh(new THREE.CylinderGeometry(.026,.026,.026,14),darkSteel);
        cap.rotation.z=Math.PI/2;cap.position.set(side*(rollerLength/2+.008),rollerY,z);g.add(cap);
      }
    }

    // Newspapers rest across the rollers and dip gently between them.
    const newspaperIssues=[
      ['조선일보','오늘의 주요 뉴스','https://www.chosun.com/'],
      ['매일경제','오늘의 경제 소식','https://www.mk.co.kr/'],
      ['법률신문','오늘의 주요 법률 소식','https://www.lawtimes.co.kr/'],
    ];
    const paperMaterialFor=(title,headline)=>{
      const printCanvas=document.createElement('canvas');
      printCanvas.width=512;printCanvas.height=512;
      const print=printCanvas.getContext('2d');
      print.fillStyle='#f4f1e8';print.fillRect(0,0,512,512);
      print.fillStyle='#262626';print.font='bold 54px serif';print.fillText(title,28,67);
      print.fillStyle='#777';print.font='16px sans-serif';print.fillText('YEUNGNAM UNIVERSITY  ·  TODAY',30,96);
      print.strokeStyle='#333';print.lineWidth=3;print.beginPath();print.moveTo(28,110);print.lineTo(484,110);print.stroke();
      print.fillStyle='#353535';print.font='bold 22px serif';print.fillText(headline,30,145);
      for(let col=0;col<4;col++){
        const x=30+col*116;
        print.fillStyle=col===0?'#444':'#555';
        for(let row=0;row<14;row++){
          const y=174+row*21;
          const w=col===0&&row<3?96:70+((row*17+col*11)%34);
          print.fillRect(x,y,w,3);
        }
      }
      const texture=new THREE.CanvasTexture(printCanvas);
      texture.colorSpace=THREE.SRGBColorSpace;
      texture.anisotropy=4;
      return new THREE.MeshStandardMaterial({color:0xffffff,map:texture,roughness:.98,side:THREE.DoubleSide});
    };
    const sheetWidth=L*.76,rollerGap=W*.78/(rollerCount-1),sheetLength=rollerGap*1.92;
    const sheetCenters=[1,4,7].map(index=>-.39*W+index*rollerGap);
    for(const [sheetIndex,centerZ] of sheetCenters.entries()){
      const startZ=centerZ-sheetLength/2,segmentsZ=24,segmentsX=8;
      const positions=[],uvs=[],indices=[];
      for(let iz=0;iz<=segmentsZ;iz++){
        const v=iz/segmentsZ,z=startZ+v*sheetLength;
        const between=(z-(-W*.39))/rollerGap;
        const dip=.012*Math.sin(Math.PI*between)**2;
        for(let ix=0;ix<=segmentsX;ix++){
          const u=ix/segmentsX,x=(u-.5)*sheetWidth;
          const fold=.006*(1-Math.abs(u-.5)*2);
          positions.push(x,topYAt(z)+rollerRadius+.003-dip+fold,z);
          // Turn the complete print 180 degrees from the east-facing reading
          // orientation so all three titles read from west toward east.
          uvs.push(1-u,v);
        }
      }
      for(let iz=0;iz<segmentsZ;iz++)for(let ix=0;ix<segmentsX;ix++){
        const a=iz*(segmentsX+1)+ix,b=a+segmentsX+1;
        indices.push(a,b,a+1,b,b+1,a+1);
      }
      const sheetGeometry=new THREE.BufferGeometry();
      sheetGeometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
      sheetGeometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
      sheetGeometry.setIndex(indices);sheetGeometry.computeVertexNormals();
      const [title,headline,url]=newspaperIssues[sheetIndex];
      const sheet=new THREE.Mesh(sheetGeometry,paperMaterialFor(title,headline));
      sheet.name=`${title} 신문 지면`;
      sheet.userData.interactiveDestination={url,title:`${title} 사이트 열기 (새 탭)`};
      sheet.userData.setPhotoHover=(active,strong=false)=>sheet.material.color.setHex(active?(strong?0xffa33f:0xffd18f):0xffffff);
      sheet.castShadow=true;sheet.receiveShadow=true;g.add(sheet);
    }
  }
  function cabinet(g,e){
    const L=e.length,W=e.width,H=e.height||1.7;
    mesh(g,L,H,W,0,H/2,0,mat.white);mesh(g,.012,H*.8,.012,0,H*.55,W/2+.008,mat.metal);
    mesh(g,.045,.13,.04,-L*.12,H*.55,W/2+.05,mat.metal);mesh(g,.045,.13,.04,L*.12,H*.55,W/2+.05,mat.metal);
  }
  function pantryLouverWardrobe(g,e){
    const L=e.length,W=e.width,H=e.height||1.7;
    const body=mat.wardrobeBody,frame=mat.wardrobeFrame,slatWood=mat.wardrobeSlat;
    const recess=mat.wardrobeRecess,handleWood=mat.wardrobeHandle;
    // The three louvered doors face local -Z.
    mesh(g,L-.02,H-.105,W-.065,0,(H-.105)/2+.08,.0325,body);
    mesh(g,L,.035,W,0,H-.025,0,frame);
    mesh(g,L-.06,.055,W-.04,0,.105,.02,frame);
    for(const x of [-L*.43,L*.43])for(const z of [-W*.39,W*.39])mesh(g,.045,.08,.045,x,.04,z,handleWood);
    const doors=4,faceZ=-W/2+.038,edge=.038,gap=.012;
    const doorW=(L-2*edge-(doors-1)*gap)/doors;
    const slats=[];
    for(let door=0;door<doors;door++){
      const centerX=-L/2+edge+doorW/2+door*(doorW+gap);
      mesh(g,doorW,H-.18,.012,centerX,H/2+.015,faceZ+.014,recess);
      const railZ=faceZ-.008;
      for(const x of [centerX-doorW/2+.016,centerX+doorW/2-.016])mesh(g,.028,H-.16,.028,x,H/2+.01,railZ,frame);
      for(const y of [.13,H*.45,H-.065])mesh(g,doorW,.038,.03,centerX,y,railZ,frame);
      for(const [bottom,top,count] of [[.16,H*.43,10],[H*.48,H-.095,18]]){
        for(let row=0;row<count;row++)slats.push([centerX,bottom+(row+.5)*(top-bottom)/count,faceZ-.014,doorW-.055]);
      }
      mesh(g,.012,.13,.015,centerX+doorW*.36,H*.49,faceZ-.033,handleWood);
    }
    const louver=new THREE.InstancedMesh(boxGeometry,slatWood,slats.length);
    const instance=new THREE.Object3D();
    slats.forEach(([x,y,z,width],index)=>{
      instance.position.set(x,y,z);instance.rotation.set(-.22,0,0);instance.scale.set(width,.012,.023);
      instance.updateMatrix();louver.setMatrixAt(index,instance.matrix);
    });
    louver.instanceMatrix.needsUpdate=true;louver.castShadow=true;louver.receiveShadow=true;g.add(louver);
  }
  function bookCart(g,e){
    const L=e.length,W=e.width,H=e.height||.94;
    if(e.productModel==='ML000002'){
      // Deep navy blue plywood with darker edges and matching shelf surfaces.
      const plywood=new THREE.MeshStandardMaterial({color:0x3b5368,roughness:.7});
      const shelfWood=new THREE.MeshStandardMaterial({color:0x4a6175,roughness:.7});
      const edge=new THREE.MeshStandardMaterial({color:0x2d4052,roughness:.74});
      const fastener=new THREE.MeshStandardMaterial({color:0x777b79,metalness:.52,roughness:.48});
      const wheelMat=new THREE.MeshStandardMaterial({color:0x303536,roughness:.82});
      const sideT=.022;
      const roundedSlot=(cx,cy,w,h)=>{
        const r=Math.min(h/2,w/2),p=new THREE.Path();
        p.moveTo(cx-w/2+r,cy-h/2);p.lineTo(cx+w/2-r,cy-h/2);p.quadraticCurveTo(cx+w/2,cy-h/2,cx+w/2,cy-h/2+r);
        p.lineTo(cx+w/2,cy+h/2-r);p.quadraticCurveTo(cx+w/2,cy+h/2,cx+w/2-r,cy+h/2);
        p.lineTo(cx-w/2+r,cy+h/2);p.quadraticCurveTo(cx-w/2,cy+h/2,cx-w/2,cy+h/2-r);
        p.lineTo(cx-w/2,cy-h/2+r);p.quadraticCurveTo(cx-w/2,cy-h/2,cx-w/2+r,cy-h/2);return p;
      };
      const makeSide=()=>{
        const s=new THREE.Shape();
        s.moveTo(-L*.48,.11);s.lineTo(L*.28,.11);s.quadraticCurveTo(L*.49,.11,L*.49,.27);
        s.lineTo(L*.49,.57);s.quadraticCurveTo(L*.49,.63,L*.42,.65);s.lineTo(L*.25,.67);
        s.lineTo(L*.43,.99);s.quadraticCurveTo(L*.48,1.08,L*.40,1.15);
        s.quadraticCurveTo(L*.28,1.20,L*.08,1.20);s.lineTo(-L*.07,1.17);
        s.quadraticCurveTo(-L*.20,1.15,-L*.25,1.03);s.lineTo(-L*.49,.29);
        s.quadraticCurveTo(-L*.53,.16,-L*.48,.11);
        s.holes.push(roundedSlot(L*.33,1.035,.052,.19));
        s.holes.push(roundedSlot(L*.03,.73,.20,.085));
        s.holes.push(roundedSlot(-L*.13,.34,.16,.075));
        return s;
      };
      // Full-height curved plywood cheeks with the distinctive hand slots cut through.
      for(const z of [-W/2,W/2-sideT]){
        const board=new THREE.Mesh(new THREE.ExtrudeGeometry(makeSide(),{depth:sideT,bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:.003,bevelThickness:.003}),plywood);
        board.position.z=z;board.castShadow=true;board.receiveShadow=true;g.add(board);
      }
      // Three open plywood book trays span between the two side panels.
      const shelfYs=[.20,.55,.90],shelfT=.035;
      for(const y of shelfYs){
        mesh(g,L*.77,shelfT,W-sideT*2-.012,0,y,0,shelfWood);
        for(const x of [-L*.385,L*.385])mesh(g,.018,.065,W-sideT*2-.012,x,y+.043,0,edge);
        mesh(g,L*.77,.012,.012,0,y+shelfT/2+.004,W/2-sideT-.009,edge);
        mesh(g,L*.77,.012,.012,0,y+shelfT/2+.004,-W/2+sideT+.009,edge);
      }
      // Small exposed fasteners echo the metal brackets visible on the product.
      for(const z of [-W/2-.003,W/2+.003])for(const [x,y] of [[-L*.14,.17],[-L*.2,.58],[L*.12,.59],[L*.2,1.0],[-L*.32,.26]]){
        mesh(g,.028,.009,.004,x,y,z,fastener);
      }
      // Four swivel casters sit below the plywood cheeks.
      for(const x of [-L*.39,L*.39])for(const z of [-W*.34,W*.34]){
        // The upright intersects the lowest tray above and the swivel fork
        // below, so each wheel is carried by the cart rather than floating.
        mesh(g,.045,.11,.05,x,.145,z,fastener).name='북트럭 하단 선반과 바퀴 연결대';
        mesh(g,.055,.035,.055,x,.095,z,fastener);
        const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.047,.047,.034,16),wheelMat);
        wheel.rotation.z=Math.PI/2;wheel.position.set(x,.052,z);wheel.castShadow=true;g.add(wheel);
      }
      return;
    }
    const yellow=new THREE.MeshStandardMaterial({color:0xf2cf26,roughness:.66});
    const wheelMat=new THREE.MeshStandardMaterial({color:0x303536,roughness:.82});
    for(const y of [.19,.42,.65]){
      mesh(g,L-.09,.035,W-.14,0,y,0,yellow);
      for(const z of [-W/2+.055,W/2-.055])mesh(g,L-.08,.055,.025,0,y+.036,z,yellow);
    }
    for(const x of [-L/2+.055,L/2-.055])for(const z of [-W/2+.065,W/2-.065]){
      mesh(g,.035,.69,.035,x,.39,z,mat.metal);
      const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,.035,16),wheelMat);
      wheel.rotation.z=Math.PI/2;wheel.position.set(x,.075,z);wheel.castShadow=true;g.add(wheel);
    }
    for(const x of [-L/2-.045,L/2+.045]){
      for(const z of [-W/2+.065,W/2-.065])mesh(g,.035,H-.68,.035,x,.68+(H-.68)/2,z,mat.metal);
      mesh(g,.04,.04,W-.12,x,H-.04,0,mat.metal);
    }
    // Join each raised handle post to the lower cart frame at the same corner.
    for(const side of [-1,1])for(const z of [-W/2+.065,W/2-.065])
      mesh(g,.14,.04,.04,side*(L/2-.005),.71,z,mat.metal);
  }
  function bookSterilizer(g,e){
    const L=e.length,W=e.width,H=e.height||1.55;
    const shell=new THREE.MeshStandardMaterial({color:0xe7e8e6,metalness:.28,roughness:.43});
    const chamber=new THREE.MeshStandardMaterial({color:0x31434b,metalness:.2,roughness:.5});
    const blueGlass=new THREE.MeshStandardMaterial({color:0x82d7f2,transparent:true,opacity:.34,metalness:.08,roughness:.18,depthWrite:false,side:THREE.DoubleSide});
    const uv=new THREE.MeshStandardMaterial({color:0x75cfff,emissive:0x237caf,emissiveIntensity:.85,roughness:.3});
    const frame=.055,doorBottom=.2,doorTop=H-.31,doorHeight=doorTop-doorBottom;
    mesh(g,L,H*.14,W,0,H*.93,0,shell);
    mesh(g,L,H*.10,W,0,H*.05,0,shell);
    for(const x of [-L/2+frame/2,L/2-frame/2])mesh(g,frame,H*.8,W, x,H*.51,0,shell);
    mesh(g,L-.08,doorHeight,.035,0,doorBottom+doorHeight/2,-W/2+.045,chamber);
    mesh(g,L-.13,doorHeight-.04,.018,0,doorBottom+doorHeight/2,W/2-.01,blueGlass);
    for(const x of [-L*.34,-L*.12,L*.12,L*.34])mesh(g,.022,doorHeight*.82,.024,x,doorBottom+doorHeight/2,-W/2+.07,uv);
    const bookMaterials=[0x9d4b37,0x4b7083,0x6f8050,0xc39756,0x745e8f,0xddd2b5].map(color=>new THREE.MeshStandardMaterial({color,roughness:.82}));
    for(let i=0;i<6;i++){
      const x=(i-2.5)*.086;
      mesh(g,.065,.37,.19,x,doorBottom+.21,0,bookMaterials[i]);
      mesh(g,.05,.007,.195,x,doorBottom+.21+.19,0,mat.paper);
    }
    mesh(g,L*.72,.025,.02,0,doorBottom+.05,W/2+.012,shell);
    mesh(g,.23,.13,.035,0,H-.12,W/2+.022,mat.black);
    mesh(g,.18,.085,.008,0,H-.115,W/2+.044,new THREE.MeshStandardMaterial({color:0x91d4dc,emissive:0x245d70,emissiveIntensity:.35,roughness:.28}));
    mesh(g,.035,.14,.035,L*.36,H*.58,W/2+.025,mat.metal);
    for(const x of [-L/2+.12,L/2-.12])for(const z of [-W/2+.12,W/2-.12]){
      mesh(g,.06,.08,.06,x,.04,z,mat.metal);
      const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,.035,14),mat.black);wheel.rotation.z=Math.PI/2;wheel.position.set(x,.035,z);g.add(wheel);
    }
  }
  function floor(g,e){
    const cellX=e.length/69,cellZ=e.width/52,tiles=[];
    for(let row=0;row<52;row++)for(let col=0;col<69;col++)if(!(row<4&&col<24))tiles.push({col,row});
    const geometry=new THREE.BoxGeometry(cellX-.012,.08,cellZ-.012);
    const m=new THREE.InstancedMesh(geometry,new THREE.MeshStandardMaterial({color:0xffffff,roughness:.88}),tiles.length);
    const temp=new THREE.Object3D(),palette=[0xded6c3,0xe6dfcf,0xdad3c1,0xe2dbc9].map(v=>new THREE.Color(v));
    // Bring the tile surface to y=0 so the library's wall and fixture bases meet it.
    tiles.forEach(({col,row},i)=>{temp.position.set((col+.5-34.5)*cellX,-.04,(row+.5-26)*cellZ);temp.scale.set(1,1,1);temp.updateMatrix();m.setMatrixAt(i,temp.matrix);m.setColorAt(i,palette[(row+col*3)%4]);});
    m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;m.receiveShadow=true;g.add(m);
  }
  function annexOutline(L,W,shiftX=0){
    const shape=new THREE.Shape();
    shape.moveTo(-L/2+shiftX,-W/2);shape.lineTo(-L/2+shiftX,W/2);shape.lineTo(L*.22+shiftX,W/2);
    shape.quadraticCurveTo(L*.51+shiftX,W*.48,L/2+shiftX,W*.36);shape.lineTo(L/2+shiftX,W*.03);
    shape.quadraticCurveTo(L*.42+shiftX,-W*.39,-L/2+shiftX,-W/2);
    return shape;
  }
  function annexFloor(g,e){
    const L=e.length,W=e.width,shape=annexOutline(L,W);
    const geo=new THREE.ShapeGeometry(shape,20);geo.rotateX(-Math.PI/2);
    const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:0xdfd8c8,roughness:.88,side:THREE.DoubleSide}));
    m.position.y=-.025;m.receiveShadow=true;g.add(m);
    // The walking surface and its support are separate editable entities.
    // Keep only the floor finish and clipped continuation tiles here.
    // Clip each continuation tile to the curved outer edge instead of leaving
    // a rectangular grid overhanging the passage.
    const polygon=shape.getPoints(24).map(p=>({x:p.x,z:-p.y}));
    const cellX=31.2/69,cellZ=25.5/52;
    const eastEdge=(69-e.cx)*cellX;
    const clip=(points,axis,limit,keepGreater)=>{
      const result=[];
      for(let i=0;i<points.length;i++){
        const a=points[i],b=points[(i+1)%points.length],insideA=keepGreater?a[axis]>=limit:a[axis]<=limit,insideB=keepGreater?b[axis]>=limit:b[axis]<=limit;
        if(insideA)result.push(a);
        if(insideA!==insideB){const t=(limit-a[axis])/(b[axis]-a[axis]);result.push({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t});}
      }
      return result;
    };
    const tileColors=[0xded6c3,0xe6dfcf,0xdad3c1,0xe2dbc9].map(color=>new THREE.MeshStandardMaterial({color,roughness:.88,side:THREE.DoubleSide}));
    for(let col=69;col<=Math.ceil(e.cx+L/(2*cellX));col++)for(let row=Math.floor(e.cy-W/(2*cellZ));row<=Math.ceil(e.cy+W/(2*cellZ));row++){
      const left=(col-e.cx)*cellX+.006,right=left+cellX-.012,near=(row-e.cy)*cellZ+.006,far=near+cellZ-.012;
      let points=polygon;
      for(const [axis,bound,greater] of [['x',Math.max(left,eastEdge+.001),true],['x',right,false],['z',near,true],['z',far,false]])points=clip(points,axis,bound,greater);
      if(points.length<3)continue;
      const tileShape=new THREE.Shape();tileShape.moveTo(points[0].x,-points[0].z);for(const p of points.slice(1))tileShape.lineTo(p.x,-p.z);tileShape.closePath();
      const tile=new THREE.Mesh(new THREE.ShapeGeometry(tileShape),tileColors[(row+col*3+400)%tileColors.length]);tile.geometry.rotateX(-Math.PI/2);tile.position.y=.002;tile.receiveShadow=true;g.add(tile);
    }
  }
  function annexBasePlate(g,e){
    const L=e.length,W=e.width,shape=annexOutline(L,W);
    // The upper support is independently selectable from the projecting foot.
    const supportMaterial=new THREE.MeshStandardMaterial({color:0xe4d8c9,roughness:.96});
    const thickness=e.height??.775;
    const support=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:thickness,bevelEnabled:false,curveSegments:24}),supportMaterial);
    // Leave a tiny reveal below the passage finish to prevent coplanar z-fighting.
    support.geometry.rotateX(-Math.PI/2);support.position.y=-.027-thickness;
    support.castShadow=true;support.receiveShadow=true;g.add(support);
  }
  function annexBottomPlate(g,e){
    const L=e.length,W=e.width;
    // Its own curved footprint extends beyond the passage on every exposed edge.
    const bottomShape=annexOutline(L+.28,W+.56,.14);
    const bottomMaterial=new THREE.MeshStandardMaterial({color:0xcdbfae,roughness:1});
    const thickness=e.height??.20;
    const bottomPlate=new THREE.Mesh(new THREE.ExtrudeGeometry(bottomShape,{depth:thickness,bevelEnabled:false,curveSegments:24}),bottomMaterial);
    bottomPlate.geometry.rotateX(-Math.PI/2);bottomPlate.position.y=-.78-thickness;
    bottomPlate.castShadow=true;bottomPlate.receiveShadow=true;g.add(bottomPlate);
  }
  function acrylicBarrier(g,e){
    const L=e.length||3,H=e.height||1.5,D=e.width||.03,base=e.mountY??1.05;
    const openingW=Math.min(e.openingWidth||.56,L/2-.08),openingH=Math.min(e.openingHeight??.3,H-.15);
    const acrylic=new THREE.MeshPhysicalMaterial({color:0xf2f7f7,transparent:true,opacity:e.opacity??.36,roughness:.14,metalness:0,clearcoat:.62,clearcoatRoughness:.16,side:THREE.DoubleSide,depthWrite:false});
    const edge=new THREE.MeshStandardMaterial({color:0xf5f6f6,metalness:.08,roughness:.42});
    const stand=new THREE.MeshStandardMaterial({color:0xf5f6f6,metalness:.08,roughness:.42});
    // Full clear panel above the service openings.
    mesh(g,L,H-openingH,D,0,base+(H+openingH)/2,0,acrylic);
    // Two lower panel halves with a centered rectangular book-transfer opening
    // shifted 15 cm toward their shared divider; each opening reaches the desk surface.
    const slots=[];
    for(const [halfStart,halfEnd] of [[-L/2,0],[0,L/2]]){
      const center=(halfStart+halfEnd)/2+ (halfStart<0?1:-1)*Math.min(.15,Math.max(0,(L/2-openingW)/2)),left=center-openingW/2,right=center+openingW/2;
      slots.push({left,right});
      for(const [start,end] of [[halfStart,left],[right,halfEnd]])if(end-start>.01)
        mesh(g,end-start,openingH,D,(start+end)/2,base+openingH/2,0,acrylic);
      // Fine exposed-edge trim outlines the top and sides without closing it.
      for(const x of [left,right])mesh(g,.012,openingH,.04,x,base+openingH/2,0,edge);
      mesh(g,openingW,.012,.04,center,base+openingH,0,edge);
    }
    // A visible center divider marks the boundary between the two service bays.
    mesh(g,.016,H,D+.008,0,base+H/2,0,edge);
    for(const x of [-L/2,L/2])mesh(g,.012,H,D+.004,x,base+H/2,0,edge);
    mesh(g,L,.012,D+.004,0,base+H,0,edge);
    // Small desk-mounted feet support both lower ends without covering either opening.
    for(const x of [-L/2+.08,L/2-.08]){
      mesh(g,.16,.06,.16,x,base+.03,0,stand);
      mesh(g,.07,.11,D+.025,x,base+.055,0,stand);
    }
  }
  function curvedWall(g,e,glass=false){
    const L=e.length,W=e.width,height=e.height||2.6;
    const curve=new THREE.CubicBezierCurve3(
      new THREE.Vector3(-L/2,0,-W/2),new THREE.Vector3(L*.22,0,-W/2),
      new THREE.Vector3(L/2,0,-W*.20),new THREE.Vector3(L/2,0,W/2));
    const pts=curve.getPoints(24);
    const material=new THREE.MeshStandardMaterial({color:glass?0xa5c7cf:0xf1eee5,transparent:true,opacity:e.opacity??(glass?.2:.43),roughness:glass?.15:.8,depthWrite:false,side:THREE.DoubleSide});
    for(let i=0;i<pts.length-1;i++){
      const a=pts[i],b=pts[i+1],dx=b.x-a.x,dz=b.z-a.z;
      const part=mesh(g,Math.hypot(dx,dz)+.015,height,glass?.045:.13,(a.x+b.x)/2,height/2,(a.z+b.z)/2,material);
      part.rotation.y=-Math.atan2(dz,dx);
    }
    for(let i=0;i<pts.length-1;i++){
      const a=pts[i],b=pts[i+1],dx=b.x-a.x,dz=b.z-a.z;
      const rail=mesh(g,Math.hypot(dx,dz)+.02,.035,glass?.05:.15,(a.x+b.x)/2,height+.018,(a.z+b.z)/2,glass?mat.metal:mat.black);
      rail.rotation.y=-Math.atan2(dz,dx);
    }
  }
  function curvedSteps(g,e){
    const L=e.length,W=e.width,H=e.height||.3,tread=Math.min(.3,L/4,W/4);
    const endX=Number.isFinite(e.endX)?e.endX:L/2,extension=e.southExtension||0;
    const curve=new THREE.CubicBezierCurve3(new THREE.Vector3(-L/2,0,-W/2),new THREE.Vector3(L*.22,0,-W/2),new THREE.Vector3(endX,0,-W*.20+extension*.68),new THREE.Vector3(endX,0,W/2));
    const stone=new THREE.MeshStandardMaterial({color:0xe6e5dd,roughness:.9});
    const edge=new THREE.LineBasicMaterial({color:0x90998e});
    const offset=(t,inset)=>{const p=curve.getPoint(t),v=curve.getTangent(t);return new THREE.Vector3(p.x-v.z*inset,0,p.z+v.x*inset);};
    // Fill the curved stair's inside pocket with a level upper landing.
    const inner=curve.getPoints(40).map((point,index)=>offset(index/40,2*tread));
    const fillShape=new THREE.Shape();
    fillShape.moveTo(inner[0].x,-inner[0].z);
    inner.slice(1).forEach(point=>fillShape.lineTo(point.x,-point.z));
    fillShape.lineTo(endX,-W/2);fillShape.lineTo(-L/2,-W/2);fillShape.closePath();
    const fillGeometry=new THREE.ExtrudeGeometry(fillShape,{depth:H,bevelEnabled:false});
    fillGeometry.rotateX(-Math.PI/2);
    const fill=new THREE.Mesh(fillGeometry,stone);fill.name='곡면 계단 안쪽 상층 평지';fill.castShadow=true;fill.receiveShadow=true;g.add(fill);
    for(let step=0;step<2;step++){
      const outside=[],inside=[],height=H*(step+1)/2;
      for(let i=0;i<=40;i++){outside.push(offset(i/40,step*tread));inside.push(offset(i/40,(step+1)*tread));}
      const shape=new THREE.Shape();shape.moveTo(outside[0].x,-outside[0].z);
      outside.slice(1).forEach(p=>shape.lineTo(p.x,-p.z));inside.reverse().forEach(p=>shape.lineTo(p.x,-p.z));shape.closePath();
      const geometry=new THREE.ExtrudeGeometry(shape,{depth:height,bevelEnabled:false,curveSegments:24});geometry.rotateX(-Math.PI/2);
      const surface=new THREE.Mesh(geometry,stone);surface.name=`곡면 계단 ${step+1}단`;surface.castShadow=true;surface.receiveShadow=true;g.add(surface);
      const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(outside.map(p=>new THREE.Vector3(p.x,height+.003,p.z))),edge);g.add(line);
    }
  }
  function curvedStepBand(g,e){
    const L=e.length,W=e.width,H=e.height||.3,tread=Math.min(.3,L/4,W/4),index=e.stepIndex||0;
    const endX=Number.isFinite(e.endX)?e.endX:L/2,extension=e.southExtension||0;
    const curve=new THREE.CubicBezierCurve3(new THREE.Vector3(-L/2,0,-W/2),new THREE.Vector3(L*.22,0,-W/2),new THREE.Vector3(endX,0,-W*.20+extension*.68),new THREE.Vector3(endX,0,W/2));
    const stone=new THREE.MeshStandardMaterial({color:0xe6e5dd,roughness:.9});
    const offset=(t,inset)=>{const p=curve.getPoint(t),v=curve.getTangent(t);return new THREE.Vector3(p.x-v.z*inset,0,p.z+v.x*inset);};
    const outside=[],inside=[],height=H*(index+1)/2;
    for(let i=0;i<=40;i++){outside.push(offset(i/40,index*tread));inside.push(offset(i/40,(index+1)*tread));}
    const shape=new THREE.Shape();shape.moveTo(outside[0].x,-outside[0].z);
    outside.slice(1).forEach(p=>shape.lineTo(p.x,-p.z));inside.reverse().forEach(p=>shape.lineTo(p.x,-p.z));shape.closePath();
    const geometry=new THREE.ExtrudeGeometry(shape,{depth:height,bevelEnabled:false,curveSegments:24});geometry.rotateX(-Math.PI/2);
    const step=new THREE.Mesh(geometry,stone);step.name=`곡면 계단 ${index+1}단`;step.castShadow=true;step.receiveShadow=true;g.add(step);

  }
  function curvedLanding(g,e){
    const L=e.length,W=e.width,H=e.height||.3,tread=Math.min(.3,L/4,W/4),endX=Number.isFinite(e.endX)?e.endX:L/2,extension=e.southExtension||0;
    const curve=new THREE.CubicBezierCurve3(new THREE.Vector3(-L/2,0,-W/2),new THREE.Vector3(L*.22,0,-W/2),new THREE.Vector3(endX,0,-W*.20+extension*.68),new THREE.Vector3(endX,0,W/2));
    const stone=new THREE.MeshStandardMaterial({color:0xe6e5dd,roughness:.9});
    const offset=(t,inset)=>{const p=curve.getPoint(t),v=curve.getTangent(t);return new THREE.Vector3(p.x-v.z*inset,0,p.z+v.x*inset);};
    const inner=curve.getPoints(40).map((point,index)=>offset(index/40,2*tread));
    const shape=new THREE.Shape();shape.moveTo(inner[0].x,-inner[0].z);inner.slice(1).forEach(p=>shape.lineTo(p.x,-p.z));shape.lineTo(endX,-W/2);shape.lineTo(-L/2,-W/2);shape.closePath();
    const geometry=new THREE.ExtrudeGeometry(shape,{depth:H,bevelEnabled:false});geometry.rotateX(-Math.PI/2);
    const landing=new THREE.Mesh(geometry,stone);landing.name='곡면 계단 안쪽 상층 평지';landing.castShadow=true;landing.receiveShadow=true;g.add(landing);
    if(e.annexFootprint){
      // A level apron runs from the outside of the curved treads to the
      // passage's exact curved boundary, without covering either tread.
      const annex=e.annexFootprint,outline=annexOutline(annex.length,annex.width).getPoints(24).map(p=>({x:p.x+annex.dx,z:-p.y+annex.dz}));
      const apron=new THREE.Shape(),outer=curve.getPoints(40);
      apron.moveTo(outer[0].x,-outer[0].z);
      for(const p of outer.slice(1))apron.lineTo(p.x,-p.z);
      apron.lineTo(outline[0].x,-outline[0].z);
      for(const p of outline.slice(1,-1).reverse())apron.lineTo(p.x,-p.z);
      apron.closePath();
      const fill=new THREE.Mesh(new THREE.ShapeGeometry(apron),stone);
      fill.geometry.rotateX(-Math.PI/2);fill.position.y=.008;fill.name='곡면 계단 안쪽 평지 확장';fill.receiveShadow=true;g.add(fill);
    }
  }
  function stairFlight(g,e){
    const L=e.length,W=e.width,count=e.stepCount||12,down=e.flightDirection==='down',base=e.baseLevel||0,top=e.height||1.3,stepLength=L/count;
    if(e.topViewOnly){
      const pad=new THREE.MeshStandardMaterial({color:0xd2d3ce,roughness:.9});
      const tread=new THREE.MeshStandardMaterial({color:0x8b918d,roughness:.84});
      const edge=new THREE.MeshStandardMaterial({color:0x555f5b,metalness:.35,roughness:.58});
      mesh(g,L,.012,W,0,.006,0,pad);
      for(let i=0;i<=count;i++)mesh(g,.018,.014,W-.05,-L/2+i*stepLength,.013,0,tread);
      for(const z of [-W/2+.018,W/2-.018])mesh(g,L,.022,.035,0,.017,z,edge);
      mesh(g,.035,.018,W, -L/2,.012,0,edge);mesh(g,.035,.018,W,L/2,.012,0,edge);
    }else{
    const arrowMat=new THREE.MeshBasicMaterial({color:0x628978,side:THREE.DoubleSide});
    for(let i=0;i<count;i++){
      const x=down?L/2-(i+.5)*stepLength:-L/2+(i+.5)*stepLength;
      const height=down?base+(top-base)*(i+1)/count:top*(i+1)/count;
      const stepHeight=Math.max(.01,height-base);
      mesh(g,stepLength+.015,stepHeight,W,x,base+stepHeight/2,0,mat.white);
    }
    }
    // Guardrails follow each stair run on both sides. Plan-only basement
    // stairs keep the same rails; they are visible solely from overhead.
    const railMat=new THREE.MeshStandardMaterial({color:0x68736f,metalness:.55,roughness:.42});
    const treadLevel=t=>base+(top-base)*(down?1-t:t);
    const railBase=-L/2,railEnd=L/2,railY0=treadLevel(0)+.82,railY1=treadLevel(1)+.82;
    // Keep the up-flight rail on its outside edge. The down flight has
    // a rail on its north edge and a matching handrail on its south edge.
    const railZs=e.id==='F-STAIRS-UP'?[W/2-.035]
      :e.id==='F-STAIRS-DOWN'?[-W/2+.035,W/2-.035]
      :[-W/2+.035,W/2-.035];
    for(const z of railZs){
      const length=Math.hypot(L,railY1-railY0),angle=Math.atan2(railY1-railY0,L);
      const beam=mesh(g,length,.045,.045,(railBase+railEnd)/2,(railY0+railY1)/2,z,railMat);beam.rotation.z=angle;
      for(let i=0;i<=4;i++){
        const t=i/4,x=railBase+L*t,y=treadLevel(t);
        mesh(g,.035,.82,.035,x,y+.41,z,railMat);
      }
    }
    if(!e.topViewOnly){
      const shape=new THREE.Shape();shape.moveTo(-.18,-.04);shape.lineTo(.08,-.04);shape.lineTo(.08,-.1);shape.lineTo(.25,0);shape.lineTo(.08,.1);shape.lineTo(.08,.04);shape.lineTo(-.18,.04);shape.closePath();
      const mark=new THREE.Mesh(new THREE.ShapeGeometry(shape),new THREE.MeshBasicMaterial({color:0x628978,side:THREE.DoubleSide}));mark.rotation.x=-Math.PI/2;mark.rotation.z=down?Math.PI:0;mark.position.set(0,top+.012,0);g.add(mark);
    }
  }
  function planter(g,e){
    const L=e.length,W=e.width;
    const soil=new THREE.MeshStandardMaterial({color:0x654c35,roughness:1});
    const green=new THREE.MeshStandardMaterial({color:0x4f7651,roughness:.92});
    // Soil rests on the tiled floor and rises just enough to stay visible
    // from the low overview angle; shrubs sink slightly into its top surface.
    mesh(g,L,.06,W,0,.03,0,soil);
    for(let i=0;i<9;i++){
      const x=(i%3-1)*(L-.34)/3,z=(Math.floor(i/3)-1)*(W-.38)/3;
      const leaf=new THREE.Mesh(new THREE.SphereGeometry(.17,8,7),green);leaf.scale.set(1,.65,1);leaf.position.set(x,.16,z);g.add(leaf);
    }
  }
  function flowerPot(g,e){
    const H=e.height||.55,potH=H*.51,daisy=e.flowerType==='daisy',orchid=e.flowerType==='orchid';
    const ceramic=new THREE.MeshStandardMaterial({color:orchid?0xe7e1d4:daisy?0xe9e3d9:0xb48271,roughness:.82});
    const soil=new THREE.MeshStandardMaterial({color:0x514638,roughness:1});
    const leafMat=new THREE.MeshStandardMaterial({color:orchid?0x426747:daisy?0x527650:0x3d694b,roughness:.9});
    const blossom=new THREE.MeshStandardMaterial({color:orchid?0xf2e5ec:daisy?0xf5f0da:0xb6a2c9,roughness:.85});
    const center=new THREE.MeshStandardMaterial({color:orchid?0xa36d8f:daisy?0xd8ac47:0xd6bad7,roughness:.85});
    cylinder(g,.19,.135,potH,0,potH/2,0,ceramic);
    cylinder(g,.205,.205,.035,0,potH-.02,0,ceramic);
    cylinder(g,.175,.175,.012,0,potH+.003,0,soil);
    if(orchid){
      // Long strap leaves at the base and a curved flowering stem distinguish
      // the orchid from the rounded hydrangea beside the other shelf.
      for(const [lx,lz,turn] of [[-.075,.01,-.45],[.07,-.02,.5],[0,.085,.25],[.015,-.08,-.2]]){
        const leaf=new THREE.Mesh(new THREE.SphereGeometry(.092,10,7),leafMat);
        leaf.scale.set(.65,1.85,.35);leaf.rotation.z=turn;
        leaf.position.set(lx,potH+.13,lz);g.add(leaf);
      }
      const stem=new THREE.CatmullRomCurve3([
        new THREE.Vector3(0,potH,0),new THREE.Vector3(.025,H*.72,0),
        new THREE.Vector3(.07,H*.9,-.015),new THREE.Vector3(.03,H*.99,-.03)
      ]);
      const stalk=new THREE.Mesh(new THREE.TubeGeometry(stem,18,.009,6,false),leafMat);
      stalk.castShadow=true;g.add(stalk);
      for(const [fx,fy,fz] of [[.045,H*.78,.015],[.072,H*.88,-.01],[.055,H*.97,-.03]]){
        for(let i=0;i<5;i++){
          const angle=i*Math.PI*2/5,petal=new THREE.Mesh(new THREE.SphereGeometry(.038,9,7),blossom);
          petal.scale.set(1.05,1.3,.5);
          petal.position.set(fx+Math.cos(angle)*.044,fy+Math.sin(angle)*.045,fz+.025);g.add(petal);
        }
        const throat=new THREE.Mesh(new THREE.SphereGeometry(.027,9,7),center);
        throat.position.set(fx,fy,fz+.05);g.add(throat);
      }
      g.scale.set(e.length/.4,1,e.width/.4);
      return;
    }
    const flowerHeads=daisy?[[-.085,-.04,H*.88],[.075,.055,H*.96],[.02,-.095,H*.82]]:[[-.07,-.02,H*.85],[.075,.045,H*.95],[.035,-.09,H*.84]];
    for(const [fx,fz,fy] of flowerHeads){
      cylinder(g,.012,.015,fy-potH,fx,(fy+potH)/2,fz,leafMat);
      for(const sign of [-1,1]){
        const leaf=new THREE.Mesh(new THREE.SphereGeometry(.052,8,6),leafMat);
        leaf.scale.set(1,.35,.62);leaf.position.set(fx+sign*.045,potH+.08,fz+sign*.02);g.add(leaf);
      }
      const petals=daisy?8:6,spread=daisy?.062:.042;
      for(let i=0;i<petals;i++){
        const angle=i*Math.PI*2/petals;
        const petal=new THREE.Mesh(new THREE.SphereGeometry(daisy?.038:.038,8,6),blossom);
        petal.scale.set(daisy?1.25:1, .5, daisy?.8:1);
        petal.position.set(fx+Math.cos(angle)*spread,fy,fz+Math.sin(angle)*spread);g.add(petal);
      }
      const core=new THREE.Mesh(new THREE.SphereGeometry(daisy?.034:.035,10,7),center);
      core.position.set(fx,fy+.01,fz);g.add(core);
    }
    g.scale.set(e.length/.4,1,e.width/.4);
  }
  function waterPurifier(g,e){
    const length=e.length,width=e.width,height=e.height||.435,base=e.mountHeight||.95;
    const machineWidth=e.machineWidth||.195,machineDepth=e.machineDepth||.43;
    const stand=new THREE.MeshStandardMaterial({color:0xf0eee8,roughness:.72});
    const body=new THREE.MeshStandardMaterial({color:0xd8d2c5,roughness:.38,metalness:.04});
    const panel=new THREE.MeshStandardMaterial({color:0x272a2b,roughness:.28,metalness:.18});
    mesh(g,length,base-.035,width,0,(base-.035)/2,0,stand);
    mesh(g,length,.035,width,0,base-.0175,0,stand);
    mesh(g,machineWidth,height,machineDepth,0,base+height/2,0,body);
    mesh(g,machineWidth*.72,.095,.012,0,base+height*.72,machineDepth/2+.007,panel);
    mesh(g,machineWidth*.68,.018,.11,0,base+.055,machineDepth/2-.035,stand);
    cylinder(g,.009,.009,.035,0,base+.205,machineDepth/2+.013,mat.metal);
    cylinder(g,.025,.025,.012,0,base+.12,machineDepth/2+.012,mat.black);
  }
  function glassDoor(g,e){
    const H=e.height||2.35,L=e.length;
    // The whole framed leaf swings around its hinge, while the parent group
    // remains at the layout position for selection and editing.
    // The south leaf of the northeast pair is hinged at its south edge, so
    // both handles meet at the center when viewed from the east.
    const southLeaf=e.id==='F-NE-DOOR-S',span=southLeaf?-1:1;
    const leaf=new THREE.Group();leaf.position.x=-span*L/2;g.add(leaf);
    mesh(leaf,L-.025,H-.025,.035,span*L/2,H/2,0,mat.doorGlass);
    // Mount spacing scales with the bar from 200 mm to about 267 mm.
    // Each face gets a 600 mm long, 32 mm diameter bar with two short stand-offs.
    const handleCenter=span*(L-.15),handleY=1.08,barCenterY=handleY+.075,holeOffset=.133333,barRadius=.016,barDepth=.0775;
    for(const offset of [-holeOffset,holeOffset]){
      const y=barCenterY+offset;
      const through=new THREE.Mesh(new THREE.CylinderGeometry(.009,.009,.055,16),mat.doorHardwareGold);
      through.rotation.x=Math.PI/2;through.position.set(handleCenter,y,0);through.castShadow=true;leaf.add(through);
      for(const face of [-1,1]){
        const collar=new THREE.Mesh(new THREE.CylinderGeometry(.026,.026,.01,20),mat.doorHardwareGold);
        collar.rotation.x=Math.PI/2;collar.position.set(handleCenter,y,face*.0225);collar.castShadow=true;leaf.add(collar);
        const standOff=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,.06,16),mat.doorHardwareGold);
        standOff.rotation.x=Math.PI/2;standOff.position.set(handleCenter,y,face*(.0175+.06/2));standOff.castShadow=true;leaf.add(standOff);
      }
    }
    for(const face of [-1,1]){
      const bar=new THREE.Mesh(new THREE.CylinderGeometry(barRadius,barRadius,.568,24),mat.doorHardwareGold);
      bar.position.set(handleCenter,barCenterY,face*barDepth);bar.castShadow=true;bar.receiveShadow=true;leaf.add(bar);
      for(const end of [-1,1]){
        const cap=new THREE.Mesh(new THREE.SphereGeometry(barRadius,16,12),mat.doorHardwareGold);
        cap.position.set(handleCenter,barCenterY+end*.284,face*barDepth);cap.castShadow=true;leaf.add(cap);
      }
    }
    for(const x of [span*.00875,span*(L-.00875)])mesh(leaf,.0175,H,.025,x,H/2,0,mat.doorHardwareGold);
    // Horizontal rails meet the inside faces of the full-height uprights.
    for(const y of [.00875,H-.00875])mesh(leaf,L-.035,.0175,.025,span*L/2,y,0,mat.doorHardwareGold);
    g.userData.swingLeaf=leaf;
    g.userData.doorOpenAmount=0;
    g.userData.doorHold=0;
    g.userData.doorSide=1;
    g.userData.doorSwingSign=span;
  }
  function automaticDoor(g,e){
    // Sliding leaves travel behind the fixed side glazing to clear the full passage.
    const H=e.height||2.35,L=e.length,opening=Math.min(2.7,L),leaf=opening/2,sideWidth=(L-opening)/2;
    const glass=mat.doorGlass;
    g.userData.autoDoorLeaves=[];
    g.userData.autoDoorOpening=opening;
    for(const side of [-1,1]){
      mesh(g,sideWidth,H,.045,side*(opening/2+sideWidth/2),H/2,0,glass);
      const moving=new THREE.Group();moving.position.x=side*leaf/2;g.add(moving);
      const panel=mesh(moving,leaf,H,.045,0,H/2,0,glass);panel.name=side<0?'자동문 왼쪽 유리문':'자동문 오른쪽 유리문';
      for(const x of [-leaf/2+.00875,leaf/2-.00875])mesh(moving,.0175,H,.03,x,H/2,0,mat.metal);
      for(const y of [.00875,H-.00875])mesh(moving,leaf-.035,.0175,.03,0,y,0,mat.metal);
      // Let each leaf slide past the opening edge so the full 2.7 m passage clears.
      // Keep both sliding leaves on the same side of the fixed glazing.
      moving.position.z=-.045;
      g.userData.autoDoorLeaves.push({group:moving,closedX:moving.position.x,openX:side*(opening/2+leaf/2)});
      mesh(g,.0175,H,.03,side*(L/2-.00875),H/2,0,mat.metal);
    }
    mesh(g,L,.04,.045,0,H+.02,0,mat.metal);
    // Frame the floor only beneath the fixed side panes; leave the passage flush.
    if(sideWidth>0)for(const side of [-1,1])mesh(g,sideWidth,.0225,.06,side*(opening/2+sideWidth/2),.02375,0,mat.metal);
    // The sensor housing's top meets the underside of the slim header.
    const sensorY=H-.09;
    mesh(g,.08,.18,.12,0,sensorY,0,mat.black);
    for(const x of [-.055,.055])mesh(g,.04,.18,.07,x,sensorY,.035,mat.metal);
  }
  function automaticDoorEmblem(g,e){
    const width=e.length||1.5,height=e.height||1.53,seam=e.seam??.008;
    const halfWidth=Math.max(.01,(width-seam)/2),faceZ=-(e.width||.042)/2;
    g.userData.autoDoorEmblemLeaves=[];
    for(const side of [-1,1]){
      const half=new THREE.Group();
      half.name=side<0?'교표 왼쪽 반쪽':'교표 오른쪽 반쪽';
      const texture=automaticDoorEmblemTexture.clone();
      automaticDoorEmblemHalfTextures.push(texture);
      texture.repeat.set(.5,1);texture.offset.set(side<0?0:.5,0);texture.needsUpdate=true;
      const material=new THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,side:THREE.DoubleSide,toneMapped:false});
      const face=new THREE.Mesh(new THREE.PlaneGeometry(halfWidth,height),material);
      face.name=half.name;face.position.set(0,height/2,faceZ);face.renderOrder=4;face.castShadow=false;face.receiveShadow=false;
      half.add(face);
      const closedX=side*(width/4+seam/4);
      half.position.x=closedX;g.add(half);
      g.userData.autoDoorEmblemLeaves.push({group:half,closedX,side});
    }
  }
  function shelfAisleSign(g,e){
    const width=e.length||.72,height=e.height||.33,depth=e.width||.035;
    const darkBand=Math.min(.085,width*.13),redHeight=height*.275;
    const bodyMaterial=new THREE.MeshStandardMaterial({color:0x6a625e,roughness:.82});
    const darkMaterial=new THREE.MeshStandardMaterial({color:0x252d37,roughness:.74});
    const redMaterial=new THREE.MeshStandardMaterial({color:0xa83d45,roughness:.68});
    const trimMaterial=new THREE.MeshStandardMaterial({color:0xb7b8b9,metalness:.34,roughness:.48});
    mesh(g,width,height,depth,0,height/2,0,bodyMaterial).name='A03 법학 통로 표지판 본체';
    mesh(g,darkBand,height,depth+.004,-width/2+darkBand/2,height/2,0,darkMaterial).name='왼쪽 짙은 측면 띠';
    const redWidth=width-darkBand-.012;
    mesh(g,redWidth,redHeight,depth+.005,-width/2+darkBand+redWidth/2,height-redHeight/2,0,redMaterial).name='상단 빨간 띠';
    mesh(g,.012,height,depth+.005,width/2-.006,height/2,0,trimMaterial).name='오른쪽 은색 가장자리';
    const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=470;
    const ctx=canvas.getContext('2d');ctx.clearRect(0,0,canvas.width,canvas.height);
    const centerX=canvas.width/2;
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#f2f2f1';
    ctx.shadowColor='rgba(25,28,32,.68)';ctx.shadowBlur=2;ctx.shadowOffsetX=1;ctx.shadowOffsetY=2;
    if(e.number){ctx.font='bold 112px Arial, sans-serif';ctx.textAlign='right';ctx.fillText(e.number,980,61);}
    const fittedFont=(text,family,start,min,maxWidth,weight='bold')=>{
      let size=start;ctx.font=`${weight} ${size}px ${family}`;
      while(size>min&&ctx.measureText(text).width>maxWidth){size-=2;ctx.font=`${weight} ${size}px ${family}`;}
      return ctx.font;
    };
    const title=e.text||'법학',subtitle=e.subtitle||'Law';
    ctx.textAlign='center';ctx.font=fittedFont(title,'"Noto Sans KR", "Malgun Gothic", sans-serif',154,72,850);ctx.fillText(title,centerX,274);
    ctx.font=fittedFont(subtitle,'Arial, sans-serif',84,48,850,'normal');ctx.fillText(subtitle,centerX,405);
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;
    const faceGeometry=new THREE.PlaneGeometry(width-darkBand-.012,height);
    for(const side of [1,-1]){
      const face=new THREE.Mesh(faceGeometry,new THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,side:THREE.FrontSide,toneMapped:false}));
      face.position.set((darkBand-.012)/2,height/2,side*(depth/2+.003));
      if(side<0)face.rotation.y=Math.PI;
      face.renderOrder=3;face.name=`서가 통로 표지판 ${side>0?'앞면':'뒷면'} 글씨`;g.add(face);
    }
  }
  function entranceSign(g,e){
    const L=e.length,H=e.height||.44,D=e.width||.085,Y=(e.mountY??2.43)+H/2;
    const faceLength=Math.min(L,e.faceLength||L);
    // Emissive-only StandardMaterial keeps the image colors steady while
    // supporting real vertex displacement for the slightly raised letters.
    const signFace=new THREE.MeshStandardMaterial({color:0x000000,emissive:0xffffff,
      emissiveIntensity:1,roughness:1,side:THREE.FrontSide,toneMapped:false});
    const signTexture=new THREE.TextureLoader().load('/baegiwon-library-sign.png',texture=>{
      // Use the photograph's letter luminance as a displacement mask. Only
      // letters rise; the white field and dark header remain flat.
      const source=texture.image,canvas=document.createElement('canvas');
      canvas.width=source.naturalWidth;canvas.height=source.naturalHeight;
      const context=canvas.getContext('2d');context.drawImage(source,0,0);
      const pixels=context.getImageData(0,0,canvas.width,canvas.height);
      for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++){
        const i=(y*canvas.width+x)*4;
        const light=(pixels.data[i]+pixels.data[i+1]+pixels.data[i+2])/3;
        const raised=y<canvas.height*.215
          ?Math.max(0,Math.min(1,(light-115)/105))
          :Math.max(0,Math.min(1,(180-light)/95));
        pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=Math.round(raised*255);
        pixels.data[i+3]=255;
      }
      context.putImageData(pixels,0,0);
      const heightMap=new THREE.CanvasTexture(canvas);
      heightMap.colorSpace=THREE.NoColorSpace;
      signFace.displacementMap=heightMap;
      signFace.displacementScale=.004;
      signFace.needsUpdate=true;
    });
    signTexture.colorSpace=THREE.SRGBColorSpace;signTexture.anisotropy=8;
    signFace.emissiveMap=signTexture;
    const navy=new THREE.MeshBasicMaterial({color:0x171b2a,toneMapped:false});
    const whiteBody=new THREE.MeshStandardMaterial({color:0xfaf9f6,roughness:.68});
    // The upper face is part of the box itself. A separate coplanar dark
    // plate fought with the white top face and flashed white while orbiting.
    mesh(g,L,H,D,0,Y,0,[whiteBody,whiteBody,navy,whiteBody,whiteBody,whiteBody])
      .name='배기원 도서관 간판 몸체';
    if(faceLength<L)for(const side of [-1,1]){
      mesh(g,(L-faceLength)/2,H*.215,.001,side*(L+faceLength)/4,
        Y+H*(.5-.215/2),D/2+.001,navy).name='건물 둘러보기 간판 상단 띠 연결';
    }
    if(Number.isFinite(e.buildingTourFasciaBottom)){
      const bottom=e.buildingTourFasciaBottom-(e.baseLevel||0);
      const fasciaHeight=Math.max(0,(e.mountY??2.43)-bottom);
      if(fasciaHeight>.005)mesh(g,L,fasciaHeight,D,0,bottom+fasciaHeight/2,0,
        new THREE.MeshStandardMaterial({color:0xfaf9f6,roughness:.68})).name='건물 둘러보기 간판 하부 마감';
    }
    // The front texture already contains the dark band. Put the physical band
    // on the rear and top only so it never competes with front image pixels.
    const rearBand=new THREE.Mesh(new THREE.PlaneGeometry(L,H*.215),navy);
    rearBand.rotation.y=Math.PI;rearBand.position.set(0,Y+H*(.5-.215/2),-D/2-.001);
    rearBand.name='간판 뒷면 남색 띠';g.add(rearBand);
    const face=new THREE.Mesh(new THREE.PlaneGeometry(faceLength,H,Math.ceil(faceLength/.015),Math.ceil(H/.015)),signFace);
    face.position.set(0,Y,D/2+.003);face.name='배기원 도서관 양각 글씨 · 정면 전용';
    face.renderOrder=2;face.castShadow=false;g.add(face);
  }
  function stairs(g,e){
    const L=e.length,W=e.width,H=e.height||2.6,flight=12,run=L*.69;
    const start=-run/2,end=run/2,south=W*.235,north=-W*.235,stepWidth=W*.42;
    for(let i=0;i<flight;i++){
      const x=start+(i+.5)*run/flight;
      mesh(g,run/flight+.015,(i+1)*H/(flight*2),stepWidth,x,(i+1)*H/(flight*4),south,mat.white);
      const backX=end-(i+.5)*run/flight,h=H/2+(i+1)*H/(flight*2);
      mesh(g,run/flight+.015,h,stepWidth,backX,h/2,north,mat.white);
    }
    mesh(g,L*.13,.12,W*.94,L*.42,H/2,W*0,mat.white);
    mesh(g,run,.055,.055,0,H*.52,0,mat.metal);
    const arrowMat=new THREE.MeshBasicMaterial({color:0x628978,side:THREE.DoubleSide});
    const arrow=(x,z,reverse,y)=>{const shape=new THREE.Shape();shape.moveTo(-.27,-.055);shape.lineTo(.08,-.055);shape.lineTo(.08,-.13);shape.lineTo(.31,0);shape.lineTo(.08,.13);shape.lineTo(.08,.055);shape.lineTo(-.27,.055);shape.closePath();const m=new THREE.Mesh(new THREE.ShapeGeometry(shape),arrowMat);m.rotation.x=-Math.PI/2;m.rotation.z=reverse?Math.PI:0;m.position.set(x,y+.015,z);g.add(m);};
    arrow(start+run*.36,south,false,H*.18);arrow(end-run*.36,north,true,H*.86);
  }
  function roomLabel(g,e){
    const sign=new THREE.Mesh(new THREE.PlaneGeometry(e.length,e.width),labelMaterial(e.name));
    sign.rotation.x=-Math.PI/2;sign.position.y=.008;g.add(sign);
  }
  function exitMarker(g,e){
    const radius=Math.min(e.length,e.width)/2;
    const green=new THREE.MeshBasicMaterial({color:0x18a957,side:THREE.DoubleSide,toneMapped:false});
    const yellow=new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide,toneMapped:false});
    const disk=new THREE.Mesh(new THREE.CircleGeometry(radius,48),green);
    disk.rotation.x=-Math.PI/2;disk.position.y=.012;disk.name='자유탐색 출구 원형 표식';g.add(disk);
    const arrowShape=new THREE.Shape();
    arrowShape.moveTo(-.105,-.17);arrowShape.lineTo(.105,-.17);arrowShape.lineTo(.105,.045);
    arrowShape.lineTo(.19,.045);arrowShape.lineTo(0,.27);arrowShape.lineTo(-.19,.045);
    arrowShape.lineTo(-.105,.045);arrowShape.closePath();
    const arrow=new THREE.Mesh(new THREE.ShapeGeometry(arrowShape),yellow);
    const direction=new THREE.Group();direction.rotation.x=-Math.PI/2;direction.rotation.z=e.arrowAngle||0;direction.position.y=.02;direction.name='출구 화살표 및 크기 그라데이션';g.add(direction);
    arrow.name='출구 방향 흰색 화살표';direction.add(arrow);
    const shaftWidth=.21,gap=.015;
    const firstThickness=.08,lastThickness=.03;
    const firstCenter=-.17-gap-firstThickness/2;
    const lastCenter=-.17-gap-firstThickness-gap-lastThickness/2;
    for(const [index,[thickness,along]] of [[firstThickness,firstCenter],[lastThickness,lastCenter]].entries()){
      const block=new THREE.Mesh(new THREE.PlaneGeometry(shaftWidth,thickness),yellow);
      block.position.y=along;block.name=`화살표 뒤 그라데이션 사각형 ${index+1}`;direction.add(block);
    }
  }
  function character(g,e){
    const h=e.height||1.9238133604241214;
    cylinder(g,.17,.21,h*.53,0,h*.39,0,mat.chair);
    const head=new THREE.Mesh(new THREE.SphereGeometry(.17,16,12),mat.woodLight);head.position.y=h*.81;g.add(head);
    for(const x of [-.12,.12])mesh(g,.1,h*.32,.12,x,h*.16,0,mat.black);
  }
  function sensor(g,e){
    const H=e.height||1.2,D=Math.max(.2,e.width||.35),W=e.sensorPanelSingle?e.length:.26;
    const white=new THREE.MeshStandardMaterial({color:0xf4f5f3,transparent:true,opacity:.45,depthWrite:false,side:THREE.DoubleSide});
    const gray=new THREE.MeshStandardMaterial({color:0x777777,transparent:true,opacity:.8,depthWrite:false});
    const roof=new THREE.MeshStandardMaterial({color:0xe7e9e7,roughness:.76});
    const roofGray=new THREE.MeshStandardMaterial({color:0x777777,roughness:.76});
    for(const x of e.sensorPanelSingle?[0]:[-e.length/2,e.length/2]){
      mesh(g,W,H,D,x,H/2,0,white);
      // Two vertical strips sit symmetrically within each transparent panel.
      for(const offset of [-W*.17,W*.17]){
        mesh(g,.01,H*.96,.012,x+offset,H/2,0,gray);
      }
      // A solid roof and raised opaque stripes stay visible above the glass.
      mesh(g,W,.018,D,x,H+.009,0,roof);
      for(const roofZ of [-D*.23,D*.23])mesh(g,W-.025,.014,.025,x,H+.023,roofZ,roofGray);
    }
  }
  const displayModelNames = new Set(['floor-plant']);
  const displayModelLoader = new GLTFLoader();
  const displayModelCache = new Map();
  const displayModelBounds = new THREE.MeshBasicMaterial({visible:false});

  function humanRightsDeskLamp(group,entity){
    const width=entity.length||.22,depth=entity.width||.22,height=entity.height||.38;
    const radius=Math.min(width,depth)/2;
    const ceramic=new THREE.MeshStandardMaterial({color:0xf3f0eb,roughness:.43,metalness:.02});
    const ceramicShade=new THREE.MeshStandardMaterial({color:0xd9d4cf,roughness:.55});
    const fabric=new THREE.MeshStandardMaterial({color:0xeec7ba,roughness:.92,side:THREE.DoubleSide});
    const innerFabric=new THREE.MeshStandardMaterial({color:0xf6d8cc,roughness:.94,side:THREE.DoubleSide});
    const rim=new THREE.MeshStandardMaterial({color:0xdfb0a3,roughness:.76});
    const profile=[
      [.09,.012],[.20,.055],[.27,.18],[.31,.32],[.29,.44],[.22,.52],[.12,.59],
    ].map(([r,y])=>new THREE.Vector2(radius*r*2,height*y));
    const body=new THREE.Mesh(new THREE.LatheGeometry(profile,24),ceramic);
    body.name='흰색 도자기 스탠드 몸체';body.castShadow=true;body.receiveShadow=true;group.add(body);
    const foot=new THREE.Mesh(new THREE.CylinderGeometry(radius*.28,radius*.31,height*.018,20),ceramicShade);
    foot.position.y=height*.009;foot.name='스탠드 바닥';group.add(foot);
    const shadeBottom=height*.53,shadeTop=height*.98,shadeHeight=shadeTop-shadeBottom;
    const bottomRadius=radius*.98,topRadius=radius*.74;
    const shade=new THREE.Mesh(new THREE.CylinderGeometry(topRadius,bottomRadius,shadeHeight,28,1,true),fabric);
    shade.position.y=(shadeTop+shadeBottom)/2;shade.name='연분홍색 원뿔형 갓';
    shade.castShadow=true;shade.receiveShadow=true;group.add(shade);
    const lining=new THREE.Mesh(new THREE.CircleGeometry(topRadius*.985,28),innerFabric);
    lining.rotation.x=-Math.PI/2;lining.position.y=shadeTop-height*.006;
    lining.name='스탠드 갓 안쪽';group.add(lining);
    for(const [r,y] of [[topRadius,shadeTop],[bottomRadius,shadeBottom]]){
      const edge=new THREE.Mesh(new THREE.TorusGeometry(r,Math.max(.0013,radius*.016),4,28),rim);
      edge.rotation.x=Math.PI/2;edge.position.y=y;edge.name='갓의 얇은 테두리';group.add(edge);
    }
  }

  function humanRightsDeskPlant(group,entity){
    const width=entity.length||.16,depth=entity.width||.15,height=entity.height||.34;
    const ceramic=new THREE.MeshStandardMaterial({color:0xf4f2ed,roughness:.58});
    const rim=new THREE.MeshStandardMaterial({color:0xe0ddd4,roughness:.65});
    const earth=new THREE.MeshStandardMaterial({color:0x777d66,roughness:1});
    const stalk=new THREE.MeshStandardMaterial({color:0x93b47e,roughness:.86});
    const leafMaterials=[0xa4c998,0xb7d6a9,0x91bc87].map(color=>new THREE.MeshStandardMaterial({color,roughness:.86,side:THREE.DoubleSide}));
    const potRadius=Math.min(width,depth)*.30;
    const profile=[[.42,0],[.64,.035],[.93,.14],[1,.23],[.88,.32],[.61,.39]]
      .map(([radius,y])=>new THREE.Vector2(potRadius*radius,height*y));
    const vase=new THREE.Mesh(new THREE.LatheGeometry(profile,20),ceramic);
    vase.name='흰색 도자기 화병';vase.castShadow=true;vase.receiveShadow=true;group.add(vase);
    const neckRadius=potRadius*.61,neckY=height*.39;
    const lip=new THREE.Mesh(new THREE.TorusGeometry(neckRadius,.0022,4,20),rim);
    lip.rotation.x=Math.PI/2;lip.position.y=neckY;lip.name='화병 입구';group.add(lip);
    const soil=new THREE.Mesh(new THREE.CircleGeometry(neckRadius*.88,20),earth);
    soil.rotation.x=-Math.PI/2;soil.position.y=neckY-.002;group.add(soil);
    const point=([x,y,z])=>new THREE.Vector3(x*width,y*height,z*depth);
    const stalks=[
      [[-.08,.37,-.02],[-.05,.54,-.02],[.01,.72,-.02],[.06,.96,-.04]],
      [[.03,.37,.03],[.06,.52,.05],[.08,.73,.05]],
      [[-.13,.37,.02],[-.12,.53,.02],[-.08,.72,.01]],
    ];
    for(const nodes of stalks){
      const stem=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(nodes.map(point)),12,.0025,5,false),stalk);
      stem.name='연녹색 줄기';stem.castShadow=true;group.add(stem);
    }
    const leaves=[
      [[.01,.68,-.02],[.38,.91,-.05]],[[.04,.78,-.03],[-.27,.91,-.12]],
      [[.055,.88,-.04],[.25,1,-.08]],[[-.08,.59,.01],[-.42,.79,.06]],
      [[-.07,.69,.01],[.16,.84,.22]],[[.07,.62,.05],[.36,.76,.12]],
      [[.06,.54,.04],[-.19,.72,.2]],[[-.04,.52,-.02],[-.25,.64,-.2]],
      [[-.12,.47,.02],[.03,.63,-.17]],[[.08,.71,.05],[.24,.87,-.2]],
    ];
    leaves.forEach(([start,end],index)=>{
      const from=point(start),to=point(end),axis=to.clone().sub(from);
      const side=new THREE.Vector3(-axis.z,.13*axis.length(),axis.x).normalize();
      const halfWidth=width*(index%3===0?.07:.052);
      const vertices=[],indices=[];
      for(let step=0;step<=4;step++){
        const t=step/4,center=from.clone().lerp(to,t);
        center.y+=height*.014*Math.sin(Math.PI*t);
        const span=halfWidth*Math.sin(Math.PI*t);
        for(const sign of [-1,1]){
          const v=center.clone().addScaledVector(side,sign*span);
          vertices.push(v.x,v.y,v.z);
        }
        if(step<4){const a=step*2;indices.push(a,a+1,a+2,a+1,a+3,a+2);}
      }
      const geometry=new THREE.BufferGeometry();
      geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
      geometry.setIndex(indices);geometry.computeVertexNormals();
      const leaf=new THREE.Mesh(geometry,leafMaterials[index%leafMaterials.length]);
      leaf.name='길쭉한 대나무 잎';leaf.castShadow=true;group.add(leaf);
    });
  }

  function addDisplayModel(group, entity){
    const name = entity.displayModel;
    if(name==='desk-lamp'){group.userData.proceduralDisplay=true;humanRightsDeskLamp(group,entity);return;}
    if(name==='desk-plant'){group.userData.proceduralDisplay=true;humanRightsDeskPlant(group,entity);return;}
    if(!displayModelNames.has(name))return;

    // Keep the footprint selectable while the model and its textures load.
    const hitBox = new THREE.Mesh(boxGeometry, displayModelBounds);
    hitBox.scale.set(entity.length, entity.height, entity.width);
    hitBox.position.y = entity.height / 2;
    group.add(hitBox);

    if(!displayModelCache.has(name)){
      const url = new URL(`./models/human-rights-${name}.glb`, import.meta.url).href;
      const loading = displayModelLoader.loadAsync(url).then(({scene})=>{
        const bounds = new THREE.Box3().setFromObject(scene);
        const size = bounds.getSize(new THREE.Vector3());
        if(Math.min(size.x,size.y,size.z)<=0)throw new Error('Invalid model bounds');
        return {scene,bounds,size};
      }).catch(error=>{
        displayModelCache.delete(name);
        console.error(`Display model failed to load: ${name}`,error);
      });
      displayModelCache.set(name, loading);
    }

    displayModelCache.get(name).then(model=>{
      if(!model || !group.parent)return;
      const {scene,bounds,size} = model;
      const center = bounds.getCenter(new THREE.Vector3());
      const wrapper = new THREE.Group();
      wrapper.scale.set(entity.length/size.x, entity.height/size.y, entity.width/size.z);
      const instance = scene.clone(true);
      instance.position.sub(new THREE.Vector3(center.x,bounds.min.y,center.z));
      instance.traverse(part=>{
        if(!part.isMesh)return;
        part.geometry = part.geometry.clone();
        part.castShadow = true;
        part.receiveShadow = true;
      });
      wrapper.add(instance);
      group.remove(hitBox);
      group.add(wrapper);
    });
  }

  function create(e){
    const g=new THREE.Group();g.userData.entityId=e.id;
    switch(e.kind){
      case 'landing':{
        const top=e.level||0,slab=top<=0?.012:.08;
        const platform=mesh(g,e.length,slab,e.width,0,top<=0?slab/2:top-slab/2,0,mat.white);
        platform.name=e.name;platform.receiveShadow=true;break;}
      case 'floor':floor(g,e);break;
      case 'annexFloor':annexFloor(g,e);break;
      case 'annexBasePlate':annexBasePlate(g,e);break;
      case 'annexBottomPlate':annexBottomPlate(g,e);break;
      case 'acrylicBarrier':acrylicBarrier(g,e);break;
      case 'curvedWall':curvedWall(g,e);break;
      case 'curvedSteps':curvedSteps(g,e);break;
      case 'curvedStepBand':curvedStepBand(g,e);break;
      case 'curvedLanding':curvedLanding(g,e);break;
      case 'curvedGlass':curvedWall(g,e,true);break;
      case 'planter':planter(g,e);break;
      case 'displayModel':addDisplayModel(g,e);break;
      case 'flowerPot':flowerPot(g,e);break;
      case 'waterPurifier':waterPurifier(g,e);break;
      case 'bookCart':bookCart(g,e);break;
      case 'newArrivalSign':newArrivalSign(g,e);break;
      case 'bookSterilizer':bookSterilizer(g,e);break;
      case 'glassDoor':glassDoor(g,e);break;
      case 'automaticDoor':automaticDoor(g,e);break;
      case 'automaticDoorEmblem':automaticDoorEmblem(g,e);break;
      case 'shelfAisleSign':shelfAisleSign(g,e);break;
      case 'entranceSign':entranceSign(g,e);break;
      case 'senseViewMagnifier':senseViewMagnifier(g,e);break;
      case 'standingSign':standingSign(g,e);break;
      case 'accessibilityEquipmentSign':accessibilityEquipmentSign(g,e);break;
      case 'sterilizerPromoSign':sterilizerPromoSign(g,e);break;
      case 'baegiwonPlaque':baegiwonPlaque(g,e);break;
      case 'wallImageSign':wallImageSign(g,e);break;
      case 'stairs':stairs(g,e);break;
      case 'stairFlight':stairFlight(g,e);break;
      case 'roomLabel':roomLabel(g,e);break;
      case 'exitMarker':exitMarker(g,e);break;
      case 'character':character(g,e);break;
      case 'shelf':standardShelf(g,e);break;
      case 'displayShelf':displayShelf(g,e);break;
      case 'table':case 'bookTable':table(g,e);break;
      case 'chair':if(e.productModel==='CHA4311A')cha4311AChair(g,e);else if(e.productModel==='HR-ROUND-UPHOLSTERED')humanRightsRoundChair(g,e);else if(e.productModel==='DENIS-SWIVEL-ARMCHAIR')denisSwivelArmchair(g,e);else if(e.productModel==='DENIS-LEATHER-ARMCHAIR')denisLeatherArmchair(g,e);else if(e.productModel==='DENIS-CAFE-ARMCHAIR')denisCafeArmchair(g,e);else chair(g,e);break;
      case 'roundTable':roundTable(g,e);break;
      case 'desk':if(e.productModel==='photoStyleTable')table(g,e);else if(e.productModel==='simpleWritingDesk')simpleDesk(g,e);else desk(g,e);break;
      case 'workstation':if(e.productModel==='JKM-PC50K')searchKiosk(g,e);else{table(g,{...e,length:Math.max(.6,e.length),width:Math.max(.45,e.width)});monitor(g,e);}break;
      case 'monitor':monitor(g,e);break;
      case 'keyboard':keyboard(g,e);break;
      case 'mouse':computerMouse(g,e);break;
      case 'cabinet':if(e.id==='F-19')pantryLouverWardrobe(g,e);else cabinet(g,e);break;
      case 'newspaper':newspaperReadingStand(g,e);break;
      case 'sofa':gmFourSeatSofa(g,e);break;
      case 'copier':canonMfp(g,e);break;
      case 'selfCheck':selfCheck3000(g,e);break;
      case 'sink':cabinet(g,{...e,height:.95});mesh(g,e.length*.6,.02,e.width*.55,0,.96,0,mat.metal);break;
      case 'utility':if(e.name?.includes('냉장고'))retroMintFridge(g,e);else mesh(g,e.length,.75,e.width,0,.375,0,mat.metal);break;
      case 'gate':g.userData.passage=createSwingGate(THREE,g,e,mat,mesh);break;
      case 'sensor':sensor(g,e);break;
      case 'partition':{
        const height=e.height||1.4;
        if(['F-63','F-292'].includes(e.id)){
          const bodyHeight=Math.max(.7,height-.38),windowHeight=Math.max(.18,height-bodyHeight-.05);
          const darkPartition=new THREE.MeshStandardMaterial({color:0x718087,transparent:true,opacity:.52,roughness:.3,depthWrite:false,side:THREE.DoubleSide});
          const clearPane=new THREE.MeshStandardMaterial({color:0xa9d7e1,transparent:true,opacity:.36,roughness:.14,depthWrite:false,side:THREE.DoubleSide});
          const windowFrame=new THREE.MeshStandardMaterial({color:0x566269,metalness:.34,roughness:.38});
          const paneCenterY=bodyHeight+.025+windowHeight/2;
          mesh(g,e.length,bodyHeight,.055,0,bodyHeight/2,0,darkPartition);
          mesh(g,e.length,windowHeight,.043,0,bodyHeight+.025+windowHeight/2,0,clearPane);
          mesh(g,e.length,.05,.095,0,bodyHeight+.025,0,windowFrame);
          mesh(g,e.length,.05,.095,0,height-.025,0,windowFrame);
          for(const x of [-e.length/2+.025,e.length/2-.025,-e.length/3,e.length/3])
            mesh(g,.05,windowHeight+.10,.095,x,paneCenterY,0,windowFrame);
        }else if(['F-334','F-338'].includes(e.id)){
          // Keep the existing low glass partition and its signs, but let this
          // specific panel swing from its fixed side. No surrounding frame or
          // extra door structure is added.
          const L=e.length,hingeX=e.id==='F-334'?-L/2:L/2;
          const leaf=new THREE.Group();leaf.position.x=hingeX;g.add(leaf);
          const panel=new THREE.Group();panel.position.x=-hingeX;leaf.add(panel);
          mesh(panel,L,height,.055,0,height/2,0,mat.glass);
          for(const y of [.13,height/2,height-.13]){
            const barrel=new THREE.Mesh(new THREE.CylinderGeometry(.008,.008,.075,10),mat.doorHinge);
            barrel.position.set(0,y,.034);barrel.castShadow=true;leaf.add(barrel);
            for(const face of [-1,1]){
              const plate=new THREE.Mesh(new THREE.BoxGeometry(.026,.065,.004),mat.doorHinge);
              plate.position.set(hingeX<0?.009:-.009,y,face*.029);plate.castShadow=true;leaf.add(plate);
            }
          }
          g.userData.swingLeaf=leaf;
          g.userData.hingedPartitionDoor=true;
          g.userData.doorOpenAmount=0;
          g.userData.doorTarget=0;
          // F-334 pushes from south toward north; F-338 pulls from east toward
          // west. The saved F-334 orientation uses the opposite local swing
          // sign from F-338, so keep their requested directions explicit.
          g.userData.doorSwingSign=e.id==='F-334'?1:-1;
        }else mesh(g,e.length,height,.055,0,height/2,0,mat.glass);
        break;}
      case 'concreteWall':{
        const material=new THREE.MeshStandardMaterial({color:0xf1eee5,transparent:true,opacity:e.opacity??.43,roughness:.8,depthWrite:false,side:THREE.DoubleSide});
        mesh(g,e.length,e.height||2.6,e.width,0,(e.height||2.6)/2,0,material);
        mesh(g,e.length,.035,e.width+.02,0,(e.height||2.6)+.018,0,mat.black);break;}
      case 'wallGraphic':{
        const material=new THREE.MeshBasicMaterial({map:wallGraphicTexture,transparent:true,opacity:wallGraphicTexture?(e.opacity??.82):0,depthWrite:false,side:THREE.FrontSide,toneMapped:false});
        wallGraphicMaterials.set(material,e.opacity??.82);
        const normal=e.surfaceOffset<0?-1:1,depth=e.surfaceOffset??e.width/2;
        if(e.contrast){
          const shadowMaterial=new THREE.MeshBasicMaterial({color:0x737b83,map:wallGraphicTexture,transparent:true,opacity:wallGraphicTexture?e.contrast:0,depthWrite:false,side:THREE.FrontSide,toneMapped:false});
          wallGraphicMaterials.set(shadowMaterial,e.contrast);
          const shadow=new THREE.Mesh(new THREE.PlaneGeometry(e.length,e.height),shadowMaterial);
          shadow.rotation.y=normal<0?Math.PI:0;
          shadow.position.set(.013,(e.mountHeight??0)+e.height/2-.014,depth-normal*.003);
          shadow.renderOrder=2;shadow.receiveShadow=false;shadow.castShadow=false;g.add(shadow);
        }
        const graphic=new THREE.Mesh(new THREE.PlaneGeometry(e.length,e.height),material);
        graphic.rotation.y=normal<0?Math.PI:0;
        graphic.position.set(0,(e.mountHeight??0)+e.height/2,depth);
        graphic.renderOrder=3;graphic.receiveShadow=false;graphic.castShadow=false;g.add(graphic);
        break;}
      case 'foreignStudentGuidePoster':{
        const width=e.length||.297,height=e.height||.420,depth=e.width||.012;
        const centerY=(e.mountHeight??.43)+height/2;
        const backing=new THREE.MeshStandardMaterial({color:0xf7f5ed,roughness:.92});
        mesh(g,width,height,depth,0,centerY,0,backing);
        const purchase=e.id==='SIGN-BOOK-PURCHASE-GUIDE-DESK';
        const faceMaterial=(purchase?purchaseGuideFace:foreignGuideFace).clone();
        const face=new THREE.Mesh(new THREE.PlaneGeometry(width-.006,height-.006),faceMaterial);
        face.position.set(0,centerY,depth/2+.0008);
        face.renderOrder=3;
        g.add(face);
        g.userData.setPhotoHover=(active,strong=false)=>{
          backing.color.setHex(active?(strong?0xffae37:0xa28a62):0xf7f5ed);
          backing.emissive.setHex(active?(strong?0xff8500:0x563c16):0);
          setGuideFaceHighlight(faceMaterial,active,strong);
        };
        break;}
      case 'accessibleEntranceSign':{
        const width=e.length||1.03,height=e.height||.223,depth=e.width||.018;
        const centerY=(e.mountHeight??1.388)+height/2;
        // Crop roughly 2 cm from both sides of the original photo while
        // retaining the separate 3D frame as the sign's visible edge.
        accessibleSideCrop=Math.min(.08,.02/width);
        if(accessibleEntranceTexture){
          accessibleEntranceTexture.offset.set(accessibleSideCrop,0);
          accessibleEntranceTexture.repeat.set(1-2*accessibleSideCrop,1);
        }
        const frame=new THREE.MeshStandardMaterial({color:0x777367,metalness:.4,roughness:.46});
        mesh(g,width,height,depth,0,centerY,0,frame);
        const face=new THREE.Mesh(new THREE.PlaneGeometry(width-.006,height-.006),accessibleEntranceFace);
        face.position.set(0,centerY,depth/2+.001);
        face.renderOrder=3;
        g.add(face);
        break;}
      case 'humanRightsPlaque':{
        const back=new THREE.MeshStandardMaterial({color:0x858184,roughness:.54,metalness:.08});
        const silver=new THREE.MeshStandardMaterial({color:0xb5b4b1,metalness:.68,roughness:.3});
        if(e.id==='SIGN-HUMAN-RIGHTS-NORTH-WEST'||e.id==='SIGN-PANTRY-DENIS-BOOKROOM'){
          g.userData.setPhotoHover=(active,strong=false)=>{
            back.emissive.setHex(active?(strong?0xff8100:0x754511):0);
            silver.color.setHex(active?(strong?0xffad2f:0xffce66):0xb5b4b1);
            silver.emissive.setHex(active?(strong?0xffa000:0xeb931f):0);
          };
        }
        const L=e.length||.9,H=e.height||.82,D=e.width||.045,z=e.wallSideOffset??.073;
        mesh(g,L,H,D,0,(e.mountHeight||0)+H/2,z,back);
        const edge=.00925;
        mesh(g,edge,H,Math.max(.004,D+.001),-L/2+edge/2,(e.mountHeight||0)+H/2,z,silver);
        mesh(g,edge,H,Math.max(.004,D+.001),L/2-edge/2,(e.mountHeight||0)+H/2,z,silver);
        const canvas=document.createElement('canvas');canvas.width=900;canvas.height=820;
        const ctx=canvas.getContext('2d');ctx.clearRect(0,0,canvas.width,canvas.height);
        const title=e.text||'인권자료실',subtitle=e.subtitle||'';
        ctx.fillStyle='#f7f4f1';ctx.textAlign='center';ctx.textBaseline='middle';
        const pantry=e.id==='SIGN-PANTRY-DENIS-BOOKROOM';
        let titleSize=subtitle?135:142;
        ctx.font=`bold ${titleSize}px Malgun Gothic, sans-serif`;
        while(titleSize>70&&ctx.measureText(title).width>canvas.width-90){titleSize-=3;ctx.font=`bold ${titleSize}px Malgun Gothic, sans-serif`;}
        const titleY=subtitle?canvas.height*(pantry?(.46-.02/H):.39):canvas.height/2;
        ctx.fillText(title,450,titleY,canvas.width-90);
        if(pantry){ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=2.4;ctx.strokeText(title,450,titleY,canvas.width-90);}
        if(subtitle){ctx.font=`bold ${pantry?90:68}px Malgun Gothic, sans-serif`;ctx.fillText(subtitle,450,canvas.height*(pantry?(.69-.03/H):.76),canvas.width-90);}
        const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;
        const printedFace=new THREE.Mesh(new THREE.PlaneGeometry(L-edge*2,H),new THREE.MeshBasicMaterial({map:texture,transparent:true,side:THREE.DoubleSide}));
        printedFace.position.set(0,(e.mountHeight||0)+H/2,z+D/2+.002);printedFace.renderOrder=3;g.add(printedFace);
        break;}
      case 'glassWall':case 'window':{
        const material=new THREE.MeshStandardMaterial({color:0xa5c7cf,transparent:true,opacity:e.opacity??.2,roughness:.15,depthWrite:false,side:THREE.DoubleSide});
        const entrySidePanel=['G-02','G-03','G-04'].includes(e.id);
        const frameMaterial=e.kind==='glassWall'&&!entrySidePanel?mat.doorHardwareGold:mat.metal;
        if(e.id==='G-04'){
          // Open the automatic entrance between the lobby and reading room.
          const opening=Math.min(2.7,e.length),panel=(e.length-opening)/2;
          if(panel>0)for(const side of [-1,1])mesh(g,panel,e.height||2.35,.035,side*(opening/2+panel/2),(e.height||2.35)/2,0,material);
        }else mesh(g,e.length,e.height||2.35,.035,0,(e.height||2.35)/2,0,material);
        for(const x of [-e.length/2,e.length/2])mesh(g,.04,e.height||2.35,.045,x,(e.height||2.35)/2,0,frameMaterial);
        mesh(g,e.length,.04,.045,0,e.height||2.35,0,frameMaterial);break;}
      case 'column':{
        const height=e.height||2.8,foundationDepth=.8,shaftSize=Math.max(e.length,e.width);
        const exterior=['P-14','P-15','P-16','P-18','P-19','P-20','P-21'].includes(e.id);
        const shaftLength=exterior?shaftSize:e.length,shaftWidth=exterior?shaftSize:e.width;
        const limestone=new THREE.MeshStandardMaterial({color:0xd9d4ca,roughness:.9});
        const molding=new THREE.MeshStandardMaterial({color:0xc9c0b1,roughness:.88});
        const recessDepth=.035,shaftBottom=-foundationDepth,shaftTop=height;
        mesh(g,shaftLength-2*recessDepth,height+foundationDepth,shaftWidth-2*recessDepth,0,(height-foundationDepth)/2,0,limestone);
        if(exterior){
          // Align the outside base ornament with the library plinth underside.
          const baseBottomY=-.875;
          mesh(g,shaftSize+.40,.12,shaftSize+.40,0,baseBottomY+.06,0,limestone);
          mesh(g,shaftSize+.31,.16,shaftSize+.31,0,baseBottomY+.20,0,molding);
          mesh(g,shaftSize+.19,.14,shaftSize+.19,0,baseBottomY+.35,0,limestone);
          mesh(g,shaftSize+.08,.10,shaftSize+.08,0,baseBottomY+.47,0,molding);
        }else{
          mesh(g,e.length+.02,.05,e.width+.02,0,height+.025,0,mat.black);
        }
        // Carve a shaped inset into each face. The stone surround is a solid ring
        // and the lighter profiled panel sits at the back of the recess.
        const panelMaterial=new THREE.MeshStandardMaterial({color:0xd2cbbf,roughness:.94});
        const panelShadow=new THREE.MeshStandardMaterial({color:0xbeb5a7,roughness:.95});
        // Outside columns start above the lower molding; both exposed margins
        // then match the 16 cm spacing on the undecorated inside columns.
        const exteriorBaseTop=-.875+.52;
        const panelBottom=exterior?exteriorBaseTop+.16:.16,panelTop=height-.16;
        const makeInsetShape=(width,bottom,top)=>{
          const shape=new THREE.Shape(),half=width/2,curve=Math.min(.06,width*.12,(top-bottom)*.045);
          shape.moveTo(-half+curve,bottom);shape.lineTo(half-curve,bottom);
          shape.bezierCurveTo(half-curve*.2,bottom,half,bottom+curve*.35,half,bottom+curve);
          shape.lineTo(half,top-curve);
          shape.bezierCurveTo(half,top-curve*.35,half-curve*.2,top,half-curve,top);
          shape.lineTo(-half+curve,top);
          shape.bezierCurveTo(-half+curve*.2,top,-half,top-curve*.35,-half,top-curve);
          shape.lineTo(-half,bottom+curve);
          shape.bezierCurveTo(-half,bottom+curve*.35,-half+curve*.2,bottom,-half+curve,bottom);
          shape.closePath();return shape;
        };
        for(const [axis,side,rotationY] of [['z',1,0],['z',-1,Math.PI],['x',1,Math.PI/2],['x',-1,-Math.PI/2]]){
          const faceWidth=axis==='z'?shaftLength:shaftWidth;
          const face=axis==='z'?shaftWidth/2:shaftLength/2;
          const panelWidth=faceWidth*.62;
          const frameShape=new THREE.Shape();
          frameShape.moveTo(-faceWidth/2,shaftBottom);frameShape.lineTo(faceWidth/2,shaftBottom);
          frameShape.lineTo(faceWidth/2,shaftTop);frameShape.lineTo(-faceWidth/2,shaftTop);frameShape.closePath();
          frameShape.holes.push(makeInsetShape(panelWidth,panelBottom,panelTop));
          const frameGeometry=new THREE.ExtrudeGeometry(frameShape,{depth:recessDepth,bevelEnabled:false,curveSegments:10});
          const shadowGeometry=new THREE.ShapeGeometry(makeInsetShape(panelWidth-.012,panelBottom+.012,panelTop-.012),10);
          const faceGeometry=new THREE.ShapeGeometry(makeInsetShape(panelWidth-.052,panelBottom+.032,panelTop-.032),10);
          const surface=new THREE.Mesh(frameGeometry,limestone);
          surface.rotation.y=rotationY;
          surface.position.set(axis==='x'?side*(face-recessDepth):0,0,axis==='z'?side*(face-recessDepth):0);
          surface.castShadow=true;surface.receiveShadow=true;g.add(surface);
          const panelPosition=(face-recessDepth)+.0015;
          const shadow=new THREE.Mesh(shadowGeometry,panelShadow);
          shadow.rotation.y=rotationY;
          shadow.position.set(axis==='x'?side*panelPosition:0,0,axis==='z'?side*panelPosition:0);
          shadow.receiveShadow=true;g.add(shadow);
          const inset=new THREE.Mesh(faceGeometry,panelMaterial);
          inset.rotation.y=rotationY;
          inset.position.set(axis==='x'?side*(panelPosition+.0015):0,0,axis==='z'?side*(panelPosition+.0015):0);
          inset.receiveShadow=true;g.add(inset);
        }
        break;}

      default:mesh(g,e.length,e.height||.7,e.width,0,(e.height||.7)/2,0,mat.woodLight);
    }
    return g;
  }
  return {create,createDenisLevyContentSign,boxGeometry,materials:mat,releaseWallGraphicMaterial:material=>wallGraphicMaterials.delete(material)};
}

