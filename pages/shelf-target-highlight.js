// A translucent volume fills only the numbered face, bay and tier of a shelf.
export function createShelfTargetHighlight(THREE,shelfObject,shelf,slot,arrivalPoint,{persistentRoof=false}={}){
  if(!shelfObject||!Number.isInteger(shelf.shelfBays)||shelf.shelfBays<1)return null;
  shelfObject.updateWorldMatrix(true,false);
  const localArrival=shelfObject.worldToLocal(arrivalPoint.clone());
  const side=slot.face==='앞'?-1:slot.face==='뒤'?1:localArrival.z>0?1:-1,count=shelf.shelfBays;
  const bay=Math.max(1,Math.min(count,slot.bay)),row=Math.max(1,Math.min(6,slot.tier??slot.row));
  const localBay=side<0?count-bay:bay-1;
  // Match the actual upright and divider positions used by standardShelf().
  const bayLength=shelf.w+(shelf.endPanelThicknessRevision===2?.12:shelf.endPanelThicknessRevision===1?.04:0);
  const boundary=index=>index===0?-bayLength/2+.1:index===count?bayLength/2-.1:-bayLength/2+.05+(bayLength-.1)*index/count;
  const x0=boundary(localBay)+(localBay===0?.004:.009);
  const x1=boundary(localBay+1)-(localBay+1===count?.004:.009);
  const level=Math.max(.45,(shelf.height||2.38)/2.38);
  const positions=[.12,.47,.82,1.17,1.56,1.95].map(y=>y*level),tier=6-row;
  const y0=positions[tier]+.0175+.003;
  const y1=(tier===5?2.32*level:positions[tier+1]-.0175)-.003;
  const depth=shelf.d/2-.008;
  if(x1<=x0||y1<=y0||depth<=0)return null;

  const group=new THREE.Group();
  group.name=`${shelf.id} ${side<0?'앞':'뒤'}-${bay}련-${String(row).padStart(2,'0')} 목표 칸`;
  const reducedMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  // The whole selected bay glows as one volume. Its target tier stays brighter.
  const bayGeometry=new THREE.BoxGeometry(x1-x0+.026,2.3*level-.08,depth+.026);
  const bayFill=new THREE.MeshBasicMaterial({color:0x39ed68,transparent:true,opacity:reducedMotion?.44:.34,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false});
  const bayVolume=new THREE.Mesh(bayGeometry,bayFill);
  bayVolume.position.set((x0+x1)/2,(.12+2.32)/2*level,side*shelf.d/4);
  bayVolume.renderOrder=2;group.add(bayVolume);
  const geometry=new THREE.BoxGeometry(x1-x0,y1-y0,depth);
  const fill=new THREE.MeshBasicMaterial({color:0x1cff52,transparent:true,opacity:reducedMotion ? 1 : .64,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false});
  const volume=new THREE.Mesh(geometry,fill);
  volume.position.set((x0+x1)/2,(y0+y1)/2,side*shelf.d/4);
  volume.renderOrder=3;group.add(volume);
  const spillMaterial=new THREE.MeshBasicMaterial({color:0x70ff87,transparent:true,opacity:reducedMotion ? .2 : .14,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false});
  const spill=new THREE.Mesh(geometry,spillMaterial);
  // Let a faint echo pass through the shelf to the physically corresponding
  // bay on its reverse face, without marking that compartment as the target.
  spill.position.set((x0+x1)/2,(y0+y1)/2,-side*shelf.d/4);
  spill.renderOrder=2;group.add(spill);
  const outlineGeometry=new THREE.EdgesGeometry(geometry);
  const outlineMaterial=new THREE.LineBasicMaterial({color:0xb4ffc0,transparent:true,opacity:.58,depthWrite:false,toneMapped:false});
  const edges=new THREE.LineSegments(outlineGeometry,outlineMaterial);
  edges.position.copy(volume.position);edges.renderOrder=4;group.add(edges);
  const flashMaterial=new THREE.MeshBasicMaterial({color:0xcaffd1,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false});
  const flashVolume=new THREE.Mesh(geometry,flashMaterial);
  flashVolume.position.copy(volume.position);flashVolume.renderOrder=5;group.add(flashVolume);
  shelfObject.add(group);
  const point=volume.getWorldPosition(new THREE.Vector3());

  const roof=shelfObject.getObjectByName('shelf-roof');
  let roofMaterials=[],roofOriginalMaterials=[],roofWasArray=false;
  if(roof){
    roofWasArray=Array.isArray(roof.material);
    roofOriginalMaterials=roofWasArray?roof.material:[roof.material];
    roofMaterials=roofOriginalMaterials.map(material=>material.clone());
    roof.material=roofWasArray?roofMaterials:roofMaterials[0];
  }
  let elapsed=0,roofElapsed=0,roofPulseActive=!!roof,flashRemaining=0;
  const roofTargetColor=new THREE.Color(0x1cff52);
  function colorRoof(amount){
    roofMaterials.forEach(material=>{
      material.color?.copy(roofTargetColor);
      material.emissive?.copy(roofTargetColor);
      material.emissiveIntensity=.7+1.3*amount;
      material.toneMapped=false;
    });
  }
  function stopRoof(){
    if(!roofPulseActive||!roof)return;
    roof.material=roofWasArray?roofOriginalMaterials:roofOriginalMaterials[0];
    roofMaterials.forEach(material=>material.dispose());
    roofPulseActive=false;
  }
  function update(dt){
    if(flashRemaining>0){
      flashRemaining=Math.max(0,flashRemaining-dt);
      flashMaterial.opacity=.58*Math.sin(Math.PI*(1-flashRemaining/.7));
    }
    if(!reducedMotion){
      elapsed+=dt;
      const brightness=(1-Math.cos(2*Math.PI*elapsed/1.4))/2;
      const cellBrightness=1-brightness;
      fill.opacity=.34+.66*cellBrightness;
      bayFill.opacity=.34+.2*brightness;
      spillMaterial.opacity=.11+.15*cellBrightness;
      outlineMaterial.opacity=.44+.52*cellBrightness;
    }
    if(roofPulseActive&&roof){
      roofElapsed+=dt;
      if(reducedMotion){
        colorRoof(.82);
      }else if(persistentRoof||roofElapsed<2.8){
        const brightness=(1-Math.cos(2*Math.PI*roofElapsed/1.4))/2;
        colorRoof(.6+.38*brightness);
      }else{
        stopRoof();
      }
    }
  }
  function dispose(){group.removeFromParent();bayGeometry.dispose();bayFill.dispose();geometry.dispose();outlineGeometry.dispose();fill.dispose();spillMaterial.dispose();outlineMaterial.dispose();flashMaterial.dispose();stopRoof();}
  return {update,dispose,stopRoof,point,flash(){if(!reducedMotion)flashRemaining=.7;},location:slot.location||group.name};
}
