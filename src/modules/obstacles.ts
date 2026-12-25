import type { GameState, GroundPoint } from '../game/contracts';
import { getObstacles, moveAgainstObstacles } from '../game/obstacles';
import type { ObstacleEntity } from '../game/obstacles';
import { createObstacleView } from '../view/obstacles';
import type { ArenaModule } from './extension';
import { getPlayer } from './player';

export interface ObstaclesModule extends ArenaModule {
  // Rebuilds broken obstacles and accepts Keneji's current position without sweeping from the old one.
  restore(state: GameState): void;
}

type ObstacleLayout = ReadonlyArray<Readonly<ObstacleEntity>>;

export function createObstaclesModule(layout: ObstacleLayout | (() => ObstacleLayout)): ObstaclesModule {
  let previousPlayerPosition: GroundPoint | undefined;
  const getLayout = typeof layout === 'function' ? layout : () => layout;
  return {
    restore(state) {
      for (const obstacle of getLayout()) {
        if (!state.entities.has(obstacle.id)) state.entities.set(obstacle.id, { ...obstacle });
      }
      previousPlayerPosition = getPlayer(state)?.position;
    },
    simulation: {
      reset({ state }) {
        for (const obstacle of getLayout()) state.entities.set(obstacle.id, { ...obstacle });
        previousPlayerPosition = getPlayer(state)?.position;
      },
      step(_dt, { state }) {
        const player = getPlayer(state);
        if (!player) return;
        // Special flight already swept its whole route at launch. Only ground movement can slide.
        if (!player.specialFlight && previousPlayerPosition && previousPlayerPosition !== player.position) {
          const from = previousPlayerPosition;
          const to = player.position;
          const obstacles = getObstacles(state);
          const contact = moveAgainstObstacles(from, to, player.radius, obstacles);
          if (contact !== to) {
            const slideX = moveAgainstObstacles(contact, { x: to.x, z: contact.z }, player.radius, obstacles);
            const slideZ = moveAgainstObstacles(contact, { x: contact.x, z: to.z }, player.radius, obstacles);
            player.position = Math.abs(slideX.x - contact.x) > Math.abs(slideZ.z - contact.z) ? slideX : slideZ;
          }
        }
        previousPlayerPosition = player.position;
      },
    },
    views: { obstacle: (entity) => createObstacleView(entity as ObstacleEntity) },
  };
}
