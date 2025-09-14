const { app, BrowserWindow, ipcMain, Menu } = require('electron');
const si = require('systeminformation');
const path = require('path');
const fs = require('fs');

let mainWindow;
let settingsWindow;

const settingsFile = path.join(app.getPath('userData'), 'settings.json');

// 載入設定
function loadSettings() {
  try {
    if (fs.existsSync(settingsFile)) {
      const data = fs.readFileSync(settingsFile, 'utf8');
      return JSON.parse(data);
    }
  } catch (error) {
    console.error('Error loading settings:', error);
  }
  return {
    updateInterval: 100, // 毫秒
    displaySeconds: 2, // 秒
    tension: 0.8 // 波形平滑度
  };
}

// 儲存設定
function saveSettings(settings) {
  try {
    fs.writeFileSync(settingsFile, JSON.stringify(settings, null, 2));
  } catch (error) {
    console.error('Error saving settings:', error);
  }
}

const defaultSettings = loadSettings();

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 800,
    height: 600,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      enableRemoteModule: false,
      nodeIntegration: false
    }
  });

  mainWindow.loadFile('index.html');
}

function createSettingsWindow() {
  if (settingsWindow) {
    settingsWindow.focus();
    return;
  }

  settingsWindow = new BrowserWindow({
    width: 500,
    height: 400,
    parent: mainWindow, // 保留父視窗關係
    modal: false, // 移除 modal，允許獨立拖動
    resizable: false, // 禁用手動調整大小
    frame: true, // 明確啟用原生標題列
    titleBarStyle: 'default', // 使用 macOS 原生標題列
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      enableRemoteModule: false,
      nodeIntegration: false
    }
  });

  settingsWindow.loadFile('settings.html');

  settingsWindow.once('ready-to-show', () => {
    settingsWindow.show();
  });

  settingsWindow.on('closed', () => {
    settingsWindow = null;
  });
}

// 建立菜單（macOS 上顯示在視窗上方）
function createMenu() {
  const template = [
    {
      label: '檔案',
      submenu: [
        { label: '結束', role: 'quit' }
      ]
    },
    {
      label: '檢視',
      submenu: [
        { label: '重新整理', role: 'reload' },
        { label: '強制重新整理', role: 'forceReload' },
        { type: 'separator' },
        { label: '切換開發者工具', role: 'toggleDevTools' }
      ]
    },
    {
      label: '設定',
      submenu: [
        {
          label: '開啟設定',
          click: () => {
            createSettingsWindow();
          }
        }
      ]
    },
    {
      label: '說明',
      submenu: [
        { label: '關於', role: 'about' }
      ]
    }
  ];

  if (process.platform === 'darwin') {
    template.unshift({
      label: app.getName(),
      submenu: [
        { role: 'about' },
        { type: 'separator' },
        { role: 'services' },
        { type: 'separator' },
        { role: 'hide' },
        { role: 'hideothers' },
        { role: 'unhide' },
        { type: 'separator' },
        { role: 'quit' }
      ]
    });
  }

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

app.whenReady().then(() => {
  createWindow();
  createMenu();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

ipcMain.handle('get-network-stats', async () => {
  try {
    const networkStats = await si.networkStats();
    return networkStats[0];
  } catch (error) {
    console.error('Error fetching network stats:', error);
    return null;
  }
});

ipcMain.handle('get-settings', () => {
  return defaultSettings;
});

ipcMain.handle('save-settings', (event, settings) => {
  saveSettings(settings);
  defaultSettings.updateInterval = settings.updateInterval;
  defaultSettings.displaySeconds = settings.displaySeconds;
  defaultSettings.tension = settings.tension;
  if (mainWindow) {
    mainWindow.webContents.send('settings-updated', defaultSettings);
  }
});