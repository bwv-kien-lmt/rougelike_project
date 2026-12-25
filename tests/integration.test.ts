import assert from 'node:assert/strict';
import test from 'node:test';
import { Mesh } from 'three';
import { createBossSimulation, getBoss } from '../src/game/boss';
import type { BossEntity } from '../src/game/boss';
import { getCombatHealth } from '../src/game/combat';
import type { GameEvent, GroundPoint } from '../src/game/contracts';
import { getObstacles } from '../src/game/obstacles';
import { createSimulation } from '../src/game/simulation';
import { getSpecialAim, specialConfig } from '../src/game/special';
import { createArena } from '../src/modules/arena';
import { attacksModule } from '../src/modules/attacks';
import { hammerModule } from '../src/modules/hammer';
import { getPlayer, playerModule } from '../src/modules/player';
import { createSpecialModule } from '../src/modules/special';
import { getBossWarning, getWarning } from '../src/view/combat-hud';
import { createCombatImpacts, showsDirectHit } from '../src/view/impact';
import { createMjolnir } from '../src/view/keneji';
import { createSpecialPlayerEffects } from '../src/view/special';

const acrossFence = { x: 0, z: 7 };
const fenceLanding = { x: 0, z: 1.1899 };

function fenceFixture(start: GroundPoint) {
  const obstacles = createArena().modules.obstacles;
  const modules = [playerModule, obstacles, attacksModule, hammerModule, createSpecialModule()];
  const sim = createSimulation(modules.flatMap(({ simulation }) => simulation ?? []), false);
  sim.reset();
  const player = getPlayer(sim.state)!;
  player.position = start;
  obstacles.restore(sim.state);
  return { sim, player };
}

function holdAt(fixture: ReturnType<typeof fenceFixture>, aim: GroundPoint) {
  const { sim, player } = fixture;
  sim.setAim(aim);
  sim.dispatch({ type: 'primary', phase: 'pressed', aim });
  for (let i = 0; i < 12; i += 1) sim.step();
  assert.equal(player.primaryHeld, true);
  const effects = createSpecialPlayerEffects();
  effects.update(player, sim.state);
  const previewVisible = effects.root.children[0].visible;
  effects.dispose();
  return { status: getSpecialAim(player, sim.state.aim, getObstacles(sim.state)).status, previewVisible };
}

test('Lời nhắc giữ chuột trái dùng cùng quyết định với vòng đáp và cú lao', () => {
  // Đứng sát rào và ngắm qua rào: vòng đáp ẩn, HUD báo bị chặn và thả không mất năng lượng.
  const blocked = fenceFixture(fenceLanding);
  assert.deepEqual(holdAt(blocked, acrossFence), { status: 'blocked', previewVisible: false });
  blocked.sim.dispatch({ type: 'primary', phase: 'released', gesture: 'hold', aim: acrossFence });
  blocked.sim.step();
  assert.equal(blocked.player.specialFlight, null);
  assert.equal(blocked.player.energy, specialConfig.maxEnergy);

  // Đường bị cắt ngắn trước rào vẫn lao được.
  const clipped = fenceFixture({ x: 0, z: 0 });
  assert.deepEqual(holdAt(clipped, acrossFence), { status: 'ready', previewVisible: true });
  const trajectory = getSpecialAim(clipped.player, acrossFence, getObstacles(clipped.sim.state)).trajectory;
  assert.ok(trajectory && Math.abs(trajectory.destination.z - fenceLanding.z) < 1e-3);

  // Đường trống.
  const open = fenceFixture({ x: -6, z: -3 });
  assert.deepEqual(holdAt(open, { x: -2, z: -3 }), { status: 'ready', previewVisible: true });

  // Thiếu năng lượng và thiếu điểm ngắm được tách riêng.
  const empty = fenceFixture({ x: -6, z: -3 });
  empty.player.energy = specialConfig.cost - 1;
  assert.deepEqual(holdAt(empty, { x: -2, z: -3 }), { status: 'no-energy', previewVisible: false });
  const obstacles = getObstacles(open.sim.state);
  assert.equal(getSpecialAim(open.player, null, obstacles).status, 'no-aim');
  assert.equal(getSpecialAim(open.player, open.player.position, obstacles).status, 'no-aim');
});

function bossFixture() {
  const impacts = createCombatImpacts(() => false);
  const boss = createBossSimulation(getPlayer);
  const events: GameEvent[] = [];
  const sim = createSimulation([{ event: (event) => { events.push(event); } }, impacts.observer, playerModule.simulation!, attacksModule.simulation!,
    hammerModule.simulation!, createSpecialModule().simulation!, boss.simulation], false);
  sim.reset();
  const enemy = () => getBoss(sim.state)! as BossEntity;
  const visible = () => impacts.root.children.filter((burst) => burst.visible).map((burst) => burst.name);
  return { sim, enemy, impacts, visible, events };
}

test('HUD báo đòn theo vùng báo của Varkha thay vì báo chưa có đòn', () => {
  const { sim, enemy } = bossFixture();
  assert.equal(getWarning(sim.state), undefined);
  const seen = new Set<string>();
  for (let i = 0; i < 60 * 20; i += 1) {
    sim.step();
    const boss = enemy();
    const warning = getWarning(sim.state);
    const nonFissureCue = boss.pose.attack && boss.pose.attack !== 'fissures' &&
      ['windup', 'locked', 'striking'].includes(boss.pose.stage);
    if (boss.telegraphs.length || nonFissureCue) {
      assert.ok(warning, `Mất cảnh báo Varkha ở bước ${sim.state.tick}`);
      assert.deepEqual(warning, getBossWarning(boss));
      seen.add(warning.phase);
      if (boss.pose.interruptible) assert.match(warning.text, /Có thể ngắt|đà|giơ|sắp/);
    } else assert.equal(warning, undefined);
    // Keep Keneji alive so the cycle keeps running.
    getCombatHealth(getPlayer(sim.state))!.hp = 100;
  }
  assert.deepEqual([...seen].sort(), ['active', 'locked', 'preparing']);
});

for (const { phase, finalIndex, expiresAtTick } of [
  { phase: 1, finalIndex: 2, expiresAtTick: 345 },
  { phase: 2, finalIndex: 3, expiresAtTick: 392 },
]) {
  test(`HUD xóa cảnh báo khi vòng nứt cuối pha ${phase} vừa hết`, () => {
    const { sim, enemy, events } = bossFixture();
    const player = getPlayer(sim.state)!;
    const health = getCombatHealth(player)!;
    if (phase === 2) sim.dispatch({ type: 'attack', attack: {
      id: 'vo-giap-dau-tran', sourceId: player.id, targetId: enemy().id,
      area: { shape: 'circle', center: enemy().position, radius: 0 }, damage: 1500, impact: 'heavy',
    } });
    let finalId: string | undefined;
    const echoWarnings = new Set<string>();
    while (sim.state.tick < expiresAtTick - 1) {
      health.hp = health.maxHp;
      sim.step();
      const warning = getBossWarning(enemy());
      if (warning?.text.startsWith('Vòng nổ trễ')) echoWarnings.add(warning.text);
      const last = enemy().telegraphs.find((zone) =>
        zone.attack === 'fissures' && zone.id.endsWith(`-${finalIndex}`));
      if (!last) continue;
      finalId = last.id;
      assert.equal(warning?.text, enemy().telegraphs.some((zone) => zone.state === 'active')
        ? 'Vết nứt đang bùng' : 'Vết nứt sắp bùng');
    }
    assert.equal(enemy().pose.phase, phase);
    assert.ok(finalId);
    assert.ok(events.some((event) => event.type === 'hit' && event.attackId === finalId && event.targetId === player.id));
    assert.equal(enemy().telegraphs.find((zone) => zone.id === finalId)?.state, 'active');
    if (phase === 2) assert.deepEqual([...echoWarnings], ['Vòng nổ trễ sắp nổ', 'Vòng nổ trễ đang nổ']);
    sim.step();
    assert.equal(enemy().pose.stage, 'striking');
    assert.equal(enemy().pose.attack, 'fissures');
    assert.equal(enemy().telegraphs.length, 0);
    assert.equal(getBossWarning(enemy()), undefined);
  });
}

test('Varkha trúng đòn thường có hiệu ứng va chạm trên thân', () => {
  const { sim, enemy, impacts, visible } = bossFixture();
  const player = getPlayer(sim.state)!;
  const target = enemy();
  player.position = { x: target.position.x, z: target.position.z - target.radius - 0.9 };
  const aim = target.position;
  sim.dispatch({ type: 'primary', phase: 'pressed', aim });
  sim.dispatch({ type: 'primary', phase: 'released', gesture: 'tap', aim });
  let hit = false;
  for (let i = 0; i < 20 && !hit; i += 1) {
    sim.step();
    impacts.update(sim.state);
    hit = visible().includes('tap');
  }
  assert.ok(hit, 'Đòn đánh thường lên Varkha không phát hiệu ứng');
  assert.equal(showsDirectHit(target), true);
  const burst = impacts.root.children.find((child) => child.visible && child.name === 'tap')!;
  assert.ok(burst.position.y > 1, 'Hiệu ứng phải nằm trên thân Varkha thay vì sát mặt sân');
});

test('Mjölnir đang bay dùng tài nguyên chung, chỉ giải phóng sau khi mô hình cuối được dọn', () => {
  const held = createMjolnir();
  const thrown = createMjolnir();
  const [inHand] = held.root.children;
  const [inFlight] = thrown.root.children;
  assert.ok(inHand instanceof Mesh && inFlight instanceof Mesh);
  assert.notEqual(inHand, inFlight);
  assert.equal(inHand.geometry, inFlight.geometry);
  assert.equal(inHand.material, inFlight.material);
  assert.ok(!Array.isArray(inHand.material));
  let released = 0;
  inHand.geometry.addEventListener('dispose', () => { released++; });
  inHand.material.addEventListener('dispose', () => { released++; });
  thrown.dispose();
  thrown.dispose();
  assert.equal(released, 0);
  held.dispose();
  assert.equal(released, 2);
});
