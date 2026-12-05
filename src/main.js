const { app, BrowserWindow, session, ipcMain, Menu } = require('electron');
const path = require('path');
const { isBlocked } = require('./blocklist');

const PARTITION = 'lily-private';
const NEWTAB = 'newtab.html';

let mainWindow = null;
let privateSession = null;
let blockedTotal = 0;
let lastBlockedSent = 0;

app.setName('Lily Private Browser');
app.setAppUserModelId('com.lily.privatebrowser');
app.commandLine.appendSwitch('disable-features', 'Translate,InterestFeedContentSuggestions');

function setupPrivateSession() {
  privateSession = session.fromPartition(PARTITION);

  privateSession.webRequest.onBeforeRequest({ urls: ['<all_urls>'] }, (details, callback) => {
    try {
      const { hostname } = new URL(details.url);
      if (hostname && isBlocked(hostname)) {
        blockedTotal += 1;
        const now = Date.now();
        if (now - lastBlockedSent > 400) {
          lastBlockedSent = now;
          broadcast('blocked-count', blockedTotal);
        }
        return callback({ cancel: true });
      }
    } catch (_) {}
    callback({ cancel: false });
  });

  privateSession.webRequest.onBeforeSendHeaders({ urls: ['<all_urls>'] }, (details, callback) => {
    details.requestHeaders['DNT'] = '1';
    details.requestHeaders['Sec-GPC'] = '1';
    delete details.requestHeaders['X-Requested-With'];
    callback({ requestHeaders: details.requestHeaders });
  });

  privateSession.setPermissionRequestHandler((_wc, _permission, callback) => callback(false));
  privateSession.setPermissionCheckHandler(() => false);
  privateSession.setSpellCheckerEnabled(false);
}

function broadcast(channel, payload) {
  for (const win of BrowserWindow.getAllWindows()) {
    if (!win.isDestroyed()) win.webContents.send(channel, payload);
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 760,
    minHeight: 520,
    frame: false,
    backgroundColor: '#0b0d13',
    show: false,
    title: 'Lily Private Browser',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webviewTag: true,
      spellcheck: false,
    },
  });

  mainWindow.loadFile(path.join(__dirname, 'index.html'));
  mainWindow.once('ready-to-show', () => mainWindow.show());

  mainWindow.on('maximize', () => mainWindow.webContents.send('win-state', true));
  mainWindow.on('unmaximize', () => mainWindow.webContents.send('win-state', false));
  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  mainWindow.webContents.on('will-attach-webview', (_event, webPreferences) => {
    delete webPreferences.preload;
    webPreferences.nodeIntegration = false;
    webPreferences.contextIsolation = true;
    webPreferences.sandbox = true;
    webPreferences.partition = PARTITION;
  });
}

function buildMenu() {
  const send = (channel) => {
    const win = BrowserWindow.getFocusedWindow();
    if (win) win.webContents.send('menu', channel);
  };

  const template = [
    {
      label: 'File',
      submenu: [
        { label: 'New Tab', accelerator: 'CmdOrCtrl+T', click: () => send('new-tab') },
        { label: 'Close Tab', accelerator: 'CmdOrCtrl+W', click: () => send('close-tab') },
        { type: 'separator' },
        { role: 'quit' },
      ],
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' },
      ],
    },
    {
      label: 'View',
      submenu: [
        {
          label: 'Focus Address Bar',
          accelerator: 'CmdOrCtrl+L',
          click: () => send('focus-url'),
        },
        {
          label: 'Reload',
          accelerator: 'CmdOrCtrl+R',
          click: () => send('reload'),
        },
        { label: 'Back', accelerator: 'Alt+Left', click: () => send('back') },
        { label: 'Forward', accelerator: 'Alt+Right', click: () => send('forward') },
        { type: 'separator' },
        { role: 'togglefullscreen' },
        {
          label: 'Toggle Developer Tools',
          accelerator: 'CmdOrCtrl+Shift+I',
          click: () => {
            const win = BrowserWindow.getFocusedWindow();
            if (win) win.webContents.toggleDevTools();
          },
        },
      ],
    },
  ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function registerIpc() {
  const winOf = (event) => BrowserWindow.fromWebContents(event.sender);

  ipcMain.on('win:minimize', (event) => winOf(event)?.minimize());
  ipcMain.on('win:maximize', (event) => {
    const win = winOf(event);
    if (!win) return;
    if (win.isMaximized()) win.unmaximize();
    else win.maximize();
  });
  ipcMain.on('win:close', (event) => winOf(event)?.close());

  ipcMain.handle('app:info', () => ({
    version: app.getVersion(),
    electron: process.versions.electron,
    chromium: process.versions.chrome,
    node: process.versions.node,
  }));

  ipcMain.handle('blocked:get', () => blockedTotal);

  ipcMain.handle('private:clear', async () => {
    if (!privateSession) return false;
    await privateSession.clearStorageData();
    await privateSession.clearCache();
    blockedTotal = 0;
    broadcast('blocked-count', 0);
    return true;
  });
}

app.on('web-contents-created', (_event, contents) => {
  if (contents.getType() !== 'webview') return;
  contents.setWindowOpenHandler(({ url }) => {
    broadcast('open-new-tab', url);
    return { action: 'deny' };
  });
  contents.on('will-navigate', (event, url) => {
    if (/^(https?|file|about):/i.test(url)) return;
    event.preventDefault();
  });
});

app.whenReady().then(() => {
  setupPrivateSession();
  registerIpc();
  buildMenu();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
