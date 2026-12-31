// Shared by both overviews: a readable screen-space badge linked to the shelf.
import { t } from './language.js?v=20261102-language-fixes-v1';

const css=`
.book-location-overlay{position:absolute;inset:0;pointer-events:none;z-index:2;overflow:hidden}
.book-location-leader{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.book-location-leader line{stroke:#ff9e66;stroke-width:2.25;stroke-linecap:round;filter:drop-shadow(0 1px 2px #21212440)}
.book-location-leader circle{fill:#ff6f0f;stroke:#fff5f0;stroke-width:2.25}
.book-location-badge{box-sizing:border-box;position:absolute;left:0;top:0;width:138px;max-width:calc(100% - 24px);padding:9px 10.5px;background:#ff6f0f;color:#fff;border:1.5px solid #fff5f0;border-radius:7.5px;box-shadow:0 3px 10px #21212426,0 0 0 1px #ffffffd9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI','Malgun Gothic',sans-serif;text-align:left;will-change:transform}
.book-location-badge-head{display:flex;align-items:center;gap:6px;font-size:10.5px;font-weight:700;letter-spacing:.15px;color:#fff5f0}
.book-location-badge-icon{display:grid;place-items:center;flex:none;width:21px;height:21px;background:#fff5f0;border-radius:6px;color:#b84b18}
.book-location-badge-icon svg{width:15px;height:15px}
.book-location-badge-name{display:block;margin-top:4.5px;font-size:15px;line-height:1.25;font-weight:700;overflow-wrap:anywhere;letter-spacing:-.3px;color:#fff}
.book-location-badge-offscreen{display:none;margin-left:auto;font-size:10.5px;color:#fff5f0;font-weight:400}
.book-location-badge[data-offscreen=true] .book-location-badge-offscreen{display:inline}
@media(max-width:760px){.book-location-badge{width:138px}}
`;
const intersects=(a,b)=>a.x<b.x+b.width&&a.x+a.width>b.x&&a.y<b.y+b.height&&a.y+a.height>b.y;

export function placeLocationBadge(anchor,size,viewport,avoid,previous){
  const margin=12,w=Math.min(size.width,viewport.width-margin*2),h=size.height;
  const clamp=(x,y)=>({x:Math.max(margin,Math.min(viewport.width-w-margin,x)),y:Math.max(margin,Math.min(viewport.height-h-margin,y)),width:w,height:h});
  const candidates=[clamp(anchor.x-w/2,anchor.y-h-25),clamp(anchor.x+28,anchor.y-h/2),clamp(anchor.x-w-28,anchor.y-h/2),clamp(anchor.x-w/2,anchor.y+25)];
  if(avoid)candidates.push(clamp(avoid.x-w-18,anchor.y-h/2),clamp(avoid.x+avoid.width+18,anchor.y-h/2),clamp(anchor.x-w/2,avoid.y-h-18),clamp(anchor.x-w/2,avoid.y+avoid.height+18));
  for(const x of [margin,(viewport.width-w)/2,viewport.width-w-margin])for(const y of [100,(viewport.height-h)/2,viewport.height-h-65])candidates.push(clamp(x,y));
  // Keep clear of the toolbar as well as the character silhouette.
  const toolbar={x:0,y:0,width:viewport.width,height:92};
  const available=candidates.filter(rect=>!intersects(rect,toolbar)&&(!avoid||!intersects(rect,avoid)));
  const choices=available.length?available:candidates;
  const score=rect=>Math.hypot(rect.x+w/2-anchor.x,rect.y+h/2-anchor.y)
    +(previous?Math.hypot(rect.x-previous.x,rect.y-previous.y)*.35:0);
  choices.sort((a,b)=>score(a)-score(b));
  return choices[0];
}

export function createBookLocationSign(THREE,scene,camera,point,shelf,shelfObject,getCharacter,locationLabel){
  if(!document.getElementById('bookLocationSignStyles')){const style=document.createElement('style');style.id='bookLocationSignStyles';style.textContent=css;document.head.appendChild(style);}
  const host=document.getElementById('viewport'),overlay=document.createElement('div');overlay.className='book-location-overlay';
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.classList.add('book-location-leader');svg.setAttribute('aria-hidden','true');
  const line=document.createElementNS(svg.namespaceURI,'line'),dot=document.createElementNS(svg.namespaceURI,'circle');dot.setAttribute('r','4.5');svg.append(line,dot);
  const label=locationLabel||shelf.name;
  const badge=document.createElement('div');badge.className='book-location-badge';badge.setAttribute('role','status');
  const heading=document.createElement('div');heading.className='book-location-badge-head';
  const icon=document.createElement('span');icon.className='book-location-badge-icon';icon.setAttribute('aria-hidden','true');icon.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 4h6a4 4 0 0 1 3 1.5A4 4 0 0 1 15 4h6v15h-6a4 4 0 0 0-3 1.5A4 4 0 0 0 9 19H3z"/><path d="M12 6v14"/></svg>';
  const headingText=document.createElement('span'),offscreenText=document.createElement('span');offscreenText.className='book-location-badge-offscreen';
  heading.append(icon,headingText,offscreenText);
  const name=document.createElement('strong');name.className='book-location-badge-name';name.textContent=label;badge.append(heading,name);overlay.append(svg,badge);host.appendChild(overlay);
  function updateLanguage(){headingText.textContent=t('bookLocationBadge');offscreenText.textContent=t('offscreen');badge.setAttribute('aria-label',`${t('bookLocationBadge')}: ${label}`);}
  updateLanguage();window.addEventListener('nebookator-language-change',updateLanguage);
  const root=new THREE.Group();root.position.set(point.x,0,point.z);scene.add(root);
  // A flat arrival target reads as part of the floor instead of a tiny cone.
  const markerMaterial=new THREE.MeshBasicMaterial({color:0xe08a45,side:THREE.DoubleSide,depthWrite:false});
  const ring=new THREE.Mesh(new THREE.RingGeometry(.16,.21,36),markerMaterial);ring.rotation.x=-Math.PI/2;ring.position.y=.018;root.add(ring);
  const center=new THREE.Mesh(new THREE.CircleGeometry(.042,24),markerMaterial);center.rotation.x=-Math.PI/2;center.position.y=.019;root.add(center);
  const anchor=new THREE.Vector3(),projected=new THREE.Vector3(),foot=new THREE.Vector3(),head=new THREE.Vector3();
  const badgeSize={width:badge.offsetWidth||138,height:badge.offsetHeight||66};
  let badgePosition=null,lastUpdate=performance.now();
  function update(){
    const width=host.clientWidth,height=host.clientHeight;if(!width||!height)return;
    camera.updateMatrixWorld(true);
    // The leader dot marks the roof surface, just above it to avoid z-fighting.
    anchor.set(0,(shelf.height||2.38)+.006,0);
    if(shelfObject)shelfObject.localToWorld(anchor);else anchor.add(root.position);
    projected.copy(anchor).project(camera);
    const offscreen=projected.z<-1||projected.z>1||Math.abs(projected.x)>1||Math.abs(projected.y)>1;
    const screen={x:(projected.x+1)*width/2,y:(1-projected.y)*height/2};
    screen.x=Math.max(12,Math.min(width-12,screen.x));screen.y=Math.max(58,Math.min(height-12,screen.y));
    let avoid=null;const character=getCharacter();
    if(character&&character.visible&&character.parent){
      const minY=character.userData.sourceMinY||0,sourceHeight=character.userData.sourceHeight||1.9;
      character.localToWorld(foot.set(0,minY,0));character.localToWorld(head.set(0,minY+sourceHeight,0));
      foot.project(camera);head.project(camera);
      if(foot.z>=-1&&foot.z<=1&&head.z>=-1&&head.z<=1){
        const centerX=(1+(foot.x+head.x)/2)*width/2,topY=(1-Math.max(foot.y,head.y))*height/2;
        const bodyHeight=Math.abs(foot.y-head.y)*height/2,bodyWidth=Math.max(32,bodyHeight*.45);
        avoid={x:centerX-bodyWidth/2-12,y:topY-12,width:bodyWidth+24,height:bodyHeight+24};
      }
    }
    const rect=placeLocationBadge(screen,badgeSize,{width,height},avoid,badgePosition);
    const now=performance.now(),elapsed=Math.min(.25,Math.max(0,(now-lastUpdate)/1000));lastUpdate=now;
    if(!badgePosition)badgePosition={x:rect.x,y:rect.y};
    else{const blend=1-Math.exp(-elapsed/.16);badgePosition.x+=(rect.x-badgePosition.x)*blend;badgePosition.y+=(rect.y-badgePosition.y)*blend;}
    badgePosition.x=Math.max(12,Math.min(width-rect.width-12,badgePosition.x));
    badgePosition.y=Math.max(12,Math.min(height-rect.height-12,badgePosition.y));
    badge.style.transform=`translate3d(${badgePosition.x.toFixed(1)}px,${badgePosition.y.toFixed(1)}px,0)`;badge.dataset.offscreen=String(offscreen);
    const endX=Math.max(badgePosition.x,Math.min(badgePosition.x+rect.width,screen.x)),endY=Math.max(badgePosition.y,Math.min(badgePosition.y+rect.height,screen.y));
    line.setAttribute('x1',String(endX));line.setAttribute('y1',String(endY));line.setAttribute('x2',String(screen.x));line.setAttribute('y2',String(screen.y));dot.setAttribute('cx',String(screen.x));dot.setAttribute('cy',String(screen.y));svg.style.display=offscreen?'none':'';
  }
  root.userData.locationSign={update,hideFloorMarker:()=>{ring.visible=false;center.visible=false;},dispose:()=>{window.removeEventListener('nebookator-language-change',updateLanguage);overlay.remove();}};update();return root;
}
