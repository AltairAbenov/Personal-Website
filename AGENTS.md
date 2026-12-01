# AGENTS.md

## Scope

This project is a plain, multilingual personal website for Altair Abenov. The deployable site lives in site/ and must remain usable as static files on Apache hosting.

## Commands

- npm run dev — serve the site/ folder locally with Vite.
- npm run build — build the static site from site/ into site/dist/.

## Conventions

- Use semantic HTML5 and one shared stylesheet at site/css/style.css.
- Keep behavior in small vanilla JavaScript modules under site/js/.
- Keep all user-facing strings in the three language dictionaries under site/lang/; dictionary keys must stay identical.
- English remains the HTML fallback. Apply translations with textContent or safe attribute assignment only.
- Use the facts in the brief only. Do not add personal claims, dates, numbers, links, or contact details beyond those facts.
- Keep external links safe with target="_blank" rel="noopener noreferrer".
- Preserve keyboard access, visible focus styles, reduced-motion support, responsive behavior, and readable contrast.
- Do not add cookies, analytics, trackers, web fonts, frameworks, CSS libraries, inline scripts, or CDN resources.

## Acceptance criteria

- AC-01 language switch on any page keeps the same page and translates nav, headings, text, buttons, title.
- AC-02 language persists across pages/reload.
- AC-03 home first screen shows name, photo with alt, intro, section links.
- AC-04 education shows KBTU, major, year, Gymnasium No. 56 and all 7 subjects, no grades.
- AC-05 projects show role, tech, description; external links open safely in new tab.
- AC-06 invalid/empty form shows localized inline errors, nothing sent.
- AC-07 valid form opens e-mail program with filled message + success note, no server.
- AC-08 at 360px menu collapses, no horizontal scroll.
- AC-09 keyboard: skip link first, visible focus, all images have alt.
- AC-10 privacy statement present; no phone/address/grades/ID.
- AC-11 unknown URL shows 404 in selected language with link home.
