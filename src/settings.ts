export interface Settings {
  enabled: boolean;
  /** Added after the clip, to cover the time the video takes to start. */
  extraMs: number;
  /** Longest total wait before sleep. */
  maxSeconds: number;
}

const KEY = "full-suspend-animation";
const DEFAULTS: Settings = { enabled: true, extraMs: 500, maxSeconds: 30 };

export function loadSettings(): Settings {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
  } catch {
    return { ...DEFAULTS };
  }
}

export function saveSettings(settings: Settings) {
  localStorage.setItem(KEY, JSON.stringify(settings));
}
