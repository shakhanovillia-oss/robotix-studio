const { app, BrowserWindow, Menu } = require('electron');

function createWindow() {
    const win = new BrowserWindow({
        width: 1380,
        height: 860,
        minWidth: 1050,
        minHeight: 700,
        title: 'Robotix Studio',
        backgroundColor: '#0b1120',
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true
        }
    });


    Menu.setApplicationMenu(null);


    win.webContents.on('before-input-event', (event, input) => {
        if (input.key === 'F12' && input.type === 'keyDown') {
            win.webContents.toggleDevTools();
        }
    });

    win.loadFile('index.html');
}

app.whenReady().then(() => {
    createWindow();

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
});