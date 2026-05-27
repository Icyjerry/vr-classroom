import './style.css';
import * as THREE from 'three';
import TWEEN from '@tweenjs/tween.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { XRControllerModelFactory } from 'three/examples/jsm/webxr/XRControllerModelFactory.js';
import { VRButton } from 'three/examples/jsm/webxr/VRButton.js';

const stage = document.querySelector('#stage');
const statusText = document.querySelector('#statusText');
const themeButtons = [...document.querySelectorAll('[data-theme]')];
const resetButton = document.querySelector('#resetView');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x070914);
scene.fog = new THREE.Fog(0x070914, 11, 46);

const camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.04, 120);
const initialCameraPosition = new THREE.Vector3(0, 2.08, 5.35);
const initialControlTarget = new THREE.Vector3(0, 1.58, -1.25);
camera.position.copy(initialCameraPosition);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1);
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.xr.enabled = true;
renderer.shadowMap.enabled = false;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
stage.appendChild(renderer.domElement);
document.body.appendChild(VRButton.createButton(renderer));

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.copy(initialControlTarget);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI * 0.48;
controls.minDistance = 3;
controls.maxDistance = 11;
controls.update();

const clock = new THREE.Clock();
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const grabPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.45);
const pointerHit = new THREE.Vector3();
const interactive = [];
const mathOnlyObjects = [];

const classroom = new THREE.Group();
const themes = new THREE.Group();
const pythagorasGroup = new THREE.Group();
const transitionGroup = new THREE.Group();
scene.add(classroom, themes, pythagorasGroup, transitionGroup);

const mats = {
  floor: new THREE.MeshStandardMaterial({ color: 0x2b2f35, roughness: 0.86, metalness: 0.04 }),
  desk: new THREE.MeshStandardMaterial({ color: 0x76553d, roughness: 0.72 }),
  blackboard: new THREE.MeshStandardMaterial({ color: 0x10251f, roughness: 0.9 }),
  chalk: new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 }),
  gold: new THREE.MeshStandardMaterial({ color: 0xf7c948, roughness: 0.35, metalness: 0.18 }),
  blue: new THREE.MeshStandardMaterial({ color: 0x4aa3ff, roughness: 0.38, metalness: 0.08 }),
  rose: new THREE.MeshStandardMaterial({ color: 0xff6b8b, roughness: 0.48 }),
  leaf: new THREE.MeshStandardMaterial({ color: 0x28a06a, roughness: 0.68 }),
  marble: new THREE.MeshStandardMaterial({ color: 0xd9d0bf, roughness: 0.52 }),
  wall: new THREE.MeshStandardMaterial({ color: 0x182333, roughness: 0.88 }),
  trim: new THREE.MeshStandardMaterial({ color: 0x5b4330, roughness: 0.72 }),
  video: new THREE.MeshBasicMaterial({ color: 0x96cdfb, transparent: true, opacity: 0.68, side: THREE.DoubleSide })
};

let currentTheme = 'math';
let grabbed = null;
let formulaDocked = true;
let xrGrab = new Map();

buildLights();
buildBaseClassroom();
buildFormula();
buildPythagorasModel();
buildTheme('math');
setupDesktopGrab();
setupXRControllers();

themeButtons.forEach((button) => {
  button.addEventListener('click', () => switchTheme(button.dataset.theme));
});

resetButton.addEventListener('click', () => {
  resetViewAndFormula();
  statusText.textContent = currentTheme === 'math'
    ? '已重置视角和公式：可以重新拖拽黑板公式'
    : '已重置视角：当前主题没有数学公式交互';
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

renderer.setAnimationLoop(() => {
  const elapsed = clock.getElapsedTime();
  TWEEN.update();
  controls.update();
  animateScene(elapsed);
  renderer.render(scene, camera);
});

function buildLights() {
  scene.add(new THREE.HemisphereLight(0xdbeafe, 0x27211a, 1.8));

  const key = new THREE.DirectionalLight(0xffffff, 2.1);
  key.position.set(-4, 7, 5);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  scene.add(key);

  const rim = new THREE.PointLight(0x70d6ff, 3.8, 16);
  rim.position.set(4, 3.5, -4);
  scene.add(rim);
}

function buildBaseClassroom() {
  const floor = new THREE.Mesh(new THREE.CircleGeometry(10.5, 80), mats.floor);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  classroom.add(floor);

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(8.4, 3.1, 0.08), mats.wall);
  backWall.position.set(0, 1.55, -3.42);
  classroom.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.5, 5.2), mats.wall);
  leftWall.position.set(-4.22, 1.25, -0.9);
  leftWall.rotation.y = -0.08;
  classroom.add(leftWall);

  const rightWall = leftWall.clone();
  rightWall.position.x = 4.22;
  rightWall.rotation.y = 0.08;
  classroom.add(rightWall);

  const blackboard = new THREE.Mesh(new THREE.BoxGeometry(4.55, 1.82, 0.08), mats.blackboard);
  blackboard.position.set(0.28, 2.08, -3.1);
  blackboard.castShadow = true;
  classroom.add(blackboard);

  const frame = new THREE.Mesh(new THREE.BoxGeometry(4.82, 2.06, 0.05), mats.trim);
  frame.position.set(0.28, 2.08, -3.16);
  frame.scale.z = 0.4;
  classroom.add(frame);
  blackboard.renderOrder = 1;

  const chalkTray = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.06, 0.16), mats.trim);
  chalkTray.position.set(0.28, 1.12, -2.98);
  classroom.add(chalkTray);

  const teacher = new THREE.Mesh(
    new THREE.PlaneGeometry(0.78, 1.24),
    mats.video
  );
  teacher.position.set(-2.78, 1.64, -2.72);
  teacher.userData.billboard = true;
  classroom.add(teacher);

  const teacherFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 1.36, 0.04),
    new THREE.MeshBasicMaterial({ color: 0x1b2b42, transparent: true, opacity: 0.82 })
  );
  teacherFrame.position.set(-2.78, 1.64, -2.76);
  classroom.add(teacherFrame);

  const teacherLabel = makeText('真人老师', 0.12, 0xffffff, 0.72);
  teacherLabel.position.set(-2.78, 2.38, -2.61);
  classroom.add(teacherLabel);

  const rows = [
    { z: 0.08, xs: [-1.95, -1.05, 1.05, 1.95] },
    { z: 1.15, xs: [-2.28, -1.28, 1.28, 2.28] },
    { z: 2.22, xs: [-2.6, -1.55, 1.55, 2.6] }
  ];
  rows.forEach((row, rowIndex) => {
    row.xs.forEach((x, seatIndex) => {
      makeStudent(x, 0.72, row.z, rowIndex === 0 && seatIndex % 2 === 0);
    });
  });
}

function makeStudent(x, y, z, videoSeat) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  const bodyMat = new THREE.MeshStandardMaterial({ color: videoSeat ? 0x6ee7b7 : 0x93c5fd, roughness: 0.62 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.52, 6, 12), bodyMat);
  body.position.set(0, y, 0);
  body.castShadow = true;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 24, 16), new THREE.MeshStandardMaterial({ color: 0xf2c6a0, roughness: 0.5 }));
  head.position.set(0, y + 0.48, 0);
  head.castShadow = true;
  const desk = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.08, 0.42), mats.desk);
  desk.position.set(0, 0.62, -0.22);
  desk.castShadow = true;
  group.add(body, head, desk);
  if (videoSeat) {
    const label = makeText('真人同学', 0.085, 0xdffcf1, 0.68);
    label.position.set(0, y + 0.76, -0.04);
    group.add(label);
  }
  classroom.add(group);
}

function buildFormula() {
  const title = makeText('勾股定理', 0.2, 0xf8fafc, 0.96);
  title.position.set(0.28, 2.68, -2.98);
  classroom.add(title);
  mathOnlyObjects.push(title);

  const hint = makeText('抓取公式，将它拖入空间', 0.105, 0xb8f7d4, 0.82);
  hint.position.set(0.28, 1.44, -2.98);
  classroom.add(hint);
  mathOnlyObjects.push(hint);

  const formula = makeText('a² + b² = c²', 0.38, 0xfff4a3, 1);
  formula.position.set(0.28, 2.08, -2.94);
  formula.userData.grabbable = true;
  formula.userData.home = formula.position.clone();
  formula.userData.followOffset = new THREE.Vector3();
  formula.userData.pulse = Math.random() * 10;
  interactive.push(formula);
  classroom.add(formula);
  mathOnlyObjects.push(formula);
}

function buildPythagorasModel() {
  pythagorasGroup.visible = false;
  pythagorasGroup.position.set(0.45, 1.32, -0.62);
  pythagorasGroup.scale.setScalar(0.001);

  const triShape = new THREE.Shape();
  triShape.moveTo(0, 0);
  triShape.lineTo(1.25, 0);
  triShape.lineTo(0, 0.82);
  triShape.lineTo(0, 0);

  const triangle = new THREE.Mesh(
    new THREE.ShapeGeometry(triShape),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.32, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
  );
  triangle.rotation.y = Math.PI;
  pythagorasGroup.add(triangle);

  const squareA = makeSquare(0.82, 0x4aa3ff);
  squareA.position.set(0.41, -0.48, 0);
  const squareB = makeSquare(0.82, 0xff6b8b);
  squareB.position.set(-0.48, 0.41, 0);
  squareB.rotation.z = Math.PI / 2;
  const squareC = makeSquare(1.49, 0xf7c948);
  squareC.position.set(0.73, 0.58, 0);
  squareC.rotation.z = -0.58;
  pythagorasGroup.add(squareA, squareB, squareC);

  const labels = [
    ['a²', squareA, 0x0b1220],
    ['b²', squareB, 0x0b1220],
    ['c²', squareC, 0x0b1220]
  ];
  labels.forEach(([value, parent, color]) => {
    const label = makeText(value, 0.18, color, 0.92);
    label.position.set(0, 0, 0.02);
    parent.add(label);
  });
}

function makeSquare(size, color) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(size, size),
    new THREE.MeshStandardMaterial({ color, roughness: 0.44, transparent: true, opacity: 0.78, side: THREE.DoubleSide })
  );
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.PlaneGeometry(size, size)),
    new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.65 })
  );
  mesh.add(edges);
  return mesh;
}

function buildTheme(name) {
  themes.clear();
  if (name === 'math') buildMathTheme();
  if (name === 'history') buildHistoryTheme();
  if (name === 'bio') buildBioTheme();
}

function buildMathTheme() {
  scene.background.set(0x050716);
  scene.fog.color.set(0x050716);
  for (let i = 0; i < 90; i += 1) {
    const star = new THREE.Mesh(new THREE.SphereGeometry(Math.random() * 0.025 + 0.008, 8, 8), mats.chalk);
    star.position.set((Math.random() - 0.5) * 22, Math.random() * 8 + 0.5, -Math.random() * 18 - 2);
    themes.add(star);
  }
  const solids = [
    new THREE.IcosahedronGeometry(0.42, 0),
    new THREE.OctahedronGeometry(0.44),
    new THREE.TetrahedronGeometry(0.5)
  ];
  solids.forEach((geo, index) => {
    const mesh = new THREE.Mesh(geo, index === 1 ? mats.rose : mats.blue);
    mesh.position.set(-4 + index * 4, 2.25 + index * 0.36, -5.4 - index);
    mesh.userData.spin = 0.35 + index * 0.22;
    mesh.castShadow = true;
    themes.add(mesh);
  });
}

function buildHistoryTheme() {
  scene.background.set(0x3a3029);
  scene.fog.color.set(0x3a3029);
  for (let i = -3; i <= 3; i += 1) {
    const column = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 2.4, 22), mats.marble);
    shaft.position.y = 1.2;
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.16, 0.52), mats.marble);
    top.position.y = 2.44;
    const base = top.clone();
    base.position.y = 0.08;
    column.add(shaft, top, base);
    column.position.set(i * 1.45, 0, -5.6 - Math.abs(i) * 0.18);
    column.castShadow = true;
    themes.add(column);
  }
  const confucius = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.28, 1.25, 8, 18),
    new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.72 })
  );
  confucius.position.set(2.7, 1.05, -1.9);
  confucius.userData.bob = true;
  confucius.castShadow = true;
  themes.add(confucius);
  const label = makeText('孔子 GLB 占位', 0.105, 0xfff4da, 0.88);
  label.position.set(2.35, 2.05, -1.9);
  themes.add(label);
}

function buildBioTheme() {
  scene.background.set(0x09261f);
  scene.fog.color.set(0x09261f);
  for (let i = 0; i < 34; i += 1) {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.1, 2.2 + Math.random() * 1.4, 8), new THREE.MeshStandardMaterial({ color: 0x6a4b2b, roughness: 0.9 }));
    trunk.position.set((Math.random() - 0.5) * 14, trunk.geometry.parameters.height / 2, -Math.random() * 10 - 2.5);
    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.52 + Math.random() * 0.35, 1.2, 8), mats.leaf);
    crown.position.set(trunk.position.x, trunk.position.y + trunk.geometry.parameters.height / 2, trunk.position.z);
    crown.userData.sway = Math.random() * 2;
    themes.add(trunk, crown);
  }
  for (let i = 0; i < 8; i += 1) {
    const butterfly = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.16), new THREE.MeshBasicMaterial({ color: i % 2 ? 0x38bdf8 : 0xfacc15, side: THREE.DoubleSide }));
    butterfly.position.set((Math.random() - 0.5) * 5, 1.6 + Math.random() * 1.6, -1.8 - Math.random() * 4);
    butterfly.userData.flutter = Math.random() * 10;
    themes.add(butterfly);
  }
}

function switchTheme(name) {
  resetViewAndFormula({ keepTheme: true });
  setMathToolsVisible(name === 'math');
  if (name === currentTheme) {
    buildTheme(name);
    rippleTransition();
    statusText.textContent = themeStatus(name);
    return;
  }
  currentTheme = name;
  setMathToolsVisible(name === 'math');
  themeButtons.forEach((button) => button.classList.toggle('active', button.dataset.theme === name));
  statusText.textContent = themeStatus(name);
  rippleTransition();
  new TWEEN.Tween(themes.scale)
    .to({ x: 0.01, y: 0.01, z: 0.01 }, 260)
    .easing(TWEEN.Easing.Quadratic.In)
    .onComplete(() => {
      buildTheme(name);
      themes.scale.setScalar(0.01);
      new TWEEN.Tween(themes.scale).to({ x: 1, y: 1, z: 1 }, 520).easing(TWEEN.Easing.Back.Out).start();
    })
    .start();
}

function themeStatus(name) {
  if (name === 'history') return '主题切到历史：孔子登场占位已就绪';
  if (name === 'bio') return '主题切到生物：雨林教室已就绪';
  return '数学空间：拖动公式展开 3D 勾股教具';
}

function resetViewAndFormula(options = {}) {
  grabbed = null;
  xrGrab.clear();
  controls.enabled = true;
  controls.target.copy(initialControlTarget);
  camera.position.copy(initialCameraPosition);
  camera.lookAt(controls.target);
  controls.update();

  interactive.forEach((obj) => {
    if (obj.userData.home) {
      classroom.attach(obj);
      obj.position.copy(obj.userData.home);
      obj.rotation.set(0, 0, 0);
      obj.scale.set(1, 1, 1);
      formulaDocked = true;
    }
  });

  pythagorasGroup.visible = false;
  pythagorasGroup.scale.setScalar(0.001);
  setMathToolsVisible(currentTheme === 'math');
  if (!options.keepTheme) {
    statusText.textContent = themeStatus(currentTheme);
  }
}

function setMathToolsVisible(visible) {
  mathOnlyObjects.forEach((obj) => {
    obj.visible = visible;
  });
}

function rippleTransition() {
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.2, 0.23, 96),
    new THREE.MeshBasicMaterial({ color: 0x9be7ff, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
  );
  ring.position.set(0, 1.55, -1.15);
  ring.rotation.x = Math.PI / 2;
  transitionGroup.add(ring);
  new TWEEN.Tween(ring.scale).to({ x: 36, y: 36, z: 36 }, 950).easing(TWEEN.Easing.Cubic.Out).start();
  new TWEEN.Tween(ring.material).to({ opacity: 0 }, 950).onComplete(() => transitionGroup.remove(ring)).start();
}

function setupDesktopGrab() {
  renderer.domElement.addEventListener('pointerdown', (event) => {
    if (currentTheme !== 'math') return;
    setPointer(event);
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(activeInteractiveObjects(), true)[0];
    if (!hit) return;
    grabbed = hit.object;
    formulaDocked = false;
    controls.enabled = false;
    statusText.textContent = '公式已抓取：松手后会生成三个真实大小的正方形';
  });

  renderer.domElement.addEventListener('pointermove', (event) => {
    if (!grabbed) return;
    setPointer(event);
    raycaster.setFromCamera(pointer, camera);
    raycaster.ray.intersectPlane(grabPlane, pointerHit);
    grabbed.position.lerp(pointerHit, 0.42);
    grabbed.lookAt(camera.position);
    maybeRevealPythagoras();
  });

  window.addEventListener('pointerup', () => {
    if (!grabbed) return;
    controls.enabled = true;
    grabbed = null;
  });
}

function setupXRControllers() {
  const factory = new XRControllerModelFactory();
  for (let i = 0; i < 2; i += 1) {
    const controller = renderer.xr.getController(i);
    const grip = renderer.xr.getControllerGrip(i);
    grip.add(factory.createControllerModel(grip));
    scene.add(controller, grip);

    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -3)]),
      new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 })
    );
    controller.add(line);

    controller.addEventListener('selectstart', () => {
      if (currentTheme !== 'math') return;
      raycaster.setFromXRController(controller);
      const hit = raycaster.intersectObjects(activeInteractiveObjects(), true)[0];
      if (!hit) return;
      xrGrab.set(controller, hit.object);
      formulaDocked = false;
      controller.attach(hit.object);
      statusText.textContent = 'VR 控制器已抓取公式';
    });
    controller.addEventListener('selectend', () => {
      const object = xrGrab.get(controller);
      if (!object) return;
      scene.attach(object);
      xrGrab.delete(controller);
      maybeRevealPythagoras();
    });
  }
}

function activeInteractiveObjects() {
  return interactive.filter((obj) => obj.visible);
}

function maybeRevealPythagoras() {
  if (formulaDocked || pythagorasGroup.visible) return;
  if (!grabbed || grabbed.position.distanceTo(new THREE.Vector3(0, 1.55, -0.8)) > 2.1) return;
  pythagorasGroup.visible = true;
  statusText.textContent = '抽象公式变成空间教具：a²、b²、c² 自动贴到三角形边上';
  new TWEEN.Tween(pythagorasGroup.scale)
    .to({ x: 1.35, y: 1.35, z: 1.35 }, 720)
    .easing(TWEEN.Easing.Elastic.Out)
    .start();
}

function animateScene(elapsed) {
  classroom.traverse((obj) => {
    if (obj.userData.billboard) obj.lookAt(camera.position.x, obj.position.y, camera.position.z);
  });
  themes.traverse((obj) => {
    if (obj.userData.spin) {
      obj.rotation.x += obj.userData.spin * 0.006;
      obj.rotation.y += obj.userData.spin * 0.009;
    }
    if (obj.userData.sway !== undefined) obj.rotation.z = Math.sin(elapsed + obj.userData.sway) * 0.07;
    if (obj.userData.flutter !== undefined) {
      obj.rotation.y = Math.sin(elapsed * 7 + obj.userData.flutter) * 0.8;
      obj.position.x += Math.sin(elapsed * 0.8 + obj.userData.flutter) * 0.002;
    }
    if (obj.userData.bob) obj.position.y = 1.05 + Math.sin(elapsed * 1.5) * 0.035;
  });
  interactive.forEach((obj) => {
    if (!grabbed && !xrGrabHas(obj)) obj.rotation.z = Math.sin(elapsed * 1.8 + obj.userData.pulse) * 0.018;
  });
}

function xrGrabHas(object) {
  for (const grabbedObject of xrGrab.values()) {
    if (grabbedObject === object) return true;
  }
  return false;
}

function makeText(value, size, color, opacity = 1) {
  const scale = 900;
  const fontPx = Math.max(24, Math.round(size * scale));
  const paddingX = Math.round(fontPx * 0.52);
  const paddingY = Math.round(fontPx * 0.38);
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  context.font = `700 ${fontPx}px "PingFang SC", "Microsoft YaHei", Arial, sans-serif`;
  const metrics = context.measureText(value);
  canvas.width = Math.ceil(metrics.width + paddingX * 2);
  canvas.height = Math.ceil(fontPx + paddingY * 2);
  context.font = `700 ${fontPx}px "PingFang SC", "Microsoft YaHei", Arial, sans-serif`;
  context.textBaseline = 'middle';
  context.fillStyle = `#${color.toString(16).padStart(6, '0')}`;
  context.shadowColor = 'rgba(0, 0, 0, 0.45)';
  context.shadowBlur = 8;
  context.fillText(value, paddingX, canvas.height / 2);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;

  const aspect = canvas.width / canvas.height;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(size * aspect, size * 1.35),
    new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      opacity,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  );
  mesh.userData.isLabel = true;
  return mesh;
}

function setPointer(event) {
  pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(event.clientY / window.innerHeight) * 2 + 1;
}
