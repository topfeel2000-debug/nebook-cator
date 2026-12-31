import * as THREE from './vendor/three.module.js';
import { updatePlanLayout, objectNudge } from './plan2-layout-updates.js?v=20261224-desk296-v1';
import { CameraControls, followFocusHeight } from './camera-motion.js?v=20261219-zoom-15-v1';
import { createMeshFactory, circulationDeskBlocks } from './plan2-meshes.js?v=20261227-dvd3-roster-v1';
import { createFirstPersonFeet } from './first-person-feet.js?v=20261207-walk-view-feet-v1';
import { createMovementAudio } from './footstep-audio.js?v=20261217-sliding-door-v1';
import { createLayoutPublisher } from './layout-publisher.js?v=20261201-save-normalization-v1';
import { createBookNavigator } from './plan2-navigator.js?v=20261230-usage-v1';
import { initAiNavigator } from './ai-navigator.js?v=20261230-usage-v1';
import { initCharacterRadio } from './character-radio.js?v=20261207-target-callouts-v1';
import { initCaptureRadioControl } from './capture-radio-control.js?v=20261120-capture-long-radio-v1';
import { createLibraryBase } from './library-base.js?v=20261105-curved-base-overhang-v2';
import { createFreeCeiling, FREE_CEILING_HEIGHT } from './free-ceiling.js?v=20261127-led-spacing-size-v2';
import { entranceWalkwayHeight } from './entrance-walkway.js?v=20261216-recessed-v2';
import { initLanguage, t } from './language.js?v=20261217-live-search-v1';
import { initSloganScramble } from './slogan-scramble.js?v=20261126-portrait-early-lock-v1';

const $=id=>document.getElementById(id);
const adminShell=document.body.classList.contains('admin-overview');
const buildingOverview=adminShell&&document.body.hasAttribute('data-building-overview');
const isAdminPage=adminShell&&!buildingOverview;
// Build the entrance and ceiling for the first view once, before showing the canvas.
const initialView=document.body.dataset.initialView;
const entranceStepKinds=new Set(['entranceStair','entranceRail']);
const displayEntities=items=>buildingOverview?items.filter(item=>!entranceStepKinds.has(item.kind)):items;
let siteGround=null,createFirstFloorSite;
function refreshSiteGround(){
  if(siteGround){
    scene.remove(siteGround);
    siteGround.traverse(object=>{object.geometry?.dispose();object.material?.dispose();});
  }
  siteGround=createFirstFloorSite(THREE,grid,entities);
  scene.add(siteGround);
}
const adminCameraHandoffKey='nebookator-admin-free-camera-v1';
const freeCameraReloadKey=`nebookator-free-camera-reload-${isAdminPage?'admin':buildingOverview?'building':'public'}-v1`;
initLanguage();
$('loading').textContent='3D 장면을 준비하고 있습니다…';
const key='library-space-plan2-v2', layers={floor:new THREE.Group(),shelf:new THREE.Group(),furniture:new THREE.Group(),architecture:new THREE.Group()};
const viewport=$('viewport'),scene=new THREE.Scene();
scene.background=new THREE.Color(getComputedStyle(viewport).backgroundColor);
if(buildingOverview)scene.fog=new THREE.Fog(scene.background,850,2600);
const camera=new THREE.PerspectiveCamera(39,1,.05,buildingOverview?3800:180);
let renderer;
try{renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});}
catch(error){$('loading').textContent='3D 화면을 시작할 수 없습니다. 브라우저의 그래픽 가속을 확인해 주세요.';throw error;}
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;viewport.appendChild(renderer.domElement);
renderer.domElement.tabIndex=0;renderer.domElement.setAttribute('aria-label','3D 공간: 개체 클릭 후 방향키로 이동');
const controls=new CameraControls(camera,renderer.domElement);controls.maxDistance=buildingOverview?2500:100;controls.maxPolarAngle=Math.PI*.495;
if(buildingOverview)import('./campus-map-controls.js?v=20261121-geo-crop-hud-v1')
  .then(({createCampusMapControls})=>createCampusMapControls(viewport,camera,controls,THREE))
  .catch(error=>console.error('건물 둘러보기 방위·거리 표시 오류',error));
scene.add(new THREE.HemisphereLight(0xfffcf1,0xa1aa9b,2.45));
const sun=new THREE.DirectionalLight(0xfff5de,2.7);sun.position.set(-18,31,17);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-32,right:32,top:32,bottom:-32,near:1,far:90});sun.shadow.bias=-.0006;sun.shadow.normalBias=.025;scene.add(sun);
const fill=new THREE.DirectionalLight(0xdceaff,1.1);fill.position.set(17,17,-18);scene.add(fill);
Object.values(layers).forEach(group=>scene.add(group));
const firstPersonFeet=createFirstPersonFeet(THREE);scene.add(firstPersonFeet);
const {playFootstep,updateGateMotor,updateSlidingDoor}=createMovementAudio();
const factory=createMeshFactory(THREE),meshById=new Map(),raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();
let denisLevyPinboard=null;
let freeCeiling=null;
function rebuildFreeCeiling(){
  if(freeCeiling){
    scene.remove(freeCeiling);
    const geometries=new Set(),materials=new Set();
    freeCeiling.traverse(node=>{
      if(node.geometry)geometries.add(node.geometry);
      if(node.material)(Array.isArray(node.material)?node.material:[node.material]).forEach(material=>materials.add(material));
    });
    geometries.forEach(geometry=>geometry.dispose());
    materials.forEach(material=>material.dispose());
    freeCeiling.userData.entranceGlowTexture?.dispose();
  }
  freeCeiling=createFreeCeiling(THREE,grid,entities);
  freeCeiling.visible=cameraMode==='free';
  scene.add(freeCeiling);
}
let baseline=[],entities=[],selectedId=null,selectionBox=null,history=[],grid={columns:69,rows:52,widthMeters:31.2,depthMeters:25.5},cameraMode=initialView||'iso',toastTimer,bookNavigator=null,yaw=0,pitch=0,walkDrag=null,pointerStart=null,wheelMoveRemaining=0,thirdPersonReady=false,followIntroActive=false,followYaw=0,followOrbiting=false,followManualUntil=0,followManualBlend=0,followPreferredOffset=null,followAvoidanceOffset=null,followAvoidanceTimer=0,followClearTime=0,arrivalFocus=null,visibilityBoxes=null;
let freeMouseLookArmed=false;
let entranceWalkStarted=false,mobileNavigationActive=false,manualDoorHold=0,followEntranceHold=null;
let lastDoorPromptId=null;
let lastAdminDoorTap=null;
let orbitTour=null;
let fixedViewMode=null,lastViewClick=null;
function updateFixedViewButtons(){
  document.querySelectorAll('.canvas-view-controls [data-view]:not([data-view="free"])').forEach(button=>{
    const locked=button.dataset.view===fixedViewMode;
    button.classList.toggle('view-locked',locked);
    button.setAttribute('aria-pressed',String(locked));
    const title=button.dataset.viewTitle||(button.dataset.viewTitle=button.title);
    button.title=`${title} · 더블클릭하여 시점 ${locked?'고정 해제':'고정'}`;
  });
}
let publisher;
const keys=new Set(),editArrowKeys=new Set(),blockedNudgeKeys=new Set();let nudgeInProgress=false;
const architecture=new Set(['concreteWall','glassWall','window','column','stairs','stairFlight','entranceStair','entranceRail','partition','curvedWall','curvedGlass','glassDoor','automaticDoor','automaticDoorEmblem','entranceSign','curvedSteps','curvedStepBand','curvedLanding','acrylicBarrier','wallGraphic','humanRightsPlaque','baegiwonPlaque','wallImageSign']);
const ceilingJoinKinds=new Set(['concreteWall','glassWall','window','column','curvedWall','curvedGlass','glassDoor','automaticDoor']);
const shelfKinds=new Set(['shelf','displayShelf','newspaper']);
const layerFor=e=>['floor','annexFloor','annexBasePlate','annexBottomPlate','exitMarker'].includes(e.kind)?'floor':architecture.has(e.kind)?'architecture':shelfKinds.has(e.kind)?'shelf':'furniture';
const cellX=()=>grid.widthMeters/grid.columns,cellY=()=>grid.depthMeters/grid.rows;
const worldX=e=>(e.cx-grid.columns/2)*cellX(),worldZ=e=>(e.cy-grid.rows/2)*cellY();
const clone=value=>JSON.parse(JSON.stringify(value));
const finite=(value,fallback)=>Number.isFinite(Number(value))?Number(value):fallback;
const format=n=>Number(n).toFixed(2);
function toast(message){$('toast').textContent=message;$('toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('visible'),2800);}
function saveLocal(){if(!isAdminPage)return;publisher?.markChanged();try{localStorage.setItem(key,JSON.stringify({baseVersion:publisher?.version??0,entities}));}catch(error){toast('브라우저에 저장할 수 없습니다. 배치 파일을 내려받아 보관해 주세요.');}}
function configureAccess(){
  // Keep the right panel on both admin screens, including building overview.
  $('inspector').hidden=!adminShell;
}
// Match overview 1 (original model scale 1.05) once to existing browser-saved layouts too.
function updateCharacterHeight(){
  if(buildingOverview)return;
  const revision=key+'-height-match-overview1-v1';
  try{if(localStorage.getItem(revision)==='done')return;}catch(error){}
  const person=entities.find(entity=>entity.id==='CH-01');
  if(person)person.height=1.9238133604241214;
  try{localStorage.setItem(key,JSON.stringify({baseVersion:publisher?.version??0,entities}));localStorage.setItem(revision,'done');}catch(error){}
}
function snapshot(){finishObjectNudge();history.push(clone(entities));if(history.length>30)history.shift();}
const gatePassages=new Map();
function removeMesh(id){gatePassages.delete(id);const old=meshById.get(id);if(!old)return false;visibilityBoxes=null;if(old.parent)old.parent.remove(old);if(old===bookNavigator?.getCharacter()){meshById.delete(id);return true;}const kind=old.userData.entityKind,sign=['entranceSign','accessibilityEquipmentSign','sterilizerPromoSign','baegiwonPlaque','wallImageSign','denisLevyPinboard','denisLevyContentSign'].includes(kind),sharedMaterials=new Set(Object.values(factory.materials)),disposed=new Set();old.traverse(node=>{if(node.geometry&&node.geometry!==factory.boxGeometry)node.geometry.dispose();if(kind==='wallGraphic'&&node.material){factory.releaseWallGraphicMaterial(node.material);node.material.dispose();}else if(sign&&node.material){for(const material of Array.isArray(node.material)?node.material:[node.material]){if(disposed.has(material))continue;disposed.add(material);material.map?.dispose();material.emissiveMap?.dispose();material.displacementMap?.dispose();material.dispose();}}else if(kind==='senseViewMagnifier'&&node.material&&!sharedMaterials.has(node.material)&&!disposed.has(node.material)){disposed.add(node.material);node.material.map?.dispose();node.material.dispose();}else if(kind==='displayModel'&&old.userData.proceduralDisplay&&node.material&&!disposed.has(node.material)){disposed.add(node.material);node.material.dispose();}else if((kind==='foreignStudentGuidePoster'||ceilingJoinKinds.has(kind))&&node.material&&!sharedMaterials.has(node.material))node.material.dispose();});meshById.delete(id);if(id==='DENIS-LEVY-PINBOARD')denisLevyPinboard=null;return true;}
function buildingTourSign(entity){
  // This view looks down across the entrance fascia. Pin the sign's upper edge
  // to the ceiling and keep the image lettering in its original proportions.
  const originalHeight=entity.height||.44;
  const formerScale=Math.min(1,Math.max(.01,FREE_CEILING_HEIGHT-.32-(entity.baseLevel||0)-(entity.mountY??2.43))/originalHeight);
  const height=Math.min(originalHeight*formerScale,.4);
  const door=entities.find(item=>item.id==='G-04');
  return {...entity,length:entity.length*formerScale,height,
    faceLength:entity.length*height/originalHeight,
    mountY:FREE_CEILING_HEIGHT-(entity.baseLevel||0)-height,
    buildingTourFasciaBottom:(door?.baseLevel||0)+(door?.height||2.39)};
}
function addMesh(entity){
  const liveCharacter=entity.id==='CH-01'&&bookNavigator?.getCharacter();
  const annex=entity.kind==='curvedLanding'&&entities.find(item=>item.id==='F-NE-ANNEX-FLOOR');
  let renderEntity=annex?{...entity,annexFootprint:{dx:worldX(annex)-worldX(entity),dz:worldZ(annex)-worldZ(entity),length:annex.length,width:annex.width}}:entity;
  if(buildingOverview&&['W-06-BAEGIWON-PLAQUE','W-07-LAW-LIBRARY-SIGN'].includes(entity.id)){
    // Raise the two south-facade plaques only in the building-tour scene.
    // Their saved layout coordinates remain shared with the other views.
    const mountHeight=entity.mountHeight??(entity.kind==='baegiwonPlaque'?.92:0);
    renderEntity={...renderEntity,mountHeight:mountHeight+.2};
  }
  if((buildingOverview||cameraMode==='free')&&entity.id==='G-04-EMBLEM'){
    // Center the split crest against the door height actually rendered in
    // this view. Free exploration extends the door to the ceiling, while the
    // building-overview page uses the saved door height. Do not rely on a
    // persisted D1 baseLevel, which may predate this view-specific correction.
    const door=entities.find(item=>item.id==='G-04'&&item.kind==='automaticDoor');
    if(door){
      const doorBase=door.baseLevel||0;
      const renderedDoorHeight=cameraMode==='free'
        ?Math.max(door.height||2.39,FREE_CEILING_HEIGHT-doorBase)
        :(door.height||2.39);
      renderEntity={...renderEntity,baseLevel:Number((doorBase+(renderedDoorHeight-(entity.height||1.53))/2).toFixed(5))};
    }
  }
  if(cameraMode==='free'&&entity.id==='G-04-SIGN'){
    const west=entities.find(item=>item.id==='W-06'),east=entities.find(item=>item.id==='W-07');
    if(west&&east){
      const westEdge=worldX(west)+west.length/2,eastEdge=worldX(east)-east.length/2;
      const exteriorOffset=((west.width||.13)/2+.018)*grid.rows/grid.depthMeters;
      renderEntity={...renderEntity,
        cx:((westEdge+eastEdge)/2)*grid.columns/grid.widthMeters+grid.columns/2,
        cy:west.cy+exteriorOffset,angle:0,mountY:FREE_CEILING_HEIGHT};
    }
  }
  // Render a single continuous body to the ceiling in free exploration. The
  // layout height is preserved for the overview and the saved editor data.
  const viewEntity=buildingOverview&&entity.kind==='entranceSign'
    ?buildingTourSign(renderEntity)
    :cameraMode==='free'&&ceilingJoinKinds.has(entity.kind)
    ?{...renderEntity,height:Math.max(.01,FREE_CEILING_HEIGHT-(entity.baseLevel||0))}
    :cameraMode==='free'&&entity.id==='SIGN-B01-DESIGNATED-BOOKS'
      ?{...renderEntity,ceilingMounted:true,ceilingY:FREE_CEILING_HEIGHT-(entity.baseLevel||0),
        length:Math.max(.558,entity.length*1.25),height:Math.max(.135,entity.height*1.3)}
      :entity.ceilingMounted
        ?{...renderEntity,ceilingY:FREE_CEILING_HEIGHT-(entity.baseLevel||0)}
      :renderEntity;
  const group=liveCharacter||(['entranceStair','entranceRail'].includes(entity.kind)?createEntranceSteps(entity):factory.create(viewEntity));group.userData.entityId=entity.id;group.userData.entityKind=entity.kind;
  if(entity.freeModeOnly)group.visible=cameraMode==='free';
  syncShelfDetails(group);
  if(liveCharacter){group.visible=true;const scale=(entity.height||1.9238133604241214)/group.userData.sourceHeight;group.scale.setScalar(scale);}
  group.position.set(worldX(viewEntity),viewEntity.baseLevel||0,worldZ(viewEntity));group.rotation.y=-THREE.MathUtils.degToRad(viewEntity.angle||0);
  if(group.userData.passage)gatePassages.set(entity.id,group.userData.passage);
  (liveCharacter?scene:layers[layerFor(entity)]).add(group);meshById.set(entity.id,group);visibilityBoxes=null;
}
function syncShelfDetails(group){
  const free=cameraMode==='free';
  group.userData?.setPhotoDisplay?.(free&&!buildingOverview);
  group.traverse?.(part=>{
    if(part.name==='서가번호 앞면'||part.name==='서가번호 뒷면')part.visible=!free;
  });
}
function updateShelfNumberVisibility(){
  const visible=cameraMode!=='free';
  for(const entity of entities){
    if(entity.freeModeOnly){const group=meshById.get(entity.id);if(group)group.visible=!visible;}
  }
  for(const group of meshById.values())syncShelfDetails(group);
}
function rebuildCeilingHeightArchitecture(){
  for(const entity of entities){
    if(!ceilingJoinKinds.has(entity.kind)&&entity.id!=='SIGN-B01-DESIGNATED-BOOKS'&&entity.id!=='G-04-SIGN'&&entity.id!=='G-04-EMBLEM')continue;
    removeMesh(entity.id);
    addMesh(entity);
  }
  if(selectedId&&entities.some(e=>e.id===selectedId&&(ceilingJoinKinds.has(e.kind)||e.id==='SIGN-B01-DESIGNATED-BOOKS'||e.id==='G-04-SIGN'||e.id==='G-04-EMBLEM')))highlight();
}
function refreshAnnexLanding(){const landing=entities.find(e=>e.id==='F-NE-CURVE-LANDING');if(landing){removeMesh(landing.id);addMesh(landing);highlight();}}
function refreshEntranceSignCeiling(){
  if(cameraMode==='free')for(const door of entities.filter(e=>e.kind==='automaticDoor')){removeMesh(door.id);addMesh(door);}
  rebuildFreeCeiling();
}
function addDenisLevyPinboard(){
  const shelf=entities.find(entity=>entity.id==='S-135');
  const wall=entities.find(entity=>entity.id==='W-11-WEST');
  if(!shelf||!wall)return;
  const group=new THREE.Group();
  group.userData.entityId='DENIS-LEVY-PINBOARD';group.userData.entityKind='denisLevyPinboard';
  const width=1.28,height=.66,depth=.044,frame=.026;
  const walnut=new THREE.MeshStandardMaterial({color:0x49352a,roughness:.72});
  const cork=new THREE.MeshStandardMaterial({color:0xa77c4b,roughness:.96});
  const box=(w,h,d,x,y,z,material)=>{const part=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);part.position.set(x,y,z);part.castShadow=true;part.receiveShadow=true;group.add(part);return part;};
  box(width,height,depth,0,height/2,0,walnut);
  box(width-frame*2,height-frame*2,.006,0,height/2,depth/2+.003,cork);
  const corkCanvas=document.createElement('canvas');corkCanvas.width=768;corkCanvas.height=400;
  const corkCtx=corkCanvas.getContext('2d');corkCtx.fillStyle='#b58b5a';corkCtx.fillRect(0,0,corkCanvas.width,corkCanvas.height);
  let seed=173;
  for(let i=0;i<12500;i++){seed=(seed*9301+49297)%233280;const x=seed/233280*corkCanvas.width;seed=(seed*9301+49297)%233280;const y=seed/233280*corkCanvas.height;const shade=seed%2?'rgba(77,48,24,.11)':'rgba(246,218,174,.15)';corkCtx.fillStyle=shade;corkCtx.beginPath();corkCtx.arc(x,y,seed%3+.4,0,Math.PI*2);corkCtx.fill();}
  const corkTexture=new THREE.CanvasTexture(corkCanvas);corkTexture.colorSpace=THREE.SRGBColorSpace;corkTexture.anisotropy=8;
  const corkFace=new THREE.Mesh(new THREE.PlaneGeometry(width-frame*2,height-frame*2),new THREE.MeshBasicMaterial({map:corkTexture,toneMapped:false}));
  corkFace.position.set(0,height/2,depth/2+.006);group.add(corkFace);
  for(const x of [-width/2+frame/2,width/2-frame/2])box(frame,height,depth+.012,x,height/2,0,walnut);
  for(const y of [frame/2,height-frame/2])box(width,frame,depth+.012,0,y,0,walnut);
  const imageLoader=new THREE.TextureLoader();
  const paperData=[
    {url:'/denis-levy-article-1.webp',x:-.39,y:.385,w:.31,h:.445,angle:-.055,article:true},
    {url:'/denis-levy-article-2.webp',x:-.09,y:.335,w:.31,h:.445,angle:.07,depth:.008},
    {url:'/denis-levy-photo.webp',x:.25,y:.43,w:.42,h:.276,angle:-.045,depth:.016,photo:true},
  ];
  const articleUrl='https://m.imaeil.com/page/view/2021090715341892695';
  for(const item of paperData){
    const imageTexture=imageLoader.load(item.url);imageTexture.colorSpace=THREE.SRGBColorSpace;imageTexture.anisotropy=8;
    const paperBrightness=item.photo?1:1.3;
    const material=new THREE.MeshBasicMaterial({map:imageTexture,color:new THREE.Color(paperBrightness,paperBrightness,paperBrightness),toneMapped:false,side:THREE.DoubleSide});
    const document=new THREE.Group();document.position.set(item.x,item.y,depth/2+.014+(item.depth||0));document.rotation.z=item.angle;group.add(document);
    const backing=new THREE.Mesh(new THREE.PlaneGeometry(item.w+.012,item.h+.012),new THREE.MeshBasicMaterial({color:item.photo?0xf7f4ec:0x51483c,side:THREE.DoubleSide}));
    backing.position.z=-.003;document.add(backing);
    const page=new THREE.Mesh(new THREE.PlaneGeometry(item.w,item.h),material);
    page.renderOrder=4;document.add(page);
    if(item.article){
      page.userData.interactiveDestination={url:articleUrl,title:'매일신문 「대학 도서관을 가다-영남대」 기사 열기 (새 탭)'};
      page.userData.setPhotoHover=(active,strong=false)=>active?material.color.setHex(strong?0xffa33f:0xffd18f):material.color.setRGB(paperBrightness,paperBrightness,paperBrightness);
    }
    if(item.photo){
      const pinMat=new THREE.MeshStandardMaterial({color:0xc79d61,roughness:.42,metalness:.05});
      const head=new THREE.Mesh(new THREE.SphereGeometry(.015,12,8),pinMat);head.position.set(0,item.h/2-.012,.013);document.add(head);
      const stem=new THREE.Mesh(new THREE.CylinderGeometry(.0025,.0025,.016,8),pinMat);stem.position.set(0,item.h/2-.021,.007);stem.rotation.x=Math.PI/2;document.add(stem);
    }
  }
  // The board rests on shelf 135 and tilts back until its top edge nearly meets the north wall.
  const wallSouthFace=worldZ(wall)+(wall.width||.13)/2;
  const lean=THREE.MathUtils.degToRad(10);
  group.position.set(worldX(wall),shelf.height||2.38,wallSouthFace+height*Math.sin(lean)-.015);
  group.rotation.x=-lean;
  group.scale.setScalar(.8);
  scene.add(group);meshById.set('DENIS-LEVY-PINBOARD',group);denisLevyPinboard=group;
}
function addDenisLevyContentSign(){
  const group=factory.createDenisLevyContentSign(entities,worldX,worldZ);
  if(group){scene.add(group);meshById.set(group.userData.entityId,group);}
}
function finishRebuild(){
  for(const entity of entities){
    if(!entity.mountOnId)continue;
    const mount=meshById.get(entity.mountOnId)?.userData.swingLeaf,attached=meshById.get(entity.id);
    if(mount&&attached)mount.attach(attached);
  }
  addDenisLevyPinboard();
  addDenisLevyContentSign();
  rebuildFreeCeiling();
  bookNavigator?.layoutChanged();
  refreshList();
  refreshCounts();
  highlight();
}
function rebuild(){
  for(const id of [...meshById.keys()])removeMesh(id);
  entities.forEach(addMesh);
  finishRebuild();
}
// Keep the search box responsive while the initial 3D meshes are created.
// Editor updates and subsequent layout replacements still rebuild atomically.
async function buildInitialScene(){
  if(adminShell)return rebuild();
  const initial = entities;
  let sliceStart = performance.now();
  for(const entity of initial){
    addMesh(entity);
    if(performance.now()-sliceStart < 10)continue;
    if(globalThis.scheduler?.yield)await globalThis.scheduler.yield();
    else await new Promise(resolve=>setTimeout(resolve,0));
    if(initial!==entities)return; // a newer published layout already rebuilt the scene
    sliceStart=performance.now();
  }
  finishRebuild();
}
function highlight(){if(selectionBox){scene.remove(selectionBox);selectionBox.geometry.dispose();selectionBox.material.dispose();selectionBox=null;}const group=meshById.get(selectedId);if(group){selectionBox=new THREE.BoxHelper(group,0xa8662a);scene.add(selectionBox);}}
function syncTopViewStairs(){const offset=camera.position.clone().sub(controls.target),overhead=cameraMode==='top'&&offset.y>0&&offset.y/offset.length>.94;for(const entity of entities){if(!entity.topViewOnly)continue;const group=meshById.get(entity.id);if(group&&group.visible!==overhead)group.visible=overhead;}if(selectionBox){const group=meshById.get(selectedId);selectionBox.visible=!group?.userData?.topViewOnly||group.visible;}}
function refreshCounts(){$('shelfCount').textContent=entities.filter(e=>e.kind==='shelf').length;$('objectCount').textContent=entities.length;}
function refreshList(){const query=$('objectSearch').value.trim().toLocaleLowerCase(),category=$('objectCategory').value,list=$('objectList');list.replaceChildren();let visible=entities.filter(e=>(category==='all'||layerFor(e)===category)&&(e.name.toLocaleLowerCase().includes(query)||e.id.toLocaleLowerCase().includes(query)));visible.sort((a,b)=>a.id.localeCompare(b.id,'ko',{numeric:true}));for(const entity of visible){const button=document.createElement('button');button.type='button';button.role='option';button.classList.toggle('active',entity.id===selectedId);button.setAttribute('aria-selected',String(entity.id===selectedId));button.textContent=entity.name;const small=document.createElement('small');small.textContent=`${entity.id} · (${format(entity.cx)}, ${format(entity.cy)})`;button.appendChild(small);button.addEventListener('click',()=>select(entity.id,true));list.appendChild(button);}}
function sideNames(angle,perpendicular=false){const rad=THREE.MathUtils.degToRad(angle)+(perpendicular?Math.PI/2:0),x=Math.cos(rad),y=Math.sin(rad);if(Math.abs(x)>=Math.abs(y))return x>=0?['서쪽','동쪽']:['동쪽','서쪽'];return y>=0?['북쪽','남쪽']:['남쪽','북쪽'];}
function updateAnchorLabels(){const angle=finite($('angle').value,0);for(const [id,perpendicular] of [['lengthAnchor',false],['widthAnchor',true]]){const names=sideNames(angle,perpendicular),select=$(id);select.options[1].textContent=`${names[0]} 끝 고정`;select.options[2].textContent=`${names[1]} 끝 고정`;}}
function select(id,focus=false,preserveAnchors=false){finishObjectNudge();const previousId=selectedId,entity=entities.find(e=>e.id===id);selectedId=entity?.id||null;if(adminShell&&(selectedId!==previousId||focus))$('inspector').dispatchEvent(new CustomEvent('admin-selection',{detail:{selected:!!entity}}));$('inspector').classList.toggle('selected',!!entity);$('editFields').hidden=!entity;if(entity){$('objectName').textContent=entity.name;$('objectType').textContent=`${entity.kind} · ${entity.id}`;for(const [field,value] of Object.entries({nameInput:entity.name,gridX:entity.cx,gridY:entity.cy,length:entity.length,width:entity.width,height:entity.height??.7,baseLevel:entity.baseLevel??0,angle:entity.angle||0,opacity:entity.opacity??.43}))$(field).value=value;if(!preserveAnchors){$('lengthAnchor').value='center';$('widthAnchor').value='center';}updateAnchorLabels();$('opacityRow').hidden=!['concreteWall','glassWall','window','partition','curvedWall','curvedGlass','acrylicBarrier','wallGraphic'].includes(entity.kind);updateMetric();if(focus){controls.stopMotion();const previous=controls.target.clone();controls.target.set(worldX(entity),0,worldZ(entity));if(cameraMode==='top')positionTopCamera();else if(cameraMode==='walk')camera.position.set(worldX(entity)+2,1.7,worldZ(entity)+2);else camera.position.add(controls.target.clone().sub(previous));controls.update();}}else{$('objectName').textContent='개체를 선택해 보세요';$('objectType').textContent='서가·가구·벽·시설물을 각각 수정할 수 있습니다.';}highlight();refreshList();}
function updateMetric(){const x=finite($('gridX').value,0)*cellX(),y=finite($('gridY').value,0)*cellY(),z=finite($('baseLevel').value,0);$('metricPosition').textContent=`북서 기준 동쪽 ${format(x)} m · 남쪽 ${format(y)} m · 바닥 기준 높이 ${format(z)} m (격자 1칸: 가로 ${format(cellX())} m · 세로 ${format(cellY())} m)`;}
function applyEdit(){if(!isAdminPage)return;const original=entities.find(e=>e.id===selectedId);if(!original)return;const changed={...original,name:$('nameInput').value.trim()||original.name,cx:finite($('gridX').value,original.cx),cy:finite($('gridY').value,original.cy),length:finite($('length').value,original.length),width:finite($('width').value,original.width),height:finite($('height').value,original.height??.7),baseLevel:Math.max(-10,Math.min(10,finite($('baseLevel').value,original.baseLevel??0))),angle:finite($('angle').value,original.angle||0)};if($('opacityRow').hidden===false)changed.opacity=Math.max(.05,Math.min(1,finite($('opacity').value,original.opacity??.43)));if(changed.length<=0||changed.width<=0||changed.height<0||(changed.height===0&&!['landing','planter'].includes(changed.kind))){toast('규격은 0보다 커야 합니다.');return;}const radians=THREE.MathUtils.degToRad(changed.angle),u=[Math.cos(radians),Math.sin(radians)],v=[-Math.sin(radians),Math.cos(radians)];for(const [anchor,delta,direction] of [[$('lengthAnchor').value,changed.length-original.length,u],[$('widthAnchor').value,changed.width-original.width,v]]){const sign=anchor==='start'?1:anchor==='end'?-1:0;changed.cx+=sign*direction[0]*delta/(2*cellX());changed.cy+=sign*direction[1]*delta/(2*cellY());}changed.cx=Number(changed.cx.toFixed(4));changed.cy=Number(changed.cy.toFixed(4));if(changed.cx< -3||changed.cx>grid.columns+3||changed.cy< -2||changed.cy>grid.rows+2){toast('격자 좌표가 도면의 허용 범위를 벗어났습니다.');return;}snapshot();entities[entities.indexOf(original)]=changed;removeMesh(changed.id);addMesh(changed);if(changed.id==='F-NE-ANNEX-FLOOR')refreshAnnexLanding();if(changed.id==='F-NE-ANNEX-FLOOR')rebuildFreeCeiling();else if(changed.kind==='entranceSign')refreshEntranceSignCeiling();bookNavigator?.layoutChanged();saveLocal();select(changed.id,false,true);toast('개체 배치를 저장했습니다.');}
function finishObjectNudge(){
  if(nudgeInProgress){visibilityBoxes=null;if(selectedId==='F-NE-ANNEX-FLOOR')refreshAnnexLanding();if(selectedId==='F-NE-ANNEX-FLOOR')rebuildFreeCeiling();else if(entities.some(e=>e.id===selectedId&&e.kind==='entranceSign'))refreshEntranceSignCeiling();saveLocal();refreshList();}
  nudgeInProgress=false;editArrowKeys.clear();blockedNudgeKeys.clear();
}
function undoEdit(){
  const restoreId=selectedId;
  finishObjectNudge();
  if(!history.length){toast('되돌릴 이동·편집이 없습니다.');return;}
  entities=history.pop();
  rebuild();
  select(entities.some(entity=>entity.id===restoreId)?restoreId:null);
  saveLocal();
  toast('이전 이동·편집을 되돌렸습니다.');
}
function nudgeSelectedObject(event){
  if(!isAdminPage)return false;
  const entity=entities.find(e=>e.id===selectedId),group=meshById.get(selectedId);
  if(!entity||!group||cameraMode==='walk')return false;
  if(blockedNudgeKeys.has(event.key))return true;
  const step=event.altKey ? .01 : event.shiftKey ? .25 : .05,delta=objectNudge(THREE,camera,event.key,step);
  // Layout editing allows facilities to overlap; only the grid bounds limit movement.
  const dx=delta.x,dz=delta.z;
  const cx=Number((grid.columns/2+(group.position.x+dx)/cellX()).toFixed(5));
  const cy=Number((grid.rows/2+(group.position.z+dz)/cellY()).toFixed(5));
  if(cx< -3||cx>grid.columns+3||cy< -2||cy>grid.rows+2){blockedNudgeKeys.add(event.key);return true;}
  if(!nudgeInProgress){if(entity.kind==='character'){entity.cx=grid.columns/2+group.position.x/cellX();entity.cy=grid.rows/2+group.position.z/cellY();entity.angle=-THREE.MathUtils.radToDeg(group.rotation.y);}snapshot();bookNavigator?.layoutChanged();nudgeInProgress=true;}
  editArrowKeys.add(event.key);entity.cx=cx;entity.cy=cy;
  if(entity.kind==='character')entity.angle=-THREE.MathUtils.radToDeg(group.rotation.y);
  group.position.x+=dx;group.position.z+=dz;
  $('gridX').value=cx;$('gridY').value=cy;updateMetric();if(selectionBox)selectionBox.update();
  return true;
}
function mobileTopView(){return window.matchMedia('(max-width:760px)').matches&&camera.aspect<1;}
function topDistance(){
  const mobile=mobileTopView();
  // Turn the library's long east-west axis vertically on portrait phones.
  const visibleHeight=mobile?Math.max(grid.widthMeters,(grid.depthMeters+8)/camera.aspect):Math.max(grid.depthMeters,grid.widthMeters/camera.aspect);
  return visibleHeight*(mobile?.52:.56)/Math.tan(THREE.MathUtils.degToRad(camera.fov)/2);
}
function positionTopCamera(){
  if(siteGround){
    const bounds=new THREE.Box3().setFromObject(siteGround);
    const size=bounds.getSize(new THREE.Vector3());
    const target=bounds.getCenter(controls.target);target.y=0;
    const height=Math.max(size.z,size.x/camera.aspect);
    camera.position.set(target.x,height*.56/Math.tan(THREE.MathUtils.degToRad(camera.fov)/2),target.z+.02);
    return;
  }
  const mobile=mobileTopView();
  if(mobile)controls.target.set(0,0,2);
  camera.position.set(controls.target.x+(mobile?.02:0),topDistance(),controls.target.z+(mobile?0:.02));
}
function placeMobileSlogan(){
  if(isAdminPage)return;
  const slogan=document.querySelector('.slogan-block');
  const mobile=window.matchMedia('(max-width:760px)').matches;
  const parent=document.querySelector(mobile?'.sidebar-mobile-controls':'.sidebar-scroll');
  if(slogan&&parent&&slogan.parentElement!==parent){if(mobile)parent.append(slogan);else parent.prepend(slogan);}
}
function setMobileMenuExpanded(expanded){
  placeMobileSlogan();
  const sidebar=document.querySelector('.sidebar'),button=$('mobileMenu');
  sidebar.classList.toggle('expanded',expanded);
  if (expanded) sidebar.dispatchEvent(new Event('nebookator:mobile-finder-open'));
  button.setAttribute('aria-expanded',String(expanded));
  button.textContent=expanded?t('mobileClose'):document.body.classList.contains('mobile-following')?t('mobileFind'):t('mobileMenu');
}
function initDesktopSidebarHandle(){
  if (!isAdminPage) {
    window.addEventListener('nebookator:left-sidebar-resize', resize);
    return;
  }
  const handle=$('desktopSidebarHandle'),workspace=document.querySelector('.workspace');
  if(!workspace)return;
  const adminRight=$('adminRightSidebarHandle');
  if(adminRight){
    const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
    const attach=(element,side)=>{
      let drag=null;
      const getWidth=()=>document.querySelector('#inspector').getBoundingClientRect().width;
      const setWidth=value=>{
        const width=clamp(value,220,440);
        workspace.style.setProperty('--admin-right-width',`${width}px`);
        requestAnimationFrame(resize);
      };
      element.addEventListener('pointerdown',event=>{event.preventDefault();element.setPointerCapture(event.pointerId);drag={id:event.pointerId,x:event.clientX,width:getWidth()};document.body.classList.add('sidebar-dragging');});
      element.addEventListener('pointermove',event=>{if(!drag||drag.id!==event.pointerId)return;const delta=event.clientX-drag.x;setWidth(drag.width-delta);});
      const finish=event=>{if(!drag||drag.id!==event.pointerId)return;drag=null;document.body.classList.remove('sidebar-dragging');};
      element.addEventListener('pointerup',finish);element.addEventListener('pointercancel',finish);
      element.addEventListener('keydown',event=>{if(event.key==='Home'){event.preventDefault();setWidth(220);}else if(event.key==='End'){event.preventDefault();setWidth(440);}});
    };
    attach(adminRight,'right');
  }
  if(!handle)return;
  const minWidth=12,expandedWidth=()=>window.matchMedia('(max-width:1150px)').matches?295:350;
  let drag=null,resizeFrame=0;
  const savedWidth=Number(localStorage.getItem('nebookator-sidebar-width'));
  if(Number.isFinite(savedWidth)&&savedWidth>=minWidth){
    const initialWidth=Math.max(minWidth,Math.min(expandedWidth(),savedWidth));
    workspace.style.setProperty('--sidebar-width',`${initialWidth}px`);
    document.body.classList.toggle('sidebar-collapsed',initialWidth<=minWidth+2);
  }
  const updateHandleLabel=()=>{
    const action=document.body.classList.contains('sidebar-collapsed')?'왼쪽 사이드바 펼치기':'왼쪽 사이드바 접기';
    handle.setAttribute('aria-label',action);
    handle.title=`${action} · 가장자리를 끌어 조절`;
  };
  updateHandleLabel();
  const setWidth=value=>{
    const width=Math.max(minWidth,Math.min(expandedWidth(),value));
    workspace.style.setProperty('--sidebar-width',`${width}px`);
    localStorage.setItem('nebookator-sidebar-width',String(width));
    document.body.classList.toggle('sidebar-collapsed',width<=minWidth+2);
    updateHandleLabel();
    handle.setAttribute('aria-valuemax',String(expandedWidth()));
    handle.setAttribute('aria-valuenow',String(Math.round(width)));
    if(!resizeFrame)resizeFrame=requestAnimationFrame(()=>{resizeFrame=0;resize();});
  };
  handle.setAttribute('aria-valuemax',String(expandedWidth()));
  handle.addEventListener('pointerdown',event=>{
    if(window.matchMedia('(max-width:760px)').matches)return;
    event.preventDefault();handle.setPointerCapture(event.pointerId);
    drag={pointerId:event.pointerId,startX:event.clientX,startWidth:document.querySelector('.sidebar').getBoundingClientRect().width,distance:0};
    document.body.classList.add('sidebar-dragging');
  });
  handle.addEventListener('pointermove',event=>{
    if(!drag||drag.pointerId!==event.pointerId)return;
    drag.distance=Math.max(drag.distance,Math.abs(event.clientX-drag.startX));
    setWidth(drag.startWidth+event.clientX-drag.startX);
  });
  const finish=event=>{
    if(!drag||drag.pointerId!==event.pointerId)return;
    const current=document.querySelector('.sidebar').getBoundingClientRect().width;
    const tap=drag.distance<4;
    const startedCollapsed=drag.startWidth<=minWidth+2;
    drag=null;document.body.classList.remove('sidebar-dragging');
    setWidth(tap?(startedCollapsed?expandedWidth():minWidth):(current<expandedWidth()*.52?minWidth:expandedWidth()));
  };
  handle.addEventListener('pointerup',finish);handle.addEventListener('pointercancel',finish);
  handle.addEventListener('keydown',event=>{
    if(event.key==='ArrowLeft'||event.key==='Home'){event.preventDefault();setWidth(minWidth);}
    else if(event.key==='ArrowRight'||event.key==='End'){event.preventDefault();setWidth(expandedWidth());}
    else if(event.key==='Enter'||event.key===' '){event.preventDefault();setWidth(document.body.classList.contains('sidebar-collapsed')?expandedWidth():minWidth);}
  });
  workspace.addEventListener('transitionend',event=>{if(event.propertyName==='grid-template-columns')resize();});
}
function updateMobileSidebar(collapse=false){
  const sidebar=document.querySelector('.sidebar');
  const compact=(cameraMode==='follow'||mobileNavigationActive)&&window.matchMedia('(max-width:760px)').matches;
  const changed=document.body.classList.contains('mobile-following')!==compact;
  document.body.classList.toggle('mobile-following',compact);
  setMobileMenuExpanded(collapse&&compact?false:sidebar.classList.contains('expanded'));
  if(changed)requestAnimationFrame(resize);
}
function setMobileIsoCamera(){
  // Tip the mobile view further overhead and turn so the NW corner sits right of the SE corner.
  const direction=new THREE.Vector3(50,72,25).normalize();
  const right=new THREE.Vector3(direction.z,0,-direction.x).normalize();
  const up=new THREE.Vector3().crossVectors(direction,right).normalize();
  const bounds=new THREE.Box3();
  for(const [id,mesh] of meshById){
    if(id==='CH-01'||!mesh.visible)continue;
    bounds.union(new THREE.Box3().setFromObject(mesh));
  }
  if(bounds.isEmpty())bounds.set(new THREE.Vector3(-grid.widthMeters/2,-1.1,-grid.depthMeters/2),new THREE.Vector3(grid.widthMeters/2,4,grid.depthMeters/2+4));
  const focus=bounds.getCenter(new THREE.Vector3());
  const tanV=Math.tan(THREE.MathUtils.degToRad(camera.fov/2));
  const tanH=tanV*camera.aspect;
  // Reserve the top logo and bottom controls without moving the canvas.
  const marginY=Math.max(.35,1-2*82/Math.max(1,viewport.clientHeight));
  let distance=0;
  for(const x of [bounds.min.x,bounds.max.x])
    for(const y of [bounds.min.y,bounds.max.y])
      for(const z of [bounds.min.z,bounds.max.z]){
        const corner=new THREE.Vector3(x,y,z).sub(focus);
        distance=Math.max(distance,corner.dot(direction)+Math.max(Math.abs(corner.dot(right))/(tanH*.92),Math.abs(corner.dot(up))/(tanV*marginY)));
      }
  // Keep a small leftward shift, then refit the bounds from that exact framing.
  const framingFocus=focus.clone().addScaledVector(right,distance*1.03/1.35*tanH*.035);
  distance=0;
  for(const x of [bounds.min.x,bounds.max.x])
    for(const y of [bounds.min.y,bounds.max.y])
      for(const z of [bounds.min.z,bounds.max.z]){
        const corner=new THREE.Vector3(x,y,z).sub(framingFocus);
        distance=Math.max(distance,corner.dot(direction)+Math.max(Math.abs(corner.dot(right))/(tanH*.92),Math.abs(corner.dot(up))/(tanV*marginY)));
      }
  // Enlarge the mobile overview by 30% from its current framing.
  const framingDistance=distance*1.03/(1.06*1.3);
  controls.target.copy(framingFocus);
  camera.position.copy(framingFocus).addScaledVector(direction,framingDistance);
}
function setIsoCamera(){
  controls.stopMotion();
  if(viewport.clientWidth&&viewport.clientHeight)camera.aspect=viewport.clientWidth/viewport.clientHeight;
  camera.zoom=1;camera.updateProjectionMatrix();
  if(siteGround){
    const bounds=new THREE.Box3().setFromObject(siteGround);
    const focus=bounds.getCenter(controls.target);focus.y=0;
    const direction=new THREE.Vector3(37,46,38).normalize();
    const right=new THREE.Vector3(direction.z,0,-direction.x).normalize();
    const up=new THREE.Vector3().crossVectors(direction,right);
    const tanV=Math.tan(THREE.MathUtils.degToRad(camera.fov)/2);
    const tanH=tanV*camera.aspect;
    let distance=0;
    for(const x of [bounds.min.x,bounds.max.x])
      for(const y of [bounds.min.y,4])
        for(const z of [bounds.min.z,bounds.max.z]){
          const offset=new THREE.Vector3(x,y,z).sub(focus);
          distance=Math.max(distance,offset.dot(direction)+Math.max(Math.abs(offset.dot(right))/(tanH*.88),Math.abs(offset.dot(up))/(tanV*.85)));
        }
    // The building tour has its own expanded site plate. Bring it closer so
    // the initial overview fills the viewport while retaining a narrow margin.
    const framingScale=buildingOverview ? (.9/1.3) : 1;
    camera.position.copy(focus).addScaledVector(direction,distance*framingScale);
    return;
  }
  if(window.matchMedia('(max-width:760px)').matches){setMobileIsoCamera();return;}
  const direction=new THREE.Vector3(37,31,38).normalize();
  const right=new THREE.Vector3(direction.z,0,-direction.x).normalize();
  const up=new THREE.Vector3().crossVectors(direction,right).normalize();
  // Retain the desktop home distance originally framed with a square aspect.
  // Narrow viewports still get extra clearance; wide ones never zoom in on reset.
  const tanV=Math.tan(THREE.MathUtils.degToRad(camera.fov/2)),tanH=tanV*Math.min(camera.aspect,1);
  // Keep the entrance in frame while the enlarged overview favors the building.
  // The oblique camera projects the south entrance toward screen left; aiming
  // at its Z position alone shifted the library mass to screen right.
  // Raise the look target slightly so the initial overview sits lower in its frame.
  const focus=new THREE.Vector3(7,2.05,6.5);
  let distance=0;
  for(const x of [-grid.widthMeters/2-.2,grid.widthMeters/2+.2])
    for(const y of [-1.05,4])
      for(const z of [-grid.depthMeters/2-.2,grid.depthMeters/2+4.0]){
        const corner=new THREE.Vector3(x,y,z).sub(focus);
        distance=Math.max(distance,corner.dot(direction)+Math.max(Math.abs(corner.dot(right))/(tanH*.92),Math.abs(corner.dot(up))/(tanV*.92)));
      }
  distance*=.98*Math.pow(.95,5)*.84;
  // The old extra zoom shrank the calculated fit and cut off the bottom step.
  // Protect its actual lower edge with a margin at every viewport aspect ratio.
  const stair=entities.find(entity=>entity.id==='G-04-STEPS');
  if(stair){
    for(const side of [-1,1]){
      const bottom=new THREE.Vector3(worldX(stair)+side*stair.length/2,-(stair.height||1.05)-.02,worldZ(stair)+3.56).sub(focus);
      distance=Math.max(distance,bottom.dot(direction)+Math.max(Math.abs(bottom.dot(up))/(tanV*.90),Math.abs(bottom.dot(right))/(tanH*.90)));
    }
  }
  // Leave breathing room around the entrance steps and the character above them.
  // Enlarge the desktop overview by 10% from its current framing.
  distance*=1.12/(1.4*1.1);
  controls.target.copy(focus);
  camera.position.copy(focus).addScaledVector(direction,distance);
}
function finishOrbitTour(){
  if(!orbitTour)return;
  const tour=orbitTour;orbitTour=null;controls.enabled=tour.controlsEnabled;
  controls.target.copy(tour.startTarget);camera.position.copy(tour.startPosition);camera.quaternion.copy(tour.startQuaternion);
  controls.update();
}
function startOrbitTour(){
  if(orbitTour)return;
  if(cameraMode!=='iso'){
    const navigating=bookNavigator?.isNavigating();
    setCamera('iso');
    if(navigating)bookNavigator?.revealCharacter();else bookNavigator?.hideCharacter();
  }
  controls.stopMotion();controls.update();
  const bounds=new THREE.Box3();
  for(const [id,mesh] of meshById){if(id==='CH-01'||!mesh.visible)continue;bounds.union(new THREE.Box3().setFromObject(mesh));}
  const orbitTarget=bounds.isEmpty()?controls.target.clone():bounds.getCenter(new THREE.Vector3());
  orbitTour={elapsed:0,duration:5,paused:false,startPosition:camera.position.clone(),startTarget:controls.target.clone(),orbitTarget,startQuaternion:camera.quaternion.clone(),controlsEnabled:controls.enabled};
  controls.enabled=false;
}
function updateOrbitTour(dt){
  if(!orbitTour||orbitTour.paused)return;
  const tour=orbitTour;
  tour.elapsed=Math.min(tour.duration,tour.elapsed+dt);
  const progress=tour.elapsed/tour.duration;
  // Ease in and out across one full turn. Desktop dips close to horizontal
  // briefly, then climbs for the rest of the orbit; mobile keeps its slower arc.
  const eased=progress-.25*Math.sin(Math.PI*2*progress)/(Math.PI*2);
  const angle=Math.PI*2*eased;
  const baseOffset=tour.startPosition.clone().sub(tour.startTarget);
  const offset=baseOffset.clone().applyAxisAngle(new THREE.Vector3(0,1,0),angle);
  const smooth=value=>value*value*(3-2*value);
  const rise=value=>smooth(1-Math.pow(1-value,3));
  const mobile=window.matchMedia('(max-width:760px)').matches;
  let heightScale;
  if(mobile){
    const descentEnd=.66;
    heightScale=progress<=descentEnd
      ?1-.92*smooth(progress/descentEnd)
      :.08+.92*smooth((progress-descentEnd)/(1-descentEnd));
  }else{
    const descentEnd=.32;
    heightScale=progress<descentEnd
      ?1-.92*smooth(progress/descentEnd)
      :.08+.92*rise((progress-descentEnd)/(1-descentEnd));
  }
  // Keep more of the library in frame as the camera moves around it. The
  // desktop orbit needs extra clearance because its long axis rotates upright.
  const zoomAmplitude=mobile ? .08 : .3;
  const zoomScale=1+zoomAmplitude*Math.pow(Math.sin(Math.PI*progress),.55);
  offset.x*=zoomScale;offset.z*=zoomScale;
  offset.y=baseOffset.y*heightScale;
  const centerIn=smooth(Math.min(1,progress/.1));
  const centerOut=1-smooth(Math.max(0,(progress-.9)/.1));
  const targetBlend=centerIn*centerOut;
  const currentTarget=tour.startTarget.clone().lerp(tour.orbitTarget,targetBlend);
  controls.target.copy(currentTarget);
  camera.position.copy(currentTarget).add(offset);
  camera.lookAt(currentTarget);
  if(progress>=1)finishOrbitTour();
}
function freeWalkClear(x,z){
  return [[0,0],[.19,0],[-.19,0],[0,.19],[0,-.19]].every(([dx,dz])=>!blocked(x+dx,z+dz));
}
function manualGateClear(x,z) {
  for(const gate of gatePassages.values()){
    if(!gate.canTravel(camera.position.x,camera.position.z,x,z,.19,true))return false;
  }
  return true;
}
function updateGates(dt) {
  // The camera is a pedestrian only in first person. An orbit or zoom must
  // never trigger a gate, even if the camera flies right through the lane.
  const person=bookNavigator?.getCharacter();
  const walker=cameraMode==='free'||cameraMode==='walk' ? camera.position
    : person?.visible ? person.position : null;
  let motion=null;
  for(const gate of gatePassages.values())motion=gate.update(walker,dt)||motion;
  updateGateMotor(motion);
}
const doorInteractionRange=2.5;
const hingedPartitionDoorIds=new Set(['F-334','F-338']);
function isOpenableDoor(entity){return !!entity&&(['glassDoor','automaticDoor'].includes(entity.kind)||hingedPartitionDoorIds.has(entity.id));}
function openNearbyDoor(id){
  if(cameraMode!=='free')return false;
  const group=meshById.get(id),entity=entities.find(e=>e.id===id);
  if(!group||!isOpenableDoor(entity))return false;
  const distance=Math.hypot(camera.position.x-group.position.x,camera.position.z-group.position.z);
  if(distance>doorInteractionRange)return false;
  if(entity.kind==='automaticDoor'){manualDoorHold=2;return true;}
  if(group.userData.hingedPartitionDoor){group.userData.doorTarget=group.userData.doorTarget>.5?0:1;return true;}
  const local=group.worldToLocal(camera.position.clone());
  group.userData.doorSide=local.z<0?-1:1;
  group.userData.doorHold=4;
  return true;
}
function updateInteriorDoors(dt){
  let promptId=null;
  for(const entity of entities){
    if(entity.kind!=='glassDoor'&&!hingedPartitionDoorIds.has(entity.id))continue;
    const group=meshById.get(entity.id),leaf=group?.userData.swingLeaf;
    if(!leaf)continue;
    const distance=Math.hypot(camera.position.x-group.position.x,camera.position.z-group.position.z);
    const near=cameraMode==='free'&&distance<.9;
    const hinged=!!group.userData.hingedPartitionDoor;
    if(!hinged){
      group.userData.doorHold=Math.max(0,group.userData.doorHold-dt);
      if(near&&group.userData.doorOpenAmount>.3)group.userData.doorHold=Math.max(.25,group.userData.doorHold);
    }
    const target=hinged?(group.userData.doorTarget||0):(group.userData.doorHold>0?1:0);
    group.userData.doorOpenAmount=THREE.MathUtils.damp(group.userData.doorOpenAmount,target,7,dt);
    leaf.rotation.y=hinged
      ?group.userData.doorSwingSign*group.userData.doorOpenAmount*Math.PI/2
      :group.userData.doorSide*group.userData.doorSwingSign*group.userData.doorOpenAmount*Math.PI*.52;
    if(cameraMode==='free'&&distance<1.5&&target===0&&!promptId){
      const toDoor=new THREE.Vector3(group.position.x-camera.position.x,0,group.position.z-camera.position.z).normalize();
      if(toDoor.dot(new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw)))>.45)promptId=entity.id;
    }
  }
    if(promptId&&promptId!==lastDoorPromptId)toast(t(hingedPartitionDoorIds.has(promptId)?(isAdminPage?'freeDoorToggleHintAdmin':'freeDoorToggleHint'):(isAdminPage?'freeDoorHintAdmin':'freeDoorHint')));
  lastDoorPromptId=promptId;
}
function freeExploreStart(){
  const gate=entities.find(e=>e.id==='F-GATE');
  const x=gate?worldX(gate):9.52,z=gate?worldZ(gate):8.32;
  // Start in the left entrance lane on the approach side of the southeast
  // turnstile, facing north into the library.
  for(const dx of [-.55,-.35,-.75])for(const dz of [.85,1.05,.65])
    if(freeWalkClear(x+dx,z+dz))return new THREE.Vector3(x+dx,1.65,z+dz);
  return new THREE.Vector3(x-.55,1.65,z+.85);
}
const freeLocationHistory=[];
let freeLocationGatePose=null;
const freeLocationNames={gate:'출입 게이트',human:'인권자료실',desk:'열람데스크',denis:'데니스레비'};
function closeFreeLocationMenu(){
  const menu=$('freeLocationMenu'),toggle=$('freeLocationToggle');
  if(menu)menu.hidden=true;
  if(toggle)toggle.setAttribute('aria-expanded','false');
}
function updateFreeLocationControl(){
  const control=$('freeLocationControl');
  if(!control)return;
  control.hidden=cameraMode!=='free';
  if(control.hidden)closeFreeLocationMenu();
  const back=control.querySelector('[data-free-location="back"]');
  if(back)back.disabled=!freeLocationHistory.length;
}
function freeLocationPose(id){
  if(id==='gate')return freeLocationGatePose?{position:freeLocationGatePose.position.clone(),yaw:freeLocationGatePose.yaw,pitch:freeLocationGatePose.pitch}:{position:freeExploreStart(),yaw:0,pitch:0};
  if(id==='human'){
    const position=new THREE.Vector3((4-.5-grid.columns/2)*cellX(),1.65,(23-.5-grid.rows/2)*cellY());
    return {position,yaw:Math.PI,pitch:0};
  }
  if(id==='desk'||id==='denis'){
    const cx=id==='desk'?52:50,cy=id==='desk'?35:20;
    // Use the center of the numbered grid cell shown by the admin floor picker.
    const position=new THREE.Vector3((cx-.5-grid.columns/2)*cellX(),1.65,(cy-.5-grid.rows/2)*cellY());
    return {position,yaw:id==='desk'?-Math.PI/2:0,pitch:0};
  }
  return null;
}
function applyFreeLocationPose(pose){
  keys.clear();wheelMoveRemaining=0;walkDrag=null;pointerStart=null;
  if(document.pointerLockElement===renderer.domElement)document.exitPointerLock();
  camera.position.copy(pose.position);yaw=pose.yaw;pitch=pose.pitch;
  camera.rotation.order='YXZ';camera.rotation.set(pitch,yaw,0);
  const character=bookNavigator?.getCharacter();
  if(character){character.position.set(camera.position.x,0,camera.position.z);character.rotation.y=yaw;}
  firstPersonFeet.position.set(camera.position.x,camera.position.y-1.65,camera.position.z);
  firstPersonFeet.rotation.y=yaw;
  previousFreeFootPosition=new THREE.Vector3(camera.position.x,0,camera.position.z);
  freeTravelSinceStep=0;previousStepPhase=null;
}
function goToFreeLocation(id){
  if(cameraMode!=='free')return;
  if(id==='back'){
    while(freeLocationHistory.length){
      const previous=freeLocationHistory.pop();
      applyFreeLocationPose(previous);updateFreeLocationControl();closeFreeLocationMenu();toast('이전 위치로 돌아왔습니다.');return;
    }
    updateFreeLocationControl();toast('더 이전 위치가 없습니다.');return;
  }
  const pose=freeLocationPose(id);
  if(!pose||(id!=='gate'&&!freeWalkClear(pose.position.x,pose.position.z))){toast('이 위치로 이동할 수 없습니다.');return;}
  freeLocationHistory.push({position:camera.position.clone(),yaw,pitch});
  applyFreeLocationPose(pose);updateFreeLocationControl();closeFreeLocationMenu();
  toast(`${freeLocationNames[id]} 시점으로 이동했습니다.`);
}
function initFreeLocationControl(){
  const control=$('freeLocationControl'),toggle=$('freeLocationToggle'),menu=$('freeLocationMenu');
  if(!control||!toggle||!menu)return;
  toggle.addEventListener('click',()=>{
    menu.hidden=!menu.hidden;toggle.setAttribute('aria-expanded',String(!menu.hidden));
    if(!menu.hidden)menu.querySelector('button:not(:disabled)')?.focus({preventScroll:true});
  });
  menu.addEventListener('click',event=>{
    const button=event.target.closest('[data-free-location]');
    if(button&&!button.disabled){goToFreeLocation(button.dataset.freeLocation);toggle.focus({preventScroll:true});}
  });
  document.addEventListener('pointerdown',event=>{if(!control.contains(event.target))closeFreeLocationMenu();});
  updateFreeLocationControl();
}
function freeCameraSnapshot(){
  return {at:Date.now(),position:camera.position.toArray(),yaw,pitch,fov:camera.fov,zoom:camera.zoom};
}
function consumeCameraSnapshot(storageKey){
  try{
    const saved=JSON.parse(sessionStorage.getItem(storageKey)||'null');
    sessionStorage.removeItem(storageKey);
    return saved;
  }catch{return null;}
}
function applyFreeCameraSnapshot(saved){
  if(!saved||!Number.isFinite(saved.at)||Date.now()-saved.at>30*60*1000||Date.now()<saved.at||
    !Array.isArray(saved.position)||saved.position.length!==3||
    !saved.position.every(v=>Number.isFinite(v)&&Math.abs(v)<200)||
    !Number.isFinite(saved.yaw)||!Number.isFinite(saved.pitch)||saved.pitch< -1.4||saved.pitch>1.15||
    !Number.isFinite(saved.fov)||saved.fov<25||saved.fov>100||
    (saved.zoom!==undefined&&(!Number.isFinite(saved.zoom)||saved.zoom<.25||saved.zoom>4)))return false;
  setCamera('free');
  camera.position.fromArray(saved.position);
  yaw=saved.yaw;pitch=saved.pitch;
  camera.fov=saved.fov;camera.zoom=Number.isFinite(saved.zoom)?saved.zoom:1;
  camera.updateProjectionMatrix();
  camera.rotation.order='YXZ';camera.rotation.set(pitch,yaw,0);
  return true;
}
function restoreAdminFreeCamera(){
  return isAdminPage&&applyFreeCameraSnapshot(consumeCameraSnapshot(adminCameraHandoffKey));
}
function restoreReloadedFreeCamera(){
  const saved=consumeCameraSnapshot(freeCameraReloadKey);
  const navigation=performance.getEntriesByType?.('navigation')?.[0];
  if(navigation?.type!=='reload'&&performance.navigation?.type!==1)return false;
  return applyFreeCameraSnapshot(saved);
}
function saveFreeCameraForReload(){
  try{
    if(cameraMode==='free')sessionStorage.setItem(freeCameraReloadKey,JSON.stringify(freeCameraSnapshot()));
    else sessionStorage.removeItem(freeCameraReloadKey);
  }catch{/* Reload still works with the default view if storage is unavailable. */}
}
function setCamera(mode,{keepOverview=false}={}){if(orbitTour){orbitTour=null;controls.enabled=true;}finishObjectNudge();
  if(mode!=='free'||cameraMode!=='free')freeMouseLookArmed=false;
  if(mode==='free'&&cameraMode==='free'&&freeLocationGatePose)return;
  viewport.dataset.camera=mode;
  scene.background.setStyle(getComputedStyle(viewport).backgroundColor);
  if(mode!=='free'&&document.pointerLockElement===renderer.domElement)document.exitPointerLock();
  if(fixedViewMode&&fixedViewMode!==mode){fixedViewMode=null;updateFixedViewButtons();}
  const previousMode=cameraMode,walkingCharacter=bookNavigator?.getCharacter();
  if(mode==='free'&&previousMode!=='free')freeLocationHistory.length=0;
  if(previousMode==='free'&&mode!=='free')try{sessionStorage.removeItem(freeCameraReloadKey);}catch{}
  if(mode==='free'&&previousMode!=='free')bookNavigator?.enterFreeExplore();
  const freeStart=mode==='free'?freeExploreStart():null;
  if(!['follow','walk'].includes(mode)&&!bookNavigator?.isNavigating())mobileNavigationActive=false;
  if(previousMode==='walk'&&mode!=='walk'&&walkingCharacter&&!bookNavigator?.isNavigating()){walkingCharacter.position.set(camera.position.x,0,camera.position.z);walkingCharacter.rotation.y=yaw;walkingCharacter.visible=true;}
  cameraMode=mode;if((previousMode==='free')!==(mode==='free'))rebuildCeilingHeightArchitecture();if(freeCeiling)freeCeiling.visible=mode==='free';updateShelfNumberVisibility();updateFreeLocationControl();followIntroActive=mode==='follow'&&keepOverview;keys.clear();walkDrag=null;lastAdminDoorTap=null;wheelMoveRemaining=0;thirdPersonReady=false;followOrbiting=false;followManualUntil=0;followManualBlend=0;followPreferredOffset=null;followAvoidanceOffset=null;followAvoidanceTimer=0;followClearTime=0;followEntranceHold=null;arrivalFocus=null;controls.enabled=mode!=='walk'&&mode!=='free';
  controls.stopMotion();
  if(camera.fov!==39){camera.fov=39;camera.updateProjectionMatrix();}
  updateMobileSidebar(mode==='follow'||mobileNavigationActive);
  document.querySelectorAll('.canvas-view-controls [data-view],.canvas-view-controls [data-building-toggle],.finder-view-grid [data-view]').forEach(button=>{
    const active=buildingOverview&&button.closest('.canvas-view-controls')?button.hasAttribute('data-building-toggle'):button.dataset.view===mode;
    button.classList.toggle('active',active);
    if(['follow','walk','free'].includes(button.dataset.view))button.setAttribute('aria-pressed',String(active));
  });
  $('walkPad').hidden=mode!=='walk'&&mode!=='free';
  document.querySelectorAll('.finder-controls-disclosure').forEach(menu=>{menu.hidden=false;});
  const viewTitle=$('viewTitle');if(viewTitle)viewTitle.textContent=t(mode);
  if(mode==='free'){
    camera.position.copy(freeStart);
    yaw=0;pitch=0;
    freeLocationGatePose={position:camera.position.clone(),yaw,pitch};
    camera.fov=window.matchMedia('(max-width:760px)').matches?65:58;camera.updateProjectionMatrix();
    camera.rotation.order='YXZ';camera.rotation.set(0,yaw,0);
    if(walkingCharacter){walkingCharacter.visible=false;walkingCharacter.position.set(camera.position.x,0,camera.position.z);walkingCharacter.rotation.y=yaw;}
    if(window.matchMedia('(max-width:760px)').matches)setMobileMenuExpanded(false);
    renderer.domElement.focus({preventScroll:true});
    toast(t(isAdminPage?'freeHintAdmin':window.matchMedia('(max-width:760px)').matches?'freeHintMobile':'freeHint'));
    return;
  }
  if(mode==='walk'){camera.fov=window.matchMedia('(max-width:760px)').matches?65:58;camera.updateProjectionMatrix();const character=bookNavigator?.getCharacter(),person=entities.find(e=>e.id==='CH-01');camera.position.set(character?.position.x??(person?worldX(person):0),1.65,character?.position.z??(person?worldZ(person):11));yaw=character?.rotation.y??-THREE.MathUtils.degToRad(person?.angle||0);pitch=0;if(character)character.visible=false;camera.rotation.order='YXZ';camera.rotation.set(0,yaw,0);return;}
  if(mode==='follow'){if(!followIntroActive)followCharacter(0,true);return;}
  controls.maxPolarAngle=Math.PI*.495;
  if(mode==='top'){controls.target.set(0,0,0);positionTopCamera();controls.maxPolarAngle=Math.PI/2;}
  else setIsoCamera();controls.update();
}
window.addEventListener('nebookator-language-change',()=>{
  const viewTitle=$('viewTitle');if(viewTitle)viewTitle.textContent=t(cameraMode);
  setMobileMenuExpanded(document.querySelector('.sidebar')?.classList.contains('expanded'));
});
const viewBlockerKinds=new Set(['shelf','displayShelf','newspaper','concreteWall','partition','column','cabinet','desk','workstation','copier']);
function cameraVisibilityBoxes(){
  if(visibilityBoxes)return visibilityBoxes;
  visibilityBoxes=entities.filter(e=>viewBlockerKinds.has(e.kind)).map(e=>{
    const mesh=meshById.get(e.id);
    return mesh?.visible&&mesh.parent?.visible?{id:e.id,box:new THREE.Box3().setFromObject(mesh)}:null;
  }).filter(item=>item&&!item.box.isEmpty());
  return visibilityBoxes;
}
function cameraLineClear(from,to,skipId){
  const span=to.clone().sub(from),distance=span.length();
  if(distance<.01)return true;
  const ray=new THREE.Ray(from,span.divideScalar(distance)),hit=new THREE.Vector3();
  return cameraVisibilityBoxes().every(({id,box})=>id===skipId||(!box.containsPoint(from)&&(!ray.intersectBox(box,hit)||from.distanceTo(hit)>=distance-.12)));
}
function cameraInCorridor(position,character){
  if(position.distanceTo(character.position)<1.3)return false;
  // The entrance camera can remain outside while the guide crosses the door.
  // An elevated camera may also pass over a shelf without occupying its aisle.
  const cameraInside=Math.abs(position.x)<grid.widthMeters/2&&Math.abs(position.z)<grid.depthMeters/2;
  return position.y>4.5||!cameraInside||!blocked(position.x,position.z);
}
function characterRear(character){
  return new THREE.Vector3(0,0,1).applyQuaternion(character.quaternion).setY(0).normalize();
}
function behindCharacter(position,character){
  const horizontal=position.clone().sub(character.position).setY(0);
  return horizontal.lengthSq()>.1&&horizontal.normalize().dot(characterRear(character))>=.28;
}
function constrainRearOffset(offset,character){
  const radial=offset.clone().setY(0),length=radial.length(),rear=characterRear(character);
  if(length<.5){
    // Keep a rear direction even directly overhead, without zooming out.
    const distance=offset.length();
    return offset.copy(rear.multiplyScalar(.55).setY(offset.y)).setLength(distance);
  }
  if(radial.divideScalar(length).dot(rear)>=.28)return offset;
  const side=Math.sign(rear.z*radial.x-rear.x*radial.z)||1;
  rear.applyAxisAngle(THREE.Object3D.DEFAULT_UP,side*Math.acos(.28));
  return offset.set(rear.x*length,offset.y,rear.z*length);
}
function followCameraVisible(position,character){
  return behindCharacter(position,character)&&cameraInCorridor(position,character)&&[.85,1.55].every(y=>cameraLineClear(position,character.position.clone().add(new THREE.Vector3(0,y,0))));
}
function chooseFollowCameraOffset(target,preferred,current,character){
  if(followCameraVisible(target.clone().add(preferred),character))return preferred.clone();
  if(current.length()>=controls.minDistance-1e-6&&followCameraVisible(target.clone().add(current),character))return current.clone();
  const radial=characterRear(character),height=Math.max(1.6,preferred.y);
  // Rise above the obstruction on the same trailing side before changing aisles.
  for(const angle of [0,-.3,.3])for(const lift of [5.5,7]){
    const airborne=radial.clone().multiplyScalar(5.5).applyAxisAngle(THREE.Object3D.DEFAULT_UP,angle);
    airborne.y=lift;
    if(followCameraVisible(target.clone().add(airborne),character))return airborne;
  }
  const candidates=[current.clone()];
  for(const angle of [0,-.3,.3,-.6,.6,-.9,.9,-1.2,1.2]){
    for(const radius of [2.4,4.2,6.2])for(const rise of [0,1.25]){
      const candidate=radial.clone().multiplyScalar(radius).applyAxisAngle(THREE.Object3D.DEFAULT_UP,angle);
      candidate.y=height+rise;candidates.push(candidate);
    }
  }
  let best=null,bestScore=-Infinity,fallback=null;
  const previousAvoidance=followAvoidanceOffset;
  for(const offset of candidates){
    const position=target.clone().add(offset);
    if(!cameraInCorridor(position,character)||!behindCharacter(position,character))continue;
    fallback??=offset;
    const visible=[.45,1.1,1.65].filter(y=>cameraLineClear(position,character.position.clone().add(new THREE.Vector3(0,y,0)))).length;
    if(!visible)continue;
    const distance=position.distanceTo(camera.position);
    const horizontal=Math.hypot(offset.x,offset.z);
    // Keep a viable aisle-side viewpoint instead of alternating sides at each obstruction.
    const continuity=previousAvoidance?offset.distanceTo(previousAvoidance)*1.5:0;
    const score=visible*30-distance*.65-offset.distanceTo(preferred)*.35-Math.max(0,2.8-horizontal)*8-continuity;
    if(score>bestScore){best=offset;bestScore=score;}
  }
  return best||fallback||radial.clone().multiplyScalar(2.4).setY(height+1.25);
}
function arrivalViewOffset(character,point,shelfId){
  const chest=character.position.clone().add(new THREE.Vector3(0,1.1,0));
  const focus=chest.clone().lerp(point,.47);
  const outward=character.position.clone().sub(point).setY(0);
  if(outward.lengthSq()<.04)outward.copy(camera.position).sub(character.position).setY(0);
  if(outward.lengthSq()<.04)outward.set(0,0,1);
  outward.normalize();
  const along=new THREE.Vector3(-outward.z,0,outward.x);
  const candidates=[camera.position.clone()];
  for(const side of [-1,1])for(const length of [1.2,1.8,2.7])for(const depth of [.5,.75]){
    candidates.push(character.position.clone().addScaledVector(along,side*length).addScaledVector(outward,depth).add(new THREE.Vector3(0,length<2?2.5:3.1,0)));
  }
  for(const side of [-1,1])candidates.push(character.position.clone().addScaledVector(outward,1.5).addScaledVector(along,side*.9).add(new THREE.Vector3(0,3.2,0)));
  candidates.push(character.position.clone().addScaledVector(outward,.4).addScaledVector(along,1.4).add(new THREE.Vector3(0,4.4,0)));
  candidates.push(character.position.clone().addScaledVector(outward,.4).addScaledVector(along,-1.4).add(new THREE.Vector3(0,4.4,0)));
  const probe=new THREE.PerspectiveCamera(window.matchMedia('(max-width:760px)').matches?47:44,camera.aspect,.05,180);
  let best=null,bestScore=-Infinity;
  for(const candidate of candidates){
    const rearward=candidate.clone().sub(character.position).setY(0);
    if(!cameraInCorridor(candidate,character)||rearward.lengthSq()<.1||rearward.normalize().dot(outward)<.28)continue;
    probe.position.copy(candidate);probe.lookAt(focus);probe.updateMatrixWorld();
    const samples=[chest,character.position.clone().add(new THREE.Vector3(0,.4,0)),character.position.clone().add(new THREE.Vector3(0,1.7,0))];
    const visible=samples.filter(sample=>cameraLineClear(candidate,sample)).length;
    if(!visible)continue;
    const cellVisible=cameraLineClear(candidate,point,shelfId);
    const framing=[...samples,point].map(sample=>sample.clone().project(probe));
    const edge=Math.max(...framing.map(p=>Math.max(Math.abs(p.x),Math.abs(p.y))));
    const score=visible*5+(cellVisible?10:0)-Math.max(0,edge-.75)*16-candidate.distanceTo(camera.position)*.3;
    if(score>bestScore){bestScore=score;best=candidate;}
  }
  return (best||character.position.clone().addScaledVector(outward,1.6).add(new THREE.Vector3(0,3.2,0))).sub(focus);
}
function smoothOrbitOffset(offset,destination,dt,rate){
  const amount=1-Math.exp(-rate*dt);
  const from=Math.atan2(offset.x,offset.z),to=Math.atan2(destination.x,destination.z);
  const turn=Math.atan2(Math.sin(to-from),Math.cos(to-from));
  const angle=from+THREE.MathUtils.clamp(turn*amount,-2.6*dt,2.6*dt);
  // OrbitControls limits the 3D distance. A second limit on the horizontal
  // radius would undo a close zoom as soon as automatic follow resumes.
  const radius=THREE.MathUtils.lerp(Math.hypot(offset.x,offset.z),Math.hypot(destination.x,destination.z),amount);
  offset.set(Math.sin(angle)*radius,THREE.MathUtils.lerp(offset.y,destination.y,amount),Math.cos(angle)*radius);
  return offset;
}
function holdEntranceFollow(){
  if(cameraMode!=='follow')return;
  const character=bookNavigator?.getCharacter(),door=entities.find(e=>e.id==='G-04');
  if(!character||!door)return;
  // The book route starts on the last stair tread. Keep the original rear
  // framing until the guide is inside the door, regardless of the short
  // walkable-grid connector or a one-frame visibility change at the landing.
  followIntroActive=false;
  followCharacter(0,true);
  const stair=entities.find(e=>e.id==='G-04-STEPS');
  const inward=new THREE.Vector3(0,0,-1).applyAxisAngle(THREE.Object3D.DEFAULT_UP,-THREE.MathUtils.degToRad(stair?.angle||0));
  followEntranceHold={door:new THREE.Vector3(worldX(door),0,worldZ(door)),inward,offset:characterRear(character).multiplyScalar(6.2).setY(1.45)};
  followPreferredOffset=followEntranceHold.offset.clone();
  followAvoidanceOffset=null;followAvoidanceTimer=0;followClearTime=0;
  followYaw=character.rotation.y;
}
function followCharacter(dt=0,force=false){
  const character=bookNavigator?.getCharacter();if(!character)return;
  // Let the final glide finish even if the usual follow delay has elapsed.
  const manualHold=followOrbiting||controls.isGliding||performance.now()<followManualUntil;
  followManualBlend=manualHold?1:Math.max(0,followManualBlend-dt/2.4);
  if(followEntranceHold){
    if(!bookNavigator?.isNavigating()||character.position.clone().sub(followEntranceHold.door).dot(followEntranceHold.inward)>.65)
      followEntranceHold=null;
  }
  // Apply the input before framing so a rapid zoom never uses last frame's height.
  if(force||!thirdPersonReady)controls.stopMotion();
  else if(manualHold)controls.advance(dt);
  const focusHeight=followFocusHeight(force||!thirdPersonReady ? Infinity : controls.getDistance());
  const target=character.position.clone().add(new THREE.Vector3(0,focusHeight,0));
  if(arrivalFocus){
    const amount=1-Math.exp(-3*dt);
    arrivalFocus.weight+=(arrivalFocus.goal-arrivalFocus.weight)*amount;
    target.lerp(arrivalFocus.point,.47*arrivalFocus.weight);
    if(arrivalFocus.goal===0&&arrivalFocus.weight<.005)arrivalFocus=null;
  }
  const arrivalWeight=arrivalFocus?.weight??0;
  const arrivalFov=39+(window.matchMedia('(max-width:760px)').matches?8:5)*arrivalWeight;
  if(Math.abs(camera.fov-arrivalFov)>.01){camera.fov=arrivalFov;camera.updateProjectionMatrix();}
  if(force||!thirdPersonReady){
    const forward=new THREE.Vector3(0,0,-1).applyQuaternion(character.quaternion).normalize();
    camera.position.copy(character.position).addScaledVector(forward,-6.2).add(new THREE.Vector3(0,2.6,0));
    controls.target.copy(target);controls.maxPolarAngle=Math.PI*.495;
    followYaw=character.rotation.y;followPreferredOffset=camera.position.clone().sub(target);thirdPersonReady=true;
  }else{
    const offset=camera.position.clone().sub(controls.target);
    controls.target.copy(target);
    if(followManualBlend>0){
      followPreferredOffset=offset.clone();
      followYaw=character.rotation.y;
      if(!manualHold){
        // Keep the chosen height and distance while the heading slowly returns
        // behind the guide. Rotation and follow movement never compete in one frame.
        const rear=characterRear(character).multiplyScalar(Math.hypot(offset.x,offset.z)).setY(offset.y);
        smoothOrbitOffset(offset,rear,dt,1.5*(1-followManualBlend));
      }
    }else if(followEntranceHold){
      // Do not reselect a side camera when the stair path hands off to the
      // indoor route. Follow the moving target with the same world-space rear
      // offset; the ordinary obstruction logic resumes beyond the doorway.
      smoothOrbitOffset(offset,followEntranceHold.offset,dt,4);
    }else{
      if(!followPreferredOffset)followPreferredOffset=offset.clone();
      if(arrivalFocus){
        const destination=arrivalFocus.goal===1?arrivalFocus.offset:arrivalFocus.previousOffset;
        followPreferredOffset.lerp(destination,1-Math.exp(-3.4*dt));
      }
      if(arrivalFocus?.goal===1)followYaw=character.rotation.y;
      else{
        const turn=Math.atan2(Math.sin(character.rotation.y-followYaw),Math.cos(character.rotation.y-followYaw));
        const step=THREE.MathUtils.clamp(turn*(1-Math.exp(-6*dt)),-2.6*dt,2.6*dt);
        followPreferredOffset.applyAxisAngle(THREE.Object3D.DEFAULT_UP,step);
        followYaw+=step;
      }
      constrainRearOffset(followPreferredOffset,character);
      const preferredPosition=target.clone().add(followPreferredOffset);
      if(followCameraVisible(preferredPosition,character)){
        followClearTime+=dt;
        if(followClearTime>.45){followAvoidanceOffset=null;followAvoidanceTimer=0;}
      }else{
        followClearTime=0;
        followAvoidanceTimer=Math.max(0,followAvoidanceTimer-dt);
        if(!followAvoidanceOffset||!followCameraVisible(target.clone().add(followAvoidanceOffset),character)){
          if(followAvoidanceTimer===0){
            followAvoidanceOffset=chooseFollowCameraOffset(target,followPreferredOffset,offset,character);
            followAvoidanceTimer=.2;
          }
        }
      }
      const destination=followAvoidanceOffset||followPreferredOffset;
      smoothOrbitOffset(offset,destination,dt,followAvoidanceOffset?4:3.5);
    }
    camera.position.copy(target).add(offset);
  }
  controls.update();
  if(manualHold&&arrivalFocus?.manual&&arrivalFocus.goal===1){
    // Keep the settled view after the last wheel or rotation event.
    arrivalFocus.offset.copy(camera.position).sub(controls.target);
    arrivalFocus.previousOffset.copy(arrivalFocus.offset);
  }
  if(!followEntranceHold&&followManualBlend===0&&!behindCharacter(camera.position,character)){
    const rearOffset=constrainRearOffset(camera.position.clone().sub(target),character);
    const currentOffset=camera.position.clone().sub(target);
    // This last alignment runs after OrbitControls has enforced the zoom limit.
    const distance=currentOffset.length();
    smoothOrbitOffset(currentOffset,rearOffset,dt,4).setLength(distance);
    camera.position.copy(target).add(currentOffset);camera.lookAt(target);
  }
}
// Use the same path finder as overview 1, with this drawing's actual obstacles.
function blocked(x,z){
  if(Math.abs(x)>grid.widthMeters/2||Math.abs(z)>grid.depthMeters/2){
    const stair=entities.find(e=>e.id==='G-04-STEPS');
    // The guide's footprint straddles the last stair and the grid. The
    // stair passage remains walkable regardless of the active camera.
    if(entranceWalkwayHeight(x,z,stair,grid)===null)return true;
  }
  if(x<(24-grid.columns/2)*cellX()&&z<(4-grid.rows/2)*cellY())return true;
  return entities.some(e=>{
    if(['floor','annexFloor','annexBasePlate','annexBottomPlate','roomLabel','exitMarker','character','monitor','curvedSteps','entranceSign','automaticDoorEmblem','entranceStair','entranceRail','sterilizerPromoSign','baegiwonPlaque'].includes(e.kind))return false;
    if(e.kind==='displayModel' && (e.baseLevel||0)>0)return false;
    const dx=x-worldX(e),dz=z-worldZ(e),shelfGap=['shelf','displayShelf','newspaper'].includes(e.kind)?.06:0;
    const extent=Math.hypot(e.length,e.width)/2+shelfGap;
    if(Math.abs(dx)>extent||Math.abs(dz)>extent)return false;
    if(e.id==='F-EAST-DESK'&&e.kind==='desk')return circulationDeskBlocks(e,dx,dz);
    // Scene objects rotate by -angle; match that transform when checking
    // navigation collisions so walls and shelves block their visible footprint.
    const a=THREE.MathUtils.degToRad(-(e.angle||0)),lx=Math.cos(a)*dx+Math.sin(a)*dz,lz=-Math.sin(a)*dx+Math.cos(a)*dz;
    if(e.kind==='gate'||e.kind==='sensor'){
      const posts=e.kind==='gate'?[-e.length/2,0,e.length/2]:e.sensorPanelSingle?[0]:[-e.length/2,e.length/2];
      const postHalf=e.kind==='sensor'?(e.sensorPanelSingle?e.length/2:.13):.06;
      return posts.some(post=>Math.abs(lx-post)<postHalf&&Math.abs(lz)<e.width/2);
    }
    if((e.kind==='glassDoor'||hingedPartitionDoorIds.has(e.id))&&cameraMode==='free'&&meshById.get(e.id)?.userData.doorOpenAmount>.82)return false;
    if(e.id==='G-04'&&Math.abs(lx)<Math.min(2.7,e.length)/2){
      return cameraMode==='free'&&(meshById.get(e.id)?.userData.openAmount||0)<.72;
    }
    return Math.abs(lx)<e.length/2+shelfGap&&Math.abs(lz)<e.width/2+shelfGap;
  });
}
function updateAutomaticDoor(dt){
  const door=meshById.get('G-04'),person=bookNavigator?.getCharacter();
  if(!door?.userData.autoDoorLeaves){updateSlidingDoor(0);return;}
  // Respond to the character approaching from either side of the entrance.
  let target=manualDoorHold>0?1:0;
  manualDoorHold=Math.max(0,manualDoorHold-dt);
  // First-person hides the avatar mesh, but its position still drives the door sensor.
  if(cameraMode==='free'){
    door.updateWorldMatrix(true,false);
    const local=door.worldToLocal(camera.position.clone());
    if(Math.abs(local.x)<door.userData.autoDoorOpening/2+.65&&Math.abs(local.z)<4.8)target=1;
  }else if(entranceWalkStarted&&person&&(person.visible||cameraMode==='walk')){
    door.updateWorldMatrix(true,false);
    const local=door.worldToLocal(person.getWorldPosition(new THREE.Vector3()));
    const nearOpening=Math.abs(local.x)<door.userData.autoDoorOpening/2+.65;
    const range=4.8;
    if(nearOpening&&Math.abs(local.z)<range)target=1;
  }
  door.userData.openAmount=THREE.MathUtils.lerp(door.userData.openAmount||0,target,Math.min(1,dt*7));
  updateSlidingDoor(target-door.userData.openAmount);
  for(const leaf of door.userData.autoDoorLeaves)leaf.group.position.x=THREE.MathUtils.lerp(leaf.closedX,leaf.openX,door.userData.openAmount);
  const emblem=meshById.get('G-04-EMBLEM'),emblemLeaves=emblem?.userData.autoDoorEmblemLeaves;
  if(emblemLeaves)for(let i=0;i<emblemLeaves.length;i++){
    const emblemLeaf=emblemLeaves[i],doorLeaf=door.userData.autoDoorLeaves.find(leaf=>Math.sign(leaf.closedX)===emblemLeaf.side);
    if(doorLeaf)emblemLeaf.group.position.x=emblemLeaf.closedX+(doorLeaf.openX-doorLeaf.closedX)*door.userData.openAmount;
  }
}
const ENTRANCE_TREAD_COUNT=8,ENTRANCE_TREAD_RUN=.4,ENTRANCE_TREAD_DEPTH=.4;
const ENTRANCE_LANDING_Z=3.56-ENTRANCE_TREAD_DEPTH/2;
const ENTRANCE_LANDING_EXTENSION=.72;
const ENTRANCE_FOOT_CLEARANCE=.03;
const entranceTreadZ=index=>ENTRANCE_LANDING_Z-(index+1)*ENTRANCE_TREAD_RUN;
const entranceTreadTop=index=>-.9+(index+1)*(.9/(ENTRANCE_TREAD_COUNT+1));
function createEntranceSteps(e){
  const x=0,z=0,width=e.length;
  // Eight regular treads lead to a deeper outer landing where the guide can
  // stand facing north with both boots fully on the same level.
  const group=new THREE.Group(),stone=new THREE.MeshStandardMaterial({color:0xe2d8c8,roughness:.9});
  const trim=new THREE.MeshStandardMaterial({color:0xc8bcae,roughness:.85});
  const treadStone=new THREE.MeshStandardMaterial({color:0xf0e8da,roughness:.86});
  const railBaseStone=new THREE.MeshStandardMaterial({color:0xd2c4b2,roughness:.9});
  const treadDepth=ENTRANCE_TREAD_DEPTH;
  const landingDepth=treadDepth+ENTRANCE_LANDING_EXTENSION;
  const landingCenterZ=z+ENTRANCE_LANDING_Z+ENTRANCE_LANDING_EXTENSION/2;
  const landingOuterZ=z+ENTRANCE_LANDING_Z+treadDepth/2+ENTRANCE_LANDING_EXTENSION;
  const addEdgeCap=(h,d,px,py,pz)=>{
    // Keep the cap's top 8 mm below each tread so the two horizontal faces
    // never share a plane and produce a dark, flickering seam.
    const capHeight=Math.max(.01,h-.008);
    const cap=new THREE.Mesh(new THREE.BoxGeometry(.018,capHeight,d),stone);
    cap.position.set(px,py-.004,pz);group.add(cap);
  };
  // Bridge the small gap between the last riser and the tiled floor at y=0.
  const bridgeNear=z+entranceTreadZ(ENTRANCE_TREAD_COUNT-1)-treadDepth/2-.02,bridgeFar=z+.02;
  if(e.kind==='entranceStair'){
  const bridge=new THREE.Mesh(new THREE.BoxGeometry(width,.5,bridgeFar-bridgeNear),stone);
  bridge.position.set(x,-.25,(bridgeNear+bridgeFar)/2);
  bridge.castShadow=true;bridge.receiveShadow=true;group.add(bridge);
  const bridgeSurface=new THREE.Mesh(new THREE.BoxGeometry(width,.01,bridgeFar-bridgeNear-.02),treadStone);
  bridgeSurface.position.set(x,-.004,(bridgeNear+bridgeFar)/2);bridgeSurface.receiveShadow=true;group.add(bridgeSurface);
  for(const side of [-1,1])addEdgeCap(.5,bridgeFar-bridgeNear,side*(width/2+.007),-.25,(bridgeNear+bridgeFar)/2);
  // The exterior landing covers the bottom of the first riser so its visible
  // height matches every other step instead of showing the whole support.
  const landing=new THREE.Mesh(new THREE.BoxGeometry(width,.15,landingDepth),stone);
  landing.position.set(x,-.975,landingCenterZ);
  landing.castShadow=true;landing.receiveShadow=true;group.add(landing);
  const landingSurface=new THREE.Mesh(new THREE.BoxGeometry(width,.01,landingDepth-.04),treadStone);
  landingSurface.position.set(x,-.904,landingCenterZ);landingSurface.receiveShadow=true;group.add(landingSurface);
  for(const side of [-1,1])addEdgeCap(.15,landingDepth,side*(width/2+.007),-.975,landingCenterZ);
  for(let i=0;i<ENTRANCE_TREAD_COUNT;i++){
    const top=entranceTreadTop(i),depth=treadDepth,centerZ=z+entranceTreadZ(i);
    const step=new THREE.Mesh(new THREE.BoxGeometry(width,top+1.05,depth),stone);
    step.position.set(x,(top-1.05)/2,centerZ);step.castShadow=true;step.receiveShadow=true;group.add(step);
    const surface=new THREE.Mesh(new THREE.BoxGeometry(width,.01,depth-.04),treadStone);
    // Sink the tread finish slightly into the stone body to prevent coplanar flicker.
    surface.position.set(x,top-.004,centerZ);surface.receiveShadow=true;group.add(surface);
    for(const side of [-1,1])addEdgeCap(top+1.05,depth,side*(width/2+.007),(top-1.05)/2,centerZ);
    const lip=new THREE.Mesh(new THREE.BoxGeometry(width,.025,.045),trim);
    lip.position.set(x,top-.0125,centerZ-depth/2+.025);group.add(lip);
  }
  // Solid backfill ties the stair body into the slab below its tiled surface.
  const rearFill=new THREE.Mesh(new THREE.BoxGeometry(width,.97,z+.04-(bridgeNear-.2)),stone);
  rearFill.position.set(x,-.565,(bridgeNear-.2+z+.04)/2);
  rearFill.castShadow=true;rearFill.receiveShadow=true;group.add(rearFill);
  for(const side of [-1,1])addEdgeCap(.97,z+.04-(bridgeNear-.2),side*(width/2+.007),-.565,(bridgeNear-.2+z+.04)/2);
  // One stepped stone profile on each outside face hides all joints between
  // the risers, bridge, landing, and the solid underside of the slab.
  }
  if(e.kind==='entranceRail'){
  const cheekProfile=new THREE.Shape();
  const outline=[[bridgeNear,-.08],[z+.02,-.08],[z+.02,entranceTreadTop(ENTRANCE_TREAD_COUNT-1)-.08]];
  for(let i=ENTRANCE_TREAD_COUNT-1;i>=0;i--){
    const edge=z+entranceTreadZ(i)+treadDepth/2;
    outline.push([edge,entranceTreadTop(i)-.08]);
    outline.push([edge,i?entranceTreadTop(i-1)-.08:-.98]);
  }
  outline.push([landingOuterZ,-.98],[landingOuterZ,-1.05],[bridgeNear,-1.05]);
  outline.forEach(([pz,py],i)=>i?cheekProfile.lineTo(pz,py):cheekProfile.moveTo(pz,py));
  cheekProfile.closePath();
  // The continuous fascia sits just outside the segmented rail footings.
  // A flat limestone finish prevents the gaps from reading as dark patches.
  const cheekStone=new THREE.MeshBasicMaterial({color:0xe4ded2,side:THREE.DoubleSide});
  const railBaseWidth=.52;
  for(const side of [e.side||-1]){
    const geometry=new THREE.ExtrudeGeometry(cheekProfile,{depth:.09,bevelEnabled:false});
    geometry.rotateY(-Math.PI/2);
    if(side<0)geometry.scale(-1,1,1);
    const cheek=new THREE.Mesh(geometry,cheekStone);
    cheek.position.x=side*(railBaseWidth/2+.095);
    cheek.castShadow=false;cheek.receiveShadow=false;group.add(cheek);
  }
  // Paired limestone balustrades: stepped plinths, carved balusters, and a
  // continuous sloping coping with a wide clear central walk.
  const railStone=new THREE.MeshStandardMaterial({color:0xd9cebb,roughness:.82});
  const railShade=new THREE.MeshStandardMaterial({color:0xbeb29f,roughness:.9});
  const railTopAt=localZ=>.9-.9*(localZ-z)/ENTRANCE_LANDING_Z;
  const addStoneBox=(w,h,d,px,py,pz,material=railStone)=>{
    const part=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
    part.position.set(px,py,pz);part.castShadow=true;part.receiveShadow=true;group.add(part);
  };
  const addEngravedPost=(px,py,pz)=>{
    const w=.34,h=1.02,d=.38,recess=.025;
    const insetStone=new THREE.MeshStandardMaterial({color:0xd2cbbf,roughness:.94});
    const insetShadow=new THREE.MeshStandardMaterial({color:0xbeb5a7,roughness:.95});
    addStoneBox(w-2*recess,h,d-2*recess,px,py,pz);
    const insetShape=(width,bottom,top)=>{
      const shape=new THREE.Shape(),half=width/2,curve=.025;
      shape.moveTo(-half+curve,bottom);shape.lineTo(half-curve,bottom);
      shape.quadraticCurveTo(half,bottom,half,bottom+curve);
      shape.lineTo(half,top-curve);shape.quadraticCurveTo(half,top,half-curve,top);
      shape.lineTo(-half+curve,top);shape.quadraticCurveTo(-half,top,-half,top-curve);
      shape.lineTo(-half,bottom+curve);shape.quadraticCurveTo(-half,bottom,-half+curve,bottom);
      shape.closePath();return shape;
    };
    for(const [axis,side,rotationY] of [['z',1,0],['z',-1,Math.PI],['x',1,Math.PI/2],['x',-1,-Math.PI/2]]){
      const faceWidth=axis==='z'?w:d,face=axis==='z'?d/2:w/2;
      const panelWidth=faceWidth*.62,outer=new THREE.Shape();
      outer.moveTo(-faceWidth/2,-h/2);outer.lineTo(faceWidth/2,-h/2);
      outer.lineTo(faceWidth/2,h/2);outer.lineTo(-faceWidth/2,h/2);outer.closePath();
      outer.holes.push(insetShape(panelWidth,-h/2+.16,h/2-.16));
      const surround=new THREE.Mesh(new THREE.ExtrudeGeometry(outer,{depth:recess,bevelEnabled:false,curveSegments:6}),railStone);
      surround.rotation.y=rotationY;
      surround.position.set(px+(axis==='x'?side*(face-recess):0),py,pz+(axis==='z'?side*(face-recess):0));
      group.add(surround);
      const panelFace=face-recess+.001;
      for(const [narrowing,margin,material] of [[.008,.008,insetShadow],[.043,.025,insetStone]]){
        const panel=new THREE.Mesh(new THREE.ShapeGeometry(insetShape(panelWidth-narrowing,-h/2+.16+margin,h/2-.16-margin),6),material);
        panel.rotation.y=rotationY;
        const depth=panelFace+(material===insetStone ? .0015 : 0);
        panel.position.set(px+(axis==='x'?side*depth:0),py,pz+(axis==='z'?side*depth:0));
        group.add(panel);
      }
    }
  };
  const addCoping=(sideX,lower)=>{
    const from=new THREE.Vector3(sideX,railTopAt(z+ENTRANCE_LANDING_Z)-lower,z+ENTRANCE_LANDING_Z);
    const to=new THREE.Vector3(sideX,railTopAt(z-.02)-lower,z-.02);
    const direction=to.clone().sub(from),part=new THREE.Mesh(new THREE.BoxGeometry(lower?.16:.25,direction.length(),lower?.065:.12),lower?railShade:railStone);
    part.position.copy(from).add(to).multiplyScalar(.5);
    part.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction.normalize());
    part.castShadow=true;part.receiveShadow=true;group.add(part);
  };
  for(const side of [e.side||-1]){
    // Give each rail its own solid stone strip outside the full-width treads.
    // Move the separate rail footing a few millimetres outward so its end face
    // does not sit exactly on top of the stair's matching side face.
    const sideX=side*.003;
    for(let i=0;i<ENTRANCE_TREAD_COUNT;i++){
      const top=entranceTreadTop(i),postZ=z+entranceTreadZ(i);
      addStoneBox(railBaseWidth,top+1.05,treadDepth,sideX,(top-1.05)/2,postZ,railBaseStone);
    }
    addStoneBox(railBaseWidth,.15,landingDepth,sideX,-.975,landingCenterZ,railBaseStone);
    addStoneBox(railBaseWidth,.5,bridgeFar-bridgeNear,sideX,-.25,(bridgeNear+bridgeFar)/2,railBaseStone);
    addStoneBox(railBaseWidth,.97,z+.04-(bridgeNear-.2),sideX,-.565,(bridgeNear-.2+z+.04)/2,railBaseStone);
    for(let i=0;i<ENTRANCE_TREAD_COUNT;i++){
      const stepTop=entranceTreadTop(i),postZ=z+entranceTreadZ(i),topY=railTopAt(postZ);
      addStoneBox(.22,.12,treadDepth-.04,sideX,stepTop+.06,postZ,railShade);
      addStoneBox(.17,.055,.17,sideX,stepTop+.15,postZ);
      const shaftBottom=stepTop+.18,shaftTop=topY-.075;
      const shaft=new THREE.Mesh(new THREE.CylinderGeometry(.052,.069,shaftTop-shaftBottom,12),railStone);
      shaft.position.set(sideX,(shaftBottom+shaftTop)/2,postZ);shaft.castShadow=true;group.add(shaft);
      const swelling=new THREE.Mesh(new THREE.SphereGeometry(.078,12,8),railStone);
      swelling.scale.y=.72;swelling.position.set(sideX,(shaftBottom+shaftTop)/2,postZ);group.add(swelling);
      addStoneBox(.16,.055,.16,sideX,shaftTop+.027,postZ);
    }
    for(const [postZ,floorY] of [[z+ENTRANCE_LANDING_Z,-.9],[z-.02,0]]){
      // Match the upper finial post to the carved inset already used on the
      // lower landing post, keeping the paired entrance details consistent.
      addEngravedPost(sideX,floorY+.51,postZ);
      addStoneBox(.41,.07,.43,sideX,floorY+.99,postZ);
      const finial=new THREE.Mesh(new THREE.SphereGeometry(.115,12,9),railStone);
      finial.position.set(sideX,floorY+1.10,postZ);finial.castShadow=true;group.add(finial);
    }
    const outerPostZ=landingOuterZ-.2,flatRun=outerPostZ-(z+ENTRANCE_LANDING_Z);
    addStoneBox(.25,.12,flatRun,sideX,.01,(outerPostZ+z+ENTRANCE_LANDING_Z)/2);
    addStoneBox(.16,.07,flatRun,sideX,-.13,(outerPostZ+z+ENTRANCE_LANDING_Z)/2,railShade);
    addEngravedPost(sideX,-.39,outerPostZ);
    addStoneBox(.41,.07,.43,sideX,.09,outerPostZ);
    const outerFinial=new THREE.Mesh(new THREE.SphereGeometry(.115,12,9),railStone);
    outerFinial.position.set(sideX,.20,outerPostZ);outerFinial.castShadow=true;group.add(outerFinial);
    addCoping(sideX,0);
    addCoping(sideX,.14);
  }
  }
  // Fine stair edges showed unstable shadowing at the rail seam. Keep these
  // narrow stone assemblies lit directly so their edge finish stays steady.
  group.traverse(part=>{if(part.isMesh){part.castShadow=false;part.receiveShadow=false;}});
  group.scale.set(e.kind==='entranceRail'?e.length/.52:1,e.height/(e.kind==='entranceRail'?1.1:1.05),e.width/3.56);
  return group;
}
function navigationLayout(){return entities.map(e=>({...e,type:e.kind==='shelf'?'shelf':e.kind,w:e.length,d:e.width}));}
function navigationObjects(){return entities.map(e=>{const group=meshById.get(e.id);if(group)group.userData.item={id:e.id};return group;}).filter(Boolean);}
function updateMovement(dt){
  firstPersonFeet.visible=(cameraMode==='free'||cameraMode==='walk')&&pitch<-.65;
  if(cameraMode==='walk'||cameraMode==='free'){
    const walking=cameraMode==='walk'&&bookNavigator?.isNavigating(),character=bookNavigator?.getCharacter();
    if(character)character.visible=false;
    if(walking&&character){
      camera.position.set(character.position.x,character.position.y+1.65,character.position.z);
      // Follow the route heading while preserving the user's up/down look.
      yaw=character.rotation.y;
      const phase=bookNavigator.getStepPhase();
      const moving=!bookNavigator.isPaused()&&!!phase;
      firstPersonFeet.userData.step(dt,moving,phase?.name==='Run',undefined,moving?phase:undefined);
    }else{
      const speed=(keys.has('Shift')?5:2.3)*dt;
      const arrowWalk=!(cameraMode==='free'&&isAdminPage&&selectedId);
      let f=(keys.has('w')||(arrowWalk&&keys.has('ArrowUp'))?1:0)-(keys.has('s')||(arrowWalk&&keys.has('ArrowDown'))?1:0);
      let s=(keys.has('d')||(arrowWalk&&keys.has('ArrowRight'))?1:0)-(keys.has('a')||(arrowWalk&&keys.has('ArrowLeft'))?1:0);
      const norm=Math.max(1,Math.hypot(f,s));f/=norm;s/=norm;
      // Consume wheel input gradually, with the same collision checks as keyboard walking.
      const wheelStep=cameraMode==='free'?Math.sign(wheelMoveRemaining)*Math.min(Math.abs(wheelMoveRemaining),3.5*dt):0;
      wheelMoveRemaining-=wheelStep;
      const forward=f*speed+wheelStep,side=s*speed;
      const dx=-Math.sin(yaw)*forward+Math.cos(yaw)*side;
      const dz=-Math.cos(yaw)*forward-Math.sin(yaw)*side;
      const clear=cameraMode==='free'?freeWalkClear:((x,z)=>!blocked(x,z));
      const previousX=camera.position.x,previousZ=camera.position.z;
      const steps=Math.ceil(Math.max(Math.abs(dx),Math.abs(dz))/.14);
      for(let i=0;i<steps;i++){
        const x=camera.position.x+dx/steps;
        if(dx && manualGateClear(x,camera.position.z) && clear(x,camera.position.z))camera.position.x=x;
        const z=camera.position.z+dz/steps;
        if(dz && manualGateClear(camera.position.x,z) && clear(camera.position.x,z))camera.position.z=z;
      }
      const stairHeight=entranceWalkwayHeight(camera.position.x,camera.position.z,entities.find(e=>e.id==='G-04-STEPS'),grid)??0;
      camera.position.y=1.65+stairHeight;
      if(character){character.position.set(camera.position.x,stairHeight,camera.position.z);character.rotation.y=yaw;}
      const travelMeters=Math.hypot(camera.position.x-previousX,camera.position.z-previousZ);
      const moved=travelMeters>.0001;
      if(cameraMode==='free'){
        firstPersonFeet.userData.step(dt,moved,keys.has('Shift'),travelMeters);
      }else{
        firstPersonFeet.userData.step(dt,moved,keys.has('Shift'));
      }
    }
    // Both first-person modes share the same shoes, floor height and heading.
    firstPersonFeet.position.set(camera.position.x,camera.position.y-1.65,camera.position.z);
    firstPersonFeet.rotation.y=yaw;
    camera.rotation.order='YXZ';camera.rotation.set(pitch,yaw,0);
  }else if(cameraMode==='follow'&&!followIntroActive&&bookNavigator?.getCharacter()?.visible)followCharacter(dt);
  else controls.advance(dt);
}

let previousFootPosition=null,previousStepPhase=null,previousFreeFootPosition=null;
let freeTravelSinceStep=0,freeNextStepDistance=.4;
function updateFootsteps(){
  if(cameraMode==='free'){
    // Wheel movement arrives in short bursts, so its animation phase can
    // restart before reaching a foot contact. Carry real travel across pauses.
    if(!previousFreeFootPosition)previousFreeFootPosition=new THREE.Vector3(camera.position.x,0,camera.position.z);
    const distance=Math.hypot(camera.position.x-previousFreeFootPosition.x,camera.position.z-previousFreeFootPosition.z);
    previousFreeFootPosition.set(camera.position.x,0,camera.position.z);
    if(distance>.001&&distance<.6){
      freeTravelSinceStep+=distance;
      const running=keys.has('Shift');
      while(freeTravelSinceStep>=freeNextStepDistance){
        freeTravelSinceStep-=freeNextStepDistance;
        playFootstep(running);
        freeNextStepDistance=running?1:.72;
      }
    }
    previousFootPosition=null;previousStepPhase=null;
    return;
  }
  previousFreeFootPosition=null;freeTravelSinceStep=0;freeNextStepDistance=.4;
  const character=bookNavigator?.getCharacter();
  const movingKeys=['w','a','s','d','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
  const manualMoving=cameraMode==='walk'&&movingKeys.some(key=>keys.has(key));
  const navigating=(cameraMode==='walk'||cameraMode==='follow')&&!!bookNavigator?.isNavigating()&&!bookNavigator?.isPaused();
  const active=manualMoving||navigating;
  const position=navigating?character?.position:camera.position;
  const source=navigating?'navigator':'manual';
  const phase=navigating?bookNavigator?.getStepPhase():firstPersonFeet.userData.getStepPhase?.();
  if(!active||!position||!phase||!phase.duration){previousFootPosition=null;previousStepPhase=null;return;}
  if(!previousFootPosition)previousFootPosition=new THREE.Vector3(position.x,0,position.z);
  const distance=Math.hypot(position.x-previousFootPosition.x,position.z-previousFootPosition.z);
  previousFootPosition.set(position.x,0,position.z);
  const normalized=(phase.time%phase.duration)/phase.duration;
  if(distance<.001){previousStepPhase=null;return;}
  if(previousStepPhase?.source===source&&previousStepPhase.name===phase.name){
    const previous=previousStepPhase.normalized;
    const contacts=phase.name==='Run'?[.43,.92]:[.30,.85];
    for(const contact of contacts){
      if(normalized>=previous?contact>previous&&contact<=normalized:contact>previous||contact<=normalized)
        playFootstep(phase.name==='Run');
    }
  }
  previousStepPhase={source,name:phase.name,normalized};
}

function resize(){const w=viewport.clientWidth,h=viewport.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);if(cameraMode==='top'){positionTopCamera();controls.update();}else if(cameraMode==='iso'&&(buildingOverview||window.matchMedia('(max-width:760px)').matches)){setIsoCamera();controls.update();}}
const humanRightsPlaqueId='SIGN-HUMAN-RIGHTS-NORTH-WEST';
const humanRightsPhotoUrl='/human-rights-tour.html';
const newArrivalSignId='F-NEW-ARRIVALS-A01';
const newArrivalUrl='https://libs.yu.ac.kr/#:~:text='+encodeURIComponent('신착자료');
const interactiveSigns=new Map([
  ['W-06-BAEGIWON-PLAQUE',{url:'/whitepaper',title:'White Paper'}],
  ['SIGN-PANTRY-DENIS-BOOKROOM',{url:'https://m.imaeil.com/page/view/2021090715341892695',title:'데니스레비 문고 매일신문 기사 (새 탭)'}],
  [humanRightsPlaqueId,{url:humanRightsPhotoUrl,title:'인권자료실 사진 65개 지점 둘러보기 (새 탭)'}],
  [newArrivalSignId,{url:newArrivalUrl,title:'영남대학교 도서관 신착자료 보기 (새 탭)'}],
  ['SIGN-FOREIGN-STUDENT-GUIDE-DESK',{url:'https://libguides.yu.ac.kr/GLS',title:'외국인 학생 도서관 이용 가이드 (새 탭)'}],
  ['SIGN-BOOK-PURCHASE-GUIDE-DESK',{url:'https://libs.yu.ac.kr/webcontent/info/34',title:'도서구입신청 안내 (새 탭)'}],
]);
function interactiveSignInfo(id){
  if(interactiveSigns.has(id))return interactiveSigns.get(id);
  const entity=entities.find(item=>item.id===id);
  return entity?.kind==='standingSign'&&(entity.subtitle==='Circulation Desk'||entity.text==='대출/반납')
    ?{url:'https://libs.yu.ac.kr/webcontent/info/10',title:'영남대학교 도서관 대출/반납 안내 (새 탭)'}:null;
}
function canvasHits(event,targets){
  const canvas=renderer.domElement;
  const bounds=canvas.getBoundingClientRect();
  if(cameraMode==='free'&&document.pointerLockElement===canvas)pointer.set(0,0);
  else pointer.set((event.clientX-bounds.left)/bounds.width*2-1,-(event.clientY-bounds.top)/bounds.height*2+1);
  raycaster.setFromCamera(pointer,camera);
  return raycaster.intersectObjects(targets,true);
}
function visibleCanvasObjects(){
  return [...meshById.values()].filter(group=>group.visible&&group.parent?.visible);
}
function interactiveSignHit(hits){
  const firstSolidHit=hits.find(({object})=>!object.material?.transparent);
  let object=firstSolidHit?.object;
  if(object?.userData.interactiveDestination)return {target:object,destination:object.userData.interactiveDestination};
  while(object&&!object.userData.entityId)object=object.parent;
  const destination=interactiveSignInfo(object?.userData.entityId);
  return destination?{target:meshById.get(object.userData.entityId),destination}:null;
}
let hoveredInteractiveSign=null,tourLinkOutline=null;
function setInteractiveSignHover(sign,destination){
  if(hoveredInteractiveSign===sign)return;
  const canvas=renderer.domElement;
  if(hoveredInteractiveSign)hoveredInteractiveSign.userData.setPhotoHover(false);
  if(tourLinkOutline){scene.remove(tourLinkOutline);tourLinkOutline.geometry.dispose();tourLinkOutline.material.dispose();tourLinkOutline=null;}
  hoveredInteractiveSign=sign;
  if(sign){
    sign.userData.setPhotoHover(true,buildingOverview);
    if(buildingOverview){
      tourLinkOutline=new THREE.BoxHelper(sign,0xff9200);
      tourLinkOutline.material.depthTest=false;
      tourLinkOutline.material.toneMapped=false;
      tourLinkOutline.renderOrder=1000;
      scene.add(tourLinkOutline);
    }
  }
  canvas.style.cursor=sign?'pointer':'';
  canvas.title=sign?(destination?.title||'')+(adminShell?' · Alt+클릭: 개체 선택':''):'';
}
function onCanvasClick(event){
  if(event.target!==renderer.domElement)return;
  const hits=canvasHits(event,visibleCanvasObjects());
  const signDestination=interactiveSignHit(hits)?.destination;
  if(signDestination&&(!adminShell||!event.altKey)){
    window.open(signDestination.url,'_blank','noopener,noreferrer');
    return;
  }
  if(cameraMode==='free'){
    const doorHit=hits.find(hit=>{let object=hit.object;while(object&&!object.userData.entityId)object=object.parent;return isOpenableDoor(entities.find(e=>e.id===object?.userData.entityId));});
    let doorObject=doorHit?.object;while(doorObject&&!doorObject.userData.entityId)doorObject=doorObject.parent;
    const doorId=doorHit?.distance<=doorInteractionRange?doorObject?.userData.entityId:null;
    if(!adminShell){if(doorId)openNearbyDoor(doorId);return;}
    // In the editor a single click always selects. Shift-click or a second
    // quick tap opens a nearby door; E still opens the door in the center view.
    const now=performance.now();
    const doubleTap=doorId&&lastAdminDoorTap?.id===doorId&&now-lastAdminDoorTap.at<380&&Math.hypot(event.clientX-lastAdminDoorTap.x,event.clientY-lastAdminDoorTap.y)<18;
    lastAdminDoorTap=doorId&&!event.altKey&&!event.shiftKey?{id:doorId,at:now,x:event.clientX,y:event.clientY}:null;
    if(doorId&&(event.shiftKey||doubleTap)){lastAdminDoorTap=null;openNearbyDoor(doorId);return;}
  }
  if(!adminShell){
    if(hits.some(hit=>{let object=hit.object;while(object&&!object.userData.entityId)object=object.parent;return object?.userData.entityId==='G-04';}))manualDoorHold=1.6;
    return;
  }
  const ids=[];
  const floorHit=hits.find(hit=>{
    let object=hit.object;
    while(object&&!object.userData.entityId)object=object.parent;
    return ['floor','annexFloor'].includes(entities.find(e=>e.id===object?.userData.entityId)?.kind);
  });
  for(const hit of hits){
    let object=hit.object;
    while(object&&!object.userData.entityId)object=object.parent;
    const id=object?.userData.entityId;
    if(id&&!ids.includes(id))ids.push(id);
  }
  // Floors and room captions should not intercept a facility selection.
  const floorKinds=new Set(ids.filter(id=>entities.find(e=>e.id===id)?.kind==='annexFloor'));
  const facilities=ids.filter(id=>{
    const kind=entities.find(e=>e.id===id)?.kind;
    if(['floor','annexFloor','roomLabel'].includes(kind))return false;
    return !(['annexBasePlate','annexBottomPlate'].includes(kind)&&floorKinds.size>0&&!event.altKey);
  });
  if(!facilities.length&&floorHit){
    const col=THREE.MathUtils.clamp(Math.floor((floorHit.point.x+grid.widthMeters/2)/cellX())+1,1,grid.columns);
    const row=THREE.MathUtils.clamp(Math.floor((floorHit.point.z+grid.depthMeters/2)/cellY())+1,1,grid.rows);
    $('gridPositionTag').textContent=`격자 위치 · 가로 ${col} · 세로 ${row}`;
    select(null);
    renderer.domElement.focus({preventScroll:true});
    return;
  }
  const choices=facilities.length?facilities:ids;
  // Alt-click cycles through overlapping facilities, including glass partitions.
  const next=event.altKey?(choices.indexOf(selectedId)+1)%choices.length:0;
  select(choices[next]||null);
  renderer.domElement.focus({preventScroll:true});
}
function openDoorInSight(){
  if(cameraMode!=='free')return false;
  raycaster.setFromCamera(new THREE.Vector2(0,0),camera);
  const hits=raycaster.intersectObjects([...meshById.values()].filter(group=>group.visible&&group.parent?.visible),true);
  for(const hit of hits){
    if(hit.distance>doorInteractionRange)break;
    let object=hit.object;while(object&&!object.userData.entityId)object=object.parent;
    const entity=entities.find(e=>e.id===object?.userData.entityId);
    if(['floor','annexFloor','annexBasePlate','annexBottomPlate','roomLabel','exitMarker'].includes(entity?.kind)||!isOpenableDoor(entity))continue;
    return openNearbyDoor(entity?.id);
  }
  return false;
}
function download(content,name,type){const blob=new Blob([content],{type}),url=URL.createObjectURL(blob),anchor=document.createElement('a');anchor.href=url;anchor.download=name;anchor.rel='noopener';anchor.style.display='none';document.body.appendChild(anchor);anchor.click();setTimeout(()=>{anchor.remove();URL.revokeObjectURL(url);},1200);}
function initMobileMenu(){
  const button=$('mobileMenu'),sidebar=document.querySelector('.sidebar');
  let gesture=null,suppressClick=false;
  button.addEventListener('click',()=>{
    if(suppressClick){suppressClick=false;return;}
    setMobileMenuExpanded(!sidebar.classList.contains('expanded'));
  });
  if(!button)return;
  button.addEventListener('pointerdown',event=>{
    suppressClick=false;
    if(event.pointerType==='mouse')return;
    const collapsedHeight = isAdminPage ? 154 : 181;
    const aiSearchOpen = !isAdminPage && $('aiNavigatorTab')?.getAttribute('aria-selected') === 'true';
    const maxHeight = Math.min(window.innerHeight * (aiSearchOpen ? .74 : .46), aiSearchOpen ? 600 : 520, Math.max(collapsedHeight, window.innerHeight - 114));
    gesture={pointerId:event.pointerId,startY:event.clientY,startHeight:sidebar.getBoundingClientRect().height,lastY:event.clientY,lastTime:performance.now(),velocity:0,moved:false,collapsedHeight,maxHeight};
    sidebar.classList.add('sheet-dragging');
    button.setPointerCapture(event.pointerId);
  });
  button.addEventListener('pointermove',event=>{
    if(!gesture||gesture.pointerId!==event.pointerId)return;
    const now=performance.now(),delta=event.clientY-gesture.startY;
    if(Math.abs(delta)>4)gesture.moved=true;
    gesture.velocity=(event.clientY-gesture.lastY)/Math.max(1,now-gesture.lastTime);
    gesture.lastY=event.clientY;gesture.lastTime=now;
    if(!gesture.moved)return;
    const height=Math.max(gesture.collapsedHeight,Math.min(gesture.maxHeight,gesture.startHeight-delta));
    sidebar.style.height=`${height}px`;
    const expanded=sidebar.classList.contains('expanded');
    if(!expanded&&height>gesture.collapsedHeight+24)setMobileMenuExpanded(true);
    else if(expanded&&height<gesture.collapsedHeight+24)setMobileMenuExpanded(false);
  });
  button.addEventListener('pointerup',event=>{
    if(!gesture||gesture.pointerId!==event.pointerId)return;
    const {moved,velocity,collapsedHeight,maxHeight}=gesture;
    const height=sidebar.getBoundingClientRect().height;
    gesture=null;
    if(!moved){sidebar.classList.remove('sheet-dragging');return;}
    let expanded=height>(collapsedHeight+maxHeight)/2;
    if(Math.abs(velocity)>.45)expanded=velocity<0;
    sidebar.classList.remove('sheet-dragging');
    sidebar.style.height='';
    setMobileMenuExpanded(expanded);
    suppressClick=true;
  });
  button.addEventListener('pointercancel',()=>{
    gesture=null;sidebar.classList.remove('sheet-dragging');sidebar.style.height='';
  });
}
function lockFreeMouse(){
  if(cameraMode!=='free'||!window.matchMedia('(pointer:fine)').matches||document.pointerLockElement===renderer.domElement)return;
  try{renderer.domElement.requestPointerLock?.()?.catch?.(()=>{});}catch{}
}
function initEvents(){initMobileMenu();initDesktopSidebarHandle();initFreeLocationControl();
  if(!initialView||adminShell){
    window.addEventListener('pagehide',saveFreeCameraForReload);
    window.addEventListener('beforeunload',saveFreeCameraForReload);
  }
  document.querySelector('.sidebar-admin-menu[href="/admin"]')?.addEventListener('click',()=>{
    try{
      if(cameraMode==='free')sessionStorage.setItem(adminCameraHandoffKey,JSON.stringify(freeCameraSnapshot()));
      else sessionStorage.removeItem(adminCameraHandoffKey);
    }catch{/* The admin page still opens when storage is unavailable. */}
  });
  controls.addEventListener('start',()=>{if(cameraMode==='follow'){followOrbiting=true;followManualBlend=1;followManualUntil=Infinity;followEntranceHold=null;followAvoidanceOffset=null;followClearTime=0;}});
  controls.addEventListener('end',()=>{if(cameraMode==='follow'){followOrbiting=false;followManualUntil=performance.now()+2200;followYaw=bookNavigator?.getCharacter()?.rotation.y??followYaw;followPreferredOffset=camera.position.clone().sub(controls.target);followAvoidanceOffset=null;followAvoidanceTimer=0;}if(arrivalFocus?.goal===1)arrivalFocus.manual=true;});
  let characterToggleRequested=false;
  $('toggleCharacter')?.addEventListener('click',()=>{
    const character=bookNavigator?.getCharacter();
    const visible=character?character.visible:characterToggleRequested;
    characterToggleRequested=!visible;
    if(visible){
      bookNavigator?.hideCharacter();followIntroActive=false;
      // Keep the current camera and mobile panel state when hiding the avatar.
      // Switching to iso also scheduled a mobile resize that reset the viewpoint.
    }else{
      entranceWalkStarted=true;
      const intro=bookNavigator?.startEntranceIntro({replay:true});
      setCamera('follow',{keepOverview:!!intro});
      if(!intro)bookNavigator?.revealCharacter();
    }
    $('toggleCharacter').setAttribute('aria-pressed',String(!visible));
  });
  const canvas=renderer.domElement;
  canvas.addEventListener('pointermove',event=>{
    // Keep the pressed colour for the same five-pixel tolerance as a click.
    if(event.buttons===1&&hoveredInteractiveSign?.userData.highlightOnPress&&pointerStart&&
       Math.hypot(event.clientX-pointerStart.x,event.clientY-pointerStart.y)<=5)return;
    const canHover=event.pointerType==='mouse'&&!event.buttons&&document.pointerLockElement!==canvas;
    const signHit=canHover?interactiveSignHit(canvasHits(event,visibleCanvasObjects())):null;
    const sign=signHit?.target;
    setInteractiveSignHover(sign?.userData.setPhotoHover&&sign.visible&&sign.parent?.visible?sign:null,signHit?.destination);
  });
  canvas.addEventListener('pointerdown',event=>{
    if(event.button!==0||(adminShell&&event.altKey))return setInteractiveSignHover(null);
    // Touch and locked pointers have no preceding mouse hover.
    if(event.pointerType!=='mouse'||document.pointerLockElement===canvas){
      const hit=interactiveSignHit(canvasHits(event,visibleCanvasObjects()));
      setInteractiveSignHover(hit?.target?.userData.highlightOnPress?hit.target:null,hit?.destination);
    }
    if(hoveredInteractiveSign?.userData.highlightOnPress)hoveredInteractiveSign.userData.setPhotoHover(true,true);
    else setInteractiveSignHover(null);
  });
  for(const event of ['pointerleave','pointerup','pointercancel'])canvas.addEventListener(event,()=>setInteractiveSignHover(null));
renderer.domElement.addEventListener('pointerdown',event=>{pointerStart={x:event.clientX,y:event.clientY};if((cameraMode==='walk'||cameraMode==='free')&&document.pointerLockElement!==renderer.domElement){walkDrag=pointerStart;renderer.domElement.setPointerCapture(event.pointerId);}});renderer.domElement.addEventListener('pointermove',event=>{if(cameraMode==='free'&&document.pointerLockElement===renderer.domElement){yaw-=event.movementX*.004;pitch=Math.max(-1.4,Math.min(1.15,pitch-event.movementY*.004));return;}if((cameraMode==='walk'||cameraMode==='free')&&walkDrag){yaw-=(event.clientX-walkDrag.x)*.004;pitch=Math.max(-1.4,Math.min(1.15,pitch-(event.clientY-walkDrag.y)*.004));walkDrag={x:event.clientX,y:event.clientY};}});renderer.domElement.addEventListener('pointerup',event=>{walkDrag=null;if(event.button===0&&pointerStart&&(document.pointerLockElement===renderer.domElement||Math.hypot(event.clientX-pointerStart.x,event.clientY-pointerStart.y)<=5))onCanvasClick(event);pointerStart=null;});renderer.domElement.addEventListener('pointercancel',()=>walkDrag=null);window.addEventListener('resize',()=>{updateMobileSidebar();resize();});$('objectSearch').addEventListener('input',refreshList);$('objectCategory').addEventListener('change',refreshList);['gridX','gridY'].forEach(id=>$(id).addEventListener('input',updateMetric));$('angle').addEventListener('input',updateAnchorLabels);$('apply').addEventListener('click',applyEdit);document.querySelectorAll('#editFields input').forEach(input=>input.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();applyEdit();}}));const overviewButton=document.querySelector('[data-view="iso"]');let orbitPressTimer=null,orbitLongPressFired=false;
  renderer.domElement.addEventListener('wheel',event=>{
    if(cameraMode!=='free')return;
    event.preventDefault();
    const pixels=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?viewport.clientHeight:1);
    wheelMoveRemaining=Math.max(-1.2,Math.min(1.2,wheelMoveRemaining-Math.max(-120,Math.min(120,pixels))*.004));
  },{passive:false});
  overviewButton?.addEventListener('pointerdown',event=>{if(!event.isPrimary||event.button!==0)return;orbitLongPressFired=false;clearTimeout(orbitPressTimer);orbitPressTimer=setTimeout(()=>{orbitLongPressFired=true;lastViewClick=null;startOrbitTour();},550);});
  const cancelOrbitPress=()=>{clearTimeout(orbitPressTimer);orbitPressTimer=null;};
  overviewButton?.addEventListener('pointerup',cancelOrbitPress);overviewButton?.addEventListener('pointercancel',()=>{cancelOrbitPress();orbitLongPressFired=false;});overviewButton?.addEventListener('contextmenu',event=>event.preventDefault());
  overviewButton?.addEventListener('click',event=>{if(orbitLongPressFired){event.preventDefault();event.stopImmediatePropagation();orbitLongPressFired=false;}},true);
  updateFixedViewButtons();
  document.querySelectorAll('[data-view]').forEach(button=>button.addEventListener('click',event=>{const mode=button.dataset.view;if(buildingOverview&&['iso','top','free'].includes(mode)){window.location.assign(`/admin?view=${mode}`);return;}const navigating=bookNavigator?.isNavigating(),now=performance.now();const doubleClick=['iso','top'].includes(mode)&&event.detail>0&&lastViewClick?.mode===mode&&now-lastViewClick.at<360;lastViewClick=doubleClick?null:{mode,at:now};if(mode==='follow'){entranceWalkStarted=true;const intro=navigating?false:bookNavigator?.startEntranceIntro();setCamera('follow',{keepOverview:!!intro});if(!intro)bookNavigator?.revealCharacter();}else{const enableMouseLook=mode==='free'&&cameraMode==='free'&&freeMouseLookArmed;setCamera(mode);if(mode==='free')freeMouseLookArmed=true;if(enableMouseLook)lockFreeMouse();if(navigating&&mode!=='walk'&&mode!=='free')bookNavigator?.revealCharacter();else bookNavigator?.hideCharacter();}if(doubleClick){fixedViewMode=fixedViewMode===mode?null:mode;updateFixedViewButtons();}}));document.querySelectorAll('[data-layer]').forEach(input=>input.addEventListener('change',()=>{layers[input.dataset.layer].visible=input.checked;visibilityBoxes=null;if(!input.checked&&entities.find(e=>e.id===selectedId&&layerFor(e)===input.dataset.layer))select(null);}));
  $('undo').addEventListener('click',undoEdit);
  $('reset').addEventListener('click',()=>{if(!confirm('개체 배치를 원본 평면도로 초기화할까요?'))return;snapshot();entities=clone(baseline);rebuild();select(null);saveLocal();toast('원본 평면도로 초기화했습니다.');});
  $('duplicate').addEventListener('click',()=>{
    const original=entities.find(e=>e.id===selectedId);if(!original)return;
    snapshot();let n=2,id;do{id=`${original.id}-COPY-${n++}`;}while(entities.some(e=>e.id===id));
    const copy={...clone(original),id,name:`${original.name} 복제`,height:original.height,cx:Math.min(grid.columns,original.cx+1),cy:Math.min(grid.rows,original.cy+1)};
    const firstAdded=entities.length;entities.push(copy);
    if(original.kind==='monitor')updatePlanLayout(entities);
    for(const entity of entities.slice(firstAdded))addMesh(entity);
    if(original.kind==='entranceSign')refreshEntranceSignCeiling();
    bookNavigator?.layoutChanged();saveLocal();select(id);refreshCounts();toast('개체를 복제했습니다.');
  });
  $('remove').addEventListener('click',event=>{event?.preventDefault?.();event?.stopPropagation?.();finishObjectNudge();const entity=entities.find(e=>e.id===selectedId);if(!entity){toast('먼저 삭제할 개체를 선택해 주세요.');return;}const removedName=entity.name;snapshot();entities=entities.filter(e=>e.id!==entity.id);selectedId=null;rebuild();select(null);saveLocal();toast(`${removedName} 개체를 삭제했습니다. 되돌리기로 복구할 수 있어요.`);});
  $('save').addEventListener('click',()=>{finishObjectNudge();download(JSON.stringify({version:3,grid,entities},null,2),'네북케이터-배치.json','application/json');});
  $('load').addEventListener('click',()=>$('loadFile').click());$('loadFile').addEventListener('change',async event=>{const file=event.target.files?.[0];if(!file)return;try{const parsed=JSON.parse(await file.text());if(!Array.isArray(parsed.entities)||parsed.entities.some(e=>!e.id||!e.kind||!Number.isFinite(e.cx)||!Number.isFinite(e.cy)||!Number.isFinite(e.length)||!Number.isFinite(e.width)))throw Error('형식 오류');snapshot();entities=updatePlanLayout(parsed.entities);rebuild();select(null);saveLocal();toast(`${entities.length}개 개체를 불러왔습니다.`);}catch(error){toast('올바른 배치 JSON 파일을 선택해 주세요.');}event.target.value='';});
  $('zoomIn')?.addEventListener('click',()=>{if(cameraMode==='walk')return;camera.position.lerp(controls.target,.18);controls.update();});
  $('zoomOut')?.addEventListener('click',()=>{if(cameraMode==='walk')return;camera.position.sub(controls.target).multiplyScalar(1.2).add(controls.target);controls.update();});
  $('home')?.addEventListener('click',()=>setCamera('iso'));
  const capture=$('capture');
  initCaptureRadioControl(capture,{
    onCapture:()=>{const anchor=document.createElement('a');anchor.href=renderer.domElement.toDataURL('image/png');anchor.download='네북케이터-화면.png';anchor.click();},
    onRadio:()=>capture.dispatchEvent(new Event('radio-activate')),
  });
  $('referenceBtn').addEventListener('click',()=>$('referenceDialog').showModal());$('closeReference').addEventListener('click',()=>$('referenceDialog').close());
  window.addEventListener('keydown',event=>{
    if(adminShell && event.target.closest?.('.site-header, .inspector-tabs, .editor-tips summary') && [' ', 'Enter'].includes(event.key))return;
    if(event.target.closest?.('#freeLocationControl')&&!$('freeLocationMenu')?.hidden){
      if(event.key==='Escape'){
        event.preventDefault();event.stopPropagation();closeFreeLocationMenu();$('freeLocationToggle')?.focus({preventScroll:true});
      }
      return;
    }
    if(event.code==='Space'&&!event.repeat&&!event.ctrlKey&&!event.altKey&&!event.metaKey&&orbitTour&&!document.querySelector('dialog[open]')&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName)&&!document.activeElement?.isContentEditable){
      event.preventDefault();event.stopPropagation();orbitTour.paused=!orbitTour.paused;return;
    }
    if(event.code==='Space'&&!event.repeat&&!event.ctrlKey&&!event.altKey&&!event.metaKey&&!document.querySelector('dialog[open]')&&bookNavigator?.isNavigating()){
      event.preventDefault();event.stopPropagation();bookNavigator.toggleMovementPause();return;
    }
    if(event.isComposing||['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName)||document.activeElement?.isContentEditable||document.querySelector('dialog[open]'))return;
    // Physical C also works with a Korean keyboard layout; reuse the portrait click.
    if(event.code==='KeyC'&&!event.repeat&&!event.ctrlKey&&!event.altKey&&!event.metaKey){
      event.preventDefault();event.stopPropagation();$('toggleCharacter')?.click();return;
    }
    if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='z'&&!event.shiftKey){event.preventDefault();undoEdit();return;}
    if(event.ctrlKey||event.metaKey)return;
    if(event.key==='Escape'){finishObjectNudge();if(cameraMode==='free'){if(document.pointerLockElement===renderer.domElement)document.exitPointerLock();else if(selectedId)select(null);return;}if(selectedId&&cameraMode!=='walk'){select(null);return;}setCamera('iso');return;}
    if(cameraMode==='free'&&event.key.toLowerCase()==='e'&&!event.repeat&&!event.altKey){
      if(openDoorInSight())event.preventDefault();
      return;
    }
    const moveKey=event.key.length===1?event.key.toLowerCase():event.key;
    const movementKeys=['w','a','s','d','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Shift'];
    if(cameraMode==='free'&&moveKey.startsWith('Arrow')&&nudgeSelectedObject(event)){
      event.preventDefault();event.stopPropagation();keys.delete(moveKey);return;
    }
    if(cameraMode==='free'&&movementKeys.includes(moveKey)){
      event.preventDefault();event.stopPropagation();keys.add(moveKey);return;
    }
    if(event.key.startsWith('Arrow')&&nudgeSelectedObject(event)){event.preventDefault();event.stopPropagation();return;}
    if(cameraMode==='walk'&&movementKeys.includes(moveKey)){event.preventDefault();keys.add(moveKey);}
  },true);
  window.addEventListener('keyup',event=>{keys.delete(event.key.length===1?event.key.toLowerCase():event.key);editArrowKeys.delete(event.key);blockedNudgeKeys.delete(event.key);if(!editArrowKeys.size)finishObjectNudge();});
  const release=()=>{setInteractiveSignHover(null);finishObjectNudge();keys.clear();walkDrag=null;wheelMoveRemaining=0;controls.stopMotion();};window.addEventListener('blur',release);document.addEventListener('visibilitychange',release);
  for(const button of document.querySelectorAll('[data-move]')){const map={forward:'w',back:'s',left:'a',right:'d'};button.onpointerdown=event=>{event.preventDefault();button.setPointerCapture(event.pointerId);keys.add(map[button.dataset.move]);};button.onpointerup=button.onpointercancel=button.onlostpointercapture=()=>keys.delete(map[button.dataset.move]);}
}
function addCharacter(){
  const person=entities.find(e=>e.id==='CH-01');
  const stair=entities.find(e=>e.id==='G-04-STEPS');
  const door=entities.find(e=>e.id==='G-04'),stairX=stair?worldX(stair):door?worldX(door):0,stairZ=stair?worldZ(stair):grid.depthMeters/2+.125;
  const stairPath=()=>{
    const current=entities.find(e=>e.id==='G-04-STEPS');if(!current)return null;
    const angle=THREE.MathUtils.degToRad(current.angle||0),local=([x,y,z])=>new THREE.Vector3(x,y,z).applyAxisAngle(new THREE.Vector3(0,1,0),-angle).add(new THREE.Vector3(worldX(current),0,worldZ(current)));
    // The original north-facing Idle needs the full depth of the outer landing.
    return [local([0,-.9*current.height/1.05+ENTRANCE_FOOT_CLEARANCE,(ENTRANCE_LANDING_Z+ENTRANCE_LANDING_EXTENSION/2+.08)*current.width/3.56]),...Array.from({length:ENTRANCE_TREAD_COUNT},(_,i)=>local([0,entranceTreadTop(i)*current.height/1.05+ENTRANCE_FOOT_CLEARANCE,entranceTreadZ(i)*current.width/3.56])),local([0,0,-.2*current.width/3.56])];
  };
  // The editable layout may put the guide by the door. Visitors still begin
  // on the stairs; do not briefly show the layout placeholder while GLTF loads.
  if(person)meshById.get('CH-01').visible=false;
  const useStage=!!person&&(!isAdminPage||Math.hypot(worldX(person)-stairX,worldZ(person)-stairZ)<1.5);
  const spawn=useStage&&stairPath()?stairPath().at(-1):new THREE.Vector3(person?worldX(person):0,0,person?worldZ(person):11);
  bookNavigator=createBookNavigator(THREE,scene,controls,camera,navigationLayout,navigationObjects,blocked,()=>cameraMode==='follow',{spawn,height:person?.height||1.9238133604241214,entranceStage:useStage?stairPath:null,entranceFootClearance:ENTRANCE_FOOT_CLEARANCE,entranceWidth:stair?.length||door?.length||4.25,initiallyHidden:true,canReframe:()=>cameraMode!=='walk',canNavigate:()=>!!meshById.get('CH-01'),onNavigationStart:()=>{entranceWalkStarted=true;mobileNavigationActive=window.matchMedia('(max-width:760px)').matches;if(fixedViewMode===cameraMode){updateMobileSidebar(true);bookNavigator?.revealCharacter();}else if(cameraMode==='follow'||cameraMode==='walk')updateMobileSidebar(true);else setCamera('follow');},onEntranceClimbStart:holdEntranceFollow,onNavigationEnd:(point,shelfId)=>{if(cameraMode!=='follow')return;if(point){followEntranceHold=null;const character=bookNavigator?.getCharacter();if(character)arrivalFocus={point,weight:0,goal:1,previousOffset:camera.position.clone().sub(controls.target),offset:arrivalViewOffset(character,point,shelfId)};}else if(arrivalFocus)arrivalFocus.goal=0;},onCharacterLoaded:character=>{if(!entities.some(e=>e.id==='CH-01')){character.visible=false;return;}removeMesh('CH-01');character.userData.entityId='CH-01';scene.add(character);meshById.set('CH-01',character);if(person)character.rotation.y=-THREE.MathUtils.degToRad(person.angle||0);highlight();}});
}

async function start(){try{if(buildingOverview)({createFirstFloorSite}=await import('./first-floor-site.js?v=20261119-library-and-ne-entry-shell-excluded-v4'));configureAccess();publisher=createLayoutPublisher({getLayout:()=>({grid,entities:clone(entities)}),getBaseline:()=>({grid,entities:clone(baseline)}),applyLayout:layout=>{finishObjectNudge();history=[];grid=layout.grid;entities=clone(layout.entities);updatePlanLayout(entities);entities=displayEntities(entities);if(buildingOverview)refreshSiteGround();rebuild();select(null);saveLocal();},toast});const layoutPrefetch=publisher.preload();const response=await fetch('./plan2-data.json?v=20261130-a03-northeast-side-v8');if(!response.ok)throw Error('데이터 로드 실패');const data=await response.json();grid=data.grid;baseline=clone(updatePlanLayout(data.entities));const shared=await publisher.initialize(layoutPrefetch);baseline=clone(updatePlanLayout(shared?.entities||baseline));if(shared?.grid)grid=shared.grid;entities=clone(baseline);if(isAdminPage){try{const saved=JSON.parse(localStorage.getItem(key));const draft=Array.isArray(saved)?{baseVersion:0,entities:saved}:saved;if(draft?.baseVersion===publisher.version&&Array.isArray(draft.entities)&&draft.entities.length)entities=draft.entities;}catch{}}updatePlanLayout(entities);entities=displayEntities(entities);if(buildingOverview)refreshSiteGround();else scene.add(createLibraryBase(entities.find(entity=>entity.id==='F-NE-CURVE-STEP-LOW'),grid));updateCharacterHeight();saveLocal();publisher.markChanged();await buildInitialScene();initEvents();
if(buildingOverview)setCamera('iso');
else if(initialView)setCamera(initialView);
else if(!restoreReloadedFreeCamera()&&!restoreAdminFreeCamera())setCamera('iso');
resize();
addCharacter();
if(!adminShell&&cameraMode==='free'){
  bookNavigator.enterFreeExplore();
  freeMouseLookArmed=true;
}
initAiNavigator(()=>bookNavigator);initCharacterRadio(()=>bookNavigator);$('loading').remove();initSloganScramble();
const visitorSearchSidebar = !isAdminPage ? $('sidebarScroll') : null;
let pointerInSearchSidebar = false;
visitorSearchSidebar?.addEventListener('pointerenter', () => { pointerInSearchSidebar = true; });
visitorSearchSidebar?.addEventListener('pointerleave', () => { pointerInSearchSidebar = false; });
// Let the browser paint hover and focus before starting the next WebGL draw.
// Only yield on a control boundary, never for every pixel of mouse travel.
let searchPaintPending=false;
function prioritizeSearchPaint(){ searchPaintPending=true; }
for(const field of document.querySelectorAll('#findBookPanel .book-search, #bookAdvancedPanel input, .book-mode-tabs button, .finder-view-grid > button, #aiTopic')){
  for(const type of ['pointerenter','pointerleave','focusin','focusout']){
    field.addEventListener(type, prioritizeSearchPaint);
  }
}
$('bookList')?.addEventListener('book-quest-render', prioritizeSearchPaint);
let lastFrame = performance.now();
let lastDraw = -Infinity;
renderer.setAnimationLoop(now => {
  const elapsed = Math.max(0, (now - lastFrame) / 1000);
  const dt = Math.min(elapsed, .05);
  lastFrame = now;
  bookNavigator?.update(Math.min(elapsed, .12));
  updateAutomaticDoor(dt);
  updateInteriorDoors(dt);
  updateMovement(Math.min(elapsed, .1));
  updateGates(Math.min(elapsed, .1));
  updateFootsteps();
  updateOrbitTour(Math.min(elapsed, .25));
  if(searchPaintPending && lastDraw!==-Infinity){
    searchPaintPending=false;
    return;
  }
  if(pointerInSearchSidebar){
    const idle=(cameraMode==='iso'||cameraMode==='top') && !controls.isGliding && !orbitTour
      && !bookNavigator?.isNavigating() && !bookNavigator?.getCharacter()?.visible;
    if(now-lastDraw < (idle ? 100 : 31)) return;
  }
  lastDraw = now;
  searchPaintPending=false;
  syncTopViewStairs();
  if (selectionBox) selectionBox.update();
  bookNavigator?.updateSign();
  renderer.render(scene, camera);
});
if(buildingOverview)import('./campus-surroundings.js?v=20261124-pocket-city-campus-v1').then(({addCampusSurroundings})=>addCampusSurroundings(scene,THREE)).catch(error=>{console.error('주변 지도 로딩 오류',error);toast('주변 지도를 불러오지 못했습니다.');});}catch(error){$('loading').textContent=isAdminPage?'관리자 화면 오류: '+(error instanceof Error?error.message:String(error)):'평면도 데이터를 불러오지 못했습니다. 새로고침해 주세요.';console.error(error);}}
start();
