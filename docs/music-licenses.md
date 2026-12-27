# Background Music Licence Proof Ledger

> **LAUNCH BLOCKER — ACTION REQUIRED BEFORE PRODUCTION**
> All 5 background music tracks currently in `public/sounds/` exceed the **1.5 MB mobile budget** (ranging from **2.52 MiB / 2.64 MB** to **64.02 MiB / 67.13 MB**).
> Before launch, every track **must** be replaced with a verified royalty-free track (or compressed from a cleared master) at **<= 1.5 MB** (recommended: 64–96 kbps AAC/MP3, 60–90 second seamless loop) and have its licence proof filled in below.

## Target Spec

- **Max file size:** `<= 1.5 MB` (1,572,864 bytes) per track
- **Recommended format:** MP3 (64–96 kbps CBR/VBR) or AAC/M4A (64 kbps)
- **Recommended length:** 60–90s seamless loop (`<audio loop preload="none">`)
- **Playback volume:** `0.35` (configured in `components/templates/common/BackgroundMusic.js`)
- **Licensing rule:** Written proof / receipt or direct licence URL allowing commercial web distribution and background playback in paid digital greeting cards.

## Track Ledger

| Track ID | File Path | Used In Template(s) | Current Size (Bytes) | Current Size (MiB) | Budget Status | Source URL | Artist / Composer | Licence Type | Commercial Use? | Licence Proof / Receipt | Verified By / Date |
| :--- | :--- | :--- | ---: | ---: | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `birthday-joy` | `public/sounds/birthday-joy.mp3` | `birthday` (default) | 2,637,293 | 2.52 MiB (2.64 MB) | ❌ **OVER BUDGET (>1.5 MB)** | _TODO: Chandan to fill_ | _TODO_ | _TODO_ | _TODO (Yes/No)_ | _TODO: receipt / link / file_ | _TODO_ |
| `romantic-piano` | `public/sounds/romantic-piano.mp3` | `proposal` (default), `anniversary` (default), `emotional-apology` | 47,812,614 | 45.60 MiB (47.81 MB) | ❌ **OVER BUDGET (>1.5 MB)** | _TODO: Chandan to fill_ | _TODO_ | _TODO_ | _TODO (Yes/No)_ | _TODO: receipt / link / file_ | _TODO_ |
| `lofi-sunset` | `public/sounds/lofi-sunset.mp3` | `birthday`, `anniversary`, `i-miss-you` | 67,134,840 | 64.02 MiB (67.13 MB) | ❌ **OVER BUDGET (>1.5 MB)** | _TODO: Chandan to fill_ | _TODO_ | _TODO_ | _TODO (Yes/No)_ | _TODO: receipt / link / file_ | _TODO_ |
| `celestial-ambient` | `public/sounds/celestial-ambient.mp3` | `i-miss-you` (default), all templates | 8,977,291 | 8.56 MiB (8.98 MB) | ❌ **OVER BUDGET (>1.5 MB)** | _TODO: Chandan to fill_ | _TODO_ | _TODO_ | _TODO (Yes/No)_ | _TODO: receipt / link / file_ | _TODO_ |
| `sincere-acoustic` | `public/sounds/sincere-acoustic.mp3` | `emotional-apology` (default), `proposal`, `i-miss-you` | 8,307,097 | 7.92 MiB (8.31 MB) | ❌ **OVER BUDGET (>1.5 MB)** | _TODO: Chandan to fill_ | _TODO_ | _TODO_ | _TODO (Yes/No)_ | _TODO: receipt / link / file_ | _TODO_ |

*Sizes measured from `d:\Coding Files\data\lovelycrafts.in\public\sounds\` on 2026-12-27.*

## Recommended Compression Command (Once Master Is Cleared)

Trim to a clean 90s loop and encode at 64 kbps mono/stereo MP3 (~0.7 MB):

```bash
ffmpeg -i input.mp3 -t 90 -ac 2 -b:a 64k -af "afade=t=in:st=0:d=1.5,afade=t=out:st=87:d=3" output.mp3
```

Verify final file size is `<= 1,572,864` bytes before committing.

## Pre-Launch Checklist

- [ ] `birthday-joy.mp3` replaced/compressed to `<= 1.5 MB` with licence proof filled in
- [ ] `romantic-piano.mp3` replaced/compressed to `<= 1.5 MB` with licence proof filled in
- [ ] `lofi-sunset.mp3` replaced/compressed to `<= 1.5 MB` with licence proof filled in
- [ ] `celestial-ambient.mp3` replaced/compressed to `<= 1.5 MB` with licence proof filled in
- [ ] `sincere-acoustic.mp3` replaced/compressed to `<= 1.5 MB` with licence proof filled in
- [ ] Tested envelope-tap playback & mute persistence on Android Chrome + iOS Safari
- [ ] Verified voice note pauses and resumes background music with zero overlap
