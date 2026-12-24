import type { Attack, GameContext, GameState, GroundPoint, HitArea } from '../game/contracts';
import { simulationConfig } from '../game/config';
import type { ArenaModule } from './extension';
import { canUsePrimary, getPlayer } from './player';
import type { PlayerEntity } from './player';

type ComboHit = 1 | 2 | 3;
type MeleeKind = ComboHit | 'dash-strike';

interface MeleeProfile extends Omit<Attack, 'id' | 'sourceId'> {
  readonly impactTick: number;
  readonly lastSampleTick: number;
  readonly durationTicks: number;
}

const firstHitDamage = 20;
const dashStrikeWindow = Math.round(0.25 / simulationConfig.stepSeconds);
const profiles: Readonly<Record<MeleeKind, MeleeProfile>> = {
  1: {
    area: { shape: 'capsule', from: { x: -0.85, z: 0.8 }, to: { x: 0.4, z: 1.28 }, radius: 0.43 },
    damage: firstHitDamage, impact: 'light', impactTick: 4, lastSampleTick: 8, durationTicks: 13,
  },
  2: {
    area: { shape: 'capsule', from: { x: 1.03, z: 0.75 }, to: { x: -0.6, z: 1.42 }, radius: 0.49 },
    damage: 25, impact: 'light', impactTick: 5, lastSampleTick: 10, durationTicks: 16,
  },
  3: {
    area: { shape: 'capsule', from: { x: 0, z: 0.52 }, to: { x: 0, z: 2.12 }, radius: 0.55 },
    damage: 35, impact: 'heavy', impactTick: 9, lastSampleTick: 17, durationTicks: 22,
  },
  'dash-strike': {
    area: { shape: 'circle', center: { x: 0, z: 0.92 }, radius: 1.4 },
    damage: firstHitDamage, impact: 'heavy', stunSeconds: 0.5,
    impactTick: 4, lastSampleTick: 10, durationTicks: 17,
  },
};

export interface ActiveMelee {
  readonly id: string;
  readonly kind: MeleeKind;
  readonly profile: MeleeProfile;
  readonly facing: number;
  readonly startTick: number;
}

interface PrimaryPress {
  tick: number;
  aim: GroundPoint | null;
}

interface MeleeState {
  active: ActiveMelee | null;
  nextHit: ComboHit;
  press: PrimaryPress | null;
  bufferedAim: { aim: GroundPoint | null } | null;
  dashEndedTick: number | null;
  dashStrikeSpent: boolean;
}

const combatBySimulation = new WeakMap<GameState, MeleeState>();
let attackSequence = 0;

function isDashStrikeWindow(player: PlayerEntity, combat: MeleeState, tick: number) {
  // Commands at the end tick run before the player publishes dash-ended.
  const dashEnd = player.dash.endTick ?? combat.dashEndedTick;
  return !combat.dashStrikeSpent && dashEnd !== null && tick >= dashEnd && tick < dashEnd + dashStrikeWindow;
}

export function isMeleeActive(state: GameState) {
  return !!combatBySimulation.get(state)?.active;
}

export function canStartDashStrike(state: GameState, player: PlayerEntity, tick = state.tick) {
  const combat = combatBySimulation.get(state);
  return !!combat && !combat.active && canUsePrimary(player, tick) && isDashStrikeWindow(player, combat, tick);
}

function startAttack(player: PlayerEntity, combat: MeleeState, aim: GroundPoint | null,
  tick: number, dashStrike = false) {
  const kind = dashStrike ? 'dash-strike' : combat.nextHit;
  const dx = aim ? aim.x - player.position.x : 0;
  const dz = aim ? aim.z - player.position.z : 0;
  const facing = dx !== 0 || dz !== 0 ? Math.atan2(dx, dz) : player.facing;
  combat.active = { id: `keneji-melee-${++attackSequence}`, kind, facing, startTick: tick, profile: profiles[kind] };
  if (kind === 3) player.dash.blocked = true;
  if (kind === 'dash-strike') combat.dashStrikeSpent = true;
  combat.nextHit = kind === 1 ? 2 : kind === 2 ? 3 : 1;
}

function endAttack(player: PlayerEntity, combat: MeleeState, context: GameContext) {
  const melee = combat.active;
  if (!melee) return;
  combat.active = null;
  if (melee.kind === 3) player.dash.blocked = false;
  context.dispatch({ type: 'attack-ended', attackId: melee.id });
}

function sampleAttack(player: PlayerEntity, melee: ActiveMelee, context: GameContext) {
  const { area, damage, impact, stunSeconds } = melee.profile;
  const { x, z } = player.position;
  const sin = Math.sin(melee.facing);
  const cos = Math.cos(melee.facing);
  const toWorld = (point: GroundPoint): GroundPoint => ({
    x: x + point.x * cos + point.z * sin,
    z: z - point.x * sin + point.z * cos,
  });
  const worldArea: HitArea = area.shape === 'circle'
    ? { ...area, center: toWorld(area.center) }
    : { ...area, from: toWorld(area.from), to: toWorld(area.to) };
  context.dispatch({
    type: 'attack',
    attack: { id: melee.id, sourceId: player.id, area: worldArea, damage, impact, stunSeconds },
  });
}

export const attacksModule: ArenaModule = {
  simulation: {
    reset({ state }) {
      combatBySimulation.set(state, {
        active: null, nextHit: 1, press: null, bufferedAim: null, dashEndedTick: null, dashStrikeSpent: false,
      });
    },
    command(command, { state }) {
      if (command.type !== 'primary') return;
      const player = getPlayer(state);
      const combat = combatBySimulation.get(state);
      if (!player || !combat) return;

      if (command.phase === 'pressed') {
        if (canUsePrimary(player, state.tick)) combat.press ??= { tick: state.tick, aim: command.aim };
        return;
      }

      const press = combat.press;
      combat.press = null;
      if (!press || command.phase !== 'released' || command.gesture !== 'tap' ||
          !canUsePrimary(player, state.tick)) return;
      const aim = command.aim ?? press.aim;
      if (combat.active) {
        combat.bufferedAim ??= { aim };
        return;
      }

      startAttack(player, combat, aim, state.tick, isDashStrikeWindow(player, combat, press.tick));
    },
    step(_dt, context) {
      const { state } = context;
      const player = getPlayer(state);
      const combat = combatBySimulation.get(state);
      // Dash marks the player immediately. Its event arrives after this step.
      if (!player || !combat || player.damageTakenMultiplier !== 1) return;
      if (player.hammerState !== 'held') {
        combat.press = null;
        player.melee = null;
        return;
      }
      const melee = combat.active;
      player.melee = melee;
      if (!melee) return;
      const elapsed = state.tick - melee.startTick;
      if (elapsed >= melee.profile.impactTick && elapsed <= melee.profile.lastSampleTick) {
        sampleAttack(player, melee, context);
      }
      if (elapsed + 1 < melee.profile.durationTicks) return;
      // The outgoing recovery pose wins the shared tick. Combat still chains on this tick.
      endAttack(player, combat, context);
      const buffered = combat.bufferedAim;
      combat.bufferedAim = null;
      if (buffered) startAttack(player, combat, buffered.aim, state.tick);
    },
    event(event, context) {
      const { state } = context;
      const player = getPlayer(state);
      const combat = combatBySimulation.get(state);
      if (!player || !combat) return;
      if (event.type === 'input-cancelled') {
        combat.press = null;
        combat.bufferedAim = null;
        return;
      }
      if (event.type === 'hit' && event.targetId === player.id && event.impact === 'heavy' &&
          player.damageTakenMultiplier === 1) {
        combat.press = null;
        combat.bufferedAim = null;
        combat.dashEndedTick = null;
        endAttack(player, combat, context);
        player.melee = null;
        return;
      }
      if (event.type !== 'dash-started' && event.type !== 'dash-ended') return;
      if (event.entityId !== player.id) return;
      if (event.type === 'dash-started') {
        combat.press = null;
        combat.bufferedAim = null;
        combat.dashEndedTick = null;
        combat.dashStrikeSpent = false;
        endAttack(player, combat, context);
        player.melee = null;
      } else {
        combat.dashEndedTick = state.tick;
      }
    },
  },
};
