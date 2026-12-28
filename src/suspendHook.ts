import type { Clip } from "./movies";

/**
 * The parts of Steam's window.SuspendResumeStore used here. On suspend, Steam:
 *   1. sets m_nSuspendSleepMS (900, or 1700 once its spinner has been shown;
 *      0 outside the gamepad UI, where there is no animation)
 *   2. awaits PrepareForSystemSuspend()
 *   3. sets the progress to Complete, which starts the video
 *   4. sleeps for m_nSuspendSleepMS, then calls SteamClient.System.SuspendPC()
 * Replacing the field with an accessor lets us choose the wait in step 4 and
 * leaves the rest of Steam's suspend logic alone.
 */
export interface SuspendResumeStore {
  m_nSuspendSleepMS: number;
  m_eSuspendResumeProgress: number;
}

const FIELD = "m_nSuspendSleepMS";
const PROGRESS_INVALID = 0;

export interface HookOptions {
  /** Called when Steam starts a suspend, before the animation. */
  onSuspendStart(): void;
  /** Returns how long to wait, in ms, given Steam's own wait. */
  getWait(clip: Clip, steamWait: number): number;
}

/** Returns a function that undoes the hook, or null if Steam's store has changed. */
export function hookSuspend(
  store: SuspendResumeStore | undefined,
  options: HookOptions,
): (() => void) | null {
  const original = store && Object.getOwnPropertyDescriptor(store, FIELD);
  if (!store || !original?.configurable || typeof original.value !== "number") return null;

  let steamWait: number = original.value;
  let clip: Clip = "normal";

  Object.defineProperty(store, FIELD, {
    configurable: true,
    enumerable: true,
    get() {
      if (steamWait <= 0) return steamWait;
      try {
        const wait = options.getWait(clip, steamWait);
        return Number.isFinite(wait) ? Math.max(steamWait, wait) : steamWait;
      } catch {
        return steamWait;
      }
    },
    set(value: number) {
      steamWait = value;
      // The first write of a suspend happens while progress is still Invalid.
      // Later writes mean that the spinner is showing.
      const starting = store.m_eSuspendResumeProgress === PROGRESS_INVALID;
      clip = starting ? "normal" : "throbber";
      if (starting) options.onSuspendStart();
    },
  });

  return () => {
    Object.defineProperty(store, FIELD, {
      configurable: true,
      enumerable: true,
      writable: true,
      value: steamWait,
    });
  };
}
