// ==========================================
// IMPORTS & DEPENDENCIES
// ==========================================

// 'app' controls application life. 'BrowserWindow' creates the UI. 
// 'ipcMain' handles background communication. 'dialog' opens native OS menus.
const { app, BrowserWindow, ipcMain, dialog } = require('electron');

// Node.js file system module: allows us to read directories and files locally
const fs = require('fs');

// Node.js path module: safely formats file paths across Windows/Mac/Linux
const path = require('path');


// ==========================================
// WINDOW CREATION FUNCTION
// ==========================================
function createWindow () {
  // Initializes a new browser window with specific properties
  const win = new BrowserWindow({
    width: 420,       // Matches the portrait aspect ratio of the design
    height: 700,
    frame: false,     // Removes the default OS title bar and window borders
    transparent: true,// Required to allow custom rounded CSS borders to show
    resizable: false, // Locks the window size so the pixel UI doesn't break
    webPreferences: {
      nodeIntegration: true,  // Allows JavaScript (renderer.js) to use Node modules
      contextIsolation: false,// Disables isolation so renderer.js can talk to main.js easily
      webSecurity: false      // Bypasses browser security to allow playing local audio files directly
    }
  });

  // Loads the front-end HTML file into the window
  win.loadFile('index.html');
  
  // Automatically opens the Developer Tools (Console/Network) in a separate window for debugging
  win.webContents.openDevTools({ mode: 'detach' });

  // Listens for the window being restored from the taskbar
  win.on('restore', () => {
    // Sends a message to renderer.js to trigger a CSS fade-in animation
    win.webContents.send('trigger-fade-in');
  });
}


// ==========================================
// APP LIFECYCLE EVENTS
// ==========================================

// Fires when Electron has finished initializing and is ready to create windows
app.whenReady().then(() => {
  createWindow();

  // macOS specific: Re-creates a window if the dock icon is clicked and no windows are open
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

// Quits the application entirely when all windows are closed 
// (Except on macOS, 'darwin', where apps traditionally stay active in the background)
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});


// ==========================================
// INTER-PROCESS COMMUNICATION (IPC) LISTENERS
// ==========================================

// Listens for the front-end clicking the minimize button '_'
ipcMain.on('minimize-window', (event) => {
  // Finds exactly which window sent the message and minimizes it
  const webWindow = BrowserWindow.fromWebContents(event.sender);
  if (webWindow) webWindow.minimize();
});

// Listens for the front-end clicking the close button '✕'
ipcMain.on('close-window', (event) => {
  const webWindow = BrowserWindow.fromWebContents(event.sender);
  if (webWindow) webWindow.close();
});

// Handles the request to open a folder and scans it for playable music.
// We use .handle() instead of .on() because we need to return data back to the front-end.
ipcMain.handle('open-folder-dialog', async (event) => {
  const webWindow = BrowserWindow.fromWebContents(event.sender);
  
  // Pauses execution and opens the native OS folder picker dialog
  const { canceled, filePaths } = await dialog.showOpenDialog(webWindow, {
    title: 'Select Music Folder',
    properties: ['openDirectory'] // Restricts selection to folders only, no single files
  });

  // If the user hits cancel, return null to stop the process
  if (canceled) return null;

  // Grab the exact path of the selected folder
  const folderPath = filePaths[0];
  
  // Define which audio formats the HTML5 audio player actually supports
  const supportedExtensions = ['.mp3', '.m4a', '.ogg', '.aac', '.wav'];
  
  try {
    // Synchronously read every single file inside the chosen folder
    const files = fs.readdirSync(folderPath);
    
    // Filter out non-audio files and map the remaining ones into structured objects
    const audioFiles = files
      .filter(file => supportedExtensions.includes(path.extname(file).toLowerCase()))
      .map(file => ({
        name: path.parse(file).name, // Extracts just the song name (e.g., "Song" from "Song.mp3")
        path: path.join(folderPath, file) // Creates a full OS-safe path to the file
      }));

    // Send the complete array of song objects back to renderer.js
    return audioFiles;
  } catch (error) {
    console.error("Error reading folder:", error);
    return null;
  }
});