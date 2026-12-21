import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.188.0/build/three.module.js';

const palette = {
  iron: 0x78838d,
  ironDark: 0x46525d,
  copper: 0xc97838,
  copperLight: 0xe7a45e,
  steel: 0xaab5bd,
  north: 0xc84f49,
  south: 0x4777b5,
  carbon: 0x282d31,
  mica: 0xe8d8a4,
  flux: 0x377ee0,
  current: 0xe07024,
  armature: 0x8e72ce,
  resultant: 0x26986a
};

const $ = id => document.getElementById(id);
const sceneStyles = document.createElement('style');
sceneStyles.textContent = `
.dc3d-canvas{display:block;width:100%;height:clamp(270px,56vw,var(--dc3d-max-height));border-radius:8px;background:#f1f4f6;cursor:grab;touch-action:pan-y}
.dc3d-canvas:active{cursor:grabbing}
.dc3d-canvas:focus-visible{outline:3px solid #2367c9;outline-offset:2px}
`;
document.head.appendChild(sceneStyles);
const material = (color, metalness = 0.35, roughness = 0.42) =>
  new THREE.MeshStandardMaterial({ color, metalness, roughness });

function part(root, name, explode = [0, 0, 0]) {
  const group = new THREE.Group();
  group.userData.part = name;
  group.userData.explode = new THREE.Vector3(...explode);
  root.add(group);
  return group;
}

function mesh(parent, geometry, color, name, options = {}) {
  const object = new THREE.Mesh(geometry, material(color, options.metalness, options.roughness));
  object.userData.part = name;
  object.castShadow = true;
  object.receiveShadow = true;
  parent.add(object);
  return object;
}

function cylinderOnX(parent, radius, length, color, name, x = 0, segments = 48) {
  const object = mesh(parent, new THREE.CylinderGeometry(radius, radius, length, segments), color, name);
  object.rotation.z = Math.PI / 2;
  object.position.x = x;
  return object;
}

function torusOnX(parent, radius, tube, color, name, x = 0, arc = Math.PI * 2) {
  const object = mesh(parent, new THREE.TorusGeometry(radius, tube, 10, 48, arc), color, name);
  object.rotation.y = Math.PI / 2;
  object.position.x = x;
  return object;
}

function createGenerator(root, exploded = false) {
  const groups = {};
  const makePart = (name, offset) => (groups[name] = part(root, name, exploded ? offset : [0, 0, 0]));

  const yoke = makePart('yoke', [0, 0, 0]);
  const shellStart = Math.PI * 11 / 12;
  const shellArc = Math.PI * 7 / 6;
  const shellOuter = new THREE.CylinderGeometry(1.67, 1.67, 2.9, 64, 1, true, shellStart, shellArc);
  shellOuter.rotateZ(Math.PI / 2);
  mesh(yoke, shellOuter, palette.iron, 'yoke');
  const shellInner = new THREE.CylinderGeometry(1.43, 1.43, 2.9, 64, 1, true, shellStart, shellArc);
  shellInner.rotateZ(Math.PI / 2);
  const innerWall = mesh(yoke, shellInner, palette.ironDark, 'yoke');
  innerWall.material.side = THREE.BackSide;
  innerWall.material.needsUpdate = true;
  for (const angle of [shellStart, shellStart + shellArc]) {
    const edge = mesh(yoke, new THREE.BoxGeometry(2.9, 0.24, 0.1), palette.ironDark, 'yoke');
    edge.position.set(0, 1.55 * Math.cos(angle), 1.55 * Math.sin(angle));
    edge.rotation.x = angle;
  }

  const poles = makePart('poles', [0, 0.35, 0]);
  const field = makePart('field', [0, 0.72, 0]);
  for (let index = 0; index < 4; index += 1) {
    const angle = index * Math.PI / 2;
    const poleName = index % 2 ? 'pole-s' : 'pole-n';
    const pole = new THREE.Group();
    pole.position.set(0, 1.27 * Math.cos(angle), 1.27 * Math.sin(angle));
    pole.rotation.x = angle;
    poles.add(pole);
    mesh(pole, new THREE.BoxGeometry(0.94, 0.52, 0.46), palette.iron, poleName);
    mesh(pole, new THREE.BoxGeometry(1.02, 0.2, 0.7), palette.steel, index % 2 ? 'shoe-s' : 'shoe-n').position.y = -0.32;
    mesh(pole, new THREE.BoxGeometry(0.9, 0.035, 0.62), index % 2 ? palette.south : palette.north, poleName).position.y = -0.43;

    const coil = new THREE.Group();
    coil.position.copy(pole.position);
    coil.rotation.x = angle;
    field.add(coil);
    for (let turn = 0; turn < 5; turn += 1) {
      const winding = mesh(coil, new THREE.TorusGeometry(0.31, 0.035, 8, 32), palette.copper, 'field');
      winding.rotation.x = Math.PI / 2;
      winding.position.y = -0.12 + turn * 0.085;
    }
  }

  const interpoles = makePart('inter', [0, -0.28, 0]);
  for (let index = 0; index < 4; index += 1) {
    const angle = Math.PI / 4 + index * Math.PI / 2;
    const interpoleName = index % 2 ? 'iS' : 'iN';
    const core = new THREE.Group();
    core.position.set(0, 1.32 * Math.cos(angle), 1.32 * Math.sin(angle));
    core.rotation.x = angle;
    interpoles.add(core);
    mesh(core, new THREE.BoxGeometry(0.68, 0.34, 0.3), palette.ironDark, interpoleName);
    mesh(core, new THREE.BoxGeometry(0.75, 0.12, 0.4), palette.steel, interpoleName).position.y = -0.2;
    for (let turn = 0; turn < 3; turn += 1) {
      const winding = mesh(core, new THREE.TorusGeometry(0.2, 0.027, 8, 24), palette.copperLight, 'icoil');
      winding.rotation.x = Math.PI / 2;
      winding.position.y = -0.06 + turn * 0.08;
    }
  }

  const shields = makePart('shield', [1.25, 0, 0]);
  const bearings = makePart('bearing', [0.2, 0, 0]);
  for (const x of [-1.4, 1.4]) {
    torusOnX(shields, 1.48, 0.075, palette.ironDark, 'shield', x);
    for (let spoke = 0; spoke < 8; spoke += 1) {
      const angle = spoke * Math.PI / 4;
      const rib = mesh(shields, new THREE.BoxGeometry(0.12, 0.95, 0.12), palette.steel, 'shield');
      rib.position.set(x, 0.88 * Math.cos(angle), 0.88 * Math.sin(angle));
      rib.rotation.x = angle;
    }
    torusOnX(bearings, 0.34, 0.085, palette.steel, 'bearing', x);
    torusOnX(bearings, 0.2, 0.05, palette.ironDark, 'bearing', x * 1.02);
  }

  const feet = makePart('foot', [0, -0.35, 0]);
  for (const x of [-0.95, 0.95]) {
    const foot = mesh(feet, new THREE.BoxGeometry(0.42, 0.58, 0.75), palette.ironDark, 'foot');
    foot.position.set(x, -1.62, 0);
    const pad = mesh(feet, new THREE.BoxGeometry(0.72, 0.12, 1.05), palette.steel, 'foot');
    pad.position.set(x, -1.96, 0);
  }
  const terminals = makePart('terminal', [0, 0.35, 0]);
  const terminalBox = mesh(terminals, new THREE.BoxGeometry(0.8, 0.32, 0.55), palette.ironDark, 'tbox');
  terminalBox.position.set(0.15, 1.72, 0);
  for (let terminal = 0; terminal < 4; terminal += 1) {
    const name = ['A1', 'A2', 'F1', 'F2'][terminal];
    const post = mesh(terminals, new THREE.CylinderGeometry(0.065, 0.065, 0.14, 16), palette.copperLight, name);
    post.position.set(-0.1 + terminal * 0.17, 1.93, 0.08);
  }

  const rotor = new THREE.Group();
  root.add(rotor);
  rotor.userData.spin = true;
  const core = makePart('core', [0, 0, 0]);
  rotor.add(core);
  const coreBody = cylinderOnX(core, 0.79, 1.48, palette.iron, 'core');
  for (let lamination = 0; lamination < 16; lamination += 1) {
    torusOnX(core, 0.79, 0.018, palette.ironDark, 'core', -0.7 + lamination * 0.093);
  }
  const coilGroups = [];
  const connectionGroups = [];
  for (let index = 0; index < 21; index += 1) {
    const angle = index * Math.PI * 2 / 21;
    const coil = new THREE.Group();
    coil.userData.part = 'coil';
    core.add(coil);
    const radialPoint = (x, radius, theta) => new THREE.Vector3(x, radius * Math.cos(theta), radius * Math.sin(theta));
    const radius = 0.82;
    const span = Math.PI / 2;
    const endRadius = 0.97;
    const makeWindingSection = (points, section, phase, thickness) => {
      const path = new THREE.CatmullRomCurve3(points, false, 'centripetal');
      const wire = mesh(coil, new THREE.TubeGeometry(path, 24, thickness, 8, false), palette.copper, 'coil');
      wire.userData.windingSection = section;
      wire.userData.windingPhase = phase;
    };
    const sideA = [
      radialPoint(-0.62, radius, angle), radialPoint(0, radius, angle),
      radialPoint(0.62, radius, angle), radialPoint(0.84, endRadius, angle)
    ];
    const sideB = [
      radialPoint(0.84, endRadius, angle + span), radialPoint(0.62, radius, angle + span),
      radialPoint(0, radius, angle + span), radialPoint(-0.62, radius, angle + span)
    ];
    makeWindingSection(sideA, 'slot-side-a', 1, 0.027);
    makeWindingSection(sideB, 'slot-side-b', 3, 0.027);
    makeWindingSection([
      radialPoint(-0.62, radius, angle + span), radialPoint(-0.84, endRadius, angle + span),
      radialPoint(-0.84, endRadius, angle), radialPoint(-0.62, radius, angle)
    ], 'fan-end-turn', 4, 0.022);

    const lapConnections = new THREE.Group();
    const waveConnections = new THREE.Group();
    waveConnections.visible = false;
    coil.add(lapConnections, waveConnections);
    const makeLead = (parent, startAngle, endAngle, section, phase) => {
      const points = [
        radialPoint(0.84, endRadius, startAngle),
        radialPoint(0.92, 0.84, startAngle),
        radialPoint(1.02, 0.62, (startAngle + endAngle) / 2),
        radialPoint(1.08, 0.46, endAngle)
      ];
      const path = new THREE.CatmullRomCurve3(points, false, 'centripetal');
      const lead = mesh(parent, new THREE.TubeGeometry(path, 20, 0.022, 8, false), palette.copperLight, 'coil');
      lead.userData.windingSection = section;
      lead.userData.windingPhase = phase;
    };
    const lapPitch = 1;
    const wavePitch = 9;
    makeLead(lapConnections, angle, angle, 'commutator-lead-a', 2);
    makeLead(lapConnections, angle + span, (index + lapPitch) * Math.PI * 2 / 21, 'commutator-lead-b', 4);
    makeLead(waveConnections, angle, angle, 'commutator-lead-a', 2);
    makeLead(waveConnections, angle + span, (index + wavePitch) * Math.PI * 2 / 21, 'commutator-lead-b', 4);
    connectionGroups.push({ lap: lapConnections, wave: waveConnections });
    coilGroups.push(coil);
  }

  const shaft = makePart('shaft', [-0.2, 0, 0]);
  rotor.add(shaft);
  cylinderOnX(shaft, 0.14, 4.1, palette.steel, 'shaft');
  cylinderOnX(shaft, 0.23, 0.32, palette.ironDark, 'coupling', -1.82);
  cylinderOnX(shaft, 0.23, 0.32, palette.ironDark, 'coupling', 1.82);

  const commutator = makePart('comm', [0.8, 0, 0]);
  rotor.add(commutator);
  cylinderOnX(commutator, 0.41, 0.55, palette.ironDark, 'comm', 1.08);
  for (let index = 0; index < 21; index += 1) {
    const angle = index * Math.PI * 2 / 21;
    const segment = mesh(
      commutator,
      new THREE.CylinderGeometry(0.45, 0.45, 0.52, 2, 1, false, angle, Math.PI * 2 / 21 - 0.012),
      index % 2 ? palette.copper : palette.copperLight,
      'comm'
    );
    segment.rotation.z = Math.PI / 2;
    segment.position.x = 1.08;
    const insulator = mesh(commutator, new THREE.BoxGeometry(0.54, 0.018, 0.028), palette.mica, 'mica');
    insulator.position.set(1.08, 0.45 * Math.cos(angle), 0.45 * Math.sin(angle));
    insulator.rotation.x = angle;
  }

  const risers = makePart('riser', [0.8, 0, 0]);
  rotor.add(risers);
  for (let index = 0; index < 21; index += 1) {
    const angle = index * Math.PI * 2 / 21;
    const riser = cylinderOnX(risers, 0.035, 0.3, palette.copperLight, 'riser', 0.96, 12);
    riser.position.set(0.96, 0.46 * Math.cos(angle), 0.46 * Math.sin(angle));
  }

  const brushes = makePart('brush', [0.85, 0, 0]);
  for (let index = 0; index < 4; index += 1) {
    const angle = index * Math.PI / 2;
    const radial = new THREE.Vector3(Math.cos(angle), Math.sin(angle));
    const brush = mesh(brushes, new THREE.BoxGeometry(0.36, 0.2, 0.28), palette.carbon, 'brush');
    brush.position.set(1.08, radial.x * 0.51, radial.y * 0.51);
    brush.rotation.x = angle;
    const holder = mesh(brushes, new THREE.BoxGeometry(0.5, 0.32, 0.42), palette.steel, 'holder');
    holder.position.set(1.08, radial.x * 0.72, radial.y * 0.72);
    holder.rotation.x = angle;
    const spring = mesh(brushes, new THREE.CylinderGeometry(0.045, 0.045, 0.25, 12), palette.ironDark, 'spring');
    spring.position.set(1.08, radial.x * 0.98, radial.y * 0.98);
    spring.rotation.x = angle;
  }

  const fan = makePart('fan', [-1, 0, 0]);
  rotor.add(fan);
  cylinderOnX(fan, 0.16, 0.14, palette.ironDark, 'fan', -1.48);
  for (let index = 0; index < 8; index += 1) {
    const angle = index * Math.PI / 4;
    const blade = mesh(fan, new THREE.BoxGeometry(0.15, 0.16, 0.64), palette.steel, 'fan');
    blade.position.set(-1.48, 0, 0.48);
    blade.rotation.x = angle;
  }

  return { groups, rotor, coilGroups, connectionGroups, coreBody };
}

function addArrow(root, start, end, color, opacity = 0.8) {
  const direction = new THREE.Vector3(...end).sub(new THREE.Vector3(...start));
  if (direction.lengthSq() < 0.001) return;
  const arrow = new THREE.ArrowHelper(direction.clone().normalize(), new THREE.Vector3(...start), direction.length(), color, 0.14, 0.08);
  arrow.line.material.transparent = true;
  arrow.line.material.opacity = opacity;
  arrow.cone.material.transparent = true;
  arrow.cone.material.opacity = opacity;
  root.add(arrow);
  return arrow;
}

function createCoil(root) {
  const magnets = new THREE.Group();
  root.add(magnets);
  for (const [x, color] of [[-1.15, palette.north], [1.15, palette.south]]) {
    const pole = mesh(magnets, new THREE.BoxGeometry(0.42, 1.3, 1.7), color, 'pole');
    pole.position.x = x;
  }
  const axis = mesh(root, new THREE.CylinderGeometry(0.06, 0.06, 3.6, 20), palette.steel, 'shaft');
  axis.rotation.z = Math.PI / 2;
  const rotating = new THREE.Group();
  root.add(rotating);
  const path = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.75, 0, -0.75), new THREE.Vector3(-0.75, 0, 0.75),
    new THREE.Vector3(0.75, 0, 0.75), new THREE.Vector3(0.75, 0, -0.75),
    new THREE.Vector3(-0.75, 0, -0.75)
  ]);
  mesh(rotating, new THREE.TubeGeometry(path, 64, 0.055, 10, false), palette.copper, 'wind');
  const slipRings = new THREE.Group();
  const commutator = new THREE.Group();
  root.add(slipRings, commutator);
  for (const x of [-1.3, -1.48]) {
    const ring = mesh(slipRings, new THREE.TorusGeometry(0.32, 0.045, 8, 40), palette.copperLight, 'slip-ring');
    ring.position.x = x;
    ring.rotation.y = Math.PI / 2;
    for (let half = 0; half < 2; half += 1) {
      const segment = mesh(commutator, new THREE.TorusGeometry(0.32, 0.045, 8, 24, Math.PI), half ? palette.copper : palette.copperLight, 'comm');
      segment.position.x = x;
      segment.rotation.set(half * Math.PI, Math.PI / 2, 0);
    }
  }
  for (const x of [-1.3, -1.48]) {
    const brush = mesh(root, new THREE.BoxGeometry(0.18, 0.16, 0.2), palette.carbon, 'brush');
    brush.position.set(x, 0.38, 0);
  }
  for (let index = -2; index <= 2; index += 1) {
    const points = [];
    for (let step = 0; step <= 20; step += 1) {
      const angle = step / 20 * Math.PI * 2;
      points.push(new THREE.Vector3(index * 0.15, 0, Math.cos(angle) * 0.035));
    }
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(points),
      new THREE.LineBasicMaterial({ color: palette.flux, transparent: true, opacity: 0.65 })
    );
    line.position.z = 0;
    root.add(line);
  }
  const fluxArrow = addArrow(root, [-0.85, 0, 0], [0.85, 0, 0], palette.flux);
  return { rotating, slipRings, commutator, fluxArrow };
}

function createCommutator(root) {
  const rotating = new THREE.Group();
  root.add(rotating);
  for (let index = 0; index < 12; index += 1) {
    const segment = mesh(
      rotating,
      new THREE.CylinderGeometry(0.52, 0.52, 0.32, 1, 1, false, index * Math.PI / 6, Math.PI / 6 - 0.025),
      index % 2 ? palette.copper : palette.copperLight,
      'comm'
    );
    segment.rotation.z = Math.PI / 2;
  }
  const brush = mesh(root, new THREE.BoxGeometry(0.46, 0.22, 0.6), palette.carbon, 'brush');
  brush.position.set(0, 0.56, 0);
  const coil = new THREE.Group();
  root.add(coil);
  const line = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-0.55, -0.35, 0), new THREE.Vector3(-0.55, -0.98, 0),
      new THREE.Vector3(0.55, -0.98, 0), new THREE.Vector3(0.55, -0.35, 0)
    ]),
    new THREE.LineBasicMaterial({ color: palette.copperLight, linewidth: 4 })
  );
  coil.add(line);
  const sparks = [];
  for (let index = 0; index < 5; index += 1) {
    const geometry = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-0.2 + index * 0.1, 0.45, 0.32),
      new THREE.Vector3(-0.28 + index * 0.14, 0.78 + (index % 2) * 0.08, 0.32)
    ]);
    const spark = new THREE.Line(geometry, new THREE.LineBasicMaterial({ color: 0xffc333, linewidth: 2 }));
    spark.visible = false;
    root.add(spark);
    sparks.push(spark);
  }
  return { rotating, coil, sparks };
}

function createScene(svg, mode, height) {
  const canvas = document.createElement('canvas');
  canvas.className = 'dc3d-canvas';
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'img');
  const description = mode === 'winding'
    ? 'Close-up 3D armature winding guide showing the active coil, its two slot sides, end turns, commutator, and brushes.'
    : svg.getAttribute('aria-label') || 'DC generator model';
  canvas.setAttribute('aria-label', `${description} Interactive 3D view: drag to orbit, use arrow keys to rotate, and use plus or minus to zoom.`);
  canvas.title = 'Drag to orbit · Arrow keys to rotate · + / − to zoom';
  svg.parentNode.insertBefore(canvas, svg);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'low-power' });
  } catch (error) {
    canvas.remove();
    console.error('Unable to start the Three.js WebGL renderer; keeping the SVG model visible.', error);
    return null;
  }

  svg.style.display = 'none';
  svg.setAttribute('aria-hidden', 'true');
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf1f4f6);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x66717a, 2.2));
  const keyLight = new THREE.DirectionalLight(0xffffff, 2.5);
  keyLight.position.set(4, 5, 7);
  scene.add(keyLight);
  const fillLight = new THREE.DirectionalLight(0xc8e1ff, 1.1);
  fillLight.position.set(-4, 2, -3);
  scene.add(fillLight);

  const root = new THREE.Group();
  root.rotation.x = -0.12;
  scene.add(root);
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 80);
  camera.position.set(4.2, 3.2, 6.7);
  camera.lookAt(0, 0, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.setClearColor(0xf1f4f6, 1);
  canvas.style.setProperty('--dc3d-max-height', `${height}px`);

  const model = { root, camera, scene, renderer, canvas, mode, height, targetDistance: camera.position.length(), yaw: 0, pitch: -0.12, yawVelocity: 0, pitchVelocity: 0, drag: null, rotating: null, groups: null, time: 0 };
  if (mode === 'coil') {
    Object.assign(model, createCoil(root));
  } else if (mode === 'commutation') {
    Object.assign(model, createCommutator(root));
  } else {
    const machine = createGenerator(root, mode === 'exploded');
    model.rotating = machine.rotor;
    model.groups = machine.groups;
    model.coilGroups = machine.coilGroups;
    model.connectionGroups = machine.connectionGroups;
    model.coreBody = machine.coreBody;
    if (mode === 'winding') {
      for (const name of ['yoke', 'poles', 'field', 'inter', 'shield', 'bearing', 'foot', 'terminal', 'fan']) {
        if (model.groups[name]) model.groups[name].visible = false;
      }
      if (model.groups.brush) model.groups.brush.visible = false;
    }
    if (mode === 'bench') {
      const base = mesh(root, new THREE.BoxGeometry(8.7, 0.16, 4), 0x697984, 'bench');
      base.position.set(0.15, -2.06, 0);
      const motor = mesh(root, new THREE.CylinderGeometry(0.56, 0.56, 1.35, 40), 0x3777a7, 'motor');
      motor.rotation.z = Math.PI / 2;
      motor.position.set(-2.85, 0, 0);
      for (let rib = 0; rib < 9; rib += 1) {
        cylinderOnX(root, 0.59, 0.055, 0x476984, 'motor', -3.45 + rib * 0.15, 32);
      }
      const motorFoot = mesh(root, new THREE.BoxGeometry(1.05, 1.43, 0.85), palette.ironDark, 'motor');
      motorFoot.position.set(-2.85, -1.275, 0);
      const coupling = mesh(root, new THREE.CylinderGeometry(0.17, 0.17, 0.42, 24), palette.steel, 'coupling');
      coupling.rotation.z = Math.PI / 2;
      coupling.position.x = -2.08;
      const panel = mesh(root, new THREE.BoxGeometry(2.7, 1.25, 0.16), 0x42515d, 'panel');
      panel.position.set(2.85, 0.9, -1.65);
      model.meterHands = [];
      for (let index = 0; index < 3; index += 1) {
        const dial = new THREE.Group();
        dial.position.set(1.95 + index * 0.82, 0.95, -1.53);
        root.add(dial);
        const face = mesh(dial, new THREE.CylinderGeometry(0.34, 0.34, 0.12, 48), 0xf7f8f6, `m${index}`);
        face.rotation.x = Math.PI / 2;
        for (let tick = 0; tick <= 10; tick += 1) {
          const angle = -Math.PI * 0.78 + tick * Math.PI * 1.56 / 10;
          const mark = mesh(dial, new THREE.BoxGeometry(0.018, tick % 5 === 0 ? 0.07 : 0.04, 0.025), 0x38434c, `m${index}`);
          mark.position.set(Math.sin(angle) * 0.26, Math.cos(angle) * 0.26, 0.075);
          mark.rotation.z = -angle;
        }
        const needle = mesh(dial, new THREE.BoxGeometry(0.025, 0.24, 0.025), 0xb64038, `m${index}`);
        needle.position.set(0, 0.095, 0.095);
        model.meterHands.push(needle);
      }
      root.scale.setScalar(0.75);
    }
    if (mode === 'reaction') {
      const origin = [0, 2.15, 0];
      model.mainField = addArrow(root, origin, [0, 3.2, 0], palette.flux);
      model.armatureField = addArrow(root, origin, [0.15, 2.15, 0], palette.armature);
      model.resultantField = addArrow(root, origin, [0.15, 3.2, 0], palette.resultant);
      model.interpoleField = addArrow(root, [0, 2.15, 0.25], [0, 2.15, 0.8], palette.copperLight, 0.8);
    }
  }

  const framing = {
    bench: [6, 5, 10.2],
    exploded: [5.6, 4.8, 10.2],
    winding: [0, 3.5, 9.5],
    coil: [3.7, 2.9, 5.7],
    reaction: [5, 4, 8.8],
    commutation: [3.7, 2.9, 5.7]
  }[mode] || [4.2, 3.2, 6.7];
  camera.position.set(...framing);
  camera.lookAt(0, 0, 0);
  model.targetDistance = camera.position.length();

  const resize = () => {
    const width = Math.max(1, canvas.clientWidth || canvas.parentElement.clientWidth || 1);
    const measuredHeight = Math.max(240, canvas.clientHeight || height);
    camera.aspect = width / measuredHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(width, measuredHeight, false);
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas.parentElement);
  resize();
  const radians = degrees => degrees * Math.PI / 180;
  const resetView = (yaw, pitch) => {
    model.yaw = radians(yaw);
    model.pitch = radians(pitch);
    model.yawVelocity = model.pitchVelocity = 0;
  };
  if (mode === 'winding') {
    resetView(Number($('yaw').value), Number($('pit').value));
    for (const id of ['yaw', 'pit']) {
      $(id).addEventListener('input', () => resetView(Number($('yaw').value), Number($('pit').value)));
    }
    $('v3').addEventListener('click', () => resetView(0, 26));
    canvas.addEventListener('pointerup', () => {
      $('yaw').value = Math.round(model.yaw * 180 / Math.PI);
      $('pit').value = Math.round(model.pitch * 180 / Math.PI);
    });
  } else if (mode === 'coil') {
    resetView(-50, 24);
    $('v1').addEventListener('click', () => resetView(-50, 24));
    $('v2').addEventListener('click', () => resetView(-90, 0));
    $('v3b').addEventListener('click', () => resetView(0, 80));
  } else if (mode === 'reaction') {
    resetView(-18, 14);
    $('af').addEventListener('click', () => resetView(0, 0));
    $('a3q').addEventListener('click', () => resetView(-30, 22));
    $('ar').addEventListener('click', () => resetView(-18, 14));
  } else if (mode === 'bench') {
    $('reset-defaults').addEventListener('click', () => resetView(0, -7));
  }

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let pointerStart = null;
  canvas.addEventListener('pointerdown', event => {
    model.drag = { x: event.clientX, y: event.clientY, yaw: model.yaw, pitch: model.pitch };
    pointerStart = { x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', event => {
    if (!model.drag) return;
    const dx = event.clientX - model.drag.x;
    const dy = event.clientY - model.drag.y;
    model.yaw = model.drag.yaw + dx * 0.008;
    model.pitch = THREE.MathUtils.clamp(model.drag.pitch + dy * 0.006, -0.9, 0.9);
    model.yawVelocity = model.pitchVelocity = 0;
  });
  const finishDrag = () => { model.drag = null; };
  canvas.addEventListener('pointerup', finishDrag);
  canvas.addEventListener('pointercancel', finishDrag);
  canvas.addEventListener('wheel', event => {
    if (!event.ctrlKey) return;
    event.preventDefault();
    model.targetDistance = THREE.MathUtils.clamp(model.targetDistance + event.deltaY * 0.008, 3.5, 13);
  }, { passive: false });
  canvas.addEventListener('keydown', event => {
    const turn = event.shiftKey ? 0.25 : 0.12;
    if (event.key === 'ArrowLeft') model.yawVelocity = -turn;
    else if (event.key === 'ArrowRight') model.yawVelocity = turn;
    else if (event.key === 'ArrowUp') model.pitchVelocity = -turn;
    else if (event.key === 'ArrowDown') model.pitchVelocity = turn;
    else if (event.key === '+' || event.key === '=') model.targetDistance = Math.max(3.5, model.targetDistance - 0.5);
    else if (event.key === '-') model.targetDistance = Math.min(13, model.targetDistance + 0.5);
    else return;
    event.preventDefault();
  });
  canvas.addEventListener('click', event => {
    if (!pointerStart || Math.hypot(event.clientX - pointerStart.x, event.clientY - pointerStart.y) > 5) return;
    const rect = canvas.getBoundingClientRect();
    pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(root.children, true).find(result => result.object.userData.part);
    if (!hit) return;
    const partName = hit.object.userData.part;
    const selected = mode === 'bench'
      ? ({ 'pole-n': 'N', 'pole-s': 'S', 'shoe-n': 'N', 'shoe-s': 'S', poles: 'N', shoes: 'N', inter: 'iN', terminal: 'tbox', field: 'field', 'slip-ring': 'comm', m0: 'mN', m1: 'mV', m2: 'mA' }[partName] || partName)
      : ({ 'pole-n': 'poles', 'pole-s': 'poles', 'shoe-n': 'shoes', 'shoe-s': 'shoes', N: 'poles', S: 'poles', iN: 'inter', iS: 'inter', icoil: 'inter', coil: 'wind', bearing: 'bear', 'slip-ring': 'comm' }[partName] || partName);
    if (mode === 'bench') {
      const picker = $('part-picker');
      if (picker && Array.from(picker.options).some(option => option.value === selected)) {
        picker.value = selected;
        picker.dispatchEvent(new Event('change', { bubbles: true }));
      }
    } else if (mode === 'exploded') {
      const button = document.querySelector(`#parts button[data-k="${selected}"]`);
      if (button) button.click();
    }
  });

  model.observer = observer;
  model.resize = resize;
  return model;
}

const scenes = [
  ['s', 'bench', 460],
  ['m', 'exploded', 390],
  ['d', 'winding', 380],
  ['c3', 'coil', 340],
  ['a3d', 'reaction', 380],
  ['k3d', 'commutation', 330]
].map(([id, mode, height]) => {
  const svg = $(id);
  return svg ? createScene(svg, mode, height) : null;
}).filter(Boolean);

function updateScene(model, dt) {
  const { mode, root, rotating } = model;
  const paused = window.studyMotionPaused || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const visible = model.canvas.getBoundingClientRect().height > 0 && !model.canvas.closest('[hidden]');
  if (!visible) return;

  if (!model.drag) {
    model.yaw += model.yawVelocity * dt;
    model.pitch = THREE.MathUtils.clamp(model.pitch + model.pitchVelocity * dt, -0.9, 0.9);
    model.yawVelocity *= Math.exp(-5 * dt);
    model.pitchVelocity *= Math.exp(-5 * dt);
  }
  root.rotation.y += (model.yaw - root.rotation.y) * (1 - Math.exp(-8 * dt));
  root.rotation.x += (model.pitch - root.rotation.x) * (1 - Math.exp(-8 * dt));
  const distance = model.camera.position.length();
  const nextDistance = THREE.MathUtils.damp(distance, model.targetDistance, 8, dt);
  model.camera.position.setLength(nextDistance);

  if (mode === 'bench') {
    const speed = Number($('n') && $('n').value || 0);
    const running = $('go') && $('go').textContent === 'Pause';
    if (!paused && running && rotating) rotating.rotation.x += dt * speed * 0.0018;
    const parallelPaths = $('w') && $('w').textContent === 'Switch to wave' ? 4 : 2;
    const emf = window.DCGeneratorModel
      ? window.DCGeneratorModel.calculateGeneratedEmf({ fluxWb: 0.024, poles: 4, conductors: 420, speedRpm: speed, parallelPaths })
      : 0;
    const values = [speed / 1800, emf / 600, 0];
    model.meterHands.forEach((needle, index) => {
      needle.rotation.z = -2.05 + THREE.MathUtils.clamp(values[index], 0, 1) * 4.1;
    });
  } else if (mode === 'winding' || mode === 'exploded') {
    if (mode === 'winding' && model.coilGroups) {
      const progress = $('how3') && $('how3').textContent || '';
      const progressElement = $('how3');
      const windingProgress = progressElement ? Number(progressElement.dataset.progress || 1) : 1;
      const match = progress.match(/Coil\s+(\d+)\s+\((\d+)\s+of\s+(\d+)\)/);
      const completed = progress.startsWith('Full winding shown');
      const stepCount = match ? Number(match[3]) : 0;
      const active = match && stepCount > 1
        ? Math.round((Number(match[1]) - 1) * (model.coilGroups.length - 1) / (stepCount - 1))
        : match ? 0 : -1;
      const count = completed
        ? model.coilGroups.length
        : match && stepCount > 1
          ? Math.floor((Number(match[2]) - 1) * (model.coilGroups.length - 1) / (stepCount - 1)) + 1
          : 0;
      const wave = $('w3') && $('w3').getAttribute('aria-pressed') === 'true';
      if (model.connectionGroups) {
        model.connectionGroups.forEach(pair => {
          pair.lap.visible = !wave;
          pair.wave.visible = wave;
        });
      }
      if (model.groups.brush) model.groups.brush.visible = completed;
      if (model.groups.core) {
        const seeThrough = Boolean($('see') && $('see').checked);
        model.groups.core.traverse(part => {
          if (!part.isMesh || part.userData.part !== 'core') return;
          if (part.material.transparent !== seeThrough) {
            part.material.transparent = seeThrough;
            part.material.needsUpdate = true;
          }
          part.material.opacity = seeThrough ? 0.12 : 1;
          part.material.depthWrite = !seeThrough;
        });
      }
      model.coilGroups.forEach((coil, index) => {
        const selected = index === active;
        coil.visible = completed || index < count || selected;
        coil.traverse(part => {
          if (!part.isMesh) return;
          const phase = part.userData.windingPhase || 1;
          part.visible = !selected || phase <= Math.max(1, Math.ceil(windingProgress * 4));
          if (!part.visible) return;
          const activeColor = {
            'slot-side-a': 0xff7a18,
            'commutator-lead-a': 0xffb34d,
            'slot-side-b': 0xffd166,
            'fan-end-turn': 0xff9a32,
            'commutator-lead-b': 0xff9a32
          }[part.userData.windingSection] || 0xff9a32;
          part.material.color.setHex(selected ? activeColor : palette.copper);
          part.material.emissive.setHex(selected ? 0x6a2c00 : 0x000000);
        });
      });
    }
    if (mode === 'exploded') {
      const amount = Number($('ex') && $('ex').value || 100) / 100;
      for (const group of Object.values(model.groups || {})) {
        const target = group.userData.explode.clone().multiplyScalar(amount);
        group.position.lerp(target, 1 - Math.exp(-7 * dt));
      }
    }
  } else if (mode === 'coil') {
    const angle = Number($('ca') && $('ca').value || 0) * Math.PI / 180;
    if (rotating) {
      const speed = Number($('cs') && $('cs').value || 0.8);
      const running = $('cp') && $('cp').textContent === 'Pause';
      if (!paused && running) model.time += dt * speed;
      rotating.rotation.y += (angle + model.time - rotating.rotation.y) * (1 - Math.exp(-8 * dt));
    }
    if (model.fluxArrow) model.fluxArrow.visible = Boolean($('arr') && $('arr').checked);
    const slipRings = $('slip') && $('slip').checked;
    if (model.slipRings) model.slipRings.visible = Boolean(slipRings);
    if (model.commutator) model.commutator.visible = !slipRings;
  } else if (mode === 'reaction') {
    const running = $('ap') && $('ap').textContent === 'Pause';
    if (!paused && running && rotating) rotating.rotation.x += dt * 0.35;
    if (model.mainField) {
      const load = Number($('ld') && $('ld').value || 0) / 100;
      const compensated = $('cw') && $('cw').checked;
      const armatureStrength = load * (compensated ? 0.12 : 1);
      model.armatureField.setDirection(new THREE.Vector3(1, 0, 0));
      model.armatureField.setLength(Math.max(0.01, armatureStrength * 0.7), 0.14, 0.08);
      model.resultantField.setDirection(new THREE.Vector3(armatureStrength * 0.55, 1, 0).normalize());
      model.resultantField.setLength(1 + armatureStrength * 0.2, 0.14, 0.08);
      model.interpoleField.visible = Boolean($('ip') && $('ip').checked);
      model.interpoleField.setLength(0.3 + load * 0.45, 0.14, 0.08);
      if (model.groups && model.groups.brush) {
        model.groups.brush.rotation.x = $('sh') && $('sh').checked ? load * 0.28 : 0;
      }
    }
  } else if (mode === 'commutation') {
    const progress = Number($('kx') && $('kx').value || 0) / 100;
    if (rotating) rotating.rotation.x = progress * Math.PI * 2;
    if (model.coil) model.coil.rotation.x = progress * Math.PI * 2;
    if (model.sparks) {
      const type = $('md') && $('md').value;
      const sparking = (type === 'd' && progress > 0.75) || (type === 'a' && progress < 0.25);
      model.sparks.forEach(spark => { spark.visible = sparking; });
    }
  }

  model.renderer.render(model.scene, model.camera);
}

let previous = 0;
function animate(timestamp) {
  const dt = Math.min(0.05, (timestamp - previous) / 1000 || 0);
  previous = timestamp;
  scenes.forEach(model => updateScene(model, dt));
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);
