import {
  BoxGeometry, BufferGeometry, Group, LineBasicMaterial, LineLoop, Mesh, MeshBasicMaterial, RingGeometry,
  Shape, ShapeGeometry, Vector3,
} from 'three';
import type { HitArea } from '../game/contracts';
import type { ActiveMelee } from '../modules/attacks';
import type { PlayerEntity } from '../modules/player';
import type { EntityView } from './entities';
import { createHammerArc } from './hammer-arc';
import { combatMotion, playerHurt } from './impact';
import { createKeneji } from './keneji';
import { createSpecialPlayerEffects } from './special';

const meleeColors = { 1: 0xffb75e, 2: 0x79e5ff, 3: 0xff7662, 'dash-strike': 0xdbabff };
type Pose = [x: number, y: number, z: number, yaw: number, lean: number, drop: number];

const ready: Pose = [0.88, 1.14, 0.37, 0, 0, 0];
const dash: Pose = [0.74, 0.88, -0.69, 0.16, 0.44, 0.16];
const windup: Record<ActiveMelee['kind'], Pose> = {
  1: [-1.06, 1.29, 0.04, -0.63, -0.08, 0.03],
  2: [1.35, 1.2, -0.31, 0.85, -0.13, 0.07],
  3: [0.12, 2.46, -0.5, 0.09, -0.28, 0.04],
  'dash-strike': [0.09, 2.24, 0.24, 0, -0.13, 0.03],
};

function ease(t: number) {
  return t * t * (3 - 2 * t);
}

function mix(from: Pose, to: Pose, t: number): Pose {
  const ratio = ease(t);
  return [
    from[0] + (to[0] - from[0]) * ratio,
    from[1] + (to[1] - from[1]) * ratio,
    from[2] + (to[2] - from[2]) * ratio,
    from[3] + (to[3] - from[3]) * ratio,
    from[4] + (to[4] - from[4]) * ratio,
    from[5] + (to[5] - from[5]) * ratio,
  ];
}

function attackPose(melee: ActiveMelee, elapsed: number): Pose {
  const { area, impactTick, lastSampleTick, durationTicks } = melee.profile;
  let contact: Pose;
  let finish: Pose;
  if (area.shape === 'circle') {
    contact = [area.center.x, 0.32, area.center.z, 0.05, 0.42, 0.25];
    finish = [area.center.x, 0.32, area.center.z, 0, 0.36, 0.22];
  } else if (melee.kind === 3) {
    contact = [area.from.x, 0.62, area.from.z, 0.03, 0.18, 0.08];
    finish = [area.to.x, 0.4, area.to.z, 0.08, 0.56, 0.19];
  } else {
    const side = melee.kind === 1 ? 1 : -1;
    contact = [area.from.x, 0.92, area.from.z, -side * 0.52, 0.13, 0.04];
    finish = [area.to.x, 0.79, area.to.z, side * 0.64, 0.27, 0.1];
  }

  const raised = Math.floor(impactTick * 0.57);
  if (elapsed <= raised) return mix(ready, windup[melee.kind], elapsed / raised);
  if (elapsed < impactTick) return mix(windup[melee.kind], contact, (elapsed - raised) / (impactTick - raised));
  if (elapsed <= lastSampleTick) return mix(contact, finish, (elapsed - impactTick) / (lastSampleTick - impactTick));
  return mix(finish, ready, (elapsed - lastSampleTick) / (durationTicks - 1 - lastSampleTick));
}

function meleeShape(area: HitArea) {
  const shape = new Shape();
  if (area.shape === 'circle') {
    shape.absarc(area.center.x, -area.center.z, area.radius, 0, 2 * Math.PI, false);
  } else {
    const angle = Math.atan2(area.from.z - area.to.z, area.to.x - area.from.x);
    shape.absarc(area.from.x, -area.from.z, area.radius, angle + Math.PI / 2, angle + 3 * Math.PI / 2, false);
    shape.absarc(area.to.x, -area.to.z, area.radius, angle - Math.PI / 2, angle + Math.PI / 2, false);
  }
  return {
    fill: new ShapeGeometry(shape, 24),
    border: new BufferGeometry().setFromPoints(shape.getPoints(24)),
  };
}

export function createPlayerView(player: PlayerEntity): EntityView {
  const root = new Group();
  const stance = new Group();
  const keneji = createKeneji();
  const trail = new Group();
  const hammerArc = createHammerArc();
  const special = createSpecialPlayerEffects();
  root.add(stance, trail, special.root);
  stance.add(keneji.root, hammerArc.mesh);

  const gold = new MeshBasicMaterial({ color: 0xffe6ae });
  const dashInk = new MeshBasicMaterial({ color: 0x61ffda, transparent: true, opacity: 0.72, depthWrite: false });
  const primaryInk = new MeshBasicMaterial({ color: 0xffd384, transparent: true, depthWrite: false });
  const areaInk = new MeshBasicMaterial({ transparent: true, depthWrite: false });
  const edgeInk = new LineBasicMaterial({ transparent: true, depthWrite: false });
  const geometries: BufferGeometry[] = [];

  function ring(parent: Group, radius: number, thickness: number, material: MeshBasicMaterial) {
    const geometry = new RingGeometry(radius - thickness, radius, 48);
    geometries.push(geometry);
    const mesh = new Mesh(geometry, material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = 0.023;
    parent.add(mesh);
    return mesh;
  }

  ring(stance, 0.57, 0.035, gold);
  const arrowShape = new Shape();
  arrowShape.moveTo(-0.14, -0.53);
  arrowShape.lineTo(0.14, -0.53);
  arrowShape.lineTo(0, -0.78);
  const arrowGeometry = new ShapeGeometry(arrowShape);
  geometries.push(arrowGeometry);
  const arrow = new Mesh(arrowGeometry, gold);
  arrow.rotation.x = -Math.PI / 2;
  arrow.position.y = 0.025;
  stance.add(arrow);
  const primaryRing = ring(stance, 0.78, 0.058, primaryInk);
  const dashRing = ring(root, 0.83, 0.082, dashInk);

  for (const x of [-0.33, 0, 0.33]) {
    const length = x === 0 ? 1.85 : 1.16;
    const shape = new BoxGeometry(x === 0 ? 0.11 : 0.075, 0.02, length);
    geometries.push(shape);
    const streak = new Mesh(shape, dashInk);
    streak.position.set(x, 0.036, -0.42 - length / 2);
    trail.add(streak);
  }

  const meleeMarker = new Group();
  stance.add(meleeMarker);
  const shapes = new Map<HitArea, ReturnType<typeof meleeShape>>();
  const emptyFill = new BufferGeometry();
  const emptyBorder = new BufferGeometry();
  const fill = new Mesh(emptyFill, areaInk);
  const border = new LineLoop(emptyBorder, edgeInk);
  for (const mesh of [fill, border]) {
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = 0.033;
    meleeMarker.add(mesh);
  }
  border.position.y += 0.003;
  const head = new Vector3();

  return {
    root,
    update(_entity, state) {
      const dashing = player.damageTakenMultiplier === 0;
      const flying = player.specialFlight !== null;
      const staggered = state.tick < player.staggerUntilTick;
      const still = combatMotion?.matches ?? false;
      keneji.setHurt(playerHurt(player, state.timeSeconds)?.fade ?? 0);
      special.update(player, state);
      dashRing.visible = dashing;
      trail.visible = dashing && !still;
      const dashYaw = Math.atan2(player.dash.direction.x, player.dash.direction.z) - player.facing;
      trail.rotation.y = dashYaw;
      const hasHammer = player.hammerState === 'held';
      primaryRing.visible = hasHammer && player.primaryPressedTick !== null;
      primaryInk.opacity = player.primaryHeld ? 0.94 : 0.46;

      const melee = hasHammer ? player.melee : null;
      stance.rotation.y = melee ? melee.facing - player.facing : dashing ? dashYaw : 0;
      meleeMarker.visible = melee !== null;
      hammerArc.mesh.visible = false;
      let pose: Pose = dashing || flying ? dash : ready;
      const moving = player.movement.x !== 0 || player.movement.z !== 0;
      const stride = dashing || flying ? 0.85 : moving && !melee && !staggered
        ? Math.sin(state.timeSeconds * (player.primaryHeld ? 8 : 14)) : 0;
      if (player.primaryHeld) {
        const spin = state.timeSeconds * 17;
        pose = [0.26 + Math.cos(spin) * 0.91, 1.82, Math.sin(spin) * 0.91, 0.06, 0.04, 0.08];
      } else if (staggered) {
        pose = [0.72, 0.86, -0.25, -0.16, -0.22, 0.19];
      }
      if (melee) {
        const { area, impactTick, lastSampleTick, durationTicks } = melee.profile;
        let shape = shapes.get(area);
        if (!shape) {
          shape = meleeShape(area);
          shapes.set(area, shape);
        }
        const elapsed = state.tick - melee.startTick;
        pose = attackPose(melee, elapsed);
        const active = elapsed >= impactTick && elapsed <= lastSampleTick;
        const decay = (durationTicks - elapsed) / (durationTicks - lastSampleTick);
        fill.geometry = shape.fill;
        border.geometry = shape.border;
        const color = meleeColors[melee.kind];
        areaInk.color.setHex(color);
        edgeInk.color.setHex(color);
        areaInk.opacity = active ? 0.22 : elapsed < impactTick ? 0.08 : 0.15 * decay;
        edgeInk.opacity = active ? 0.86 : elapsed < impactTick ? 0.48 : 0.68 * decay + 0.1;
        const swingStart = Math.floor(impactTick * 0.57);
        const vertical = melee.kind === 3 || melee.kind === 'dash-strike';
        if (!still && elapsed > swingStart && elapsed <= lastSampleTick + 1) {
          hammerArc.draw(color, vertical, elapsed, Math.min(elapsed - swingStart, vertical ? 4 : 3.5),
            (tick) => attackPose(melee, tick));
        }
      }
      head.set(pose[0], pose[1] + (melee || dashing || flying ? 0 : stride * 0.036), pose[2]);
      keneji.pose(head, pose[3], pose[4], pose[5], stride, hasHammer && !flying);
    },
    dispose() {
      keneji.dispose();
      hammerArc.dispose();
      special.dispose();
      for (const geometry of geometries) geometry.dispose();
      for (const { fill, border } of shapes.values()) {
        fill.dispose();
        border.dispose();
      }
      emptyFill.dispose();
      emptyBorder.dispose();
      for (const material of [gold, dashInk, primaryInk, areaInk, edgeInk]) material.dispose();
    },
  };
}
