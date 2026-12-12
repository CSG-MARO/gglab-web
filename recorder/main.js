// GG랩 녹화기: 메인 프로세스
// 하는 일: 창 띄우기, 화면 녹화 허락, 전역 단축키, 클립 파일 저장.
// 게임 메모리를 읽거나 게임에 끼어드는 코드는 없어요. 윈도우 화면 녹화만 써요.
const { app, BrowserWindow, desktopCapturer, globalShortcut, ipcMain, session, shell } = require('electron');
const path = require('path');
const fs = require('fs');

let win = null;
let hotkey = 'F9';
const settingsFile = () => path.join(app.getPath('userData'), 'settings.json');
const clipDir = () => path.join(app.getPath('videos'), 'GG랩 클립');

function loadSettings() {
  try { return JSON.parse(fs.readFileSync(settingsFile(), 'utf8')); } catch (e) { return {}; }
}
function saveSettings(s) {
  try { fs.mkdirSync(path.dirname(settingsFile()), { recursive: true }); fs.writeFileSync(settingsFile(), JSON.stringify(s, null, 2)); } catch (e) {}
}

function registerHotkey(key) {
  globalShortcut.unregisterAll();
  const ok = (() => { try { return globalShortcut.register(key, () => win && win.webContents.send('hotkey')); } catch (e) { return false; } })();
  if (ok) hotkey = key;
  return ok;
}

function createWindow() {
  win = new BrowserWindow({
    width: 460, height: 640, minWidth: 380, minHeight: 520,
    title: 'GG랩 녹화기', backgroundColor: '#14121f', autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, backgroundThrottling: false }
  });
  win.loadFile('index.html');
  win.on('closed', () => { win = null; });
}

app.whenReady().then(() => {
  // 화면 녹화 요청이 오면 주 모니터 전체 + 컴퓨터 소리(윈도우)를 넘겨요. 선택 창은 띄우지 않아요.
  session.defaultSession.setDisplayMediaRequestHandler(async (req, cb) => {
    try {
      const sources = await desktopCapturer.getSources({ types: ['screen'] });
      cb({ video: sources[0], audio: process.platform === 'win32' ? 'loopback' : undefined });
    } catch (e) { cb({}); }
  });

  ipcMain.handle('settings:get', () => ({ ...loadSettings(), clipDir: clipDir(), hotkey }));
  ipcMain.handle('settings:set', (e, s) => { const cur = { ...loadSettings(), ...s }; saveSettings(cur); return cur; });
  ipcMain.handle('hotkey:set', (e, key) => { const ok = registerHotkey(key); if (ok) saveSettings({ ...loadSettings(), hotkey: key }); return { ok, hotkey }; });
  ipcMain.handle('clip:save', async (e, { bytes, ext, reason }) => {
    fs.mkdirSync(clipDir(), { recursive: true });
    const d = new Date(), p = n => String(n).padStart(2, '0');
    const name = `오버워치_${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}-${p(d.getMinutes())}-${p(d.getSeconds())}_${reason === 'auto' ? '죽음' : '단축키'}.${ext || 'webm'}`;
    const file = path.join(clipDir(), name);
    await fs.promises.writeFile(file, Buffer.from(bytes));
    return { file, name };
  });
  ipcMain.handle('clip:list', async () => {
    try {
      const names = await fs.promises.readdir(clipDir());
      const items = await Promise.all(names.filter(n => /\.(webm|mp4)$/i.test(n)).map(async n => {
        const st = await fs.promises.stat(path.join(clipDir(), n)); return { name: n, size: st.size, time: st.mtimeMs };
      }));
      return items.sort((a, b) => b.time - a.time).slice(0, 30);
    } catch (e) { return []; }
  });
  ipcMain.handle('clip:show', (e, name) => { if (name) shell.showItemInFolder(path.join(clipDir(), path.basename(name))); else { fs.mkdirSync(clipDir(), { recursive: true }); shell.openPath(clipDir()); } });
  ipcMain.handle('open:gglab', () => shell.openExternal('https://csg-maro.github.io/gglab-web/#upload'));

  registerHotkey(loadSettings().hotkey || 'F9');
  createWindow();
});

app.on('will-quit', () => globalShortcut.unregisterAll());
app.on('window-all-closed', () => app.quit());
