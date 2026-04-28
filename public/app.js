const state = { users: [], currentUserId: 'u-alex', documents: [], activeDoc: null };

const els = {
  userSelect: document.querySelector('#userSelect'),
  docList: document.querySelector('#docList'),
  newDocBtn: document.querySelector('#newDocBtn'),
  fileInput: document.querySelector('#fileInput'),
  emptyState: document.querySelector('#emptyState'),
  editorForm: document.querySelector('#editorForm'),
  titleInput: document.querySelector('#titleInput'),
  accessLabel: document.querySelector('#accessLabel'),
  editor: document.querySelector('#editor'),
  saveStatus: document.querySelector('#saveStatus'),
  sharePanel: document.querySelector('#sharePanel'),
  shareSelect: document.querySelector('#shareSelect'),
  shareBtn: document.querySelector('#shareBtn'),
  toast: document.querySelector('#toast')
};

function headers() {
  return { 'Content-Type': 'application/json', 'X-User-Id': state.currentUserId };
}

async function api(path, options = {}) {
  const res = await fetch(path, { ...options, headers: { ...headers(), ...(options.headers || {}) } });
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error('The backend API is not responding. Start the app with npm start, then open http://localhost:3000.');
  }
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Something went wrong.');
  return data;
}

function showError(message) {
  els.toast.textContent = message;
  els.toast.classList.add('show');
  setTimeout(() => els.toast.classList.remove('show'), 5000);
}

function formatDate(value) {
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(value));
}

function escapeHtml(value = '') {
  return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#039;');
}

async function loadUsers() {
  const data = await api('/api/users');
  state.users = data.users;
  if (!state.users.find((u) => u.id === state.currentUserId)) state.currentUserId = state.users[0]?.id || '';
  els.userSelect.innerHTML = state.users.map((u) => `<option value="${u.id}">${escapeHtml(u.name)} (${escapeHtml(u.email)})</option>`).join('');
  els.userSelect.value = state.currentUserId;
}

async function loadDocuments() {
  const data = await api('/api/documents');
  state.documents = data.documents;
  renderDocList();
}

function renderDocSection(title, docs) {
  if (!docs.length) return `<li class="section-title">${title}</li><li class="empty-mini">None yet.</li>`;
  return `<li class="section-title">${title}</li>` + docs.map((doc) => `
    <li>
      <button type="button" data-doc-id="${doc.id}" class="${state.activeDoc?.id === doc.id ? 'active' : ''}">
        <span class="doc-title">${escapeHtml(doc.title)}</span>
        <span class="doc-meta"><span>${doc.access === 'owned' ? 'Owned by you' : `Shared by ${escapeHtml(doc.ownerName)}`}</span><span>${formatDate(doc.updatedAt)}</span></span>
      </button>
    </li>`).join('');
}

function renderDocList() {
  const owned = state.documents.filter((doc) => doc.access === 'owned');
  const shared = state.documents.filter((doc) => doc.access === 'shared');
  els.docList.innerHTML = renderDocSection('Owned by me', owned) + renderDocSection('Shared with me', shared);
}

async function openDocument(id) {
  const data = await api(`/api/documents/${id}`);
  state.activeDoc = data.document;
  els.emptyState.classList.add('hidden');
  els.editorForm.classList.remove('hidden');
  els.titleInput.value = state.activeDoc.title;
  els.editor.innerHTML = state.activeDoc.content;
  const owner = state.users.find((u) => u.id === state.activeDoc.ownerId);
  const isOwner = state.activeDoc.ownerId === state.currentUserId;
  els.accessLabel.textContent = isOwner ? 'You own this document.' : `Shared with you by ${owner?.name || 'another user'}.`;
  els.sharePanel.classList.toggle('hidden', !isOwner);
  populateShareSelect();
  renderDocList();
}

function populateShareSelect() {
  const doc = state.activeDoc;
  if (!doc) return;
  els.shareSelect.innerHTML = state.users
    .filter((u) => u.id !== doc.ownerId && !doc.sharedWith.includes(u.id))
    .map((u) => `<option value="${u.id}">${escapeHtml(u.name)} (${escapeHtml(u.email)})</option>`)
    .join('');
  els.shareBtn.disabled = els.shareSelect.options.length === 0;
}

async function createBlankDocument() {
  const data = await api('/api/documents', {
    method: 'POST',
    body: JSON.stringify({ title: 'Untitled document', content: '<h1>Untitled document</h1><p>Start writing here...</p>' })
  });
  await loadDocuments();
  await openDocument(data.document.id);
  els.titleInput.focus();
}

async function saveActiveDocument(event) {
  event.preventDefault();
  if (!state.activeDoc) return;
  els.saveStatus.textContent = 'Saving...';
  try {
    const data = await api(`/api/documents/${state.activeDoc.id}`, {
      method: 'PUT',
      body: JSON.stringify({ title: els.titleInput.value, content: els.editor.innerHTML })
    });
    state.activeDoc = data.document;
    els.saveStatus.textContent = `Saved at ${new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`;
    await loadDocuments();
  } catch (err) {
    els.saveStatus.textContent = '';
    showError(err.message);
  }
}

async function shareActiveDocument() {
  if (!state.activeDoc || !els.shareSelect.value) return;
  try {
    const selectedName = els.shareSelect.options[els.shareSelect.selectedIndex]?.textContent || 'selected user';
    const data = await api(`/api/documents/${state.activeDoc.id}/share`, {
      method: 'POST',
      body: JSON.stringify({ targetUserId: els.shareSelect.value })
    });
    state.activeDoc = data.document;
    await loadDocuments();
    populateShareSelect();
    els.saveStatus.textContent = `Access granted to ${selectedName}. Switch users to see it under Shared with me.`;
  } catch (err) {
    showError(err.message);
  }
}

async function importFile(file) {
  const text = await file.text();
  const data = await api('/api/import', {
    method: 'POST',
    body: JSON.stringify({ filename: file.name, text })
  });
  await loadDocuments();
  await openDocument(data.document.id);
}

document.querySelectorAll('[data-command]').forEach((button) => {
  button.addEventListener('click', () => {
    els.editor.focus();
    document.execCommand(button.dataset.command, false, button.dataset.value || null);
  });
});

els.docList.addEventListener('click', (event) => {
  const button = event.target.closest('[data-doc-id]');
  if (button) openDocument(button.dataset.docId).catch((err) => showError(err.message));
});

els.newDocBtn.addEventListener('click', () => createBlankDocument().catch((err) => showError(err.message)));
els.editorForm.addEventListener('submit', saveActiveDocument);
els.shareBtn.addEventListener('click', () => shareActiveDocument());
els.userSelect.addEventListener('change', async () => {
  state.currentUserId = els.userSelect.value;
  state.activeDoc = null;
  els.editorForm.classList.add('hidden');
  els.emptyState.classList.remove('hidden');
  await loadDocuments();
});
els.fileInput.addEventListener('change', async () => {
  const file = els.fileInput.files[0];
  if (!file) return;
  try { await importFile(file); }
  catch (err) { showError(err.message); }
  finally { els.fileInput.value = ''; }
});

(async function init() {
  try {
    await loadUsers();
    await loadDocuments();
    if (state.documents[0]) await openDocument(state.documents[0].id);
  } catch (err) {
    els.userSelect.innerHTML = '<option>Backend not connected</option>';
    showError(err.message);
  }
})();
