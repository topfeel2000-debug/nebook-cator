import { GLTFLoader } from './vendor/GLTFLoader.js?v=20261021-characterfix3';

// The shoes come from the same animated Soldier.glb shown in other views.
export function createFirstPersonFeet(THREE){
  const root=new THREE.Group();root.name='1인칭 캐릭터 발';root.visible=false;
  let mixer=null,activeAction=null,activeName=null;
  const actions={};
  new GLTFLoader().load('./models/SoldierFeet.glb?v=20261119-shoes-only-v3',gltf=>{
    const model=gltf.scene;
    const bounds=new THREE.Box3().setFromObject(model);
    const scale=1.9238133604241214/1.832;
    model.scale.setScalar(scale);
    model.position.y=-bounds.min.y*scale;
    // The camera is above the avatar's center. Shift the shoes back toward
    // the viewer so only their toes enter the lower edge when looking down.
    model.position.z=.90;
    model.rotation.y=THREE.MathUtils.degToRad(20);
    model.traverse(part=>{
      if(!part.isMesh)return;
      part.material=Array.isArray(part.material)?part.material.map(material=>material.clone()):part.material.clone();
      for(const material of Array.isArray(part.material)?part.material:[part.material]){
        material.depthTest=false;
        material.depthWrite=false;
      }
      part.renderOrder=1000;
      part.frustumCulled=false;
    });
    root.add(model);
    mixer=new THREE.AnimationMixer(model);
    for(const clip of gltf.animations)actions[clip.name]=mixer.clipAction(clip);
    activeAction=actions.Idle;
    activeName='Idle';
    activeAction?.play();
  },undefined,error=>console.error('SoldierFeet.glb loading failed:',error));
  root.userData.step=(dt,moving,running,travelMeters,routePhase)=>{
    const nextName=moving?(running?'Run':'Walk'):'Idle';
    if(nextName!==activeName&&actions[nextName]){
      activeAction?.fadeOut(.18);
      activeAction=actions[nextName].reset().fadeIn(.18).play();
      activeName=nextName;
    }
    // In free exploration, advance the shoe animation by actual travel so
    // the phase contacts (and their sounds) stay proportional to distance.
    if(activeAction){
      const duration=activeAction.getClip().duration;
      const stride=running?1:.72;
      const rate=moving&&travelMeters!==undefined&&dt>0&&duration>0
        ?Math.max(.5,Math.min(3,travelMeters/dt*duration/(2*stride)))
        :1;
      activeAction.setEffectiveTimeScale(rate);
    }
    mixer?.update(dt);
    // Route walking uses the avatar's contact phase, matching its footstep audio.
    if(activeAction&&routePhase?.name===activeName&&routePhase.duration>0){
      activeAction.time=(routePhase.time%routePhase.duration)/routePhase.duration*activeAction.getClip().duration;
      mixer?.update(0);
    }
  };
  root.userData.getStepPhase=()=>activeAction&&activeName!=='Idle'?{
    name:activeName,time:activeAction.time,duration:activeAction.getClip().duration
  }:null;
  return root;
}
