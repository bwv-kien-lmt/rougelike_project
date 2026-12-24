import { arenaConfig } from './config';
import type { GameEntity, GroundPoint } from './contracts';
import { moveAgainstObstacles } from './obstacles';
import type { ObstacleEntity } from './obstacles';

const minimumFlightDistance = 0.001;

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

export function getSpecialTrajectory(player: Pick<GameEntity, 'position' | 'radius'>, aim: GroundPoint,
  obstacles: readonly ObstacleEntity[]) {
  const { position, radius } = player;
  const limitX = arenaConfig.halfWidth - radius;
  const limitZ = arenaConfig.halfDepth - radius;
  const x = Math.max(-limitX, Math.min(limitX, aim.x)) - position.x;
  const z = Math.max(-limitZ, Math.min(limitZ, aim.z)) - position.z;
  const aimedDistance = Math.hypot(x, z);
  if (!Number.isFinite(aimedDistance) || aimedDistance < minimumFlightDistance) return null;
  const reach = Math.min(1, specialConfig.range / aimedDistance);
  const target = { x: position.x + x * reach, z: position.z + z * reach };
  const destination = moveAgainstObstacles(position, target, radius, obstacles);
  const distance = Math.hypot(destination.x - position.x, destination.z - position.z);
  return distance < minimumFlightDistance ? null : { destination, distance, facing: Math.atan2(x, z) };
}
