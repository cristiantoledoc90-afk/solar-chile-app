import React, { useState } from "react";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
} from "firebase/auth";
import { auth } from "../firebase";
import { Sun, Loader2 } from "lucide-react";

export default function Login() {
  const [mode, setMode] = useState("login"); // login | signup
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (mode === "login") {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        await createUserWithEmailAndPassword(auth, email, password);
      }
    } catch (err) {
      setError(translateError(err.code));
    } finally {
      setLoading(false);
    }
  };

  const reset = async () => {
    if (!email) {
      setError("Escribe tu correo primero para enviarte el enlace de recuperación.");
      return;
    }
    try {
      await sendPasswordResetEmail(auth, email);
      setError("Te enviamos un correo para restablecer tu clave.");
    } catch (err) {
      setError(translateError(err.code));
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-paper px-6">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-8">
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center mb-3"
            style={{ background: "linear-gradient(135deg, #FFC93C, #E8641C)" }}
          >
            <Sun size={26} color="#fff" />
          </div>
          <div className="font-display font-bold text-3xl text-ink">SOLAR CHILE</div>
          <div className="text-sm text-muted">Acceso del equipo</div>
        </div>

        <form onSubmit={submit} className="space-y-3">
          <input
            type="email"
            required
            placeholder="correo@empresa.cl"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg px-3 py-2.5 border border-line font-body outline-none focus:border-ember"
          />
          <input
            type="password"
            required
            minLength={6}
            placeholder="Contraseña"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-lg px-3 py-2.5 border border-line font-body outline-none focus:border-ember"
          />
          {error && <div className="text-sm text-red-600">{error}</div>}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg py-3 text-white font-display font-semibold text-lg flex items-center justify-center gap-2"
            style={{ background: "linear-gradient(135deg, #FFC93C, #E8641C)" }}
          >
            {loading && <Loader2 className="animate-spin" size={18} />}
            {mode === "login" ? "Ingresar" : "Crear cuenta"}
          </button>
        </form>

        <div className="flex justify-between mt-4 text-sm text-muted">
          <button onClick={() => setMode(mode === "login" ? "signup" : "login")}>
            {mode === "login" ? "Crear cuenta nueva" : "Ya tengo cuenta"}
          </button>
          <button onClick={reset}>Olvidé mi clave</button>
        </div>
      </div>
    </div>
  );
}

function translateError(code) {
  const map = {
    "auth/invalid-email": "Correo inválido.",
    "auth/user-not-found": "No existe una cuenta con ese correo.",
    "auth/wrong-password": "Contraseña incorrecta.",
    "auth/invalid-credential": "Correo o contraseña incorrectos.",
    "auth/email-already-in-use": "Ya existe una cuenta con ese correo.",
    "auth/weak-password": "La contraseña debe tener al menos 6 caracteres.",
  };
  return map[code] || "Ocurrió un error. Intenta de nuevo.";
}
