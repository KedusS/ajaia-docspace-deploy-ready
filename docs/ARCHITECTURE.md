# Architecture Note

## Product goal

The assignment asks for a lightweight collaborative document editor inspired by Google Docs, not a full Google Docs clone. I prioritized the smallest coherent product slice that demonstrates product judgment and full-stack execution: document creation, rich text editing, file import, sharing, persistence, clear review setup, and test coverage.

## Stack

- Frontend: vanilla HTML, CSS, and browser JavaScript
- Backend: Node.js HTTP server using built-in modules
- Persistence: JSON file store at `data/store.json`
- Tests: Node assertion-based automated test

I chose this stack to reduce setup risk for reviewers. There is no paid database, auth provider, or framework build step. The tradeoff is that this is not the best long-term production stack, but it is dependable for a hiring-assessment timebox.

## Main modules

- `public/index.html`: app shell and accessible document workflow structure
- `public/styles.css`: responsive layout, focus states, sidebar/editor hierarchy
- `public/app.js`: client-side user switching, document CRUD, formatting, import, and sharing UI
- `server/app.js`: API routing, static file serving, file import conversion, validation, error responses
- `server/store.js`: persistence and access-control logic
- `test/app.test.js`: automated coverage for core document lifecycle and sharing behavior

## Data model

A document has:

- `id`
- `title`
- `ownerId`
- `content`, stored as HTML so basic formatting survives refresh
- `sharedWith`, a list of user IDs
- `attachments`, used to record imported files
- `createdAt`
- `updatedAt`

Users are seeded because the assignment permits mocked auth or seeded accounts. This keeps the review path fast while still showing owner/shared access logic.

## Product research applied

I treated usability as a product requirement, not a polish layer. Nielsen Norman Group's usability heuristics emphasize visibility of system status, consistency, error prevention, recognition over recall, and minimalist design. Those ideas shaped the visible save status, persistent owner/shared labels, simple toolbar, and direct user switcher.

Baymard's form-validation research emphasizes that validation should prevent avoidable errors and explain problems clearly. That influenced the title validation and unsupported-file errors. The app does not silently fail when a user imports an unsupported file.

WCAG 2.2 guidance emphasizes keyboard accessibility, visible focus, and text-based error identification. The app includes focus-visible styles, semantic labels, status regions, and text errors so interactions are not mouse-only or purely visual.

## Why some apps do not get the job done

Apps often fail in time-boxed product work when they overbuild the wrong surface. For this assignment, building real-time cursors, comments, or enterprise permissions before save/reopen/share would create a shallow demo with weak fundamentals. Another common failure mode is unclear recovery: if upload, save, or sharing errors are invisible, reviewers cannot tell whether the app is broken or still processing. A third failure mode is high setup friction. A technically impressive app that requires paid services or fragile local setup is weaker than a smaller app reviewers can run quickly.

## Intentional scope cuts

- No real authentication. Seeded users are enough to demonstrate sharing logic.
- No `.docx` import. `.txt` and `.md` are reliable and product-relevant inside the timebox.
- No real-time collaboration. It is optional stretch and should not displace core persistence and access logic.
- No editor library. A custom `contenteditable` editor is enough for basic rich text and keeps setup simple.

## Next 2-4 hours

With more time, I would add:

1. SQLite/Postgres persistence for stronger deployment durability.
2. Role-based sharing with viewer/editor permissions.
3. Markdown export.
4. Version history for document recovery.
5. Playwright browser tests for the end-to-end UI.
