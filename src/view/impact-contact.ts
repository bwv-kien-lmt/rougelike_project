import type { Attack, GameEntity, GameEvent, GroundPoint } from '../game/contracts';
import type { ActiveMelee } from '../modules/attacks';

type Hit = Extract<GameEvent, { type: 'hit' }>;
export type ImpactKind = 'tap' | 'cleave' | 'dash-strike' | 'special' | 'electric' | 'stun' | 'hurt';

export function impactKind(hit: Hit, target: GameEntity, melee?: ActiveMelee | null): ImpactKind | undefined {
  if (!(hit.damage > 0)) return hit.stunSeconds > 0 ? 'stun' : undefined;
  if (target.kind === 'player') return 'hurt';
  if (melee?.id === hit.attackId) {
    if (melee.kind === 3) return 'cleave';
    if (melee.kind === 'dash-strike') return 'dash-strike';
  }
  const prefix = `${hit.sourceId}-special-`;
  const impact = `-impact-${hit.targetId}`;
  if (hit.attackId.startsWith(prefix)) {
    if (hit.attackId.endsWith(impact + '-tick-1') || hit.attackId.endsWith(impact + '-tick-2')) return 'electric';
    if (hit.attackId.endsWith(impact)) return 'special';
  }
  return 'tap';
}

function closestPoint(from: GroundPoint, to: GroundPoint, position: GroundPoint): GroundPoint {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  const lengthSquared = dx * dx + dz * dz;
  if (!lengthSquared) return from;
  const fraction = Math.min(1, Math.max(0, ((position.x - from.x) * dx + (position.z - from.z) * dz) / lengthSquared));
  return { x: from.x + dx * fraction, z: from.z + dz * fraction };
}

export function impactContact(target: GameEntity, attack?: Attack, incoming?: GroundPoint) {
  const { position, radius } = target;
  const area = attack?.area;
  const sample = area?.shape === 'capsule' ? closestPoint(area.from, area.to, position) : area?.center ?? incoming;
  const dx = sample ? position.x - sample.x : 0;
  const dz = sample ? position.z - sample.z : 0;
  const distance = Math.hypot(dx, dz);
  const yaw = distance > 0.001 ? Math.atan2(dx, dz) : incoming
    ? Math.atan2(position.x - incoming.x, position.z - incoming.z) : 0;
  // Targeted special and status samples already supply their contact point.
  if (area?.shape === 'circle' && area.radius === 0) return { ...area.center, yaw };
  const reach = Math.min(radius, distance);
  return { x: position.x - Math.sin(yaw) * reach, z: position.z - Math.cos(yaw) * reach, yaw };
}
