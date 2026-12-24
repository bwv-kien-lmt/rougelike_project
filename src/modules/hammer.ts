import { arenaConfig, simulationConfig } from '../game/config';
import type { GameContext, GroundPoint } from '../game/contracts';
import { getHammer, hammerId } from '../game/hammer';
import { getObstacles, moveAgainstObstacles } from '../game/obstacles';
import type { ElectricFieldEntity, HammerEntity, HammerPhase } from '../game/hammer';
import { createElectricFieldView, createHammerView } from '../view/hammer';
import { isMeleeActive } from './attacks';
import type { ArenaModule } from './extension';
import { getPlayer, isSpecialFlying } from './player';
import type { PlayerEntity } from './player';

const throwRange = 8;
const throwSpeed = 17;
const returnSpeed = 15;
const throwDamage = 30;
const flightRadius = 0.34;
const fieldRadius = 2.2;
const fieldDurationTicks = Math.round(3 / simulationConfig.stepSeconds);
const landingStunSeconds = 0.35;
const slowableKinds: ReadonlySet<string> = new Set(['target', 'charger', 'shooter']);

function launchHammer(player: PlayerEntity, aim: GroundPoint, { state }: GameContext) {
  const x = Math.max(-arenaConfig.halfWidth, Math.min(arenaConfig.halfWidth, aim.x)) - player.position.x;
  const z = Math.max(-arenaConfig.halfDepth, Math.min(arenaConfig.halfDepth, aim.z)) - player.position.z;
  const distance = Math.hypot(x, z);
  if (!Number.isFinite(distance) || distance < 0.001) return;
  const reach = Math.min(1, throwRange / distance);
  // Concrete stops the throw. Slatted barriers and the recall flight do not.
  const walls = getObstacles(state).filter((obstacle) => !obstacle.breakable);
  const target = { x: player.position.x + x * reach, z: player.position.z + z * reach };
  const hammer: HammerEntity = {
    id: hammerId,
    kind: 'hammer',
    position: player.position,
    facing: Math.atan2(x, z),
    radius: flightRadius,
    throwId: `mjolnir-${state.tick}`,
    landingPoint: moveAgainstObstacles(player.position, target, flightRadius, walls),
    phase: 'outbound',
    phaseStartedAt: state.timeSeconds,
  };
  state.entities.set(hammer.id, hammer);
}

function setPhase(hammer: HammerEntity, phase: HammerPhase, now: number) {
  hammer.phase = phase;
  hammer.phaseStartedAt = now;
}

function landHammer(hammer: HammerEntity, sourceId: string, context: GameContext) {
  const { state } = context;
  const now = state.timeSeconds;
  setPhase(hammer, 'grounded', now);
  const field: ElectricFieldEntity = {
    id: `${hammer.throwId}-field`,
    kind: 'electric-field',
    position: hammer.position,
    radius: fieldRadius,
    facing: 0,
    createdAt: now,
    expiresAt: (state.tick + fieldDurationTicks) * simulationConfig.stepSeconds,
  };
  state.entities.set(field.id, field);
  context.dispatch({
    type: 'attack',
    attack: {
      id: field.id,
      sourceId,
      area: { shape: 'circle', center: field.position, radius: field.radius },
      damage: 0,
      impact: 'light',
      stunSeconds: landingStunSeconds,
    },
  });
  context.dispatch({ type: 'attack-ended', attackId: field.id });
}

function advanceHammer(hammer: HammerEntity, player: PlayerEntity, dt: number, context: GameContext) {
  if (hammer.phase === 'grounded') return;

  const outbound = hammer.phase === 'outbound';
  const goal = outbound ? hammer.landingPoint : player.position;
  const from = hammer.position;
  const x = goal.x - from.x;
  const z = goal.z - from.z;
  const distance = Math.hypot(x, z);
  const travel = (outbound ? throwSpeed : returnSpeed) * dt;
  const arrived = distance <= travel;
  const attackId = `${hammer.throwId}-${hammer.phase}`;

  if (distance > 0) {
    const to = arrived ? goal : { x: from.x + x / distance * travel, z: from.z + z / distance * travel };
    hammer.position = to;
    hammer.facing = Math.atan2(x, z);
    context.dispatch({
      type: 'attack',
      attack: {
        id: attackId,
        sourceId: player.id,
        area: { shape: 'capsule', from, to, radius: hammer.radius },
        damage: outbound ? throwDamage : throwDamage / 2,
        impact: 'light',
      },
    });
  }
  if (!arrived) return;

  context.dispatch({ type: 'attack-ended', attackId });
  if (outbound) landHammer(hammer, player.id, context);
  else context.state.entities.delete(hammer.id);
}

function updateFields(dt: number, { state }: GameContext) {
  const now = state.timeSeconds;
  for (const entity of state.entities.values()) {
    if (entity.kind !== 'electric-field') continue;
    const field = entity as ElectricFieldEntity;
    if (now >= field.expiresAt) {
      state.entities.delete(field.id);
      continue;
    }
    // Refresh while inside, using the same expiry as the visible field.
    const slowUntil = Math.min((state.tick + 1) * dt, field.expiresAt);
    for (const target of state.entities.values()) {
      if (!slowableKinds.has(target.kind)) continue;
      const distance = Math.hypot(target.position.x - field.position.x, target.position.z - field.position.z);
      if (distance <= field.radius + target.radius + 1e-9) {
        target.slowUntil = Math.max(target.slowUntil ?? 0, slowUntil);
      }
    }
  }
}

export const hammerModule: ArenaModule = {
  simulation: {
    command(command, context) {
      if (command.type !== 'secondary') return;
      const { state } = context;
      const player = getPlayer(state);
      if (!player) return;
      const hammer = getHammer(state);
      if (hammer?.phase === 'grounded') setPhase(hammer, 'returning', state.timeSeconds);
      else if (!hammer && command.aim && !isMeleeActive(state) && player.primaryPressedTick === null &&
          !isSpecialFlying(player, state.tick) && state.tick >= player.staggerUntilTick) {
        launchHammer(player, command.aim, context);
      }
    },
    step(dt, context) {
      const hammer = getHammer(context.state);
      const player = getPlayer(context.state);
      if (hammer && player) advanceHammer(hammer, player, dt, context);
      updateFields(dt, context);
    },
  },
  views: { hammer: createHammerView, 'electric-field': createElectricFieldView },
};
