# Facebook PiP extension — design (short)

> **Update 2026-12-27 (v1.1.0):** scope widened at the user's request to every site with
> video (`<all_urls>`). This replaces the "facebook.com only" goals, non-goals and
> permission limits below.
>
> **Update 2026-12-28 (v1.1.2):** auto PiP moved from `content.js` to `autoPip.js`, which
> runs at document_start so that a site's own handler takes priority.

## Intent
A Chrome extension (MV3) that does what Google's "Picture-in-Picture Extension" does,
but reliably on facebook.com. The user wants to keep watching a Facebook video in a
floating window while doing other things / keep scrolling. Google's version often
fails on Facebook (picks the wrong video or none, PiP closes when Facebook unloads it).

## Goals
- Toolbar icon click and Alt+P toggle PiP for the video the user is actually watching.
- Hover button on Facebook videos to PiP that exact video.
- Auto PiP when switching tabs (mediaSession `enterpictureinpicture`), toggled via the
  icon's right-click menu, on by default — same as the original.
- When Facebook swaps videos (Reels scroll, feed autoplay) while PiP is open, follow the
  newly playing video instead of just closing.

## Non-goals
- Sites other than facebook.com.
- Custom PiP player UI, Document PiP window, Firefox support.

## Anti-goals
- Breaking Facebook's own player (no moving/cloning video elements).
- Asking for permissions beyond facebook.com.

## Approaches
1. **Fork Google's script, Facebook-only, smarter video picking + content script (picked).**
   Small, uses native `video.requestPictureInPicture()`; Chrome lets us switch the PiP
   video without a user gesture while a PiP window is already open.
2. Document Picture-in-Picture window with the video element moved in. Survives
   Facebook removing the element, but fights Facebook's player and breaks its controls.
3. Re-stream via canvas/captureStream into our own video. Heavy, loses audio sync, CPU cost.

## Design
- `manifest.json`: MV3, `host_permissions` facebook.com only, permissions
  `scripting`, `storage`, `contextMenus`; command `_execute_action` = Alt+P.
- `content.js` (static content script, all frames, document_idle on *.facebook.com):
  - `pickVideo()`: candidates = `video` with readyState > 0. Rank: playing
    (!paused && !ended) first, then visible area in viewport, then total size.
  - `togglePip(video?)`: if a PiP element exists → exit; else remove
    `disablePictureInPicture` and request PiP on the picked video.
  - Follow mode: while PiP is active, on any `play` event (capture phase) of another
    visible video, switch PiP to it. Also handle the original's ResizeObserver trick.
  - Hover button: small overlay button positioned over the hovered video; click →
    `togglePip(thatVideo)`. Re-positions on scroll/resize; hidden when not hovering.
  - Auto PiP: if setting on, register mediaSession `enterpictureinpicture` handler
    that PiPs `pickVideo()`.
- `background.js`: action click / Alt+P → message the tab's content script
  (fallback: `scripting.executeScript` if not injected yet). Context menu checkbox for
  auto PiP stored in `chrome.storage.local`, badge like the original.

## Left to the builder
Icon artwork, exact button styling, selectors/timing details.
