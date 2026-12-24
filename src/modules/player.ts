import { arenaConfig, simulationConfig } from '../game/config';
import type { GameContext, GameEntity, GameState, GroundPoint } from '../game/contracts';
import { getHammer } from '../game/hammer';
import type { HammerPhase } from '../game/hammer';
import { getObstacles } from '../game/obstacles';
import { getSpecialTrajectory, specialConfig } from '../game/special';
import type { SpecialFlight } from '../game/special';
import { createPlayerView } from '../view/player';
import { isMeleeActive } from './attacks';
import type { ActiveMelee } from './attacks';
import type { ArenaModule } from './extension';
import { mountPlayerInput, primaryHoldSeconds } from './player-input';

const playerId = 'keneji';
const stop = { x: 0, z: 0 };
const walkSpeed = 5;
const dashSpeed = 18;
const { stepSeconds } = simulationConfig;
const dashDurationTicks = Math.round(0.2 / stepSeconds);
export const dashRechargeTicks = Math.round(1.5 / stepSeconds);
const initialDashIntervalTicks = Math.round(0.5 / stepSeconds);
const primaryHoldTicks = Math.ceil(primaryHoldSeconds / stepSeconds);
const staggerTicks = Math.ceil(0.32 / stepSeconds);

export interface PlayerEntity extends GameEntity {
  readonly kind: 'player';
  readonly damageTakenMultiplier: 0 | 0.3 | 1;
  readonly hammerState: 'held' | HammerPhase;
  energy: number;
  energyRoomId: string;
  specialFlight: SpecialFlight | null;
  staggerUntilTick: number;
  movement: GroundPoint;
  primaryPressedTick: number | null;
  primaryHeld: boolean;
  // The melee pose published for this simulation tick, including the final recovery frame.
  melee: ActiveMelee | null;
  dash: {
    direction: GroundPoint;
    endTick: number | null;
    lastStartTick: number;
    intervalTicks: number;
    readyTicks: number[];
    blocked: boolean;
  };
}

export function getPlayer(state: GameState): PlayerEntity | undefined {
  return state.entities.get(playerId) as PlayerEntity | undefined;
}

function isDashing(player: PlayerEntity, tick: number) {
  const { endTick } = player.dash;
  return endTick !== null && tick < endTick;
}

export function isSpecialFlying(player: PlayerEntity, tick: number) {
  return player.specialFlight !== null && tick <= player.specialFlight.landingTick;
}

export function canUsePrimary(player: PlayerEntity, tick: number) {
  return player.hammerState === 'held' && !isDashing(player, tick) &&
    !isSpecialFlying(player, tick) && tick >= player.staggerUntilTick;
}

export function enterPlayerRoom(state: GameState, roomId: string) {
  const player = getPlayer(state);
  if (!player || player.energyRoomId === roomId) return;
  player.energyRoomId = roomId;
  player.energy = specialConfig.maxEnergy;
}

export function upgradePlayerDash(
  player: PlayerEntity,
  upgrade: { capacity?: 3; minIntervalSeconds?: number },
) {
  const { dash } = player;
  if (upgrade.capacity === 3 && dash.readyTicks.length < 3) dash.readyTicks.push(0);

  const interval = upgrade.minIntervalSeconds;
  if (interval !== undefined && Number.isFinite(interval) && interval >= 0) {
    dash.intervalTicks = Math.min(dash.intervalTicks, Math.ceil(interval / stepSeconds));
  }
}

function createPlayer(state: GameState): PlayerEntity {
  return {
    id: playerId,
    kind: 'player',
    position: arenaConfig.spawn,
    radius: 0.45,
    facing: 0,
    movement: stop,
    primaryPressedTick: null,
    primaryHeld: false,
    energy: specialConfig.maxEnergy,
    energyRoomId: 'training',
    specialFlight: null,
    staggerUntilTick: 0,
    melee: null,
    dash: {
      direction: stop,
      endTick: null,
      lastStartTick: -Infinity,
      intervalTicks: initialDashIntervalTicks,
      readyTicks: [0, 0],
      blocked: false,
    },
    get damageTakenMultiplier() {
      if (isDashing(this, state.tick)) return 0;
      return isSpecialFlying(this, state.tick) ? 0.3 : 1;
    },
    get hammerState() {
      return getHammer(state)?.phase ?? 'held';
    },
  };
}

function normalize({ x, z }: GroundPoint): GroundPoint {
  const length = Math.hypot(x, z);
  return length > 0 ? { x: x / length, z: z / length } : stop;
}

function aimPlayer(player: PlayerEntity, aim: GroundPoint | null) {
  if (!aim) return;
  const x = aim.x - player.position.x;
  const z = aim.z - player.position.z;
  if (x !== 0 || z !== 0) player.facing = Math.atan2(x, z);
}

function clearPrimary(player: PlayerEntity) {
  player.primaryPressedTick = null;
  player.primaryHeld = false;
}

function finishDash(player: PlayerEntity, context: GameContext) {
  if (player.dash.endTick === null || context.state.tick < player.dash.endTick) return;
  player.dash.endTick = null;
  context.emit({ type: 'dash-ended', entityId: player.id });
}

function startDash(player: PlayerEntity, context: GameContext): boolean {
  const { tick, aim } = context.state;
  const { dash } = player;
  if (dash.blocked || player.damageTakenMultiplier !== 1 || tick < player.staggerUntilTick ||
      tick - dash.lastStartTick < dash.intervalTicks) return false;
  const slot = dash.readyTicks.findIndex((readyTick) => readyTick <= tick);
  if (slot === -1) return false;

  finishDash(player, context);
  aimPlayer(player, aim);
  dash.direction = player.movement.x !== 0 || player.movement.z !== 0
    ? player.movement
    : { x: Math.sin(player.facing), z: Math.cos(player.facing) };
  dash.lastStartTick = tick;
  dash.endTick = tick + dashDurationTicks;
  dash.readyTicks[slot] = tick + dashRechargeTicks;
  clearPrimary(player);
  context.emit({ type: 'dash-started', entityId: player.id });
  return true;
}

function startSpecial(player: PlayerEntity, aim: GroundPoint | null, state: GameState) {
  if (!aim || player.energy < specialConfig.cost || !canUsePrimary(player, state.tick) ||
      isMeleeActive(state)) return;
  const trajectory = getSpecialTrajectory(player, aim, getObstacles(state));
  if (!trajectory) return;
  const { destination, distance, facing } = trajectory;
  const flightTicks = Math.ceil(distance / (specialConfig.speed * stepSeconds));
  player.specialFlight = {
    id: `${player.id}-special-${state.tick}`,
    destination,
    landingTick: state.tick + flightTicks - 1,
    facing,
    sampledPosition: player.position,
    targets: new Map(),
  };
  player.energy -= specialConfig.cost;
}

function movePlayer(player: PlayerEntity, dt: number, tick: number) {
  const flight = player.specialFlight;
  if (flight) {
    if (tick === flight.landingTick) {
      player.position = flight.destination;
    } else {
      const x = flight.destination.x - player.position.x;
      const z = flight.destination.z - player.position.z;
      const distance = Math.hypot(x, z);
      const travel = specialConfig.speed * dt;
      player.position = travel >= distance ? flight.destination : {
        x: player.position.x + x * travel / distance, z: player.position.z + z * travel / distance,
      };
    }
    player.facing = flight.facing;
    return;
  }
  if (tick < player.staggerUntilTick) return;
  const dashing = player.damageTakenMultiplier === 0;
  const direction = dashing ? player.dash.direction : player.movement;
  if (direction === stop) return;

  const speed = dashing ? dashSpeed : player.primaryHeld ? specialConfig.windupSpeed : walkSpeed;
  const distance = speed * dt;
  const limitX = arenaConfig.halfWidth - player.radius;
  const limitZ = arenaConfig.halfDepth - player.radius;
  player.position = {
    x: Math.max(-limitX, Math.min(limitX, player.position.x + direction.x * distance)),
    z: Math.max(-limitZ, Math.min(limitZ, player.position.z + direction.z * distance)),
  };
}

function createPlayerModule(): ArenaModule {
  let controls: ReturnType<typeof mountPlayerInput> | undefined;

  return {
    mountInput(input) {
      controls = mountPlayerInput(input);
      return controls;
    },
    simulation: {
      reset({ state }) {
        const player = createPlayer(state);
        state.entities.set(player.id, player);
      },
      command(command, context) {
        const player = getPlayer(context.state);
        if (!player) return;

        switch (command.type) {
          case 'move':
            player.movement = normalize(command.direction);
            break;
          case 'dash':
            if (startDash(player, context)) controls?.cancelPrimary();
            break;
          case 'primary':
            if (command.phase !== 'pressed') {
              if (command.phase === 'released' && command.gesture === 'hold' && player.primaryPressedTick !== null) {
                startSpecial(player, command.aim, context.state);
              }
              clearPrimary(player);
            } else if (!canUsePrimary(player, context.state.tick)) {
              controls?.cancelPrimary();
            } else {
              player.primaryPressedTick ??= context.state.tick;
            }
            break;
        }
      },
      step(dt, context) {
        const player = getPlayer(context.state);
        if (!player) return;

        finishDash(player, context);
        const { state } = context;
        if (!isSpecialFlying(player, state.tick)) player.specialFlight = null;
        if (player.hammerState !== 'held' || player.specialFlight) {
          clearPrimary(player);
          controls?.cancelPrimary();
        } else if (player.primaryPressedTick !== null) {
          player.primaryHeld = state.tick - player.primaryPressedTick >= primaryHoldTicks && !isMeleeActive(state);
        }
        movePlayer(player, dt, state.tick);
        if (!player.specialFlight && state.tick >= player.staggerUntilTick) aimPlayer(player, state.aim);
      },
      event(event, { state }) {
        const player = getPlayer(state);
        if (event.type === 'input-cancelled') {
          controls?.cancel();
          if (player) {
            player.movement = stop;
            clearPrimary(player);
          }
        } else if (player && event.type === 'hit' && event.targetId === player.id &&
            event.impact === 'heavy' && player.damageTakenMultiplier === 1) {
          player.staggerUntilTick = state.tick + staggerTicks;
          clearPrimary(player);
          controls?.cancelPrimary();
        }
      },
    },
    views: { player: (entity) => createPlayerView(entity as PlayerEntity) },
  };
}

export const playerModule = createPlayerModule();
