import {
  BoxGeometry, BufferGeometry, Color, CylinderGeometry, Float32BufferAttribute, Group, IcosahedronGeometry,
  InstancedMesh, MathUtils, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, OctahedronGeometry,
  RingGeometry, Vector3,
} from 'three';
import type { Material } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { getBossPose } from '../game/boss';
import type { BossEntity, BossPose } from '../game/boss';
import type { EntityView } from './entities';
import { combatMotion, electricStatusColor, showsDirectHit } from './impact';

type Point = readonly [number, number, number];
type Outline = readonly (readonly [number, number])[];

const sides = [-1, 1];
const footRows = [1.09, 0.03, -1.37];
const up = new Vector3(0, 1, 0);
const zero: Point = [0, 0, 0];
const ember = new Color(0xff532b);
const rupture = new Color(0xff326d);
const opening = new Color(0x58ffe3);
const shock = new Color(electricStatusColor);
const bruised = new Color(0xff7047);

// A crowned, beveled cross-section gives the chitin and sickles a cutting edge at any camera angle.
function sculpt(outline: Outline, crown: Point, thickness: number) {
  const positions: number[] = [];
  const inset = outline.map(([x, z]) => [
    MathUtils.lerp(x, crown[0], 0.16), thickness * 0.24, MathUtils.lerp(z, crown[2], 0.16),
  ] as Point);
  const edge = outline.map(([x, z]) => [x, 0, z] as Point);
  const bottom: Point = [crown[0], -thickness * 0.32, crown[2]];
  const triangle = (a: Point, b: Point, c: Point) => positions.push(...a, ...b, ...c);
  for (let i = 0; i < outline.length; i += 1) {
    const n = (i + 1) % outline.length;
    triangle(crown, inset[i], inset[n]);
    triangle(inset[i], edge[i], edge[n]);
    triangle(inset[i], edge[n], inset[n]);
    triangle(bottom, edge[n], edge[i]);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return geometry;
}

function smooth(progress: number) {
  return MathUtils.smoothstep(progress, 0, 1);
}

export function createVarkhaView(): EntityView {
  const root = new Group();
  root.name = 'Varkha';
  const body = new Group();
  body.name = 'Thân Varkha';
  root.add(body);

  const geometries = new Set<BufferGeometry>();
  const materials: Material[] = [];
  function geometry<T extends BufferGeometry>(shape: T): T {
    geometries.add(shape);
    return shape;
  }
  function material(color: number, metalness = 0.17, emissive = 0x000000) {
    const surface = new MeshStandardMaterial({ color, metalness, roughness: 0.66, emissive });
    materials.push(surface);
    return surface;
  }

  const sinew = material(0x34212b);
  const shell = material(0x64464a, 0.22);
  const crest = material(0xa17b63, 0.27);
  const carmine = material(0x743042, 0.13);
  const bone = material(0xe5b776, 0.31);
  const seam = material(0xd55a35, 0.05, 0xff4929);
  const iris = material(0xff9250, 0.05, 0xff451c);
  const coreSurface = material(0xdf3957, 0.12, 0xff326d);
  const coreHeart = material(0xffdbac, 0.04, 0xff554e);

  const stone = geometry(new IcosahedronGeometry(1, 0));
  const organ = geometry(new IcosahedronGeometry(1, 1));
  const prism = geometry(new OctahedronGeometry(1));
  const rod = geometry(new CylinderGeometry(0.54, 1, 1, 6));
  const scute = geometry(sculpt(
    [[-0.72, 0.50], [0, 0.72], [0.72, 0.50], [0.89, -0.05], [0.44, -0.64], [0, -0.94], [-0.44, -0.64], [-0.89, -0.05]],
    [0, 0.43, 0.06], 0.43));
  const wing = geometry(sculpt(
    [[-0.31, 0.83], [0.25, 0.58], [0.62, 0.20], [0.54, -0.46], [0.25, -0.84], [-0.12, -0.98],
      [-0.25, -0.57], [-0.11, -0.15], [-0.37, 0.08], [-0.27, 0.34], [-0.38, 0.49]],
    [0.04, 0.32, 0.05], 0.41));
  // A fan of small convex sections follows the curved blade without filling the hook.
  const bladeProfile = [
    [[0, -0.26], [0.24, -0.24], [0.58, 0.06], [0.32, 0.32], [-0.14, 0.13]],
    [[0.32, 0.32], [0.58, 0.06], [0.65, 0.61], [0.30, 0.87], [0.08, 0.54]],
    [[0.30, 0.87], [0.65, 0.61], [0.44, 1.04], [-0.03, 1.36], [0.02, 0.99]],
    [[0.02, 0.99], [-0.03, 1.36], [-0.55, 1.43], [-0.30, 1.17]],
  ] as const;
  const bladeCrowns: Point[] = [[0.23, 0.14, 0.01], [0.38, 0.13, 0.49], [0.26, 0.10, 0.99], [-0.26, 0.04, 1.25]];
  // Reverse these sections to match the winding of the carapace.
  const blades = bladeProfile.map((profile, i) => geometry(sculpt([...profile].reverse(), bladeCrowns[i], 0.20)));

  function mesh(parent: Group, shape: BufferGeometry, surface: Material, at: Point, size: Point, yaw = 0) {
    const part = new Mesh(shape, surface);
    part.position.set(...at);
    part.scale.set(...size);
    part.rotation.y = yaw;
    parent.add(part);
    return part;
  }

  function link(parent: Group, from: Point, to: Point, width: number, surface: Material, depth = width) {
    const start = new Vector3(...from);
    const end = new Vector3(...to);
    const axis = end.sub(start);
    const part = mesh(parent, rod, surface, [start.x + axis.x / 2, start.y + axis.y / 2, start.z + axis.z / 2],
      [width, axis.length(), depth]);
    part.quaternion.setFromUnitVectors(up, axis.normalize());
  }

  // Bake rigid pieces of each articulated part into one mesh per material.
  function bake(parent: Group) {
    const batches = new Map<Material, BufferGeometry[]>();
    for (const node of [...parent.children]) {
      if (!(node instanceof Mesh) || Array.isArray(node.material)) continue;
      node.updateMatrix();
      const source: BufferGeometry = node.geometry;
      const piece = source.index ? source.toNonIndexed() : source.clone();
      piece.deleteAttribute('uv');
      piece.applyMatrix4(node.matrix);
      const batch = batches.get(node.material) ?? [];
      batch.push(piece);
      batches.set(node.material, batch);
      parent.remove(node);
    }
    for (const [surface, batch] of batches) {
      const part = new Mesh(geometry(mergeGeometries(batch)), surface);
      part.castShadow = surface !== seam && surface !== iris;
      part.receiveShadow = true;
      parent.add(part);
      for (const piece of batch) piece.dispose();
    }
  }

  mesh(body, organ, sinew, [0, 1.29, -0.07], [0.82, 0.56, 1.19]);
  mesh(body, organ, carmine, [0, 1.32, -0.66], [0.70, 0.59, 0.73]);
  for (const [i, z] of [-0.49, -0.86, -1.16].entries()) {
    const width = 0.94 - i * 0.16;
    mesh(body, scute, i % 2 ? crest : shell, [0, 1.58 - i * 0.13, z], [width, 0.94, 0.59]);
    mesh(body, scute, seam, [0, 1.51 - i * 0.13, z - 0.14], [width * 0.95, 0.63, 0.54]);
  }
  for (const side of sides) {
    for (let i = 0; i < 3; i += 1) {
      const z = 0.47 - i * 0.51;
      mesh(body, stone, carmine, [side * 0.64, 1.20, z], [0.24, 0.23, 0.23]);
      link(body, [side * 0.65, 1.36, z], [side * 0.54, 1.79, z - 0.08], 0.08, crest);
    }
  }
  bake(body);

  const head = new Group();
  head.position.set(0, 1.48, 0.61);
  body.add(head);
  mesh(head, stone, sinew, [0, -0.10, 0.31], [0.47, 0.31, 0.55]);
  mesh(head, scute, crest, [0, 0.14, 0.29], [0.53, 0.65, 0.52]);
  mesh(head, prism, seam, [0, 0.39, 0.34], [0.072, 0.053, 0.21]);
  for (const side of sides) {
    link(head, [side * 0.40, 0.24, 0.07], [side * 0.61, 0.69, -0.14], 0.14, crest, 0.11);
    link(head, [side * 0.32, -0.12, 0.52], [side * 0.24, -0.24, 0.89], 0.10, bone, 0.077);
    for (let i = 0; i < 3; i += 1) {
      mesh(head, prism, iris, [side * (0.21 + i * 0.092), 0.18 - i * 0.043, 0.63 - i * 0.085],
        [0.091 - i * 0.013, 0.069, 0.099]);
    }
  }
  bake(head);

  const cavity = new Group();
  cavity.position.set(0, 1.85, 0.13);
  body.add(cavity);
  mesh(cavity, organ, sinew, [0, -0.09, 0], [0.58, 0.34, 0.59]);
  for (const side of sides) {
    for (let i = 0; i < 3; i += 1) {
      const z = 0.37 - i * 0.34;
      link(cavity, [side * 0.50, -0.18, z], [side * 0.39, 0.14, z - 0.09], 0.066, carmine);
      mesh(cavity, prism, seam, [side * 0.39, 0.12, z - 0.09], [0.065, 0.09, 0.12]);
    }
  }
  bake(cavity);
  const core = new Group();
  core.name = 'Lõi Varkha';
  cavity.add(core);
  mesh(core, organ, coreSurface, [0, 0.08, 0], [0.36, 0.47, 0.48]);
  mesh(core, prism, coreHeart, [0, 0.30, 0.02], [0.13, 0.34, 0.29]);
  for (const side of sides) {
    link(core, [side * 0.08, 0.25, 0.43], [side * 0.22, 0.40, 0.14], 0.067, carmine);
    link(core, [side * 0.22, 0.40, 0.14], [side * 0.23, 0.34, -0.22], 0.058, carmine);
  }
  bake(core);

  const plates = sides.map((side) => {
    const plate = new Group();
    // Mirror a single sculpt so the fractured edges open away from the centerline.
    plate.scale.x = side;
    body.add(plate);
    mesh(plate, wing, shell, zero, [0.91, 0.94, 0.82]);
    mesh(plate, scute, crest, [0.22, 0.19, -0.09], [0.28, 0.37, 0.75], -0.17);
    link(plate, [0.39, 0.20, -0.37], [0.55, 0.60, -0.86], 0.15, crest, 0.10);
    const scar: Point[] = [[-0.15, 0.14, 0.50], [-0.07, 0.23, 0.24], [-0.19, 0.20, 0.04],
      [0.06, 0.34, -0.10], [-0.08, 0.22, -0.37], [-0.02, 0.14, -0.64]];
    for (let i = 1; i < scar.length; i += 1) link(plate, scar[i - 1], scar[i], 0.023, seam);
    bake(plate);
    return plate;
  });

  const arms = sides.map((side) => {
    const arm = new Group();
    arm.position.set(side * 0.56, 1.39, 0.56);
    body.add(arm);
    const elbow: Point = [side * 0.83, 0.16, 0.06];
    link(arm, zero, elbow, 0.19, sinew);
    mesh(arm, scute, crest, [side * 0.39, 0.10, 0.06], [0.23, 0.44, 0.44], side * 1.38);
    mesh(arm, stone, seam, elbow, [0.19, 0.14, 0.19]);
    bake(arm);
    const forearm = new Group();
    forearm.position.set(...elbow);
    arm.add(forearm);
    link(forearm, zero, [side * 0.20, -0.16, 0.56], 0.20, shell);
    mesh(forearm, scute, carmine, [side * 0.12, 0.01, 0.32], [0.26, 0.42, 0.39], side * 0.35);
    bake(forearm);
    const hook = new Group();
    hook.position.set(side * 0.17, -0.19, 0.60);
    hook.scale.x = side;
    forearm.add(hook);
    for (const blade of blades) {
      mesh(hook, blade, bone, zero, [1, 1, 1]);
    }
    const ridge: Point[] = [[0.05, 0.07, -0.14], [0.25, 0.134, 0.11], [0.39, 0.127, 0.45],
      [0.27, 0.103, 0.93], [-0.04, 0.065, 1.20], [-0.34, 0.028, 1.38]];
    for (let i = 1; i < ridge.length; i += 1) link(hook, ridge[i - 1], ridge[i], 0.046, carmine);
    bake(hook);
    return { arm, forearm, hook };
  });

  // Same status language as the other enemies: cyan ring for electrified, gold stars for staggered.
  const electricInk = new MeshBasicMaterial({ color: electricStatusColor, transparent: true, opacity: 0.74, depthWrite: false });
  const stunInk = new MeshBasicMaterial({ color: 0xffe57b });
  materials.push(electricInk, stunInk);
  const electric = new Mesh(geometry(new RingGeometry(1.42, 1.54, 12)), electricInk);
  electric.rotation.x = -Math.PI / 2;
  electric.position.y = 0.05;
  const stars = new Group();
  stars.position.y = 2.75;
  const starBox = geometry(new BoxGeometry(1, 1, 1));
  for (let index = 0; index < 4; index += 1) {
    const angle = index * Math.PI / 2;
    const star = new Mesh(starBox, stunInk);
    star.position.set(Math.cos(angle) * 0.62, 0, Math.sin(angle) * 0.62);
    star.rotation.z = Math.PI / 4;
    star.scale.setScalar(0.17);
    stars.add(star);
  }
  root.add(electric, stars);

  const fragments = sides.flatMap((side) => [0, 1, 2].map((index) => {
    const shard = mesh(root, stone, index === 1 ? seam : shell, zero, [0.16, 0.09, 0.16]);
    return { shard, side, index };
  }));

  // The two alternating tripods share GPU geometry and keep their stance feet in world space.
  const legs = sides.flatMap((side) => [0, 1, 2].map((index) => ({
    side, index, tripod: (index + Number(side > 0)) % 2,
    hip: new Vector3(side * 0.62, 1.32, 0.54 - index * 0.57),
    foot: new Vector3(), start: new Vector3(), target: new Vector3(),
  })));
  function instances(shape: BufferGeometry, surface: Material) {
    const batch = new InstancedMesh(shape, surface, legs.length);
    batch.frustumCulled = false;
    batch.castShadow = batch.receiveShadow = true;
    root.add(batch);
    return batch;
  }
  const thighs = instances(rod, shell);
  const shins = instances(rod, sinew);
  const knees = instances(stone, crest);
  const toes = instances(rod, bone);
  const batches = [thighs, shins, knees, toes];
  const joint = new Object3D();
  const hip = new Vector3();
  const foot = new Vector3();
  const knee = new Vector3();
  const toe = new Vector3();
  const axis = new Vector3();
  const bend = new Vector3();
  const span = new Vector3();
  const previousPosition = new Vector3();
  let previousYaw = 0;
  let oldTime = -1;
  let travel = 0;
  let stepStartedAt = -1;
  let stepDuration = 0;
  let swingingTripod = 0;

  function placeLink(batch: InstancedMesh, index: number, from: Vector3, to: Vector3, width: number) {
    axis.subVectors(to, from);
    joint.position.copy(from).lerp(to, 0.5);
    joint.scale.set(width, axis.length(), width);
    joint.quaternion.setFromUnitVectors(up, axis.normalize());
    joint.updateMatrix();
    batch.setMatrixAt(index, joint.matrix);
  }

  function stancePoint(out: Vector3, leg: typeof legs[number], pose: BossPose, stride: number) {
    const spread = pose.stage === 'defeated' ? 0.23 : 0;
    out.set(leg.side * (leg.index === 1 ? 1.72 + spread : 1.52 + spread), 0.075, footRows[leg.index] + stride);
    out.applyAxisAngle(up, root.rotation.y).add(root.position);
  }

  function walk(pose: BossPose, now: number, charging: boolean) {
    const yaw = root.rotation.y;
    const dt = now - oldTime;
    if (oldTime < 0 || dt > 0.20 || previousPosition.distanceToSquared(root.position) > 3.24) {
      for (const leg of legs) stancePoint(leg.foot, leg, pose, 0);
      previousPosition.copy(root.position);
      previousYaw = yaw;
      travel = 0;
      stepStartedAt = -1;
    }
    travel += previousPosition.distanceTo(root.position) + Math.abs(Math.sin((yaw - previousYaw) / 2));
    const advancing = pose.stage === 'approach' && pose.moving || charging;
    if (stepStartedAt >= 0 && now >= stepStartedAt + stepDuration) {
      for (const leg of legs) if (leg.tripod === swingingTripod) leg.foot.copy(leg.target);
      stepStartedAt = -1;
    }
    if (stepStartedAt < 0 && travel > 0.22) {
      swingingTripod = 1 - swingingTripod;
      stepStartedAt = now;
      stepDuration = charging ? 0.077 : 0.135;
      travel = 0;
      for (const leg of legs) {
        if (leg.tripod !== swingingTripod) continue;
        leg.start.copy(leg.foot);
        stancePoint(leg.target, leg, pose, advancing ? charging ? 0.87 : 0.45 : 0);
      }
    }
    const swing = stepStartedAt < 0 ? 0 : MathUtils.clamp((now - stepStartedAt) / stepDuration, 0, 1);
    body.updateMatrix();
    for (const [index, leg] of legs.entries()) {
      stancePoint(foot, leg, pose, 0);
      // Release a planted foot if a fast lunge or turn exceeds the leg's reach.
      const reach = charging ? 0.95 : 0.67;
      if (leg.foot.distanceToSquared(foot) > reach * reach && (leg.tripod !== swingingTripod || stepStartedAt < 0)) {
        leg.foot.lerp(foot, MathUtils.clamp(dt * 24, 0, 1));
      }
      foot.copy(leg.foot);
      if (stepStartedAt >= 0 && leg.tripod === swingingTripod) {
        foot.lerpVectors(leg.start, leg.target, smooth(swing));
        foot.y += Math.sin(swing * Math.PI) * (charging ? 0.24 : 0.18);
      }
      foot.sub(root.position).applyAxisAngle(up, -yaw);
      hip.copy(leg.hip).applyMatrix4(body.matrix);
      span.subVectors(foot, hip).normalize();
      bend.set(leg.side * 0.69, 0.72, (1 - leg.index) * 0.18);
      bend.addScaledVector(span, -bend.dot(span)).normalize();
      knee.copy(hip).lerp(foot, 0.52).addScaledVector(bend, charging ? 0.31 : 0.46);
      toe.copy(foot);
      toe.x += leg.side * 0.16;
      toe.z += (1 - leg.index) * 0.19 + 0.09;
      toe.y -= 0.044;
      placeLink(thighs, index, hip, knee, 0.18);
      placeLink(shins, index, knee, foot, 0.132);
      placeLink(toes, index, foot, toe, 0.085);
      joint.position.copy(knee);
      joint.scale.set(0.184, 0.163, 0.195);
      joint.updateMatrix();
      knees.setMatrixAt(index, joint.matrix);
    }
    for (const batch of batches) batch.instanceMatrix.needsUpdate = true;
    previousPosition.copy(root.position);
    previousYaw = yaw;
    oldTime = now;
  }

  function animate(boss: BossEntity, now: number) {
    const pose = getBossPose(boss);
    const still = combatMotion?.matches ?? false;
    const age = Math.max(0, now - pose.stageStartedAt);
    const timeLeft = pose.stageEndsAt - now;
    const progress = smooth(age / Math.max(0.016, pose.stageEndsAt - pose.stageStartedAt));
    const breaking = pose.stage === 'breaking';
    const collapse = pose.stage === 'defeated';
    const stunned = pose.stage === 'staggered';
    const windup = pose.stage === 'windup' || pose.stage === 'locked';
    const striking = pose.stage === 'striking';
    const recovery = pose.stage === 'recovery';
    const hurl = pose.attack === 'charge';
    const quake = pose.attack === 'quake';
    const broken = pose.phase === 2;
    // The delayed phase-two blast is stationary and has a circular telegraph.
    const charging = hurl && striking && boss.telegraphs.some((zone) => zone.state === 'active' && zone.area.shape === 'capsule');
    const echo = hurl && !charging && (striking || (recovery && boss.telegraphs.some((zone) => zone.area.shape === 'circle')));
    const pulse = still ? 0.5 : 0.5 + 0.5 * Math.sin(now * (broken ? 11 : 5));
    const recoil = stunned && !still ? (1 - progress) * Math.sin(age * 22) : 0;
    const crack = breaking ? smooth((age - 0.13) / 0.43) : Number(broken);
    const death = Number(collapse);
    let crouch = 0;
    let pitch = 0;
    let lift = 0;
    let spread = 0;
    let chop = 0;
    let fissureIndex = -1;
    if (hurl) {
      const brace = pose.stage === 'windup' ? progress * 0.65 : pose.stage === 'locked' ? 0.65 + 0.35 * progress : 0;
      crouch = -0.26 * brace;
      pitch = 0.14 * brace;
      spread = -0.34 * brace;
      lift = 0.52 * brace;
      if (charging) {
        pitch = 0.30;
        crouch = -0.32;
        lift = 0.44;
        spread = -0.37;
      } else if (echo) {
        const shudder = striking ? 1 - progress : smooth(1 - timeLeft / 0.28);
        crouch = -0.23 * shudder;
        spread = 0.25 * shudder;
      } else if (recovery) {
        crouch = -0.31 * (1 - progress);
        pitch = 0.22 * (1 - progress);
      }
    } else if (quake) {
      const stomp = striking ? 1 - smooth(age / 0.33) : 0;
      const wind = windup ? progress : 0;
      crouch = 0.27 * wind - 0.31 * stomp - (pose.exposedCore ? 0.28 : 0);
      pitch = -0.36 * wind + 0.38 * stomp + (pose.exposedCore ? 0.13 : 0);
      lift = 1.12 * wind - 0.26 * stomp;
      spread = 0.36 * wind + (pose.exposedCore ? 0.33 : 0);
      chop = stomp;
    } else if (pose.attack === 'fissures') {
      // React to each individual floor strike. The wave has a single shared pose stage.
      for (const zone of boss.telegraphs) {
        if (zone.attack !== 'fissures') continue;
        const until = zone.resolvesAt - now;
        const cue = zone.state === 'active' ? 1 - smooth(-until / 0.15) : 0.48 * smooth(1 - until / 0.32);
        if (cue <= chop) continue;
        chop = cue;
        fissureIndex = Number(zone.id.slice(zone.id.lastIndexOf('-') + 1));
        lift = zone.state === 'active' ? -0.20 * cue : 0.69 * cue;
      }
      pitch = 0.22 * chop;
      crouch = -0.14 * chop;
      spread = 0.19 * chop;
    }
    body.position.y = crouch - death * 0.74 - (breaking ? Math.sin(progress * Math.PI) * 0.29 : 0)
      - Math.abs(recoil) * 0.16 + (collapse || still ? 0 : Math.sin(now * (pose.moving ? 15 : 4)) * 0.033);
    body.rotation.set(pitch - death * 0.16, 0, recoil * 0.14 + death * 0.26 +
      (breaking && !still ? Math.sin(age * 32) * (1 - progress) * 0.15 : 0));
    head.rotation.x = -lift * 0.36 + chop * 0.19 + death * 0.22;
    const shellOpen = 0.02 + crack * 0.40 + (pose.exposedCore ? 0.27 * (1 - smooth((0.26 - timeLeft) / 0.26)) : 0);
    const recoilOpen = breaking ? Math.sin(crack * Math.PI) * 0.22 : 0;
    core.visible = !collapse;
    core.rotation.y = still ? 0 : Math.sin(now * 2.7) * 0.26;
    core.scale.setScalar(0.58 + crack * (0.43 + pulse * 0.07) + (pose.exposedCore ? 0.27 : 0));
    core.position.y = crack * 0.15 + (pose.exposedCore ? 0.13 : 0);
    const hue = pose.exposedCore ? opening : broken ? rupture : ember;
    coreSurface.emissive.copy(hue);
    coreHeart.emissive.copy(hue);
    coreSurface.emissiveIntensity = 0.27 + crack * (0.17 + pulse * 0.28) + (pose.exposedCore ? 0.24 : 0);
    coreHeart.emissiveIntensity = 0.83 + crack * pulse * 0.42 + (pose.exposedCore ? 0.52 : 0);
    const electrified = now < pose.electrifiedUntil;
    electric.visible = electrified && !collapse;
    stars.visible = stunned || breaking;
    stars.rotation.y = still ? 0 : now * 5;
    seam.emissive.copy(electrified ? shock : hue);
    seam.emissiveIntensity = collapse ? 0.07 : 0.74 + pulse * 0.28 + crack * 0.55 + chop * 0.29;
    shell.emissive.copy(bruised);
    // Electric ticks keep the cyan status instead of the direct-hit flash.
    shell.emissiveIntensity = now < pose.hurtUntil && showsDirectHit(boss) ? 0.41 * MathUtils.clamp((pose.hurtUntil - now) / 0.14, 0, 1) : 0;
    iris.emissive.copy(pose.interruptible ? opening : hue);
    iris.emissiveIntensity = collapse ? 0.01 : 1.41 + Number(pose.interruptible || pose.guarded) * 0.47;

    for (const [index, side] of sides.entries()) {
      const plate = plates[index];
      plate.position.set(side * (0.31 + shellOpen * 0.76 + recoilOpen), 1.91 + recoilOpen * 0.8, 0.24 - crack * 0.16);
      plate.rotation.set(-shellOpen * 0.16, -side * shellOpen * 0.45, -side * (shellOpen + recoilOpen));
      const { arm, forearm, hook } = arms[index];
      const beat = fissureIndex < 0 || fissureIndex % 2 === index ? 1 : 0.22;
      arm.rotation.set(-lift * beat + death * 0.32, side * (spread * beat - 0.11), side * (0.05 - lift * beat * 0.25));
      forearm.rotation.y = side * (-0.15 - chop * beat * 0.45 + death * 0.27);
      hook.rotation.x = 0.11 + lift * beat * -0.23 + chop * beat * 0.20;
    }
    for (const { shard, side, index } of fragments) {
      const flight = (age - 0.24 - index * 0.043) / 0.54;
      shard.visible = breaking && flight >= 0 && flight < 1;
      if (shard.visible) {
        shard.position.set(side * (0.49 + flight * (0.62 + index * 0.17)), 1.95 + flight * (1 - flight) * 2.8 - flight * 1.8,
          0.37 - index * 0.36 - flight * 0.25);
        shard.rotation.set(flight * 7, side * flight * 5, index + flight * 4);
        shard.scale.setScalar(0.18 * (1 - smooth((flight - 0.7) / 0.3)));
      }
    }
    walk(pose, now, charging);
  }

  return {
    root,
    update(entity, state) { animate(entity as BossEntity, state.timeSeconds); },
    dispose() {
      for (const batch of batches) batch.dispose();
      for (const shape of geometries) shape.dispose();
      for (const surface of materials) surface.dispose();
    },
  };
}
