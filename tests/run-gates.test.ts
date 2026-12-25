import assert from 'node:assert/strict';
import test from 'node:test';
import { Box3, Mesh, Raycaster, Vector2, Vector3 } from 'three';
import { arenaConfig, defaultCamera } from '../src/game/config';
import { createArenaCamera } from '../src/view/camera';
import { buildRunFloor, buildRunGate } from '../src/view/run-gate-scenery';

test('hai cổng giữ nguyên vùng đặt và ray chọn trúng lòng cổng khi xoay camera', () => {
  const view = createArenaCamera({} as HTMLCanvasElement);
  const vitality = buildRunGate('vitality');
  const thunder = buildRunGate('thunder');
  assert.deepEqual([vitality.root.position.x, thunder.root.position.x], [-4.5, 4.5]);
  assert.deepEqual([vitality.root.position.z, thunder.root.position.z], [-4, -4]);
  assert.notEqual(vitality.field.geometry.attributes.position.count, thunder.field.geometry.attributes.position.count);

  const ray = new Raycaster();
  view.resize(1000, 600);
  for (const [azimuth, elevation] of [[22, 55], [90, 30], [-90, 30], [155, 78], [-180, 55]]) {
    view.configure({ ...defaultCamera, azimuth, elevation });
    for (const gate of [vitality, thunder]) {
      gate.orient(view.camera.getWorldDirection(new Vector3()).negate());
      gate.root.updateMatrixWorld(true);
      const center = gate.field.getWorldPosition(new Vector3()).project(view.camera);
      const tag = gate.projectAnchor(new Vector3()).project(view.camera);
      assert.ok(tag.y > center.y, `Nhãn phải nằm trên lòng cổng ở ${azimuth}°/${elevation}°`);
      assert.ok(Math.abs(tag.x) < 1 && Math.abs(tag.y) < 1);
      ray.setFromCamera(new Vector2(center.x, center.y), view.camera);
      const [hit] = ray.intersectObjects([vitality.field, thunder.field]);
      assert.equal(hit?.object, gate.field, `Chọn nhầm lòng cổng ở ${azimuth}°/${elevation}°`);
    }
  }
});

test('giảm chuyển động giữ lõi và ký hiệu đứng yên, vẫn phản hồi khi chọn', () => {
  for (const reward of ['vitality', 'thunder'] as const) {
    const gate = buildRunGate(reward);
    const { uniforms } = gate.field.material;
    const symbol = gate.field.parent!.children.at(-1)!;
    gate.update(0, false, false);
    const restingHeight = symbol.position.y;
    gate.update(1, false, false);
    assert.notEqual(symbol.position.y, restingHeight);
    assert.equal(uniforms.elapsed.value, 1);
    gate.update(1, true, true);
    assert.equal(symbol.position.y, restingHeight);
    assert.equal(uniforms.elapsed.value, 0);
    assert.equal(uniforms.glow.value, 1);
    gate.update(7, false, true);
    assert.equal(symbol.position.y, restingHeight);
    assert.equal(uniforms.elapsed.value, 0);
    assert.equal(uniforms.glow.value, 0);
  }
});

test('dấu nền theo phòng nằm sát mặt sân và dùng ít lô vẽ', () => {
  const signature = (room: 1 | 2) => {
    const floor = buildRunFloor(room);
    const bounds = new Box3().setFromObject(floor);
    assert.ok(bounds.min.y >= 0 && bounds.max.y < 0.04);
    assert.ok(Math.max(Math.abs(bounds.min.x), bounds.max.x) < arenaConfig.halfWidth);
    assert.ok(Math.max(Math.abs(bounds.min.z), bounds.max.z) < arenaConfig.halfDepth);
    assert.ok(floor.children.length <= 4);
    return floor.children.map((part) => (part as Mesh).geometry.attributes.position.count).join(',');
  };
  assert.notEqual(signature(1), signature(2));
});
