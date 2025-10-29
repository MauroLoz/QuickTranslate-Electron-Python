// Importación del módulo IPC de Electron 
const { ipcRenderer } = require('electron');

// Referencias elementos del DOM
const originalDisplay = document.getElementById('original-display');
const translationDisplay = document.getElementById('translation-display');
const closeBtn = document.getElementById('close-btn');

const settingsBtn = document.getElementById('settings-btn'); 
const settingsContainer = document.getElementById('settings-container');
const langSelect = document.getElementById('target-language'); 

const responseInput = document.getElementById('response-input');
const copyResponseBtn = document.getElementById('copy-response-btn');

const appContainer = document.querySelector('.app-container');

// Ocultar el contenedor principal 
ipcRenderer.on('animate-hide', () => {
    if (appContainer) {
        appContainer.classList.add('hidden');
    }
});

// Mostrar el contenedor principal
ipcRenderer.on('animate-show', () => {
    if (appContainer) {
        appContainer.classList.remove('hidden');
    }
});

// Recibir la traducción principal desde clipboard_monitor.py
ipcRenderer.on('new-translation', (event, data) => {
    originalDisplay.textContent = data.original;
    translationDisplay.textContent = data.translated;

    // Mostrar siempre el top de la ventana
    window.scrollTo(0, 0);
    
    // Limpiar campos
    responseInput.value = ''; 
});

// Recibir la copia de respuesta desde main.js
ipcRenderer.on('copy-success', (event, translatedText) => {
    responseInput.value = translatedText;
});

// Eventos del DOM
document.addEventListener('DOMContentLoaded', () => {
    initializeLanguage();
    
    if (appContainer) {
        appContainer.classList.add('hidden');
    }

    // Manejo cierre ventana
    closeBtn.addEventListener('click', () => {
        ipcRenderer.send('hide-translation-window');
    });

    // Copiar traduccion
    const btnCopyTranslation = document.querySelector(".lang-tag"); 
    if (btnCopyTranslation && translationDisplay) {
        btnCopyTranslation.addEventListener("click", function() {
            navigator.clipboard.writeText(translationDisplay.innerText)
        });
    }

    // Boton copiar respuesta
    copyResponseBtn.addEventListener('click', () => {
        const textToTranslate = responseInput.value.trim();
        ipcRenderer.send('translate-response', textToTranslate);
    });

    // Cambio de idioma
    if (langSelect) {
        langSelect.addEventListener('change', (event) => {
            const newLang = event.target.value;
            localStorage.setItem('targetLanguage', newLang);
            
            // Enviar al proceso principal el nuevo idioma
            ipcRenderer.send('target-language-changed', newLang);

        });
    }

    // Lógica para abrir/cerrar ajustes (si tu HTML los incluyera)
    if (settingsBtn && settingsContainer) {
        settingsBtn.addEventListener('click', () => {
            settingsContainer.classList.toggle('active');
        });
    }

    responseInput.addEventListener('mousedown', (e) => {
        e.stopPropagation(); 
    });
    
    copyResponseBtn.addEventListener('mousedown', (e) => {
        e.stopPropagation(); 
    });
});

// Función Inicializar el idioma de destino
function initializeLanguage() {
    // Cargar el idioma guardado de localStorage
    const savedLang = localStorage.getItem('targetLanguage') || 'en';
    
    // Establecer el valor
    if (langSelect && langSelect.querySelector(`option[value="${savedLang}"]`)) {
        langSelect.value = savedLang;
    } else if (langSelect) {
        langSelect.value = 'en';
    }

    // Enviar el idioma inicial al proceso principal 
    if (langSelect) {
        ipcRenderer.send('target-language-changed', langSelect.value);
    }
}