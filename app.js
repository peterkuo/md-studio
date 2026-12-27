'use strict';

(() => {
  const el = id => document.getElementById(id);
  const LANG_KEY = 'md-studio.language';

  // Global error escape hatch (never leave a dead white screen)
  function showRuntimeError() {
    const banner = el('errorBanner');
    if (banner) banner.hidden = false;
  }
  window.addEventListener('error', showRuntimeError);
  window.addEventListener('unhandledrejection', showRuntimeError);

  const errorReload = el('errorReload');
  if (errorReload) errorReload.onclick = () => location.assign(location.href);

  // Toast / Undo helper (Top Layer popover="manual" per R098)
  const toastEl = el('toast');
  const toastText = el('toastText');
  const toastAction = el('toastAction');
  let toastTimer = 0;
  let toastCallback = null;

  function hideToast() {
    clearTimeout(toastTimer);
    toastCallback = null;
    if (!toastEl) return;
    toastEl.classList.remove('show');
    if (toastAction) toastAction.hidden = true;
    if (typeof toastEl.hidePopover === 'function') {
      try { if (toastEl.matches(':popover-open')) toastEl.hidePopover(); } catch {}
    }
  }

  function showToast(message, durationMs = 1800, actionLabel = '', onAction = null) {
    if (!toastEl || !toastText) return;
    clearTimeout(toastTimer);
    toastText.textContent = String(message ?? '');
    toastCallback = typeof onAction === 'function' ? onAction : null;
    if (toastAction) {
      if (actionLabel && toastCallback) {
        toastAction.textContent = actionLabel;
        toastAction.hidden = false;
      } else {
        toastAction.hidden = true;
      }
    }
    if (typeof toastEl.showPopover === 'function') {
      try { if (toastEl.matches(':popover-open')) toastEl.hidePopover(); } catch {}
      try { toastEl.showPopover(); } catch {}
    }
    toastEl.classList.add('show');
    toastTimer = setTimeout(hideToast, durationMs);
  }

  if (toastAction) {
    toastAction.onclick = () => {
      const fn = toastCallback;
      hideToast();
      if (fn) fn();
    };
  }

  // Language setup
  const languageSelect = el('language');
  let langChoice = matchLanguage(new URLSearchParams(location.search).get('lang'));
  try { langChoice ||= matchLanguage(localStorage.getItem(LANG_KEY)); } catch {}

  function currentLang() {
    return langChoice || detectLanguage(navigator.languages, navigator.language);
  }
  function dict() {
    return messages[currentLang()] || messages.en;
  }

  // Version display: pure RELEASE in version.js, "v001 · Beta" in header
  const versionNode = el('version');
  if (versionNode) {
    const betaLabel = (messages[currentLang()] || messages.en).betaBadge || 'Beta';
    versionNode.textContent = RELEASE + ' · ' + betaLabel;
  }

  languageSelect.add(new Option('', 'auto'));
  for (const [code, text] of Object.entries(messages)) {
    languageSelect.add(new Option(text.name, code));
  }

  // Load state safely
  let state = MDStorage.loadState(currentLang());
  let dirty = false;
  let saveTimer = 0;
  let renderRaf = 0;
  let deletedBuffer = null;
  let undoBarTimer = 0;
  let renamingId = null;

  function hideNotesUndo() {
    clearTimeout(undoBarTimer);
    const bar = el('notesUndoBar');
    if (bar) bar.hidden = true;
  }

  function restoreDeletedNote() {
    if (!deletedBuffer) return;
    const b = deletedBuffer;
    deletedBuffer = null;
    hideNotesUndo();
    hideToast();
    state.notes.splice(Math.min(b.index, state.notes.length), 0, b.note);
    state.activeId = b.note.id;
    persistStateNow();
    loadActiveNoteIntoEditor();
    if (el('notesDialog').open) renderNotesList();
  }

  const notesUndoBtn = el('notesUndoBtn');
  if (notesUndoBtn) notesUndoBtn.onclick = restoreDeletedNote;

  // Exposed for site.js manual update guard
  window.__mdCanApplyUpdate = () => !dirty;

  function activeNote() {
    return state.notes.find(n => n.id === state.activeId) || state.notes[0];
  }

  function applyPrefs() {
    document.documentElement.dataset.theme = state.prefs.theme;
    const preview = el('preview');
    if (preview) preview.classList.toggle('is-serif', state.prefs.font === 'serif');
    const editor = el('editor');
    if (editor) editor.classList.toggle('no-wrap', !state.prefs.lineWrap);
    document.documentElement.style.setProperty('--split-pct', state.prefs.splitPct + '%');
    const handle = el('splitHandle');
    if (handle) handle.setAttribute('aria-valuenow', String(state.prefs.splitPct));
    el('themeSelect').value = state.prefs.theme;
    el('fontSelect').value = state.prefs.font;
    el('scrollSyncToggle').checked = state.prefs.scrollSync;
    el('lineWrapToggle').checked = state.prefs.lineWrap;
  }

  function persistStateNow() {
    clearTimeout(saveTimer);
    const ok = MDStorage.saveState(state);
    dirty = false;
    const saveEl = el('saveStatus');
    if (saveEl) {
      saveEl.textContent = ok ? dict().savedLocal : dict().storageWarn;
      saveEl.classList.toggle('is-warn', !ok);
    }
    return ok;
  }

  function scheduleSave() {
    dirty = true;
    const saveEl = el('saveStatus');
    if (saveEl) {
      saveEl.textContent = dict().unsaved;
      saveEl.classList.remove('is-warn');
    }
    clearTimeout(saveTimer);
    saveTimer = setTimeout(persistStateNow, 300);
  }

  function renderPreview() {
    const note = activeNote();
    const t = dict();
    const source = note ? note.content : '';
    const preview = el('preview');
    const result = MDStudio.parse(source, { copyLabel: t.copyCode });
    if (source.trim()) {
      preview.innerHTML = result.html;
    } else {
      preview.innerHTML = `<p class="empty-msg">${MDStudio.escapeHtml(t.emptyPreview)}</p>`;
    }

    // Update stats (tabular-nums)
    const st = MDStudio.stats(source);
    el('docStats').textContent = `${st.words} ${t.wordsUnit} · ${st.chars} ${t.charsUnit} · ${st.minutes} ${t.minRead}`;
    el('activeNoteTitle').textContent = note ? note.title : '';

    // Update TOC inside Help
    const tocList = el('tocList');
    const tocEmpty = el('tocEmpty');
    tocList.replaceChildren();
    if (!result.toc.length) {
      tocEmpty.hidden = false;
    } else {
      tocEmpty.hidden = true;
      for (const item of result.toc) {
        const li = document.createElement('li');
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = item.text;
        if (item.level === 2) btn.className = 'toc-lvl-2';
        else if (item.level >= 3) btn.className = 'toc-lvl-3';
        btn.onclick = () => {
          el('helpDialog').close();
          setMobileView('preview');
          const target = document.getElementById(item.id);
          if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        };
        li.append(btn);
        tocList.append(li);
      }
    }
  }

  function scheduleRender() {
    if (renderRaf) return;
    renderRaf = requestAnimationFrame(() => {
      renderRaf = 0;
      renderPreview();
    });
  }

  function loadActiveNoteIntoEditor() {
    const note = activeNote();
    const editor = el('editor');
    editor.value = note ? note.content : '';
    renderPreview();
  }

  // Translation
  function translate() {
    const code = currentLang();
    const t = messages[code] || messages.en;
    document.documentElement.lang = code;
    document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
    document.title = t.pageTitle;
    if (versionNode) versionNode.textContent = RELEASE + ' · ' + (t.betaBadge || 'Beta');
    languageSelect.options[0].textContent = t.auto;
    languageSelect.value = langChoice || 'auto';

    for (const node of document.querySelectorAll('[data-text]')) {
      const key = node.dataset.text;
      if (Object.hasOwn(t, key)) node.textContent = t[key];
    }
    for (const id of ['language', 'help', 'close']) {
      const node = el(id);
      if (node) node.setAttribute('aria-label', t[id]);
    }
    el('notesClose').setAttribute('aria-label', t.close);
    el('exportClose').setAttribute('aria-label', t.close);
    el('editor').setAttribute('aria-label', t.paneWriteLabel);
    el('editor').placeholder = t.editorPlaceholder;
    el('previewPane').setAttribute('aria-label', t.panePreviewLabel);
    el('splitHandle').setAttribute('aria-label', t.splitLabel);
    el('toolbar').setAttribute('aria-label', t.toolbarLabel);
    el('noteSearch').placeholder = t.searchNotes;
    el('noteSearch').setAttribute('aria-label', t.searchNotes);

    const tbMap = {
      tbHeading: t.tbHeading, tbBold: t.tbBold, tbItalic: t.tbItalic, tbStrike: t.tbStrike,
      tbCode: t.tbCode, tbCodeBlock: t.tbCodeBlock, tbQuote: t.tbQuote, tbList: t.tbList,
      tbTask: t.tbTask, tbLink: t.tbLink, tbTable: t.tbTable, tbMath: t.tbMath, tbRule: t.tbRule
    };
    for (const [id, label] of Object.entries(tbMap)) {
      const btn = el(id);
      if (btn) { btn.title = label; btn.setAttribute('aria-label', label); }
    }

    const fb = el('feedback');
    if (fb) {
      const params = new URLSearchParams({ app: 'md-studio', v: RELEASE, lang: code });
      fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
    }
    renderPreview();
    if (el('notesDialog').open) renderNotesList();
  }

  languageSelect.onchange = () => {
    langChoice = matchLanguage(languageSelect.value);
    try {
      if (langChoice) localStorage.setItem(LANG_KEY, langChoice);
      else localStorage.removeItem(LANG_KEY);
    } catch {}
    if (location.protocol !== 'file:') {
      const url = new URL(location.href);
      url.searchParams.delete('lang');
      history.replaceState(null, '', url);
    }
    translate();
  };
  window.addEventListener('languagechange', () => { if (!langChoice) translate(); });

  // Mobile Write/Preview switch
  function setMobileView(view) {
    const ws = el('workspace');
    ws.dataset.mobileView = view;
    el('modeWrite').setAttribute('aria-selected', String(view === 'write'));
    el('modePreview').setAttribute('aria-selected', String(view === 'preview'));
    const isNarrow = matchMedia('(max-width: 767px)').matches;
    el('toolbar').hidden = isNarrow && view === 'preview';
  }
  el('modeWrite').onclick = () => setMobileView('write');
  el('modePreview').onclick = () => { renderPreview(); setMobileView('preview'); };
  window.addEventListener('resize', () => {
    const isNarrow = matchMedia('(max-width: 767px)').matches;
    if (!isNarrow) el('toolbar').hidden = false;
    else setMobileView(el('workspace').dataset.mobileView || 'write');
  });

  // Editor input + live render
  const editor = el('editor');
  editor.addEventListener('input', () => {
    const note = activeNote();
    if (!note) return;
    note.content = editor.value;
    note.updatedAt = Date.now();
    scheduleSave();
    scheduleRender();
  });

  // Interactive formatting insertion (preserves undo where supported)
  function replaceSelection(text, selStartOffset = null, selEndOffset = null) {
    editor.focus();
    const start = editor.selectionStart;
    const end = editor.selectionEnd;
    editor.setRangeText(text, start, end, 'end');
    if (selStartOffset !== null && selEndOffset !== null) {
      editor.setSelectionRange(start + selStartOffset, start + selEndOffset);
    }
    editor.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function applyMarkdownAction(action) {
    const start = editor.selectionStart;
    const end = editor.selectionEnd;
    const selected = editor.value.slice(start, end);
    switch (action) {
      case 'heading': replaceSelection('## ' + (selected || 'Heading'), 3, 3 + (selected || 'Heading').length); break;
      case 'bold': replaceSelection(`**${selected || 'bold'}**`, 2, 2 + (selected || 'bold').length); break;
      case 'italic': replaceSelection(`*${selected || 'italic'}*`, 1, 1 + (selected || 'italic').length); break;
      case 'strike': replaceSelection(`~~${selected || 'text'}~~`, 2, 2 + (selected || 'text').length); break;
      case 'code': replaceSelection('`' + (selected || 'code') + '`', 1, 1 + (selected || 'code').length); break;
      case 'codeblock': {
        const body = selected || 'console.log("hello");';
        replaceSelection(`\n\`\`\`js\n${body}\n\`\`\`\n`, 7, 7 + body.length);
        break;
      }
      case 'quote': replaceSelection('> ' + (selected || 'Quote').replaceAll('\n', '\n> ')); break;
      case 'list': replaceSelection('- ' + (selected || 'Item').replaceAll('\n', '\n- ')); break;
      case 'task': replaceSelection('- [ ] ' + (selected || 'Task').replaceAll('\n', '\n- [ ] ')); break;
      case 'link': {
        const label = selected || 'Link text';
        replaceSelection(`[${label}](https://example.com)`, label.length + 3, label.length + 22);
        break;
      }
      case 'table':
        replaceSelection('\n| Column A | Column B |\n| :--- | ---: |\n| Item 1 | Value 1 |\n| Item 2 | Value 2 |\n');
        break;
      case 'math':
        replaceSelection('\n$$\nE = mc^2\n$$\n', 4, 12);
        break;
      case 'rule':
        replaceSelection('\n---\n');
        break;
    }
  }

  for (const btn of document.querySelectorAll('#toolbar .tb-btn')) {
    btn.onclick = () => applyMarkdownAction(btn.dataset.md);
  }

  // Editor keyboard shortcuts
  editor.addEventListener('keydown', e => {
    if (e.key === 'Tab') {
      e.preventDefault();
      replaceSelection('  ');
      return;
    }
    const mod = e.ctrlKey || e.metaKey;
    if (!mod || e.altKey || e.shiftKey) return;
    const key = e.key.toLowerCase();
    if (key === 'b') { e.preventDefault(); applyMarkdownAction('bold'); }
    else if (key === 'i') { e.preventDefault(); applyMarkdownAction('italic'); }
    else if (key === 'k') { e.preventDefault(); applyMarkdownAction('link'); }
  });

  // Global shortcuts (? to open Help when not typing)
  document.addEventListener('keydown', e => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    const tag = document.activeElement?.tagName;
    if (e.key === '?' && tag !== 'TEXTAREA' && tag !== 'INPUT') {
      e.preventDefault();
      if (!el('helpDialog').open) el('helpDialog').showModal();
    }
  });

  // Interactive preview: task checkboxes + copy code buttons
  const preview = el('preview');
  preview.addEventListener('change', e => {
    const target = e.target;
    if (!(target instanceof HTMLInputElement) || target.type !== 'checkbox') return;
    const lineStr = target.dataset.taskLine;
    if (lineStr === undefined) return;
    const note = activeNote();
    if (!note) return;
    note.content = MDStudio.toggleTaskLine(note.content, Number(lineStr), target.checked);
    note.updatedAt = Date.now();
    editor.value = note.content;
    scheduleSave();
    scheduleRender();
  });

  preview.addEventListener('click', async e => {
    const btn = e.target.closest('[data-copy-code]');
    if (!btn) return;
    const block = btn.closest('.md-code-block');
    const codeText = block?.querySelector('code')?.textContent || '';
    const ok = await MDExport.copyText(codeText);
    const t = dict();
    if (ok) {
      btn.textContent = t.copiedCode;
      setTimeout(() => { btn.textContent = t.copyCode; }, 1400);
    } else {
      showToast(t.copyFailed);
    }
  });

  // Proportional scroll sync
  let syncLock = null;
  let syncTimer = 0;
  function syncScroll(from, to, sourceName) {
    if (!state.prefs.scrollSync) return;
    if (syncLock && syncLock !== sourceName) return;
    const fromMax = from.scrollHeight - from.clientHeight;
    const toMax = to.scrollHeight - to.clientHeight;
    if (fromMax <= 0 || toMax <= 0) return;
    syncLock = sourceName;
    clearTimeout(syncTimer);
    to.scrollTop = (from.scrollTop / fromMax) * toMax;
    syncTimer = setTimeout(() => { syncLock = null; }, 60);
  }
  const previewPane = el('previewPane');
  editor.addEventListener('scroll', () => syncScroll(editor, previewPane, 'editor'));
  previewPane.addEventListener('scroll', () => syncScroll(previewPane, editor, 'preview'));

  // Draggable split divider (desktop)
  const splitHandle = el('splitHandle');
  const workspace = el('workspace');
  let dragging = false;
  function setSplit(pct) {
    const clamped = Math.max(25, Math.min(75, Math.round(pct)));
    state.prefs.splitPct = clamped;
    document.documentElement.style.setProperty('--split-pct', clamped + '%');
    splitHandle.setAttribute('aria-valuenow', String(clamped));
  }
  splitHandle.addEventListener('pointerdown', e => {
    dragging = true;
    splitHandle.setPointerCapture(e.pointerId);
  });
  splitHandle.addEventListener('pointermove', e => {
    if (!dragging) return;
    const rect = workspace.getBoundingClientRect();
    const isRtl = document.documentElement.dir === 'rtl';
    const raw = isRtl ? ((rect.right - e.clientX) / rect.width) * 100 : ((e.clientX - rect.left) / rect.width) * 100;
    setSplit(raw);
  });
  splitHandle.addEventListener('pointerup', () => {
    if (!dragging) return;
    dragging = false;
    persistStateNow();
  });
  splitHandle.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') { setSplit(state.prefs.splitPct - 5); persistStateNow(); }
    else if (e.key === 'ArrowRight') { setSplit(state.prefs.splitPct + 5); persistStateNow(); }
  });

  // Notes drawer CRUD + Undo delete (R099)
  const notesDialog = el('notesDialog');
  const noteSearch = el('noteSearch');
  const renameForm = el('renameForm');
  const renameInput = el('renameInput');

  function formatTime(ts) {
    try {
      return new Intl.DateTimeFormat(currentLang(), { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(ts);
    } catch {
      return new Date(ts).toISOString().slice(0, 16).replace('T', ' ');
    }
  }

  function renderNotesList() {
    const list = el('noteList');
    const empty = el('notesEmpty');
    const q = noteSearch.value.trim().toLowerCase();
    const sorted = [...state.notes].sort((a, b) => b.updatedAt - a.updatedAt);
    const filtered = q
      ? sorted.filter(n => n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q))
      : sorted;
    list.replaceChildren();
    empty.hidden = filtered.length > 0;
    const t = dict();

    for (const note of filtered) {
      const li = document.createElement('li');
      li.className = 'note-item' + (note.id === state.activeId ? ' is-active' : '');

      const pick = document.createElement('button');
      pick.type = 'button';
      pick.className = 'note-select';
      const titleSpan = document.createElement('span');
      titleSpan.className = 'note-item-title';
      titleSpan.textContent = note.title;
      const metaSpan = document.createElement('span');
      metaSpan.className = 'note-item-meta';
      const st = MDStudio.stats(note.content);
      metaSpan.textContent = `${st.words} ${t.wordsUnit} · ${formatTime(note.updatedAt)}`;
      pick.append(titleSpan, metaSpan);
      pick.onclick = () => {
        state.activeId = note.id;
        persistStateNow();
        loadActiveNoteIntoEditor();
        notesDialog.close();
      };

      const actions = document.createElement('div');
      actions.className = 'note-item-actions';

      const renameBtn = document.createElement('button');
      renameBtn.type = 'button';
      renameBtn.textContent = t.renameNote;
      renameBtn.onclick = () => {
        renamingId = note.id;
        renameInput.value = note.title;
        renameForm.hidden = false;
        renameInput.focus();
        renameInput.select();
      };

      const dupBtn = document.createElement('button');
      dupBtn.type = 'button';
      dupBtn.textContent = t.duplicateNote;
      dupBtn.onclick = () => {
        const copy = {
          id: MDStorage.makeId(),
          title: note.title + ' (copy)',
          content: note.content,
          updatedAt: Date.now()
        };
        state.notes.unshift(copy);
        state.activeId = copy.id;
        persistStateNow();
        loadActiveNoteIntoEditor();
        renderNotesList();
        showToast(t.noteDuplicated);
      };

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'is-danger';
      delBtn.textContent = t.deleteNote;
      delBtn.onclick = () => {
        const idx = state.notes.findIndex(n => n.id === note.id);
        if (idx === -1) return;
        const removed = state.notes[idx];
        deletedBuffer = { note: removed, index: idx, wasActive: state.activeId === removed.id };
        state.notes.splice(idx, 1);
        if (!state.notes.length) {
          state.notes.push({ id: MDStorage.makeId(), title: t.untitledNote, content: '', updatedAt: Date.now() });
        }
        if (deletedBuffer.wasActive || !state.notes.some(n => n.id === state.activeId)) {
          state.activeId = state.notes[0].id;
        }
        persistStateNow();
        loadActiveNoteIntoEditor();
        renderNotesList();
        const bar = el('notesUndoBar');
        const undoText = el('notesUndoText');
        if (bar && undoText) {
          undoText.textContent = t.noteDeleted;
          bar.hidden = false;
          clearTimeout(undoBarTimer);
          undoBarTimer = setTimeout(hideNotesUndo, 5000);
        }
        if (!notesDialog.open) {
          showToast(t.noteDeleted, 4500, t.undo, restoreDeletedNote);
        }
      };

      actions.append(renameBtn, dupBtn, delBtn);
      li.append(pick, actions);
      list.append(li);
    }
  }

  el('notesBtn').onclick = () => {
    renameForm.hidden = true;
    renamingId = null;
    if (!deletedBuffer) hideNotesUndo();
    renderNotesList();
    notesDialog.showModal();
  };
  noteSearch.addEventListener('input', renderNotesList);

  el('newNoteBtn').onclick = () => {
    const t = dict();
    const note = {
      id: MDStorage.makeId(),
      title: t.untitledNote,
      content: `# ${t.untitledNote}\n\n`,
      updatedAt: Date.now()
    };
    state.notes.unshift(note);
    state.activeId = note.id;
    persistStateNow();
    loadActiveNoteIntoEditor();
    notesDialog.close();
    setMobileView('write');
    editor.focus();
    showToast(t.noteCreated);
  };

  renameForm.addEventListener('submit', e => {
    e.preventDefault();
    const target = state.notes.find(n => n.id === renamingId);
    const val = renameInput.value.trim();
    if (target && val) {
      target.title = val;
      target.updatedAt = Date.now();
      persistStateNow();
      renderPreview();
      showToast(dict().noteRenamed);
    }
    renameForm.hidden = true;
    renamingId = null;
    renderNotesList();
  });
  el('renameCancel').onclick = () => {
    renameForm.hidden = true;
    renamingId = null;
  };

  // Export & Backup dialog
  const exportDialog = el('exportDialog');
  el('exportBtn').onclick = () => exportDialog.showModal();

  el('exportHtmlBtn').onclick = () => {
    const note = activeNote();
    MDExport.exportHtml(note.title, note.content, state.prefs.font, currentLang());
    showToast(dict().exportDoneHtml);
  };
  el('exportPdfBtn').onclick = () => {
    const note = activeNote();
    exportDialog.close();
    showToast(dict().exportPrintHint, 2600);
    MDExport.exportPdf(note.title);
  };
  el('exportMdBtn').onclick = () => {
    const note = activeNote();
    MDExport.exportMarkdown(note.title, note.content);
    showToast(dict().exportDoneMd);
  };
  el('copyHtmlBtn').onclick = async () => {
    const note = activeNote();
    const html = MDStudio.parse(note.content, { standalone: true }).html;
    const ok = await MDExport.copyText(html);
    showToast(ok ? dict().copiedHtml : dict().copyFailed);
  };
  el('copyMdBtn').onclick = async () => {
    const note = activeNote();
    const ok = await MDExport.copyText(note.content);
    showToast(ok ? dict().copiedMd : dict().copyFailed);
  };

  el('importMdBtn').onclick = () => el('importMdInput').click();
  el('importMdInput').onchange = async e => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { showToast(dict().importTooLarge, 3000); return; }
    try {
      const content = await file.text();
      const title = file.name.replace(/\.(md|markdown|txt)$/i, '').trim() || dict().untitledNote;
      const note = { id: MDStorage.makeId(), title, content, updatedAt: Date.now() };
      state.notes.unshift(note);
      state.activeId = note.id;
      persistStateNow();
      loadActiveNoteIntoEditor();
      exportDialog.close();
      showToast(dict().importedNote);
    } catch {
      showToast(dict().restoreInvalid, 3000);
    }
  };

  el('backupJsonBtn').onclick = () => {
    persistStateNow();
    MDExport.exportBackup(state);
    showToast(dict().exportDoneJson);
  };

  const confirmDialog = el('confirmDialog');
  let confirmResolver = null;
  function openConfirmDialog(message) {
    return new Promise(resolve => {
      confirmResolver = resolve;
      el('confirmMessage').textContent = message;
      confirmDialog.showModal();
    });
  }
  function finishConfirm(ok) {
    if (confirmDialog.open) confirmDialog.close();
    const r = confirmResolver;
    confirmResolver = null;
    if (r) r(ok);
  }
  el('confirmOkBtn').onclick = () => finishConfirm(true);
  el('confirmCancelBtn').onclick = () => finishConfirm(false);
  confirmDialog.addEventListener('close', () => { if (confirmResolver) finishConfirm(false); });

  el('restoreJsonBtn').onclick = () => el('restoreJsonInput').click();
  el('restoreJsonInput').onchange = async e => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const data = MDStorage.parseBackupPayload(text);
      if (!(await openConfirmDialog(dict().restoreConfirm))) return;
      const map = new Map(state.notes.map(n => [n.id, n]));
      for (const incoming of data.notes) map.set(incoming.id, incoming);
      state.notes = [...map.values()].sort((a, b) => b.updatedAt - a.updatedAt);
      if (data.prefs) state.prefs = data.prefs;
      if (!state.notes.some(n => n.id === state.activeId)) state.activeId = state.notes[0].id;
      applyPrefs();
      persistStateNow();
      loadActiveNoteIntoEditor();
      exportDialog.close();
      showToast(dict().restoreDone.replace('{n}', String(data.notes.length)), 2800);
    } catch {
      showToast(dict().restoreInvalid, 3200);
    }
  };

  // Help dialog & preferences & Share (R053)
  const helpDialog = el('helpDialog');
  el('help').onclick = () => {
    renderPreview();
    helpDialog.showModal();
  };

  el('themeSelect').onchange = e => {
    state.prefs.theme = e.target.value;
    applyPrefs();
    persistStateNow();
  };
  el('fontSelect').onchange = e => {
    state.prefs.font = e.target.value;
    applyPrefs();
    persistStateNow();
  };
  el('scrollSyncToggle').onchange = e => {
    state.prefs.scrollSync = e.target.checked;
    persistStateNow();
  };
  el('lineWrapToggle').onchange = e => {
    state.prefs.lineWrap = e.target.checked;
    applyPrefs();
    persistStateNow();
  };

  el('shareBtn').onclick = async () => {
    const t = dict();
    const shareUrl = 'https://peterkuo.github.io/md-studio/';
    const summary = `${t.shareText}\n${shareUrl}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: t.appName, text: t.shareText, url: shareUrl });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    const ok = await MDExport.copyText(summary);
    showToast(ok ? t.shareCopied : t.copyFailed);
  };

  // Flush unsaved edits cleanly before unload
  window.addEventListener('pagehide', () => { if (dirty) persistStateNow(); });

  // Boot
  applyPrefs();
  loadActiveNoteIntoEditor();
  translate();
})();
