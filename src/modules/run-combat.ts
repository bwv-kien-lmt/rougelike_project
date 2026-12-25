import { ensureCombatHealth, getCombatHealth } from '../game/combat';
import type { GameEntity, GroundPoint } from '../game/contracts';
import type { ObstacleEntity } from '../game/obstacles';
import { createShooterSimulation, spawnShooter } from '../game/shooter';
import { createShooterProjectileView, createShooterView } from '../view/shooter';
import { attacksModule } from './attacks';
import { createChargerModule, spawnCharger } from './charger';
import type { ChargerSpawn } from './charger';
import type { ArenaModule } from './extension';
import { hammerModule } from './hammer';
import { createObstaclesModule } from './obstacles';
import { createPlayerModule, enterPlayerRoom, getPlayer, upgradePlayerDash } from './player';
import { hasShooterProjectiles } from './shooter-encounter';
import { createSpecialModule } from './special';

interface RunLoadout {
  readonly room: 1 | 2;
  readonly reward: 'vitality' | 'thunder' | null;
  readonly hp: number;
  readonly maxHp: number;
  readonly dashCapacity: 2 | 3;
}

type RunCombatResult = 'fighting' | 'cleared' | 'defeat';

interface RoomLayout {
  readonly obstacles: readonly ObstacleEntity[];
  readonly chargers: readonly ChargerSpawn[];
  readonly shooters: readonly {
    id: string;
    position: GroundPoint;
    firstAimSeconds: number;
  }[];
}

const barrierHalf = { x: 1.65, z: 0.26 };
const wallHalf = { x: 2.8, z: 0.4 };
const pillarHalf = { x: 0.7, z: 0.7 };

function obstacle(id: string, position: GroundPoint, halfExtents: GroundPoint, breakable = false): ObstacleEntity {
  return { id, kind: 'obstacle', position, halfExtents, breakable, facing: 0,
    radius: Math.hypot(halfExtents.x, halfExtents.z) };
}

const outpost: RoomLayout = {
  obstacles: [
    obstacle('run-outpost-barrier', { x: 0, z: 1.9 }, barrierHalf, true),
    obstacle('run-outpost-wall', { x: 0, z: 5.2 }, wallHalf),
    obstacle('run-outpost-pillar', { x: 5, z: -0.8 }, pillarHalf),
  ],
  chargers: [{ id: 'run-outpost-charger', position: { x: 0, z: -5.5 }, startDelaySeconds: 0.25 }],
  shooters: [{ id: 'run-outpost-shooter', position: { x: 8.5, z: -7 }, firstAimSeconds: 0.85 }],
};

const vitalityBlockade: RoomLayout = {
  obstacles: [
    obstacle('run-vitality-barrier', { x: -2.6, z: 2.3 }, barrierHalf, true),
    obstacle('run-vitality-wall', { x: -4.6, z: 5.1 }, wallHalf),
    obstacle('run-vitality-pillar', { x: 4.8, z: 1.9 }, pillarHalf),
  ],
  chargers: [
    { id: 'run-vitality-charger-left', position: { x: -3, z: -6 }, startDelaySeconds: 0.65 },
    { id: 'run-vitality-charger-right', position: { x: 7, z: -2.5 }, startDelaySeconds: 1.8 },
  ],
  shooters: [{ id: 'run-vitality-shooter', position: { x: -9, z: -7.5 }, firstAimSeconds: 2.65 }],
};

const thunderBlockade: RoomLayout = {
  obstacles: [
    obstacle('run-thunder-barrier', { x: 4, z: 2 }, barrierHalf, true),
    obstacle('run-thunder-wall', { x: 4.8, z: 4.7 }, wallHalf),
    obstacle('run-thunder-pillar', { x: -3.8, z: -0.8 }, pillarHalf),
  ],
  chargers: [{ id: 'run-thunder-charger', position: { x: 3.6, z: -6.2 }, startDelaySeconds: 0.55 }],
  shooters: [
    { id: 'run-thunder-shooter-left', position: { x: -8.5, z: -5.5 }, firstAimSeconds: 1.25 },
    { id: 'run-thunder-shooter-right', position: { x: 9.3, z: -3.8 }, firstAimSeconds: 2.7 },
  ],
};

const chargerSpawns = [outpost, vitalityBlockade, thunderBlockade].flatMap((room) => room.chargers);

function facing(from: GroundPoint, to: GroundPoint) {
  return Math.atan2(to.x - from.x, to.z - from.z);
}

export function createRunCombat(getLoadout: () => RunLoadout): {
  modules: ArenaModule[];
  result: () => RunCombatResult;
} {
  let outcome: RunCombatResult = 'fighting';
  let layout = outpost;
  let enemies: GameEntity[] = [];

  const roomEntry: ArenaModule = {
    simulation: {
      reset({ state }) {
        const { room, reward, hp, maxHp, dashCapacity } = getLoadout();
        layout = room === 1 ? outpost : reward === 'thunder' ? thunderBlockade : vitalityBlockade;
        outcome = 'fighting';
        enemies = [];

        // Initialize HP before the charger module can supply its default maximum.
        const player = getPlayer(state)!;
        ensureCombatHealth(player, maxHp).hp = hp;
        player.facing = Math.PI;
        enterPlayerRoom(state, `run-room-${room}`);
        if (dashCapacity === 3) upgradePlayerDash(player, { capacity: 3 });

        for (const spawn of layout.chargers) {
          enemies.push(spawnCharger(state, { ...spawn, facing: facing(spawn.position, player.position) }, player.position));
        }
        for (const { id, position, firstAimSeconds } of layout.shooters) {
          const shooter = spawnShooter(state, id, position, facing(position, player.position));
          shooter.phaseEndsAt = state.timeSeconds + firstAimSeconds;
          shooter.lastSeen = player.position;
          enemies.push(shooter);
        }
      },
    },
  };

  // Freeze combat as soon as the detector latches, even before the next render can pause the loop.
  // Keep reset and input-cancelled delivery available for room transitions.
  function whileFighting(module: ArenaModule): ArenaModule {
    const simulation = module.simulation;
    if (!simulation) return module;
    return {
      ...module,
      simulation: {
        ...simulation,
        command(command, context) {
          if (outcome === 'fighting') simulation.command?.(command, context);
        },
        step(dt, context) {
          if (outcome === 'fighting') simulation.step?.(dt, context);
        },
      },
    };
  }

  const endDetector: ArenaModule = {
    simulation: {
      step(_dt, { state }) {
        if (outcome !== 'fighting') return;
        // Check after charges and projectiles resolve. A lethal last shot takes precedence.
        if (getCombatHealth(getPlayer(state))?.hp === 0) outcome = 'defeat';
        else if (enemies.every((enemy) => getCombatHealth(enemy)?.hp === 0) && !hasShooterProjectiles(state)) {
          outcome = 'cleared';
        }
      },
    },
  };

  const modules = [
    createPlayerModule(), roomEntry, createObstaclesModule(() => layout.obstacles), attacksModule, hammerModule,
    createSpecialModule(), createChargerModule(chargerSpawns, { spawnOnReset: false }),
    {
      simulation: createShooterSimulation(getPlayer),
      views: { shooter: createShooterView, projectile: createShooterProjectileView },
    },
  ].map(whileFighting);
  return { modules: [...modules, endDetector], result: () => outcome };
}
