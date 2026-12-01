# Altair Abenov — Personal Website

A plain static personal website in Kazakh, Russian, and English. It uses semantic HTML, one CSS file, and small vanilla JavaScript modules so it can be uploaded directly to Apache hosting.

## Local use

- npm run dev serves the site/ directory.
- npm run build creates a static build in site/dist/.

## Content and language behavior

English is the HTML fallback. The language chooser accepts kk, ru, and en through the URL, then stores the selected language in the browser. Internal links keep the current language.

The contact form does not use a server. A valid submission opens the visitor's own e-mail program with a pre-filled message to the published contact address. The site stores only the selected language in local browser storage.

## Hosting

Upload the contents of site/ to an Apache host. Keep site/.htaccess enabled for the requested HTTPS redirect, headers, and 404 page.

Add the provided portrait at site/img/altair.jpg before publishing. No image placeholder is included.
