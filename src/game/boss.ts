import { attackOverlaps, ensureCombatHealth, getCombatHealth, playerMaxHp, resolveAttackHit } from './combat';
import type { AttackHits } from './combat';
import { arenaConfig } from './config';
import type { Attack, GameContext, GameEntity, GameModule, GameState, GroundPoint, HitArea } from './contracts';

export const bossId = 'varkha';
export const bossName = 'Varkha, Mẫu Chúa Khe Nứt';
export const bossMaxHp = 1650;
export const bossBreakRatio = 0.5;

export type BossAttack = 'charge' | 'fissures' | 'quake';
export type BossPhase = 1 | 2;
export type BossStage = 'approach' | 'windup' | 'locked' | 'striking' | 'recovery' |
  'staggered' | 'breaking' | 'defeated';
export type BossResult = 'fighting' | 'victory' | 'defeat';

export type BossArea = HitArea | {
  readonly shape: 'annulus';
  readonly center: GroundPoint;
  readonly innerRadius: number;
  readonly radius: number;
};

// World-space metres (XZ). Active areas are exactly the samples used for damage.
export interface BossTelegraph {
  readonly id: string;
  readonly area: BossArea;
  readonly attack: BossAttack;
  readonly state: 'interruptible' | 'warning' | 'active';
  readonly startsAt: number;
  readonly endsAt: number;
  readonly resolvesAt: number;
}

export interface BossPose {
  readonly phase: BossPhase;
  readonly stage: BossStage;
  readonly attack: BossAttack | null;
  readonly direction: GroundPoint;
  readonly stageStartedAt: number;
  readonly stageEndsAt: number;
  readonly attackStartedAt: number | null;
  readonly hurtUntil: number;
  readonly electrifiedUntil: number;
  readonly moving: boolean;
  readonly interruptible: boolean;
  readonly guarded: boolean;
  readonly exposedCore: boolean;
}

export interface BossEntity extends GameEntity {
  readonly kind: 'boss';
  pose: BossPose;
  telegraphs: readonly BossTelegraph[];
}

interface Strike {
  id: string;
  area: HitArea;
  shownAt: number;
  impactAt: number;
  endsAt: number;
  damage: number;
}

interface Cast {
  attack: BossAttack;
  start: number;
  impact: number;
  activeEnd: number;
  end: number;
  id: string;
  origin: GroundPoint;
  direction: GroundPoint;
  destination: GroundPoint | null;
  strikes: Strike[];
  nextFissureAt: number;
}

const attackOrder: readonly BossAttack[] = ['charge', 'fissures', 'quake'];
const bossStart = { x: 0, z: -5.2 };
const chargeRadius = 1.02;
const bossInset = 1.45;
const quakeInner = 2.35;
const quakeReach = 6.55;
const quakeWidth = 0.65;
const quakeTravel = 0.76;
const shellThrowMultiplier = 0.5;
const hammerHitCapacity = 2;
const hammerHitRechargeSeconds = 0.32;
const epsilon = 1e-8;
const up = { x: 0, z: 1 };

export function getBoss(state: GameState): BossEntity | undefined {
  const entity = state.entities.get(bossId);
  return entity?.kind === 'boss' ? entity as BossEntity : undefined;
}

export function getBossPose(boss: BossEntity): BossPose {
  return boss.pose;
}

function unit(from: GroundPoint, to: GroundPoint, fallback: GroundPoint): GroundPoint {
  const x = to.x - from.x;
  const z = to.z - from.z;
  const length = Math.hypot(x, z);
  return length > epsilon ? { x: x / length, z: z / length } : fallback;
}

function along(from: GroundPoint, direction: GroundPoint, distance: number): GroundPoint {
  return { x: from.x + direction.x * distance, z: from.z + direction.z * distance };
}

// Stop along the ray when it meets an inset edge. Clamping each axis would bend the charge.
function boundedDistance(from: GroundPoint, direction: GroundPoint, distance: number) {
  const x = arenaConfig.halfWidth - bossInset;
  const z = arenaConfig.halfDepth - bossInset;
  const toEdge = (start: number, component: number, limit: number) =>
    Math.abs(component) < epsilon ? Infinity : ((component > 0 ? limit : -limit) - start) / component;
  return Math.max(0, Math.min(distance, toEdge(from.x, direction.x, x), toEdge(from.z, direction.z, z)));
}

function clampToArena(point: GroundPoint): GroundPoint {
  const x = arenaConfig.halfWidth - bossInset;
  const z = arenaConfig.halfDepth - bossInset;
  return { x: Math.max(-x, Math.min(x, point.x)), z: Math.max(-z, Math.min(z, point.z)) };
}

function chargeLockSeconds(phase: BossPhase) {
  return phase === 2 ? 0.46 : 0.54;
}

export function bossAreaOverlaps(area: BossArea, position: GroundPoint, radius: number) {
  if (area.shape !== 'annulus') return attackOverlaps(area, { position, radius });
  const distance = Math.hypot(position.x - area.center.x, position.z - area.center.z);
  return distance + radius + epsilon >= area.innerRadius && distance - radius - epsilon <= area.radius;
}

export function createBossSimulation(findPlayer: (state: GameState) => GameEntity | undefined) {
  let enemy: BossEntity;
  let result: BossResult = 'fighting';
  let cast: Cast | null = null;
  let order = 0;
  let serial = 0;
  let nextAt = 0;
  let hammerHitBudget = hammerHitCapacity;
  let hammerBudgetAt = 0;
  const hits: AttackHits = new Map();
  const outgoing: AttackHits = new Map();

  function stage(kind: BossStage, now: number, end: number, changes: Partial<BossPose> = {}) {
    const previous = enemy.pose;
    enemy.pose = {
      ...previous, ...changes, stage: kind,
      stageStartedAt: previous.stage === kind ? previous.stageStartedAt : now,
      stageEndsAt: end,
      interruptible: kind === 'windup' && cast?.attack === 'charge',
      guarded: kind === 'locked' || kind === 'striking' || (kind === 'windup' && cast?.attack !== 'charge'),
    };
  }

  function cancelCast() {
    cast = null;
    outgoing.clear();
    enemy.telegraphs = [];
    enemy.pose = { ...enemy.pose, attack: null, attackStartedAt: null, exposedCore: false, moving: false };
  }

  function finish(winner: BossResult, now: number) {
    result = winner;
    cancelCast();
    stage(winner === 'victory' ? 'defeated' : 'approach', now, now);
  }

  function face(direction: GroundPoint) {
    enemy.facing = Math.atan2(direction.x, direction.z);
    enemy.pose = { ...enemy.pose, direction };
  }

  function begin(attack: BossAttack, now: number) {
    const phaseTwo = enemy.pose.phase === 2;
    const windup = attack === 'charge' ? (phaseTwo ? 0.69 : 0.79) : attack === 'quake'
      ? (phaseTwo ? 0.84 : 1.03) : (phaseTwo ? 0.74 : 0.83);
    const impact = now + windup;
    const activeEnd = impact + (attack === 'charge' ? (phaseTwo ? 0.27 : 0.34) :
      attack === 'quake' ? quakeTravel + 0.11 : (phaseTwo ? 1.57 : 1.37));
    const end = activeEnd + (attack === 'quake' ? (phaseTwo ? 1.62 : 1.93) : phaseTwo ? 0.63 : 0.86);
    cast = {
      attack, start: now, impact, activeEnd, end, id: `varkha-${++serial}`,
      origin: enemy.position, direction: enemy.pose.direction, destination: null, strikes: [],
      nextFissureAt: now,
    };
    stage('windup', now, attack === 'charge' ? impact - chargeLockSeconds(enemy.pose.phase) : impact,
      { attack, attackStartedAt: now, moving: false });
  }

  function hitPlayer(id: string, area: BossArea, damage: number, player: GameEntity, context: GameContext,
    impact: Attack['impact'] = 'heavy') {
    if (area.shape === 'annulus' && !bossAreaOverlaps(area, player.position, player.radius)) return;
    const hitArea: HitArea = area.shape === 'annulus'
      ? { shape: 'circle', center: area.center, radius: area.radius } : area;
    resolveAttackHit({
      id, sourceId: enemy.id, targetId: player.id, area: hitArea, damage, impact,
    }, player, outgoing, context);
  }

  function charge(plan: Cast, player: GameEntity, now: number): BossTelegraph[] {
    const phaseTwo = enemy.pose.phase === 2;
    const lockAt = plan.impact - chargeLockSeconds(enemy.pose.phase);
    if (!plan.destination) {
      plan.direction = unit(plan.origin, player.position, plan.direction);
      face(plan.direction);
      const distance = Math.hypot(player.position.x - plan.origin.x, player.position.z - plan.origin.z);
      const reach = boundedDistance(plan.origin, plan.direction, Math.max(3.4, Math.min(7.6, distance + 1.25)));
      const end = along(plan.origin, plan.direction, reach);
      if (now + epsilon >= lockAt) {
        plan.destination = end;
        if (phaseTwo) {
          const impactAt = plan.activeEnd + 0.95;
          plan.strikes.push({
            id: `${plan.id}-echo`, area: { shape: 'circle', center: end, radius: 2.05 }, damage: 17,
            shownAt: plan.activeEnd, impactAt, endsAt: impactAt + 0.10,
          });
          plan.end = impactAt + 0.64;
        }
      }
      if (!plan.destination) return [{
        id: plan.id, area: { shape: 'capsule', from: plan.origin, to: end, radius: chargeRadius },
        attack: plan.attack, state: 'interruptible', startsAt: plan.start, endsAt: lockAt, resolvesAt: plan.impact,
      }];
    }
    if (now < plan.impact - epsilon) {
      stage('locked', now, plan.impact);
      return [{
        id: plan.id, area: { shape: 'capsule', from: plan.origin, to: plan.destination, radius: chargeRadius },
        attack: plan.attack, state: 'warning', startsAt: lockAt, endsAt: plan.impact, resolvesAt: plan.impact,
      }];
    }
    return [];
  }

  function fissures(plan: Cast, player: GameEntity, now: number) {
    const phaseTwo = enemy.pose.phase === 2;
    const index = plan.strikes.length;
    if (now + epsilon >= plan.nextFissureAt && index < (phaseTwo ? 4 : 3)) {
      const interval = phaseTwo ? 0.48 : 0.61;
      const impactAt = plan.impact + index * interval;
      const center = player.position;
      plan.strikes.push({
        id: `${plan.id}-${index}`, area: { shape: 'circle', center, radius: phaseTwo ? 1.47 : 1.38 },
        shownAt: now, impactAt, endsAt: impactAt + 0.11, damage: phaseTwo ? 16 : 14,
      });
      face(unit(enemy.position, center, plan.direction));
      plan.nextFissureAt = plan.start + (index + 1) * interval;
    }
    if (now >= plan.impact - epsilon && now < plan.activeEnd + epsilon) stage('striking', now, plan.activeEnd);
  }

  function shockwave(plan: Cast, now: number): BossTelegraph[] {
    if (now < plan.impact - epsilon) return [
      {
        id: `${plan.id}-sweep`, area: { shape: 'annulus', center: plan.origin, innerRadius: quakeInner, radius: quakeReach },
        attack: plan.attack, state: 'warning', startsAt: plan.start, endsAt: plan.impact, resolvesAt: plan.impact,
      },
      {
        id: plan.id, area: { shape: 'circle', center: plan.origin, radius: quakeInner },
        attack: plan.attack, state: 'warning', startsAt: plan.start, endsAt: plan.impact, resolvesAt: plan.impact,
      },
    ];
    if (now >= plan.activeEnd - epsilon) return [];
    stage('striking', now, plan.activeEnd);
    const elapsed = now - plan.impact;
    const innerRadius = quakeInner + Math.max(0, (elapsed - 0.11) / quakeTravel) * (quakeReach - quakeInner);
    return [{
      id: plan.id,
      area: elapsed < 0.11 ? { shape: 'circle', center: plan.origin, radius: quakeInner } : {
        shape: 'annulus', center: plan.origin, innerRadius,
        radius: Math.min(quakeReach, innerRadius + quakeWidth),
      },
      attack: plan.attack, state: 'active', startsAt: plan.impact, endsAt: plan.activeEnd, resolvesAt: plan.impact,
    }];
  }

  function updateCast(plan: Cast, player: GameEntity, dt: number, context: GameContext) {
    const now = context.state.timeSeconds;
    let telegraphs: BossTelegraph[] = [];
    if (plan.attack === 'charge') {
      telegraphs = charge(plan, player, now);
      if (plan.destination && now >= plan.impact - epsilon && now <= plan.activeEnd + dt + epsilon &&
          (now <= plan.activeEnd + epsilon || enemy.position !== plan.destination)) {
        stage('striking', now, plan.activeEnd);
        const from = enemy.position;
        const distance = Math.hypot(plan.destination.x - plan.origin.x, plan.destination.z - plan.origin.z);
        const progress = Math.max(0, Math.min(1, (now - plan.impact) / (plan.activeEnd - plan.impact)));
        enemy.position = progress === 1 ? plan.destination : along(plan.origin, plan.direction, progress * distance);
        const area: HitArea = { shape: 'capsule', from, to: enemy.position, radius: chargeRadius };
        hitPlayer(plan.id, area, enemy.pose.phase === 2 ? 25 : 22, player, context);
        telegraphs.push({
          id: plan.id, area, attack: plan.attack, state: 'active',
          startsAt: plan.impact, endsAt: plan.activeEnd, resolvesAt: plan.impact,
        });
        if (progress < 1) telegraphs.push({
          id: `${plan.id}-path`,
          area: { shape: 'capsule', from: enemy.position, to: plan.destination, radius: chargeRadius },
          attack: plan.attack, state: 'warning', startsAt: plan.impact, endsAt: plan.activeEnd, resolvesAt: plan.activeEnd,
        });
      } else if (plan.destination && now >= plan.activeEnd) {
        enemy.position = plan.destination;
        outgoing.delete(plan.id);
      }
    } else if (plan.attack === 'fissures') {
      fissures(plan, player, now);
    } else {
      telegraphs = shockwave(plan, now);
      if (telegraphs[0]?.state === 'active') {
        hitPlayer(plan.id, telegraphs[0].area, enemy.pose.phase === 2 ? 24 : 21, player, context);
      }
    }

    for (const strike of plan.strikes) {
      if (now + epsilon < strike.shownAt) continue;
      if (now >= strike.endsAt - epsilon) {
        outgoing.delete(strike.id);
        continue;
      }
      const active = now >= strike.impactAt - epsilon;
      if (active) hitPlayer(strike.id, strike.area, strike.damage, player, context,
        plan.attack === 'fissures' ? 'light' : 'heavy');
      telegraphs.push({
        id: strike.id, area: strike.area, attack: plan.attack, state: active ? 'active' : 'warning',
        startsAt: strike.shownAt, endsAt: active ? strike.endsAt : strike.impactAt, resolvesAt: strike.impactAt,
      });
    }
    enemy.telegraphs = telegraphs;
    if (now < plan.activeEnd - epsilon) return;

    const echo = plan.attack === 'charge' && plan.strikes[0];
    if (echo && now >= echo.impactAt - epsilon && now < echo.endsAt - epsilon) {
      stage('striking', now, echo.endsAt);
    } else {
      stage('recovery', now, echo && now < echo.impactAt ? echo.impactAt : plan.end, { exposedCore: plan.attack === 'quake' });
    }
    if (now < plan.end - epsilon) return;
    cancelCast();
    nextAt = now + (enemy.pose.phase === 2 ? 0.43 : 0.62);
    stage('approach', now, nextAt);
  }

  const simulation: GameModule = {
    reset({ state }) {
      result = 'fighting';
      cast = null;
      order = serial = 0;
      nextAt = 0.95;
      hammerHitBudget = hammerHitCapacity;
      hammerBudgetAt = state.timeSeconds;
      hits.clear();
      outgoing.clear();
      const player = findPlayer(state);
      if (player) ensureCombatHealth(player, playerMaxHp);
      enemy = {
        id: bossId, kind: 'boss', position: bossStart, facing: 0, radius: 1.15, telegraphs: [],
        pose: {
          phase: 1, stage: 'approach', attack: null, direction: up, stageStartedAt: 0, stageEndsAt: nextAt,
          attackStartedAt: null, hurtUntil: 0, electrifiedUntil: 0, moving: false, interruptible: false,
          guarded: false, exposedCore: false,
        },
        get damageTakenMultiplier() {
          if (this.pose.exposedCore) return 1.5;
          if (this.pose.interruptible || this.pose.stage === 'staggered' || this.pose.stage === 'breaking') return 0.9;
          return this.pose.phase === 1 ? 0.55 : 0.65;
        },
      };
      ensureCombatHealth(enemy, bossMaxHp);
      state.entities.set(enemy.id, enemy);
    },
    command(command, context) {
      if (command.type === 'attack-ended') {
        hits.delete(command.attackId);
        return;
      }
      if (result !== 'fighting' || command.type !== 'attack') return;
      const { attack } = command;
      if (attack.targetId && attack.targetId !== enemy.id) return;
      const now = context.state.timeSeconds;
      const interruptible = enemy.pose.interruptible && now < enemy.pose.stageEndsAt - epsilon;
      const received = !interruptible && (attack.stunSeconds ?? 0) > 0 ? { ...attack, stunSeconds: 0 } : attack;

      // Two contacts cover both legs of a fresh throw. Refilling is independent of throw and recall speed.
      const thrown = attack.delivery === 'thrown-hammer';
      const available = Math.min(hammerHitCapacity, hammerHitBudget + (now - hammerBudgetAt) / hammerHitRechargeSeconds);
      const armor = thrown && !enemy.pose.exposedCore ? shellThrowMultiplier : 1;
      const damageScale = thrown && available < 1 - epsilon ? 0 : armor;
      const hit = resolveAttackHit(received, enemy, hits, context, damageScale);
      if (!hit) return;
      if (thrown && hit.damage > 0) {
        hammerHitBudget = Math.max(0, available - 1);
        hammerBudgetAt = now;
      }
      const health = getCombatHealth(enemy)!;
      if (health.hp === 0) {
        finish('victory', now);
        return;
      }
      if (hit.damage > 0) enemy.pose = { ...enemy.pose, hurtUntil: now + 0.18 };
      const breakHp = health.maxHp * bossBreakRatio;
      if (enemy.pose.phase === 1 && health.hp <= breakHp + epsilon) {
        health.hp = Math.min(health.hp, breakHp);
        cancelCast();
        order = 0;
        nextAt = now + 1;
        stage('breaking', now, nextAt, { phase: 2 });
      } else if (hit.stunSeconds > 0) {
        cancelCast();
        nextAt = now + Math.max(0.68, Math.min(1, hit.stunSeconds));
        stage('staggered', now, nextAt);
      }
    },
    step(dt, context) {
      if (result !== 'fighting') return;
      const { state } = context;
      const now = state.timeSeconds;
      const player = findPlayer(state);
      if (!player) return;
      if (getCombatHealth(player)?.hp === 0) {
        finish('defeat', now);
        return;
      }
      const electrifiedUntil = enemy.electrifiedUntil ?? 0;
      if (enemy.pose.electrifiedUntil !== electrifiedUntil) enemy.pose = { ...enemy.pose, electrifiedUntil };
      if (cast) {
        updateCast(cast, player, dt, context);
        if (getCombatHealth(player)?.hp === 0) finish('defeat', now);
        return;
      }
      if ((enemy.pose.stage === 'breaking' || enemy.pose.stage === 'staggered') && now < nextAt - epsilon) return;

      const attack = attackOrder[order % attackOrder.length];
      const distance = Math.hypot(player.position.x - enemy.position.x, player.position.z - enemy.position.z);
      const direction = unit(enemy.position, player.position, enemy.pose.direction);
      const preferredRange = attack === 'fissures' ? 4.25 : attack === 'charge' ? 4.0 : 2.35;
      // A fleeing player can still be pressured. All aim points stay inside the arena.
      const ready = now >= nextAt - epsilon;
      const maxPursuit = 2.05;
      face(direction);
      if (ready && (distance <= preferredRange || now >= nextAt + maxPursuit)) {
        order += 1;
        begin(attack, now);
        if (cast) updateCast(cast, player, dt, context);
        return;
      }
      const slowed = now < (enemy.slowUntil ?? 0);
      const speed = (enemy.pose.phase === 2 ? 5.2 : 4.5) * (slowed ? 0.73 : 1);
      const travel = Math.min(speed * dt, Math.max(0, distance - preferredRange + 0.04));
      const destination = clampToArena(along(enemy.position, direction, travel));
      const moving = Math.hypot(destination.x - enemy.position.x, destination.z - enemy.position.z) > epsilon;
      enemy.position = destination;
      stage('approach', now, Math.max(nextAt, now), { moving });
    },
  };

  return { simulation, result: () => result };
}
