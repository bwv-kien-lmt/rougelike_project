import { Color, PCFShadowMap, Scene, WebGLRenderer } from 'three';
import { arenaConfig, cameraControls, defaultCamera } from './game/config';
import type { CameraSettings } from './game/config';
import { createSimulation, startFrameLoop } from './game/simulation';
import { attacksModule } from './modules/attacks';
import { getPlayer, playerModule } from './modules/player';
import { targetsModule } from './modules/targets';
import { buildAimIndicator, buildArena } from './view/arena';
import { createArenaCamera } from './view/camera';
import { createEntityViews } from './view/entities';
import './style.css';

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
const groundSize = document.querySelector<HTMLElement>('#ground-size')!;

groundSize.textContent = `Mặt sân ${arenaConfig.halfWidth * 2} × ${arenaConfig.halfDepth * 2} m`;

function initializeArena() {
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
  scene.background = new Color(0x0b1017);
  buildArena(scene);
  const aimMarker = buildAimIndicator();
  scene.add(aimMarker);
  const arenaCamera = createArenaCamera(canvas);
  const modules = [playerModule, attacksModule, targetsModule];
  const entityViews = createEntityViews({ ...playerModule.views, ...attacksModule.views, ...targetsModule.views });
  scene.add(entityViews.root);

  const canPlay = () => !document.hidden && document.hasFocus();
  const simulation = createSimulation(modules.flatMap(({ simulation }) => simulation ?? []), !canPlay());
  simulation.reset();
  const { state } = simulation;
  const settings = { ...defaultCamera };
  let pointer: { x: number; y: number } | null = null;
  let aimAtSpawn = true;
  let needsRender = true;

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
    if (state.paused && !needsRender) return;
    const player = getPlayer(state);
    if (player) {
      const ready = player.dash.readyTicks.filter((tick) => tick <= state.tick).length;
      const dashLabel = `Dash ${ready}/${player.dash.readyTicks.length}`;
      if (dashReadout.value !== dashLabel) dashReadout.value = dashLabel;
    }
    entityViews.sync(state);
    renderer.render(scene, arenaCamera.camera);
    needsRender = false;
  }

  function refreshPause(focus = false) {
    status.textContent = state.paused ? 'Tạm dừng' : 'Sân đang mở';
    status.dataset.state = state.paused ? 'paused' : 'open';
    overlay.hidden = !state.paused;
    pauseLabel.textContent = state.paused ? 'Tiếp tục' : 'Tạm dừng';
    refreshAim();
    if (focus) (state.paused ? resume : canvas).focus();
  }

  function togglePause() {
    if (state.paused && !canPlay()) return;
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
    simulation.setPaused(true);
    loop.resetClock();
    pointer = null;
    aimAtSpawn = true;
    refreshPause();
  }

  function resetArena() {
    simulation.reset();
    loop.resetClock();
    pointer = null;
    aimAtSpawn = true;
    refreshAim();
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
  pause.addEventListener('click', togglePause);
  resume.addEventListener('click', togglePause);
  reset.addEventListener('click', resetArena);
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
    screenToWorldDirection: arenaCamera.screenToWorldDirection,
  }));
  resize();
  refreshPause();
}

initializeArena();
