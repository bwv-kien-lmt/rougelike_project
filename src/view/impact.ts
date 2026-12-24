import {
  DoubleSide, Group, Mesh, MeshBasicMaterial, OctahedronGeometry, RingGeometry, Shape, ShapeGeometry,
} from 'three';
import type { Attack, GameEntity, GameModule, GameState, GroundPoint } from '../game/contracts';
import type { SpecialLanding } from '../game/special';
import type { PlayerEntity } from '../modules/player';
import { impactContact, impactKind } from './impact-contact';
import type { ImpactKind } from './impact-contact';

type BurstKind = ImpactKind | 'landing';
const styles = {
  tap:           { color: 0xffbd84, seconds: 0.18, reach: 0.63, height: 0.32, sparks: 4, dust: 0, bolts: 0, rings: 0 },
  cleave:        { color: 0xff9f61, seconds: 0.32, reach: 1.56, height: 1.02, sparks: 8, dust: 5, bolts: 2, rings: 1 },
  'dash-strike':  { color: 0xe0a8ff, seconds: 0.35, reach: 1.57, height: 0.62, sparks: 6, dust: 3, bolts: 2, rings: 2 },
  special:       { color: 0x79f8ff, seconds: 0.29, reach: 1.12, height: 0.72, sparks: 5, dust: 1, bolts: 3, rings: 0 },
  landing:       { color: 0x7feeff, seconds: 0.42, reach: 2.02, height: 0.35, sparks: 7, dust: 5, bolts: 4, rings: 2 },
  electric:      { color: 0x64f5ff, seconds: 0.22, reach: 0.84, height: 0.32, sparks: 0, dust: 0, bolts: 3, rings: 0 },
  stun:          { color: 0xffe266, seconds: 0.23, reach: 0.54, height: 0.22, sparks: 0, dust: 0, bolts: 0, rings: 1 },
  hurt:          { color: 0xff706b, seconds: 0.25, reach: 0.95, height: 0.47, sparks: 5, dust: 0, bolts: 0, rings: 0 },
} satisfies Record<BurstKind, object>;

const burstCapacity = 16;
const hurtSeconds = 0.4;
export const combatMotion = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : undefined;
export const electricStatusColor = 0x72dae4;
const directHitByTarget = new WeakMap<Readonly<GameEntity>, boolean>();
const hurtByPlayer = new WeakMap<PlayerEntity, { start: number; damage: number }>();

export function showsDirectHit(target: Readonly<GameEntity>) {
  return directHitByTarget.get(target) === true;
}

export function playerHurt(player: PlayerEntity, time: number) {
  const hit = hurtByPlayer.get(player);
  if (!hit || time - hit.start >= hurtSeconds) return undefined;
  return { damage: hit.damage, fade: 1 - (time - hit.start) / hurtSeconds };
}

function boltShape() {
  const shape = new Shape();
  shape.moveTo(0, 0);
  shape.lineTo(0.39, 0.14);
  shape.lineTo(0.31, 0.02);
  shape.lineTo(0.76, 0.1);
  shape.lineTo(0.51, -0.07);
  shape.lineTo(1, -0.09);
  shape.lineTo(0.44, -0.15);
  shape.lineTo(0.57, 0);
  shape.lineTo(0.21, -0.066);
  shape.lineTo(0.27, 0.05);
  shape.closePath();
  return new ShapeGeometry(shape);
}

function ink(color = 0xffffff) {
  return new MeshBasicMaterial({ color, transparent: true, depthWrite: false, side: DoubleSide });
}

export function createCombatImpacts(reducedMotion: () => boolean) {
  const root = new Group();
  root.name = 'combat-impacts';
  const diamond = new OctahedronGeometry(1);
  const arc = new RingGeometry(0.89, 1, 16, 1, 0.13, 1.36);
  const bolt = boltShape();
  const pool = Array.from({ length: burstCapacity }, () => {
    const group = new Group();
    const tint = ink();
    const light = ink();
    const dustInk = ink(0xd7b698);
    const waveInk = ink();
    const shards = Array.from({ length: 8 }, (_, index) => new Mesh(diamond, index % 3 === 0 ? light : tint));
    const dust = Array.from({ length: 5 }, () => new Mesh(diamond, dustInk));
    const bolts = Array.from({ length: 4 }, () => new Mesh(bolt, tint));
    const rings = Array.from({ length: 8 }, (_, index) => {
      const segment = new Mesh(arc, waveInk);
      segment.rotation.set(-Math.PI / 2, 0, index * Math.PI / 2 + (index >= 4 ? 0.22 : 0), 'YXZ');
      return segment;
    });
    const flash = new Mesh(diamond, light);
    group.add(...shards, ...dust, ...bolts, ...rings, flash);
    group.visible = false;
    root.add(group);
    return {
      group, tint, light, dustInk, waveInk, shards, dust, bolts, rings, flash,
      start: -Infinity, kind: 'tap' as BurstKind, strength: 1,
    };
  });

  let next = 0;
  let attack: Attack | undefined;
  const seenLandings = new WeakSet<GameEntity>();
  function emit(kind: BurstKind, at: GroundPoint, yaw: number, height: number, time: number, strength = 1) {
    const burst = pool[next];
    next = (next + 1) % pool.length;
    burst.kind = kind;
    burst.group.name = kind;
    burst.strength = strength;
    burst.start = time;
    burst.group.position.set(at.x, height, at.z);
    burst.group.rotation.y = yaw;
    const { color } = styles[kind];
    burst.tint.color.setHex(color);
    burst.waveInk.color.setHex(color);
    burst.light.color.setHex(0xfff3db).lerp(burst.tint.color, 0.26);
  }

  function clear(player?: PlayerEntity) {
    if (player) hurtByPlayer.delete(player);
    attack = undefined;
    next = 0;
    for (const burst of pool) {
      burst.start = -Infinity;
      burst.group.visible = false;
    }
  }

  const observer: GameModule = {
    reset() { clear(); },
    // This observer runs before damage receivers. Hit events arrive synchronously from the receiver.
    command(command) {
      attack = command.type === 'attack' ? command.attack : undefined;
    },
    step() {
      attack = undefined;
    },
    event(event, { state }) {
      if (event.type !== 'hit') return;
      const target = state.entities.get(event.targetId);
      if (!target) return;
      const source = state.entities.get(event.sourceId);
      const melee = source?.kind === 'player' ? (source as PlayerEntity).melee : undefined;
      const kind = impactKind(event, target, melee);
      directHitByTarget.set(target, !!kind && kind !== 'electric' && kind !== 'stun');
      if (!kind) return;
      const sample = attack?.id === event.attackId && attack.sourceId === event.sourceId ? attack : undefined;
      const incoming = state.entities.get(event.attackId)?.position ?? source?.position;
      const contact = impactContact(target, sample, incoming);
      const height = kind === 'stun' ? 0.08 : kind === 'electric' ? 0.65 : target.kind === 'target' ? 0.94 : target.kind === 'boss' ? 1.18 : 0.62;
      const strength = kind === 'electric' || kind === 'stun' ? 1 : 0.63 + 0.37 * Math.min(1, event.damage / 20);
      emit(kind, contact, contact.yaw, height, state.timeSeconds, strength);
      if (kind === 'hurt') {
        hurtByPlayer.set(target as PlayerEntity, { start: state.timeSeconds, damage: event.damage });
      }
    },
  };

  function update({ entities, timeSeconds }: GameState) {
    // A landing can miss every target and still touch the floor. It gets a ground effect of its own.
    for (const entity of entities.values()) {
      if (entity.kind !== 'special-landing' || seenLandings.has(entity)) continue;
      const landing = entity as SpecialLanding;
      seenLandings.add(landing);
      emit('landing', landing.position, landing.facing, 0, landing.createdAt);
    }
    const still = reducedMotion();
    for (const burst of pool) {
      const { group, kind, start, strength, tint, light, dustInk, waveInk, flash, rings, shards, bolts, dust } = burst;
      const style = styles[kind];
      const age = (timeSeconds - start) / style.seconds;
      group.visible = age >= 0 && age < 1;
      if (!group.visible) continue;
      const fade = 1 - age;
      const travel = still ? 0.24 : 1 - fade ** 3;
      const reach = style.reach * strength;
      const height = group.position.y;
      tint.opacity = 0.92 * fade;
      light.opacity = 0.95 * fade;
      dustInk.opacity = 0.34 * fade ** 1.5;
      waveInk.opacity = (kind === 'landing' ? 0.56 : 0.79) * fade;

      flash.visible = kind !== 'landing' && kind !== 'stun' && kind !== 'electric';
      flash.scale.set(0.21, kind === 'cleave' ? 0.57 : 0.28, 0.18).multiplyScalar(strength * (0.46 + 0.54 * fade));
      flash.rotation.z = kind === 'cleave' ? -0.26 : 0.34;
      for (const [index, ring] of rings.entries()) {
        ring.visible = index < style.rings * 4;
        const radius = (0.36 + travel * reach) * (index < 4 ? 1 : 0.68);
        ring.position.set(0, 0.07 - height + index * 0.001, 0);
        ring.scale.set(radius * (kind === 'cleave' ? 0.61 : 1), radius, 1);
      }
      for (const [index, shard] of shards.entries()) {
        shard.visible = index < (still ? Math.min(3, style.sparks) : style.sparks);
        if (!shard.visible) continue;
        const yaw = kind === 'cleave' ? (index - 3.5) * 0.37 : index * 2.4;
        const range = reach * travel * (0.45 + index % 3 * 0.23);
        const lift = style.height * Math.sin(travel * Math.PI * 0.86) * (0.57 + index % 4 * 0.12);
        shard.position.set(Math.sin(yaw) * range, lift - travel * height * 0.3, Math.cos(yaw) * range);
        shard.rotation.set(0.75, yaw, -0.52 + index % 3 * 0.44, 'YXZ');
        shard.scale.set(0.057, (kind === 'cleave' ? 0.34 : 0.23) * strength, 0.049).multiplyScalar(0.4 + fade * 0.6);
      }
      for (const [index, particle] of dust.entries()) {
        particle.visible = !still && index < style.dust;
        if (!particle.visible) continue;
        const yaw = index * 2.4 + 0.6;
        const range = reach * (0.25 + 0.49 * travel) * (0.67 + index % 3 * 0.17);
        particle.position.set(Math.sin(yaw) * range, 0.11 + Math.sin(travel * Math.PI) * 0.18 - height, Math.cos(yaw) * range);
        particle.rotation.y = yaw + age;
        particle.scale.set(0.32, 0.16, 0.27).multiplyScalar(0.43 + travel * 0.75);
      }
      for (const [index, fork] of bolts.entries()) {
        fork.visible = index < style.bolts;
        if (!fork.visible) continue;
        const yaw = kind === 'cleave' ? -Math.PI / 2 + (index === 0 ? -0.46 : 0.55)
          : index * (Math.PI * 2 / style.bolts) + 0.56;
        const ground = kind === 'landing' || kind === 'dash-strike' || kind === 'cleave';
        const offset = kind === 'landing' ? 0.44 + travel * 0.21 : 0;
        fork.rotation.set(ground ? -Math.PI / 2 : 0, yaw, ground ? 0 : (index - 1) * 0.97, 'YXZ');
        fork.position.set(Math.cos(yaw) * offset, ground ? 0.1 - height : 0.19, -Math.sin(yaw) * offset);
        const length = reach * (0.57 + 0.43 * travel) * (0.82 + index % 2 * 0.18);
        fork.scale.set(length, length * (kind === 'landing' ? 1.45 : 1), 1);
      }
    }

  }

  return { root, observer, update, clear };
}
