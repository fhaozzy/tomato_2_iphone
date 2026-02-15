import { HAPTIC_CHECKPOINT } from "../state/constants";

export interface LongPressOptions {
  thresholdMs: number;
  onProgress: (progress: number) => void;
  onComplete: () => void;
  onCancel?: () => void;
}

export function attachLongPress(target: HTMLElement, options: LongPressOptions): () => void {
  let timerId: number | null = null;
  let rafId: number | null = null;
  let startedAt = 0;
  let hapticDone = false;

  const vibrate = (ms: number): void => {
    if ("vibrate" in navigator) navigator.vibrate(ms);
  };

  const stop = (cancelled: boolean): void => {
    if (timerId !== null) window.clearTimeout(timerId);
    if (rafId !== null) window.cancelAnimationFrame(rafId);
    timerId = null;
    rafId = null;
    options.onProgress(0);
    if (cancelled) options.onCancel?.();
  };

  const tick = (): void => {
    const elapsed = performance.now() - startedAt;
    const progress = Math.min(1, elapsed / options.thresholdMs);
    options.onProgress(progress);
    if (progress >= HAPTIC_CHECKPOINT && !hapticDone) {
      vibrate(30);
      hapticDone = true;
    }
    if (progress < 1) rafId = window.requestAnimationFrame(tick);
  };

  const onDown = (ev: PointerEvent): void => {
    if (ev.button !== 0) return;
    hapticDone = false;
    startedAt = performance.now();
    target.setPointerCapture(ev.pointerId);
    timerId = window.setTimeout(() => {
      vibrate(30);
      options.onProgress(1);
      options.onComplete();
    }, options.thresholdMs);
    rafId = window.requestAnimationFrame(tick);
  };

  const onUp = (): void => stop(true);
  const onCancel = (): void => stop(true);

  target.addEventListener("pointerdown", onDown);
  target.addEventListener("pointerup", onUp);
  target.addEventListener("pointercancel", onCancel);
  target.addEventListener("pointerleave", onCancel);

  return () => {
    stop(true);
    target.removeEventListener("pointerdown", onDown);
    target.removeEventListener("pointerup", onUp);
    target.removeEventListener("pointercancel", onCancel);
    target.removeEventListener("pointerleave", onCancel);
  };
}
