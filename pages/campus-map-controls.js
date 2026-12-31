// A map-style compass and scale for the administrator's building tour.
// The floor-plan axes are rotated 18 degrees from true north/east.
export function createCampusMapControls(viewport, camera, controls, THREE) {
  const panel = viewport.querySelector('.campus-map-hud') || document.createElement('div');
  panel.className = 'campus-map-hud';
  panel.setAttribute('role', 'group');
  panel.setAttribute('aria-label', '실제 방위와 거리');
  panel.innerHTML = `
    <div class="campus-compass" aria-label="실제 방위">
      <div class="campus-compass-face" aria-hidden="true">
        <span class="campus-compass-center"></span>
        <span data-direction="N">북</span><span data-direction="E">동</span>
        <span data-direction="S">남</span><span data-direction="W">서</span>
      </div>
      <span class="campus-compass-basis">실제 방위</span>
    </div>
    <div class="campus-scale" aria-label="화면 중앙 기준 거리 눈금">
      <span class="campus-scale-label">—</span>
      <span class="campus-scale-bar"></span>
    </div>`;
  if (!panel.isConnected) viewport.appendChild(panel);

  const labels = {
    N: panel.querySelector('[data-direction="N"]'),
    E: panel.querySelector('[data-direction="E"]'),
    S: panel.querySelector('[data-direction="S"]'),
    W: panel.querySelector('[data-direction="W"]'),
  };
  const scaleLabel = panel.querySelector('.campus-scale-label');
  const scaleBar = panel.querySelector('.campus-scale-bar');
  const right = new THREE.Vector3(), up = new THREE.Vector3();
  const angle=THREE.MathUtils.degToRad(18);
  const north=new THREE.Vector3(Math.cos(angle),0,-Math.sin(angle));
  const east=new THREE.Vector3(Math.sin(angle),0,Math.cos(angle));
  const basis={N:north,E:east,S:north.clone().negate(),W:east.clone().negate()};
  const anchor = new THREE.Vector3(), projected = new THREE.Vector3();

  function update() {
    const width = viewport.clientWidth, height = viewport.clientHeight;
    if (!width || !height || camera.position.distanceTo(controls.target) < .1) return;
    camera.updateMatrixWorld();
    right.setFromMatrixColumn(camera.matrixWorld,0);
    up.setFromMatrixColumn(camera.matrixWorld,1);
    for (const [name, axis] of Object.entries(basis)) {
      const dx = axis.dot(right), dy = -axis.dot(up), length = Math.hypot(dx,dy);
      if (length < 1e-5) continue;
      labels[name].style.left = `${30 + dx / length * 21}px`;
      labels[name].style.top = `${30 + dy / length * 21}px`;
    }

    anchor.copy(controls.target).setY(0);
    const onScreen = anchor.clone().project(camera);
    const horizontal = right.clone().setY(0).normalize();
    projected.copy(anchor).addScaledVector(horizontal,10).project(camera);
    const pixelsPerMetre = Math.abs(projected.x - onScreen.x) * width / 20;
    if (!Number.isFinite(pixelsPerMetre) || pixelsPerMetre <= 0) return;
    const wanted = 118 / pixelsPerMetre;
    const power = 10 ** Math.floor(Math.log10(wanted));
    const distance = [1,2,5,10].filter(step => step * power <= wanted).at(-1) * power;
    const metres = distance || power;
    const display = metres >= 1000 ? `${metres / 1000} km` : `${Number(metres.toFixed(2))} m`;
    scaleBar.style.width = `${Math.round(metres * pixelsPerMetre)}px`;
    scaleLabel.textContent = display;
    panel.setAttribute('aria-label', `실제 방위와 거리 눈금 ${display}`);
  }
  controls.addEventListener('change',update);
  window.addEventListener('resize',update);
  update();
  return {update};
}
