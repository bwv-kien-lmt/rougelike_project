import {
  Box3, BoxGeometry, BufferGeometry, Color, CylinderGeometry, DirectionalLight, DoubleSide, Float32BufferAttribute, Fog,
  Group, HemisphereLight, IcosahedronGeometry, InstancedMesh, MathUtils, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, Object3D, OctahedronGeometry, PlaneGeometry, ShaderMaterial, Vector3,
} from 'three';
import type { Camera, Matrix4, Scene } from 'three';
import { arenaConfig } from '../game/config';

type Point = readonly [number, number];
type XYZ = readonly [number, number, number];

function edgeHeight(min: number, max: number, half: number, slope: number) {
  if (min > half) return slope < 0 ? (min - half) / -slope : Infinity;
  if (max < -half) return slope > 0 ? (-half - max) / slope : Infinity;
  return 0;
}

function squashY(matrix: Matrix4, scale: number, base: number) {
  const e = matrix.elements;
  e[1] *= scale;
  e[5] *= scale;
  e[9] *= scale;
  e[13] = base + (e[13] - base) * scale;
}

const tones = {
  asphalt: 0x46545b,
  crossroad: 0x3d4a50,
  shoulder: 0x576166,
  repair: 0x344349,
  erosion: 0x606a6b,
  dust: 0x777466,
  paint: 0x96917a,
  curb: 0x9e926e,
  fissure: 0x273439,
} as const;

const riftOutline: readonly Point[] = [
  [-3.22, 0.36], [-2.01, 0.86], [-2.29, 2.08], [-1.32, 1.72], [-1.44, 3.14],
  [-0.51, 2.90], [-0.76, 4.52], [0.23, 3.63], [0.65, 4.02], [1.01, 2.87],
  [1.49, 3.00], [1.30, 2.16], [2.38, 2.54], [2.05, 1.19], [3.07, 0.97],
  [2.54, 0.57], [1.58, 0.20], [0.39, 0.04], [-1.56, 0.07],
];

const riftFragment = /* glsl */ `
  varying vec2 local;
  uniform float time;
  void main() {
    vec2 v = (local - vec2(0.0, 1.5)) * vec2(0.36, 0.42);
    float radius = length(v);
    float breath = 0.5 + 0.5 * sin(time * 1.3);
    float warp = sin(local.x * 2.8 + sin(local.y * 3.0 - time) * 0.55);
    float current = abs(sin(local.x * 5.0 - local.y * 3.3 + warp * 1.3 - time * 1.22));
    float striations = pow(current, 19.0) * smoothstep(0.28, 0.94, radius);
    float horizon = pow(max(0.0, 1.0 - abs(local.y - 0.56) * 2.2), 5.0);
    float dark = 1.0 - smoothstep(0.12, 0.82, radius);
    vec3 color = mix(vec3(0.025, 0.25, 0.27), vec3(0.003, 0.011, 0.022), dark);
    color += vec3(0.037, 0.46, 0.39) * striations * (0.61 + breath * 0.15);
    color += vec3(0.13, 0.42, 0.32) * horizon;
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`;

// Separate vertex colors keep the worn paint, asphalt strata and scars to one floor draw.
function buildStreet(halfWidth: number, halfDepth: number, random: () => number) {
  const positions: number[] = [];
  const colors: number[] = [];
  const shade = new Color();
  function polygon(points: readonly Point[], height: number, color: number, gain = 1) {
    shade.setHex(color).multiplyScalar(gain);
    for (let n = 1; n < points.length - 1; n += 1) {
      for (const [x, z] of [points[0], points[n], points[n + 1]]) {
        positions.push(x, height, z);
        colors.push(shade.r, shade.g, shade.b);
      }
    }
  }
  function rectangle(x: number, z: number, w: number, d: number, y: number, color: number, gain = 1) {
    polygon([[x - w / 2, z - d / 2], [x - w / 2, z + d / 2], [x + w / 2, z + d / 2],
      [x + w / 2, z - d / 2]], y, color, gain);
  }
  function line([x, z]: Point, [nextX, nextZ]: Point, width: number, y: number, color: number, gain = 1) {
    const length = Math.hypot(nextX - x, nextZ - z);
    const dx = (nextZ - z) * width / length / 2;
    const dz = (x - nextX) * width / length / 2;
    polygon([[x - dx, z - dz], [nextX - dx, nextZ - dz], [nextX + dx, nextZ + dz], [x + dx, z + dz]],
      y, color, gain);
  }
  const width = halfWidth * 2;
  const depth = halfDepth * 2;
  rectangle(0, 0, width, depth, 0, tones.asphalt);
  rectangle(0, 0, 10.5, depth, 0.001, tones.crossroad);
  rectangle(0, 0, width, 7.2, 0.002, tones.crossroad);
  rectangle(0, 0, 10.5, 7.2, 0.003, tones.asphalt, 1.19);

  // Four fractured sidewalk corners frame the intersection without raising the floor.
  for (const side of [-1, 1]) {
    for (const facing of [-1, 1]) {
      for (const [index, at] of [4.94, 6.52, 8.17].entries()) {
        const x = side * (9.35 - index * 0.2);
        rectangle(x, facing * at, 6.1 - index * 0.28, 1.45, 0.004, tones.shoulder, 0.88 + index * 0.038);
        for (const seam of [7.1, 9.35, 11.58]) {
          rectangle(side * seam, facing * at, 0.041, 1.45, 0.005, tones.fissure, 1.37);
        }
      }
      for (let stripe = 0; stripe < 8; stripe += 1) {
        const x = -4.36 + stripe * 1.24;
        const z = -2.44 + stripe * 0.70;
        rectangle(x, facing * 4.58 + (random() - 0.5) * 0.13, 0.58, 1.28 - random() * 0.32,
          0.008, tones.paint, 0.70 + random() * 0.21);
        rectangle(side * 6.34, z, 1.26 - random() * 0.34, 0.31, 0.008, tones.paint, 0.70 + random() * 0.20);
      }
    }
    for (const lane of [-0.13, 0.13]) {
      for (const along of [6.49, 8.42, 9.40]) {
        rectangle(lane, side * along, 0.066, along > 9 ? 0.55 : 1.27, 0.009, tones.curb, 0.74);
      }
      for (const along of [8.56, 10.46, 12.34]) {
        rectangle(side * along, lane, 1.20, 0.064, 0.009, tones.curb, 0.74);
      }
    }
  }

  for (let i = 0; i < 67; i += 1) {
    const x = (random() - 0.5) * (width - 3);
    const z = (random() - 0.5) * (depth - 3.7);
    const w = 0.18 + random() * 1.36;
    const d = 0.10 + random() * 0.72;
    polygon([[x - w, z], [x - 0.4 * w, z + d], [x + w, z + d * 0.57], [x + w * 0.62, z - d * 0.50],
      [x - w * 0.77, z - d]], 0.006, i % 3 ? tones.repair : tones.erosion, 0.97 + random() * 0.21);
  }
  for (let i = 0; i < 1450; i += 1) {
    const x = (random() - 0.5) * (width - 0.21);
    const z = (random() - 0.5) * (depth - 0.21);
    rectangle(x, z, 0.024 + random() * 0.13, 0.017 + random() * 0.058, 0.011,
      i % 3 ? tones.repair : tones.dust, 0.82 + random() * 0.35);
  }

  for (const [x, z, dx, dz] of [
    [-3.2, -halfDepth, 1.04, 0.62], [-1.8, -halfDepth, -0.72, 0.71], [-4.7, -halfDepth, -0.95, 0.33],
    [halfWidth, -6.78, -1.00, 0.51], [-halfWidth, 5.56, 0.71, -0.45], [7.44, halfDepth, -0.91, -0.45],
  ]) {
    let from: Point = [x, z];
    for (let i = 0; i < 7; i += 1) {
      const next: Point = [from[0] + dx + (random() - 0.5) * 1.02, from[1] + dz + (random() - 0.5) * 0.72];
      const thickness = 0.17 - i * 0.019;
      line(from, next, thickness, 0.015, tones.fissure);
      line([from[0] + 0.052, from[1]], [next[0] + 0.049, next[1]], thickness * 0.24, 0.016, tones.erosion);
      const twig: Point = [from[0] - dz * (0.61 + random()), from[1] + dx * (0.41 + random() * 0.65)];
      line(from, twig, thickness * 0.40, 0.016, tones.fissure);
      from = next;
    }
  }
  for (const side of [-1, 1]) {
    rectangle(0, side * (halfDepth - 0.055), width, 0.11, 0.023, tones.curb, 0.87);
    rectangle(side * (halfWidth - 0.055), 0, 0.11, depth - 0.22, 0.023, tones.curb, 0.87);
  }
  const shape = new BufferGeometry();
  shape.setAttribute('position', new Float32BufferAttribute(positions, 3));
  shape.setAttribute('color', new Float32BufferAttribute(colors, 3));
  shape.computeVertexNormals();
  const street = new Mesh(shape, new MeshStandardMaterial({ vertexColors: true, roughness: 0.98 }));
  street.receiveShadow = true;
  return street;
}

export function buildVarkhaArena(scene: Scene, shadowSize: 1024 | 2048 = 2048) {
  const { halfWidth, halfDepth } = arenaConfig;
  const root = new Group();
  root.name = 'Giao lộ Khe Nứt';
  scene.add(root);
  const sky = new Color(0x19252b);
  scene.background = sky;
  scene.fog = new Fog(sky, 39, 78);

  let seed = 49271;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const outerRoad = new Mesh(new PlaneGeometry(170, 170), new MeshBasicMaterial({ color: 0x293132 }));
  outerRoad.rotation.x = -Math.PI / 2;
  outerRoad.position.y = -0.25;
  root.add(outerRoad, buildStreet(halfWidth, halfDepth, random));

  const box = new BoxGeometry(1, 1, 1);
  const chip = new IcosahedronGeometry(1, 0);
  const masonry = new MeshStandardMaterial({ color: 0x666563, roughness: 0.94 });
  const rock = new MeshStandardMaterial({ color: 0x414749, roughness: 0.89 });
  const steel = new MeshStandardMaterial({ color: 0x354650, roughness: 0.60, metalness: 0.32 });
  const oxidized = new MeshStandardMaterial({ color: 0x736051, roughness: 0.78, metalness: 0.16 });
  const glass = new MeshStandardMaterial({ color: 0x32575c, roughness: 0.38, metalness: 0.24, emissive: 0x1b383c });
  const gateRim = new MeshStandardMaterial({
    color: 0x488f83, roughness: 0.58, metalness: 0.22, emissive: 0x34ba9d, emissiveIntensity: 0.82, side: DoubleSide,
  });
  const air = new MeshStandardMaterial({ color: 0x358a81, emissive: 0x21b096, emissiveIntensity: 0.55, roughness: 0.82 });
  const temp = new Object3D();
  const up = new Vector3(0, 1, 0);
  const rubbleData: { position: XYZ; scale: XYZ; rotation: XYZ; tint: Color }[] = [];
  const terrain: Group[] = [];

  function block(parent: Group, at: XYZ, size: XYZ, surface: MeshStandardMaterial, rotation: XYZ = [0, 0, 0]) {
    const mesh = new Mesh(box, surface);
    mesh.position.set(...at);
    mesh.scale.set(...size);
    mesh.rotation.set(...rotation);
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  function plank(parent: Group, from: XYZ, to: XYZ, width: number, surface: MeshStandardMaterial) {
    const a = new Vector3(...from);
    const delta = new Vector3(...to).sub(a);
    const center = a.addScaledVector(delta, 0.5);
    const mesh = block(parent, [center.x, center.y, center.z], [width, delta.length(), width], surface);
    mesh.quaternion.setFromUnitVectors(up, delta.normalize());
    return mesh;
  }
  function landmark(name: string, x: number, z: number) {
    const ruin = new Group();
    ruin.name = name;
    ruin.position.set(x, -0.25, z);
    root.add(ruin);
    terrain.push(ruin);
    return ruin;
  }
  function chips(x: number, z: number, width: number, depth: number, count: number) {
    for (let i = 0; i < count; i += 1) {
      const height = 0.07 + random() * 0.28;
      rubbleData.push({
        position: [x + (random() - 0.5) * width, -0.25 + height * 0.52, z + (random() - 0.5) * depth],
        scale: [0.13 + random() * 0.46, height, 0.16 + random() * 0.53],
        rotation: [random() * 0.63, random() * Math.PI, random() * 0.37],
        tint: new Color(i % 4 === 0 ? 0x927c67 : 0x667075).multiplyScalar(0.58 + random() * 0.37),
      });
    }
  }

  // A sheared transit entrance still has its roof beam, tiled piers and a few panes of glass.
  const passage = landmark('Lối vào nhà ga', -8.45, -halfDepth - 1.93);
  block(passage, [0, 0.19, 0], [5.52, 0.38, 2.01], masonry);
  for (const [index, x] of [-2.31, -0.98, 1.22, 2.46].entries()) {
    const h = [2.78, 2.58, 1.82, 0.95][index];
    block(passage, [x, h / 2 + 0.37, -0.17], [0.46, h, 0.94], masonry, [0, 0, (index - 1) * 0.083]);
    block(passage, [x + 0.067, h / 2 + 0.40, 0.34], [0.39, h * 0.96, 0.16], rock);
    plank(passage, [x, h + 0.32, 0.11], [x + 0.32, h + 0.79 - index * 0.07, 0.17], 0.054, oxidized);
  }
  block(passage, [-1.66, 3.11, -0.14], [2.20, 0.25, 1.62], masonry, [0, 0, -0.09]);
  plank(passage, [-2.58, 2.83, 0.78], [1.43, 1.88, 0.60], 0.10, steel);
  block(passage, [-1.53, 1.66, 0.39], [0.64, 1.56, 0.06], glass, [0, 0, -0.12]);
  block(passage, [0.29, 1.11, 0.47], [0.69, 0.82, 0.05], glass, [0.12, 0.07, 0.30]);
  block(passage, [0.92, 0.43, 0.49], [1.87, 0.26, 0.91], rock, [0.1, -0.27, -0.19]);
  chips(-8.4, -halfDepth - 1.46, 6.7, 1.8, 25);

  // Torn facade with window voids and bare reinforcing bars.
  const facade = landmark('Mặt tiền đổ nát', 6.31, -halfDepth - 2.83);
  block(facade, [0, 0.41, 0], [5.84, 0.82, 1.46], rock);
  for (const [index, x] of [-2.47, -1.28, 0.11, 1.58, 2.58].entries()) {
    const h = [2.43, 3.83, 3.25, 2.46, 1.39][index];
    block(facade, [x, h / 2 + 0.34, 0], [0.45, h, 1.22], masonry, [0, 0, 0.04 - index * 0.027]);
    for (const offset of [-0.18, 0.13]) {
      plank(facade, [x + offset, h + 0.28, 0.13], [x + offset + 0.19, h + 0.90, 0.34], 0.048, oxidized);
    }
  }
  block(facade, [-0.67, 3.52, 0], [2.31, 0.27, 1.48], masonry, [0, 0, -0.15]);
  block(facade, [0.31, 1.84, 0], [4.51, 0.27, 1.43], masonry, [0, 0, -0.07]);
  block(facade, [-1.89, 0.73, 0.61], [1.41, 0.32, 1.04], rock, [0.13, -0.32, 0.20]);
  chips(6.4, -halfDepth - 1.66, 6.3, 2.1, 24);

  const wreckBase = landmark('Xe bỏ lại', halfWidth + 1.36, -5.75);
  const wreck = new Group();
  wreck.position.y = 0.03;
  wreck.rotation.set(0.07, -0.31, 0.18);
  wreckBase.add(wreck);
  block(wreck, [0, 0.38, 0], [1.43, 0.45, 2.82], oxidized, [0, 0, 0.08]);
  block(wreck, [0.02, 0.82, 0.25], [1.19, 0.21, 1.22], steel, [-0.14, 0, -0.06]);
  block(wreck, [0.03, 0.65, -0.37], [1.09, 0.39, 0.19], glass, [-0.49, 0, 0]);
  block(wreck, [0.16, 0.55, -1.06], [1.18, 0.13, 0.80], oxidized, [0.28, 0.09, 0.12]);
  const tire = new CylinderGeometry(0.28, 0.28, 0.21, 9);
  tire.rotateZ(Math.PI / 2);
  for (const side of [-1, 1]) {
    for (const z of [-0.82, 0.87]) {
      const wheel = new Mesh(tire, rock);
      wheel.position.set(side * 0.71, 0.25, z);
      wreck.add(wheel);
    }
    block(wreck, [side * 0.46, 0.47, -1.38], [0.27, 0.13, 0.07], masonry);
  }

  for (const side of [-1, 1]) {
    const x = side * (halfWidth + 1.33);
    const crossing = landmark(side < 0 ? 'Đèn giao thông phía tây' : 'Đèn giao thông phía đông', x, side * 4.85);
    block(crossing, [0, 0.16, 0], [0.66, 0.32, 0.68], masonry);
    plank(crossing, [0, 0.26, 0], [side * 0.63, 2.16, 0.28], 0.097, steel);
    plank(crossing, [side * 0.63, 2.16, 0.28], [side * 0.95, 2.21, 1.69], 0.073, oxidized);
    const signal = block(crossing, [side * 0.94, 1.96, 1.51], [0.30, 0.54, 0.38], rock, [0.13, 0.1, side * 0.17]);
    for (const dy of [-0.14, 0, 0.14]) {
      const lens = new Mesh(chip, glass);
      signal.add(lens);
      lens.scale.set(0.32, 0.097, 0.13);
      lens.position.set(-side * 0.50, dy * 1.8, 0);
    }
    for (const z of [-7.75, -3.15, 2.63, 7.47]) {
      block(root, [x - side * 0.40, -0.09, z], [0.77, 0.32, 2.44], masonry, [0, side * 0.11, 0]);
      chips(x + side * 0.60, z, 1.94, 2.77, 10);
    }
  }
  for (const x of [-10.5, -5.3, 5.9, 10.7]) {
    block(root, [x, -0.14, halfDepth + 0.53], [2.86, 0.23, 0.74], masonry, [0, x * 0.018, 0]);
    chips(x, halfDepth + 1.62, 3.9, 2.73, 12);
  }

  const rubbleShape = new OctahedronGeometry(1);
  const rubble = new InstancedMesh(rubbleShape, new MeshStandardMaterial({ roughness: 0.97 }), rubbleData.length);
  rubbleShape.computeBoundingBox();
  const rubbleParts = rubbleData.map((data, index) => {
    temp.position.set(...data.position);
    temp.scale.set(...data.scale);
    temp.rotation.set(...data.rotation);
    temp.updateMatrix();
    rubble.setMatrixAt(index, temp.matrix);
    rubble.setColorAt(index, data.tint);
    return { original: temp.matrix.clone(), bounds: rubbleShape.boundingBox!.clone().applyMatrix4(temp.matrix), scale: 1 };
  });
  rubble.receiveShadow = true;
  root.add(rubble);

  const gate = landmark('Cổng Khe Nứt', -1.65, -halfDepth - 1.39);
  gate.rotation.y = -0.18;
  const center: Point = [0.03, 1.46];
  const fold = ([x, y]: Point) => 0.165 * x + Math.sin(y * 2.1 + x * 0.47) * 0.27;
  const veil: number[] = [];
  const frame: number[] = [];
  for (const [index, a] of riftOutline.entries()) {
    const b = riftOutline[(index + 1) % riftOutline.length];
    const outside = (p: Point, depth: number): XYZ => [center[0] + (p[0] - center[0]) * 1.075,
      center[1] + (p[1] - center[1]) * 1.082, depth + fold(p)];
    const depth = (index % 3 - 1) * 0.115;
    veil.push(...center, -0.30, ...b, fold(b), ...a, fold(a));
    frame.push(...a, fold(a), ...b, fold(b), ...outside(a, depth),
      ...b, fold(b), ...outside(b, depth - 0.06), ...outside(a, depth));
    if (index % 2 === 0) {
      const plate = new Mesh(chip, rock);
      plate.position.set(a[0] * 1.073, a[1] * 1.045, fold(a) - 0.24);
      plate.scale.set(0.51, 0.14 + random() * 0.32, 0.29);
      plate.rotation.set(index * 0.78, index * 0.17, index * 1.81);
      gate.add(plate);
    }
  }
  function surface(positions: number[]) {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
    geometry.computeVertexNormals();
    return geometry;
  }
  const voidMaterial = new ShaderMaterial({
    uniforms: { time: { value: 0 } },
    side: DoubleSide,
    vertexShader: /* glsl */ `
      varying vec2 local;
      void main() {
        local = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: riftFragment,
  });
  gate.add(new Mesh(surface(veil), voidMaterial), new Mesh(surface(frame), gateRim));
  block(gate, [0.04, 0.13, 0.0], [5.38, 0.26, 1.58], rock, [0.05, 0.04, 0]);
  const flecks = new InstancedMesh(chip, air, 24);
  root.updateMatrixWorld(true);
  // Keep the full-height world bounds. The camera can revisit an angle after any number of updates.
  const landmarks = terrain.map((ruin) => ({
    ruin,
    bounds: ruin.children.map((part) => new Box3().setFromObject(part)),
  }));
  const fleckOffsets = Array.from({ length: flecks.count }, () => {
    const x = (random() - 0.5) * 7.7;
    const y = random();
    const z = (random() - 0.5) * 2.0;
    const angle = random() * Math.PI * 2;
    const scale = 0.022 + random() * 0.061;
    // Envelope for the whole drift and spin, including the farthest reach of each mote.
    const bounds = new Box3(new Vector3(x - 0.35 - scale, 0.25 - scale, z - scale),
      new Vector3(x + 0.35 + scale, 4.74 + scale, z + scale)).applyMatrix4(gate.matrixWorld);
    return { x, y, z, angle, scale, bounds, heightScale: 1 };
  });
  gate.add(flecks);
  flecks.frustumCulled = false;

  const viewDirection = new Vector3();
  let slopeX = NaN;
  let slopeZ = NaN;
  let acrossX = 0;
  let acrossZ = 0;

  function clearScale({ min, max }: Box3, base: number) {
    if (max.y <= 0) return 1;
    // A point at height y lands at (x + y*slopeX, z + y*slopeZ) along an orthographic ray.
    // Keep the footprint outside at least one court edge over that entire height range.
    const entry = Math.max(edgeHeight(min.x, max.x, halfWidth, slopeX),
      edgeHeight(min.z, max.z, halfDepth, slopeZ));
    const ceiling = entry * 0.99 - 0.004;
    if (max.y <= ceiling) return 1;

    // Separation across the ray catches diagonal passes clear of a court corner.
    const center = ((min.x + max.x) * acrossX + (min.z + max.z) * acrossZ) / 2;
    const reach = (halfWidth + (max.x - min.x) / 2) * Math.abs(acrossX)
      + (halfDepth + (max.z - min.z) / 2) * Math.abs(acrossZ);
    const clearCorner = MathUtils.smoothstep(Math.abs(center) - reach, 0, 0.30);
    return MathUtils.lerp((ceiling - base) / (max.y - base), 1, clearCorner);
  }

  function updateClearance(camera: Camera) {
    camera.getWorldDirection(viewDirection);
    const x = viewDirection.x / -viewDirection.y;
    const z = viewDirection.z / -viewDirection.y;
    if (x === slopeX && z === slopeZ) return;
    slopeX = x;
    slopeZ = z;
    const length = Math.hypot(x, z) || 1;
    acrossX = -z / length;
    acrossZ = x / length;

    for (const { ruin, bounds } of landmarks) {
      let scale = 1;
      for (const part of bounds) scale = Math.min(scale, clearScale(part, ruin.position.y));
      ruin.scale.y = scale;
    }
    let rubbleChanged = false;
    for (let index = 0; index < rubbleParts.length; index++) {
      const part = rubbleParts[index];
      const scale = clearScale(part.bounds, -0.25);
      if (scale === part.scale) continue;
      part.scale = scale;
      temp.matrix.copy(part.original);
      squashY(temp.matrix, scale, -0.25);
      rubble.setMatrixAt(index, temp.matrix);
      rubbleChanged = true;
    }
    if (rubbleChanged) rubble.instanceMatrix.needsUpdate = true;
    for (const mote of fleckOffsets) {
      mote.heightScale = Math.min(1, clearScale(mote.bounds, gate.position.y) / gate.scale.y);
    }
  }

  const key = new DirectionalLight(0xffd5ae, 2.38);
  key.position.set(-8, 23, 7);
  key.castShadow = true;
  key.shadow.mapSize.set(shadowSize, shadowSize);
  key.shadow.camera.left = key.shadow.camera.bottom = -20;
  key.shadow.camera.right = key.shadow.camera.top = 20;
  key.shadow.camera.far = 48;
  key.shadow.normalBias = 0.022;
  const spill = new DirectionalLight(0x73dcca, 1.22);
  spill.position.set(-5, 6, -15);
  scene.add(key, spill, new HemisphereLight(0xbccde5, 0x766755, 1.08));

  return {
    update(now: number, camera: Camera) {
      updateClearance(camera);
      voidMaterial.uniforms.time.value = now;
      for (let index = 0; index < fleckOffsets.length; index++) {
        const mote = fleckOffsets[index];
        const drift = (mote.y + now * 0.14) % 1;
        const taper = Math.sin(drift * Math.PI);
        temp.position.set(mote.x + Math.sin(mote.angle + drift * 6) * 0.35, 0.25 + drift * 4.49, mote.z);
        temp.rotation.set(drift * 6, mote.angle, -drift * 5);
        temp.scale.setScalar(mote.scale * taper);
        temp.updateMatrix();
        squashY(temp.matrix, mote.heightScale, 0);
        flecks.setMatrixAt(index, temp.matrix);
      }
      flecks.instanceMatrix.needsUpdate = true;
      gateRim.emissiveIntensity = 0.73 + Math.sin(now * 1.3) * 0.10;
    },
  };
}
