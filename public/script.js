
/*
*  ============================================
*  SCRIPT JAVASCRIPT E LOGICA FIREBASE
*  ============================================
*/
// Import delle funzioni di Firebase
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { initializeAppCheck, ReCaptchaV3Provider } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app-check.js"; 
import { getAuth, signInAnonymously, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { getFirestore, collection, doc, onSnapshot, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

// --- Configurazione Firebase ---
const firebaseConfig = {
    apiKey: "AIzaSyB6LNP-ewfS3kEPadbrPLVidK_krLNpKfM",
    authDomain: "epochal-firstdrop.firebaseapp.com",
    projectId: "epochal-firstdrop",
    storageBucket: "epochal-firstdrop.firebasestorage.app",
    messagingSenderId: "784921252221",
    appId: "1:784921252221:web:464c551898ef02396efc14"
}; 
  

// --- Inizializzazione di Firebase e Servizi ---
let app, auth, db, userId;

try {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);

    initializeAppCheck(app, {
        provider: new ReCaptchaV3Provider('6LftdgosAAAAAATl2aN8rHu_iYH4Mifls_1oKS3p'),
        isTokenAutoRefreshEnabled: true
    });

} catch (e) {
    console.error("Errore durante l'inizializzazione di Firebase:", e);
}

// --- Gestione Autenticazione Anonima ---
let authPromise = new Promise(resolve => {
    onAuthStateChanged(auth, user => {
        if (user) {
            userId = user.uid;
            console.log("Utente autenticato anonimamente con UID:", userId);
            resolve();
        } else {
            signInAnonymously(auth).catch(error => {
                console.error("Errore nel login anonimo:", error);
            });
        }
    });
});

// --- Logica della UI ---
document.addEventListener('DOMContentLoaded', () => {

    const swiper = new Swiper('.mockup-carousel', {
        // Abilita lo scorrimento infinito
        loop: true,

        // Autoplay
        autoplay: {
          delay: 3000, // 3 secondi tra le slide
          disableOnInteraction: false, // L'autoplay non si ferma dopo l'interazione dell'utente
        },

        // Paginazione (i puntini)
        pagination: {
          el: '.swiper-pagination',
          clickable: true, // Rende i puntini cliccabili
        },

        // Frecce di navigazione
        navigation: {
          nextEl: '.swiper-button-next',
          prevEl: '.swiper-button-prev',
        },
      });
    // --- Gestione Contatore Waitlist ---
    const spotsLeftElement = document.getElementById('spots-left');
    const totalSpots = 500;
    const counterLoader = document.getElementById('counter-loader');
    const counterText = document.getElementById('counter-text');

    if (spotsLeftElement) {
        const counterRef = doc(db, "counters", "waitlist");
        onSnapshot(counterRef, (docSnap) => {
            let spotsLeft = totalSpots;
            if (docSnap.exists()) {
                const registeredCount = docSnap.data().count || 0;
                spotsLeft = totalSpots - registeredCount;
            }
            spotsLeftElement.textContent = spotsLeft > 0 ? `${spotsLeft}` : '0';
            
            if (counterLoader) counterLoader.classList.add('hidden');
            if (spotsLeftElement) spotsLeftElement.classList.remove('hidden');
            if (counterText) counterText.classList.remove('hidden');

        }, (error) => {
            console.error("Errore nell'ascoltare il contatore:", error);
            if (spotsLeftElement) spotsLeftElement.textContent = 'N/A';
            if (counterLoader) counterLoader.classList.add('hidden');
        });
    }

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
            await authPromise; 

            const emailInput = waitlistForm.querySelector('input[type="email"]');
            const email = emailInput.value.trim().toLowerCase();

            if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                showMessage("Inserisci un indirizzo email valido.", true);
                return;
            }

            setLoadingState(true);

            try {
                // **CORREZIONE DEFINITIVA: Usa l'email come ID del documento**
                const waitlistColRef = collection(db, "waitlist");
                // Usiamo setDoc per avere il controllo sull'ID.
                await setDoc(doc(waitlistColRef, email), {
                    email: email, // Ridondante, ma utile per le query
                    addedAt: serverTimestamp(),
                    registeredBy: userId
                });

                showMessage("Registrazione confermata. Benvenuto in EPOCHAL!", false);
                waitlistForm.reset();

            } catch (error) {
                console.error("Errore nell'aggiunta dell'email:", error);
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
});
