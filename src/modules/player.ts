import { arenaConfig, simulationConfig } from '../game/config';
import type { GameContext, GameEntity, GameState, GroundPoint } from '../game/contracts';
import { getHammer } from '../game/hammer';
import type { HammerPhase } from '../game/hammer';
import { createPlayerView } from '../view/player';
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

export interface PlayerEntity extends GameEntity {
  readonly kind: 'player';
  readonly damageTakenMultiplier: 0 | 1;
  readonly hammerState: 'held' | HammerPhase;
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

export function canUsePrimary(player: PlayerEntity, tick: number) {
  return player.hammerState === 'held' && !isDashing(player, tick);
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
      return isDashing(this, state.tick) ? 0 : 1;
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
  if (dash.blocked || player.damageTakenMultiplier === 0 || tick - dash.lastStartTick < dash.intervalTicks) return false;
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

function movePlayer(player: PlayerEntity, dt: number) {
  const dashing = player.damageTakenMultiplier === 0;
  const direction = dashing ? player.dash.direction : player.movement;
  if (direction === stop) return;

  const distance = (dashing ? dashSpeed : walkSpeed) * dt;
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
              clearPrimary(player);
            } else if (!canUsePrimary(player, context.state.tick)) {
              controls?.cancelPrimary();
            } else {
              player.primaryPressedTick = context.state.tick;
            }
            break;
        }
      },
      step(dt, context) {
        const player = getPlayer(context.state);
        if (!player) return;

        finishDash(player, context);
        movePlayer(player, dt);
        aimPlayer(player, context.state.aim);
        if (player.hammerState !== 'held') {
          clearPrimary(player);
          controls?.cancelPrimary();
        } else if (player.primaryPressedTick !== null) {
          player.primaryHeld = context.state.tick - player.primaryPressedTick >= primaryHoldTicks;
        }
      },
      event(event, { state }) {
        if (event.type !== 'input-cancelled') return;
        controls?.cancel();
        const player = getPlayer(state);
        if (player) {
          player.movement = stop;
          clearPrimary(player);
        }
      },
    },
    views: { player: (entity) => createPlayerView(entity as PlayerEntity) },
  };
}

export const playerModule = createPlayerModule();
