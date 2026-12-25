const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { transformSync } = require('esbuild');
const { chromium } = require(process.env.PLAYWRIGHT_27 || 'playwright');

const url = process.env.VITE_27_URL || 'http://127.0.0.1:54927';
const baseline = '262943a235a5a758a27edd898b6808bb66752cea';
const pictures = process.argv.includes('--pictures');
const bench = process.argv.includes('--bench');
const smoke = process.argv.includes('--smoke');
const occlusion = process.argv.includes('--occlusion');
const beforeOcclusion = process.argv.includes('--before-occlusion');
const sizes = [{ width: 1366, height: 768 }, { width: 1280, height: 820 }];

async function fixture(browser, { before = false, oldScenery = false, viewport = sizes[0], mode = 'boss', manual = true } = {}) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  await page.route(/\/src\/main\.ts(\?|$)/, async (route) => {
    const response = await route.fetch();
    let body = await response.text();
    if (before) {
      body = body.replace('const varkhaArena = isBoss ? buildVarkhaArena(scene) : void 0;', '')
        .replace('if (!varkhaArena) buildArena(scene);', 'buildArena(scene);')
        .replace(/varkhaArena\?\.update\([^\n]*\);/, '');
      assert(!body.includes('varkhaArena'));
    }
    const clock = manual ? '{ resetClock() {} }' : 'startFrameLoop(simulation, render)';
    const three = body.match(/from\s+"([^"]+three\.js[^"]*)"/)?.[1];
    assert.ok(three, body.slice(0, 500));
    const fix = body.replace(
      'const loop = startFrameLoop(simulation, render);',
      `const loop = ${clock}; window.check27 = { simulation, scene, renderer, arenaCamera, arenaConfig, getPlayer, resetArena, ray: new Raycaster27(), sync() { entityViews.sync(state); }, draw() { needsRender = true; render(); } };`,
    );
    assert.notEqual(fix, body);
    await route.fulfill({ response, body: `import { Raycaster as Raycaster27 } from "${three}";\n${fix}` });
  });
  if (before) {
    await page.route(/\/src\/view\/varkha\.ts(\?|$)/, async (route) => {
      const response = await route.fetch();
      const current = await response.text();
      const three = current.match(/from\s+"([^"]+three\.js[^"]*)"/)?.[1];
      assert.ok(three, current.slice(0, 500));
      const raw = execFileSync('git', ['show', baseline + ':src/view/varkha.ts'], { encoding: 'utf8' });
      const body = transformSync(raw, { loader: 'ts' }).code
        .replace('from "three"', 'from "' + three + '"')
        .replace('from "../game/boss"', 'from "/src/game/boss.ts"')
        .replace('from "./impact"', 'from "/src/view/impact.ts"');
      await route.fulfill({ response, body });
    });
  }
  if (oldScenery) {
    await page.route(/\/src\/view\/varkha-arena\.ts(\?|$)/, async (route) => {
      const response = await route.fetch();
      const current = await response.text();
      const three = current.match(/from\s+"([^"]+three\.js[^"]*)"/)?.[1];
      assert.ok(three, current.slice(0, 500));
      const raw = execFileSync('git', ['show', 'cf765c61580e33dba319e0e7a8e91e20f6921154:src/view/varkha-arena.ts'], { encoding: 'utf8' });
      const body = transformSync(raw, { loader: 'ts' }).code
        .replace('from "three"', 'from "' + three + '"')
        .replace('from "../game/config"', 'from "/src/game/config.ts"');
      await route.fulfill({ response, body });
    });
  }
  await page.goto(mode === 'training' ? url : `${url}/?encounter=${mode}`);
  await page.waitForFunction(() => !!window.check27, undefined, { timeout: 10000 }).catch((error) => {
    throw new Error(errors.join('\n') || error.message);
  });
  const start = page.getByRole('button', { name: mode === 'arena' ? 'Bắt đầu đợt 1' : 'Bắt đầu', exact: true });
  if (mode !== 'training') await start.click();
  assert.equal(await page.evaluate(() => window.check27.simulation.state.paused), false);
  return { page, errors };
}

async function screenshot(page, tag, caption = '') {
  await page.evaluate((caption) => {
    window.check27.draw();
    if (!caption) return;
    let label = document.querySelector('#anh-kiem-tra-27');
    if (!label) {
      label = document.createElement('p');
      label.id = 'anh-kiem-tra-27';
      label.style.cssText = 'position:absolute;top:8px;left:8px;z-index:5;margin:0;padding:5px 9px;background:#152423;color:#e6ffee;font:600 13px system-ui;border-radius:4px;pointer-events:none';
      document.querySelector('#viewport').append(label);
    }
    label.textContent = caption;
  }, caption === true ? 'Kiểm tra dàn dựng · Gửi đòn mẫu để chuyển pha' : caption);
  const suffix = page.viewportSize().width === 1280 ? '-1280' : '';
  await page.screenshot({ path: `docs/anh-27/${tag}${suffix}.jpg`, type: 'jpeg', quality: 91, animations: 'disabled' });
}

async function setCamera(page, azimuth, elevation) {
  await page.evaluate(({ azimuth, elevation }) => {
    for (const [id, value] of Object.entries({ azimuth, elevation })) {
      const slider = document.querySelector('#camera-' + id);
      slider.value = value;
      slider.dispatchEvent(new Event('input'));
    }
    window.check27.draw();
  }, { azimuth, elevation });
}

async function blockedCornerSamples(page) {
  return page.evaluate(() => {
    const { arenaCamera, getPlayer, simulation, scene, ray } = window.check27;
    const scenery = scene.getObjectByName('Giao lộ Khe Nứt');
    const { x, z } = getPlayer(simulation.state).position;
    arenaCamera.camera.getWorldDirection(ray.ray.direction);
    ray.far = 9.99;
    let blocked = 0;
    for (const [dx, y, dz] of [[0, 0.65, 0], [0, 1.10, 0], [-0.25, 0.059, -0.25], [0.25, 0.059, 0.25]]) {
      ray.ray.origin.set(x + dx, y, z + dz).addScaledVector(ray.ray.direction, -10);
      if (ray.intersectObject(scenery, true).length) blocked++;
    }
    return blocked;
  });
}

async function cornerOcclusion(browser, oldScenery) {
  for (const azimuth of [140, 142]) {
    const { page, errors } = await fixture(browser, { oldScenery });
    await setCamera(page, azimuth, 30);
    await page.keyboard.down('KeyD');
    const state = await page.evaluate(() => {
      const { simulation, getPlayer, draw } = window.check27;
      for (let i = 0; i < 251; i++) simulation.step();
      draw();
      const { x, z } = getPlayer(simulation.state).position;
      const boss = simulation.state.entities.get('varkha');
      return { x, z, purple: boss.telegraphs.some(({ attack, state }) => attack === 'fissures' && state === 'warning') };
    });
    assert.deepEqual(state, { x: -12.55, z: -9.55, purple: true });
    await page.keyboard.up('KeyD');
    const blocked = await blockedCornerSamples(page);
    assert.equal(blocked > 0, oldScenery, `${azimuth}°/30°: ${blocked} tia bị che`);
    const label = oldScenery ? 'Trước sửa' : 'Sau sửa';
    const file = oldScenery ? 'truoc' : 'sau';
    await screenshot(page, `goc-thap-${azimuth}-${file}`, `${label} · ${azimuth}°/30°/100% · Bước 251 · Giữ D từ đầu trận`);
    if (!oldScenery && azimuth === 140) {
      await setCamera(page, 22, 55);
      assert.equal(await blockedCornerSamples(page), 0);
      await screenshot(page, 'goc-mac-dinh-sau', 'Sau sửa · 22°/55°/100% · Cùng vị trí và bước mô phỏng');
    }
    assert.deepEqual(errors, []);
    console.log(`${label} ${azimuth}°/30°`, { ...state, blocked });
    await page.close();
  }
  if (!oldScenery) await checkOtherViews(browser);
}

async function checkOtherViews(browser) {
  const { page, errors } = await fixture(browser);
  const views = [
    [-140, 30, -1, 1], [-40, 30, 1, 1], [40, 30, 1, -1],
    [90, 30, 0, -1], [-90, 30, 0, 1], [0, 32, 1, 0], [180, 35, -1, 0],
  ];
  for (const [azimuth, elevation, signX, signZ] of views) {
    await page.keyboard.press('KeyR');
    await setCamera(page, azimuth, elevation);
    await page.getByRole('button', { name: 'Bắt đầu', exact: true }).click();
    await page.keyboard.down('KeyD');
    const state = await page.evaluate(() => {
      const { simulation, getPlayer, draw } = window.check27;
      for (let i = 0; i < 251; i++) simulation.step();
      draw();
      const { x, z } = getPlayer(simulation.state).position;
      return { x, z };
    });
    await page.keyboard.up('KeyD');
    assert.ok(Math.abs(state.x - signX * 12.55) < 0.001, JSON.stringify(state));
    assert.ok(Math.abs(state.z - signZ * 9.55) < 0.001, JSON.stringify(state));
    assert.equal(await blockedCornerSamples(page), 0, `Có vật che ở ${azimuth}°/${elevation}°`);
    if (azimuth === -40) {
      await screenshot(page, 'goc-thap-doi-dien-sau', 'Sau sửa · −40°/30°/100% · Góc đối diện · Bước 251');
    }
    console.log(`Góc bổ sung ${azimuth}°/${elevation}°`, state);
  }
  const readScales = () => page.evaluate(() => window.check27.scene.getObjectByName('Giao lộ Khe Nứt').children
    .filter(({ isGroup }) => isGroup).map(({ scale }) => scale.y));
  await setCamera(page, 140, 30);
  const low = await readScales();
  for (const [azimuth, elevation] of [[22, 55], [-90, 30], [142, 30], [140, 55], [140, 30]]) {
    await setCamera(page, azimuth, elevation);
  }
  assert.deepEqual(await readScales(), low, 'Trở lại cùng góc phải khôi phục đúng chiều cao');
  assert.deepEqual(errors, []);
  await page.close();
}

async function samples(browser, viewport) {
  const { page, errors } = await fixture(browser, { viewport });
  const wide = viewport.width === 1366;
  const canvas = await page.locator('#arena').boundingBox();
  await page.mouse.move(canvas.x + canvas.width * 0.62, canvas.y + canvas.height * 0.67);
  await page.evaluate(() => {
    const { simulation, draw, getPlayer, scene, sync } = window.check27;
    const state = simulation.state;
    const boss = () => state.entities.get('varkha');
    const player = () => getPlayer(state);
    const until = (pass, max = 1500) => {
      while (!pass() && max-- > 0) {
        simulation.step();
        sync();
      }
      if (!pass()) throw new Error('Không tìm thấy trạng thái Varkha: ' + JSON.stringify(boss().pose));
      draw();
    };
    const sample = (damage) => simulation.dispatch({ type: 'attack', attack: {
      id: 'kiem-tra-27-' + state.tick, sourceId: player().id, targetId: boss().id,
      area: { shape: 'circle', center: boss().position, radius: 0 }, impact: 'heavy', damage,
    } });
    const move = (x, z) => simulation.dispatch({ type: 'move', direction: { x, z } });
    window.capture27 = { until, boss, player, sample, move };
    until(() => boss().pose.stage === 'locked' && state.timeSeconds - boss().pose.stageStartedAt > 0.20);
    if (boss().telegraphs[0]?.area.shape !== 'capsule') throw new Error('Thiếu vùng báo húc');
    if (!scene.getObjectByName('Giao lộ Khe Nứt')) throw new Error('Thiếu đấu trường');
  });
  assert.equal(await page.locator('#combat-warning').textContent(), 'Varkha đã khóa hướng húc');
  if (wide) await screenshot(page, 'pha-1-huc');

  await page.evaluate(() => {
    const { until, boss, sample } = window.capture27;
    const { simulation } = window.check27;
    sample(1500);
    until(() => boss().pose.stage === 'breaking' && simulation.state.timeSeconds - boss().pose.stageStartedAt > 0.42);
    if (boss().pose.phase !== 2 || boss().telegraphs.length) throw new Error('Sai lúc chuyển pha');
  });
  assert.equal(await page.locator('.boss-hud-action').textContent(), 'Vỡ giáp');
  if (wide) await screenshot(page, 'pha-2-vo-giap', true);

  await page.evaluate(() => {
    const { until, boss, move } = window.capture27;
    const { simulation } = window.check27;
    until(() => boss().pose.stage === 'locked');
    move(1, 0);
    until(() => boss().pose.stage === 'striking' && boss().telegraphs.some((z) => z.area.shape === 'capsule'));
    until(() => boss().telegraphs.some((z) => z.id.endsWith('-echo') && z.state === 'warning') &&
      !boss().telegraphs.some((z) => z.area.shape === 'capsule' && z.state === 'active'));
    move(0, 0);
  });
  assert.equal(await page.locator('#combat-warning').textContent(), 'Vòng nổ trễ sắp nổ');
  if (wide) await screenshot(page, 'pha-2-no-tre', true);
  await page.evaluate(() => {
    const { until, boss } = window.capture27;
    until(() => boss().telegraphs.some((z) => z.id.endsWith('-echo') && z.state === 'active'));
  });
  assert.equal(await page.locator('#combat-warning').textContent(), 'Vòng nổ trễ đang nổ');
  await page.evaluate(() => {
    const { until, boss } = window.capture27;
    until(() => boss().telegraphs.some((z) => z.attack === 'fissures' && z.state === 'warning'));
  });
  assert.equal(await page.locator('#combat-warning').textContent(), 'Vết nứt sắp bùng');
  if (wide) await screenshot(page, 'pha-2-vet-nut', true);

  await page.evaluate(() => {
    const { until, boss, move, player } = window.capture27;
    move(0, -1);
    until(() => player().position.z < -0.7);
    move(0, 0);
    until(() => boss().pose.attack === 'quake' && boss().pose.stage === 'windup' &&
      boss().telegraphs.some((z) => z.area.shape === 'annulus') &&
      window.check27.simulation.state.timeSeconds - boss().pose.stageStartedAt > 0.57);
  });
  assert.equal(await page.locator('#combat-warning').textContent(), 'Varkha sắp bổ chấn động');
  await screenshot(page, 'pha-2-vong-chan-dong', true);
  await page.evaluate(() => {
    const { until, boss } = window.capture27;
    until(() => boss().telegraphs.some((z) => z.area.shape === 'annulus' && z.state === 'active'));
  });
  assert.equal(await page.locator('#combat-warning').textContent(), 'Sóng chấn động đang lan');
  if (wide) await screenshot(page, 'pha-2-song-dang-lan', true);

  await page.evaluate(() => {
    const { until, boss, move } = window.capture27;
    move(0, 0);
    until(() => boss().pose.exposedCore);
  });
  assert.equal(await page.locator('.boss-hud-action').textContent(), 'Lộ lõi · Áp sát phản công');
  assert.equal(await page.locator('#combat-warning').textContent(), 'Chưa có đòn báo trước');
  if (wide) await screenshot(page, 'pha-2-loi-mo', true);
  await checkBossImpacts(page);
  const runs = await page.evaluate(() => {
    const { simulation, draw, renderer } = window.check27;
    const memory = () => renderer.info.memory.geometries;
    const runs = [];
    for (let i = 0; i < 5; i++) {
      window.check27.resetArena();
      draw();
      if (simulation.state.entities.get('varkha').pose.phase !== 1) throw new Error('Chưa đặt lại pha');
      runs.push(memory());
    }
    if (!runs.every((count) => count === runs[0])) throw new Error('Bộ nhớ hình học tăng: ' + runs);
    return runs;
  });
  await checkReducedMotion(page);
  console.log(`Varkha ${viewport.width}×${viewport.height}: vùng báo, hiệu ứng và giảm chuyển động đạt.`, runs);
  assert.deepEqual(errors, []);
  await page.close();
}

async function checkBossImpacts(page) {
  await page.evaluate(() => {
    const { simulation, scene, draw } = window.check27;
    const { boss, player, sample, until } = window.capture27;
    const model = scene.getObjectByName('Varkha');
    const impacts = scene.getObjectByName('combat-impacts');
    const burst = (kind) => impacts.children.find((node) => node.visible && node.name === kind);

    sample(20);
    simulation.step();
    draw();
    if (!(burst('tap')?.position.y > 1)) throw new Error('Thiếu tia trúng ngang thân');
    let flash = false;
    model.getObjectByName('Thân Varkha').traverse((node) => {
      if (node.material?.emissive.getHex() === 0xff7047 && node.material.emissiveIntensity > 0) flash = true;
    });
    if (!flash) throw new Error('Thiếu chớp sáng khi Varkha trúng đòn');

    player().position = { x: boss().position.x - 2.1, z: boss().position.z };
    const aim = { x: boss().position.x + 1.4, z: boss().position.z };
    simulation.dispatch({ type: 'primary', phase: 'pressed', aim });
    for (let i = 0; i < 14; i++) simulation.step();
    simulation.dispatch({ type: 'primary', phase: 'released', gesture: 'hold', aim });
    const finish = simulation.state.tick + 100;
    until(() => {
      draw();
      return !!burst('electric');
    }, 100);
    const electric = model.children.find((node) => node.geometry?.type === 'RingGeometry');
    if (simulation.state.tick >= finish || player().energy !== 35 || !electric?.visible ||
      !(burst('electric').position.y >= 0.65)) {
      throw new Error('Thiếu nhịp tia hoặc vòng nhiễm điện trên Varkha');
    }
  });
}

async function checkReducedMotion(page) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.evaluate(() => {
    const { simulation, draw, scene } = window.check27;
    simulation.setPaused(false);
    const boss = scene.getObjectByName('Varkha');
    const body = boss.getObjectByName('Thân Varkha');
    const core = body.getObjectByName('Lõi Varkha');
    const rift = scene.getObjectByName('Giao lộ Khe Nứt');
    const sample = () => {
      draw();
      let shimmer;
      rift.traverse((node) => {
        if (node.material?.uniforms?.time) shimmer = node.material.uniforms.time.value;
      });
      return [body.position.y, core.rotation.y, shimmer];
    };
    const first = sample();
    for (let i = 0; i < 7; i++) simulation.step();
    const second = sample();
    if (String(first) !== '0,0,0' || String(second) !== String(first)) {
      throw new Error(`Giảm chuyển động: ${first} → ${second}`);
    }
  });
}

async function normalPlay(browser, viewport, mode) {
  const { page, errors } = await fixture(browser, { viewport, mode, manual: false });
  const boss = mode === 'boss';
  assert.equal(await page.locator('[aria-current=page]').getAttribute('data-mode'), mode);
  assert.equal(await page.locator('.boss-hud').count(), Number(boss));
  assert.equal(await page.getByRole('heading', { name: 'Máu Keneji', exact: true }).count(), 1);
  assert.equal(await page.getByRole('heading', { name: 'Báo đòn', exact: true }).count(), 1);
  assert.equal(await page.getByRole('progressbar', { name: 'Máu Keneji', exact: true }).count(), 1);
  assert.equal(await page.getByRole('progressbar', { name: 'Máu Varkha', exact: true }).count(), Number(boss));
  assert.deepEqual(await page.locator('#camera-sliders input').evaluateAll((sliders) => sliders.map(({value}) => value)), ['22', '55', '100']);

  const layout = await page.evaluate(() => {
    const { arenaConfig, arenaCamera, scene } = window.check27;
    const { camera } = arenaCamera;
    const canvas = document.querySelector('#arena').getBoundingClientRect();
    const hud = document.querySelector('.combat-hud').getBoundingClientRect();
    const point = camera.position.clone();
    let margin = Infinity;
    for (const x of [-arenaConfig.halfWidth, arenaConfig.halfWidth]) {
      for (const z of [-arenaConfig.halfDepth, arenaConfig.halfDepth]) {
        point.set(x, 0, z).project(camera);
        margin = Math.min(margin, (1 - Math.abs(point.x)) * canvas.width / 2, (1 - Math.abs(point.y)) * canvas.height / 2);
      }
    }
    return {
      margin: Math.round(margin),
      size: [Math.round(canvas.width), Math.round(canvas.height)],
      hasRift: !!scene.getObjectByName('Giao lộ Khe Nứt'),
      hudFits: hud.bottom <= innerHeight + 1 && canvas.bottom <= hud.top,
      horizontalOverflow: document.documentElement.scrollWidth > innerWidth,
    };
  });
  assert.ok(layout.margin > 0 && layout.hudFits && !layout.horizontalOverflow && layout.hasRift === boss, JSON.stringify(layout));
  await page.waitForFunction(() => window.check27.simulation.state.tick > 0);
  const canvas = await page.locator('#arena').boundingBox();
  await page.mouse.click(canvas.x + canvas.width * 0.54, canvas.y + canvas.height * 0.62, { button: 'right' });
  await page.waitForFunction(() => /búa/i.test(document.querySelector('#strike-readout').textContent));
  await page.keyboard.down('KeyD');
  await page.keyboard.press('Space');
  await page.keyboard.up('KeyD');
  await page.waitForFunction(() => document.querySelector('#dash-readout').textContent.startsWith('1/2'));
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(() => window.check27.simulation.state.paused), true);
  await page.keyboard.press('KeyR');
  if (boss) {
    assert.equal(await page.locator('.boss-hud-phase').textContent(), 'Pha 1 · Giáp nguyên');
    assert.equal(await page.locator('.boss-hud-health').textContent(), 'Varkha 1650/1650 HP');
  }
  console.log(`${mode} ${viewport.width}×${viewport.height}`, layout);
  assert.deepEqual(errors, []);
  await page.close();
}

async function performanceRun(browser, before) {
  const { page, errors } = await fixture(browser, { before });
  const metrics = await page.evaluate(async () => {
    const { simulation, draw, renderer, resetArena } = window.check27;
    const gl = renderer.getContext();
    const submit = [];
    const synchronized = [];
    const calls = [];
    const triangles = [];
    const frames = [];
    const measure = async () => {
      resetArena();
      simulation.setPaused(false);
      for (let i = 0; i < 142; i++) {
        const frame = await new Promise(requestAnimationFrame);
        simulation.step();
        if (i === 74) simulation.dispatch({ type: 'move', direction: { x: 1, z: 0 } });
        if (i === 104) simulation.dispatch({ type: 'move', direction: { x: 0, z: 0 } });
        const t0 = performance.now();
        draw();
        const time = performance.now();
        gl.finish();
        const done = performance.now();
        if (i >= 30) {
          submit.push(time - t0);
          synchronized.push(done - t0);
          calls.push(renderer.info.render.calls);
          triangles.push(renderer.info.render.triangles);
          frames.push(frame);
        }
      }
    };
    await measure();
    const stats = (list) => {
      const ordered = [...list].sort((a, b) => a - b);
      return [ordered[Math.floor(ordered.length * 0.5)], ordered[Math.floor(ordered.length * 0.95)]];
    };
    const rect = renderer.domElement.getBoundingClientRect();
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    return {
      backend: ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL), size: [rect.width, rect.height], frames: frames.length,
      submit: stats(submit), synced: stats(synchronized), calls: stats(calls), triangles: stats(triangles),
      raf: stats(frames.slice(1).map((ts, i) => ts - frames[i])),
    };
  });
  assert.deepEqual(errors, []);
  await page.close();
  return metrics;
}

(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    if (pictures) for (const viewport of sizes) await samples(browser, viewport);
    if (beforeOcclusion) await cornerOcclusion(browser, true);
    if (occlusion) await cornerOcclusion(browser, false);
    if (smoke) {
      for (const viewport of sizes) {
        for (const mode of ['training', 'charger', 'shooter', 'arena', 'boss']) await normalPlay(browser, viewport, mode);
      }
    }
    if (bench) {
      for (const before of [true, false]) console.log(before ? 'main' : '#27', await performanceRun(browser, before));
    }
  } finally {
    await browser.close();
  }
})().catch((error) => { console.error(error); process.exitCode = 1; });
