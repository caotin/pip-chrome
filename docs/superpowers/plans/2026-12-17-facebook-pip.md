# Facebook PiP Extension Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Chrome MV3 extension that toggles native Picture-in-Picture for the Facebook video the user is actually watching.

**Architecture:** A static content script on facebook.com holds all logic (pick video, toggle, follow, hover button, auto PiP). The service worker only forwards icon/Alt+P to the tab and manages the auto-PiP setting. Video ranking is a pure function so it can be unit-tested in Node.

**Tech Stack:** Plain JS (no build), Chrome MV3, `node --test` for unit tests.

**Spec:** `docs/superpowers/specs/2026-12-17-facebook-pip-design.md`

## Global Constraints
- Host scope: `https://*.facebook.com/*` only. Permissions: `scripting`, `storage`, `contextMenus`.
- Command `_execute_action` suggested key `Alt+P` on all platforms.
- Auto PiP setting key `autoPip` in `chrome.storage.local`, default `true`.
- Never move/clone Facebook's video elements.
- Project is not a git repo; no commits unless the user asks.

## Review Focus
1. Feed with several preloaded paused videos and one playing → the playing one is picked (Task 1 test).
2. No video playing, one paused video mostly in viewport and a bigger one off-screen → the visible one is picked (Task 1 test).
3. Video with `disablePictureInPicture` → still PiPs (attribute removed) (Task 2 manual check).
4. Reels: swipe to next reel while PiP open → PiP follows new reel instead of closing (Task 2 manual check).
5. Video inside an iframe / page with no videos → no error thrown, nothing happens (Task 1 test for empty list; Task 2 manual check).

---

### Task 1: Video ranking

**Files:**
- Create: `src/pick.js`
- Test: `tests/pick.test.js`

**Interfaces:**
- Produces: `rankVideos(infos) -> info|undefined` where `info = { el, playing: boolean, visibleArea: number, area: number, ready: boolean }`. Also `videoInfo(video: HTMLVideoElement) -> info` (browser only) and `pickVideo(doc=document) -> HTMLVideoElement|undefined`. Exposed as globals in the browser and via `module.exports` in Node (`if (typeof module !== 'undefined')`).

- [ ] **Step 1: Write failing tests** — `rankVideos([])` is `undefined`; not-ready videos are ignored; a playing small video beats a paused large one; among non-playing, larger `visibleArea` wins over larger `area`; ties on visibleArea fall back to `area`.
- [ ] **Step 2:** Run `node --test tests/` → FAIL (module missing).
- [ ] **Step 3:** Implement `rankVideos` (filter `ready`, sort by `playing` desc, `visibleArea` desc, `area` desc). `videoInfo` computes `visibleArea` from `getBoundingClientRect()` clipped to `innerWidth/innerHeight`; `ready = readyState > 0`; `playing = !paused && !ended && currentTime > 0`.
- [ ] **Step 4:** Run `node --test tests/` → all PASS.

### Task 2: Extension shell, toggle, follow mode, auto PiP

**Files:**
- Create: `manifest.json`, `src/background.js`, `src/content.js`, `icons/icon{16,48,128}.png`

**Interfaces:**
- Consumes: `pickVideo`, `videoInfo` from Task 1 (`src/pick.js` listed before `src/content.js` in `content_scripts.js`).
- Produces: content script handles `chrome.runtime.onMessage` `{type: 'toggle'}`; global `togglePip(video?)` used by Task 3.

- [ ] **Step 1:** `manifest.json` — MV3, content script `src/pick.js`+`src/content.js`, `all_frames: true`, `run_at: document_idle`, matches facebook.com; background service worker; command Alt+P; icons.
- [ ] **Step 2:** `background.js` — `action.onClicked` sends `{type:'toggle'}` to the tab (all frames via `chrome.tabs.sendMessage`; on error inject files with `scripting.executeScript` then resend). `onInstalled`/`onStartup` create the `autoPip` checkbox context menu on the action, set badge `★` when on; `contextMenus.onClicked` stores the value.
- [ ] **Step 3:** `content.js` — `togglePip(video?)`: exit if `document.pictureInPictureElement`; else `video ??= pickVideo()`, remove `disablePictureInPicture`, `requestPictureInPicture()`, catch and `console.debug` errors. Only the frame that actually has a candidate acts (top frame ignores if none).
- [ ] **Step 4:** Follow mode — document-level capture `play` listener: if a PiP element exists in this document and the playing video ≠ it and is visible (`visibleArea > 0`), call `requestPictureInPicture()` on the new one.
- [ ] **Step 5:** Auto PiP — read `autoPip` from storage (and `storage.onChanged`); when on, `navigator.mediaSession.setActionHandler('enterpictureinpicture', …)` PiPs `pickVideo()`; when off, set handler to `null`.
- [ ] **Step 6: Manual verify** in Chrome (Load unpacked): feed video, Watch, Reels, a post with `disablePictureInPicture`; Alt+P toggles; swipe reels while PiP open → follows; switch tab with auto on → PiP opens; no console errors on a page without video. `node --test tests/` still passes.

### Task 3: Hover PiP button

**Files:**
- Modify: `src/content.js`

**Interfaces:**
- Consumes: `togglePip(video)` from Task 2.

- [ ] **Step 1:** One shared fixed-position button (shadow DOM host to avoid Facebook CSS), top-right of the hovered video, shown on `pointerover` of a video (or its container — Facebook overlays divs, so locate the video under the pointer via `document.elementsFromPoint`), hidden ~1.5 s after pointer leaves; repositioned on scroll/resize.
- [ ] **Step 2:** Click → `stopPropagation` + `preventDefault` (so Facebook doesn't open the post), `togglePip(thatVideo)`.
- [ ] **Step 3: Manual verify** — hover feed video and Reel, button appears in the right spot, click PiPs that exact video (not another), click doesn't navigate.
