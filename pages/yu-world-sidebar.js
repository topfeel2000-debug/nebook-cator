const panel=document.getElementById('worldSidebar');
const workspace=document.querySelector('.workspace');
const handle=document.getElementById('worldSidebarHandle');
const content=document.getElementById('worldSidebarContent');

if(panel&&workspace&&handle&&content){
  const phone = window.matchMedia('(max-width:760px)');
  const compact=window.matchMedia('(max-width:1100px)');
  const maxWidth=()=>Math.min(320,window.innerWidth-24);
  const minWidth=12;
  let currentWidth=minWidth;
  let drag=null,resizeFrame=0;
  const notifyResize=()=>{
    // Compact layouts overlay the canvas, so opening them must not reset its view.
    if(compact.matches)return;
    if(resizeFrame)return;
    resizeFrame=requestAnimationFrame(()=>{resizeFrame=0;window.dispatchEvent(new Event('resize'));});
  };
  const setWidth=value=>{
    const wasCollapsed = currentWidth <= minWidth + 2;
    currentWidth=Math.max(minWidth,Math.min(maxWidth(),value));
    const collapsed=currentWidth<=minWidth+2;
    workspace.style.setProperty('--world-sidebar-width',`${currentWidth}px`);
    panel.classList.toggle('is-collapsed',collapsed);
    if (collapsed && content.contains(document.activeElement)) handle.focus();
    content.hidden = collapsed;
    content.inert = collapsed;
    if (phone.matches && wasCollapsed && !collapsed) {
      window.dispatchEvent(new Event('nebookator:mobile-world-open'));
    }
    const label = `3D YU World ${collapsed ? '펼치기' : '접기'}`;
    handle.setAttribute('aria-valuemax', String(maxWidth()));
    handle.setAttribute('aria-valuenow', String(collapsed ? minWidth : Math.round(currentWidth)));
    handle.setAttribute('aria-label', label);
    handle.title = `${label} · 가장자리를 끌어 조절`;
    notifyResize();
  };
  const toggle = () => setWidth(currentWidth > minWidth + 2 ? minWidth : maxWidth());
  handle.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    event.preventDefault();
    handle.setPointerCapture(event.pointerId);
    drag = {id: event.pointerId, x: event.clientX, width: currentWidth, distance: 0};
    document.body.classList.add('world-sidebar-dragging');
  });
  handle.addEventListener('pointermove', event => {
    if (!drag || drag.id !== event.pointerId) return;
    drag.distance = Math.max(drag.distance, Math.abs(event.clientX - drag.x));
    setWidth(drag.width + drag.x - event.clientX);
  });
  handle.addEventListener('pointerup', event => {
    if (!drag || drag.id !== event.pointerId) return;
    const tap = drag.distance < 4;
    drag = null;
    document.body.classList.remove('world-sidebar-dragging');
    if (tap) toggle();
    else setWidth(currentWidth < maxWidth() * .52 ? minWidth : maxWidth());
  });
  const cancel = event => {
    if (!drag || drag.id !== event.pointerId) return;
    const width = drag.width;
    drag = null;
    document.body.classList.remove('world-sidebar-dragging');
    setWidth(width);
  };
  handle.addEventListener('pointercancel', cancel);
  handle.addEventListener('lostpointercapture', cancel);
  handle.addEventListener('keydown', event => {
    if (!['Enter', ' ', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'Escape'].includes(event.key)) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.key === 'Enter' || event.key === ' ') toggle();
    else if (['ArrowRight', 'Home', 'Escape'].includes(event.key)) setWidth(minWidth);
    else setWidth(maxWidth());
  });
  // Reading the list with arrow keys must not move the 3D character.
  panel.addEventListener('keydown',event=>{event.stopPropagation();if(event.key==='Escape'){event.preventDefault();setWidth(minWidth);}});
  window.addEventListener('nebookator:mobile-notice-open', () => {
    if (phone.matches && currentWidth > minWidth + 2) setWidth(minWidth);
  });
  compact.addEventListener('change',()=>setWidth(currentWidth<=minWidth+2?minWidth:maxWidth()));
  window.addEventListener('resize',()=>{if(currentWidth>maxWidth())setWidth(maxWidth());});
  workspace.addEventListener('transitionend',event=>{if(event.propertyName==='grid-template-columns')notifyResize();});
  panel.addEventListener('transitionend',event=>{if(event.propertyName==='width')notifyResize();});
  setWidth(currentWidth);
}
