const { app, BrowserWindow, screen, ipcMain, globalShortcut, clipboard } = require('electron');
const { spawn } = require('child_process');
const path = require('path');
const robot = require('robotjs'); 

// Deshabilita la aceleración por hardware.
app.disableHardwareAcceleration();

// Variables Iniciales
let mainWindow = null; 
let pythonMonitorProcess = null;
let currentTargetLanguage = 'es'; 

// Pausa asincrona
function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// IPC para actualizar el idioma de destino desde el renderer 
ipcMain.on('target-language-changed', (event, newLang) => {
    if (newLang) {
        currentTargetLanguage = newLang;
    }
});

// IPC para solicitar la traducción de una respuesta
ipcMain.on('translate-response', (event, spanishText) => {
    translateResponseInPython(spanishText, currentTargetLanguage); 
});

// IPC para ocultar la ventana flotante
ipcMain.on('hide-translation-window', () => {
    if (mainWindow && mainWindow.isVisible()) {
        mainWindow.webContents.send('animate-hide');
        
        setTimeout(() => {
            mainWindow.hide(); 
        }, 220); 
    }
});

// Función para detener procesos de Python
function stopPythonProcesses() {
    if (pythonMonitorProcess) {
        pythonMonitorProcess.kill();
        pythonMonitorProcess = null;
    }
}

// Función para traducir 
function startTranslationOnDemand(textToTranslate) {

    const langDestino = currentTargetLanguage || 'es';

    // Rutas al ejecutable de Python y script
    const pythonExecutable = path.join(__dirname, 'venv', 'Scripts', 'python');
    const translationScript = path.join(__dirname, 'clipboard_monitor.py');

    // Declaracion argumentos 
    const args = [translationScript, textToTranslate, langDestino]; 

    const pythonProcess = spawn(pythonExecutable, args, {
        env: { ...process.env, PYTHONIOENCODING: 'utf-8' }
    });

    let translatedData = '';

    pythonProcess.stdout.on('data', (data) => {
        const message = data.toString().trim();
        translatedData += message;
    });

    // Maneja el cierre del proceso Python
    pythonProcess.on('close', (code) => {
        if (code === 0 && translatedData) {
            try {
                const payload = JSON.parse(translatedData);
                if (payload.event === 'translation_result') {
                    handleTranslationEvent(payload.original_text, payload.translation);
                }
            } catch (e) {
                console.error("Error parsing JSON from Python On Demand:", e);
            }
        } else {
            console.error(`[Electron] Error en la traducción bajo demanda (código ${code}):`, translatedData);
        }
    });

    pythonProcess.stderr.on('data', (data) => {
        console.error(`[Python On Demand Error]: ${data.toString()}`);
    });
}

// Funcion que crea la ventana principal
function createMainWindow() {
    const WINDOW_WIDTH = 400; 
    const WINDOW_HEIGHT = 300; 

    // Evita duplicar la ventana si ya existe
    if (mainWindow && !mainWindow.isDestroyed()) {
        return;
    }

    // Calcula la posición de la ventana
    const primaryDisplay = screen.getPrimaryDisplay();
    const { width, height } = primaryDisplay.workAreaSize;
    const x = width - WINDOW_WIDTH - 20; 
    const y = height - WINDOW_HEIGHT - 20; 

    mainWindow = new BrowserWindow({
        width: WINDOW_WIDTH, 
        height: WINDOW_HEIGHT, 
        x: x, 
        y: y, 
        frame: false,          
        transparent: true,     
        resizable: false,
        alwaysOnTop: true,    
        show: false,           
        skipTaskbar: true,      
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false 
        }
    });

    mainWindow.loadFile('index.html');

    mainWindow.on('close', (event) => {
        if (mainWindow) {
            event.preventDefault(); 
            mainWindow.hide();      
        }
    });
}

// Funcion para mostrar la ventana y enviar los datos de traducción al renderer.
function createOrShowTranslationWindow(translationData) {
    if (!mainWindow || mainWindow.isDestroyed()) {
        createMainWindow();
    }
    
    // Envía la nueva traducción al proceso renderer
    mainWindow.webContents.send('new-translation', translationData);
    
    // Muestra la ventana si está oculta
    if (!mainWindow.isVisible()) {
        mainWindow.show();
    }

    mainWindow.webContents.send('animate-show');
}

// Funcion que recibe la traducción desde Python y la envía al renderer.
function handleTranslationEvent(original, translated) {
    const translationData = { original, translated };
    createOrShowTranslationWindow(translationData);
}

// Inicialización de la aplicación Electron
app.whenReady().then(() => {
    
    createMainWindow(); 
    
    // Registra el atajo de teclado global
    const ret = globalShortcut.register('CommandOrControl+T', async () => {

        // Esto copia el texto seleccionado al portapapeles.
        robot.keyTap('c', ['control']); 
        await sleep(150); 
        const selectedText = clipboard.readText(); 

        startTranslationOnDemand(selectedText);
    });

    if (!ret) {
        console.log('Global shortcut registration failed');
    }
});

// Desregistra todos los atajos globales al salir para liberar el control
app.on('will-quit', () => {
    globalShortcut.unregisterAll();
});

// Detiene todos los procesos de Python y cierra la aplicación
app.on('window-all-closed', function () {
    stopPythonProcesses();
    if (process.platform !== 'darwin') app.quit();
});

// Funcion que traduce un texto desde el español al idioma destino usando Python
function translateResponseInPython(textToTranslate, langDestino) {

    const pythonExecutable = path.join(__dirname, 'venv', 'Scripts', 'python');
    const responseScript = path.join(__dirname, 'clipboard_monitor.py');

    const responseProcess = spawn(pythonExecutable, 
        [responseScript, textToTranslate, langDestino, '--response'], 
        {
            env: { ...process.env, PYTHONIOENCODING: 'utf-8' }
        }
    );
    
    let translatedResponse = '';

    // Captura el texto traducido 
    responseProcess.stdout.on('data', (data) => {
        translatedResponse += data.toString().trim();
    });

    responseProcess.stderr.on('data', (data) => {
        console.error(`[Python Response Error]: ${data.toString()}`);
    });

    // Maneja el cierre del proceso
    responseProcess.on('close', (code) => {
        if (code === 0 && translatedResponse) {
            // Copia la respuesta
            clipboard.writeText(translatedResponse);

            // Notifica al renderer que la copia fue exitosa 
            if (mainWindow) {
                mainWindow.webContents.send('copy-success', translatedResponse);
            }

        } else {
            console.error(`[Electron] Error en la traducción de respuesta (código ${code}):`, translatedResponse);
        }
    });
}