// Indoor ceiling for free exploration. Lights form one continuous north–south
// lattice, independent of shelf ends and the cross aisles between rows.
export const FREE_CEILING_HEIGHT = 3.3;
export function createFreeCeiling(THREE, grid, entities) {
  const group = new THREE.Group();
  group.name = '자유탐색 자료실 천장';
  // The existing pillars finish at 3.3 m; the ceiling meets their tops.
  const ceilingY = FREE_CEILING_HEIGHT;
  group.userData.ceilingY = ceilingY;
  const panel = new THREE.MeshStandardMaterial({
    // Halfway from the former cool white toward the floor tile's warm average.
    color: 0xe9e5da, roughness: .96, metalness: 0, side: THREE.DoubleSide,
  });
  const seam = new THREE.LineBasicMaterial({ color: 0xd1cec3, transparent: true, opacity: .68 });
  const housing = new THREE.MeshStandardMaterial({ color: 0xd9dfe0, roughness: .72 });
  const diffuser = new THREE.MeshStandardMaterial({
    color: 0xf7fbff, emissive: 0xe9f5ff, emissiveIntensity: 1.65,
    roughness: .48, metalness: 0,
  });
  const main = new THREE.Mesh(
    new THREE.BoxGeometry(grid.widthMeters, .08, grid.depthMeters), panel,
  );
  main.name = '자료실 전체 천장판';
  main.position.y = ceilingY + .04;
  group.add(main);

  // A restrained 60 cm acoustic-panel grid on the visible underside.
  const lines = [];
  const xMin = -grid.widthMeters / 2, zMin = -grid.depthMeters / 2;
  for (let x = xMin + .6; x < -xMin - .04; x += .6)
    lines.push(x, ceilingY - .002, zMin, x, ceilingY - .002, -zMin);
  for (let z = zMin + .6; z < -zMin - .04; z += .6)
    lines.push(xMin, ceilingY - .002, z, -xMin, ceilingY - .002, z);
  const seamGeometry = new THREE.BufferGeometry();
  seamGeometry.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3));
  const seams = new THREE.LineSegments(seamGeometry, seam);
  seams.name = '천장 패널 이음선';
  group.add(seams);

  // The northeast projecting passage sits outside the rectangular floor.
  const annex = entities.find(e => e.id === 'F-NE-ANNEX-FLOOR');
  if (annex) {
    const extension = new THREE.Mesh(
      new THREE.BoxGeometry(annex.length, .08, annex.width), panel,
    );
    extension.name = '북동쪽 돌출 통로 천장';
    extension.position.set(
      (annex.cx - grid.columns / 2) * grid.widthMeters / grid.columns,
      ceilingY + .04,
      (annex.cy - grid.rows / 2) * grid.depthMeters / grid.rows,
    );
    group.add(extension);
  }

  // Both the housing height and the visible bezel are half their old size.
  const frameGeometry = new THREE.BoxGeometry(.188, .0135, 1.294);
  const lensGeometry = new THREE.BoxGeometry(.155, .007, 1.26);
  const fixturePositions = [];
  const entranceDownlights = [];
  const entranceDoor = entities.find(e => e.id === 'G-04' && e.kind === 'automaticDoor');
  const entranceSign = entities.find(e => e.id === 'G-04-SIGN' && e.kind === 'entranceSign');
  const doorX = entranceDoor
    ? (entranceDoor.cx - grid.columns / 2) * grid.widthMeters / grid.columns : 0;
  const doorZ = entranceDoor
    ? (entranceDoor.cy - grid.rows / 2) * grid.depthMeters / grid.rows : 0;
  const signX = entranceSign
    ? (entranceSign.cx - grid.columns / 2) * grid.widthMeters / grid.columns : 0;
  const signZ = entranceSign
    ? (entranceSign.cy - grid.rows / 2) * grid.depthMeters / grid.rows : 0;
  const xMargin = .75, zMargin = .88;
  const xCount = Math.round((grid.widthMeters - 2 * xMargin) / 1.5) + 1;
  const zCount = Math.round((grid.depthMeters - 2 * zMargin) / 2.16) + 1;
  const xStep = (grid.widthMeters - 2 * xMargin) / (xCount - 1);
  const zStep = (grid.depthMeters - 2 * zMargin) / (zCount - 1);
  const annexX = annex ? (annex.cx - grid.columns / 2) * grid.widthMeters / grid.columns : 0;
  const annexZ = annex ? (annex.cy - grid.rows / 2) * grid.depthMeters / grid.rows : 0;
  const maxX = annex ? Math.max(-xMin - xMargin, annexX + annex.length / 2 - .1) : -xMin - xMargin;
  for (let i = 0; xMin + xMargin + i * xStep <= maxX + 1e-6; i++) {
    const x = xMin + xMargin + i * xStep;
    for (let j = 0; j < zCount; j++) {
      const z = zMin + zMargin + j * zStep;
      const insideMain = i < xCount;
      const insideAnnex = annex && Math.abs(x - annexX) <= annex.length / 2 - .1
        && Math.abs(z - annexZ) <= annex.width / 2 - .7;
      if (!insideMain && !insideAnnex) continue;
      // Remove the six rectangular panels under the south vestibule ceiling.
      // Its round replacements are positioned from the rectangle itself,
      // independently of the library's rectangular light lattice.
      const outsideEntrance = entranceDoor && insideMain && z > doorZ + .35
        && Math.abs(x - doorX) < entranceDoor.length / 2;
      // The row immediately behind the entrance sign contains three long LEDs.
      // Their lenses visually cut into the sign, so omit exactly that row.
      const behindSign = entranceSign && insideMain
        && Math.abs(x - signX) < entranceSign.length / 2
        && Math.abs(z - signZ) < 1;
      if (!outsideEntrance && !behindSign) fixturePositions.push({ x, z });
    }
  }
  if (entranceDoor) {
    const vestibuleDepth = -zMin - doorZ;
    const rowInset = .05 / vestibuleDepth;
    for (let column = -1; column <= 1; column++) {
      for (const rowFraction of [.2 + rowInset, .8 - rowInset]) {
        entranceDownlights.push({
          x: doorX + column * entranceDoor.length / 3,
          z: doorZ + rowFraction * vestibuleDepth,
        });
      }
    }
  }
  // Two draw calls for every aisle light, rather than one draw call per panel.
  const frames = new THREE.InstancedMesh(frameGeometry, housing, fixturePositions.length);
  const lenses = new THREE.InstancedMesh(lensGeometry, diffuser, fixturePositions.length);
  frames.name = '남북 방향 직사각형 LED 테두리';
  lenses.name = '남북 방향 LED 발광면';
  const dummy = new THREE.Object3D();
  fixturePositions.forEach(({ x, z }, i) => {
    dummy.position.set(x, ceilingY - .00675, z);
    dummy.updateMatrix();
    frames.setMatrixAt(i, dummy.matrix);
    dummy.position.y = ceilingY - .015;
    dummy.updateMatrix();
    lenses.setMatrixAt(i, dummy.matrix);
  });
  frames.instanceMatrix.needsUpdate = true;
  lenses.instanceMatrix.needsUpdate = true;
  frames.computeBoundingSphere();
  lenses.computeBoundingSphere();
  group.userData.ledCount = fixturePositions.length;
  group.add(frames, lenses);

  // A diffuse wash on the ceiling reads as an illuminated fixture without
  // bringing back the sharply bounded, shaded outer circle.
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = glowCanvas.height = 128;
  const glowContext = glowCanvas.getContext('2d');
  const glowGradient = glowContext.createRadialGradient(64, 64, 15, 64, 64, 64);
  glowGradient.addColorStop(0, 'rgba(255,255,246,0.40)');
  glowGradient.addColorStop(.42, 'rgba(255,252,225,0.15)');
  glowGradient.addColorStop(1, 'rgba(255,250,221,0)');
  glowContext.fillStyle = glowGradient;
  glowContext.fillRect(0, 0, 128, 128);
  const glowTexture = new THREE.CanvasTexture(glowCanvas);
  group.userData.entranceGlowTexture = glowTexture;
  const downlightParts = [
    { name: '자동문 밖 원형 매립등 천장 빛 번짐',
      geometry: new THREE.CircleGeometry(.198, 32), offset: -.004,
      material: new THREE.MeshBasicMaterial({ map: glowTexture, transparent: true,
        depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide }) },
    { name: '자동문 밖 원형 매립등 은색 테두리',
      geometry: new THREE.RingGeometry(.1044, .1332, 32),
      material: new THREE.MeshStandardMaterial({ color: 0xe4e8e7, metalness: .4, roughness: .4, side: THREE.DoubleSide }) },
    { name: '자동문 밖 원형 매립등 발광면',
      geometry: new THREE.CircleGeometry(.1044, 32),
      material: new THREE.MeshBasicMaterial({ color: 0xfff9eb, toneMapped: false, side: THREE.DoubleSide }) },
  ];
  for (const part of downlightParts) {
    part.geometry.rotateX(Math.PI / 2);
    const instances = new THREE.InstancedMesh(part.geometry, part.material, entranceDownlights.length);
    instances.name = part.name;
    entranceDownlights.forEach(({ x, z }, i) => {
      dummy.position.set(x, ceilingY + (part.offset ?? -.006), z);
      dummy.updateMatrix();
      instances.setMatrixAt(i, dummy.matrix);
    });
    instances.instanceMatrix.needsUpdate = true;
    instances.computeBoundingSphere();
    group.add(instances);
  }
  // Let the six fixtures brighten nearby surfaces as well as their lenses.
  // The short range and disabled shadows keep the extra lights inexpensive.
  entranceDownlights.forEach(({ x, z }, i) => {
    const light = new THREE.PointLight(0xfff6de, 1.2, 2.8, 2);
    light.name = `자동문 밖 매립등 조명 ${i + 1}`;
    light.position.set(x, ceilingY - .24, z);
    group.add(light);
  });
  group.userData.entranceDownlightCount = entranceDownlights.length;
  return group;
}
