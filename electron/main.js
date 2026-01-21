import { app, BrowserWindow, Menu, shell, ipcMain } from 'electron';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { fork } from 'child_process';
import { dbService } from './database.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let mainWindow;
let serverProcess;

function startServer() {
    const serverPath = path.join(__dirname, '..', 'server', 'index.js');
    serverProcess = fork(serverPath, [], {
        env: { ...process.env, PORT: 3001 }
    });

    serverProcess.on('message', (msg) => {
        console.log('[Electron] Server message:', msg);
    });

    serverProcess.on('error', (err) => {
        console.error('[Electron] Server error:', err);
    });
}

function createMenu() {
    const template = [
        {
            label: 'File',
            submenu: [
                {
                    label: 'New Scan',
                    accelerator: 'CmdOrCtrl+N',
                    click: () => {
                        mainWindow.webContents.send('navigate-to', 'scanner');
                    }
                },
                { type: 'separator' },
                { role: 'quit', label: 'Exit' }
            ]
        },
        {
            label: 'Reports',
            submenu: [
                {
                    label: 'Reports',
                    submenu: [
                        {
                            label: 'All Reports',
                            accelerator: 'CmdOrCtrl+Shift+R',
                            click: () => {
                                mainWindow.webContents.send('navigate-to', 'reports');
                            }
                        }
                    ]
                }
            ]
        },
        {
            label: 'Settings',
            submenu: [
                {
                    label: 'Open Settings',
                    accelerator: 'CmdOrCtrl+,',
                    click: () => {
                        mainWindow.webContents.send('navigate-to', 'settings');
                    }
                },
                { type: 'separator' },
                {
                    label: 'WCAG Version',
                    submenu: [
                        {
                            label: 'WCAG 2.1',
                            type: 'radio',
                            click: () => {
                                mainWindow.webContents.send('update-settings', { type: 'settings', data: { wcagVersion: '2.1' } });
                            }
                        },
                        {
                            label: 'WCAG 2.2',
                            type: 'radio',
                            checked: true,
                            click: () => {
                                mainWindow.webContents.send('update-settings', { type: 'settings', data: { wcagVersion: '2.2' } });
                            }
                        }
                    ]
                },
                {
                    label: 'Disability Groups',
                    submenu: [
                        {
                            label: 'Visual',
                            type: 'checkbox',
                            checked: true,
                            click: (item) => {
                                mainWindow.webContents.send('update-settings', { type: 'disabilityGroups', data: { visual: item.checked } });
                            }
                        },
                        {
                            label: 'Hearing',
                            type: 'checkbox',
                            checked: true,
                            click: (item) => {
                                mainWindow.webContents.send('update-settings', { type: 'disabilityGroups', data: { hearing: item.checked } });
                            }
                        },
                        {
                            label: 'Motor',
                            type: 'checkbox',
                            checked: true,
                            click: (item) => {
                                mainWindow.webContents.send('update-settings', { type: 'disabilityGroups', data: { motor: item.checked } });
                            }
                        },
                        {
                            label: 'Cognitive',
                            type: 'checkbox',
                            checked: true,
                            click: (item) => {
                                mainWindow.webContents.send('update-settings', { type: 'disabilityGroups', data: { cognitive: item.checked } });
                            }
                        }
                    ]
                },
                { type: 'separator' },
                {
                    label: 'Analysis Depth',
                    submenu: [
                        {
                            label: 'Include Region Analysis',
                            type: 'checkbox',
                            checked: true,
                            click: (item) => {
                                mainWindow.webContents.send('update-settings', { type: 'settings', data: { includeRegionAnalysis: item.checked } });
                            }
                        },
                        {
                            label: 'Generate Roadmap',
                            type: 'checkbox',
                            checked: true,
                            click: (item) => {
                                mainWindow.webContents.send('update-settings', { type: 'settings', data: { generateRoadmap: item.checked } });
                            }
                        }
                    ]
                }
            ]
        },
        {
            label: 'Help',
            submenu: [
                {
                    label: 'Documents',
                    accelerator: 'F1',
                    click: () => {
                        mainWindow.webContents.send('navigate-to', 'help');
                    }
                },
                {
                    label: 'About',
                    click: () => {
                        mainWindow.webContents.send('navigate-to', 'about');
                    }
                },
                { type: 'separator' },
                {
                    label: 'GitHub Repository',
                    click: async () => {
                        await shell.openExternal('https://github.com/accessimind/wcag-analyst');
                    }
                }
            ]
        }
    ];

    const menu = Menu.buildFromTemplate(template);
    Menu.setApplicationMenu(menu);
}

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1200,
        height: 800,
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            nodeIntegration: false,
            contextIsolation: true,
        },
        icon: path.join(__dirname, '..', 'public', 'favicon.ico'),
    });

    if (process.env.NODE_ENV === 'development' || !app.isPackaged) {
        mainWindow.loadURL('http://localhost:3000');
        mainWindow.webContents.openDevTools();
    } else {
        mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
    }

    mainWindow.on('closed', () => {
        mainWindow = null;
    });
}

app.whenReady().then(() => {
    createMenu();
    startServer();
    createWindow();

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        if (serverProcess) serverProcess.kill();
        app.quit();
    }
});

app.on('before-quit', () => {
    if (serverProcess) serverProcess.kill();
});

// Persistence Handlers
const DATA_DIR = app.getPath('userData');
const DATA_FILE = path.join(DATA_DIR, 'app-data.json');

ipcMain.handle('get-app-data', async () => {
    try {
        console.log(`[Electron] Loading app data from: ${DATA_FILE}`);
        if (fs.existsSync(DATA_FILE)) {
            const data = await fs.promises.readFile(DATA_FILE, 'utf8');
            const parsed = JSON.parse(data);
            console.log(`[Electron] Successfully loaded app data (${data.length} bytes)`);
            return parsed;
        }
        console.log('[Electron] No app data file found, returning null');
    } catch (err) {
        console.error('[Electron] Error loading app data:', err);
    }
    return null;
});

ipcMain.handle('set-app-data', async (event, data) => {
    try {
        if (!fs.existsSync(DATA_DIR)) {
            fs.mkdirSync(DATA_DIR, { recursive: true });
        }
        // Filter out reports from settings sync if they exist
        const syncData = { ...data };
        if (syncData['accessimind-storage']?.state?.reports) {
            delete syncData['accessimind-storage'].state.reports;
        }

        const json = JSON.stringify(syncData, null, 2);
        await fs.promises.writeFile(DATA_FILE, json, 'utf8');
        console.log(`[Electron] Successfully saved app settings (${json.length} bytes)`);
        return true;
    } catch (err) {
        console.error('[Electron] Error saving app data:', err);
        return false;
    }
});

// SQLite3 Report Handlers
ipcMain.handle('db-save-report', async (event, report) => {
    return dbService.saveReport(report);
});

ipcMain.handle('db-get-all-reports', async () => {
    return dbService.getAllReports();
});

ipcMain.handle('db-delete-report', async (event, id) => {
    return dbService.deleteReport(id);
});

ipcMain.handle('db-clear-reports', async () => {
    return dbService.clearAll();
});
