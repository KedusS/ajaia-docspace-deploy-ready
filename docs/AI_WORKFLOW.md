# AI Workflow Note

## AI tools used

I used ChatGPT as an implementation and product-thinking assistant.

## Where AI materially sped up the work

AI helped convert the broad prompt into a scoped delivery plan, identify the required deliverables, generate a small full-stack architecture, draft documentation, and check the product against usability principles instead of only code requirements.

## What AI-generated output I changed or rejected

I rejected heavier approaches that would have increased setup risk, such as using a large frontend framework, external auth, or a paid hosted database. I also avoided unsupported `.docx` parsing because it would likely create brittle behavior under the time limit. I kept the implementation dependency-light so reviewers can run the project quickly.

## How I verified correctness and UX quality

- Ran the automated test for creation, editing, persistence, and sharing logic.
- Checked that unsupported uploads produce clear user-facing errors.
- Confirmed that owner/shared document states are visible in the UI.
- Confirmed that formatted document content is stored and reopened as HTML.
- Reviewed the UI against usability principles: clear status, recognition over recall, simple navigation, validation, and keyboard focus visibility.

## Human judgment applied

The most important judgment call was prioritizing a coherent working slice over a feature-heavy clone. The final build focuses on the flows reviewers are most likely to test: create a document, format it, save it, refresh, reopen it, import a file, share it, and verify shared access from another user.
