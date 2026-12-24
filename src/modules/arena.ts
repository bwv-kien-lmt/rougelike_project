import { getCombatHealth } from '../game/combat';
import type { EntityKind, GameContext, GameEntity, GameState, GroundPoint } from '../game/contracts';
import type { ObstacleEntity } from '../game/obstacles';
import { createShooterSimulation, spawnShooter } from '../game/shooter';
import { createShooterProjectileView, createShooterView } from '../view/shooter';
import { attacksModule, isMeleeActive } from './attacks';
import { createChargerModule, spawnCharger } from './charger';
import type { ChargerSpawn } from './charger';
import type { ArenaModule } from './extension';
import { createObstaclesModule } from './obstacles';
import { enterPlayerRoom, getPlayer, isSpecialFlying } from './player';
import { hasShooterProjectiles } from './shooter-encounter';

// The three 1B waves share this room. Energy refills only through enterPlayerRoom on room entry.
export const arenaRoomId = 'arena-1b';

export type ArenaPhase = 'intro' | 'fighting' | 'cleared' | 'defeat' | 'victory';

interface ShooterSpawn {
  readonly id: string;
  readonly position: GroundPoint;
  // Seconds from the wave start until the first aim begins.
  readonly firstAimSeconds: number;
}

export interface ArenaWave {
  readonly title: string;
  readonly brief: string;
  readonly tip: string;
  readonly playerStart: GroundPoint;
  readonly chargers: readonly ChargerSpawn[];
  readonly shooters: readonly ShooterSpawn[];
}

export interface ArenaStatus {
  readonly wave: number; // 1-based
  readonly waveCount: number;
  readonly phase: ArenaPhase;
  readonly spec: ArenaWave;
  readonly enemies: readonly GameEntity[];
  readonly startEnergy: number;
  readonly startHp: number;
}

const pillarHalf = { x: 0.7, z: 0.7 };
const layout: readonly ObstacleEntity[] = [
  { id: 'arena-barrier', kind: 'obstacle', position: { x: 0, z: 1.9 }, facing: 0,
    radius: 1.67, halfExtents: { x: 1.65, z: 0.26 }, breakable: true },
  { id: 'arena-wall', kind: 'obstacle', position: { x: 0, z: 5.2 }, facing: 0,
    radius: 2.83, halfExtents: { x: 2.8, z: 0.4 }, breakable: false },
  { id: 'arena-pillar-left', kind: 'obstacle', position: { x: -5, z: -1 }, facing: 0,
    radius: Math.hypot(pillarHalf.x, pillarHalf.z), halfExtents: pillarHalf, breakable: false },
  { id: 'arena-pillar-right', kind: 'obstacle', position: { x: 5, z: -1 }, facing: 0,
    radius: Math.hypot(pillarHalf.x, pillarHalf.z), halfExtents: pillarHalf, breakable: false },
];

const start = { x: 0, z: 0 };
export const arenaWaves: readonly ArenaWave[] = [
  {
    title: 'Húc Giáp',
    brief: 'Húc Giáp đứng phía trên, rào gỗ và tường bê tông ở sau lưng bạn, hai bên còn đường né. ' +
      'Dùng Dash Strike khi nó lấy đà, hoặc né ngang khi vệt chuyển đỏ để nó phá rào và đâm tường.',
    tip: 'Vệt vàng còn xoay theo bạn. Khi vệt chuyển đỏ, né ngang để Húc Giáp phá rào rồi choáng ở tường bê tông.',
    playerStart: start,
    chargers: [{ id: 'arena-charger-1', position: { x: 0, z: -5.5 } }],
    shooters: [],
  },
  {
    title: 'Gai Nhãn',
    brief: 'Gai Nhãn đứng lệch về góc trái, trụ bê tông bên trái có thể chặn đạn. ' +
      'Đi ngang khi vệt ngắm chuyển đỏ, đợi cả ba viên bay qua rồi áp sát trong 2,4 giây hồi thế.',
    tip: 'Ba viên bay cùng một hướng. Đi ngang hoặc nấp sau trụ bê tông, rồi áp sát sau viên thứ ba.',
    playerStart: start,
    chargers: [],
    shooters: [{ id: 'arena-shooter-2', position: { x: -9.5, z: -7 }, firstAimSeconds: 0.5 }],
  },
  {
    title: 'Húc Giáp và Gai Nhãn',
    brief: 'Húc Giáp phía trước, Gai Nhãn ở góc chéo bên phải. Phát bắn đầu đến khoảng 0,5 giây sau cú húc đầu. ' +
      'Giữ một lượt Dash cho cú húc, đi ngang tránh loạt đạn, hoặc lao theo búa qua nhóm quái.',
    tip: 'Giữ một lượt Dash cho cú húc. Dụ Húc Giáp vào tường hoặc trụ, rồi ném búa về phía Gai Nhãn.',
    playerStart: start,
    chargers: [{ id: 'arena-charger-3', position: { x: 0, z: -5.5 } }],
    // The charger winds up 0.45 s and locks 0.35 s. The shooter aims 0.6 s, so 0.7 s puts its first shot 0.5 s later.
    shooters: [{ id: 'arena-shooter-3', position: { x: 9.5, z: -7.5 }, firstAimSeconds: 0.7 }],
  },
];

// Wave setup removes these. Obstacles are rebuilt from the layout, Keneji stays.
const transientKinds: ReadonlySet<EntityKind> = new Set(['charger', 'shooter', 'projectile', 'hammer',
  'electric-field', 'special-landing']);

export function parseArenaWave(value: string | null) {
  const wave = Number(value);
  return Number.isInteger(wave) && wave >= 1 && wave <= arenaWaves.length ? wave - 1 : 0;
}

export function createArena(startWave = 0) {
  const obstacles = createObstaclesModule(layout);
  const chargers = createChargerModule(arenaWaves.flatMap((wave) => wave.chargers), { spawnOnReset: false });
  const shooterSimulation = createShooterSimulation(getPlayer);
  const shooters: ArenaModule = {
    simulation: shooterSimulation,
    views: { shooter: createShooterView, projectile: createShooterProjectileView },
  };

  let context: GameContext | undefined;
  let wave = startWave;
  let phase: ArenaPhase = 'intro';
  let enemies: GameEntity[] = [];
  let checkpoint = { hp: 0, energy: 0 };

  // Runs while the simulation is paused, after the caller has discarded queued commands and events,
  // so no attack sample from the previous wave reaches the new enemies. Keneji keeps HP and energy.
  function setupWave(ctx: GameContext, index: number) {
    const { state } = ctx;
    for (const entity of [...state.entities.values()]) {
      if (transientKinds.has(entity.kind)) state.entities.delete(entity.id);
    }
    const player = getPlayer(state);
    const health = getCombatHealth(player);
    if (!player || !health) return;

    const spec = arenaWaves[index];
    player.position = spec.playerStart;
    player.facing = Math.PI;
    player.specialFlight = null;
    player.staggerUntilTick = 0;
    player.primaryPressedTick = null;
    player.primaryHeld = false;
    player.electrifiedUntil = 0;
    player.slowUntil = 0;
    const { dash } = player;
    dash.endTick = null;
    dash.lastStartTick = -Infinity;
    dash.blocked = false;
    dash.readyTicks = dash.readyTicks.map(() => 0);

    obstacles.restore(state);
    attacksModule.simulation?.reset?.(ctx);
    chargers.simulation?.reset?.(ctx);
    shooterSimulation.reset?.(ctx);

    enemies = [];
    for (const spawn of spec.chargers) enemies.push(spawnCharger(state, spawn, spec.playerStart));
    for (const { id, position, firstAimSeconds } of spec.shooters) {
      const facing = Math.atan2(spec.playerStart.x - position.x, spec.playerStart.z - position.z);
      const shooter = spawnShooter(state, id, position, facing);
      shooter.phaseEndsAt = state.timeSeconds + firstAimSeconds;
      shooter.lastSeen = spec.playerStart;
      enemies.push(shooter);
    }

    wave = index;
    phase = 'intro';
    checkpoint = { hp: health.hp, energy: player.energy };
  }

  function isCleared(state: GameState) {
    // One rule for both enemies: a removed Gai Nhãn and a downed Húc Giáp both read 0 HP.
    return enemies.every((enemy) => (getCombatHealth(enemy)?.hp ?? 0) === 0) && !hasShooterProjectiles(state);
  }

  const waves: ArenaModule = {
    simulation: {
      reset(ctx) {
        context = ctx;
        enterPlayerRoom(ctx.state, arenaRoomId);
        setupWave(ctx, startWave);
      },
      step(_dt, { state }) {
        if (phase !== 'fighting') return;
        const player = getPlayer(state);
        if (!player) return;
        if (getCombatHealth(player)?.hp === 0) {
          phase = 'defeat';
          return;
        }
        // Wait for Dash, the hammer flight and swings to finish so the next wave starts from rest.
        const settled = player.dash.endTick === null && !isSpecialFlying(player, state.tick) && !isMeleeActive(state);
        if (settled && isCleared(state)) phase = wave === arenaWaves.length - 1 ? 'victory' : 'cleared';
      },
    },
  };

  return {
    modules: { obstacles, chargers, shooters, waves },
    status(): ArenaStatus {
      return {
        wave: wave + 1, waveCount: arenaWaves.length, phase, spec: arenaWaves[wave], enemies,
        startEnergy: checkpoint.energy, startHp: checkpoint.hp,
      };
    },
    begin() {
      if (phase === 'intro') phase = 'fighting';
    },
    advance() {
      if (phase === 'cleared' && context) setupWave(context, wave + 1);
    },
    // Restores the HP and energy recorded when this wave began. It never calls enterPlayerRoom.
    replay() {
      if (!context || phase === 'intro') return;
      const player = getPlayer(context.state);
      const health = getCombatHealth(player);
      if (!player || !health) return;
      health.hp = checkpoint.hp;
      player.energy = checkpoint.energy;
      setupWave(context, wave);
    },
  };
}
