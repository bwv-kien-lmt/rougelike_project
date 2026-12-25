import {
  BoxGeometry, CylinderGeometry, ExtrudeGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  Shape, SphereGeometry, Vector3,
} from 'three';
import type { BufferGeometry, Material } from 'three';

type Dimensions = [number, number, number];
const up = new Vector3(0, 1, 0);
const down = new Vector3(0, -1, 0);

function createModelParts() {
  const materials = new Set<Material>();
  const geometries: BufferGeometry[] = [];

  function part(parent: Group, geometry: BufferGeometry, at: Dimensions, material: Material) {
    geometries.push(geometry);
    materials.add(material);
    const mesh = new Mesh(geometry, material);
    mesh.position.set(...at);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function box(parent: Group, size: Dimensions, at: Dimensions, material: Material) {
    return part(parent, new BoxGeometry(...size), at, material);
  }

  function plate(parent: Group, [width, height, depth]: Dimensions, at: Dimensions, material: Material) {
    const x = width / 2;
    const y = height / 2;
    const cut = Math.min(x, y) * 0.42;
    const shape = new Shape();
    shape.moveTo(-x + cut, -y);
    shape.lineTo(x - cut, -y);
    shape.lineTo(x, -y + cut);
    shape.lineTo(x, y - cut);
    shape.lineTo(x - cut, y);
    shape.lineTo(-x + cut, y);
    shape.lineTo(-x, y - cut);
    shape.lineTo(-x, -y + cut);
    shape.closePath();
    const geometry = new ExtrudeGeometry(shape, {
      depth, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 1, steps: 1,
    });
    geometry.translate(0, 0, -depth / 2);
    return part(parent, geometry, at, material);
  }

  function dispose() {
    for (const geometry of geometries) geometry.dispose();
    for (const material of materials) material.dispose();
  }

  return { box, plate, part, dispose };
}

const suitFinish = { color: 0x28343d, roughness: 0.95 };
const leatherFinish = { color: 0x7e3b2b, roughness: 0.91 };
const steelFinish = { color: 0x496b76, metalness: 0.4, roughness: 0.54 };
const silverFinish = { color: 0xa0c8cc, metalness: 0.22, roughness: 0.53 };
const lightColor = 0x9bffee;

function buildMjolnirParts() {
  const root = new Group();
  const { box, plate, part, dispose } = createModelParts();
  const suit = new MeshStandardMaterial(suitFinish);
  const leather = new MeshStandardMaterial(leatherFinish);
  const steel = new MeshStandardMaterial(steelFinish);
  const silver = new MeshStandardMaterial(silverFinish);
  const light = new MeshBasicMaterial({ color: lightColor });

  part(root, new CylinderGeometry(0.067, 0.057, 1.06, 8), [0, -0.48, 0], steel);
  part(root, new CylinderGeometry(0.09, 0.09, 0.32, 8), [0, -0.79, 0], leather);
  for (const y of [-0.99, -0.89, -0.69, -0.18]) {
    part(root, new CylinderGeometry(0.099, 0.099, 0.044, 8), [0, y, 0], silver);
  }
  plate(root, [0.83, 0.32, 0.45], [0, 0, 0], steel);
  plate(root, [0.36, 0.39, 0.5], [0, 0, 0], suit);
  for (const side of [-1, 1]) {
    plate(root, [0.15, 0.37, 0.53], [side * 0.43, 0, 0], silver);
    box(root, [0.16, 0.051, 0.48], [side * 0.27, 0.18, 0], light);
    box(root, [0.24, 0.055, 0.028], [side * 0.24, 0.015, 0.242], light);
  }

  return { root, dispose, users: 0 };
}

let sharedMjolnir: ReturnType<typeof buildMjolnirParts> | undefined;

export function createMjolnir() {
  // Each pose owns its transforms. The hand, flight and special trail use the same surfaces.
  const parts = sharedMjolnir ??= buildMjolnirParts();
  parts.users++;
  let disposed = false;
  return {
    root: parts.root.clone(),
    dispose() {
      if (disposed) return;
      disposed = true;
      parts.users--;
      if (parts.users === 0) {
        sharedMjolnir = undefined;
        parts.dispose();
      }
    },
  };
}

export function createKeneji() {
  const root = new Group();
  const torso = new Group();
  const hammer = createMjolnir();
  root.add(torso, hammer.root);

  const { box, plate, part, dispose } = createModelParts();
  const suit = new MeshStandardMaterial(suitFinish);
  const armor = new MeshStandardMaterial({ color: 0xffa94f, roughness: 0.72, emissive: 0xff3c36, emissiveIntensity: 0 });
  const trim = new MeshStandardMaterial({ color: 0xffdd98, roughness: 0.65 });
  const leather = new MeshStandardMaterial(leatherFinish);
  const steel = new MeshStandardMaterial(steelFinish);
  const silver = new MeshStandardMaterial(silverFinish);
  const light = new MeshBasicMaterial({ color: lightColor });

  plate(torso, [0.62, 0.68, 0.44], [0, 0.34, 0], suit);
  plate(torso, [0.6, 0.36, 0.12], [0, 0.49, 0.22], armor);
  box(torso, [0.27, 0.045, 0.025], [0, 0.5, 0.295], trim);
  plate(torso, [0.62, 0.18, 0.49], [0, 0.07, 0], leather);
  box(torso, [0.17, 0.14, 0.052], [0, 0.07, 0.258], silver);
  plate(torso, [0.48, 0.45, 0.16], [0, 0.34, -0.245], steel);
  for (const x of [-0.15, 0.15]) {
    box(torso, [0.082, 0.47, 0.06], [x, 0.34, -0.33], trim);
    box(torso, [0.082, 0.08, 0.14], [x, 0.595, -0.26], light);
  }

  const helmet = new Group();
  torso.add(helmet);
  helmet.position.set(0, 0.84, 0.02);
  plate(helmet, [0.43, 0.35, 0.43], [0, 0, 0], suit);
  plate(helmet, [0.45, 0.14, 0.42], [0, 0.11, 0.005], trim);
  plate(helmet, [0.36, 0.085, 0.04], [0, 0.015, 0.235], light);
  box(helmet, [0.087, 0.032, 0.32], [0, 0.194, 0], armor);

  const legs = [-1, 1].map((side) => {
    const leg = new Group();
    root.add(leg);
    leg.position.set(side * 0.2, 0.69, 0);
    box(leg, [0.24, 0.42, 0.25], [0, -0.18, 0], suit);
    plate(leg, [0.23, 0.27, 0.12], [0, -0.32, 0.13], armor);
    plate(leg, [0.28, 0.24, 0.4], [0, -0.55, 0.066], suit);
    box(leg, [0.235, 0.08, 0.11], [0, -0.52, 0.235], steel);
    return leg;
  });

  const arms = [-1, 1].map((side) => {
    const sleeve = new Group();
    const bracer = new Group();
    root.add(sleeve, bracer);
    plate(sleeve, [side > 0 ? 0.37 : 0.29, 0.46, 0.34], [0, -0.26, 0], armor);
    box(sleeve, [0.24, 0.075, 0.355], [0, -0.18, 0], trim);
    box(sleeve, [0.2, 0.76, 0.2], [0, -0.62, 0], suit);
    const joint = part(root, new SphereGeometry(0.108, 10, 6), [0, 0, 0], suit);
    plate(bracer, [0.23, 0.7, 0.24], [0, -0.4, 0], steel);
    plate(bracer, [0.24, 0.24, 0.25], [0, -0.92, 0], suit);
    return { side, sleeve, bracer, joint };
  });

  const shoulder = new Vector3();
  const hammerAxis = new Vector3();
  const elbow = new Vector3();
  const hand = new Vector3();
  const limb = new Vector3();

  function placeLimb(segment: Group, from: Vector3, to: Vector3) {
    limb.subVectors(to, from);
    const length = limb.length();
    segment.position.copy(from);
    segment.quaternion.setFromUnitVectors(down, limb.normalize());
    segment.scale.y = length;
  }

  return {
    root,
    setHurt(fade: number) {
      armor.emissiveIntensity = fade * 0.78;
    },
    pose(head: Vector3, yaw: number, lean: number, drop: number, stride: number, hasHammer: boolean) {
      torso.position.set(0, 0.68 - drop, drop * 1.2);
      torso.rotation.set(lean, yaw, 0, 'YXZ');
      hammer.root.visible = hasHammer;
      if (hasHammer) {
        hammer.root.position.copy(head);
        // Angle the handle towards Keneji's grip, including overhead and grounded poses.
        hammerAxis.copy(head).sub(shoulder.set(0.29, 1.13 - drop, 0.045 + torso.position.z)).normalize();
        hammer.root.quaternion.setFromUnitVectors(up, hammerAxis);
      }

      for (const [index, leg] of legs.entries()) {
        leg.position.y = 0.69 - drop * 0.65 + Math.max(0, stride * (index === 0 ? 1 : -1)) * 0.11;
        leg.rotation.x = (index === 0 ? stride : -stride) * 0.54 - drop * 1.15;
      }
      for (const { side, sleeve, bracer, joint } of arms) {
        shoulder.set(side * 0.32, 0.55, 0.015).applyQuaternion(torso.quaternion).add(torso.position);
        if (side > 0 && hasHammer) {
          hand.copy(head).addScaledVector(hammerAxis, -0.78);
        } else {
          hand.set(side * 0.36, 0.21, 0.2 + side * stride * 0.16).applyQuaternion(torso.quaternion).add(torso.position);
        }
        elbow.copy(shoulder).lerp(hand, 0.52).add(limb.set(side * 0.13, -0.11, -0.13));
        joint.position.copy(elbow);
        placeLimb(sleeve, shoulder, elbow);
        placeLimb(bracer, elbow, hand);
      }
    },
    dispose() {
      hammer.dispose();
      dispose();
    },
  };
}
