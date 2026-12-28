# Picture-in-Picture for Any Video

[![Tests](https://github.com/caotin/pip-chrome/actions/workflows/test.yml/badge.svg)](https://github.com/caotin/pip-chrome/actions/workflows/test.yml)
[![License](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)

A Chrome extension that plays the video you are watching in a floating window. It works on YouTube, Facebook, TikTok, Vimeo and other sites with HTML5 video, including videos embedded in iframes.

## Features

- **Picks the right video.** Prefers the video that is playing with sound, then the one most visible on screen.
- **One-key toggle.** Click the toolbar icon or press <kbd>Alt</kbd>+<kbd>P</kbd>.
- **Button on the video.** Hover over a video and click the button in its top-right corner to choose that exact video.
- **Automatic Picture-in-Picture.** Can open the floating window when you switch tabs.
- **Follows short videos.** On Reels, Stories, Shorts and TikTok, the floating window moves to the next video as you scroll.

## Installation

The extension is installed from source:

1. Clone the repository, or download it with **Code → Download ZIP** and unzip it.

   ```sh
   git clone https://github.com/caotin/pip-chrome.git
   ```

2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and select the project folder, the one containing `manifest.json` (`pip-chrome`, or `pip-chrome-main` if you downloaded the ZIP).
4. Reload any tabs that were already open.

To update, run `git pull` (or download the ZIP again and replace the folder's contents), then click the reload button on the extension's card in `chrome://extensions`.

> [!NOTE]
> Google's own Picture-in-Picture extension also uses <kbd>Alt</kbd>+<kbd>P</kbd>. If you have both, disable Google's or change a shortcut at `chrome://extensions/shortcuts`.

## Usage

| Action | Result |
| --- | --- |
| Click the toolbar icon or press <kbd>Alt</kbd>+<kbd>P</kbd> | Turns Picture-in-Picture on or off for the video you are watching |
| Hover over a video and click its button | Puts that video in the floating window; click again to exit |
| Right-click the toolbar icon → **Automatic Picture-in-Picture when switching tabs** | Turns automatic mode on or off (on by default; the icon shows ★ when on) |

### Good to know

- Chrome decides when automatic mode may run. The video usually has to be playing with sound, on a site you often watch or one you have allowed to enter Picture-in-Picture automatically in Chrome's site settings.
- Sites with their own automatic Picture-in-Picture keep it.
- If you turn automatic mode on, reload pages that were opened while it was off.
- In feeds and on regular video pages, the floating window stays on the video you chose.
- Extensions cannot run on `chrome://` pages or in the Chrome Web Store.

## Permissions and privacy

The extension makes no network requests and collects no data. Its only stored value is the automatic mode setting, which is kept locally in Chrome.

| Permission | Why it is needed |
| --- | --- |
| Access to all sites | To find videos and show the button on any site |
| `scripting` | To turn Picture-in-Picture on or off in the current tab |
| `storage` | To remember the automatic mode setting |
| `contextMenus` | To add the automatic mode option to the icon's right-click menu |

## Development

The extension is plain JavaScript (Manifest V3) with no dependencies or build step. The tests need [Node.js](https://nodejs.org):

```sh
node --test tests/*.test.js
```

| Path | Purpose |
| --- | --- |
| `manifest.json` | Extension manifest |
| `src/background.js` | Toolbar icon, shortcut and right-click menu |
| `src/autoPip.js` | Automatic mode |
| `src/content.js` | Picture-in-Picture, follow mode and the hover button |
| `src/pick.js` | Rules for choosing a video |
| `tests/` | Unit tests |
| `docs/` | Original design notes |

## Contributing

Bug reports and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) for the conventions and [CHANGELOG.md](CHANGELOG.md) for the release history.

## License

Licensed under the [Apache License 2.0](LICENSE). Parts are adapted from Google's [Picture-in-Picture Chrome extension](https://github.com/GoogleChromeLabs/picture-in-picture-chrome-extension); see [NOTICE](NOTICE).

This is an independent project. It is not affiliated with or endorsed by Google or any site mentioned above.
