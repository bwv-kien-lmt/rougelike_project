import assert from 'node:assert/strict';
import test from 'node:test';
import { createRun } from '../src/game/run';

function clearFirstRoom(run: ReturnType<typeof createRun>, hp = 48) {
  assert.equal(run.begin(), true);
  assert.equal(run.finish('cleared', hp), true);
  assert.equal(run.status().phase, 'choice');
  return run.status().choiceId;
}

test('Sinh lực đưa 48/100 HP thành 73/125 HP, giữ hai Dash đến khi thắng', () => {
  const run = createRun();
  const choiceId = clearFirstRoom(run);
  const before = run.status();
  assert.equal(run.choose('vitality', choiceId), true);
  assert.deepEqual(run.status(), {
    room: 2, phase: 'intro', reward: 'vitality', hp: 73, maxHp: 125, dashCapacity: 2, choiceId,
  });
  assert.equal(before.hp, 48);
  assert.equal(before.phase, 'choice');
  assert.equal(run.begin(), true);
  assert.equal(run.finish('cleared', 19.5), true);
  assert.deepEqual(run.status(), {
    room: 2, phase: 'victory', reward: 'vitality', hp: 19.5, maxHp: 125, dashCapacity: 2, choiceId,
  });
  assert.equal(run.begin(), false);
  assert.equal(run.finish('defeat', 0), false);
  assert.equal(run.choose('thunder', choiceId), false);
});

test('Bước sấm cho ba Dash và giữ nguyên 48/100 HP đến lúc bắt đầu phòng 2', () => {
  const run = createRun();
  const choiceId = clearFirstRoom(run);
  assert.equal(run.choose('thunder', choiceId), true);
  assert.deepEqual(run.status(), {
    room: 2, phase: 'intro', reward: 'thunder', hp: 48, maxHp: 100, dashCapacity: 3, choiceId,
  });
  assert.equal(run.begin(), true);
  assert.equal(run.finish('cleared', 7), true);
  assert.deepEqual(run.status(), {
    room: 2, phase: 'victory', reward: 'thunder', hp: 7, maxHp: 100, dashCapacity: 3, choiceId,
  });
});

test('Thao tác sai trạng thái, thưởng lạ và HP không hợp lệ giữ nguyên trạng thái', () => {
  const run = createRun();
  const intro = run.status();
  assert.equal(run.choose('vitality', intro.choiceId), false);
  assert.equal(run.finish('cleared', 48), false);
  assert.equal(run.status(), intro);

  assert.equal(run.begin(), true);
  const fighting = run.status();
  assert.equal(run.begin(), false);
  assert.equal(run.choose('thunder', intro.choiceId), false);
  assert.equal(Reflect.apply(run.finish, undefined, ['victory', 48]), false);
  for (const hp of [NaN, Infinity, -1, 101]) assert.equal(run.finish('cleared', hp), false);
  assert.equal(run.status(), fighting);

  assert.equal(run.finish('cleared', 48), true);
  const choice = run.status();
  assert.equal(run.begin(), false);
  assert.equal(run.finish('cleared', 20), false);
  assert.equal(Reflect.apply(run.choose, undefined, ['unknown', choice.choiceId]), false);
  assert.equal(run.choose('vitality', choice.choiceId + 1), false);
  assert.equal(run.status(), choice);
});

test('Đã nhận thưởng trước khi giao diện có thể gọi lại, kể cả gọi lồng hoặc bấm hai lần', () => {
  const run = createRun();
  const choiceId = clearFirstRoom(run);
  function chooseFromUi(reward: 'vitality' | 'thunder', onAccepted: () => void) {
    const accepted = run.choose(reward, choiceId);
    if (accepted) onAccepted();
    return accepted;
  }

  function unexpectedAcceptance() {
    assert.fail('Phần thưởng chỉ được nhận một lần');
  }

  assert.equal(chooseFromUi('vitality', () => {
    assert.equal(run.status().phase, 'intro');
    assert.equal(chooseFromUi('thunder', unexpectedAcceptance), false);
  }), true);
  assert.equal(chooseFromUi('vitality', unexpectedAcceptance), false);
  assert.equal(run.status().hp, 73);
  assert.equal(run.status().dashCapacity, 2);
});

test('Chọn từ lượt cũ bị chặn khi lượt mới đã mở lựa chọn', () => {
  const run = createRun();
  const oldChoiceId = clearFirstRoom(run);
  run.reset();
  assert.equal(run.choose('vitality', oldChoiceId), false);
  const newChoiceId = clearFirstRoom(run, 30);
  assert.notEqual(newChoiceId, oldChoiceId);
  assert.equal(run.choose('vitality', oldChoiceId), false);
  assert.equal(run.choose('thunder', newChoiceId), true);
  assert.equal(run.status().hp, 30);
});

test('Bị hạ khi dọn quái cuối vẫn tính thua ở cả hai phòng', () => {
  const run = createRun();
  assert.equal(run.begin(), true);
  assert.equal(run.finish('cleared', 0), true);
  assert.equal(run.status().phase, 'defeat');
  assert.equal(run.choose('thunder', run.status().choiceId), false);
  assert.equal(run.begin(), false);

  run.reset();
  assert.equal(run.choose('thunder', clearFirstRoom(run)), true);
  assert.equal(run.begin(), true);
  assert.equal(run.finish('cleared', 0), true);
  assert.equal(run.status().room, 2);
  assert.equal(run.status().phase, 'defeat');
  assert.equal(run.status().reward, 'thunder');
  assert.equal(run.status().hp, 0);
});

test('Đặt lại sau khi thua hoặc thắng trả về phòng 1 với chỉ số ban đầu', () => {
  const run = createRun();
  const fresh = run.status();
  assert.deepEqual(fresh, {
    room: 1, phase: 'intro', reward: null, hp: 100, maxHp: 100, dashCapacity: 2, choiceId: fresh.choiceId,
  });

  assert.equal(run.choose('vitality', clearFirstRoom(run)), true);
  assert.equal(run.begin(), true);
  assert.equal(run.finish('defeat', 0), true);
  assert.equal(run.status().phase, 'defeat');
  run.reset();
  const second = run.status();
  assert.notEqual(second.choiceId, fresh.choiceId);
  assert.deepEqual(second, { ...fresh, choiceId: second.choiceId });

  assert.equal(run.choose('thunder', clearFirstRoom(run)), true);
  assert.equal(run.begin(), true);
  assert.equal(run.finish('cleared', 10), true);
  run.reset();
  const third = run.status();
  assert.notEqual(third.choiceId, second.choiceId);
  assert.deepEqual(third, { ...fresh, choiceId: third.choiceId });
});

test('Mỗi bộ điều khiển có vòng đời riêng và bản chụp chỉ đọc', () => {
  const first = createRun();
  const second = createRun();
  const initial = first.status();
  assert.equal(Reflect.set(initial, 'hp', 0), false);
  assert.equal(first.choose('vitality', clearFirstRoom(first)), true);
  assert.notEqual(first.status(), initial);
  assert.equal(initial.hp, 100);
  assert.deepEqual(second.status(), initial);
  assert.equal(second.begin(), true);
  assert.equal(first.status().phase, 'intro');
});
