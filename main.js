const { app, BrowserWindow, ipcMain } = require("electron");
const path = require("path");

// ENTERPRISE moduły
const checkLauncherUpdate = require("./launcherUpdater");
const runUpdate = require("./updater");
const launchMinecraft = require("./launcher");

let win;

function createWindow() {
    win = new BrowserWindow({
        width: 900,
        height: 600,
        title: "Axone Launcher",
        resizable: false,
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false
        }
    });

    win.loadFile("index.html");
}

app.whenReady().then(async () => {
    try {
        console.log("Sprawdzanie aktualizacji launchera...");
        await checkLauncherUpdate();   // ENTERPRISE: update EXE

        console.log("Uruchamianie okna...");
        createWindow();

        console.log("Sprawdzanie aktualizacji klienta...");
        await runUpdate(win);          // update PACZKA.zip

    } catch (e) {
        console.log("Błąd startu:", e);
        createWindow();
    }
});

// Przycisk GRAJ
ipcMain.on("play", () => {
    console.log("Start Minecraft...");
    launchMinecraft();
});

// Zamknięcie aplikacji
app.on("window-all-closed", () => {
    if (process.platform !== "darwin") {
        app.quit();
    }
});

app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
    }
});