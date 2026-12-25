import type { GameEntity, GameState, GroundPoint } from './contracts';

export interface ObstacleEntity extends GameEntity {
  readonly kind: 'obstacle';
  readonly halfExtents?: GroundPoint;
  readonly breakable: boolean;
}

export const contactClearance = 1e-4;

export function isObstacle(entity: GameEntity): entity is ObstacleEntity {
  return entity.kind === 'obstacle';
}

export function getObstacles(state: GameState): ObstacleEntity[] {
  return [...state.entities.values()].filter(isObstacle);
}

export function pointAlong(from: GroundPoint, to: GroundPoint, fraction: number): GroundPoint {
  return { x: from.x + (to.x - from.x) * fraction, z: from.z + (to.z - from.z) * fraction };
}

function circleContact(origin: GroundPoint, delta: GroundPoint, radius: number): number {
  const offset = origin.x ** 2 + origin.z ** 2 - radius ** 2;
  if (offset <= 0) return 0;
  const speedSquared = delta.x ** 2 + delta.z ** 2;
  const approach = origin.x * delta.x + origin.z * delta.z;
  const discriminant = approach ** 2 - speedSquared * offset;
  if (speedSquared === 0 || approach >= 0 || discriminant < 0) return Infinity;
  return (-approach - Math.sqrt(discriminant)) / speedSquared;
}

function boxContact(origin: GroundPoint, delta: GroundPoint, halfX: number, halfZ: number): number {
  let entry = 0;
  let exit = 1;
  for (const [start, change, half] of [[origin.x, delta.x, halfX], [origin.z, delta.z, halfZ]]) {
    if (change === 0) {
      if (Math.abs(start) > half) return Infinity;
      continue;
    }
    const first = (-half - start) / change;
    const second = (half - start) / change;
    entry = Math.max(entry, Math.min(first, second));
    exit = Math.min(exit, Math.max(first, second));
    if (entry > exit) return Infinity;
  }
  return entry;
}

// Box footprints are axis aligned on XZ. A swept disk sees two strips and four rounded corners.
export function sweepObstacle(from: GroundPoint, to: GroundPoint, radius: number,
  obstacle: Readonly<ObstacleEntity>): number | undefined {
  const origin = { x: from.x - obstacle.position.x, z: from.z - obstacle.position.z };
  const delta = { x: to.x - from.x, z: to.z - from.z };
  const half = obstacle.halfExtents;
  const normalX = half ? origin.x - Math.max(-half.x, Math.min(half.x, origin.x)) : origin.x;
  const normalZ = half ? origin.z - Math.max(-half.z, Math.min(half.z, origin.z)) : origin.z;
  const contactRadiusSquared = (half ? radius : radius + obstacle.radius) ** 2;
  const separation = normalX ** 2 + normalZ ** 2 - contactRadiusSquared;
  // At exact contact, a strictly outward step leaves this convex footprint.
  const rounding = 8 * Number.EPSILON * Math.max(1, contactRadiusSquared);
  if (Math.abs(separation) <= rounding && normalX * delta.x + normalZ * delta.z > 0) return undefined;
  let contact: number;
  if (half) {
    contact = Math.min(boxContact(origin, delta, half.x + radius, half.z),
      boxContact(origin, delta, half.x, half.z + radius));
    if (radius > 0) {
      for (const x of [-half.x, half.x]) {
        for (const z of [-half.z, half.z]) {
          contact = Math.min(contact, circleContact({ x: origin.x - x, z: origin.z - z }, delta, radius));
        }
      }
    }
  } else {
    contact = circleContact(origin, delta, radius + obstacle.radius);
  }
  return contact <= 1 ? contact : undefined;
}

export function firstObstacleContact(from: GroundPoint, to: GroundPoint, radius: number,
  obstacles: readonly ObstacleEntity[]) {
  let first: { obstacle: ObstacleEntity; fraction: number } | undefined;
  for (const obstacle of obstacles) {
    const fraction = sweepObstacle(from, to, radius, obstacle);
    if (fraction !== undefined && (!first || fraction < first.fraction)) first = { obstacle, fraction };
  }
  return first;
}

export function moveAgainstObstacles(from: GroundPoint, to: GroundPoint, radius: number,
  obstacles: readonly ObstacleEntity[]): GroundPoint {
  const contact = firstObstacleContact(from, to, radius, obstacles);
  if (!contact) return to;
  const distance = Math.hypot(to.x - from.x, to.z - from.z);
  return distance > 0 ? pointAlong(from, to, Math.max(0, contact.fraction - contactClearance / distance)) : from;
}
