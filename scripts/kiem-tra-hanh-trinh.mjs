import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { extname } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_41 || 'playwright');
const root = fileURLToPath(new URL('../', import.meta.url));
const viewports = [{ width: 1366, height: 768 }, { width: 1280, height: 820 }];

// Trang thật dùng mô phỏng thật. Chỉ bản đóng gói kiểm thử có đầu dò và lệnh dàn dựng.
// Trình duyệt gửi thao tác qua các bộ nghe DOM của game như khi chơi bình thường.
const trace = `
  let combatTrace;
  const traceCombat = {
    reset() {
      combatTrace = { melee: new Set(), charged: false, flew: false, primary: [], secondary: 0, mouse: [] };
    },
    step(_dt, { state }) {
      const player = getPlayer(state);
      if (player.melee) combatTrace.melee.add(player.melee.id);
      combatTrace.charged ||= player.primaryHeld;
      combatTrace.flew ||= player.specialFlight !== null;
    },
  };
  if (run) window.addEventListener('mousedown', (event) => {
    if (event.button === 0) combatTrace.mouse.push([event.target.closest('#resume, #arena')?.id, event.detail]);
  }, { capture: true });
`;

const probe = `
  let cover;
  if (run) {
    const dispatch = simulation.dispatch;
    simulation.dispatch = (command) => {
      if (command.type === 'primary') combatTrace.primary.push(command.phase);
      if (command.type === 'secondary') combatTrace.secondary++;
      dispatch(command);
    };
  }
  if (run) window.runTest = {
    snapshot() {
      const player = getPlayer(state);
      return {
        tick: state.tick, paused: state.paused, aim: state.aim, movement: player.movement,
        primary: player.primaryPressedTick, dash: player.dash.readyTicks, melee: player.melee,
        hammer: player.hammerState,
        ids: [...state.entities.keys()], kinds: [...state.entities.values()].map(({ kind }) => kind),
        hp: getCombatHealth(player).hp, maxHp: getCombatHealth(player).maxHp, energy: player.energy,
      };
    },
    combat() {
      return { ...combatTrace, melee: [...combatTrace.melee], energy: getPlayer(state).energy };
    },
    advance(ticks, draw = false) {
      for (let i = 0; i < ticks; i++) simulation.step();
      if (draw) render();
    },
    clearRoom({ hp, energy }) {
      if (state.paused) throw new Error('Phòng đang dừng');
      const player = getPlayer(state);
      getCombatHealth(player).hp = hp;
      player.energy = energy;
      simulation.dispatch({ type: 'attack', attack: {
        id: 'kiem-tra-don-cuoi', sourceId: player.id,
        area: { shape: 'circle', center: { x: 0, z: 0 }, radius: 30 }, damage: 200, impact: 'light',
      } });
    },
    glow() {
      return runGates.root.getObjectByName('Sinh lực').children[0].children
        .find((node) => node.material?.isShaderMaterial).material.uniforms.glow.value;
    },
    aperture(covered) {
      const camera = arenaCamera.camera;
      const field = runGates.root.getObjectByName('Sinh lực').children[0].children
        .find((node) => node.material?.isShaderMaterial);
      const point = field.localToWorld(new QA_Vector3(0.43, 0.19, 0));
      if (covered) {
        if (!cover) {
          cover = new QA_Mesh(new QA_BoxGeometry(1.3, 1.3, 1.3), new QA_MeshBasicMaterial({ color: 0x444952 }));
          scene.add(cover);
        }
        cover.position.copy(point).addScaledVector(camera.getWorldDirection(new QA_Vector3()), -2);
        cover.updateMatrixWorld();
      } else if (cover) {
        cover.removeFromParent();
        cover.geometry.dispose();
        cover.material.dispose();
        cover = undefined;
      }
      point.project(camera);
      const rect = canvas.getBoundingClientRect();
      return { x: rect.left + (point.x + 1) * rect.width / 2, y: rect.top + (1 - point.y) * rect.height / 2 };
    },
  };
`;

async function bundle() {
  const { output } = await build({
    root, logLevel: 'error', build: { write: false },
    plugins: [{
      name: 'thu-tich-hop-hanh-trinh',
      enforce: 'pre',
      transform(source, id) {
        if (!id.replaceAll('\\', '/').endsWith('/src/main.ts')) return;
        const entry = '  const simulation = createSimulation(';
        const modules = '...modules.flatMap(({ simulation }) => simulation ?? [])';
        const anchor = '  const { state } = simulation;';
        const loop = 'const loop = startFrameLoop(simulation, render);';
        for (const line of [entry, modules, anchor, loop]) assert.ok(source.includes(line), `Không tìm thấy điểm gắn đầu dò: ${line}`);
        return `import { BoxGeometry as QA_BoxGeometry, Mesh as QA_Mesh, MeshBasicMaterial as QA_MeshBasicMaterial, Vector3 as QA_Vector3 } from 'three';\n` +
          source.replace(entry, `${trace}\n${entry}`)
          .replace(modules, `${modules}, ...(run ? [traceCombat] : [])`)
          .replace(anchor, `${anchor}\n${probe}`)
          .replace(loop, 'const loop = run && query.has("thu-nhap") ? { resetClock() {} } : startFrameLoop(simulation, render);');
      },
    }],
  });
  const assets = new Map(output.map((file) => [`/${file.fileName}`, file.type === 'asset' ? file.source : file.code]));
  assert.ok(assets.has('/index.html'));
  assets.set('/', assets.get('/index.html'));
  return assets;
}

async function textIs(page, selector, expected) {
  await page.waitForFunction(({ selector, expected }) => document.querySelector(selector)?.textContent === expected,
    { selector, expected });
}

async function focused(locator) {
  assert.equal(await locator.evaluate((element) => document.activeElement === element), true);
}

async function scenario(t, browser, viewport, title, play) {
  await t.test(`${viewport.width}×${viewport.height} · ${title}`, async () => {
    const context = await browser.newContext({ viewport, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.setDefaultTimeout(12_000);
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    try {
      await play(page);
      assert.deepEqual(errors, []);
    } finally {
      await context.close();
    }
  });
}

async function waitReady(page, room, hp, slots) {
  await textIs(page, '#status', 'Sẵn sàng');
  await textIs(page, '#resume', `Bắt đầu phòng ${room}`);
  await textIs(page, '#hp-readout', `${hp[0]}/${hp[1]} HP`);
  await textIs(page, '#energy-readout', '70/70');
  await textIs(page, '#dash-readout', `${slots}/${slots}`);
  const meters = await page.locator('#hp-bar').evaluate(({ value, max }) => [value, max]);
  assert.deepEqual(meters, hp);
  assert.equal(await page.locator('#dash-slots [data-ready]').count(), slots);
  const state = await page.evaluate(() => window.runTest.snapshot());
  assert.equal(state.tick, 0);
  assert.equal(state.paused, true);
  assert.equal(state.aim, null);
  assert.deepEqual(state.movement, { x: 0, z: 0 });
  assert.equal(state.primary, null);
  assert.equal(state.melee, null);
  assert.equal(state.hammer, 'held');
  assert.deepEqual(state.dash, Array(slots).fill(0));
  assert.ok(state.kinds.every((kind) => ['player', 'obstacle', 'charger', 'shooter'].includes(kind)));
  assert.equal(await page.locator('.run-gates').isVisible(), false);
  return state;
}

async function playRun(page, url, reward, viewport) {
  const vitality = reward === 'vitality';
  const start = page.locator('#resume');
  const canvas = page.locator('#arena');
  const gatePanel = page.locator('.run-gates-panel');
  await page.goto(`${url}?encounter=run`);
  await waitReady(page, 1, [100, 100], 2);
  const timeOrigin = await page.evaluate(() => performance.timeOrigin);
  await focused(start);
  assert.equal(await page.getByRole('link', { name: 'Hành trình 2A' }).getAttribute('aria-current'), 'page');
  assert.equal(await page.locator('#training-tip').isVisible(), false);
  assert.equal(await page.locator('#run-tip').isVisible(), true);

  await page.keyboard.press('1');
  await page.keyboard.press('Escape');
  await textIs(page, '#status', 'Sẵn sàng');
  await page.keyboard.down('Enter');
  await page.keyboard.down('Enter');
  await textIs(page, '#status', 'Sẵn sàng');
  await page.keyboard.up('Enter');
  await textIs(page, '#status', 'Đang đấu');
  await focused(canvas);

  await page.keyboard.press('Escape');
  await textIs(page, '#status', 'Tạm dừng');
  assert.equal(await page.locator('#pause-overlay').isVisible(), false);
  await focused(page.locator('#pause'));
  await page.keyboard.press('Space');
  await textIs(page, '#status', 'Đang đấu');
  await page.keyboard.down('w');
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setFocusEmulationEnabled', { enabled: false });
  const other = await page.context().newPage();
  try {
    await other.bringToFront();
    await textIs(page, '#status', 'Tạm dừng');
  } finally {
    await other.close();
    await page.bringToFront();
  }
  await textIs(page, '#status', 'Tạm dừng');
  assert.deepEqual((await page.evaluate(() => window.runTest.snapshot())).movement, { x: 0, z: 0 });
  await page.keyboard.up('w');
  await page.keyboard.press('Escape');
  await textIs(page, '#status', 'Đang đấu');
  await focused(canvas);

  const bounds = await canvas.boundingBox();
  await page.mouse.move(bounds.x + bounds.width * 0.35, bounds.y + bounds.height * 0.45);
  await page.mouse.down();
  await page.waitForFunction(() => window.runTest.snapshot().primary !== null);
  await page.keyboard.down('Enter');
  const hp = vitality ? 99 : 24;
  await page.evaluate((hp) => window.runTest.clearRoom({ hp, energy: 0 }), hp);
  await textIs(page, '#status', 'Chọn cổng');
  await gatePanel.waitFor();
  await textIs(page, '#energy-readout', '0/70');
  assert.equal(await page.locator('#pause-overlay').isVisible(), false);
  await focused(gatePanel.getByRole('heading'));
  const vitalityCard = gatePanel.getByRole('button', { name: /Sinh lực/ });
  const thunderCard = gatePanel.getByRole('button', { name: /Bước sấm/ });
  assert.equal((await page.evaluate(() => window.runTest.snapshot())).primary, null);
  if (!vitality) await page.mouse.up();
  await page.keyboard.press('Tab');
  await focused(vitalityCard);
  await page.keyboard.down('Enter'); // Lặp Enter đã được giữ từ trong trận.
  await page.keyboard.up('Enter');
  await textIs(page, '#status', 'Chọn cổng');
  await page.waitForFunction(() => window.runTest.glow() === 1);
  const gateBounds = await gatePanel.boundingBox();
  const hudBounds = await page.locator('.combat-hud').boundingBox();
  assert.ok(gateBounds.y + gateBounds.height <= bounds.y + bounds.height);
  assert.ok(hudBounds.y + hudBounds.height <= viewport.height);

  const carried = (await page.evaluate(() => window.runTest.snapshot())).hp;
  if (vitality && viewport.width === 1366) await page.keyboard.press('Enter');
  else if (vitality) await page.keyboard.press('1');
  else if (viewport.width === 1366) await page.keyboard.press('2');
  else {
    await page.keyboard.down('Space');
    await thunderCard.click();
    await page.keyboard.up('Space');
  }

  if (vitality) await page.mouse.up();

  const second = await waitReady(page, 2, [carried + (vitality ? 25 : 0), vitality ? 125 : 100], vitality ? 2 : 3);
  if (vitality) assert.ok(second.hp > 100, 'Ca Sinh lực cần hiển thị HP hiện tại trên 100');
  else assert.ok(second.hp <= 24, 'Ca Bước sấm cần giữ lượng HP thấp');
  assert.match(await page.locator('#run-reward').textContent(), vitality ? /Sinh lực.*\+25 HP/ : /Bước sấm.*3 lượt Dash/);
  assert.deepEqual(second.kinds.filter((kind) => kind === 'charger' || kind === 'shooter'), vitality
    ? ['charger', 'charger', 'shooter'] : ['charger', 'shooter', 'shooter']);
  assert.ok(second.ids.every((id) => !id.includes('outpost')));
  await focused(start);
  await page.keyboard.press('2');
  await textIs(page, '#status', 'Sẵn sàng');
  await start.click();
  await textIs(page, '#status', 'Đang đấu');
  await textIs(page, '#run-progress', 'Còn 3 quái');
  await page.evaluate((hp) => window.runTest.clearRoom({ hp, energy: 0 }), vitality ? second.hp : 0);
  await textIs(page, '#status', vitality ? 'Chiến thắng' : 'Thất bại');
  assert.match(await page.locator('#overlay-detail').textContent(), vitality
    ? /Phòng 2\/2 · Khu phong tỏa.*Sinh lực/ : /Phòng 2\/2 · Khu phong tỏa.*0\/100 HP.*Bước sấm/);
  await focused(start);
  if (vitality) {
    await page.keyboard.down('Space');
    await page.keyboard.down('Space');
    await page.keyboard.up('Space');
  } else await page.keyboard.press('r');
  await waitReady(page, 1, [100, 100], 2);
  await textIs(page, '#run-reward', 'Thưởng · Chưa chọn');
  await focused(start);
  assert.equal(await page.evaluate(() => performance.timeOrigin), timeOrigin);
  await page.reload();
  await waitReady(page, 1, [100, 100], 2);
}

async function checkStartClicks(page, hold) {
  const start = await page.locator('#resume').boundingBox();
  const x = start.x + start.width / 2;
  const y = start.y + start.height / 2;
  if (hold) {
    await page.mouse.click(x, y);
    await page.mouse.down({ clickCount: 2 });
    await Promise.all([page.evaluate(() => window.runTest.advance(12)), page.waitForTimeout(245)]);
    await page.mouse.up({ clickCount: 2 });
  } else {
    await page.mouse.dblclick(x, y);
  }

  const combat = (ticks) => page.evaluate((ticks) => {
    window.runTest.advance(ticks);
    return window.runTest.combat();
  }, ticks);
  const afterClick = await combat(1);
  assert.deepEqual(afterClick.mouse, [['resume', 1], ['arena', 2]]);
  assert.deepEqual(afterClick, {
    melee: [], charged: false, flew: false, energy: 70, primary: [], secondary: 0, mouse: afterClick.mouse,
  });

  // Một chuỗi mới ngay tại điểm vừa nhấp vẫn đánh được, kể cả hai nhấp trên sân.
  await page.mouse.click(x, y);
  assert.equal((await combat(15)).melee.length, 1);
  await page.mouse.dblclick(x, y);
  const afterAttacks = await combat(33);
  assert.equal(afterAttacks.melee.length, 3);
  assert.deepEqual(afterAttacks.mouse.slice(2), [['arena', 1], ['arena', 1], ['arena', 2]]);
  assert.deepEqual(afterAttacks.primary, ['pressed', 'released', 'pressed', 'released', 'pressed', 'released']);
  assert.equal(afterAttacks.charged, false);
  assert.equal(afterAttacks.flew, false);
  assert.equal(afterAttacks.energy, 70);
  await page.mouse.click(x, y, { button: 'right' });
  assert.equal((await combat(0)).secondary, 1);
}

async function playStartRegression(page, url, room, hold) {
  // Điều khiển tick để đo đúng lúc nhận lệnh, kể cả khi Chromium vẽ chậm.
  await page.goto(`${url}?encounter=run&thu-nhap`);
  await page.evaluate(() => window.runTest.advance(0, true));
  await waitReady(page, 1, [100, 100], 2);
  if (room === 2) {
    if (hold) await page.locator('#resume').evaluate((button) => button.click());
    else await page.keyboard.press('Enter');
    await textIs(page, '#status', 'Đang đấu');
    await page.evaluate(() => {
      window.runTest.clearRoom({ hp: 100, energy: 70 });
      window.runTest.advance(1, true);
    });
    await textIs(page, '#status', 'Chọn cổng');
    const carried = (await page.evaluate(() => window.runTest.snapshot())).hp;
    await page.keyboard.press('2');
    await waitReady(page, 2, [carried, 100], 3);
  }
  await checkStartClicks(page, hold);
}

async function rotatedCover(page, url) {
  await page.goto(`${url}?encounter=run&thu-nhap`);
  await page.evaluate(() => window.runTest.advance(0, true));
  await page.keyboard.press('Enter');
  await page.evaluate(() => {
    window.runTest.clearRoom({ hp: 82, energy: 35 });
    window.runTest.advance(1, true);
  });
  await textIs(page, '#status', 'Chọn cổng');
  const layer = page.locator('.run-gates');
  for (const yaw of ['62', '-125']) {
    await page.locator('#camera-azimuth').fill(yaw);
    await page.evaluate(() => window.runTest.advance(0, true));
    const point = await page.evaluate(() => window.runTest.aperture(false));
    await page.mouse.move(point.x, point.y);
    assert.equal(await layer.getAttribute('data-over-aperture'), '');
    assert.equal(await page.evaluate(() => window.runTest.glow()), 1);
    await page.evaluate(() => window.runTest.aperture(true));
    await page.mouse.move(point.x + 2, point.y);
    assert.equal(await layer.getAttribute('data-over-aperture'), null);
    assert.equal(await page.evaluate(() => window.runTest.glow()), 0);
    await page.mouse.click(point.x + 2, point.y);
    await textIs(page, '#status', 'Chọn cổng');
    await page.evaluate(() => window.runTest.aperture(false));
  }
  await page.locator('.run-gates-card[data-reward="vitality"]').click();
  await waitReady(page, 2, [107, 125], 2);
}

async function groundedHammerHud(page, url, victory) {
  await page.goto(`${url}?encounter=run&thu-nhap`);
  const advance = (ticks) => page.evaluate((ticks) => window.runTest.advance(ticks, true), ticks);
  const snapshot = () => page.evaluate(() => window.runTest.snapshot());
  const bounds = await page.locator('#arena').boundingBox();
  const rightClickArena = () => page.mouse.click(
    bounds.x + bounds.width * 0.37, bounds.y + bounds.height * 0.35, { button: 'right' },
  );
  async function groundHammer() {
    await rightClickArena();
    await advance(34);
    assert.equal((await snapshot()).hammer, 'grounded');
    await textIs(page, '#strike-readout', 'Bấm phải để thu búa');
  }

  await advance(0);
  await waitReady(page, 1, [100, 100], 2);
  await textIs(page, '#strike-readout', 'Búa trong tay');
  await page.keyboard.press('Enter');
  await groundHammer();
  await page.keyboard.press('Escape');
  await advance(0);
  await textIs(page, '#strike-readout', 'Tạm dừng');
  await page.keyboard.press('Escape');
  await advance(0);
  await textIs(page, '#strike-readout', 'Bấm phải để thu búa');
  await rightClickArena();
  await advance(1);
  assert.equal((await snapshot()).hammer, 'returning');
  await textIs(page, '#strike-readout', 'Búa đang bay về');
  await advance(34);
  assert.equal((await snapshot()).hammer, 'held');
  await groundHammer();

  await page.evaluate(() => window.runTest.clearRoom({ hp: 82, energy: 70 }));
  await advance(180);
  await textIs(page, '#status', 'Chọn cổng');
  const frozen = await snapshot();
  assert.equal(frozen.hammer, 'grounded');
  assert.equal(await page.locator('#strike-readout').textContent(), 'Chọn cổng để tiếp tục');
  const point = await page.evaluate(() => window.runTest.aperture(false));
  await page.mouse.move(point.x, point.y);
  assert.equal(await page.locator('.run-gates').getAttribute('data-over-aperture'), '');
  await page.mouse.click(point.x, point.y, { button: 'right' });
  await page.locator('.run-gates-card[data-reward="vitality"]').click({ button: 'right' });
  await advance(34);
  await textIs(page, '#status', 'Chọn cổng');
  assert.deepEqual(await snapshot(), frozen);
  assert.equal(await page.evaluate(() => window.runTest.combat().secondary), 3);

  await page.keyboard.press('1');
  await waitReady(page, 2, [frozen.hp + 25, 125], 2);
  await page.keyboard.press('Enter');
  await groundHammer();
  await page.evaluate((won) => window.runTest.clearRoom({ hp: won ? 100 : 0, energy: 70 }), victory);
  await advance(1);
  await textIs(page, '#status', victory ? 'Chiến thắng' : 'Thất bại');
  assert.equal((await snapshot()).hammer, 'grounded');
  assert.equal(await page.locator('#strike-readout').textContent(), 'Lượt đã kết thúc');
}

test('Chromium kiểm tra Hành trình và năm chế độ cũ', async (t) => {
  const assets = await bundle();
  const contentTypes = { '.js': 'text/javascript', '.css': 'text/css' };
  const server = createServer((request, response) => {
    const path = new URL(request.url, 'http://localhost').pathname;
    if (path === '/favicon.ico') { response.writeHead(204).end(); return; }
    const body = assets.get(path);
    if (body === undefined) { response.writeHead(404).end(); return; }
    response.setHeader('Content-Type', contentTypes[extname(path)] ?? 'text/html; charset=utf-8');
    response.end(body);
  });
  let browser;
  try {
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const url = `http://127.0.0.1:${server.address().port}/`;
    browser = await chromium.launch({ channel: 'chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
    for (const viewport of viewports) {
      await scenario(t, browser, viewport, 'Lời nhắc khi búa nằm đất ở cổng và màn kết quả',
        (page) => groundedHammerHud(page, url, viewport.width === 1366));
      await scenario(t, browser, viewport, 'Vật che trên sân khi xoay camera', (page) => rotatedCover(page, url));
      for (const room of [1, 2]) {
        for (const hold of [false, true]) {
          const label = hold ? 'Giữ nhấp thứ hai 245 ms' : 'Nhấp đúp Bắt đầu';
          await scenario(t, browser, viewport, `${label} ở phòng ${room}`, (page) => playStartRegression(page, url, room, hold));
        }
      }
      for (const [reward, name] of [['vitality', 'Sinh lực'], ['thunder', 'Bước sấm']]) {
        await scenario(t, browser, viewport, `Hành trình qua ${name}`, (page) => playRun(page, url, reward, viewport));
      }
      for (const [mode, label, intro] of [
        ['', 'Sân tập', ''], ['charger', 'Húc Giáp', 'Bắt đầu'], ['shooter', 'Gai Nhãn', 'Bắt đầu'],
        ['arena', 'Võ đài', 'Bắt đầu đợt 1'], ['boss', 'Varkha', 'Bắt đầu'],
      ]) {
        await scenario(t, browser, viewport, label, async (page) => {
          await page.goto(`${url}${mode ? `?encounter=${mode}` : ''}`);
          await page.waitForFunction(() => document.querySelectorAll('#dash-slots .dash-slot').length === 2);
          assert.match(await page.locator('#arena-mode').textContent(), new RegExp(label));
          assert.equal(await page.getByRole('link', { name: 'Hành trình 2A' }).isVisible(), true);
          assert.equal(await page.locator('.run-hud').isVisible(), false);
          assert.equal(await page.locator('.run-gates').count(), 0);
          if (intro) {
            await textIs(page, '#resume', intro);
            await page.locator('#resume').click();
          }
          await page.waitForFunction(() => document.querySelector('#status')?.dataset.state === 'open');
          await page.keyboard.press('Escape');
          await page.locator('#pause-overlay').waitFor();
          await page.keyboard.press('Escape');
          await page.locator('#pause-overlay').waitFor({ state: 'hidden' });
          await page.keyboard.press('r');
          await textIs(page, '#hp-readout', '100/100 HP');
          await textIs(page, '#energy-readout', '70/70');
          if (intro) await textIs(page, '#resume', intro);
        });
      }
    }
  } finally {
    await browser?.close();
    if (server.listening) {
      server.closeAllConnections();
      await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    }
  }
});
