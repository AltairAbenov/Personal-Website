# AGENTS.md

## Scope

This project is a plain, multilingual personal website for Altair Abenov. The deployable site lives in site/ and must remain usable as static files on Apache hosting.

## Commands

- npm start — serve site/ at http://127.0.0.1:8080 with Python's built-in server (no build step; site/ is deployed as-is).
- npm test — run the Playwright checks in tests/site-checks.mjs against that server (Playwright must already be installed).

## Conventions

- Cache busting: every link to css/style.css and js/main.js, and every import of js/*.js and lang/*.js, carries the same `?v=<release>` (currently 1.4). Bump it in all files on every release, otherwise returning visitors keep old cached copies.

- Use semantic HTML5 and one shared stylesheet at site/css/style.css.
- Keep behavior in small vanilla JavaScript modules under site/js/.
- Keep all user-facing strings in the three language dictionaries under site/lang/; dictionary keys must stay identical.
- English remains the HTML fallback. Apply translations with textContent or safe attribute assignment only.
- Use the facts in the brief only. Do not add personal claims, dates, numbers, links, or contact details beyond those facts.
- Keep external links safe with target="_blank" rel="noopener noreferrer".
- Preserve keyboard access, visible focus styles, reduced-motion support, responsive behavior, and readable contrast.
- Do not add cookies, analytics, trackers, web fonts, frameworks, CSS libraries, inline scripts, or CDN resources.

## Facts (the only content allowed on the site)

- Name: Altair Abenov.
- Role: 3rd-year Information Systems student at Kazakh-British Technical University (KBTU), Almaty, Kazakhstan; studying at KBTU since 2024.
- Previous school: Gymnasium No. 56, Almaty; graduated in 2024.
- Completed subjects: Introduction to Machine Learning (I built machine-learning models); Algorithms and Data Structures; Databases; Programming Principles; Information and Communication Technologies (ICT); Calculus 1; Calculus 2. For subjects other than ML write only a neutral one-line description of what the subject covers, without claiming results.
- Interests: finance, anti-fraud, machine learning.
- Work experience (also counts as my achievement and extracurricular activity): Kafe Soft KZ — I set up equipment and software for cafes and restaurants. No dates.
- Project 1: Personal Finance Tracker (spring 2026, team project of 2 students; do NOT name the teammate). Web app to track income and expenses, plan budgets, set goals and analyse spending with charts. Stack: Angular (frontend), Django REST (backend), SQLite. My part: Angular frontend pages (login, registration, dashboard, transactions, budgets, categories), connecting the frontend to the Django REST API, and bug fixing. Link: https://github.com/AltairAbenov/Web-Project
- Project 2: Smart Campus Room Availability Checker — Software Engineering course project (autumn 2026) built with an AI coding agent in Bolt.new: React + TypeScript, automated tests with Vitest, agentic code review, and a comparison with a low-code version in Microsoft Power Apps. No public link.
- Plans: exchange semester at Bahçeşehir University (Istanbul, Türkiye), planned for spring 2027; after my bachelor's degree, I plan to apply for a master's programme in Data Science in Italy.
- Contact: alt_abenov@kbtu.kz ; GitHub: https://github.com/AltairAbenov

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
