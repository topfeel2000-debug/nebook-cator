import * as THREE from './vendor/three.module.js';

// Permanent library plinth. Its north-east corner follows the curved stair.
export function createLibraryBase(stair=null,grid={columns:69,rows:52,widthMeters:31.2,depthMeters:25.5}){
  const group=new THREE.Group();
  const stone=new THREE.MeshStandardMaterial({color:0xe4d8c9,roughness:.96});
  const trim=new THREE.MeshStandardMaterial({color:0xcdbfae,roughness:1});
  const halfX=grid.widthMeters/2,halfZ=grid.depthMeters/2;
  let outline;
  if(stair){
    const L=stair.length,W=stair.width,endX=Number.isFinite(stair.endX)?stair.endX:L/2,extension=stair.southExtension||0;
    const curve=new THREE.CubicBezierCurve3(new THREE.Vector3(-L/2,0,-W/2),new THREE.Vector3(L*.22,0,-W/2),new THREE.Vector3(endX,0,-W*.20+extension*.68),new THREE.Vector3(endX,0,W/2));
    const outside=curve.getPoints(64).map((_,i)=>{
      const point=curve.getPoint(i/64),tangent=curve.getTangent(i/64);
      const offset=.75;
      const localX=point.x+tangent.z*offset,localZ=point.z-tangent.x*offset;
      const angle=THREE.MathUtils.degToRad(stair.angle||0),cos=Math.cos(angle),sin=Math.sin(angle);
      const centerX=(stair.cx-grid.columns/2)*grid.widthMeters/grid.columns;
      const centerZ=(stair.cy-grid.rows/2)*grid.depthMeters/grid.rows;
      return {x:centerX+localX*cos+localZ*sin,y:-(centerZ-localX*sin+localZ*cos)};
    });
    const first=outside[0],last=outside[outside.length-1];
    // One continuous perimeter: the rectangular plinth edges transition into
    // the curved stair contour, then return to the north edge of the footprint.
    outline=[[-halfX,-halfZ],[halfX,-halfZ],[halfX,last.y],[last.x,last.y],
      ...outside.slice(0,-1).reverse().map(point=>[point.x,point.y]),[first.x,halfZ],[-halfX,halfZ]];
  }else{
    outline=[[-halfX,-halfZ],[halfX,-halfZ],[halfX,halfZ],[-halfX,halfZ]];
  }
  const makeShape=points=>{const shape=new THREE.Shape();shape.moveTo(points[0][0],points[0][1]);points.slice(1).forEach(([x,y])=>shape.lineTo(x,y));shape.closePath();return shape;};
  const expandOutline=(points,distanceAt)=>points.map((current,index)=>{
    const distance=distanceAt(index);
    const previous=points[(index+points.length-1)%points.length],next=points[(index+1)%points.length];
    const inX=current[0]-previous[0],inY=current[1]-previous[1],outX=next[0]-current[0],outY=next[1]-current[1];
    const inLength=Math.hypot(inX,inY)||1,outLength=Math.hypot(outX,outY)||1;
    const inNX=inY/inLength,inNY=-inX/inLength,outNX=outY/outLength,outNY=-outX/outLength;
    const divisor=Math.max(.1,1+inNX*outNX+inNY*outNY);
    const scale=Math.min(distance/divisor,distance*2.5);
    return [current[0]+(inNX+outNX)*scale,current[1]+(inNY+outNY)*scale];
  });
  const footprint=makeShape(outline);
  const curveStart=3,curveEnd=outline.length-2;
  const trimFootprint=makeShape(expandOutline(outline,index=>index>=curveStart&&index<=curveEnd ? .25 : .125));
  const slabGeometry=new THREE.ExtrudeGeometry(footprint,{depth:.72,bevelEnabled:false});
  slabGeometry.rotateX(-Math.PI/2);
  const slab=new THREE.Mesh(slabGeometry,stone);slab.position.y=-.8;slab.castShadow=true;slab.receiveShadow=true;group.add(slab);
  const trimGeometry=new THREE.ExtrudeGeometry(trimFootprint,{depth:.11,bevelEnabled:false});
  trimGeometry.rotateX(-Math.PI/2);
  const edge=new THREE.Mesh(trimGeometry,trim);edge.position.y=-.875;edge.castShadow=true;edge.receiveShadow=true;group.add(edge);
  return group;
}
