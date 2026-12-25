import { ensureCombatHealth, getCombatHealth, playerMaxHp, resolveAttackHit } from '../game/combat';
import type { AttackHits } from '../game/combat';
import { arenaConfig } from '../game/config';
import type { Attack, GameContext, GameEntity, GameState, GroundPoint } from '../game/contracts';
import { firstObstacleContact, getObstacles, moveAgainstObstacles, pointAlong, sweepObstacle } from '../game/obstacles';
import type { ObstacleEntity } from '../game/obstacles';
import type { ArenaModule } from './extension';
import { createObstaclesModule } from './obstacles';
import { getPlayer } from './player';
import { createChargerView } from '../view/charger';

const dashLength = 3.6;
const detectDistance = 5 * dashLength;
export const chargerRange = 3 * dashLength;
const approachSpeed = 3.3;
const chargeSpeed = 22;
const trackSeconds = 0.45;
const lockSeconds = 0.35;
const recoverSeconds = 0.9;
const wallStunSeconds = 1.2;
const chargerHp = 120;
const chargeDamage = 20;
const slowSpeedMultiplier = 0.6;
const chargerRadius = 0.89;
const roundoff = 1e-8;

type ChargerPhase =
  | { kind: 'idle'; began: number; until: number }
  | { kind: 'approach' | 'defeated'; began: number }
  | { kind: 'windup' | 'locked' | 'recovering' | 'stunned'; began: number; until: number }
  | { kind: 'charging'; began: number; remaining: number; attackId: string; hits: AttackHits };

export interface ChargerEntity extends GameEntity {
  readonly kind: 'charger';
  phase: ChargerPhase;
  lastSeen: GroundPoint | null;
  flashUntil: number;
}

export interface ChargerSpawn {
  readonly id: string;
  readonly position: GroundPoint;
  readonly facing?: number;
  readonly startDelaySeconds?: number;
}

const encounterSpawn: ChargerSpawn = { id: 'charger-1', position: { x: 0, z: -5.5 } };
const encounterLayout: readonly ObstacleEntity[] = [
  { id: 'charger-barrier', kind: 'obstacle', position: { x: 0, z: 1.9 }, facing: 0,
    radius: 1.67, halfExtents: { x: 1.65, z: 0.26 }, breakable: true },
  { id: 'charger-wall', kind: 'obstacle', position: { x: 0, z: 5.2 }, facing: 0,
    radius: 2.83, halfExtents: { x: 2.8, z: 0.4 }, breakable: false },
];

export const chargerEncounterObstacles = createObstaclesModule(encounterLayout);

export function getCharger(state: GameState, id = encounterSpawn.id): ChargerEntity | undefined {
  const entity = state.entities.get(id);
  return entity?.kind === 'charger' ? entity as ChargerEntity : undefined;
}

function distance(from: GroundPoint, to: GroundPoint) {
  return Math.hypot(to.x - from.x, to.z - from.z);
}

function face(charger: ChargerEntity, point: GroundPoint) {
  if (distance(charger.position, point) > roundoff) {
    charger.facing = Math.atan2(point.x - charger.position.x, point.z - charger.position.z);
  }
}

function insideArena(point: GroundPoint, radius: number) {
  return Math.abs(point.x) <= arenaConfig.halfWidth - radius && Math.abs(point.z) <= arenaConfig.halfDepth - radius;
}

function approachPoint(charger: ChargerEntity, goal: GroundPoint, obstacles: readonly ObstacleEntity[]) {
  const from = charger.position;
  const blocked = firstObstacleContact(from, goal, charger.radius, obstacles);
  if (!blocked) return goal;

  const { obstacle } = blocked;
  const half = obstacle.halfExtents ?? { x: obstacle.radius, z: obstacle.radius };
  const margin = charger.radius + 0.24;
  let waypoint: GroundPoint | undefined;
  let best = Infinity;
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      const corner = {
        x: obstacle.position.x + x * (half.x + margin),
        z: obstacle.position.z + z * (half.z + margin),
      };
      const toCorner = distance(from, corner);
      if (toCorner < 0.08 || !insideArena(corner, charger.radius) ||
          firstObstacleContact(from, corner, charger.radius, obstacles)) continue;
      // Prefer a corner that opens a straight route around the blocking obstacle.
      const obstructed = sweepObstacle(corner, goal, charger.radius, obstacle) !== undefined;
      const score = toCorner + distance(corner, goal) + (obstructed ? 2 * Math.min(half.x, half.z) : 0);
      if (score < best) {
        waypoint = corner;
        best = score;
      }
    }
  }
  return waypoint ?? goal;
}

function advanceToward(charger: ChargerEntity, goal: GroundPoint, obstacles: readonly ObstacleEntity[], travel: number) {
  const waypoint = approachPoint(charger, goal, obstacles);
  face(charger, waypoint);
  const left = distance(charger.position, waypoint);
  if (left <= roundoff) return;
  const next = pointAlong(charger.position, waypoint, Math.min(1, travel / left));
  charger.position = moveAgainstObstacles(charger.position, next, charger.radius, obstacles);
}

function timedPhase(charger: ChargerEntity, kind: 'windup' | 'locked' | 'recovering' | 'stunned',
  now: number, seconds: number) {
  charger.phase = { kind, began: now, until: now + seconds };
}

function charge(charger: ChargerEntity, player: GameEntity, travel: number, context: GameContext) {
  const phase = charger.phase;
  if (phase.kind !== 'charging') return;

  const { state } = context;
  const from = charger.position;
  const dx = Math.sin(charger.facing);
  const dz = Math.cos(charger.facing);
  const limitX = arenaConfig.halfWidth - charger.radius;
  const limitZ = arenaConfig.halfDepth - charger.radius;
  const xEdge = Math.abs(dx) > roundoff ? (Math.sign(dx) * limitX - from.x) / dx : Infinity;
  const zEdge = Math.abs(dz) > roundoff ? (Math.sign(dz) * limitZ - from.z) / dz : Infinity;
  const run = Math.min(phase.remaining, travel);
  const allowed = Math.max(0, Math.min(run, xEdge, zEdge));
  const to = { x: from.x + dx * allowed, z: from.z + dz * allowed };
  const obstacles = getObstacles(state);
  const wall = firstObstacleContact(from, to, charger.radius, obstacles.filter((obstacle) => !obstacle.breakable));
  for (const obstacle of obstacles) {
    if (!obstacle.breakable) continue;
    const contact = sweepObstacle(from, to, charger.radius, obstacle);
    if (contact !== undefined && (!wall || contact < wall.fraction)) state.entities.delete(obstacle.id);
  }

  // Leave a small gap so the next approach step can leave the contact surface.
  charger.position = wall ? moveAgainstObstacles(from, to, charger.radius, [wall.obstacle]) : to;
  resolveAttackHit({
    id: phase.attackId, sourceId: charger.id, damage: chargeDamage, impact: 'heavy',
    area: { shape: 'capsule', from, to: charger.position, radius: charger.radius },
  }, player, phase.hits, context);

  phase.remaining -= allowed;
  if (wall) timedPhase(charger, 'stunned', state.timeSeconds, wallStunSeconds);
  else if (phase.remaining <= roundoff || allowed + roundoff < run) {
    timedPhase(charger, 'recovering', state.timeSeconds, recoverSeconds);
  }
}

function stepCharger(charger: ChargerEntity, player: GameEntity, dt: number, context: GameContext) {
  const phase = charger.phase;
  const now = context.state.timeSeconds;
  const pace = (charger.slowUntil ?? 0) > now ? slowSpeedMultiplier : 1;
  switch (phase.kind) {
    case 'idle':
      if (now + roundoff < phase.until) return;
      break;
    case 'defeated':
      return;
    case 'charging':
      charge(charger, player, chargeSpeed * pace * dt, context);
      return;
    case 'recovering':
    case 'stunned':
      if (now + roundoff >= phase.until) charger.phase = { kind: 'approach', began: now };
      return;
    case 'locked':
      if (now + roundoff >= phase.until) {
        charger.phase = { kind: 'charging', began: now, remaining: chargerRange,
          attackId: `${charger.id}:charge:${context.state.tick}`, hits: new Map() };
        charge(charger, player, chargeSpeed * pace * dt, context);
      }
      return;
  }

  const gap = distance(charger.position, player.position);
  const obstacles = getObstacles(context.state);
  // Slatted barriers allow sight. Concrete blocks detection and targeting.
  const canSee = gap <= detectDistance && !firstObstacleContact(charger.position, player.position, 0,
    obstacles.filter((obstacle) => !obstacle.breakable));
  if (canSee) charger.lastSeen = player.position;
  if (phase.kind === 'windup') {
    if (!canSee) {
      charger.phase = { kind: 'approach', began: now };
      return;
    }
    face(charger, player.position);
    if (now + roundoff >= phase.until) timedPhase(charger, 'locked', now, lockSeconds);
  } else if (canSee && gap <= chargerRange) {
    face(charger, player.position);
    timedPhase(charger, 'windup', now, trackSeconds);
  } else if (charger.lastSeen) {
    if (phase.kind === 'idle') charger.phase = { kind: 'approach', began: now };
    advanceToward(charger, charger.lastSeen, obstacles, approachSpeed * pace * dt);
  }
}

// lastSeen lets a wave charger approach even when concrete hides Keneji at spawn.
export function spawnCharger(state: GameState, { id, position, facing = 0, startDelaySeconds = 0 }: ChargerSpawn,
  lastSeen: GroundPoint | null = null): ChargerEntity {
  const now = state.timeSeconds;
  const charger: ChargerEntity = {
    id, kind: 'charger', position, facing, radius: chargerRadius,
    phase: { kind: 'idle', began: now, until: now + startDelaySeconds }, lastSeen, flashUntil: 0,
  };
  ensureCombatHealth(charger, chargerHp);
  state.entities.set(id, charger);
  return charger;
}

// Wave controllers pass spawnOnReset: false and call spawnCharger with ids from spawns.
export function createChargerModule(spawns: readonly ChargerSpawn[], { spawnOnReset = true } = {}): ArenaModule {
  const hits: AttackHits = new Map();
  return {
    simulation: {
      reset({ state }) {
        hits.clear();
        const player = getPlayer(state);
        if (player) ensureCombatHealth(player, playerMaxHp);
        if (spawnOnReset) for (const spawn of spawns) spawnCharger(state, spawn);
      },
      command(command, context) {
        if (command.type === 'attack-ended') {
          hits.delete(command.attackId);
          return;
        }
        const player = getPlayer(context.state);
        if (command.type !== 'attack' || command.attack.sourceId !== player?.id) return;

        const now = context.state.timeSeconds;
        for (const { id } of spawns) {
          const charger = getCharger(context.state, id);
          if (!charger || (command.attack.targetId !== undefined && command.attack.targetId !== id)) continue;
          const phase = charger.phase;
          const attack: Attack = phase.kind === 'charging' ? { ...command.attack, stunSeconds: 0 } : command.attack;
          const hit = resolveAttackHit(attack, charger, hits, context);
          if (!hit) continue;
          charger.flashUntil = now + 0.16;
          if (getCombatHealth(charger)?.hp === 0) {
            charger.phase = { kind: 'defeated', began: now };
          } else if (hit.stunSeconds > 0) {
            const until = Math.max(now + hit.stunSeconds, phase.kind === 'stunned' ? phase.until : 0);
            timedPhase(charger, 'stunned', now, until - now);
          }
        }
      },
      step(dt, context) {
        const player = getPlayer(context.state);
        if (!player || getCombatHealth(player)?.hp === 0) return;
        for (const { id } of spawns) {
          const charger = getCharger(context.state, id);
          if (charger) stepCharger(charger, player, dt, context);
        }
      },
    },
    views: { charger: (entity) => createChargerView(entity as ChargerEntity, chargerRange) },
  };
}

export const chargerEncounter = createChargerModule([encounterSpawn]);
