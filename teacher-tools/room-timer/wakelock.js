// Screen wake lock (teacher-tools/room-timer/wakelock.js): keeps the screen on while the timer runs, where supported.
let lock = null;
let wanted = false;
let onChange = () => {};

export const supported = () => "wakeLock" in navigator;

async function request() {
  if (!supported() || lock) return;
  try {
    lock = await navigator.wakeLock.request("screen");
    lock.addEventListener("release", () => {
      lock = null;
      onChange(false);
    });
    onChange(true);
  } catch {
    lock = null;
    onChange(false);
  }
}

export function keepAwake(on) {
  wanted = on;
  if (on) return request();
  const l = lock;
  lock = null;
  onChange(false);
  return l?.release().catch(() => {});
}

/** fn(active) runs when the lock is gained or lost. Also re-requests it when the tab comes back into view. */
export function watch(fn) {
  onChange = fn;
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && wanted) request();
  });
}
