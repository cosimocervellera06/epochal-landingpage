/*
*  ============================================
*  SCRIPT JAVASCRIPT E LOGICA FIREBASE
*  ============================================
*/
// Import delle funzioni di Firebase
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { initializeAppCheck, ReCaptchaV3Provider } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app-check.js";
import { getAuth, signInAnonymously, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { getFirestore, collection, doc, addDoc, onSnapshot, query, where, getDocs, setLogLevel } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

// --- Configurazione Firebase ---
const firebaseConfig = {
    apiKey: "AIzaSyB6LNP-ewfS3kEPadbrPLVidK_krLNpKfM",
    authDomain: "epochal-firstdrop.firebaseapp.com",
    projectId: "epochal-firstdrop",
    storageBucket: "epochal-firstdrop.firebasestorage.app",
    messagingSenderId: "784921252221",
    appId: "1:784921252221:web:464c551898ef02396efc14"
};

const appId = 'waitlist-app-default';

// --- Inizializzazione di Firebase e Servizi ---
let app, auth, db, appCheck, userId;

try {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);

    appCheck = initializeAppCheck(app, {
        provider: new ReCaptchaV3Provider('6Ld-sR8pAAAAAClYgD02-COnJbA-J2z_E3O-M9B_'),
        isTokenAutoRefreshEnabled: true
    });

} catch (e) {
    console.error("Errore durante l'inizializzazione di Firebase:", e);
}


// --- Gestione Autenticazione Anonima ---
let authReady = false;
let authPromise = new Promise(resolve => {
    onAuthStateChanged(auth, user => {
        if (user) {
            userId = user.uid;
            console.log("Utente autenticato anonimamente con UID:", userId);
            authReady = true;
            resolve();
        } else {
            signInAnonymously(auth).catch(error => {
                console.error("Errore nel login anonimo:", error);
            });
        }
    });
});


// --- Logica della UI (Swiper, Form, Contatore) ---
document.addEventListener('DOMContentLoaded', () => {
    
    // Inizializza Swiper
    const swiper = new Swiper('.swiper-container', {
        loop: true,
        effect: 'fade',
        fadeEffect: { crossFade: true },
        autoplay: { delay: 4000, disableOnInteraction: false },
        pagination: { el: '.swiper-pagination', clickable: true },
        navigation: { nextEl: '.swiper-button-next', prevEl: '.swiper-button-prev' },
        keyboard: { enabled: true },
    });

    // --- NUOVA LOGICA: Gestione Contatore Waitlist ---
    const spotsLeftElement = document.getElementById('spots-left');
    const totalSpots = 500;

    if (spotsLeftElement) {
        const counterRef = doc(db, "counters", "waitlist");

        onSnapshot(counterRef, (docSnap) => {
            if (docSnap.exists()) {
                const registeredCount = docSnap.data().count || 0;
                const spotsLeft = totalSpots - registeredCount;
                spotsLeftElement.textContent = spotsLeft > 0 ? `${spotsLeft}` : '0';
            } else {
                // Se il contatore non esiste ancora, mostriamo il totale
                spotsLeftElement.textContent = `${totalSpots}`;
            }
        }, (error) => {
            console.error("Errore nell'ascoltare il contatore:", error);
            spotsLeftElement.textContent = 'N/A'; // Mostra un errore
        });
    }

    // --- Logica del Form della Waitlist ---
    const waitlistForm = document.getElementById('waitlist-form');
    if (waitlistForm) {
        const submitButton = waitlistForm.querySelector('button[type="submit"]');
        const buttonText = submitButton.querySelector('span:not(.spinner)');
        const spinner = submitButton.querySelector('.spinner');
        const messageBox = document.getElementById('message-box');

        const setLoadingState = (isLoading) => {
            submitButton.disabled = isLoading;
            buttonText.classList.toggle('opacity-0', isLoading);
            spinner.classList.toggle('hidden', !isLoading);
        };

        waitlistForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            await authPromise; // Assicura che l'autenticazione sia completa

            const emailInput = waitlistForm.querySelector('input[type="email"]');
            const email = emailInput.value.trim().toLowerCase();

            if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                showMessage("Inserisci un indirizzo email valido.", true);
                return;
            }

            setLoadingState(true);

            try {
                const waitlistColRef = collection(db, "waitlist");
                const q = query(waitlistColRef, where("email", "==", email));
                const querySnapshot = await getDocs(q);

                if (!querySnapshot.empty) {
                    showMessage("Questo indirizzo email è già in lista. Grazie!", false);
                    waitlistForm.reset();
                } else {
                    await addDoc(waitlistColRef, {
                        email: email,
                        addedAt: new Date(),
                        registeredBy: userId
                    });
                    showMessage("Registrazione confermata. Benvenuto in EPOCHAL!", false);
                    waitlistForm.reset();
                }
            } catch (error) {
                console.error("Errore nella verifica o aggiunta dell'email:", error);
                showMessage("Si è verificato un errore. Riprova.", true);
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
});
