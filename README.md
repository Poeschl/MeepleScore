# MeepleScore

MeepleScore is a web page that replaces pen and paper for keeping score at your board and card game nights. Your players and matches stay on your own device, and you do not need an account.

## Main Features

- Keep score for any board or card game
- Give or take points by dragging a colored dot around a circle, or with the keyboard
- See everyone's points at a glance while playing
- Choose how a game is won and see who is in the lead
- Choose seats and colors for your players, and reuse the settings of games you played before
- Undo mistakes and look back at every change of points
- Browse past matches and start a rematch with the same players
- Save your data to a file and load it again
- Play without an internet connection after your first visit
- Use it on your phone, tablet, or computer, in German or English

## Development

Requires Node.js 24 or newer and npm 10 or newer.

- `npm ci` installs the dependencies
- `npm run dev` starts the development server; the service worker runs without offline caching and reports the version `dev`
- `npm run build` type checks and builds the web page into `dist/`
- `npm run preview` serves the build with the service worker; the version is shown on the start page
- `npm run lint`, `npm run typecheck` and `npm run test` run the checks

## Releases

The version comes from git tags without a `v` prefix, for example `1.0.0`. Publishing a GitHub release with a new tag sets the version in `package.json`, deploys that version to GitHub Pages at `https://meeplescore.poeschl.xyz`, and prepares the next `-dev` version on `main`. Pushes to `main` do not deploy. Release notes are drafted from the labels of merged pull requests.

## Documentation

- [Requirements](docs/requirements.md)

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE) for details.
