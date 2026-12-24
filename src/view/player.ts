import { BoxGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, RingGeometry, Shape, ShapeGeometry } from 'three';
import type { Material } from 'three';
import type { HitArea } from '../game/contracts';
import type { PlayerEntity } from '../modules/player';
import type { EntityView } from './entities';

const meleeColors = { 1: 0xffbe69, 2: 0x94edff, 3: 0xff7159, 'dash-strike': 0xd9a3ff };

function createMeleeShape(area: HitArea) {
  const shape = new Shape();
  if (area.shape === 'circle') {
    shape.absarc(area.center.x, -area.center.z, area.radius, 0, 2 * Math.PI, false);
  } else {
    const angle = Math.atan2(area.from.z - area.to.z, area.to.x - area.from.x);
    shape.absarc(area.from.x, -area.from.z, area.radius, angle + Math.PI / 2, angle + 3 * Math.PI / 2, false);
    shape.absarc(area.to.x, -area.to.z, area.radius, angle - Math.PI / 2, angle + Math.PI / 2, false);
  }
  return new ShapeGeometry(shape);
}

export function createPlayerView(player: PlayerEntity): EntityView {
  const root = new Group();
  const geometry: Array<BoxGeometry | RingGeometry> = [];
  const armor = new MeshStandardMaterial({ color: 0xf6a84b, roughness: 0.65 });
  const suit = new MeshStandardMaterial({ color: 0x334851, roughness: 0.82 });
  const visor = new MeshBasicMaterial({ color: 0xffe0a5 });
  const dashInk = new MeshBasicMaterial({ color: 0x6ffff0, transparent: true, opacity: 0.7, depthWrite: false });
  const primaryInk = new MeshBasicMaterial({ color: 0xffc683, transparent: true, opacity: 0.55, depthWrite: false });
  const meleeInk = new MeshBasicMaterial({ transparent: true, depthWrite: false });

  function box(parent: Group, size: [number, number, number], at: [number, number, number], material: Material) {
    const shape = new BoxGeometry(...size);
    const mesh = new Mesh(shape, material);
    mesh.position.set(...at);
    mesh.castShadow = material === armor || material === suit;
    geometry.push(shape);
    parent.add(mesh);
    return mesh;
  }

  function groundRing(radius: number, thickness: number, material: Material) {
    const shape = new RingGeometry(radius - thickness, radius, 40);
    const mesh = new Mesh(shape, material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = 0.027;
    geometry.push(shape);
    root.add(mesh);
    return mesh;
  }

  box(root, [0.61, 0.64, 0.4], [0, 0.77, 0], armor);
  box(root, [0.39, 0.35, 0.38], [0, 1.26, 0.035], suit);
  box(root, [0.33, 0.105, 0.03], [0, 1.29, 0.229], visor);
  for (const sign of [-1, 1]) {
    box(root, [0.22, 0.39, 0.3], [sign * 0.165, 0.2, 0.05], suit);
    box(root, [0.22, 0.36, 0.34], [sign * 0.39, 0.84, 0], armor);
  }

  groundRing(0.55, 0.055, visor);
  const facingMark = box(root, [0.18, 0.018, 0.18], [0, 0.028, 0.62], visor);
  facingMark.rotation.y = Math.PI / 4;
  const primaryRing = groundRing(0.76, 0.065, primaryInk);
  const dashRing = groundRing(0.87, 0.09, dashInk);
  const trail = new Group();
  root.add(trail);
  for (const x of [-0.29, 0, 0.29]) {
    const length = x === 0 ? 1.38 : 0.83;
    box(trail, [0.045, 0.016, length], [x, 0.035, -0.41 - length / 2], dashInk);
  }

  const meleeMarker = new Group();
  root.add(meleeMarker);
  const meleeShapes = new Map<HitArea, ShapeGeometry>();
  const meleeMesh = new Mesh(new ShapeGeometry(), meleeInk);
  meleeMesh.rotation.x = -Math.PI / 2;
  meleeMesh.position.y = 0.054;
  meleeMarker.add(meleeMesh);
  const emptyShape = meleeMesh.geometry;

  return {
    root,
    update(_entity, state) {
      const dashing = player.damageTakenMultiplier === 0;
      dashRing.visible = trail.visible = dashing;
      if (dashing) {
        const { x, z } = player.dash.direction;
        trail.rotation.y = Math.atan2(x, z) - player.facing;
      }
      primaryRing.visible = player.primaryPressedTick !== null;
      primaryInk.opacity = player.primaryHeld ? 0.95 : 0.38;

      const melee = player.melee;
      meleeMarker.visible = melee !== null;
      if (melee) {
        const { area, impactTick, lastSampleTick, durationTicks } = melee.profile;
        let shape = meleeShapes.get(area);
        if (!shape) {
          shape = createMeleeShape(area);
          meleeShapes.set(area, shape);
        }
        const elapsed = state.tick - melee.startTick;
        const fade = (durationTicks - elapsed) / (durationTicks - lastSampleTick);
        meleeMesh.geometry = shape;
        meleeMarker.rotation.y = melee.facing - player.facing;
        meleeInk.color.setHex(meleeColors[melee.kind]);
        meleeInk.opacity = elapsed < impactTick ? 0.34 : 0.88 * Math.min(1, fade);
      }
    },
    dispose() {
      for (const shape of geometry) shape.dispose();
      for (const shape of meleeShapes.values()) shape.dispose();
      emptyShape.dispose();
      for (const material of [armor, suit, visor, dashInk, primaryInk, meleeInk]) material.dispose();
    },
  };
}
