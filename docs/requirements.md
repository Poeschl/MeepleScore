# Requirements: MeepleScore

> **Priority Legend (MoSCoW):** 🔥 Must = required · ⭐ Should = important, workaround possible · 💡 Could = nice to have · 🚫 Won't = not in this release

## 1. Context & Goal

Players often record game scores on paper. MeepleScore replaces the paper with a web page. A user can record a complete match and find it again later on the same device.

**Terms**

- **Game:** A board game, a card game, or any other game with a name.
- **Match:** One played session of a game.
- **Player:** A person with a saved name.
- **User:** The person who operates the web page.
- **Open match:** The match that is not finished. The user can change its scores. At most one match is open at a time (FR-20).
- **Finished match:** A match that the user has finished (FR-20). Its scores are read-only.
- **Total:** The start score plus all points of a player in a match.
- **Winner highlight:** A visual mark on each player who currently meets the win condition (FR-17).

## 2. Scope

- **In Scope:** Saved players, match setup, score entry with a score ring, rotatable totals, score change list, winner highlight, match lifecycle (finish, reopen, rematch, delete), match history, data export and import, responsive layout, offline operation, German and English user interface, light and dark theme.
- **Out of Scope:** Leaderboard and statistics, player renaming (see FR-04), teams, player changes after match creation, rounds, result sharing, match notes and photos, timer, dice, legal notice page, user accounts, server storage, synchronization between devices.

## 3. Functional Requirements

### 3.1 Players

#### 🔥 FR-01: Add a Player [Must]

- **Description:** The user can add a player with a new name during match creation.
- **Acceptance Criteria:**
  - Given any saved data, then each saved player has a unique name. The comparison ignores letter case and spaces at the start and the end.
  - Given a player name, then the system removes spaces at the start and the end and accepts 1 to 30 characters.
  - Given a new name, when the user adds the player, then the system saves the player and selects the player for the match.
  - Given an empty name, when the user adds the player, then the system shows an error and saves no player.
  - Given a name that exists (ignoring letter case), when the user adds the player, then the system selects the saved player and creates no duplicate.

#### 🔥 FR-02: Select Saved Players [Must]

- **Description:** The user can select saved players for a new match.
- **Acceptance Criteria:**
  - Given saved players, when the user creates a match, then the system shows all saved players for selection.
  - Given a selected player, when the user selects players for the same match, then the system prevents a second selection of that player.
  - Given a match, then the system accepts 1 to 16 players.
  - Given a created match, then the system offers no function to add a player to the match or remove a player from it. This also applies to a reopened match (FR-20).

#### 🔥 FR-03: Delete a Saved Player [Must]

- **Description:** The user can delete a saved player. Existing matches do not change.
- **Acceptance Criteria:**
  - Given a saved player, when the user confirms the deletion, then the system removes the player from the player selection (FR-02).
  - Given a saved player, when the user cancels the deletion, then the system keeps the player.
  - Given a deleted player, then each existing match keeps the player name, color, scores, score changes, and winner highlight.
  - Given an open match with a deleted player, then the user can continue to record scores for that player.
  - Given a deleted name, when the user adds a player with that name (FR-01), then the system creates a new saved player and changes no existing match.
  - Given an export file, then each match contains the names of its players, including deleted players.

#### 🚫 FR-04: Rename a Saved Player [Won't]

- **Description:** The user can rename a saved player.
- **Acceptance Criteria:**
  - Given version 1, then the system shows no function to rename a saved player.

### 3.2 Match Setup

#### 🔥 FR-05: Create a Match [Must]

- **Description:** The user can create a match with a free-text game name, the selected players, and the settings of FR-06 to FR-09.
- **Acceptance Criteria:**
  - Given the match history, then it offers the function to create a match. The app navigation offers no such function.
  - Given a game name and at least one player, when the user creates the match, then the system opens the score entry.
  - Given a new match, when the system creates the match, then the system saves the current date and time as the match date and the match is open.
  - Given a game name, then the system removes spaces at the start and the end and accepts 1 to 60 characters.
  - Given an empty game name, when the user creates the match, then the system shows an error and creates no match.
  - Given no selected player, when the user creates the match, then the system shows an error and creates no match.
  - Given an open match, when the user confirms the creation of a new match, then the system finishes the open match (FR-20) and creates the new match.
  - Given an open match, when the user cancels the creation of a new match, then the open match does not change.

#### 🔥 FR-06: Set the Start Score [Must]

- **Description:** The user can set one start score for all players of a match.
- **Acceptance Criteria:**
  - Given a new match, then the default start score is 0.
  - Given a start score, when the system creates the match, then the total of each player is equal to the start score.
  - Given a start score, then the system accepts a positive integer, zero, or a negative integer.
  - Given a value that is not an integer, when the user creates the match, then the system shows an error and creates no match.
  - Given a created match, then the system does not offer a change of the start score.

#### 🔥 FR-07: Set the Win Condition [Must]

- **Description:** The user selects one win condition for each match. The condition controls only the winner highlight (FR-17). It never finishes the match.
- **Acceptance Criteria:**
  - Given a new match, when the user creates it, then the system offers the win conditions "Highest points", "Lowest points", "First to x points", and "None".
  - Given the condition "First to x points", then the system accepts a positive integer, zero, or a negative integer for x.
  - Given "First to x points" and a value for x that is not an integer or is equal to the start score, when the user saves the condition, then the system shows an error and keeps the previous condition.

#### 🔥 FR-08: Set the Player Order and Colors [Must]

- **Description:** The user can set the order and the color of each player during match creation.
- **Acceptance Criteria:**
  - Given selected players, when the user changes their order, then the handles on the ring (FR-12) use this order clockwise.
  - Given selected players, then the system assigns a color to each player automatically.
  - Given at most 16 players, then each player has a different color.
  - Given at most 16 players, when the user selects the color of a different player, then the system swaps the two colors.
  - Given a created match, then the system does not offer a change of the order or the colors.

#### 🔥 FR-09: Set the Points per Turn [Must]

- **Description:** The user selects how many points one full turn of the score ring (FR-12) adds or subtracts.
- **Acceptance Criteria:**
  - Given a new match, then the system offers 10, 50, and 100 points. The default is 10.
  - Given a selected value, then the system uses it for every full turn of every ring in that match.
  - Given a created match, then the user can change the value (FR-11).

#### ⭐ FR-10: Reuse Known Games [Should]

- **Description:** The user can select a known game and reuse its last settings.
- **Acceptance Criteria:**
  - Given saved matches, when the user enters a game name, then the system suggests the matching game names. The comparison ignores letter case.
  - Given a selected suggestion, then the system sets the win condition, start score, and points per turn from the newest match of that game.
  - Given settings from a known game, then the user can change each setting before the system creates the match.
  - Given a selected suggestion, then the system does not change the selected players.

#### 🔥 FR-11: Edit a Match [Must]

- **Description:** The user can change the settings of an open match.
- **Acceptance Criteria:**
  - Given an open match, then the user can change the game name, the match date, the win condition (FR-07), and the points per turn (FR-09).
  - Given the match history, then each open match offers the edit function. The score entry offers no edit function.
  - Given an open match, then the system offers no change of the start score, the players, their order, or their colors.
  - Given a finished match, then the user must reopen the match (FR-20) before a change.

### 3.3 Score Entry

#### 🔥 FR-12: Record Scores with the Score Ring [Must]

- **Description:** The user can add and subtract points by dragging a handle along a ring, on smartphones, tablets, and desktops, or with the keyboard.
- **Acceptance Criteria:**
  - Given a touch screen, a mouse, or a pen, then the user can drag a handle.
  - Given a handle, then the handle shows the first letter of its player name in the color of that player.
  - Given at most 6 players, when the score entry opens, then the system shows a ring with one colored handle for each player.
  - Given more than 6 players, when the score entry opens, then the system shows the colored handles in a grid without a ring.
  - Given more than 6 players, when the user taps a handle, then the system shows a ring with only the handle of that player.
  - Given a ring for one player, when the user taps outside the ring, then the system shows all handles again and changes no score.
  - Given the score entry, then the system shows the name and total of each player in the color of that player.
  - Given a handle on a ring, when the user drags it along the ring, then the system counts points directly, without an input dialog.
  - Given a handle, when the user drags it clockwise, then the system increases the pending change by the points per turn (FR-09) for each full turn.
  - Given a handle, when the user drags it counter-clockwise, then the system decreases the pending change by the points per turn (FR-09) for each full turn.
  - Given a partial turn, then the system counts whole points in proportion to the angle.
  - Given a drag of more than one full turn, then the system continues to count the points.
  - Given an active drag, then the system shows an arc and the signed pending change, and it dims the other players.
  - Given an active drag, when the user releases the handle, then the system adds the pending change to the total, saves it as one score change (FR-16), and shows all handles again.
  - Given a pending change of zero, when the user releases the handle, then the system saves no score change.
  - Given an active drag, when the browser cancels the drag, then the system changes no score.
  - Given a keyboard, then the user can move the focus to each handle.
  - Given a focused handle on a ring, when the user presses an arrow key, then the system changes the pending change by 1 point (right and up add, left and down subtract).
  - Given a pending change from the keyboard, when the user presses Enter, then the system saves it as one score change (FR-16).
  - Given a pending change from the keyboard, when the user presses Escape or moves the focus away, then the system changes no score.
  - Given more than 6 players, when the user presses Enter on a handle in the grid, then the system shows the ring of that player.

#### 🚫 FR-13: Record Scores with a Number Field [Won't]

- **Description:** The user can set the total of a player directly in a number field.
- **Acceptance Criteria:**
  - Given version 1, then the system offers no direct input of a total.

#### 🔥 FR-14: Show and Rotate Totals [Must]

- **Description:** The user can see the total of each player and rotate each total toward its player.
- **Acceptance Criteria:**
  - Given a match with at most 8 players and a viewport of at least 360 x 640 px, then the system shows all totals without scrolling.
  - Given a match with more than 8 players, then the user can reach each total by vertical scrolling.
  - Given an active drag on the score ring (FR-12), then all totals stay visible.
  - Given the score entry, then the system shows each player name and total in a circle in the color of that player.
  - Given a portrait orientation, then the totals are above the score ring. Given a landscape orientation, then the totals are left of the score ring.
  - Given a total, when the user taps its circle, then the system rotates the total and the player name 90 degrees clockwise with an animation, and it opens no dialog.
  - Given a total at 270 degrees, when the user taps it, then the system returns it to 0 degrees.
  - Given a rotated total, then the other totals keep their rotation.
  - Given a rotated total, when the user opens the match again, then the system shows the saved rotation.
  - Given a finished match, then the system shows all totals with their rotation and accepts no rotation change that affects the match data.

#### 🔥 FR-15: Undo a Score Change [Must]

- **Description:** The user can undo the newest score change of an open match.
- **Acceptance Criteria:**
  - Given a score change, when the user selects undo, then the system restores the previous total and removes the newest entry from the change list (FR-16).
  - Given more score changes, when the user selects undo again, then the system undoes the next newest score change.
  - Given no score change, then the undo function is disabled.
  - Given a finished match, then the undo function is disabled.

#### 🔥 FR-16: View the Score Changes [Must]

- **Description:** The user can view a list of all score changes of a match.
- **Acceptance Criteria:**
  - Given a score change by ring, then the system saves the player, the signed difference, the new total, and the time.
  - Given a match, when the user opens the change list, then the system shows all score changes with the newest first.
  - Given a match without score changes, when the user opens the change list, then the system shows a message that no change exists.
  - Given the change list, when the user closes it, then the system shows the previous view.

#### 🔥 FR-17: Show the Winner Highlight [Must]

- **Description:** The system marks the player or players who meet the win condition of the match (FR-07).
- **Acceptance Criteria:**
  - Given a match without score changes, then the system shows no winner highlight.
  - Given the condition "Highest points", then the system highlights the player with the highest total.
  - Given the condition "Lowest points", then the system highlights the player with the lowest total.
  - Given the condition "First to x points" and x above the start score, when one or more totals are equal to or higher than x, then the system highlights the player with the highest total.
  - Given the condition "First to x points" and x below the start score, when one or more totals are equal to or lower than x, then the system highlights the player with the lowest total.
  - Given the condition "First to x points", then the order of the score entries has no effect on the winner highlight.
  - Given the condition "First to x points", when no total reaches x, then the system shows no winner highlight.
  - Given two or more players with the same best total, then the system highlights each of these players as a tie.
  - Given the condition "None", then the system shows no winner highlight.
  - Given a changed score, then the system updates the winner highlight at once.
  - Given a met win condition, then the system keeps the match in its current state. The highlight never finishes the match (FR-20).

#### ⭐ FR-18: Keep the Screen Active [Should]

- **Description:** The system can keep the screen on during an open match.
- **Acceptance Criteria:**
  - Given a visible score entry of an open match, then the system prevents the automatic screen lock.
  - Given a different view or a finished match, then the system permits the automatic screen lock.
  - Given a browser without this function, then all other functions operate without an error.

### 3.4 Match Lifecycle

#### 🔥 FR-19: Open the Start View [Must]

- **Description:** The system shows the open match when the web page opens.
- **Acceptance Criteria:**
  - Given an open match, when the web page opens, then the system shows the score entry of that match.
  - Given a phone or tablet, then the score entry shows the logo and the title but no app navigation, so that the score ring or the handles fill the screen. A back button leads to the navigation.
  - Given no open match, when the web page opens, then the system shows the match history and a function to create a match.

#### 🔥 FR-20: Finish and Reopen a Match [Must]

- **Description:** The user can finish an open match and reopen a finished match.
- **Acceptance Criteria:**
  - Given an open match, when the user confirms the completion, then the system marks the match as finished.
  - Given any score or win condition, then the system never finishes a match automatically.
  - Given a finished match, then the system shows all totals and the winner highlight, and it accepts no score change.
  - Given a finished match, when the user reopens it, then the match is open and keeps all its data.
  - Given an open match, when the user confirms that a different match is reopened, then the system finishes the open match and opens the selected match.
  - Given an open match, when the user cancels the reopening of a different match, then no match changes.

#### ⭐ FR-21: Start a Rematch [Should]

- **Description:** The user can start a new match with the settings of a finished match.
- **Acceptance Criteria:**
  - Given a finished match, when the user starts a rematch, then the system opens the match creation with the same game name, players, player order, player colors, win condition, start score, and points per turn.
  - Given a rematch, then the user can change each setting before the system creates the match.
  - Given a deleted player in the finished match, when the user starts a rematch, then the system does not select that player and shows a message.
  - Given a rematch, then the finished match does not change.

#### 🔥 FR-22: View the Match History [Must]

- **Description:** The user can view all saved matches.
- **Acceptance Criteria:**
  - Given saved matches, when the user opens the history, then the system shows the newest match first.
  - Given a match in the history, then the system shows its game name, date, players, totals, and state (open or finished).
  - Given a finished match in the history, then the system shows its winner highlight.
  - Given an open match in the history, when the user opens the match, then the system shows the score entry.
  - Given an open match, when the user views a finished match, then the open match stays open.
  - Given no saved match, when the user opens the history, then the system shows a message that no match exists.

#### 🔥 FR-23: Delete a Match [Must]

- **Description:** The user can delete a saved match.
- **Acceptance Criteria:**
  - Given the match history, then each match offers the delete function. The score entry offers no delete function.
  - Given a saved match, when the user confirms the deletion, then the system removes the match.
  - Given a saved match, when the user cancels the deletion, then the system keeps the match.
  - Given the deletion of the open match, then no match is open afterwards.

#### ⭐ FR-24: Filter the Match History [Should]

- **Description:** The user can filter the match history by game and by player.
- **Acceptance Criteria:**
  - Given a selected game, then the history shows only matches of that game.
  - Given a selected player name, then the history shows only matches with that player name, including names of deleted players.
  - Given a selected game and a selected player name, then the history shows only matches that meet both filters.
  - Given no matching match, then the system shows a message and a function to clear the filters.

### 3.5 Data

#### 🔥 FR-25: Export Data [Must]

- **Description:** The user can export all players and matches to one JSON file.
- **Acceptance Criteria:**
  - Given the settings, then they offer the export and the import (FR-26).
  - Given saved data, when the user starts the export, then the browser downloads one JSON file with all players and matches.
  - Given an export file, then the file contains a format version.
  - Given an export file, then each match contains all its settings, its state, its player colors, its scores, and its list of score changes.
  - Given an export file, then the file contains no total rotations (FR-14), because rotation is a setting of this device.

#### 🔥 FR-26: Import Data [Must]

- **Description:** The user can import players and matches from an export file.
- **Acceptance Criteria:**
  - Given a valid file, when the user confirms the import, then the system replaces all saved data with the file data.
  - Given saved data, when the user selects a valid file, then the system shows a warning about the replacement before the import.
  - Given an invalid file, when the user selects the file, then the system shows an error and keeps all saved data.
  - Given a file with two saved players whose names are equal ignoring letter case and spaces at the start and the end, then the file is invalid.
  - Given a file with an older format version, then the system converts and imports the data.
  - Given a file with a newer or unknown format version, then the file is invalid.
  - Given a file with more than one open match, then the file is invalid.

### 3.6 Interface

#### 🔥 FR-27: Select the Language [Must]

- **Description:** The user can select German or English as the user interface language.
- **Acceptance Criteria:**
  - Given a first visit with a German browser language, when the web page opens, then the system shows German text.
  - Given a first visit with any other browser language, when the web page opens, then the system shows English text.
  - Given an open web page, when the user selects a language, then the system shows all interface text in that language.
  - Given a selected language, when the user opens the web page again, then the system uses the selected language.

#### ⭐ FR-28: Select the Theme [Should]

- **Description:** The user can select a light theme, a dark theme, or the theme of the device.
- **Acceptance Criteria:**
  - Given a first visit, then the system uses the theme of the device.
  - Given a selected theme, when the user opens the web page again, then the system uses the selected theme.

#### ⭐ FR-29: Show the Author Links [Should]

- **Description:** The settings show links to the author and to the source code.
- **Acceptance Criteria:**
  - Given the settings, then their end shows links to the website of the author, the Mastodon profile of the author, and the GitHub repository.
  - Given a link, when the user selects it, then it opens in a new tab.

#### ⭐ FR-30: Show a Link Preview [Should]

- **Description:** A shared link to the web page shows a preview in social media.
- **Acceptance Criteria:**
  - Given the address of the web page, when a service reads it without JavaScript, then it finds an English title, an English description, and a preview image of 1200 x 630 px.

## 4. Non-Functional Requirements (NFRs)

| ID | Category | Priority | Requirement & Measurable Target |
|----|----------|----------|---------------------------------|
| NFR-01 | Responsive layout | 🔥 Must | The system shows all functions without horizontal page scrolling at viewport widths from 360 px to 1920 px. |
| NFR-02 | Privacy | 🔥 Must | The system stores players and matches only in the browser. It sends no player or match data over the network. |
| NFR-03 | Persistence | 🔥 Must | The system keeps all saved scores after a page reload and a browser restart. |
| NFR-04 | Compatibility | ⭐ Should | All Must requirements pass in the latest two major versions of Chrome, Firefox, Safari, and Edge. |
| NFR-05 | Touch operation | ⭐ Should | Each interactive element has a touch target of at least 44 x 44 CSS px on devices with a touch screen. |
| NFR-06 | Offline operation | 🔥 Must | After one complete online visit, the web page opens and all functional requirements pass without a network connection. |
| NFR-07 | Deployment | ⭐ Should | CI deploys the static web page to GitHub Pages only when a versioned release is published. The deployed page loads without extra configuration and is served over HTTPS. |
| NFR-08 | Data retention | 🔥 Must | The system requests persistent storage from the browser when the user creates the first match, and again at each start while matches are saved. If the browser refuses at the first match, the system recommends the installation on the home screen and a regular export. |
| NFR-09 | Updates | 🔥 Must | A new version of the web page keeps all saved data. The system never reloads the page for an update without the consent of the user. |
| NFR-10 | Accessibility | ⭐ Should | All functions are operable with a keyboard. Text contrast meets WCAG 2.2 level AA in both themes. |
| NFR-11 | Storage errors | 🔥 Must | If the browser cannot save a change, the system shows an error and does not show the change as saved. |

## 5. Constraints, Assumptions & Dependencies

- **Constraints:** The browser can delete local data, for example when the user clears the site data. Safari can delete the data of a web page that the user does not visit for seven days of browser use, unless the web page is installed on the home screen. The export is the only backup.
- **Assumptions:**
  - One user operates the web page on one device at a time.
  - Scores are integers and can be negative.
  - A match can have one player, to support solo games.
- **Technical Constraints:** Versions are the latest stable releases as of 2027-01-01.
  - The web page is a single-page application built with Vue 3 `3.5.49` and Vite `8.4.6` in TypeScript `6.0.3`. It has no server-side code.
  - Styling uses Bulma `1.0.4` with a custom SCSS theme. Icons use Font Awesome: `@fortawesome/fontawesome-svg-core` `7.3.1`, `@fortawesome/free-solid-svg-icons` `7.3.1`, `@fortawesome/free-brands-svg-icons` `7.3.1`, `@fortawesome/vue-fontawesome` `3.3.3`.
  - A service worker (`vite-plugin-pwa` `2.0.0`) caches the build for offline operation (NFR-06).
  - Data is stored in IndexedDB through `idb` `8.0.4`.
  - All interface texts use `vue-i18n` `11.7.3` with German and English message files (FR-27).
  - Unit tests use Vitest `5.1.2`. The repository test uses `fake-indexeddb` `6.2.9` to run IndexedDB without a browser. Code is linted with ESLint `10.17.0`, `eslint-plugin-vue` `10.14.0`, and `typescript-eslint` `8.79.0`.
  - Build tooling: `@vitejs/plugin-vue` `6.1.2`, `vue-tsc` `3.4.5` for type checks, `sass` `2.3.0` for the SCSS theme, and `jiti` `2.7.0` to load `eslint.config.ts`.
  - Service worker: custom `injectManifest` worker built with `workbox-precaching` `7.4.1` and `workbox-routing` `7.4.1`. `@eslint/js` `10.0.1` provides the ESLint base rules.
  - CI deploys the static build to GitHub Pages with the official GitHub Pages actions (`actions/configure-pages`, `actions/upload-pages-artifact`, `actions/deploy-pages`) (NFR-07). GitHub Pages serves the site only over HTTPS.
  - Version choice: TypeScript `7.x` is not used because `typescript-eslint` `8.79.0` supports only TypeScript below `6.1.0`. Use the latest TypeScript `6.x` release until `typescript-eslint` supports `7.x`.
- **Dependencies:** A browser that supports IndexedDB, service workers, and the Web App Manifest. Offline operation requires delivery over HTTPS.

## 6. Open Questions

None.

## 7. Decisions

| Date | Decision | Reason |
|------|----------|--------|
| 2027-01-01 | Replace the nginx container image with GitHub Pages as the deployment target (NFR-07). | The web page is static and has no server-side code, so a container is not needed. GitHub Pages serves the build over HTTPS, which offline operation requires (NFR-06). |
| 2027-01-01 | Deploy to GitHub Pages only on a published versioned release, not on every push to `main`, at the custom domain `meeplescore.poeschl.xyz`. | Users should get tested, versioned builds. The custom domain is the public address of the web page. NFR-07 is updated to match. |
| 2027-01-01 | Add the tooling versions listed in section 5 (`vue-tsc`, `sass`, `jiti`, Workbox, `@eslint/js`) to the technical constraints. | The first implementation needs them to type check `.vue` files, compile SCSS, load the TypeScript ESLint config, and build the custom service worker. No requirement changes. |
| 2027-01-01 | Update `sass` to `2.3.0` (Dependabot #5), `actions/setup-node` to `v7` (Dependabot #3) and `release-drafter/release-drafter` to `v8.1.0` (Dependabot #2). Keep `typescript` at `6.0.3`; the TypeScript 7 update (Dependabot #4) stays open. | Sass 2 compiles the SCSS theme without changes, and lint, type check, tests and build pass. TypeScript 7 fails `npm ci`, because `typescript-eslint` `8.79.0` and `vue-tsc` require `typescript` below `6.1.0`. No requirement changes. |
| 2027-01-01 | Show player colors as 16 named colors with a colored dot instead of hex values. Text in a player color uses a contrast-safe variant for light and dark themes. | The user asked for readable color names. Contrast checks keep the names readable, as NFR-10 requires. No requirement changes. |
| 2027-01-01 | Remove the tagline below the title. | The user asked for it. No requirement changes. |
| 2027-01-01 | Accept import format version 1 only. The version check is the place for a future conversion. | No older format has been released, so FR-26 has no older version to convert yet. The conversion is added with the first format change. |
| 2027-01-01 | Add `fake-indexeddb` `6.2.9` as a dev dependency for the repository test. | The test runs the real IndexedDB code without a browser. No requirement changes. |
| 2027-01-01 | *Superseded by the removal of the number field (below).* Open the number field with an edit icon in the score circle, not with a tap on the player name (FR-12, FR-14). Show each total in a circle and animate its rotation. | The user saw the dialog by accident when tapping a total. |
| 2027-01-01 | Hide the app navigation in the score entry on phones and tablets, and remove the open indicator there (FR-19). | The user wants the score ring or the handles to dominate the screen. The match history still shows the state (FR-22). |
| 2027-01-01 | Offer the creation of a match on the match history only, not in the app navigation (FR-05). The rematch of a finished match stays (FR-21). | The user wants one place to create a new match. |
| 2027-01-01 | Offer edit and delete only on the match history (FR-11, FR-23). The top bar of the score entry has icons for back, undo, change list and finish. | The user wants a score entry with few buttons. |
| 2027-01-01 | Show one letter on each handle, and show more than 6 handles in a grid (FR-12). | The user wants larger, simpler handles. |
| 2027-01-01 | Remove the direct input of totals (FR-13, now Won't). Points are entered with the score ring only. | The user does not want direct editing. The score entry then cannot be operated with a keyboard, which limits NFR-10. The keyboard limit is superseded by the keyboard operation of the ring (below). |
| 2027-01-01 | Request persistent storage again at each start while matches are saved (NFR-08). | A browser that refuses at the first match can agree later, for example after the installation on the home screen. |
| 2027-01-01 | Offer the export and the import in the settings (FR-25, FR-26). | The user wants both functions in one place. |
| 2027-01-01 | Use the accent colors of LAN-Info-Page: red `#981515` as primary, cyan `#448e8f` as info, and a lighter red for links. | The user wants the same accent colors. The link red keeps the text contrast of NFR-10. No requirement changes. |
| 2027-01-01 | Replace the dark blue of the logo and the browser bar with the primary red #981515, and the yellow dot with its complement, the teal #448e8f. | The user asked for the accent colors in the logo and the browser bar. The teal is the complement of the red. No requirement changes. |
| 2027-01-01 | Operate the score ring with the keyboard: arrow keys change 1 point, Enter saves, Escape discards (FR-12, NFR-10). | Points entry was the only function without keyboard access. |
| 2027-01-01 | Color the dot of the logo turquoise `#40e0d0`. The info color stays `#448e8f`. | The user wants turquoise as the complement of the red. No requirement changes. |
| 2027-01-01 | Add the author links at the end of the settings (FR-29), like the footer of LANline. | The user asked for links to their pages and the repository. |
| 2027-01-01 | Add a link preview with static Open Graph tags in English (FR-30). | A shared link showed only the title. Preview services do not run JavaScript, so the text cannot follow the selected language. |
