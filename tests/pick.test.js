const test = require('node:test');
const assert = require('node:assert/strict');
const { rankVideos } = require('../src/pick.js');

const v = (name, o) => ({ el: name, playing: false, visibleArea: 0, area: 0, ready: true, ...o });

test('empty list returns undefined', () => {
  assert.equal(rankVideos([]), undefined);
});

test('not-ready videos are ignored', () => {
  assert.equal(rankVideos([v('a', { ready: false, playing: true, area: 100 })]), undefined);
});

test('playing small video beats paused large one', () => {
  const r = rankVideos([
    v('big', { area: 10000, visibleArea: 10000 }),
    v('small', { playing: true, area: 100, visibleArea: 50 }),
  ]);
  assert.equal(r.el, 'small');
});

test('among non-playing, visible area beats total area', () => {
  const r = rankVideos([
    v('offscreen', { area: 50000, visibleArea: 0 }),
    v('onscreen', { area: 2000, visibleArea: 1500 }),
  ]);
  assert.equal(r.el, 'onscreen');
});

test('ties on visibleArea fall back to area', () => {
  const r = rankVideos([
    v('a', { area: 100, visibleArea: 0 }),
    v('b', { area: 900, visibleArea: 0 }),
  ]);
  assert.equal(r.el, 'b');
});

const { followAllowed, videoAtPoint } = require('../src/pick.js');

test('follow mode only on Reels/Stories, not feed or Watch', () => {
  const fb = (path) => followAllowed('www.facebook.com', path);
  assert.equal(fb('/reel/123'), true);
  assert.equal(fb('/reels/'), true);
  assert.equal(fb('/stories/456/abc'), true);
  assert.equal(fb('/'), false);
  assert.equal(fb('/watch/'), false);
  assert.equal(fb('/groups/1/posts/2'), false);
  assert.equal(fb('/reelsomething'), false);
});

test('follow mode on other sites', () => {
  assert.equal(followAllowed('www.youtube.com', '/shorts/abc'), true);
  assert.equal(followAllowed('www.youtube.com', '/watch'), false);
  assert.equal(followAllowed('www.instagram.com', '/reels/abc/'), true);
  assert.equal(followAllowed('www.tiktok.com', '/'), true);
  assert.equal(followAllowed('www.tiktok.com', '/@user/video/1'), true);
  assert.equal(followAllowed('www.tiktok.com', '/@user'), false);
  assert.equal(followAllowed('example.com', '/reel/1'), false);
  assert.equal(followAllowed('notfacebook.com', '/reel/1'), false);
});

test('audible playing video beats a larger muted one', () => {
  const r = rankVideos([
    v('ad', { playing: true, audible: false, visibleArea: 9000, area: 9000 }),
    v('main', { playing: true, audible: true, visibleArea: 4000, area: 4000 }),
  ]);
  assert.equal(r.el, 'main');
});

const rect = (left, top, width, height) => ({ left, top, width, height, right: left + width, bottom: top + height });

test('videoAtPoint finds video under an overlay by rect, largest wins', () => {
  const items = [
    { el: 'small', rect: rect(0, 0, 200, 120) },
    { el: 'big', rect: rect(0, 0, 640, 360) },
    { el: 'other', rect: rect(700, 0, 640, 360) },
  ];
  assert.equal(videoAtPoint(items, 100, 100, 160, 90), 'big');
  assert.equal(videoAtPoint(items, 800, 10, 160, 90), 'other');
  assert.equal(videoAtPoint(items, 650, 10, 160, 90), undefined);
});

test('videoAtPoint ignores videos smaller than the minimum', () => {
  const items = [{ el: 'thumb', rect: rect(0, 0, 100, 60) }];
  assert.equal(videoAtPoint(items, 10, 10, 160, 90), undefined);
});
