# DocSpace
## Fastest way to run

```bash
unzip ajaia-docspace-working.zip
cd ajaia-docspace-working
npm install
npm start
```

Then open `http://localhost:3000`. Keep the terminal running while testing.

Do not open the `public/index.html` file directly and do not use a separate static file server, because the dropdown and documents come from the built-in backend API.

Test the backend directly at `http://localhost:3000/api/users`.



DocSpace is a lightweight collaborative document editor built for the Ajaia Technical Program and Project Manager, AI Delivery assignment. It is intentionally scoped to the highest-value product slice: create, edit, save, reopen, import, and share documents with clear ownership and access behavior.

## Features

- Create new documents
- Rename documents
- Edit document content in the browser with basic rich text formatting
  - Bold
  - Italic
  - Underline
  - H1/H2 headings
  - Bulleted and numbered lists
- Save and reopen documents after refresh
- Import `.txt`, `.md`, or `.markdown` files as editable documents
- Simulated seeded users for review without paid auth services
- Owner/shared document distinction in the UI
- Owners can grant another seeded user access
- JSON file persistence in `data/store.json`
- Basic validation and user-facing error messages
- Automated test covering document creation, editing, persistence, and sharing logic

## Seeded demo users

Use the top-right user switcher to review the app as different users:

| Name | Email | Purpose |
|---|---|---|
| Alex Owner | alex@ajaia.demo | Owns the seeded welcome document |
| Riley Reviewer | riley@ajaia.demo | Has access to the seeded shared welcome document |
| Sam Shared | sam@ajaia.demo | Useful for testing a new share grant |

## Local setup

No paid services or external database are required.

```bash
npm install
npm start
```

Then open:

```text
http://localhost:3000
```

This project uses only built-in Node.js APIs, so `npm install` is optional today. It is included for standard reviewer workflow and future dependency additions.

## Run tests

```bash
npm test
```

Expected output:

```text
PASS: document creation, editing, persistence, and sharing logic work
```

## File upload scope

Supported imports:

- `.txt`
- `.md`
- `.markdown`

Unsupported files are rejected with a clear error. I intentionally did not support `.docx` parsing in this time-boxed build because reliable docx parsing would add dependency and edge-case complexity without improving the core review flow as much as creation, editing, persistence, and sharing.

## Deployment

Recommended free deployment path:

1. Push this folder to a GitHub repository.
2. Create a Render Web Service or Railway service.
3. Set the start command to:

```bash
npm start
```

4. Set the environment variable if the platform requires it:

```text
PORT=<platform assigned port>
```

The app stores data in a local JSON file. On ephemeral hosts, seeded/demo data may reset after redeploy. For a production version, I would move persistence to Postgres or SQLite on persistent disk.

## Review flow

1. Open the app as Alex Owner.
2. Create a new document.
3. Use toolbar controls to format content.
4. Save changes.
5. Refresh the browser and reopen the saved document.
6. Import a `.txt` or `.md` file.
7. Share a document with Sam Shared.
8. Switch to Sam Shared and confirm the document appears as shared.
