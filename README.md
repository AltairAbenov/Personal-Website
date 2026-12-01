# Altair Abenov — Personal Website

A plain static personal website in Kazakh, Russian, and English. It uses semantic HTML, one CSS file, and small vanilla JavaScript modules so it can be uploaded directly to Apache hosting.

## Local use

- npm start serves site/ at http://127.0.0.1:8080 (Python's built-in server). There is no build step: site/ is uploaded as-is.

## Testing

The automated checks in tests/site-checks.mjs drive Chromium through Playwright (expected to be installed already; no extra packages are needed) against a local server that serves site/ as the web root:

```sh
npm start                                                         # in a second terminal
npm test                                                          # or: node tests/site-checks.mjs <baseUrl> [results.json]
```

Each check prints PASS or FAIL with its ID (S-, L-, D-, R-, K-, F-, A-, E-, M-, T-, C-). Detailed results are written to test-results.json (or to the path given as the second argument), and the exit code is non-zero if any check fails. The tests only contact 127.0.0.1.

## Content and language behavior

English is the HTML fallback. The language chooser accepts kk, ru, and en through the URL, then stores the selected language in the browser. Internal links keep the current language.

The contact form does not use a server. A valid submission opens the visitor's own e-mail program with a pre-filled message to the published contact address. The site stores only the selected language in local browser storage.

## Hosting

Upload the contents of site/ (including .htaccess) into the htdocs/ folder of the InfinityFree account with the File Manager or FTP. .htaccess provides the HTTPS redirect, security headers (CSP, nosniff, referrer policy) and the 404 page.

Hosted checks after each upload: open http://altairabenov.freedev.app once and confirm it redirects to https; then run the hosted smoke test below; finally open every page in kk/ru/en on a phone and a desktop. (curl cannot be used: InfinityFree's bot protection answers it with a JavaScript challenge.)

### Hosted smoke test

InfinityFree's bot protection answers non-browser clients (curl, CI, crawlers) with a JavaScript challenge that sets a `__test` cookie, so the live site cannot be checked from CI. tests/hosted-smoke.js runs the checks inside a real browser instead:

1. Open any page of https://altairabenov.freedev.app (let the challenge finish).
2. Press F12 and open the Console tab.
3. Paste the whole content of tests/hosted-smoke.js and press Enter.

It uses only same-origin `fetch` and reads the DOM, localStorage and cookie names (never values); it writes nothing. It prints a PASS/FAIL table (404 page, page status and UTF-8 content type, CSP/nosniff/Referrer-Policy, `Cache-Control: no-cache`, identical dictionary keys, portrait under 100 KB, privacy) and ends with "N/M hosted checks passed". The http→https redirect cannot be tested from an https page; check it by opening http://altairabenov.freedev.app once. Against the local Python server the 404 page, content-type charset, security-header and Cache-Control checks fail by design, because that server ignores .htaccess and sends plain `text/html`.

The portrait site/img/altair.jpg was supplied by the owner (160x200 JPEG, metadata removed).
