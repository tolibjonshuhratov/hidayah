/* Saytning o'zini oynada ochadi: sayt yangilansa, dastur ham yangilanadi. Yopilganda ham eslatish uchun fonda qoladi. */
const { app, BrowserWindow, Menu, Tray, nativeImage, session, shell, systemPreferences } = require('electron'), path = require('node:path'), fs = require('node:fs');
const SITE = 'https://hidayah.tolibjonprogrammer.workers.dev', SMOKE = process.argv.includes('--smoke'), MAC = process.platform === 'darwin';
/* Azon foydalanuvchi bosmasa ham o'z vaqtida chalinsin. */
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
let win, tray, quitting = false;
const own = u => { try { return new URL(u).origin === SITE; } catch { return false; } };
const show = () => { win.show(); if (win.isMinimized()) win.restore(); win.focus(); };

const media = c => win.webContents.executeJavaScript(`window.hidayahMedia?.('${c}')`, true).catch(() => {});

function create() {
  const flag = path.join(app.getPath('userData'), 'jim-ochil'), quiet = fs.existsSync(flag); if (quiet) fs.rmSync(flag);
  const hidden = quiet || process.argv.includes('--hidden') || (MAC && app.getLoginItemSettings().wasOpenedAtLogin);
  win = new BrowserWindow({ width: 1200, height: 820, minWidth: 380, minHeight: 560, show: !hidden, backgroundColor: '#111111', title: 'HIDAYAH', icon: path.join(__dirname, 'icon.png'), autoHideMenuBar: true, webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false, backgroundThrottling: false } });
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!own(url)) { e.preventDefault(); if (/^https:\/\//.test(url)) shell.openExternal(url); } });
  win.webContents.on('did-fail-load', (e, code, d, url, isMain) => { if (!isMain || code === -3) return; if (SMOKE) { console.error('yuklanmadi', code); app.exit(1); } win.loadFile('offline.html'); setTimeout(() => win.loadURL(SITE), 15e3); });
  win.on('close', e => { if (!quitting) { e.preventDefault(); win.hide(); } });
  win.loadURL(SITE);
  if (SMOKE) win.webContents.once('did-finish-load', () => setTimeout(async () => {
    const ok = await win.webContents.executeJavaScript(`!!document.querySelector('#count') && Notification.permission`);
    console.log('SMOKE', ok); app.exit(ok === 'granted' ? 0 : 1);
  }, 5000));
}
/* Windows dasturi o'zini o'zi yangilaydi. Mac'da imzo sertifikati bo'lmagani uchun sayt ichidagi "Yangilash" tugmasi chiqadi. */
function update() {
  if (MAC || !app.isPackaged) return; const { autoUpdater } = require('electron-updater'), look = () => autoUpdater.checkForUpdates().catch(e => console.error('yangilash', e.message));
  autoUpdater.autoInstallOnAppQuit = true; autoUpdater.on('error', e => console.error('yangilash', e.message));
  autoUpdater.on('update-downloaded', () => { const t = setInterval(() => { if (!win.isVisible() && !win.webContents.isCurrentlyAudible()) { clearInterval(t); fs.writeFileSync(path.join(app.getPath('userData'), 'jim-ochil'), ''); quitting = true; autoUpdater.quitAndInstall(true, true); } }, 6e4); });
  look(); setInterval(look, 6 * 36e5);
}
function menus() {
  const login = { label: 'Kompyuter yonganda ishga tushsin', type: 'checkbox', checked: app.getLoginItemSettings({ args: ['--hidden'] }).openAtLogin, click: i => app.setLoginItemSettings({ openAtLogin: i.checked, args: ['--hidden'] }) };
  tray = new Tray(nativeImage.createFromPath(path.join(__dirname, 'tray.png')).resize({ width: 18, height: 18 })); tray.setToolTip('HIDAYAH');
  tray.setContextMenu(Menu.buildFromTemplate([{ label: 'HIDAYAH’ni ochish', click: show }, { type: 'separator' }, { label: 'Tilovat: davom yoki pauza', click: () => media('toggle') }, { label: 'Keyingi sura', click: () => media('next') }, { label: 'Oldingi sura', click: () => media('prev') }, { type: 'separator' }, login, { type: 'separator' }, { label: 'Butunlay yopish', click: () => app.quit() }]));
  if (!MAC) tray.on('click', show);
  Menu.setApplicationMenu(MAC ? Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'editMenu' }, { role: 'viewMenu' }, { role: 'windowMenu' }]) : null);
}
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.setAppUserModelId('uz.hidayah.app');
  app.on('second-instance', show); app.on('activate', show); app.on('before-quit', () => { quitting = true; });
  app.whenReady().then(() => {
    const ok = (wc, p, origin) => own(origin) && ['notifications', 'clipboard-sanitized-write', 'fullscreen'].includes(p);
    session.defaultSession.setPermissionCheckHandler((wc, p, origin, d) => ok(wc, p, origin) || (p === 'media' && own(origin) && d.mediaType === 'audio'));
    /* Mikrofon faqat tilovatni tekshirish uchun, kamera yopiq. */
    session.defaultSession.setPermissionRequestHandler(async (wc, p, cb, d) => {
      if (p !== 'media') return cb(ok(wc, p, wc.getURL()));
      if (!own(wc.getURL()) || !d.mediaTypes?.length || d.mediaTypes.some(t => t !== 'audio')) return cb(false);
      cb(MAC ? await systemPreferences.askForMediaAccess('microphone').catch(() => false) : true);
    });
    create(); menus(); if (!SMOKE) update();
  });
}
