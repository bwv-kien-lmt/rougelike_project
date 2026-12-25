import {
  CanvasTexture, CylinderGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  OctahedronGeometry, RingGeometry, Sprite, SpriteMaterial, SRGBColorSpace,
} from 'three';
import type { GameEntity } from '../game/contracts';
import { isPracticeTarget, targetFlashSeconds } from '../game/practice-target';
import type { EntityView } from './entities';
import { combatMotion, electricStatusColor, showsDirectHit } from './impact';

export function createPracticeTargetView(entity: Readonly<GameEntity>): EntityView {
  const root = new Group();
  const body = new Group();
  root.add(body);

  const metal = new MeshStandardMaterial({ color: 0x435966, roughness: 0.64 });
  const armor = new MeshStandardMaterial({ color: 0xa0533d, roughness: 0.64 });
  const core = new MeshBasicMaterial({ color: 0xffae80 });
  const outline = new MeshBasicMaterial({ color: 0xb7cbd1 });
  const hitTint = new MeshBasicMaterial({ transparent: true, depthWrite: false });
  const sparksTint = new MeshBasicMaterial({ color: 0xffe57b });

  const base = new Mesh(new CylinderGeometry(0.46, 0.52, 0.18, 8), metal);
  base.position.y = 0.09;
  base.castShadow = true;
  root.add(base);

  const post = new Mesh(new CylinderGeometry(0.14, 0.24, 1.05, 8), metal);
  post.position.y = 0.64;
  post.castShadow = true;
  body.add(post);

  const plate = new Mesh(new CylinderGeometry(0.41, 0.52, 0.68, 8), armor);
  plate.position.y = 1.32;
  plate.castShadow = true;
  body.add(plate);

  const band = new Mesh(new CylinderGeometry(0.49, 0.51, 0.12, 8), core);
  band.position.y = 1.16;
  body.add(band);

  // The painted head reads as a target from the overhead camera.
  const bullseye = new Mesh(new RingGeometry(0.245, 0.341, 32), outline);
  bullseye.rotation.x = -Math.PI / 2;
  bullseye.position.y = 1.664;
  body.add(bullseye);
  const center = new Mesh(new CylinderGeometry(0.125, 0.125, 0.025, 16), core);
  center.position.y = 1.666;
  body.add(center);

  const boundary = new Mesh(new RingGeometry(entity.radius - 0.065, entity.radius, 32), outline);
  boundary.rotation.x = -Math.PI / 2;
  boundary.position.y = 0.027;
  root.add(boundary);

  const wave = new Mesh(new RingGeometry(0.82, 1, 32), hitTint);
  wave.rotation.x = -Math.PI / 2;
  wave.position.y = 0.04;
  root.add(wave);

  const sparks = new Group();
  const sparkGeometry = new OctahedronGeometry(0.115);
  for (let index = 0; index < 3; index += 1) {
    const angle = index * 2 * Math.PI / 3;
    const spark = new Mesh(sparkGeometry, sparksTint);
    spark.position.set(0.56 * Math.cos(angle), 0, 0.56 * Math.sin(angle));
    sparks.add(spark);
  }
  sparks.position.y = 1.96;
  root.add(sparks);

  const electricInk = new MeshBasicMaterial({ color: electricStatusColor, transparent: true, opacity: 0.74, depthWrite: false });
  const electric = new Mesh(new RingGeometry(entity.radius + 0.09, entity.radius + 0.18, 8), electricInk);
  electric.rotation.x = -Math.PI / 2;
  electric.position.y = 0.049;
  root.add(electric);

  const barCanvas = document.createElement('canvas');
  barCanvas.width = 128;
  barCanvas.height = 20;
  const ink = barCanvas.getContext('2d')!;
  const barTexture = new CanvasTexture(barCanvas);
  barTexture.colorSpace = SRGBColorSpace;
  const barMaterial = new SpriteMaterial({ map: barTexture, depthWrite: false });
  const health = new Sprite(barMaterial);
  health.scale.set(1.5, 0.235, 1);
  root.add(health);
  let lastHp = -1;

  return {
    root,
    update(current, state) {
      if (!isPracticeTarget(current)) {
        root.visible = false;
        return;
      }
      root.visible = true;
      const { hp, maxHp, stunUntil, interruptUntil, flash } = current.practice;
      const time = state.timeSeconds;
      const defeated = hp === 0;
      const stunned = !defeated && stunUntil > time;
      const interrupted = !defeated && interruptUntil > time;
      const still = combatMotion?.matches ?? false;
      const flashLeft = showsDirectHit(current) ? Math.max(0, ((flash?.until ?? 0) - time) / targetFlashSeconds) : 0;
      const heavy = flash?.impact === 'heavy';
      const pulse = 0.5 + 0.5 * Math.sin(time * 5);

      body.scale.y = defeated ? 0.22 : 1;
      body.rotation.x = stunned ? 0.15 : still ? 0 : (heavy ? 0.24 : 0.09) * flashLeft;
      armor.color.setHex(flashLeft > 0 ? (heavy ? 0xff9256 : 0xffe0b2) : 0xa0533d);
      core.color.setHex(defeated ? 0x536568 : stunned ? 0xffe57b : interrupted ? 0xfc8052 : 0xffae80);
      band.scale.setScalar(defeated || stunned || interrupted || still ? 1 : 1 + 0.06 * pulse);
      outline.color.setHex(defeated ? 0x6d858c : stunned ? 0xffe57b : 0xb7cbd1);

      wave.visible = flashLeft > 0 && !still;
      wave.scale.setScalar(0.68 + (heavy ? 0.62 : 0.34) * (1 - flashLeft));
      hitTint.color.setHex(heavy ? 0xff9256 : 0xfff1d6);
      hitTint.opacity = flashLeft;
      sparks.visible = stunned;
      sparks.rotation.y = still ? 0 : time * 6;
      electric.visible = !defeated && (current.electrifiedUntil ?? 0) > time;

      health.position.y = defeated ? 0.68 : 2.32;
      if (hp !== lastHp) {
        ink.fillStyle = '#91aab1';
        ink.fillRect(0, 0, 128, 20);
        ink.fillStyle = '#17242d';
        ink.fillRect(2, 2, 124, 16);
        ink.fillStyle = '#a1e8c3';
        ink.fillRect(2, 2, 124 * hp / maxHp, 16);
        barTexture.needsUpdate = true;
        lastHp = hp;
      }
    },
    dispose() {
      root.traverse((part) => {
        if (part instanceof Mesh && part.geometry !== sparkGeometry) part.geometry.dispose();
      });
      sparkGeometry.dispose();
      for (const material of [metal, armor, core, outline, hitTint, sparksTint, barMaterial, electricInk]) material.dispose();
      barTexture.dispose();
    },
  };
}
