# E6 – Agentic review: complete response of a fresh Claude reviewer agent (1 Dec 2026)

Tool: Claude (Anthropic) agent started from Claude Code / Cowork, general-purpose agent, model family Claude Opus 5.5, no prior context. Prompt: `E6-review-prompt.md`. The reviewer changed no files.

The site meets most of AC-01 to AC-11, but I found 13 issues. The most serious one appears only on InfinityFree: the privacy statement would be false on the live site.

The test suite passes 51/51 (`node tests/site-checks.mjs http://127.0.0.1:8080 /tmp/claude-0/e6.json`, exit code 0). That result looks better than it is: one check always passes without testing anything, and the contrast check only looks at 11 styles on the home page.

**V** = I checked it by running something. **J** = judgement or documentation only.

1. **High: the privacy statement would be false on InfinityFree (J, from InfinityFree's own forum and docs).**
   - Where: `site/contact.html:33`, `privacy.text` in `site/lang/en.js:132` and the same key in `ru.js` and `kk.js`.
   - Problem: the statement says "This site uses no cookies". On the free plan, InfinityFree's browser check always sets a `__test` cookie that you cannot turn off, adds `?i=1` to the URL on the first visit, and needs JavaScript. The host's server logs also record visitors' IP address, URL and browser. The `noscript` note (`en.js:38`) says English works without JavaScript, but that check won't let a visitor without JavaScript in at all.
   - Fix: change the statement in all three languages to say the site itself sets no cookies, the host sets one technical cookie (`__test`) for bot protection, and the host's server logs record IP address, URL and browser. Link to InfinityFree's privacy policy.

2. **Medium: one test always passes, so the 404 criterion (AC-11) is never checked (V).**
   - Where: `tests/site-checks.mjs:198` records `E-404-local` as `true` every time.
   - Evidence: on the local Python server, an unknown address returns Python's own "Error response" page, not `404.html`. AC-11 has never actually been tested.
   - Fix: report this check as SKIP/MANUAL, or use a small local server that serves `404.html` with status 404. After deploying, run `curl -sI https://<host>/nope` and check for status 404 and the CSP header.

3. **Medium: without JavaScript, the contact form puts the visitor's data in the URL (V).**
   - Where: `site/contact.html:30`.
   - Evidence: with JavaScript turned off, pressing Enter in the form loads `contact.html?name=A+B&email=a%40b.kz&message=private+message+here`. This breaks "nothing sent" (AC-06) and the privacy statement, because the host logs every URL. On the live site, the CSP rule `form-action 'none'` should block this, but only if the host actually sends that header.
   - Fix: add `hidden` to the `<form>` and remove it in `setupContactForm`, so the form only appears when JavaScript runs. A `noscript` line can point to the e-mail link instead.

4. **Medium: some text fails the 4.5:1 contrast minimum (V).**
   - What fails: the `#71808a` grey (`--neutral-500`, `style.css:19`) is 4.07:1 on white. That affects `.card-meta` on Education ("Almaty • Graduated in 2024", `style.css:98`), `.project-note` ("No public link", `:113`) and all form placeholders (`:131`).
   - Fix: use `#5f6d76` (5.34:1 on white, 4.95:1 on `#f4f7f7`) or `--neutral-700` (8.2:1).
   - The automated test missed this because the `A-contrast` check (`tests/site-checks.mjs:194`) only samples 11 styles on `index.html`. It should scan every visible text element on all 7 pages.

5. **Medium: AGENTS.md and README.md are incomplete or out of date (part V, part J).**
   - **The site facts are missing from AGENTS.md (V).** `AGENTS.md:18` says to use "the facts in the brief only", but the facts list exists only in `docs/prompts/01-initial-prompt.md`. A later agent reading only AGENTS.md cannot check content. Copy the Facts block into AGENTS.md. The current site text does match that brief.
   - **The `npm run dev` and `npm run build` commands don't work here (V).** `npm run build` fails with `vite: not found`: there is no `node_modules` and no lockfile.
   - **The build would also be incomplete (J).** Even with Vite installed, `vite build site` only builds `index.html`, so the other six pages, `.htaccess` and `img/` would be missing from `dist/`.
   - **Suggested fix:** drop the `dev`/`build` scripts, or document `python3 -m http.server` as the dev server and say that `site/` is uploaded as-is.
   - **README fixes (V):** `README.md:31` ("Add the provided portrait…") is out of date, since the photo was added in commit dd7fd15. `npm test` writes `test-results.json` to the repo root, and `.gitignore` doesn't exclude it. The upload instructions should say to put the files in `htdocs/`.

6. **Medium/low: the HTTPS redirect and headers have InfinityFree-specific risks (J, InfinityFree forum).**
   - Where: `site/.htaccess:1-3, 7-11`.
   - **Redirect:** `%{HTTPS} !=on` works on InfinityFree itself, but loops if Cloudflare Flexible SSL is ever put in front of the site. InfinityFree's recommended rule adds `RewriteCond %{HTTP:X-Forwarded-Proto} !https`.
   - **www address:** InfinityFree's automatic certificate no longer covers `www.` on free subdomains. The rule sends `http://www.…` to `https://www.…`, which gives a certificate error. Add a redirect to the non-www address first.
   - **Headers:** the headers are inside `<IfModule mod_headers.c>`, so if the module is missing they silently disappear. Check them with `curl -I` after deploying.
   - **HSTS:** none is set. If you add it, leave out `includeSubDomains`, because the parent domain is shared.

7. **Low/medium: error messages are announced all at once (V that there are 3 alerts; how it sounds in a screen reader is J).**
   - Where: `contact.html:30`.
   - Each of the 3 error paragraphs has `role="alert"`. Submitting an empty form fires all 3 at once while focus also moves to Name, so screen readers speak overlapping or repeated messages. Errors shown when leaving a field also fire alerts while the visitor is just tabbing through.
   - Fix: remove `role="alert"` and rely on moving focus plus `aria-describedby` (already present), or use one summary live region.

8. **Low: Escape leaves keyboard focus on a hidden link (V).**
   - Where: `site/js/main.js:19-21`.
   - At 360px, with focus on a menu link, pressing Escape hides the menu but focus stays on the now-hidden link.
   - Fix: when the menu is open and focus is inside it, call `button.focus()` after `setMenu(false)`.

9. **Low: the "View project on GitHub" link loses its arrow (V).**
   - Where: `projects.html:38`.
   - Translating the link with `textContent` deletes the `<span aria-hidden="true">↗</span>` inside it, in every language including English.
   - Fix: put `data-i18n` on an inner `<span>`. Optionally add hidden "(opens in new tab)" text through a dictionary key.

10. **Low: heading levels are inconsistent (V).**
    - Where: Education, Projects, Interests and Plans.
    - Each page has a hidden `h2` ("Education history", "Projects", …) followed by `h2` card titles. The card titles should be `h3`, or the hidden `h2` should be removed.

11. **Low: the language buttons have no `lang` attribute and no full names (J, WCAG 3.1.2).**
    - Where: `index.html:28-30` and the same lines on every page.
    - "Қаз", "Рус" and "Eng" will be read in the page's language.
    - Fix: add `lang="kk"`, `lang="ru"` and `lang="en"`, and an `aria-label` with the full name (Қазақша, Русский, English).

12. **Low: long messages may not open in some mail programs (J).**
    - Where: `site/js/contact.js:31-35`.
    - A message can be up to 1000 characters. In Cyrillic, each character becomes about 6 characters in the mailto link, so the link can reach about 6,000 characters. Some Windows mail programs cut off or reject links over about 2,000 characters.
    - Fix: lower `maxlength` to about 300, or say near the button that the address can be copied directly.
    - The e-mail subject is always in English. That is acceptable, but worth knowing.

13. **Low: maintainability details (V).**
    - The menu button keeps the visible text "Open menu" while open, until the language changes. It doesn't matter much because the text is `font-size:0` and the `aria-label` updates. Using a visually-hidden span would be simpler than `data-i18n` on the button.
    - The header and footer are copied into all 7 pages. That is acceptable without a build step, but every change must be made 7 times.
    - `connect-src` and `font-src` in the CSP are unnecessary but harmless.

**What I checked and found fine:**
- The three dictionaries have the same 135 keys, with no missing or unused keys.
- Strings are applied with `textContent` and `setAttribute` only. There is no `innerHTML`, inline script or inline style anywhere (checked with grep).
- Every `target="_blank"` link has `rel="noopener noreferrer"`.
- The mailto link is properly encoded and always goes to `alt_abenov@kbtu.kz`.
- The text matches the brief's facts: no grades, phone, address or ID numbers.
- The portrait has no EXIF or GPS data, and there are no secrets in the repo.
- There is no horizontal scroll at 320px or 360px in any of the three languages (also checked element by element).
- The skip link is the first focusable element, and the focus outline is visible with at least 3:1 contrast.
- The translation is already applied by the time the page finishes loading, and an invalid `?lang=` value falls back safely.

Scripts I wrote for these checks (no files in the repo were changed):
- /tmp/claude-0/-home-claude/a0ffdb62-f56f-59a2-87fb-f89eef75930b/scratchpad/insp.mjs
- /tmp/claude-0/-home-claude/a0ffdb62-f56f-59a2-87fb-f89eef75930b/scratchpad/insp2.mjs
- /tmp/claude-0/-home-claude/a0ffdb62-f56f-59a2-87fb-f89eef75930b/scratchpad/insp3.mjs

Sources:
- [How to force all traffic to HTTPS (InfinityFree)](https://forum.infinityfree.com/t/how-to-force-all-traffic-to-https/49322)
- [Cookies used by InfinityFree / iFastNet](https://forum.infinityfree.com/t/cookies-used-by-infinityfree-i-fastnet/117294.md)
- [Why do I see ?i=1 at the end of a URL](https://forum.infinityfree.com/t/why-do-i-see-i-1-at-the-end-of-a-url/49356)
- [Changes to SSL for free subdomains](https://forum.infinityfree.com/t/changes-to-ssl-for-free-subdomains/110169/1.md)
