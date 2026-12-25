import { Group, Matrix4, Mesh, Raycaster, Vector2, Vector3 } from 'three';
import type { Camera, Material, Object3D } from 'three';
import { buildRunFloor, buildRunGate } from './run-gate-scenery';
import type { RunReward } from './run-gate-scenery';

type RunGateOptions = {
  viewport: HTMLElement;
  onChoose: (reward: RunReward, choiceId: number) => void;
};

type RunGateFrame = {
  room: 1 | 2;
  reward: RunReward | null;
  choiceId: number | null;
  camera: Camera;
  reducedMotion: boolean;
  timeSeconds: number;
};

const choices = [
  { reward: 'vitality', key: '1', name: 'Sinh lực', benefit: '+25 HP hiện tại và +25 HP tối đa', danger: '2 Húc Giáp · 1 Gai Nhãn' },
  { reward: 'thunder', key: '2', name: 'Bước sấm', benefit: '+1 lượt Dash (3 lượt) · HP giữ nguyên', danger: '1 Húc Giáp · 2 Gai Nhãn' },
] as const;

type Target = { reward: RunReward; surface: 'card' | 'gate' };
type PointerPress = Target & { id: number; choiceId: number; x: number; y: number; releasedAt: number | null };

const dragSlop = 7;

function sameTarget(a: Target, b: Target | null) {
  return a.reward === b?.reward && a.surface === b.surface;
}

function opaqueAt(object: Object3D, faceMaterialIndex: number) {
  if (!(object instanceof Mesh)) return false;
  const material: Material = Array.isArray(object.material) ? object.material[faceMaterialIndex] : object.material;
  if (!material?.visible || !material.depthWrite || material.transparent) return false;
  for (let node: Object3D | null = object; node; node = node.parent) {
    if (!node.visible) return false;
  }
  return true;
}

export function createRunGates({ viewport, onChoose }: RunGateOptions) {
  const doc = viewport.ownerDocument;
  const win = doc.defaultView!;
  const listeners = new AbortController();
  const listenerOptions = { signal: listeners.signal };
  const root = new Group();
  root.name = 'Cổng Hành trình';
  const floors = [buildRunFloor(1), buildRunFloor(2)];
  const gates = choices.map((choice) => ({ ...choice, ...buildRunGate(choice.reward) }));
  const apertures = gates.map((gate) => gate.field);
  floors[1].visible = false;
  for (const gate of gates) gate.root.visible = false;
  root.add(...floors, ...gates.map((gate) => gate.root));

  const layer = doc.createElement('div');
  layer.className = 'run-gates';
  layer.hidden = true;
  layer.innerHTML = `
    <section class="run-gates-panel" aria-label="Chọn cổng đến Khu phong tỏa">
      <h2 tabindex="-1">Chọn cổng đến Khu phong tỏa</h2>
      <div class="run-gates-cards">
        ${choices.map(({ reward, name, key, benefit, danger }) => `
          <button class="run-gates-card" type="button" aria-keyshortcuts="${key}" data-reward="${reward}" disabled>
            <span class="run-gates-glyph" aria-hidden="true"></span>
            <span class="run-gates-reward">${name}</span>
            <kbd aria-hidden="true">${key}</kbd>
            <span class="run-gates-benefit">${benefit}</span>
            <span class="run-gates-threat">Nguy hiểm · ${danger}</span>
          </button>`).join('')}
      </div>
      <p>Nạp đầy 70 năng lượng · Búa về tay · Hồi đủ Dash</p>
    </section>
    ${choices.map(({ reward, key }) => `
      <div class="run-gates-beacon" data-reward="${reward}" aria-hidden="true" hidden>
        <span class="run-gates-glyph"></span><span>${key}</span>
      </div>`).join('')}`;
  const heading = layer.querySelector<HTMLHeadingElement>('h2')!;
  const cards = [...layer.querySelectorAll<HTMLButtonElement>('.run-gates-card')];
  const beacons = [...layer.querySelectorAll<HTMLElement>('.run-gates-beacon')];
  viewport.append(layer);

  const projected = choices.map(() => new Vector3());
  const toward = new Vector3();
  const ndc = new Vector2();
  const ray = new Raycaster();
  const cameraWorld = new Matrix4();
  const cameraProjection = new Matrix4();
  let frame: RunGateFrame | undefined;
  let choiceId: number | null = null;
  let shownAt = 0;
  let committed = false;
  let disposed = false;
  let keyboard: { key: string; code: string; reward: RunReward } | null = null;
  let pointer: PointerPress | null = null;
  let cursor: { x: number; y: number } | null = null;
  let hovered: RunReward | null = null;
  let focused: RunReward | null = null;

  function renderHighlight() {
    const highlight = keyboard?.reward ?? hovered ?? focused;
    for (const [index, gate] of gates.entries()) {
      const active = !layer.hidden && gate.reward === highlight;
      cards[index].toggleAttribute('data-highlight', active);
      beacons[index].toggleAttribute('data-highlight', active);
      gate.update(frame?.timeSeconds ?? 0, active, frame?.reducedMotion ?? true);
    }
  }

  function setVisible(visible: boolean) {
    layer.hidden = !visible;
    for (const card of cards) card.disabled = !visible;
    for (const gate of gates) gate.root.visible = visible;
  }

  function clearInput() {
    keyboard = focused = null;
    clearPointer();
  }

  function clearPointer() {
    pointer = hovered = null;
    cursor = null;
    layer.removeAttribute('data-over-aperture');
    renderHighlight();
  }

  function available(event: Event) {
    return choiceId !== null && !committed && !layer.hidden && viewport.isConnected && !doc.hidden && doc.hasFocus() &&
      event.timeStamp > shownAt && !event.defaultPrevented;
  }

  function checkKeyboardEvent(event: KeyboardEvent) {
    if (layer.hidden) return false;
    const eligible = available(event) && !event.altKey && !event.ctrlKey && !event.metaKey && !event.isComposing;
    const { key, code } = event;
    const activatesButton = key === 'Enter' || key === ' ' || code === 'Enter' || code === 'NumpadEnter' || code === 'Space';
    // Even a rejected key can arm the browser's own button click, independently of our key pair.
    if (activatesButton && cardReward(event.target)) event.preventDefault();
    return eligible;
  }

  function choose(reward: RunReward) {
    if (choiceId === null || committed) return;
    const id = choiceId;
    committed = true;
    setVisible(false);
    clearInput();
    onChoose(reward, id);
  }

  function cardReward(target: EventTarget | null) {
    if (!(target instanceof win.Element)) return null;
    return gates.find((_, index) => cards[index].contains(target))?.reward ?? null;
  }

  function gateAt(target: EventTarget | null, x: number, y: number) {
    if (!frame || !(target instanceof win.HTMLCanvasElement) || target.parentElement !== viewport) return null;
    const rect = target.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    ndc.set((x - rect.left) / rect.width * 2 - 1, 1 - (y - rect.top) / rect.height * 2);
    if (Math.abs(ndc.x) > 1 || Math.abs(ndc.y) > 1) return null;
    ray.setFromCamera(ndc, frame.camera);
    ray.far = Infinity;
    const hit = ray.intersectObjects(apertures, false)[0];
    if (!hit) return null;
    // The aperture may be behind a wall or a character at low camera angles.
    if (root.parent) {
      ray.far = hit.distance;
      const scenery = root.parent.children.filter((child) => child !== root);
      if (ray.intersectObjects(scenery, true).some(({ object, face }) => opaqueAt(object, face?.materialIndex ?? 0))) return null;
    }
    return gates.find((gate) => gate.field === hit.object)?.reward ?? null;
  }

  function targetAt(target: EventTarget | null, x: number, y: number): Target | null {
    const card = cardReward(target);
    if (card) return { reward: card, surface: 'card' };
    const gate = gateAt(target, x, y);
    return gate && { reward: gate, surface: 'gate' };
  }

  function eventTarget(event: MouseEvent) {
    return targetAt(event.target, event.clientX, event.clientY);
  }

  function updateHover(target: Target | null) {
    layer.toggleAttribute('data-over-aperture', target?.surface === 'gate');
    const next = target?.reward ?? null;
    if (hovered === next) return false;
    hovered = next;
    return true;
  }

  function moved(event: PointerEvent, press: PointerPress) {
    return Math.hypot(event.clientX - press.x, event.clientY - press.y) > dragSlop;
  }

  win.addEventListener('pointerdown', (event) => {
    pointer = null;
    if (!available(event) || choiceId === null || event.button !== 0 || !event.isPrimary) return;
    const target = eventTarget(event);
    if (!target) return;
    pointer = { ...target, id: event.pointerId, choiceId, x: event.clientX, y: event.clientY, releasedAt: null };
  }, listenerOptions);

  win.addEventListener('pointermove', (event) => {
    if (layer.hidden) return;
    if (pointer?.id === event.pointerId && moved(event, pointer)) pointer = null;
    const eligible = available(event);
    cursor = eligible ? { x: event.clientX, y: event.clientY } : null;
    if (updateHover(eligible ? eventTarget(event) : null)) renderHighlight();
  }, listenerOptions);

  win.addEventListener('pointerup', (event) => {
    if (!pointer || pointer.id !== event.pointerId) return;
    if (!available(event) || event.button !== 0 || moved(event, pointer) || !sameTarget(pointer, eventTarget(event))) {
      pointer = null;
      return;
    }
    pointer.releasedAt = event.timeStamp;
  }, listenerOptions);

  win.addEventListener('pointercancel', clearPointer, listenerOptions);
  viewport.addEventListener('pointerleave', clearPointer, listenerOptions);
  viewport.addEventListener('click', (event) => {
    if (!available(event) || event.button !== 0) return;
    const press = pointer;
    pointer = null;
    // Native activation by assistive technology is a click on a button without a pointer gesture.
    if (event.detail === 0) {
      const reward = cardReward(event.target);
      if (reward) choose(reward);
      return;
    }
    if (press && press.choiceId === choiceId && press.releasedAt !== null && event.timeStamp >= press.releasedAt &&
      sameTarget(press, eventTarget(event))) choose(press.reward);
  }, listenerOptions);

  win.addEventListener('keydown', (event) => {
    if (!checkKeyboardEvent(event)) return;
    const focused = event.key === 'Enter' || event.key === ' ' ? cardReward(event.target) : null;
    const editing = event.target instanceof win.Element &&
      event.target.closest('input:not([type="range"]), textarea, select, [contenteditable]:not([contenteditable="false"])');
    const reward = focused ?? (editing ? null : choices.find(({ key }) => key === event.key)?.reward);
    if (!reward) return;
    event.preventDefault();
    if (event.repeat || keyboard) return;
    keyboard = { key: event.key, code: event.code || event.key, reward };
    renderHighlight();
  }, listenerOptions);

  win.addEventListener('keyup', (event) => {
    const eligible = checkKeyboardEvent(event);
    if (keyboard?.code !== (event.code || event.key)) return;
    const { reward, key } = keyboard;
    keyboard = null;
    renderHighlight();
    if (!eligible) return;
    if ((key === 'Enter' || key === ' ') && cardReward(event.target) !== reward) return;
    event.preventDefault();
    choose(reward);
  }, listenerOptions);

  layer.addEventListener('focusin', (event) => {
    focused = cardReward(event.target);
    renderHighlight();
  }, listenerOptions);
  layer.addEventListener('focusout', (event) => {
    if (keyboard?.key === 'Enter' || keyboard?.key === ' ') keyboard = null;
    focused = cardReward(event.relatedTarget);
    renderHighlight();
  }, listenerOptions);
  win.addEventListener('blur', clearInput, listenerOptions);
  doc.addEventListener('visibilitychange', clearInput, listenerOptions);

  function layoutBeacons(camera: Camera) {
    const { clientWidth: width, clientHeight: height } = viewport;
    for (const [index, gate] of gates.entries()) {
      const point = gate.projectAnchor(projected[index]).project(camera);
      const visible = width > 0 && height > 0 && Math.abs(point.x) < 0.98 && Math.abs(point.y) < 0.98 && Math.abs(point.z) <= 1;
      beacons[index].hidden = !visible;
      point.x = (point.x + 1) * width / 2;
      point.y = (1 - point.y) * height / 2;
    }
    const [a, b] = projected;
    if (!beacons[0].hidden && !beacons[1].hidden && Math.abs(a.y - b.y) < 31 && Math.abs(a.x - b.x) < 44) {
      const middle = (a.x + b.x) / 2;
      const sign = a.x <= b.x ? 1 : -1;
      a.x = middle - sign * 22;
      b.x = middle + sign * 22;
    }
    for (const [index, point] of projected.entries()) {
      if (!beacons[index].hidden) beacons[index].style.transform = `translate(${Math.round(point.x)}px, ${Math.round(point.y)}px)`;
    }
  }

  return {
    root,
    update(next: RunGateFrame) {
      if (disposed) return;
      frame = next;
      floors[0].visible = next.room === 1;
      floors[1].visible = next.room === 2;
      if (choiceId !== next.choiceId) {
        choiceId = next.choiceId;
        committed = false;
        shownAt = win.performance.now();
        setVisible(choiceId !== null);
        clearInput();
        if (choiceId !== null && doc.hasFocus() && !doc.hidden) heading.focus({ preventScroll: true });
      }
      if (choiceId === null || committed) return;
      const { camera } = next;
      camera.updateWorldMatrix(true, false);
      const cameraChanged = !cameraWorld.equals(camera.matrixWorld) || !cameraProjection.equals(camera.projectionMatrix);
      if (cameraChanged) {
        pointer = null;
        cameraWorld.copy(camera.matrixWorld);
        cameraProjection.copy(camera.projectionMatrix);
      }
      // An isometric camera has a common view direction for both gates.
      camera.getWorldDirection(toward).negate();
      for (const gate of gates) gate.orient(toward);
      root.updateWorldMatrix(true, true);
      layoutBeacons(camera);
      if (cameraChanged && cursor) {
        // Camera controls can move an aperture or its occluder under a stationary pointer.
        const { x, y } = cursor;
        updateHover(targetAt(doc.elementFromPoint(x, y), x, y));
      }
      renderHighlight();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      listeners.abort();
      layer.remove();
      root.removeFromParent();
      const materials = new Set<Material>();
      root.traverse((object) => {
        if (!(object instanceof Mesh)) return;
        object.geometry.dispose();
        for (const material of Array.isArray(object.material) ? object.material : [object.material]) materials.add(material);
      });
      for (const material of materials) material.dispose();
      root.clear();
    },
  };
}
