// Copyright 2018, 2025 Google LLC
// Copyright 2026 caotin
// SPDX-License-Identifier: Apache-2.0
//
// Adapted from Google's Picture-in-Picture extension and modified. See NOTICE.

// PiP content script, runs in every frame. Needs src/pick.js loaded first.
// Only `var`/function declarations at top level so a re-injection doesn't throw.

// Skip XML/SVG documents: no videos there, and createElement works differently.
if (!self.__fbPipLoaded && document instanceof HTMLDocument) {
  self.__fbPipLoaded = true;
  fbPipInit();
}

function fbPipLog(e) {
  console.debug('[fb-pip]', e);
}

function enterPip(video) {
  // Facebook and others sometimes mark videos with disablePictureInPicture.
  video.disablePictureInPicture = false;
  video.removeAttribute('disablepictureinpicture');
  return video.requestPictureInPicture().catch(fbPipLog);
}

// document.pictureInPictureElement returns the shadow host when the video is
// inside a shadow root, so dig down to the real <video>.
function pipVideo() {
  var el = document.pictureInPictureElement;
  while (el && el.shadowRoot && el.shadowRoot.pictureInPictureElement) {
    el = el.shadowRoot.pictureInPictureElement;
  }
  return el;
}

// Reported to the service worker so it can choose which frame to toggle.
function pipState() {
  var v = pickVideo();
  var info = v ? videoInfo(v) : null;
  if (info) delete info.el; // not serializable
  return { inPip: !!pipVideo(), info: info };
}

// No argument: toggle for the video the user is watching.
// With a video: exit if it's the PiP one, otherwise put that video in PiP.
function togglePip(video) {
  var current = pipVideo();
  if (current && (!video || video === current)) {
    return document.exitPictureInPicture().catch(fbPipLog);
  }
  video = video || pickVideo();
  if (video) return enterPip(video);
}

function fbPipInit() {
  // --- Follow mode -------------------------------------------------------
  // When the PiP video stops and another visible video starts at about the
  // same time (Reels swipe, Facebook swapping the player), move PiP to it.
  // Requiring both events within WINDOW keeps PiP from jumping to some feed
  // video that was already autoplaying when the user paused in the PiP window.
  var WINDOW = 2000;
  var lastPipStop = 0;
  var playedAt = new WeakMap();

  function maybeFollow() {
    var cur = pipVideo();
    if (!cur || (cur.isConnected && !cur.paused && !cur.ended)) return;
    if (!followAllowed(location.hostname, location.pathname)) return;
    var now = Date.now();
    if (now - lastPipStop > WINDOW && cur.isConnected) return;
    var next = Array.from(document.querySelectorAll('video')).find(function (v) {
      return (
        v !== cur &&
        !v.paused &&
        !v.ended &&
        now - (playedAt.get(v) || 0) < WINDOW &&
        videoInfo(v).visibleArea > 0
      );
    });
    if (next) enterPip(next);
  }

  document.addEventListener(
    'play',
    function (e) {
      if (!(e.target instanceof HTMLVideoElement)) return;
      playedAt.set(e.target, Date.now());
      setTimeout(maybeFollow, 300);
    },
    true
  );
  ['pause', 'ended'].forEach(function (type) {
    document.addEventListener(
      type,
      function (e) {
        if (e.target !== document.pictureInPictureElement) return;
        lastPipStop = Date.now();
        setTimeout(maybeFollow, 300);
      },
      true
    );
  });

  // --- Auto PiP when switching tabs -------------------------------------
  var autoPipSet = false;
  function setAutoPip(on) {
    // Never clear a handler we didn't set: the site may have its own (Meet...).
    if (!on && !autoPipSet) return;
    autoPipSet = on;
    try {
      navigator.mediaSession.setActionHandler(
        'enterpictureinpicture',
        on
          ? function () {
              var v = pickVideo();
              if (v) enterPip(v);
            }
          : null
      );
    } catch (e) {
      fbPipLog(e); // action not supported in this Chrome version
    }
  }
  if (self.chrome && chrome.storage) {
    chrome.storage.local.get({ autoPip: true }, function (r) {
      setAutoPip(r.autoPip);
    });
    chrome.storage.onChanged.addListener(function (changes) {
      if (changes.autoPip) setAutoPip(changes.autoPip.newValue);
    });
  }

  setupHoverButton();
}

// --- Hover button ---------------------------------------------------------
// One shared button in a closed shadow root, outside the site's app root,
// so the site's CSS and click handlers never see it. Players cover videos
// with overlay divs, so the video under the pointer is found with
// elementsFromPoint instead of hover events on the video itself.
function setupHoverButton() {
  var MIN_W = 160, MIN_H = 90, HIDE_MS = 1500, SIZE = 36, INSET = 8;
  // YouTube has its own buttons in the top right corner (info card, share,
  // watch later): sit below them.
  var YOUTUBE = /(^|\.)youtube(-nocookie)?\.com$/.test(location.hostname);
  var TOP = YOUTUBE ? 56 : INSET;
  var host = document.createElement('div');
  host.style.cssText =
    'all:initial;position:fixed;z-index:2147483647;top:0;left:0;display:none;';
  var root = host.attachShadow({ mode: 'closed' });
  root.innerHTML =
    '<style>' +
    'button{all:initial;box-sizing:border-box;width:' + SIZE + 'px;height:' + SIZE + 'px;' +
    'display:flex;align-items:center;justify-content:center;cursor:pointer;border-radius:8px;' +
    'background:rgba(0,0,0,.6);color:#fff;transition:background .15s}' +
    'button:hover{background:#1877F2}' +
    'svg{width:22px;height:22px;fill:currentColor}' +
    '</style>' +
    '<button type="button" title="Picture-in-Picture" aria-label="Picture-in-Picture">' +
    '<svg viewBox="0 0 24 24"><path d="M19 11h-8v6h8v-6zm4 8V4.98C23 3.88 22.1 3 21 3H3c-1.1 0-2 .88-2 1.98V19c0 1.1.9 2 2 2h18c1.1 0 2-.9 2-2zm-2 .02H3V4.97h18v14.05z"/></svg>' +
    '</button>';
  var btn = root.querySelector('button');
  var target = null;
  var hideTimer = 0;
  var pending = false;
  var lastX = 0, lastY = 0;

  function usable(v) {
    if (!v.readyState) return false; // nothing loaded yet, PiP would be refused
    // Thumbnail previews on YouTube's lists: tiny, and full of their own buttons.
    return !(YOUTUBE && v.closest('ytd-video-preview, #video-preview'));
  }

  function videoAt(x, y) {
    if (innerWidth < MIN_W || innerHeight < MIN_H) return null;
    // Collect the document and every open shadow root under the pointer.
    var roots = [document];
    for (var n = 0; n < roots.length; n++) {
      var els = roots[n].elementsFromPoint(x, y);
      for (var i = 0; i < els.length; i++) {
        if (els[i] === host) return target; // pointer is on our button
        if (els[i] instanceof HTMLVideoElement) {
          var r = els[i].getBoundingClientRect();
          return r.width >= MIN_W && r.height >= MIN_H && usable(els[i]) ? els[i] : null;
        }
        var inner = els[i].shadowRoot;
        if (inner && roots.indexOf(inner) < 0) roots.push(inner);
      }
    }
    // Video not hit-testable (pointer-events:none under an overlay): use rects.
    var items = [];
    roots.forEach(function (root) {
      root.querySelectorAll('video').forEach(function (v) {
        if (usable(v) && v.checkVisibility({ opacityProperty: true, visibilityProperty: true })) {
          items.push({ el: v, rect: v.getBoundingClientRect() });
        }
      });
    });
    return videoAtPoint(items, x, y, MIN_W, MIN_H) || null;
  }

  function place() {
    if (!target || !target.isConnected) return hide();
    var r = target.getBoundingClientRect();
    host.style.left = Math.min(r.right, innerWidth) - SIZE - INSET + 'px';
    host.style.top = Math.max(r.top, 0) + TOP + 'px';
    btn.title = target === pipVideo()
      ? 'Exit Picture-in-Picture'
      : 'Picture-in-Picture';
  }

  function show(video) {
    clearTimeout(hideTimer);
    hideTimer = 0;
    target = video;
    // Added only when needed, so pages without video are left untouched.
    if (!host.isConnected) document.documentElement.appendChild(host);
    host.style.display = 'block';
    place();
  }

  function hide() {
    clearTimeout(hideTimer);
    hideTimer = 0;
    target = null;
    host.style.display = 'none';
  }

  function scheduleHide() {
    if (!hideTimer && target) hideTimer = setTimeout(hide, HIDE_MS);
  }

  function check() {
    pending = false;
    var v = videoAt(lastX, lastY);
    if (v) show(v);
    else scheduleHide();
  }

  document.addEventListener(
    'pointermove',
    function (e) {
      lastX = e.clientX;
      lastY = e.clientY;
      if (!pending) {
        pending = true;
        requestAnimationFrame(check);
      }
    },
    { capture: true, passive: true }
  );
  document.addEventListener('mouseout', function (e) {
    // Pointer left the window, or went into an iframe (no more events for us).
    if (!e.relatedTarget || e.relatedTarget instanceof HTMLIFrameElement) scheduleHide();
  }, true);
  addEventListener('scroll', function () {
    if (target) place();
  }, { capture: true, passive: true });
  addEventListener('resize', function () {
    if (target) place();
  });

  ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'dblclick'].forEach(function (type) {
    btn.addEventListener(type, function (e) {
      e.preventDefault();
      e.stopPropagation();
    });
  });
  btn.addEventListener('click', function (e) {
    e.preventDefault();
    e.stopPropagation();
    if (!target) return;
    var p = togglePip(target);
    if (p) p.then(place);
  });
}
