import {
  BoxGeometry, Color, ConeGeometry, CylinderGeometry, Group, IcosahedronGeometry, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, OctahedronGeometry, RingGeometry, SphereGeometry, Vector3,
} from 'three';
import type { BufferGeometry, Material } from 'three';
import { getBossPose } from '../game/boss';
import type { BossEntity, BossPose } from '../game/boss';
import type { GameEntity } from '../game/contracts';
import type { EntityView } from './entities';
import { combatMotion, electricStatusColor, showsDirectHit } from './impact';

const visualColors = {
  shielded: new Color(0x7346aa),
  fractured: new Color(0x8b314e),
  core: new Color(0xff7957),
  open: new Color(0x65ffe1),
  ready: new Color(0x43e3dc),
  warm: new Color(0xff9d46),
  hurt: new Color(0xffcbad),
  electric: new Color(electricStatusColor),
};
const up = new Vector3(0, 1, 0);

export function createVarkhaView(): EntityView {
  const root = new Group();
  root.name = 'Varkha';
  const body = new Group();
  root.add(body);
  const shell = new MeshStandardMaterial({ color: 0x7346aa, emissive: 0x34145b, emissiveIntensity: 0.25, roughness: 0.62, flatShading: true });
  const frame = new MeshStandardMaterial({ color: 0x292942, roughness: 0.74, flatShading: true });
  const edge = new MeshStandardMaterial({ color: 0xc9abd9, emissive: 0xff9d46, emissiveIntensity: 0.22, metalness: 0.4, roughness: 0.5, flatShading: true });
  const coreMaterial = new MeshStandardMaterial({ color: 0xff7957, emissive: 0xff7957, emissiveIntensity: 1.1, flatShading: true });
  const eye = new MeshStandardMaterial({ color: 0xffbd74, emissive: 0xff8c41, emissiveIntensity: 1.1 });
  // Same status language as the other enemies: cyan ring for electrified, gold stars for staggered.
  const electricInk = new MeshBasicMaterial({ color: electricStatusColor, transparent: true, opacity: 0.74, depthWrite: false });
  const stunInk = new MeshBasicMaterial({ color: 0xffe57b });
  const materials = [shell, frame, edge, coreMaterial, eye, electricInk, stunInk];

  const carapace = new IcosahedronGeometry(1, 1);
  const joint = new SphereGeometry(1, 8, 5);
  const segment = new CylinderGeometry(0.66, 1, 1, 6);
  const fang = new ConeGeometry(1, 1, 5);
  const crystal = new OctahedronGeometry(1);
  const statusRing = new RingGeometry(1.42, 1.54, 12);
  const starBox = new BoxGeometry(1, 1, 1);
  const geometries = [carapace, joint, segment, fang, crystal, statusRing, starBox];
  const electric = new Mesh(statusRing, electricInk);
  electric.rotation.x = -Math.PI / 2;
  electric.position.y = 0.05;
  const stars = new Group();
  stars.position.y = 2.55;
  for (let index = 0; index < 4; index += 1) {
    const angle = index * Math.PI / 2;
    const star = new Mesh(starBox, stunInk);
    star.position.set(Math.cos(angle) * 0.62, 0, Math.sin(angle) * 0.62);
    star.rotation.z = Math.PI / 4;
    star.scale.setScalar(0.17);
    stars.add(star);
  }
  root.add(electric, stars);

  function part(parent: Group, geo: BufferGeometry, material: Material,
    x: number, y: number, z: number, sx: number, sy: number, sz: number) {
    const mesh = new Mesh(geo, material);
    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function limb(parent: Group, from: Vector3, to: Vector3, width: number, material: Material, blade = false) {
    const axis = to.clone().sub(from);
    const middle = from.clone().lerp(to, 0.5);
    const mesh = part(parent, blade ? fang : segment, material,
      middle.x, middle.y, middle.z, width, axis.length(), width * (blade ? 0.56 : 1));
    mesh.quaternion.setFromUnitVectors(up, axis.normalize());
    return mesh;
  }

  part(body, carapace, frame, 0, 1.23, 0.08, 0.75, 0.63, 1.15);
  part(body, carapace, shell, 0, 1.18, -0.94, 0.90, 0.75, 1.08);
  part(body, carapace, frame, 0, 1.14, -1.56, 0.58, 0.50, 0.54);
  const core = part(body, crystal, coreMaterial, 0, 1.68, 0.35, 0.49, 0.60, 0.58);

  const head = new Group();
  head.position.set(0, 1.45, 0.91);
  body.add(head);
  part(head, carapace, shell, 0, 0.1, 0.13, 0.56, 0.43, 0.55);
  part(head, carapace, frame, 0, -0.14, 0.38, 0.42, 0.25, 0.28);

  const plates: Group[] = [];
  const scythes: Group[] = [];
  const legs: { root: Group; side: number; index: number }[] = [];
  for (const side of [-1, 1]) {
    part(head, crystal, eye, side * 0.27, 0.15, 0.55, 0.16, 0.12, 0.10);
    limb(head, new Vector3(side * 0.17, 0.39, 0), new Vector3(side * 0.42, 0.91, 0.04), 0.08, edge, true);
    limb(head, new Vector3(side * 0.32, -0.22, 0.41), new Vector3(side * 0.16, -0.42, 0.91), 0.15, edge, true);

    const plate = new Group();
    plate.position.set(side * 0.51, 1.59, 0.26);
    body.add(plate);
    plates.push(plate);
    part(plate, carapace, shell, -side * 0.17, 0.20, 0, 0.46, 0.42, 0.98);
    limb(plate, new Vector3(side * 0.08, 0.37, -0.2), new Vector3(side * 0.36, 0.77, -0.86), 0.19, edge, true);

    const arm = new Group();
    arm.position.set(side * 0.59, 1.23, 0.67);
    body.add(arm);
    scythes.push(arm);
    const elbow = new Vector3(side * 0.89, 0.37, 0.45);
    const wrist = new Vector3(side * 1.02, 0.09, 1.02);
    limb(arm, new Vector3(), elbow, 0.23, frame);
    part(arm, carapace, shell, elbow.x, elbow.y, elbow.z, 0.32, 0.26, 0.40);
    limb(arm, elbow, wrist, 0.22, shell);
    limb(arm, wrist, new Vector3(side * 0.60, -0.61, 1.67), 0.31, edge, true);

    for (let index = 0; index < 3; index += 1) {
      const leg = new Group();
      leg.position.set(side * 0.53, 0.93, 0.59 - index * 0.61);
      body.add(leg);
      const knee = new Vector3(side * (0.66 + index * 0.08), 0.18, 0.14 - index * 0.22);
      const ankle = new Vector3(side * (1.14 + index * 0.08), -0.81, 0.36 - index * 0.43);
      limb(leg, new Vector3(), knee, 0.17, shell);
      part(leg, joint, frame, knee.x, knee.y, knee.z, 0.17, 0.17, 0.17);
      limb(leg, knee, ankle, 0.13, frame);
      limb(leg, ankle, ankle.clone().add(new Vector3(side * 0.17, -0.06, 0.17)), 0.10, edge, true);
      legs.push({ root: leg, side, index });
    }
  }

  function animate(entity: Readonly<BossEntity>, pose: BossPose, now: number) {
    const still = combatMotion?.matches ?? false;
    const age = Math.max(0, now - pose.stageStartedAt);
    const progress = Math.min(1, age / Math.max(0.016, pose.stageEndsAt - pose.stageStartedAt));
    const collapse = pose.stage === 'defeated';
    const stunned = pose.stage === 'staggered' || pose.stage === 'breaking';
    const windup = pose.stage === 'windup' || pose.stage === 'locked';
    const charging = pose.stage === 'striking' && pose.attack === 'charge';
    const pounding = pose.attack === 'quake' && pose.stage === 'striking';
    const gait = pose.moving || charging ? 1 : 0;
    const broken = pose.phase === 2;
    // Electric ticks keep the cyan status instead of the direct-hit flash.
    const hurt = now < pose.hurtUntil && showsDirectHit(entity);
    const electrified = now < pose.electrifiedUntil;
    body.position.y = (collapse ? -0.57 : pose.exposedCore ? -0.28 : 0) +
      (collapse ? 0 : Math.sin(now * (gait ? 17 : 3.8)) * 0.05);
    body.rotation.x = pounding ? 0.28 : windup && pose.attack === 'quake' ? -0.27 : charging ? 0.16 : 0;
    electric.visible = electrified && !collapse;
    stars.visible = stunned;
    stars.rotation.y = still ? 0 : now * 5;
    body.rotation.z = stunned && !still ? Math.sin(age * 22) * 0.09 * (1 - progress) : collapse ? 0.19 : 0;
    head.rotation.x = windup ? -0.23 : pounding || pose.exposedCore ? 0.31 : 0;
    core.visible = !collapse;
    core.rotation.y = now * (broken ? 2.8 : 1.5);
    core.scale.setScalar(pose.exposedCore ? 0.77 + Math.sin(now * 9) * 0.04 : broken ? 0.38 : 0.25);
    shell.color.copy(broken ? visualColors.fractured : visualColors.shielded);
    shell.emissive.copy(hurt ? visualColors.hurt : electrified ? visualColors.electric : shell.color);
    shell.emissiveIntensity = hurt ? 0.61 : electrified ? 0.35 : 0.14;
    coreMaterial.color.copy(pose.exposedCore || pose.interruptible ? visualColors.open : visualColors.core);
    coreMaterial.emissive.copy(coreMaterial.color);
    coreMaterial.emissiveIntensity = pose.exposedCore ? 2.0 : 0.9;
    edge.emissive.copy(pose.interruptible ? visualColors.ready : visualColors.warm);
    edge.emissiveIntensity = collapse ? 0.08 : pose.interruptible ? 1.6 : pose.guarded ? 0.79 : 0.24;

    plates.forEach((plate, index) => {
      const side = index * 2 - 1;
      const crack = broken ? 0.27 : 0;
      const opening = pose.exposedCore ? 0.59 : pose.stage === 'breaking' ? Math.sin(progress * Math.PI) * 0.64 : 0;
      plate.position.x = side * (0.51 + crack + opening * 0.55);
      plate.rotation.z = -side * (crack + opening);
      plate.rotation.y = side * (crack * 0.7 + opening * 0.48);
    });
    scythes.forEach((arm, index) => {
      const side = index * 2 - 1;
      arm.rotation.x = windup ? (pose.attack === 'quake' ? -1.01 : -0.53) : pounding ? 0.45 : pose.exposedCore ? 0.34 : 0;
      arm.rotation.y = side * (charging ? -0.29 : stunned || collapse ? 0.41 : 0.07);
      arm.rotation.z = side * (windup ? 0.19 : 0);
    });
    for (const leg of legs) {
      const stride = now * 14 + leg.index * Math.PI + (leg.side === 1 ? Math.PI : 0);
      leg.root.rotation.y = Math.sin(stride) * gait * 0.27;
      leg.root.rotation.z = leg.side * (Math.max(0, Math.cos(stride)) * gait * 0.22 + (collapse ? 0.44 : 0));
    }
  }

  return {
    root,
    update(entity: Readonly<GameEntity>, state) {
      animate(entity as BossEntity, getBossPose(entity as BossEntity), state.timeSeconds);
    },
    dispose() {
      for (const geometry of geometries) geometry.dispose();
      for (const material of materials) material.dispose();
    },
  };
}
