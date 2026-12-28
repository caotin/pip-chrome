# Contributing

Thanks for helping improve this extension.

## Reporting a bug

[Open an issue](https://github.com/caotin/pip-chrome/issues) with:

- your Chrome version and operating system
- the page URL, if it is public
- what you did, what you expected and what happened
- any `[fb-pip]` messages in the DevTools console (set the log level to include **Verbose**)

## Making a change

1. Fork the repository and create a branch from `main`, such as `fix/hover-button-position`.
2. Load the folder at `chrome://extensions` with **Load unpacked**. After each edit, reload the extension and then the page.
3. Run `node --test tests/*.test.js`.
4. Try the change in Chrome on at least one affected site.
5. Open a pull request that explains what changed, why, and how you tested it.

## Code conventions

- Use plain JavaScript, with no dependencies or build step.
- Write code, comments, UI text and documentation in English.
- Put logic that does not need a browser in `src/pick.js`, and cover it with tests.
- At the top level of content scripts, avoid `let`, `const` and `class`: the scripts can be injected twice, and redeclaring those names throws an error.
- Do not move or clone a site's video elements.
- Explain any new permission in the pull request and in the README.

## Commit messages

Follow [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/):

```text
<type>: <short summary in the imperative>
```

Common types are `feat`, `fix`, `docs`, `test`, `refactor`, `ci` and `chore`. For example: `fix: keep the button inside narrow videos`.

## Releases

Versions follow [Semantic Versioning](https://semver.org). For each release:

1. Update `version` in `manifest.json`.
2. Add an entry to `CHANGELOG.md`.
3. Once merged, tag the commit on `main`, such as `v1.2.0`.

## License

By contributing, you agree that your contributions are licensed under the [Apache License 2.0](LICENSE).
