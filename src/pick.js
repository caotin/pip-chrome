// Chooses which <video> the user is actually watching.
// Loaded as a content script (globals), by the service worker (importScripts)
// and by Node tests (module.exports).

/**
 * @param {{el:any, playing:boolean, audible?:boolean, visibleArea:number, area:number, ready:boolean}[]} infos
 * @returns the best info, or undefined
 */
function rankVideos(infos) {
  return infos
    .filter((i) => i.ready)
    .sort(
      (a, b) =>
        Number(b.playing) - Number(a.playing) ||
        // Muted videos playing next to an audible one are usually ads/backgrounds.
        Number(!!b.audible) - Number(!!a.audible) ||
        b.visibleArea - a.visibleArea ||
        b.area - a.area
    )[0];
}

function videoInfo(video) {
  const r = video.getBoundingClientRect();
  const w = Math.max(0, Math.min(r.right, innerWidth) - Math.max(r.left, 0));
  const h = Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0));
  const playing = !video.paused && !video.ended && video.currentTime > 0;
  return {
    el: video,
    ready: video.readyState > 0,
    playing,
    audible: playing && !video.muted && video.volume > 0,
    visibleArea: w * h,
    area: r.width * r.height,
  };
}

// Every <video> in the document, including those in open shadow roots (Reddit...).
// Walks the whole page, so only call it on user actions, not on pointer moves.
function allVideos(root) {
  const found = Array.from(root.querySelectorAll('video'));
  for (const el of root.querySelectorAll('*')) {
    if (el.shadowRoot) found.push(...allVideos(el.shadowRoot));
  }
  return found;
}

function pickVideo(doc = document) {
  const best = rankVideos(allVideos(doc).map(videoInfo));
  return best && best.el;
}

// Follow mode (move PiP to the next video) only where swapping videos means
// "next item" (Reels, Stories, Shorts, TikTok). In a feed or Watch, a new video
// starting while the PiP one pauses is just autoplay from scrolling.
var FOLLOW_RULES = [
  [/(^|\.)facebook\.com$/, /^\/(reel|reels|stories)(\/|$)/],
  [/(^|\.)instagram\.com$/, /^\/(reel|reels|stories)(\/|$)/],
  [/(^|\.)youtube\.com$/, /^\/shorts(\/|$)/],
  [/(^|\.)tiktok\.com$/, /^\/($|foryou|following|[^/]+\/video\/)/],
];

function followAllowed(hostname, pathname) {
  return FOLLOW_RULES.some(function (rule) {
    return rule[0].test(hostname) && rule[1].test(pathname);
  });
}

// Fallback hit-test for videos that elementsFromPoint can't see
// (e.g. pointer-events:none under an overlay). items: [{el, rect}].
function videoAtPoint(items, x, y, minW, minH) {
  var hits = items.filter(function (i) {
    var r = i.rect;
    return (
      r.width >= minW && r.height >= minH &&
      x >= r.left && x <= r.right && y >= r.top && y <= r.bottom
    );
  });
  hits.sort(function (a, b) {
    return b.rect.width * b.rect.height - a.rect.width * a.rect.height;
  });
  return hits[0] && hits[0].el;
}

if (typeof module !== 'undefined') {
  module.exports = { rankVideos, videoInfo, pickVideo, followAllowed, videoAtPoint, allVideos };
}
