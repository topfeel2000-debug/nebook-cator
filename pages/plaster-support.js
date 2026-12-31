import * as THREE from './vendor/three.module.js';

// A fixed, non-editable sculpture below Overview 2. Coordinates are metres.
export function createPlasterSupport(){
  const group=new THREE.Group();
  const plaster=new THREE.MeshStandardMaterial({color:0xe9dfd1,roughness:.93,metalness:0});
  const shadow=new THREE.MeshStandardMaterial({color:0xc8b9a7,roughness:1});
  const seam=new THREE.MeshStandardMaterial({color:0xd5c9bb,roughness:1});
  const stone=new THREE.MeshStandardMaterial({color:0xe4d8c9,roughness:.96});
  const sphere=new THREE.SphereGeometry(1,24,16);
  function oval(x,y,z,sx,sy,sz,mat=plaster){const m=new THREE.Mesh(sphere,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;m.receiveShadow=true;group.add(m);return m;}
  function limb(a,b,r1,r2,mat=plaster){const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),delta=end.clone().sub(start);const m=new THREE.Mesh(new THREE.CylinderGeometry(r2,r1,delta.length(),16,1),mat);m.position.copy(start).add(end).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());m.castShadow=true;m.receiveShadow=true;group.add(m);oval(...a,r1,r1,r1,mat);oval(...b,r2,r2,r2,mat);return m;}
  // A shallow solid stone slab makes the floor read as a supported structure.
  const slab=new THREE.Mesh(new THREE.BoxGeometry(31.2,.42,25.5),stone);slab.position.y=-.29;slab.receiveShadow=true;slab.castShadow=true;group.add(slab);
  const edge=new THREE.Mesh(new THREE.BoxGeometry(31.45,.11,25.75),seam);edge.position.y=-.52;edge.castShadow=true;group.add(edge);
  // A quiet ground shadow, without the circular display pedestal from the first draft.
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(14,10),new THREE.MeshBasicMaterial({color:0xd5c9b9,side:THREE.DoubleSide}));
  ground.rotation.x=-Math.PI/2;ground.position.y=-10.16;group.add(ground);
  // One knee planted (viewer's right), the opposite foot set well forward.
  oval(0,-6.85,0,.95,.55,.60); // hips
  limb([-.46,-6.9,.05],[-1.8,-7.28,1.3],.49,.47);
  limb([-1.8,-7.28,1.3],[-2.05,-9.25,2.3],.47,.38);
  oval(-2.15,-9.72,2.72,.72,.27,1.12);
  limb([.45,-6.96,-.18],[1.3,-9.42,-.6],.56,.43);
  limb([1.3,-9.42,-.6],[2.12,-9.65,-1.15],.4,.33);
  oval(2.35,-9.72,-1.03,.56,.25,.85);
  oval(-2.06,-9.42,2.35,.49,.25,.53,seam);
  oval(1.36,-9.53,-.65,.62,.31,.52,seam);
  // Loose sweatshirt, broadened shoulders and relaxed, slightly lowered arms.
  const torso=oval(0,-5.52,0,1.68,1.55,.87);torso.rotation.z=-.08;
  oval(0,-6.6,.10,1.32,.42,.9);
  limb([-.95,-4.75,0],[-3.25,-5.24,.12],.75,.64);
  limb([-3.25,-5.24,.12],[-5.0,-4.92,.22],.63,.48);
  limb([-5.0,-4.92,.22],[-5.35,-1.40,.08],.48,.36);
  limb([.95,-4.75,0],[3.25,-5.24,.12],.75,.64);
  limb([3.25,-5.24,.12],[5.0,-4.92,.22],.63,.48);
  limb([5.0,-4.92,.22],[5.35,-1.40,.08],.48,.36);
  for(const side of [-1,1]){
    oval(side*5.35,-1.42,.08,.47,.18,.66); // upward palms against slab
    for(let i=0;i<4;i++)oval(side*(5.35+(i-1.5)*.18),-.60,-.25,.075,.09,.28);
    oval(side*5.33,-1.92,.08,.45,.14,.47,seam); // sweatshirt cuff
    oval(side*1.13,-4.33,.12,.46,.19,.49,seam); // shoulder fold
  }
  // Neck, sculpted face, brows, nose and the mascot's distinctive spiky hair.
  limb([0,-4.42,0],[0,-3.65,0],.38,.36);
  const head=oval(0,-3.24,.25,.79,1.02,.70);head.rotation.z=-.11;
  oval(0,-3.52,.81,.18,.27,.15); // nose
  for(const side of [-1,1]){
    oval(side*.38,-3.58,.827,.18,.035,.038,shadow);
    oval(side*.77,-3.24,.20,.13,.25,.21);
    const brow=oval(side*.38,-3.79,.79,.22,.055,.06,seam);brow.rotation.z=side*.16;
  }
  oval(0,-3.07,.87,.26,.035,.04,seam);
  oval(0,-2.49,.10,.88,.37,.72);
  for(let i=0;i<15;i++){
    const a=i*Math.PI*2/15,root=new THREE.Vector3(Math.sin(a)*.64,-2.35,Math.cos(a)*.55+.15);
    const tip=root.clone().add(new THREE.Vector3(Math.sin(a)*.36,-.45-(i%3)*.14,Math.cos(a)*.26));
    limb(root.toArray(),tip.toArray(),.21,.015);
  }
  // Sculpted image relief: the reference's face, hair, garment folds, fingers,
  // trousers and shoes are projected onto a curved 3D surface. The solid body
  // above supplies side and rear volume as the orbit camera moves around it.
  const texture=new THREE.TextureLoader().load('./hongmani-plaster.png',image=>{
    const canvas=document.createElement('canvas');canvas.width=image.image.width;canvas.height=image.image.height;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(image.image,0,0);
    const {data,width,height}=ctx.getImageData(0,0,canvas.width,canvas.height);
    const nx=104,ny=126,positions=[],uvs=[],indices=[];
    const visible=(u,v)=>data[(Math.min(height-1,Math.floor(v*(height-1)))*width+Math.min(width-1,Math.floor(u*(width-1))))*4+3]>90;
    const vertex=(ix,iy)=>{
      const u=ix/nx,v=iy/ny,x=(u-.5)*10.75,y=-.60-v*9.34;
      // Convex plaster surface; it remains three-dimensional from side views.
      const z=1.13+.22*(1-(u-.5)*(u-.5)*4)+.09*Math.sin(Math.PI*v);
      positions.push(x,y,z);uvs.push(u,1-v);
      return positions.length/3-1;
    };
    for(let iy=0;iy<ny;iy++)for(let ix=0;ix<nx;ix++){
      const u=(ix+.5)/nx,v=(iy+.5)/ny;if(!visible(u,v))continue;
      const a=vertex(ix,iy),b=vertex(ix+1,iy),c=vertex(ix,iy+1),d=vertex(ix+1,iy+1);
      indices.push(a,c,b,b,c,d);
    }
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geo.setIndex(indices);geo.computeVertexNormals();
    const face=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map:texture,alphaTest:.16,side:THREE.DoubleSide,depthWrite:true}));
    face.renderOrder=1;group.add(face);
  });
  texture.colorSpace=THREE.SRGBColorSpace;
  // Face the introductory isometric camera; the 3D support remains orbitable.
  group.rotation.y=Math.atan2(39,42);
  group.userData.isPlasterSupport=true;
  return group;
}
