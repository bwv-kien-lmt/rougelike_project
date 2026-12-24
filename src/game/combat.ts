import type { Attack, EntityId, GameContext, GameEntity, GameEvent, GroundPoint, HitArea } from './contracts';

export interface CombatHealth {
  readonly maxHp: number;
  hp: number;
}

export type AttackHits = Map<string, Set<EntityId>>;

type HitEvent = Extract<GameEvent, { type: 'hit' }>;
type AttackTarget = Pick<GameEntity, 'position' | 'radius'>;

const healthByEntity = new WeakMap<GameEntity, CombatHealth>();
const contactTolerance = 1e-9;

export const playerMaxHp = 100;

export function ensureCombatHealth(entity: GameEntity, maxHp: number): CombatHealth {
  const existing = healthByEntity.get(entity);
  if (existing) return existing;
  const health = { hp: maxHp, maxHp };
  healthByEntity.set(entity, health);
  return health;
}

export function getCombatHealth(entity: GameEntity | undefined): CombatHealth | undefined {
  return entity && healthByEntity.get(entity);
}

function closestPoint(from: GroundPoint, to: GroundPoint, point: GroundPoint): GroundPoint {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  const lengthSquared = dx * dx + dz * dz;
  if (lengthSquared === 0) return from;
  const projection = (point.x - from.x) * dx + (point.z - from.z) * dz;
  const fraction = Math.max(0, Math.min(1, projection / lengthSquared));
  return { x: from.x + dx * fraction, z: from.z + dz * fraction };
}

export function attackOverlaps(area: HitArea, target: Readonly<AttackTarget>): boolean {
  const closest = area.shape === 'circle' ? area.center : closestPoint(area.from, area.to, target.position);
  const dx = target.position.x - closest.x;
  const dz = target.position.z - closest.z;
  const reach = area.radius + target.radius + contactTolerance;
  return dx * dx + dz * dz <= reach * reach;
}

// Callers select their opposing receiver. An enemy attack may outlive its source entity.
export function resolveAttackHit(attack: Attack, target: GameEntity, hits: AttackHits,
  context: GameContext, damageScale = 1): HitEvent | undefined {
  const source = context.state.entities.get(attack.sourceId);
  const fromPlayer = source?.kind === 'player';
  const toPlayer = target.kind === 'player';
  if (target.id === attack.sourceId || fromPlayer === toPlayer) return;
  if (fromPlayer && getCombatHealth(source)?.hp === 0) return;

  const health = getCombatHealth(target);
  const targetMultiplier = target.damageTakenMultiplier ?? 1;
  const multiplier = targetMultiplier * damageScale;
  const stunSeconds = attack.stunSeconds ?? 0;
  const values = [attack.area.radius, attack.damage, targetMultiplier, damageScale, multiplier, stunSeconds];
  if (!health || health.hp <= 0 || values.some((value) => !Number.isFinite(value) || value < 0)) return;

  let targets = hits.get(attack.id);
  if (targets?.has(target.id) || !attackOverlaps(attack.area, target)) return;
  if (!targets) {
    targets = new Set();
    hits.set(attack.id, targets);
  }
  targets.add(target.id);
  // Immunity or a zero damage scale consumes the contact without emitting an impact.
  if (multiplier === 0) return;

  const damage = Math.min(health.hp, attack.damage * multiplier);
  health.hp -= damage;
  const hit: HitEvent = {
    type: 'hit', attackId: attack.id, sourceId: attack.sourceId, targetId: target.id,
    damage, impact: attack.impact, stunSeconds,
  };
  context.emit(hit);
  if (health.hp === 0) context.emit({ type: 'entity-defeated', entityId: target.id });
  return hit;
}
