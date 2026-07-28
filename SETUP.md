# Setup: Firebase para solar-chile-app

Esta app es una calculadora de ahorro solar (Vite + React + TypeScript).
No requiere ningún servicio de backend propio: solo se despliega como sitio
estático en **Firebase Hosting**.

## 1. Requisitos

- Node.js 22+ y npm (ya usados para generar este proyecto)
- Una cuenta de Google con acceso a [Firebase Console](https://console.firebase.google.com/)
- `firebase-tools` (incluido como devDependency; se puede invocar con `npx firebase`)

## 2. Instalar dependencias

```bash
npm install
```

## 3. Crear el proyecto en Firebase

La creación de un proyecto y el login interactivo de `firebase-tools`
requieren un navegador, así que debes hacerlo tú una vez (no se puede
automatizar desde un entorno sin interfaz gráfica):

1. Entra a https://console.firebase.google.com/ y crea un proyecto nuevo
   (por ejemplo `solar-chile-app`, o el ID que prefieras).
2. En el proyecto, ve a **Build → Hosting** y haz clic en "Comenzar"
   (no hace falta seguir el wizard completo, solo habilitar Hosting).
3. Actualiza `.firebaserc` en este repo con el **Project ID** real:

   ```json
   {
     "projects": {
       "default": "TU-PROJECT-ID-REAL"
     }
   }
   ```

## 4. Autenticarte con Firebase CLI

Opción A — login interactivo (en tu máquina local):

```bash
npx firebase login
```

Opción B — token/CI (para entornos sin navegador, como este):

```bash
npx firebase login:ci
```

Esto entrega un token. Expórtalo como variable de entorno antes de
desplegar:

```bash
export FIREBASE_TOKEN="el-token-generado"
```

Opción C — cuenta de servicio (recomendado para CI/CD):

1. En Firebase Console → ⚙️ Configuración del proyecto → Cuentas de
   servicio → Generar nueva clave privada.
2. Guarda el JSON de forma segura (no lo subas al repo, ya está en
   `.gitignore` como `firebase-service-account.json`).
3. Exporta:

   ```bash
   export GOOGLE_APPLICATION_CREDENTIALS="/ruta/a/firebase-service-account.json"
   ```

## 5. Desplegar

```bash
npm run deploy
```

Este comando ejecuta `npm run build` y luego
`firebase deploy --only hosting`.

También puedes hacerlo manualmente:

```bash
npm run build
npx firebase deploy --only hosting
```

Al finalizar, la CLI imprime la URL pública del sitio
(`https://TU-PROJECT-ID.web.app`).

## 6. Desarrollo local

```bash
npm run dev
```
