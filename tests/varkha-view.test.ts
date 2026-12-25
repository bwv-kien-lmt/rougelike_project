import assert from 'node:assert/strict';
import test from 'node:test';
import { InstancedMesh, Matrix4, Mesh, Vector3 } from 'three';
import type { BufferGeometry, Material } from 'three';
import { createBossSimulation, getBoss } from '../src/game/boss';
import { createSimulation } from '../src/game/simulation';
import { createEntityViews } from '../src/view/entities';
import { createVarkhaView } from '../src/view/varkha';

test('chân Varkha đặt lại thế khi bỏ qua khung hình và giải phóng mô hình cũ khi tái đấu', () => {
  const { simulation } = createBossSimulation(() => undefined);
  const game = createSimulation([simulation], false);
  const scene = createEntityViews({ boss: createVarkhaView });
  game.reset();
  scene.sync(game.state);
  const boss = getBoss(game.state)!;
  const oldModel = scene.root.children[0];

  const allocated = new Set<BufferGeometry | Material | InstancedMesh>();
  const track = (resource: BufferGeometry | Material | InstancedMesh) => {
    if (allocated.has(resource)) return;
    allocated.add(resource);
    const release = () => { allocated.delete(resource); };
    if (resource instanceof InstancedMesh) resource.addEventListener('dispose', release);
    else resource.addEventListener('dispose', release);
  };
  const legs: InstancedMesh[] = [];
  oldModel.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    track(node.geometry);
    if (!Array.isArray(node.material)) track(node.material);
    if (node instanceof InstancedMesh) {
      track(node);
      legs.push(node);
    }
  });
  assert.ok(legs.length > 0);

  boss.position = { x: 7, z: 3 };
  boss.facing = Math.PI * 0.8;
  for (let tick = 0; tick < 31; tick += 1) game.step();
  scene.sync(game.state);
  const sample = new Matrix4();
  const center = new Vector3();
  for (const group of legs) {
    assert.equal(group.count, 6);
    for (let i = 0; i < group.count; i += 1) {
      group.getMatrixAt(i, sample);
      center.setFromMatrixPosition(sample);
      assert.ok(Math.hypot(center.x, center.z) < 2.3, 'Chân phải theo gốc mô hình sau khi bỏ qua khung hình');
      assert.ok(center.y > 0, 'Khớp chân phải nằm trên mặt sân');
    }
  }

  game.reset();
  scene.sync(game.state);
  assert.equal(scene.root.children.length, 1);
  assert.notEqual(scene.root.children[0], oldModel);
  assert.equal(allocated.size, 0);
});

test('mô hình Varkha mới giữ vòng nhiễm điện và sao vàng khi choáng hoặc vỡ giáp', () => {
  const { simulation } = createBossSimulation(() => undefined);
  const game = createSimulation([simulation], false);
  const scene = createEntityViews({ boss: createVarkhaView });
  game.reset();
  scene.sync(game.state);
  const boss = getBoss(game.state)!;
  const model = scene.root.children[0];
  const ring = model.children.find((node) => node instanceof Mesh && node.geometry.type === 'RingGeometry')!;
  const stars = model.children.find((node) => !(node instanceof Mesh) && node.children.length === 4
    && node.children.every((star) => star instanceof Mesh && star.geometry.type === 'BoxGeometry'))!;
  assert.ok(ring && stars);
  assert.equal(ring.visible, false);
  assert.equal(stars.visible, false);

  boss.pose = { ...boss.pose, electrifiedUntil: game.state.timeSeconds + 1 };
  scene.sync(game.state);
  assert.equal(ring.visible, true, 'Varkha nhiễm điện phải hiện vòng xanh dưới chân');

  boss.pose = { ...boss.pose, stage: 'staggered', stageStartedAt: game.state.timeSeconds, stageEndsAt: game.state.timeSeconds + 1 };
  scene.sync(game.state);
  assert.equal(stars.visible, true, 'Varkha choáng phải hiện sao vàng');
  assert.ok(stars.getWorldPosition(new Vector3()).y > 2.3, 'Sao choáng nằm trên giáp lưng');

  boss.pose = { ...boss.pose, phase: 2, stage: 'breaking' };
  scene.sync(game.state);
  assert.equal(stars.visible, true, 'Varkha vỡ giáp phải hiện sao vàng');
});
