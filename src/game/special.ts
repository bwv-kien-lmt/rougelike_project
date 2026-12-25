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

function clampedAimOffset({ position, radius }: Pick<GameEntity, 'position' | 'radius'>, aim: GroundPoint) {
  const limitX = arenaConfig.halfWidth - radius;
  const limitZ = arenaConfig.halfDepth - radius;
  const x = Math.max(-limitX, Math.min(limitX, aim.x)) - position.x;
  const z = Math.max(-limitZ, Math.min(limitZ, aim.z)) - position.z;
  return { x, z, distance: Math.hypot(x, z) };
}

export function getSpecialTrajectory(player: Pick<GameEntity, 'position' | 'radius'>, aim: GroundPoint,
  obstacles: readonly ObstacleEntity[]) {
  const { position, radius } = player;
  const { x, z, distance: aimedDistance } = clampedAimOffset(player, aim);
  if (!Number.isFinite(aimedDistance) || aimedDistance < minimumFlightDistance) return null;
  const reach = Math.min(1, specialConfig.range / aimedDistance);
  const target = { x: position.x + x * reach, z: position.z + z * reach };
  const destination = moveAgainstObstacles(position, target, radius, obstacles);
  const distance = Math.hypot(destination.x - position.x, destination.z - position.z);
  return distance < minimumFlightDistance ? null : { destination, distance, facing: Math.atan2(x, z) };
}

export type SpecialTrajectory = NonNullable<ReturnType<typeof getSpecialTrajectory>>;
export type SpecialAimStatus = 'no-energy' | 'no-aim' | 'blocked' | 'ready';

/** One decision shared by the landing preview, the HUD prompt and the release. */
export function getSpecialAim(player: Pick<GameEntity, 'position' | 'radius'> & { readonly energy: number },
  aim: GroundPoint | null, obstacles: readonly ObstacleEntity[]):
  { status: Exclude<SpecialAimStatus, 'ready'>; trajectory: null } | { status: 'ready'; trajectory: SpecialTrajectory } {
  if (player.energy < specialConfig.cost) return { status: 'no-energy', trajectory: null };
  // An aim resting on Keneji gives no direction, so it counts as a missing aim rather than a blocked path.
  if (!aim || !(clampedAimOffset(player, aim).distance >= minimumFlightDistance)) return { status: 'no-aim', trajectory: null };
  const trajectory = getSpecialTrajectory(player, aim, obstacles);
  return trajectory ? { status: 'ready', trajectory } : { status: 'blocked', trajectory: null };
}
