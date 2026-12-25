import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdir, readFile, readdir } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire, SourceMap } from 'node:module';
import { extname } from 'node:path';
import test from 'node:test';
import { Matrix4, Vector3 } from 'three';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_42 || 'playwright');
const dist = new URL('../dist/', import.meta.url);
const screenshots = process.env.ANH_42;
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const viewports = [{ width: 1366, height: 768 }, { width: 1280, height: 820 }];
const distance = (a, b) => Math.hypot(b.x - a.x, b.z - a.z);

// Bản dist giữ nguyên. Bản đồ ẩn chỉ được Node đọc để định vị biến của đầu dò CDP.
async function locateProbe() {
  const names = await readdir(new URL('assets/', dist));
  const script = names.find((name) => name.endsWith('.js'));
  assert.ok(script && names.includes(`${script}.map`), 'Chạy npm run build -- --sourcemap hidden trước');
  const path = `assets/${script}`;
  const code = (await readFile(new URL(path, dist), 'utf8')).split('\n');
  const map = new SourceMap(JSON.parse(await readFile(new URL(`${path}.map`, dist), 'utf8')));
  const main = (await readFile(new URL('../src/main.ts', import.meta.url), 'utf8')).split(/\r?\n/);
  const declarations = {
    renderer: '  let renderer:',
    arenaCamera: '  const arenaCamera =',
    aimMarker: '  const aimMarker =',
    impact: '  const impact =',
    state: '  const { state } =',
    runGates: '  const runGates =',
    getCombatHealth: '        run.finish(result, getCombatHealth',
  };
  const needles = Object.fromEntries(Object.entries(declarations)
    .map(([name, start]) => [name, main.findIndex((line) => line.startsWith(start))]));
  const probeLine = main.findIndex((line) => line === '  refreshPause(isRun);');
  const bindings = {};
  let location;
  for (const [lineNumber, line] of code.entries()) {
    for (let columnNumber = 0; columnNumber < line.length; columnNumber++) {
      const entry = map.findEntry(lineNumber, columnNumber);
      if (entry.generatedColumn !== columnNumber || !entry.originalSource?.endsWith('/src/main.ts')) continue;
      if (entry.name === 'refreshPause' && entry.originalLine === probeLine) location = { lineNumber, columnNumber };
      if (entry.name && entry.originalLine === needles[entry.name]) {
        bindings[entry.name] = /^[\w$]+/.exec(line.slice(columnNumber))?.[0];
      }
    }
  }
  assert.ok(location && Object.keys(declarations).every((name) => bindings[name]), 'Không tìm được đầu dò chỉ đọc trong bản dist');
  return { path, location, bindings };
}

async function openRun(page, url, probe) {
  const session = await page.context().newCDPSession(page);
  await session.send('Debugger.enable');
  const { breakpointId } = await session.send('Debugger.setBreakpointByUrl', {
    url: new URL(probe.path, url).href, ...probe.location,
  });
  const pending = once(session, 'Debugger.paused', { signal: AbortSignal.timeout(15_000) });
  const navigation = page.goto(`${url}?encounter=run`);
  const [stopped] = await pending;
  const [frame] = stopped.callFrames;
  const { renderer, arenaCamera, aimMarker, impact, state, runGates, getCombatHealth } = probe.bindings;
  let objectId;
  try {
    // Chỉ đọc bản chụp. Không ghi biến, gửi lệnh mô phỏng, thay tick hay thay tài nguyên.
    const response = await session.send('Debugger.evaluateOnCallFrame', {
      callFrameId: frame.callFrameId,
      expression: `(measureViews) => {
        const state = ${state};
        const camera = ${arenaCamera}.camera;
        const entities = [...state.entities.values()].map((entity) => ({
          id: entity.id, kind: entity.kind, position: entity.position, phase: entity.phase,
          direction: entity.direction,
          hp: ${getCombatHealth}(entity)?.hp,
          energy: entity.energy, hammer: entity.hammerState,
          press: entity.primaryPressedTick, charged: entity.primaryHeld, flight: !!entity.specialFlight,
          dash: entity.dash?.readyTicks, stagger: entity.staggerUntilTick,
        }));
        const root = ${runGates}.root;
        const gates = root.children.slice(2).map((gate) => {
          const field = gate.children[0].children.find((node) => node.material?.isShaderMaterial);
          return { reward: gate.name, glow: field.material.uniforms.glow.value, matrix: field.matrixWorld.elements };
        });
        const renderer = ${renderer};
        const loadedImpacts = new Set();
        if (measureViews) {
          ${impact}.root.traverse(({ geometry }) => {
            // Three.js WebGLGeometries đặt bộ nghe dispose khi nạp hình học lần đầu.
            if (geometry?._listeners?.dispose?.length) loadedImpacts.add(geometry);
          });
        }
        return {
          tick: state.tick, paused: state.paused, entities, gates,
          aim: state.aim, markerVisible: ${aimMarker}.visible,
          matrix: camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse).elements,
          memory: { ...renderer.info.memory, programs: renderer.info.programs.length },
          impactGeometries: [...loadedImpacts].map(({ type }) => type).sort(),
        };
      }`,
      objectGroup: 'kiem-tra-42',
    });
    assert.ok(!response.exceptionDetails && response.result.objectId);
    objectId = response.result.objectId;
  } finally {
    await session.send('Debugger.removeBreakpoint', { breakpointId });
    await session.send('Debugger.resume');
    await session.send('Debugger.disable');
  }
  await navigation;
  await textIs(page, '#status', 'Sẵn sàng');
  return {
    async read(measureViews = false) {
      const response = await session.send('Runtime.callFunctionOn', {
        objectId, functionDeclaration: 'function (measureViews) { return this(measureViews); }',
        arguments: [{ value: measureViews }], returnByValue: true,
      });
      assert.ok(!response.exceptionDetails, JSON.stringify(response.exceptionDetails));
      return response.result.value;
    },
    async collect() {
      await session.send('HeapProfiler.collectGarbage');
      await session.send('Performance.enable');
      const { metrics } = await session.send('Performance.getMetrics');
      return Object.fromEntries(metrics.filter(({ name }) =>
        ['JSEventListeners', 'Nodes', 'JSHeapUsedSize'].includes(name)).map(({ name, value }) => [name, value]));
    },
  };
}

async function textIs(page, selector, expected, timeout = 10_000) {
  try {
    await page.waitForFunction(([selector, expected]) => document.querySelector(selector)?.textContent === expected,
      [selector, expected], { timeout });
  } catch (cause) {
    const actual = await page.locator(selector).textContent({ timeout: 500 });
    throw new Error(`${page.url()} · ${selector} đang hiện "${actual}", cần "${expected}"`, { cause });
  }
}

function focusIs(page, selector) {
  return page.waitForFunction((selector) => document.activeElement?.matches(selector), selector);
}

function clientPoint(rect, matrix, pos) {
  const point = new Vector3(pos.x, pos.y ?? 0, pos.z).applyMatrix4(new Matrix4().fromArray(matrix));
  return { x: rect.x + (point.x + 1) * rect.width / 2, y: rect.y + (1 - point.y) * rect.height / 2 };
}

async function capture(page, name) {
  if (screenshots) await page.screenshot({ path: `${screenshots}/${name}.png` });
}

async function intro(page, room, slots) {
  await textIs(page, '#status', 'Sẵn sàng');
  await textIs(page, '#resume', `Bắt đầu phòng ${room}`);
  await textIs(page, '#energy-readout', '70/70');
  await textIs(page, '#dash-readout', `${slots}/${slots}`);
  await focusIs(page, '#resume');
}

async function startClicks(page, sensor, hold) {
  const rect = await page.locator('#resume').boundingBox();
  const x = rect.x + rect.width / 2;
  const y = rect.y + rect.height / 2;
  const trace = await page.evaluateHandle(() => {
    const strike = document.querySelector('#strike-readout');
    const energy = document.querySelector('#energy-readout');
    const labels = [];
    const observer = new MutationObserver(() => labels.push([strike.textContent, energy.textContent]));
    observer.observe(strike, { childList: true, characterData: true, subtree: true });
    observer.observe(energy, { childList: true, characterData: true, subtree: true });
    return { observer, labels };
  });
  if (hold) {
    await page.mouse.click(x, y);
    await page.mouse.down({ clickCount: 2 });
    await delay(245);
    await page.mouse.up({ clickCount: 2 });
  } else await page.mouse.dblclick(x, y);
  await textIs(page, '#status', 'Đang đấu');
  await focusIs(page, '#arena');
  const baseline = await sensor.read();
  const deadline = Date.now() + 4_000;
  while ((await sensor.read()).tick < baseline.tick + 8) {
    assert.ok(Date.now() < deadline, 'Đồng hồ trận chưa tiếp tục sau khi bắt đầu phòng');
    await delay(15);
  }
  const labels = await trace.evaluate(({ labels }) => labels.slice());
  assert.ok(labels.length > 0);
  assert.ok(labels.every(([strike, energy]) => strike === 'Chạm trái để đánh' && energy === '70/70'), JSON.stringify(labels));
  const player = (await sensor.read()).entities.find(({ kind }) => kind === 'player');
  assert.equal(player.press, null);
  assert.equal(player.charged, false);
  assert.equal(player.flight, false);
  assert.equal(player.energy, 70);
  await page.mouse.click(x, y);
  await page.waitForFunction(({ labels }) => labels.some(([strike]) => /Quét|Bổ/.test(strike)), trace, { timeout: 4_000 });
  await trace.evaluate(({ observer }) => observer.disconnect());
  await trace.dispose();
}

// Người lái dùng vị trí từ đầu dò chỉ đọc để ngắm. Mọi hành động đi qua chuột và bàn phím Chromium.
async function fight(page, sensor, holdingDash = false) {
  const rect = await page.locator('#arena').boundingBox();
  let lastClick = -60;
  let lastDash = -60;
  let held = new Set();
  let lastTick = -1;
  let space = false;
  const startedAt = Date.now();

  async function keys(next) {
    for (const key of held) if (!next.has(key)) await page.keyboard.up(key);
    for (const key of next) if (!held.has(key)) await page.keyboard.down(key);
    held = next;
  }

  try {
    while (Date.now() - startedAt < 75_000) {
      const snapshot = await sensor.read();
      if (snapshot.paused) return { ...snapshot, space };
      if (snapshot.tick === lastTick) {
        await delay(20);
        continue;
      }
      const { tick, entities, matrix } = snapshot;
      lastTick = tick;
      if (holdingDash && tick > 75 && !space) {
        await page.keyboard.down('Space');
        space = true;
      }
      const player = entities.find(({ kind }) => kind === 'player');
      const enemies = entities.filter(({ kind, hp }) => hp > 0 && (kind === 'charger' || kind === 'shooter'));
      const target = enemies.sort((a, b) => distance(player.position, a.position) - distance(player.position, b.position))[0];
      const { position: pos } = player;
      if (process.env.NHAT_KY_42 && tick % 60 < 3) {
        console.log('Đấu', tick, player.hp, enemies.map(({ id, phase, hp }) => [id, phase?.kind ?? phase, hp]));
      }
      if (!target) {
        await keys(new Set());
        await delay(20);
        continue;
      }
      const aim = clientPoint(rect, matrix, target.position);
      const separation = distance(pos, target.position);
      const dodging = entities.some(({ kind, direction, position }) => {
        if (kind !== 'projectile') return false;
        const dx = pos.x - position.x, dz = pos.z - position.z;
        return dx * direction.x + dz * direction.z > -0.2 && Math.hypot(dx, dz) < 2.6 &&
          Math.abs(dx * direction.z - dz * direction.x) < 0.85;
      });
      const charging = enemies.find((enemy) => enemy.kind === 'charger' &&
        ['windup', 'charging'].includes(enemy.phase?.kind) && distance(pos, enemy.position) < 5.2);
      const danger = charging ?? (dodging ? target : null);
      const goal = danger?.position ?? target.position;
      let x = goal.x - pos.x, z = goal.z - pos.z;
      if (danger) {
        [x, z] = [-z, x];
        if (Math.abs(pos.x + x * 0.5) > 12 || Math.abs(pos.z + z * 0.5) > 9) [x, z] = [-x, -z];
      }
      const yaw = 22 * Math.PI / 180;
      const right = x * Math.cos(yaw) - z * Math.sin(yaw);
      const down = x * Math.sin(yaw) + z * Math.cos(yaw);
      const threshold = Math.hypot(right, down) * 0.38;
      const movement = new Set();
      if (danger || separation > (target.kind === 'shooter' ? 6 : 1.75)) {
        if (Math.abs(right) > threshold) movement.add(right > 0 ? 'd' : 'a');
        if (Math.abs(down) > threshold) movement.add(down > 0 ? 's' : 'w');
      }
      await keys(movement);
      await page.mouse.move(aim.x, aim.y);
      if (danger && movement.size && !space && tick - lastDash > 30 && player.dash.some((ready) => ready <= tick)) {
        await page.keyboard.press('Space');
        lastDash = tick;
      }
      if (tick - lastClick >= 4 && tick >= player.stagger) {
        if (player.hammer === 'grounded' || (player.hammer === 'held' && separation > 2.2)) {
          await page.mouse.click(aim.x, aim.y, { button: 'right' });
          lastClick = tick;
        } else if (player.hammer === 'held' && separation <= 2.2) {
          await page.mouse.click(aim.x, aim.y);
          lastClick = tick;
        }
      }
      await delay(18);
    }
    assert.fail('Quá thời gian chiến đấu bằng đầu vào Chromium');
  } finally {
    await keys(new Set());
  }
}

async function heldSpaceAtChoice(page) {
  await focusIs(page, '.run-gates-panel h2');
  await page.keyboard.press('Tab');
  await focusIs(page, '.run-gates-card[data-reward="vitality"]');
  await page.keyboard.down('Control');
  await page.keyboard.down('Space');
  await page.keyboard.up('Space');
  await page.keyboard.up('Control');
  await textIs(page, '#status', 'Chọn cổng');
  await page.keyboard.down('Space');
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setFocusEmulationEnabled', { enabled: false });
  const other = await page.context().newPage();
  try {
    await other.bringToFront();
    await page.waitForFunction(() => !document.hasFocus());
  } finally {
    await other.close();
    await page.bringToFront();
    await cdp.detach();
  }
  await page.keyboard.up('Space');
  await textIs(page, '#status', 'Chọn cổng');
}

async function checkRotatedHover(page, sensor) {
  const rect = await page.locator('#arena').boundingBox();
  const layer = page.locator('.run-gates');
  const slider = page.locator('#camera-azimuth');
  const center = async () => {
    const { matrix, gates } = await sensor.read();
    const pos = new Vector3(0.45, 0.25, 0).applyMatrix4(new Matrix4().fromArray(gates[0].matrix));
    return clientPoint(rect, matrix, pos);
  };
  // Đổi góc bằng bàn phím trong khi chuột đứng nguyên tại lòng cổng.
  await slider.focus();
  await page.keyboard.press('Home');
  await delay(100);
  const point = await center();
  await page.mouse.move(point.x, point.y);
  assert.equal(await layer.getAttribute('data-over-aperture'), '');
  await page.keyboard.press('End');
  await page.keyboard.press('PageDown');
  await page.keyboard.press('PageDown');
  await delay(100);
  const next = await center();
  assert.ok(Math.hypot(next.x - point.x, next.y - point.y) > 20);
  assert.equal(await layer.getAttribute('data-over-aperture'), null,
    'Đổi camera qua bàn phím phải bỏ phản hồi cổng ở tọa độ con trỏ cũ');
  assert.equal((await sensor.read()).gates[0].glow, 0);
  await page.mouse.move(next.x, next.y);
  assert.equal(await layer.getAttribute('data-over-aperture'), '');
  assert.equal((await sensor.read()).gates[0].glow, 1);
  await page.locator('#camera-reset').click();
  await textIs(page, '#status', 'Chọn cổng');
}

async function playRoute(page, url, probe, { win, hold, width }) {
  const sensor = await openRun(page, url, probe);
  await intro(page, 1, 2);
  if (win) {
    const backend = await page.locator('#arena').evaluate((canvas) => {
      const gl = canvas.getContext('webgl2');
      const info = gl.getExtension('WEBGL_debug_renderer_info');
      return gl.getParameter(info?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER);
    });
    console.log(`WebGL · ${backend}`);
  }
  const origin = await page.evaluate(() => performance.timeOrigin);
  await capture(page, `hanh-trinh-${width}`);
  await page.keyboard.press('1');
  await startClicks(page, sensor, hold);
  const first = await fight(page, sensor, true);
  await textIs(page, '#status', 'Chọn cổng');
  await textIs(page, '#strike-readout', 'Chọn cổng để tiếp tục');
  assert.ok(first.space, 'Phải giữ Space trong trận trước khi xuất hiện cổng');
  const { hp: carried, hammer: hammerAtChoice } = first.entities.find(({ kind }) => kind === 'player');
  await heldSpaceAtChoice(page);
  await capture(page, `chon-cong-${width}`);
  if (win) await checkRotatedHover(page, sensor);
  if (win) await page.locator('.run-gates-card[data-reward="vitality"]').click();
  else await page.keyboard.press('2');
  await intro(page, 2, win ? 2 : 3);
  await textIs(page, '#hp-readout', win ? `${carried + 25}/125 HP` : `${carried}/100 HP`);
  await page.keyboard.press(win ? '1' : '2');
  await focusIs(page, '#resume');
  assert.equal((await sensor.read()).tick, 0);
  assert.equal(await page.evaluate(() => performance.timeOrigin), origin);
  await startClicks(page, sensor, hold);
  if (win) await fight(page, sensor);
  const ending = win ? 'Chiến thắng' : 'Thất bại';
  await textIs(page, '#status', ending, 75_000);
  await textIs(page, '#strike-readout', 'Lượt đã kết thúc');
  await focusIs(page, '#resume');
  await page.keyboard.press('Control+Space');
  await textIs(page, '#status', ending);
  await capture(page, win ? `chien-thang-${width}` : `that-bai-${width}`);
  console.log(`${width}px · ${win ? 'Sinh lực' : 'Bước sấm'} · hết phòng 1 ${carried} HP · búa ${hammerAtChoice} · ${await page.locator('#overlay-detail').textContent()}`);
  await page.keyboard.press(win ? 'Enter' : 'r');
  await intro(page, 1, 2);
  await textIs(page, '#hp-readout', '100/100 HP');
  await textIs(page, '#run-reward', 'Thưởng · Chưa chọn');
  await page.reload();
  await intro(page, 1, 2);
  await textIs(page, '#hp-readout', '100/100 HP');
  await textIs(page, '#run-reward', 'Thưởng · Chưa chọn');
  assert.notEqual(await page.evaluate(() => performance.timeOrigin), origin);
}

async function checkAim(page, sensor) {
  await page.keyboard.press('Enter');
  await textIs(page, '#status', 'Đang đấu');
  const rect = await page.locator('#arena').boundingBox();
  const { matrix } = await sensor.read();
  const aim = clientPoint(rect, matrix, { x: 0, z: 7 });
  await page.mouse.move(aim.x, aim.y);
  await page.mouse.down();
  await textIs(page, '#strike-readout', 'Thả trái để lao');
  let at = await sensor.read();
  assert.ok(at.markerVisible && Math.abs(at.aim.x) < 0.1 && Math.abs(at.aim.z - 7) < 0.1);
  await page.mouse.move(1, 1);
  await textIs(page, '#strike-readout', 'Rê chuột lên sân để chọn điểm đáp');
  at = await sensor.read();
  assert.equal(at.aim, null);
  assert.equal(at.markerVisible, false);
  await page.mouse.up();
  await textIs(page, '#strike-readout', 'Chạm trái để đánh');
  await textIs(page, '#energy-readout', '70/70');
  const next = clientPoint(rect, matrix, { x: -4, z: 0 });
  await page.mouse.move(next.x, next.y);
  await page.mouse.down();
  await textIs(page, '#strike-readout', 'Thả trái để lao');
  await page.mouse.up();
  await textIs(page, '#energy-readout', '35/70');
  await page.keyboard.press('r');
  await intro(page, 1, 2);
}

async function repeatRoutes(page, url, probe) {
  const sensor = await openRun(page, url, probe);
  await intro(page, 1, 2);
  await checkAim(page, sensor);
  const reports = [];
  for (let attempt = 0; attempt < 8; attempt++) {
    await page.keyboard.press('Enter');
    await textIs(page, '#status', 'Đang đấu');
    await fight(page, sensor);
    await textIs(page, '#status', 'Chọn cổng');
    const vitality = attempt % 2 === 0;
    await page.keyboard.press(vitality ? '1' : '2');
    await intro(page, 2, vitality ? 2 : 3);
    const second = await sensor.read();
    assert.deepEqual(second.entities.map(({ kind }) => kind).sort(), [
      'charger', vitality ? 'charger' : 'shooter', 'obstacle', 'obstacle', 'obstacle', 'player', 'shooter',
    ].sort());
    assert.ok(second.entities.every(({ id }) => !id.includes('outpost')));
    assert.equal(second.aim, null);
    assert.equal(second.markerVisible, false);
    await page.keyboard.press('r');
    await intro(page, 1, 2);
    assert.equal(await page.locator('.run-gates').count(), 1);
    assert.equal(await page.locator('.run-gates-card').count(), 2);
    const { memory, impactGeometries } = await sensor.read(true);
    reports.push({ memory, impactGeometries, ...await sensor.collect() });
  }
  console.log('Dọn phòng 1, sang phòng 2 rồi R · 8 lượt', JSON.stringify(reports));
  const [baseline] = reports;
  for (const record of reports.slice(1)) {
    // Bộ hiệu ứng tồn tại suốt trang và nạp từng hình khi lần đầu cần vẽ.
    assert.equal(record.memory.geometries - record.impactGeometries.length,
      baseline.memory.geometries - baseline.impactGeometries.length);
    assert.equal(record.memory.textures, baseline.memory.textures);
    assert.equal(record.memory.programs, baseline.memory.programs);
    assert.equal(record.JSEventListeners, baseline.JSEventListeners);
    assert.equal(record.Nodes, baseline.Nodes);
  }
  const [, , warmed, ...rest] = reports;
  assert.ok(rest.every((record) => record.JSHeapUsedSize - warmed.JSHeapUsedSize < 1024 * 1024),
    'Heap sau GC tăng hơn 1 MiB sau ba lượt làm nóng');
}

const legacyModes = [
  ['training', ''], ['charger', 'Bắt đầu'], ['shooter', 'Bắt đầu'],
  ['arena', 'Bắt đầu đợt 1'], ['boss', 'Bắt đầu'],
];

async function legacyReady(page, start) {
  if (start) {
    await textIs(page, '#status', 'Sẵn sàng');
    await textIs(page, '#resume', start);
    await page.locator('#pause-overlay').waitFor();
  }
  await textIs(page, '#hp-readout', '100/100 HP');
  await textIs(page, '#energy-readout', '70/70');
  await textIs(page, '#dash-readout', '2/2');
}

async function startLegacy(page, start) {
  if (start) await page.locator('#resume').click();
  else await page.locator('#arena').focus();
  await page.waitForFunction(() => document.querySelector('#status')?.dataset.state === 'open');
}

async function oldModes(page, url, viewport, recallDelay) {
  const modes = recallDelay === undefined ? legacyModes : legacyModes.filter(([mode]) => mode === 'arena');
  await page.goto(url);
  for (const [mode, start] of modes) {
    if (mode !== 'training') {
      await page.locator(`[data-mode="${mode}"]`).focus();
      await Promise.all([page.waitForURL(`${url}?encounter=${mode}`), page.keyboard.press('Enter')]);
    }
    await page.waitForFunction((mode) => document.querySelector('[aria-current="page"]')?.dataset.mode === mode, mode);
    assert.equal(await page.locator('.modes a').count(), 6);
    assert.equal(await page.locator('.run-hud').isVisible(), false);
    assert.equal(await page.locator('.run-gates').count(), 0);
    await legacyReady(page, start);
    await startLegacy(page, start);
    const hud = await page.locator('.combat-hud').boundingBox();
    assert.ok(hud.y + hud.height <= viewport.height);
    const arena = await page.locator('#arena').boundingBox();
    const throwX = arena.x + arena.width * 0.37;
    const throwY = arena.y + arena.height * 0.35;
    assert.equal(await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.id, [throwX, throwY]), 'arena');
    await page.mouse.click(throwX, throwY, { button: 'right' });
    await textIs(page, '#strike-readout', 'Búa đang bay đi');
    await textIs(page, '#strike-readout', 'Bấm phải để thu búa');
    await page.mouse.click(throwX, throwY, { button: 'right' });
    await textIs(page, '#strike-readout', 'Búa đang bay về');
    await textIs(page, '#strike-readout', 'Chạm trái để đánh');
    if (recallDelay !== undefined) {
      // Ca tái hiện để Húc Giáp có thời gian đánh trúng sau khi búa về tay.
      await delay(recallDelay);
      const hud = await page.evaluate(() => ['#hp-readout', '#strike-readout', '#dash-readout']
        .map((selector) => document.querySelector(selector).textContent));
      console.log(`Võ đài ${viewport.width}×${viewport.height} · sau khi thu búa ${recallDelay} ms · ${hud.join(' · ')}`);
    }
    // Thử Dash từ trạng thái mới để sát thương ở phần ném/thu búa không ảnh hưởng.
    await page.keyboard.press('r');
    await legacyReady(page, start);
    await startLegacy(page, start);
    await page.keyboard.press('Space');
    await textIs(page, '#dash-readout', '1/2');
    await page.keyboard.press('Escape');
    await page.locator('#pause-overlay').waitFor();
    await page.keyboard.press('Escape');
    await page.locator('#pause-overlay').waitFor({ state: 'hidden' });
    await page.keyboard.press('r');
    await legacyReady(page, start);
  }
  await page.locator('[data-mode="run"]').focus();
  await Promise.all([page.waitForURL(`${url}?encounter=run`), page.keyboard.press('Enter')]);
  await intro(page, 1, 2);
}

async function serveDist() {
  const contentTypes = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html; charset=utf-8' };
  const assets = new Map([['/', await readFile(new URL('index.html', dist))]]);
  for (const name of await readdir(new URL('assets/', dist))) {
    if (contentTypes[extname(name)]) assets.set(`/assets/${name}`, await readFile(new URL(`assets/${name}`, dist)));
  }
  const server = createServer((request, response) => {
    const path = new URL(request.url, 'http://127.0.0.1').pathname;
    if (path === '/favicon.ico') return response.writeHead(204).end();
    const body = assets.get(path);
    if (!body) return response.writeHead(404).end();
    response.setHeader('Content-Type', contentTypes[extname(path)] ?? contentTypes['.html']);
    response.end(body);
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  return { server, url: `http://127.0.0.1:${server.address().port}/` };
}

test('Chromium chạy bản dist Hành trình ở nhịp bình thường', async (t) => {
  const probe = await locateProbe();
  if (screenshots) await mkdir(screenshots, { recursive: true });
  const { server, url } = await serveDist();
  let browser;
  try {
    browser = await chromium.launch({ channel: 'chromium',
      args: process.env.SWIFTSHADER_42 === '1' ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : [] });
    console.log(`Chromium ${browser.version()}`);
    async function scenario(title, viewport, run) {
      await t.test(title, async () => {
        const context = await browser.newContext({ viewport, reducedMotion: 'reduce' });
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', (error) => errors.push(error.message));
        try {
          await run(page);
          assert.deepEqual(errors, []);
        } finally {
          await context.close();
        }
      });
    }
    if (process.argv.includes('--thu-dash-vo-dai')) {
      for (const viewport of viewports) {
        for (const recallDelay of [200, 275, 350]) {
          await scenario(`${viewport.width}×${viewport.height} · Võ đài với độ trễ ${recallDelay} ms sau khi thu búa`, viewport,
            (page) => oldModes(page, url, viewport, recallDelay));
        }
      }
      return;
    }
    for (const viewport of viewports) {
      const win = viewport.width === 1366;
      await scenario(`${viewport.width}×${viewport.height} · ${win ? 'Sinh lực và thắng' : 'Bước sấm và thua'}`, viewport,
        (page) => playRoute(page, url, probe, { win, hold: !win, width: viewport.width }));
      await scenario(`${viewport.width}×${viewport.height} · Năm chế độ cũ và bảng Chế độ`, viewport,
        (page) => oldModes(page, url, viewport));
    }
    await scenario('Vòng ngắm và tài nguyên qua tám lượt liên tiếp', viewports[0],
      (page) => repeatRoutes(page, url, probe));
  } finally {
    await browser?.close();
    server.closeAllConnections();
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
});
