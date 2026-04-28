import assert from 'node:assert/strict';
import { createDocument, getDocument, listDocuments, resetStoreForTests, shareDocument, updateDocument } from '../server/store.js';

await resetStoreForTests();

const created = await createDocument({
  title: 'Test Plan',
  content: '<h1>Launch</h1><p><strong>Ready</strong></p>',
  ownerId: 'u-alex'
});
assert.ok(created.id);

const saved = await updateDocument({
  id: created.id,
  userId: 'u-alex',
  title: 'Updated Test Plan',
  content: '<h2>Scope</h2><ul><li>Core first</li></ul>'
});
assert.equal(saved.title, 'Updated Test Plan');

const reopened = await getDocument(created.id, 'u-alex');
assert.match(reopened.content, /<ul><li>Core first<\/li><\/ul>/);

await shareDocument({ id: created.id, ownerId: 'u-alex', targetUserId: 'u-sam' });
const samDocs = await listDocuments('u-sam');
assert.ok(samDocs.some((doc) => doc.id === created.id && doc.access === 'shared'));

console.log('PASS: document creation, editing, persistence, and sharing logic work');
