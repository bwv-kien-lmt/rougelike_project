import {
  BoxGeometry, BufferGeometry, DirectionalLight, Fog, Group, HemisphereLight, LineBasicMaterial,
  LineSegments, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, RingGeometry, Vector3,
} from 'three';
import type { Material, Scene } from 'three';
import { arenaConfig } from '../game/config';

export function buildArena(scene: Scene) {
  const { halfWidth, halfDepth, spawn } = arenaConfig;
  const width = halfWidth * 2;
  const depth = halfDepth * 2;
  const structure = new Group();
  scene.add(structure);
  scene.fog = new Fog(0x0b1017, 36, 73);

  const floor = new MeshStandardMaterial({ color: 0x25343e, roughness: 0.88 });
  const side = new MeshStandardMaterial({ color: 0x19232c, roughness: 0.72 });
  const steel = new MeshStandardMaterial({ color: 0x3a4c57, metalness: 0.35, roughness: 0.65 });
  const foundation = new MeshStandardMaterial({ color: 0x121a22, roughness: 1 });
  const brass = new MeshStandardMaterial({ color: 0x986743, metalness: 0.25, roughness: 0.7 });
  const paint = new MeshBasicMaterial({ color: 0x967459, fog: true });
  const dimPaint = new MeshBasicMaterial({ color: 0x5d7479, fog: true });
  const lamp = new MeshBasicMaterial({ color: 0xffb274, fog: true });

  function box(w: number, h: number, d: number, x: number, y: number, z: number,
    material: Material | Material[], raised = false) {
    const block = new Mesh(new BoxGeometry(w, h, d), material);
    block.position.set(x, y, z);
    block.castShadow = raised;
    block.receiveShadow = true;
    structure.add(block);
    return block;
  }

  function ring(radius: number, lineWidth: number, material: Material) {
    const marking = new Mesh(new RingGeometry(radius - lineWidth, radius, 96), material);
    marking.rotation.x = -Math.PI / 2;
    marking.position.set(spawn.x, 0.017, spawn.z);
    structure.add(marking);
  }

  const bedrock = new Mesh(new PlaneGeometry(150, 150), foundation);
  bedrock.rotation.x = -Math.PI / 2;
  bedrock.position.y = -1.48;
  bedrock.receiveShadow = true;
  structure.add(bedrock);

  box(width + 3.6, 0.26, depth + 3.6, 0, -1.34, 0, side);
  box(width + 2.1, 0.96, depth + 2.1, 0, -0.77, 0, foundation, true);
  box(width + 1.0, 0.28, depth + 1.0, 0, -0.36, 0, steel);
  box(width, 0.24, depth, 0, -0.12, 0, [side, side, floor, side, side, side]);

  const vertices: Vector3[] = [];
  for (let x = -halfWidth + 1; x < halfWidth; x += 1) {
    vertices.push(new Vector3(x, 0.008, -halfDepth), new Vector3(x, 0.008, halfDepth));
  }
  for (let z = -halfDepth + 1; z < halfDepth; z += 1) {
    vertices.push(new Vector3(-halfWidth, 0.008, z), new Vector3(halfWidth, 0.008, z));
  }
  structure.add(new LineSegments(new BufferGeometry().setFromPoints(vertices),
    new LineBasicMaterial({ color: 0x7d929d, transparent: true, opacity: 0.23 })));

  ring(4.3, 0.045, dimPaint);
  ring(3.84, 0.035, dimPaint);
  ring(1.22, 0.04, paint);
  for (let n = 0; n < 12; n += 1) {
    const angle = n * Math.PI / 6;
    const marker = box(0.075, 0.017, n % 3 === 0 ? 0.53 : 0.26,
      spawn.x + Math.sin(angle) * 4.65, 0.014, spawn.z + Math.cos(angle) * 4.65, dimPaint);
    marker.rotation.y = angle;
  }

  for (const sideSign of [-1, 1]) {
    box(width - 0.2, 0.012, 0.06, 0, 0.012, sideSign * (halfDepth - 0.22), paint);
    box(0.06, 0.012, depth - 0.5, sideSign * (halfWidth - 0.13), 0.012, 0, paint);
    box(width + 1.1, 0.2, 0.36, 0, 0.06, sideSign * (halfDepth + 0.34), steel, true);
    box(0.36, 0.2, depth + 1.0, sideSign * (halfWidth + 0.34), 0.06, 0, steel, true);

    for (const x of [-halfWidth + 0.7, halfWidth - 0.7]) {
      const z = sideSign * (halfDepth + 0.66);
      box(1.88, 0.26, 0.95, x, 0.01, z, side, true);
      box(0.82, 1.75, 0.61, x, 1, z, steel, true);
      box(0.92, 0.17, 0.72, x, 1.91, z, brass, true);
      box(0.57, 0.063, 0.46, x, 2.03, z, lamp);
      box(0.55, 0.11, 0.03, x, 1.51, z - sideSign * 0.31, lamp);
    }

    for (const x of [-8, 0, 8]) {
      const z = sideSign * (halfDepth + 0.76);
      box(1.35, 0.31, 0.54, x, 0.1, z, side, true);
      box(0.98, 0.055, 0.25, x, 0.28, z, steel);
      box(0.64, 0.042, 0.035, x, 0.31, z - sideSign * 0.09, lamp);
    }

    for (const z of [-6, 2, 7]) {
      const x = sideSign * (halfWidth + 0.55);
      box(0.62, 0.67, 1.08, x, -0.48, z, steel, true);
      box(0.05, 0.085, 0.63, x + sideSign * 0.32, -0.39, z, lamp);
    }

    for (let notch = 0; notch < 5; notch += 1) {
      const stripe = box(0.13, 0.013, 0.63, -0.65 + notch * 0.33, 0.013,
        sideSign * (halfDepth - 0.63), paint);
      stripe.rotation.y = -Math.PI / 4;
    }
  }

  const daylight = new DirectionalLight(0xffdec1, 2.55);
  daylight.position.set(-11, 18, -10);
  daylight.castShadow = true;
  daylight.shadow.mapSize.set(2048, 2048);
  daylight.shadow.camera.left = -21;
  daylight.shadow.camera.right = 21;
  daylight.shadow.camera.top = 19;
  daylight.shadow.camera.bottom = -19;
  daylight.shadow.camera.far = 55;
  daylight.shadow.normalBias = 0.035;
  scene.add(daylight, new HemisphereLight(0x9fcddc, 0x515060, 1.55));
}

export function buildAimIndicator() {
  const marker = new Group();
  const ink = new MeshBasicMaterial({ color: 0xabfff4, depthWrite: false, fog: false });
  const ring = new Mesh(new RingGeometry(0.37, 0.43, 40), ink);
  ring.rotation.x = -Math.PI / 2;
  marker.add(ring);

  const dot = new Mesh(new PlaneGeometry(0.095, 0.095), ink);
  dot.rotation.set(-Math.PI / 2, 0, Math.PI / 4);
  marker.add(dot);

  for (let n = 0; n < 4; n += 1) {
    const angle = n * Math.PI / 2;
    const tick = new Mesh(new PlaneGeometry(0.055, 0.23), ink);
    tick.rotation.set(-Math.PI / 2, 0, angle);
    tick.position.set(Math.sin(angle) * 0.49, 0, Math.cos(angle) * 0.49);
    marker.add(tick);
  }
  return marker;
}
