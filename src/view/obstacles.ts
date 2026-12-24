import { BoxGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial } from 'three';
import type { ObstacleEntity } from '../game/obstacles';
import type { EntityView } from './entities';

export function createObstacleView(obstacle: Readonly<ObstacleEntity>): EntityView {
  const root = new Group();
  const materials = obstacle.breakable
    ? [new MeshStandardMaterial({ color: 0x8d5031, roughness: 0.9 }),
      new MeshStandardMaterial({ color: 0xf8ac46, roughness: 0.8 }),
      new MeshStandardMaterial({ color: 0x403730, metalness: 0.35, roughness: 0.65 })]
    : [new MeshStandardMaterial({ color: 0x7a8a90, roughness: 0.96 }),
      new MeshStandardMaterial({ color: 0xb5c2be, roughness: 0.83 }),
      new MeshStandardMaterial({ color: 0x424d53, metalness: 0.22, roughness: 0.75 })];

  function box(width: number, height: number, depth: number, x: number, y: number, z: number, index: number) {
    const mesh = new Mesh(new BoxGeometry(width, height, depth), materials[index]);
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
    return mesh;
  }

  const half = obstacle.halfExtents;
  if (!half) {
    const post = new Mesh(new CylinderGeometry(obstacle.radius, obstacle.radius, 1.2, 14), materials[0]);
    post.position.y = 0.6;
    post.castShadow = post.receiveShadow = true;
    root.add(post);
  } else if (obstacle.breakable) {
    const width = half.x * 2;
    const depth = half.z * 2;
    for (const x of [-half.x + 0.12, 0, half.x - 0.12]) {
      box(0.24, 0.13, depth, x, 0.065, 0, 2);
      box(0.17, 1.05, depth * 0.68, x, 0.55, 0, 0);
    }
    box(width, 0.18, depth * 0.5, 0, 0.37, 0.05, 0);
    box(width, 0.2, depth * 0.5, 0, 0.83, -0.04, 1);
    for (const x of [-half.x * 0.55, half.x * 0.55]) {
      box(0.12, 0.83, depth * 0.2, x, 0.56, 0.08, 0).rotation.z = -0.66;
    }
  } else {
    const width = half.x * 2;
    const depth = half.z * 2;
    box(width, 0.24, depth, 0, 0.12, 0, 2);
    box(width * 0.98, 1.26, depth * 0.91, 0, 0.87, 0, 0);
    box(width, 0.18, depth, 0, 1.54, 0, 1);
    for (const part of [-0.38, 0, 0.38]) {
      box(width * 0.055, 1.26, depth, width * part, 0.86, 0, 2);
    }
  }

  return {
    root,
    dispose() {
      root.traverse((object) => { if (object instanceof Mesh) object.geometry.dispose(); });
      for (const material of materials) material.dispose();
    },
  };
}
