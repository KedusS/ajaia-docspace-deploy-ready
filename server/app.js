import { createServer } from 'node:http';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createDocument, getDocument, getUsers, listDocuments, shareDocument, updateDocument } from './store.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicPath = path.join(__dirname, '..', 'public');
const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8' };

function currentUserId(req) { return req.headers['x-user-id'] || 'u-alex'; }
function send(res, status, payload) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}
function fail(res, status, message) { send(res, status, { error: message }); }
async function readJson(req) {
  let raw = '';
  for await (const chunk of req) raw += chunk;
  return raw ? JSON.parse(raw) : {};
}
function escapeHtml(value = '') {
  return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#039;');
}
function mdToHtml(text) {
  return text.split(/\r?\n/).map((line) => {
    if (line.startsWith('# ')) return `<h1>${escapeHtml(line.slice(2))}</h1>`;
    if (line.startsWith('## ')) return `<h2>${escapeHtml(line.slice(3))}</h2>`;
    if (line.startsWith('- ')) return `<ul><li>${escapeHtml(line.slice(2))}</li></ul>`;
    return line.trim() ? `<p>${escapeHtml(line)}</p>` : '<p><br></p>';
  }).join('').replaceAll('</ul><ul>', '');
}

async function serveStatic(req, res, pathname) {
  const safePath = (pathname === '/' || pathname === '/app') ? '/index.html' : pathname;
  const resolved = path.normalize(path.join(publicPath, safePath));
  if (!resolved.startsWith(publicPath)) return fail(res, 403, 'Forbidden.');
  try {
    const data = await fs.readFile(resolved);
    res.writeHead(200, { 'content-type': mime[path.extname(resolved)] || 'application/octet-stream' });
    res.end(data);
  } catch {
    fail(res, 404, 'Not found.');
  }
}

export function buildHandler() {
  return async function handler(req, res) {
    const url = new URL(req.url, 'http://localhost');
    const pathname = url.pathname;
    try {
      if (pathname.startsWith('/api/')) {
        if (req.method === 'GET' && pathname === '/api/health') return send(res, 200, { ok: true });
        if (req.method === 'GET' && pathname === '/api/users') return send(res, 200, { users: await getUsers() });
        if (req.method === 'GET' && pathname === '/api/documents') return send(res, 200, { documents: await listDocuments(currentUserId(req)) });
        if (req.method === 'POST' && pathname === '/api/documents') {
          const body = await readJson(req);
          try {
            const document = await createDocument({ title: body.title, content: body.content, ownerId: currentUserId(req), attachments: body.attachments || [] });
            return send(res, 201, { document });
          } catch (err) { return fail(res, 400, err.message); }
        }
        if (req.method === 'POST' && pathname === '/api/import') {
          const body = await readJson(req);
          try {
            if (!body.filename || !body.text) throw new Error('Choose a .txt or .md file with readable text.');
            const ext = body.filename.toLowerCase().split('.').pop();
            if (!['txt', 'md', 'markdown'].includes(ext)) throw new Error('Only .txt and .md imports are supported in this scoped build.');
            const title = body.filename.replace(/\.(txt|md|markdown)$/i, '').slice(0, 80) || 'Imported document';
            const content = ext === 'txt' ? `<p>${escapeHtml(body.text).replaceAll('\n', '<br>')}</p>` : mdToHtml(body.text);
            const document = await createDocument({ title, content, ownerId: currentUserId(req), attachments: [{ filename: body.filename, importedAt: new Date().toISOString(), mode: 'imported as editable document' }] });
            return send(res, 201, { document });
          } catch (err) { return fail(res, 400, err.message); }
        }
        const docMatch = pathname.match(/^\/api\/documents\/([^/]+)$/);
        if (docMatch && req.method === 'GET') {
          const document = await getDocument(docMatch[1], currentUserId(req));
          if (!document) return fail(res, 404, 'Document not found.');
          if (document === 'forbidden') return fail(res, 403, 'You do not have access to this document.');
          return send(res, 200, { document });
        }
        if (docMatch && req.method === 'PUT') {
          const body = await readJson(req);
          try {
            const document = await updateDocument({ id: docMatch[1], userId: currentUserId(req), title: body.title, content: body.content });
            if (!document) return fail(res, 404, 'Document not found.');
            if (document === 'forbidden') return fail(res, 403, 'You do not have access to this document.');
            return send(res, 200, { document });
          } catch (err) { return fail(res, 400, err.message); }
        }
        const shareMatch = pathname.match(/^\/api\/documents\/([^/]+)\/share$/);
        if (shareMatch && req.method === 'POST') {
          const body = await readJson(req);
          try {
            const document = await shareDocument({ id: shareMatch[1], ownerId: currentUserId(req), targetUserId: body.targetUserId });
            if (!document) return fail(res, 404, 'Document not found.');
            if (document === 'forbidden') return fail(res, 403, 'Only the owner can share this document.');
            return send(res, 200, { document });
          } catch (err) { return fail(res, 400, err.message); }
        }
        return fail(res, 404, 'API route not found.');
      }
      return serveStatic(req, res, pathname);
    } catch (err) {
      return fail(res, 500, err.message || 'Server error.');
    }
  };
}

export function createDocSpaceServer() {
  return createServer(buildHandler());
}
