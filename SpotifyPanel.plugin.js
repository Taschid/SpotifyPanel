/**
 * @name SpotifyPanel
 * @description Control Spotify right inside Discord — browse your library, manage your queue, switch devices, and send tracks to music bots.
 * @version 2.0.0
 * @author Taschid
 * @authorId 0
 */

const PLUGIN = "SpotifyPanel";
const { React } = BdApi;
const h = React.createElement;
const { useState, useEffect, useRef, useReducer } = React;

const DEFAULT_SETTINGS = {
  refreshToken: "",
  clientId: "",
  scope: "",
  musicChannelId: "",
  musicBotId: "jockie",
  musicBotPrefix: "",
  musicBotCommands: {},
  width: 390,
  height: 460,
  fullHeight: true,
  visible: true,
  hotkey: ["Alt", "e"],
  topOffset: 36,
  volume: 60,
};

const API = "https://api.spotify.com/v1";
const TOKEN_URL = "https://accounts.spotify.com/api/token";
const AUTH_URL = "https://accounts.spotify.com/authorize";
const DASHBOARD_URL = "https://developer.spotify.com/dashboard";
const REDIRECT_URI = "http://127.0.0.1:8899/callback/";
const CACHE_TTL_MS = 2 * 60 * 1000;

const AUTH_SCOPES = [
  "user-read-playback-state",
  "user-modify-playback-state",
  "user-read-currently-playing",
  "playlist-read-private",
  "playlist-read-collaborative",
  "user-read-private",
  "user-library-read",
  "user-library-modify",
  "user-read-recently-played",
  "user-read-playback-position",
  "user-follow-read",
  "user-top-read",
];

const MUSIC_BOT_ACTIONS = [
  { id: "play", label: "Play current track", icon: "play" },
  { id: "pause", label: "Pause", icon: "pause" },
  { id: "resume", label: "Resume", icon: "play" },
  { id: "skip", label: "Skip", icon: "next" },
  { id: "previous", label: "Previous", icon: "prev" },
  { id: "repeat", label: "Repeat / loop", icon: "repeat" },
  { id: "shuffle", label: "Shuffle", icon: "shuffle" },
  { id: "queue", label: "Queue", icon: "queue" },
  { id: "nowPlaying", label: "Now playing", icon: "list" },
  { id: "stop", label: "Stop / leave", icon: "close" },
];

const MUSIC_BOTS = [
  {
    id: "jockie",
    label: "Jockie Music",
    prefix: "m!",
    note: "m! command prefix. Previous, queue, repeat and now playing supported.",
    commands: {
      play: "{prefix}play {query}",
      pause: "{prefix}pause",
      resume: "{prefix}resume",
      skip: "{prefix}skip",
      previous: "{prefix}previous",
      repeat: "{prefix}repeat queue",
      shuffle: "{prefix}shuffle",
      queue: "{prefix}queue",
      nowPlaying: "{prefix}np",
      stop: "{prefix}stop",
    },
  },
  {
    id: "jmusicbot",
    label: "JMusicBot",
    prefix: "!",
    note: "Self-hosted. No previous command.",
    commands: {
      play: "{prefix}play {query}",
      pause: "{prefix}pause",
      resume: "{prefix}play",
      skip: "{prefix}skip",
      repeat: "{prefix}repeat on",
      shuffle: "{prefix}shuffle",
      queue: "{prefix}queue",
      nowPlaying: "{prefix}nowplaying",
      stop: "{prefix}stop",
    },
  },
  {
    id: "musicbot",
    label: "MusicBot (just-some-bots)",
    prefix: "!",
    note: "Self-hosted. No previous command.",
    commands: {
      play: "{prefix}play {query}",
      pause: "{prefix}pause",
      resume: "{prefix}resume",
      skip: "{prefix}skip",
      repeat: "{prefix}repeat all",
      shuffle: "{prefix}shuffle",
      queue: "{prefix}queue",
      nowPlaying: "{prefix}np",
      stop: "{prefix}disconnect",
    },
  },
  {
    id: "custom",
    label: "Custom bot",
    prefix: "!",
    note: "Edit the prefix and templates to match your bot's help output.",
    commands: {
      play: "{prefix}play {query}",
      pause: "{prefix}pause",
      resume: "{prefix}resume",
      skip: "{prefix}skip",
      previous: "{prefix}previous",
      repeat: "{prefix}repeat",
      shuffle: "{prefix}shuffle",
      queue: "{prefix}queue",
      nowPlaying: "{prefix}np",
      stop: "{prefix}stop",
    },
  },
];

const ICONS = {
  shuffle: "M10.59 9.17 5.41 4 4 5.41l5.17 5.17 1.42-1.41zM14.5 4l2.04 2.04L4 18.59 5.41 20 17.96 7.46 20 9.5V4h-5.5zm.33 9.41-1.41 1.41 3.13 3.13L14.5 20H20v-5.5l-2.04 2.04-3.13-3.13z",
  prev: "M6 6h2v12H6zm3.5 6 8.5 6V6l-8.5 6z",
  next: "M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z",
  repeat: "M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z",
  play: "M8 5v14l11-7z",
  pause: "M6 19h4V5H6v14zm8-14v14h4V5h-4z",
  external: "M19 19H5V5h7V3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7h-2v7zM14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3h-7z",
  list: "M3 13h2v-2H3v2zm0 4h2v-2H3v2zm0-8h2V7H3v2zm4 4h14v-2H7v2zm0 4h14v-2H7v2zM7 7v2h14V7H7z",
  search: "M15.5 14h-.79l-.28-.27a6.5 6.5 0 1 0-.7.7l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0A4.5 4.5 0 1 1 14 9.5 4.5 4.5 0 0 1 9.5 14z",
  close: "M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12 19 6.41z",
  heart: "M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z",
  plus: "M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z",
  volume: "M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z",
  queue: "M15 6H3v2h12V6zm0 4H3v2h12v-2zM3 16h8v-2H3v2zM17 6v8.18c-.31-.11-.65-.18-1-.18a3 3 0 1 0 3 3V8h3V6h-5z",
  dotsVertical: "M12 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm0 6a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm0 6a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
  send: "M2.01 21 23 12 2.01 3 2 10l15 2-15 2z",
  refresh: "M17.65 6.35A7.96 7.96 0 0 0 12 4a8 8 0 1 0 7.73 10h-2.08A6 6 0 1 1 12 6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z",
  youtube: "M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8zM9.5 15.5v-7l6.5 3.5-6.5 3.5z",
};

const TAB_LABELS = {
  playlists: "playlists",
  songs: "songs",
  albums: "albums",
  recent: "recent",
};

function icon(name, size) {
  const px = size || 16;
  return h("svg", {
    className: "sp-icon",
    viewBox: "0 0 24 24",
    width: px,
    height: px,
    fill: "currentColor",
    "aria-hidden": "true",
    focusable: "false",
  }, h("path", { d: ICONS[name] || ICONS.play }));
}

const fmtTime = (ms) => {
  const total = Math.max(0, Math.floor((Number(ms) || 0) / 1000));
  return Math.floor(total / 60) + ":" + String(total % 60).padStart(2, "0");
};

const CSS = `
#spotifypanel-root { position: fixed; inset: 0; pointer-events: none; z-index: 10000; }
#spotifypanel-panel {
  position: fixed;
  top: 36px;
  right: var(--gap, 12px);
  z-index: 10001;
  display: flex;
  flex-direction: column;
  background: rgba(20, 21, 25, 0.94);
  backdrop-filter: blur(16px) saturate(115%);
  color: #e8e9ec;
  border: var(--border-thickness, 2px) solid rgba(255, 255, 255, 0.28);
  border-radius: 0;
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.55);
  box-sizing: border-box;
  pointer-events: auto;
  transition: border-color var(--border-hover-transition, 0.2s ease);
  font-family: var(--font, "DM Mono", ui-monospace, Consolas, monospace);
  letter-spacing: -0.03em;
  font-size: 13px;
  -webkit-app-region: no-drag;
  overflow: visible;
}
#spotifypanel-panel::after {
  content: 'spotify';
  display: block;
  color: #c8ccd4;
  font-weight: var(--label-font-weight, 500);
  position: absolute;
  top: -11px;
  left: 10px;
  background-color: #141519;
  padding: 0 5px;
  z-index: 20;
  font-size: 13px;
  line-height: 1.3;
  transition: color var(--border-hover-transition, 0.2s ease);
}
#spotifypanel-panel:hover { border-color: var(--accent-2, #ffffff); }
#spotifypanel-panel:hover::after { color: var(--accent-2, #ffffff); }
#spotifypanel-panel.sp-hidden { display: none; }
.sp-edge { position: absolute; left: -12px; top: 0; bottom: 0; width: 14px; z-index: 4; background: transparent; }
.sp-resize { position: absolute; left: 0; right: 0; bottom: -5px; height: 10px; cursor: ns-resize; z-index: 5; }
.sp-icon { display: block; flex: 0 0 auto; }

.sp-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 12px 12px 8px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.12);
}
.sp-navtabs { display: flex; align-items: center; gap: 4px; }
.sp-navtab {
  border: 1px solid transparent;
  background: transparent;
  color: var(--text-4, #8b909a);
  font: inherit;
  font-size: 10.5px;
  text-transform: uppercase;
  padding: 3px 7px;
  cursor: pointer;
}
.sp-navtab:hover { color: #ffffff; border-color: rgba(255, 255, 255, 0.18); }
.sp-navtab.sp-on { background: var(--accent-2, #ffffff); color: #111111; border-color: var(--accent-2, #ffffff); font-weight: 700; }

.sp-top-right { display: flex; align-items: center; gap: 6px; min-width: 0; }
.sp-dev-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  max-width: 135px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  background: rgba(255, 255, 255, 0.03);
  color: var(--text-3, #b5bac1);
  font: inherit;
  font-size: 10px;
  text-transform: uppercase;
  padding: 2px 7px;
  cursor: pointer;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.sp-dev-pill:hover { border-color: var(--accent-2, #ffffff); color: #ffffff; }
.sp-dot { width: 6px; height: 6px; border-radius: 50%; background: #666; flex: 0 0 auto; }
.sp-dot.sp-live { background: #1ed760; box-shadow: 0 0 8px rgba(30, 215, 96, 0.75); }
.sp-dot.sp-warn { background: #f0b232; }

.sp-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--text-4, #9ea4ae);
  font: inherit;
  padding: 0;
  cursor: pointer;
}
.sp-btn:hover { color: #ffffff; border-color: rgba(255, 255, 255, 0.2); background: rgba(255, 255, 255, 0.06); }
.sp-btn.sp-active { color: #1ed760; }

.sp-body {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding: 14px 16px 10px;
  gap: 10px;
  overflow: hidden;
}
.sp-now {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  overflow-y: auto;
}
.sp-art {
  flex: 0 0 auto;
  object-fit: cover;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.22);
  box-sizing: border-box;
}
.sp-art-empty { display: flex; align-items: center; justify-content: center; color: #5c6370; font-size: 11px; text-transform: uppercase; }
.sp-meta { width: 100%; min-width: 0; text-align: center; }
.sp-track {
  font-size: 15px;
  font-weight: 700;
  color: #ffffff;
  text-transform: uppercase;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.sp-artist {
  margin-top: 3px;
  font-size: 11.5px;
  color: var(--text-4, #9ea4ae);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.sp-prog { width: 100%; display: flex; flex-direction: column; gap: 5px; }
.sp-rail-wrap { position: relative; height: 14px; display: flex; align-items: center; }
.sp-rail { position: relative; width: 100%; height: 4px; background: rgba(255, 255, 255, 0.16); overflow: hidden; }
.sp-fill {
  position: absolute;
  inset: 0;
  background: var(--accent-2, #ffffff);
  transform-origin: left center;
  will-change: transform;
}
.sp-rail-wrap:hover .sp-fill { background: #1ed760; }
.sp-seek-overlay {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  opacity: 0;
  cursor: pointer;
}
.sp-times {
  display: flex;
  justify-content: space-between;
  font-size: 10px;
  color: var(--text-4, #8b909a);
  font-variant-numeric: tabular-nums;
}

.sp-controls {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  align-items: center;
  justify-items: center;
  width: 100%;
  padding-top: 2px;
}
.sp-controls .sp-btn { width: 34px; height: 34px; }
.sp-play-sq {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  border: 1px solid var(--accent-2, #ffffff);
  background: var(--accent-2, #ffffff);
  color: #111111;
  cursor: pointer;
  padding: 0;
}
.sp-play-sq:hover { background: #e2e4e8; }

.sp-footer {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border-top: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(255, 255, 255, 0.03);
}
.sp-vol-label { font-size: 10px; color: var(--text-4, #8b909a); min-width: 44px; font-variant-numeric: tabular-nums; }
.sp-vol-range {
  -webkit-appearance: none;
  appearance: none;
  flex: 1;
  min-width: 0;
  height: 14px;
  background-color: transparent;
  background-image: linear-gradient(#ffffff, #ffffff), linear-gradient(rgba(255, 255, 255, 0.18), rgba(255, 255, 255, 0.18));
  background-repeat: no-repeat;
  background-position: 0 50%, 0 50%;
  background-size: 60% 3px, 100% 3px;
  cursor: pointer;
}
.sp-vol-range::-webkit-slider-runnable-track { height: 3px; background: transparent; }
.sp-vol-range::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: 8px;
  height: 12px;
  margin-top: -4.5px;
  background: #ffffff;
  border: 0;
}
.sp-bot-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  border: 1px solid rgba(30, 215, 96, 0.55);
  background: rgba(30, 215, 96, 0.08);
  color: #1ed760;
  font: inherit;
  font-size: 10px;
  padding: 3px 7px;
  cursor: pointer;
  white-space: nowrap;
}
.sp-bot-chip:hover { background: rgba(30, 215, 96, 0.18); border-color: #1ed760; }

.sp-search-row { display: flex; gap: 6px; }
.sp-input, .sp-select {
  flex: 1;
  min-width: 0;
  width: 100%;
  box-sizing: border-box;
  background: rgba(0, 0, 0, 0.35);
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 0;
  color: #ffffff;
  font: inherit;
  font-size: 11.5px;
  padding: 6px 8px;
  outline: none;
}
.sp-input:focus, .sp-select:focus { border-color: var(--accent-2, #ffffff); }
.sp-subtabs { display: flex; align-items: center; gap: 4px; border-bottom: 1px solid rgba(255, 255, 255, 0.1); padding-bottom: 6px; }
.sp-subtab {
  border: 1px solid transparent;
  background: transparent;
  color: var(--text-4, #8b909a);
  font: inherit;
  font-size: 10px;
  text-transform: uppercase;
  padding: 2px 6px;
  cursor: pointer;
}
.sp-subtab:hover { color: #ffffff; }
.sp-subtab.sp-on { color: #ffffff; border-color: rgba(255, 255, 255, 0.35); background: rgba(255, 255, 255, 0.08); }

.sp-scroll { flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; display: flex; flex-direction: column; gap: 2px; }
.sp-row {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 6px 6px;
  border: 1px solid transparent;
  cursor: pointer;
}
.sp-row:hover { background: rgba(255, 255, 255, 0.07); border-color: rgba(255, 255, 255, 0.14); }
.sp-row.sp-current { background: rgba(30, 215, 96, 0.12); border-color: rgba(30, 215, 96, 0.32); }
.sp-row-art { width: 32px; height: 32px; flex: 0 0 32px; object-fit: cover; background: rgba(255, 255, 255, 0.06); border: 1px solid rgba(255, 255, 255, 0.12); }
.sp-row-main { flex: 1; min-width: 0; }
.sp-row-title { font-size: 11.5px; color: #ffffff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sp-row-sub { font-size: 10px; color: var(--text-4, #8b909a); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: 1px; }
.sp-row-btn { width: 24px; height: 24px; border: 0; background: transparent; color: #8b909a; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; }
.sp-row-btn:hover { color: #1ed760; }

.sp-mini {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 10px;
  border-top: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(255, 255, 255, 0.04);
  cursor: pointer;
}
.sp-mini:hover { background: rgba(255, 255, 255, 0.08); }
.sp-mini-art { width: 30px; height: 30px; flex: 0 0 30px; object-fit: cover; background: #222; border: 1px solid rgba(255, 255, 255, 0.14); }
.sp-mini-main { flex: 1; min-width: 0; }
.sp-mini-title { font-size: 11px; font-weight: 700; color: #ffffff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sp-mini-sub { font-size: 10px; color: var(--text-4, #8b909a); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

.sp-section-lbl { font-size: 10px; text-transform: uppercase; letter-spacing: 0.08em; color: var(--text-4, #8b909a); padding: 4px 2px 2px; }
.sp-empty { padding: 24px 10px; text-align: center; font-size: 11.5px; color: var(--text-4, #8b909a); line-height: 1.5; }
.sp-notice { font-size: 10.5px; color: #1ed760; padding: 0 2px; word-break: break-word; }
.sp-error { font-size: 10.5px; color: #f0b232; padding: 0 2px; word-break: break-word; }
.sp-ok { color: #1ed760; }
.sp-bad { color: #f0b232; }
.sp-hint { font-size: 10.5px; line-height: 1.45; color: var(--text-4, #8b909a); word-break: break-word; }
.sp-primary {
  align-self: flex-start;
  border: 1px solid var(--accent-2, #ffffff);
  background: var(--accent-2, #ffffff);
  color: #111111;
  font: inherit;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  padding: 6px 14px;
  cursor: pointer;
}
.sp-primary:hover { background: #e2e4e8; }
.sp-primary:disabled { opacity: 0.5; cursor: default; }
.sp-textbtn {
  border: 1px solid rgba(255, 255, 255, 0.16);
  background: transparent;
  color: var(--text-2, #e8e9ec);
  font: inherit;
  font-size: 10.5px;
  padding: 4px 8px;
  cursor: pointer;
}
.sp-textbtn:hover { border-color: var(--accent-2, #ffffff); color: #ffffff; }
.sp-row2 { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
.sp-sep { height: 1px; background: rgba(255, 255, 255, 0.1); margin: 6px 0; }
.sp-code {
  display: inline-block;
  font-size: 10px;
  color: #ffffff;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.14);
  padding: 3px 6px;
  word-break: break-all;
}
.sp-paste-box { display: flex; flex-direction: column; gap: 6px; padding: 8px; border: 1px solid rgba(255, 255, 255, 0.14); background: rgba(255, 255, 255, 0.03); }

.sp-menu {
  position: absolute;
  top: 42px;
  right: 10px;
  z-index: 30;
  width: 224px;
  box-sizing: border-box;
  padding: 6px;
  background: rgba(16, 17, 21, 0.96);
  border: 1px solid rgba(255, 255, 255, 0.24);
  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.65);
}
.sp-menu-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  box-sizing: border-box;
  padding: 7px 8px;
  border: 0;
  background: transparent;
  color: #e6e6e6;
  font: inherit;
  font-size: 11.5px;
  text-align: left;
  text-decoration: none;
  cursor: pointer;
}
.sp-menu-item:hover { background: rgba(255, 255, 255, 0.09); color: #ffffff; }
.sp-menu-sep { height: 1px; background: rgba(255, 255, 255, 0.1); margin: 5px 2px; }
.sp-menu-devices { display: flex; flex-wrap: wrap; gap: 4px; padding: 4px 6px; }
.sp-dev-chip {
  font-size: 10px;
  padding: 3px 6px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  color: #b5bac1;
  cursor: pointer;
  max-width: 190px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.sp-dev-chip:hover { border-color: #ffffff; color: #ffffff; }
.sp-dev-chip.sp-current { border-color: #1ed760; color: #1ed760; }

.sp-botmenu-backdrop { position: absolute; inset: 0; z-index: 29; background: rgba(0, 0, 0, 0.5); }
.sp-botmenu {
  position: absolute;
  left: 10px;
  right: 10px;
  bottom: 52px;
  z-index: 30;
  max-height: calc(100% - 96px);
  overflow-y: auto;
  box-sizing: border-box;
  padding: 8px;
  background: rgba(16, 17, 21, 0.97);
  border: 1px solid rgba(255, 255, 255, 0.24);
  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.65);
}
.sp-botmenu-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 2px 4px 8px; border-bottom: 1px solid rgba(255, 255, 255, 0.1); margin-bottom: 4px; }
.sp-botmenu-title { font-size: 12px; font-weight: 700; color: #ffffff; }
.sp-botmenu-sub { font-size: 10px; color: #8a8a8a; margin-top: 1px; }
.sp-botmenu-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  width: 100%;
  box-sizing: border-box;
  padding: 6px 8px;
  border: 0;
  background: transparent;
  color: #e6e6e6;
  font: inherit;
  font-size: 11.5px;
  text-align: left;
  cursor: pointer;
}
.sp-botmenu-item:hover { background: rgba(255, 255, 255, 0.08); color: #ffffff; }
.sp-botmenu-cmd { max-width: 58%; overflow-wrap: anywhere; font-size: 10px; color: #8f8f8f; text-align: right; }
.sp-template-list { display: flex; flex-direction: column; gap: 6px; padding: 2px 0; }
.sp-template-row { display: flex; flex-direction: column; gap: 3px; }
`;

function openExternal(url) {
  try {
    if (typeof require === "function") {
      const { shell } = require("electron");
      if (shell && typeof shell.openExternal === "function") {
        shell.openExternal(url);
        return true;
      }
    }
  } catch {}
  try {
    const a = document.createElement("a");
    a.href = url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    document.body.appendChild(a);
    a.click();
    a.remove();
    return true;
  } catch {}
  try { window.open(url, "_blank", "noopener"); return true; } catch {}
  return false;
}

async function copyText(text) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {}
  try {
    const el = document.createElement("textarea");
    el.value = text;
    el.style.position = "fixed";
    el.style.opacity = "0";
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand("copy");
    el.remove();
    return ok;
  } catch {}
  return false;
}

function parseAuthRedirect(input) {
  const raw = String(input || "").trim();
  if (!raw) return null;
  if (!/^https?:\/\//i.test(raw)) {
    try {
      const qs = new URLSearchParams(raw.replace(/^[?#]+/, ""));
      const code = qs.get("code");
      const state = qs.get("state");
      const error = qs.get("error");
      if (code || state || error) return { code, state, error };
      return { code: raw, state: null, error: null };
    } catch {
      return { code: raw, state: null, error: null };
    }
  }
  try {
    const url = new URL(raw);
    const hash = new URLSearchParams(url.hash.replace(/^#/, ""));
    return {
      code: url.searchParams.get("code") || hash.get("code"),
      state: url.searchParams.get("state") || hash.get("state"),
      error: url.searchParams.get("error") || hash.get("error"),
    };
  } catch {
    return null;
  }
}

class SpotifyPanel {
  constructor(meta) {
    this.meta = meta;
    this.bd = typeof BdApi === "function" ? new BdApi(PLUGIN) : BdApi;
    this.settings = { ...DEFAULT_SETTINGS, ...(this.bd.Data.load("settings") || {}) };
    if (this.settings.topOffset === 12) this.settings.topOffset = 36;
    this.accessToken = null;
    this.expiresAt = 0;
    this._refreshInFlight = null;
    this._retryUntil = 0;
    this._cache = new Map();
    this._bump = null;
    this._reactRoot = null;
    this._rootEl = null;
    this._hotAbort = null;
    this._hotKeys = new Set();
    this._hotFired = false;
    this._sendChain = null;
    this._authServer = null;
    this._pendingAuth = null;
  }

  log(...args) {
    try { (this.bd?.Logger || BdApi.Logger).info("[spotify]", ...args); } catch {}
  }

  save() {
    try { this.bd.Data.save("settings", this.settings); } catch {}
  }

  getCached(key) {
    const hit = this._cache.get(key);
    if (!hit) return null;
    if (hit.expiresAt <= Date.now()) {
      this._cache.delete(key);
      return null;
    }
    return hit.value;
  }

  setCached(key, value) {
    if (this._cache.size >= 40) {
      const oldest = this._cache.keys().next().value;
      if (oldest) this._cache.delete(oldest);
    }
    this._cache.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS });
    return value;
  }

  clearCache() {
    this._cache.clear();
  }

  // ------------------------------------------------------- spotify app login
  b64url(bytes) {
    return Buffer.from(bytes).toString("base64")
      .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  async makePkce() {
    let webcrypto = globalThis.crypto;
    if (!webcrypto || !webcrypto.subtle) {
      webcrypto = require("crypto").webcrypto;
    }
    const bytes = new Uint8Array(64);
    webcrypto.getRandomValues(bytes);
    const verifier = this.b64url(bytes);
    const digest = await webcrypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
    const stateBytes = new Uint8Array(16);
    webcrypto.getRandomValues(stateBytes);
    return { verifier, challenge: this.b64url(new Uint8Array(digest)), state: this.b64url(stateBytes) };
  }

  buildAuthUrl(clientId, challenge, state, redirectUri = REDIRECT_URI) {
    const params = new URLSearchParams({
      client_id: String(clientId || "").trim(),
      response_type: "code",
      redirect_uri: redirectUri,
      scope: AUTH_SCOPES.join(" "),
      code_challenge_method: "S256",
      code_challenge: challenge,
      state,
    });
    return AUTH_URL + "?" + params.toString();
  }

  hasLoopback() {
    try {
      if (typeof require !== "function") return false;
      const http = require("http");
      return !!(http && typeof http.createServer === "function");
    } catch {
      return false;
    }
  }

  beginAuth(clientId) {
    const id = String(clientId || "").trim();
    if (!id) return Promise.resolve({ ok: false, error: "paste your Spotify Client ID first" });
    return this.makePkce().then((pkce) => {
      this._pendingAuth = {
        clientId: id,
        verifier: pkce.verifier,
        state: pkce.state,
        createdAt: Date.now(),
      };
      const url = this.buildAuthUrl(id, pkce.challenge, pkce.state);
      this._pendingAuth.url = url;
      return { ok: true, url };
    }).catch((e) => ({ ok: false, error: e?.message || "could not start login" }));
  }

  async exchangeCode(clientId, code, verifier) {
    const body = new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: REDIRECT_URI,
      client_id: clientId,
      code_verifier: verifier,
    });
    const r = await fetch(TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok || !data.refresh_token) {
      return { ok: false, error: data.error_description || data.error || ("HTTP " + r.status) };
    }
    this.settings.clientId = clientId;
    this.settings.refreshToken = data.refresh_token;
    if (typeof data.scope === "string") this.settings.scope = data.scope;
    this.accessToken = data.access_token || null;
    this.expiresAt = Date.now() + (data.expires_in || 3600) * 1000;
    this.clearCache();
    this.save();
    this.log("connected spotify account");
    return { ok: true };
  }

  async completeAuth(input) {
    const pending = this._pendingAuth;
    if (!pending) return { ok: false, error: "press Connect Spotify first" };
    if (Date.now() - pending.createdAt > 15 * 60 * 1000) {
      this._pendingAuth = null;
      return { ok: false, error: "login expired - press Connect Spotify again" };
    }
    const parsed = parseAuthRedirect(input);
    if (!parsed) return { ok: false, error: "paste the URL from the browser's address bar" };
    if (parsed.error) return { ok: false, error: parsed.error };
    if (!parsed.code) return { ok: false, error: "that URL has no code parameter" };
    if (parsed.state && parsed.state !== pending.state) {
      return { ok: false, error: "state mismatch - the login did not come from this panel" };
    }
    const res = await this.exchangeCode(pending.clientId, parsed.code, pending.verifier);
    if (res.ok) this._pendingAuth = null;
    return res;
  }

  async connectSpotify(clientId) {
    const id = String(clientId || "").trim();
    if (!id) return { ok: false, error: "paste your Spotify Client ID first" };
    if (this._authServer) return { ok: false, error: "already waiting for Spotify in the browser" };
    let http;
    try { http = require("http"); } catch {
      return { ok: false, error: "node http is unavailable in this Discord build" };
    }
    const pkce = await this.makePkce();
    const server = http.createServer();
    this._authServer = server;

    return new Promise((resolve) => {
      let done = false;
      let timer = 0;
      const finish = (result) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        this._authServer = null;
        try { server.close(); } catch {}
        resolve(result);
      };

      server.on("error", (e) => {
        finish({ ok: false, error: "port 8899 is busy (" + (e?.message || "in use") + ")." });
      });

      server.on("request", async (req, res) => {
        let url;
        try { url = new URL(req.url, REDIRECT_URI); } catch {
          res.writeHead(400); res.end(); return;
        }
        if (!url.pathname.startsWith("/callback")) {
          res.writeHead(404); res.end(); return;
        }
        const code = url.searchParams.get("code");
        const authError = url.searchParams.get("error");
        const gotState = url.searchParams.get("state");
        let page = "Spotify connected. You can close this tab and return to Discord.";
        let result;
        if (authError) {
          page = "Spotify did not grant access. Return to Discord for details.";
          result = { ok: false, error: authError };
        } else if (gotState !== pkce.state) {
          page = "Login rejected: state mismatch.";
          result = { ok: false, error: "state mismatch - login rejected" };
        } else if (!code) {
          page = "No authorization code returned.";
          result = { ok: false, error: "no authorization code returned" };
        } else {
          try {
            result = await this.exchangeCode(id, code, pkce.verifier);
            if (!result.ok) page = "Token exchange failed. Return to Discord for details.";
          } catch (e) {
            page = "Token exchange failed.";
            result = { ok: false, error: e?.message || "token exchange failed" };
          }
        }
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        res.end(
          "<!doctype html><html><head><meta charset='utf-8'><title>SpotifyPanel</title></head>" +
          "<body style='font-family:monospace;background:#121316;color:#fff;padding:40px'>" +
          "<h2>SpotifyPanel</h2><p>" + page + "</p></body></html>"
        );
        finish(result);
      });

      server.listen(8899, "127.0.0.1", () => {
        const authUrl = this.buildAuthUrl(id, pkce.challenge, pkce.state);
        if (!openExternal(authUrl)) {
          finish({ ok: false, error: "could not open the browser" });
        }
      });

      if (!done) {
        timer = setTimeout(() => finish({ ok: false, error: "timed out waiting for Spotify login" }), 180000);
      }
    });
  }

  disconnectSpotify() {
    this.settings.refreshToken = "";
    this.settings.scope = "";
    this.accessToken = null;
    this.expiresAt = 0;
    this.clearCache();
    this.save();
    this.log("spotify disconnected");
  }

  // ------------------------------------------------------------------ auth
  async refreshToken(force = false) {
    if (!force && this.accessToken && Date.now() < this.expiresAt - 60000) return this.accessToken;
    if (!this.settings.refreshToken) throw new Error("not connected");
    if (this._refreshInFlight) return this._refreshInFlight;

    this._refreshInFlight = (async () => {
      const body = new URLSearchParams({
        grant_type: "refresh_token",
        refresh_token: this.settings.refreshToken,
        client_id: this.settings.clientId,
      });
      const res = await fetch(TOKEN_URL, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.access_token) {
        const msg = data.error_description || data.error || ("HTTP " + res.status);
        this.log("token refresh failed: " + msg);
        throw new Error(msg);
      }
      this.accessToken = data.access_token;
      this.expiresAt = Date.now() + (data.expires_in || 3600) * 1000;
      if (typeof data.scope === "string") this.settings.scope = data.scope;
      if (data.refresh_token && data.refresh_token !== this.settings.refreshToken) {
        this.settings.refreshToken = data.refresh_token;
      }
      this.save();
      return this.accessToken;
    })();

    try {
      return await this._refreshInFlight;
    } finally {
      this._refreshInFlight = null;
    }
  }

  async api(path, options = {}) {
    if (this._retryUntil > Date.now() && (options.method || "GET") === "GET") {
      const waitSec = Math.ceil((this._retryUntil - Date.now()) / 1000);
      const err = new Error("rate limited (" + waitSec + "s)");
      err.status = 429;
      throw err;
    }
    const token = await this.refreshToken();
    const url = API + path;
    const doFetch = (bearer) => fetch(url, {
      method: options.method || "GET",
      headers: {
        Authorization: "Bearer " + bearer,
        ...(options.body ? { "Content-Type": "application/json" } : {}),
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
    });

    let res = await doFetch(token);
    if (res.status === 401) {
      const fresh = await this.refreshToken(true);
      res = await doFetch(fresh);
    }
    if (res.status === 429) {
      const ra = Math.max(1, Number(res.headers.get("Retry-After")) || 5);
      this._retryUntil = Date.now() + ra * 1000;
      const err = new Error("Spotify rate limit - retry in " + ra + "s");
      err.status = 429;
      throw err;
    }
    if (res.status === 204) return null;
    if (!res.ok) {
      let detail = "";
      let reason = "";
      try {
        const data = await res.json();
        detail = data?.error?.message || data?.error || "";
        reason = data?.error?.reason || "";
      } catch {}
      const err = new Error(detail || ("HTTP " + res.status));
      err.status = res.status;
      err.reason = reason;
      throw err;
    }
    if (options.raw) return res;
    return res.json().catch(() => null);
  }

  async getPlayer() { return this.api("/me/player"); }

  async getDevices() {
    const data = await this.api("/me/player/devices");
    return Array.isArray(data?.devices) ? data.devices : [];
  }

  async send(path, options = {}) {
    const attempt = async (opts) => {
      try {
        await this.api(path, opts);
        return { ok: true };
      } catch (e) {
        return { ok: false, error: e?.message || "failed", status: e?.status, reason: e?.reason };
      }
    };
    let res = await attempt(options);
    if (!res.ok && res.status === 411 && !(options && options.body)) {
      res = await attempt({ ...(options || {}), body: {} });
    }
    if (!res.ok && res.reason === "NO_ACTIVE_DEVICE") {
      let devices = [];
      try { devices = await this.getDevices(); } catch {}
      const target = devices.find((d) => d && d.id && !d.is_restricted) || devices.find((d) => d && d.id);
      if (target) {
        const wantPlay = /\/me\/player\/play(\?|$)/.test(path);
        try {
          await this.api("/me/player", { method: "PUT", body: { device_ids: [target.id], play: wantPlay } });
          await new Promise((r) => setTimeout(r, 400));
          res = await attempt(options);
        } catch {}
      }
    }
    return res;
  }

  play() { return this.send("/me/player/play", { method: "PUT" }); }
  pause() { return this.send("/me/player/pause", { method: "PUT" }); }
  next() { return this.send("/me/player/next", { method: "POST" }); }
  previous() { return this.send("/me/player/previous", { method: "POST" }); }
  seek(positionMs) { return this.send("/me/player/seek?position_ms=" + Math.max(0, Math.round(positionMs)), { method: "PUT" }); }
  setVolume(percent) { return this.send("/me/player/volume?volume_percent=" + Math.round(percent), { method: "PUT" }); }
  setShuffle(state) { return this.send("/me/player/shuffle?state=" + !!state, { method: "PUT" }); }
  setRepeat(state) { return this.send("/me/player/repeat?state=" + state, { method: "PUT" }); }
  transfer(deviceId) { return this.send("/me/player", { method: "PUT", body: { device_ids: [deviceId], play: true } }); }

  // ---------------------------------------------------------------- library (cached)
  async getPlaylists(force = false) {
    if (!force) { const c = this.getCached("playlists"); if (c) return c; }
    const data = await this.api("/me/playlists?limit=50");
    return this.setCached("playlists", Array.isArray(data?.items) ? data.items.filter(Boolean) : []);
  }

  async getPlaylistTracks(playlistId, force = false) {
    const key = "pl:" + playlistId;
    if (!force) { const c = this.getCached(key); if (c) return c; }
    const data = await this.api("/playlists/" + playlistId + "/tracks?limit=100");
    return this.setCached(key, (Array.isArray(data?.items) ? data.items : []).map((e) => e?.track).filter(Boolean));
  }

  async searchTracks(query) {
    const q = String(query || "").trim();
    if (!q) return [];
    const key = "q:" + q.toLowerCase();
    const c = this.getCached(key);
    if (c) return c;
    const data = await this.api("/search?type=track&limit=20&q=" + encodeURIComponent(q));
    return this.setCached(key, Array.isArray(data?.tracks?.items) ? data.tracks.items.filter(Boolean) : []);
  }

  playContext(contextUri) { return this.send("/me/player/play", { method: "PUT", body: { context_uri: contextUri } }); }
  playTrack(trackUri) { return this.send("/me/player/play", { method: "PUT", body: { uris: [trackUri] } }); }

  playTracks(uris, offset = 0) {
    const list = (uris || []).filter(Boolean);
    if (!list.length) return Promise.resolve({ ok: false, error: "nothing to play" });
    const position = Math.max(0, Math.min(list.length - 1, offset));
    return this.send("/me/player/play", { method: "PUT", body: { uris: list, offset: { position } } });
  }

  async getSavedTracks(limit = 50, force = false) {
    if (!force) { const c = this.getCached("songs"); if (c) return c; }
    const data = await this.api("/me/tracks?limit=" + limit);
    return this.setCached("songs", (Array.isArray(data?.items) ? data.items : []).map((i) => i?.track).filter(Boolean));
  }

  async getSavedAlbums(limit = 50, force = false) {
    if (!force) { const c = this.getCached("albums"); if (c) return c; }
    const data = await this.api("/me/albums?limit=" + limit);
    return this.setCached("albums", (Array.isArray(data?.items) ? data.items : []).map((i) => i?.album).filter(Boolean));
  }

  async getFollowedArtists(limit = 50, force = false) {
    if (!force) { const c = this.getCached("artists"); if (c) return c; }
    const data = await this.api("/me/following?type=artist&limit=" + limit);
    const items = data?.artists?.items;
    return this.setCached("artists", Array.isArray(items) ? items.filter(Boolean) : []);
  }

  async getRecent(limit = 30, force = false) {
    if (!force) { const c = this.getCached("recent"); if (c) return c; }
    const data = await this.api("/me/player/recently-played?limit=" + limit);
    return this.setCached("recent", (Array.isArray(data?.items) ? data.items : []).map((i) => i?.track).filter(Boolean));
  }

  async getAlbumTracks(albumId, force = false) {
    const key = "alb:" + albumId;
    if (!force) { const c = this.getCached(key); if (c) return c; }
    const data = await this.api("/albums/" + albumId + "/tracks?limit=50");
    return this.setCached(key, Array.isArray(data?.items) ? data.items.filter(Boolean) : []);
  }

  async getArtistTopTracks(artistId, force = false) {
    const key = "art:" + artistId;
    if (!force) { const c = this.getCached(key); if (c) return c; }
    const data = await this.api("/artists/" + artistId + "/top-tracks?market=from_token");
    return this.setCached(key, Array.isArray(data?.tracks) ? data.tracks.filter(Boolean) : []);
  }

  async getQueue() {
    const data = await this.api("/me/player/queue");
    return {
      current: data?.currently_playing || null,
      upcoming: Array.isArray(data?.queue) ? data.queue.filter(Boolean) : [],
    };
  }

  async isTrackSaved(id) {
    if (!id) return false;
    const data = await this.api("/me/tracks/contains?ids=" + encodeURIComponent(id));
    return Array.isArray(data) ? !!data[0] : false;
  }

  hasScope(name) {
    const scope = this.settings.scope;
    if (typeof scope !== "string" || !scope) return null;
    return scope.split(/\s+/).includes(name);
  }

  needsLibraryScopes() { return this.hasScope("user-library-read") === false; }
  saveTrack(id, on) { return this.send("/me/tracks?ids=" + encodeURIComponent(id), { method: on ? "PUT" : "DELETE" }); }
  addToQueue(uri) { return this.send("/me/player/queue?uri=" + encodeURIComponent(uri), { method: "POST" }); }

  // ------------------------------------------------------- discord bridge
  currentChannelId() {
    try {
      const wp = BdApi.Webpack;
      if (!wp) return "";
      const store = (wp.getByProps && wp.getByProps("getChannelId", "getLastSelectedChannelId"))
        || (wp.getByProps && wp.getByProps("getChannelId"));
      const id = store && store.getChannelId && store.getChannelId();
      return id ? String(id) : "";
    } catch { return ""; }
  }

  messageModule() {
    try {
      const wp = BdApi.Webpack;
      if (!wp) return null;
      const byKeys = wp.getByKeys && wp.getByKeys("sendMessage", "receiveMessage");
      if (byKeys && typeof byKeys.sendMessage === "function") return byKeys;
      const byProps = wp.getByProps && wp.getByProps("sendMessage");
      if (byProps && typeof byProps.sendMessage === "function") return byProps;
      const found = wp.getModule && wp.getModule((m) => m && typeof m.sendMessage === "function", { searchExports: true });
      return found && typeof found.sendMessage === "function" ? found : null;
    } catch { return null; }
  }

  musicBotProfile() {
    const preset = MUSIC_BOTS.find((b) => b.id === this.settings.musicBotId) || MUSIC_BOTS[0];
    const overrides = this.settings.musicBotCommands;
    const commands = { ...preset.commands };
    if (overrides && typeof overrides === "object" && !Array.isArray(overrides)) {
      for (const action of MUSIC_BOT_ACTIONS) {
        if (Object.prototype.hasOwnProperty.call(overrides, action.id)) {
          commands[action.id] = overrides[action.id] == null ? "" : String(overrides[action.id]);
        }
      }
    }
    return {
      id: preset.id,
      label: preset.label,
      note: preset.note,
      prefix: String(this.settings.musicBotPrefix || preset.prefix),
      commands,
    };
  }

  musicBotActionList() {
    const profile = this.musicBotProfile();
    return MUSIC_BOT_ACTIONS
      .filter((a) => String(profile.commands[a.id] || "").trim())
      .map((a) => ({ ...a, template: String(profile.commands[a.id]).trim() }));
  }

  musicBotVars(track) {
    const title = track?.name || "";
    const names = Array.isArray(track?.artists) ? track.artists.map((a) => a && a.name).filter(Boolean) : [];
    const artist = names.join(", ");
    return {
      prefix: this.musicBotProfile().prefix,
      query: [title, ...names].filter(Boolean).join(" ").trim(),
      title,
      artist,
      artists: names.join(" "),
      album: track?.album?.name || "",
      url: track?.external_urls?.spotify || "",
      uri: track?.uri || "",
    };
  }

  formatMusicCommand(action, track) {
    const profile = this.musicBotProfile();
    const template = profile.commands[action];
    if (!template || !String(template).trim()) return "";
    const vars = this.musicBotVars(track);
    return String(template)
      .replace(/\{(\w+)\}/g, (m, key) => (Object.prototype.hasOwnProperty.call(vars, key) ? vars[key] : m))
      .replace(/\s+/g, " ")
      .trim();
  }

  enqueueMusicSend(channelId, content) {
    const job = () => this.deliverMusicMessage(channelId, content);
    const run = (this._sendChain || Promise.resolve()).then(job, job);
    this._sendChain = run.catch(() => {});
    return run;
  }

  async deliverMusicMessage(channelId, content) {
    const actions = this.messageModule();
    if (!actions) return { ok: false, error: "could not reach discord's message module", content };
    try {
      const out = actions.sendMessage(channelId, { content }, undefined, {});
      if (out && typeof out.then === "function") {
        const res = await out.catch((e) => ({ error: e }));
        if (res && res.error) return { ok: false, error: res.error.message || "send failed", content };
      }
      this.log("sent bot command: " + content + " to " + channelId);
      return { ok: true, content };
    } catch (e) {
      return { ok: false, error: e?.message || "send failed", content };
    }
  }

  sendMusicCommand(action, track) {
    const channelId = String(this.settings.musicChannelId || "").trim();
    if (!channelId) return Promise.resolve({ ok: false, error: "set a music channel id in panel settings" });
    if (action === "play" && !track?.name) return Promise.resolve({ ok: false, error: "nothing playing" });
    const content = this.formatMusicCommand(action, track);
    if (!content) return Promise.resolve({ ok: false, error: "this bot has no " + action + " command configured" });
    return this.enqueueMusicSend(channelId, content);
  }

  sendRawMusicCommand(text) {
    const channelId = String(this.settings.musicChannelId || "").trim();
    if (!channelId) return Promise.resolve({ ok: false, error: "set a music channel id in panel settings" });
    const content = String(text || "").trim();
    if (!content) return Promise.resolve({ ok: false, error: "command is empty" });
    return this.enqueueMusicSend(channelId, content);
  }

  sendToMusicChannel(songName) {
    return this.sendMusicCommand("play", { name: String(songName || "") });
  }

  // ------------------------------------------------------- unified registry
  stackOffset() {
    const top = Number(this.settings.topOffset) || 36;
    if (this.settings.fullHeight) return top;
    const height = Number(this.settings.height) || 460;
    return this.settings.visible ? top + height + 12 : top;
  }

  applyStackVar() {
    try {
      const root = document.documentElement;
      if (this.settings.visible) root.style.setProperty("--jcode-sidechat-top", this.stackOffset() + "px");
      else root.style.removeProperty("--jcode-sidechat-top");
    } catch {}
  }

  registerPanel() {
    try {
      const api = { hide: () => this.hidePanel(), show: () => this.showPanel() };
      window.__jcodePanels = window.__jcodePanels || {};
      window.__jcodePanels.spotify = api;
      window.__panelRegistry = window.__panelRegistry || {};
      window.__panelRegistry.spotify = api;
    } catch {}
  }

  unregisterPanel() {
    try { if (window.__jcodePanels) delete window.__jcodePanels.spotify; } catch {}
    try { if (window.__panelRegistry) delete window.__panelRegistry.spotify; } catch {}
  }

  hideOtherPanels() {
    for (const reg of [window.__jcodePanels, window.__panelRegistry]) {
      if (!reg) continue;
      for (const key of Object.keys(reg)) {
        if (key === "spotify") continue;
        try { reg[key]?.hide?.(); } catch {}
      }
    }
  }

  showPanel() {
    if (this.settings.visible) return;
    this.settings.visible = true;
    this.hideOtherPanels();
    this.save();
    this.applyStackVar();
    try { document.querySelectorAll("#spotifypanel-panel").forEach((el) => el.classList.remove("sp-hidden")); } catch {}
    this._bump?.();
  }

  hidePanel() {
    if (!this.settings.visible) return;
    this.settings.visible = false;
    this.save();
    this.applyStackVar();
    try { document.querySelectorAll("#spotifypanel-panel").forEach((el) => el.classList.add("sp-hidden")); } catch {}
    this._bump?.();
  }

  togglePanel() {
    if (this.settings.visible) this.hidePanel();
    else this.showPanel();
  }

  switchToYouTube() {
    const yt = window.__jcodePanels?.youtube || window.__panelRegistry?.youtube;
    if (yt && typeof yt.show === "function") {
      this.hidePanel();
      yt.show();
      return true;
    }
    return false;
  }

  // ---------------------------------------------------------------- hotkey
  startHotkey() {
    this.stopHotkey();
    this._hotAbort = new AbortController();
    const signal = this._hotAbort.signal;
    document.addEventListener("keydown", (e) => {
      if (e.repeat || typeof e.key !== "string") return;
      this._hotKeys.add(e.key.toLowerCase());
      this._checkHotkey();
    }, { capture: true, passive: true, signal });
    document.addEventListener("keyup", (e) => {
      if (typeof e.key === "string") this._hotKeys.delete(e.key.toLowerCase());
      this._hotFired = false;
    }, { capture: true, passive: true, signal });
    window.addEventListener("blur", () => {
      this._hotKeys.clear();
      this._hotFired = false;
    }, { signal });
  }

  stopHotkey() {
    if (this._hotAbort) this._hotAbort.abort();
    this._hotAbort = null;
    this._hotKeys.clear();
    this._hotFired = false;
  }

  _checkHotkey() {
    if (this._hotFired) return;
    const combo = (this.settings.hotkey || []).map((k) => String(k).toLowerCase());
    if (!combo.length || this._hotKeys.size !== combo.length) return;
    if (!combo.every((k) => this._hotKeys.has(k))) return;
    this._hotFired = true;
    this.togglePanel();
  }

  // ---------------------------------------------------------------- mount
  mount() {
    try { document.querySelectorAll("#spotifypanel-root").forEach((el) => el.remove()); } catch {}
    const RD = BdApi.ReactDOM || (() => {
      try { return BdApi.Webpack.getByKeys?.("createRoot") || null; } catch { return null; }
    })();
    const RDClient = (() => {
      try { return BdApi.Webpack.getByKeys?.("createRoot", "hydrateRoot") || null; } catch { return null; }
    })();
    const createRoot = RD?.createRoot || RDClient?.createRoot || BdApi.ReactDOM?.createRoot;
    this._rootEl = document.createElement("div");
    this._rootEl.id = "spotifypanel-root";
    document.body.appendChild(this._rootEl);
    const element = h(Boundary, { plugin: this }, h(App, { plugin: this }));
    if (typeof createRoot === "function") {
      this._reactRoot = createRoot(this._rootEl);
      this._reactRoot.render(element);
    } else if (typeof RD?.render === "function") {
      RD.render(element, this._rootEl);
    }
    this.applyStackVar();
  }

  unmount() {
    try { this._reactRoot?.unmount(); } catch {}
    this._reactRoot = null;
    try { this._rootEl?.remove(); } catch {}
    this._rootEl = null;
    try { document.documentElement.style.removeProperty("--jcode-sidechat-top"); } catch {}
  }

  start() {
    this.registerPanel();
    BdApi.DOM.addStyle("SpotifyPanel-css", CSS);
    this.startHotkey();
    if (this.settings.visible) this.hideOtherPanels();
    this.mount();
    this.log("started; visible=" + this.settings.visible + "; hotkey=" + (this.settings.hotkey || []).join("+"));
  }

  stop() {
    this.unregisterPanel();
    try { this._authServer?.close(); } catch {}
    this._authServer = null;
    try { BdApi.DOM.removeStyle("SpotifyPanel-css"); } catch {}
    this.stopHotkey();
    this.unmount();
    this.accessToken = null;
    this.expiresAt = 0;
    this.clearCache();
    this.log("stopped");
  }

  getSettingsPanel() {
    return this.bd.UI.buildSettingsPanel({
      settings: [
        {
          type: "textbox",
          id: "clientId",
          name: "Spotify Client ID",
          note: "Create a free app at " + DASHBOARD_URL + " with Redirect URI " + REDIRECT_URI + ". Open panel settings for one-click Connect.",
          value: this.settings.clientId,
        },
        {
          type: "textbox",
          id: "refreshToken",
          name: "Spotify refresh token",
          note: "Filled automatically by Connect Spotify. Stored locally.",
          value: this.settings.refreshToken,
        },
        {
          type: "textbox",
          id: "musicChannelId",
          name: "Music channel ID",
          note: "Channel the bot command button posts to.",
          value: this.settings.musicChannelId,
        },
        {
          type: "dropdown",
          id: "musicBotId",
          name: "Discord music bot",
          value: MUSIC_BOTS.some((b) => b.id === this.settings.musicBotId) ? this.settings.musicBotId : MUSIC_BOTS[0].id,
          options: MUSIC_BOTS.map((b) => ({ label: b.label, value: b.id })),
        },
        {
          type: "textbox",
          id: "musicBotPrefix",
          name: "Bot command prefix",
          note: "Blank uses preset (Jockie is m!).",
          value: this.settings.musicBotPrefix,
        },
        {
          type: "textbox",
          id: "musicBotCommands",
          name: "Bot command overrides (JSON)",
          note: "Optional JSON object mapping action ids to templates, e.g. {\"skip\":\"{prefix}s\"}.",
          value: Object.keys(this.settings.musicBotCommands || {}).length ? JSON.stringify(this.settings.musicBotCommands) : "",
        },
        {
          type: "number",
          id: "height",
          name: "Panel height (px)",
          value: this.settings.height,
        },
        {
          type: "textbox",
          id: "hotkey",
          name: "Hotkey",
          note: "Comma separated, e.g. Alt,e",
          value: (this.settings.hotkey || []).join(","),
        },
      ],
      onChange: (category, id, value) => {
        if (id === "hotkey") this.settings.hotkey = String(value).split(",").map((s) => s.trim()).filter(Boolean);
        else if (id === "height") this.settings.height = Math.max(240, Math.min(720, Number(value) || 460));
        else if (id === "musicBotId") {
          this.settings.musicBotId = String(value || "jockie");
          this.settings.musicBotPrefix = "";
          this.settings.musicBotCommands = {};
        } else if (id === "musicBotCommands") {
          const text = String(value || "").trim();
          if (!text) {
            this.settings.musicBotCommands = {};
          } else {
            try {
              const parsed = JSON.parse(text);
              if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
                this.settings.musicBotCommands = parsed;
              }
            } catch {}
          }
        } else this.settings[id] = value;
        if (id === "clientId") {
          this.accessToken = null;
          this.expiresAt = 0;
        }
        this.save();
        this.applyStackVar();
        this._bump?.();
      },
    });
  }
}

// -------------------------------------------------------------------- React
class Boundary extends React.Component {
  constructor(props) { super(props); this.state = { error: null }; }
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error) { try { this.props.plugin?.log("render error: " + (error?.message || error)); } catch {} }
  render() {
    if (this.state.error) {
      return h("div", { id: "spotifypanel-panel", style: { padding: "16px" } },
        h("div", { className: "sp-error" }, "SpotifyPanel render error: " + (this.state.error.message || String(this.state.error))));
    }
    return this.props.children;
  }
}

function App({ plugin }) {
  const [, force] = useReducer((x) => x + 1, 0);
  const [player, setPlayer] = useState(undefined);
  const [devices, setDevices] = useState([]);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [view, setView] = useState("now");
  const [tab, setTab] = useState("playlists");
  const [lists, setLists] = useState({});
  const [tabError, setTabError] = useState(null);
  const [saved, setSaved] = useState(false);
  const [queueData, setQueueData] = useState(null);
  const [volume, setVolume] = useState(typeof plugin.settings.volume === "number" ? plugin.settings.volume : 60);
  const [menuOpen, setMenuOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [channelDraft, setChannelDraft] = useState(String(plugin.settings.musicChannelId || ""));
  const [botMenuOpen, setBotMenuOpen] = useState(false);
  const [botNotice, setBotNotice] = useState(null);
  const [showTemplates, setShowTemplates] = useState(false);
  const [customCommand, setCustomCommand] = useState("");
  const [showCustomCommand, setShowCustomCommand] = useState(false);
  const [apiDraft, setApiDraft] = useState(String(plugin.settings.clientId || ""));
  const [tokenDraft, setTokenDraft] = useState(String(plugin.settings.refreshToken || ""));
  const [connecting, setConnecting] = useState(false);
  const [authStage, setAuthStage] = useState("idle");
  const [authUrl, setAuthUrl] = useState("");
  const [pastedUrl, setPastedUrl] = useState("");
  const [openList, setOpenList] = useState(null);
  const [listLoading, setListLoading] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState(null);
  const [searching, setSearching] = useState(false);
  const [seekDraft, setSeekDraft] = useState(null);

  const fetchedAt = useRef(0);
  const pollInFlight = useRef(false);
  const volSynced = useRef(false);
  const volTimer = useRef(0);
  const seekTimer = useRef(0);
  const seekHold = useRef(0);
  const noticeTimer = useRef(0);
  const loadingRef = useRef({});
  const progressFillRef = useRef(null);
  const elapsedRef = useRef(null);
  const playbackRef = useRef({ baseMs: 0, durationMs: 0, fetchedAt: 0, isPlaying: false });

  const isVisible = !!plugin.settings.visible;
  const isPlaying = !!player?.is_playing;
  const isConnected = !!plugin.settings.refreshToken;

  useEffect(() => {
    plugin._bump = force;
    return () => { if (plugin._bump === force) plugin._bump = null; };
  }, []);

  useEffect(() => () => {
    clearTimeout(volTimer.current);
    clearTimeout(seekTimer.current);
    clearTimeout(noticeTimer.current);
  }, []);

  useEffect(() => {
    if (volSynced.current) return;
    const deviceVolume = player?.device?.volume_percent;
    if (typeof deviceVolume !== "number") return;
    volSynced.current = true;
    setVolume(deviceVolume);
    plugin.settings.volume = deviceVolume;
  }, [player]);

  const applyPlayer = (p) => {
    fetchedAt.current = Date.now();
    const item = p?.item || null;
    playbackRef.current = {
      baseMs: Math.max(0, p?.progress_ms || 0),
      durationMs: Math.max(0, item?.duration_ms || 0),
      fetchedAt: fetchedAt.current,
      isPlaying: !!p?.is_playing,
    };
    setPlayer(p || null);
  };

  // Visibility-aware adaptive polling (0 calls while hidden; 5s playing / 15s idle)
  useEffect(() => {
    if (!isVisible) return;
    if (!isConnected) {
      setError("not connected");
      setPlayer(null);
      return;
    }
    let alive = true;
    const load = async () => {
      if (pollInFlight.current) return;
      pollInFlight.current = true;
      try {
        const p = await plugin.getPlayer();
        if (!alive) return;
        applyPlayer(p);
        setError(null);
        if (!p || !p.device) {
          const ds = await plugin.getDevices().catch(() => []);
          if (alive) setDevices(ds);
        }
      } catch (e) {
        if (!alive) return;
        setError(e?.status === 403 ? "premium required for control" : (e?.message || "error"));
      } finally {
        pollInFlight.current = false;
      }
    };
    load();
    const id = setInterval(load, isPlaying ? 5000 : 15000);
    return () => { alive = false; clearInterval(id); };
  }, [isVisible, isConnected, isPlaying]);

  // Zero-React-tick GPU progress bar + second-throttled elapsed time
  useEffect(() => {
    const syncBar = () => {
      const p = playbackRef.current;
      let posMs;
      if (seekDraft != null && Date.now() < seekHold.current && p.durationMs > 0) {
        posMs = (seekDraft / 100) * p.durationMs;
      } else {
        const elapsed = p.isPlaying ? Math.max(0, Date.now() - p.fetchedAt) : 0;
        posMs = p.durationMs ? Math.min(p.durationMs, p.baseMs + elapsed) : (p.baseMs + elapsed);
      }
      const ratio = p.durationMs > 0 ? Math.max(0, Math.min(1, posMs / p.durationMs)) : 0;
      if (progressFillRef.current) {
        progressFillRef.current.style.transform = "scaleX(" + ratio + ")";
      }
      if (elapsedRef.current) {
        const sec = Math.max(0, Math.floor(posMs / 1000));
        if (elapsedRef.current.dataset.sec !== String(sec)) {
          elapsedRef.current.dataset.sec = String(sec);
          elapsedRef.current.textContent = fmtTime(sec * 1000);
        }
      }
    };
    syncBar();
    if (!isVisible || !isPlaying || view !== "now") return;
    let rafId = 0;
    const step = () => {
      syncBar();
      rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [isVisible, isPlaying, view, player, seekDraft]);

  useEffect(() => {
    if (!botMenuOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape") { setBotMenuOpen(false); setShowCustomCommand(false); }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [botMenuOpen]);

  const loadTab = (name, force = false) => {
    if (loadingRef.current[name]) return;
    if (!force && Array.isArray(lists[name]) && lists[name].length > 0 && plugin.getCached(name)) return;
    loadingRef.current[name] = true;
    setLists((l) => ({ ...l, [name]: "loading" }));
    const loaders = {
      playlists: () => plugin.getPlaylists(force),
      songs: () => plugin.getSavedTracks(50, force),
      albums: () => plugin.getSavedAlbums(50, force),
      recent: () => plugin.getRecent(30, force),
    };
    (loaders[name] ? loaders[name]() : Promise.resolve([]))
      .then((rows) => {
        setTabError(null);
        setLists((l) => ({ ...l, [name]: Array.isArray(rows) ? rows : [] }));
      })
      .catch((e) => {
        setLists((l) => ({ ...l, [name]: [] }));
        setTabError(e?.status === 403 ? "needs library scope - reconnect Spotify in settings" : (e?.message || "failed to load"));
      })
      .finally(() => { loadingRef.current[name] = false; });
  };

  useEffect(() => {
    if (!isVisible || !isConnected || view !== "browse") return;
    if (["songs", "albums", "recent"].includes(tab) && plugin.needsLibraryScopes()) {
      setTabError("needs library scope - reconnect Spotify in settings");
      return;
    }
    loadTab(tab);
  }, [isVisible, isConnected, view, tab]);

  useEffect(() => {
    if (!isVisible || !isConnected || view !== "queue") return;
    let alive = true;
    plugin.getQueue()
      .then((q) => { if (alive) setQueueData(q); })
      .catch(() => { if (alive) setQueueData({ current: null, upcoming: [] }); });
    return () => { alive = false; };
  }, [isVisible, isConnected, view]);

  const currentTrackId = player?.item?.id || null;
  useEffect(() => {
    if (!isVisible || !isConnected || !currentTrackId) { setSaved(false); return; }
    let alive = true;
    plugin.isTrackSaved(currentTrackId).then((v) => { if (alive) setSaved(!!v); }).catch(() => {});
    return () => { alive = false; };
  }, [isVisible, isConnected, currentTrackId]);

  const track = player?.item || null;
  const cover = track?.album?.images?.length ? track.album.images[0].url : null;
  const duration = Math.max(0, track?.duration_ms || 0);
  const baseMs = Math.max(0, player?.progress_ms || 0);
  const posMs = duration ? Math.min(duration, baseMs + (isPlaying ? Math.max(0, Date.now() - fetchedAt.current) : 0)) : baseMs;
  const ratio = duration ? Math.max(0, Math.min(1, posMs / duration)) : 0;
  const deviceName = player?.device?.name || (isConnected ? "idle" : "offline");

  const panelHeight = Number(plugin.settings.height) || 460;
  const viewportH = typeof window !== "undefined" ? window.innerHeight : panelHeight + 48;
  const viewportW = typeof window !== "undefined" ? window.innerWidth : 1280;
  const panelW = Math.min(Number(plugin.settings.width) || 390, viewportW - 24);
  const topOff = Number(plugin.settings.topOffset) || 36;
  const panelBoxH = plugin.settings.fullHeight ? (viewportH - topOff - 12) : panelHeight;
  const artSize = Math.max(100, Math.min(Math.round(panelW - 88), Math.round(panelBoxH - 330)));

  const imgOf = (o) => (o?.images?.length ? o.images[o.images.length - 1].url : null);
  const artistsOf = (t) => (t?.artists ? t.artists.map((a) => a.name).join(", ") : "");

  const flashNotice = (text, ms = 4000) => {
    setNotice(text);
    clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNotice(""), ms);
  };

  const run = async (fn, optimistic) => {
    if (busy) return;
    setBusy(true);
    if (optimistic && player) applyPlayer(optimistic(player));
    const res = await fn();
    if (!res.ok) {
      setError(res.error || "failed");
    } else {
      setError(null);
      setTimeout(async () => {
        try { applyPlayer(await plugin.getPlayer()); } catch {}
      }, 350);
    }
    setBusy(false);
  };

  const changeVolume = (v) => {
    const next = Math.max(0, Math.min(100, Math.round(v)));
    setVolume(next);
    plugin.settings.volume = next;
    clearTimeout(volTimer.current);
    volTimer.current = setTimeout(() => {
      plugin.save();
      Promise.resolve(plugin.setVolume(next)).then((res) => {
        if (res && res.ok === false) setError(res.error || "volume failed");
      }).catch(() => {});
    }, 180);
  };

  const changeSeek = (v) => {
    const next = Math.max(0, Math.min(100, Number(v) || 0));
    setSeekDraft(next);
    seekHold.current = Date.now() + 1400;
    clearTimeout(seekTimer.current);
    seekTimer.current = setTimeout(() => {
      if (!duration) return;
      run(() => plugin.seek(duration * next / 100), (p) => ({ ...p, progress_ms: duration * next / 100 }));
    }, 160);
  };

  const openContainer = async (kind, item) => {
    setListLoading(true);
    const base = { kind, id: item.id, name: item.name, uri: item.uri, tracks: null };
    setOpenList(base);
    let tracks = [];
    try {
      tracks = kind === "album"
        ? await plugin.getAlbumTracks(item.id)
        : await plugin.getPlaylistTracks(item.id);
    } catch {}
    setOpenList({ ...base, tracks: tracks || [] });
    setListLoading(false);
  };

  const runSearch = async () => {
    const q = query.trim();
    if (!q) { setResults(null); return; }
    setSearching(true);
    try { setResults(await plugin.searchTracks(q)); }
    catch { setResults([]); }
    finally { setSearching(false); }
  };

  const playUri = async (uri, context, list, index) => {
    const res = context
      ? await plugin.playContext(uri)
      : Array.isArray(list) && list.length > 1
        ? await plugin.playTracks(list, index || 0)
        : await plugin.playTrack(uri);
    if (!res.ok) { setError(res.error || "play failed"); return; }
    setError(null);
    setView("now");
    setTimeout(async () => {
      try { applyPlayer(await plugin.getPlayer()); } catch {}
    }, 450);
  };

  const addQueue = async (uri) => {
    const res = await plugin.addToQueue(uri);
    if (!res.ok) setError(res.error || "queue failed");
    else flashNotice("added to queue", 2500);
  };

  const toggleSave = async () => {
    if (!track?.id) return;
    if (plugin.needsLibraryScopes()) {
      setError("library scope missing - reconnect Spotify in settings");
      return;
    }
    const next = !saved;
    setSaved(next);
    const res = await plugin.saveTrack(track.id, next);
    if (!res.ok) { setSaved(!next); setError(res.error || "save failed"); }
  };

  const openDevicesMenu = async () => {
    setMenuOpen(!menuOpen);
    if (!menuOpen && isConnected) {
      try { setDevices(await plugin.getDevices()); } catch {}
    }
  };

  // ----------------------------------------------------------- auth handlers
  const copyRedirect = async () => {
    const ok = await copyText(REDIRECT_URI);
    flashNotice(ok ? "redirect URI copied" : "could not copy", 3000);
  };

  const connectSpotify = async () => {
    const id = apiDraft.trim();
    if (!id) { flashNotice("paste your Spotify Client ID first"); return; }
    setError(null);
    if (!plugin.hasLoopback()) {
      const started = await plugin.beginAuth(id);
      if (!started.ok) { flashNotice("connect failed: " + started.error, 8000); return; }
      setAuthUrl(started.url); setAuthStage("paste"); setPastedUrl("");
      openExternal(started.url);
      flashNotice("approve in browser, then paste redirected URL below", 9000);
      return;
    }
    setConnecting(true);
    const res = await plugin.connectSpotify(id);
    setConnecting(false);
    if (!res.ok && /node http|port 8899|EADDRINUSE/i.test(res.error || "")) {
      const started = await plugin.beginAuth(id);
      if (!started.ok) { flashNotice("connect failed: " + started.error, 8000); return; }
      setAuthUrl(started.url); setAuthStage("paste"); setPastedUrl("");
      openExternal(started.url);
      return;
    }
    if (!res.ok) { flashNotice("connect failed: " + res.error, 8000); return; }
    setTokenDraft(plugin.settings.refreshToken || "");
    flashNotice("spotify connected");
    setView("now");
    try { applyPlayer(await plugin.getPlayer()); setError(null); } catch {}
  };

  const finishSpotifyAuth = async () => {
    if (!pastedUrl.trim()) { flashNotice("paste the redirected URL first"); return; }
    setConnecting(true);
    const res = await plugin.completeAuth(pastedUrl);
    setConnecting(false);
    if (!res.ok) { flashNotice("connect failed: " + res.error, 8000); return; }
    setAuthStage("idle"); setPastedUrl("");
    setTokenDraft(plugin.settings.refreshToken || "");
    flashNotice("spotify connected");
    setError(null); setView("now");
    plugin._bump?.();
    try { applyPlayer(await plugin.getPlayer()); } catch {}
  };

  const saveSpotifyToken = async () => {
    const id = apiDraft.trim();
    const token = tokenDraft.trim();
    if (!id || !token) { flashNotice("client ID and refresh token required"); return; }
    plugin.settings.clientId = id;
    plugin.settings.refreshToken = token;
    plugin.accessToken = null; plugin.expiresAt = 0;
    plugin.save();
    try {
      await plugin.refreshToken(true);
      flashNotice("token verified");
      setError(null); setView("now");
      plugin._bump?.();
    } catch (e) {
      flashNotice("token rejected: " + (e?.message || "failed"), 7000);
    }
  };

  const disconnectSpotify = () => {
    plugin.disconnectSpotify();
    setTokenDraft(""); setPlayer(null); setError("not connected");
    setAuthStage("idle"); setPastedUrl(""); setAuthUrl("");
    flashNotice("spotify disconnected", 3000);
    plugin._bump?.();
  };

  // ----------------------------------------------------------- bot commands
  const botProfile = plugin.musicBotProfile();
  const botActions = plugin.musicBotActionList();
  const configuredBotId = String(plugin.settings.musicBotId || "jockie");
  const activeBotId = MUSIC_BOTS.some((b) => b.id === configuredBotId) ? configuredBotId : MUSIC_BOTS[0].id;
  const botOverrides = (plugin.settings.musicBotCommands && typeof plugin.settings.musicBotCommands === "object" && !Array.isArray(plugin.settings.musicBotCommands))
    ? plugin.settings.musicBotCommands
    : {};
  const previewTrack = track || { name: "<track>", artists: [{ name: "<artist>" }] };
  const playPreview = plugin.formatMusicCommand("play", previewTrack) || "(none)";

  const chooseBot = (id) => {
    plugin.settings.musicBotId = id;
    plugin.settings.musicBotPrefix = "";
    plugin.settings.musicBotCommands = {};
    plugin.save(); plugin._bump?.();
  };
  const changeBotPrefix = (value) => { plugin.settings.musicBotPrefix = value; plugin.save(); plugin._bump?.(); };
  const changeBotTemplate = (action, value) => {
    plugin.settings.musicBotCommands = { ...botOverrides, [action]: value };
    plugin.save(); plugin._bump?.();
  };
  const resetBotTemplates = () => { plugin.settings.musicBotCommands = {}; plugin.save(); plugin._bump?.(); };

  const sendBotCommand = async (action) => {
    const res = await plugin.sendMusicCommand(action, track);
    const text = res.ok ? "sent " + res.content : (res.error || "send failed");
    setBotNotice({ ok: !!res.ok, text });
    flashNotice(text, res.ok ? 3000 : 5000);
  };

  const sendBotRaw = async () => {
    const res = await plugin.sendRawMusicCommand(customCommand);
    if (!res.ok) { setBotNotice({ ok: false, text: res.error || "send failed" }); return; }
    flashNotice("sent " + res.content, 3000);
    setCustomCommand(""); setShowCustomCommand(false); setBotMenuOpen(false);
  };

  // ---------------------------------------------------------------- views
  const row = (key, image, title, sub, onPick, onQueue, current) => h("div", {
    className: "sp-row" + (current ? " sp-current" : ""),
    key,
    onClick: onPick,
    title: title,
  },
    image ? h("img", { className: "sp-row-art", src: image, alt: "" }) : h("div", { className: "sp-row-art" }),
    h("div", { className: "sp-row-main" },
      h("div", { className: "sp-row-title" }, title),
      sub ? h("div", { className: "sp-row-sub" }, sub) : null),
    onQueue ? h("button", {
      className: "sp-row-btn",
      title: "Add to queue",
      onClick: (e) => { e.stopPropagation(); onQueue(); },
    }, icon("plus", 15)) : null
  );

  const footerBar = h("div", { className: "sp-footer" },
    h("span", { className: "sp-vol-label" }, "VOL " + volume + "%"),
    h("input", {
      className: "sp-vol-range",
      type: "range",
      min: 0,
      max: 100,
      step: 1,
      value: volume,
      style: { backgroundSize: volume + "% 3px, 100% 3px" },
      onChange: (e) => changeVolume(Number(e.target.value)),
    }),
    h("button", {
      className: "sp-bot-chip",
      title: "Send " + botProfile.prefix + "play (right-click for bot menu)",
      onClick: async () => {
        if (!track) { flashNotice("nothing playing", 2500); return; }
        await sendBotCommand("play");
      },
      onContextMenu: (e) => {
        e.preventDefault(); e.stopPropagation();
        setMenuOpen(false); setShowCustomCommand(false); setBotNotice(null); setBotMenuOpen(true);
      },
    }, botProfile.prefix + "play")
  );

  const miniBar = h("div", {
    className: "sp-mini",
    title: "Back to Now Playing",
    onClick: () => setView("now"),
  },
    cover ? h("img", { className: "sp-mini-art", src: cover, alt: "" }) : h("div", { className: "sp-mini-art" }),
    h("div", { className: "sp-mini-main" },
      h("div", { className: "sp-mini-title" }, track ? track.name : "nothing playing"),
      h("div", { className: "sp-mini-sub" }, track ? artistsOf(track) : deviceName)),
    h("button", {
      className: "sp-btn",
      title: isPlaying ? "Pause" : "Play",
      onClick: (e) => {
        e.stopPropagation();
        run(() => (isPlaying ? plugin.pause() : plugin.play()), (p) => ({ ...p, is_playing: !p.is_playing }));
      },
    }, icon(isPlaying ? "pause" : "play", 15))
  );

  const nowNode = h("div", { className: "sp-body" },
    h("div", { className: "sp-now" },
      cover
        ? h("img", { className: "sp-art", src: cover, alt: "", style: { width: artSize + "px", height: artSize + "px" } })
        : h("div", { className: "sp-art sp-art-empty", style: { width: artSize + "px", height: artSize + "px" } }, "no track"),
      h("div", { className: "sp-meta" },
        h("div", { className: "sp-track", title: track?.name || "" }, track ? track.name : "nothing playing"),
        h("div", { className: "sp-artist" }, track ? (artistsOf(track) + (track.album?.name ? " · " + track.album.name : "")) : "open Spotify on a device")),
      h("div", { className: "sp-prog" },
        h("div", { className: "sp-rail-wrap" },
          h("div", { className: "sp-rail" },
            h("div", { className: "sp-fill", ref: progressFillRef, style: { transform: "scaleX(" + ratio + ")" } })),
          h("input", {
            className: "sp-seek-overlay",
            type: "range",
            min: 0,
            max: 100,
            step: 0.1,
            value: String(Math.round(ratio * 1000) / 10),
            title: "Seek",
            onChange: (e) => changeSeek(Number(e.target.value)),
          })),
        h("div", { className: "sp-times" },
          h("span", { ref: elapsedRef }, fmtTime(posMs)),
          h("span", null, fmtTime(duration)))),
      h("div", { className: "sp-controls" },
        h("button", {
          className: "sp-btn" + (player?.shuffle_state ? " sp-active" : ""),
          title: "Shuffle",
          onClick: () => run(() => plugin.setShuffle(!player?.shuffle_state)),
        }, icon("shuffle", 17)),
        h("button", {
          className: "sp-btn",
          title: "Previous",
          onClick: () => run(() => plugin.previous()),
        }, icon("prev", 20)),
        h("button", {
          className: "sp-play-sq",
          title: isPlaying ? "Pause" : "Play",
          onClick: () => run(() => (isPlaying ? plugin.pause() : plugin.play()), (p) => ({ ...p, is_playing: !p.is_playing })),
        }, icon(isPlaying ? "pause" : "play", 22)),
        h("button", {
          className: "sp-btn",
          title: "Next",
          onClick: () => run(() => plugin.next()),
        }, icon("next", 20)),
        h("button", {
          className: "sp-btn" + (saved ? " sp-active" : (player?.repeat_state && player.repeat_state !== "off" ? " sp-active" : "")),
          title: saved ? "Remove from Liked Songs (right-click: cycle repeat)" : "Save to Liked Songs (right-click: cycle repeat)",
          onClick: toggleSave,
          onContextMenu: (e) => {
            e.preventDefault();
            const order = { off: "context", context: "track", track: "off" };
            const nextState = order[player?.repeat_state || "off"] || "off";
            run(() => plugin.setRepeat(nextState), (p) => ({ ...p, repeat_state: nextState }));
            flashNotice("repeat: " + nextState, 2000);
          },
        }, icon("heart", 17)))
    ),
    notice ? h("div", { className: "sp-notice" }, notice) : null,
    error && error !== "not connected" ? h("div", { className: "sp-error" }, error) : null
  );

  const listBody = (name) => {
    const rows = lists[name];
    if (rows === undefined || rows === "loading") return h("div", { className: "sp-empty" }, "loading...");
    if (!rows.length) return h("div", { className: "sp-empty" }, tabError || "nothing here yet");
    if (name === "songs" || name === "recent") {
      const uris = rows.map((t) => t.uri);
      return rows.map((t, i) => row(t.id + "-" + i, imgOf(t.album), t.name, artistsOf(t),
        () => playUri(t.uri, false, uris, i), () => addQueue(t.uri), t.id === currentTrackId));
    }
    if (name === "albums") {
      return rows.map((a) => row(a.id, imgOf(a), a.name, artistsOf(a), () => openContainer("album", a)));
    }
    return rows.map((pl) => row(pl.id, imgOf(pl), pl.name, (pl.tracks?.total || 0) + " tracks", () => openContainer("playlist", pl)));
  };

  const browseNode = h("div", { className: "sp-body" },
    h("div", { className: "sp-search-row" },
      h("input", {
        className: "sp-input",
        placeholder: "search spotify tracks...",
        value: query,
        onChange: (e) => { setQuery(e.target.value); if (!e.target.value) setResults(null); },
        onKeyDown: (e) => { if (e.key === "Enter") runSearch(); },
      }),
      h("button", { className: "sp-primary", disabled: searching, onClick: runSearch }, searching ? "..." : "go")),
    results === null
      ? h("div", { className: "sp-subtabs" },
          Object.keys(TAB_LABELS).map((name) => h("button", {
            key: name,
            className: "sp-subtab" + (tab === name ? " sp-on" : ""),
            onClick: () => { setOpenList(null); setTabError(null); setTab(name); loadTab(name); },
          }, TAB_LABELS[name])),
          h("button", {
            className: "sp-btn",
            style: { marginLeft: "auto", width: "22px", height: "22px" },
            title: "Refresh tab",
            onClick: () => loadTab(tab, true),
          }, icon("refresh", 13)))
      : null,
    h("div", { className: "sp-scroll" },
      results !== null
        ? (results.length
            ? (() => {
                const uris = results.map((t) => t.uri);
                return results.map((t, i) => row(t.id, imgOf(t.album), t.name, artistsOf(t),
                  () => playUri(t.uri, false, uris, i), () => addQueue(t.uri), t.id === currentTrackId));
              })()
            : h("div", { className: "sp-empty" }, "no matches"))
        : openList
          ? [
              h("div", { key: "back", className: "sp-row2", style: { paddingBottom: "4px" } },
                h("button", { className: "sp-textbtn", onClick: () => setOpenList(null) }, "< " + openList.name),
                openList.uri ? h("button", { className: "sp-primary", onClick: () => playUri(openList.uri, true) }, "play all") : null),
              listLoading
                ? h("div", { key: "ld", className: "sp-empty" }, "loading tracks...")
                : (openList.tracks?.length
                    ? (() => {
                        const uris = openList.tracks.map((t) => t.uri);
                        return openList.tracks.map((t, i) => row((t.id || "t") + i, imgOf(t.album), t.name, artistsOf(t),
                          () => playUri(t.uri, false, uris, i), () => addQueue(t.uri), t.id === currentTrackId));
                      })()
                    : h("div", { key: "nt", className: "sp-empty" }, "no tracks"))
            ]
          : listBody(tab)),
    notice ? h("div", { className: "sp-notice" }, notice) : null,
    error ? h("div", { className: "sp-error" }, error) : null
  );

  const queueUris = queueData
    ? [queueData.current?.uri, ...(queueData.upcoming || []).map((t) => t.uri)].filter(Boolean)
    : [];
  const queueOffset = queueData?.current ? 1 : 0;

  const queueNode = h("div", { className: "sp-body" },
    h("div", { className: "sp-row2" },
      h("span", { className: "sp-section-lbl" }, "queue" + (queueData ? " · " + (queueData.upcoming?.length || 0) + " up next" : "")),
      h("button", {
        className: "sp-textbtn",
        onClick: async () => {
          setQueueData(null);
          try { setQueueData(await plugin.getQueue()); } catch { setQueueData({ current: null, upcoming: [] }); }
        },
      }, "refresh")),
    h("div", { className: "sp-scroll" },
      queueData === null
        ? h("div", { className: "sp-empty" }, "loading queue...")
        : [
            h("div", { className: "sp-section-lbl", key: "h-now" }, "now playing"),
            queueData.current
              ? row("q-now", imgOf(queueData.current.album), queueData.current.name, artistsOf(queueData.current),
                  () => playUri(queueData.current.uri, false, queueUris, 0), null, true)
              : h("div", { className: "sp-empty", key: "q-none" }, "nothing playing"),
            h("div", { className: "sp-section-lbl", key: "h-next" }, "up next"),
            queueData.upcoming.length
              ? queueData.upcoming.slice(0, 30).map((t, i) => row(
                  (t.id || "q") + i, imgOf(t.album), t.name, artistsOf(t),
                  () => playUri(t.uri, false, queueUris, queueOffset + i), () => addQueue(t.uri)))
              : h("div", { className: "sp-empty", key: "q-empty" }, "queue is empty")
          ]),
    notice ? h("div", { className: "sp-notice" }, notice) : null
  );

  const connectNode = h("div", { className: "sp-body" },
    h("div", { className: "sp-scroll", style: { gap: "8px" } },
      h("div", { className: "sp-section-lbl" }, "connect spotify (pkce)"),
      h("div", { className: "sp-hint" }, "Uses your own free Spotify Developer app (no client secret needed)."),
      h("div", { className: "sp-hint" }, "1. Open Spotify Developer Dashboard and create an app."),
      h("div", { className: "sp-row2" },
        h("button", { className: "sp-textbtn", onClick: () => openExternal(DASHBOARD_URL) }, "open dashboard"),
        h("button", { className: "sp-textbtn", onClick: copyRedirect }, "copy redirect uri")),
      h("code", { className: "sp-code" }, REDIRECT_URI),
      h("div", { className: "sp-hint" }, "2. Paste your Client ID in panel settings and press Connect."),
      h("button", { className: "sp-primary", onClick: () => setView("settings") }, "open settings"),
      notice ? h("div", { className: "sp-notice" }, notice) : null)
  );

  const settingsNode = h("div", { className: "sp-body" },
    h("div", { className: "sp-scroll", style: { gap: "8px" } },
      h("div", { className: "sp-row2" },
        h("span", { className: "sp-section-lbl" }, "spotify connection"),
        h("span", { className: "sp-hint " + (isConnected ? "sp-ok" : "sp-bad") }, isConnected ? "connected" : "not connected")),
      h("input", { className: "sp-input", placeholder: "Spotify Client ID", value: apiDraft, onChange: (e) => setApiDraft(e.target.value) }),
      h("div", { className: "sp-row2" },
        h("button", { className: "sp-primary", disabled: connecting, onClick: connectSpotify }, connecting ? "waiting..." : "connect spotify"),
        h("button", { className: "sp-textbtn", onClick: copyRedirect }, "copy redirect uri")),
      authStage === "paste"
        ? h("div", { className: "sp-paste-box" },
            h("div", { className: "sp-hint" }, "Approve in browser, then paste the redirected URL:"),
            h("input", {
              className: "sp-input",
              placeholder: "http://127.0.0.1:8899/callback/?code=...",
              value: pastedUrl,
              onChange: (e) => setPastedUrl(e.target.value),
              onKeyDown: (e) => { if (e.key === "Enter") finishSpotifyAuth(); },
            }),
            h("div", { className: "sp-row2" },
              h("button", { className: "sp-primary", disabled: connecting, onClick: finishSpotifyAuth }, "finish"),
              h("button", { className: "sp-textbtn", onClick: () => openExternal(authUrl) }, "reopen")))
        : null,
      h("div", { className: "sp-section-lbl" }, "refresh token"),
      h("input", { className: "sp-input", placeholder: "auto-filled or paste token", value: tokenDraft, onChange: (e) => setTokenDraft(e.target.value) }),
      h("div", { className: "sp-row2" },
        h("button", { className: "sp-textbtn", onClick: saveSpotifyToken }, "save token"),
        isConnected ? h("button", { className: "sp-textbtn", onClick: disconnectSpotify }, "disconnect") : null),

      h("div", { className: "sp-sep" }),
      h("div", { className: "sp-section-lbl" }, "discord music bot"),
      h("select", { className: "sp-select", value: activeBotId, onChange: (e) => chooseBot(e.target.value) },
        MUSIC_BOTS.map((b) => h("option", { key: b.id, value: b.id }, b.label))),
      h("input", {
        className: "sp-input",
        placeholder: "prefix (" + (MUSIC_BOTS.find((b) => b.id === activeBotId) || MUSIC_BOTS[0]).prefix + ")",
        value: plugin.settings.musicBotPrefix || "",
        onChange: (e) => changeBotPrefix(e.target.value),
      }),
      h("div", { className: "sp-hint sp-ok" }, "sends: " + playPreview),
      h("button", { className: "sp-textbtn", onClick: () => setShowTemplates(!showTemplates) }, showTemplates ? "hide templates" : "edit templates"),
      showTemplates
        ? h("div", { className: "sp-template-list" },
            MUSIC_BOT_ACTIONS.map((action) => {
              const overridden = Object.prototype.hasOwnProperty.call(botOverrides, action.id);
              const val = overridden ? String(botOverrides[action.id] ?? "") : (botProfile.commands[action.id] || "");
              return h("div", { className: "sp-template-row", key: action.id },
                h("div", { className: "sp-hint" }, action.label),
                h("input", { className: "sp-input", value: val, onChange: (e) => changeBotTemplate(action.id, e.target.value) }));
            }),
            h("button", { className: "sp-textbtn", onClick: resetBotTemplates }, "reset preset"))
        : null,

      h("div", { className: "sp-sep" }),
      h("div", { className: "sp-section-lbl" }, "discord music channel"),
      h("input", { className: "sp-input", placeholder: "channel id", value: channelDraft, onChange: (e) => setChannelDraft(e.target.value) }),
      h("div", { className: "sp-row2" },
        h("button", { className: "sp-textbtn", onClick: () => { const id = plugin.currentChannelId(); if (id) setChannelDraft(id); } }, "use current"),
        h("button", { className: "sp-textbtn", onClick: () => { plugin.settings.musicChannelId = channelDraft.trim(); plugin.save(); flashNotice("channel saved", 2500); } }, "save")),
      notice ? h("div", { className: "sp-notice" }, notice) : null)
  );

  const botMenuNode = botMenuOpen
    ? [
        h("div", { key: "bd", className: "sp-botmenu-backdrop", onClick: () => { setBotMenuOpen(false); setShowCustomCommand(false); } }),
        h("div", { key: "bm", className: "sp-botmenu" },
          h("div", { className: "sp-botmenu-head" },
            h("div", null,
              h("div", { className: "sp-botmenu-title" }, botProfile.label),
              h("div", { className: "sp-botmenu-sub" }, botProfile.prefix + " commands · sent as you")),
            h("button", { className: "sp-btn", onClick: () => { setBotMenuOpen(false); setShowCustomCommand(false); } }, icon("close", 15))),
          botNotice ? h("div", { className: "sp-hint " + (botNotice.ok ? "sp-ok" : "sp-bad"), style: { padding: "0 6px 6px" } }, botNotice.text) : null,
          botActions.map((action) => h("button", {
            key: action.id,
            className: "sp-botmenu-item",
            onClick: () => sendBotCommand(action.id),
          },
            h("span", null, action.label),
            h("span", { className: "sp-botmenu-cmd" }, plugin.formatMusicCommand(action.id, track) || action.template))),
          showCustomCommand
            ? h("div", { style: { display: "flex", flexDirection: "column", gap: "6px", padding: "6px 4px 2px" } },
                h("input", {
                  className: "sp-input",
                  placeholder: botProfile.prefix + "volume 20",
                  value: customCommand,
                  onChange: (e) => setCustomCommand(e.target.value),
                  onKeyDown: (e) => { if (e.key === "Enter") sendBotRaw(); },
                }),
                h("div", { className: "sp-row2" },
                  h("button", { className: "sp-primary", onClick: sendBotRaw }, "send"),
                  h("button", { className: "sp-textbtn", onClick: () => { setShowCustomCommand(false); setCustomCommand(""); } }, "cancel")))
            : h("button", { className: "sp-botmenu-item", onClick: () => setShowCustomCommand(true) },
                h("span", null, "Custom command..."), icon("send", 14)))
      ]
    : null;

  return h("div", {
    id: "spotifypanel-panel",
    className: isVisible ? "" : "sp-hidden",
    style: {
      width: (Number(plugin.settings.width) || 390) + "px",
      top: topOff + "px",
      ...(plugin.settings.fullHeight ? { bottom: "12px" } : { height: panelHeight + "px" }),
    },
  },
    h("div", { className: "sp-edge", onMouseDown: (e) => { e.preventDefault(); e.stopPropagation(); } }),
    h("div", { className: "sp-resize", onMouseDown: (e) => startResize(e, plugin) }),
    h("div", { className: "sp-topbar" },
      h("div", { className: "sp-navtabs" },
        h("button", { className: "sp-navtab" + (view === "now" ? " sp-on" : ""), onClick: () => setView("now") }, "now"),
        h("button", { className: "sp-navtab" + (view === "browse" ? " sp-on" : ""), onClick: () => setView("browse") }, "lib"),
        h("button", { className: "sp-navtab" + (view === "queue" ? " sp-on" : ""), onClick: () => setView("queue") }, "q")),
      h("div", { className: "sp-top-right" },
        h("button", {
          className: "sp-dev-pill",
          title: "Devices & menu",
          onClick: openDevicesMenu,
        },
          h("span", { className: "sp-dot " + (isPlaying ? "sp-live" : (!isConnected ? "sp-warn" : "")) }),
          h("span", null, deviceName)),
        h("button", {
          className: "sp-btn" + (menuOpen ? " sp-active" : ""),
          title: "Menu",
          onClick: openDevicesMenu,
        }, icon("dotsVertical", 16)))),
    menuOpen
      ? h("div", { className: "sp-menu" },
          h("button", { className: "sp-menu-item", onClick: () => { setMenuOpen(false); setView("settings"); } },
            h("span", null, "Panel settings"), icon("dotsVertical", 14)),
          track?.external_urls?.spotify
            ? h("a", { className: "sp-menu-item", href: track.external_urls.spotify, target: "_blank", rel: "noreferrer" },
                h("span", null, "Open in Spotify"), icon("external", 14))
            : null,
          h("button", {
            className: "sp-menu-item",
            onClick: () => {
              setMenuOpen(false);
              if (!plugin.switchToYouTube()) flashNotice("YouTubePanel not loaded", 2500);
            },
          }, h("span", null, "Switch to YouTube"), icon("youtube", 14)),
          devices.length
            ? [
                h("div", { className: "sp-menu-sep", key: "dsep" }),
                h("div", { className: "sp-section-lbl", key: "dlbl", style: { paddingLeft: "6px" } }, "devices"),
                h("div", { className: "sp-menu-devices", key: "dlist" },
                  devices.slice(0, 5).map((d) => h("span", {
                    key: d.id,
                    className: "sp-dev-chip" + (d.is_active ? " sp-current" : ""),
                    onClick: () => { setMenuOpen(false); run(() => plugin.transfer(d.id)); },
                  }, d.name)))
              ]
            : null)
      : null,
    view === "settings"
      ? settingsNode
      : !isConnected
        ? connectNode
        : view === "browse"
          ? browseNode
          : view === "queue"
            ? queueNode
            : nowNode,
    view === "now" && isConnected ? footerBar : (view !== "now" ? miniBar : null),
    botMenuNode
  );
}

function startResize(e, plugin) {
  e.preventDefault();
  plugin.settings.fullHeight = false;
  const startY = e.clientY;
  const startH = Number(plugin.settings.height) || 460;
  const move = (ev) => {
    plugin.settings.height = Math.max(240, Math.min(720, startH + (ev.clientY - startY)));
    plugin._bump?.();
  };
  const up = () => {
    window.removeEventListener("mousemove", move);
    window.removeEventListener("mouseup", up);
    plugin.save();
  };
  window.addEventListener("mousemove", move);
  window.addEventListener("mouseup", up);
}

module.exports = SpotifyPanel;
