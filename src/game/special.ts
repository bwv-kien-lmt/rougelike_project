import { arenaConfig } from './config';
import type { GameEntity, GroundPoint } from './contracts';

export const specialConfig = {
  maxEnergy: 70,
  cost: 35,
  range: 8,
  speed: 22,
  windupSpeed: 2,
  damage: 40,
  pathCore: 0.4,
  pathOuter: 1.25,
  landingCore: 0.95,
  landingOuter: 2.05,
  landingFlashSeconds: 0.42,
};

export interface SpecialFlight {
  readonly id: string;
  readonly destination: GroundPoint;
  readonly landingTick: number;
  readonly facing: number;
  sampledPosition: GroundPoint;
  readonly targets: Map<GameEntity, 'core' | 'edge'>;
}

export interface SpecialLanding extends GameEntity {
  readonly kind: 'special-landing';
  readonly createdAt: number;
}

export function getSpecialDestination(player: Pick<GameEntity, 'position' | 'radius'>, aim: GroundPoint) {
  const { position, radius } = player;
  const limitX = arenaConfig.halfWidth - radius;
  const limitZ = arenaConfig.halfDepth - radius;
  const x = Math.max(-limitX, Math.min(limitX, aim.x)) - position.x;
  const z = Math.max(-limitZ, Math.min(limitZ, aim.z)) - position.z;
  const distance = Math.hypot(x, z);
  if (!Number.isFinite(distance) || distance < 0.001) return null;
  const reach = Math.min(1, specialConfig.range / distance);
  return { x: position.x + x * reach, z: position.z + z * reach };
}
