import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Vector3 } from 'three';
import { simulationConfig } from '../src/game/config';
import type { GroundPoint } from '../src/game/contracts';
import { firstObstacleContact, getObstacles } from '../src/game/obstacles';
import { isPracticeTarget } from '../src/game/practice-target';
import { createSimulation } from '../src/game/simulation';
import { specialConfig } from '../src/game/special';
import { createArena } from '../src/modules/arena';
import { attacksModule } from '../src/modules/attacks';
import { hammerModule } from '../src/modules/hammer';
import { getPlayer, playerModule } from '../src/modules/player';
import { createSpecialModule } from '../src/modules/special';
import { targetsModule } from '../src/modules/targets';
import { createSpecialPlayerEffects } from '../src/view/special';

const origin = { x: 0, z: 0 };
const acrossFence = { x: 0, z: 7 };
const fenceLanding = { x: 0, z: 1.1899 };
const speedPerTick = specialConfig.speed * simulationConfig.stepSeconds;

function setup(start = origin, withArenaObstacles = true) {
  const obstacles = withArenaObstacles ? createArena().modules.obstacles : undefined;
  const modules = [playerModule, ...(obstacles ? [obstacles] : []),
    attacksModule, hammerModule, targetsModule, createSpecialModule()];
  const simulation = createSimulation(modules.flatMap(({ simulation }) => simulation ?? []), false);
  simulation.reset();
  const player = getPlayer(simulation.state);
  assert.ok(player);
  player.position = start;
  obstacles?.restore(simulation.state);
  return { simulation, player };
}

type Fixture = ReturnType<typeof setup>;

function hold({ simulation, player }: Fixture, aim: GroundPoint) {
  simulation.setAim(aim);
  simulation.dispatch({ type: 'primary', phase: 'pressed', aim });
  for (let i = 0; i < 12; i += 1) simulation.step();
  assert.equal(player.primaryHeld, true);
}

function release({ simulation }: Fixture, aim: GroundPoint) {
  simulation.dispatch({ type: 'primary', phase: 'released', gesture: 'hold', aim });
  simulation.step();
}

function previewPoint({ player, simulation }: Fixture) {
  const effects = createSpecialPlayerEffects();
  const [preview] = effects.root.children;
  const [, goal] = preview.children;
  effects.root.position.set(player.position.x, 0, player.position.z);
  effects.root.rotation.y = player.facing;
  effects.update(player, simulation.state);
  const position = preview.visible ? goal.getWorldPosition(new Vector3()) : null;
  effects.dispose();
  return position;
}

function assertPoint(actual: GroundPoint | null, expected: GroundPoint) {
  assert.ok(actual);
  assert.ok(Math.hypot(actual.x - expected.x, actual.z - expected.z) < 1e-8,
    `Tọa độ thực tế (${actual.x}, ${actual.z}), mong đợi (${expected.x}, ${expected.z})`);
}

function assertLanding(fixture: Fixture, aim: GroundPoint, expected: GroundPoint) {
  const { player, simulation } = fixture;
  const start = player.position;
  const previousTick = simulation.state.tick;
  const previousEnergy = player.energy;
  const preview = previewPoint(fixture);
  assertPoint(preview, expected);
  release(fixture, aim);
  const flight = player.specialFlight;
  assert.ok(flight);
  assert.equal(player.energy, previousEnergy - 35);
  const x = expected.x - start.x;
  const z = expected.z - start.z;
  const distance = Math.hypot(x, z);
  const ticks = Math.ceil(distance / speedPerTick);
  assert.equal(flight.landingTick, previousTick + ticks);
  const obstacles = getObstacles(simulation.state);
  let from = start;
  for (let tick = 1; tick <= ticks; tick += 1) {
    if (tick > 1) simulation.step();
    const fraction = Math.min(1, tick * speedPerTick / distance);
    assertPoint(player.position, { x: start.x + x * fraction, z: start.z + z * fraction });
    assert.equal(firstObstacleContact(from, player.position, player.radius, obstacles), undefined);
    from = player.position;
  }
  const landing = simulation.state.entities.get(`${flight.id}-landing`);
  assert.ok(landing);
  assert.deepEqual(player.position, flight.destination);
  assertPoint(landing.position, expected);
  assertPoint(preview, landing.position);
}

const cases = [
  { name: 'rào từ gốc, ngắm X=0 Z=7', start: origin, aim: acrossFence, end: fenceLanding },
  { name: 'tường bê tông', start: { x: 0, z: 3 }, aim: acrossFence, end: { x: 0, z: 4.3499 } },
  { name: 'trụ bê tông', start: { x: 5, z: 3 }, aim: { x: 5, z: -6 }, end: { x: 5, z: 0.1501 } },
  { name: 'góc xiên vào tường', start: { x: 0, z: 3 }, aim: { x: 2, z: 7 },
    end: { x: 0.675 - 0.0001 / Math.sqrt(5), z: 4.35 - 0.0002 / Math.sqrt(5) } },
  { name: 'sượt góc rào', start: { x: 2.099, z: 0 }, aim: { x: 2.099, z: 4 },
    end: { x: 2.099, z: 1.6399 - Math.sqrt(0.45 ** 2 - 0.449 ** 2) } },
  { name: 'đi sát ngoài mép rào', start: { x: 2.101, z: 0 }, aim: { x: 2.101, z: 4 },
    end: { x: 2.101, z: 4 } },
  { name: 'tầm 8 m trên đường trống', start: origin, aim: { x: 0, z: -9 }, end: { x: 0, z: -8 } },
  { name: 'biên sân chừa bán kính Keneji', start: { x: 11, z: 8 }, aim: { x: 13, z: 10 },
    end: { x: 12.55, z: 9.55 } },
];

for (const { name, start, aim, end } of cases) {
  test(`Vòng ngắm và điểm đáp trùng nhau khi thử ${name}`, () => {
    const fixture = setup(start);
    hold(fixture, aim);
    assertLanding(fixture, aim, end);
  });
}

test('Vòng ngắm theo vị trí trong lúc di chuyển và cú lao bắt đầu từ vị trí khi thả', () => {
  const fixture = setup();
  const { simulation } = fixture;
  const aim = { x: 6.7, z: 4 };
  hold(fixture, aim);
  assertPoint(previewPoint(fixture), aim);
  simulation.dispatch({ type: 'move', direction: { x: -1, z: 0 } });
  for (let i = 0; i < 60; i += 1) simulation.step();
  assertPoint(fixture.player.position, { x: -2, z: 0 });
  const fraction = 1.19 / 4 - 0.0001 / Math.hypot(8.7, 4);
  assertLanding(fixture, aim, { x: -2 + 8.7 * fraction, z: 4 * fraction });
});

test('Áp sát rào và biên sân thì không hiện vòng đáp hoặc trừ năng lượng', () => {
  for (const [start, aim] of [[fenceLanding, acrossFence], [{ x: 12.55, z: 0 }, { x: 13, z: 0 }]]) {
    const fixture = setup(start);
    hold(fixture, aim);
    assert.equal(previewPoint(fixture), null);
    release(fixture, aim);
    assert.equal(fixture.player.specialFlight, null);
    assert.equal(fixture.player.energy, 70);
    assertPoint(fixture.player.position, start);
  }
});

test('Tại Z=1,19 chạm đúng mép rào, có thể rời rào nhưng không thể lao xuyên rào', () => {
  const touching = { x: 0, z: 1.19 };
  const inward = setup(touching);
  hold(inward, acrossFence);
  assert.equal(previewPoint(inward), null);
  release(inward, acrossFence);
  assert.equal(inward.player.specialFlight, null);
  assert.equal(inward.player.energy, 70);
  assertPoint(inward.player.position, touching);

  for (const start of [touching, fenceLanding]) {
    const outward = setup(start);
    const away = { x: 0, z: -2 };
    hold(outward, away);
    assertLanding(outward, away, away);
  }
});

test('Dash hủy lần giữ và đường trống giữ các cấp sát thương cùng mức năng lượng 70 → 35 → 0', () => {
  const fixture = setup(origin, false);
  const { simulation, player } = fixture;
  const aim = { x: -0.95, z: -3.4 };
  hold(fixture, aim);
  simulation.dispatch({ type: 'dash' });
  release(fixture, aim);
  assert.equal(player.energy, 70);
  assert.equal(player.specialFlight, null);
  assert.equal(player.damageTakenMultiplier, 0);

  simulation.reset();
  const restarted = getPlayer(simulation.state);
  assert.ok(restarted);
  const ready = { simulation, player: restarted };
  hold(ready, aim);
  assertLanding(ready, aim, aim);
  simulation.step();
  const [core, edge] = [...simulation.state.entities.values()].filter(isPracticeTarget);
  assert.equal(core.practice.hp, 60);
  assert.ok(core.practice.stunUntil > simulation.state.timeSeconds);
  assert.equal(edge.practice.hp, 80);
  assert.equal(edge.practice.stunUntil, 0);

  hold(ready, origin);
  assertLanding(ready, origin, origin);
  simulation.step();
  hold(ready, aim);
  assert.equal(previewPoint(ready), null);
  release(ready, aim);
  assert.equal(restarted.energy, 0);
  assert.equal(restarted.specialFlight, null);
});
