const { app, BrowserWindow, Menu } = require("electron");
const path = require("path");

const PLAY_WIDTH = 504;
const PLAY_HEIGHT = 552;
const HUD_HEIGHT = 72;
const HELP_HEIGHT = 64;
const SIDE_SPACE = 92;
const WINDOW_WIDTH = PLAY_WIDTH + SIDE_SPACE * 2;
const WINDOW_HEIGHT = HUD_HEIGHT + PLAY_HEIGHT + HELP_HEIGHT;

function createWindow() {
  const win = new BrowserWindow({
    width: WINDOW_WIDTH,
    height: WINDOW_HEIGHT,
    useContentSize: true,
    resizable: false,
    maximizable: false,
    fullscreenable: false,
    autoHideMenuBar: true,
    backgroundColor: "#070814",
    title: "Pac-Man",
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  Menu.setApplicationMenu(null);
  win.loadFile(path.join(__dirname, "..", "index.html"));

  win.webContents.on("did-finish-load", async () => {
    await win.webContents.insertCSS(`
      html, body {
        margin: 0 !important;
        padding: 0 !important;
        width: ${WINDOW_WIDTH}px !important;
        height: ${WINDOW_HEIGHT}px !important;
        min-height: 0 !important;
        overflow: hidden !important;
        background: #070814 !important;
        display: block !important;
      }
      .cabinet {
        width: ${WINDOW_WIDTH}px !important;
        margin: 0 !important;
        padding: 8px 0 0 !important;
        border: 0 !important;
        border-radius: 0 !important;
        box-shadow: none !important;
        background: #070814 !important;
      }
      .hud {
        display: grid !important;
        width: 100% !important;
        margin: 0 0 8px !important;
        padding: 0 ${SIDE_SPACE}px !important;
      }
      .help {
        display: block !important;
        margin: 10px ${SIDE_SPACE}px 8px !important;
        color: #9aa6d6 !important;
        font-size: 13px !important;
        text-align: center !important;
        line-height: 1.4 !important;
      }
      .stage {
        width: ${WINDOW_WIDTH}px !important;
        height: ${PLAY_HEIGHT}px !important;
        display: grid !important;
        place-items: center !important;
      }
      canvas {
        width: ${PLAY_WIDTH}px !important;
        height: ${PLAY_HEIGHT}px !important;
        max-width: none !important;
        border-radius: 0 !important;
        display: block !important;
      }
      .overlay { border-radius: 0 !important; }
    `);
    await win.webContents.executeJavaScript(`
      const startButton = document.getElementById("start-btn");
      if (startButton) startButton.click();
    `);
  });
}

app.whenReady().then(createWindow);

app.on("window-all-closed", () => {
  app.quit();
});
