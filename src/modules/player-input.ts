import type { ArenaInput } from './extension';

export const primaryHoldSeconds = 0.18;

const movementCodes = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD']);

export function mountPlayerInput(input: ArenaInput) {
  const { canvas, dispatch, getAim, isPaused, canPressPrimary, screenToWorldDirection } = input;
  const keys = new Set<string>();
  let primaryPressedAt: number | null = null;

  function refreshMovement() {
    const right = Number(keys.has('KeyD')) - Number(keys.has('KeyA'));
    const down = Number(keys.has('KeyS')) - Number(keys.has('KeyW'));
    dispatch({ type: 'move', direction: screenToWorldDirection(right, down) });
  }

  function cancelPrimary() {
    primaryPressedAt = null;
  }

  window.addEventListener('keydown', (event) => {
    if (isPaused() || event.altKey || event.ctrlKey || event.metaKey) return;
    if (movementCodes.has(event.code)) {
      if (event.repeat) return;
      keys.add(event.code);
      refreshMovement();
    } else if (event.code === 'Space') {
      // Let Space keep its native behavior when a control has keyboard focus.
      if (event.target instanceof HTMLElement && event.target.closest('button, input, a')) return;
      event.preventDefault();
      if (!event.repeat) dispatch({ type: 'dash' });
    }
  });

  window.addEventListener('keyup', (event) => {
    if (keys.delete(event.code)) refreshMovement();
  });

  canvas.addEventListener('mousedown', (event) => {
    if (isPaused()) return;
    const aim = getAim(event);
    if (event.button === 0 && primaryPressedAt === null && canPressPrimary()) {
      primaryPressedAt = event.timeStamp;
      dispatch({ type: 'primary', phase: 'pressed', aim });
    } else if (event.button === 2) {
      dispatch({ type: 'secondary', aim });
    }
  });

  // A press from the canvas can end outside it, including over another control.
  window.addEventListener('mouseup', (event) => {
    if (event.button !== 0 || primaryPressedAt === null) return;
    const gesture = (event.timeStamp - primaryPressedAt) / 1000 >= primaryHoldSeconds ? 'hold' : 'tap';
    cancelPrimary();
    if (!isPaused()) {
      // Pointer tracking keeps the preview's precision. Mouseup can round client coordinates.
      const aim = event.target === canvas ? getAim(gesture === 'tap' ? event : undefined) : null;
      dispatch({
        type: 'primary',
        phase: 'released',
        aim,
        gesture,
      });
    }
  });

  window.addEventListener('pointercancel', (event) => {
    if (event.pointerType !== 'mouse' || primaryPressedAt === null) return;
    cancelPrimary();
    dispatch({ type: 'primary', phase: 'cancelled', aim: null });
  });

  return {
    refreshMovement,
    cancelPrimary,
    cancel() {
      keys.clear();
      cancelPrimary();
    },
  };
}
