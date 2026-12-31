import { clearsGate, gateWingSpan, gateTrimHalfWidth, hingeOffset } from './entrance-walkway.js?v=20261216-recessed-v2';

const opening = Object.freeze({opening:true, duration:.32});
const closing = Object.freeze({opening:false, duration:.42});

// Each pair pivots off the existing posts. Local -Z is towards the stacks.
export function createSwingGate(THREE, group, entity, materials, box) {
  const {length: width, width: depth} = entity;
  const height = entity.height || 1.15;
  const span = gateWingSpan(width), halfLane = width/4;
  // Keep the centre ends the same height. The long edges now rise just
  // 9 mm from the rounded end to the concealed pivot on a full-size gate.
  const tipHeight = Math.min(.55, height*.49)*.76;
  const taper = Math.min(.009, tipHeight*.023);
  const h = tipHeight+2*taper, r = Math.min(.09, span*.28, tipHeight*.22);
  const railTop = Math.min(.93, height*.87), railBase = railTop-.16;
  const midY = Math.min(height*.615, railTop-.025-h/2);
  const skin = .011, bevel = .004, clearance = .0015;
  const slot = skin+bevel+clearance, inner = hingeOffset-slot;

  // The same curve defines the moving panel and its clearance in the housing.
  const profile = (pad) => {
    const edge = new THREE.Path();
    edge.moveTo(0, h/2+pad);
    edge.lineTo(span-r, tipHeight/2+pad);
    edge.quadraticCurveTo(span+pad, tipHeight/2+pad, span+pad, tipHeight/2-r);
    return edge.getPoints(8);
  };
  const edge = profile(0);
  const outline = new THREE.Shape([...edge, ...edge.slice().reverse().map(p=>new THREE.Vector2(p.x,-p.y))]);
  outline.closePath();
  const panel = new THREE.ExtrudeGeometry(outline, {
    depth:2*skin, bevelThickness:bevel, bevelSize:bevel, bevelSegments:2
  });
  panel.translate(0, 0, -skin);

  // Clip the metal outside the swept profile to each part of the post.
  // A short housing ends mid-swing. A deep one stays solid beyond the tip.
  const far = depth/2, sweep = profile(bevel+clearance);
  const reach = sweep.at(-1).x;
  const clip = (points,axis,limit,sign) => {
    const out=[];
    let a=points.at(-1);
    for (const b of points) {
      const da=sign*(a[axis]-limit), db=sign*(b[axis]-limit);
      if (da*db<0) out.push(a.clone().lerp(b,da/(da-db)));
      if (db>=0) out.push(b);
      a=b;
    }
    return out;
  };
  function housing(half,base,top) {
    const parts=[];
    for (const sign of [-1,1]) {
      const outer=sign<0 ? 0 : railTop;
      const points=sweep.map(p=>new THREE.Vector2(p.x,midY+sign*p.y));
      points.unshift(new THREE.Vector2(-slot,points[0].y));
      points.push(new THREE.Vector2(reach,midY));
      if (far>reach) points.push(new THREE.Vector2(far,midY));
      points.push(new THREE.Vector2(Math.max(reach,far),outer),new THREE.Vector2(-slot,outer));
      let section=clip(points,'x',far,-1);
      section=clip(section,'y',base,1);
      section=clip(section,'y',top,-1);
      if (section.length<3 || Math.abs(THREE.ShapeUtils.area(section))<1e-9) continue;
      const part=new THREE.ExtrudeGeometry(new THREE.Shape(section),{
        depth:half-inner,bevelEnabled:false,steps:4
      });
      part.rotateY(-Math.PI/2).translate(half,0,0);
      // The tip sweeps a circle. Restore metal even along the projecting rail.
      const pos=part.attributes.position;
      for(let i=0;i<pos.count;i++){
        const z=pos.getZ(i), x=pos.getX(i)-hingeOffset;
        if(x>0 && z>x && z<far-1e-6) pos.setZ(i,Math.sqrt(z*z-x*x));
      }
      part.computeVertexNormals();
      parts.push(part);
    }
    return {half,base,top,parts};
  }
  const sections=[housing(.06,0,railBase),housing(gateTrimHalfWidth,railBase,railTop)];
  for (const post of [-1,0,1]) {
    const x=post*width/2;
    box(group,.12,height-railTop,depth,x,(height+railTop)/2,0,materials.gateMetal);
    for (const {half,base,top,parts} of sections) {
      const left=post<0 ? -half : -inner, right=post>0 ? half : inner;
      box(group,right-left,top-base,depth,x+(left+right)/2,(base+top)/2,0,materials.gateMetal);
      for (const side of [-1,1]) {
        if (side===post) continue;
        const direction=post || side;
        box(group,half-inner,top-base,far-slot,x+side*(half+inner)/2,
          (base+top)/2,-direction*(far+slot)/2,materials.gateMetal);
        for(const geometry of parts){
          const cover=new THREE.Mesh(geometry,materials.gateMetal);
          cover.position.x=x;
          cover.scale.set(side,1,direction);
          cover.castShadow=cover.receiveShadow=true;
          group.add(cover);
        }
      }
    }
  }

  const lanes = [-1, 1].map(direction => {
    const center = direction*halfLane;
    const name = direction < 0 ? '입구' : '출구';
    const hinges = [-1, 1].map(side => {
      const pivot = new THREE.Group();
      pivot.name = name + (side < 0 ? ' 왼쪽 날개' : ' 오른쪽 날개');
      pivot.position.set(center+side*(halfLane-hingeOffset), midY, 0);
      const leaf = new THREE.Mesh(panel, materials.gateRed);
      if (side > 0) leaf.rotation.y = Math.PI;
      leaf.castShadow = leaf.receiveShadow = true;
      pivot.add(leaf);
      group.add(pivot);
      return pivot;
    });
    return {center, direction, hinges, progress:0, engaged:false, requested:false};
  });

  // Read the actual transform, including edits and the server-saved layout.
  const local = (x,z) => {
    const dx=x-group.position.x, dz=z-group.position.z;
    const cos=Math.cos(group.rotation.y), sin=Math.sin(group.rotation.y);
    return {x:cos*dx-sin*dz, z:sin*dx+cos*dz};
  };
  const range = Math.max(1.35, depth/2+.7);
  const release = Math.max(depth/2, span)+.38;
  const extent = Math.hypot(halfLane*2+.5, range);
  const inLane = (lane,p) => Math.abs(p.x-lane.center)<halfLane-.075;
  let previous = null;

  // Planning checks the permitted direction even while the wings are shut.
  // Manual steps also wait for physical clearance, including after a fast scroll.
  function canTravel(x,z,nextX,nextZ,radius,manual=false) {
    const {x:cx,z:cz}=group.position;
    if (Math.min(z,nextZ)>cz+extent || Math.max(z,nextZ)<cz-extent ||
        Math.min(x,nextX)>cx+extent || Math.max(x,nextX)<cx-extent) return true;
    const a=local(x,z), b=local(nextX,nextZ);
    if (!clearsGate(a,b,width,depth,radius)) return false;
    if (!manual) return true;
    for (const lane of lanes) {
      if (!inLane(lane,b)) continue;
      const from=a.z*lane.direction, to=b.z*lane.direction;
      if (from<=0 && from>=-range && to>from) lane.requested=true;
      if (from>0 && to<from && to<radius+.025) return false;
      if (from<=0 && to>from && to>-(radius+.025) && lane.progress<.94) return false;
    }
    return true;
  }

  function update(position, dt) {
    let motion=null;
    const p=position ? local(position.x,position.z) : null;
    // A location jump or camera change is not a walk through the gate.
    const moving=p && previous && Math.hypot(p.x-previous.x,p.z-previous.z)<1.1;
    for (const lane of lanes) {
      const along=p && p.z*lane.direction;
      const approaching=moving && (p.z-previous.z)*lane.direction>1e-6;
      if (!p || !inLane(lane,p) || along < -range-.15 || along > release) lane.engaged=false;
      else if (along<=0 && along>=-range && (approaching || lane.requested)) lane.engaged=true;
      lane.requested=false;
      // A paused walker holds both leaves. Finish opening before a fast
      // guided walk reaches the plane, even on a short diagonal approach.
      const swing=lane.engaged ? opening : closing;
      const increment=dt/swing.duration;
      let next=lane.engaged ? Math.min(1,lane.progress+increment) : Math.max(0,lane.progress-increment);
      if (lane.engaged && approaching) next=Math.max(next,Math.min(1,(.88+along)/.62));
      if (next===lane.progress) continue;
      // Both leaves share one motor cue. Prefer the approaching lane if switching sides.
      if (!motion || lane.engaged) motion=swing;
      lane.progress=next;
      const turn=lane.direction*next*next*(3-2*next)*Math.PI/2;
      lane.hinges[0].rotation.y=-turn;
      lane.hinges[1].rotation.y=turn;
    }
    previous=p;
    return motion;
  }
  return {canTravel, update};
}
