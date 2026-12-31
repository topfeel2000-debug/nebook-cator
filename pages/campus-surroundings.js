// Render the OpenStreetMap extract as a single georeferenced map texture. The
// building footprints use those same metre coordinates, so they stand on the
// streets and parcels seen from directly above. The measured library model
// remains authoritative; no second copy of G03 is drawn over it.
export async function addCampusSurroundings(scene, THREE) {
  const [response, elevationResponse] = await Promise.all([
    fetch('./campus-map.json?v=20261121-geo-width-white-green-v1'),
    fetch('./campus-elevation.json?v=20261122-central-library-roof-aligned-v4'),
  ]);
  if (!response.ok || !elevationResponse.ok) throw new Error('주변 지도·지형 데이터 로드 실패');
  const [data, elevation] = await Promise.all([response.json(), elevationResponse.json()]);
  const group = new THREE.Group();
  group.name = '영남대학교 G03 주변 지도';
  const mat = (color, roughness = .88) => new THREE.MeshStandardMaterial({color, roughness});
  const walkMat = mat('#f5f1e8');
  const stoneMat = mat('#d1c8b7');
  const lawMat = mat('#bfc9c2');
  const roofMat = mat('#e3dac9');
  const lawRoofMat = mat('#d2d8ce');
  const base = -.53;

  // Bilinear samples from the actual SRTM-derived HGT grid. Heights are
  // relative to the measured library floor, not exaggerated for display.
  const heightAt = (x,z) => {
    const u=THREE.MathUtils.clamp((x-elevation.minX)/(elevation.maxX-elevation.minX)*(elevation.nx-1),0,elevation.nx-1);
    const v=THREE.MathUtils.clamp((z-elevation.minZ)/(elevation.maxZ-elevation.minZ)*(elevation.nz-1),0,elevation.nz-1);
    const i=Math.min(elevation.nx-2,Math.floor(u)),j=Math.min(elevation.nz-2,Math.floor(v));
    const tx=u-i,tz=v-j,k=j*elevation.nx+i,h=elevation.heightsCm;
    const north=h[k]*(1-tx)+h[k+1]*tx,south=h[k+elevation.nx]*(1-tx)+h[k+elevation.nx+1]*tx;
    const measured=(north*(1-tz)+south*tz)/100;
    // The floorplate has a fixed surveyed local datum. Ease the coarse 30 m
    // DEM into its level footprint so roads and terrain do not cover its doors.
    const distance=Math.hypot(Math.max(-43-x,0,x-22),Math.max(-19-z,0,z-65));
    const t=THREE.MathUtils.clamp(distance/35,0,1);
    return measured*t*t*(3-2*t);
  };

  const shapeFor = points => {
    const shape = new THREE.Shape();
    points.forEach(([x,z], index) => index ? shape.lineTo(x,-z) : shape.moveTo(x,-z));
    shape.closePath();
    return shape;
  };
  const xs = data.plotPolygon.map(point=>point[0]);
  const zs = data.plotPolygon.map(point=>point[1]);
  const bounds = {minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs)};
  const canvas = document.createElement('canvas');
  const pixelsPerMetre = Math.min(2.15,3072/Math.max(bounds.maxX-bounds.minX,bounds.maxZ-bounds.minZ));
  canvas.width = Math.min(3072,Math.ceil((bounds.maxX-bounds.minX)*pixelsPerMetre));
  canvas.height = Math.min(3072,Math.ceil((bounds.maxZ-bounds.minZ)*pixelsPerMetre));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('지도 바닥 텍스처 생성 실패');
  ctx.scale(pixelsPerMetre,pixelsPerMetre);
  ctx.translate(-bounds.minX,-bounds.minZ);
  const trace = points => {
    ctx.beginPath();
    points.forEach(([x,z],index)=>index?ctx.lineTo(x,z):ctx.moveTo(x,z));
    ctx.closePath();
  };
  // All layers use the same OSM projection as the standing building meshes.
  // A warm, illustrated palette makes the campus readable at a glance while
  // keeping the map's measured OSM geometry and the white road network.
  trace(data.plotPolygon);
  ctx.save();ctx.clip();
  ctx.fillStyle='#f6f2e9';ctx.fillRect(bounds.minX,bounds.minZ,bounds.maxX-bounds.minX,bounds.maxZ-bounds.minZ);
  for (const points of data.campus||[]) {
    trace(points);ctx.fillStyle='#eee9dc';ctx.fill();
  }
  for (const area of data.greens) {
    trace(area.points);
    ctx.fillStyle=area.kind==='wood'?'#568b4b':'#86b96a';ctx.fill();
    ctx.lineWidth=.45;ctx.strokeStyle=area.kind==='wood'?'#477842':'#6f9e59';ctx.stroke();
  }
  for (const area of (data.sports||[]).filter(area=>area.kind==='stadium')) {
    trace(area.points);ctx.fillStyle='#d6bda5';ctx.fill();
    ctx.lineWidth=.8;ctx.strokeStyle='#b99d83';ctx.stroke();
  }
  for (const area of (data.sports||[]).filter(area=>area.kind==='pitch')) {
    trace(area.points);ctx.fillStyle=area.sport==='tennis'?'#87b96c':'#79ad60';ctx.fill();
    ctx.lineWidth=.7;ctx.strokeStyle='#fffdf8';ctx.stroke();
  }
  for (const area of data.parkingAreas||[]) {
    trace(area.points);ctx.fillStyle='#ffffff';ctx.fill();
    ctx.save();trace(area.points);ctx.clip();
    const xs=area.points.map(point=>point[0]),zs=area.points.map(point=>point[1]);
    const minX=Math.min(...xs),maxX=Math.max(...xs),minZ=Math.min(...zs),maxZ=Math.max(...zs);
    ctx.lineWidth=.32;ctx.strokeStyle='#f9fcfd';
    for (let x=Math.ceil(minX/4)*4;x<maxX;x+=4) {
      ctx.beginPath();ctx.moveTo(x,minZ);ctx.lineTo(x,maxZ);ctx.stroke();
    }
    ctx.restore();
  }
  for (const stream of data.streams||[]) {
    ctx.beginPath();stream.points.forEach(([x,z],index)=>index?ctx.lineTo(x,z):ctx.moveTo(x,z));
    ctx.lineCap='round';ctx.lineJoin='round';ctx.lineWidth=4;ctx.strokeStyle='#b8d5d0';ctx.stroke();
    ctx.lineWidth=2.6;ctx.strokeStyle='#91c5bd';ctx.stroke();
  }
  // Fine road borders and clear white centres resemble the source map without
  // copying or saving proprietary Kakao map tiles.
  const widthFor = path => ['secondary','tertiary'].includes(path.kind)?12.5:
    ['residential','service','track'].includes(path.kind)?7.5:
    path.kind==='pedestrian'?5:4;
  const drawPaths = (paths,border) => {
    ctx.lineCap='round';ctx.lineJoin='round';
    for (const path of paths) {
      ctx.beginPath();
      path.points.forEach(([x,z],index)=>index?ctx.lineTo(x,z):ctx.moveTo(x,z));
      ctx.lineWidth=widthFor(path)+(border?1.15:0);
      ctx.strokeStyle=border?'#d2cbbb':'#fffefa';
      ctx.stroke();
    }
  };
  const major=data.paths.filter(path=>['secondary','tertiary','residential','service','track'].includes(path.kind));
  const minor=data.paths.filter(path=>!major.includes(path));
  drawPaths(major,true);drawPaths(major,false);
  drawPaths(minor,true);drawPaths(minor,false);
  for (const area of data.waters) {
    trace(area.points);
    ctx.fillStyle='#91c8c7';ctx.fill();
    ctx.lineWidth=.7;ctx.strokeStyle='#72aeaf';ctx.stroke();
  }
  const windowMatrices=[];
  const buildingWalls=['#d1c8b7','#d8cdbb','#c9c7b8','#d4c9b5','#c7cbbf'];
  const buildingRoofs=['#e3dac9','#e8dfcf','#d9d4c4','#ded6c7','#d5d5ca'];
  const stableHash=value=>{let hash=2166136261;for(const char of String(value))hash=Math.imul(hash^char.charCodeAt(0),16777619);return hash>>>0;};
  const windowMaterial=new THREE.MeshStandardMaterial({color:'#a9c5c4',roughness:.48,metalness:.05});
  const windowGeometry=new THREE.BoxGeometry(1,1,1);
  const windowPosition=new THREE.Vector3(),windowScale=new THREE.Vector3(),windowMatrix=new THREE.Matrix4(),windowQuaternion=new THREE.Quaternion();
  for (const footprint of data.buildings) {
    trace(footprint.points);
    ctx.fillStyle='#e7decd';ctx.fill();
    ctx.lineWidth=.6;ctx.strokeStyle='#c9bda9';ctx.stroke();
  }
  for (const area of data.parkingAreas||[]) {
    const xs=area.points.map(point=>point[0]),zs=area.points.map(point=>point[1]);
    const x=(Math.min(...xs)+Math.max(...xs))/2,z=(Math.min(...zs)+Math.max(...zs))/2;
    ctx.beginPath();ctx.arc(x,z,3.4,0,Math.PI*2);ctx.fillStyle='#6c9eb8';ctx.fill();
    ctx.fillStyle='#ffffff';ctx.font='600 5px sans-serif';
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('P',x,z+.15);
  }
  ctx.restore();
  const mapTexture=new THREE.CanvasTexture(canvas);
  mapTexture.colorSpace=THREE.SRGBColorSpace;
  mapTexture.anisotropy=8;
  const groundGeometry=new THREE.PlaneGeometry(bounds.maxX-bounds.minX,bounds.maxZ-bounds.minZ,
    elevation.nx-1,elevation.nz-1);
  const groundPositions=groundGeometry.attributes.position;
  const centreX=(bounds.minX+bounds.maxX)/2,centreZ=(bounds.minZ+bounds.maxZ)/2;
  for (let i=0;i<groundPositions.count;i++) {
    groundPositions.setZ(i,heightAt(centreX+groundPositions.getX(i),centreZ-groundPositions.getY(i)));
  }
  groundPositions.needsUpdate=true;
  groundGeometry.computeVertexNormals();
  const terrainPlate=new THREE.Group();
  terrainPlate.name='캠퍼스 지형판';
  terrainPlate.rotation.x=-Math.PI/2;
  terrainPlate.position.set(centreX,base,centreZ);
  const ground = new THREE.Mesh(groundGeometry,
    new THREE.MeshBasicMaterial({map:mapTexture,alphaTest:.02,side:THREE.DoubleSide,toneMapped:false,fog:true}));
  ground.name='실측 고도 캠퍼스 지도 바닥';
  ground.receiveShadow = true;
  terrainPlate.add(ground);

  // Close the terrain plate along the surveyed rotated map boundary rather
  // than the axis-aligned texture bounds. This keeps the visible map, cut
  // edges, and flat underside on the same footprint and orientation.
  const bottomElevation=Math.min(...elevation.heightsCm)/100-8;
  const sideVertices=[],sideIndices=[];
  let edgeVertexCount=0;
  for(let edge=0;edge<data.plotPolygon.length;edge++){
    const [x0,z0]=data.plotPolygon[edge], [x1,z1]=data.plotPolygon[(edge+1)%data.plotPolygon.length];
    const length=Math.hypot(x1-x0,z1-z0),steps=Math.max(1,Math.ceil(length/12));
    for(let step=0;step<steps;step++){
      const t=step/steps,x=x0+(x1-x0)*t,z=z0+(z1-z0)*t;
      const localX=x-centreX,localY=centreZ-z;
      sideVertices.push(localX,localY,heightAt(x,z));
      sideVertices.push(localX,localY,bottomElevation);
      edgeVertexCount++;
    }
  }
  for(let i=0;i<edgeVertexCount;i++){
    const next=(i+1)%edgeVertexCount,top=i*2,lower=top+1,nextTop=next*2,nextLower=nextTop+1;
    sideIndices.push(top,lower,nextTop,nextTop,lower,nextLower);
  }
  const sideGeometry=new THREE.BufferGeometry();
  sideGeometry.setAttribute('position',new THREE.Float32BufferAttribute(sideVertices,3));
  sideGeometry.setIndex(sideIndices);sideGeometry.computeVertexNormals();
  const sides=new THREE.Mesh(sideGeometry,new THREE.MeshStandardMaterial({
    color:'#829187',roughness:.96,side:THREE.DoubleSide,
  }));
  sides.name='지형 측면';sides.receiveShadow=true;terrainPlate.add(sides);
  const undersideShape=new THREE.Shape();
  data.plotPolygon.forEach(([x,z],index)=>index
    ? undersideShape.lineTo(x-centreX,centreZ-z)
    : undersideShape.moveTo(x-centreX,centreZ-z));
  undersideShape.closePath();
  const underside=new THREE.Mesh(new THREE.ShapeGeometry(undersideShape),
    new THREE.MeshStandardMaterial({color:'#69786f',roughness:1,side:THREE.DoubleSide}));
  underside.position.z=bottomElevation;
  underside.name='평평한 지형 밑면';underside.receiveShadow=true;terrainPlate.add(underside);
  group.add(terrainPlate);
  // White roads stay legible when the kilometre-wide canvas texture is
  // minified. One instanced mesh draws the segments and another rounds their
  // joints. Keep their white color independent of tone mapping while allowing
  // distant roads to fade naturally into the scene's atmospheric fog.
  const roadMaterial=new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false,fog:true});
  const roadSegments=[],roadJoints=[];
  const flatAxis=new THREE.Vector3(1,0,0);
  const rotation=new THREE.Quaternion(),flatRotation=new THREE.Quaternion().setFromAxisAngle(flatAxis,-Math.PI/2);
  const position=new THREE.Vector3(),scale=new THREE.Vector3(),matrix=new THREE.Matrix4();
  for (const path of data.paths) {
    const width=widthFor(path);
    for (let i=0;i<path.points.length;i++) {
      const [x,z]=path.points[i];
      position.set(x,base+heightAt(x,z)+.046,z);scale.set(width,width,1);
      matrix.compose(position,flatRotation,scale);roadJoints.push(matrix.clone());
      if (!i) continue;
      const [x0,z0]=path.points[i-1],length=Math.hypot(x-x0,z-z0);
      if (length<.08) continue;
      // Long OSM edges are subdivided so each road strip follows the terrain.
      const count=Math.ceil(length/12);
      for (let section=0;section<count;section++) {
        const a=section/count,b=(section+1)/count;
        const ax=x0+(x-x0)*a,az=z0+(z-z0)*a;
        const bx=x0+(x-x0)*b,bz=z0+(z-z0)*b;
        const ay=heightAt(ax,az),by=heightAt(bx,bz);
        const direction=new THREE.Vector3(bx-ax,by-ay,bz-az);
        rotation.setFromUnitVectors(flatAxis,direction.clone().normalize());
        position.set((ax+bx)/2,base+(ay+by)/2+.042,(az+bz)/2);
        scale.set(direction.length(),.018,width);
        matrix.compose(position,rotation,scale);roadSegments.push(matrix.clone());
        if (section<count-1) {
          position.set(bx,base+by+.046,bz);scale.set(width,width,1);
          matrix.compose(position,flatRotation,scale);roadJoints.push(matrix.clone());
        }
      }
    }
  }
  const segments=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),roadMaterial,roadSegments.length);
  roadSegments.forEach((item,i)=>segments.setMatrixAt(i,item));
  segments.instanceMatrix.needsUpdate=true;segments.name='흰색 캠퍼스 도로·보행로';group.add(segments);
  const joints=new THREE.InstancedMesh(new THREE.CircleGeometry(.5,12),roadMaterial,roadJoints.length);
  roadJoints.forEach((item,i)=>joints.setMatrixAt(i,item));
  joints.instanceMatrix.needsUpdate=true;joints.name='흰색 도로 연결부';group.add(joints);
  for (const footprint of data.buildings) {
    const lawSchool = footprint.name === '법학전문대학원';
    const centralLibrary = footprint.name === '중앙도서관';
    const shape = shapeFor(footprint.points);
    const heights=footprint.points.map(([x,z])=>heightAt(x,z));
    const lower=Math.min(...heights),upper=Math.max(...heights);
    const currentHeight=footprint.height;
    const baseHeight=centralLibrary?17.5:currentHeight;
    const variant=stableHash(footprint.name||`${footprint.points[0][0]},${footprint.points[0][1]}`)%buildingWalls.length;
    const walls = new THREE.Mesh(
      new THREE.ExtrudeGeometry(shape,{depth:baseHeight+upper-lower,bevelEnabled:false}),
      lawSchool ? lawMat : mat(buildingWalls[variant]),
    );
    walls.geometry.rotateX(-Math.PI/2);
    walls.position.y = base + lower + .03;
    walls.receiveShadow = true;
    walls.castShadow = false;
    walls.name = footprint.name || '주변 건물';
    group.add(walls);

    const roof = new THREE.Mesh(new THREE.ShapeGeometry(shape),lawSchool ? lawRoofMat : mat(buildingRoofs[variant]));
    roof.rotation.x = -Math.PI/2;
    roof.position.y = base + upper + baseHeight + .035;
    roof.receiveShadow = true;
    group.add(roof);
    // Simple inset glass marks the facade without adding heavy outlines or
    // separate meshes for every window. The library remains the supplied model.
    if(!centralLibrary&&baseHeight>=5.5){
      const levels=baseHeight>=10?3:2;
      for(let edge=0;edge<footprint.points.length;edge++){
        const [x0,z0]=footprint.points[edge],[x1,z1]=footprint.points[(edge+1)%footprint.points.length];
        const dx=x1-x0,dz=z1-z0,length=Math.hypot(dx,dz);
        const count=Math.floor(length/5.2);
        if(count<1)continue;
        windowQuaternion.setFromAxisAngle(new THREE.Vector3(0,1,0),Math.atan2(-dz,dx));
        for(let level=0;level<levels;level++)for(let slot=0;slot<count;slot++){
          const t=(slot+.5)/count;
          const x=x0+dx*t,z=z0+dz*t,y=base+lower+1.55+level*2.65;
          windowPosition.set(x,y,z);windowScale.set(Math.min(1.25,length/count*.52),.88,.055);
          windowMatrix.compose(windowPosition,windowQuaternion,windowScale);windowMatrices.push(windowMatrix.clone());
        }
      }
    }
    if(centralLibrary){
      // Reduce the raised portion by 30%, rotate its footprint by 90 degrees,
      // and keep it centered while the full library stays five storeys.
      const xValues=footprint.points.map(point=>point[0]);
      const zValues=footprint.points.map(point=>point[1]);
      const width=Math.min(Math.max(...xValues)-Math.min(...xValues),Math.max(...zValues)-Math.min(...zValues));
      const depth=width/2;
      const rotatedWidth=depth*.7;
      const rotatedDepth=width*.7;
      const centerX=(Math.min(...xValues)+Math.max(...xValues))/2;
      const centerZ=(Math.min(...zValues)+Math.max(...zValues))/2;
      const towerShape=shapeFor([
        [centerX-rotatedWidth/2,centerZ-rotatedDepth/2],[centerX+rotatedWidth/2,centerZ-rotatedDepth/2],
        [centerX+rotatedWidth/2,centerZ+rotatedDepth/2],[centerX-rotatedWidth/2,centerZ+rotatedDepth/2],
      ]);
      const towerHeight=Math.max(0,currentHeight-baseHeight+5);
      const tower=new THREE.Mesh(new THREE.ExtrudeGeometry(towerShape,{depth:towerHeight,bevelEnabled:false}),stoneMat);
      tower.geometry.rotateX(-Math.PI/2);
      tower.position.y=base+lower+baseHeight+.03;
      tower.castShadow=false;tower.receiveShadow=true;tower.name='중앙도서관 중앙 고층부';group.add(tower);
      const towerRoof=new THREE.Mesh(new THREE.ShapeGeometry(towerShape),roofMat);
      towerRoof.rotation.x=-Math.PI/2;
      towerRoof.position.y=base+lower+currentHeight+5+.035;
      towerRoof.receiveShadow=true;towerRoof.name='중앙도서관 중앙 고층부 지붕';group.add(towerRoof);
    }
    if (!centralLibrary && footprint.name && footprint.points.length >= 3) {
      const xValues=footprint.points.map(point=>point[0]);
      const zValues=footprint.points.map(point=>point[1]);
      const spanX=Math.max(...xValues)-Math.min(...xValues);
      const spanZ=Math.max(...zValues)-Math.min(...zValues);
      if (Math.max(spanX,spanZ)>24) {
        const nameCanvas=document.createElement('canvas');
        nameCanvas.width=512;nameCanvas.height=96;
        const nameContext=nameCanvas.getContext('2d');
        if (nameContext) {
          nameContext.clearRect(0,0,512,96);
          nameContext.textAlign='center';nameContext.textBaseline='middle';
          nameContext.font='600 43px sans-serif';
          nameContext.shadowColor='rgba(255,255,255,.95)';nameContext.shadowBlur=8;
          nameContext.fillStyle='#53616a';
          nameContext.fillText(footprint.name,256,50,490);
          const labelWidth=Math.min(29,Math.max(spanX,spanZ)*.76);
          const label=new THREE.Mesh(new THREE.PlaneGeometry(labelWidth,5.4),
            new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(nameCanvas),transparent:true,depthWrite:false,side:THREE.DoubleSide}));
          label.rotation.x=-Math.PI/2;
          label.position.set((Math.min(...xValues)+Math.max(...xValues))/2,
            base+upper+(centralLibrary?currentHeight:baseHeight)+.055,(Math.min(...zValues)+Math.max(...zValues))/2);
          label.name=`${footprint.name} 지도 표기`;
          group.add(label);
        }
      }
    }
  }
  if(windowMatrices.length){
    const windows=new THREE.InstancedMesh(windowGeometry,windowMaterial,windowMatrices.length);
    windowMatrices.forEach((item,index)=>windows.setMatrixAt(index,item));
    windows.instanceMatrix.needsUpdate=true;windows.name='주변 건물의 절제된 유리창';group.add(windows);
  }
  // Pocket City-like low-poly tree clusters are instanced only inside mapped
  // green parcels. Paths, water, sports grounds, and building footprints stay clear.
  const insidePolygon=(x,z,points)=>{
    let inside=false;
    for(let i=0,j=points.length-1;i<points.length;j=i++){
      const [xi,zi]=points[i],[xj,zj]=points[j];
      if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))inside=!inside;
    }
    return inside;
  };
  const segmentDistance=(x,z,a,b)=>{
    const dx=b[0]-a[0],dz=b[1]-a[1],length2=dx*dx+dz*dz;
    const t=length2?THREE.MathUtils.clamp(((x-a[0])*dx+(z-a[1])*dz)/length2,0,1):0;
    return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t);
  };
  const treeTrunks=[],treeCrowns=[];
  for(const [areaIndex,area] of (data.greens||[]).entries()){
    const px=area.points.map(p=>p[0]),pz=area.points.map(p=>p[1]);
    const minX=Math.min(...px),maxX=Math.max(...px),minZ=Math.min(...pz),maxZ=Math.max(...pz);
    const spacing=area.kind==='wood'?15:26;
    for(let x=Math.ceil(minX/spacing)*spacing;x<maxX;x+=spacing)for(let z=Math.ceil(minZ/spacing)*spacing;z<maxZ;z+=spacing){
      const seed=stableHash(`${areaIndex}:${x}:${z}`),jitterX=((seed%1000)/1000-.5)*spacing*.55,jitterZ=(((seed>>>10)%1000)/1000-.5)*spacing*.55;
      const tx=x+jitterX,tz=z+jitterZ;
      if(!insidePolygon(tx,tz,area.points))continue;
      if(data.paths.some(path=>path.points.slice(1).some((point,index)=>segmentDistance(tx,tz,path.points[index],point)<8)))continue;
      if(data.waters.some(water=>insidePolygon(tx,tz,water.points)))continue;
      if(data.buildings.some(building=>insidePolygon(tx,tz,building.points)||building.points.slice(1).some((point,index)=>segmentDistance(tx,tz,building.points[index],point)<6)))continue;
      const y=base+heightAt(tx,tz),size=.78+((seed>>>20)%1000)/2200;
      const trunkPos=new THREE.Vector3(tx,y+1.05,tz),crownPos=new THREE.Vector3(tx,y+2.8*size,tz);
      const trunkScale=new THREE.Vector3(.34,2.1,.34),crownScale=new THREE.Vector3(1.65*size,1.8*size,1.55*size);
      windowMatrix.compose(trunkPos,new THREE.Quaternion(),trunkScale);treeTrunks.push(windowMatrix.clone());
      windowMatrix.compose(crownPos,new THREE.Quaternion(),crownScale);treeCrowns.push({matrix:windowMatrix.clone(),color:area.kind==='wood'?(seed%2?'#56854a':'#668f50'):(seed%2?'#75a85e':'#86b66a')});
    }
  }
  if(treeCrowns.length){
    const trunks=new THREE.InstancedMesh(new THREE.CylinderGeometry(.5,.7,1,6),mat('#947c5e'),treeTrunks.length);
    treeTrunks.forEach((item,index)=>trunks.setMatrixAt(index,item));trunks.instanceMatrix.needsUpdate=true;trunks.name='캠퍼스 수목 나무줄기';group.add(trunks);
    const crowns=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.5,1),new THREE.MeshStandardMaterial({color:'#75a85e',roughness:1}),treeCrowns.length);
    treeCrowns.forEach((item,index)=>{crowns.setMatrixAt(index,item.matrix);crowns.setColorAt(index,new THREE.Color(item.color));});
    crowns.instanceMatrix.needsUpdate=true;if(crowns.instanceColor)crowns.instanceColor.needsUpdate=true;crowns.name='캠퍼스 수목 수관';group.add(crowns);
  }
  // Cheonma Gate is not mapped as a building in OSM. Its pavilion is a small,
  // approximate landmark placed beside the mapped entrance roads, using the
  // university's published photographs for the white supports and long canopy.
  const gate = new THREE.Group();
  gate.name = '천마지문 (정문)';
  gate.position.set(data.gate.x,base+heightAt(data.gate.x,data.gate.z)+.04,data.gate.z);
  gate.rotation.y = -THREE.MathUtils.degToRad(35);
  const gateWhite = mat('#e4e7e4',.62), gateRoof = mat('#a4acb0',.55);
  const gateGlass = new THREE.MeshStandardMaterial({color:'#b1c5c9',transparent:true,opacity:.28,
    roughness:.22,depthWrite:false,side:THREE.DoubleSide});
  gateRoof.side = THREE.DoubleSide;
  const addGateBox = (width,height,depth,x,y,z,material) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width,height,depth),material);
    mesh.position.set(x,y,z);
    gate.add(mesh);
  };
  addGateBox(32,.08,18,0,.05,0,walkMat);
  for (const x of [-11,0,11]) for (const z of [-5.7,5.7])
    addGateBox(.48,5.5,.48,x,2.8,z,gateWhite);
  addGateBox(20,3.2,.11,0,2.5,-5.7,gateGlass);
  addGateBox(20,3.2,.11,0,2.5,5.7,gateGlass);
  const canopy = new THREE.Mesh(new THREE.ShapeGeometry(shapeFor([
    [-15,-8],[15,-8],[21,0],[15,8],[-15,8],
  ])),gateRoof);
  canopy.rotation.x = -Math.PI/2;
  canopy.position.y = 5.6;
  gate.add(canopy);
  for (const z of [-8,8]) addGateBox(30,.23,.28,0,5.48,z,gateWhite);

  const labelCanvas = document.createElement('canvas');
  labelCanvas.width = 512;labelCanvas.height = 128;
  const context = labelCanvas.getContext('2d');
  if (context) {
    context.fillStyle = 'rgba(237,239,236,.95)';context.fillRect(0,0,512,128);
    context.fillStyle = '#27343b';context.font = 'bold 72px sans-serif';
    context.textAlign = 'center';context.textBaseline = 'middle';
    context.fillText('천마지문',256,68);
    const label = new THREE.Mesh(new THREE.PlaneGeometry(19,4.75),
      new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(labelCanvas),side:THREE.DoubleSide}));
    label.rotation.x = -Math.PI/2;
    label.position.set(0,5.63,0);
    gate.add(label);
  }
  group.add(gate);
  scene.add(group);
  const credit = document.createElement('div');
  const mapCredit=document.createElement('a');
  mapCredit.href='https://www.openstreetmap.org/copyright';
  mapCredit.textContent='캠퍼스 지도 © OpenStreetMap contributors';
  const terrainCredit=document.createElement('a');
  terrainCredit.href='https://registry.opendata.aws/terrain-tiles/';
  terrainCredit.textContent='지형 © Mapzen Terrain Tiles';
  for (const link of [mapCredit,terrainCredit]) {
    link.target='_blank';link.rel='noopener noreferrer';
    link.style.color='inherit';link.style.textDecoration='none';
    credit.appendChild(link);
    if (link===mapCredit) credit.appendChild(document.createTextNode(' · '));
  }
  credit.setAttribute('aria-label','주변 지도: OpenStreetMap 기여자, 지형: Mapzen Terrain Tiles');
  Object.assign(credit.style,{
    position:'absolute',right:'10px',bottom:'6px',zIndex:'6',fontSize:'11px',
    color:'#374349',background:'rgba(255,255,255,.8)',padding:'2px 5px',
    borderRadius:'3px',textDecoration:'none',
  });
  document.getElementById('viewport')?.appendChild(credit);
  return group;
}
