// Copyright 2018, 2025 Google LLC
// Copyright 2026 caotin
// SPDX-License-Identifier: Apache-2.0
//
// Adapted from Google's Picture-in-Picture extension and modified. See NOTICE.

// Icon click / Alt+P → toggle PiP in the tab. Context menu → auto PiP setting.

importScripts('/src/pick.js'); // rankVideos

// Asks every frame whether it has the PiP video and what its best candidate is.
// Using executeScript (like Google's extension) passes the click's user
// activation to the frames, which requestPictureInPicture() needs.
// injectImmediately: don't wait for slow iframes (ads) to finish loading.
async function frameStates(tabId) {
  const results = await chrome.scripting.executeScript({
    target: { tabId, allFrames: true },
    injectImmediately: true,
    func: () => (typeof pipState === 'function' ? pipState() : 'missing'),
  });
  return results.filter((r) => r.result);
}

// Exactly one frame is toggled: frames can't see each other's PiP state, so
// toggling all at once could switch PiP to another frame's video instead of
// closing it.
function chooseFrame(states) {
  const active = states.find((s) => s.result.inPip);
  if (active) return active.frameId;
  const best = rankVideos(
    states.filter((s) => s.result.info).map((s) => ({ ...s.result.info, el: s.frameId }))
  );
  return best && best.el;
}

chrome.action.onClicked.addListener(async (tab) => {
  if (!tab.id) return;
  try {
    let states = await frameStates(tab.id);
    const missing = states.filter((s) => s.result === 'missing').map((s) => s.frameId);
    if (missing.length) {
      // Tab was open before the extension was installed/updated: inject, then retry.
      await chrome.scripting.executeScript({
        target: { tabId: tab.id, frameIds: missing },
        injectImmediately: true,
        files: ['src/pick.js', 'src/content.js'],
      });
      states = await frameStates(tab.id);
    }
    const frameId = chooseFrame(states);
    if (frameId === undefined) return;
    await chrome.scripting.executeScript({
      target: { tabId: tab.id, frameIds: [frameId] },
      injectImmediately: true,
      func: () => { togglePip(); },
    });
  } catch (e) {
    console.debug('PiP toggle failed', e); // chrome:// pages, Web Store...
  }
});

// Registered on demand instead of in the manifest, so that src/autoPip.js can set
// its handler at once, without waiting to read the setting.
async function registerAutoPip(autoPip) {
  const ids = ['autoPip'];
  const registered = (await chrome.scripting.getRegisteredContentScripts({ ids })).length > 0;
  if (autoPip && !registered) {
    await chrome.scripting.registerContentScripts([{
      id: 'autoPip',
      js: ['src/autoPip.js'],
      matches: ['<all_urls>'],
      allFrames: true,
      matchOriginAsFallback: true,
      runAt: 'document_start',
    }]);
  } else if (!autoPip && registered) {
    await chrome.scripting.unregisterContentScripts({ ids });
  }
}

async function applyAutoPip(autoPip) {
  await registerAutoPip(autoPip);
  await chrome.action.setBadgeBackgroundColor({ color: '#1877F2' });
  await chrome.action.setBadgeText({ text: autoPip ? '★' : '' });
  await chrome.action.setTitle({
    title: `Picture-in-Picture (Alt+P) — automatic mode ${autoPip ? 'on' : 'off'}`,
  });
}

chrome.runtime.onInstalled.addListener(async () => {
  const { autoPip } = await chrome.storage.local.get({ autoPip: true });
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: 'autoPip',
      contexts: ['action'],
      title: 'Automatic Picture-in-Picture when switching tabs',
      type: 'checkbox',
      checked: autoPip,
    });
  });
  applyAutoPip(autoPip);
});

chrome.runtime.onStartup.addListener(async () => {
  const { autoPip } = await chrome.storage.local.get({ autoPip: true });
  applyAutoPip(autoPip);
});

chrome.contextMenus.onClicked.addListener(({ menuItemId, checked }) => {
  if (menuItemId !== 'autoPip') return;
  chrome.storage.local.set({ autoPip: checked });
  applyAutoPip(checked);
});
