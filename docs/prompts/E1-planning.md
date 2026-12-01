# E1 – Planning exchange with Claude (1 Dec 2026, 15:30–15:45)

Note: responses 1 and 2 are shortened (marked […]); their complete text was not saved before the chat history was compacted. The prompts are exact. Because of this, E1 is listed as an additional exchange, and the six complete exchanges are E2–E7.

Tool: Claude (Anthropic) in the Claude app (agent mode), model family Claude Opus 5.5.

## Prompt 1 (my exact message, with the TSIS #01 brief PDF attached)
> Привет, нужно сделать тсис
> Очень внимательно выполняй все таски, поскольку если будут допущения работу не примут

## Response 1 (Claude, abridged)
Claude read all 54 slides and, instead of generating code, asked for the facts it must not invent:

> Прочитал все 54 слайда. Это большая работа: сайт на трёх языках с хостингом на InfinityFree и 5 файлов на сдачу (отчёт, исходники, AI-evidence, Demo.txt, презентация .pptx). Дедлайн 6 декабря, 23:59.
>
> Главный риск — придуманные факты. По заданию «ложные утверждения» и «плейсхолдеры» считаются ошибкой, поэтому без твоих данных я сайт не начинаю. […]
> О тебе (только то, что не стыдно опубликовать): 1. Школа … 2. KBTU … 3. Пройденные предметы … 4. Хобби и интересы … 5. Достижения и внеучебка … 6. Проекты … 7. Планы … 8. Контакты … 9. Фото …
> Процесс: 10. Платформа … 11. InfinityFree … 12. Чекпоинты … 13. Тестировщик … 14. Казахский перевод … 15. Сдача …

## Prompt 2 (my exact message)
> А для чего личная информация?

## Response 2 (Claude, abridged)
> Задание прямо требует сайт о тебе: «Vibe-Coded Personal Website». В слайде «Required website content» перечислено, что обязательно должно быть на сайте: […] Там же сказано: «Use truthful information». Информация должна быть правдивой, а «fabricated claims» в Task 4 считаются ошибкой. Поэтому выдумать за тебя школу, хобби или достижения я не могу: такую работу не примут. При этом нужно только то, что ты сам готов показать публично. Телефон, адрес, оценки и документы, наоборот, публиковать запрещено. […]

## Prompt 3 (my exact message, with my portrait photo)
> 1. Гимназия 56, Алматы, 24 год окончания
> 2. 3 курс первый семестр, поступил в 24 году
> 3. Intro to ML, создавал модели для машинного обучения, Algorithm and data structure, Databases, Programming Principles, ICT, Calculus 1, Calculus 2
> 4. Финансы, Анти фрод и Машинное обучение
> 5. Работал в компании Kafe Soft KZ, где настраивал оборудование и программу для кафе и ресторанов
> 6. https://github.com/AltairAbenov/Web-Project
> 7. Обмен и магистратура
> 8. alt_abenov@kbtu.kz, мой гитхаб
> 9. Загрузил

Follow-up choices (answered in the app's question form): achievement = work at Kafe Soft KZ; teammate's name omitted; checkpoints not yet held; I will find a tester and a Kazakh reviewer.

## Response 3 (Claude)
Claude opened my public repository AltairAbenov/Web-Project to describe my part accurately from the commit history (frontend Angular pages, connecting to the Django REST API, bug fixing; team of 2), then wrote the planning artefacts in the report before any code:
- T1 – audience, goals, scope, constraints, risks, exclusions, FR-01…FR-13, NFR-01…NFR-08, US-01…US-09 with AC-01…AC-11, prioritised backlog and two iterations;
- T2 – content inventory for three languages, public/private/omitted table, risk assessment, contact method;
- T3 – sitemap, wireframes (desktop/mobile), sequence and component diagrams (Mermaid), architecture, design decisions D1–D4.
The full text of that response is sections T1–T3 of 01_Report.pdf.

## My evaluation
Useful: Claude refused to invent facts, turned my short answers into measurable requirements and caught a mismatch (AC-04 first said "at least 8 subjects", but I gave 7 – corrected to "all 7"). Checked by me: every fact in T2 against my own answers; the GitHub role against my commits.
