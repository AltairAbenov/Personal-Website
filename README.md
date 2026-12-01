# Altair Abenov — Personal Website

A plain static personal website in Kazakh, Russian, and English. It uses semantic HTML, one CSS file, and small vanilla JavaScript modules so it can be uploaded directly to Apache hosting.

## Local use

- npm run dev serves the site/ directory.
- npm run build creates a static build in site/dist/.

## Testing

The automated checks in tests/site-checks.mjs drive Chromium through Playwright (expected to be installed already; no extra packages are needed) against a local server that serves site/ as the web root:

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory site   # in a second terminal
npm test                                                          # or: node tests/site-checks.mjs <baseUrl> [results.json]
```

Each check prints PASS or FAIL with its ID (S-, L-, D-, R-, K-, F-, A-, E-, M-, T-, C-). Detailed results are written to test-results.json (or to the path given as the second argument), and the exit code is non-zero if any check fails. The tests only contact 127.0.0.1.

## Content and language behavior

English is the HTML fallback. The language chooser accepts kk, ru, and en through the URL, then stores the selected language in the browser. Internal links keep the current language.

The contact form does not use a server. A valid submission opens the visitor's own e-mail program with a pre-filled message to the published contact address. The site stores only the selected language in local browser storage.

## Hosting

Upload the contents of site/ to an Apache host. Keep site/.htaccess enabled for the requested HTTPS redirect, headers, and 404 page.

Add the provided portrait at site/img/altair.jpg before publishing. No image placeholder is included.
