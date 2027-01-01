# SpotifyPanel

Control Spotify without ever leaving Discord.

**SpotifyPanel** adds a clean, frosted music panel to the right side of Discord via [BetterDiscord](https://betterdiscord.app/). Browse your playlists, liked songs, albums, and queue, scrub through tracks, switch playback devices, or drop the current song straight into a Discord music bot channel with one click.

![version](https://img.shields.io/badge/version-2.0.0-informational)

![SpotifyPanel docked in Discord](screenshots/discord-panel.png)

![SpotifyPanel playlist view](screenshots/discord-playlists.png)

![Sending a track to a Discord music bot](screenshots/demo-command-sheet.png)

## What's new in v2.0.0

- **Redesigned `system24`-inspired UI:** Crisp high-contrast frosted glass, clean `NOW` / `LIB` / `Q` top tabs, a visible active device pill, and a compact bottom bar for volume and music-bot commands.
- **Smoother & lighter on Discord:** Smooth hardware-accelerated progress bar with zero background React ticks, automatic pause on API polling while the panel is hidden, and faster browsing thanks to smart caching for your library and playlists.
- **One-click switch with YouTubePanel:** If you also use [YouTubePanel](https://github.com/Taschid/YouTubePanel), the two panels share the same look and cleanly swap places with a click or hotkey instead of overlapping.

## What you can do

- **Full playback control right in Discord:** View album art, track info, and live progress; play, pause, skip, seek, shuffle, repeat, adjust volume, and heart/save tracks to your Liked Songs.
- **Browse your Spotify library:** Jump into your playlists, liked songs, saved albums, recently played tracks, or search Spotify directly—then play immediately or add to your queue.
- **Manage your queue & devices:** See what is up next, switch between your PC, phone, or speakers from the device menu, and wake an idle device automatically.
- **Send songs to Discord music bots:** Left-click the bot button (`m!play`) to post the current track into your music channel, or right-click to open a quick command menu (skip, pause, repeat, queue, stop, or custom command). Includes built-in presets for **Jockie**, **JMusicBot**, **MusicBot**, and custom prefixes.
- **No extra background app needed:** Connects directly to your own free Spotify app using secure browser login—no bot token, no extra server, and your tokens stay strictly on your own PC.

## What you'll need

- **Discord** (PTB or stable) on Windows 10/11 with [BetterDiscord](https://betterdiscord.app/) installed
- A **Spotify account** (Spotify Premium is required by Spotify for play/pause/skip controls; free accounts can still view what is playing)
- A **free Spotify Developer app** (takes about 2 minutes once—no Client Secret needed)

## Install

Copy `SpotifyPanel.plugin.js` into your BetterDiscord plugins folder:

```bat
copy SpotifyPanel.plugin.js "%APPDATA%\BetterDiscord\plugins\"
```

Enable **SpotifyPanel** in BetterDiscord's plugin settings and reload Discord (`Ctrl+R`). Press **`Alt+E`** anytime to show or hide the panel.

## Connect your Spotify account (one-time setup)

1. Go to the [Spotify Developer Dashboard](https://developer.spotify.com/dashboard) and create a new app.
2. Under **Redirect URIs**, add this exact address (including the trailing slash):
   ```text
   http://127.0.0.1:8899/callback/
   ```
3. Copy your app's **Client ID** (you do **not** need the Client Secret).
4. In Discord, open SpotifyPanel (`Alt+E`), open **Settings**, paste your **Client ID**, and click **Connect Spotify**.
5. Approve the login in your browser. If local redirect capture is unavailable, simply paste the redirected URL from your browser's address bar back into the panel.
6. Play a song in Spotify once so Spotify has an active device ready.

Your login tokens are stored locally in `SpotifyPanel.config.json` inside your BetterDiscord plugins folder and are never sent anywhere except Spotify. Use **Disconnect Spotify** at any time to clear them.

## Troubleshooting

- **"Not connected"** — Run **Connect Spotify** again in panel settings (tokens can expire if you recently changed your Spotify password).
- **"Premium required for control"** — Spotify restricts playback control APIs to Premium accounts.
- **"No active device"** — Open Spotify on your PC or phone and start playback once so Spotify registers the device.
- **Panel doesn't show up** — Make sure the file ends in `.plugin.js` inside `%APPDATA%\BetterDiscord\plugins\`, toggle the plugin off/on, or reload Discord with `Ctrl+R`.
- **Port 8899 is busy** — Close any other app using port `8899` and click **Connect Spotify** again, or use the manual URL paste fallback.

## Project structure & tests

| Path | Description |
| --- | --- |
| `SpotifyPanel.plugin.js` | Single-file BetterDiscord plugin (UI, auth, Spotify API, bot bridge) |
| `tests/SpotifyPanel.lifecycle-test.js` | Offline test suite covering auth, playback commands, settings, and panel lifecycle |
| `SPEC.md` & `docs/` | Technical notes and historical design specs |
| `screenshots/` | Preview images |

Run the offline tests with Node.js:

```bat
node tests\SpotifyPanel.lifecycle-test.js
```

## Good to know

- Built and tested primarily on Discord PTB for Windows.
- Private sessions, local audio files, podcasts, and lyrics are not exposed reliably by Spotify's Web API.
- Not affiliated with Spotify, Discord, or BetterDiscord. Please follow each platform's terms of service.
