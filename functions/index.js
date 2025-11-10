
const {onDocumentCreated} = require("firebase-functions/v2/firestore");
const {onRequest} = require("firebase-functions/v2/https");
const {initializeApp} = require("firebase-admin/app");
const {getFirestore, FieldValue} = require("firebase-admin/firestore");
const {logger} = require("firebase-functions");

// Inizializza l'SDK di Firebase Admin
initializeApp();
const db = getFirestore();

// --- NOTA: La regione deve corrispondere a quella delle tue funzioni (es. us-central1) ---
const functionRegion = "us-central1";
const projectId = "epochal-firstdrop";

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

    if (!email || docId.toLowerCase() !== email.toLowerCase()) {
        logger.error("L'ID del documento non corrisponde all'email. Uscita.", {docId, email});
        return;
    }

    // --- Usa una transazione per aggiornare contatore e posizione ---
    const counterRef = db.collection("counters").doc("waitlist");
    const userDocRef = db.collection("waitlist").doc(docId);
    let position = 0;

    try {
        await db.runTransaction(async (transaction) => {
            const counterDoc = await transaction.get(counterRef);
            if (!counterDoc.exists) {
                position = 1;
                transaction.set(counterRef, { count: 1 });
            } else {
                position = counterDoc.data().count + 1;
                transaction.update(counterRef, { count: FieldValue.increment(1) });
            }
            transaction.update(userDocRef, { position: position });
        });

        // --- Crea il documento per l'invio dell'email ---
        const mailRef = db.collection("mail");
        
        // --- AGGIORNAMENTO: Creazione del link di disiscrizione ---
        const unsubscribeUrl = `https://${functionRegion}-${projectId}.cloudfunctions.net/unsubscribe?email=${encodeURIComponent(email)}`;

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
                        Per cancellare la tua iscrizione, <a href="${unsubscribeUrl}">clicca qui</a>.
                    </p>
                `,
            },
        });

    } catch (error) {
        logger.error("Transazione o invio email falliti:", error, {docId});
    }
});


/**
 * Funzione HTTPS per gestire la cancellazione dalla waitlist.
 */
exports.unsubscribe = onRequest({ region: functionRegion }, async (req, res) => {
    const email = req.query.email;
    if (!email) {
        res.status(400).send("Parametro email mancante. Impossibile procedere.");
        return;
    }

    try {
        const docId = decodeURIComponent(email);
        const waitlistRef = db.collection("waitlist").doc(docId);
        const counterRef = db.collection("counters").doc("waitlist");

        await db.runTransaction(async (transaction) => {
            const doc = await transaction.get(waitlistRef);
            if (!doc.exists) {
                // L'utente si è già cancellato, mostriamo un messaggio amichevole
                throw new Error("NOT_FOUND");
            }
            // Se l'utente esiste, lo cancelliamo e decrementiamo il contatore
            transaction.delete(waitlistRef);
            transaction.update(counterRef, { count: FieldValue.increment(-1) });
        });
        
        res.status(200).send(`
            <html>
                <body style="font-family: sans-serif; text-align: center; padding-top: 50px;">
                    <h1>Cancellazione Riuscita</h1>
                    <p>Il tuo indirizzo email (<strong>${docId}</strong>) è stato rimosso con successo dalla nostra lista d'attesa.</p>
                    <p>Ci dispiace vederti andare via!</p>
                </body>
            </html>
        `);

    } catch (error) {
        if (error.message === "NOT_FOUND") {
            res.status(404).send(`
                <html>
                    <body style="font-family: sans-serif; text-align: center; padding-top: 50px;">
                        <h1>Email Non Trovata</h1>
                        <p>Il tuo indirizzo email non è presente nella nostra lista.</p>
                        <p>Forse ti eri già cancellato in precedenza.</p>
                    </body>
                </html>
            `);
        } else {
            logger.error("Errore durante la cancellazione:", error, {email});
            res.status(500).send("Si è verificato un errore. Riprova più tardi.");
        }
    }
});
