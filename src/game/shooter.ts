import { ensureCombatHealth, getCombatHealth, resolveAttackHit } from './combat';
import type { AttackHits } from './combat';
import { arenaConfig } from './config';
import type { Attack, EntityId, GameContext, GameEntity, GameModule, GameState, GroundPoint } from './contracts';
import { firstObstacleContact, getObstacles, pointAlong } from './obstacles';
import type { ObstacleEntity } from './obstacles';

const dashLength = 3.6;
const sightRange = 6 * dashLength;
const nearRange = 2 * dashLength;
const shootingRange = 4 * dashLength;
const moveSpeed = 3.1;
const projectileSpeed = dashLength / 0.35;
const projectileRadius = 0.13;
const projectileDamage = 6;
const shotInterval = 0.2;
const recoverySeconds = 2.4;
const aimSeconds = 0.6;
const lockSeconds = 0.2;
const muzzleOffset = 0.69;
const timeTolerance = 1e-9;
const movementAngles = [0, 0.55, -0.55, 1.1, -1.1, 1.55, -1.55];
// A close Keneji gets a volley after this much backing off instead of an endless retreat.
const maxRetreatSeconds = 1.2;
export const shooterMaxHp = 60;
export const shooterMuzzleHeight = 0.59;

export interface Shooter extends GameEntity {
  readonly kind: 'shooter';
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
  retreatStartedAt: number | null;
  flank: { obstacleId: EntityId; destination: GroundPoint } | null;
}

export interface ShooterProjectile extends GameEntity {
  readonly kind: 'projectile';
  readonly sourceId: EntityId;
  readonly direction: GroundPoint;
  distanceTravelled: number;
}

// The player module lives above game/. Encounters pass its lookup in.
export type ShooterPlayerLookup = (state: GameState) => GameEntity | undefined;

export function getShooters(state: GameState): Shooter[] {
  return [...state.entities.values()].filter((entity): entity is Shooter => entity.kind === 'shooter');
}

function isLive(entity: GameEntity | undefined): entity is GameEntity {
  return !!entity && (getCombatHealth(entity)?.hp ?? 0) > 0;
}

// Only hard obstacles block sight and bullets. Slatted barriers can be seen and shot through.
function hardCover(state: GameState, from: GroundPoint, to: GroundPoint, radius: number) {
  const walls = getObstacles(state).filter((obstacle) => !obstacle.breakable);
  const contact = firstObstacleContact(from, to, radius, walls);
  return { fraction: contact?.fraction ?? Infinity, obstacle: contact?.obstacle as ObstacleEntity | undefined };
}

function arenaExitDistance(position: GroundPoint, direction: GroundPoint) {
  const { halfWidth, halfDepth } = arenaConfig;
  const x = direction.x === 0 ? Infinity : (Math.sign(direction.x) * halfWidth - position.x) / direction.x;
  const z = direction.z === 0 ? Infinity : (Math.sign(direction.z) * halfDepth - position.z) / direction.z;
  return Math.max(0, Math.min(x, z));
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
    kind: 'shooter', id, position, facing, radius: 0.66,
    stunUntil: 0, flashUntil: 0, phase: 'ready', phaseEndsAt: state.timeSeconds + 0.5,
    aimStartedAt: 0, aimLength: 0, shotsFired: 0, lastShotAt: -Infinity, stride: 0,
    lastSeen: null, retreatStartedAt: null, flank: null,
  };
  ensureCombatHealth(shooter, shooterMaxHp);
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
    if (firstObstacleContact(shooter.position, next, shooter.radius, getObstacles(state))) continue;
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
  const cover = hardCover(state, shooter.position, end, projectileRadius);
  shooter.aimLength = distanceToEdge * Math.min(1, cover.fraction);
}

function receiveAttack(shooter: Shooter, attack: Attack, hits: AttackHits, context: GameContext) {
  if (attack.targetId !== undefined && attack.targetId !== shooter.id) return;
  const hit = resolveAttackHit(attack, shooter, hits, context);
  if (!hit) return;

  const now = context.state.timeSeconds;
  shooter.flashUntil = now + 0.16;
  if (getCombatHealth(shooter)?.hp === 0) {
    context.state.entities.delete(shooter.id);
    return;
  }
  if (hit.stunSeconds > 0) {
    shooter.stunUntil = Math.max(shooter.stunUntil, now + hit.stunSeconds);
    // Shots already fired keep flying. The rest of the volley is dropped.
    if (shooter.phase === 'aiming' || shooter.phase === 'locked' || shooter.phase === 'volley') {
      shooter.phase = 'ready';
      shooter.phaseEndsAt = shooter.stunUntil;
    }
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

  const cover = hardCover(state, shooter.position, player.position, projectileRadius).obstacle;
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
  if (separation < nearRange) {
    shooter.retreatStartedAt ??= state.timeSeconds;
    if (state.timeSeconds - shooter.retreatStartedAt < maxRetreatSeconds &&
        moveShooter(shooter, shooter.facing + Math.PI, dt, state, player.position)) return;
  }
  shooter.retreatStartedAt = null;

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
    if (hardCover(state, shooter.position, player.position, projectileRadius).obstacle) {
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
  dt: number, hits: AttackHits, context: GameContext) {
  const step = projectileSpeed * dt;
  const from = projectile.position;
  const to = offset(from, projectile.direction, step);
  const { state } = context;
  const boundary = arenaExitDistance(from, projectile.direction) / step;
  const stop = Math.min(boundary, hardCover(state, from, to, projectile.radius).fraction);

  // Sweep in the player's frame so moving across a shot between samples still counts.
  // Shifting the start by the player's motion keeps that sweep in the player's current frame.
  const shiftedFrom = {
    x: from.x + player.position.x - previousPlayer.x,
    z: from.z + player.position.z - previousPlayer.z,
  };
  const hit = resolveAttackHit({
    id: projectile.id, sourceId: projectile.sourceId, damage: projectileDamage, impact: 'light',
    area: { shape: 'capsule', from: shiftedFrom, to: pointAlong(shiftedFrom, to, Math.min(1, stop)), radius: projectile.radius },
  }, player, hits, context);

  // A dodged shot keeps flying. Its id is spent for the player, so it cannot hit after the Dash.
  if (hit || stop <= 1) {
    state.entities.delete(projectile.id);
    hits.delete(projectile.id);
  } else {
    projectile.position = to;
    projectile.distanceTravelled += step;
  }
}

export function createShooterSimulation(getPlayer: ShooterPlayerLookup): GameModule {
  const meleeHits: AttackHits = new Map();
  const projectileHits: AttackHits = new Map();
  let previousPlayerPosition: GroundPoint | undefined;
  let projectileSequence = 0;

  return {
    reset({ state }) {
      meleeHits.clear();
      projectileHits.clear();
      previousPlayerPosition = getPlayer(state)?.position;
      projectileSequence = 0;
    },
    command(command, context) {
      if (command.type === 'attack-ended') {
        meleeHits.delete(command.attackId);
      } else if (command.type === 'attack') {
        for (const shooter of getShooters(context.state)) receiveAttack(shooter, command.attack, meleeHits, context);
      }
    },
    step(dt, context) {
      const { state } = context;
      const player = getPlayer(state);
      const live = isLive(player);
      const projectiles = [...state.entities.values()].filter((entity): entity is ShooterProjectile =>
        entity.kind === 'projectile' && 'distanceTravelled' in entity);
      for (const projectile of projectiles) {
        if (live && isLive(getPlayer(state))) {
          stepProjectile(projectile, player, previousPlayerPosition ?? player.position, dt, projectileHits, context);
        } else {
          state.entities.delete(projectile.id);
          projectileHits.delete(projectile.id);
        }
      }
      previousPlayerPosition = player?.position;

      const shooters = getShooters(state);
      if (!live || !isLive(getPlayer(state))) {
        for (const shooter of shooters) shooter.phase = 'ready';
        return;
      }
      for (const shooter of shooters) {
        stepShooter(shooter, player, dt, state, () => {
          const direction = directionAt(shooter.facing);
          const position = offset(shooter.position, direction, muzzleOffset);
          if (hardCover(state, shooter.position, position, projectileRadius).obstacle) return;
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
