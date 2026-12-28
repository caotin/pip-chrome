// Copyright 2018, 2025 Google LLC
// Copyright 2026 caotin
// SPDX-License-Identifier: Apache-2.0
//
// Adapted from Google's Picture-in-Picture extension and modified. See NOTICE.

// Automatic PiP when switching tabs. The service worker registers this script
// only while the setting is on. It runs at document_start, before the page's own
// scripts: the last handler set wins, so a site with its own (Meet...) keeps it.

function autoPipInit() {
  var on = true;
  // Turned off while the page is open: ignore the action instead of clearing the
  // handler, which could be the site's by now.
  chrome.storage.onChanged.addListener(function (changes) {
    if (changes.autoPip) on = changes.autoPip.newValue;
  });
  try {
    navigator.mediaSession.setActionHandler('enterpictureinpicture', function () {
      // pickVideo and enterPip come from pick.js and content.js, loaded later.
      if (!on || typeof pickVideo !== 'function' || typeof enterPip !== 'function') return;
      var v = pickVideo();
      if (v) enterPip(v);
    });
  } catch (e) {
    console.debug('[fb-pip]', e); // action not supported in this Chrome version
  }
}

autoPipInit();
