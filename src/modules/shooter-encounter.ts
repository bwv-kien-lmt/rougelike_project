import { BoxGeometry, Group, Mesh, MeshStandardMaterial } from 'three';
import type { GameState, GroundPoint } from '../game/contracts';
import { createShooterSimulation, shooterMaxHp, spawnShooter } from '../game/shooter';
import type { Shooter } from '../game/shooter';
import { firstSolidCover } from '../game/shooter-collision';
import type { ProjectileCover } from '../game/shooter-collision';
import { createShooterProjectileView, createShooterView } from '../view/shooter';
import type { ArenaModule } from './extension';
import { getPlayer } from './player';

const playerMaxHp = 100;
const coverHalfExtents = { x: 1.12, z: 0.43 };

function createPreviewCoverView() {
  const root = new Group();
  const geometry = new BoxGeometry(1, 1, 1);
  const concrete = new MeshStandardMaterial({ color: 0x747c71, roughness: 0.95 });
  const steel = new MeshStandardMaterial({ color: 0x263f46, roughness: 0.61, metalness: 0.4 });
  const paint = new MeshStandardMaterial({ color: 0xf7b440, roughness: 0.76 });
  const width = coverHalfExtents.x * 2;
  const depth = coverHalfExtents.z * 2;

  function block(material: MeshStandardMaterial, x: number, y: number, z: number, w: number, h: number, d: number) {
    const mesh = new Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
  }

  block(concrete, 0, 0.52, 0, width, 1.04, depth);
  block(steel, 0, 1.09, 0, width, 0.1, depth);
  for (const side of [-1, 1]) {
    block(steel, side * 0.96, 0.55, 0, 0.21, 1.1, depth);
    block(steel, 0, 0.76, side * 0.429, 1.72, 0.22, 0.008);
    for (let stripe = -2; stripe <= 2; stripe += 1) {
      block(paint, stripe * 0.31, 0.76, side * 0.434, 0.16, 0.16, 0.006);
    }
  }
  return {
    root,
    dispose() {
      geometry.dispose();
      concrete.dispose();
      steel.dispose();
      paint.dispose();
    },
  };
}

function slideAlongPreviewCover(state: GameState, from: GroundPoint, to: GroundPoint, radius: number) {
  let position = from;
  for (const axis of ['x', 'z'] as const) {
    const delta = to[axis] - position[axis];
    if (delta === 0) continue;
    const next = { ...position, [axis]: to[axis] };
    const contact = firstSolidCover(state, position, next, radius).fraction;
    const fraction = Math.min(1, Math.max(0, contact - 0.001 / Math.abs(delta)));
    position = { ...position, [axis]: position[axis] + delta * fraction };
  }
  return position;
}

export function createShooterEncounter(): ArenaModule & { updateHud(state: GameState): void } {
  let playerHp = playerMaxHp;
  let lastPosition: GroundPoint | undefined;
  let shooter: Shooter;
  const combat = createShooterSimulation({
    getLivePlayer: (state) => playerHp > 0 ? getPlayer(state) : undefined,
    hitPlayer(context, player, hit) {
      // Preview HP lives here until the encounter uses the common player damage receiver.
      const damage = Math.min(playerHp, hit.damage * (player.damageTakenMultiplier ?? 1));
      if (damage <= 0) return;
      playerHp -= damage;
      context.emit({
        type: 'hit', attackId: hit.id, sourceId: hit.sourceId, targetId: player.id,
        damage, impact: hit.impact, stunSeconds: 0,
      });
      if (playerHp === 0) context.emit({ type: 'entity-defeated', entityId: player.id });
    },
  });

  document.title = 'Keneji · Gai Nhãn';
  document.querySelector<HTMLElement>('.wordmark p')!.textContent = 'Trận thử Gai Nhãn · Phase 1B';
  document.querySelector<HTMLElement>('.stage')!.setAttribute('aria-label', 'Trận thử Gai Nhãn 3D');
  const tip = document.querySelector<HTMLElement>('.tip')!;
  tip.querySelector('h3')!.textContent = 'Trận Gai Nhãn';
  tip.querySelector('p')!.textContent = 'Né ngang sau khi vệt ngắm chuyển đỏ. Nấp sau tường hoặc áp sát sau viên thứ ba.';
  const hpReadout = document.createElement('p');
  const phaseReadout = document.createElement('p');
  phaseReadout.setAttribute('role', 'status');
  tip.append(hpReadout, phaseReadout);

  return {
    simulation: {
      reset(context) {
        const { state } = context;
        playerHp = playerMaxHp;
        lastPosition = getPlayer(state)?.position;
        shooter = spawnShooter(state, 'gai-nhan', { x: 0, z: -8.5 });
        const cover: ProjectileCover = {
          id: 'shooter-preview-cover', kind: 'obstacle', position: { x: 1.55, z: -3.1 }, facing: 0,
          breakable: false, halfExtents: coverHalfExtents, radius: Math.hypot(coverHalfExtents.x, coverHalfExtents.z),
        };
        state.entities.set(cover.id, cover);
        combat.reset?.(context);
      },
      command: combat.command,
      step(dt, context) {
        const player = getPlayer(context.state);
        if (player && lastPosition) {
          player.position = playerHp > 0
            ? slideAlongPreviewCover(context.state, lastPosition, player.position, player.radius)
            : lastPosition;
          lastPosition = player.position;
        }
        combat.step?.(dt, context);
      },
    },
    views: { shooter: createShooterView, projectile: createShooterProjectileView, obstacle: createPreviewCoverView },
    updateHud(state) {
      const hp = `Keneji ${playerHp}/${playerMaxHp} HP · Gai Nhãn ${shooter.hp}/${shooterMaxHp} HP`;
      if (hpReadout.textContent !== hp) hpReadout.textContent = hp;
      const phaseLabels = {
        ready: 'Gai Nhãn đang dò vị trí', aiming: 'Gai Nhãn đang ngắm', locked: 'Đã khóa hướng bắn',
        volley: 'Đang bắn loạt ba viên', recovery: 'Gai Nhãn đang hồi thế',
      };
      let status = phaseLabels[shooter.phase];
      if (state.timeSeconds < shooter.stunUntil && shooter.phase !== 'volley') status = 'Gai Nhãn đang choáng';
      if (shooter.hp === 0) {
        const flightActive = Array.from(state.entities.values()).some((entity) => entity.kind === 'projectile');
        status = flightActive ? 'Gai Nhãn đã gục. Đạn còn trên sân.' : 'Đã hạ Gai Nhãn. Nhấn R để chơi lại.';
      }
      if (playerHp === 0) status = 'Keneji đã gục. Nhấn R để chơi lại.';
      if (phaseReadout.textContent !== status) phaseReadout.textContent = status;
    },
  };
}
