const $ = (id) => document.getElementById(id);

const tabsEl = $('tabs');
const viewsEl = $('views');
const omnibox = $('omnibox');
const backBtn = $('back');
const forwardBtn = $('forward');
const reloadBtn = $('reload');
const reloadIcon = $('reload-icon');
const reloadSpinner = $('reload-spinner');
const newTabBtn = $('new-tab');
const shieldBtn = $('shield');
const blockedBadge = $('blocked-badge');
const panel = $('privacy-panel');
const panelBlocked = $('panel-blocked');

const NEWTAB_SRC = new URL('newtab.html', window.location.href).href;
const SEARCH = 'https://duckduckgo.com/?q=';

let tabs = [];
let activeId = null;
let seq = 0;

function isNewTabUrl(url) {
  if (!url) return true;
  if (url === 'about:blank') return true;
  return /\/newtab\.html(?:[?#].*)?$/i.test(url);
}

function displayUrl(url) {
  return isNewTabUrl(url) ? '' : url;
}

function toUrl(input) {
  const text = input.trim();
  if (!text) return null;
  if (/^(https?|about|file):/i.test(text)) return text;
  const looksLikeHost =
    /^[\w-]+(\.[\w-]+)+(:\d+)?([/?#].*)?$/.test(text) ||
    /^localhost(:\d+)?([/?#].*)?$/i.test(text);
  if (looksLikeHost) return 'https://' + text;
  return SEARCH + encodeURIComponent(text);
}

function activeTab() {
  return tabs.find((t) => t.id === activeId) || null;
}

function activeWebview() {
  const tab = activeTab();
  return tab ? tab.view : null;
}

function updateTabLabel(tab) {
  const title = isNewTabUrl(tab.url) ? 'New Tab' : tab.title || 'Untitled';
  tab.titleEl.textContent = title;
  tab.el.title = title;
}

function createTabElement(tab) {
  const el = document.createElement('div');
  el.className = 'tab';
  el.dataset.id = String(tab.id);
  el.setAttribute('role', 'tab');

  const dot = document.createElement('span');
  dot.className = 'tab-dot';

  const titleEl = document.createElement('span');
  titleEl.className = 'tab-title';

  const close = document.createElement('button');
  close.className = 'tab-close';
  close.title = 'Close tab';
  close.setAttribute('aria-label', 'Close tab');
  close.innerHTML =
    '<svg viewBox="0 0 12 12" width="11" height="11"><path d="M3 3l6 6M9 3l-6 6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>';

  el.append(dot, titleEl, close);
  tab.el = el;
  tab.titleEl = titleEl;

  el.addEventListener('click', () => activateTab(tab.id));
  el.addEventListener('auxclick', (e) => {
    if (e.button === 1) closeTab(tab.id);
  });
  close.addEventListener('click', (e) => {
    e.stopPropagation();
    closeTab(tab.id);
  });

  updateTabLabel(tab);
  return el;
}

function createTab(rawUrl) {
  const id = ++seq;
  let url = rawUrl || NEWTAB_SRC;
  if (rawUrl && !/^(https?|file|about):/i.test(rawUrl)) url = toUrl(rawUrl) || NEWTAB_SRC;

  const view = document.createElement('webview');
  view.setAttribute('partition', 'lily-private');
  view.setAttribute('webpreferences', 'contextIsolation=yes,nodeIntegration=no,sandbox=yes');
  view.src = url;

  const tab = {
    id,
    url,
    title: isNewTabUrl(url) ? 'New Tab' : '',
    loading: false,
    view,
  };

  const el = createTabElement(tab);
  tabsEl.appendChild(el);
  viewsEl.appendChild(view);
  tabs.push(tab);

  view.addEventListener('did-start-loading', () => {
    tab.loading = true;
    tab.el.classList.add('loading');
    if (activeId === tab.id) updateNav();
  });

  view.addEventListener('did-stop-loading', () => {
    tab.loading = false;
    tab.el.classList.remove('loading');
    if (activeId === tab.id) updateNav();
  });

  view.addEventListener('page-title-updated', (e) => {
    tab.title = e.title || '';
    updateTabLabel(tab);
  });

  view.addEventListener('did-navigate', (e) => {
    tab.url = e.url;
    updateTabLabel(tab);
    if (activeId === tab.id) {
      syncOmnibox();
      updateNav();
    }
  });

  view.addEventListener('did-navigate-in-page', (e) => {
    if (!e.isMainFrame) return;
    tab.url = e.url;
    if (activeId === tab.id) {
      syncOmnibox();
      updateNav();
    }
  });

  view.addEventListener('did-fail-load', (e) => {
    if (e.errorCode === -3 || e.isMainFrame === false) return;
    tab.title = 'Page not available';
    updateTabLabel(tab);
  });

  view.addEventListener('dom-ready', () => {
    if (activeId === tab.id) updateNav();
  });

  activateTab(id);
  return tab;
}

function closeTab(id) {
  const index = tabs.findIndex((t) => t.id === id);
  if (index === -1) return;
  const [tab] = tabs.splice(index, 1);

  tab.el.remove();
  try {
    tab.view.remove();
  } catch (_) {}

  if (activeId === id) {
    const next = tabs[index] || tabs[index - 1] || null;
    if (next) {
      activateTab(next.id);
    } else {
      activeId = null;
      createTab();
    }
  }
  updateNav();
}

function activateTab(id) {
  const tab = tabs.find((t) => t.id === id);
  if (!tab) return;
  activeId = id;

  for (const t of tabs) {
    t.el.classList.toggle('active', t.id === id);
    t.view.classList.toggle('active', t.id === id);
  }

  syncOmnibox();
  updateNav();
  tab.el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

function syncOmnibox() {
  const tab = activeTab();
  const value = tab ? displayUrl(tab.url) : '';
  if (document.activeElement !== omnibox) {
    omnibox.value = value;
  }
}

function updateNav() {
  const tab = activeTab();
  if (!tab) {
    backBtn.disabled = true;
    forwardBtn.disabled = true;
    reloadSpinner.hidden = true;
    reloadIcon.hidden = false;
    return;
  }

  try {
    backBtn.disabled = !tab.view.canGoBack();
    forwardBtn.disabled = !tab.view.canGoForward();
  } catch (_) {
    backBtn.disabled = true;
    forwardBtn.disabled = true;
  }

  const loading = tab.loading;
  reloadSpinner.hidden = !loading;
  reloadIcon.hidden = loading;
}

function navigate(input) {
  const url = toUrl(input);
  if (!url) return;
  const tab = activeTab() || createTab();
  if (url === NEWTAB_SRC) {
    tab.view.loadURL(NEWTAB_SRC);
  } else {
    tab.view.loadURL(url).catch(() => {});
  }
  omnibox.blur();
}

function doBack() {
  const wv = activeWebview();
  if (wv && wv.canGoBack()) wv.goBack();
}

function doForward() {
  const wv = activeWebview();
  if (wv && wv.canGoForward()) wv.goForward();
}

function doReload() {
  const wv = activeWebview();
  if (!wv) return;
  if (wv.isLoading()) wv.stop();
  else wv.reload();
}

function setBlockedCount(count) {
  const value = Number(count) || 0;
  blockedBadge.textContent = value > 999 ? '999+' : String(value);
  blockedBadge.classList.toggle('zero', value === 0);
  panelBlocked.textContent = String(value);
}

/* ---------- Events ---------- */

newTabBtn.addEventListener('click', () => createTab());

backBtn.addEventListener('click', doBack);
forwardBtn.addEventListener('click', doForward);
reloadBtn.addEventListener('click', doReload);

omnibox.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    navigate(omnibox.value);
  } else if (e.key === 'Escape') {
    omnibox.blur();
    syncOmnibox();
  }
});

omnibox.addEventListener('focus', () => omnibox.select());

newTabBtn.addEventListener('auxclick', (e) => {
  if (e.button === 1) createTab();
});

function togglePanel(force) {
  const show = typeof force === 'boolean' ? force : panel.hidden;
  panel.hidden = !show;
  if (show) {
    window.lily.getBlocked().then(setBlockedCount);
  }
}

shieldBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  togglePanel();
});

$('panel-close').addEventListener('click', () => togglePanel(false));

document.addEventListener('click', (e) => {
  if (!panel.hidden && !panel.contains(e.target) && !shieldBtn.contains(e.target)) {
    togglePanel(false);
  }
});

$('clear-data').addEventListener('click', async () => {
  const btn = $('clear-data');
  btn.disabled = true;
  btn.textContent = 'Clearing...';
  await window.lily.clearPrivateData();
  setBlockedCount(0);
  btn.textContent = 'Cleared';
  setTimeout(() => {
    btn.disabled = false;
    btn.textContent = 'Clear private data now';
  }, 1400);
});

$('win-min').addEventListener('click', () => window.lily.minimize());
$('win-max').addEventListener('click', () => window.lily.maximize());
$('win-close').addEventListener('click', () => window.lily.close());

window.lily.onMenu((channel) => {
  if (channel === 'new-tab') createTab();
  else if (channel === 'close-tab' && activeId != null) closeTab(activeId);
  else if (channel === 'focus-url') {
    omnibox.focus();
    omnibox.select();
  } else if (channel === 'reload') doReload();
  else if (channel === 'back') doBack();
  else if (channel === 'forward') doForward();
});

window.lily.onOpenNewTab((url) => {
  if (url && /^https?:\/\//i.test(url)) createTab(url);
});

window.lily.onBlockedCount(setBlockedCount);

window.lily.onWinState((maximized) => {
  const btn = $('win-max');
  btn.title = maximized ? 'Restore' : 'Maximize';
  btn.innerHTML = maximized
    ? '<svg viewBox="0 0 12 12" width="12" height="12"><rect x="4" y="2.5" width="5.5" height="5.5" rx="1" fill="none" stroke="currentColor" stroke-width="1.2"/><path d="M2.5 4.2v4.3a1 1 0 001 1h4.3" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>'
    : '<svg viewBox="0 0 12 12" width="12" height="12"><rect x="2.5" y="2.5" width="7" height="7" rx="1" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>';
});

window.lily.info().then((info) => {
  $('version-line').textContent = `Lily ${info.version} · Chromium ${info.chromium}`;
});

window.lily.getBlocked().then(setBlockedCount);

createTab();
