import { simulationConfig } from '../game/config';
import type { EntityId, GameContext, GameEntity, HitArea } from '../game/contracts';
import { attackOverlaps, getCombatHealth } from '../game/combat';
import { isPracticeTarget } from '../game/practice-target';
import { specialConfig } from '../game/special';
import type { SpecialFlight, SpecialLanding } from '../game/special';
import { createSpecialLandingView } from '../view/special';
import type { ArenaModule } from './extension';
import { getPlayer } from './player';

const ticksPerSecond = Math.round(1 / simulationConfig.stepSeconds);
const electricTickCount = 2;
const electricDamageRatio = 0.0005;

interface ElectricEffect {
  readonly target: GameEntity;
  readonly damage: number;
  nextTick: number;
  ticksLeft: number;
}

// Practice targets keep their own HP. Enemies use the shared combat health from #8.
function getTargetHealth(entity: GameEntity) {
  if (isPracticeTarget(entity)) return entity.practice;
  return entity.kind === 'player' ? undefined : getCombatHealth(entity);
}

function recordContacts(flight: SpecialFlight, area: HitArea, outerRadius: number, { state }: GameContext) {
  const outerArea = { ...area, radius: outerRadius };
  for (const target of state.entities.values()) {
    const health = getTargetHealth(target);
    if (!health || health.hp <= 0 || flight.targets.get(target) === 'core') continue;
    if (attackOverlaps(area, target)) flight.targets.set(target, 'core');
    else if (attackOverlaps(outerArea, target)) flight.targets.set(target, 'edge');
  }
}

function hitTarget(context: GameContext, id: string, sourceId: EntityId, target: GameEntity,
  damage: number, core = false) {
  context.dispatch({
    type: 'attack',
    attack: {
      id, sourceId, targetId: target.id,
      area: { shape: 'circle', center: target.position, radius: 0 },
      damage, impact: core ? 'heavy' : 'light', stunSeconds: core ? 1 : undefined,
    },
  });
  context.dispatch({ type: 'attack-ended', attackId: id });
}

export function createSpecialModule(): ArenaModule {
  const awaitingHit = new Map<string, GameEntity>();
  const effects = new Map<string, ElectricEffect>();

  return {
    simulation: {
      reset() {
        awaitingHit.clear();
        effects.clear();
      },
      command(command) {
        if (command.type === 'attack-ended') awaitingHit.delete(command.attackId);
      },
      step(_dt, context) {
        const { state } = context;
        for (const entity of state.entities.values()) {
          if (entity.kind === 'special-landing' &&
              state.timeSeconds - (entity as SpecialLanding).createdAt >= specialConfig.landingFlashSeconds) {
            state.entities.delete(entity.id);
          }
        }
        const player = getPlayer(state);
        if (!player) return;

        for (const [id, effect] of effects) {
          const { target } = effect;
          const health = getTargetHealth(target);
          if (state.entities.get(target.id) !== target || !health || health.hp <= 0) {
            target.electrifiedUntil = 0;
            effects.delete(id);
          } else if (state.tick + 1 >= effect.nextTick) {
            // Commands emitted this step resolve on the next simulation tick.
            hitTarget(context, `${id}-tick-${electricTickCount - effect.ticksLeft + 1}`,
              player.id, target, effect.damage);
            effect.nextTick += ticksPerSecond;
            effect.ticksLeft -= 1;
            if (!effect.ticksLeft) effects.delete(id);
          }
        }

        const flight = player.specialFlight;
        if (!flight) return;
        recordContacts(flight, {
          shape: 'capsule', from: flight.sampledPosition, to: player.position, radius: specialConfig.pathCore,
        }, specialConfig.pathOuter, context);
        flight.sampledPosition = player.position;
        if (state.tick !== flight.landingTick) return;

        recordContacts(flight, {
          shape: 'circle', center: player.position, radius: specialConfig.landingCore,
        }, specialConfig.landingOuter, context);
        for (const [target, zone] of flight.targets) {
          if (state.entities.get(target.id) !== target || (getTargetHealth(target)?.hp ?? 0) <= 0) continue;
          const id = `${flight.id}-impact-${target.id}`;
          awaitingHit.set(id, target);
          const core = zone === 'core';
          hitTarget(context, id, player.id, target, specialConfig.damage * (core ? 1 : 0.5), core);
        }

        const landing: SpecialLanding = {
          id: `${flight.id}-landing`, kind: 'special-landing', position: player.position,
          radius: specialConfig.landingOuter, facing: player.facing, createdAt: state.timeSeconds,
        };
        state.entities.set(landing.id, landing);
      },
      event(event, { state }) {
        if (event.type !== 'hit') return;
        const target = awaitingHit.get(event.attackId);
        if (!target || target.id !== event.targetId || state.entities.get(target.id) !== target) return;
        awaitingHit.delete(event.attackId);
        const health = getTargetHealth(target);
        if (!health || health.hp <= 0) return;
        effects.set(event.attackId, {
          target, damage: health.maxHp * electricDamageRatio,
          nextTick: state.tick + ticksPerSecond, ticksLeft: electricTickCount,
        });
        target.electrifiedUntil = state.timeSeconds + electricTickCount;
      },
    },
    views: { 'special-landing': createSpecialLandingView },
  };
}
