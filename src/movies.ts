/** Steam plays one of two clips, depending on whether its spinner was shown first. */
export type Clip = "normal" | "throbber";

// Steam's UI checks these exact paths, and plays its built-in clip if they are missing.
const URLS: Record<Clip, string> = {
  normal: "/uioverrides/movies/steam_os_suspend.webm",
  throbber: "/uioverrides/movies/steam_os_suspend_from_throbber.webm",
};

/** Custom clip lengths in ms. null: no custom clip, or its length can't be read. */
export type Durations = Record<Clip, number | null>;

const PROBE_TIMEOUT_MS = 8000;

function readDuration(url: string): Promise<number | null> {
  return new Promise((resolve) => {
    const video = document.createElement("video");
    const finish = (seconds: number | null) => {
      clearTimeout(timer);
      video.onloadedmetadata = video.ondurationchange = video.onerror = null;
      video.removeAttribute("src");
      video.load();
      resolve(seconds === null ? null : Math.ceil(seconds * 1000));
    };
    const check = () => {
      if (Number.isFinite(video.duration) && video.duration > 0) finish(video.duration);
    };
    const timer = setTimeout(() => finish(null), PROBE_TIMEOUT_MS);

    video.muted = true;
    video.preload = "metadata";
    video.ondurationchange = check;
    video.onloadedmetadata = () => {
      // Some WebM files have no length in the header. Seeking past the end
      // makes the browser work it out, which fires durationchange.
      if (video.duration === Infinity) video.currentTime = 1e7;
      else check();
    };
    video.onerror = () => finish(null);
    video.src = url;
  });
}

async function probe(clip: Clip): Promise<number | null> {
  try {
    const url = URLS[clip];
    if (!(await fetch(url, { method: "HEAD" })).ok) return null;
    return await readDuration(url);
  } catch {
    return null;
  }
}

export async function probeDurations(): Promise<Durations> {
  const [normal, throbber] = await Promise.all([probe("normal"), probe("throbber")]);
  return { normal, throbber };
}
