import { BoxGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, RingGeometry } from 'three';
import type { Material } from 'three';
import type { PlayerEntity } from '../modules/player';
import type { EntityView } from './entities';

export function createPlayerView(player: PlayerEntity): EntityView {
  const root = new Group();
  const geometry: Array<BoxGeometry | RingGeometry> = [];
  const armor = new MeshStandardMaterial({ color: 0xf6a84b, roughness: 0.65 });
  const suit = new MeshStandardMaterial({ color: 0x334851, roughness: 0.82 });
  const visor = new MeshBasicMaterial({ color: 0xffe0a5 });
  const dashInk = new MeshBasicMaterial({ color: 0x6ffff0, transparent: true, opacity: 0.7, depthWrite: false });
  const primaryInk = new MeshBasicMaterial({ color: 0xffc683, transparent: true, opacity: 0.55, depthWrite: false });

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

  return {
    root,
    update() {
      const dashing = player.damageTakenMultiplier === 0;
      dashRing.visible = trail.visible = dashing;
      if (dashing) {
        const { x, z } = player.dash.direction;
        trail.rotation.y = Math.atan2(x, z) - player.facing;
      }
      primaryRing.visible = player.primaryPressedTick !== null;
      primaryInk.opacity = player.primaryHeld ? 0.95 : 0.38;
    },
    dispose() {
      for (const shape of geometry) shape.dispose();
      for (const material of [armor, suit, visor, dashInk, primaryInk]) material.dispose();
    },
  };
}
