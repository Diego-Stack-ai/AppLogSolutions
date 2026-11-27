import { app } from "./firebase-init.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { getFunctions, httpsCallable } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-functions.js";

function waitForAuthenticatedUser() {
    const auth = getAuth(app);
    if (auth.currentUser) return Promise.resolve(auth.currentUser);

    return new Promise((resolve, reject) => {
        const unsubscribe = onAuthStateChanged(auth, (user) => {
            unsubscribe();
            if (user) resolve(user);
            else reject(new Error("Utente non autenticato."));
        }, reject);
    });
}

export async function appendGoogleMapsScript({ callback, libraries, version = "weekly", loading = "async" }) {
    if (window.google?.maps) return;

    await waitForAuthenticatedUser();
    const functions = getFunctions(app, "europe-west1");
    const getConfig = httpsCallable(functions, "get_google_maps_browser_config");
    const response = await getConfig({});
    const apiKey = response.data?.apiKey;
    if (!apiKey) throw new Error("Configurazione Google Maps non disponibile.");

    const params = new URLSearchParams({ key: apiKey, callback });
    if (libraries) params.set("libraries", libraries);
    if (version) params.set("v", version);
    if (loading) params.set("loading", loading);

    await new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = `https://maps.googleapis.com/maps/api/js?${params.toString()}`;
        script.async = true;
        script.defer = true;
        script.onload = resolve;
        script.onerror = () => reject(new Error("Impossibile caricare Google Maps."));
        document.head.appendChild(script);
    });
}
