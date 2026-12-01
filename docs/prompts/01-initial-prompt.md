You are a careful front-end engineer. Build the FIRST VERSION of my personal website from the requirements and design below. Read everything before writing code. First create AGENTS.md (scope, commands, conventions, acceptance criteria) and README.md, then the site.

## Hard constraints
- Plain static site: semantic HTML5, ONE CSS file, small vanilla JavaScript modules. NO React, NO framework, NO CSS library, NO web fonts, NO CDN, NO analytics, NO cookies. It will be uploaded as plain files to InfinityFree free hosting (Apache, no build step on the server).
- Put the deployable site in the folder `site/`. The project root only holds package.json (dev server + checks), README.md, AGENTS.md, LICENSE (MIT), docs/.
- Dev server: `npm run dev` must serve `site/` (use vite with root `site`, no framework).
- Use ONLY the facts listed under "Facts". Do NOT invent achievements, grades, dates, skills, numbers, testimonials or links. If something is missing, leave it out. No lorem ipsum, no placeholder text.
- Do not publish phone numbers, addresses, grades, GPA, IDs or documents.
- All files UTF-8.

## Pages (one HTML file per page, same header/footer on every page)
1. `index.html` Home: name, photo `img/altair.jpg` (160x200, meaningful alt text), role line, 2-3 sentence introduction, buttons to Projects and Contact, four cards linking to Education, Projects & Experience, Interests & Activities, Plans.
2. `education.html` Education: KBTU block, previous school block, completed subjects grid.
3. `projects.html` Projects & Experience: project cards and work experience.
4. `interests.html` Interests & Activities: interests, achievements and extracurricular activity.
5. `plans.html` Plans: future study and career plans.
6. `contact.html` Contact: e-mail link, GitHub link, contact form, privacy statement.
7. `404.html` Not found page with link to Home.
Header: text logo "Altair Abenov", nav with the 6 main pages in this order (Home, Education, Projects & Experience, Interests & Activities, Plans, Contact), current page marked with aria-current="page", language buttons "Қаз | Рус | Eng", and a menu toggle button (aria-expanded, aria-controls) that collapses the nav below 768px. Footer: "© 2026 Altair Abenov", GitHub link, link to the privacy statement on the Contact page.

## Three languages (Kazakh = kk, Russian = ru, English = en) — REQUIRED on every page
- Every visible text, nav label, button, form label, placeholder, validation message, alt text, page <title> and <meta name="description"> must exist in kk, ru and en.
- Implementation: `js/i18n.js` + dictionaries `lang/en.js`, `lang/ru.js`, `lang/kk.js`, each defining one object with IDENTICAL keys (e.g. `window.I18N_EN = {...}`). Elements use `data-i18n="key"` (text), `data-i18n-alt`, `data-i18n-placeholder`, `data-i18n-aria-label`; titles/meta use keys like `meta.education.title`.
- The English text stays in the HTML as fallback. Apply strings with textContent only (never innerHTML).
- Language choice order: URL `?lang=kk|ru|en` → localStorage key `lang` → `en`. Set `<html lang>`. Clicking a language button saves the choice, updates the URL (?lang=) with history.replaceState and re-applies strings on the SAME page. Internal links keep the current language.
- Add `<noscript>` note that Kazakh and Russian need JavaScript.
- Kazakh must use correct Kazakh Cyrillic letters (ә, ғ, қ, ң, ө, ұ, ү, һ, і). Translate naturally, not word by word; I will review translations.

## Contact form (`js/contact.js`)
- Fields: name (required, 2-80 chars), e-mail (required, valid format), message (required, 10-1000 chars). Inline error under each field in the current language, aria-describedby, aria-invalid, focus moves to the first invalid field.
- On valid submit: build a `mailto:alt_abenov@kbtu.kz` URL with encoded subject and body and open it; show a success note in the current language. Nothing is sent to a server, nothing is stored.
- Privacy statement (3 languages): the site uses no cookies, analytics or trackers; only the language choice is kept in the browser's localStorage; the form does not store or send data — it only opens the visitor's own e-mail program.

## Accessibility, responsiveness, quality
- Landmarks header/nav/main/footer, one h1 per page, skip link "Skip to content" as first focusable element, visible :focus-visible styles, contrast ≥ 4.5:1, works at 320–1920 px with no horizontal scroll (check 360, 768, 1366).
- External links: target="_blank" rel="noopener noreferrer".
- Subtle animations allowed only with `prefers-reduced-motion` respected.
- Original, clean visual design (light theme, one accent colour, cards, generous spacing). Do not copy any existing website.
- Add `site/.htaccess`: force HTTPS redirect, `ErrorDocument 404 /404.html`, headers X-Content-Type-Options nosniff, Referrer-Policy strict-origin-when-cross-origin, and a Content-Security-Policy that allows only 'self' (no inline scripts, so keep JS in files).

## Facts (the ONLY content allowed; write it in en, ru and kk)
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

## Acceptance criteria to satisfy (keep these IDs in AGENTS.md)
AC-01 language switch on any page keeps the same page and translates nav, headings, text, buttons, title. AC-02 language persists across pages/reload. AC-03 home first screen shows name, photo with alt, intro, section links. AC-04 education shows KBTU, major, year, Gymnasium No. 56 and all 7 subjects, no grades. AC-05 projects show role, tech, description; external links open safely in new tab. AC-06 invalid/empty form shows localized inline errors, nothing sent. AC-07 valid form opens e-mail program with filled message + success note, no server. AC-08 at 360px menu collapses, no horizontal scroll. AC-09 keyboard: skip link first, visible focus, all images have alt. AC-10 privacy statement present; no phone/address/grades/ID. AC-11 unknown URL shows 404 in selected language with link home.

When done, list every file you created and anything you could not verify. Do not claim tests passed unless you ran them.

The attached image is my portrait. I will add the file `site/img/altair.jpg` myself: reference that path and do not create a placeholder image.
