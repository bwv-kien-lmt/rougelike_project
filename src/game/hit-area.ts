import type { GameEntity, HitArea } from './contracts';

export function attackOverlaps(area: HitArea, target: Readonly<Pick<GameEntity, 'position' | 'radius'>>) {
  let closest = area.shape === 'circle' ? area.center : area.from;
  if (area.shape === 'capsule') {
    const x = area.to.x - area.from.x;
    const z = area.to.z - area.from.z;
    const lengthSquared = x * x + z * z;
    const projection = (target.position.x - area.from.x) * x + (target.position.z - area.from.z) * z;
    const along = lengthSquared > 0 ? Math.max(0, Math.min(1, projection / lengthSquared)) : 0;
    closest = { x: area.from.x + x * along, z: area.from.z + z * along };
  }
  const dx = target.position.x - closest.x;
  const dz = target.position.z - closest.z;
  const reach = area.radius + target.radius + 1e-9;
  return dx * dx + dz * dz <= reach * reach;
}
