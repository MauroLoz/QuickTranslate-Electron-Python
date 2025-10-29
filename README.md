## QuickTranslate (Electron + Python)

A lightweight floating translator that lets you press a global shortcut, capture the selected text, translate it via Python, and show the result in an always-on-top Electron window. You can also type a response, translate it to a target language, and copy it to the clipboard instantly.

### Key Features

- **Global shortcut (Ctrl+T)**: Copies the currently selected text system-wide and sends it to Python for translation.
- **Always-on-top mini window**: Displays the original text and its translation.
- **Quick response translation**: Type a reply and translate it to the selected target language; copied automatically to clipboard.
- **Language selector**: Choose the target language for responses (persisted in localStorage).
- **Electron + Python bridge**: Communication via child process and IPC.

## How It Works

1. You press Ctrl+T. Electron simulates Ctrl+C to copy current selection, reads it from the clipboard, and sends it to a Python script.
2. Python translates the text using `googletrans` and returns JSON with the result over stdout.
3. The Electron renderer updates the UI with the original and translated text and shows the window with a fade animation.
4. For replies, the renderer sends the text and the selected target language to the main process, which invokes Python again. The translated reply is copied to the clipboard and shown back in the UI.

## Tech Stack

- **Electron**: Desktop app shell and global shortcut handling.
- **Node.js**: Main process logic and IPC orchestration.
- **Python**: Translation logic via `googletrans`.
- **Frontend**: `index.html`, `renderer.js`, and `static/css/index.css`.

## Requirements

- Windows 10+ (current setup uses `venv/Scripts/python` path).  
- Node.js 18+ recommended.  
- Python 3.10/3.11 with `venv` available.

## Project Structure

```
practice4/
├── index.html                # Floating window UI
├── main.js                   # Electron main process
├── renderer.js               # Renderer logic (IPC, UI interactions)
├── api_connector.py          # Python translation function using googletrans
├── clipboard_monitor.py      # Python CLI for translation (stdout JSON or text)
├── requirements.txt          # Python dependencies (minimal)
├── package.json              # Electron app metadata and scripts
└── static/
    └── css/index.css         # Styles
```

## Installation

### 1) Node/Electron

```bash
npm install
```

This will install Electron and dev tools. For a leaner prod install later, use `npm ci --omit=dev`.

### 2) Python env

Create a virtual environment inside the project (expected by `main.js`):

```bash
python -m venv venv
venv\Scripts\pip install -r requirements.txt
```

`requirements.txt` includes only:

```text
googletrans==4.0.0rc1
```

## Running

```bash
npm start
```

The app will register the global shortcut Ctrl+T. Select any text in any application, press Ctrl+T, and the floating window will appear with the translation.

### Controls

- Close button: hides the floating window (keeps the app running).  
- Copy icon next to the translation: copies the translated text.  
- Response textarea + button: sends your response to Python, translates it to the selected language, copies the result to the clipboard, and reflects it in the textarea.

## Configuration

- **Target language**: controlled by the dropdown in the UI; persisted in `localStorage` and communicated to the main process via IPC.  
- **Window position**: bottom-right corner by default (see `createMainWindow` in `main.js`).  
- **Python path**: the app spawns `venv/Scripts/python`. If you relocate the venv, update the path in `main.js`.

## Packaging and Size Optimization

- Use production installs and prune dev dependencies:
  - `npm ci --omit=dev`
  - `npm dedupe && npm prune`
- Prefer `pnpm` to reduce disk usage (optional):
  - `pnpm import && pnpm install --prod && pnpm store prune`
- When packaging with a bundler (e.g., electron-builder):
  - Enable `asar: true`.
  - Use a whitelist under `build.files` to include only runtime files (`main.js`, `renderer.js`, `index.html`, `static/**`, Python scripts, and `package.json`).
  - Avoid shipping `venv/` entirely unless you specifically bundle Python; typically you keep it external or use a minimal embedded runtime.
- Bundle and minify the renderer with `esbuild` for fewer files and better tree-shaking:
  - `npx esbuild renderer.js --bundle --minify --outfile=dist/renderer.js`
  - Update `index.html` to load `dist/renderer.js`.

## Scripts (package.json)

- `start`: launches Electron in development mode.

You can add build scripts as needed (e.g., electron-builder) and configure packaging options in `package.json` under a `build` section.

## Troubleshooting

- The floating window does not appear:
  - Ensure the venv exists and `venv/Scripts/python` is present.
  - Check console logs for Python stderr messages.
- Ctrl+T does nothing:
  - Another app might be using that shortcut; change it in `main.js` (`globalShortcut.register`).
- Translation returns empty:
  - `googletrans` can be rate-limited or change behavior; try again, verify network connectivity, or consider an alternative translation backend if needed.

## License

ISC (see `package.json`).

## Notes

- Hardware acceleration is disabled for compatibility.  
- The UI uses a minimal HTML/CSS footprint to keep the app lightweight.
