import type { Attack, GameContext, GroundPoint, HitArea } from '../game/contracts';
import { isPracticeTarget, targetFlashSeconds } from '../game/practice-target';
import type { PracticeTarget } from '../game/practice-target';
import { createPracticeTargetView } from '../view/targets';
import type { ArenaModule } from './extension';

const positions: readonly GroundPoint[] = [
  { x: -0.95, z: -3.4 },
  { x: 0.95, z: -3.4 },
  { x: 4.8, z: -4.5 },
];
const maxHp = 100;
const respawnSeconds = 2;
const interruptSeconds = 0.32;
const contactTolerance = 1e-9; // Metres, to absorb rounding at the boundary.

function overlaps(area: HitArea, target: Readonly<PracticeTarget>) {
  let closest: GroundPoint;
  if (area.shape === 'circle') {
    closest = area.center;
  } else {
    const x = area.to.x - area.from.x;
    const z = area.to.z - area.from.z;
    const lengthSquared = x * x + z * z;
    const projection = (target.position.x - area.from.x) * x + (target.position.z - area.from.z) * z;
    const along = lengthSquared > 0 ? Math.max(0, Math.min(1, projection / lengthSquared)) : 0;
    closest = { x: area.from.x + x * along, z: area.from.z + z * along };
  }
  const dx = target.position.x - closest.x;
  const dz = target.position.z - closest.z;
  const reach = area.radius + target.radius + contactTolerance;
  return dx * dx + dz * dz <= reach * reach;
}

function resolveAttack(attack: Attack, context: GameContext) {
  const stunSeconds = attack.stunSeconds ?? 0;
  if (!Number.isFinite(attack.area.radius) || attack.area.radius < 0 ||
      !Number.isFinite(attack.damage) || attack.damage < 0 ||
      !Number.isFinite(stunSeconds) || stunSeconds < 0) return;

  if (context.state.entities.get(attack.sourceId)?.kind !== 'player') return;
  const now = context.state.timeSeconds;
  for (const entity of context.state.entities.values()) {
    if (!isPracticeTarget(entity)) continue;
    const target = entity.practice;
    const multiplier = entity.damageTakenMultiplier ?? 1;
    if (multiplier <= 0 || target.hp === 0 || target.hitAttackIds.has(attack.id) || !overlaps(attack.area, entity)) continue;

    target.hitAttackIds.add(attack.id);
    const preparing = now >= target.stunUntil && now >= target.interruptUntil;
    if (attack.impact === 'heavy' && preparing) target.interruptUntil = now + interruptSeconds;
    if (stunSeconds > 0) target.stunUntil = Math.max(target.stunUntil, now + stunSeconds);
    target.flash = { impact: attack.impact, until: now + targetFlashSeconds };
    const damage = Math.min(target.hp, attack.damage * multiplier);
    target.hp -= damage;

    context.emit({
      type: 'hit', attackId: attack.id, sourceId: attack.sourceId, targetId: entity.id,
      damage, impact: attack.impact, stunSeconds,
    });
    if (target.hp === 0) {
      target.respawnAt = now + respawnSeconds;
      context.emit({ type: 'entity-defeated', entityId: entity.id });
    }
  }
}

export const targetsModule: ArenaModule = {
  simulation: {
    reset({ state }) {
      for (const [index, position] of positions.entries()) {
        const target: PracticeTarget = {
          id: `practice-target-${index + 1}`,
          kind: 'target',
          position,
          radius: 0.62,
          facing: 0,
          practice: {
            maxHp,
            hp: maxHp,
            hitAttackIds: new Set(),
            stunUntil: 0,
            interruptUntil: 0,
            respawnAt: 0,
            flash: null,
          },
        };
        state.entities.set(target.id, target);
      }
    },
    command(command, context) {
      if (command.type === 'attack') resolveAttack(command.attack, context);
      if (command.type === 'attack-ended') {
        for (const entity of context.state.entities.values()) {
          if (isPracticeTarget(entity)) entity.practice.hitAttackIds.delete(command.attackId);
        }
      }
    },
    step(_dt, { state }) {
      for (const entity of state.entities.values()) {
        if (!isPracticeTarget(entity)) continue;
        const target = entity.practice;
        if (target.hp > 0 || state.timeSeconds < target.respawnAt) continue;
        target.hp = target.maxHp;
        target.stunUntil = 0;
        target.interruptUntil = 0;
        target.respawnAt = 0;
        target.flash = null;
      }
    },
  },
  views: { target: createPracticeTargetView },
};
