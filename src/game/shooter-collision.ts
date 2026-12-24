import { arenaConfig } from './config';
import type { GameEntity, GameState, GroundPoint, HitArea } from './contracts';

export interface ProjectileCover extends GameEntity {
  readonly kind: 'obstacle';
  readonly breakable: boolean;
  readonly halfExtents?: GroundPoint;
}

export function circleContact(from: GroundPoint, to: GroundPoint, center: GroundPoint, radius: number) {
  const x = from.x - center.x;
  const z = from.z - center.z;
  const clearance = x * x + z * z - radius * radius;
  if (clearance <= 0) return 0;

  const dx = to.x - from.x;
  const dz = to.z - from.z;
  const lengthSquared = dx * dx + dz * dz;
  const projection = x * dx + z * dz;
  if (lengthSquared === 0 || projection >= 0) return Infinity;

  const discriminant = projection * projection - lengthSquared * clearance;
  if (discriminant < 0) return Infinity;
  const entry = (-projection - Math.sqrt(discriminant)) / lengthSquared;
  return entry <= 1 ? entry : Infinity;
}

function boxContact(from: GroundPoint, to: GroundPoint, center: GroundPoint, halfX: number, halfZ: number) {
  let enter = 0;
  let exit = 1;
  for (const [axis, half] of [['x', halfX], ['z', halfZ]] as const) {
    const start = from[axis] - center[axis];
    const delta = to[axis] - from[axis];
    if (delta === 0) {
      if (Math.abs(start) > half) return Infinity;
      continue;
    }
    const near = (-half - start) / delta;
    const far = (half - start) / delta;
    enter = Math.max(enter, Math.min(near, far));
    exit = Math.min(exit, Math.max(near, far));
    if (enter > exit) return Infinity;
  }
  return enter;
}

function roundedBoxContact(from: GroundPoint, to: GroundPoint, center: GroundPoint, half: GroundPoint, radius: number) {
  if (radius === 0) return boxContact(from, to, center, half.x, half.z);
  let entry = Math.min(
    boxContact(from, to, center, half.x + radius, half.z),
    boxContact(from, to, center, half.x, half.z + radius),
  );
  for (const x of [-half.x, half.x]) {
    for (const z of [-half.z, half.z]) {
      entry = Math.min(entry, circleContact(from, to, { x: center.x + x, z: center.z + z }, radius));
    }
  }
  return entry;
}

export function firstSolidCover(state: GameState, from: GroundPoint, to: GroundPoint, radius: number) {
  let fraction = Infinity;
  let obstacle: ProjectileCover | undefined;
  for (const entity of state.entities.values()) {
    if (entity.kind !== 'obstacle' || !('breakable' in entity) || entity.breakable !== false) continue;
    const cover = entity as ProjectileCover;
    const half = cover.halfExtents;
    const contact = half
      ? roundedBoxContact(from, to, cover.position, half, radius)
      : circleContact(from, to, cover.position, cover.radius + radius);
    if (contact >= fraction) continue;
    fraction = contact;
    obstacle = cover;
  }
  return { fraction, obstacle };
}

export function arenaExitDistance(position: GroundPoint, direction: GroundPoint) {
  const { halfWidth, halfDepth } = arenaConfig;
  const x = direction.x === 0 ? Infinity : (Math.sign(direction.x) * halfWidth - position.x) / direction.x;
  const z = direction.z === 0 ? Infinity : (Math.sign(direction.z) * halfDepth - position.z) / direction.z;
  return Math.max(0, Math.min(x, z));
}

export function areaHitsShooter(area: HitArea, target: GameEntity) {
  if (!Number.isFinite(area.radius) || area.radius < 0) return false;
  const reach = area.radius + target.radius + 1e-9;
  if (area.shape === 'capsule') return circleContact(area.from, area.to, target.position, reach) <= 1;
  return Math.hypot(area.center.x - target.position.x, area.center.z - target.position.z) <= reach;
}
