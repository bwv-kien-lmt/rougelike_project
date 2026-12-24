import { arenaConfig } from './config';
import type { Attack, EntityId, GameContext, GameEntity, GameModule, GameState, GroundPoint } from './contracts';
import { areaHitsShooter, arenaExitDistance, circleContact, firstSolidCover } from './shooter-collision';

const dashLength = 3.6;
const sightRange = 6 * dashLength;
const nearRange = 2 * dashLength;
const shootingRange = 4 * dashLength;
const moveSpeed = 3.1;
const projectileSpeed = dashLength / 0.35;
const projectileRadius = 0.13;
const shotInterval = 0.2;
const recoverySeconds = 2.4;
const aimSeconds = 0.6;
const lockSeconds = 0.2;
const muzzleOffset = 0.69;
const timeTolerance = 1e-9;
const movementAngles = [0, 0.55, -0.55, 1.1, -1.1, 1.55, -1.55];
export const shooterMaxHp = 60;
export const shooterMuzzleHeight = 0.59;

export interface Shooter extends GameEntity {
  readonly kind: 'shooter';
  hp: number;
  slowUntil?: number;
  stunUntil: number;
  flashUntil: number;
  phase: 'ready' | 'aiming' | 'locked' | 'volley' | 'recovery';
  phaseEndsAt: number;
  aimStartedAt: number;
  aimLength: number;
  shotsFired: number;
  lastShotAt: number;
  stride: number;
  lastSeen: GroundPoint | null;
  flank: { obstacleId: EntityId; destination: GroundPoint } | null;
  readonly hitAttackIds: Set<string>;
}

export interface ShooterProjectile extends GameEntity {
  readonly kind: 'projectile';
  readonly sourceId: EntityId;
  readonly direction: GroundPoint;
  distanceTravelled: number;
}

type ProjectileHit = Pick<Attack, 'id' | 'sourceId' | 'damage' | 'impact'>;

export interface ShooterPlayerCombat {
  getLivePlayer(state: GameState): GameEntity | undefined;
  hitPlayer(context: GameContext, player: GameEntity, hit: ProjectileHit): void;
}

function offset(from: GroundPoint, direction: GroundPoint, distance: number): GroundPoint {
  return { x: from.x + direction.x * distance, z: from.z + direction.z * distance };
}

function distance(a: GroundPoint, b: GroundPoint) {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

function heading(from: GroundPoint, to: GroundPoint) {
  return Math.atan2(to.x - from.x, to.z - from.z);
}

function directionAt(facing: number): GroundPoint {
  return { x: Math.sin(facing), z: Math.cos(facing) };
}

export function spawnShooter(state: GameState, id: EntityId, position: GroundPoint, facing = 0): Shooter {
  const shooter: Shooter = {
    kind: 'shooter', id, position, facing, radius: 0.66, hp: shooterMaxHp,
    stunUntil: 0, flashUntil: 0, phase: 'ready', phaseEndsAt: state.timeSeconds + 0.5,
    aimStartedAt: 0, aimLength: 0, shotsFired: 0, lastShotAt: -Infinity, stride: 0,
    lastSeen: null, flank: null, hitAttackIds: new Set(),
  };
  state.entities.set(id, shooter);
  return shooter;
}

function moveShooter(shooter: Shooter, facing: number, dt: number, state: GameState, awayFrom?: GroundPoint) {
  const speed = state.timeSeconds < (shooter.slowUntil ?? 0) ? moveSpeed * 0.55 : moveSpeed;
  const limitX = arenaConfig.halfWidth - shooter.radius;
  const limitZ = arenaConfig.halfDepth - shooter.radius;
  for (const turn of movementAngles) {
    const step = offset(shooter.position, directionAt(facing + turn), speed * dt);
    const next = {
      x: Math.max(-limitX, Math.min(limitX, step.x)),
      z: Math.max(-limitZ, Math.min(limitZ, step.z)),
    };
    const travelled = distance(shooter.position, next);
    if (travelled < 0.001) continue;
    if (awayFrom && distance(awayFrom, next) < distance(awayFrom, shooter.position) + travelled * 0.2) continue;
    if (firstSolidCover(state, shooter.position, next, shooter.radius).obstacle) continue;
    shooter.stride += travelled;
    shooter.position = next;
    return true;
  }
  return false;
}

function updateAimLength(shooter: Shooter, state: GameState) {
  const direction = directionAt(shooter.facing);
  const distanceToEdge = arenaExitDistance(shooter.position, direction);
  const end = offset(shooter.position, direction, distanceToEdge);
  const cover = firstSolidCover(state, shooter.position, end, projectileRadius);
  shooter.aimLength = distanceToEdge * Math.min(1, cover.fraction);
}

function receiveAttack(shooter: Shooter, attack: Attack, context: GameContext) {
  const stunSeconds = attack.stunSeconds ?? 0;
  if (shooter.hitAttackIds.has(attack.id) || !areaHitsShooter(attack.area, shooter) ||
      !Number.isFinite(attack.damage) || attack.damage < 0 || !Number.isFinite(stunSeconds) || stunSeconds < 0) return;

  const multiplier = shooter.damageTakenMultiplier ?? 1;
  if (multiplier <= 0) return;
  const damage = Math.min(shooter.hp, attack.damage * multiplier);
  if (damage === 0 && stunSeconds === 0) return;

  const now = context.state.timeSeconds;
  shooter.hitAttackIds.add(attack.id);
  shooter.hp -= damage;
  shooter.flashUntil = now + 0.16;
  if (stunSeconds > 0) {
    shooter.stunUntil = Math.max(shooter.stunUntil, now + stunSeconds);
    if (shooter.phase === 'aiming' || shooter.phase === 'locked') {
      shooter.phase = 'ready';
      shooter.phaseEndsAt = shooter.stunUntil;
    }
  }
  context.emit({
    type: 'hit', attackId: attack.id, sourceId: attack.sourceId, targetId: shooter.id,
    damage, impact: attack.impact, stunSeconds,
  });
  if (shooter.hp === 0) {
    context.state.entities.delete(shooter.id);
    context.emit({ type: 'entity-defeated', entityId: shooter.id });
  }
}

function seekFiringPosition(shooter: Shooter, player: GameEntity, dt: number, state: GameState) {
  const separation = distance(shooter.position, player.position);
  if (separation > sightRange) {
    if (shooter.lastSeen && distance(shooter.position, shooter.lastSeen) > 0.15) {
      shooter.facing = heading(shooter.position, shooter.lastSeen);
      moveShooter(shooter, shooter.facing, dt, state);
    }
    return;
  }

  const cover = firstSolidCover(state, shooter.position, player.position, projectileRadius).obstacle;
  if (cover) {
    if (!shooter.lastSeen) return;
    if (shooter.flank?.obstacleId !== cover.id || distance(shooter.position, shooter.flank.destination) < 0.1) {
      const side = directionAt(heading(shooter.position, cover.position) + Math.PI / 2);
      const clearance = (cover.halfExtents ? Math.hypot(cover.halfExtents.x, cover.halfExtents.z) : cover.radius)
        + shooter.radius + 0.45;
      const left = offset(cover.position, side, clearance);
      const right = offset(cover.position, side, -clearance);
      shooter.flank = {
        obstacleId: cover.id,
        destination: distance(left, shooter.lastSeen) < distance(right, shooter.lastSeen) ? left : right,
      };
    }
    shooter.facing = heading(shooter.position, shooter.flank.destination);
    moveShooter(shooter, shooter.facing, dt, state);
    return;
  }

  shooter.flank = null;
  shooter.lastSeen = player.position;
  shooter.facing = heading(shooter.position, player.position);
  if (separation > shootingRange) {
    moveShooter(shooter, shooter.facing, dt, state);
    return;
  }
  if (separation < nearRange && moveShooter(shooter, shooter.facing + Math.PI, dt, state, player.position)) return;

  shooter.phase = 'aiming';
  shooter.aimStartedAt = state.timeSeconds;
  shooter.phaseEndsAt = state.timeSeconds + aimSeconds - lockSeconds;
  shooter.shotsFired = 0;
  updateAimLength(shooter, state);
}

function stepShooter(shooter: Shooter, player: GameEntity, dt: number, state: GameState, fire: (shooter: Shooter) => void) {
  const now = state.timeSeconds;
  const phaseEnded = now + timeTolerance >= shooter.phaseEndsAt;
  if (shooter.phase === 'locked' || shooter.phase === 'volley') {
    updateAimLength(shooter, state);
    if (!phaseEnded) return;
    fire(shooter);
    shooter.lastShotAt = now;
    shooter.shotsFired += 1;
    shooter.phase = shooter.shotsFired === 3 ? 'recovery' : 'volley';
    shooter.phaseEndsAt = shooter.phase === 'recovery' ? now + recoverySeconds : shooter.phaseEndsAt + shotInterval;
    return;
  }
  if (now < shooter.stunUntil) return;
  if (shooter.phase === 'aiming') {
    if (firstSolidCover(state, shooter.position, player.position, projectileRadius).obstacle) {
      shooter.phase = 'ready';
      shooter.phaseEndsAt = now;
      return;
    }
    shooter.lastSeen = player.position;
    shooter.facing = heading(shooter.position, player.position);
    updateAimLength(shooter, state);
    if (phaseEnded) {
      shooter.phase = 'locked';
      shooter.phaseEndsAt += lockSeconds;
    }
    return;
  }
  if (!phaseEnded) return;
  shooter.phase = 'ready';
  seekFiringPosition(shooter, player, dt, state);
}

function stepProjectile(projectile: ShooterProjectile, player: GameEntity, previousPlayer: GroundPoint,
    dt: number, context: GameContext, combat: ShooterPlayerCombat) {
  const step = projectileSpeed * dt;
  const from = projectile.position;
  const to = offset(from, projectile.direction, step);
  const { state } = context;
  const boundary = arenaExitDistance(from, projectile.direction) / step;
  const cover = firstSolidCover(state, from, to, projectile.radius).fraction;
  const stop = Math.min(boundary, cover);

  if ((player.damageTakenMultiplier ?? 1) > 0) {
    // Sweep in the player's frame so moving across a shot between samples still counts.
    const relativeFrom = { x: from.x - previousPlayer.x, z: from.z - previousPlayer.z };
    const relativeTo = { x: to.x - player.position.x, z: to.z - player.position.z };
    const hit = circleContact(relativeFrom, relativeTo, { x: 0, z: 0 }, player.radius + projectile.radius);
    if (hit <= 1 && hit < stop) {
      combat.hitPlayer(context, player, { id: projectile.id, sourceId: projectile.sourceId, damage: 6, impact: 'light' });
      state.entities.delete(projectile.id);
      return;
    }
  }

  if (stop <= 1) {
    state.entities.delete(projectile.id);
  } else {
    projectile.position = to;
    projectile.distanceTravelled += step;
  }
}

export function createShooterSimulation(combat: ShooterPlayerCombat): GameModule {
  let previousPlayerPosition: GroundPoint | undefined;
  let projectileSequence = 0;

  return {
    reset({ state }) {
      previousPlayerPosition = combat.getLivePlayer(state)?.position;
      projectileSequence = 0;
    },
    command(command, context) {
      const { state } = context;
      if (command.type === 'attack' && command.attack.sourceId === combat.getLivePlayer(state)?.id) {
        for (const entity of state.entities.values()) {
          if (entity.kind === 'shooter') receiveAttack(entity as Shooter, command.attack, context);
        }
      } else if (command.type === 'attack-ended') {
        for (const entity of state.entities.values()) {
          if (entity.kind === 'shooter') (entity as Shooter).hitAttackIds.delete(command.attackId);
        }
      }
    },
    step(dt, context) {
      const { state } = context;
      const player = combat.getLivePlayer(state);
      const shooters: Shooter[] = [];
      for (const entity of state.entities.values()) {
        if (entity.kind === 'shooter') shooters.push(entity as Shooter);
        if (entity.kind !== 'projectile' || !('distanceTravelled' in entity)) continue;
        if (player && combat.getLivePlayer(state)) {
          stepProjectile(entity as ShooterProjectile, player, previousPlayerPosition ?? player.position, dt, context, combat);
        } else {
          state.entities.delete(entity.id);
        }
      }
      previousPlayerPosition = player?.position;
      if (!player || !combat.getLivePlayer(state)) {
        for (const shooter of shooters) shooter.phase = 'ready';
        return;
      }

      for (const shooter of shooters) {
        stepShooter(shooter, player, dt, state, () => {
          const direction = directionAt(shooter.facing);
          const position = offset(shooter.position, direction, muzzleOffset);
          if (firstSolidCover(state, shooter.position, position, projectileRadius).obstacle) return;
          const projectile: ShooterProjectile = {
            id: `${shooter.id}-shot-${++projectileSequence}`, kind: 'projectile', sourceId: shooter.id,
            position, radius: projectileRadius, direction, facing: shooter.facing, distanceTravelled: 0,
          };
          state.entities.set(projectile.id, projectile);
        });
      }
    },
  };
}
