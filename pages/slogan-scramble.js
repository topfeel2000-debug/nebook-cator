export function initSloganScramble(){
  const title=document.querySelector('.slogan-block .slogan-title');
  if(!title||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const lines=[...title.querySelectorAll(':scope > span')].map(element=>({element,original:element.textContent}));
  if(!lines.length)return;
  const portrait=title.closest('.slogan-block')?.querySelector('.slogan-character-toggle');
  const image=portrait?.querySelector('.slogan-portrait');
  let signalCanvas=null,nextNoiseAt=0,signalComplete=false;
  const finishPortrait=()=>{
    if(signalComplete)return;
    signalComplete=true;
    portrait?.classList.remove('is-tuning');
    portrait?.style.removeProperty('--signal-progress');
    portrait?.style.removeProperty('--signal-jitter');
    signalCanvas?.remove();
    signalCanvas=null;
  };
  const paintSignal=(progress,now)=>{
    if(!image?.naturalWidth||now<nextNoiseAt)return;
    if(!signalCanvas){
      signalCanvas=document.createElement('canvas');
      signalCanvas.className='slogan-signal-canvas';
      signalCanvas.setAttribute('aria-hidden','true');
      portrait.append(signalCanvas);
    }
    const width=portrait.clientWidth,height=portrait.clientHeight;
    if(!width||!height)return;
    const dpr=Math.min(2,window.devicePixelRatio||1);
    if(signalCanvas.width!==Math.round(width*dpr)||signalCanvas.height!==Math.round(height*dpr)){
      signalCanvas.width=Math.round(width*dpr);
      signalCanvas.height=Math.round(height*dpr);
    }
    const context=signalCanvas.getContext('2d');
    if(!context)return;
    context.setTransform(dpr,0,0,dpr,0,0);
    context.clearRect(0,0,width,height);
    const imageRatio=image.naturalWidth/image.naturalHeight;
    const drawWidth=Math.min(width,height*imageRatio),drawHeight=drawWidth/imageRatio;
    const left=(width-drawWidth)/2,top=(height-drawHeight)/2;
    const strength=1-progress,burst=Math.random()<.34;
    context.globalAlpha=.25+.42*strength;
    // Different horizontal strips lose sync independently, like an analog signal.
    for(let y=0;y<drawHeight;){
      const band=Math.min(drawHeight-y,2+Math.random()*(burst?12:8));
      const shift=(Math.random()<.61?(Math.random()*2-1)*(burst?13:6):0)*strength;
      context.drawImage(image,0,y/drawHeight*image.naturalHeight,image.naturalWidth,
        band/drawHeight*image.naturalHeight,left+shift,top+y,drawWidth,band);
      y+=band;
    }
    // Noise is clipped to the drawn character instead of filling its button.
    context.globalCompositeOperation='source-atop';
    for(let i=0,count=Math.round((burst?48:23)*strength);i<count;i++){
      context.globalAlpha=.12+Math.random()*.5;
      context.fillStyle=Math.random()<.52?'#f5f5ed':'#152c30';
      context.fillRect(left+Math.random()*drawWidth,top+Math.random()*drawHeight,
        1+Math.random()*(burst?drawWidth*.28:drawWidth*.1),Math.random()<.14?2.4:.7);
    }
    context.globalCompositeOperation='source-over';
    context.globalAlpha=1;
    signalCanvas.style.opacity=String(strength);
    portrait.style.setProperty('--signal-jitter',`${((Math.random()*2-1)*(burst?2.4:.7)*strength).toFixed(2)}px`);
    nextNoiseAt=now+25+Math.random()*(burst?27:80);
  };
  const tunePortrait=progress=>{
    if(!portrait||signalComplete)return;
    if(progress>=1){finishPortrait();return;}
    portrait.classList.add('is-tuning');
    const amount=Math.max(0,Math.min(1,progress));
    portrait.style.setProperty('--signal-progress',String(amount));
    paintSignal(amount,performance.now());
  };
  const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  const random=()=>alphabet[Math.floor(Math.random()*alphabet.length)];
  let started=false;
  const play=()=>{
    if(started)return;
    if(document.hidden){document.addEventListener('visibilitychange',()=>{if(!document.hidden)play();},{once:true});return;}
    started=true;
    tunePortrait(0);
    for(const line of lines){
      const shell=document.createElement('b'),reserve=document.createElement('b'),visual=document.createElement('b');
      shell.className='slogan-scramble-shell';reserve.className='slogan-scramble-reserve';visual.className='slogan-scramble-visual';
      reserve.textContent=line.original;visual.setAttribute('aria-hidden','true');
      const typed=document.createElement('span'),scrambled=document.createElement('span');
      scrambled.style.opacity='.52';visual.append(typed,scrambled);
      shell.append(reserve,visual);line.element.replaceChildren(shell);
      line.typed=typed;line.scrambled=scrambled;line.characters=[...line.original];
    }
    const began=performance.now();
    const tick=now=>{
      const elapsed=now-began;
      tunePortrait(Math.min(.18,elapsed/2130*.18));
      lines.forEach(line=>{line.scrambled.textContent=line.characters.map(char=>/[A-Za-z0-9]/.test(char)?random():char).join('');});
      if(elapsed<2130){requestAnimationFrame(tick);return;}
      let nextLineAt=0;
      for(const line of lines){
        line.typeStart=nextLineAt;
        nextLineAt+=line.characters.length*37.5+60;
      }
      const lastLine=lines.at(-1);
      const portraitEndsAt=Math.max(1,lastLine.typeStart+(lastLine.characters.length-1)*37.5-160);
      const typingBegan=now;
      const typeTick=typingNow=>{
        const typingElapsed=typingNow-typingBegan;
        let finished=true;
        tunePortrait(.18+.82*Math.max(0,typingElapsed/portraitEndsAt));
        for(const line of lines){
          const count=Math.max(0,Math.min(line.characters.length,
            Math.floor((typingElapsed-line.typeStart)/37.5)+1));
          line.typed.textContent=line.characters.slice(0,count).join('');
          line.scrambled.textContent=line.characters.slice(count).map(char=>/[A-Za-z0-9]/.test(char)?random():char).join('');
          if(count<line.characters.length)finished=false;
        }
        if(finished){
          for(const line of lines)line.element.textContent=line.original;
          finishPortrait();
        }
        else requestAnimationFrame(typeTick);
      };
      requestAnimationFrame(typeTick);
    };
    requestAnimationFrame(tick);
  };
  if(!('IntersectionObserver' in window)){play();return;}
  const observer=new IntersectionObserver(entries=>{
    if(entries.some(entry=>entry.isIntersecting)){
      observer.disconnect();play();
    }
  },{threshold:.25});
  observer.observe(title);
}
