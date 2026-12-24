import { attackOverlaps, getCombatHealth } from '../game/combat';
import { getBoss } from '../game/boss';
import { arenaConfig, simulationConfig } from '../game/config';
import type { GameContext, GameState, GroundPoint, HitArea } from '../game/contracts';
import { getElectricField, getHammer, hammerId } from '../game/hammer';
import type { ElectricFieldEntity, HammerEntity, HammerPhase } from '../game/hammer';
import { getObstacles, moveAgainstObstacles } from '../game/obstacles';
import { isPracticeTarget } from '../game/practice-target';
import { createElectricFieldView, createHammerView } from '../view/hammer';
import { isMeleeActive } from './attacks';
import { getCharger } from './charger';
import type { ArenaModule } from './extension';
import { getPlayer, isSpecialFlying } from './player';
import type { PlayerEntity } from './player';

const throwRange = 8;
const throwSpeed = 17;
const returnSpeed = 15;
const throwDamage = 28;
const returnDamage = 14;
const flightRadius = 0.34;
const fieldRadius = 2.2;
const fieldDurationTicks = Math.round(3 / simulationConfig.stepSeconds);
const fieldStunSeconds = 0.35;
const slowableKinds: ReadonlySet<string> = new Set(['target', 'charger', 'shooter', 'boss']);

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

function createField(hammer: HammerEntity, state: GameState) {
  const field: ElectricFieldEntity = {
    id: `${hammer.throwId}-field`,
    kind: 'electric-field',
    position: hammer.position,
    radius: fieldRadius,
    facing: 0,
    createdAt: state.timeSeconds,
    expiresAt: (state.tick + fieldDurationTicks) * simulationConfig.stepSeconds,
    contacts: new Map(),
  };
  state.entities.set(field.id, field);
  return field;
}

function advanceHammer(hammer: HammerEntity, player: PlayerEntity, dt: number, context: GameContext): boolean {
  if (hammer.phase === 'grounded') return false;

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
        damage: outbound ? throwDamage : returnDamage,
        impact: 'light',
        delivery: 'thrown-hammer',
      },
    });
  }
  if (!arrived) return false;

  context.dispatch({ type: 'attack-ended', attackId });
  if (outbound) {
    setPhase(hammer, 'grounded', context.state.timeSeconds);
    return true;
  }
  context.state.entities.delete(hammer.id);
  return false;
}

function updateField(field: ElectricFieldEntity, player: PlayerEntity, dt: number, context: GameContext) {
  const { state } = context;
  const area: HitArea = { shape: 'circle', center: field.position, radius: field.radius };
  const slowUntil = Math.min((state.tick + 1) * dt, field.expiresAt);
  for (const target of state.entities.values()) {
    if (!slowableKinds.has(target.kind)) continue;
    const contact = field.contacts.get(target.id);
    if (contact === 'exited') continue;
    const health = isPracticeTarget(target) ? target.practice : getCombatHealth(target);
    if (!health || health.hp <= 0 || !attackOverlaps(area, target)) {
      if (contact === 'inside') field.contacts.set(target.id, 'exited');
      continue;
    }

    // The slow expires on the next tick unless this first visit continues.
    target.slowUntil = Math.max(target.slowUntil ?? 0, slowUntil);
    if (contact === 'inside') continue;
    field.contacts.set(target.id, 'inside');

    // A charge can end before the queued impact resolves on the next tick.
    const guarded = getCharger(state, target.id)?.phase.kind === 'charging' ||
      (target.kind === 'boss' && !getBoss(state)?.pose.interruptible);
    const stunSeconds = guarded ? 0 : fieldStunSeconds;
    const attackId = `${field.id}-${target.id}`;
    context.dispatch({
      type: 'attack',
      attack: {
        id: attackId,
        sourceId: player.id,
        targetId: target.id,
        // Contact was sampled above. Use that target's position for the queued impact.
        area: { shape: 'circle', center: target.position, radius: 0 },
        damage: 0,
        impact: 'light',
        stunSeconds,
      },
    });
    context.dispatch({ type: 'attack-ended', attackId });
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
      const { state } = context;
      let field = getElectricField(state);
      // A landing on the expiration tick can create a new field.
      if (field && state.timeSeconds >= field.expiresAt) {
        state.entities.delete(field.id);
        field = undefined;
      }

      const player = getPlayer(state);
      if (!player) return;
      const hammer = getHammer(state);
      if (hammer && advanceHammer(hammer, player, dt, context) && !field) field = createField(hammer, state);
      if (field) updateField(field, player, dt, context);
    },
  },
  views: { hammer: createHammerView, 'electric-field': createElectricFieldView },
};
