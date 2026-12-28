import { type Durations, probeDurations } from "./movies";
import { loadSettings, saveSettings, type Settings } from "./settings";
import { hookSuspend, type SuspendResumeStore } from "./suspendHook";

const STORE_RETRY_MS = 1000;
const STORE_ATTEMPTS = 30;

export class Controller {
  settings: Settings = loadSettings();
  durations: Durations = { normal: null, throbber: null };
  status: "starting" | "active" | "unsupported" = "starting";

  private unhook: (() => void) | null = null;
  private retry: number | undefined;
  private latestProbe = 0;
  private listeners = new Set<() => void>();

  start() {
    void this.refresh();
    this.tryHook(STORE_ATTEMPTS);
  }

  stop() {
    window.clearTimeout(this.retry);
    this.unhook?.();
    this.unhook = null;
  }

  subscribe(listener: () => void) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  update(change: Partial<Settings>) {
    this.settings = { ...this.settings, ...change };
    saveSettings(this.settings);
    this.notify();
  }

  /** Re-reads clip lengths, in case another plugin has swapped the files. */
  async refresh() {
    const id = ++this.latestProbe;
    const durations = await probeDurations();
    if (id !== this.latestProbe) return;
    this.durations = durations;
    this.notify();
  }

  private tryHook(attemptsLeft: number) {
    const store = (window as unknown as { SuspendResumeStore?: SuspendResumeStore })
      .SuspendResumeStore;
    this.unhook = hookSuspend(store, {
      onSuspendStart: () => void this.refresh(),
      getWait: (clip, steamWait) => {
        const length = this.durations[clip];
        if (!this.settings.enabled || length === null) return steamWait;
        return Math.min(length + this.settings.extraMs, this.settings.maxSeconds * 1000);
      },
    });

    if (this.unhook) {
      this.status = "active";
    } else if (!store && attemptsLeft > 1) {
      this.retry = window.setTimeout(() => this.tryHook(attemptsLeft - 1), STORE_RETRY_MS);
      return;
    } else {
      this.status = "unsupported";
      console.error("[Full Suspend Animation] Steam's suspend code has changed; not active.");
    }
    this.notify();
  }

  private notify() {
    this.listeners.forEach((listener) => listener());
  }
}
