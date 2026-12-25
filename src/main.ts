import { Color, PCFShadowMap, Scene, WebGLRenderer } from 'three';
import { getCombatHealth } from './game/combat';
import { arenaConfig, cameraControls, defaultCamera, simulationConfig } from './game/config';
import type { CameraSettings } from './game/config';
import type { GameEntity } from './game/contracts';
import { getObstacles } from './game/obstacles';
import { createRun } from './game/run';
import { shooterMaxHp } from './game/shooter';
import type { Shooter } from './game/shooter';
import { createSimulation, startFrameLoop } from './game/simulation';
import { getSpecialAim, specialConfig } from './game/special';
import type { SpecialAimStatus } from './game/special';
import { createArena, parseArenaWave } from './modules/arena';
import { attacksModule, canStartDashStrike } from './modules/attacks';
import { createBossEncounter } from './modules/boss';
import { chargerEncounter, chargerEncounterObstacles, getCharger } from './modules/charger';
import type { ChargerEntity } from './modules/charger';
import { hammerModule } from './modules/hammer';
import { canUsePrimary, dashRechargeTicks, getPlayer, isSpecialFlying, playerModule } from './modules/player';
import type { PlayerEntity } from './modules/player';
import { createRunCombat } from './modules/run-combat';
import { getShooter, hasShooterProjectiles, shooterEncounter, shooterEncounterObstacles } from './modules/shooter-encounter';
import { createSpecialModule } from './modules/special';
import { targetsModule } from './modules/targets';
import { bossOverlay, mountBossHud } from './ui/boss';
import { mountRunActions } from './ui/run-actions';
import { mountRunHud, runOverlay, runStatusText } from './ui/run';
import { buildAimIndicator, buildArena } from './view/arena';
import { createArenaCamera } from './view/camera';
import { createCombatHud } from './view/combat-hud';
import { createEntityViews } from './view/entities';
import { combatMotion, createCombatImpacts } from './view/impact';
import { createRunGates } from './view/run-gates';
import { buildVarkhaArena } from './view/varkha-arena';
import './style.css';
import './ui/run.css';
import './view/run-gates.css';

const canvas = document.querySelector<HTMLCanvasElement>('#arena')!;
const viewport = document.querySelector<HTMLElement>('#viewport')!;
const status = document.querySelector<HTMLElement>('#status')!;
const overlay = document.querySelector<HTMLElement>('#pause-overlay')!;
const overlayTitle = document.querySelector<HTMLElement>('#overlay-title')!;
const overlayDetail = document.querySelector<HTMLElement>('#overlay-detail')!;
const resume = document.querySelector<HTMLButtonElement>('#resume')!;
const pause = document.querySelector<HTMLButtonElement>('#pause')!;
const reset = document.querySelector<HTMLButtonElement>('#reset')!;
const pauseLabel = document.querySelector<HTMLElement>('#pause-label')!;
const cameraReset = document.querySelector<HTMLButtonElement>('#camera-reset')!;
const sliders = document.querySelector<HTMLElement>('#camera-sliders')!;
const aimReadout = document.querySelector<HTMLOutputElement>('#aim-readout')!;
const dashReadout = document.querySelector<HTMLOutputElement>('#dash-readout')!;
const dashSlots = document.querySelector<HTMLElement>('#dash-slots')!;
const strikeReadout = document.querySelector<HTMLOutputElement>('#strike-readout')!;
const energyReadout = document.querySelector<HTMLOutputElement>('#energy-readout')!;
const energyBar = document.querySelector<HTMLProgressElement>('#energy-bar')!;
const groundSize = document.querySelector<HTMLElement>('#ground-size')!;
const chargerReadout = document.querySelector<HTMLOutputElement>('#charger-readout')!;
const shooterReadout = document.querySelector<HTMLOutputElement>('#shooter-readout')!;
const arenaReadout = document.querySelector<HTMLOutputElement>('#arena-readout')!;
const arenaTip = document.querySelector<HTMLElement>('#arena-tip-text')!;
const replayWave = document.querySelector<HTMLButtonElement>('#replay-wave')!;
const restartRoom = document.querySelector<HTMLButtonElement>('#restart-room')!;
const query = new URLSearchParams(window.location.search);
const encounterName = query.get('encounter');
const isChargerEncounter = encounterName === 'charger';
const isShooterEncounter = encounterName === 'shooter';
const isArena = encounterName === 'arena';
const isBoss = encounterName === 'boss';
const isRun = encounterName === 'run';
const isEncounter = isChargerEncounter || isShooterEncounter || isArena || isBoss || isRun;
const chargerPhases = {
  idle: 'Chưa phát hiện', approach: 'Áp sát', windup: 'Đang lấy đà', locked: 'Đã khóa hướng',
  charging: 'Đang húc', recovering: 'Hồi thế', stunned: 'Bị choáng', defeated: 'Đã hạ gục',
};
const shooterPhases = {
  ready: 'Dò vị trí', aiming: 'Đang ngắm', locked: 'Đã khóa hướng', volley: 'Đang bắn loạt ba viên',
  recovery: 'Hồi thế',
};

if (isChargerEncounter) {
  document.title = 'Keneji · Húc Giáp';
  document.querySelector<HTMLElement>('#arena-mode')!.textContent = 'Húc Giáp · Trận thử 1B';
  document.querySelector<HTMLElement>('#training-tip')!.hidden = true;
  document.querySelector<HTMLElement>('#charger-tip')!.hidden = false;
} else if (isArena) {
  document.title = 'Keneji · Võ đài 1B';
  document.querySelector<HTMLElement>('#arena-mode')!.textContent = 'Võ đài 1B · Ba đợt';
  document.querySelector<HTMLElement>('.stage')!.setAttribute('aria-label', 'Võ đài 1B 3D');
  document.querySelector<HTMLElement>('#training-tip')!.hidden = true;
  document.querySelector<HTMLElement>('#arena-tip')!.hidden = false;
} else if (isShooterEncounter) {
  document.title = 'Keneji · Gai Nhãn';
  document.querySelector<HTMLElement>('#arena-mode')!.textContent = 'Gai Nhãn · Trận thử 1B';
  document.querySelector<HTMLElement>('.stage')!.setAttribute('aria-label', 'Trận thử Gai Nhãn 3D');
  document.querySelector<HTMLElement>('#training-tip')!.hidden = true;
  document.querySelector<HTMLElement>('#shooter-tip')!.hidden = false;
}

groundSize.textContent = `Mặt sân ${arenaConfig.halfWidth * 2} × ${arenaConfig.halfDepth * 2} m`;
energyBar.max = specialConfig.maxEnergy;

const modeLinks = [...document.querySelectorAll<HTMLAnchorElement>('[data-mode]')];
const currentMode = modeLinks.find((link) => link.dataset.mode === encounterName)
  ?? modeLinks.find((link) => link.dataset.mode === 'training');
currentMode?.setAttribute('aria-current', 'page');

const strikeNames = { 1: '1 · Quét ngang', 2: '2 · Quét ngược', 3: '3 · Bổ thẳng', 'dash-strike': 'Dash Strike · Đập choáng' };
const specialPrompts: Record<SpecialAimStatus, string> = {
  'no-energy': `Cần ${specialConfig.cost} năng lượng để lao`,
  'no-aim': 'Rê chuột lên sân để chọn điểm đáp',
  blocked: 'Vật cản chặn đường lao · Đổi hướng',
  ready: 'Thả trái để lao',
};
const hammerHints = { outbound: 'Búa đang bay đi', grounded: 'Bấm phải để thu búa', returning: 'Búa đang bay về' };
const runIdleHammerHints = {
  intro: 'Búa trong tay',
  choice: 'Chọn cổng để tiếp tục',
  victory: 'Lượt đã kết thúc',
  defeat: 'Lượt đã kết thúc',
};
const dashBars: Array<{ slot: HTMLDivElement; value: HTMLOutputElement; bar: HTMLProgressElement }> = [];

function seconds(ticks: number) {
  const tenths = Math.ceil(ticks * simulationConfig.stepSeconds * 10);
  return `${(tenths / 10).toFixed(1).replace('.', ',')} s`;
}

function setOutput(output: HTMLOutputElement, value: string) {
  if (output.value !== value) output.value = value;
}

function describeEnemy(enemy: GameEntity, now: number) {
  const health = getCombatHealth(enemy);
  const hp = `${Math.ceil(health?.hp ?? 0)}/${health?.maxHp ?? 0} HP`;
  if (enemy.kind === 'charger') return `Húc Giáp ${hp} · ${chargerPhases[(enemy as ChargerEntity).phase.kind]}`;
  if (!health || health.hp === 0) return `Gai Nhãn ${hp} · Đã hạ gục`;
  const shooter = enemy as Shooter;
  const stunned = now < shooter.stunUntil && shooter.phase !== 'volley';
  return `Gai Nhãn ${hp} · ${stunned ? 'Bị choáng' : shooterPhases[shooter.phase]}`;
}

function updateDashHud(player: PlayerEntity, tick: number) {
  const { dash } = player;
  while (dashBars.length > dash.readyTicks.length) dashBars.pop()?.slot.remove();
  while (dashBars.length < dash.readyTicks.length) {
    const slot = document.createElement('div');
    slot.className = 'dash-slot';
    const label = document.createElement('span');
    label.textContent = `Lượt ${dashBars.length + 1}`;
    const value = document.createElement('output');
    value.setAttribute('aria-live', 'off');
    const bar = document.createElement('progress');
    bar.setAttribute('aria-label', label.textContent);
    bar.max = dashRechargeTicks;
    slot.append(label, value, bar);
    dashSlots.append(slot);
    dashBars.push({ slot, value, bar });
  }

  let ready = 0;
  for (const [index, readyTick] of dash.readyTicks.entries()) {
    const remaining = Math.max(0, readyTick - tick);
    const { slot, value, bar } = dashBars[index];
    if (!remaining) ready += 1;
    slot.toggleAttribute('data-ready', remaining === 0);
    if (bar.value !== dashRechargeTicks - remaining) bar.value = dashRechargeTicks - remaining;
    setOutput(value, remaining ? seconds(remaining) : 'Sẵn sàng');
  }

  const interval = dash.lastStartTick + dash.intervalTicks - tick;
  const availability = dash.blocked ? ' · Khóa khi bổ' : interval > 0 ? ` · Chờ ${seconds(interval)}` : '';
  setOutput(dashReadout, `${ready}/${dash.readyTicks.length}${availability}`);
}

function initializeArena() {
  const run = isRun ? createRun() : undefined;
  const runHud = run ? mountRunHud(viewport.closest<HTMLElement>('.stage')!) : undefined;
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ canvas, antialias: true });
  } catch (error) {
    console.error('Không thể khởi tạo WebGL 2.', error);
    status.textContent = 'Sân không khả dụng';
    status.dataset.state = 'paused';
    overlay.hidden = false;
    overlayTitle.textContent = 'Không thể mở sân 3D';
    overlayDetail.textContent = 'Hãy mở trang bằng trình duyệt hỗ trợ WebGL 2.';
    resume.hidden = true;
    pause.disabled = reset.disabled = cameraReset.disabled = true;
    return;
  }

  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));

  const scene = new Scene();
  scene.background = new Color(0x10181a);
  const varkhaArena = isBoss ? buildVarkhaArena(scene, query.get('bong') === 'nhe' ? 1024 : 2048) : undefined;
  if (!varkhaArena) buildArena(scene);
  const aimMarker = buildAimIndicator();
  scene.add(aimMarker);
  const arenaCamera = createArenaCamera(canvas);
  const impact = createCombatImpacts(() => combatMotion?.matches ?? false);
  const combatHud = createCombatHud(document.querySelector<HTMLElement>('.combat-hud')!);
  scene.add(impact.root);
  const arena = isArena ? createArena(parseArenaWave(query.get('wave'))) : undefined;
  const runCombat = run && createRunCombat(run.status);
  const runGates = run && createRunGates({
    viewport,
    onChoose(reward, choiceId) {
      if (run.choose(reward, choiceId)) loadRunRoom();
    },
  });
  const boss = isBoss ? createBossEncounter() : undefined;
  const bossHud = boss ? mountBossHud(viewport) : undefined;
  if (boss) scene.add(boss.telegraphs);
  if (runGates) scene.add(runGates.root);
  const modules = runCombat?.modules ?? (boss
    ? [playerModule, attacksModule, hammerModule, createSpecialModule(), boss.module]
    : arena ? [playerModule, arena.modules.obstacles, attacksModule, hammerModule, createSpecialModule(),
        arena.modules.chargers, arena.modules.shooters, arena.modules.waves]
    : isChargerEncounter
      ? [playerModule, chargerEncounterObstacles, attacksModule, hammerModule, createSpecialModule(), chargerEncounter]
      : isShooterEncounter
        ? [playerModule, shooterEncounterObstacles, attacksModule, hammerModule, createSpecialModule(), shooterEncounter]
        : [playerModule, attacksModule, hammerModule, targetsModule, createSpecialModule()]);
  const entityViews = createEntityViews(Object.assign({}, ...modules.map(({ views }) => views)));
  scene.add(entityViews.root);

  const canPlay = () => !document.hidden && document.hasFocus();
  const simulation = createSimulation([impact.observer, ...modules.flatMap(({ simulation }) => simulation ?? [])],
    isEncounter || !canPlay());
  simulation.reset();
  const { state } = simulation;
  const settings = { ...defaultCamera };
  let pointer: { x: number; y: number } | null = null;
  let aimAtSpawn = true;
  let needsRender = true;
  let encounterResult: string | null = null;

  function refreshAim() {
    const nextAim = pointer ? arenaCamera.projectPointer(pointer.x, pointer.y) : null;
    simulation.setAim(aimAtSpawn ? arenaConfig.spawn : nextAim);
    const aim = state.aim;
    viewport.toggleAttribute('data-aiming', pointer !== null && aim !== null);
    aimReadout.value = aim ? `X ${aim.x.toFixed(1)} · Z ${aim.z.toFixed(1)}` : '—';
    aimMarker.visible = aim !== null;
    if (aim) aimMarker.position.set(aim.x, 0.048, aim.z);
    needsRender = true;
  }

  function resize() {
    const { width, height } = viewport.getBoundingClientRect();
    if (width < 1 || height < 1) return;
    renderer.setSize(width, height, false);
    arenaCamera.resize(width, height);
    refreshAim();
  }

  function render() {
    // Gate highlights and animation still need frames while combat is frozen.
    if (state.paused && !needsRender && run?.status().phase !== 'choice') return;
    const player = getPlayer(state);
    if (run && runCombat) {
      const result = runCombat.result();
      if (result !== 'fighting' && run.status().phase === 'fighting') {
        parkRunCombat();
        simulation.discardPending();
        run.finish(result, getCombatHealth(player)!.hp);
        refreshPause(true);
      }
      const snapshot = run.status();
      let remaining = 0;
      if (snapshot.phase === 'fighting') {
        for (const entity of state.entities.values()) {
          if ((entity.kind === 'charger' || entity.kind === 'shooter') && (getCombatHealth(entity)?.hp ?? 0) > 0) remaining += 1;
        }
      }
      runHud?.update(snapshot, remaining);
    } else if (boss) {
      bossHud?.update(state);
      boss.sync(state);
      if (!state.paused && boss.result() !== 'fighting') {
        simulation.setPaused(true);
        loop.resetClock();
        refreshPause(true);
      }
    } else if (arena) {
      const { wave, waveCount, phase, spec, enemies } = arena.status();
      const parts = [`Đợt ${wave}/${waveCount}`];
      for (const enemy of enemies) parts.push(describeEnemy(enemy, state.timeSeconds));
      setOutput(arenaReadout, parts.join(' · '));
      if (arenaTip.textContent !== spec.tip) arenaTip.textContent = spec.tip;
      if (!state.paused && phase !== 'fighting') {
        simulation.setPaused(true);
        loop.resetClock();
        refreshPause(true);
      }
    } else if (isChargerEncounter) {
      const charger = getCharger(state);
      const playerHealth = getCombatHealth(player);
      const chargerHealth = getCombatHealth(charger);
      if (charger && playerHealth && chargerHealth) {
        setOutput(chargerReadout, `Húc Giáp ${Math.ceil(chargerHealth.hp)}/${chargerHealth.maxHp} HP · ${chargerPhases[charger.phase.kind]}`);
        if (!encounterResult && (playerHealth.hp === 0 || chargerHealth.hp === 0)) {
          encounterResult = playerHealth.hp === 0 ? 'Keneji đã gục' : 'Đã hạ Húc Giáp';
          simulation.setPaused(true);
          refreshPause();
        }
      }
    } else if (isShooterEncounter) {
      const shooter = getShooter(state);
      const playerHealth = getCombatHealth(player);
      // A defeated Gai Nhãn leaves the field, so a missing entity reads as 0 HP.
      const shooterHealth = getCombatHealth(shooter) ?? { hp: 0, maxHp: shooterMaxHp };
      if (playerHealth) {
        let phase = 'Đã hạ gục';
        if (shooter) phase = state.timeSeconds < shooter.stunUntil && shooter.phase !== 'volley'
          ? 'Bị choáng' : shooterPhases[shooter.phase];
        setOutput(shooterReadout, `Gai Nhãn ${Math.ceil(shooterHealth.hp)}/${shooterHealth.maxHp} HP · ${phase}`);
        // Let shots already fired finish their flight before declaring a win.
        const won = shooterHealth.hp === 0 && !hasShooterProjectiles(state);
        if (!encounterResult && (playerHealth.hp === 0 || won)) {
          encounterResult = playerHealth.hp === 0 ? 'Keneji đã gục' : 'Đã hạ Gai Nhãn';
          simulation.setPaused(true);
          refreshPause();
        }
      }
    }
    if (player) {
      combatHud.update(player, state);
      updateDashHud(player, state.tick);
      setOutput(energyReadout, `${player.energy}/${specialConfig.maxEnergy}`);
      if (energyBar.value !== player.energy) energyBar.value = player.energy;
      const inputTick = state.tick + 1;
      const hasPress = player.primaryPressedTick !== null;
      const strikeReady = !state.paused && !hasPress && canStartDashStrike(state, player, inputTick);
      const hammerState = player.hammerState;
      const melee = player.melee;
      let strikeLabel = 'Chạm trái để đánh';
      if (state.paused) {
        const phase = run?.status().phase;
        strikeLabel = phase && phase !== 'fighting' ? runIdleHammerHints[phase] : 'Tạm dừng';
      } else if (hammerState !== 'held') strikeLabel = hammerHints[hammerState];
      else if (isSpecialFlying(player, state.tick)) strikeLabel = 'Đang lao theo búa';
      else if (state.tick < player.staggerUntilTick) strikeLabel = 'Khựng vì đòn nặng';
      else if (!canUsePrimary(player, inputTick)) strikeLabel = 'Đang lướt';
      else if (strikeReady) strikeLabel = 'Chạm trái để đập';
      else if (melee) strikeLabel = strikeNames[melee.kind];
      else if (player.primaryHeld) strikeLabel = specialPrompts[getSpecialAim(player, state.aim, getObstacles(state)).status];
      else if (hasPress) strikeLabel = 'Đang nhấn chuột';
      strikeReadout.toggleAttribute('data-strike-ready', strikeReady);
      setOutput(strikeReadout, strikeLabel);
    }
    entityViews.sync(state);
    impact.update(state);
    if (run && runGates) {
      const { room, reward, phase, choiceId } = run.status();
      runGates.update({ room, reward, choiceId: phase === 'choice' ? choiceId : null, camera: arenaCamera.camera,
        reducedMotion: combatMotion?.matches ?? false, timeSeconds: performance.now() / 1000 });
    }
    // Reduced motion freezes the rift shimmer and drifting motes.
    varkhaArena?.update(combatMotion?.matches ? 0 : state.timeSeconds, arenaCamera.camera);
    renderer.render(scene, arenaCamera.camera);
    needsRender = false;
  }

  function refreshArenaOverlay() {
    if (!arena) return;
    const { wave, waveCount, phase, spec, startEnergy, startHp } = arena.status();
    const player = getPlayer(state);
    const energy = `${player?.energy ?? 0}/${specialConfig.maxEnergy}`;
    const hp = Math.ceil(getCombatHealth(player)?.hp ?? 0);
    const checkpoint = `Chơi lại đợt đưa Keneji về ${Math.ceil(startHp)} HP và ${startEnergy} năng lượng ` +
      'như lúc bắt đầu đợt.';
    let title = `Tạm dừng · Đợt ${wave}/${waveCount}`;
    let detail = `Chọn Tiếp tục để quay lại trận. ${checkpoint}`;
    let primary = 'Tiếp tục';
    let replay = phase === 'fighting';
    if (phase === 'intro') {
      title = `Đợt ${wave}/${waveCount} · ${spec.title}`;
      detail = `${spec.brief} Năng lượng ${energy}, ${hp} HP.`;
      primary = `Bắt đầu đợt ${wave}`;
    } else if (phase === 'cleared') {
      title = `Đã qua đợt ${wave}`;
      detail = `Năng lượng giữ nguyên ${energy} và ${hp} HP khi sang đợt ${wave + 1}. ` +
        'Cả ba đợt là một phòng nên không nạp lại.';
      primary = `Sang đợt ${wave + 1}`;
      replay = true;
    } else if (phase === 'defeat') {
      title = `Keneji đã gục ở đợt ${wave}`;
      detail = `${checkpoint} Chơi lại từ đầu là vào phòng lại với 70 năng lượng.`;
      primary = `Chơi lại đợt ${wave}`;
    } else if (phase === 'victory') {
      title = 'Hoàn thành võ đài 1B';
      detail = `Keneji còn ${hp} HP và ${energy} năng lượng. ` +
        `Chơi lại đợt ${wave} để so sánh, hoặc chơi lại từ đầu.`;
      primary = 'Chơi lại từ đầu';
      replay = true;
    }
    overlayTitle.textContent = title;
    overlayDetail.textContent = detail;
    resume.textContent = primary;
    resume.hidden = false;
    replayWave.hidden = !replay;
    replayWave.textContent = `Chơi lại đợt ${wave}`;
    restartRoom.hidden = phase === 'victory' || (phase === 'intro' && state.tick === 0);
    status.textContent = phase === 'intro' ? 'Sẵn sàng' : phase === 'fighting' ? 'Tạm dừng' : title;
    pause.disabled = phase !== 'fighting';
    pauseLabel.textContent = phase === 'fighting' ? 'Tiếp tục' : 'Tạm dừng';
  }

  function refreshPause(focus = false) {
    if (run) {
      const snapshot = run.status();
      const { phase } = snapshot;
      overlay.hidden = phase !== 'intro' && phase !== 'victory' && phase !== 'defeat';
      if (!overlay.hidden) {
        const copy = runOverlay(snapshot);
        overlayTitle.textContent = copy.title;
        overlayDetail.textContent = copy.detail;
        resume.textContent = copy.primary;
      }
      status.textContent = runStatusText(phase, state.paused);
      status.dataset.state = state.paused ? 'paused' : 'open';
      pause.disabled = phase !== 'fighting';
      pauseLabel.textContent = phase === 'fighting' && state.paused ? 'Tiếp tục' : 'Tạm dừng';
      refreshAim();
      if (focus && canPlay() && phase !== 'choice') {
        (overlay.hidden ? state.paused ? pause : canvas : resume).focus({ preventScroll: true });
      }
      return;
    }
    if (boss) {
      const result = boss.result();
      const player = getPlayer(state);
      const hp = Math.ceil(getCombatHealth(player)?.hp ?? 0);
      const copy = bossOverlay(result, state.tick, hp, player?.energy ?? 0);
      overlayTitle.textContent = copy.title;
      overlayDetail.textContent = copy.detail;
      resume.textContent = copy.primary;
      overlay.hidden = !state.paused;
      restartRoom.hidden = true;
      pause.disabled = result !== 'fighting';
      pauseLabel.textContent = state.paused && result === 'fighting' ? copy.primary : 'Tạm dừng';
      status.textContent = state.paused ? copy.status : 'Đang đấu';
      status.dataset.state = state.paused ? 'paused' : 'open';
      refreshAim();
      if (focus) (state.paused ? resume : canvas).focus();
      return;
    }
    if (arena && state.paused) {
      overlay.hidden = false;
      status.dataset.state = 'paused';
      refreshArenaOverlay();
      refreshAim();
      if (focus) resume.focus();
      return;
    }
    replayWave.hidden = restartRoom.hidden = true;
    const awaitingStart = isEncounter && state.paused && state.tick === 0;
    status.textContent = encounterResult ?? (awaitingStart ? 'Sẵn sàng' : state.paused ? 'Tạm dừng' : 'Sân đang mở');
    status.dataset.state = state.paused ? 'paused' : 'open';
    overlay.hidden = !state.paused;
    const encounterTitle = isShooterEncounter ? 'Trận thử Gai Nhãn' : 'Trận thử Húc Giáp';
    overlayTitle.textContent = encounterResult ?? (awaitingStart ? encounterTitle : 'Sân đang tạm dừng');
    if (encounterResult) overlayDetail.textContent = 'Nhấn R hoặc chọn Đặt lại sân để chơi lại.';
    else if (awaitingStart && isShooterEncounter) {
      overlayDetail.textContent = 'Né ngang khi vệt ngắm chuyển đỏ, nấp sau tường hoặc áp sát sau viên thứ ba.';
    } else if (awaitingStart) overlayDetail.textContent = 'Né ngang khi vệt báo chuyển đỏ hoặc dùng Dash Strike lúc quái còn lấy đà.';
    else overlayDetail.textContent = 'Chọn tiếp tục để quay lại sân.';
    resume.hidden = encounterResult !== null;
    resume.textContent = awaitingStart ? 'Bắt đầu' : 'Tiếp tục';
    pause.disabled = encounterResult !== null;
    if (arena) pause.disabled = false;
    pauseLabel.textContent = state.paused ? resume.textContent : 'Tạm dừng';
    refreshAim();
    if (focus) (state.paused ? resume : canvas).focus();
  }

  function startPlay() {
    if (!canPlay()) return;
    clearRunActions?.();
    simulation.setPaused(false);
    loop.resetClock();
    refreshPause(true);
  }

  function parkRunCombat() {
    clearRunActions?.();
    simulation.setPaused(true);
    loop.resetClock();
    pointer = null;
    aimAtSpawn = false;
  }

  function loadRunRoom() {
    parkRunCombat();
    simulation.reset();
    refreshPause(true);
    render();
  }

  function runAction() {
    if (!run || !canPlay()) return;
    const { phase } = run.status();
    if (phase === 'intro') {
      if (run.begin()) startPlay();
    } else if (phase === 'victory' || phase === 'defeat') resetArena();
  }

  // Overlay primary button and Esc in the 1B arena.
  function arenaAction(fromKeyboard: boolean) {
    if (!arena) return;
    const { phase } = arena.status();
    if (phase === 'fighting') {
      if (!state.paused) {
        simulation.setPaused(true);
        pointer = null;
        aimAtSpawn = true;
        loop.resetClock();
        refreshPause(true);
      } else startPlay();
      return;
    }
    if (!state.paused) return;
    if (phase === 'intro') {
      if (!canPlay()) return;
      arena.begin();
      startPlay();
    } else if (fromKeyboard) {
      return;
    } else if (phase === 'cleared') {
      simulation.discardPending();
      arena.advance();
      impact.clear(getPlayer(state));
      refreshPause(true);
    } else if (phase === 'defeat') {
      simulation.discardPending();
      arena.replay();
      impact.clear(getPlayer(state));
      refreshPause(true);
    } else {
      resetArena();
    }
  }

  function replayArenaWave() {
    if (!arena || !state.paused) return;
    simulation.discardPending();
    arena.replay();
    impact.clear(getPlayer(state));
    refreshPause(true);
  }

  function togglePause() {
    if (run) {
      if (run.status().phase !== 'fighting' || !canPlay()) return;
      if (state.paused) startPlay();
      else {
        parkRunCombat();
        refreshPause(true);
      }
      return;
    }
    if (arena) {
      arenaAction(true);
      return;
    }
    if ((boss && boss.result() !== 'fighting') || encounterResult || (state.paused && !canPlay())) return;
    simulation.setPaused(!state.paused);
    if (state.paused) {
      pointer = null;
      aimAtSpawn = true;
    }
    loop.resetClock();
    refreshPause(true);
  }

  function pauseOnBlur() {
    if (state.paused) return;
    if (run) {
      parkRunCombat();
      refreshPause();
      return;
    }
    simulation.setPaused(true);
    loop.resetClock();
    pointer = null;
    aimAtSpawn = true;
    refreshPause();
  }

  function resetArena() {
    if (run) {
      if (!canPlay()) return;
      run.reset();
      loadRunRoom();
      return;
    }
    if (encounterResult) {
      encounterResult = null;
      simulation.setPaused(!canPlay());
    }
    // Encounters go back to their start screen instead of resuming next to an enemy.
    if (isEncounter) simulation.setPaused(true);
    simulation.reset();
    loop.resetClock();
    pointer = null;
    aimAtSpawn = true;
    refreshPause(isEncounter);
    if (!state.paused) canvas.focus();
  }

  function trackPointer(event: PointerEvent) {
    if (state.paused) return;
    pointer = { x: event.clientX, y: event.clientY };
    aimAtSpawn = false;
    refreshAim();
  }

  function configureCamera() {
    arenaCamera.configure(settings);
    for (const input of mountedInputs) input?.refreshMovement();
    refreshAim();
  }

  const syncCameraSliders: Array<() => void> = [];
  for (const key of Object.keys(cameraControls) as Array<keyof CameraSettings>) {
    const { label, min, max, unit } = cameraControls[key];
    const row = document.createElement('div');
    row.className = 'slider';
    const caption = document.createElement('label');
    const input = document.createElement('input');
    const value = document.createElement('output');
    input.id = `camera-${key}`;
    input.type = 'range';
    input.min = String(min);
    input.max = String(max);
    caption.htmlFor = input.id;
    caption.textContent = label;
    value.htmlFor.add(input.id);

    const sync = () => {
      input.value = String(settings[key]);
      value.value = `${settings[key]}${unit}`;
    };
    sync();
    syncCameraSliders.push(sync);
    input.addEventListener('input', () => {
      settings[key] = input.valueAsNumber;
      sync();
      configureCamera();
    });
    row.append(caption, value, input);
    sliders.append(row);
  }

  const loop = startFrameLoop(simulation, render);
  combatMotion?.addEventListener('change', () => { needsRender = true; });
  canvas.addEventListener('pointermove', trackPointer);
  canvas.addEventListener('pointerdown', trackPointer);
  canvas.addEventListener('pointerleave', () => {
    pointer = null;
    refreshAim();
  });
  viewport.addEventListener('contextmenu', (event) => event.preventDefault());
  window.addEventListener('blur', pauseOnBlur);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pauseOnBlur();
  });
  window.addEventListener('keydown', (event) => {
    if (event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.code === 'Escape') togglePause();
    if (event.code === 'KeyR') resetArena();
  });
  const clearRunActions = run ? mountRunActions(new Map([[resume, runAction], [pause, togglePause], [reset, resetArena]]),
    { canPlay, resume, canvas }) : undefined;
  if (!run) {
    pause.addEventListener('click', togglePause);
    resume.addEventListener('click', () => {
      if (arena) arenaAction(false);
      else if (boss && boss.result() !== 'fighting') {
        resetArena();
        startPlay();
      } else togglePause();
    });
    reset.addEventListener('click', resetArena);
  }
  replayWave.addEventListener('click', replayArenaWave);
  restartRoom.addEventListener('click', resetArena);
  cameraReset.addEventListener('click', () => {
    Object.assign(settings, defaultCamera);
    for (const sync of syncCameraSliders) sync();
    configureCamera();
  });
  const observer = new ResizeObserver(resize);
  observer.observe(viewport);

  const mountedInputs = modules.map((module) => module.mountInput?.({
    canvas,
    dispatch: simulation.dispatch,
    getAim: (event) => event ? arenaCamera.projectPointer(event.clientX, event.clientY) : state.aim,
    isPaused: () => state.paused,
    canPressPrimary: () => {
      const player = getPlayer(state);
      return !!player && canUsePrimary(player, state.tick + 1);
    },
    screenToWorldDirection: arenaCamera.screenToWorldDirection,
  }));
  resize();
  refreshPause(isRun);
}

initializeArena();
