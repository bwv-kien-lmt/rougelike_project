import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from 'three';
import { ensureCombatHealth, getCombatHealth, resolveAttackHit } from '../src/game/combat';
import type { Attack, GameEntity, GameModule } from '../src/game/contracts';
import { createSimulation } from '../src/game/simulation';
import { attacksModule } from '../src/modules/attacks';
import { getPlayer, playerModule } from '../src/modules/player';
import { createSpecialModule } from '../src/modules/special';
import { targetsModule } from '../src/modules/targets';
import { createArenaCamera } from '../src/view/camera';
import { createCombatImpacts, playerHurt, showsDirectHit } from '../src/view/impact';
import { impactContact } from '../src/view/impact-contact';

test('Dấu va chạm nằm trên phía mục tiêu tiếp xúc với vùng quét', () => {
  const target: GameEntity = { id: 'dich', kind: 'target', position: { x: 0.8, z: 1 }, facing: 0, radius: 0.5 };
  const attack: Attack = {
    id: 'bua', sourceId: 'keneji', damage: 35, impact: 'heavy',
    area: { shape: 'capsule', from: { x: 0, z: 0 }, to: { x: 0, z: 2 }, radius: 0.55 },
  };
  const contact = impactContact(target, attack);
  assert.ok(Math.abs(contact.x - 0.3) < 1e-12);
  assert.equal(contact.z, 1);
});

test('Va chạm miễn nhiễm bỏ qua hiệu ứng và sát thương thật làm sáng HUD Keneji', () => {
  const impacts = createCombatImpacts(() => false);
  const receiver: GameModule = {
    reset({ state }) { ensureCombatHealth(getPlayer(state)!, 100); },
    command(command, context) {
      if (command.type === 'attack') resolveAttackHit(command.attack, getPlayer(context.state)!, new Map(), context);
    },
  };
  const game = createSimulation([impacts.observer, playerModule.simulation!, receiver], false);
  game.reset();
  const player = getPlayer(game.state)!;
  function strike() {
    game.dispatch({ type: 'attack', attack: {
      id: 'enemy-shot', sourceId: 'enemy', damage: 6, impact: 'light',
      area: { shape: 'circle', center: player.position, radius: 0.6 },
    } });
    game.step();
    impacts.update(game.state);
  }
  game.dispatch({ type: 'dash' });
  game.step();
  strike();
  assert.equal(getCombatHealth(player)?.hp, 100);
  assert.equal(playerHurt(player, game.state.timeSeconds), undefined);
  assert.ok(impacts.root.children.every(burst => !burst.visible));
  for (let i = 0; i < 12; i += 1) game.step();
  strike();
  assert.equal(getCombatHealth(player)?.hp, 94);
  assert.equal(playerHurt(player, game.state.timeSeconds)?.damage, 6);
  assert.deepEqual(impacts.root.children.filter(burst => burst.visible).map(burst => burst.name), ['hurt']);
  impacts.clear(player);
  assert.equal(playerHurt(player, game.state.timeSeconds), undefined);
});

test('Đòn bổ hụt, choáng không sát thương, cú đáp và hai nhịp điện có tín hiệu riêng', () => {
  const impacts = createCombatImpacts(() => true);
  const game = createSimulation([
    impacts.observer, playerModule.simulation!, attacksModule.simulation!, targetsModule.simulation!,
    createSpecialModule().simulation!,
  ], false);
  const advance = (ticks: number) => {
    for (let i = 0; i < ticks; i += 1) game.step();
    impacts.update(game.state);
  };
  const visible = () => impacts.root.children.filter(burst => burst.visible).map(burst => burst.name);
  game.reset();
  const player = getPlayer(game.state)!;
  const target = game.state.entities.get('practice-target-1')!;
  const aim = target.position;
  function tap() {
    game.dispatch({ type: 'primary', phase: 'pressed', aim });
    game.dispatch({ type: 'primary', phase: 'released', gesture: 'tap', aim });
  }
  tap();
  advance(15);
  tap();
  advance(18);
  tap();
  advance(12);
  assert.deepEqual(visible(), []);
  advance(15);
  game.dispatch({ type: 'attack', attack: {
    id: 'field-dich', sourceId: player.id, targetId: target.id, damage: 0, impact: 'light', stunSeconds: 0.35,
    area: { shape: 'circle', center: target.position, radius: 0 },
  } });
  advance(1);
  assert.deepEqual(visible(), ['stun']);
  assert.equal(showsDirectHit(target), false);

  advance(30);
  game.dispatch({ type: 'primary', phase: 'pressed', aim });
  advance(15);
  game.dispatch({ type: 'primary', phase: 'released', gesture: 'hold', aim });
  advance(12);
  assert.ok(visible().includes('landing'));
  assert.ok(visible().includes('special'));
  assert.equal(showsDirectHit(target), true);
  advance(60);
  assert.ok(visible().includes('electric'));
  assert.equal(showsDirectHit(target), false);
  advance(60);
  assert.ok(visible().includes('electric'));
});

test('Combo và Dash Strike phát đúng hiệu ứng khi đích nhận đòn', () => {
  const impacts = createCombatImpacts(() => false);
  const game = createSimulation([impacts.observer, playerModule.simulation!, attacksModule.simulation!,
    targetsModule.simulation!], false);
  const advance = (ticks: number) => {
    for (let i = 0; i < ticks; i += 1) game.step();
    impacts.update(game.state);
  };
  const visible = () => impacts.root.children.filter(burst => burst.visible).map(burst => burst.name);
  function tap(aim: { x: number; z: number }) {
    game.dispatch({ type: 'primary', phase: 'pressed', aim });
    game.dispatch({ type: 'primary', phase: 'released', gesture: 'tap', aim });
  }

  game.reset();
  const target = game.state.entities.get('practice-target-1')!;
  getPlayer(game.state)!.position = { x: target.position.x, z: -1.8 };
  tap(target.position);
  advance(15);
  tap(target.position);
  advance(18);
  tap(target.position);
  advance(12);
  assert.deepEqual(visible(), ['cleave']);

  game.reset();
  game.setAim({ x: 0, z: -3.4 });
  game.dispatch({ type: 'dash' });
  advance(12);
  tap({ x: 0, z: -3.4 });
  advance(8);
  assert.deepEqual(visible(), ['dash-strike', 'dash-strike']);
});

test('Camera chiếu đúng điểm ngắm sau khi thay khung và thay góc', () => {
  const rect = { left: 34, top: 66, width: 1009, height: 560 };
  const rig = createArenaCamera({ getBoundingClientRect: () => rect } as HTMLCanvasElement);
  const point = new Vector3(-1.1, 0, -3.4);
  for (const settings of [{ azimuth: 22, elevation: 55, zoom: 100 }, { azimuth: -48, elevation: 64, zoom: 130 }]) {
    rig.resize(rect.width, rect.height);
    rig.configure(settings);
    const screen = point.clone().project(rig.camera);
    const aim = rig.projectPointer(rect.left + (screen.x + 1) * rect.width / 2,
      rect.top + (1 - screen.y) * rect.height / 2);
    assert.ok(aim);
    assert.ok(Math.abs(aim.x - point.x) < 1e-9);
    assert.ok(Math.abs(aim.z - point.z) < 1e-9);
    assert.equal(rig.projectPointer(rect.left - 1, rect.top), null);
  }
});
