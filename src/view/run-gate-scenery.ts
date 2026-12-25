import {
  BoxGeometry, Color, CylinderGeometry, DoubleSide, ExtrudeGeometry, Group, MathUtils, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, RingGeometry, ShaderMaterial, Shape, ShapeGeometry,
  TubeGeometry, CatmullRomCurve3, Vector3,
} from 'three';
import type { BufferGeometry, Material } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export type RunReward = 'vitality' | 'thunder';

type Point = [number, number, number];
type Outline = ReadonlyArray<readonly [number, number]>;

const vitalityGlyph: Outline = [
  [-0.14, -0.43], [0.14, -0.43], [0.14, -0.14], [0.43, -0.14], [0.43, 0.14], [0.14, 0.14],
  [0.14, 0.43], [-0.14, 0.43], [-0.14, 0.14], [-0.43, 0.14], [-0.43, -0.14], [-0.14, -0.14],
];
const thunderGlyph: Outline = [
  [-0.05, 0.51], [0.40, 0.51], [0.12, 0.11], [0.39, 0.11], [-0.28, -0.55],
  [-0.12, -0.09], [-0.40, -0.09],
];

function shape(points: Outline) {
  const outline = new Shape();
  for (const [index, [x, y]] of points.entries()) {
    if (index === 0) outline.moveTo(x, y);
    else outline.lineTo(x, y);
  }
  outline.closePath();
  return outline;
}

function mesh<T extends Material | Material[]>(group: Group, geometry: BufferGeometry, material: T, at: Point) {
  const part = new Mesh(geometry, material);
  part.position.set(...at);
  group.add(part);
  return part;
}

function box(group: Group, size: Point, at: Point, material: Material) {
  return mesh(group, new BoxGeometry(...size), material, at);
}

function extrusion(group: Group, outline: Outline, depth: number, at: Point, material: Material | Material[], bevel = 0.04) {
  return mesh(group, new ExtrudeGeometry(shape(outline), {
    depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1,
  }), material, at);
}

function tube(group: Group, points: Point[], radius: number, material: Material, segments = 24) {
  const curve = new CatmullRomCurve3(points.map(([x, y, z]) => new Vector3(x, y, z)));
  return mesh(group, new TubeGeometry(curve, segments, radius, 5, false), material, [0, 0, 0]);
}

function floorRing(group: Group, at: Point, radius: number, width: number, material: Material, sides = 48,
  start = 0, angle = Math.PI * 2) {
  const ring = mesh(group, new RingGeometry(radius - width, radius, sides, 1, start, angle), material, at);
  ring.rotation.x = -Math.PI / 2;
  return ring;
}

function makeRift(kind: RunReward, accent: number) {
  const vitality = kind === 'vitality';
  return new ShaderMaterial({
    side: DoubleSide, transparent: true, depthWrite: false,
    uniforms: {
      elapsed: { value: 0 }, glow: { value: 0 }, angled: { value: vitality ? 0 : 1 },
      tint: { value: new Color(accent) }, shadow: { value: new Color(vitality ? 0x102e31 : 0x291724) },
    },
    vertexShader: `
      varying vec2 portal;
      void main() {
        portal = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 portal;
      uniform float elapsed, glow, angled;
      uniform vec3 tint, shadow;
      void main() {
        vec2 p = portal * vec2(1.0, 0.80);
        float roundBand = length(p + vec2(0.09 * sin(7.0 * p.y + elapsed), 0.0));
        float splitBand = abs(p.x + 0.24 * p.y + 0.08 * sin(9.0 * p.y - elapsed));
        float wave = sin(mix(roundBand * 26.0, splitBand * 44.0 - p.y * 6.0, angled) - elapsed * 1.25);
        float strands = smoothstep(0.71, 1.0, wave) * (0.17 + 0.16 * glow);
        float rim = smoothstep(0.48, 0.97, mix(length(p), abs(p.x) + abs(p.y) * 0.87, angled));
        float flecks = smoothstep(0.85, 1.0, sin(p.x * 49.0 + p.y * 17.0) * cos(p.y * 41.0));
        gl_FragColor = vec4(shadow + tint * (0.06 + strands + 0.28 * rim + flecks * 0.10), 0.91);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}

export function buildRunGate(kind: RunReward) {
  const vitality = kind === 'vitality';
  const root = new Group();
  root.name = vitality ? 'Sinh lực' : 'Bước sấm';
  root.position.set(vitality ? -4.5 : 4.5, 0.012, -4);
  const upper = new Group();
  upper.position.y = 0.24;
  root.add(upper);

  const accent = vitality ? 0x63f5c9 : 0xffb55b;
  const frame = new MeshStandardMaterial({ color: vitality ? 0x265658 : 0x47364f, roughness: 0.53, metalness: 0.36 });
  const armor = new MeshStandardMaterial({ color: vitality ? 0x78a69b : 0x997477, roughness: 0.61, metalness: 0.26 });
  const foot = new MeshStandardMaterial({ color: 0x283438, roughness: 0.89 });
  const lumen = new MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 0.75, roughness: 0.46 });
  const glyph = new MeshBasicMaterial({ color: vitality ? 0xdcfff2 : 0xfff0b8 });
  const conduit = new MeshBasicMaterial({ color: vitality ? 0x259582 : 0xa85b37 });
  const sides = vitality ? 12 : 4;
  const base = mesh(root, new CylinderGeometry(1.45, 1.67, 0.20, sides), foot, [0, 0.10, 0]);
  const rim = mesh(root, new CylinderGeometry(1.35, 1.44, 0.09, sides), frame, [0, 0.23, 0]);
  if (!vitality) base.rotation.y = rim.rotation.y = Math.PI / 4;
  floorRing(root, [0, 0.012, 0], 1.84, 0.035, conduit, sides);
  for (const index of [0, 1, 2, 3]) {
    floorRing(root, [0, 0.015, 0], 1.75, 0.09, lumen, 10, index * Math.PI / 2 + 0.13, 0.22);
  }

  const fieldMaterial = makeRift(kind, accent);
  const fieldShape = vitality ? new Shape().absellipse(0, 0, 1.03, 1.23, 0, Math.PI * 2, false, 0) : shape([
    [0.24, 1.37], [1.07, 0.25], [0.63, -0.77], [-0.15, -1.20], [-1.03, -0.30], [-0.88, 0.58],
  ]);
  const field = mesh(upper, new ShapeGeometry(fieldShape, 24), fieldMaterial, [0, 1.48, 0]);

  if (vitality) {
    // Two interleaved, ribbed crescents wrap around an oval aperture.
    for (const side of [-1, 1]) {
      tube(upper, [[side * 0.46, 0.12, 0], [side * 1.19, 0.83, -0.09], [side * 1.30, 1.68, 0],
        [side * 0.92, 2.54, 0.11], [side * 0.10, 2.93 + side * 0.08, 0.16]], 0.21, frame);
      tube(upper, [[side * 0.68, 0.32, 0.19], [side * 1.19, 1.19, 0.24], [side * 1.11, 2.07, 0.24],
        [side * 0.48, 2.71, 0.28]], 0.035, lumen);
      for (const [index, [x, y]] of [[1.00, 0.56], [1.28, 1.30], [1.23, 2.05], [0.72, 2.71]].entries()) {
        const rib = box(upper, [0.51, 0.22, 0.64], [x * side, y, -0.02], index % 2 ? armor : frame);
        rib.rotation.z = side * [0.52, 0.10, -0.41, -0.84][index];
        box(upper, [0.13, 0.12, 0.035], [x * side, y, 0.33], lumen);
      }
    }
    extrusion(upper, [[-0.40, 2.87], [0.08, 3.38], [0.39, 2.99], [0.07, 2.64]], 0.48,
      [0, 0, -0.37], [armor, frame]);
  } else {
    // Oblique slabs and disconnected prongs take the load around a fractured aperture.
    extrusion(upper, [[-1.16, 0.13], [-1.54, 1.01], [-1.30, 2.21], [-0.78, 2.70], [-0.94, 1.79],
      [-0.96, 1.25], [-0.36, 0.35], [-0.13, 0.13]], 0.61, [0, 0, -0.34], [armor, frame]);
    extrusion(upper, [[0.09, 0.17], [0.69, 0.61], [1.24, 1.68], [0.21, 2.89], [0.45, 3.50],
      [1.73, 1.64], [1.30, 0.64], [0.85, 0.15]], 0.55, [0, 0, -0.32], [frame, armor]);
    extrusion(upper, [[-0.20, 2.57], [0.01, 3.11], [0.17, 2.79], [0.10, 2.42]], 0.26,
      [0, 0, -0.16], [armor, frame]);
    extrusion(upper, [[-1.16, 0.44], [-1.37, 1.27], [-1.18, 1.92], [-1.25, 1.25], [-1.09, 0.65]], 0.025,
      [0, 0, 0.29], lumen, 0.008);
    extrusion(upper, [[0.46, 3.23], [1.53, 1.64], [1.22, 0.98], [1.38, 1.63], [0.42, 3.07]], 0.03,
      [0, 0, 0.25], lumen, 0.01);
    for (const [x, y] of [[-1.03, 0.52], [-1.17, 2.11], [0.69, 0.53], [1.32, 1.42]]) {
      const braid = box(upper, [0.31, 0.13, 0.40], [x, y, 0.17], armor);
      braid.rotation.z = -0.57;
    }
  }

  const symbol = extrusion(upper, vitality ? vitalityGlyph : thunderGlyph, 0.15, [0, 1.49, 0.10], [glyph, lumen], 0.025);
  const beacon = new Vector3(0, vitality ? 3.50 : 3.63, 0);

  return {
    root, field,
    orient(toward: Vector3) {
      upper.rotation.set(0, Math.atan2(toward.x, toward.z) - 0.23, 0);
      upper.rotateX(-MathUtils.clamp(Math.atan2(toward.y, Math.hypot(toward.x, toward.z)) * 0.32, 0.12, 0.43));
    },
    projectAnchor(out: Vector3) { return upper.localToWorld(out.copy(beacon)); },
    update(elapsed: number, highlighted: boolean, reducedMotion: boolean) {
      fieldMaterial.uniforms.elapsed.value = reducedMotion ? 0 : elapsed;
      fieldMaterial.uniforms.glow.value = highlighted ? 1 : 0;
      lumen.emissiveIntensity = highlighted ? 1.65 : 0.75;
      symbol.position.y = 1.49 + (reducedMotion ? 0 : Math.sin(elapsed * 1.6) * 0.08);
    },
  };
}

export function buildRunFloor(room: 1 | 2) {
  const root = new Group();
  root.name = room === 1 ? 'Trạm tiền tiêu' : 'Khu phong tỏa';
  const warning = room === 2;
  const paint = new MeshBasicMaterial({ color: warning ? 0xa87e59 : 0x698a80 });
  const chipped = new MeshBasicMaterial({ color: 0x404d49 });
  const dark = new MeshBasicMaterial({ color: warning ? 0x343238 : 0x2c3d40 });
  const metal = new MeshStandardMaterial({ color: warning ? 0x654c44 : 0x4d605b, roughness: 0.89 });

  for (const side of [-1, 1]) {
    const x = side * 9.1;
    if (warning) {
      const patch = box(root, [1.65, 0.014, 0.62], [x, 0.015, 1.62], dark);
      patch.rotation.y = side * 0.18;
      for (const offset of [-0.54, -0.12, 0.30]) {
        box(root, [0.12, 0.006, 0.44], [x + offset, 0.025, 1.64], paint).rotation.y = -0.5;
      }
    } else {
      box(root, [0.07, 0.008, 1.53], [x, 0.014, 2.22], paint);
      box(root, [0.57, 0.016, 0.84], [x, 0.013, 3.12], dark);
      for (const offset of [-0.22, 0, 0.22]) {
        box(root, [0.45, 0.006, 0.079], [x, 0.023, 3.12 + offset], metal);
      }
    }
    for (const end of [-1, 1]) {
      const x = side * 10.6;
      const z = end * 8.65;
      if (warning) {
        box(root, [4.0, 0.012, 0.67], [x, 0.014, z], dark);
        for (let index = -4; index <= 4; index += 1) {
          const stripe = box(root, [0.14, 0.005, 0.61], [x + index * 0.39, 0.024, z], paint);
          stripe.rotation.y = -0.54;
        }
        for (const offset of [-0.42, 0.42]) {
          box(root, [3.9, 0.009, 0.035], [x, 0.019, z + offset], metal);
        }
        box(root, [0.69, 0.01, 0.15], [x + side * 0.74, 0.03, z + end * 0.19], chipped).rotation.y = -0.2;
      } else {
        box(root, [3.3, 0.018, 0.56], [x, 0.014, z], metal);
        for (let index = -4; index <= 4; index += 1) {
          box(root, [0.055, 0.006, 0.39], [x + index * 0.31, 0.027, z], dark);
        }
        for (const offset of [-0.64, 0.0, 0.73]) {
          box(root, [0.46, 0.006, 0.095], [x + offset, 0.016, z - end * 0.65], paint);
        }
        floorRing(root, [side * 12.16, 0.013, end * 6.75], 0.46, 0.065, paint, 12, 0.4, 4.48);
      }
    }
  }

  // Combine the flush marks by material so they stay cheap during combat.
  const batches = new Map<Material, BufferGeometry[]>();
  for (const part of root.children as Mesh<BufferGeometry, Material>[]) {
    part.updateMatrix();
    const pieces = batches.get(part.material) ?? [];
    pieces.push(part.geometry.applyMatrix4(part.matrix));
    batches.set(part.material, pieces);
  }
  root.clear();
  for (const [material, pieces] of batches) {
    mesh(root, mergeGeometries(pieces), material, [0, 0, 0]);
    for (const piece of pieces) piece.dispose();
  }
  return root;
}
