<div align="center">

<img src="Logo.png" alt="Chordly: music, lyrics, and you" width="100%" />

# Chordly Desktop

### A focused YouTube Music client for Windows, macOS and Linux

[![Latest release](https://img.shields.io/github/v/release/Callmerev95/Chordly-Desktop?style=for-the-badge&labelColor=0d1117)](https://github.com/Callmerev95/Chordly-Desktop/releases)
[![License](https://img.shields.io/github/license/Callmerev95/Chordly-Desktop?style=for-the-badge&labelColor=0d1117)](https://github.com/Callmerev95/Chordly-Desktop/blob/main/LICENSE)

[**Features**](#features) · [**Development**](#development) · [**Disclaimer**](#disclaimer) · [**License**](#license)

</div>

> [!IMPORTANT]
> Chordly is not affiliated with, endorsed by, or connected to YouTube, Google, Spotify, Discord, Apple, or any of their parent companies. Use it at your own discretion.

## Features

### Playback
- Search, browse and play YouTube Music: Home, New, artists, albums, playlists and your Library.
- Bit-Perfect output on Windows — lossless tracks go to the selected DAC at each track's own rate and bit depth.
- Equal-power crossfade and Automix with beat, tempo and key analysis.
- Karaoke vocal reduction in Settings → Playback (beta); Automix pauses while it is on.
- Offline downloads with embedded tags, artwork and sidecar lyrics.
- Sleep timer, quality badges for Lossless, Hi-Res and Dolby, and version switching.

### Accounts and integrations
- Sign in with your Google account for your library, mixes and recommendations.
- Spotify playlists and Liked Songs through the bundled extension.
- Discord Rich Presence with track, artist, album and progress.
- Listen Together parties with queue and playback sync.
- Last.fm, ListenBrainz and Resonance scrobbling.

### Desktop experience
- Frosted sidebar, liquid-glass controls and artist-tinted pages.
- Word-synced lyrics in a side panel or full-screen player.
- Animated artwork and full-screen music videos.
- System tray / menu bar player with its own popup.
- Windows taskbar controls, keyboard shortcuts and media keys.
- Light and dark themes, dark by default.

## Development

Requirements: Node 22 and pnpm `12.11.2`.

```bash
export PATH=/opt/homebrew/opt/node@22/bin:$PATH
pnpm install --frozen-lockfile
pnpm typecheck
pnpm test
VITE_PARTY_SERVER_URL=https://chordly-party.thevibehosting.com pnpm build
```

`pnpm build` without `VITE_PARTY_SERVER_URL` is expected to fail. See [`desktop/README.md`](desktop/README.md) for Electron development, packaging and signing details.

## Project

- Repository: [Callmerev95/Chordly-Desktop](https://github.com/Callmerev95/Chordly-Desktop)
- Architecture and provenance: [`docs/adr/0001-desktop-fork.md`](docs/adr/0001-desktop-fork.md)

## Disclaimer

Chordly is an independent, community-driven third-party audio player and client.

* **No Media Hosting:** Chordly does not host, upload, or store copyrighted music files. It streams through public or user-authenticated APIs, or plays files you have downloaded.
* **Fair Use & API Usage:** Use the software in compliance with your local copyright laws and the terms of service of the services you use.
* **No Ad-Blocking Guarantee:** Chordly does not guarantee permanent bypasses or modifications to third-party platform conditions.
* **Copyleft:** Chordly is free software under the GPLv3. Any distribution must include the Corresponding Source under the same license.

## License

This project is licensed under the **GNU General Public License v3.0 (GPLv3)**. See [`LICENSE`](LICENSE) for details. Third-party and upstream attribution is retained in the repository, including [`app/src/playback/automix/NOTICE.md`](app/src/playback/automix/NOTICE.md) and the ADR above.
