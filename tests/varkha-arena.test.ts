import assert from 'node:assert/strict';
import test from 'node:test';
import { Raycaster, Scene, Vector3 } from 'three';
import { createArenaCamera } from '../src/view/camera';
import { buildVarkhaArena } from '../src/view/varkha-arena';

test('mái ga không che Keneji hoặc vết nứt ở góc sân khi hạ camera', () => {
  const scene = new Scene();
  const arena = buildVarkhaArena(scene);
  const { camera, configure } = createArenaCamera({} as HTMLCanvasElement);
  const scenery = scene.getObjectByName('Giao lộ Khe Nứt')!;
  const ray = new Raycaster();
  for (const azimuth of [140, 142]) {
    configure({ azimuth, elevation: 30, zoom: 100 });
    arena.update(251 / 60, camera);
    scene.updateMatrixWorld(true);
    camera.getWorldDirection(ray.ray.direction);
    ray.far = 9.99;
    for (const [x, y, z] of [
      [-12.55, 0.65, -9.55],
      [-12.55, 1.10, -9.55],
      [-12.85, 0.059, -9.90],
      [-12.20, 0.059, -9.85],
    ]) {
      ray.ray.origin.set(x, y, z).addScaledVector(ray.ray.direction, -10);
      const hit = ray.intersectObject(scenery, true)[0];
      assert.ok(!hit, `Vật thể che điểm (${x}, ${y}, ${z}) ở ${azimuth}°/30°`);
    }
  }
});

test('góc mặc định giữ nguyên ga và khe nứt sau nhiều lần xoay và hạ camera', () => {
  const scene = new Scene();
  const arena = buildVarkhaArena(scene);
  const { camera, configure } = createArenaCamera({} as HTMLCanvasElement);
  const scenery = scene.getObjectByName('Giao lộ Khe Nứt')!;
  const passage = scenery.children.find((node) => node.position.x === -8.45)!;
  const gate = scenery.children.find((node) => node.position.x === -1.65)!;
  const view = (azimuth: number, elevation: number) => {
    configure({ azimuth, elevation, zoom: 100 });
    arena.update(251 / 60, camera);
    return [passage.scale.y, gate.scale.y];
  };
  assert.deepEqual(view(22, 55), [1, 1]);
  const low = view(140, 30);
  assert.ok(low[0] < 1 && low[1] < 1, 'Góc thấp phải hạ ga và cổng đang ở tiền cảnh');
  const higher = view(140, 78);
  assert.ok(higher[0] > low[0] && higher[1] > low[1], 'Cùng hướng xoay cần trả lại chiều cao khi nâng camera');
  view(-90, 30);
  assert.deepEqual(view(22, 55), [1, 1]);
  assert.deepEqual(view(140, 30), low);
  for (let azimuth = 140; azimuth <= 142; azimuth += 0.1) {
    const before = view(azimuth, 30);
    const after = view(azimuth + 0.1, 30);
    assert.ok(before.every((scale, i) => Math.abs(scale - after[i]) < 0.02), `Thay đổi giật ở ${azimuth}°`);
  }
  assert.deepEqual(view(22, 55), [1, 1]);
});
