**Useful:**

- **Respected the project rules:** it read AGENTS.md first and kept to them (no web fonts, frameworks or CDN, no new content), and bumped the cache-busting version in every file, as the rule requires.
- **Visual check, not only tests:** it took screenshots at 1280 px and 375 px and fixed what it saw: cards on phones had empty space, and the open mobile menu was pushed to the right.
- **Found why my upload did not work:** it compared the live files with the repository by size and showed that the `css/` and `js/` folders had not been replaced.
- **Explained the flash I found:** the module scripts loaded one after another (main.js → i18n.js → lang/*.js), so the page was painted before the translation ran.

**Corrected:**

- **My idea of a single-page site:** it explained that a single-page app would go against the brief (separate pages, AC-01, the tests) and fixed the real cause instead: `blocking="render"`, `modulepreload` and `aria-current` written in the HTML.
- **Its own first step:** it first started the redesign in another repository of mine. After my message it closed that pull request and issue as opened by mistake.

**Checked by me:** I uploaded both releases and switched pages and languages on the live site. `npm test` passed 50/50 after each change. The agent's test with artificially slow scripts showed that the old page stays on screen until the new one is translated.

**Limitation:** `blocking="render"` works in Chromium browsers (Chrome, Edge). Firefox and Safari ignore it, so there a short flash can still appear, but it is shorter because the scripts now load in parallel.
