// Exterior of the first-floor plan, traced on the 1016 × 739 capture.
// Datum (147, 79); bottom horizontal dimension chain is 74.1 m and
// the left vertical chain is 31.2 + 16.0 + 7.4 = 54.6 m.
const datum = [147,79];
const pixelsPerMetre = [(924-147)/74.1,(652-79)/54.6];
const exterior = [
  [147,91],[151,86],[161,80],[174,75],[186,72],[192,73],[196,79],
  [416,79],[416,123],[544,123],[544,86],[550,78],[562,73],[580,70],
  [598,71],[614,75],[623,82],[626,88],[626,123],[751,123],[751,101],
  [811,101],[811,348],[812,404],[782,404],[782,425],[812,425],
  [812,573],[925,573],[925,652],[639,652],[639,573],[627,573],
  [627,551],[695,551],[695,424],[695,346],
  [671,347],[640,346],[612,344],[583,342],[555,337],[527,331],
  [499,324],[472,316],[445,306],[416,293],
  [416,406],[416,426],[287,426],[287,444],[148,444],[148,291],
  [147,291],
];
// The original law library already has its own walls and openings. Its
// perimeter occupies this part of the source plan, so don't draw a second shell.
const existingOriginalBounds = [
  {left:147,right:416,top:68,bottom:444},
  // The north-east curved entrance is already represented by the original plan.
  // Keep the ground plate, but don't add a second facade over its doorway/steps.
  {left:544,right:626,top:68,bottom:124},
];

export function createFirstFloorSite(THREE, grid, entities = []) {
  const points = exterior.map(([px,py]) => {
    const u = (px-datum[0])/pixelsPerMetre[0];
    const v = (py-datum[1])/pixelsPerMetre[1];
    return [grid.widthMeters/2-v,u-grid.depthMeters/2];
  });
  const shape = new THREE.Shape();
  points.forEach(([x,z],i) => i ? shape.lineTo(x,-z) : shape.moveTo(x,-z));
  shape.closePath();

  const group = new THREE.Group();
  group.name = '1층 외곽벽·창호·바닥판과 격자';

  // The existing plan data already contains the 21 structural columns at
  // their measured grid positions.  This group adds the missing envelope
  // around that same first-floor model, using the library's warm limestone,
  // pale wall finish, and charcoal window framing.
  const wallMaterial = new THREE.MeshStandardMaterial({color:0xf1eee5,roughness:.82});
  const stoneMaterial = new THREE.MeshStandardMaterial({color:0xd9d4ca,roughness:.9});
  const frameMaterial = new THREE.MeshStandardMaterial({color:0x566269,metalness:.28,roughness:.42});
  const glassMaterial = new THREE.MeshStandardMaterial({
    color:0xa5c7cf,transparent:true,opacity:.38,roughness:.18,
    depthWrite:false,side:THREE.DoubleSide,
  });
  const facadeHeight = 2.8;
  const sillHeight = .88;
  const windowTop = 2.58;
  const wallDepth = .22;
  const box = (material,width,height,depth,x,y,z) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width,height,depth),material);
    mesh.position.set(x,y,z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };

  // Draw one facade run at a time.  The low opaque wall and framed glazing
  // make the windows legible from the overview while staying close to the
  // existing model's understated materials.
  const doorKinds = new Set(['glassDoor','automaticDoor']);
  const cellX = grid.widthMeters/grid.columns;
  const cellZ = grid.depthMeters/grid.rows;
  const facadeDoors = entities.filter(entity=>doorKinds.has(entity.kind)).map(entity=>({
    x:(entity.cx-grid.columns/2)*cellX,
    z:(entity.cy-grid.rows/2)*cellZ,
    length:entity.length||.9,
    angle:(entity.angle||0)*Math.PI/180,
  }));
  const addFacadeSection = (run,length) => {
    if (length < .18) return;
    if (length < 1.15) {
      run.add(box(wallMaterial,length,facadeHeight,wallDepth,0,facadeHeight/2,0));
      run.add(box(stoneMaterial,length+.04,.12,wallDepth+.08,0,.06,0));
      run.add(box(frameMaterial,length+.04,.045,wallDepth+.06,0,facadeHeight-.02,0));
      return;
    }
    run.add(box(wallMaterial,length,sillHeight,wallDepth,0,sillHeight/2,0));
    run.add(box(stoneMaterial,length+.04,.12,wallDepth+.08,0,.06,0));
    const glazingHeight = windowTop-sillHeight;
    run.add(box(glassMaterial,length-.08,glazingHeight,.055,0,(sillHeight+windowTop)/2,0));
    run.add(box(frameMaterial,length,.055,.095,0,sillHeight,0));
    run.add(box(frameMaterial,length,.055,.095,0,windowTop,0));
    run.add(box(frameMaterial,.055,facadeHeight-windowTop,.095,0,(facadeHeight+windowTop)/2,0));
    const mullionCount = Math.max(1,Math.ceil(length/1.55));
    for (let mullion=0;mullion<=mullionCount;mullion++) {
      const x=-length/2+length*mullion/mullionCount;
      run.add(box(frameMaterial,.045,glazingHeight,.09,x,(sillHeight+windowTop)/2,0));
    }
  };
  points.forEach((start,index) => {
    const end = points[(index+1)%points.length];
    const sourceStart=exterior[index],sourceEnd=exterior[(index+1)%exterior.length];
    const sourceMidX=(sourceStart[0]+sourceEnd[0])/2;
    const sourceMidY=(sourceStart[1]+sourceEnd[1])/2;
    if(existingOriginalBounds.some(bounds=>sourceMidX>=bounds.left&&sourceMidX<=bounds.right&&
       sourceMidY>=bounds.top&&sourceMidY<=bounds.bottom))return;
    const dx = end[0]-start[0], dz = end[1]-start[1];
    const length = Math.hypot(dx,dz);
    if (length < .18) return;
    const midX = (start[0]+end[0])/2, midZ = (start[1]+end[1])/2;
    const run = new THREE.Group();
    run.position.set(midX,0,midZ);
    run.rotation.y = Math.atan2(-dz,dx);
    group.add(run);

    // Preserve any existing entrance doors that sit on the traced perimeter.
    // Their centers are projected onto each facade run and leave a clear bay.
    const ux=dx/length, uz=dz/length, openings=[];
    for (const door of facadeDoors) {
      const projection=(door.x-start[0])*ux+(door.z-start[1])*uz;
      if (projection<0||projection>length) continue;
      const nearestX=start[0]+ux*projection, nearestZ=start[1]+uz*projection;
      const distance=Math.hypot(door.x-nearestX,door.z-nearestZ);
      const doorUx=Math.cos(door.angle), doorUz=-Math.sin(door.angle);
      const parallel=Math.abs(ux*doorUx+uz*doorUz);
      if(distance<.42&&parallel>.86)openings.push([
        Math.max(0,projection-door.length/2-.10),
        Math.min(length,projection+door.length/2+.10),
      ]);
    }
    openings.sort((a,b)=>a[0]-b[0]);
    let cursor=0;
    for (const [openStart,openEnd] of openings) {
      if(openStart>cursor){
        const sectionLength=openStart-cursor;
        const section=new THREE.Group();
        section.position.x=(cursor+openStart-length)/2;
        run.add(section);
        addFacadeSection(section,sectionLength);
      }
      cursor=Math.max(cursor,openEnd);
    }
    if(cursor<length){
      const section=new THREE.Group();
      section.position.x=(cursor+length-length)/2;
      run.add(section);
      addFacadeSection(section,length-cursor);
    }
  });

  const geometry = new THREE.ExtrudeGeometry(shape,{depth:.24,bevelEnabled:false});
  geometry.rotateX(-Math.PI/2);
  const plate = new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color:0xd5d4cf,roughness:.9}));
  plate.position.y = -.28;
  plate.receiveShadow = true;
  group.add(plate);

  const segments = [];
  const elevation = -.037;
  for (const axis of [0,1]) {
    const cross = 1-axis;
    const spacing = axis === 0 ? grid.widthMeters/grid.columns : grid.depthMeters/grid.rows;
    const anchor = axis === 0 ? -grid.widthMeters/2 : -grid.depthMeters/2;
    const coordinates = points.map(point=>point[axis]);
    const min = Math.ceil((Math.min(...coordinates)-anchor)/spacing);
    const max = Math.floor((Math.max(...coordinates)-anchor)/spacing);
    for (let i=min;i<=max;i++) {
      const value = anchor+i*spacing;
      const crossings = [];
      points.forEach((start,index) => {
        const end = points[(index+1)%points.length];
        if ((start[axis]>value)===(end[axis]>value)) return;
        const ratio = (value-start[axis])/(end[axis]-start[axis]);
        crossings.push(start[cross]+ratio*(end[cross]-start[cross]));
      });
      crossings.sort((a,b)=>a-b);
      for (let j=0;j+1<crossings.length;j+=2) {
        for (const edge of [crossings[j],crossings[j+1]]) {
          if (axis===0) segments.push(value,elevation,edge);
          else segments.push(edge,elevation,value);
        }
      }
    }
  }
  const gridGeometry = new THREE.BufferGeometry();
  gridGeometry.setAttribute('position',new THREE.Float32BufferAttribute(segments,3));
  group.add(new THREE.LineSegments(gridGeometry,new THREE.LineBasicMaterial({
    color:0x697474,transparent:true,opacity:.4,
  })));
  return group;
}
