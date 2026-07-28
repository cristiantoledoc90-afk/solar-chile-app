# Solar Chile — App de equipo: guía de puesta en marcha

Este proyecto necesita que ustedes (o Claude Code, siguiendo esta guía) creen
un proyecto real en Firebase/Google Cloud. Nadie puede hacer eso por ustedes
de forma automática porque implica aceptar términos y crear una cuenta de
facturación (aunque el uso normal de un equipo pequeño cae dentro del nivel
gratuito).

## 1. Crear el proyecto en Firebase

1. Ir a https://console.firebase.google.com y crear un proyecto nuevo,
   por ejemplo "solar-chile-app".
2. Dentro del proyecto: **Build > Authentication > Get started** →
   habilitar el proveedor **Correo electrónico/contraseña**.
3. **Build > Firestore Database > Create database** → modo producción,
   región `southamerica-east1` (São Paulo, la más cercana a Chile).
4. **Project settings > General > Your apps** → crear una app "Web" (ícono `</>`),
   copiar el objeto `firebaseConfig` que aparece.
5. Pegar esos valores en un archivo `.env` (copiar `.env.example` y renombrar).

## 2. Habilitar Google Drive API (para la sincronización)

1. Ir a https://console.cloud.google.com, seleccionar el mismo proyecto
   (Firebase crea automáticamente un proyecto de Google Cloud con el mismo nombre).
2. **APIs & Services > Library** → buscar "Google Drive API" → Enable.
3. **APIs & Services > OAuth consent screen** → configurar como "External" o
   "Internal" si todos usan correo corporativo Google Workspace. Agregar el
   scope `https://www.googleapis.com/auth/drive.file`.
4. En Firebase: **Authentication > Sign-in method** → habilitar también el
   proveedor **Google** (se necesita para el botón "Conectar Drive", aunque
   el login principal del equipo sigue siendo correo/clave).

## 3. Reglas de Firestore

Subir el archivo `firestore.rules` incluido en este proyecto:
```
firebase deploy --only firestore:rules
```
(requiere haber instalado la CLI: `npm install -g firebase-tools` y
`firebase login` / `firebase use --add` para vincular el proyecto).

## 4. Instalar y correr en desarrollo

```
npm install
npm run dev
```

## 5. Desplegar en producción

Opción recomendada — Firebase Hosting (gratis, HTTPS, funciona bien en
celular/iPad):
```
npm install -g firebase-tools
firebase login
firebase init hosting   # elegir la carpeta "dist" como public, SPA: sí
npm run build
firebase deploy --only hosting
```

## 6. Primer ingreso

- Abran la URL que entrega `firebase deploy` en el celular/iPad.
- Cada persona del equipo crea su cuenta con "Crear cuenta nueva" (correo + clave).
- Alguien del equipo entra a **Clientes > (cualquier cliente) > Conectar Drive**
  una vez, para autorizar la creación de carpetas.

## Notas sobre alcance de esta primera versión

- El acceso de Drive vive en el navegador durante la sesión (no hay backend
  propio que guarde tokens de refresco), así que si expira (~1 hora) basta con
  tocar "Conectar Drive" de nuevo.
- Las reglas de Firestore dan acceso total a cualquier cuenta autenticada —
  correcto para un equipo pequeño de confianza. Si más adelante quieren roles
  (ej. solo administradores editan precios), lo agregamos con un campo `role`
  en el documento de usuario y reglas más finas.
- Si le piden a Claude Code que continúe este proyecto, puede: instalar
  dependencias, correr el build, ejecutar `firebase init`/`deploy` de forma
  interactiva con ustedes (los pasos de login de Google/Firebase requieren que
  ustedes autoricen en el navegador).
