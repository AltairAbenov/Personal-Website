You are an independent reviewer of a small static, multilingual (kk/ru/en) personal website built for a university assignment. Review only; do NOT edit, create or delete any file in /home/claude/tsis/repo and do NOT commit.

## What to read
- /home/claude/tsis/repo/AGENTS.md (scope, conventions, AC-01…AC-11) and README.md.
- site/ (7 HTML pages, css/style.css, js/{i18n,main,contact}.js, lang/{en,ru,kk}.js, .htaccess, img/).
- tests/site-checks.mjs (a local server already serves site/ at http://127.0.0.1:8080; you may run `node tests/site-checks.mjs http://127.0.0.1:8080 /tmp/claude-0/e6.json` and use Playwright via createRequire to inspect pages).
- Hosting target: InfinityFree (Apache, free plan, HTTPS on a free subdomain); no backend, no database.

## Review against
1. Requirements: does every acceptance criterion AC-01…AC-11 hold? Any visible text not translated, any fact not in AGENTS.md?
2. Security and privacy: .htaccess (HTTPS redirect, headers, CSP), DOM injection risks, mailto handling, external links, personal data exposure (no phone, address, grades, IDs), secrets in the repo.
3. Accessibility: WCAG 2.1 AA basics (landmarks, headings, labels, focus, contrast, alt text, lang attributes, error announcement).
4. Maintainability: duplication, dead code, unused dictionary keys, file structure, README/AGENTS accuracy (commands that do not work in this environment, outdated text).
5. Deployment risk on InfinityFree specifically (e.g. redirect loops behind their proxy, unsupported directives).

## Output
A numbered list of findings, most important first. For each: severity (high/medium/low), file and line, the evidence (what you ran or read), and a concrete suggested change. Mark clearly which findings you verified by running something and which are judgement only. Do not pad the list; if something is fine, say so in one line at the end.
