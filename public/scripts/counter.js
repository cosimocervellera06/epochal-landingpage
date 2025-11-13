import { db } from './main.js';
import { doc, onSnapshot } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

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