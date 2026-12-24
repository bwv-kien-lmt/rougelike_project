import { CircleGeometry, Group, Mesh, MeshBasicMaterial, RingGeometry } from 'three';
import type { GameEntity } from '../game/contracts';
import type { ElectricFieldEntity, HammerEntity } from '../game/hammer';
import type { EntityView } from './entities';
import { createMjolnir } from './keneji';

export function createHammerView(entity: Readonly<GameEntity>): EntityView {
  const hammer = entity as Readonly<HammerEntity>;
  const root = new Group();
  const model = createMjolnir();
  root.add(model.root);

  return {
    root,
    update(_entity, { timeSeconds }) {
      const grounded = hammer.phase === 'grounded';
      const elapsed = timeSeconds - hammer.phaseStartedAt;
      model.root.position.y = grounded ? 0.29 : 1.12;
      model.root.rotation.x = grounded ? -Math.PI / 2 : -Math.PI / 2 + elapsed * 16;
    },
    dispose: model.dispose,
  };
}

export function createElectricFieldView(entity: Readonly<GameEntity>): EntityView {
  const field = entity as Readonly<ElectricFieldEntity>;
  const root = new Group();
  const fill = new CircleGeometry(field.radius, 64);
  const rim = new RingGeometry(field.radius - 0.08, field.radius, 64);
  const pulse = new RingGeometry(field.radius - 0.08, field.radius, 64);
  const fillInk = new MeshBasicMaterial({ color: 0x4f91ff, transparent: true, depthWrite: false });
  const rimInk = new MeshBasicMaterial({ color: 0x8cbcff, transparent: true, depthWrite: false });
  const pulseInk = new MeshBasicMaterial({ color: 0xb1ddff, transparent: true, depthWrite: false });

  const ripple = new Mesh(pulse, pulseInk);
  const layers = [new Mesh(fill, fillInk), new Mesh(rim, rimInk), ripple];
  for (const [index, mesh] of layers.entries()) {
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = 0.014 + index * 0.003;
    root.add(mesh);
  }

  return {
    root,
    update(_entity, { timeSeconds }) {
      const elapsed = timeSeconds - field.createdAt;
      const fade = Math.min(1, (field.expiresAt - timeSeconds) / 0.45);
      const phase = elapsed * 2 % 1;
      fillInk.opacity = 0.17 * fade;
      rimInk.opacity = 0.85 * fade;
      pulseInk.opacity = 0.65 * (1 - phase) * fade;
      ripple.scale.set(0.2 + phase * 0.8, 0.2 + phase * 0.8, 1);
    },
    dispose() {
      for (const geometry of [fill, rim, pulse]) geometry.dispose();
      for (const material of [fillInk, rimInk, pulseInk]) material.dispose();
    },
  };
}
