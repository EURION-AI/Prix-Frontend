/** Resources owned by one mounted page. Vendor scripts are shared across visits. */
export function createRuntimeScope() {
  const controller = new AbortController();
  const { signal } = controller;
  const cleanups = [];
  const frames = new Set();
  const timers = new Set();

  function dispose() {
    if (signal.aborted) return;
    controller.abort();
    for (const id of frames) cancelAnimationFrame(id);
    for (const id of timers) clearTimeout(id);
    for (const cleanup of cleanups.reverse()) {
      try {
        cleanup();
      } catch (error) {
        console.error('[PRIX] Controller cleanup failed', error);
      }
    }
    cleanups.length = 0;
    timers.clear();
    frames.clear();
  }

  function guard(callback) {
    return (...args) => {
      if (!signal.aborted) return callback(...args);
    };
  }

  return {
    signal,
    dispose,
    guard,
    onDispose(cleanup) {
      cleanups.push(cleanup);
    },
    listen(target, type, callback, options) {
      const settings = typeof options === 'boolean' ? { capture: options } : options;
      target.addEventListener(type, callback, { ...settings, signal });
    },
    observer(Observer, callback, options) {
      // An intersection notification may already be queued when we disconnect.
      const observer = new Observer(guard(callback), options);
      cleanups.push(() => observer.disconnect());
      return observer;
    },
    frame(callback) {
      if (signal.aborted) return;
      const id = requestAnimationFrame((time) => {
        frames.delete(id);
        if (!signal.aborted) callback(time);
      });
      frames.add(id);
      return id;
    },
    delay(callback, ms) {
      if (signal.aborted) return;
      const id = setTimeout(() => {
        timers.delete(id);
        callback();
      }, ms);
      timers.add(id);
      return id;
    },
    clearDelay(id) {
      timers.delete(id);
      clearTimeout(id);
    },
  };
}
