// Footsteps, the swing gate and the sliding door share a gesture-unlocked context and separate gain paths.
export function createMovementAudio(){
  const AudioContextClass=window.AudioContext||window.webkitAudioContext;
  let context=null,master=null,stepIndex=0;
  const unlock=()=>{
    if(!AudioContextClass)return;
    if(!context){
      context=new AudioContextClass();
      master=context.createGain();master.gain.value=4;master.connect(context.destination);
    }
    if(context.state==='suspended')context.resume().catch(()=>{});
  };
  window.addEventListener('pointerdown',unlock,{passive:true});
  window.addEventListener('keydown',unlock,{passive:true});

  const playFootstep=running=>{
    if(!context||context.state!=='running')return;
    const now=context.currentTime,side=stepIndex++%2?1.035:.965;
    const thump=context.createOscillator(),thumpGain=context.createGain();
    thump.type='sine';thump.frequency.setValueAtTime((running?92:78)*side,now);
    thump.frequency.exponentialRampToValueAtTime(41*side,now+.2);
    thumpGain.gain.setValueAtTime(running ? .12 : .09,now);
    thumpGain.gain.exponentialRampToValueAtTime(.001,now+.25);
    thump.connect(thumpGain).connect(master);thump.start(now);thump.stop(now+.255);

    const length=Math.max(1,Math.floor(context.sampleRate*.24));
    const buffer=context.createBuffer(1,length,context.sampleRate),samples=buffer.getChannelData(0);
    for(let i=0;i<length;i++)samples[i]=(Math.random()*2-1)*(1-i/length);
    const noise=context.createBufferSource(),filter=context.createBiquadFilter(),noiseGain=context.createGain();
    noise.buffer=buffer;filter.type='lowpass';filter.frequency.value=running?700:540;
    noiseGain.gain.setValueAtTime(running ? .052 : .04,now);
    noiseGain.gain.exponentialRampToValueAtTime(.001,now+.22);
    noise.connect(filter).connect(noiseGain).connect(master);noise.start(now);noise.stop(now+.23);
  };

  // Give each mechanism its own playback state so a gate cannot cut off the door.
  function motionPlayer(render){
    const buffers=new Map();
    let previous=null, active=null;
    return function update(motion){
      if(motion===previous)return;
      previous=motion;
      if(active){
        const {source,level}=active;
        const now=context.currentTime;
        level.gain.setTargetAtTime(0,now,.012);
        source.stop(now+.055);
        active=null;
      }
      if(!motion || context?.state!=='running' || document.hidden)return;
      if(!buffers.has(motion))buffers.set(motion, render(context,motion));
      const source=context.createBufferSource(),level=context.createGain();
      source.buffer=buffers.get(motion);
      source.connect(level).connect(context.destination);
      source.onended=()=>{
        source.disconnect();level.disconnect();
        if(active?.source===source)active=null;
      };
      active={source,level};
      source.start();
    };
  }
  const updateGateMotor=motionPlayer(motorBuffer);
  const slide=motionPlayer(slidingDoorBuffer);
  function updateSlidingDoor(remaining){
    // The eased panels approach their stops asymptotically. Ignore the last few mm.
    slide(Math.abs(remaining)<.005 ? 0 : Math.sign(remaining));
  }
  return {playFootstep,updateGateMotor,updateSlidingDoor};
}

function resonance(rate,hz,q){
  const w=hz*2*Math.PI/rate, alpha=Math.sin(w)/(2*q);
  const b=alpha/(1+alpha), a1=2*Math.cos(w)/(1+alpha), a2=2*b-1;
  let x1=0,x2=0,y1=0,y2=0;
  return x=>{
    const y=b*(x-x2)+a1*y1+a2*y2;
    x2=x1;x1=x;y2=y1;y1=y;
    return y;
  };
}

// Small geared DC motor. The rotor modulates the gear mesh without an
// audible low note. Filter the gears, housing and brush noise separately.
function motorBuffer(context,{opening,duration}){
  const rate=context.sampleRate, length=Math.round(rate*duration);
  const buffer=context.createBuffer(1,length,rate), samples=buffer.getChannelData(0);
  const turn=2*Math.PI/rate;
  const housing=resonance(rate,945,3.3), gearCase=resonance(rate,1480,4), brush=resonance(rate,2660,1.6);
  const rpm=opening ? 4770 : 4430;
  let phase=0, ripple=0, seed=opening ? 1773 : 3177;
  for(let i=0;i<length;i++){
    const t=i/rate, left=(length-i-1)/rate;
    const speed=1-.38*Math.exp(-t/.018)-.45*Math.exp(-left/.033);
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const noise=seed/2147483648-1;
    ripple+=.015*(noise-ripple);
    phase+=turn*(rpm/60)*speed*(1+.12*ripple);
    const teeth=12*phase+.19*Math.sin(phase)+.1*Math.sin(phase*3.2);
    const mesh=Math.sin(teeth)+.42*Math.sin(2*teeth)+.24*Math.sin(3*teeth);
    const pinion=Math.sin(17.4*phase)+.44*Math.sin(26.1*phase);
    const whirr=housing(mesh*.48+noise*1.26)+gearCase(pinion*.38+noise*.95);
    const friction=brush(noise)*(1+.46*Math.cos(phase*3));
    const envelope=Math.min(1,t/.016)*Math.min(1,left/.045);
    samples[i]=(opening ? .049 : .046)*envelope*
      (whirr*(1+.26*Math.sin(phase*.48))+.49*friction);
  }
  return buffer;
}

// A pair of glass leaves shares one belt. The rollers slow down with the
// slide, then the rubber seals meet a little more firmly on the closing pass.
function slidingDoorBuffer(context,direction){
  const opening=direction>0, stop=opening ? .49 : .54;
  const rate=context.sampleRate, length=Math.round(rate*(stop+.13));
  const buffer=context.createBuffer(1,length,rate), samples=buffer.getChannelData(0);
  const track=resonance(rate,275,1.6), wheels=resonance(rate,720,1.4);
  const air=resonance(rate,1950,.9), frame=resonance(rate,164,2.7);
  const turn=2*Math.PI/rate;
  let phase=0, seed=opening ? 7341 : 2485;
  for(let i=0;i<length;i++){
    const t=i/rate, progress=Math.min(1,t/stop);
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const noise=seed/2147483648-1;
    const speed=(1-Math.exp(-t/.028))*(1-progress**1.6);
    phase+=turn*(115+(opening ? 135 : 112)*speed);
    const belt=Math.sin(phase)+.4*Math.sin(2*phase+.3*Math.sin(phase/13));
    const roll=(1+.15*Math.sin(phase/14))*(1.6*track(noise)+.8*wheels(noise));
    const glide=speed*(roll+.38*speed*air(noise)+.085*belt);
    const contact=Math.max(0,t-stop);
    const cushion=(1-Math.exp(-contact/.003))*Math.exp(-contact/.033);
    const bump=cushion*(opening ? .48 : 1)*(3*frame(noise)+.47*Math.sin(2*Math.PI*112*contact));
    samples[i]=.17*(glide+bump)*Math.min(1,(length-1-i)/(.02*rate));
  }
  return buffer;
}
