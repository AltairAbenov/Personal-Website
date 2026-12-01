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

Hosted checks after each upload: `curl -sI http://<host>/` returns 301 to https; `curl -sI https://<host>/nope` returns 404 and the Content-Security-Policy header; open every page in kk/ru/en on a phone and a desktop.

The portrait site/img/altair.jpg was supplied by the owner (160x200 JPEG, metadata removed).
