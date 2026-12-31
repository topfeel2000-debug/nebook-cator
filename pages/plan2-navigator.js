import { joinStairPath, stairYaw } from './entrance-walkway.js?v=20261216-recessed-v2';
import { ARRIVAL_CLEARANCE, shelfFootprintDistance } from './arrival-clearance.js?v=20261201-v1';
import { createRouteReportPlan, advanceRouteReport } from './route-progress-reports.js?v=20261201-v1';
import { createBookLocationSign } from './book-location-sign.js?v=20261123-location-sign-roof-v1';
import { createShelfTargetHighlight } from './shelf-target-highlight.js?v=20261112-shelf-boards-4cm-v1';
import { bookQuest } from './book-quest.js?v=20261230-usage-v1';
import { GLTFLoader } from './vendor/GLTFLoader.js?v=20261021-characterfix3';
import { t } from './language.js?v=20261217-live-search-v1';

let step = 0.25;
const compass = [[1,0],[-1,0],[0,1],[0,-1]];
const characterRadius = 0.24;

export function createBookNavigator(THREE, scene, controls, camera, getLayout, getObjects, isBlocked, isFollowView = () => false, options = {}) {
  const $ = id => document.getElementById(id);
  let spawn = options.spawn || new THREE.Vector3(-1.65, 0, 10.5);
  let entranceStage = typeof options.entranceStage==='function'?options.entranceStage():options.entranceStage;
  const status = $('bookStatus');
  let selected = null, character = null, mixer = null, activeAction = null;
  let route = null, targetMarker = null, targetHighlight = null, runningAnimation = 'Idle';
  let missionCalloutActive = false, routeSerial = 0;
  const stopRouteReport = () => window.dispatchEvent(new CustomEvent('nebookator:route-report-stop'));
  function announceMissionCallout(phase) {
    if (phase === 'start') {
      if (missionCalloutActive) return;
      missionCalloutActive = true;
    } else {
      if (!missionCalloutActive) return;
      missionCalloutActive = false;
    }
    window.dispatchEvent(new CustomEvent('nebookator:mission-callout', { detail: { phase } }));
  }
  let movementPaused=false, animationBeforePause='Walk', statusBeforePause='';
  let recommendedQueue = [], recommendedIndex = 0, recommendedWaitingForNext = false;
  function cancelRecommendedRoute(){
    recommendedQueue=[];recommendedIndex=0;recommendedWaitingForNext=false;
    document.dispatchEvent(new CustomEvent('ai-navigation-tour',{detail:{phase:'cancelled'}}));
  }
  function announceRecommendedRoute(phase){
    document.dispatchEvent(new CustomEvent('ai-navigation-tour',{detail:{phase,currentIndex:recommendedIndex,total:recommendedQueue.length,hasNext:recommendedIndex<recommendedQueue.length}}));
  }
  function showRecommendedBook(book,phase){
    document.dispatchEvent(new CustomEvent('ai-navigation-book',{detail:{reg:book?.reg??null,phase}}));
  }
  // A route probes the same quarter-metre cells for every destination and tour leg.
  // Keep collision results only for the current route calculation so edits stay fresh.
  const routeCollisionCache = new Map();
  let routeCharacterRadius = characterRadius;
  let loadComplete = false, climbingEntrance = false, entranceClimbTime = 0, entranceClimbed = !entranceStage, routeAfterEntrance = false, revealRequested = false, entranceClimbRequested = false;
  let stagedEntranceRoute=null;
  let entranceIntroRequested = false, entranceIntroActive = false, introStart, introLanding, introDistance = 0, introSpeed = 0;
  const actions = {};
  let arrivalPose=null,gestureBones=null;
  const arrivalVariants=['rightPoint','leftPoint','present','rightPump','leftPump','victory','salute','heartThenPoint'];
  let arrivalBag=[],lastArrivalVariant=null;
  const smoothstep=value=>{const t=Math.max(0,Math.min(1,value));return t*t*(3-2*t);};

  function nextArrivalVariant(){
    if(!arrivalBag.length){
      arrivalBag=[...arrivalVariants];
      for(let i=arrivalBag.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[arrivalBag[i],arrivalBag[j]]=[arrivalBag[j],arrivalBag[i]];}
      if(arrivalBag.at(-1)===lastArrivalVariant)[arrivalBag[0],arrivalBag[arrivalBag.length-1]]=[arrivalBag.at(-1),arrivalBag[0]];
    }
    return lastArrivalVariant=arrivalBag.pop();
  }

  function aimBoneAt(bone,tip,target,weight){
    if(!bone||!tip||weight<=0)return;
    const origin=bone.getWorldPosition(new THREE.Vector3());
    const direction=tip.getWorldPosition(new THREE.Vector3()).sub(origin);
    const desired=target.clone().sub(origin);
    if(direction.lengthSq()<1e-6||desired.lengthSq()<1e-6)return;
    const parent=bone.parent.getWorldQuaternion(new THREE.Quaternion());
    const delta=new THREE.Quaternion().setFromUnitVectors(direction.normalize(),desired.normalize());
    const localDelta=parent.clone().invert().multiply(delta).multiply(parent);
    bone.quaternion.premultiply(new THREE.Quaternion().slerp(localDelta,weight));
    bone.updateWorldMatrix(false,true);
  }
  function updateArrivalPose(dt){
    if(!arrivalPose||!character)return;
    const pose=arrivalPose;pose.time+=dt;
    const turn=smoothstep(pose.time/.32);
    character.rotation.y=pose.startYaw+pose.yawDelta*turn;
    character.updateWorldMatrix(true,true);
    const time=pose.time,kind=pose.kind;
    const strength=smoothstep((time-.12)/.38)*(1-smoothstep((time-1.42)/.48));
    const bounce=Math.sin(Math.PI*smoothstep((time-.55)/.62));
    // These targets are in metres relative to the character's feet. The model
    // has no victory clips, so layer a brief upper-body gesture over Idle.
    const local=(x,y,z)=>character.position.clone().add(new THREE.Vector3(x,y,z).applyAxisAngle(new THREE.Vector3(0,1,0),character.rotation.y));
    const arm=(side,elbow,hand,weight=strength)=>{
      const bones=side==='left'?gestureBones?.left:gestureBones?.right;
      if(!bones)return;
      aimBoneAt(bones.arm,bones.forearm,elbow,weight);
      aimBoneAt(bones.forearm,bones.hand,hand,weight*.92);
    };
    const point=(side,weight=strength)=>{
      const target=pose.target.clone();target.y=Math.min(2.3,target.y+.12*bounce);
      const bones=side==='left'?gestureBones?.left:gestureBones?.right;
      if(!bones)return;
      aimBoneAt(bones.arm,bones.forearm,target,weight);
      aimBoneAt(bones.forearm,bones.hand,target,weight*.55);
    };
    if(kind==='rightPoint')point('right');
    else if(kind==='leftPoint')point('left');
    else if(kind==='present'){
      arm('left',local(-.55,1.34,-.22),local(-.5,1.5,-.65));
      arm('right',local(.55,1.34,-.22),local(.5,1.5,-.65));
    }else if(kind==='rightPump'||kind==='leftPump'){
      const sign=kind==='rightPump'?1:-1;
      arm(sign>0?'right':'left',local(sign*.62,1.38,-.22),local(sign*.68,1.72+.2*bounce,-.32));
    }else if(kind==='victory'){
      arm('left',local(-.72,1.48,-.15),local(-.82,1.84+.12*bounce,-.22));
      arm('right',local(.72,1.48,-.15),local(.82,1.84+.12*bounce,-.22));
    }else if(kind==='salute'){
      arm('right',local(.55,1.38,-.28),local(.18,1.75,-.3));
    }else if(kind==='heartThenPoint'){
      const first=strength*(1-smoothstep((time-.72)/.24));
      arm('right',local(.43,1.28,-.25),local(.08,1.42,-.31),first);
      point('right',strength*smoothstep((time-.7)/.3));
    }
    if(gestureBones?.head){
      const head=gestureBones.head;
      const nod=(kind==='salute'?-.09:.11)*Math.sin(2*Math.PI*(time-.46)/.72)*strength;
      head.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),nod));
      if(kind==='present'||kind==='heartThenPoint')head.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,0,1),.08*strength));
    }
    if(!pose.flashed&&time>=.58){pose.flashed=true;targetHighlight?.flash();}
    if(time>=1.9)arrivalPose=null;
  }
  function celebrateArrival(point){
    if(!character||!point||window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)return;
    const dx=point.x-character.position.x,dz=point.z-character.position.z;
    const goalYaw=Math.atan2(dx,dz)+Math.PI;
    const yawDelta=Math.atan2(Math.sin(goalYaw-character.rotation.y),Math.cos(goalYaw-character.rotation.y));
    const variant=nextArrivalVariant();
    const safeVariant=shelfClearance(character.position)<.75?'salute':variant;
    arrivalPose={time:0,kind:safeVariant,target:point.clone(),startYaw:character.rotation.y,yawDelta,flashed:false};
  }

  function setAnimation(name, fade = .3) {
    const next = actions[name];
    if (!next) return;
    if (next !== activeAction) {
      next.reset(); next.enabled = true; next.setEffectiveWeight(1); next.play();
      if (activeAction) activeAction.crossFadeTo(next, fade, false);
      activeAction = next;
    }
    runningAnimation = name;
    document.querySelectorAll('[data-character-animation]').forEach(button => {
      button.classList.toggle('active', button.dataset.characterAnimation === name);
    });
  }
  function standStill(fade=.3){
    setAnimation('Idle',fade);
    // Keep the idle pose facing up the stair run.
    if(character&&!entranceClimbed&&!entranceIntroActive&&!climbingEntrance&&!route&&entranceStage?.[0]&&character.position.distanceTo(entranceStage[0])<.2)
      character.rotation.y=stairYaw(entranceStage);
  }

  function toggleMovementPause(){
    if(!route&&!climbingEntrance&&!entranceIntroActive)return false;
    if(!movementPaused){
      stopRouteReport();movementPaused=true;animationBeforePause=runningAnimation==='Idle'?'Walk':runningAnimation;statusBeforePause=status.textContent;
      standStill(.12);status.textContent=t('movementPaused');
    }else{
      movementPaused=false;setAnimation(animationBeforePause,.12);status.textContent=statusBeforePause;
    }
    return true;
  }

  function shelfFor(book) {
    const shelves = getLayout().filter(item => item.type === 'shelf');
    return book?.shelfId ? shelves.find(item => item.id === book.shelfId) || null : null;
  }

  function clearTargetDisplay() {
    arrivalPose=null;
    targetHighlight?.dispose();targetHighlight=null;
    if (targetMarker) { targetMarker.userData.locationSign?.dispose(); scene.remove(targetMarker); targetMarker.traverse(obj => { obj.geometry?.dispose(); if (obj.material?.map) obj.material.map.dispose(); obj.material?.dispose(); }); targetMarker = null; }
  }

  function clearRoute() {
    stopRouteReport();
    movementPaused=false;
    route = null;
    stagedEntranceRoute=null;routeAfterEntrance=false;
    options.onNavigationEnd?.();
    clearTargetDisplay();
  }

  function cancelNavigation(){
    if(recommendedQueue.length)cancelRecommendedRoute();
    missionCalloutActive=false;
    climbingEntrance=false;
    entranceIntroActive=false;
    entranceClimbRequested=false;
    entranceIntroRequested=false;
    clearRoute();
    standStill();
    status.textContent=selected?t('selectedGuide'):bookQuest.ready?'':t('characterAndBooksLoading');
  }
  function enterFreeExplore(){
    cancelNavigation();
    // Free exploration begins inside the library; the next book route starts
    // from the visitor's current position instead of replaying the stairs.
    entranceClimbed=true;
  }

  function selectBook(book) {
    const arrivedAtPreviousBook=!route&&!climbingEntrance&&!entranceIntroActive&&!!targetHighlight;
    if(!arrivedAtPreviousBook)missionCalloutActive=false;
    selected = book;
    bookQuest.markSelected(book);
    if(!arrivedAtPreviousBook)clearRoute();
    const shelf = shelfFor(book);
    const canNavigate = book.status === 'placed' && !!shelf;
    $('navigateBook').disabled = !loadComplete || !canNavigate || options.canNavigate?.()===false;
    if (loadComplete) status.textContent = canNavigate ? t('selectedGuide') : t('locationUnconfirmed');
  }

  function navigateSelectedBook(){
    if(!selected||$('navigateBook').disabled)return;
    cancelRecommendedRoute();showRecommendedBook(null);clearTargetDisplay();startRoute();
  }

  window.addEventListener('keydown',event=>{
    if(event.key!=='Enter'||event.repeat||event.isComposing||event.keyCode===229||event.ctrlKey||event.altKey||event.metaKey)return;
    if(!selected||$('navigateBook').disabled||$('findBookPanel')?.hidden||document.querySelector('dialog[open]'))return;
    if(event.target?.closest?.('button,input,textarea,select,a,[contenteditable="true"]'))return;
    event.preventDefault();navigateSelectedBook();
  });

  for (const button of document.querySelectorAll('[data-character-animation]')) {
    button.onclick = () => {
      if (!loadComplete) return;
      if (button.dataset.characterAnimation === 'Idle') {
        clearRoute(); standStill();
        status.textContent = t('standing');
      } else if (route) {
        setAnimation(button.dataset.characterAnimation);
        status.textContent = button.dataset.characterAnimation === 'Run' ? t('movingRun') : t('movingWalk');
      } else {
        setAnimation(button.dataset.characterAnimation);
        status.textContent = t('selectBook');
      }
    };
  }

  function key(x, z) { return `${x},${z}`; }
  function worldKey(x, z) { return [Math.round(x / step), Math.round(z / step)]; }
  function heuristic(ax, az, bx, bz) { return Math.abs(ax - bx) + Math.abs(az - bz); }
  function heapPush(heap, node) {
    let i = heap.length; heap.push(node);
    while (i) { const p = (i - 1) >> 1; if (heap[p].f <= node.f) break; heap[i] = heap[p]; i = p; }
    heap[i] = node;
  }
  function heapPop(heap) {
    const first = heap[0], last = heap.pop();
    if (heap.length) {
      let i = 0;
      while (true) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1].f < heap[c].f) c++; if (heap[c].f >= last.f) break; heap[i] = heap[c]; i = c; }
      heap[i] = last;
    }
    return first;
  }

  function routeBlocked(x, z) {
    const cacheKey = `${x},${z}`;
    if (routeCollisionCache.has(cacheKey)) return routeCollisionCache.get(cacheKey);
    const r = routeCharacterRadius, d = r * .72;
    const blocked = [[0,0],[r,0],[-r,0],[0,r],[0,-r],[d,d],[d,-d],[-d,d],[-d,-d]].some(([dx,dz]) => isBlocked(x + dx, z + dz));
    routeCollisionCache.set(cacheKey, blocked);
    return blocked;
  }

  function findPathToAny(goals, startPoint = spawn) {
    if (!goals.length) return null;
    const [sx, sz] = worldKey(startPoint.x, startPoint.z);
    const start = key(sx, sz), goalCells = new Map();
    for (const point of goals) {
      const [gx, gz] = worldKey(point.x, point.z);
      goalCells.set(key(gx, gz), {x:gx,z:gz,point});
    }
    const targets=[...goalCells.values()];
    const nearest = (x,z) => {
      let best = Infinity;
      for (const goal of targets) best = Math.min(best,heuristic(x,z,goal.x,goal.z));
      return best;
    };
    const frontier = [], best = new Map([[start, 0]]), parent = new Map();
    heapPush(frontier, { x: sx, z: sz, f: nearest(sx, sz) });
    let visited = 0;
    while (frontier.length && visited++ < (step<.25?65000:26000)) {
      const current = heapPop(frontier), ck = key(current.x, current.z);
      if (goalCells.has(ck)) {
        const nodes = [[current.x, current.z]];
        let at = ck;
        while (at !== start) { at = parent.get(at); if (!at) return null; const [x,z] = at.split(',').map(Number); nodes.push([x,z]); }
        nodes.reverse();
        const raw = nodes.map(([x,z]) => new THREE.Vector3(x * step, 0.025, z * step));
        return {point:goalCells.get(ck).point,path:smooth(raw)};
      }
      if (current.g !== undefined && current.g !== best.get(ck)) continue;
      for (const [dx, dz] of compass) {
        const x = current.x + dx, z = current.z + dz, wx = x * step, wz = z * step, nk = key(x,z);
        const g = best.get(ck) + 1;
        if (g >= (best.get(nk) ?? Infinity)) continue;
        if (routeBlocked(wx,wz) || !gateStepClear(current.x*step,current.z*step,wx,wz)) continue;
        best.set(nk, g); parent.set(nk, ck);
        heapPush(frontier, { x, z, g, f: g + nearest(x,z) });
      }
    }
    return null;
  }

  function smooth(points) {
    if (points.length < 3) return points;
    const out = [points[0]]; let from = 0;
    while (from < points.length - 1) {
      let to = points.length - 1;
      while (to > from + 1 && !clearSegment(points[from], points[to])) to--;
      out.push(points[to]); from = to;
    }
    return out;
  }
  function roundCorners(points){
    if(points.length<3)return points;
    const rounded=[points[0]];
    for(let i=1;i<points.length-1;i++){
      const before=points[i].clone().sub(points[i-1]),after=points[i+1].clone().sub(points[i]);
      const beforeLength=before.length(),afterLength=after.length();
      if(beforeLength<.12||afterLength<.12){rounded.push(points[i]);continue;}
      before.normalize();after.normalize();
      const angle=Math.acos(THREE.MathUtils.clamp(before.dot(after),-1,1));
      if(angle<.2){rounded.push(points[i]);continue;}
      const cut=Math.min(.3,beforeLength*.32,afterLength*.32);
      const entry=points[i].clone().addScaledVector(before,-cut),exit=points[i].clone().addScaledVector(after,cut);
      const curve=[entry];
      for(const t of [.25,.5,.75,1])curve.push(entry.clone().multiplyScalar((1-t)**2).addScaledVector(points[i],2*(1-t)*t).addScaledVector(exit,t*t));
      let clear=true,from=rounded.at(-1);
      // Sample even short arcs so the rounded turn cannot clip a gate post.
      for(const point of curve){
        if(routeBlocked(point.x,point.z)||!clearSegment(from,point)){clear=false;break;}
        from=point;
      }
      if(clear)rounded.push(...curve);else rounded.push(points[i]);
    }
    rounded.push(points.at(-1));return rounded;
  }
  function routePointAt(route,distance){
    const cumulative=route.cumulative,last=route.points.length-1;
    distance=THREE.MathUtils.clamp(distance,0,route.length);
    let index=0;while(index<last-1&&cumulative[index+1]<distance)index++;
    const span=cumulative[index+1]-cumulative[index],alpha=span?(distance-cumulative[index])/span:1;
    return route.points[index].clone().lerp(route.points[index+1],alpha);
  }
  // One-way travel is an edge constraint. Check both the initial A* path
  // and every shortcut or rounded turn, with full shoulder room at the gate.
  function gateStepClear(x,z,nextX,nextZ) {
    return routeGates.every(gate=>gate.canTravel(x,z,nextX,nextZ,characterRadius));
  }
  function clearSegment(a, b) {
    if (!gateStepClear(a.x,a.z,b.x,b.z)) return false;
    const distance = a.distanceTo(b);
    const count = Math.ceil(distance / (distance < 1 ? .04 : .18));
    for (let i = 1; i < count; i++) { const t = i / count; if (routeBlocked(THREE.MathUtils.lerp(a.x,b.x,t), THREE.MathUtils.lerp(a.z,b.z,t))) return false; }
    return true;
  }

  function bayCountFor(shelfId) {
    if (shelfId === 'A01') return 4;
    if (shelfId?.startsWith('A')) return 5;
    if (shelfId === 'B01') return 5;
    if (['B02','B03','B04','B05','B07','B08','B09','B10','D01','D02','D03','D05'].includes(shelfId)) return 7;
    if (shelfId === 'B06') return 5;
    if (shelfId?.startsWith('C')) return 4;
    if (shelfId === 'D04') return 6;
    return 1;
  }

  let arrivalShelves=[],routeGates=[];
  function refreshRouteObjects(){
    const objects=getObjects();
    routeGates=objects.map(group=>group.userData.passage).filter(Boolean);
    arrivalShelves=objects.filter(group=>group.userData.item?.type==='shelf').map(group=>{
      group.updateWorldMatrix(true,false);
      return {group,item:group.userData.item};
    });
  }
  function shelfClearance(point){
    let distance=Infinity;
    for(const {group,item} of arrivalShelves){
      const local=group.worldToLocal(point.clone());
      distance=Math.min(distance,shelfFootprintDistance(local.x,local.z,item.w+.12,item.d+.08));
    }
    return distance;
  }
  function safeArrivalPoint(point,shelf,book){
    if(shelfClearance(point)<ARRIVAL_CLEARANCE)return false;
    // Keep adjustments on the face holding the selected book.
    if(book?.status==='placed'&&book.shelfId===shelf.id){
      const group=getObjects().find(object=>object.userData.item.id===shelf.id);
      if(group){
        const local=group.worldToLocal(point.clone());
        const front=shelf.id==='A01'?book.face!=='뒤':book.face==='앞';
        if((front?-local.z:local.z)<shelf.d/2)return false;
      }
    }
    return true;
  }
  function destinationOptions(shelf, book, approach) {
    const group = getObjects().find(object => object.userData.item.id === shelf.id);
    if (!group) return [];
    group.updateWorldMatrix(true, false);
    if (shelf.id === 'A01') {
      // A01's front is local -Z (east). The published sofa can be moved by
      // the editor, so measure its actual edge instead of assuming a side.
      const front=book?.face!=='뒤';
      const bayCount=shelf.shelfBays||bayCountFor(shelf.id);
      const bayFraction=book?.bay?((book.bay-.5)/bayCount):.5;
      const bookX=shelf.w*(front ? .5-bayFraction : bayFraction-.5);
      const candidates=[];
      let frontOffsets=[.72,.62,.82];
      if(front){
        const sofa=getLayout().find(item=>item.id==='F-SOFA-A01-4SEAT');
        const sofaGroup=getObjects().find(object=>object.userData.item.id==='F-SOFA-A01-4SEAT');
        if(sofa&&sofaGroup){
          sofaGroup.updateWorldMatrix(true,false);
          const nearSofaEdge=Math.max(...[-1,1].flatMap(x=>[-1,1].map(z=>
            group.worldToLocal(sofaGroup.localToWorld(new THREE.Vector3(x*sofa.w/2,0,z*sofa.d/2))).z)));
          const aisleWidth=-shelf.d/2-nearSofaEdge;
          if(aisleWidth>.3)frontOffsets=[aisleWidth/2,aisleWidth*.45,aisleWidth*.55].map(value=>Math.max(.55,value));
        }
      }
      const alongOptions=approach==='frontEnd'?[-shelf.w/2-.55,-shelf.w/2-.85,shelf.w/2+.55,shelf.w/2+.85]:[bookX,0,-shelf.w*.2,shelf.w*.2];
      const faceOffsets=front?frontOffsets:[.55,.65,.8];
      for(const along of alongOptions)for(const faceOffset of faceOffsets){
        const localZ=(front?-1:1)*(shelf.d/2+faceOffset);
        const world=group.localToWorld(new THREE.Vector3(along,0,localZ));
        const point=new THREE.Vector3(Math.round(world.x/step)*step,.025,Math.round(world.z/step)*step);
        if(!routeBlocked(point.x,point.z)&&safeArrivalPoint(point,shelf,book)&&!candidates.some(p=>p.distanceToSquared(point)<.001))candidates.push(point);
      }
      return candidates;
    }
    if (book?.status === 'placed' && book.shelfId === shelf.id && book.bay) {
      const bayCount = shelf.shelfBays||bayCountFor(shelf.id), front = book.face === '앞';
      const leftToRightFraction = (book.bay - .5) / bayCount;
      // The east-facing front is local -Z; its first bay is at local +X.
      const bayLength=shelf.w+(shelf.endPanelThicknessRevision===2?.12:shelf.endPanelThicknessRevision===1?.04:0);
      const localX = bayLength * (front ? .5 - leftToRightFraction : -.5 + leftToRightFraction);
      const localZ = front ? -shelf.d / 2 - .72 : shelf.d / 2 + .72;
      const bayWidth = bayLength / bayCount;
      const targets = [0, -.16, .16, -.32, .32].map(offset => new THREE.Vector3(localX + offset * bayWidth, 0, localZ));
      return targets.map(local => group.localToWorld(local))
        .map(point => new THREE.Vector3(Math.round(point.x / step) * step, 0, Math.round(point.z / step) * step))
        .map(point=>nearestClear(point,candidate=>safeArrivalPoint(candidate,shelf,book))).filter(Boolean);
    }
    // Check the full shelf face: a column may block only its midpoint.
    const candidates=[];
    for(const offset of [0,-.2,.2,-.4,.4]){
      if(!shelf.shelfFaces)candidates.push(new THREE.Vector3(shelf.w*offset,0,shelf.d/2+.72));
      candidates.push(new THREE.Vector3(shelf.w*offset,0,-shelf.d/2-.72));
      if(!shelf.shelfFaces)candidates.push(new THREE.Vector3(shelf.w/2+.72,0,shelf.d*offset),new THREE.Vector3(-shelf.w/2-.72,0,shelf.d*offset));
    }
    return candidates.map(local=>group.localToWorld(local)).map(point=>new THREE.Vector3(Math.round(point.x/step)*step,0,Math.round(point.z/step)*step)).map(point=>nearestClear(point,candidate=>safeArrivalPoint(candidate,shelf,book))).filter(Boolean);
  }

  function nearestClear(point,accept=()=>true) {
    if (!routeBlocked(point.x, point.z)&&accept(point)) return point;
    for (let radius = 1; radius <= 6; radius++) {
      for (let dx = -radius; dx <= radius; dx++) for (let dz = -radius; dz <= radius; dz++) {
        const candidate = new THREE.Vector3(point.x + dx * step, .025, point.z + dz * step);
        if (!routeBlocked(candidate.x, candidate.z)&&accept(candidate)) return candidate;
      }
    }
    return null;
  }

  function makeMarker(point,shelf,book){
    const shelfObject=getObjects().find(object=>object.userData.item.id===shelf.id);
    return createBookLocationSign(THREE,scene,camera,point,shelf,shelfObject,()=>character,book?.location);
  }

  function planRoute(shelf,book,startPoint){
    refreshRouteObjects();
    routeCollisionCache.clear();
    // The rear A01 aisle is narrow; its front uses normal character clearance.
    routeCharacterRadius=shelf.id==='A01'&&book?.face==='뒤' ? .10 : characterRadius;
    try {
    const origin=startPoint.clone();
    if(routeBlocked(origin.x,origin.z)){
      const clearOrigin=nearestClear(origin);
      if(!clearOrigin){routeCollisionCache.clear();return {error:'originBlocked'};}
      origin.copy(clearOrigin);
    }
    const tryApproach=(getGoals,refine=true)=>{
      let found=findPathToAny(getGoals(),origin);
      // Resolve narrow passages that fall between the ordinary grid cells.
      if(!found&&refine&&book?.status==='placed'){
        step=.125;routeCollisionCache.clear();
        try{found=findPathToAny(getGoals(),origin);}
        finally{step=.25;routeCollisionCache.clear();}
      }
      return found;
    };
    const refinedApproach=getGoals=>{
      step=.125;routeCollisionCache.clear();
      try{return findPathToAny(getGoals(),origin);}
      finally{step=.25;routeCollisionCache.clear();}
    };
    // The real sofa-to-A01 front aisle has room for the avatar, but its
    // centerline falls between quarter-metre grid cells in the live layout.
    let chosen=tryApproach(()=>destinationOptions(shelf,book));
    if(!chosen&&shelf.id==='A01'){
      chosen=tryApproach(()=>destinationOptions(shelf,book,'frontEnd'),false);
      if(!chosen)chosen=refinedApproach(()=>destinationOptions(shelf,book,'frontEnd'));
      if(chosen)chosen.frontEntrance=true;
    }
    if(!chosen&&book?.status==='placed'&&shelf.id!=='A01')chosen=findPathToAny(destinationOptions(shelf,null),origin);
    if(!chosen){routeCollisionCache.clear();return {error:'noPath'};}
    const floorOrigin=new THREE.Vector3(origin.x,.025,origin.z);
    const points=roundCorners(joinStairPath(floorOrigin,entranceStage,chosen.path,
      (from,to)=>!routeBlocked(to.x,to.z)&&clearSegment(from,to)));
    const total=points.slice(1).reduce((sum,p,i)=>sum+p.distanceTo(points[i]),0);
    const cumulative=[0];for(let i=1;i<points.length;i++)cumulative.push(cumulative[i-1]+points[i-1].distanceTo(points[i]));
    routeCollisionCache.clear();
    return {shelf,book,origin,chosen,points,total,cumulative};
    } finally { routeCharacterRadius=characterRadius; routeCollisionCache.clear(); }
  }
  function reportStart() {
    window.dispatchEvent(new CustomEvent('nebookator:usage',{detail:{event:'start',book:selected}}));
  }
  function startRoute() {
    const shelf = selected && shelfFor(selected);
    if (!shelf || !loadComplete || options.canNavigate?.()===false) return;
    if(entranceIntroActive){entranceIntroActive=false;character.position.copy(entranceStage[0]);}
    entranceIntroRequested=false;
    character.visible=true;
    if(climbingEntrance){
      const planned=planRoute(shelf,selected,spawn);
      if(planned.error){status.textContent=t(planned.error);return;}
      reportStart();
      stagedEntranceRoute=planned;routeAfterEntrance=true;return;
    }
    if(!entranceClimbed){
      const planned=planRoute(shelf,selected,spawn);
      if(planned.error){standStill();status.textContent=t(planned.error);return;}
      reportStart();
      stagedEntranceRoute=planned;
      climbingEntrance=true;entranceClimbTime=0;routeAfterEntrance=true;if(entranceStage?.length){character.position.copy(entranceStage[0]);character.rotation.y=stairYaw(entranceStage);}
      announceMissionCallout('start');
      options.onNavigationStart?.();
      options.onEntranceClimbStart?.();
      setAnimation('Walk');
      status.textContent=t('entranceStarting');
      return;
    }
    const continuingFromStairs=stagedEntranceRoute?.book===selected;
    const planned=continuingFromStairs?stagedEntranceRoute:planRoute(shelf,selected,character.position);
    clearRoute();status.textContent=t('routeSearching',{name:shelf.name});
    if(planned.error){standStill();status.textContent=t(planned.error);return;}
    if (!continuingFromStairs) reportStart();
    const {chosen,points}=planned;
    // A genuine obstruction at a non-stair origin can still require a connector.
    const routePoints=points.slice(),landing=character.position.clone();
    if(landing.distanceTo(routePoints[0])>.05)routePoints.unshift(landing);
    const cumulative=[0];for(let i=1;i<routePoints.length;i++)cumulative.push(cumulative[i-1]+routePoints[i-1].distanceTo(routePoints[i]));
    const total=cumulative.at(-1)||0;
    const shelfObject=getObjects().find(object=>object.userData.item.id===shelf.id);
    targetHighlight=createShelfTargetHighlight(THREE,shelfObject,shelf,selected,chosen.point,{persistentRoof:true});
    targetMarker = makeMarker(chosen.point,shelf,selected);
    route = {id:++routeSerial,reports:createRouteReportPlan(total),points:routePoints,cumulative,index:0,length:total,progress:0,speed:continuingFromStairs ? .55 : 0,shelf};
    stagedEntranceRoute=null;
    announceMissionCallout('start');
    const mid = points[Math.floor(points.length/2)], distance = Math.max(18,Math.min(33,total*.85+12));
    if(options.onNavigationStart){options.onNavigationStart();}
    else if (!isFollowView() && (options.canReframe?.() ?? true)) { controls.enabled=true; controls.target.set(mid.x,0,mid.z);
      camera.position.set(mid.x+distance*.78,distance*.92,mid.z+distance*.9); camera.lookAt(controls.target); controls.update(); }
    setAnimation('Walk'); status.textContent = t('bookMoving',{title:selected.title,location:selected.location});
  }
  function revealCharacter({climbEntrance=false}={}){
    revealRequested=true;
    if(climbEntrance)entranceClimbRequested=true;
    if(!character)return;
    character.visible=true;
    if(entranceClimbRequested&&!entranceClimbed&&entranceStage?.length){
      entranceClimbRequested=false;climbingEntrance=true;entranceClimbTime=0;routeAfterEntrance=false;if(entranceStage?.length){character.position.copy(entranceStage[0]);character.rotation.y=stairYaw(entranceStage);}clearRoute();setAnimation('Walk');
      status.textContent=t('stairsClimbing');
    }else if(!route&&!climbingEntrance&&!entranceIntroActive)standStill();
  }
  function beginEntranceIntro(){
    if(!character||!entranceStage?.length)return;
    const first=entranceStage[0];
    introLanding=first.clone().add(new THREE.Vector3(0,-.15-(options.entranceFootClearance||0),1.04));
    camera.updateMatrixWorld(true);
    const landingView=introLanding.clone().applyMatrix4(camera.matrixWorldInverse);
    const depth=Math.max(.1,-landingView.z),halfViewWidth=depth*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))*camera.aspect;
    landingView.x=-halfViewWidth*1.08;
    introStart=landingView.applyMatrix4(camera.matrixWorld);
    introDistance=0;introSpeed=4.4;entranceIntroActive=true;entranceIntroRequested=false;
    character.position.copy(introStart);
    const runDirection=introLanding.clone().sub(introStart);
    character.rotation.y=Math.atan2(runDirection.x,runDirection.z)+Math.PI;
    character.visible=true;
    clearRoute();setAnimation('Run');status.textContent=t('entranceIntro');
  }
  function startEntranceIntro({replay=false}={}){
    if(replay&&entranceStage?.length){clearRoute();climbingEntrance=false;entranceClimbed=false;entranceIntroActive=false;}
    if(!entranceStage?.length||entranceClimbed||climbingEntrance||route)return false;
    revealRequested=true;
    if(!entranceIntroActive){entranceIntroRequested=true;if(loadComplete)beginEntranceIntro();}
    return true;
  }
  function hideCharacter(){revealRequested=false;entranceClimbRequested=false;entranceIntroRequested=false;entranceIntroActive=false;if(character)character.visible=false;}
  bookQuest.connect({
    select(book) {
      cancelRecommendedRoute();showRecommendedBook(null);selectBook(book);
    },
    go: navigateSelectedBook,
    ready() {
      if (loadComplete && status.textContent === t('characterAndBooksLoading')) status.textContent = '';
    },
  });
  $('navigateBook').onclick = navigateSelectedBook;
  function startRecommendedRoute(regs){
    if(!loadComplete||!bookQuest.ready){status.textContent=t('characterReady');return false;}
    recommendedQueue=regs.slice(0,8).map(bookQuest.getBook).filter(book=>book?.status==='placed'&&shelfFor(book));
    recommendedIndex=0;recommendedWaitingForNext=false;
    if(!recommendedQueue.length){status.textContent=t('noPlaced');return false;}
    const first=recommendedQueue[recommendedIndex++];selectBook(first);showRecommendedBook(first,'moving');startRoute();announceRecommendedRoute('moving');return true;
  }
  function advanceRecommendedRoute(){
    if(!recommendedWaitingForNext||recommendedIndex>=recommendedQueue.length)return false;
    recommendedWaitingForNext=false;
    const next=recommendedQueue[recommendedIndex++];selectBook(next);showRecommendedBook(next,'moving');startRoute();announceRecommendedRoute('moving');return true;
  }

  const loader = new GLTFLoader();
  loader.load('./models/Soldier.glb', gltf => {
    character = gltf.scene; character.name='BookFinderCharacter';const bounds=new THREE.Box3().setFromObject(character),size=new THREE.Vector3();bounds.getSize(size);character.userData.sourceHeight=size.y||1;character.userData.sourceMinY=bounds.min.y;character.scale.setScalar((options.height||1.9238133604241214)/character.userData.sourceHeight);character.position.copy(entranceStage?.[0]||spawn);character.visible=!options.initiallyHidden;scene.add(character);options.onCharacterLoaded?.(character);
    character.traverse(object=>{if(object.isMesh){object.castShadow=true;object.frustumCulled=false;}});
    mixer = new THREE.AnimationMixer(character);
    for (const clip of gltf.animations) actions[clip.name]=mixer.clipAction(clip);
    gestureBones={
      right:{arm:character.getObjectByName('mixamorigRightArm'),forearm:character.getObjectByName('mixamorigRightForeArm'),hand:character.getObjectByName('mixamorigRightHand')},
      left:{arm:character.getObjectByName('mixamorigLeftArm'),forearm:character.getObjectByName('mixamorigLeftForeArm'),hand:character.getObjectByName('mixamorigLeftHand')},
      head:character.getObjectByName('mixamorigHead'),
    };
    loadComplete=!!(actions.Idle&&actions.Walk&&actions.Run);
    if(!loadComplete){status.textContent=t('modelMissing');return;}
    standStill(); document.querySelectorAll('[data-character-animation]').forEach(button=>button.disabled=false);
    if(entranceIntroRequested)beginEntranceIntro();
    else if(revealRequested)revealCharacter({climbEntrance:entranceClimbRequested});
    $('navigateBook').disabled=!selected||selected.status!=='placed'||!shelfFor(selected);
    status.textContent=bookQuest.ready?'':t('characterAndBooksLoading');
  }, undefined, error=>{console.error('Soldier.glb loading failed:',error);status.textContent=t('characterLoadFailed');});

  function update(dt) {
    if(mixer)mixer.update(dt);
    targetHighlight?.update(dt);
    updateArrivalPose(dt);
    if(movementPaused)return;
    if(entranceIntroActive&&character){
      const first=entranceStage[0];
      const firstLeg=introStart.distanceTo(introLanding),lastLeg=introLanding.distanceTo(first),total=firstLeg+lastLeg;
      // Always begin at full run speed. Short camera-to-stair paths used to
      // trigger the stopping-distance cap immediately, making the entire
      // entrance animation look slow. Start braking only after the approach.
      const remaining=Math.max(0,total-introDistance);
      if(remaining<.12){entranceIntroActive=false;character.position.copy(first);character.rotation.y=stairYaw(entranceStage);standStill(.08);status.textContent=t('characterAtStairs');return;}
      const approachDistance=Math.min(2.8,total*.3),blend=Math.max(0,Math.min(1,(approachDistance-remaining)/Math.min(1.3,approachDistance))),smooth=blend*blend*(3-2*blend);
      const speedLimit=4.4+(1.8-4.4)*smooth,targetSpeed=speedLimit;
      introSpeed+=THREE.MathUtils.clamp(targetSpeed-introSpeed,-6*dt,3.2*dt);
      introDistance=Math.min(total,introDistance+introSpeed*dt);
      if(blend>.52&&runningAnimation==='Run')setAnimation('Walk',.16);
      let desired;
      if(introDistance<firstLeg){
        const direction=introLanding.clone().sub(introStart),t=firstLeg?introDistance/firstLeg:1;
        character.position.lerpVectors(introStart,introLanding,t);
        desired=Math.atan2(direction.x,direction.z)+Math.PI;
      }else{
        const direction=first.clone().sub(introLanding),t=lastLeg?Math.min(1,(introDistance-firstLeg)/lastLeg):1;
        character.position.lerpVectors(introLanding,first,t);
        // The running boot reaches the landing before the character's origin.
        // Lift through the step early; Idle turns across the tread when stopped.
        character.position.y=THREE.MathUtils.lerp(introLanding.y,first.y,Math.min(1,t*2));
        if(lastLeg*(1-t)<.36&&runningAnimation!=='Idle')standStill(.1);
        desired=Math.atan2(direction.x,direction.z)+Math.PI;
      }
      const turn=Math.atan2(Math.sin(desired-character.rotation.y),Math.cos(desired-character.rotation.y));
      character.rotation.y+=THREE.MathUtils.clamp(turn,-2.2*dt,2.2*dt);
      return;
    }
    if(climbingEntrance&&character){
      entranceClimbTime+=dt;
      // Keep the total ascent time steady when the same stair run has more treads.
      const steps=entranceStage.length-1,progress=Math.min(steps,entranceClimbTime*Math.max(1.35,steps*.27));
      const index=Math.min(steps-1,Math.floor(progress)),alpha=progress-index;
      character.position.lerpVectors(entranceStage[index],entranceStage[index+1],alpha);
      character.rotation.y=stairYaw(entranceStage);
      if(progress>=steps){climbingEntrance=false;entranceClimbed=true;character.position.copy(spawn);const continueToRoute=routeAfterEntrance;routeAfterEntrance=false;if(continueToRoute)startRoute();else standStill();}
      return;
    }
    if(!route||!character)return;
    const speedScale=1.6/1.7;
    const maxSpeed=runningAnimation==='Run'?2.8*speedScale:runningAnimation==='Walk'?1.6:0;
    if(maxSpeed===0)return;
    const acceleration=(runningAnimation==='Run'?3.2:2.8)*speedScale;
    const deceleration=(runningAnimation==='Run'?3.8:3.2)*speedScale;
    const remaining=route.length-route.progress;
    let targetSpeed=Math.min(maxSpeed,Math.sqrt(Math.max(0,2*deceleration*remaining)));
    // Slow before a bend so the turn reads as a deliberate change of direction.
    let nextCorner=route.cumulative.findIndex(distance=>distance>route.progress+.04);
    if(nextCorner>0&&nextCorner<route.points.length-1){
      const distance=route.cumulative[nextCorner]-route.progress;
      const incoming=route.points[nextCorner].clone().sub(route.points[nextCorner-1]).normalize();
      const outgoing=route.points[nextCorner+1].clone().sub(route.points[nextCorner]).normalize();
      const turn=Math.acos(THREE.MathUtils.clamp(incoming.dot(outgoing),-1,1));
      const cornerSpeed=maxSpeed*(1-.58*Math.min(1,turn/Math.PI));
      targetSpeed=Math.min(targetSpeed,Math.sqrt(cornerSpeed*cornerSpeed+2*deceleration*distance));
    }
    route.speed+=THREE.MathUtils.clamp(targetSpeed-route.speed,-deceleration*dt,acceleration*dt);
    route.progress=Math.min(route.length,route.progress+route.speed*dt);
    const reportStage=advanceRouteReport(route.reports,dt,route.progress,route.length,maxSpeed);
    if(reportStage)window.dispatchEvent(new CustomEvent('nebookator:route-progress-report',{detail:{routeId:route.id,stage:reportStage}}));
    const point=routePointAt(route,route.progress),lookAhead=routePointAt(route,route.progress+Math.min(.32,route.speed*.22+.1));
    character.position.set(point.x,0,point.z);
    const dx=lookAhead.x-point.x,dz=lookAhead.z-point.z;
    if(Math.hypot(dx,dz)>.001){
      const desired=Math.atan2(dx,dz)+Math.PI;
      const difference=Math.atan2(Math.sin(desired-character.rotation.y),Math.cos(desired-character.rotation.y));
      character.rotation.y+=THREE.MathUtils.clamp(difference,-2.8*dt,2.8*dt);
    }
    if(route.length-route.progress<.018&&route.speed<.18){
      const to=route.points.at(-1);character.position.set(to.x,0,to.z);
      targetMarker?.userData.locationSign?.hideFloorMarker();
      stopRouteReport();route=null;options.onNavigationEnd?.(targetHighlight?.point?.clone(),selected?.shelfId);standStill();
      window.dispatchEvent(new CustomEvent('nebookator:usage',{detail:{event:'arrival'}}));
      announceMissionCallout('arrival');
      celebrateArrival(targetHighlight?.point);
      status.textContent=t('arrivedAt',{title:selected.title,location:selected.location});
      if(recommendedQueue.length){
        showRecommendedBook(selected,'arrived');
        recommendedWaitingForNext=recommendedIndex<recommendedQueue.length;
        announceRecommendedRoute(recommendedWaitingForNext?'waiting':'complete');
        if(!recommendedWaitingForNext){recommendedQueue=[];recommendedIndex=0;}
      }
    }
  }

  return { update, updateSign:()=>targetMarker?.userData.locationSign?.update(), getCharacter: () => character, isNavigating:()=>!!route||climbingEntrance||entranceIntroActive, isPaused:()=>movementPaused, canReportRoute:(id,stage)=>!!route&&route.id===id&&!movementPaused&&runningAnimation!=='Idle'&&(route.length-route.progress)/Math.max(route.speed,1.6)>=3&&route.progress/route.length<.9&&(stage!=='moving'||route.progress/route.length<.6), getStepPhase:()=>activeAction&&runningAnimation!=='Idle'?{name:runningAnimation,time:activeAction.time,duration:activeAction.getClip().duration}:null, toggleMovementPause, startEntranceIntro, revealCharacter, hideCharacter, startRecommendedRoute, advanceRecommendedRoute, enterFreeExplore, layoutChanged(){if(typeof options.entranceStage==='function'){entranceStage=options.entranceStage();if(entranceStage){spawn=entranceStage.at(-1);if(!entranceClimbed&&character&&!climbingEntrance&&!entranceIntroActive)character.position.copy(entranceStage[0]);}else entranceClimbed=true;}routeCollisionCache.clear();clearRoute();if(loadComplete&&!entranceIntroActive)standStill();if(selected)selectBook(selected);if(options.canNavigate?.()===false)status.textContent=t('characterNoRoute');}, clearRoute };
}
