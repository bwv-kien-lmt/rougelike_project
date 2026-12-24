import {
  BoxGeometry, CanvasTexture, DirectionalLight, Fog, Group, HemisphereLight, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, PlaneGeometry, RingGeometry, SRGBColorSpace,
} from 'three';
import type { Material, Scene } from 'three';
import { arenaConfig } from '../game/config';

function seededRandom() {
  let seed = 129733;
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function makeAsphalt(width: number, depth: number) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 768;
  const ink = canvas.getContext('2d')!;
  const random = seededRandom();
  ink.setTransform(canvas.width / width, 0, 0, canvas.height / depth, 0, 0);
  ink.fillStyle = '#434d4c';
  ink.fillRect(0, 0, width, depth);

  // Patches, aggregate and scars all lie flush with the drivable courtyard.
  for (let i = 0; i < 90; i += 1) {
    ink.fillStyle = i % 3 === 0 ? '#77817c1a' : '#141d2322';
    ink.fillRect(random() * width, random() * depth, 0.45 + random() * 5, 0.09 + random() * 2.4);
  }
  for (let i = 0; i < 18000; i += 1) {
    ink.fillStyle = i % 2 === 0 ? '#1c262b44' : '#9ea19528';
    ink.fillRect(random() * width, random() * depth, 0.016 + random() * 0.075, 0.016 + random() * 0.055);
  }

  ink.lineWidth = 0.032;
  ink.strokeStyle = '#293538';
  for (const row of [4, 10, 16]) {
    ink.beginPath();
    ink.moveTo(0, row);
    ink.lineTo(width, row);
    for (let x = 5 + row % 3; x < width; x += 6) {
      ink.moveTo(x, row - 6);
      ink.lineTo(x, row);
    }
    ink.stroke();
  }
  for (let crack = 0; crack < 34; crack += 1) {
    let x = random() * width;
    let z = random() * depth;
    if (x > 5 && x < width - 5 && z > 4 && z < depth - 4) continue;
    ink.beginPath();
    ink.moveTo(x, z);
    for (let joint = 0; joint < 6; joint += 1) {
      x += (random() - 0.5) * 0.8;
      z += (random() - 0.5) * 0.95;
      ink.lineTo(x, z);
    }
    ink.stroke();
  }

  ink.strokeStyle = '#a19b7977';
  ink.lineWidth = 0.07;
  ink.strokeRect(0.28, 0.28, width - 0.56, depth - 0.56);
  ink.fillStyle = '#b9b39b58';
  for (const x of [width * 0.32, width * 0.68]) {
    for (const z of [1.48, depth - 1.48]) {
      ink.fillRect(x - 0.48, z, 0.96, 0.066);
      ink.fillRect(x - 0.33, z + 0.14, 0.66, 0.044);
    }
  }
  for (let i = 0; i < 1200; i += 1) {
    ink.fillStyle = '#47504d48';
    ink.fillRect(random() * width, random() * depth, 0.07, 0.028);
  }

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function buildArena(scene: Scene) {
  const { halfWidth, halfDepth, spawn } = arenaConfig;
  const width = halfWidth * 2;
  const depth = halfDepth * 2;
  const structure = new Group();
  scene.add(structure);
  scene.fog = new Fog(0x10181a, 37, 72);

  const asphalt = new MeshStandardMaterial({ map: makeAsphalt(width, depth), roughness: 0.98 });
  const street = new MeshStandardMaterial({ color: 0x283133, roughness: 1 });
  const curb = new MeshStandardMaterial({ color: 0x77817b, roughness: 0.94 });
  const concrete = new MeshStandardMaterial({ color: 0x666e65, roughness: 0.94 });
  const pale = new MeshStandardMaterial({ color: 0x8d8c77, roughness: 0.98 });
  const brick = new MeshStandardMaterial({ color: 0x675047, roughness: 1 });
  const steel = new MeshStandardMaterial({ color: 0x3c5557, metalness: 0.34, roughness: 0.72 });
  const rust = new MeshStandardMaterial({ color: 0x99704e, roughness: 0.9 });
  const paint = new MeshBasicMaterial({ color: 0x939479 });
  const stripes = new MeshBasicMaterial({ color: 0xb2915d });

  function box(size: [number, number, number], at: [number, number, number], material: Material, shadow = false) {
    const block = new Mesh(new BoxGeometry(...size), material);
    block.position.set(...at);
    block.castShadow = shadow;
    block.receiveShadow = true;
    structure.add(block);
    return block;
  }

  const streetBed = new Mesh(new PlaneGeometry(130, 130), street);
  streetBed.rotation.x = -Math.PI / 2;
  streetBed.position.y = -0.31;
  streetBed.receiveShadow = true;
  structure.add(streetBed);

  box([width + 0.68, 0.16, depth + 0.68], [0, -0.18, 0], curb);
  box([width, 0.16, depth], [0, -0.085, 0], concrete);
  const ground = new Mesh(new PlaneGeometry(width, depth), asphalt);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  structure.add(ground);

  const spawnPad = new Mesh(new RingGeometry(0.96, 1.005, 64), paint);
  spawnPad.rotation.x = -Math.PI / 2;
  spawnPad.position.set(spawn.x, 0.007, spawn.z);
  structure.add(spawnPad);
  for (const side of [-1, 1]) {
    for (const x of [-halfWidth + 1.05, halfWidth - 1.05]) {
      const z = side * (halfDepth - 0.74);
      for (let index = 0; index < 4; index += 1) {
        const line = box([0.084, 0.006, 0.64], [x + (index - 1.5) * 0.2, 0.009, z], stripes);
        line.rotation.y = -Math.PI / 4;
      }
    }
    for (const x of [-10.8, -5.4, 0, 5.4, 10.8]) {
      box([1.65, 0.012, 0.075], [x, -0.297, side * (halfDepth + 2.1)], paint);
    }
    for (const z of [-6.9, 0, 6.9]) {
      box([0.075, 0.012, 1.52], [side * (halfWidth + 2.05), -0.297, z], paint);
    }
  }

  const random = seededRandom();
  function rubble(x: number, z: number) {
    for (let i = 0; i < 10; i += 1) {
      const h = 0.11 + random() * 0.37;
      const chunk = box([0.16 + random() * 0.65, h, 0.15 + random() * 0.75],
        [x + (random() - 0.5) * 2.8, -0.28 + h / 2, z + (random() - 0.5) * 1.7],
        i % 4 === 0 ? brick : concrete, true);
      chunk.rotation.set((random() - 0.5) * 0.65, random() * Math.PI, 0.22);
    }
  }

  // Broken façades sit beyond the curb, set back from approaching players.
  function façade(x: number, z: number, height: number) {
    const facing = z < 0 ? 1 : -1;
    const front = z + facing * 0.85;
    box([4.5, 0.19, 2.2], [x, -0.24, z], curb);
    box([4.1, 0.34, 1.9], [x, 0.03, z], brick, true);
    for (const [index, offset] of [-1.75, -0.42, 1.73].entries()) {
      const h = height * [1, 0.72, 0.46][index];
      box([0.38, h, 1.8], [x + offset, h / 2 - 0.16, z], concrete, true);
      box([0.43, h * 0.74, 0.16], [x + offset, h * 0.37 - 0.12, front + facing * 0.12], pale, true);
      const rod = box([0.05, 0.47, 0.05], [x + offset + 0.09, h + 0.034, z + 0.1], rust, true);
      rod.rotation.z = (index - 1) * 0.22;
    }
    box([1.74, 0.22, 1.94], [x - 1.05, height * 0.58, z], concrete, true);
    const fallen = box([2.24, 0.24, 1.48], [x + 0.78, 0.43, z], pale, true);
    fallen.rotation.z = -0.3 * facing;
    for (const offset of [-1.27, -1.0, -0.73]) {
      box([0.067, height * 0.52, 0.052], [x + offset, height * 0.28, front], steel, true);
    }
    rubble(x + 0.53, z + facing * 1.52);
  }

  façade(-8.7, -halfDepth - 4.25, 3.75);
  façade(2.2, -halfDepth - 4.3, 2.76);
  façade(10.2, halfDepth + 4.8, 2.45);
  rubble(-8.3, halfDepth + 2.45);
  rubble(2.7, halfDepth + 2.55);
  rubble(10.3, -halfDepth - 2.55);

  for (const side of [-1, 1]) {
    const x = side * (halfWidth + 1.05);
    for (const z of [-5.4, 3.8]) {
      box([0.72, 0.47, 2.1], [x, -0.04, z], concrete, true);
      box([0.63, 0.13, 1.84], [x, 0.26, z], pale, true);
      for (const offset of [-0.65, 0, 0.65]) {
        box([0.035, 0.085, 0.25], [x - side * 0.37, 0.09, z + offset], stripes);
      }
      rubble(side * (halfWidth + 3.2), z + 1.7);
    }
  }

  const daylight = new DirectionalLight(0xffe2c4, 2.5);
  daylight.position.set(-10, 22, -12);
  daylight.castShadow = true;
  daylight.shadow.mapSize.set(2048, 2048);
  daylight.shadow.camera.left = -23;
  daylight.shadow.camera.right = 23;
  daylight.shadow.camera.top = 23;
  daylight.shadow.camera.bottom = -23;
  daylight.shadow.camera.far = 57;
  daylight.shadow.normalBias = 0.026;
  scene.add(daylight, new HemisphereLight(0xa1c7d1, 0x717367, 1.48));
}

export function buildAimIndicator() {
  const marker = new Group();
  const ink = new MeshBasicMaterial({ color: 0xabfff4, depthWrite: false, fog: false });
  const ring = new Mesh(new RingGeometry(0.32, 0.376, 40), ink);
  ring.rotation.x = -Math.PI / 2;
  marker.add(ring);

  const dot = new Mesh(new PlaneGeometry(0.09, 0.09), ink);
  dot.rotation.set(-Math.PI / 2, 0, Math.PI / 4);
  marker.add(dot);

  for (let n = 0; n < 4; n += 1) {
    const angle = n * Math.PI / 2;
    const tick = new Mesh(new PlaneGeometry(0.045, 0.19), ink);
    tick.rotation.set(-Math.PI / 2, 0, angle);
    tick.position.set(Math.sin(angle) * 0.43, 0, Math.cos(angle) * 0.43);
    marker.add(tick);
  }
  return marker;
}
