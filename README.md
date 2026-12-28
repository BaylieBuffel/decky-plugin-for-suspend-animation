# Full Suspend Animation

A [Decky Loader](https://decky.xyz) plugin that delays sleep on the Steam Deck
until your custom suspend animation has finished.

Steam starts the animation, waits a fixed 0.9 seconds (1.7 if its spinner was
shown first), then sleeps, however long the video is. This plugin reads the
length of your video and makes Steam wait that long instead.

## Install

1. In Decky's settings, turn on **Developer mode**.
2. In the **Developer** tab, choose **Install Plugin from ZIP File** and pick
   `full-suspend-animation.zip`.

It works with animations set by Animation Changer or copied by hand to
`~/.steam/root/config/uioverrides/movies/` as `steam_os_suspend.webm` and
`steam_os_suspend_from_throbber.webm`. Without a custom file, Steam's own
timing is kept.

## Settings

- **Play full animation**: turns the plugin on or off.
- **Extra time** (500 ms): added after the video, since it takes a moment to start.
- **Longest wait** (30 s): sleep is never delayed past this.

The Deck stays awake while the animation plays, so let it finish before putting
it in a case.

## How it works

It replaces `SuspendResumeStore.m_nSuspendSleepMS` in Steam's UI with a getter
that returns the length of the video. There is no backend, root access or
system file change. If a Steam update removes that field, the plugin says
"Not active" and sleep works as normal.

## Build

```sh
pnpm install
pnpm run package   # writes out/full-suspend-animation.zip
```
