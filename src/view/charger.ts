import {
  BoxGeometry, CylinderGeometry, DodecahedronGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, RingGeometry, Shape, ShapeGeometry, SphereGeometry, Vector3,
} from 'three';
import type { BufferGeometry, Material } from 'three';
import { getCombatHealth } from '../game/combat';
import type { ChargerEntity } from '../modules/charger';
import type { EntityView } from './entities';
import { combatMotion, electricStatusColor } from './impact';

const up = new Vector3(0, 1, 0);

export function createChargerView(initial: Readonly<ChargerEntity>, range: number): EntityView {
  const root = new Group();
  const body = new Group();
  const head = new Group();
  const stars = new Group();
  body.add(head);
  root.add(body, stars);

  const armor = new MeshStandardMaterial({ color: 0x403d49, metalness: 0.48, roughness: 0.45, flatShading: true });
  const edge = new MeshStandardMaterial({ color: 0x846257, metalness: 0.55, roughness: 0.46, flatShading: true });
  const hide = new MeshStandardMaterial({ color: 0x242631, roughness: 0.74 });
  const eye = new MeshStandardMaterial({ color: 0xf6883d, emissive: 0xe64c12, emissiveIntensity: 0.8 });
  const gold = new MeshBasicMaterial({ color: 0xffe17c });
  const warning = new MeshBasicMaterial({ color: 0xffa632, opacity: 0.36, transparent: true,
    depthWrite: false, side: DoubleSide });
  const warningEdge = new MeshBasicMaterial({ color: 0xffcf64, opacity: 0.8, transparent: true,
    depthWrite: false, side: DoubleSide });
  const hpBack = new MeshBasicMaterial({ color: 0x1a1822 });
  const hpFill = new MeshBasicMaterial({ color: 0xeb8f45 });
  const electricInk = new MeshBasicMaterial({ color: electricStatusColor, transparent: true, opacity: 0.74, depthWrite: false });
  const materials = [armor, edge, hide, eye, gold, warning, warningEdge, hpBack, hpFill, electricInk];

  function mesh(parent: Group, geometry: BufferGeometry, material: Material, x: number, y: number, z: number) {
    const part = new Mesh(geometry, material);
    part.position.set(x, y, z);
    part.castShadow = part.receiveShadow = material instanceof MeshStandardMaterial;
    parent.add(part);
    return part;
  }

  const abdomen = mesh(body, new DodecahedronGeometry(1, 0), armor, 0, 0.82, -0.35);
  abdomen.scale.set(0.84, 0.58, 1.03);
  const thorax = mesh(body, new DodecahedronGeometry(1, 0), hide, 0, 0.69, 0.38);
  thorax.scale.set(0.67, 0.41, 0.7);
  const plates: Group[] = [];
  for (const side of [-1, 1]) {
    for (let row = 0; row < 3; row += 1) {
      const shell = mesh(body, new DodecahedronGeometry(1, 0), row === 0 ? edge : armor,
        side * (0.39 - row * 0.06), 1.02 - row * 0.08, 0.31 - row * 0.49);
      shell.scale.set(0.55 - row * 0.065, 0.28, 0.55);
      shell.rotation.z = side * -0.28;
    }
    const plate = new Group();
    plate.position.set(side * 0.4, 0.53, 0.73);
    head.add(plate);
    plates.push(plate);
    const wedge = mesh(plate, new DodecahedronGeometry(1, 0), edge, 0, 0.1, 0.39);
    wedge.scale.set(0.33, 0.31, 0.67);
    mesh(plate, new SphereGeometry(0.12, 8, 6), eye, side * 0.23, 0.26, 0.54);
  }

  const legs = [-1, 1].flatMap((side) => [0, 1, 2].map((row) => {
    const upper = mesh(root, new CylinderGeometry(0.13, 0.20, 1, 5), armor, 0, 0, 0);
    const lower = mesh(root, new CylinderGeometry(0.065, 0.13, 1, 5), edge, 0, 0, 0);
    return { side, row, upper, lower };
  }));
  const hip = new Vector3();
  const joint = new Vector3();
  const foot = new Vector3();
  const axis = new Vector3();
  function poseSegment(part: Mesh, from: Vector3, to: Vector3) {
    axis.subVectors(to, from);
    part.scale.y = axis.length();
    part.quaternion.setFromUnitVectors(up, axis.normalize());
    part.position.copy(from).lerp(to, 0.5);
  }

  const wedge = new Shape();
  wedge.moveTo(-initial.radius * 0.45, 0);
  wedge.lineTo(-initial.radius, -range);
  wedge.lineTo(initial.radius, -range);
  wedge.lineTo(initial.radius * 0.45, 0);
  const lane = mesh(root, new ShapeGeometry(wedge), warning, 0, 0.052, 0);
  lane.rotation.x = -Math.PI / 2;
  const laneEnd = mesh(root, new BoxGeometry(initial.radius * 2, 0.008, 0.095), warningEdge, 0, 0.052, range);
  const laneMarks = [-1, 1].map((side) => {
    const mark = mesh(root, new BoxGeometry(0.075, 0.008, range), warningEdge,
      side * initial.radius * 0.725, 0.053, range / 2);
    mark.rotation.y = Math.atan2(side * initial.radius * 0.55, range);
    return mark;
  });
  const rush = mesh(root, new RingGeometry(initial.radius, initial.radius + 0.14, 36, 1, Math.PI, Math.PI),
    warningEdge, 0, 0.052, 0);
  rush.rotation.x = -Math.PI / 2;
  for (let i = 0; i < 3; i += 1) {
    const angle = i * Math.PI * 2 / 3;
    const star = mesh(stars, new BoxGeometry(0.12, 0.12, 0.12), gold, Math.sin(angle) * 0.62, 1.64, Math.cos(angle) * 0.62);
    star.rotation.set(0.36, 0.48, 0.75);
  }
  const electric = mesh(root, new RingGeometry(initial.radius + 0.09, initial.radius + 0.18, 8), electricInk, 0, 0.049, 0);
  electric.rotation.x = -Math.PI / 2;
  const bar = new Group();
  bar.position.set(0, 1.88, 0);
  root.add(bar);
  mesh(bar, new BoxGeometry(1.68, 0.16, 0.08), hpBack, 0, 0, 0);
  const fill = mesh(bar, new BoxGeometry(1.6, 0.095, 0.035), hpFill, 0, 0, 0.053);

  return {
    root,
    update(entity, state) {
      const charger = entity as ChargerEntity;
      const { kind, began } = charger.phase;
      const now = state.timeSeconds;
      const elapsed = now - began;
      const tracking = kind === 'windup';
      const locked = kind === 'locked';
      const braced = tracking || locked;
      const charging = kind === 'charging';
      const down = kind === 'defeated';
      const walking = kind === 'approach';
      const still = combatMotion?.matches ?? false;

      lane.visible = laneEnd.visible = braced;
      for (const mark of laneMarks) mark.visible = braced;
      rush.visible = charging;
      warning.color.setHex(locked ? 0xff5630 : 0xffae41);
      warning.opacity = locked ? 0.58 : still ? 0.4 : 0.27 + 0.14 * Math.sin(elapsed * 15) ** 2;
      warningEdge.color.setHex(locked || charging ? 0xff6b42 : 0xffca64);
      stars.visible = kind === 'stunned';
      stars.rotation.y = still ? 0 : elapsed * 5.2;
      bar.visible = !down;
      // Cancel the body turn so the bar keeps one screen orientation.
      bar.rotation.set(-Math.PI / 4, -charger.facing, 0, 'YXZ');
      electric.visible = !down && (charger.electrifiedUntil ?? 0) > now;
      const health = getCombatHealth(charger);
      const ratio = health ? health.hp / health.maxHp : 1;
      fill.scale.x = ratio;
      fill.position.x = -0.8 + 0.8 * ratio;

      body.position.y = down ? -0.42 : braced ? -0.13 : walking ? Math.sin(now * 13) * 0.055 : 0;
      body.rotation.x = down ? 0.21 : braced ? 0.17 : charging ? 0.12 : kind === 'recovering' ? -0.14 : 0;
      body.rotation.z = kind === 'stunned' && !still ? Math.sin(elapsed * 25) * 0.13 * Math.exp(-elapsed * 2) : 0;
      head.rotation.x = tracking ? 0.095 * Math.sin(elapsed * 23) : 0;
      for (const [index, plate] of plates.entries()) {
        const side = index === 0 ? -1 : 1;
        plate.rotation.y = side * (braced || charging ? -0.23 : 0.19);
      }
      armor.emissive.setHex(charger.flashUntil > now ? 0xc56f47 : 0x000000);
      eye.emissiveIntensity = down ? 0.04 : locked || charging ? 2.8 : 0.85;

      for (const { row, side, upper, lower } of legs) {
        const cycle = now * (charging ? 27 : 12) + row * Math.PI + (side < 0 ? Math.PI : 0);
        const moving = walking || charging;
        const stride = moving ? Math.sin(cycle) * (charging ? 0.52 : 0.29) : 0;
        const lift = moving ? Math.max(0, Math.cos(cycle)) * 0.19 : 0;
        const scrape = tracking && row === 0 ? Math.sin(elapsed * 26) * 0.21 : 0;
        const stem = 0.56 - row * 0.54;
        const spread = row === 1 ? 1.36 : 1.16;
        hip.set(side * 0.53, 0.64 + body.position.y, stem);
        joint.set(side * (down ? 0.86 : 1.02), down ? 0.18 : 0.49 + lift, stem + stride * 0.48);
        foot.set(side * (down ? 1.46 : spread), 0.085 + lift, stem + (1 - row) * 0.29 + stride + scrape);
        poseSegment(upper, hip, joint);
        poseSegment(lower, joint, foot);
      }
    },
    dispose() {
      root.traverse((object) => { if (object instanceof Mesh) object.geometry.dispose(); });
      for (const material of materials) material.dispose();
    },
  };
}
