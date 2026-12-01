# W3C Nu HTML Checker results (1 Dec 2026)

Checker: https://validator.w3.org/nu/ (vnu 26.11.28).
Checking by address (`?doc=https://altairabenov.freedev.app/...`) is not possible: InfinityFree's bot-protection answers the validator with its JavaScript challenge page (`<html><body><script src="/aes.js">`), so the checker sees that page, not the site. The pages were therefore posted to the checker's own API (`POST /nu/?out=json`, the "text input" method) with the exact contents of `site/*.html`.

| Run | Commit | Result |
|---|---|---|
| 1 | 04c8f28 | index.html: 1 error – `aria-label` on a `div` without a role (language switcher, same header on all pages) |
| 2 | cabc158 (fix: `role="group"`) | index, education, projects, interests, plans, contact, 404: **0 errors, 0 warnings** |

## Release v1.2 (1 Dec 2026, 17:02)

Hosted re-check on https://altairabenov.freedev.app after uploading v1.2 (in the same browser that still had pre-fix cached copies):
- `hosted-v11-kk-before-reload.jpg`: before the cache fix, the Kazakh home page still showed "Altair Abenov" from cached files (D-18).
- After v1.2 (versioned `?v=1.2` URLs) and one normal reload: title, h1, alt text and footer show "Абенов Альтаир" in kk and ru; the subject texts have no "Как правило/Әдетте".
- Hosted checks: 16/16 pass (404 page, 7 pages UTF-8 with `?v=1.2`, security headers, Cache-Control, dictionary keys, name keys, photo, localStorage).
