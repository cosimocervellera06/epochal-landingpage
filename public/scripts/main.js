// Import delle funzioni di Firebase
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { initializeAppCheck, ReCaptchaV3Provider, onTokenChanged } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app-check.js"; 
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
let appCheckReadyPromise;

try {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);

    const appCheck = initializeAppCheck(app, {
        provider: new ReCaptchaV3Provider('6LftdgosAAAAAATl2aN8rHu_iYH4Mifls_1oKS3p'),
        isTokenAutoRefreshEnabled: true
    });

    appCheckReadyPromise = new Promise(resolve => {
        const unsub = onTokenChanged(appCheck, (token) => {
            if (token) {
                console.log("App Check è pronto.");
                unsub(); // Ci interessa solo il primo token, poi si aggiorna da solo
                resolve();
            }
        });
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

export { db, authPromise, userId, appCheckReadyPromise };