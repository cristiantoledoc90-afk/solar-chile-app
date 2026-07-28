// Configuración de Firebase.
// Estos valores vienen de variables de entorno (.env) — ver .env.example
// y SETUP.md para instrucciones de cómo obtenerlos desde la consola de Firebase.
import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

// Proveedor de Google, con el scope de Drive necesario para crear/organizar
// carpetas de clientes. Se pide como scope adicional, no como método de login:
// el login del equipo sigue siendo correo + clave (signInWithEmailAndPassword).
export const googleDriveProvider = new GoogleAuthProvider();
googleDriveProvider.addScope("https://www.googleapis.com/auth/drive.file");
googleDriveProvider.setCustomParameters({ prompt: "consent", access_type: "offline" });
