const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_28 || 'playwright');
const { fixture } = require('./do-hieu-nang.cjs');

const build = process.env.BUILD_28_URL || 'http://127.0.0.1:54929/';
const startText = {
  training: 'Tiếp tục', charger: 'Bắt đầu', shooter: 'Bắt đầu', arena: 'Bắt đầu đợt 1', boss: 'Bắt đầu',
};

async function production(browser, viewport) {
  const page = await browser.newPage({ viewport });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('response', (response) => {
    if (response.status() >= 400) errors.push(`HTTP ${response.status()} ${new URL(response.url()).pathname}`);
  });
  await page.goto(build);
  const stateIs = (state) => page.waitForFunction((value) => document.querySelector('#status').dataset.state === value, state);
  for (const mode of Object.keys(startText)) {
    if (mode !== 'training') await page.locator(`[data-mode=${mode}]`).click();
    assert.equal(await page.locator('[aria-current=page]').getAttribute('data-mode'), mode);
    const start = page.getByRole('button', { name: startText[mode], exact: true });
    if (mode !== 'training' || await start.isVisible()) await start.click();
    await stateIs('open');
    assert.equal(await page.getByRole('progressbar', { name: 'Máu Varkha', exact: true }).count(), Number(mode === 'boss'));
    assert.equal(await page.getByRole('progressbar', { name: 'Máu Keneji', exact: true }).count(), 1);
    assert.equal(await page.locator('#combat-warning').count(), 1);
    assert.ok(await page.evaluate(() => {
      const hud = document.querySelector('.combat-hud').getBoundingClientRect();
      const canvas = document.querySelector('#arena').getBoundingClientRect();
      return hud.bottom <= innerHeight + 1 && canvas.bottom <= hud.top &&
        document.documentElement.scrollWidth <= innerWidth;
    }));
    const canvas = await page.locator('#arena').boundingBox();
    const x = canvas.x + canvas.width * 0.54;
    const y = canvas.y + canvas.height * 0.62;
    await page.locator('#arena').focus();
    await page.keyboard.down('KeyD');
    const spentDash = page.waitForFunction(() => document.querySelector('#dash-readout').value.startsWith('1/2'));
    await page.keyboard.press('Space');
    await page.keyboard.up('KeyD');
    await spentDash;
    await page.waitForFunction(() => document.querySelector('#strike-readout').value === 'Chạm trái để đánh');
    await page.mouse.click(x, y, { button: 'right' });
    await page.waitForFunction(() => document.querySelector('#strike-readout').value === 'Bấm phải để thu búa');
    await page.mouse.click(x, y, { button: 'right' });
    await page.waitForFunction(() => document.querySelector('#strike-readout').value === 'Chạm trái để đánh');
    await page.keyboard.press('Escape');
    await stateIs('paused');
    await page.getByRole('button', { name: 'Tiếp tục', exact: true }).click();
    await stateIs('open');
    await page.keyboard.press('KeyR');
    await stateIs(mode === 'training' ? 'open' : 'paused');
    await page.waitForFunction(() => document.querySelector('#energy-readout').value === '70/70');
    if (mode === 'boss') {
      assert.equal(await page.locator('.boss-hud-health').textContent(), 'Varkha 1650/1650 HP');
      assert.equal(await page.locator('.boss-hud-phase').textContent(), 'Pha 1 · Giáp nguyên');
    }
    console.log(`Bản đóng gói · ${viewport.width}×${viewport.height} · ${mode} đạt.`);
  }
  if (viewport.width === 1366) {
    await page.locator('#resume').click();
    await page.getByRole('heading', { name: 'Keneji đã gục', exact: true }).waitFor({ timeout: 90000 });
    console.log(`Đứng yên · ${await page.locator('.boss-hud-health').textContent()} · Keneji 0 HP.`);
    await page.getByRole('button', { name: 'Tái đấu', exact: true }).click();
    await stateIs('open');
    await page.waitForFunction(() => document.querySelector('#hp-readout').value === '100/100 HP' &&
      document.querySelector('#energy-readout').value === '70/70');
  }
  assert.deepEqual(errors, []);
  await page.close();
}

async function special(browser) {
  const { page, errors } = await fixture(browser, { manual: true, mode: 'charger' });
  const position = (x, z) => page.evaluate(({ x, z }) => {
    const { arenaCamera } = window.do28;
    const point = arenaCamera.camera.position.clone().set(x, 0, z).project(arenaCamera.camera);
    const rect = document.querySelector('#arena').getBoundingClientRect();
    return [rect.left + (point.x + 1) * rect.width / 2, rect.top + (1 - point.y) * rect.height / 2];
  }, { x, z });
  const draw = (ticks) => page.evaluate((ticks) => {
    const { simulation, draw, getPlayer, entityViews } = window.do28;
    for (let i = 0; i < ticks; i++) simulation.step();
    draw();
    const player = getPlayer(simulation.state);
    const preview = entityViews.root.children[0].children[2].children[0];
    return [document.querySelector('#strike-readout').value, preview.visible, player.energy];
  }, ticks);
  await page.evaluate(() => {
    const { simulation, draw, getPlayer } = window.do28;
    getPlayer(simulation.state).position = { x: 0, z: 1.19 };
    draw();
  });
  await page.mouse.move(...await position(0, 7));
  await page.mouse.down();
  assert.deepEqual(await draw(12), ['Vật cản chặn đường lao · Đổi hướng', false, 70]);
  await page.mouse.move(4, 4);
  assert.deepEqual(await draw(1), ['Rê chuột lên sân để chọn điểm đáp', false, 70]);
  await page.waitForTimeout(190);
  await page.mouse.up();
  assert.equal((await draw(1))[2], 70);
  await page.mouse.move(...await position(0, -2));
  await page.mouse.down();
  assert.deepEqual(await draw(12), ['Thả trái để lao', true, 70]);
  await page.waitForTimeout(190);
  await page.mouse.up();
  assert.equal((await draw(1))[2], 35);
  assert.deepEqual(errors, []);
  console.log('HUD lao · Chạm rào, hướng bị chặn, rê ra ngoài và lao ra xa đều đạt.');
  await page.close();
}

async function reducedMotion(browser) {
  const { page, errors } = await fixture(browser, { manual: true, reducedMotion: 'reduce' });
  const result = await page.evaluate(() => {
    const { simulation, draw, scene, getPlayer, getCombatHealth } = window.do28;
    const { state } = simulation;
    const boss = state.entities.get('varkha');
    const player = getPlayer(state);
    draw();
    const model = scene.getObjectByName('Varkha');
    const core = model.getObjectByName('Lõi Varkha');
    const stars = model.children.find((node) => !node.isMesh && node.children.length === 4 &&
      node.children.every((star) => star.geometry?.type === 'BoxGeometry'));
    const zones = scene.getObjectByName('Vùng báo Varkha');
    const sample = (damage) => simulation.dispatch({ type: 'attack', attack: {
      id: `hoi-quy-${state.tick}`, sourceId: player.id, targetId: boss.id, damage, impact: 'heavy',
      area: { shape: 'circle', center: boss.position, radius: 0 },
    } });
    const stepTo = (tick) => {
      while (state.tick < tick && !state.paused) {
        const health = getCombatHealth(player);
        health.hp = health.maxHp;
        simulation.step();
      }
      if (state.tick !== tick) throw new Error(`Dừng mô phỏng trước bước ${tick}`);
      draw();
      let shimmer;
      scene.getObjectByName('Giao lộ Khe Nứt').traverse((part) => {
        if (part.material?.uniforms?.time) shimmer = part.material.uniforms.time.value;
      });
      return { pose: boss.pose.stage, spin: core.rotation.y, starAngle: stars.rotation.y,
        stars: stars.visible, shimmer, coreSize: core.scale.x,
        visible: zones.children.filter((zone) => zone.visible).length,
        warning: document.querySelector('#combat-warning').value };
    };
    sample(1500);
    const breaking = [stepTo(2), stepTo(35)];
    const last = stepTo(391);
    const cleared = stepTo(392);
    sample(8000);
    stepTo(393);
    return { breaking, last, cleared };
  });
  for (const frame of [...result.breaking, result.last, result.cleared]) {
    assert.deepEqual([frame.spin, frame.starAngle, frame.shimmer], [0, 0, 0]);
  }
  assert.ok(result.breaking.every((frame) => frame.pose === 'breaking' && frame.stars && frame.visible === 0));
  assert.ok(result.breaking[1].coreSize > result.breaking[0].coreSize);
  assert.equal(result.last.warning, 'Vết nứt đang bùng');
  assert.ok(result.last.visible > 0);
  assert.equal(result.cleared.warning, 'Chưa có đòn báo trước');
  assert.equal(result.cleared.visible, 0);
  assert.equal(await page.locator('#overlay-title').textContent(), 'Đã hạ Varkha');
  await page.getByRole('button', { name: 'Tái đấu', exact: true }).click();
  const reset = await page.evaluate(() => {
    const { simulation, draw, getPlayer, getCombatHealth } = window.do28;
    draw();
    const { state } = simulation;
    const player = getPlayer(state);
    const boss = state.entities.get('varkha');
    return [state.paused, state.tick, player.energy, getCombatHealth(player).hp, getCombatHealth(boss).hp, boss.pose.phase];
  });
  assert.deepEqual(reset, [false, 0, 70, 100, 1650, 1]);
  assert.deepEqual(errors, []);
  console.log('Varkha · Vỡ giáp với giảm chuyển động, vòng nứt cuối, thắng dàn dựng và tái đấu đều đạt.');
  await page.close();
}

async function main() {
  const hardware = process.argv.includes('--gpu');
  const browser = await chromium.launch({ args: hardware
    ? ['--enable-gpu', '--use-angle=d3d11', '--disable-software-rasterizer']
    : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    if (!process.argv.includes('--build')) {
      await special(browser);
      await reducedMotion(browser);
    }
    if (!process.argv.includes('--dev')) {
      for (const viewport of [{ width: 1366, height: 768 }, { width: 1280, height: 820 }]) {
        await production(browser, viewport);
      }
    }
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
