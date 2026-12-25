const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { transformSync } = require('esbuild');
const { chromium } = require(process.env.PLAYWRIGHT_28 || 'playwright');

const dev = process.env.VITE_28_URL || 'http://127.0.0.1:54928';
const viewport = { width: 1366, height: 768 };
const hardware = process.argv.includes('--gpu');
const pictureDir = process.env.ANH_28;
const percentiles = (values) => {
  assert.ok(values.length);
  const sorted = values.slice().sort((a, b) => a - b);
  return [0.5, 0.95].map((p) => +sorted[Math.floor(p * sorted.length)].toFixed(2));
};
const fps = (frames) => +(1000 * frames.length / frames.reduce((sum, ms) => sum + ms, 0)).toFixed(2);

// Chỉ bộc lộ trạng thái trong trang đo. Mã game và bản build vẫn dùng vòng lặp thật.
async function fixture(browser, {
  manual = false, shadows = 2048, reducedMotion = 'no-preference', mode = 'boss', oldHammer = false, light = false,
} = {}) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1, reducedMotion });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  if (oldHammer) await page.route(/\/src\/view\/keneji\.ts(\?|$)/, async (route) => {
    const response = await route.fetch();
    const dependency = (await response.text()).match(/from "([^"]+three\.js[^"]*)"/)?.[1];
    assert.ok(dependency, 'Không tìm thấy mô-đun Three.js của Vite');
    const original = execFileSync('git', ['show', '3cf5a3b:src/view/keneji.ts'], { encoding: 'utf8' });
    const body = transformSync(original, { loader: 'ts' }).code.replace('from "three"', `from "${dependency}"`);
    await route.fulfill({ response, body });
  });
  await page.route(/\/src\/main\.ts(\?|$)/, async (route) => {
    const response = await route.fetch();
    const source = await response.text();
    const loop = 'const loop = startFrameLoop(simulation, render);';
    const draw = 'renderer.render(scene, arenaCamera.camera);';
    assert.ok(source.includes(loop) && source.includes(draw));
    const body = source.replace(loop, `
      const light = scene.children.find((node) => node.isDirectionalLight && node.castShadow);
      if (!light) throw new Error('Thiếu đèn đổ bóng');
      ${shadows === null ? '' : `light.shadow.mapSize.set(${shadows}, ${shadows});`}
      const loop = ${manual ? '{ resetClock() {} }' : 'startFrameLoop(simulation, render)'};
      window.do28 = {
        simulation, renderer, scene, arenaCamera, getPlayer, getCombatHealth, boss, entityViews,
        draw() { needsRender = true; render(); },
      };
    `).replace(draw, `\n${draw}\nwindow.do28?.afterDraw?.();`);
    await route.fulfill({ response, body });
  });
  await page.goto(new URL(`?encounter=${mode}${light ? '&bong=nhe' : ''}`, dev).href);
  await page.waitForFunction(() => !!window.do28);
  const environment = await page.evaluate(() => {
    const { renderer } = window.do28;
    const gl = renderer.getContext();
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    return {
      gpu: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
      viewport: [innerWidth, innerHeight], dpr: devicePixelRatio,
      canvas: [gl.drawingBufferWidth, gl.drawingBufferHeight],
    };
  });
  const software = /swiftshader|microsoft basic render|warp|llvmpipe/i.test(environment.gpu);
  assert.equal(software, !hardware, environment.gpu);
  if (mode !== 'training' || await page.locator('#resume').isVisible()) await page.locator('#resume').click();
  return { page, environment, errors };
}

async function shadowRun(browser, shadows, takePictures) {
  const { page, environment, errors } = await fixture(browser, { manual: true, shadows });
  const sample = await page.evaluate(async (takePictures) => {
    const { simulation, renderer, draw, getPlayer, getCombatHealth } = window.do28;
    const state = simulation.state;
    const enemy = () => state.entities.get('varkha');
    const player = () => getPlayer(state);
    const step = () => {
      const health = getCombatHealth(player());
      health.hp = health.maxHp;
      simulation.step();
    };
    // Chuyển pha tại cùng tick để so sánh cùng cảnh. Mẫu này không dùng để đánh giá độ khó.
    simulation.dispatch({ type: 'attack', attack: {
      id: 'do-28-chuyen-pha', sourceId: player().id, targetId: 'varkha',
      area: { shape: 'circle', center: enemy().position, radius: 0 }, impact: 'heavy', damage: 1500,
    } });
    const samples = [];
    let previous;
    for (let frame = 0; frame < 24 + 112; frame++) {
      const next = await new Promise(requestAnimationFrame);
      for (let i = 0; i < 3; i++) step();
      draw();
      if (frame >= 24 && previous !== undefined) {
        samples.push([next - previous, renderer.info.render.calls, renderer.info.render.triangles]);
      }
      previous = next;
    }
    if (takePictures) {
      for (let i = 0; i < 500 && !enemy().telegraphs.some((zone) =>
        zone.attack === 'quake' && zone.state === 'warning'); i++) step();
      draw();
    }
    const light = window.do28.scene.children.find((node) => node.isDirectionalLight && node.castShadow);
    return { samples, tick: state.tick, phase: enemy().pose.phase, map: light.shadow.map.width,
      warning: document.querySelector('#combat-warning').value };
  }, takePictures);
  assert.equal(sample.phase, 2);
  assert.equal(sample.map, shadows);
  if (takePictures) {
    assert.match(sample.warning, /chấn động/);
    mkdirSync(pictureDir, { recursive: true });
    await page.screenshot({ path: join(pictureDir, `bong-${shadows}.png`) });
  }
  assert.deepEqual(errors, []);
  await page.close();
  return {
    shadows, environment, tickAnh: takePictures ? sample.tick : undefined, n: sample.samples.length,
    fps: fps(sample.samples.map(([interval]) => interval)),
    khungMs: percentiles(sample.samples.map(([interval]) => interval)),
    luotVe: percentiles(sample.samples.map(([, calls]) => calls)),
    tamGiac: percentiles(sample.samples.map(([, , triangles]) => triangles)),
  };
}

async function replayRuns(browser) {
  const light = process.argv.includes('--nhe');
  const { page, environment, errors } = await fixture(browser, {
    shadows: null, light,
  });
  const mapSize = await page.evaluate(() => window.do28.scene.children.find((node) =>
    node.isDirectionalLight && node.castShadow).shadow.mapSize.x);
  assert.equal(mapSize, light ? 1024 : 2048);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Performance.enable');
  const heap = async () => (await cdp.send('Runtime.getHeapUsage')).usedSize / 1048576;
  const kept = async () => {
    await cdp.send('HeapProfiler.collectGarbage');
    return +(await heap()).toFixed(2);
  };
  await page.locator('#arena').focus();
  await page.evaluate(() => {
    const harness = window.do28;
    let press;
    window.addEventListener('keydown', (event) => {
      if (event.code !== 'KeyD' || event.repeat) return;
      const { x, z } = harness.getPlayer(harness.simulation.state).position;
      press = { x, z, eventAt: event.timeStamp };
    }, { capture: true });
    harness.samples = null;
    harness.afterDraw = () => {
      if (!harness.samples) return;
      const now = performance.now();
      const { x, z } = harness.getPlayer(harness.simulation.state).position;
      harness.samples.draws.push(now);
      harness.samples.geometries = Math.max(harness.samples.geometries, harness.renderer.info.memory.geometries);
      if (press && Math.hypot(x - press.x, z - press.z) > 0.001) {
        const eventAt = press.eventAt;
        const samples = harness.samples;
        samples.latency.push(now - eventAt);
        requestAnimationFrame(() => samples.nextFrame.push(performance.now() - eventAt));
        press = undefined;
      }
    };
    harness.begin = () => { harness.samples = { draws: [], latency: [], nextFrame: [], geometries: 0 }; };
  });
  console.log(JSON.stringify({ environment, chromium: browser.version(), bong: mapSize, heapNenMiB: await kept() }));
  for (let run = 1; run <= 5; run++) {
    await page.evaluate(() => window.do28.begin());
    // Cùng 5 xung di chuyển ngắn mỗi lượt. Phần giữa xung dùng để thử ném/thu thật.
    for (let probe = 1; probe <= 5; probe++) {
      await page.keyboard.down('KeyD');
      await page.waitForFunction((n) => window.do28.samples.nextFrame.length >= n, probe, { timeout: 6000 });
      await page.keyboard.up('KeyD');
      await page.keyboard.down('KeyA');
      await page.waitForTimeout(240);
      await page.keyboard.up('KeyA');
      await page.locator('#arena').click({ button: 'right', position: { x: 590, y: 245 }, force: true });
      await page.waitForTimeout(260);
    }
    const liveHeap = await heap();
    const { draws, latency, nextFrame, geometries } = await page.evaluate(() => {
      const result = window.do28.samples;
      window.do28.samples = null;
      return result;
    });
    const frames = draws.slice(1).map((draw, index) => draw - draws[index]);
    await page.keyboard.press('KeyR');
    await page.getByRole('button', { name: 'Bắt đầu', exact: true }).waitFor();
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const geometryAfter = await page.evaluate(() => window.do28.renderer.info.memory.geometries);
    console.log(JSON.stringify({
      luot: run, n: frames.length, fps: fps(frames), khungMs: percentiles(frames),
      nInput: latency.length, inputDenVeMs: percentiles(latency), inputDenRafKeMs: percentiles(nextFrame),
      heapLucChoiMiB: +liveHeap.toFixed(2), heapSauDatLaiVaGcMiB: await kept(), geometries, geometryAfter,
    }));
    if (run < 5) await page.locator('#resume').click();
  }
  assert.deepEqual(errors, []);
  await page.close();
}

async function hammerRuns(browser, oldHammer) {
  const { page, errors } = await fixture(browser, { manual: true, oldHammer, mode: 'training' });
  const sample = await page.evaluate(() => {
    const { simulation, draw, entityViews, getPlayer } = window.do28;
    const { state } = simulation;
    const player = getPlayer(state);
    const aim = { x: 4, z: 0 };
    const geometry = new Set();
    const materials = new Set();
    const count = (root) => root.traverse((part) => {
      if (!part.isMesh) return;
      geometry.add(part.geometry.id);
      materials.add(part.material.id);
    });
    const samples = [];
    for (let round = 0; round < 5; round++) {
      for (let shot = 0; shot < 8; shot++) {
        simulation.dispatch({ type: 'secondary', aim });
        for (let i = 0; i < 36 && player.hammerState !== 'grounded'; i++) simulation.step();
        if (player.hammerState !== 'grounded') throw new Error('Búa chưa đáp');
        draw();
        // Nhánh mô hình được bọc bởi một Group dưới gốc của thực thể búa.
        const modelRoot = entityViews.root.children.find((view) => view.children.length === 1 &&
          view.children[0].children.length === 14);
        if (!modelRoot) throw new Error('Thiếu mô hình búa đã ném');
        count(modelRoot);
        simulation.dispatch({ type: 'secondary', aim });
        for (let i = 0; i < 36 && player.hammerState !== 'held'; i++) simulation.step();
        if (player.hammerState !== 'held') throw new Error('Búa chưa về tay');
        draw();
      }
      samples.push([geometry.size, materials.size]);
      geometry.clear();
      materials.clear();
    }
    return samples;
  });
  assert.deepEqual(errors, []);
  await page.close();
  return { moHinh: oldHammer ? '3cf5a3b' : 'dung-chung', soLanNemThuMoiMau: 8, hinhHocVatLieu: sample };
}

async function main() {
  const browser = await chromium.launch({ args: hardware ? ['--enable-gpu', '--use-angle=d3d11', '--disable-software-rasterizer'] : [
    '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
  ] });
  try {
    if (process.argv.includes('--bong')) {
      const done = new Set();
      for (const size of [2048, 1024, 1024, 2048, 2048, 1024, 1024, 2048]) {
        console.error(`Đang lấy mẫu bóng ${size}.`);
        console.log(JSON.stringify(await shadowRun(browser, size, !!pictureDir && !done.has(size))));
        done.add(size);
      }
    } else if (process.argv.includes('--mau-bua')) {
      console.log(JSON.stringify(await hammerRuns(browser, true)));
      console.log(JSON.stringify(await hammerRuns(browser, false)));
    } else {
      await replayRuns(browser);
    }
  } finally {
    await browser.close();
  }
}

module.exports = { fixture };

if (require.main === module) main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
