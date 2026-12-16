// Runs a long job as a generator, a few milliseconds at a time, between other work.
// Each `yield` in the job marks a safe place to stop, so no single task holds the
// main thread for long and scrolling, taps and the page fade stay responsive.

/** Work per task. Stays well under the 50 ms long-task line. */
const SLICE_MS = 12;

type PostTask = (callback: () => void, options: { priority: 'background' }) => Promise<unknown>;

/**
 * Background-priority tasks run as soon as nothing more urgent (input, rendering)
 * is waiting, without waiting for the page to be idle: on a busy page idle callbacks
 * can be held back for a long time. Browsers without the Scheduler API fall back to
 * idle callbacks, then to timers.
 */
function nextSlice(callback: () => void): void {
  const postTask = (globalThis as { scheduler?: { postTask?: PostTask } }).scheduler?.postTask;
  if (postTask) {
    postTask.call((globalThis as { scheduler?: unknown }).scheduler, callback, { priority: 'background' }).catch(() => undefined);
  } else if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(callback, { timeout: 120 });
  } else {
    setTimeout(callback, 1);
  }
}

export function runInIdle<T>(job: Generator<unknown, T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    // The last step's length predicts the next one: a step is only started if it should
    // finish inside this task's slice (the first step of a task always runs).
    let lastStep = 0;
    const work = () => {
      const until = performance.now() + SLICE_MS;
      try {
        do {
          const began = performance.now();
          const step = job.next();
          lastStep = performance.now() - began;
          if (step.done) {
            resolve(step.value);
            return;
          }
        } while (performance.now() + lastStep < until);
      } catch (error) {
        reject(error);
        return;
      }
      nextSlice(work);
    };
    nextSlice(work);
  });
}
