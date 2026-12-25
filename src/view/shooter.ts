import {
  BoxGeometry, ConeGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, RingGeometry, SphereGeometry,
  Vector3,
} from 'three';
import type { Material } from 'three';
import { shooterMuzzleHeight } from '../game/shooter';
import type { Shooter, ShooterProjectile } from '../game/shooter';
import type { EntityView } from './entities';
import { combatMotion, electricStatusColor, showsDirectHit } from './impact';

export function createShooterView(): EntityView {
  const root = new Group();
  const body = new Group();
  root.add(body);
  const sphere = new SphereGeometry(1, 18, 12);
  const box = new BoxGeometry(1, 1, 1);
  const cone = new ConeGeometry(1, 1, 5);
  const shell = new MeshStandardMaterial({ color: 0x34646a, metalness: 0.5, roughness: 0.37 });
  const rim = new MeshStandardMaterial({ color: 0x78a8a4, metalness: 0.48, roughness: 0.4 });
  const chitin = new MeshStandardMaterial({ color: 0x202b37, metalness: 0.25, roughness: 0.58 });
  const eye = new MeshStandardMaterial({ color: 0xffcd62, emissive: 0xf77720, emissiveIntensity: 0.45 });
  const pupil = new MeshStandardMaterial({ color: 0x321c25, roughness: 0.25 });
  const spineMaterial = new MeshStandardMaterial({ color: 0xe99647, emissive: 0xf96623, emissiveIntensity: 0.26 });
  const lineMaterial = new MeshBasicMaterial({ color: 0xffb343, transparent: true, opacity: 0.8, depthWrite: false });
  const halo = new MeshBasicMaterial({ color: 0xff6026, transparent: true, opacity: 0.33, depthWrite: false });
  const electricInk = new MeshBasicMaterial({ color: electricStatusColor, transparent: true, opacity: 0.74, depthWrite: false });
  const stunInk = new MeshBasicMaterial({ color: 0xffe57b });
  const materials = [shell, rim, chitin, eye, pupil, spineMaterial, lineMaterial, halo, electricInk, stunInk];
  const ring = new RingGeometry(0.75, 0.84, 8);
  const electric = new Mesh(ring, electricInk);
  electric.position.y = 0.049;
  electric.rotation.x = -Math.PI / 2;
  const stars = new Group();
  stars.position.y = 1.25;
  for (let index = 0; index < 3; index += 1) {
    const angle = index * Math.PI * 2 / 3;
    const star = new Mesh(box, stunInk);
    star.position.set(Math.cos(angle) * 0.47, 0, Math.sin(angle) * 0.47);
    star.rotation.z = Math.PI / 4;
    star.scale.setScalar(0.13);
    stars.add(star);
  }
  root.add(electric, stars);

  function oval(parent: Group, material: Material, x: number, y: number, z: number, sx: number, sy: number, sz: number) {
    const mesh = new Mesh(sphere, material);
    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  }

  oval(body, chitin, 0, 0.42, -0.12, 0.36, 0.22, 0.86);
  for (let plate = 0; plate < 4; plate += 1) {
    const width = 0.42 - plate * 0.05;
    const z = 0.12 - plate * 0.27;
    oval(body, rim, 0, 0.54, z, width + 0.016, 0.16, 0.22);
    oval(body, shell, 0, 0.6, z, width, 0.19, 0.21);
  }
  oval(body, chitin, 0, 0.55, 0.46, 0.31, 0.21, 0.31);
  oval(body, rim, 0, 0.64, 0.58, 0.27, 0.18, 0.2);
  const lens = oval(body, eye, 0, 0.68, 0.67, 0.225, 0.15, 0.142);
  const iris = oval(body, pupil, 0, 0.72, 0.778, 0.065, 0.123, 0.038);
  iris.rotation.x = -0.28;
  for (const side of [-1, 1]) {
    oval(body, shell, side * 0.235, 0.47, 0.68, 0.07, 0.075, 0.24);
  }

  const legs: Array<{ joint: Group; side: number; row: number }> = [];
  function legSegment(parent: Group, material: Material, from: Vector3, to: Vector3, width: number) {
    const axis = to.clone().sub(from);
    const segment = oval(parent, material, 0, 0, 0, width, axis.length() / 2 + 0.023, width);
    segment.position.copy(from).addScaledVector(axis, 0.5);
    segment.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), axis.normalize());
  }
  for (let row = 0; row < 3; row += 1) {
    for (const side of [-1, 1]) {
      const joint = new Group();
      joint.position.set(side * (0.29 - row * 0.035), 0.38, 0.25 - row * 0.37);
      const knee = new Vector3(side * 0.31, 0.11, 0.17 * (1 - row));
      const foot = new Vector3(side * 0.53, -0.35, 0.28 * (1 - row) - 0.09);
      legSegment(joint, shell, new Vector3(), knee, 0.047);
      legSegment(joint, chitin, knee, foot, 0.033);
      oval(joint, rim, knee.x, knee.y, knee.z, 0.054, 0.054, 0.054);
      body.add(joint);
      legs.push({ joint, side, row });
    }
  }

  const spines = [-0.23, 0, 0.23].map((x, index) => {
    const hinge = new Group();
    hinge.position.set(x, 0.68, -0.3 - (1 - Math.abs(index - 1)) * 0.33);
    const spike = new Mesh(cone, spineMaterial);
    spike.position.y = 0.22;
    spike.scale.set(0.093, 0.53, 0.1);
    spike.castShadow = true;
    hinge.add(spike);
    body.add(hinge);
    return hinge;
  });

  const warning = new Group();
  const brightLane = new Mesh(box, halo);
  brightLane.renderOrder = 1;
  warning.add(brightLane);
  const dashes = Array.from({ length: 32 }, () => {
    const dash = new Mesh(box, lineMaterial);
    dash.renderOrder = 2;
    warning.add(dash);
    return dash;
  });
  root.add(warning);

  return {
    root,
    update(entity, { timeSeconds: now }) {
      const shooter = entity as Readonly<Shooter>;
      const aiming = shooter.phase === 'aiming';
      const locked = shooter.phase === 'locked' || shooter.phase === 'volley';
      const charge = aiming ? (now - shooter.aimStartedAt) / (shooter.phaseEndsAt - shooter.aimStartedAt) : Number(locked);
      const recoil = Math.max(0, 1 - (now - shooter.lastShotAt) / 0.14);
      const stunned = now < shooter.stunUntil;
      const hit = now < shooter.flashUntil && showsDirectHit(shooter);
      const still = combatMotion?.matches ?? false;
      electric.visible = (shooter.electrifiedUntil ?? 0) > now;
      stars.visible = stunned;
      stars.rotation.y = still ? 0 : now * 6;

      body.position.y = -0.05 * charge + 0.025 * Math.sin(now * 5);
      body.position.z = -0.14 * recoil;
      body.rotation.x = 0.12 * recoil + (stunned && !still ? 0.16 * Math.sin(now * 32) : 0);
      shell.emissive.setHex(hit ? 0xa75628 : 0x000000);
      shell.emissiveIntensity = hit ? 0.85 : 0;
      eye.emissiveIntensity = 0.46 + charge * 1.5 + recoil * 1.1;
      lens.scale.y = 0.15 + 0.035 * charge;
      for (const { joint, side, row } of legs) {
        const phase = shooter.stride * 8 + (row + (side > 0 ? 1 : 0)) * Math.PI;
        joint.rotation.y = side * (Math.sin(phase) * 0.23 + charge * 0.16);
        joint.rotation.z = side * (Math.max(0, Math.cos(phase)) * 0.12 - recoil * 0.13);
      }
      for (const [index, spine] of spines.entries()) {
        const raised = index >= shooter.shotsFired ? charge : 0;
        spine.rotation.x = -1.25 + raised * 1.3;
        spine.rotation.z = (1 - index) * (0.12 + raised * 0.48);
      }
      spineMaterial.emissiveIntensity = 0.23 + charge * 0.75;

      warning.visible = aiming || locked;
      if (!warning.visible) return;
      const start = 0.78;
      const length = Math.max(0, shooter.aimLength - start);
      brightLane.visible = locked && length > 0;
      brightLane.position.set(0, 0.031, start + length / 2);
      brightLane.scale.set(0.25, 0.005, length);
      lineMaterial.color.setHex(locked ? 0xff7043 : 0xffc66b);
      lineMaterial.opacity = locked ? 0.96 : 0.38 + 0.48 * charge;
      for (const [index, dash] of dashes.entries()) {
        const along = start + index * 0.69;
        const visibleLength = Math.min(locked ? 0.59 : 0.34, shooter.aimLength - along);
        dash.visible = visibleLength > 0;
        if (!dash.visible) continue;
        dash.scale.set(locked ? 0.079 : 0.045, 0.008, visibleLength);
        dash.position.set(0, 0.047, along + visibleLength / 2);
      }
    },
    dispose() {
      sphere.dispose();
      box.dispose();
      cone.dispose();
      ring.dispose();
      for (const material of materials) material.dispose();
    },
  };
}

export function createShooterProjectileView(): EntityView {
  const root = new Group();
  const geometry = new SphereGeometry(1, 12, 8);
  const coreMaterial = new MeshBasicMaterial({ color: 0xfff3b3 });
  const flareMaterial = new MeshBasicMaterial({ color: 0xff602a, transparent: true, opacity: 0.77, depthWrite: false });
  const trailMaterial = new MeshBasicMaterial({ color: 0xff9a46, transparent: true, opacity: 0.58, depthWrite: false });
  const core = new Mesh(geometry, coreMaterial);
  core.position.y = shooterMuzzleHeight;
  core.scale.set(0.115, 0.11, 0.25);
  const flare = new Mesh(geometry, flareMaterial);
  flare.position.copy(core.position);
  flare.scale.set(0.21, 0.16, 0.31);
  const trail = new Mesh(geometry, trailMaterial);
  trail.renderOrder = 1;
  flare.renderOrder = 2;
  core.renderOrder = 3;
  root.add(trail, flare, core);
  return {
    root,
    update(entity, { timeSeconds }) {
      const projectile = entity as Readonly<ShooterProjectile>;
      const length = Math.min(0.92, projectile.distanceTravelled);
      trail.visible = length > 0;
      trail.position.set(0, shooterMuzzleHeight, -length / 2);
      trail.scale.set(0.105, 0.083, length / 2);
      core.scale.x = 0.115 + 0.025 * Math.sin(timeSeconds * 38);
    },
    dispose() {
      geometry.dispose();
      coreMaterial.dispose();
      flareMaterial.dispose();
      trailMaterial.dispose();
    },
  };
}
