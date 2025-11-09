
const {onDocumentCreated} = require("firebase-functions/v2/firestore");
const {initializeApp} = require("firebase-admin/app");
const {getFirestore, FieldValue} = require("firebase-admin/firestore");
const {logger} = require("firebase-functions");
const {randomUUID} = require("crypto");

// Inizializza l'SDK di Firebase Admin
initializeApp();
const db = getFirestore();

/**
 * Cloud Function che si attiva alla creazione di un nuovo utente nella waitlist.
 */
exports.onNewUserRegistered = onDocumentCreated("waitlist/{docId}", async (event) => {
    const snapshot = event.data;
    if (!snapshot) {
        logger.log("Nessun dato associato all'evento");
        return;
    }

    const userData = snapshot.data();
    const email = userData.email;
    const docId = event.params.docId;

    logger.log(`Nuovo utente registrato con email: ${email} (ID: ${docId})`);

    try {
        // --- AGGIORNAMENTO 1: Incrementa il contatore centrale ---
        const counterRef = db.collection("counters").doc("waitlist");
        const newCountSnapshot = await db.runTransaction(async (transaction) => {
            const counterDoc = await transaction.get(counterRef);
            const newCount = (counterDoc.data()?.count || 0) + 1;
            transaction.set(counterRef, { count: newCount }, { merge: true });
            return newCount;
        });

        const position = newCountSnapshot;
        const unsubscribeToken = randomUUID();

        // --- Aggiorna il documento dell'utente con la posizione ---
        const userDocRef = db.collection("waitlist").doc(docId);
        await userDocRef.update({
            position: position,
            unsubscribeToken: unsubscribeToken
        });

        logger.log(`L'utente ${email} è il numero ${position} in coda.`);

        // --- Crea il documento per l'invio dell'email ---
        const mailRef = db.collection("mail");
        await mailRef.add({
            to: [email],
            meta: {
                waitlistDocId: docId,
                creationTime: new Date().toISOString(),
            },
            message: {
                subject: `Benvenuto in EPOCHAL! Sei il numero ${position} in lista.`,
                html: `
                    <h1>Benvenuto!</h1>
                    <p>Grazie per esserti unito alla waitlist di EPOCHAL.</p>
                    <p>Siamo felici di averti a bordo. Sei il numero <strong>${position}</strong> su 500 in lista per accedere al nostro primo drop esclusivo.</p>
                    <p>Ti terremo aggiornato con novità e anteprime.</p>
                    <br>
                    <p>A presto,</p>
                    <p>Il Team di EPOCHAL</p>
                    <br>
                    <hr>
                    <p style="font-size: 12px; color: #777;">
                        Per cancellare la tua iscrizione in futuro, usa il link che troverai nelle nostre prossime comunicazioni.
                    </p>
                `,
            },
        });

        logger.log(`Documento per l'email creato con successo per ${email}.`);

    } catch (error) {
        logger.error(`Errore durante l'elaborazione del nuovo utente ${email}:`, error);
    }
});
