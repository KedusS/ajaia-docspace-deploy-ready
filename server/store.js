import { promises as fs } from 'node:fs';
import path from 'node:path';

const DATA_DIR = path.join(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

export const USERS = [
  { id: 'u-alex', name: 'Alex Owner', email: 'alex@ajaia.demo' },
  { id: 'u-riley', name: 'Riley Reviewer', email: 'riley@ajaia.demo' },
  { id: 'u-sam', name: 'Sam Shared', email: 'sam@ajaia.demo' }
];

const starterDoc = {
  id: 'doc-welcome',
  title: 'Welcome to DocSpace',
  ownerId: 'u-alex',
  content: '<h1>Welcome to DocSpace</h1><p>This lightweight editor supports rich text, file import, saving, reopening, and sharing.</p><ul><li>Create a document</li><li>Format content</li><li>Share with another seeded user</li></ul>',
  sharedWith: ['u-riley'],
  attachments: [],
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString()
};

async function ensureStore() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(STORE_PATH, 'utf8');
    return JSON.parse(raw);
  } catch {
    const initial = { users: USERS, documents: [starterDoc] };
    await fs.writeFile(STORE_PATH, JSON.stringify(initial, null, 2));
    return initial;
  }
}

async function saveStore(store) {
  await fs.writeFile(STORE_PATH, JSON.stringify(store, null, 2));
}

export async function resetStoreForTests() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const initial = { users: USERS, documents: [{ ...starterDoc, updatedAt: new Date().toISOString() }] };
  await fs.writeFile(STORE_PATH, JSON.stringify(initial, null, 2));
  return initial;
}

export async function getUsers() {
  const store = await ensureStore();
  return store.users;
}

export async function listDocuments(userId) {
  const store = await ensureStore();
  return store.documents
    .filter((doc) => doc.ownerId === userId || doc.sharedWith.includes(userId))
    .map((doc) => ({
      id: doc.id,
      title: doc.title,
      ownerId: doc.ownerId,
      ownerName: store.users.find((u) => u.id === doc.ownerId)?.name ?? 'Unknown',
      access: doc.ownerId === userId ? 'owned' : 'shared',
      sharedWith: doc.sharedWith,
      updatedAt: doc.updatedAt
    }))
    .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
}

export async function getDocument(id, userId) {
  const store = await ensureStore();
  const doc = store.documents.find((item) => item.id === id);
  if (!doc) return null;
  if (doc.ownerId !== userId && !doc.sharedWith.includes(userId)) return 'forbidden';
  return doc;
}

export async function createDocument({ title, content, ownerId, attachments = [] }) {
  if (!title || title.trim().length < 2) throw new Error('Document title must be at least 2 characters.');
  const store = await ensureStore();
  const now = new Date().toISOString();
  const doc = {
    id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    title: title.trim().slice(0, 80),
    ownerId,
    content: content || '<p></p>',
    sharedWith: [],
    attachments,
    createdAt: now,
    updatedAt: now
  };
  store.documents.push(doc);
  await saveStore(store);
  return doc;
}

export async function updateDocument({ id, userId, title, content }) {
  const store = await ensureStore();
  const doc = store.documents.find((item) => item.id === id);
  if (!doc) return null;
  if (doc.ownerId !== userId && !doc.sharedWith.includes(userId)) return 'forbidden';
  if (title !== undefined) {
    if (!title || title.trim().length < 2) throw new Error('Document title must be at least 2 characters.');
    doc.title = title.trim().slice(0, 80);
  }
  if (content !== undefined) doc.content = content;
  doc.updatedAt = new Date().toISOString();
  await saveStore(store);
  return doc;
}

export async function shareDocument({ id, ownerId, targetUserId }) {
  const store = await ensureStore();
  const doc = store.documents.find((item) => item.id === id);
  if (!doc) return null;
  if (doc.ownerId !== ownerId) return 'forbidden';
  if (targetUserId === ownerId) throw new Error('Owners already have access.');
  const user = store.users.find((item) => item.id === targetUserId);
  if (!user) throw new Error('Select a valid user to share with.');
  if (!doc.sharedWith.includes(targetUserId)) doc.sharedWith.push(targetUserId);
  doc.updatedAt = new Date().toISOString();
  await saveStore(store);
  return doc;
}
