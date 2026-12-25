import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getCombatHealth } from '../src/game/combat';
import { simulationConfig } from '../src/game/config';
import type { GameCommand, GameEntity, GameEvent, GroundPoint } from '../src/game/contracts';
import { getElectricField, getHammer } from '../src/game/hammer';
import { isPracticeTarget } from '../src/game/practice-target';
import type { PracticeTarget } from '../src/game/practice-target';
import { createSimulation } from '../src/game/simulation';
import { createArena } from '../src/modules/arena';
import { attacksModule } from '../src/modules/attacks';
import { chargerEncounter, chargerEncounterObstacles, getCharger } from '../src/modules/charger';
import type { ArenaModule } from '../src/modules/extension';
import { hammerModule } from '../src/modules/hammer';
import { getPlayer, playerModule } from '../src/modules/player';
import { createSpecialModule } from '../src/modules/special';
import { targetsModule } from '../src/modules/targets';

type Hit = Extract<GameEvent, { type: 'hit' }>;

function seconds(ticks: number) {
  return ticks / 60;
}

function closeTo(actual: number | undefined, expected: number) {
  assert.ok(actual !== undefined && Math.abs(actual - expected) < 1e-9, `${actual} ≈ ${expected}`);
}

function required<T>(value: T | undefined): T {
  assert.ok(value !== undefined, 'Thiếu dữ liệu mô phỏng');
  return value;
}

function health(entity: GameEntity) {
  return required(getCombatHealth(entity)).hp;
}

function setup(modules: readonly ArenaModule[], paused = false) {
  const hits: (Hit & { tick: number })[] = [];
  const dashStarts: number[] = [];
  const simulation = createSimulation([...modules.flatMap(({ simulation }) => simulation ?? []), {
    event(event, { state }) {
      if (event.type === 'hit') hits.push({ ...event, tick: state.tick });
      if (event.type === 'dash-started') dashStarts.push(state.tick);
    },
  }], paused);
  simulation.reset();
  const { state } = simulation;

  function stepTo(targetTick: number) {
    assert.ok(!state.paused && targetTick >= state.tick);
    for (let tick = state.tick; tick < targetTick; tick++) simulation.step();
    assert.equal(state.tick, targetTick);
  }

  function at(tick: number, ...commands: GameCommand[]) {
    stepTo(tick - 1);
    for (const command of commands) simulation.dispatch(command);
    simulation.step();
  }

  function until(condition: () => boolean, limit: number) {
    for (let i = 0; !condition() && i < limit; i++) simulation.step();
    assert.ok(condition(), `Hết ${limit} tick tại tick ${state.tick}`);
  }

  function target(number: number): PracticeTarget {
    const entity = state.entities.get(`practice-target-${number}`);
    assert.ok(entity && isPracticeTarget(entity));
    return entity as PracticeTarget;
  }

  function tapAt(tick: number, aim: GroundPoint) {
    at(tick, { type: 'primary', phase: 'pressed', aim });
    at(tick + 1, { type: 'primary', phase: 'released', gesture: 'tap', aim });
  }

  function holdAt(tick: number, aim: GroundPoint) {
    at(tick, { type: 'primary', phase: 'pressed', aim });
    stepTo(tick + 12);
    assert.equal(required(getPlayer(state)).primaryHeld, true);
    at(tick + 13, { type: 'primary', phase: 'released', gesture: 'hold', aim });
  }

  return {
    simulation, state, hits, dashStarts, stepTo, at, until, target, tapAt, holdAt,
    field: () => getElectricField(state),
    hammer: () => getHammer(state),
    player: () => required(getPlayer(state)),
    charger: () => required(getCharger(state)),
  };
}

const stop = { x: 0, z: 0 };
const right = { x: 1, z: 0 };
const north = { x: 0, z: -1 };
const fieldAim = { x: 0, z: -2.3 };
const secondAim = { x: 5.29, z: 6.97 };
const dash = { type: 'dash' } as const;

function move(direction: GroundPoint): GameCommand {
  return { type: 'move', direction };
}

function secondary(aim: GroundPoint | null): GameCommand {
  return { type: 'secondary', aim };
}

function training() {
  return setup([playerModule, attacksModule, hammerModule, targetsModule, createSpecialModule()]);
}

function chargerEncounterRun() {
  return setup([playerModule, chargerEncounterObstacles, attacksModule, hammerModule,
    createSpecialModule(), chargerEncounter]);
}

test('Húc Giáp chạm bãi ở tick 49, tiếp tục lao khi nhận đòn ở tick 50', () => {
  const aim = { x: 1.6, z: -5.5 };
  const game = chargerEncounterRun();
  const charger = game.charger();
  assert.equal(simulationConfig.stepSeconds, 1 / 60);
  game.at(29, secondary(aim));
  game.stepTo(48);
  assert.equal(game.charger().phase.kind, 'locked');
  assert.equal(game.field(), undefined);

  game.stepTo(49);
  const field = required(game.field());
  assert.equal(field.contacts.get(charger.id), 'inside');
  assert.equal(game.charger().phase.kind, 'charging');
  closeTo(charger.slowUntil, seconds(50));
  const positionAtContact = charger.position;

  game.stepTo(50);
  assert.equal(game.charger().phase.kind, 'charging');
  assert.notDeepEqual(charger.position, positionAtContact);
  assert.deepEqual(game.hits.map(({ tick, damage, stunSeconds }) => [tick, damage, stunSeconds]), [[50, 0, 0]]);
  assert.equal(health(charger), 120);

  // Ném sớm hơn một tick để đối chiếu khi đòn đến trước lúc Húc Giáp bắt đầu lao.
  const early = chargerEncounterRun();
  early.at(28, secondary(aim));
  early.stepTo(48);
  assert.equal(early.charger().phase.kind, 'locked');
  assert.equal(required(early.field()).contacts.get(early.charger().id), 'inside');
  early.stepTo(49);
  assert.equal(early.charger().phase.kind, 'stunned');
  assert.equal(early.hits[0]?.stunSeconds, 0.35);
});

test('Húc Giáp chạm bãi cuối cú lao ở tick 78, hồi thế đến sát tick 133', () => {
  const game = chargerEncounterRun();
  const control = chargerEncounterRun();
  const charger = game.charger();
  game.at(1, move(right));
  control.at(1, move(right));
  game.at(29, move(stop), secondary(secondAim));
  control.at(29, move(stop));
  game.stepTo(54);
  assert.equal(game.field(), undefined);
  game.stepTo(55);
  const field = required(game.field());
  closeTo(field.createdAt, seconds(55));
  assert.equal(field.contacts.get(charger.id), undefined);

  game.stepTo(77);
  assert.equal(game.charger().phase.kind, 'charging');
  assert.equal(field.contacts.get(charger.id), undefined);
  game.stepTo(78);
  control.stepTo(78);
  assert.equal(field.contacts.get(charger.id), 'inside');
  closeTo(charger.slowUntil, seconds(79));
  assert.equal(game.charger().phase.kind, 'recovering');
  assert.deepEqual(charger.phase, control.charger().phase);
  assert.equal(game.hits.filter(({ targetId }) => targetId === charger.id).length, 0);

  game.stepTo(79);
  const fieldHits = () => game.hits.filter(({ targetId }) => targetId === charger.id);
  assert.deepEqual(fieldHits().map(({ tick, damage, stunSeconds }) => [tick, damage, stunSeconds]), [[79, 0, 0]]);
  assert.equal(game.charger().phase.kind, 'recovering');
  for (const [tick, phase] of [[131, 'recovering'], [132, 'approach'], [133, 'windup']] as const) {
    game.stepTo(tick);
    control.stepTo(tick);
    assert.equal(game.charger().phase.kind, phase);
    assert.deepEqual(charger.phase, control.charger().phase);
  }
  assert.equal(field.contacts.get(charger.id), 'inside');
  assert.equal(fieldHits().length, 1);
  assert.equal(health(charger), 120);
});

test('Bãi tồn tại 180 tick, giữ nguyên khi ném lần nữa và khi tạm dừng', () => {
  const game = training();
  game.at(1, secondary(fieldAim));
  game.stepTo(8);
  assert.equal(game.field(), undefined);
  game.stepTo(9);
  const first = required(game.field());
  closeTo(first.createdAt, seconds(9));
  closeTo(first.expiresAt - first.createdAt, 3);
  game.at(10, secondary(null));
  game.until(() => !game.hammer(), 20);

  game.at(185, secondary(right));
  game.stepTo(188);
  assert.equal(game.hammer()?.phase, 'grounded');
  assert.equal(game.field(), first);
  assert.deepEqual(first.position, fieldAim);

  game.simulation.setPaused(true);
  for (let i = 0; i < 200; i++) game.simulation.step();
  assert.equal(game.state.tick, 188);
  assert.equal(game.field(), first);
  game.simulation.setPaused(false);
  game.stepTo(189);
  assert.equal(game.field(), undefined);
  game.stepTo(190);
  assert.equal(game.hammer()?.phase, 'grounded');
  assert.equal(game.field(), undefined);
  game.simulation.reset();
  assert.equal(game.state.tick, 0);
  assert.equal(game.hammer(), undefined);
  assert.equal(game.field(), undefined);
});

test('Búa đáp đúng tick bãi tắt tạo bãi mới và tác động lại mục tiêu', () => {
  const game = training();
  game.at(1, secondary(fieldAim));
  game.stepTo(9);
  const first = required(game.field());
  game.at(10, secondary(null));
  game.until(() => !game.hammer(), 20);
  game.at(181, secondary(fieldAim));
  game.stepTo(188);
  assert.equal(game.field(), first);
  assert.equal(game.hammer()?.phase, 'outbound');
  game.stepTo(189);
  const second = required(game.field());
  assert.notEqual(second.id, first.id);
  closeTo(second.createdAt, seconds(189));
  game.stepTo(190);
  const contacts = game.hits.filter(({ targetId }) => targetId === game.target(1).id);
  assert.deepEqual(contacts.map(({ tick, damage, stunSeconds }) => [tick, damage, stunSeconds]),
    [[10, 0, 0.35], [190, 0, 0.35]]);
  game.simulation.reset();
  assert.equal(game.field(), undefined);
  assert.equal(game.player().hammerState, 'held');
});

test('Bãi nhận nhiều đích độc lập, làm chậm đến lần rời đầu và bỏ qua tái nhập', () => {
  const game = training();
  const left = game.target(1);
  const near = game.target(2);
  const late = game.target(3);
  game.at(1, secondary(fieldAim));
  game.stepTo(10);
  const field = required(game.field());
  assert.deepEqual([...field.contacts.keys()], [left.id, near.id]);
  assert.equal(late.practice.stunUntil, 0);
  const outside = late.position;
  // Đích tập đứng yên. Đổi tọa độ để chọn chính xác tick vào, ra và tái nhập.
  late.position = { x: 0, z: -3.5 };
  game.stepTo(11);
  assert.equal(field.contacts.get(late.id), 'inside');
  closeTo(late.slowUntil, seconds(12));
  game.stepTo(12);
  closeTo(late.practice.stunUntil, seconds(12) + 0.35);
  closeTo(left.practice.stunUntil, seconds(10) + 0.35);
  closeTo(near.practice.stunUntil, seconds(10) + 0.35);
  for (const target of [left, near, late]) {
    assert.equal(target.practice.hp, 100);
    assert.equal(target.electrifiedUntil ?? 0, 0);
  }
  game.stepTo(40);
  closeTo(late.slowUntil, seconds(41));
  assert.ok(late.practice.stunUntil < game.state.timeSeconds);

  late.position = outside;
  game.stepTo(41);
  assert.equal(field.contacts.get(late.id), 'exited');
  closeTo(late.slowUntil, game.state.timeSeconds);
  late.position = { x: 0, z: -3.5 };
  game.stepTo(44);
  assert.equal(field.contacts.get(late.id), 'exited');
  assert.ok(required(late.slowUntil) < game.state.timeSeconds);
  closeTo(late.practice.stunUntil, seconds(12) + 0.35);
  game.stepTo(188);
  closeTo(near.slowUntil, seconds(189));
  game.stepTo(189);
  assert.equal(game.field(), undefined);
  closeTo(near.slowUntil, game.state.timeSeconds);
  assert.deepEqual(game.hits.map(({ targetId, damage, stunSeconds }) => [targetId, damage, stunSeconds]),
    [[left.id, 0, 0.35], [near.id, 0, 0.35], [late.id, 0, 0.35]]);
});

test('Mỗi chiều bay chỉ tính một lần trên Húc Giáp, lần lượt trừ 28 và 14 HP', () => {
  // Giữ vị trí thật lúc xuất hiện để cả sáu đường bay trúng cùng một mục tiêu.
  const receiver = required(chargerEncounter.simulation);
  const game = setup([playerModule, attacksModule, hammerModule,
    { simulation: { reset: receiver.reset, command: receiver.command } }]);
  const charger = game.charger();
  const aim = { x: 0, z: -8 };
  assert.equal(health(charger), 120);
  for (const [outboundHp, returnHp] of [[92, 78], [50, 36], [8, 0]]) {
    game.at(game.state.tick + 1, secondary(aim));
    game.until(() => game.hammer()?.phase === 'grounded', 35);
    game.stepTo(game.state.tick + 1);
    assert.equal(health(charger), outboundHp);
    game.at(game.state.tick + 1, secondary(null));
    game.until(() => !game.hammer(), 35);
    game.stepTo(game.state.tick + 1);
    assert.equal(health(charger), returnHp);
  }
  assert.deepEqual(game.hits.filter(({ damage }) => damage > 0).map(({ damage }) => damage),
    [28, 14, 28, 14, 28, 8]);
  assert.equal(charger.phase.kind, 'defeated');
  assert.equal(game.player().energy, 70);
});

test('Hai lượt Dash hồi riêng sau 90 tick và giữ khoảng cách tối thiểu giữa hai lần', () => {
  const game = training();
  game.at(1, move(right), dash);
  game.at(2, move(stop));
  game.at(30, dash);
  assert.deepEqual(game.dashStarts, [1]);
  game.at(31, dash);
  game.at(90, dash);
  assert.deepEqual(game.dashStarts, [1, 31]);
  assert.deepEqual(game.player().dash.readyTicks, [91, 121]);
  game.at(91, dash);
  game.at(120, dash);
  assert.deepEqual(game.dashStarts, [1, 31, 91]);
  game.at(121, dash);
  assert.deepEqual(game.dashStarts, [1, 31, 91, 121]);
  assert.deepEqual(game.player().dash.readyTicks, [181, 211]);
});

test('Dash miễn sát thương khi thật sự chạm đường húc', () => {
  const control = chargerEncounterRun();
  control.stepTo(66);
  assert.equal(health(control.player()), 80);

  const game = chargerEncounterRun();
  game.stepTo(57);
  game.simulation.setAim(north);
  game.at(58, dash);
  game.stepTo(66);
  const phase = game.charger().phase;
  assert.equal(phase.kind, 'charging');
  assert.ok(phase.hits.get(phase.attackId)?.has(game.player().id));
  assert.equal(health(game.player()), 100);
  assert.equal(game.player().staggerUntilTick, 0);
  game.stepTo(70);
  assert.equal(game.player().damageTakenMultiplier, 1);
  assert.equal(game.hits.filter(({ targetId }) => targetId === game.player().id).length, 0);
});

test('Combo nhận thao tác chờ và ra đủ ba đòn, mỗi đòn trúng một lần', () => {
  const game = training();
  const target = game.target(1);
  target.position = { x: 0, z: -1.5 };
  game.tapAt(1, target.position);
  game.tapAt(7, target.position);
  game.tapAt(20, target.position);
  game.stepTo(64);
  const hits = game.hits.filter(({ targetId }) => targetId === target.id);
  assert.deepEqual(hits.map(({ damage, impact }) => [damage, impact]),
    [[20, 'light'], [25, 'light'], [35, 'heavy']]);
  assert.equal(new Set(hits.map(({ attackId }) => attackId)).size, 3);
  assert.equal(target.practice.hp, 20);
});

test('Dash Strike choáng 0,5 giây trong cửa sổ, sau đó combo về đòn đầu', () => {
  for (const [pressTick, expectedStun] of [[13, 0.5], [27, 0.5], [28, 0]]) {
    const game = training();
    const target = game.target(1);
    target.position = { x: 3.6, z: -1.4 };
    game.at(1, move(right), dash);
    game.at(2, move(stop));
    game.tapAt(pressTick, target.position);
    game.stepTo(48);
    const strikes = () => game.hits.filter(({ targetId }) => targetId === target.id);
    assert.deepEqual(strikes().map(({ damage, stunSeconds }) => [damage, stunSeconds]), [[20, expectedStun]]);
    if (expectedStun > 0) {
      game.tapAt(49, target.position);
      game.stepTo(70);
      assert.deepEqual(strikes().map(({ damage, impact }) => [damage, impact]), [[20, 'heavy'], [20, 'light']]);
    }
  }
});

test('Năng lượng chỉ trừ khi bắt đầu lao, vẫn ném búa ở mức 0', () => {
  const game = training();
  const player = game.player();
  assert.equal(player.energy, 70);
  game.at(1, { type: 'primary', phase: 'pressed', aim: right });
  game.at(14, dash);
  game.at(15, { type: 'primary', phase: 'released', gesture: 'hold', aim: right });
  assert.equal(player.energy, 70);
  assert.equal(player.specialFlight, null);

  game.holdAt(30, { x: 6, z: 0 });
  assert.ok(player.specialFlight);
  assert.equal(player.energy, 35);
  game.holdAt(70, { x: 8, z: 0 });
  assert.ok(player.specialFlight);
  assert.equal(player.energy, 0);
  game.holdAt(110, { x: 10, z: 0 });
  assert.equal(player.specialFlight, null);
  assert.equal(player.energy, 0);
  closeTo(player.position.x, 8);
  game.at(124, secondary({ x: 9, z: 0 }));
  assert.equal(game.hammer()?.phase, 'outbound');
  game.stepTo(250);
  assert.equal(player.energy, 0);
  game.simulation.reset();
  assert.equal(game.player().energy, 70);
});

test('Võ đài mang HP và năng lượng qua đợt, chơi lại theo mốc đầu đợt', () => {
  const arena = createArena();
  const { obstacles, chargers, shooters, waves } = arena.modules;
  const game = setup([playerModule, obstacles, attacksModule, hammerModule, createSpecialModule(),
    chargers, shooters, waves], true);
  const player = game.player();
  const start = () => {
    arena.begin();
    game.simulation.setPaused(false);
  };
  const pause = () => {
    game.simulation.setPaused(true);
    game.simulation.discardPending();
  };
  const progress = () => {
    const { wave, phase, startHp, startEnergy } = arena.status();
    return [wave, phase, startHp, startEnergy, health(player), player.energy];
  };

  assert.deepEqual(progress(), [1, 'intro', 100, 70, 100, 70]);
  start();
  game.holdAt(1, { x: 2, z: 0 });
  game.stepTo(54);
  const charger = arena.status().enemies[0];
  for (let tick = 55; tick <= 250 && arena.status().phase === 'fighting'; tick++) {
    const hammer = game.hammer();
    if (tick % 2 === 0 && (!hammer || hammer.phase === 'grounded')) {
      game.simulation.dispatch(secondary(charger.position));
    }
    game.simulation.step();
  }
  assert.deepEqual(progress(), [1, 'cleared', 100, 70, 80, 35]);
  const oldField = required(game.field());
  pause();
  arena.advance();
  assert.deepEqual(progress(), [2, 'intro', 80, 35, 80, 35]);
  const shooter = arena.status().enemies[0];
  assert.equal(health(shooter), 60);
  assert.ok(!game.state.entities.has(charger.id) && !game.state.entities.has(oldField.id));
  assert.equal(player.hammerState, 'held');
  assert.deepEqual(player.dash.readyTicks, [0, 0]);

  start();
  game.holdAt(game.state.tick + 1, { x: 2, z: 0 });
  assert.equal(player.energy, 0);
  game.stepTo(game.state.tick + 10);
  game.at(game.state.tick + 1, secondary({ x: 3, z: 0 }));
  game.until(() => !!game.field(), 10);
  game.until(() => health(player) < 80, 145);
  assert.ok(game.field());
  pause();
  arena.replay();
  assert.deepEqual(progress(), [2, 'intro', 80, 35, 80, 35]);
  assert.equal(game.field(), undefined);
  assert.equal(player.hammerState, 'held');
  assert.notEqual(arena.status().enemies[0], shooter);
  assert.equal(health(arena.status().enemies[0]), 60);
  game.simulation.reset();
  assert.equal(arena.status().wave, 1);
  assert.equal(arena.status().phase, 'intro');
  assert.equal(game.player().energy, 70);
  assert.equal(health(game.player()), 100);
});
