# AGENTS.md

## Project

MeepleScore is a web page for digitally recording game scores. Scores are stored locally on the device (no server, no account). The page documents points as one running total per player (negative values allowed). It has no concept of rounds. The win condition the user chooses only controls a visual winner highlight (FR-17); a match ends only through a user action (FR-20). At most one match is open: creating or reopening a match finishes the open one after confirmation (FR-05, FR-20). All device types enter points with a score ring (FR-12). All totals stay visible and rotate on tap (FR-14), and every score change is logged (FR-16). Deleting a saved player never changes existing matches (FR-03). Saved player names are unique, ignoring letter case (FR-01).

## Documentation rule

Whenever a change is made to the project, update this `AGENTS.md` and `README.md` automatically in the same change if the change affects them (features, setup, structure, conventions, license). Do not wait for a separate request.

Keep the `README.md` introduction to two sentences plus a list of the main features, both in non-technical language. Details belong in `docs/requirements.md`.

## Requirements

`docs/requirements.md` defines the scope and the requirements (`FR-*`, `NFR-*`). Read it before you implement a feature. Until the first commit of this document, IDs may be renumbered to keep the groups in order; afterwards IDs stay stable. Write answered open questions into the affected requirement. Keep a decision log (a Decisions table in that document) from the first commit of this document on. Record each decision that changes a requirement there, with its reason.

## Technical stack

Vue 3 and Vite single-page application in TypeScript. Bulma with a custom SCSS theme, Font Awesome icons, `vue-i18n` (German and English), `idb` for IndexedDB, `vite-plugin-pwa` service worker, Vitest tests with `fake-indexeddb` for the repository, ESLint. CI deploys the static build to GitHub Pages. The stack and its versions are listed in `docs/requirements.md` (section 5).

`package.json` overrides the `glob` version of `workbox-build`, because the version range it requests has known vulnerabilities. Remove the override when `workbox-build` requests a fixed version.

## Project structure

Same layout as the LANline frontend (`src/` with `__tests__`, `assets`, `config`, `views`, root `env.d.ts`):

- `src/main.ts`, `src/App.vue`: entry point and app shell.
- `src/views/StartView.vue`: app shell with the navigation. It opens the open match at start, otherwise the match history (FR-19). Screens are in `src/views/`: `HistoryView.vue` (the only place to create a new match, FR-05), `MatchSetup.vue` (also rematch, FR-21), `MatchView.vue` (score entry and match actions), `SettingsView.vue` (language, theme, data export and import, author links).
- `src/components/UpdateNotice.vue`: registers the service worker, offers a new version, and reloads only the tab where the user agreed.
- `src/config/`: setup modules: `i18n.ts` (`vue-i18n`), `locale.ts` (locale detection, FR-27), `preferences.ts` (stored language and theme, FR-27, FR-28), `theme.ts` (applies the theme and the player colors), `player-colors.ts` (color CSS variables), `database.ts` (IndexedDB through `idb`, stores `players` and `matches`), `logging.ts` (`loglevel` with a coloured prefix, same setup as LANline; use `log` from `loglevel` in components).
- `src/domain/`: pure rules without Vue or browser APIs, tested in `src/__tests__/`. `types.ts` (models), `validation.ts` (input limits and error codes), `scoring.ts` (totals, winner highlight, score ring math, rotation), `matches.ts` (match lifecycle and score changes), `transfer.ts` (export and validated import, FR-25/26), `history.ts` (sorting and filters), `colors.ts` (16 named player colors and contrast), `win-condition.ts`, `format.ts`.
- `src/services/`: `repository.ts` (one IndexedDB transaction per change), `app-store.ts` (serialized writes; state changes only after a successful write, NFR-11), `app-state.ts` (the app store and error keys), `navigation.ts`, `wake-lock.ts` (screen stays on during an open match, FR-18), `storage.ts` (persistent storage request, NFR-08), `download.ts`.
- `src/components/`: shared UI. `BaseDialog.vue` (native modal dialog), `ConfirmDialog.vue`, `ColorPicker.vue`, `ScoreRing.vue` (drag ring, also operated with arrow keys and Enter; more than 6 handles stand in a grid, FR-12), `PlayerTotal.vue` (score circle with animated rotation, FR-14), `ChangeListDialog.vue` (FR-16), `MatchSettingsDialog.vue` (FR-11, opened from the match history), `AppLogo.vue` (same drawing as `public/favicon.svg`), `AboutLinks.vue` (author and repository links, FR-29), and `UpdateNotice.vue`.
- `src/locales/`: German and English messages. Error messages are keyed by `ValidationError` codes.
- `src/service-worker/`: custom service worker (`sw.ts`, `injectManifest`). It precaches the build, serves `index.html` for navigation, and answers `GET_VERSION` with the app version. In a build it calls `skipWaiting()` only after the user agreed in `UpdateNotice.vue` (NFR-09). It runs in `npm run dev` too (`devOptions`), where the version shows as `dev` and a new worker replaces the old one at once. `sw-protocol.ts` holds the message types, `version.ts` is the page-side client.
- `src/__tests__/`: Vitest tests.
- `src/assets/main.scss`: Bulma with the custom theme variables. The accent colors (red `#981515`, teal `#448e8f`) come from LAN-Info-Page; the link color is a lighter red. The logo, `public/favicon.svg` and the theme color use the same red; the dot of the logo is turquoise `#40e0d0`. The PNG icons are exported from the SVG.
- `public/CNAME`: custom domain for GitHub Pages.
- `public/og-image.png`: link preview image (1200 x 630) with the logo and the tagline (FR-30). The Open Graph tags are static in `index.html`.
- `public/`: app icons. `favicon.svg` is the source; `favicon.ico`, `apple-touch-icon.png`, `pwa-*.png` and `maskable-icon-512x512.png` are exported from it. The manifest is defined in `vite.config.ts`.
- `.github/`: CI workflows, Release Drafter config (`release-drafter.yaml`), Dependabot.
- Root: `env.d.ts`, `vite.config.ts` (includes the Vitest config), `tsconfig.*.json` (app, service worker, node), `eslint.config.ts`.

## Versioning and releases

- The version comes from git tags without a `v` prefix (`1.0.0`). The release workflow writes the tag into `package.json` and tags the commit. Between releases `main` carries `X.Y.Z-dev`.
- `vite.config.ts` injects the `package.json` version into the service worker at build time. The page shows it. `npm run dev` shows `dev` instead.
- The web page is deployed to GitHub Pages at `https://meeplescore.poeschl.xyz` (custom domain, `public/CNAME`). The Vite `base` stays `/`.
- The CI pipelines follow the LAN-Info-Page setup: PR checks (lint, type check, tests, build, no merge commits) and the versioned release. Only a published GitHub release deploys to Pages, pushes to `main` do not. The deployment builds the release commit, not the tag's dev commit.
- Every workflow declares its `GITHUB_TOKEN` permissions (read-only or none at the top, write access per job), so the repository default can stay read-only.
- Workflows use `pull_request`, not `pull_request_target`, because GitHub blocks the latter in public repositories by default.
- Release Drafter builds the release notes from PR labels. Valid labels: `breaking-change`, `bugfix`, `documentation`, `enhancement`, `refactor`, `new-feature`, `maintenance`, `dependencies`.

## Conventions

- Commit messages use gitmoji (unicode, e.g. `📝 Add README`), not Conventional Commits.
- Player colors are the 16 names in `src/domain/colors.ts`. The UI shows the name with a colored dot, never the hex value. Text in a player color uses a variant that meets WCAG AA contrast in both themes (NFR-10).
- All artifacts (code, comments, tests, docs, commit messages) are written in English. The user interface supports German and English.
- License: MIT (see `LICENSE`).
- Editor folders (`.idea/`, `.vscode/`, `.vs-code/`, `.vs/`) and `.env` files are git-ignored. Never commit them.
