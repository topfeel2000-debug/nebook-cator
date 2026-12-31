// The south entrance stair extends beyond the rectangular library grid.
// Return its walking height only inside the central passage between the rails.
export function entranceWalkwayHeight(x,z,stair,grid){
  if(!stair)return null;
  const cellX=grid.widthMeters/grid.columns,cellZ=grid.depthMeters/grid.rows;
  const dx=x-(stair.cx-grid.columns/2)*cellX;
  const dz=z-(stair.cy-grid.rows/2)*cellZ;
  const angle=-(stair.angle||0)*Math.PI/180;
  const localX=Math.cos(angle)*dx+Math.sin(angle)*dz;
  const localZ=-Math.sin(angle)*dx+Math.cos(angle)*dz;
  const depthScale=stair.width/3.56;
  const landingStart=3.36*depthScale;
  const outerEdge=4.28*depthScale;
  if(Math.abs(localX)>stair.length/2-.24||localZ<-.2*depthScale||localZ>outerEdge-.02)return null;
  return -.9*stair.height/1.05*Math.min(1,Math.max(0,localZ/landingStart));
}

// The avatar faces local -Z. Use the actual treads, including edited stairs.
export function stairYaw(stage){
  if(!stage || stage.length<2)return 0;
  const top=stage.at(-1),previous=stage.at(-2);
  return Math.atan2(previous.x-top.x,previous.z-top.z);
}

export function joinStairPath(origin,stage,path,canWalk){
  const top=stage?.at(-1);
  if(!top||stage.length<2||Math.hypot(origin.x-top.x,origin.z-top.z)>.01)
    return [origin,...path];

  // A* starts at a rounded cell which can be behind or beside the last
  // tread. Walk straight off the stairs, then join the furthest visible
  // forward waypoint. Shorten the run if the layout needs an earlier turn.
  const forward=top.clone().sub(stage.at(-2)).setY(0).normalize();
  for(const run of [1.75,1.25,.75,.375,0]){
    const exit=origin.clone().addScaledVector(forward,run);
    if(run && !canWalk(origin,exit))continue;
    for(let i=path.length-1;i>=0;i--){
      if(path[i].clone().sub(exit).dot(forward)<0)continue;
      if(!canWalk(exit,path[i]))continue;
      return run ? [origin,exit,...path.slice(i)] : [origin,...path.slice(i)];
    }
  }
  return [origin,...path];
}

// The pivot and the folded leaf fit inside the 12 cm post.
export const hingeOffset = .043;
export const gateTrimHalfWidth = .115;
export const gateWingSpan = width => Math.max(.02, width/4 - hingeOffset - .016);

// Test the entire segment, including shortcuts, grid edges and wheel steps.
// The two lanes have opposite directions. In gate coordinates, west (-X)
// admits northbound traffic (-Z), and east (+X) admits southbound (+Z).
export function clearsGate(a,b,width,depth,radius){
  const halfDepth=Math.max(depth/2,gateWingSpan(width))+radius;
  if(Math.min(a.z,b.z)>halfDepth||Math.max(a.z,b.z)<-halfDepth)return true;
  const xAt=z=>a.x+(b.x-a.x)*Math.max(0,Math.min(1,(z-a.z)/(b.z-a.z)));
  const from=a.z===b.z?a.x:xAt(-halfDepth);
  const to=a.z===b.z?b.x:xAt(halfDepth);
  // Shoulders still need to clear the metal trim even with recessed hinges.
  const margin=gateTrimHalfWidth+.04+radius;
  if([-width/2,0,width/2].some(x=>Math.max(from,to)>x-margin&&Math.min(from,to)<x+margin))return false;
  if(a.z!==b.z && a.z*b.z<=0){
    const x=xAt(0);
    if(Math.abs(x)<width/2 && x*(b.z-a.z)<0)return false;
  }
  return true;
}
