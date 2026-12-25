import { MathUtils, OrthographicCamera, Plane, Raycaster, Vector2, Vector3 } from 'three';
import { arenaConfig, defaultCamera } from '../game/config';
import type { CameraSettings } from '../game/config';
import type { GroundPoint } from '../game/contracts';

export function createArenaCamera(canvas: HTMLCanvasElement) {
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 120);
  const settings: CameraSettings = { ...defaultCamera };
  const ground = new Plane(new Vector3(0, 1, 0), 0);
  const raycaster = new Raycaster();
  const cursor = new Vector2();
  const intersection = new Vector3();
  let aspect = 1;

  function updateCamera() {
    const azimuth = MathUtils.degToRad(settings.azimuth);
    const elevation = MathUtils.degToRad(settings.elevation);
    const distance = 42;
    const horizontal = distance * Math.cos(elevation);
    camera.position.set(horizontal * Math.sin(azimuth), distance * Math.sin(elevation),
      horizontal * Math.cos(azimuth));
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();

    const { halfWidth, halfDepth } = arenaConfig;
    const cos = Math.abs(Math.cos(azimuth));
    const sin = Math.abs(Math.sin(azimuth));
    const spanX = halfWidth * cos + halfDepth * sin + 1.55;
    const spanY = (halfWidth * sin + halfDepth * cos) * Math.sin(elevation) + 1.5;
    const halfSpan = Math.max(spanX / aspect, spanY) * (100 / settings.zoom);
    const lift = 0.57;
    camera.left = -halfSpan * aspect;
    camera.right = halfSpan * aspect;
    camera.top = halfSpan + lift;
    camera.bottom = -halfSpan + lift;
    camera.updateProjectionMatrix();
  }

  updateCamera();

  return {
    camera,
    resize(width: number, height: number) {
      aspect = width / height;
      updateCamera();
    },
    configure(next: CameraSettings) {
      Object.assign(settings, next);
      updateCamera();
    },
    screenToWorldDirection(right: number, down: number): GroundPoint {
      const yaw = MathUtils.degToRad(settings.azimuth);
      const sin = Math.sin(yaw);
      const cos = Math.cos(yaw);
      return { x: right * cos + down * sin, z: -right * sin + down * cos };
    },
    projectPointer(clientX: number, clientY: number): GroundPoint | null {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      cursor.set((clientX - rect.left) / rect.width * 2 - 1, 1 - (clientY - rect.top) / rect.height * 2);
      if (Math.abs(cursor.x) > 1 || Math.abs(cursor.y) > 1) return null;
      raycaster.setFromCamera(cursor, camera);
      if (!raycaster.ray.intersectPlane(ground, intersection)) return null;
      const { x, z } = intersection;
      if (Math.abs(x) > arenaConfig.halfWidth || Math.abs(z) > arenaConfig.halfDepth) return null;
      return { x, z };
    },
  };
}
