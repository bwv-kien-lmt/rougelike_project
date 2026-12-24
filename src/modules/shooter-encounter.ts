import { ensureCombatHealth, playerMaxHp } from '../game/combat';
import type { GameState } from '../game/contracts';
import type { ObstacleEntity } from '../game/obstacles';
import { createShooterSimulation, getShooters, spawnShooter } from '../game/shooter';
import type { Shooter } from '../game/shooter';
import { createShooterProjectileView, createShooterView } from '../view/shooter';
import type { ArenaModule } from './extension';
import { createObstaclesModule } from './obstacles';
import { getPlayer } from './player';

export const shooterEncounterId = 'gai-nhan';
const coverHalfExtents = { x: 1.12, z: 0.43 };
const encounterLayout: readonly ObstacleEntity[] = [
  { id: 'shooter-cover', kind: 'obstacle', position: { x: 1.55, z: -3.1 }, facing: 0, breakable: false,
    halfExtents: coverHalfExtents, radius: Math.hypot(coverHalfExtents.x, coverHalfExtents.z) },
];

export const shooterEncounterObstacles = createObstaclesModule(encounterLayout);

export function getShooter(state: GameState, id = shooterEncounterId): Shooter | undefined {
  return getShooters(state).find((shooter) => shooter.id === id);
}

export function hasShooterProjectiles(state: GameState) {
  return [...state.entities.values()].some((entity) => entity.kind === 'projectile' && 'distanceTravelled' in entity);
}

const simulation = createShooterSimulation(getPlayer);

export const shooterEncounter: ArenaModule = {
  simulation: {
    reset(context) {
      const player = getPlayer(context.state);
      if (player) ensureCombatHealth(player, playerMaxHp);
      spawnShooter(context.state, shooterEncounterId, { x: 0, z: -8.5 });
      simulation.reset?.(context);
    },
    command: simulation.command,
    step: simulation.step,
  },
  views: { shooter: createShooterView, projectile: createShooterProjectileView },
};
