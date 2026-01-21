const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
    onNavigate: (callback) => {
        const subscription = (_event, value) => callback(value);
        ipcRenderer.on('navigate-to', subscription);
        return () => ipcRenderer.removeListener('navigate-to', subscription);
    },
    onUpdateSettings: (callback) => {
        const subscription = (_event, value) => callback(value);
        ipcRenderer.on('update-settings', subscription);
        return () => ipcRenderer.removeListener('update-settings', subscription);
    },
    saveAppStorage: (data) => ipcRenderer.invoke('set-app-data', data),
    loadAppStorage: () => ipcRenderer.invoke('get-app-data'),

    // SQLite3 Database
    saveReport: (report) => ipcRenderer.invoke('db-save-report', report),
    getAllReports: () => ipcRenderer.invoke('db-get-all-reports'),
    deleteReport: (id) => ipcRenderer.invoke('db-delete-report', id),
    clearReports: () => ipcRenderer.invoke('db-clear-reports')
});
