// Per-entity revisions keep old saved/imported layouts compatible without
// applying the same depth reduction again after a reload or undo.
const LAW_LIBRARY_SIGN_OVERVIEW_SIZE=Object.freeze({
  height:Number((1.016*1.3).toFixed(5)),
  length:Number((1.016*1.3*201/602).toFixed(5)),
  width:.0525
});
const LAW_LIBRARY_SIGN_OVERVIEW_REVISION=5;
export function updatePlanLayout(entities){
  // Clear obsolete floor labels and the removed pantry wardrobe from saved layouts.
  const removedEntities=new Set(['R-HUMAN','R-PANTRY','R-DENIS','F-220']);
  for(let i=entities.length-1;i>=0;i--){
    if(removedEntities.has(entities[i].id))entities.splice(i,1);
  }
  // Store the entrance crest as its own selectable layout object. The two
  // halves remain synchronized with the automatic-door leaves at runtime.
  const mainAutomaticDoor=entities.find(entity=>entity.id==='G-04');
  if(mainAutomaticDoor&&mainAutomaticDoor.emblemRevision!==1){
    if(!entities.some(entity=>entity.id==='G-04-EMBLEM'))entities.push({
      id:'G-04-EMBLEM',kind:'automaticDoorEmblem',name:'정문 자동문 중앙 교표',
      cx:mainAutomaticDoor.cx,cy:mainAutomaticDoor.cy,length:1.5,width:.042,
      angle:mainAutomaticDoor.angle||0,height:1.53,baseLevel:.41,seam:.008,
    });
    mainAutomaticDoor.emblemRevision=1;
  }
  const entranceEmblem=entities.find(entity=>entity.id==='G-04-EMBLEM');
  if(mainAutomaticDoor&&entranceEmblem&&entranceEmblem.centerRevision!==3){
    entranceEmblem.cx=mainAutomaticDoor.cx;
    entranceEmblem.cy=mainAutomaticDoor.cy;
    entranceEmblem.angle=mainAutomaticDoor.angle||0;
    entranceEmblem.baseLevel=Number(((mainAutomaticDoor.baseLevel||0)+((mainAutomaticDoor.height||2.35)-(entranceEmblem.height||1.53))/2).toFixed(5));
    entranceEmblem.centerRevision=3;
  }
  // Migration 11: attach the A03 sign to the aisle-facing east side, near
  // the north end. Sink the body 4 mm into the shelf so no aisle gap shows.
  const a03Shelf=entities.find(entity=>entity.id==='A03');
  const a03Sign=entities.find(entity=>entity.id==='A03-AISLE-SIGN');
  if(a03Shelf&&(a03Shelf.aisleSignRevision!==11||a03Sign?.aisleSignRevision!==11)){
    const cellX=31.2/69,cellY=25.5/52,length=.234,depth=.011375,height=.10725;
    const eastSide=1,northMargin=.06;
    const sign={id:'A03-AISLE-SIGN',kind:'shelfAisleSign',name:'A03 통로 표지판 · 법학 Law',
      cx:Number((a03Shelf.cx+eastSide*((a03Shelf.width||.557)/2+depth/2-.004)/cellX).toFixed(5)),
      cy:Number((a03Shelf.cy-(a03Shelf.length/2-length/2-northMargin)/cellY).toFixed(5)),
      length,width:depth,angle:270,height,baseLevel:Number(((a03Shelf.height||2.38)-height).toFixed(5)),
      number:'360',text:'법학',subtitle:'Law',sourceShelfId:'A03',aisleSignRevision:11};
    if(a03Sign)Object.assign(a03Sign,sign);else entities.push(sign);
    a03Shelf.aisleSignRevision=11;
  }
  // Keep the Denis Levy bookroom bays at a consistent width and place each
  // generated book group flush to its bay's left edge on both shelf faces.
  const denisLevyShelfIds=new Set(['S-133','S-134','S-135','S-136','S-137','S-138','S-139']);
  for(const shelf of entities){
    if(!denisLevyShelfIds.has(shelf.id)||shelf.denisLevyShelfAlignmentRevision===1)continue;
    shelf.shelfBays=shelf.length>1.2?2:1;
    shelf.bookEdgeInset=.055;
    shelf.denisLevyShelfAlignmentRevision=1;
  }
  // Widen each photo-style four-seat study table by half a grid cell in the
  // east-west direction. At 90° the table's local width axis is east-west.
  const eastWestTableIds=new Set(['T-동-1','T-동-2','T-동-3','T-중-1','T-중-2']);
  const halfGridCell=31.2/69/2;
  for(const table of entities){
    if(!eastWestTableIds.has(table.id)||table.fourSeatEastWestRevision===1)continue;
    table.width=Number((table.width+halfGridCell).toFixed(4));
    table.fourSeatEastWestRevision=1;
  }
  // Apply the CHA4311A to every chair in the eastern half, including layouts
  // already saved by the editor before this model was introduced.
  for(const chair of entities){
    if(chair.kind==='chair'&&chair.cx>=34.5&&chair.cha4311ARevision!==2){
      Object.assign(chair,{length:.615,width:.6,height:.915,productModel:'CHA4311A',cha4311ARevision:2});
    }
  }
  // Add the three remaining facade corner columns to older saved layouts.
  // Each wall remembers the insertion so an editor deletion remains possible.
  for(const [id,wallId,name,cx,cy] of [
    ['P-19','W-06','남서쪽 신전기둥',0,52.123],
    ['P-20','W-01','북서쪽 신전기둥',0,3.75],
    ['P-21','W-03','북동쪽 신전기둥',65,0],
  ]){
    const wall=entities.find(entity=>entity.id===wallId);
    if(!wall||wall.cornerColumnRevision===1)continue;
    if(!entities.some(entity=>entity.id===id))entities.push({
      id,kind:'column',name,cx,cy,length:.559,width:.618,angle:0,
      height:3,columnHeightRevision:1,
    });
    wall.cornerColumnRevision=1;
  }
  // Add the southeast temple column to older shared layouts once. The wall
  // revision lets an intentional deletion persist after publication.
  const southeastWall=entities.find(entity=>entity.id==='W-07');
  if(southeastWall&&southeastWall.southeastColumnRevision!==1){
    if(!entities.some(entity=>entity.id==='P-18'))entities.push({
      id:'P-18',kind:'column',name:'동남쪽 신전기둥',cx:69.27,cy:52.123,
      length:.559,width:.618,angle:0,height:3,columnHeightRevision:1,
    });
    southeastWall.southeastColumnRevision=1;
  }
  // The south facade graphic is an independent object so its position, size,
  // and opacity can also be adjusted in the admin editor. Remember removal.
  const facadeWall=entities.find(entity=>entity.id==='W-06');
  if(facadeWall&&facadeWall.emblemRevision!==1){
    const west=entities.find(entity=>entity.id==='P-15');
    const east=entities.find(entity=>entity.id==='P-16');
    if(west&&east&&!entities.some(entity=>entity.id==='W-06-YU-EMBLEM')){
      entities.push({id:'W-06-YU-EMBLEM',kind:'wallGraphic',name:'남쪽 외벽 영남대 문양',cx:Number(((west.cx+east.cx)/2).toFixed(5)),cy:facadeWall.cy+.19,length:2.25,width:.012,angle:0,height:2.3,mountHeight:.15,opacity:.56});
    }
    facadeWall.emblemRevision=1;
  }
  if(facadeWall&&facadeWall.baegiwonPlaqueRevision!==1){
    const cellX=31.2/69,cellY=25.5/52;
    const plaqueWidth=1.45,wallRight=facadeWall.cx*cellX+facadeWall.length/2;
    if(!entities.some(entity=>entity.id==='W-06-BAEGIWON-PLAQUE'))entities.push({
      id:'W-06-BAEGIWON-PLAQUE',kind:'baegiwonPlaque',name:'남쪽 외벽 배기원 도서관 동판',
      cx:Number(((wallRight-.15-plaqueWidth/2)/cellX).toFixed(5)),
      cy:Number((facadeWall.cy+(facadeWall.width/2+.018)/cellY).toFixed(5)),
      length:plaqueWidth,width:.035,height:1.016,angle:facadeWall.angle||0,mountHeight:.92,
      mountOnId:facadeWall.id,
    });
    facadeWall.baegiwonPlaqueRevision=1;
  }
  const baegiwonPlaque=entities.find(entity=>entity.id==='W-06-BAEGIWON-PLAQUE');
  if(facadeWall&&baegiwonPlaque&&baegiwonPlaque.halfSizeRevision!==1){
    const cellX=31.2/69,cellY=25.5/52;
    const oldTop=(baegiwonPlaque.baseLevel||0)+(baegiwonPlaque.mountHeight||0)+baegiwonPlaque.height;
    baegiwonPlaque.length=Number((baegiwonPlaque.length*.5).toFixed(5));
    baegiwonPlaque.width=Number((baegiwonPlaque.width*.5).toFixed(5));
    baegiwonPlaque.height=Number((baegiwonPlaque.height*.5).toFixed(5));
    baegiwonPlaque.mountHeight=Number((oldTop+.2-baegiwonPlaque.height-(baegiwonPlaque.baseLevel||0)).toFixed(5));
    baegiwonPlaque.cx=Number(((facadeWall.cx*cellX+facadeWall.length/2-.15-baegiwonPlaque.length/2)/cellX).toFixed(5));
    baegiwonPlaque.cy=Number((facadeWall.cy+(facadeWall.width/2+baegiwonPlaque.width/2+.0005)/cellY).toFixed(5));
    baegiwonPlaque.halfSizeRevision=1;
  }
  // Mount the supplied vertical Law Library sign on the east half of the
  // south facade, mirrored from the bronze plaque's position on the west.
  const eastFacadeWall=entities.find(entity=>entity.id==='W-07');
  const eastLawSignId='W-07-LAW-LIBRARY-SIGN';
  if(eastFacadeWall&&!entities.some(entity=>entity.id===eastLawSignId)){
    const cellX=31.2/69,cellY=25.5/52;
    const plaque=entities.find(entity=>entity.id==='W-06-BAEGIWON-PLAQUE');
    const signHeight=1.016,signWidth=Number((signHeight*201/602).toFixed(5)),signDepth=.075;
    const wallLeft=eastFacadeWall.cx*cellX-eastFacadeWall.length/2;
    const plaqueCenterY=plaque?(plaque.mountHeight||0)+plaque.height/2:1.88;
    entities.push({id:eastLawSignId,kind:'wallImageSign',name:'남쪽 외벽 동측 법학자료실 간판',
      cx:Number(((wallLeft+.15+signWidth/2)/cellX).toFixed(5)),
      cy:Number((eastFacadeWall.cy+(eastFacadeWall.width/2+signDepth/2+.0005)/cellY).toFixed(5)),
      length:signWidth,width:signDepth,height:signHeight,angle:eastFacadeWall.angle||0,
      mountHeight:Number((plaqueCenterY-signHeight/2).toFixed(5)),mountOnId:eastFacadeWall.id,
      image:'/law-library-vertical-sign.png',wallImageSignRevision:1});
  }
  const eastLawSign=entities.find(entity=>entity.id===eastLawSignId);
  if(eastFacadeWall&&eastLawSign&&eastLawSign.wallImageSignRevision!==3){
    const cellX=31.2/69,cellY=25.5/52;
    const wallLeft=eastFacadeWall.cx*cellX-eastFacadeWall.length/2;
    const oldBottom=eastLawSign.mountHeight||0;
    eastLawSign.height=Number((1.016*1.3).toFixed(5));
    eastLawSign.length=Number((eastLawSign.height*201/602).toFixed(5));
    eastLawSign.width=.075;
    eastLawSign.mountHeight=oldBottom;
    eastLawSign.cx=Number(((wallLeft+.15+eastLawSign.length/2)/cellX).toFixed(5));
    eastLawSign.cy=Number((eastFacadeWall.cy+(eastFacadeWall.width/2+eastLawSign.width/2+.0005)/cellY).toFixed(5));
    eastLawSign.wallImageSignRevision=3;
  }
  for(const id of ['F-NW-TABLE','F-51','F-265','F-266','F-DENIS-TABLE']){
    const table=entities.find(entity=>entity.id===id&&entity.kind==='roundTable');
    if(table)table.productModel='walnutPedestalTable';
  }
  // Remove the south door behind the guide, including saved/imported layouts.
  for(let i=entities.length-1;i>=0;i--){
    if(['G-05','W-17','F-NE-CURVE-IN','F-NE-PLANTER-BASE','W-12','W-12B-SOUTH'].includes(entities[i].id))entities.splice(i,1);
  }
  for(const entity of entities){
    // Keep the monitor's visual height adjustment as entity data so clones
    // inherit it instead of losing an ID-specific offset in the mesh factory.
    if(entity.kind==='monitor'&&!Number.isFinite(entity.monitorMountLift)){
      const sourceId=entity.id.split('-COPY-')[0];
      entity.monitorMountLift=({'F-374':.09,'F-294':.35,'F-295':.35,'F-296':.02,'F-297':.02})[sourceId]||0;
    }
    if(entity.id==='G-04'&&(entity.kind==='glassWall'||entity.kind==='window')){
      entity.kind='automaticDoor';
      entity.name='남쪽 입구 북쪽 양개 자동문';
    }
    // Stage the entrance guide farther south while respecting user-moved guides.
    if(entity.id==='CH-01'&&entity.kind==='character'&&entity.entranceStageRevision!==1){
      if(Math.abs(entity.cx-55.5)<.5&&Math.abs(entity.cy-48.6)<.7)entity.cy=50.7;
      entity.entranceStageRevision=1;
    }
    if(entity.kind==='shelf'&&entity.shelfDepthRevision!==1){
      entity.width=Number(Math.max(.12,entity.width-.06).toFixed(4));
      entity.shelfDepthRevision=1;
    }
    if(entity.id==='F-NE-CURVE-OUT'&&entity.kind==='curvedWall'){
      entity.kind='curvedSteps';entity.name='북동쪽 곡면 2단 계단';
      entity.height=.3;entity.stepCount=2;delete entity.opacity;
    }
    // Raise each library column by a further 30 cm once, including layouts
    // that already received the earlier 20 cm adjustment.
    if(entity.kind==='column'&&entity.columnHeightRevision!==2){
      const extra=entity.columnHeightRevision===1 ? .3 : .5;
      entity.height=Number(((entity.height||2.8)+extra).toFixed(2));
      entity.columnHeightRevision=2;
    }
  }
  // Materialize the entrance assembly once so edits and deletions survive
  // saved layouts instead of being redrawn as unselectable scene decoration.
  const entranceDoor=entities.find(e=>e.id==='G-04');
  if(entranceDoor&&entranceDoor.entrancePartsRevision!==1){
    const cellX=31.2/69,cellY=25.5/52;
    const cx=entranceDoor.cx,cy=(25.5/2+.125)/cellY+52/2;
    const base={cy:Number(cy.toFixed(5)),angle:0};
    if(!entities.some(e=>e.id==='G-04-STEPS'))entities.push({id:'G-04-STEPS',kind:'entranceStair',name:'정문 입구 계단',cx,length:entranceDoor.length,width:3.56,height:1.05,...base});
    for(const [side,id,name] of [[-1,'G-04-RAIL-W','정문 계단 서쪽 난간'],[1,'G-04-RAIL-E','정문 계단 동쪽 난간']]){
      if(!entities.some(e=>e.id===id))entities.push({id,kind:'entranceRail',name,cx:Number((cx+side*(entranceDoor.length/2+.26)/cellX).toFixed(5)),length:.52,width:3.56,height:1.1,side,...base});
    }
    entranceDoor.entrancePartsRevision=1;
  }
  // Older published and browser-saved layouts had the sign baked into G-04.
  if(entranceDoor&&!entities.some(entity=>entity.id==='G-04-SIGN')&&entranceDoor.entranceSignRevision!==1){
    entities.push({id:'G-04-SIGN',kind:'entranceSign',name:'YU LAW LIBRARY 도서관 간판',cx:entranceDoor.cx,cy:entranceDoor.cy,length:entranceDoor.length,width:.085,angle:entranceDoor.angle||0,height:.44,mountY:(entranceDoor.height||2.35)+.08,signText:'YU LAW LIBRARY'});
    entranceDoor.entranceSignRevision=1;
  }
  const entranceSign=entities.find(entity=>entity.id==='G-04-SIGN');
  if(entranceSign&&entranceSign.signDesignRevision!==1){
    entranceSign.name='배기원 도서관 입구 간판';
    entranceSign.signText='배기원 도서관';
    entranceSign.height=Number((entranceSign.length*194/1142).toFixed(4));
    entranceSign.signDesignRevision=1;
  }
  if(entranceDoor&&entranceSign&&entranceDoor.thinFrameFitRevision!==1){
    entranceDoor.height=Math.max(.1,(entranceSign.baseLevel||0)+(entranceSign.mountY??2.43)-(entranceDoor.baseLevel||0)-.04);
    entranceDoor.thinFrameFitRevision=1;
  }
  // Add one tier and display book covers on the three periodical shelves.
  for(const id of ['S-70','S-101','S-104']){
    const display=entities.find(entity=>entity.id===id);
    if(display&&display.periodicalDisplayRevision!==1){
      display.shelfLevels=5;display.displayCovers=true;display.periodicalDisplayRevision=1;
    }
  }
  // Give the fourth annual-periodicals display a vivid, varied cover lineup.
  const annualDisplayFour=entities.find(entity=>entity.id==='S-256');
  if(annualDisplayFour?.kind==='displayShelf'){
    annualDisplayFour.displayCovers=true;
    annualDisplayFour.displayCoverPalette='vibrant';
    annualDisplayFour.displayCoverBothSides=false;
    annualDisplayFour.displayCoverFace=1;
    annualDisplayFour.displayBackPanel=true;
    annualDisplayFour.displayBackPanelFace=-1;
    annualDisplayFour.displayCoverInset=.004;
    annualDisplayFour.displayCoverHeight=.25;
  }
  // The three small annual-periodicals racks are single-sided, six-tier
  // displays: three neutral covers per tier and a full wooden reverse panel.
  for(const id of ['S-259','S-261','S-263']){
    const shelf=entities.find(entity=>entity.id===id&&entity.kind==='displayShelf');
    if(!shelf||shelf.annualDisplayRevision===2)continue;
    Object.assign(shelf,{
      shelfLevels:5,displayCovers:true,displayCoverPalette:'neutral',
      displayCoverCountPerLevel:3,displayCoverBothSides:false,
      displayCoverHeight:.15,displayBackPanel:true,annualDisplayRevision:2,
    });
  }
  // Show a varied monochrome cover collection on east wall displays 2 and 3.
  for(const id of ['S-210','S-245']){
    const display=entities.find(entity=>entity.id===id);
    if(display&&display.kind==='displayShelf'){
      display.shelfLevels=6;
      display.displayCovers=true;
      display.displayCoverPalette='neutral';
    }
  }
  const smallDisplay=entities.find(entity=>entity.id==='S-217');
  if(smallDisplay?.kind==='displayShelf'&&smallDisplay.smallShelfSingleRevision!==1){
    smallDisplay.displayCovers=true;
    smallDisplay.width=.21;
    smallDisplay.displayBackPanel=true;
    smallDisplay.smallShelfSingleRevision=1;
  }
  // Both shelves are single-sided: their local -Z faces point east and south.
  for(const [id,face] of [['S-275','east'],['S-219','south']]){
    const shelf=entities.find(entity=>entity.id===id);
    if(shelf&&shelf.kind==='shelf'){
      shelf.shelfFaces=face;
      shelf.shelfBays=2;
      shelf.bookEdgeInset=.06;
      shelf.antiTipPlates=true;
    }
  }
  // Human-rights-room racks have two equal bays on both open faces. Join the
  // roof rails across adjacent racks except where a column crosses a rail.
  for(const shelf of entities.filter(entity=>entity.kind==='shelf'&&/^S-(19[5-9]|200)$/.test(entity.id))){
    shelf.shelfBays=2;
    shelf.bookEdgeInset=.06;
    shelf.antiTipPlates=true;
    const bodyDepth=shelf.shelfFaces?shelf.width/2:shelf.width;
    const halfSpan=Math.min(bodyDepth/2-.008,Math.max(.04,bodyDepth/2-.045));
    shelf.antiTipContinuousRails={
      zStart:Number(halfSpan.toFixed(4)),zEnd:Number((-halfSpan).toFixed(4)),
      roofEnds:[Number((-shelf.length/2+.07).toFixed(4)),Number((shelf.length/2-.07).toFixed(4))],
    };
  }
  const humanCellX=31.2/69,humanCellY=25.5/52;
  const humanRacks=entities.filter(entity=>entity.kind==='shelf'&&/^S-19[5-9]$/.test(entity.id))
    .sort((a,b)=>a.cy-b.cy);
  const humanColumns=entities.filter(entity=>entity.kind==='column');
  for(const rack of humanRacks){
    const {zStart,zEnd}=rack.antiTipContinuousRails;
    rack.antiTipContinuousRails.spans=[0,1].map(()=>({zStart:-zStart,zEnd:-zEnd}));
  }
  for(let i=0;i<humanRacks.length-1;i++){
    const first=humanRacks[i],second=humanRacks[i+1];
    const firstZ=first.cy*humanCellY,secondZ=second.cy*humanCellY,midpoint=(firstZ+secondZ)/2;
    const gapStart=firstZ+first.width/2,gapEnd=secondZ-second.width/2;
    for(let edge=0;edge<2;edge++){
      const firstX=first.cx*humanCellX+first.antiTipContinuousRails.roofEnds[edge];
      const secondX=second.cx*humanCellX+second.antiTipContinuousRails.roofEnds[edge];
      if(Math.abs(firstX-secondX)>.08)continue;
      const blockedByColumn=humanColumns.some(column=>{
        const columnX=column.cx*humanCellX,columnZ=column.cy*humanCellY;
        return Math.abs(columnX-firstX)<column.length/2+.017+.045&&
          columnZ+column.width/2>=gapStart&&columnZ-column.width/2<=gapEnd;
      });
      if(blockedByColumn)continue;
      first.antiTipContinuousRails.spans[edge].zEnd=Number((midpoint-firstZ).toFixed(4));
      second.antiTipContinuousRails.spans[edge].zStart=Number((midpoint-secondZ).toFixed(4));
    }
  }
  // Keep the numbered end panels at the library's 4 cm board thickness.
  // Existing shared layouts had 8 cm ends (revision 1), while older imported
  // layouts still have 10 cm ends. Preserve the inner bay length in both cases.
  // A touches the south wall and D the north wall; give the entire reduction
  // to their aisle side. B/C open equally at both ends.
  const shelfCellX=31.2/69,shelfCellY=25.5/52;
  for(const shelf of entities.filter(entity=>/^[ABCD]\d\d$/.test(entity.id)&&entity.kind==='shelf')){
    if(shelf.endPanelThicknessRevision===2)continue;
    const reduction=shelf.endPanelThicknessRevision===1?.08:.12;
    shelf.length=Number((shelf.length-reduction).toFixed(4));
    const wallEnd=shelf.id[0]==='A'?1:shelf.id[0]==='D'?-1:0;
    const angle=(shelf.angle||0)*Math.PI/180;
    shelf.cx=Number((shelf.cx+wallEnd*reduction/2*Math.cos(angle)/shelfCellX).toFixed(5));
    shelf.cy=Number((shelf.cy+wallEnd*reduction/2*Math.sin(angle)/shelfCellY).toFixed(5));
    shelf.endPanelThicknessRevision=2;
  }
  // Add one evenly sized bay to each A–D shelf without changing its footprint.
  for(const shelf of entities.filter(entity=>/^[ABCD]\d\d$/.test(entity.id)&&entity.kind==='shelf')){
    if(shelf.shelfBaysRevision===1)continue;
    const dividers=[];
    for(let x=-shelf.length/2+1.05;x<shelf.length/2-.2;x+=1.05)dividers.push(x);
    const last=dividers.at(-1),end=shelf.length/2-.14;
    const oldBays=dividers.length+1-(last!==undefined&&end-(last+.0175)<.25?1:0);
    shelf.shelfBays=shelf.id==='A01'?4:shelf.id==='A02'?5:oldBays+1;
    shelf.shelfBaysRevision=1;
  }
  const b01=entities.find(entity=>entity.id==='B01'&&entity.kind==='shelf');
  if(b01&&b01.frontDisplayCellsRevision!==1){
    b01.frontDisplayCells=[{bay:3,row:1,count:4},{bay:3,row:2,count:4}];
    b01.frontDisplayCellsRevision=1;
  }
  const addStandingSign=(id,sourceId,text,options)=>{
    if(entities.some(entity=>entity.id===id))return;
    const source=entities.find(entity=>entity.id===sourceId);if(!source)return;
    entities.push({id,kind:'standingSign',name:`${text} 팻말`,text,cx:source.cx,cy:source.cy,angle:source.angle||0,
      length:options.length,width:options.depth,height:options.height,mountHeight:options.mountHeight,
      supportHeight:options.supportHeight,baseLength:options.baseLength,baseDepth:options.baseDepth,baseThickness:.025});
  };
  addStandingSign('SIGN-S70-NEW-PERIODICALS','S-70','신간 연속간행물',{length:1.5,depth:.045,height:.4,mountHeight:1.45,supportHeight:.22,baseLength:.72,baseDepth:.2});
  addStandingSign('SIGN-S104-NEW-PERIODICALS','S-104','신간 연속간행물',{length:1.5,depth:.045,height:.4,mountHeight:1.45,supportHeight:.22,baseLength:.72,baseDepth:.2});
  for(const sign of entities.filter(entity=>entity.id==='SIGN-S70-NEW-PERIODICALS'||entity.id==='SIGN-S104-NEW-PERIODICALS')){
    const shelfId=sign.id==='SIGN-S70-NEW-PERIODICALS'?'S-70':'S-104';
    const shelf=entities.find(entity=>entity.id===shelfId);
    if(shelf){sign.mountOnId=shelfId;sign.mountHeight=shelf.height||1.45;}
  }
  addStandingSign('SIGN-T-CENTER-2-READING','T-중-2','자료열람전용석',{length:.98,depth:.035,height:.23,mountHeight:.7825,supportHeight:.075,baseLength:.52,baseDepth:.16});
  const readingSign=entities.find(entity=>entity.id==='SIGN-T-CENTER-2-READING');
  if(readingSign){readingSign.text='자료열람전용석';readingSign.name='자료열람전용석 팻말';}
  // Reuse the user's duplicated reading-seat placard at the visitor station.
  // Preserve its placed dimensions and location; only replace its lettering.
  const circulationStation=entities.find(entity=>entity.id==='F-47-COPY-2');
  if(circulationStation){
    const circulationCopies=entities.filter(entity=>entity.kind==='standingSign'&&entity.id.startsWith('SIGN-T-CENTER-2-READING-COPY-'));
    const copy=circulationCopies.sort((a,b)=>Math.hypot(a.cx-circulationStation.cx,a.cy-circulationStation.cy)-Math.hypot(b.cx-circulationStation.cx,b.cy-circulationStation.cy))[0];
    if(copy&&Math.hypot(copy.cx-circulationStation.cx,copy.cy-circulationStation.cy)<=2){
      copy.text='대출/반납';copy.subtitle='Circulation Desk';copy.name='대출/반납 팻말';copy.circulationPlacardRevision=2;
    }
  }
  // A3 portrait guide on the west-facing front of the L-shaped circulation
  // desk. Looking east from the visitor side, right is toward the south.
  const circulationDesk=entities.find(entity=>entity.id==='F-EAST-DESK'&&entity.kind==='desk');
  if(circulationDesk&&circulationStation&&circulationDesk.foreignGuidePosterRevision!==1){
    const sign=entities.filter(entity=>entity.kind==='standingSign'&&entity.subtitle==='Circulation Desk')
      .sort((a,b)=>Math.hypot(a.cx-circulationStation.cx,a.cy-circulationStation.cy)-Math.hypot(b.cx-circulationStation.cx,b.cy-circulationStation.cy))[0];
    const anchor=sign&&Math.hypot(sign.cx-circulationStation.cx,sign.cy-circulationStation.cy)<=2?sign:circulationStation;
    const cellX=31.2/69,cellY=25.5/52,posterId='SIGN-FOREIGN-STUDENT-GUIDE-DESK';
    if(!entities.some(entity=>entity.id===posterId))entities.push({
      id:posterId,kind:'foreignStudentGuidePoster',name:'외국인 학생 도서관 이용 가이드 A3 포스터',
      cx:Number((circulationDesk.cx-(circulationDesk.length/2-.03+.007)/cellX).toFixed(5)),
      cy:Number((anchor.cy+1/cellY).toFixed(5)),
      angle:90,length:.297,width:.012,height:.420,mountHeight:.43,
    });
    circulationDesk.foreignGuidePosterRevision=1;
  }
  addStandingSign('SIGN-T-EAST-2-WORKSTUDY','T-동-2','국가근로장학생석',{length:.98,depth:.035,height:.23,mountHeight:.7825,supportHeight:.075,baseLength:.52,baseDepth:.16});
  const b01DesignatedSignId='SIGN-B01-DESIGNATED-BOOKS';
  if(b01&&!entities.some(entity=>entity.id===b01DesignatedSignId)){
    entities.push({id:b01DesignatedSignId,kind:'standingSign',name:'B01 지정도서 사인',text:'지정도서',
      cx:b01.cx,cy:b01.cy,angle:b01.angle||0,length:.49,width:.0175,height:.115,
      mountHeight:b01.height||2.38,supportHeight:.0375,baseLength:.441,baseDepth:.08,baseThickness:.0125,
      mountOnId:'B01',standingSignSizeRevision:2});
  }
  // Hang bilingual aisle signs just east of each column in free exploration.
  // The column revision remembers an intentional deletion in saved layouts.
  for(const [pillarId,signId,title,subtitle] of [
    ['P-07','SIGN-P07-REFERENCES','참고도서','References'],
    ['P-11','SIGN-P11-PERIODICALS','연속간행물','Periodicals'],
  ]){
    const pillar=entities.find(entity=>entity.id===pillarId);
    if(!pillar||pillar.ceilingAisleSignRevision===1)continue;
    const length=.78,edgeGap=.12,cellWidth=31.2/69;
    if(!entities.some(entity=>entity.id===signId))entities.push({
      id:signId,kind:'standingSign',name:`${title} 천장 팻말`,text:title,subtitle,
      cx:Number((pillar.cx+(pillar.length/2+length/2+edgeGap)/cellWidth).toFixed(5)),
      cy:pillar.cy,angle:0,length,width:.023,height:.21,
      ceilingMounted:true,freeModeOnly:true,standingSignSizeRevision:2,
    });
    const sign=entities.find(entity=>entity.id===signId);
    if(sign&&sign.orientationRevision!==1){sign.angle=90;sign.orientationRevision=1;}
    pillar.ceilingAisleSignRevision=1;
  }
  for(const sign of entities.filter(entity=>entity.kind==='standingSign'&&entity.id.startsWith('SIGN-'))){
    if(sign.standingSignSizeRevision===2)continue;
    sign.length*=.5;sign.width*=.5;sign.height*=.5;sign.supportHeight*=.5;
    sign.baseLength=sign.length*.9;sign.baseDepth*=.5;sign.baseThickness*=.5;
    sign.standingSignSizeRevision=2;
  }
  const designatedSign=entities.find(entity=>entity.id===b01DesignatedSignId&&entity.kind==='standingSign');
  if(designatedSign&&designatedSign.designatedSignScaleRevision!==1){
    for(const dimension of ['length','width','height','supportHeight','baseLength','baseDepth','baseThickness']){
      if(Number.isFinite(designatedSign[dimension]))designatedSign[dimension]=Number((designatedSign[dimension]*1.5).toFixed(6));
    }
    designatedSign.designatedSignScaleRevision=1;
  }
  if(designatedSign&&designatedSign.designatedShrinkRevision!==1){
    for(const dimension of ['length','width','height','supportHeight','baseLength','baseDepth','baseThickness']){
      if(Number.isFinite(designatedSign[dimension]))designatedSign[dimension]=Number((designatedSign[dimension]*.9).toFixed(5));
    }
    designatedSign.designatedShrinkRevision=1;
  }
  // Make the two entrance sensors independently editable in retained layouts.
  const oldSensor=entities.find(entity=>entity.id==='F-SENSOR');
  if(oldSensor){
    const a=(oldSensor.angle||0)*Math.PI/180,cellWidth=31.2/69,cellDepth=25.5/52;
    for(const [side,id,name] of [[-1,'F-SENSOR-L','남쪽 도난방지 센서 왼쪽'],[1,'F-SENSOR-R','남쪽 도난방지 센서 오른쪽']]){
      if(entities.some(entity=>entity.id===id))continue;
      const offset=side*oldSensor.length/2;
      entities.push({...oldSensor,id,name,kind:'sensor',cx:Number((oldSensor.cx+Math.cos(a)*offset/cellWidth).toFixed(5)),cy:Number((oldSensor.cy+Math.sin(a)*offset/cellDepth).toFixed(5)),length:.26,sensorPanelSingle:true});
    }
    entities.splice(entities.indexOf(oldSensor),1);
  }
  // Align the human-rights glass divider through the western columns and
  // continue it to the main south wall. Apply once to retained layouts too.
  const revisions={
    'G-01':{cx:6.609,cy:39.5,length:25*25.5/52},
    'F-51':{cx:7.45},'F-265':{cx:7.45},'F-266':{cx:7.45},
    'S-197':{cx:4.5},'S-198':{cx:4.5},'S-199':{cx:4.5},
    'F-NW-CHAIR-1':{cx:2.45,cy:8,angle:90},
    'F-NW-CHAIR-2':{cx:6.35,cy:8,angle:-90},
    'F-NW-CHAIR-3':{cx:4.4,cy:6.2,angle:180},
    'F-NW-CHAIR-4':{cx:4.4,cy:9.8,angle:0}
  };
  for(const entity of entities){
    if(revisions[entity.id]&&entity.humanRoomLayoutRevision!==1){
      Object.assign(entity,revisions[entity.id]);entity.humanRoomLayoutRevision=1;
    }
  }
  const cellX=31.2/69;
  const divider=entities.find(e=>e.id==='G-01');
  const glassX=divider?.cx??6.609,glassHalf=(divider?.width??.1)/2;
  for(const entity of entities){
    if(entity.roomWallRevision===1)continue;
    if(['S-195','S-196','S-197','S-198','S-199'].includes(entity.id)){
      entity.cx=Number((glassX-(entity.length/2+glassHalf+.01)/cellX).toFixed(5));
      entity.roomWallRevision=1;
    }
    if(['S-259','S-261','S-263'].includes(entity.id)){
      entity.angle=-90;
      entity.cx=Number((glassX+(entity.width/2+glassHalf+.01)/cellX).toFixed(5));
      entity.roomWallRevision=1;
    }
    if(entity.id==='S-200'){
      entity.shelfFaces='north';entity.roomWallRevision=1;
    }
    if(entity.id==='W-13'){
      const west=entity.cx*cellX-entity.length/2;
      const east=(entities.find(e=>e.id==='W-05')?.cx??69)*cellX;
      entity.cx=(west+east)/(2*cellX);entity.length=east-west;
      entity.roomWallRevision=1;
    }
  }
  // Rotate the three annual-periodicals racks in place, including older
  // published and browser-saved layouts. Apply the turn only once per rack.
  for(const id of ['S-259','S-261','S-263']){
    const shelf=entities.find(entity=>entity.id===id&&entity.kind==='displayShelf');
    if(!shelf||shelf.annualDisplayHalfTurnRevision===1)continue;
    shelf.angle=((Number(shelf.angle)||0)+180)%360;
    shelf.annualDisplayHalfTurnRevision=1;
  }
  const cellY=25.5/52;
  const pantryChanges={};
  // D01–D05: move the north end to the inner face of the north exterior wall.
  for(const entity of entities)if(/^D0[1-5]$/.test(entity.number||'')){
    pantryChanges[entity.id]={cy:Number((entity.length/(2*cellY)+.065/cellY).toFixed(5))};
  }
  // Dennis Levy shelves: pull the horizontal rows back to the south wall;
  // the two short end shelves sit against the east and west sides.
  for(const id of ['S-134','S-135','S-136','S-137','S-139']){
    const e=entities.find(x=>x.id===id);if(e)revisions[id]={cy:Number((14.2-(e.width/2+.075)/cellY).toFixed(5))};
  }
  pantryChanges['S-133']={cx:Number((61-(1.618/2+.16+.02)/cellX).toFixed(5))};
  pantryChanges['S-138']={cx:Number((52.25+(.13/2+.16+.02)/cellX).toFixed(5))};
  // Pantry east wall meets the stair-room south wall at its south endpoint.
  pantryChanges['W-10']={cy:6.06,length:6.0};
  const denisEast=entities.find(e=>e.id==='P-09')?.cx??59.956;
  pantryChanges['W-15']={cx:denisEast,cy:(9+14.2)/2,length:(14.2-9)*cellY};
  pantryChanges['W-11']={cx:(52.287+denisEast)/2, length:denisEast-52.287};
  // Position the remaining pantry wardrobe along the west wall.
  pantryChanges['F-19']={cx:Number((42+(.13/2+.845/2+.02)/cellX).toFixed(5)),cy:8.9,angle:90};
  // Refrigerator against the north wall; sink, table and seats run along the east wall.
  pantryChanges['F-52']={name:'탕비실 냉장고',cx:44.5,cy:Number((.065+.769/2+.02)/cellY)};
  pantryChanges['F-53']={cx:Number((49-(.13/2+.862/2+.02)/cellX).toFixed(5)),cy:3.8,angle:-90};
  pantryChanges['F-PANTRY-TABLE']={cx:Number((49-(.13/2+.55/2+.02)/cellX).toFixed(5)),cy:6.8,angle:90};
  pantryChanges['F-PANTRY-CHAIR-1']={cx:46.4,cy:6.1,angle:-90};
  pantryChanges['F-PANTRY-CHAIR-2']={cx:46.4,cy:7.5,angle:-90};
  for(const entity of entities){
    if(pantryChanges[entity.id]&&entity.pantryShelfRevision!==2){Object.assign(entity,pantryChanges[entity.id]);entity.pantryShelfRevision=2;}
    if(entity.id==='F-19'){
      if(entity.pantryWardrobeRotationRevision!==1){
        const turnedAngle=(entity.angle||0)+180;
        entity.angle=((turnedAngle+180)%360+360)%360-180;
        entity.pantryWardrobeRotationRevision=1;
      }
      if(entity.pantryWardrobeHeightRevision!==1){
        entity.height=(entity.height||1.7)+.30;
        entity.pantryWardrobeHeightRevision=1;
      }
    }
  }
  for(const id of ['S-138','S-134','S-135']){
    const shelf=entities.find(entity=>entity.id===id&&entity.kind==='shelf');
    if(shelf&&shelf.threeTierRevision!==1){Object.assign(shelf,{height:1.38,shelfLevels:3,threeTierRevision:1});}
  }
  const denisShelfIds=['S-133','S-134','S-135','S-136','S-137','S-138','S-139'];
  for(const entity of entities){
    if(denisShelfIds.includes(entity.id)&&entity.denisSingleShelfRevision!==1){
      entity.shelfFaces='north';entity.denisSingleShelfRevision=1;
    }
  }
  let selfCheck=entities.find(e=>e.id==='F-SELF-CHECK-B01');
  if(!selfCheck){
    selfCheck={id:'F-SELF-CHECK-B01',kind:'selfCheck',name:'비블리오티카 Selfcheck 3000K-BF 자가대출반납기',cx:42.391,cy:25.6,length:.62,width:.56,height:1.48,angle:0,productModel:'Selfcheck 3000K-BF',selfCheckRevision:1};
    entities.push(selfCheck);
  }else if(selfCheck.selfCheckRevision!==1){
    Object.assign(selfCheck,{name:'비블리오티카 Selfcheck 3000K-BF 자가대출반납기',cx:42.391,cy:25.6,length:.62,width:.56,height:1.48,angle:0,productModel:'Selfcheck 3000K-BF',selfCheckRevision:1});
  }
  const a01=entities.find(e=>e.id==='A01');
  let receptionSofa=entities.find(e=>e.id==='F-SOFA-A01-4SEAT');
  if(!receptionSofa){
    const cellX=31.2/69,cellY=25.5/52;
    receptionSofa={id:'F-SOFA-A01-4SEAT',kind:'sofa',name:'지엠 4인 응접소파 · VA2121',cx:a01?Number((a01.cx-(a01.width/2+.405+.30)/cellX).toFixed(5)):44.36195,cy:a01?Number((a01.cy-.25/cellY).toFixed(5)):47.4422,length:3.44,width:.81,height:.78,angle:a01?(a01.angle||90):90,productModel:'GM-VA2121-4SEAT',sofaRevision:1};
    entities.push(receptionSofa);
  }else if(receptionSofa.sofaRevision!==1){
    Object.assign(receptionSofa,{kind:'sofa',name:'지엠 4인 응접소파 · VA2121',length:3.44,width:.81,height:.78,productModel:'GM-VA2121-4SEAT',sofaRevision:1});
  }
  const newspaper=entities.find(e=>e.id==='F-50');
  if(newspaper&&newspaper.newspaperModelRevision!==2){newspaper.name='신문열람대 UPH007';newspaper.height=1.12;newspaper.newspaperModelRevision=2;}
  // Fix the photo sign to the upper south-facing surface of LP-02 partition
  // 334, leaving a narrow margin below the top and at either end.
  const accessiblePartition=entities.find(e=>e.id==='F-334'&&e.kind==='partition');
  if(accessiblePartition&&accessiblePartition.accessibleEntranceSignRevision!==1){
    const id='SIGN-F334-ACCESSIBLE-ENTRANCE';
    if(!entities.some(e=>e.id===id)){
      const angle=accessiblePartition.angle||0,normal=.055/2+.018/2+.002;
      const rad=angle*Math.PI/180,cellX=31.2/69,cellY=25.5/52;
      const length=Math.min(1.03,accessiblePartition.length*.9);
      entities.push({id,kind:'accessibleEntranceSign',name:'장애우 전용 출입구 사인',
        cx:Number((Number(accessiblePartition.cx)-Math.sin(rad)*normal/cellX).toFixed(5)),
        cy:Number((Number(accessiblePartition.cy)+Math.cos(rad)*normal/cellY).toFixed(5)),
        angle,length,width:.018,height:Number((length*278/1283).toFixed(4)),
        mountHeight:Number(((accessiblePartition.height||1.4)-.05-length*278/1283).toFixed(4)),
        mountOnId:'F-334',accessibleWallMountedRevision:1,
      });
    }
    accessiblePartition.accessibleEntranceSignRevision=1;
  }
  const accessibleSign=entities.find(e=>e.id==='SIGN-F334-ACCESSIBLE-ENTRANCE');
  if(accessiblePartition&&accessibleSign&&accessibleSign.accessibleWallMountedRevision!==1){
    accessibleSign.mountHeight=Number(((accessiblePartition.height||1.4)-.05-accessibleSign.height).toFixed(4));
    accessibleSign.accessibleWallMountedRevision=1;
  }
  // Match the existing sign on the opposite face of the same partition.
  // Keep it as a separate entity so either side can be edited or removed.
  if(accessiblePartition&&accessibleSign&&accessiblePartition.accessibleEntranceOppositeRevision!==1){
    const id='SIGN-F334-ACCESSIBLE-ENTRANCE-OPPOSITE';
    if(!entities.some(e=>e.id===id)){
      const angle=accessiblePartition.angle||0,rad=angle*Math.PI/180;
      const normal=.055/2+(accessibleSign.width||.018)/2+.002;
      const cellX=31.2/69,cellY=25.5/52;
      entities.push({
        id,kind:'accessibleEntranceSign',name:'장애우 전용 출입구 사인 · 반대편',
        cx:Number((Number(accessiblePartition.cx)+Math.sin(rad)*normal/cellX).toFixed(5)),
        cy:Number((Number(accessiblePartition.cy)-Math.cos(rad)*normal/cellY).toFixed(5)),
        angle:(angle+180)%360,length:accessibleSign.length,width:accessibleSign.width,
        height:accessibleSign.height,mountHeight:accessibleSign.mountHeight,
        mountOnId:'F-334',
      });
    }
    accessiblePartition.accessibleEntranceOppositeRevision=1;
  }
  const pantryTable=entities.find(e=>e.id==='F-PANTRY-TABLE');
  if(pantryTable&&pantryTable.pantryFixtureRevision!==1){pantryTable.cy=8.8;pantryTable.pantryFixtureRevision=1;}
  for(const [id,cy] of [['F-PANTRY-CHAIR-1',8.05],['F-PANTRY-CHAIR-2',9.55]]){
    const chair=entities.find(e=>e.id===id);if(chair&&chair.pantryFixtureRevision!==1){chair.cy=cy;chair.pantryFixtureRevision=1;}
  }
  const fridge=entities.find(e=>e.id==='F-52');
  if(fridge&&fridge.refrigeratorUprightRevision!==2){fridge.height=1.7;fridge.angle=0;fridge.productModel='retro-mint-top-freezer';fridge.refrigeratorUprightRevision=2;}
  const basin=entities.find(e=>e.id==='F-PANTRY-WASHBASIN');
  const sink=entities.find(e=>e.id==='F-53');
  const zHalf=e=>Math.abs(Math.sin((e.angle||0)*Math.PI/180))*e.length/2+Math.abs(Math.cos((e.angle||0)*Math.PI/180))*e.width/2;
  const sinkSouth=sink?sink.cy+zHalf(sink)/cellY:5.755;
  const purifierCy=sinkSouth+(.07+.235)/cellY;
  const basinCy=purifierCy+(.235+.07+.275)/cellY;
  const wallCenter=49,basinCx=Number((wallCenter-(.065+.23+.02)/cellX).toFixed(5));
  if(basin){if(basin.pantryFixtureRevision!==2){Object.assign(basin,{cx:basinCx,cy:basinCy,length:.55,width:.46,angle:90,height:.85,pantryFixtureRevision:2});}}
  else entities.push({id:'F-PANTRY-WASHBASIN',kind:'sink',name:'탕비실 세면대',cx:basinCx,cy:basinCy,length:.55,width:.46,angle:90,height:.85,pantryFixtureRevision:2});
  const purifier=entities.find(e=>e.id==='F-PANTRY-WATER-PURIFIER');
  const purifierData={kind:'waterPurifier',name:'청호나이스 The M 얼음정수기 · WI-37C90720N',cx:Number((wallCenter-(.065+.46/2+.02)/cellX).toFixed(5)),cy:purifierCy,length:.47,width:.46,angle:90,height:.435,machineWidth:.195,machineDepth:.43,mountHeight:.95,productModel:'WI-37C90720N'};
  if(purifier){if(purifier.pantryFixtureRevision!==1){Object.assign(purifier,purifierData,{id:purifier.id,pantryFixtureRevision:1});}}
  else entities.push({id:'F-PANTRY-WATER-PURIFIER',...purifierData,pantryFixtureRevision:1});
  // Six display tiers for the three DVD shelves, including previously saved layouts.
  for(const id of ['S-116','S-125','S-126']){
    const shelf=entities.find(e=>e.id===id);
    if(shelf&&shelf.dvdTierRevision!==1){shelf.shelfLevels=6;shelf.dvdTierRevision=1;}
  }
  // Open a one-meter glass doorway in the north wall of the human-rights room.
  const northWall=entities.find(e=>e.id==='W-16');
  if(northWall&&northWall.humanNorthDoorRevision!==1){
    const opening=1.05,originalLength=northWall.length,segmentLength=(originalLength-opening)/2,center=northWall.cx;
    northWall.length=segmentLength;
    northWall.cx=Number((center-(opening/2+segmentLength/2)/cellX).toFixed(5));
    northWall.name='인권자료실 북쪽 벽 서측';
    northWall.humanNorthDoorRevision=1;
    const eastWall={...northWall,id:'W-16-DOOR-E',name:'인권자료실 북쪽 벽 동측',length:segmentLength,cx:Number((center+(opening/2+segmentLength/2)/cellX).toFixed(5))};
    if(!entities.some(e=>e.id===eastWall.id))entities.push(eastWall);
    const door={id:'G-HUMAN-NORTH-DOOR',kind:'glassDoor',name:'인권자료실 북쪽 유리문',cx:center,cy:northWall.cy,length:opening,width:.1,angle:northWall.angle||0,height:2.35,humanNorthDoorRevision:1};
    if(!entities.some(e=>e.id===door.id))entities.push(door);
  }
  const humanRightsPlaqueId='SIGN-HUMAN-RIGHTS-NORTH-WEST';
  const humanRightsWestWall=entities.find(e=>e.id==='W-16');
  const humanRightsNorthDoor=entities.find(e=>e.id==='G-HUMAN-NORTH-DOOR');
  if(humanRightsNorthDoor && humanRightsNorthDoor.displayModelsRevision !== 1){
    const door = humanRightsNorthDoor;
    const west = door.cx - (door.length / 2 + .55) / cellX;
    const east = door.cx + (door.length / 2 + .38) / cellX;
    const tabletop = door.cy - .34 / cellY;
    const display = [
      {id:'F-HUMAN-DISPLAY-TABLE',kind:'desk',productModel:'simpleWritingDesk',name:'인권자료실 앞 전시 테이블',
        cx:west,cy:tabletop,length:.92,width:.43,height:.74},
      {id:'F-HUMAN-DESK-PLANT',kind:'displayModel',displayModel:'desk-plant',name:'인권자료실 앞 탁상 화분',
        cx:west-.22/cellX,cy:tabletop,length:.16,width:.15,height:.34,baseLevel:.74},
      {id:'F-HUMAN-DESK-LAMP',kind:'displayModel',displayModel:'desk-lamp',name:'인권자료실 앞 탁상 조명',
        cx:west+.22/cellX,cy:tabletop,length:.22,width:.22,height:.38,baseLevel:.74},
      {id:'F-HUMAN-FLOOR-PLANT',kind:'displayModel',displayModel:'floor-plant',name:'인권자료실 앞 대형 화분',
        cx:east,cy:door.cy-.62/cellY,length:.60,width:.56,height:.70},
    ];
    for(const entity of display){
      if(!entities.some(item=>item.id===entity.id))entities.push({...entity,angle:0});
    }
    door.displayModelsRevision = 1;
  }
  const humanRightsPlaqueLength=.375,humanRightsPlaqueHeight=.34175,humanRightsPlaqueDepth=.01875;
  const humanRightsPlaqueWallOffset=humanRightsWestWall?(humanRightsWestWall.width||.13)/2+humanRightsPlaqueDepth/2+.004:.078375;
  const humanRightsPlaquePosition=humanRightsDoor=>humanRightsDoor?{
    cx:Number((humanRightsDoor.cx-(humanRightsDoor.length/2+.15+humanRightsPlaqueLength/2)/cellX).toFixed(5)),
    cy:humanRightsDoor.cy,
  }:{cx:humanRightsWestWall.cx,cy:humanRightsWestWall.cy};
  if(humanRightsWestWall&&!entities.some(e=>e.id===humanRightsPlaqueId)){
    const position=humanRightsPlaquePosition(humanRightsNorthDoor);
    entities.push({id:humanRightsPlaqueId,kind:'humanRightsPlaque',name:'인권자료실 표지판',
      ...position,length:humanRightsPlaqueLength,width:humanRightsPlaqueDepth,height:humanRightsPlaqueHeight,
      angle:(humanRightsWestWall.angle||0)+180,mountHeight:1.359125,wallSideOffset:humanRightsPlaqueWallOffset,
      humanRightsPlaqueRevision:1});
  }
  const humanRightsPlaque=entities.find(e=>e.id===humanRightsPlaqueId);
  if(humanRightsWestWall&&humanRightsPlaque&&humanRightsPlaque.humanRightsPlaqueRevision!==3){
    const position=humanRightsPlaquePosition(humanRightsNorthDoor);
    Object.assign(humanRightsPlaque,{name:'인권자료실 표지판',...position,
      length:humanRightsPlaqueLength,width:humanRightsPlaqueDepth,height:humanRightsPlaqueHeight,
      angle:(humanRightsWestWall.angle||0)+180,mountHeight:1.359125,
      wallSideOffset:humanRightsPlaqueWallOffset,humanRightsPlaqueRevision:3});
  }
  const pantryPlaqueId='SIGN-PANTRY-DENIS-BOOKROOM';
  const pantrySouthEastWall=entities.find(e=>e.id==='W-09B');
  const pantryPlaqueLength=.4125,pantryPlaqueHeight=.376,pantryPlaqueDepth=.01875;
  const pantryPlaquePosition=()=>({
    cx:Number((pantrySouthEastWall.cx-pantrySouthEastWall.length/(2*cellX)+(.15+pantryPlaqueLength/2)/cellX).toFixed(5)),
    cy:pantrySouthEastWall.cy,
  });
  if(pantrySouthEastWall&&!entities.some(e=>e.id===pantryPlaqueId)){
    entities.push({id:pantryPlaqueId,kind:'humanRightsPlaque',name:'데니스레비 문고 탕비실 표지판',
      ...pantryPlaquePosition(),length:pantryPlaqueLength,width:pantryPlaqueDepth,height:pantryPlaqueHeight,
      angle:pantrySouthEastWall.angle||0,mountHeight:1.359125,
      wallSideOffset:(pantrySouthEastWall.width||.13)/2+pantryPlaqueDepth/2+.004,
      text:'데니스레비 문고',subtitle:'-탕비실-',pantryPlaqueRevision:3});
  }
  const pantryPlaque=entities.find(e=>e.id===pantryPlaqueId);
  if(pantrySouthEastWall&&pantryPlaque&&pantryPlaque.pantryPlaqueRevision!==3){
    Object.assign(pantryPlaque,{name:'데니스레비 문고 탕비실 표지판',...pantryPlaquePosition(),
      length:pantryPlaqueLength,width:pantryPlaqueDepth,height:pantryPlaqueHeight,
      angle:pantrySouthEastWall.angle||0,mountHeight:1.359125,
      wallSideOffset:(pantrySouthEastWall.width||.13)/2+pantryPlaqueDepth/2+.004,
      text:'데니스레비 문고',subtitle:'-탕비실-',pantryPlaqueRevision:3});
  }
  // Join LP-01 low partition 292 to the end of adjacent partition 63.
  const lp63=entities.find(e=>e.id==='F-63'),lp292=entities.find(e=>e.id==='F-292');
  if(lp63&&lp292&&lp292.lp01JoinRevision!==1){
    lp292.cx=Number((lp63.cx+lp63.length/(2*cellX)+lp292.width/(2*cellX)).toFixed(5));
    lp292.lp01JoinRevision=1;
  }
  // Add two inward-facing chairs at each of the three human-rights reading tables.
  const tableSeats=[
    'F-51','F-265','F-266'
  ];
  for(const tableId of tableSeats){
    const table=entities.find(e=>e.id===tableId);if(!table)continue;
    const offset=(Math.max(table.length,table.width)/2+.24+.035)/cellY;
    for(const [side,delta,angle] of [['N',-offset,180],['S',offset,0]]){
      const id=`${tableId}-HR-CHAIR-${side}`;
      if(!entities.some(e=>e.id===id))entities.push({id,kind:'chair',name:`${table.name} ${side==='N'?'북쪽':'남쪽'} 의자`,cx:table.cx,cy:Number((table.cy+delta).toFixed(5)),length:.48,width:.48,height:.72,angle});
    }
  }
  // Match every chair in the three-table western row and the four chairs
  // farther west around the northwest reading table, including saved layouts.
  for(const id of [
    ...['F-51','F-265','F-266'].flatMap(tableId=>[`${tableId}-HR-CHAIR-N`,`${tableId}-HR-CHAIR-S`]),
    ...[1,2,3,4].map(number=>`F-NW-CHAIR-${number}`),
  ]){
    const roundChair=entities.find(e=>e.id===id&&e.kind==='chair');
    if(roundChair&&roundChair.roundUpholsteredRevision!==1){
      Object.assign(roundChair,{length:.45,width:.45,height:.78,productModel:'HR-ROUND-UPHOLSTERED',roundUpholsteredRevision:1});
    }
  }
  // Replace only the four seats around the Denis Levy book room's round table.
  // Keep their published positions, rotations, and 615 × 600 × 915 mm bounds.
  const denisSofaTones={'F-54':'cream','F-271':'cognac','F-272':'cognac','F-273':'cream'};
  for(const [id,tone] of Object.entries(denisSofaTones)){
    const seat=entities.find(entity=>entity.id===id&&entity.kind==='chair');
    if(seat&&seat.denisSofaRevision!==1){
      Object.assign(seat,{length:.615,width:.6,height:.915,productModel:'DENIS-SWIVEL-ARMCHAIR',denisSofaTone:tone,denisSofaRevision:1,
        name:`데니스레비문고실 회전형 1인 소파 ${id.slice(2)} · ${tone==='cream'?'아이보리':'브라운'}`});
    }
  }
  const denisLegChair=entities.find(entity=>entity.id==='F-54'&&entity.kind==='chair');
  if(denisLegChair&&denisLegChair.denisLegChairRevision!==2){
    Object.assign(denisLegChair,{length:.7,width:.77,height:.77,productModel:'DENIS-LEATHER-ARMCHAIR',denisLegChairRevision:2,
      name:'데니스레비문고실 가죽 안락의자 54'});
  }
  for(const id of ['F-271','F-273']){
    const cafeChair=entities.find(entity=>entity.id===id&&entity.kind==='chair');
    if(cafeChair&&cafeChair.denisCafeChairRevision!==1){
      Object.assign(cafeChair,{length:.6,width:.6,height:.75,productModel:'DENIS-CAFE-ARMCHAIR',denisCafeChairRevision:1,
        name:`데니스레비문고실 베이지 카페 안락의자 ${id.slice(2)}`});
    }
  }
  for(const id of ['F-PANTRY-CHAIR-1','F-PANTRY-CHAIR-2']){
    const chair=entities.find(entity=>entity.id===id&&entity.kind==='chair');
    if(chair&&chair.pantryCafeChairRevision!==1){
      Object.assign(chair,{length:.6,width:.6,height:.75,productModel:'DENIS-CAFE-ARMCHAIR',pantryCafeChairRevision:1,
        name:`탕비실 베이지 카페 안락의자 ${id.slice(-1)}`});
    }
  }
  for(const id of ['F-54','F-271','F-272','F-273']){
    const chair=entities.find(entity=>entity.id===id&&entity.kind==='chair');
    if(chair&&chair.denisFourLeatherRevision!==1){
      Object.assign(chair,{length:.7,width:.77,height:.77,productModel:'DENIS-LEATHER-ARMCHAIR',denisFourLeatherRevision:1,
        name:`데니스레비문고실 가죽 안락의자 ${id.slice(2)}`});
    }
  }
  // Give each monitor inside the human-rights room a matching writing desk.
  for(const monitorId of ['F-370','F-371']){
    const monitor=entities.find(e=>e.id===monitorId);if(!monitor)continue;
    const deskId=`${monitorId}-HR-DESK`;
    if(!entities.some(e=>e.id===deskId))entities.push({id:deskId,kind:'desk',name:`인권자료실 모니터 책상 ${monitorId.slice(-3)}`,cx:monitor.cx,cy:monitor.cy,length:.95,width:.62,height:.72,angle:monitor.angle||0,productModel:'simpleWritingDesk'});
  }
  // Add the missing writing desks below monitors 296 and 297, including saved layouts.
  for(const monitorId of ['F-296','F-297']){
    const monitor=entities.find(e=>e.id===monitorId);if(!monitor)continue;
    const deskId=`${monitorId}-DESK`;
    if(!entities.some(e=>e.id===deskId))entities.push({id:deskId,kind:'desk',name:`모니터·키보드 ${monitorId.slice(-3)} 책상`,cx:monitor.cx,cy:monitor.cy,length:.95,width:.72,height:.72,angle:monitor.angle||0,productModel:'simpleWritingDesk'});
  }
  for(const id of ['F-296','F-297']){
    const monitor=entities.find(entity=>entity.id===id&&entity.kind==='monitor');
    if(monitor&&monitor.dualMonitorRevision!==1){
      monitor.dualMonitor=true;
      monitor.name=`듀얼 모니터·키보드 ${id.slice(-3)}`;
      monitor.dualMonitorRevision=1;
    }
  }
  const southWestShelf=entities.find(e=>e.id==='S-200');
  const southWestColumn=entities.find(e=>e.id==='P-19');
  if(southWestShelf&&southWestColumn&&facadeWall&&(southWestShelf.southWestWallRevision??0)<2){
    // The exterior column is square above the floor. Allow for the steel end
    // plate and leave 1 cm clear, moving east only as far as necessary.
    const halfColumn=Math.max(southWestColumn.length,southWestColumn.width)/2;
    const plate=.01,clearance=.01,back=.018;
    const minX=southWestColumn.cx+(halfColumn+clearance+plate+southWestShelf.length/2)/cellX;
    southWestShelf.cx=Math.max(southWestShelf.cx,minX);
    // The north-facing half shelf ends at its origin plus the backing board.
    southWestShelf.cy=facadeWall.cy-(facadeWall.width/2+back)/cellY;
    southWestShelf.angle=0;southWestShelf.shelfFaces='north';southWestShelf.southWestWallRevision=2;
  }
  for(const workstation of entities.filter(e=>e.kind==='workstation'&&e.name.includes('검색 책상'))){
    if(workstation.searchKioskRevision!==1){
      workstation.length=.7;workstation.width=.5;workstation.height=1.435;
      workstation.productModel='JKM-PC50K';workstation.searchKioskRevision=1;
    }
  }
  // Keep the visitor-side kiosk's stand, work surface and keyboard. An earlier
  // revision mistakenly replaced the whole object with a small loose keyboard;
  // restore its original footprint for browser drafts before hiding just the
  // monitor and white PC tower in the mesh factory.
  const visitorKeyboard=entities.find(e=>e.id==='F-47-COPY-2');
  if(visitorKeyboard&&visitorKeyboard.visitorStationRevision!==2){
    if(visitorKeyboard.kind==='keyboard'&&visitorKeyboard.visitorKeyboardRevision===1){
      Object.assign(visitorKeyboard,{cx:58.414,cy:32.8942,length:.7,width:.5,height:1.435,baseLevel:0});
    }
    visitorKeyboard.kind='workstation';
    visitorKeyboard.productModel='JKM-PC50K';
    visitorKeyboard.hideKioskMonitorAndTower=true;
    visitorKeyboard.visitorStationRevision=2;
    delete visitorKeyboard.visitorKeyboardRevision;
  }
  const monitor374=entities.find(e=>e.id==='F-374'),desk279=entities.find(e=>e.id==='F-279');
  if(monitor374&&desk279&&monitor374.monitorDeskRevision!==1){
    monitor374.cx=desk279.cx;monitor374.cy=desk279.cy;monitor374.angle=desk279.angle||0;
    monitor374.monitorDeskRevision=1;
  }
  for(const copier of entities.filter(e=>e.kind==='copier')){
    if(copier.copierModelRevision!==2){
      copier.length=.5;copier.width=.556;copier.height=1.3;
      copier.name=copier.name.replace(/^.*?복합기/, '캐논 MF842Cx 복합기');
      copier.productModel='Canon imageCLASS MF842Cx';copier.copierModelRevision=2;
    }
  }
  const bookTruck=entities.find(e=>e.id==='F-57');
  let bookSterilizer=entities.find(e=>e.id==='F-BOOK-STERILIZER-F57');
  if(bookTruck&&bookTruck.bookCartRevision!==1){bookTruck.kind='bookCart';bookTruck.name='DBT-01 전시형 북트럭 57 · 퍼시스 UAA1001';bookTruck.height=.94;bookTruck.productModel='UAA1001';bookTruck.bookCartRevision=1;}
  const bookTruck342=entities.find(e=>e.id==='F-342');
  if(bookTruck342&&bookTruck342.bookCart342Revision!==1){
    Object.assign(bookTruck342,{kind:'bookCart',name:'DBT-01 전시형 북트럭 342 · 퍼시스 UAA1001',length:bookTruck?.length??.893,width:bookTruck?.width??.89,height:bookTruck?.height??.94,angle:bookTruck?.angle??-270,productModel:'UAA1001',bookCart342Revision:1});
  }
  // Replace only the two carts beside shelves A01 and A12. Keep their saved
  // plan coordinates and orientation so the product swap does not relocate them.
  for(const [id,revision] of [['F-57','dualHandlingCartRevision'],['F-342-COPY-2','dualHandlingCartRevision']]){
    const cart=entities.find(e=>e.id===id);
    if(cart&&cart[revision]!==2){
      Object.assign(cart,{kind:'bookCart',name:'북트럭-듀얼핸드링 · 메이크리브 ML000002',length:.56,width:.5,height:1.2,productModel:'ML000002',[revision]:2});
    }
  }
  const a01Cart=entities.find(entity=>entity.id==='F-57'&&entity.productModel==='ML000002');
  const a01NewArrivalSignId='F-NEW-ARRIVALS-A01';
  if(a01Cart&&!entities.some(entity=>entity.id===a01NewArrivalSignId)){
    entities.push({id:a01NewArrivalSignId,kind:'newArrivalSign',name:'A01 옆 북트럭 신착도서 표지판',
      cx:a01Cart.cx,cy:a01Cart.cy,angle:a01Cart.angle||0,length:.36,width:.022,height:.42,
      baseLevel:(a01Cart.baseLevel||0)+.9175,parentCartId:a01Cart.id,newArrivalSignRevision:1});
  }
  if(bookTruck&&!bookSterilizer){
    const angle=(bookTruck.angle||0)*Math.PI/180;
    const halfX=Math.abs(Math.cos(angle))*bookTruck.length/2+Math.abs(Math.sin(angle))*bookTruck.width/2;
    const centerOffset=halfX+.18+.78/2;
    bookSterilizer={id:'F-BOOK-STERILIZER-F57',kind:'bookSterilizer',name:'LIVA 책소독기 · 6권형',cx:Number((bookTruck.cx+centerOffset/cellX).toFixed(5)),cy:bookTruck.cy,length:.78,width:.62,height:1.55,capacity:6,cycleSeconds:60,bookSterilizerRevision:1};
    entities.push(bookSterilizer);
  }else if(bookSterilizer&&bookSterilizer.bookSterilizerRevision!==1){
    bookSterilizer.name='LIVA 책소독기 · 6권형';bookSterilizer.length=.78;bookSterilizer.width=.62;bookSterilizer.height=1.55;bookSterilizer.capacity=6;bookSterilizer.cycleSeconds=60;bookSterilizer.bookSterilizerRevision=1;
  }
  if(bookSterilizer&&bookSterilizer.promoSignRevision!==1){
    if(!entities.some(entity=>entity.id==='SIGN-BOOK-STERILIZER-PROMO')){
      const cellX=31.2/69,cellY=25.5/52,angle=(bookSterilizer.angle||0)*Math.PI/180;
      const rearOffset=-.14;
      entities.push({
        id:'SIGN-BOOK-STERILIZER-PROMO',kind:'sterilizerPromoSign',name:'책 소독기 이용하세요 안내 팻말',
        cx:Number((bookSterilizer.cx-Math.sin(angle)*rearOffset/cellX).toFixed(5)),
        cy:Number((bookSterilizer.cy+Math.cos(angle)*rearOffset/cellY).toFixed(5)),
        length:.51,width:.13,height:.57,angle:bookSterilizer.angle||0,
        mountHeight:bookSterilizer.height||1.55,mountOnId:bookSterilizer.id,
      });
    }
    bookSterilizer.promoSignRevision=1;
  }
  const sterilizerSign=entities.find(entity=>entity.id==='SIGN-BOOK-STERILIZER-PROMO');
  if(sterilizerSign&&sterilizerSign.shrunkSignRevision!==1){
    for(const dimension of ['length','width','height']){
      sterilizerSign[dimension]=Number((sterilizerSign[dimension]*.9).toFixed(5));
    }
    sterilizerSign.shrunkSignRevision=1;
  }
  // North-east stair landings: level platforms connect the west stair ends to
  // the pantry east wall. Upper and lower flights have independent elevations.
  const sx=31.2/69,sy=25.5/52,stair=entities.find(e=>e.id==='F-STAIRS');
  if(stair&&!entities.some(e=>e.id==='F-STAIR-LANDING-LOW')){
    const west=stair.cx-(stair.length*.69/2)/sx,wallX=49;
    const midX=(west+wallX)/2,span=(west-wallX)*sx;
    const zSouth=stair.cy+(stair.width*.235)/sy,zNorth=stair.cy-(stair.width*.235)/sy;
    entities.push(
      {id:'F-STAIR-LANDING-LOW',kind:'landing',name:'공용 계단 하단 평지참',cx:midX,cy:zSouth,length:span,width:stair.width*.42,height:0,level:0,angle:0},
      {id:'F-STAIR-LANDING-UPPER',kind:'landing',name:'공용 계단 상단 평지참',cx:midX,cy:zNorth,length:span,width:stair.width*.42,height:0,level:stair.height,angle:0}
    );
  }
  // Expose each stair run and every level platform as its own editable object.
  if(stair&&!entities.some(e=>e.id==='F-STAIRS-UP')){
    const run=stair.length*.69,stepWidth=stair.width*.42,south=stair.width*.235,north=-south;
    const up={...stair,id:'F-STAIRS-UP',kind:'stairFlight',name:'공용 계단 올라가는 구간',length:run,width:stepWidth,cy:stair.cy+south/sy,height:stair.height/2,flightDirection:'up',angle:stair.angle||0,stepCount:12};
    const down={...stair,id:'F-STAIRS-DOWN',kind:'stairFlight',name:'공용 계단 내려가는 구간',length:run,width:stepWidth,cy:stair.cy+north/sy,height:stair.height,baseLevel:stair.height/2,flightDirection:'down',angle:stair.angle||0,stepCount:12};
    const middle={...stair,id:'F-STAIRS-LANDING-MID',kind:'landing',name:'공용 계단 중간 평지참',cx:stair.cx+(stair.length*.42)/sx,cy:stair.cy,length:stair.length*.13,width:stair.width*.94,height:0,level:stair.height/2+.06,angle:stair.angle||0};
    const index=entities.indexOf(stair);entities.splice(index,1,up,down,middle);
  }
  // Ground the shared middle landing and lower the connected stair assembly
  // so no platform or stair flight is suspended above the floor.
  const midLanding=entities.find(e=>e.id==='F-STAIRS-LANDING-MID');
  if(midLanding&&midLanding.sharedStairGroundRevision!==1){midLanding.level=0;midLanding.height=0;midLanding.sharedStairGroundRevision=1;}
  const upFlight=entities.find(e=>e.id==='F-STAIRS-UP');
  if(upFlight&&upFlight.sharedStairGroundRevision!==1){upFlight.height=1.3;upFlight.baseLevel=0;upFlight.sharedStairGroundRevision=1;}
  if(upFlight&&upFlight.basementViewRevision!==1){upFlight.height=.02;upFlight.baseLevel=0;upFlight.topViewOnly=true;upFlight.basementViewRevision=1;}
  const downFlight=entities.find(e=>e.id==='F-STAIRS-DOWN');
  if(downFlight&&downFlight.sharedStairGroundRevision!==1){downFlight.height=1.3;downFlight.baseLevel=0;downFlight.sharedStairGroundRevision=1;}
  const upperLanding=entities.find(e=>e.id==='F-STAIR-LANDING-UPPER');
  if(upperLanding&&upperLanding.sharedStairGroundRevision!==1){upperLanding.level=1.3;upperLanding.height=0;upperLanding.sharedStairGroundRevision=1;}
  // Level the north-east planter pad, then rebuild the planter on that flat base.
  const planter=entities.find(e=>e.id==='F-NE-PLANTER');
  const northeastSteps=entities.find(e=>e.id==='F-NE-CURVE-OUT');
  if(planter&&northeastSteps&&northeastSteps.northEastPlanterRevision!==1){
    const gridY=25.5/52,gridX=31.2/69;
    const targetSouth=planter.cy-planter.width/(2*gridY);
    const oldSouth=northeastSteps.cy+northeastSteps.width/(2*gridY);
    const extension=Math.max(0,(targetSouth-oldSouth)*gridY);
    northeastSteps.width+=extension;
    northeastSteps.cy+=extension/(2*gridY);
    northeastSteps.southExtension=extension;
    northeastSteps.endX=(planter.cx-northeastSteps.cx)*gridX+planter.length/2;
    northeastSteps.northEastPlanterRevision=1;
  }
  if(planter&&planter.flatGroundRevision!==2){
    // Plant the bed at grade; remove the old raised planter body and pad.
    planter.height=0;planter.flatGroundRevision=2;
  }
  if(planter&&planter.northEastSubgradeRevision!==3){
    // Lower the planter 30 cm from its previously aligned position.
    planter.baseLevel=-.35;
    planter.northEastSubgradeRevision=3;
  }
  if(planter&&planter.surfaceBedRevision!==1){
    // Place the whole bed at the tiled floor surface, including the soil and
    // shrubs; prior published layouts had the complete object below grade.
    planter.baseLevel=0;
    planter.height=0;
    planter.surfaceBedRevision=1;
  }
  // Keep the north-east passage finish and its lower stone base as separately
  // selectable entities. The revision marker also lets admins delete the base
  // plate without the layout migration adding it back on the next load.
  const annexFloor=entities.find(e=>e.id==='F-NE-ANNEX-FLOOR'&&e.kind==='annexFloor');
  if(annexFloor&&annexFloor.annexBasePlateRevision!==1){
    const plateId='F-NE-ANNEX-BASE-PLATE';
    if(!entities.some(e=>e.id===plateId))entities.push({...annexFloor,id:plateId,kind:'annexBasePlate',name:'북동쪽 돌출 통로 두꺼운 받침판',height:.775});
    annexFloor.annexBasePlateRevision=1;
  }
  const annexSupport=entities.find(e=>e.id==='F-NE-ANNEX-BASE-PLATE'&&e.kind==='annexBasePlate');
  if(annexSupport&&annexSupport.annexBottomPlateRevision!==1){
    const bottomId='F-NE-ANNEX-BOTTOM-PLATE';
    if(!entities.some(e=>e.id===bottomId))entities.push({...annexSupport,id:bottomId,kind:'annexBottomPlate',name:'북동쪽 돌출 통로 최하단 돌출판',height:.20});
    annexSupport.name='북동쪽 돌출 통로 두꺼운 받침판';
    annexSupport.height=.775;
    annexSupport.annexBottomPlateRevision=1;
  }
  // Place the book-transfer acrylic on the west edge of the L-shaped desk,
  // centered between monitor 294 and its saved duplicate.
  const monitor294=entities.find(e=>e.id==='F-294'&&e.kind==='monitor');
  const monitor294Copy=entities.find(e=>e.id==='F-294-COPY-2'&&e.kind==='monitor');
  const informationDesk=entities.find(e=>e.id==='F-EAST-DESK'&&e.kind==='desk');
  if(monitor294&&monitor294Copy&&informationDesk&&monitor294.acrylicBarrierRevision!==1){
    const barrierId='F-294-ACRYLIC-BOOK-PASS',cellX=31.2/69,deskWorldX=(informationDesk.cx-69/2)*cellX;
    if(!entities.some(e=>e.id===barrierId))entities.push({
      id:barrierId,kind:'acrylicBarrier',name:'안내데스크 294·복제 모니터 투명 아크릴판',
      cx:Number((deskWorldX-informationDesk.length/2+.015)/cellX+69/2).toFixed(5),
      cy:Number(((monitor294.cy+monitor294Copy.cy)/2).toFixed(5)),
      length:3,width:.03,height:1.5,angle:90,mountY:(informationDesk.height||1.05)-.01,
      openingWidth:.56,openingHeight:.3,opacity:.36
    });
    monitor294.acrylicBarrierRevision=1;
  }
  const bookPassPanel=entities.find(e=>e.id==='F-294-ACRYLIC-BOOK-PASS');
  if(bookPassPanel&&bookPassPanel.openingHeightRevision!==2){bookPassPanel.openingHeight=.3;bookPassPanel.openingHeightRevision=2;}
  if(bookPassPanel&&bookPassPanel.acrylicVisibilityRevision!==1){bookPassPanel.opacity=.36;bookPassPanel.acrylicVisibilityRevision=1;}
  // Mount both guide sheets on the upper right of the visitor-facing acrylic.
  // The panel's local +X is the viewer's right when looking east.
  if(bookPassPanel&&bookPassPanel.deskGuidePostersRevision!==1){
    const posterWidth=.333,posterHeight=.471,gap=.05,edgeMargin=.08;
    const panelAngle=bookPassPanel.angle||90,radians=panelAngle*Math.PI/180;
    const cellX=31.2/69,cellY=25.5/52;
    const forward=(bookPassPanel.width||.03)/2+.012/2+.003;
    const rightCenter=(bookPassPanel.length||3)/2-edgeMargin-posterWidth/2;
    const bottom=(bookPassPanel.mountY??1.05)+(bookPassPanel.height||1.5)-.08-posterHeight;
    for(const [id,name,localX] of [
      ['SIGN-FOREIGN-STUDENT-GUIDE-DESK','외국인 학생 도서관 이용 가이드 포스터',rightCenter-posterWidth-gap],
      ['SIGN-BOOK-PURCHASE-GUIDE-DESK','도서구입신청 안내 포스터',rightCenter],
    ]){
      const cx=Number((Number(bookPassPanel.cx)+(localX*Math.cos(radians)-forward*Math.sin(radians))/cellX).toFixed(5));
      const cy=Number((Number(bookPassPanel.cy)+(localX*Math.sin(radians)+forward*Math.cos(radians))/cellY).toFixed(5));
      const poster=entities.find(entity=>entity.id===id);
      const placement={kind:'foreignStudentGuidePoster',name,cx,cy,angle:panelAngle,
        length:posterWidth,width:.012,height:posterHeight,mountHeight:Number(bottom.toFixed(4)),
        posterOnAcrylicRevision:1};
      if(poster)Object.assign(poster,placement);
      else entities.push({id,...placement});
    }
    bookPassPanel.deskGuidePostersRevision=1;
  }
  const curvedStair=entities.find(e=>e.id==='F-NE-CURVE-OUT'&&e.kind==='curvedSteps');
  if(curvedStair&&!entities.some(e=>e.id==='F-NE-CURVE-STEP-LOW')){
    const stepOne={...curvedStair,id:'F-NE-CURVE-STEP-LOW',kind:'curvedStepBand',name:'북동쪽 곡면 계단 낮은 단',stepIndex:0};
    const stepTwo={...curvedStair,id:'F-NE-CURVE-STEP-HIGH',kind:'curvedStepBand',name:'북동쪽 곡면 계단 높은 단',stepIndex:1};
    const flat={...curvedStair,id:'F-NE-CURVE-LANDING',kind:'curvedLanding',name:'북동쪽 곡면 계단 안쪽 평지'};
    const index=entities.indexOf(curvedStair);entities.splice(index,1,stepOne,stepTwo,flat);
  }
  // Lower the complete north-east curved stair assembly by one total rise.
  // This brings the inner landing back to the entrance floor level so it no
  // longer masks the paired glass doors; both treads descend from that level.
  const curveParts=entities.filter(e=>['F-NE-CURVE-OUT','F-NE-CURVE-STEP-LOW','F-NE-CURVE-STEP-HIGH','F-NE-CURVE-LANDING'].includes(e.id));
  for(const part of curveParts){
    if(part.northEastLoweringRevision!==1){
      part.baseLevel=-(part.height||curvedStair?.height||.3);
      part.northEastLoweringRevision=1;
    }
  }
  const door=entities.find(e=>e.id==='F-NE-DENIS-DOOR');
  if(door&&door.doorLayoutRevision!==2){
    door.name='법학자료실 뒷문';door.angle=180;
    door.cy=Number((14.2-(.13/2+.1/2+.01)/sy).toFixed(5));door.doorLayoutRevision=2;
  }
  let entry=entities.find(e=>e.id==='F-NE-DENIS-ENTRY');
  if(door&&!entry){
    const eastWall=entities.find(e=>e.id==='W-15');
    entry={...door,id:'F-NE-DENIS-ENTRY',name:'법학자료실 뒷문 현관문',cx:eastWall?.cx??59.956,cy:eastWall?.cy??11.6,angle:90,doorLayoutRevision:3};entities.push(entry);
  }
  if(entry&&entry.entryWallRevision!==2){entry.name='법학자료실 뒷문 현관문';entry.cx=58.5;entry.cy=9;entry.angle=180;entry.entryWallRevision=2;}
  // Keep the stair south wall's east end at column 9 and open a doorway.
  const stairWall=entities.find(e=>e.id==='W-11');
  if(stairWall&&stairWall.entryOpeningRevision!==1&&entry){
    const cellX=31.2/69,left=52.287,right=59.956,half=(entry.length/2+.01)/cellX;
    const a=left,b=entry.cx-half,c=entry.cx+half,d=right;
    const segment=(id,name,start,end)=>({...stairWall,id,name,cx:(start+end)/2,length:(end-start)*cellX,entryOpeningRevision:1});
    const west=segment('W-11-WEST','계단실 남쪽 벽 서측',a,b),east=segment('W-11-EAST','계단실 남쪽 벽 동측',c,d);
    entities.splice(entities.indexOf(stairWall),1,west,east);
  }
  const southWall=entities.find(e=>e.id==='W-13');
  if(southWall&&southWall.backDoorOpeningRevision!==1){
    const doorNow=entities.find(e=>e.id==='F-NE-DENIS-DOOR');
    const halfGap=(doorNow.length/2+.01)/sx;
    const left=southWall.cx-southWall.length/(2*sx),right=southWall.cx+southWall.length/(2*sx);
    const gapLeft=doorNow.cx-halfGap,gapRight=doorNow.cx+halfGap;
    const makeSegment=(id,name,start,end)=>({...southWall,id,name,cx:(start+end)/2,length:(end-start)*sx,backDoorOpeningRevision:1});
    const west=makeSegment('W-13-WEST','문고실 남쪽 벽 서측',left,gapLeft);
    const east=makeSegment('W-13-EAST','문고실 남쪽 벽 동측',gapRight,right);
    entities.splice(entities.indexOf(southWall),1,west,east);
  }
  const corridor=entities.find(e=>e.id==='W-12B');
  if(corridor&&corridor.corridorWallRevision!==1){corridor.cy=(14.2+6.8)/2;corridor.length=(14.2-6.8)*sy/sy;corridor.corridorWallRevision=1;}
  const hiddenDoor=entities.find(e=>e.id==='F-NE-STAIR-DOOR');
  if(hiddenDoor&&hiddenDoor.corridorDoorRevision!==1){
    hiddenDoor.name='법학전문도서관 후문';hiddenDoor.cx=65;hiddenDoor.cy=13.1;
    hiddenDoor.angle=90;hiddenDoor.height=Math.max(.3,(hiddenDoor.height||2.35)-.3);hiddenDoor.corridorDoorRevision=1;
  }
  const lawLibrarySign=entities.find(entity=>entity.id==='W-07-LAW-LIBRARY-SIGN'&&entity.kind==='wallImageSign');
  if(lawLibrarySign){
    // The persisted overview dimensions are the single source for all modes.
    // Keep the user's placement, while upgrading old saved layouts in place.
    Object.assign(lawLibrarySign,LAW_LIBRARY_SIGN_OVERVIEW_SIZE);
    lawLibrarySign.wallImageSignRevision=LAW_LIBRARY_SIGN_OVERVIEW_REVISION;
  }
  const southCorridor=entities.find(e=>e.id==='W-12B');
  if(southCorridor&&southCorridor.corridorOpeningRevision!==1&&hiddenDoor){
    const cellY=25.5/52,start=6.8,end=14.2,half=(hiddenDoor.length/2+.01)/cellY;
    const gapStart=hiddenDoor.cy-half,gapEnd=hiddenDoor.cy+half;
    const segment=(id,name,a,b)=>({...southCorridor,id,name,cy:(a+b)/2,length:(b-a)*cellY,corridorOpeningRevision:1});
    const north=segment('W-12B-NORTH','북동쪽 통로 서쪽 벽 북측',start,gapStart);
    entities.splice(entities.indexOf(southCorridor),1,north);
  }
  // Keep the corridor's south wall connected after opening a door-width gap.
  // Older layout data retained only the north segment, leaving the short
  // southern return wall missing beside the law-library back door.
  const corridorNorth=entities.find(e=>e.id==='W-12B-NORTH');
  const corridorBackDoor=entities.find(e=>e.id==='F-NE-STAIR-DOOR');
  if(corridorNorth&&corridorBackDoor){
    // Leave a visible reveal around the door and remove the tiny south return
    // that otherwise overlaps its frame in the rendered corridor view.
    const cellY=25.5/52,end=14.2,half=(corridorBackDoor.length/2+.18)/cellY;
    const gapEnd=corridorBackDoor.cy+half;
    const southLength=Math.max(0,(end-gapEnd)*cellY);
    let south=entities.find(e=>e.id==='W-12B-SOUTH');
    if(southLength>.02){
      if(!south){south={...corridorNorth,id:'W-12B-SOUTH',name:'북동쪽 통로 서쪽 벽 남측'};entities.push(south);}
      south.name='북동쪽 통로 서쪽 벽 남측';
      south.cy=(gapEnd+end)/2;
      south.length=southLength;
      south.corridorWallRevision=1;
      south.corridorOpeningRevision=1;
    }else if(south){entities.splice(entities.indexOf(south),1);}
  }
  // The pantry east-wall copies form a U. Find its parallel sides and the
  // existing cross-wall, then add a matching wall across the open end.
  const pantryTopId='W-10-PANTRY-SQUARE-TOP';
  for(let i=entities.length-1;i>=0;i--)if(entities[i].id===pantryTopId)entities.splice(i,1);
  const pantryCellX=31.2/69,pantryCellY=25.5/52;
  const pantryAnchor=entities.find(e=>e.id==='W-10')||entities.find(e=>e.id==='R-PANTRY');
  const anchor=pantryAnchor?{x:pantryAnchor.cx*pantryCellX,y:pantryAnchor.cy*pantryCellY}:{x:49*pantryCellX,y:9*pantryCellY};
  const pantryWalls=entities.filter(e=>e.kind==='concreteWall'&&(
    e.name.startsWith('탕비실 동쪽 벽')||Math.hypot(e.cx*pantryCellX-anchor.x,e.cy*pantryCellY-anchor.y)<5
  ));
  const wallAxes=pantryWalls.map(wall=>{
    const angle=((wall.angle||0)%180+180)%180,rad=angle*Math.PI/180;
    return {wall,angle,u:{x:Math.cos(rad),y:Math.sin(rad)},v:{x:-Math.sin(rad),y:Math.cos(rad)},p:{x:wall.cx*pantryCellX,y:wall.cy*pantryCellY}};
  }).filter(part=>part.wall.length>.2);
  let bestU=null;
  for(let i=0;i<wallAxes.length;i++)for(let j=i+1;j<wallAxes.length;j++){
    const a=wallAxes[i],b=wallAxes[j];if(Math.abs(a.angle-b.angle)>2)continue;
    const delta={x:b.p.x-a.p.x,y:b.p.y-a.p.y};
    const along=delta.x*a.u.x+delta.y*a.u.y,span=Math.abs(delta.x*a.v.x+delta.y*a.v.y);
    if(span<.25||Math.abs(along)>.45)continue;
    const averageLength=(a.wall.length+b.wall.length)/2;
    if(Math.abs(span-averageLength)>Math.max(.55,averageLength*.35))continue;
    const centerS=(a.p.x*a.u.x+a.p.y*a.u.y+b.p.x*b.u.x+b.p.y*b.u.y)/2;
    const centerT=(a.p.x*a.v.x+a.p.y*a.v.y+b.p.x*b.v.x+b.p.y*b.v.y)/2;
    for(const openSign of [-1,1]){
      const endS=centerS+openSign*averageLength/2;
      const base=wallAxes.find(part=>{
        if(part===a||part===b||Math.abs(Math.abs(part.angle-a.angle)-90)>2)return false;
        const s=part.p.x*a.u.x+part.p.y*a.u.y,t=part.p.x*a.v.x+part.p.y*a.v.y;
        return Math.abs(s-endS)<.4&&Math.abs(t-centerT)<.4&&Math.abs(part.wall.length-span)<Math.max(.5,span*.35);
      });
      if(!base)continue;
      const score=Math.abs(a.wall.length-b.wall.length)+Math.abs(span-averageLength)+Math.abs(along)*2;
      if(!bestU||score<bestU.score)bestU={a,b,base,centerS,centerT,span,openSign,score};
    }
  }
  if(bestU){
    const {a,b,centerS,centerT,span,openSign}=bestU;
    const u=a.u,v=a.v,centerSOpen=centerS-openSign*((a.wall.length+b.wall.length)/4);
    const center={x:u.x*centerSOpen+v.x*centerT,y:u.y*centerSOpen+v.y*centerT};
    const across={x:v.x*Math.sign((b.p.x-a.p.x)*v.x+(b.p.y-a.p.y)*v.y),y:v.y*Math.sign((b.p.x-a.p.x)*v.x+(b.p.y-a.p.y)*v.y)};
    const angle=((Math.atan2(across.y,across.x)*180/Math.PI)%180+180)%180;
    const wall={...a.wall,id:pantryTopId,name:'탕비실 동쪽 벽 상부 연결벽',cx:Number((center.x/pantryCellX).toFixed(5)),cy:Number((center.y/pantryCellY).toFixed(5)),length:Number((span+.02).toFixed(4)),width:Math.max(a.wall.width,b.wall.width,bestU.base.wall.width),angle,height:Math.max(a.wall.height||2.6,b.wall.height||2.6,bestU.base.wall.height||2.6)};
    entities.push(wall);
  }
  // A small set of reusable crest decals, with each surface retaining its own
  // admin-editable size and position. Mark the host wall so deleting a decal
  // later does not silently recreate it on the next load.
  const mainCrest=entities.find(e=>e.id==='W-06-YU-EMBLEM');
  if(mainCrest&&mainCrest.whiteCrestRevision!==1){
    mainCrest.opacity=.82;mainCrest.contrast=.34;mainCrest.whiteCrestRevision=1;
  }
  const crestWall=entities.find(e=>e.id==='W-06');
  if(crestWall&&crestWall.scatteredCrestsRevision!==1){
    const p16=entities.find(e=>e.id==='P-16'),p14=entities.find(e=>e.id==='P-14');
    const placements=[
      {id:'W-06-YU-EMBLEM-2',host:'W-06',name:'남쪽 외벽 작은 영남대 문양',cx:p16&&p14?(p16.cx+p14.cx)/2:null,cy:crestWall.cy+.19,angle:0,length:.95,height:.97,mountHeight:.9,opacity:.8,contrast:.32},
      {id:'G-02-YU-EMBLEM',host:'G-02',name:'입구 유리벽 영남대 문양',surfaceOffset:-.044,length:1,height:1.02,mountHeight:.88,opacity:.30},
      {id:'W-08-YU-EMBLEM',host:'W-08',name:'탕비실 서쪽 벽 영남대 문양',surfaceOffset:.1,length:.9,height:.92,mountHeight:.96,opacity:.8,contrast:.32},
      {id:'W-13-YU-EMBLEM',host:'W-13-WEST',name:'문고실 남쪽 벽 영남대 문양',surfaceOffset:.1,length:.9,height:.92,mountHeight:.96,opacity:.8,contrast:.32},
      {id:'G-01-YU-EMBLEM',host:'G-01',name:'인권자료실 유리벽 영남대 문양',cy:36.5,surfaceOffset:-.044,length:1,height:1.02,mountHeight:.88,opacity:.82},
    ];
    for(const placement of placements){
      const host=entities.find(e=>e.id===placement.host);
      if(!host||entities.some(e=>e.id===placement.id))continue;
      const {host:hostId,...decal}=placement;
      entities.push({kind:'wallGraphic',cx:host.cx,cy:host.cy,width:.012,angle:host.angle||0,...decal,cx:Number((decal.cx??host.cx).toFixed(5)),cy:Number((decal.cy??host.cy).toFixed(5))});
    }
    crestWall.scatteredCrestsRevision=1;
  }
  const entranceCrest=entities.find(e=>e.id==='G-02-YU-EMBLEM');
  if(entranceCrest&&entranceCrest.translucentRevision!==2){
    entranceCrest.opacity=.30;
    entranceCrest.translucentRevision=2;
  }
  const pantryCrest=entities.find(e=>e.id==='W-08-YU-EMBLEM');
  if(pantryCrest&&pantryCrest.pantryCrestRevision!==2){
    pantryCrest.length=1.5;
    pantryCrest.height=1.53;
    pantryCrest.mountHeight=.65;
    pantryCrest.surfaceOffset=-.1;
    pantryCrest.opacity=.30;
    delete pantryCrest.contrast;
    pantryCrest.pantryCrestRevision=2;
  }
  // Add the pots after the room's shelf positions have been migrated.
  const flowerCellX=31.2/69;
  for(const [shelfId,potId,name,flowerType] of [
    ['S-195','F-HUMAN-FLOWER-195','인권자료실 195 옆 수국 화분','hydrangea'],
    ['S-197','F-HUMAN-FLOWER-197','인권자료실 197 옆 난 화분','orchid']
  ]){
    const shelf=entities.find(entity=>entity.id===shelfId);
    if(shelf&&!entities.some(entity=>entity.id===potId)&&shelf.flowerPotRevision!==1){
      entities.push({id:potId,kind:'flowerPot',name,cx:Number((shelf.cx-(shelf.length/2+.29)/flowerCellX).toFixed(5)),cy:shelf.cy,length:.4,width:.4,angle:0,height:.55,flowerType});
      shelf.flowerPotRevision=1;
    }
    const pot=entities.find(entity=>entity.id===potId);
    if(pot&&pot.flowerPotScaleRevision!==1){
      pot.length=Number((pot.length*1.2).toFixed(4));
      pot.width=Number((pot.width*1.2).toFixed(4));
      pot.height=Number(((pot.height||.55)*2).toFixed(4));
      pot.name=name;pot.flowerType=flowerType;pot.flowerPotScaleRevision=1;
    }
  }
  // Every freestanding monitor gets its own editable keyboard. Store the
  // companion ID on the monitor so an intentional keyboard deletion persists;
  // a duplicated monitor receives a new companion rather than reusing one.
  const keyboardCellX=31.2/69,keyboardCellY=25.5/52;
  for(const monitor of entities.filter(e=>e.kind==='monitor')){
    const id=`${monitor.id}-KEYBOARD`;
    if(monitor.keyboardCompanionId===id)continue;
    if(!entities.some(e=>e.id===id)){
      const angle=(monitor.angle||0)*Math.PI/180,front=.27;
      entities.push({
        id,kind:'keyboard',name:`${monitor.name} 앞 키보드`,
        cx:Number((monitor.cx-Math.sin(angle)*front/keyboardCellX).toFixed(5)),
        cy:Number((monitor.cy+Math.cos(angle)*front/keyboardCellY).toFixed(5)),
        length:.34,width:.14,height:.018,angle:monitor.angle||0,
        baseLevel:Number(((monitor.baseLevel||0)+Math.max(.72,.69+(monitor.monitorMountLift||0))).toFixed(4)),
        companionMonitorId:monitor.id,
      });
    }
    monitor.keyboardCompanionId=id;
  }
  // Give every separately placed PC monitor its own editable mouse next to
  // the keyboard. Remember the companion ID so deliberate deletion persists.
  for(const monitor of entities.filter(e=>e.kind==='monitor')){
    const id=`${monitor.id}-MOUSE`;
    if(monitor.mouseCompanionId===id)continue;
    if(!entities.some(e=>e.id===id)){
      const angle=(monitor.angle||0)*Math.PI/180;
      const keyboard=entities.find(e=>e.id===monitor.keyboardCompanionId);
      const originX=keyboard?.cx??monitor.cx-Math.sin(angle)*.27/keyboardCellX;
      const originY=keyboard?.cy??monitor.cy+Math.cos(angle)*.27/keyboardCellY;
      entities.push({id,kind:'mouse',name:`${monitor.name} 마우스`,
        cx:Number((originX+Math.cos(angle)*.25/keyboardCellX).toFixed(5)),
        cy:Number((originY+Math.sin(angle)*.25/keyboardCellY).toFixed(5)),
        length:.07,width:.095,height:.028,angle:monitor.angle||0,
        baseLevel:keyboard?.baseLevel??Number(((monitor.baseLevel||0)+Math.max(.72,.69+(monitor.monitorMountLift||0))).toFixed(4)),
        companionMonitorId:monitor.id});
    }
    monitor.mouseCompanionId=id;
  }
  // Move the original workstation as a unit, after creating any missing
  // accessories. The desk copy on the other side of LP-63 stays in place.
  const desk296=entities.find(e=>e.id==='F-296-DESK'&&e.kind==='desk');
  if(desk296&&lp63&&desk296.aisle296Revision!==1){
    const workstation=new Set(['F-296-DESK','F-226','F-296','F-296-KEYBOARD','F-296-MOUSE']);
    for(const item of entities){
      if(workstation.has(item.id))item.cy=Number((item.cy+.30/cellY).toFixed(5));
    }
    desk296.aisle296Revision=1;
  }
  const desk371 = entities.find(entity=>entity.id==='F-371-HR-DESK');
  const plant371 = entities.find(entity=>entity.id==='F-HUMAN-FLOOR-PLANT');
  if(desk371 && plant371 && desk371.plantArrangementRevision!==1){
    // Use the seated viewer's left and right, independent of desk rotation.
    const angle = (desk371.angle||0)*Math.PI/180;
    const dx = Math.cos(angle)/keyboardCellX;
    const dy = Math.sin(angle)/keyboardCellY;
    const scale = Math.min(.45,desk371.length*.30/.60,desk371.width*.85/.56);
    const right = desk371.length/2 - .60*scale/2 - desk371.length*.025;
    if(plant371.columnOnePlacementRevision!==1)Object.assign(plant371,{
      cx:desk371.cx+right*dx,cy:desk371.cy+right*dy,angle:desk371.angle||0,
      length:.60*scale,width:.56*scale,height:.70*scale,
      baseLevel:(desk371.baseLevel||0)+desk371.height,
    });
    for(const id of ['F-371','F-371-KEYBOARD','F-371-MOUSE']){
      const item = entities.find(entity=>entity.id===id);
      if(!item)continue;
      item.cx -= .15*dx;
      item.cy -= .15*dy;
    }
    desk371.plantArrangementRevision = 1;
  }
  if(plant371 && plant371.columnOnePlacementRevision!==1){
    Object.assign(plant371,{
      cx:59,cy:28,baseLevel:0,length:.60,width:.56,height:.70,
      columnOnePlacementRevision:1,
    });
  }
  // Extend only the long edge of the human-rights monitor desk and use the
  // same light-wood top and white frame as central reading table 2.
  if(desk371 && desk371.accessibleDeskRevision!==1){
    desk371.length=Number((desk371.length*1.4).toFixed(4));
    desk371.productModel='photoStyleTable';
    desk371.accessibleDeskRevision=1;
  }
  if(desk371 && desk371.accessibleSignsRevision!==1){
    const cellX=31.2/69,cellY=25.5/52;
    const angle=(desk371.angle||0)*Math.PI/180;
    const point=(along,across)=>({
      cx:Number((desk371.cx+(Math.cos(angle)*along-Math.sin(angle)*across)/cellX).toFixed(5)),
      cy:Number((desk371.cy+(Math.sin(angle)*along+Math.cos(angle)*across)/cellY).toFixed(5)),
    });
    if(!entities.some(entity=>entity.id==='SIGN-HR-ACCESSIBLE-SEARCH'))entities.push({
      id:'SIGN-HR-ACCESSIBLE-SEARCH',kind:'standingSign',name:'장애인검색코너 팻말',text:'장애인검색코너',
      ...point(.01,-.19),angle:desk371.angle||0,length:.62,width:.035,height:.18,
      mountHeight:desk371.height||.72,supportHeight:.075,baseLength:.43,baseDepth:.12,
      baseThickness:.025,mountOnId:desk371.id,standingSignSizeRevision:2,
    });
    if(!entities.some(entity=>entity.id==='SIGN-HR-EQUIPMENT-GUIDE'))entities.push({
      id:'SIGN-HR-EQUIPMENT-GUIDE',kind:'accessibilityEquipmentSign',name:'장애인용 보조공학기기 및 장비 이용 안내',
      ...point(.51,.03),angle:desk371.angle||0,length:.23,width:.085,height:.39,
      mountHeight:desk371.height||.72,mountOnId:desk371.id,
    });
    desk371.accessibleSignsRevision=1;
  }
  // The SenseView reading magnifier takes the place of the existing PC.
  // Remove its loose keyboard and mouse, including copies in saved layouts.
  const magnifier371=entities.find(entity=>entity.id==='F-371');
  if(desk371 && magnifier371 && magnifier371.senseViewRevision!==1){
    Object.assign(magnifier371,{
      kind:'senseViewMagnifier',name:'인권자료실 센스뷰 독서확대기',
      length:.44,width:.42,height:.53,baseLevel:desk371.height||.72,
      senseViewRevision:1,
    });
  }
  if(magnifier371?.kind==='senseViewMagnifier'){
    for(let i=entities.length-1;i>=0;i--){
      if(['F-371-KEYBOARD','F-371-MOUSE'].includes(entities[i].id))entities.splice(i,1);
    }
    delete magnifier371.keyboardCompanionId;
    delete magnifier371.mouseCompanionId;
  }
  if(desk371&&desk371.wallClearanceRevision!==1){
    const northWall=entities.find(entity=>entity.id==='W-16');
    if(northWall){
      const cellX=31.2/69,cellY=25.5/52,angle=(desk371.angle||0)*Math.PI/180;
      const halfX=(Math.abs(Math.cos(angle))*desk371.length+Math.abs(Math.sin(angle))*desk371.width)/2;
      const halfY=(Math.abs(Math.sin(angle))*desk371.length+Math.abs(Math.cos(angle))*desk371.width)/2;
      const horizontalOverlap=Math.abs(desk371.cx*cellX-northWall.cx*cellX)<halfX+northWall.length/2;
      const neededY=northWall.cy*cellY+northWall.width/2+.10+halfY;
      const shift=horizontalOverlap?Math.max(0,neededY-desk371.cy*cellY)/cellY:0;
      if(shift>0){
        for(const id of [desk371.id,'F-371','SIGN-HR-ACCESSIBLE-SEARCH','SIGN-HR-EQUIPMENT-GUIDE']){
          const item=entities.find(entity=>entity.id===id);
          if(item)item.cy=Number((item.cy+shift).toFixed(5));
        }
      }
    }
    desk371.wallClearanceRevision=1;
  }
  const accessibleSearchSign=entities.find(entity=>entity.id==='SIGN-HR-ACCESSIBLE-SEARCH');
  const equipmentGuideSign=entities.find(entity=>entity.id==='SIGN-HR-EQUIPMENT-GUIDE');
  if(desk371&&magnifier371?.kind==='senseViewMagnifier'&&accessibleSearchSign&&desk371.accessibleSignSpacingRevision!==1){
    // From the west-facing user side, left is the north end of this desk.
    // Put the standing sign there and shift the magnifier right to keep
    // their actual 3D footprints clear of one another.
    const cellX=31.2/69,cellY=25.5/52,angle=(desk371.angle||0)*Math.PI/180;
    const place=(item,along,across)=>{
      item.cx=Number((desk371.cx+(Math.cos(angle)*along-Math.sin(angle)*across)/cellX).toFixed(5));
      item.cy=Number((desk371.cy+(Math.sin(angle)*along+Math.cos(angle)*across)/cellY).toFixed(5));
    };
    place(accessibleSearchSign,-.34,-.19);
    if(equipmentGuideSign)place(equipmentGuideSign,-.49,.13);
    place(magnifier371,.20,0);
    desk371.accessibleSignSpacingRevision=1;
  }
  if(!entities.some(entity=>entity.id==='FREE-EXIT-MARKER')){
    const exit=entities.find(entity=>entity.id==='G-04');
    const cx=57,cy=38,cellX=31.2/69,cellY=25.5/52;
    const dx=((exit?.cx??55.2)-cx)*cellX,dz=((exit?.cy??46.6951)-cy)*cellY;
    const diameter=Math.max(cellX,cellY)*1.5;
    entities.push({id:'FREE-EXIT-MARKER',kind:'exitMarker',name:'자유탐색 출구 방향 표식',cx,cy,
      length:diameter,width:diameter,height:.02,arrowAngle:Math.atan2(-dx,dz),baseLevel:0});
  }
  // Keep the pipe entirely on the shelves. Each segment stops inside the
  // outer edge of its first/last shelf; it never extends to a wall. An isolated
  // shelf retains its own short roof pipe but does not bridge to its neighbor.
  const pipeRuns={
    A:[[1],Array.from({length:11},(_,i)=>i+2)],
    B:[[1],[2,3,4,5],[6],[7,8,9,10]],
    C:[Array.from({length:13},(_,i)=>i+1)],
    D:[[1,2,3],[4],[5],[6,7],[8],[9,10,11]],
  };
  for(const letter of 'ABCD'){
    const shelves=entities.filter(entity=>entity.kind==='shelf'&&/^[ABCD]\d\d$/.test(entity.id)&&entity.id.startsWith(letter))
      .sort((a,b)=>Number(a.id.slice(1))-Number(b.id.slice(1)));
    for(const shelf of shelves){
      delete shelf.antiTipConnections;delete shelf.antiTipRowConnections;
      delete shelf.antiTipContinuousRails;
    }
    for(const numbers of pipeRuns[letter]){
      const run=numbers.map(number=>shelves.find(s=>Number(s.id.slice(1))===number)).filter(Boolean);
      if(!run.length)continue;
      // Each run follows its first shelf's roof edge. B01 is isolated;
      // B02 establishes the straight line for B02 through B05.
      const anchor=run[0],roofInset=.07,endInset=.045;
      const north=anchor.cy*shelfCellY-anchor.length/2+roofInset;
      const south=anchor.cy*shelfCellY+anchor.length/2-roofInset;
      for(let i=0;i<run.length;i++){
        const shelf=run[i],center=shelf.cx*shelfCellX;
        const previous=run[i-1],next=run[i+1];
        const start=previous?(previous.cx*shelfCellX+center)/2:center+shelf.width/2-endInset;
        const end=next?(next.cx*shelfCellX+center)/2:center-shelf.width/2+endInset;
        shelf.antiTipContinuousRails={
          zStart:Number((center-start).toFixed(4)),zEnd:Number((center-end).toFixed(4)),
          roofEnds:[letter==='D'?null:Number((north-shelf.cy*shelfCellY).toFixed(4)),Number((south-shelf.cy*shelfCellY).toFixed(4))]
        };
      }
    }
  }
  // Keep the opening in the stairwell south wall, but remove its west-side glass leaf.
  const stairSouthGlassDoor=entities.findIndex(entity=>entity.id==='F-NE-DENIS-ENTRY');
  if(stairSouthGlassDoor>=0)entities.splice(stairSouthGlassDoor,1);
  // Place both faces only after all shelf migrations have finalized coordinates.
  const wallSideAisleShelves=new Set(['A05','A08','A12']);
  const aisleSubjectSigns=[
    ['A05','국제법','International Law'],
    ['A08','헌법','Constitutional Law'],
    ['A12','행정법','Administrative Law'],
    ['B03','형법','Criminal Law'],
    ['B07','민법','Civil Law'],
    ['C04','상법','Commercial Law'],
    ['C08','사법제도및소송법','Judicial System'],
    ['D05','각국법 및 판례','Foreign Law'],
  ];
  const finalA03Shelf=entities.find(entity=>entity.id==='A03'&&entity.kind==='shelf');
  const finalA03Sign=entities.find(entity=>entity.id==='A03-AISLE-SIGN');
  if(finalA03Shelf&&finalA03Sign){
    const width=finalA03Sign.length||.234,depth=finalA03Sign.width||.011375,height=finalA03Sign.height||.10725;
    const frontAngle=finalA03Sign.angle??270;
    const aisleSide=Math.sign(finalA03Sign.cx-finalA03Shelf.cx)||1;
    const cellX=31.2/69,cellY=25.5/52;
    for(const [shelfId,title,subtitle] of aisleSubjectSigns){
      const shelf=entities.find(entity=>entity.id===shelfId&&entity.kind==='shelf');
      if(!shelf)continue;
      const frontId=`${shelfId}-AISLE-SIGN`,obsoleteBackId=`${frontId}-REVERSE`,southId=`${frontId}-SOUTH`;
      for(let i=entities.length-1;i>=0;i--)if(entities[i].id===obsoleteBackId)entities.splice(i,1);
      const front=entities.find(entity=>entity.id===frontId),south=entities.find(entity=>entity.id===southId);
      if(wallSideAisleShelves.has(shelfId)&&south)entities.splice(entities.indexOf(south),1);
      if(shelfId==='D05'&&front)entities.splice(entities.indexOf(front),1);
      if(shelf.aisleSubjectSignRevision===5&&(shelfId==='D05'||front?.subjectSignRevision===5)&&(wallSideAisleShelves.has(shelfId)||south?.subjectSignRevision===5))continue;
      const sideX=aisleSide*((shelf.width||.557)/2+depth/2-.004)/cellX;
      const endY=(shelf.length/2-width/2-.06)/cellY;
      const targets=[
        ...(shelfId==='D05'?[]:[{id:frontId,cx:shelf.cx+sideX,cy:shelf.cy-endY,angle:frontAngle,name:`${shelfId} 북쪽 통로 표지판 · ${title} ${subtitle}`}]),
        ...(!wallSideAisleShelves.has(shelfId)?[{id:southId,cx:shelf.cx+sideX,cy:shelf.cy+endY,angle:frontAngle,name:`${shelfId} 남쪽 통로 표지판 · ${title} ${subtitle}`}]:[]),
      ];
      for(const target of targets){
        const entity=entities.find(item=>item.id===target.id);
        const definition={...target,kind:'shelfAisleSign',cx:Number(target.cx.toFixed(5)),cy:Number(target.cy.toFixed(5)),
          length:width,width:depth,height,baseLevel:Number(((shelf.height||2.38)-height).toFixed(5)),
          number:'',text:title,subtitle,sourceShelfId:shelfId,subjectSignRevision:5};
        if(entity)Object.assign(entity,definition);else entities.push(definition);
      }
      shelf.aisleSubjectSignRevision=5;
    }
  }
  // Follow the existing subject signs from A through D. Repeated B/C
  // labels on the opposite end carry their shelf's same call number.
  const subjectSignNumbers=[
    ['A05',361],['A08',362],['A12',363],
    ['B03',364],['B07',365],['C04',366],['C08',367],
  ];
  for(const [shelfId,number] of subjectSignNumbers){
    for(const suffix of ['', '-SOUTH']){
      const sign=entities.find(entity=>entity.id===`${shelfId}-AISLE-SIGN${suffix}`);
      if(sign)sign.number=String(number);
    }
  }
  const d05OnlySign=entities.find(entity=>entity.id==='D05-AISLE-SIGN-SOUTH');
  if(d05OnlySign)d05OnlySign.number='369';
  // Face the D05 south sign outward from the exposed west side of its shelf.
  const d05Shelf=entities.find(entity=>entity.id==='D05'&&entity.kind==='shelf');
  const d05SouthSign=entities.find(entity=>entity.id==='D05-AISLE-SIGN-SOUTH');
  if(d05Shelf&&d05SouthSign&&d05SouthSign.westSideRevision!==1){
    const cellX=31.2/69;
    const depth=d05SouthSign.width||.011375;
    const sideOffset=((d05Shelf.width||.532)/2+depth/2-.004)/cellX;
    d05SouthSign.cx=Number((d05Shelf.cx-sideOffset).toFixed(5));
    d05SouthSign.angle=((d05SouthSign.angle+180)%360+360)%360;
    d05SouthSign.westSideRevision=1;
  }
  // Set the south edge flush with the shelf end and seat the sign slightly
  // farther east against its west-facing side.
  if(d05Shelf&&d05SouthSign&&d05SouthSign.southEndAlignmentRevision!==1){
    const cellX=31.2/69,cellY=25.5/52;
    const depth=d05SouthSign.width||.011375;
    const signLength=d05SouthSign.length||.234;
    const sideOffset=((d05Shelf.width||.532)/2+depth/2-.008)/cellX;
    d05SouthSign.cx=Number((d05Shelf.cx-sideOffset).toFixed(5));
    d05SouthSign.cy=Number((d05Shelf.cy+(d05Shelf.length/2-signLength/2)/cellY).toFixed(5));
    d05SouthSign.southEndAlignmentRevision=1;
  }
  // Match these north signs to A03's actual position on the shelf side.
  if(finalA03Shelf&&finalA03Sign){
    const offsetX=finalA03Sign.cx-finalA03Shelf.cx;
    const offsetY=finalA03Sign.cy-finalA03Shelf.cy;
    for(const shelfId of ['A05','A08','A12']){
      const shelf=entities.find(entity=>entity.id===shelfId&&entity.kind==='shelf');
      const sign=entities.find(entity=>entity.id===`${shelfId}-AISLE-SIGN`);
      if(!shelf||!sign||sign.a03SideAlignmentRevision===2)continue;
      sign.cx=Number((shelf.cx+offsetX).toFixed(5));
      sign.cy=Number((shelf.cy+offsetY).toFixed(5));
      sign.angle=finalA03Sign.angle;
      sign.a03SideAlignmentRevision=2;
    }
  }
  return entities;
}

export function objectNudge(THREE,_camera,arrow,step){
  // Object editing uses the floor-plan compass, not the current camera angle:
  // north is -Z and east is +X. This keeps each arrow key on one axis.
  const delta=new THREE.Vector3();
  if(arrow==='ArrowLeft')delta.x=-step;
  else if(arrow==='ArrowRight')delta.x=step;
  else if(arrow==='ArrowUp')delta.z=-step;
  else if(arrow==='ArrowDown')delta.z=step;
  return delta;
}
