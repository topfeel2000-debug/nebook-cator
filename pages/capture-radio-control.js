export function initCaptureRadioControl(button,{onCapture,onRadio,holdMs=600}){
  let timer=0,pointer=null,startX=0,startY=0,longPressed=false,suppressCaptureUntil=0;
  const clearPress=()=>{clearTimeout(timer);timer=0;pointer=null;button.classList.remove('holding');};
  button.addEventListener('pointerdown',event=>{
    if(event.pointerType==='mouse'&&event.button!==0)return;
    clearPress();pointer=event.pointerId;startX=event.clientX;startY=event.clientY;longPressed=false;
    button.classList.add('holding');
    timer=setTimeout(()=>{
      if(pointer!==event.pointerId)return;
      timer=0;longPressed=true;button.classList.remove('holding');onRadio();
    },holdMs);
  });
  button.addEventListener('pointermove',event=>{
    if(event.pointerId===pointer&&Math.hypot(event.clientX-startX,event.clientY-startY)>12)clearPress();
  });
  button.addEventListener('pointerup',event=>{
    if(event.pointerId!==pointer)return;
    if(longPressed)suppressCaptureUntil=performance.now()+650;
    clearPress();
  });
  button.addEventListener('pointercancel',()=>{if(longPressed)suppressCaptureUntil=performance.now()+650;clearPress();});
  button.addEventListener('pointerleave',event=>{if(event.pointerType==='mouse'&&!longPressed)clearPress();});
  button.addEventListener('contextmenu',event=>event.preventDefault());
  button.addEventListener('click',event=>{
    if(performance.now()<suppressCaptureUntil){event.preventDefault();return;}
    if(event.shiftKey){event.preventDefault();onRadio();return;}
    onCapture();
  });
}
