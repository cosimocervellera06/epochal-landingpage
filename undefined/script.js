// NOTE TECNICHE IMPORTANTISSIME:
// 1. URL DELLA FIREBASE FUNCTION:
//    Devi SOSTITUIRE il placeholder qui sotto con l'URL effettivo della tua Funzione HTTP
//    dopo averla deployata su Firebase.
//    Esempio: 'https://tuo-progetto.cloudfunctions.net/addToWaitlist'
const FIREBASE_FUNCTION_URL = 'https://[INSERISCI_QUI_L_URL_DELLA_TUA_FIREBASE_FUNCTION]';

// 2. COUNTER:
//    Il contatore è statico in questa demo. Per renderlo dinamico, dovrai creare una seconda
//    Firebase Function che legge il numero di iscritti da MailerLite o da un database (Firestore)
//    e aggiorna il tag #current-count all'avvio della pagina.

const form = document.getElementById('waitlist-form');
const emailInput = document.getElementById('email');
const submitButton = document.getElementById('submit-button');
const buttonText = document.getElementById('button-text');
const loadingSpinner = document.getElementById('loading-spinner');
const messageContainer = document.getElementById('message-container');

// Funzione per mostrare lo stato di caricamento
function setFormLoading(isLoading) {
    submitButton.disabled = isLoading;
    if (isLoading) {
        buttonText.textContent = 'Iscrizione in corso...';
        loadingSpinner.classList.remove('hidden');
    } else {
        buttonText.textContent = 'Iscriviti Ora e Sblocca i Vantaggi';
        loadingSpinner.classList.add('hidden');
    }
}

// Funzione per mostrare feedback all'utente
function showMessage(type, text) {
    // Pulisce messaggi precedenti
    messageContainer.innerHTML = '';
    
    const messageDiv = document.createElement('div');
    messageDiv.textContent = text;
    
    // Stili in base al tipo di messaggio
    if (type === 'success') {
        messageDiv.className = 'p-3 bg-green-100 text-green-700 rounded-lg font-medium';
    } else if (type === 'error') {
        messageDiv.className = 'p-3 bg-red-100 text-red-700 rounded-lg font-medium';
    } else if (type === 'info') {
            messageDiv.className = 'p-3 bg-blue-100 text-blue-700 rounded-lg font-medium';
    }

    messageContainer.appendChild(messageDiv);
}

// Gestione dell'invio del Form
form.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    // 1. Verifica l'URL della Funzione
    if (FIREBASE_FUNCTION_URL.includes('[INSERISCI_QUI')) {
        showMessage('error', 'ERRORE: Devi prima deployare la Firebase Function e aggiornare FIREBASE_FUNCTION_URL.');
        return;
    }

    setFormLoading(true);
    showMessage('info', 'Invio della tua email in corso...');

    const email = emailInput.value.trim();

    try {
        // 2. Esegue la chiamata POST alla tua Firebase Function
        const response = await fetch(FIREBASE_FUNCTION_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ email: email }),
        });

        const data = await response.json();

        if (response.ok && data.success) {
            // Successo
            showMessage('success', 'Iscrizione Completata! Controlla la tua email per la conferma. Ti aggiorneremo presto!');
            form.reset(); // Pulisce il form
        } else {
            // Errore dalla Funzione (es. email già iscritta, errore API MailerLite)
            const errorMessage = data.message || 'Si è verificato un errore sconosciuto durante l\'iscrizione.';
            showMessage('error', `Errore: ${errorMessage}`);
        }

    } catch (error) {
        // Errore di rete (es. Funzione non raggiungibile)
        console.error("Errore di rete/fetch:", error);
        showMessage('error', 'Ops! Problema di connessione. Riprova più tardi.');
    } finally {
        setFormLoading(false);
    }
});

// Simula il recupero del conteggio attuale per il primo lancio (SOLO DEMO)
// Devi implementare qui la logica per leggere il count dal tuo backend!
document.addEventListener('DOMContentLoaded', () => {
        // L'implementazione reale di una funzione che legge il conteggio
        // dovrebbe essere qui, ma per ora è un valore statico o fittizio.
        // console.log("Caricamento della pagina completato. Pronto per l'iscrizione.");
        document.getElementById('current-count').textContent = '123'; // Esempio fittizio
});
