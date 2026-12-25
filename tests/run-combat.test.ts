import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getCombatHealth } from '../src/game/combat';
import { simulationConfig } from '../src/game/config';
import type { GameCommand, GameEntity, GameEvent, GroundPoint } from '../src/game/contracts';
import { getElectricField, getHammer } from '../src/game/hammer';
import { getObstacles, sweepObstacle } from '../src/game/obstacles';
import { getShooters } from '../src/game/shooter';
import { createSimulation } from '../src/game/simulation';
import { isMeleeActive } from '../src/modules/attacks';
import { getCharger } from '../src/modules/charger';
import { getPlayer } from '../src/modules/player';
import { createRunCombat } from '../src/modules/run-combat';
import { hasShooterProjectiles } from '../src/modules/shooter-encounter';

type Loadout = ReturnType<Parameters<typeof createRunCombat>[0]>;

const outpost: Loadout = { room: 1, reward: null, hp: 100, maxHp: 100, dashCapacity: 2 };
const center = { x: 0, z: 0 };

function required<T>(value: T | undefined | null): T {
  assert.ok(value !== undefined && value !== null);
  return value;
}

function health(entity: GameEntity) {
  return required(getCombatHealth(entity));
}

function setup(initialLoadout = outpost) {
  let loadout = initialLoadout;
  let reads = 0;
  const combat = createRunCombat(() => {
    reads++;
    return loadout;
  });
  const events: { event: GameEvent; tick: number }[] = [];
  const commands: GameCommand[] = [];
  const simulation = createSimulation([{
    command(command) { commands.push(command); },
    event(event, { state }) { events.push({ event, tick: state.tick }); },
  }, ...combat.modules.flatMap(({ simulation }) => simulation ?? [])], true);
  simulation.reset();

  const { state, dispatch, step } = simulation;
  const player = () => required(getPlayer(state));
  const enemies = () => [...state.entities.values()].filter(({ kind }) => kind === 'charger' || kind === 'shooter');

  function until(done: () => boolean, maxTicks = 300) {
    for (let elapsed = 0; !done() && elapsed < maxTicks; elapsed++) step();
    assert.ok(done(), `Điều kiện chưa đạt ở tick ${state.tick}`);
  }

  function strike(target?: GameEntity) {
    dispatch({ type: 'attack', attack: {
      id: `test-strike-${state.tick}-${target?.id ?? 'area'}`,
      sourceId: player().id,
      targetId: target?.id,
      area: { shape: 'circle', center, radius: 20 }, damage: 200, impact: 'light',
    } });
  }

  function press(aim: GroundPoint) {
    dispatch({ type: 'primary', phase: 'pressed', aim });
  }

  function release(aim: GroundPoint, gesture: 'hold' | 'tap' = 'tap') {
    dispatch({ type: 'primary', phase: 'released', aim, gesture });
  }

  function launchSpecial(aim: GroundPoint) {
    press(aim);
    until(() => player().primaryHeld);
    release(aim, 'hold');
    step();
    assert.ok(player().specialFlight);
    until(() => player().specialFlight === null);
  }

  return { simulation, state, player, enemies, events, commands, until, strike, press, release, launchSpecial,
    result: combat.result, setLoadout(next: Loadout) { loadout = next; }, reads: () => reads };
}

for (const reward of ['vitality', 'thunder'] as const) {
  const vitality = reward === 'vitality';
  const name = vitality ? 'Sinh lực' : 'Bước sấm';

  test(`Dọn hai phòng qua cổng ${name}, nạp năng lượng và giữ đúng thưởng`, () => {
    const f = setup();
    const { simulation, state } = f;
    const oldPlayer = f.player();
    const oldObstacles = getObstacles(state);
    assert.deepEqual(f.enemies().map(({ kind }) => kind), ['charger', 'shooter']);
    assert.deepEqual(health(oldPlayer), { hp: 100, maxHp: 100 });
    assert.equal(oldPlayer.energy, 70);
    assert.deepEqual(oldPlayer.dash.readyTicks, [0, 0]);
    for (const x of [-4.5, 4.5]) {
      const gate = { x, z: -4 };
      assert.ok(oldObstacles.every((item) => sweepObstacle(gate, gate, 1.5, item) === undefined));
    }
    simulation.step();
    assert.equal(state.tick, 0);
    simulation.setPaused(false);
    f.until(() => health(oldPlayer).hp === 80);
    f.until(() => state.tick >= oldPlayer.staggerUntilTick);

    const aim = { x: -5, z: 0 };
    f.launchSpecial(aim);
    assert.equal(oldPlayer.energy, 35);
    if (vitality) {
      simulation.dispatch({ type: 'secondary', aim: { x: -9, z: 0 } });
      f.until(() => oldPlayer.hammerState === 'grounded');
      assert.ok(getElectricField(state));
    } else {
      assert.equal(oldPlayer.hammerState, 'held');
      f.press({ x: -7, z: 0 });
      simulation.step();
      assert.notEqual(oldPlayer.primaryPressedTick, null);
    }
    assert.equal(f.reads(), 1);
    assert.ok(hasShooterProjectiles(state));
    f.strike();
    simulation.step();
    assert.ok(f.enemies().every((enemy) => health(enemy).hp === 0));
    assert.equal(f.result(), 'fighting');
    f.until(() => f.result() === 'cleared');
    assert.equal(hasShooterProjectiles(state), false);
    assert.equal(oldPlayer.energy, 35);
    if (vitality) {
      assert.equal(oldPlayer.hammerState, 'grounded');
      assert.ok(getElectricField(state));
    }

    const carriedHp = health(oldPlayer).hp;
    f.setLoadout({ room: 2, reward, hp: carriedHp + (vitality ? 25 : 0),
      maxHp: vitality ? 125 : 100, dashCapacity: vitality ? 2 : 3 });
    f.strike();
    simulation.dispatch({ type: 'move', direction: { x: 1, z: 0 } });
    simulation.dispatch({ type: 'dash' });
    simulation.setAim(aim);
    simulation.setPaused(true);
    simulation.discardPending();
    simulation.reset();

    const player = f.player();
    assert.notEqual(player, oldPlayer);
    assert.equal(f.reads(), 2);
    assert.equal(f.result(), 'fighting');
    assert.equal(state.paused, true);
    assert.equal(state.tick, 0);
    assert.equal(state.aim, null);
    assert.deepEqual(health(player), { hp: carriedHp + (vitality ? 25 : 0), maxHp: vitality ? 125 : 100 });
    assert.equal(player.energy, 70);
    assert.equal(player.energyRoomId, 'run-room-2');
    assert.deepEqual(player.dash.readyTicks, vitality ? [0, 0] : [0, 0, 0]);
    assert.equal(player.hammerState, 'held');
    assert.equal(getElectricField(state), undefined);
    assert.equal(hasShooterProjectiles(state), false);
    assert.ok(oldObstacles.every(({ id }) => !state.entities.has(id)));
    assert.deepEqual(f.enemies().map(({ kind }) => kind), vitality
      ? ['charger', 'charger', 'shooter'] : ['charger', 'shooter', 'shooter']);
    assert.ok(getObstacles(state).some(({ breakable }) => breakable));
    assert.ok(getObstacles(state).some(({ breakable }) => !breakable));

    simulation.setPaused(false);
    f.release(aim, 'hold');
    simulation.step();
    assert.deepEqual(player.position, center);
    assert.equal(player.primaryPressedTick, null);
    assert.equal(player.energy, 70);
    assert.ok(f.enemies().every((enemy) => health(enemy).hp === health(enemy).maxHp));
    f.strike();
    simulation.step();
    assert.equal(f.result(), 'cleared');

    f.setLoadout(outpost);
    simulation.setPaused(true);
    simulation.reset();
    assert.equal(f.reads(), 3);
    assert.equal(f.result(), 'fighting');
    assert.deepEqual(health(f.player()), { hp: 100, maxHp: 100 });
    assert.deepEqual(f.player().dash.readyTicks, [0, 0]);
    assert.deepEqual(getObstacles(state).map(({ id }) => id), oldObstacles.map(({ id }) => id));
  });
}

test('Viên đạn thật hạ Keneji cùng tick quái cuối gục, kết quả là thua', () => {
  const f = setup({ ...outpost, hp: 6 });
  const { simulation, state } = f;
  simulation.setPaused(false);
  f.strike(f.enemies()[0]);
  simulation.step();
  const shooter = getShooters(state)[0];
  // Dừng ngay trước khi viên đầu tiên chạm Keneji đứng yên ở gốc sân.
  const projectileStep = (3.6 / 0.35) * simulationConfig.stepSeconds;
  f.until(() => [...state.entities.values()].some((shot) => shot.kind === 'projectile' &&
    Math.hypot(shot.position.x, shot.position.z) <= shot.radius + f.player().radius + projectileStep));
  assert.equal(health(f.player()).hp, 6);
  f.strike(shooter);
  simulation.step();

  assert.deepEqual(f.events.filter(({ event, tick }) => tick === state.tick && event.type === 'entity-defeated')
    .map(({ event }) => event.type === 'entity-defeated' && event.entityId), [shooter.id, f.player().id]);
  assert.equal(health(shooter).hp, 0);
  assert.equal(health(f.player()).hp, 0);
  assert.equal(f.result(), 'defeat');
  simulation.dispatch({ type: 'dash' });
  simulation.step();
  assert.equal(f.result(), 'defeat');
  assert.deepEqual(f.player().dash.readyTicks, [0, 0]);
});

test('Búa đang bay và mẫu đòn chờ dừng ngay sau tick dọn phòng', () => {
  const f = setup();
  const { simulation, state } = f;
  simulation.setPaused(false);
  const aim = { x: 0, z: -8 };
  const charger = f.enemies()[0];
  f.strike(f.enemies()[1]);
  simulation.dispatch({ type: 'secondary', aim });
  simulation.step();
  f.until(() => health(charger).hp === 92);

  // Kết thúc trong khi búa vẫn ở lượt đi, bước này vẫn sinh mẫu đòn cho tick sau.
  f.strike(charger);
  simulation.step();
  const hammer = required(getHammer(state));
  const position = hammer.position;
  const commandCount = f.commands.length;
  assert.equal(hammer.phase, 'outbound');
  assert.equal(f.result(), 'cleared');
  assert.equal(state.paused, false);

  // Mô phỏng các bước cố định còn lại trước lần render sẽ tạm dừng trận.
  simulation.dispatch({ type: 'move', direction: { x: 1, z: 0 } });
  simulation.dispatch({ type: 'dash' });
  f.until(() => state.tick >= 40);
  assert.ok(f.commands.slice(commandCount).some(({ type }) => type === 'attack'));
  assert.equal(f.result(), 'cleared');
  assert.equal(hammer.phase, 'outbound');
  assert.equal(hammer.position, position);
  assert.equal(getElectricField(state), undefined);
  assert.deepEqual(f.player().position, center);
  assert.deepEqual(f.player().dash.readyTicks, [0, 0]);
});

test('Reset trực tiếp xóa đạn, đòn lao, nhiễm điện, combo và lệnh còn chờ', () => {
  const f = setup();
  const { simulation, state } = f;
  simulation.setPaused(false);
  const aim = { x: 0, z: -5.5 };
  f.launchSpecial(aim);
  assert.ok([...state.entities.values()].some(({ kind }) => kind === 'special-landing'));
  f.until(() => hasShooterProjectiles(state));
  assert.ok((f.enemies()[0].electrifiedUntil ?? 0) > state.timeSeconds);
  f.press(aim);
  f.release(aim);
  simulation.step();
  f.press(aim);
  f.release(aim);
  f.press(aim);
  simulation.step();
  assert.ok(isMeleeActive(state));
  assert.notEqual(f.player().primaryPressedTick, null);
  f.strike();
  simulation.dispatch({ type: 'dash' });
  simulation.dispatch({ type: 'secondary', aim });
  simulation.setPaused(true);
  simulation.reset();
  f.commands.length = 0;

  assert.ok([...state.entities.values()].every(({ kind }) => kind !== 'special-landing'));
  assert.equal(hasShooterProjectiles(state), false);
  assert.equal(isMeleeActive(state), false);
  simulation.setPaused(false);
  f.release(aim);
  f.until(() => state.tick === 120);
  assert.ok(f.commands.every(({ type }) => type !== 'attack'));
  assert.equal(f.player().hammerState, 'held');
  assert.equal(f.player().energy, 70);
  assert.deepEqual(f.player().dash.readyTicks, [0, 0]);
  assert.ok(f.enemies().every((enemy) => health(enemy).hp === health(enemy).maxHp));
  f.press(aim);
  f.release(aim);
  simulation.step();
  assert.equal(f.player().melee?.kind, 1);
});

test('Ba bố cục mở đòn đầu lệch nhịp theo từng đội hình', () => {
  const layouts: { loadout: Loadout; openingTicks: number[] }[] = [
    { loadout: outpost, openingTicks: [63, 87] },
    { loadout: { room: 2, reward: 'vitality', hp: 125, maxHp: 125, dashCapacity: 2 }, openingTicks: [87, 156, 195] },
    { loadout: { room: 2, reward: 'thunder', hp: 100, maxHp: 100, dashCapacity: 3 }, openingTicks: [81, 111, 198] },
  ];
  const f = setup();
  const footprints = new Set<string>();
  for (const { loadout, openingTicks } of layouts) {
    f.setLoadout(loadout);
    f.simulation.reset();
    const opened = new Map<string, number>();
    footprints.add(JSON.stringify(getObstacles(f.state).map(({ position }) => position)));
    const chargers = f.enemies().flatMap(({ id }) => getCharger(f.state, id) ?? []);
    const shooters = getShooters(f.state);
    f.simulation.setPaused(false);
    f.until(() => {
      for (const { id, phase } of chargers) {
        if (phase.kind === 'charging' && !opened.has(id)) opened.set(id, f.state.tick);
      }
      for (const { id, lastShotAt } of shooters) {
        if (Number.isFinite(lastShotAt) && !opened.has(id)) opened.set(id, f.state.tick);
      }
      return opened.size === openingTicks.length;
    });
    assert.deepEqual([...opened.values()], openingTicks);
    f.simulation.setPaused(true);
  }
  assert.equal(footprints.size, layouts.length);
});

test('Bước sấm thêm lượt Dash và giữ tốc độ, khoảng cách, thời gian hồi cũ', () => {
  const f = setup({ room: 2, reward: 'thunder', hp: 100, maxHp: 100, dashCapacity: 3 });
  const { simulation, state } = f;
  const player = f.player();
  const direction = { x: 1, z: 0 };
  simulation.setPaused(false);
  simulation.setAim({ x: 13, z: 0 });
  simulation.dispatch({ type: 'move', direction });
  simulation.step();
  assert.equal(player.position.x, 5 / 60);
  simulation.dispatch({ type: 'move', direction: center });

  function dash() {
    simulation.dispatch({ type: 'dash' });
    simulation.step();
  }

  dash();
  assert.equal(player.dash.endTick, 14);
  f.until(() => state.tick === 14);
  assert.ok(Math.abs(player.position.x - (5 / 60 + 3.6)) < 1e-9);
  f.until(() => state.tick === 30);
  dash();
  assert.equal(player.dash.lastStartTick, 2);
  dash();
  assert.equal(player.dash.lastStartTick, 32);
  f.until(() => state.tick === 61);
  dash();
  assert.equal(player.dash.lastStartTick, 62);
  assert.deepEqual(player.dash.readyTicks, [92, 122, 152]);
  f.until(() => state.tick === 90);
  dash();
  assert.equal(player.dash.lastStartTick, 62);
  dash();
  assert.equal(player.dash.lastStartTick, 92);
  assert.deepEqual(player.dash.readyTicks, [182, 122, 152]);
});
