import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { AnatomyRecord, Lesson } from '../data/schema';
import { resourceURL } from '../data/assets';

export type Layer = 'tube' | 'ray' | 'field' | 'detector';
export type View = 'overview' | 'frontal' | 'side' | 'oblique';
export interface PoseViewer {
  setView(view: View): void;
  setLayer(layer: Layer, visible: boolean): void;
  setAngle(angle: number): void;
  destroy(): void;
}
const colors = { stage: 0x141b1e, bone: 0xe9e2d0, ray: 0x78e6d0, panel: 0x29454b, edge: 0x73989c, tube: 0x78878b };
const vec = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

function line(from: THREE.Vector3, to: THREE.Vector3, color: number, opacity = 1) {
  return new THREE.Line(new THREE.BufferGeometry().setFromPoints([from, to]),
    new THREE.LineBasicMaterial({ color, transparent: opacity < 1, opacity }));
}

function block(width: number, height: number, depth: number, color: number) {
  return new THREE.Mesh(new THREE.BoxGeometry(width, height, depth),
    new THREE.MeshStandardMaterial({ color, roughness: 0.72 }));
}

function dispose(object: THREE.Object3D) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  object.traverse((member) => {
    if (!(member instanceof THREE.Mesh || member instanceof THREE.Line)) return;
    geometries.add(member.geometry);
    for (const material of Array.isArray(member.material) ? member.material : [member.material]) materials.add(material);
  });
  for (const geometry of geometries) geometry.dispose();
  for (const material of materials) material.dispose();
}

function projection(lesson: Lesson) {
  const desc = `${lesson.id} ${lesson.code} ${lesson.direction}`;
  const posterior = /\sPA\s|後\s*→\s*前|枕部/.test(desc);
  const lateral = /\sLAT\s|側\s*→\s*側|右\s*→\s*左|左\s*→\s*右/.test(desc);
  const oblique = /OBL|waters|肩胛骨 Y|shoulder-y|斜向/.test(desc);
  const yaw = lateral ? (lesson.direction.includes('左 → 右') ? Math.PI / 2 : -Math.PI / 2)
    : posterior ? Math.PI : 0;
  const tilt = oblique ? Math.PI / 4 : 0;
  const standing = /standing|upright|chest-|skull-|cspine-|sinuses-|face-|tspine-|clavicle|shoulder-|ac-|ribs-/.test(lesson.id);
  const footVertical = /^(foot-(ap|oblique)|calcaneus-axial)$/.test(lesson.id);
  const horizontalDetector = !footVertical && !standing && !lateral && !/cross-table|sunrise/.test(lesson.id);
  const dynamic = lesson.code === 'OPG';
  return { yaw: yaw + tilt, horizontalDetector, footVertical, dynamic, lateral };
}

function equipment(center: THREE.Vector3, yaw: number, radius: number) {
  const space = new THREE.Group();
  space.position.copy(center);
  space.rotation.y = yaw;
  const layers: Record<Layer, THREE.Group> = {
    tube: new THREE.Group(),
    ray: new THREE.Group(),
    field: new THREE.Group(),
    detector: new THREE.Group(),
  };
  const distance = 0.65 + radius * 0.16;
  const sourceDistance = 1.65;
  const width = radius * 1.63;
  const height = radius * 1.9;
  const detector = block(width, height, 0.065, colors.panel);
  detector.position.z = -distance;
  detector.add(new THREE.LineSegments(new THREE.EdgesGeometry(detector.geometry),
    new THREE.LineBasicMaterial({ color: colors.edge })));
  layers.detector.add(detector);
  const tube = block(0.34, 0.36, 0.32, colors.tube);
  const collimator = block(0.23, 0.23, 0.1, 0x394d51);
  const face = block(0.15, 0.15, 0.01, 0xa7d2cb);
  tube.position.z = 0.22;
  collimator.position.z = 0.04;
  face.position.z = -0.015;
  layers.tube.add(tube, collimator, face);
  const mark = new THREE.Mesh(new THREE.RingGeometry(0.034, 0.048, 24),
    new THREE.MeshBasicMaterial({ color: colors.ray, depthTest: false, side: THREE.DoubleSide }));
  mark.renderOrder = 4;

  function setAngle(degrees: number) {
    for (const node of [layers.ray, layers.field]) {
      dispose(node);
      node.clear();
    }
    const radians = THREE.MathUtils.degToRad(degrees);
    const direction = vec(0, Math.sin(radians), -Math.cos(radians));
    const start = direction.clone().multiplyScalar(-sourceDistance);
    const end = direction.clone().multiplyScalar(distance / Math.cos(radians));
    layers.tube.position.copy(start);
    layers.tube.rotation.x = radians;
    layers.ray.add(line(start, end, colors.ray), mark);
    const arrow = new THREE.ArrowHelper(direction, start.clone().addScaledVector(direction, 0.13),
      sourceDistance * 0.58, colors.ray, 0.15, 0.1);
    layers.ray.add(arrow);
    const area = [
      vec(-width * 0.37, -height * 0.37, -distance + 0.04),
      vec(width * 0.37, -height * 0.37, -distance + 0.04),
      vec(width * 0.37, height * 0.37, -distance + 0.04),
      vec(-width * 0.37, height * 0.37, -distance + 0.04),
    ].map((corner) => corner.add(vec(0, end.y * 0.28, 0)));
    for (const [i, corner] of area.entries()) {
      layers.field.add(line(start, corner, colors.ray, 0.35), line(corner, area[(i + 1) % area.length], colors.ray, 0.72));
    }
  }

  space.add(...Object.values(layers));
  return { space, layers, setAngle };
}

export function initialAngle(lesson: Lesson) {
  const match = lesson.angle?.match(/(\d+)(?:\s*[–-]\s*(\d+))?\s*°/);
  if (!match) return 0;
  const amount = match[2] ? (Number(match[1]) + Number(match[2])) / 2 : Number(match[1]);
  return lesson.direction.includes('尾側') || lesson.angle?.includes('尾側') ? -amount : amount;
}

export async function createPoseViewer(
  host: HTMLElement,
  lesson: Lesson,
  asset: AnatomyRecord,
  callbacks: { onRotate(): void; onContext(active: boolean): void },
): Promise<PoseViewer> {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(colors.stage);
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  const imported = await new GLTFLoader().loadAsync(resourceURL(asset.model)).catch((error: unknown) => {
    renderer.dispose();
    renderer.forceContextLoss();
    throw error;
  });
  const canvas = renderer.domElement;
  canvas.tabIndex = 0;
  canvas.setAttribute('aria-label', '3D 擺位。拖曳或按方向鍵旋轉。');
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const bones = imported.scene;
  const boneMaterial = new THREE.MeshStandardMaterial({ color: colors.bone, roughness: 0.75 });
  const oldMaterials = new Set<THREE.Material>();
  bones.traverse((member) => {
    if (!(member instanceof THREE.Mesh) || lesson.id.startsWith('abdomen-')) return;
    for (const material of Array.isArray(member.material) ? member.material : [member.material]) oldMaterials.add(material);
    member.material = boneMaterial;
  });
  oldMaterials.forEach((material) => material.dispose());
  if (!oldMaterials.size) boneMaterial.dispose();

  const layout = projection(lesson);
  const origin = asset.center ? new THREE.Vector3(...asset.center) : vec(0, 0, 0);
  if (lesson.id === 'chest-pa') origin.set(0, 0.143, -0.36);
  if (lesson.id === 'knee-ap') origin.set(-0.07, -0.09, 0.10);
  const rig = equipment(origin, layout.yaw, lesson.id.startsWith('chest-') ? 1.12 : 0.80);
  const study = new THREE.Group();
  if (layout.footVertical) rig.space.rotateX(lesson.id === 'calcaneus-axial' ? Math.PI / 2 : -Math.PI / 2);
  if (lesson.id === 'hip-cross-table-lateral') bones.rotateX(-Math.PI / 2);
  study.add(bones);
  if (!layout.dynamic) {
    study.add(rig.space);
    rig.setAngle(initialAngle(lesson));
  }
  if (layout.horizontalDetector) study.rotation.x = -Math.PI / 2;
  scene.add(study);

  const grid = new THREE.GridHelper(12, 36, 0x283538, 0x283538);
  grid.position.y = layout.horizontalDetector ? -0.83 : -1.22;
  scene.add(grid, new THREE.HemisphereLight(0xf2f7f0, 0x58646b, 2.1));
  const key = new THREE.DirectionalLight(0xfff6df, 2);
  key.position.set(-3, 4, -4.5);
  const fill = new THREE.DirectionalLight(0xd0e5ee, 1.4);
  fill.position.set(3, 2, 4);
  scene.add(key, fill);
  scene.fog = new THREE.Fog(colors.stage, 6, 10.5);

  const camera = new THREE.OrthographicCamera(-2, 2, 1.5, -1.5, 0.01, 25);
  const orbit = new THREE.Spherical();
  const aim = layout.horizontalDetector || layout.footVertical ? vec(0, 0.38, 0) : vec(0, 0.10, 0);
  let lastWidth = 0;
  let lastHeight = 0;
  let frame = 0;
  let contextActive = true;
  const draw = () => {
    frame = 0;
    const { clientWidth: width, clientHeight: height } = host;
    if (!width || !height || !contextActive) return;
    if (lastWidth !== width || lastHeight !== height) {
      const half = Math.max(layout.horizontalDetector || layout.footVertical ? 3.13 : 2.9, 3.85 * height / width) / 2;
      camera.left = -half * width / height;
      camera.right = -camera.left;
      camera.top = half;
      camera.bottom = -half;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      lastWidth = width;
      lastHeight = height;
    }
    camera.position.setFromSpherical(orbit).add(aim);
    camera.lookAt(aim);
    renderer.render(scene, camera);
  };
  const schedule = () => { if (!frame) frame = requestAnimationFrame(draw); };
  function setView(view: View) {
    const sourceSide = layout.yaw > 2 ? -1 : 1;
    const lateralSign = layout.lateral ? -1 : 1;
    const overview = layout.horizontalDetector || layout.footVertical ? vec(3.2, 2.7, 4.2)
      : vec(3.4 * lateralSign, 1.25, 4.5 * sourceSide);
    const preset = {
      overview, frontal: vec(0, layout.horizontalDetector ? 5.6 : 0.24, layout.horizontalDetector ? 0.12 : 5.5),
      side: vec(5.4, layout.horizontalDetector ? 0.62 : 0.26, 0.03), oblique: vec(-4.0, 2.3, 3.65 * sourceSide),
    };
    orbit.setFromVector3(preset[view].sub(aim));
    schedule();
  }

  function rotate(theta: number, phi: number) {
    orbit.theta += theta;
    orbit.phi = THREE.MathUtils.clamp(orbit.phi + phi, 0.06, Math.PI * 0.90);
    callbacks.onRotate();
    schedule();
  }

  let pointer: { id: number; x: number; y: number } | undefined;
  canvas.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || pointer) return;
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (pointer?.id !== event.pointerId) return;
    rotate((pointer.x - event.clientX) * 0.008, (pointer.y - event.clientY) * 0.008);
    pointer.x = event.clientX;
    pointer.y = event.clientY;
  });
  canvas.addEventListener('lostpointercapture', () => { pointer = undefined; });
  const arrows = new Map([['ArrowLeft', [-0.18, 0]], ['ArrowRight', [0.18, 0]], ['ArrowUp', [0, -0.16]], ['ArrowDown', [0, 0.16]]]);
  canvas.addEventListener('keydown', (event) => {
    const turn = arrows.get(event.key);
    if (!turn) return;
    event.preventDefault();
    rotate(turn[0], turn[1]);
  });
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    contextActive = false;
    callbacks.onContext(false);
  });
  canvas.addEventListener('webglcontextrestored', () => {
    contextActive = true;
    callbacks.onContext(true);
    schedule();
  });
  host.append(canvas);
  setView('overview');
  draw();
  const observer = new ResizeObserver(schedule);
  observer.observe(host);

  return {
    setView,
    setLayer(layer, visible) {
      rig.layers[layer].visible = visible;
      schedule();
    },
    setAngle(angle) {
      if (layout.dynamic) return;
      rig.setAngle(THREE.MathUtils.clamp(angle, -55, 55));
      schedule();
    },
    destroy() {
      observer.disconnect();
      if (frame) cancelAnimationFrame(frame);
      dispose(scene);
      if (layout.dynamic) dispose(rig.space);
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
