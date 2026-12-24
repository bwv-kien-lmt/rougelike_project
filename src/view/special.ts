import { BoxGeometry, CircleGeometry, Group, Mesh, MeshBasicMaterial, RingGeometry, Shape, ShapeGeometry } from 'three';
import type { GameEntity, GameState } from '../game/contracts';
import { getSpecialDestination, specialConfig } from '../game/special';
import type { SpecialLanding } from '../game/special';
import type { PlayerEntity } from '../modules/player';
import type { EntityView } from './entities';
import { createMjolnir } from './keneji';

const gold = 0xffd384;

export function createSpecialPlayerEffects() {
  const root = new Group();
  const preview = new Group();
  const trail = new Group();
  root.add(preview, trail);

  const guideInk = new MeshBasicMaterial({ color: gold, transparent: true, opacity: 0.78, depthWrite: false });
  const trailInk = new MeshBasicMaterial({ color: gold, transparent: true, opacity: 0.68, depthWrite: false });
  const guide = new Mesh(new BoxGeometry(0.045, 0.009, 1), guideInk);
  const goal = new Group();
  preview.add(guide, goal);
  for (const radius of [specialConfig.landingCore, specialConfig.landingOuter]) {
    const ring = new Mesh(new RingGeometry(radius - 0.045, radius, 48), guideInk);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.062;
    goal.add(ring);
  }

  const wedgeShape = new Shape();
  wedgeShape.moveTo(-0.55, -0.25);
  wedgeShape.lineTo(0.55, -0.25);
  wedgeShape.lineTo(0, 2.2);
  wedgeShape.closePath();
  const wedge = new Mesh(new ShapeGeometry(wedgeShape), trailInk);
  wedge.rotation.x = -Math.PI / 2;
  wedge.position.y = 0.048;
  trail.add(wedge);
  const hammer = createMjolnir();
  trail.add(hammer.root);

  return {
    root,
    update(player: PlayerEntity, state: Readonly<GameState>) {
      const flight = player.specialFlight;
      trail.visible = flight !== null;
      if (flight) {
        const remaining = Math.hypot(flight.destination.x - player.position.x, flight.destination.z - player.position.z);
        hammer.root.position.set(0, 0.85, Math.min(remaining, 1.2));
        hammer.root.rotation.x = -Math.PI / 2 + state.timeSeconds * 19;
      }

      const destination = player.primaryHeld && player.energy >= specialConfig.cost && state.aim
        ? getSpecialDestination(player, state.aim)
        : null;
      preview.visible = destination !== null;
      if (!destination) return;
      const x = destination.x - player.position.x;
      const z = destination.z - player.position.z;
      const distance = Math.hypot(x, z);
      preview.rotation.y = Math.atan2(x, z) - player.facing;
      guide.position.set(0, 0.062, distance / 2);
      guide.scale.z = distance;
      goal.position.z = distance;
    },
    dispose() {
      guide.geometry.dispose();
      wedge.geometry.dispose();
      for (const ring of goal.children) if (ring instanceof Mesh) ring.geometry.dispose();
      guideInk.dispose();
      trailInk.dispose();
      hammer.dispose();
    },
  };
}

export function createSpecialLandingView(entity: Readonly<GameEntity>): EntityView {
  const landing = entity as SpecialLanding;
  const root = new Group();
  const rim = new RingGeometry(specialConfig.landingCore, landing.radius, 64);
  const core = new CircleGeometry(specialConfig.landingCore, 48);
  const edge = new RingGeometry(landing.radius - 0.08, landing.radius, 64);
  const rimInk = new MeshBasicMaterial({ color: 0xff9c46, transparent: true, depthWrite: false });
  const coreInk = new MeshBasicMaterial({ color: 0xffe5a0, transparent: true, depthWrite: false });
  const edgeInk = new MeshBasicMaterial({ color: gold, transparent: true, depthWrite: false });
  const layers = [new Mesh(rim, rimInk), new Mesh(core, coreInk), new Mesh(edge, edgeInk)];
  for (const [index, mesh] of layers.entries()) {
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = 0.042 + index * 0.003;
    root.add(mesh);
  }

  return {
    root,
    update(_entity, { timeSeconds }) {
      const fade = Math.max(0, 1 - (timeSeconds - landing.createdAt) / specialConfig.landingFlashSeconds);
      rimInk.opacity = fade * 0.31;
      coreInk.opacity = fade * 0.68;
      edgeInk.opacity = fade;
    },
    dispose() {
      for (const geometry of [rim, core, edge]) geometry.dispose();
      for (const material of [rimInk, coreInk, edgeInk]) material.dispose();
    },
  };
}
