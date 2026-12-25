import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { extname } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_40 || 'playwright');
const root = fileURLToPath(new URL('../', import.meta.url));
const input = 'thu-cong';
const moduleId = `\0${input}.js`;

// Trang thử chỉ gắn cổng, camera và một vật che. Điều khiển thật được gửi qua Chromium.
const fixture = `
  import { BoxGeometry, Mesh, MeshBasicMaterial, Scene, Vector3 } from 'three';
  import { createArenaCamera } from '/src/view/camera.ts';
  import { createRunGates } from '/src/view/run-gates.ts';
  import '/src/view/run-gates.css';

  const viewport = document.querySelector('#viewport');
  const canvas = document.querySelector('#arena');
  const { camera, resize } = createArenaCamera(canvas);
  resize(canvas.clientWidth, canvas.clientHeight);
  const scene = new Scene();
  const picks = [];
  const clicks = [];
  viewport.addEventListener('click', (event) => {
    clicks.push({ detail: event.detail, trusted: event.isTrusted });
  }, { capture: true });
  const gates = createRunGates({ viewport, onChoose: (reward, id) => picks.push([reward, id]) });
  const blocker = new Mesh(new BoxGeometry(1, 1, 1), new MeshBasicMaterial());
  blocker.visible = false;
  scene.add(gates.root, blocker);
  const aperture = gates.root.getObjectByName('Sinh lực').children[0].children
    .find((node) => node.material?.isShaderMaterial);
  let outside = 0;
  document.querySelector('#outside').addEventListener('click', () => { outside += 1; });

  window.gateTest = {
    show(choiceId) {
      gates.update({ room: 1, reward: null, choiceId, camera, reducedMotion: true, timeSeconds: 0 });
      scene.updateMatrixWorld(true);
    },
    block(visible) {
      blocker.position.copy(aperture.getWorldPosition(new Vector3()))
        .addScaledVector(camera.getWorldDirection(new Vector3()), -1.5);
      blocker.visible = visible;
      scene.updateMatrixWorld(true);
    },
    point() {
      const point = aperture.getWorldPosition(new Vector3()).project(camera);
      const rect = canvas.getBoundingClientRect();
      return { x: rect.left + (point.x + 1) * rect.width / 2, y: rect.top + (1 - point.y) * rect.height / 2 };
    },
    state() {
      return { picks, clicks, outside, glow: aperture.material.uniforms.glow.value, cursor: getComputedStyle(canvas).cursor };
    },
  };
`;

async function bundle() {
  const { output } = await build({
    root, configFile: false, logLevel: 'error',
    build: { write: false, rollupOptions: { input } },
    plugins: [{
      name: 'thu-cong',
      resolveId(id) { if (id === input) return moduleId; },
      load(id) { if (id === moduleId) return fixture; },
    }],
  });
  const js = output.find((file) => file.type === 'chunk' && file.isEntry);
  const css = output.find((file) => file.fileName.endsWith('.css'));
  assert.ok(js && css, 'Thiếu JavaScript hoặc CSS của trang thử');
  const paths = new Map(output.map((file) => [`/${file.fileName}`, file.type === 'asset' ? file.source : file.code]));
  paths.set('/', `<!doctype html><html lang="vi"><meta charset="utf-8">
    <link rel="stylesheet" href="/${css.fileName}">
    <style>.viewport { position: relative; width: 960px; height: 550px; }
    .viewport canvas { display: block; width: 100%; height: 100%; }</style>
    <div class="viewport" id="viewport"><canvas id="arena" tabindex="0"></canvas></div>
    <button type="button" id="outside">Nút ngoài bảng chọn</button>
    <label>Ô nhập ngoài bảng chọn <input id="outside-input"></label>
    <script type="module" src="/${js.fileName}"></script></html>`);
  return paths;
}

async function scenario(t, browser, url, title, run) {
  await t.test(title, async () => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 820 } });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    try {
      await page.goto(url);
      await page.waitForFunction(() => window.gateTest && document.hasFocus());
      const show = (id) => page.evaluate((choiceId) => window.gateTest.show(choiceId), id);
      const state = () => page.evaluate(() => window.gateTest.state());
      const vitality = page.getByRole('button', { name: /Sinh lực/ });
      const thunder = page.getByRole('button', { name: /Bước sấm/ });
      const tabToVitality = async () => {
        await page.keyboard.press('Tab');
        assert.equal(await vitality.evaluate((button) => button === document.activeElement), true);
      };
      const noPick = async () => {
        const { picks, clicks } = await state();
        assert.deepEqual(picks, [], `Đã nhận thưởng ngoài ý muốn, click ${JSON.stringify(clicks)}`);
      };
      await run({ page, show, state, vitality, thunder, tabToVitality, noPick });
      assert.deepEqual(errors, []);
    } finally {
      await page.close();
    }
  });
}

test('Chromium kiểm tra thao tác chọn cổng Hành trình', async (t) => {
  const assets = await bundle();
  const contentTypes = { '.js': 'text/javascript', '.css': 'text/css' };
  const server = createServer((req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname;
    if (path === '/favicon.ico') { res.writeHead(204).end(); return; }
    const body = assets.get(path);
    if (body === undefined) { res.writeHead(404).end(); return; }
    res.setHeader('Content-Type', contentTypes[extname(path)] ?? 'text/html; charset=utf-8');
    res.end(body);
  });
  let browser;
  try {
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const url = `http://127.0.0.1:${server.address().port}/`;
    browser = await chromium.launch();

    await scenario(t, browser, url, 'Giữ Space trước khi mở cổng, rồi lặp phím với Ctrl', async ({ page, show, state, tabToVitality, noPick }) => {
      await page.locator('#arena').focus();
      await page.keyboard.down('Space');
      await show(10);
      await tabToVitality();
      await page.keyboard.down('Control');
      await page.keyboard.down('Space');
      await page.keyboard.up('Control');
      await page.keyboard.up('Space');
      await noPick();
      await page.keyboard.press('Space');
      await page.keyboard.press('Space');
      assert.deepEqual((await state()).picks, [['vitality', 10]]);
      assert.deepEqual((await state()).clicks, []);
    });

    for (const transition of ['blur', 'visibilitychange']) {
      await scenario(t, browser, url, `Ctrl+Space khi trang đổi trạng thái ${transition}`, async ({ page, show, state, tabToVitality, noPick }) => {
        await show(11);
        await tabToVitality();
        await page.keyboard.down('Control');
        await page.keyboard.down('Space');
        // Giữ tiêu điểm trên thẻ để kiểm tra cả trạng thái kích hoạt gốc của Chromium.
        await page.evaluate((type) => {
          if (type === 'visibilitychange') {
            Object.defineProperty(document, 'hidden', { value: true, configurable: true });
            document.dispatchEvent(new Event(type));
          } else {
            document.hasFocus = () => false;
            window.dispatchEvent(new Event(type));
          }
        }, transition);
        await page.keyboard.down('Space');
        await page.evaluate((type) => {
          if (type === 'visibilitychange') {
            delete document.hidden;
            document.dispatchEvent(new Event(type));
          } else {
            delete document.hasFocus;
            window.dispatchEvent(new Event('focus'));
          }
        }, transition);
        await page.keyboard.up('Control');
        await page.keyboard.up('Space');
        await noPick();
        await page.keyboard.down('Enter');
        await page.keyboard.down('Enter');
        await page.keyboard.up('Enter');
        assert.deepEqual((await state()).picks, [['vitality', 11]]);
        assert.deepEqual((await state()).clicks, []);
      });
    }

    await scenario(t, browser, url, 'Cặp phím hợp lệ, phím 1/2 và click không kèm con trỏ', async ({ page, show, state, vitality, thunder, tabToVitality, noPick }) => {
      await show(12);
      await tabToVitality();
      await page.keyboard.down('Enter');
      await thunder.focus();
      await page.keyboard.up('Enter');
      await noPick();
      const composed = await thunder.evaluate((button) => button.dispatchEvent(new KeyboardEvent('keydown', {
        key: 'Process', code: 'Space', bubbles: true, cancelable: true, isComposing: true,
      })));
      assert.equal(composed, false, 'Cần hủy hành vi gốc khi phím đang được IME xử lý');
      await noPick();
      await page.keyboard.press('2');
      await show(13);
      await page.keyboard.press('1');
      await show(14);
      await vitality.evaluate((button) => button.click());
      assert.deepEqual((await state()).picks, [['thunder', 12], ['vitality', 13], ['vitality', 14]]);
      assert.deepEqual((await state()).clicks, [{ detail: 0, trusted: false }]);
    });

    await scenario(t, browser, url, 'Phím trên các điều khiển ngoài bảng vẫn dùng như thường', async ({ page, show, state, noPick }) => {
      for (const id of [null, 15]) {
        await show(id);
        await page.locator('#outside').focus();
        await page.keyboard.press('Space');
        await page.keyboard.press('Enter');
        const input = page.locator('#outside-input');
        await input.fill('');
        await input.focus();
        await page.keyboard.press('1');
        await page.keyboard.press('Space');
        await page.keyboard.press('2');
        assert.equal(await input.inputValue(), '1 2');
        await noPick();
      }
      assert.equal((await state()).outside, 4);
    });

    await scenario(t, browser, url, 'Vật che chặn cả nhấn, ánh sáng khi trỏ và con trỏ tay', async ({ page, show, state, thunder, noPick }) => {
      await show(16);
      const { x, y } = await page.evaluate(() => window.gateTest.point());
      await page.evaluate(() => window.gateTest.block(true));
      await page.mouse.move(x, y);
      const blocked = await state();
      assert.equal(blocked.glow, 0);
      assert.notEqual(blocked.cursor, 'pointer');
      await page.mouse.click(x, y);
      await noPick();

      await page.evaluate(() => window.gateTest.block(false));
      await page.mouse.move(x + 2, y);
      const open = await state();
      assert.equal(open.glow, 1);
      assert.equal(open.cursor, 'pointer');
      await page.mouse.click(x + 2, y);
      await show(17);
      await thunder.click();
      assert.deepEqual((await state()).picks, [['vitality', 16], ['thunder', 17]]);
    });
  } finally {
    await browser?.close();
    if (server.listening) {
      server.closeAllConnections();
      await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    }
  }
});
