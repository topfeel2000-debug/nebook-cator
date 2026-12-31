// Small spine sticker based on the physical 300-class label: red top rule,
// warm white middle, and a red classification block with white numerals.
export function createCallNumberLabelMaterials(THREE){
  const canvas=document.createElement('canvas');
  canvas.width=128;canvas.height=256;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#ffffff';ctx.fillRect(0,0,128,256);
  ctx.fillStyle='#b82943';ctx.fillRect(0,0,128,20);
  ctx.fillStyle='#b82943';ctx.fillRect(0,173,128,83);
  ctx.fillStyle='#ffffff';ctx.font='bold 55px Georgia, serif';
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('300',64,212);
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.anisotropy=8;
  const white=new THREE.MeshBasicMaterial({color:0xffffff});
  const printed=new THREE.MeshBasicMaterial({map:texture});
  // BoxGeometry material order: right, left, top, bottom, front, back.
  return [white,white,white,white,printed,white];
}
