import { db, authPromise, userId, appCheckReadyPromise } from './main.js';
import { collection, doc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

// --- Logica del Form della Waitlist ---
const waitlistForm = document.getElementById('waitlist-form');
if (waitlistForm) {
    const submitButton = waitlistForm.querySelector('button[type="submit"]');
    const buttonText = submitButton.querySelector('span:not([class*="absolute"])');
    const spinner = submitButton.querySelector('svg.spinner');
    const messageBox = document.getElementById('message-box');

    const setLoadingState = (isLoading) => {
        if (!submitButton || !buttonText || !spinner) return;
        submitButton.disabled = isLoading;
        buttonText.classList.toggle('opacity-0', isLoading);
        spinner.classList.toggle('hidden', !isLoading);
    };

    waitlistForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const emailInput = waitlistForm.querySelector('input[type="email"]');
        const email = emailInput.value.trim().toLowerCase();

        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            showMessage("Inserisci un indirizzo email valido.", true);
            return;
        }

        setLoadingState(true);

        try {
            // Attendi che sia l'autenticazione che App Check siano pronti
            await Promise.all([authPromise, appCheckReadyPromise]);

            const waitlistColRef = collection(db, "waitlist");
            await setDoc(doc(waitlistColRef, email), {
                email: email,
                addedAt: serverTimestamp(),
                registeredBy: userId
            });

            showMessage("Registrazione confermata. Benvenuto in EPOCHAL!", false);
            waitlistForm.reset();

        } catch (error) {
            console.error("Errore nell'aggiunta dell'email:", error);
            // L'errore di permessi qui è più probabile che sia dovuto a un'iscrizione duplicata
            // se le regole di sicurezza sono impostate per impedire le sovrascritture.
            if (error.code === 'permission-denied') {
                 showMessage("Questo indirizzo email è già in lista. Grazie!", false);
                 waitlistForm.reset();
            } else {
                showMessage("Si è verificato un errore. Riprova più tardi.", true);
            }
        } finally {
            setLoadingState(false);
        }
    });
    
    function showMessage(text, isError = false) {
        messageBox.textContent = text;
        messageBox.className = isError ? 'mt-4 text-sm font-medium text-red-400' : 'mt-4 text-sm font-medium text-green-400';
        setTimeout(() => { messageBox.textContent = ''; }, 5000);
    }
}