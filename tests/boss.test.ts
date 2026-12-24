import assert from 'node:assert/strict';
import test from 'node:test';
import { bossAreaOverlaps, bossMaxHp, createBossSimulation, getBoss } from '../src/game/boss';
import { getCombatHealth } from '../src/game/combat';
import type { Attack, GameEvent, GroundPoint } from '../src/game/contracts';
import { getElectricField } from '../src/game/hammer';
import { createSimulation } from '../src/game/simulation';
import { attacksModule } from '../src/modules/attacks';
import { hammerModule } from '../src/modules/hammer';
import { getPlayer, playerModule } from '../src/modules/player';
import { createSpecialModule } from '../src/modules/special';

const still = { x: 0, z: 0 };

function setup() {
  const boss = createBossSimulation(getPlayer);
  const events: GameEvent[] = [];
  const sim = createSimulation([
    playerModule.simulation!, attacksModule.simulation!, hammerModule.simulation!,
    createSpecialModule().simulation!, boss.simulation, { event: (event) => events.push(event) },
  ], false);
  sim.reset();
  const player = () => getPlayer(sim.state)!;
  const enemy = () => getBoss(sim.state)!;
  const hp = () => getCombatHealth(player())!.hp;
  const enemyHp = () => getCombatHealth(enemy())!.hp;
  const move = (direction: GroundPoint) => sim.dispatch({ type: 'move', direction });
  const throwHammer = (aim = enemy().position) => sim.dispatch({ type: 'secondary', aim });
  const step = (count = 1) => {
    for (let index = 0; index < count; index += 1) sim.step();
  };
  function until(condition: () => boolean, maxTicks = 720) {
    for (let index = 0; index < maxTicks && !condition(); index += 1) step();
    assert.ok(condition(), `Không đạt trạng thái cần kiểm tra ở bước ${sim.state.tick}`);
  }
  function tap(aim = enemy().position) {
    sim.dispatch({ type: 'primary', phase: 'pressed', aim });
    sim.dispatch({ type: 'primary', phase: 'released', gesture: 'tap', aim });
  }
  function sample(id: string, changes: Partial<Attack> = {}) {
    sim.dispatch({ type: 'attack', attack: {
      id, sourceId: player().id, targetId: enemy().id,
      area: { shape: 'circle', center: enemy().position, radius: 0 },
      impact: 'heavy', damage: 0, ...changes,
    } });
    step();
  }
  return { boss, sim, events, player, enemy, hp, enemyHp, move, throwHammer, step, until, tap, sample };
}

test('chạm ngưỡng 50% đúng một lần, dọn đòn cũ và dựng lại toàn bộ trận', () => {
  const match = setup();
  const { enemy, player, enemyHp, hp, until, sample, sim, step, throwHammer } = match;
  assert.equal(enemyHp(), bossMaxHp);
  assert.equal(hp(), 100);
  assert.equal(player().energy, 70);
  until(() => enemy().pose.stage === 'locked');
  assert.ok(enemy().telegraphs.length);
  sample('wrong-target', { targetId: 'khac', damage: 2000 });
  assert.equal(enemyHp(), bossMaxHp);
  sample('threshold', { damage: bossMaxHp / 2 / 0.55 });
  assert.equal(enemyHp(), bossMaxHp / 2);
  assert.equal(enemy().pose.phase, 2);
  assert.equal(enemy().pose.stage, 'breaking');
  assert.equal(enemy().telegraphs.length, 0);
  const transitionAt = enemy().pose.stageStartedAt;
  sample('threshold', { damage: 100 });
  assert.equal(enemyHp(), bossMaxHp / 2);
  sim.dispatch({ type: 'attack-ended', attackId: 'threshold' });
  sample('threshold', { damage: 10 });
  assert.equal(enemyHp(), bossMaxHp / 2 - 9);
  assert.equal(enemy().pose.stageStartedAt, transitionAt);
  throwHammer();
  step(35);
  const oldBoss = enemy();
  assert.notEqual(player().hammerState, 'held');
  sim.setPaused(true);
  const pausedTick = sim.state.tick;
  step(60);
  assert.equal(sim.state.tick, pausedTick);
  sim.reset();
  assert.notEqual(enemy(), oldBoss);
  assert.equal(enemyHp(), bossMaxHp);
  assert.equal(hp(), 100);
  assert.equal(player().energy, 70);
  assert.equal(player().hammerState, 'held');
  assert.equal(getElectricField(sim.state), undefined);
  assert.equal(enemy().pose.phase, 1);
  assert.equal(match.boss.result(), 'fighting');
});

test('húc khóa hướng và né ngang bằng lệnh di chuyển, đòn nặng chỉ trúng một lần', () => {
  const dodge = setup();
  dodge.until(() => dodge.enemy().pose.stage === 'locked');
  const { enemy, player } = dodge;
  const direction = enemy().pose.direction;
  const lane = enemy().telegraphs[0].area;
  assert.equal(lane.shape, 'capsule');
  assert.ok(bossAreaOverlaps(lane, player().position, player().radius));
  dodge.move({ x: direction.z, z: -direction.x });
  dodge.step(31);
  assert.deepEqual(enemy().pose.direction, direction);
  assert.ok(!bossAreaOverlaps(lane, player().position, player().radius));
  dodge.until(() => enemy().pose.stage === 'recovery');
  assert.equal(dodge.hp(), 100);

  const idle = setup();
  idle.until(() => idle.enemy().pose.stage === 'recovery');
  assert.equal(idle.hp(), 78);
  const hits = idle.events.filter((event) => event.type === 'hit' && event.sourceId === idle.enemy().id);
  assert.equal(hits.length, 1);
});

test('bãi điện ngắt đúng lúc, giáp khóa chặn choáng và mỗi bãi chỉ tác động một lần', () => {
  const match = setup();
  const { enemy, enemyHp, step, until, sample, events, throwHammer, sim } = match;
  step(50);
  throwHammer();
  until(() => enemy().pose.stage === 'staggered');
  const field = getElectricField(sim.state);
  assert.ok(field);
  assert.equal(field.contacts.get(enemy().id), 'inside');
  const fieldEvents = () => events.filter((event) => event.type === 'hit' && event.attackId.startsWith(field.id));
  assert.equal(fieldEvents().length, 1);
  const earlyHit = fieldEvents()[0];
  assert.ok(earlyHit.type === 'hit' && earlyHit.stunSeconds === 0.35);
  const interruptedAt = enemy().pose.stageStartedAt;
  step(12);
  assert.equal(enemy().pose.stageStartedAt, interruptedAt);
  const returnTo = enemy().position;
  enemy().position = { x: 11, z: -7 };
  step();
  assert.equal(field.contacts.get(enemy().id), 'exited');
  enemy().position = returnTo;
  step(2);
  assert.equal(fieldEvents().length, 1);

  const guarded = setup();
  guarded.until(() => guarded.enemy().pose.stage === 'locked');
  assert.equal(guarded.enemy().pose.guarded, true);
  guarded.sample('heavy-stun', { damage: 100, stunSeconds: 1 });
  assert.equal(guarded.enemyHp(), bossMaxHp - 55);
  assert.equal(guarded.enemy().pose.stage, 'locked');
  const guardedHit = guarded.events.find((event) => event.type === 'hit' && event.attackId === 'heavy-stun');
  assert.ok(guardedHit?.type === 'hit' && guardedHit.stunSeconds === 0);

  const lateField = setup();
  lateField.step(58);
  lateField.throwHammer({ x: 0, z: -3.96 });
  lateField.step(14);
  assert.equal(lateField.enemy().pose.stage, 'locked');
  assert.ok(!lateField.events.some((event) => event.type === 'hit' && event.attackId.includes('-field-')));
  lateField.step();
  assert.equal(lateField.sim.state.tick, 73);
  assert.equal(lateField.enemy().pose.stage, 'locked');
  const fieldHit = lateField.events.find((event) => event.type === 'hit' && event.attackId.includes('-field-'));
  assert.ok(fieldHit?.type === 'hit');
  assert.equal(fieldHit.stunSeconds, 0);

  until(() => enemy().pose.interruptible);
  assert.equal(enemy().telegraphs[0].state, 'interruptible');
  sample('heavy-stun-open', { damage: 20, stunSeconds: 0.5 });
  assert.equal(enemy().pose.stage, 'staggered');
  assert.ok(enemyHp() < bossMaxHp);
});

test('né vòng nứt bằng cách chạy, lõi mở sau sóng và nhận sát thương từ cú lao và nhiễm điện', () => {
  const match = setup();
  const { enemy, player, sim, events, until, move, step, sample, hp } = match;
  until(() => enemy().pose.attack === 'fissures');
  const before = hp();
  const center = enemy().telegraphs[0].area;
  assert.equal(center.shape, 'circle');
  move({ x: 1, z: 0 });
  until(() => enemy().pose.stage === 'recovery');
  assert.equal(hp(), before);

  until(() => enemy().pose.attack === 'quake');
  const warning = enemy().telegraphs.find((zone) => zone.area.shape === 'annulus')!;
  assert.ok(warning);
  assert.equal(bossAreaOverlaps(warning.area, enemy().position, player().radius), false);
  move(still);
  until(() => enemy().pose.exposedCore);
  const healthBefore = match.enemyHp();
  sample('core', { damage: 20, stunSeconds: 1 });
  assert.equal(match.enemyHp(), healthBefore - 30);
  assert.equal(enemy().pose.stage, 'recovery');
  sample('core-hammer', { damage: 28, delivery: 'thrown-hammer', impact: 'light' });
  assert.equal(match.enemyHp(), healthBefore - 30 - 42);

  // Place Keneji in range for this fixture. The full-fight test moves only through commands.
  player().position = { x: enemy().position.x - 2.1, z: enemy().position.z };
  const aim = { x: enemy().position.x + 1.4, z: enemy().position.z };
  sim.dispatch({ type: 'primary', phase: 'pressed', aim });
  step(14);
  sim.dispatch({ type: 'primary', phase: 'released', gesture: 'hold', aim });
  step(150);
  assert.equal(player().energy, 35);
  const special = events.filter((event) => event.type === 'hit' && event.attackId.includes('-special-'));
  assert.equal(special.length, 3);
  assert.ok(special.every((event) => event.type === 'hit' && event.targetId === enemy().id && event.damage > 0));
});

test('pha 2 có đòn nối trễ tách riêng và Dash miễn sát thương trên cùng mã cú húc', () => {
  const match = setup();
  const { enemy, player, sample, sim, step, until, hp, events } = match;
  sample('break', { damage: 1500 });
  assert.equal(enemy().pose.phase, 2);
  until(() => enemy().pose.stage === 'locked');
  const lane = enemy().telegraphs[0];
  until(() => sim.state.timeSeconds >= lane.resolvesAt - 0.055);
  // Stand in the sweep during immunity and remain in contact after Dash ends.
  sim.setAim(enemy().position);
  sim.dispatch({ type: 'dash' });
  step();
  assert.equal(player().damageTakenMultiplier, 0);
  let immuneOverlap = false;
  let laterOverlap = false;
  while (sim.state.timeSeconds <= lane.resolvesAt + 0.3) {
    player().position = enemy().position;
    step();
    const area = enemy().telegraphs.find((zone) => zone.id === lane.id && zone.state === 'active')?.area;
    if (!area || !bossAreaOverlaps(area, player().position, player().radius)) continue;
    if (player().damageTakenMultiplier === 0) immuneOverlap = true;
    else laterOverlap = true;
  }
  assert.ok(immuneOverlap && laterOverlap);
  until(() => enemy().telegraphs.some((zone) => zone.id.endsWith('-echo')));
  assert.equal(hp(), 100);
  const echo = enemy().telegraphs.find((zone) => zone.id.endsWith('-echo'))!;
  assert.equal(echo.state, 'warning');
  assert.ok(echo.resolvesAt - echo.startsAt >= 0.9);
  assert.equal(echo.area.shape, 'circle');
  if (echo.area.shape === 'circle') player().position = echo.area.center;
  until(() => sim.state.timeSeconds >= echo.resolvesAt + 0.12);
  assert.equal(hp(), 83);
  assert.equal(events.filter((event) => event.type === 'hit' && event.sourceId === enemy().id).length, 1);
});

test('cú lao dùng hệ số sát thương của Keneji và tiếp tục bay khi trúng đòn nặng', () => {
  const match = setup();
  const { sim, enemy, player, until, step, hp } = match;
  until(() => enemy().pose.stage === 'locked');
  const lane = enemy().telegraphs[0];
  const aim = { x: 0, z: -7.5 };
  sim.dispatch({ type: 'primary', phase: 'pressed', aim });
  step(14);
  until(() => sim.state.timeSeconds >= lane.resolvesAt - 0.075);
  sim.dispatch({ type: 'primary', phase: 'released', gesture: 'hold', aim });
  until(() => hp() < 100);
  assert.ok(Math.abs(hp() - 93.4) < 1e-8);
  assert.ok(player().specialFlight);
  assert.equal(player().staggerUntilTick, 0);
  assert.equal(player().energy, 35);
});

test('trúng vết nứt đầu ở góc sân vẫn chạy bộ thoát các vết nứt còn lại', () => {
  const { enemy, player, sample, sim, until, move, hp } = setup();
  sample('break-for-corner', { damage: 1500 });
  until(() => enemy().pose.stage === 'recovery' && enemy().pose.attack === 'charge');
  until(() => enemy().pose.stage === 'approach');
  player().position = { x: 12.55, z: 9.55 };
  until(() => enemy().pose.attack === 'fissures');
  const hpBefore = hp();
  until(() => hp() < hpBefore);
  assert.equal(hp(), hpBefore - 16);
  assert.ok(player().staggerUntilTick <= sim.state.tick);
  move({ x: -1, z: 0 });
  until(() => enemy().pose.stage === 'recovery');
  assert.equal(hp(), hpBefore - 16);
});

test('ném và thu liên tục khi đứng yên dẫn tới thua', (context) => {
  const match = setup();
  const { boss, sim, enemyHp, hp, throwHammer, step } = match;
  while (sim.state.tick < 60 * 120 && boss.result() === 'fighting') {
    throwHammer();
    step();
  }
  context.diagnostic(`Thua sau ${sim.state.timeSeconds.toFixed(1)} giây, Varkha còn ${Math.ceil(enemyHp())} HP.`);
  assert.equal(boss.result(), 'defeat');
  assert.equal(hp(), 0);
  assert.ok(enemyHp() >= bossMaxHp / 3);
});

test('đứng yên ném sát chân vẫn thua ở các cự ly và nhịp bấm gần nhau', (context) => {
  const cases = [
    { aim: { x: 0, z: 0.2 }, interval: 1 },
    { aim: { x: 0, z: 0.1 }, interval: 1 },
    { aim: { x: 0.1, z: 0.35 }, interval: 2 },
    { aim: { x: -0.15, z: 0.55 }, interval: 5 },
  ];
  for (const { aim, interval } of cases) {
    const { boss, sim, enemyHp, hp, player, throwHammer, step } = setup();
    while (sim.state.tick < 60 * 120 && boss.result() === 'fighting') {
      if (sim.state.tick % interval === 0) throwHammer(aim);
      step();
    }
    context.diagnostic(`Ngắm (${aim.x}, ${aim.z}), bấm mỗi ${interval} bước: ${boss.result()} ở bước ${sim.state.tick}, ` +
      `Keneji còn ${hp()} HP và ${player().energy} năng lượng, Varkha còn ${Math.ceil(enemyHp())} HP.`);
    assert.equal(boss.result(), 'defeat');
    assert.equal(hp(), 0);
    assert.equal(player().energy, 70);
    assert.ok(enemyHp() > bossMaxHp / 2);
  }
});

test('hạn mức giữ trọn hai chiều búa, bỏ qua mẫu lặp và nạp lại khi tái đấu', () => {
  const close = setup();
  const { enemy, player, enemyHp, sim, events, step, sample, throwHammer } = close;
  const nearAim = { x: 0, z: 0.2 };
  const armoredPair = [28 * 0.55 * 0.5, 14 * 0.55 * 0.5];
  function hammerDamage(from: number, log: GameEvent[]) {
    return log.slice(from).flatMap((event) => event.type === 'hit' &&
      (event.attackId.endsWith('-outbound') || event.attackId.endsWith('-returning')) ? [event.damage] : []);
  }
  function closePair() {
    const start = events.length;
    enemy().position = { x: 0, z: 1.25 };
    throwHammer(nearAim);
    step();
    assert.equal(player().hammerState, 'grounded');
    throwHammer(nearAim);
    step(2);
    assert.equal(player().hammerState, 'held');
    return hammerDamage(start, events);
  }
  assert.deepEqual(closePair(), armoredPair);
  assert.deepEqual(closePair(), []);
  const throwSample = { damage: 28, delivery: 'thrown-hammer', impact: 'light' } as const;
  const before = enemyHp();
  sample('consumed-while-limited', throwSample);
  step(20);
  sample('consumed-while-limited', throwSample);
  assert.equal(enemyHp(), before);
  sample('new-flight', throwSample);
  assert.equal(enemyHp(), before - armoredPair[0]);
  sample('new-flight', throwSample);
  assert.equal(enemyHp(), before - armoredPair[0]);
  sim.reset();
  assert.deepEqual(closePair(), armoredPair);

  const ordinary = setup();
  ordinary.enemy().position = { x: 0, z: 3.5 };
  ordinary.throwHammer({ x: 0, z: 5 });
  ordinary.until(() => ordinary.player().hammerState === 'grounded');
  ordinary.throwHammer();
  ordinary.until(() => ordinary.player().hammerState === 'held');
  ordinary.step();
  assert.deepEqual(hammerDamage(0, ordinary.events), armoredPair);
});

function unit(x: number, z: number): GroundPoint {
  const length = Math.hypot(x, z);
  return length > 0 ? { x: x / length, z: z / length } : still;
}

test('di chuyển, né sóng và phản công bằng đầu vào thật thắng với 0 năng lượng', (context) => {
  const match = setup();
  const { boss, sim, enemy, player, hp, enemyHp, move, step, tap, events } = match;
  let specialAt: number | null = null;
  let lockedSide = 1;
  let lastLane: string | undefined;
  let dashedWave: number | null = null;
  while (sim.state.tick < 60 * 125 && boss.result() === 'fighting') {
    const { pose, telegraphs } = enemy();
    const p = player();
    const tick = sim.state.tick;
    const now = sim.state.timeSeconds;
    const toBoss = unit(enemy().position.x - p.position.x, enemy().position.z - p.position.z);
    const distance = Math.hypot(enemy().position.x - p.position.x, enemy().position.z - p.position.z);
    const towardMiddle = unit(-p.position.x, -p.position.z);
    const tangent = { x: -toBoss.z, z: toBoss.x };
    const axis = !pose.exposedCore && pose.attack === 'charge' && pose.stage === 'locked'
      ? pose.direction : toBoss;
    const right = { x: axis.z, z: -axis.x };
    const towardArena = right.x * towardMiddle.x + right.z * towardMiddle.z;
    const lane = telegraphs.find((zone) => zone.attack === 'charge' && zone.area.shape === 'capsule');
    const echo = telegraphs.find((zone) => zone.id.endsWith('-echo'));
    const ring = telegraphs.find((zone) => zone.area.shape === 'annulus' && zone.state === 'active');
    const nearWall = Math.abs(p.position.x) > 10.1 || Math.abs(p.position.z) > 7.05;
    let direction: GroundPoint = still;
    let fire = false;
    let dash = false;

    if (pose.attack === 'charge' && (pose.stage === 'locked' || (pose.stage === 'striking' && !echo))) {
      if (lane && lastLane !== lane.id) {
        lockedSide = towardArena >= 0 ? 1 : -1;
        lastLane = lane.id;
      }
      direction = { x: pose.direction.z * lockedSide, z: -pose.direction.x * lockedSide };
    } else if (echo && now < echo.resolvesAt + 0.13) {
      direction = distance < 2.85 ? { x: -toBoss.x, z: -toBoss.z } : still;
    } else if (pose.attack === 'fissures' && pose.stage !== 'recovery') {
      const bias = distance > 3 ? 0.69 : distance < 1.45 ? -0.5 : 0.05;
      const side = nearWall && tangent.x * towardMiddle.x + tangent.z * towardMiddle.z < 0 ? -1 : 1;
      direction = unit(tangent.x * side + toBoss.x * bias, tangent.z * side + toBoss.z * bias);
    } else if (pose.attack === 'quake' && !pose.exposedCore) {
      if (ring && ring.area.shape === 'annulus' && dashedWave !== pose.attackStartedAt && distance < 6.9 &&
          ring.area.radius + p.radius >= distance - 0.22) {
        direction = toBoss;
        dash = true;
        dashedWave = pose.attackStartedAt;
      } else if (dashedWave === pose.attackStartedAt) {
        direction = distance > 1.3 ? toBoss : still;
      } else if (distance < 3.75) {
        direction = { x: -toBoss.x, z: -toBoss.z };
      } else if (distance > 4.05 && pose.stage === 'windup') {
        direction = toBoss;
      }
    } else {
      direction = distance > 1.55 ? toBoss : still;
      fire = distance <= 2.22 && (pose.stage === 'recovery' || pose.stage === 'staggered' || pose.stage === 'breaking');
    }

    const aim = enemy().position;
    sim.setAim(aim);
    move(direction);
    if (dash) sim.dispatch({ type: 'dash' });
    if (specialAt !== null) {
      if (tick - specialAt >= 14) {
        sim.dispatch({ type: 'primary', phase: 'released', gesture: 'hold', aim });
        specialAt = null;
      }
    } else if (fire && p.energy >= 35 && pose.exposedCore &&
        pose.stageEndsAt - now > 0.68 && distance >= 0.15 && p.melee === null) {
      sim.dispatch({ type: 'primary', phase: 'pressed', aim });
      specialAt = tick;
    } else if (fire && tick % 7 === 0) {
      tap(aim);
    }
    step();
  }
  const time = sim.state.timeSeconds;
  const taken = events.filter((event) => event.type === 'hit' && event.targetId === player().id);
  context.diagnostic(`${boss.result()} sau ${time.toFixed(1)} giây, Keneji ${hp()} HP, ${player().energy} năng lượng, ` +
    `Varkha ${Math.ceil(enemyHp())} HP, ${taken.length} đòn nhận.`);
  assert.equal(boss.result(), 'victory');
  assert.equal(enemyHp(), 0);
  assert.equal(player().energy, 0);
  assert.equal(enemy().pose.phase, 2);
  assert.ok(hp() > 0);
  assert.ok(time >= 45 && time <= 120);
});
