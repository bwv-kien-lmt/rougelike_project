function isActivationKey(event: KeyboardEvent) {
  return event.key === 'Enter' || event.key === ' ' || ['Enter', 'NumpadEnter', 'Space'].includes(event.code);
}

// Match both edges of a gesture on the same control and let assistive technology send a click.
export function mountRunActions(
  actions: ReadonlyMap<HTMLButtonElement, () => void>,
  { canPlay, resume, canvas }: { canPlay: () => boolean; resume: HTMLButtonElement; canvas: HTMLCanvasElement },
) {
  let key: { button: HTMLButtonElement; code: string } | null = null;
  let pointer: { button: HTMLButtonElement; id: number; released: boolean } | null = null;
  function clear() { key = pointer = null; }

  // Starting the room hides the button before the browser can send the next mousedown.
  // Keep the origin through clear() until the browser starts another click sequence.
  let beganOnResume = false;
  window.addEventListener('mousedown', (event) => {
    if (event.button !== 0) return;
    if (event.detail <= 1) {
      beganOnResume = event.detail === 1 && event.target instanceof Node && resume.contains(event.target);
    } else if (beganOnResume && event.target === canvas) {
      event.preventDefault();
      event.stopPropagation();
    }
  }, { capture: true });

  for (const [button, activate] of actions) {
    button.addEventListener('keydown', (event) => {
      if (!isActivationKey(event)) return;
      event.preventDefault();
      if (!event.repeat && !event.altKey && !event.ctrlKey && !event.metaKey && !event.isComposing && canPlay()) {
        key = { button, code: event.code || event.key };
      }
    });
    button.addEventListener('keyup', (event) => {
      if (!isActivationKey(event)) return;
      event.preventDefault();
      if (key?.button !== button || key.code !== (event.code || event.key)) return;
      key = null;
      if (!event.altKey && !event.ctrlKey && !event.metaKey && !event.isComposing && canPlay()) activate();
    });
    button.addEventListener('blur', () => { if (key?.button === button) key = null; });
    button.addEventListener('pointerdown', (event) => {
      pointer = event.button === 0 && event.isPrimary && canPlay()
        ? { button, id: event.pointerId, released: false } : null;
    });
    button.addEventListener('pointerup', (event) => {
      if (pointer?.button === button && event.pointerId === pointer.id && event.button === 0) pointer.released = true;
    });
    button.addEventListener('click', (event) => {
      const press = pointer;
      pointer = null;
      if (!canPlay()) return;
      if (event.detail === 0 || (event.detail === 1 && press?.button === button && press.released)) activate();
    });
  }
  window.addEventListener('pointercancel', clear);
  window.addEventListener('blur', clear);
  document.addEventListener('visibilitychange', clear);
  return clear;
}
