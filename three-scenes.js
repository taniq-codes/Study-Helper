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
  torusOnX(yoke, 1.58, 0.2, palette.iron, 'yoke', 0, Math.PI * 1.72);
  const poles = makePart('poles', [0, 0.35, 0]);
  const field = makePart('field', [0, 0.72, 0]);
  for (let index = 0; index < 4; index += 1) {
    const angle = index * Math.PI / 2;
    const pole = new THREE.Group();
    pole.position.set(0, 1.12 * Math.cos(angle), 1.12 * Math.sin(angle));
    pole.rotation.x = angle;
    poles.add(pole);
    mesh(pole, new THREE.BoxGeometry(0.82, 0.44, 0.31), index % 2 ? palette.south : palette.north, 'poles');
    mesh(pole, new THREE.BoxGeometry(0.5, 0.62, 0.38), index % 2 ? 0x3c6294 : 0xa84944, 'shoes');

    const coil = new THREE.Group();
    coil.position.set(0, 1.45 * Math.cos(angle), 1.45 * Math.sin(angle));
    coil.rotation.x = angle;
    field.add(coil);
    for (const x of [-0.2, 0, 0.2]) {
      const winding = mesh(coil, new THREE.TorusGeometry(0.29, 0.045, 8, 30), palette.copper, 'field');
      winding.rotation.y = Math.PI / 2;
      winding.position.x = x;
    }
  }

  const shields = makePart('shield', [1.25, 0, 0]);
  for (const x of [-1.4, 1.4]) {
    torusOnX(shields, 1.32, 0.09, palette.steel, 'shield', x);
    torusOnX(shields, 0.26, 0.1, palette.ironDark, 'bear', x * 1.04);
  }

  const rotor = new THREE.Group();
  root.add(rotor);
  rotor.userData.spin = true;
  const core = makePart('core', [0, 0, 0]);
  rotor.add(core);
  const coreBody = cylinderOnX(core, 0.73, 1.55, palette.iron, 'core');
  const windingBars = [];
  for (let index = 0; index < 16; index += 1) {
    const angle = index * Math.PI / 8;
    const slot = new THREE.Group();
    slot.position.set(0, 0.72 * Math.cos(angle), 0.72 * Math.sin(angle));
    slot.rotation.x = angle;
    core.add(slot);
    windingBars.push(mesh(slot, new THREE.BoxGeometry(1.38, 0.11, 0.1), index % 2 ? palette.copper : palette.copperLight, 'wind'));
  }
  for (const x of [-0.72, 0.72]) torusOnX(core, 0.75, 0.035, palette.copper, 'wind', x);

  const shaft = makePart('shaft', [-0.2, 0, 0]);
  cylinderOnX(shaft, 0.13, 3.65, palette.steel, 'shaft');
  cylinderOnX(shaft, 0.19, 0.2, palette.ironDark, 'coupling', -1.55);
  cylinderOnX(shaft, 0.19, 0.2, palette.ironDark, 'coupling', 1.55);

  const commutator = makePart('comm', [0.8, 0, 0]);
  for (let index = 0; index < 16; index += 1) {
    const angle = index * Math.PI / 8;
    const segment = mesh(
      commutator,
      new THREE.BoxGeometry(0.42, 0.12, 0.14),
      index % 2 ? palette.copper : palette.copperLight,
      'comm'
    );
    segment.position.set(1.06, 0.39 * Math.cos(angle), 0.39 * Math.sin(angle));
    segment.rotation.x = angle;
    const insulator = mesh(commutator, new THREE.BoxGeometry(0.43, 0.025, 0.035), palette.mica, 'mica');
    insulator.position.set(1.06, 0.4 * Math.cos(angle + Math.PI / 16), 0.4 * Math.sin(angle + Math.PI / 16));
    insulator.rotation.x = angle;
  }

  const brushes = makePart('brush', [0.85, 0, 0]);
  for (const side of [-1, 1]) {
    const brush = mesh(brushes, new THREE.BoxGeometry(0.3, 0.24, 0.35), palette.carbon, 'brush');
    brush.position.set(1.06, side * 0.55, 0);
    const holder = mesh(brushes, new THREE.BoxGeometry(0.4, 0.34, 0.45), palette.steel, 'holder');
    holder.position.set(1.34, side * 0.68, 0);
  }

  const fan = makePart('fan', [-1, 0, 0]);
  for (let index = 0; index < 8; index += 1) {
    const blade = mesh(fan, new THREE.BoxGeometry(0.12, 0.12, 0.53), palette.steel, 'fan');
    blade.position.set(-1.26, 0, 0.36);
    blade.rotation.x = index * Math.PI / 4;
  }
  return { groups, rotor, windingBars, coreBody };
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
  canvas.setAttribute('aria-label', `${svg.getAttribute('aria-label') || 'DC generator model'}. Interactive 3D view: drag to orbit, use arrow keys to rotate, and use plus or minus to zoom.`);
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
    model.windingBars = machine.windingBars;
    model.coreBody = machine.coreBody;
    if (mode === 'bench') {
      const base = mesh(root, new THREE.BoxGeometry(5.2, 0.16, 2.45), 0x697984, 'bench');
      base.position.set(0, -1.8, 0);
      const motor = mesh(root, new THREE.CylinderGeometry(0.54, 0.54, 1.35, 32), 0x3777a7, 'motor');
      motor.rotation.z = Math.PI / 2;
      motor.position.set(-2.05, -0.65, 0);
      const coupling = mesh(root, new THREE.CylinderGeometry(0.12, 0.12, 0.6, 20), palette.steel, 'coupling');
      coupling.rotation.z = Math.PI / 2;
      coupling.position.x = -1.12;
      model.meterHands = [];
      for (let index = 0; index < 3; index += 1) {
        const dial = new THREE.Group();
        dial.position.set(-1.55 + index * 0.88, 1.38, 1.12);
        root.add(dial);
        const face = mesh(dial, new THREE.CylinderGeometry(0.37, 0.37, 0.14, 48), 0xf7f8f6, `m${index}`);
        face.rotation.x = Math.PI / 2;
        for (let tick = 0; tick <= 10; tick += 1) {
          const angle = -Math.PI * 0.78 + tick * Math.PI * 1.56 / 10;
          const mark = mesh(dial, new THREE.BoxGeometry(0.018, tick % 5 === 0 ? 0.075 : 0.045, 0.025), 0x38434c, `m${index}`);
          mark.position.set(Math.sin(angle) * 0.28, Math.cos(angle) * 0.28, 0.09);
          mark.rotation.z = -angle;
        }
        const needle = mesh(dial, new THREE.BoxGeometry(0.025, 0.26, 0.025), 0xb64038, `m${index}`);
        needle.position.set(0, 0.105, 0.115);
        model.meterHands.push(needle);
      }
      root.scale.setScalar(0.8);
    }
    if (mode === 'reaction') {
      const origin = [0, 2.15, 0];
      model.mainField = addArrow(root, origin, [0, 3.2, 0], palette.flux);
      model.armatureField = addArrow(root, origin, [0.15, 2.15, 0], palette.armature);
      model.resultantField = addArrow(root, origin, [0.15, 3.2, 0], palette.resultant);
      model.interpoleField = addArrow(root, [0, 2.15, 0.25], [0, 2.15, 0.8], palette.copperLight, 0.8);
    }
  }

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
    $('v3').addEventListener('click', () => resetView(-52, 26));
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
    const aliases = { wind: 'coil', poles: 'N', shoes: 'N', 'slip-ring': 'comm', m0: 'mN', m1: 'mV', m2: 'mA' };
    const selected = aliases[hit.object.userData.part] || hit.object.userData.part;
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
    if (mode === 'winding' && !paused && rotating) rotating.rotation.x += dt * 0.12;
    if (mode === 'winding' && model.windingBars) {
      const progress = $('how3') && $('how3').textContent || '';
      const match = progress.match(/Coil\s+(\d+)\s+\((\d+)\s+of\s+(\d+)\)/);
      const completed = progress.startsWith('Full winding shown');
      const active = match ? Number(match[1]) - 1 : -1;
      const count = completed ? model.windingBars.length : match ? Number(match[2]) : 0;
      const wave = $('w3') && $('w3').getAttribute('aria-pressed') === 'true';
      const colors = wave ? [palette.copper, 0xc45c76] : [palette.copper, palette.copperLight, 0x87a24e, palette.armature];
      if (model.coreBody) {
        const seeThrough = Boolean($('see') && $('see').checked);
        if (model.coreBody.material.transparent !== seeThrough) {
          model.coreBody.material.transparent = seeThrough;
          model.coreBody.material.needsUpdate = true;
        }
        model.coreBody.material.opacity = seeThrough ? 0.2 : 1;
        model.coreBody.material.depthWrite = !seeThrough;
      }
      model.windingBars.forEach((bar, index) => {
        const selected = index === active;
        bar.visible = completed || index < count || selected;
        bar.material.color.setHex(selected ? 0xff9a32 : colors[index % colors.length]);
        bar.material.emissive.setHex(selected ? 0x6a2c00 : 0x000000);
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
