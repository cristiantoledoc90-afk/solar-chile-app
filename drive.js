// Integración con Google Drive.
//
// Cómo funciona:
// 1. Cada usuario conecta su cuenta de Google UNA vez desde el botón
//    "Conectar Google Drive" (usa signInWithPopup con googleDriveProvider).
// 2. Eso entrega un accessToken de Drive que guardamos en memoria
//    (sessionStorage vía Firebase, no en el código) mientras dura la sesión.
// 3. Con ese token llamamos directo a la API REST de Drive (fetch),
//    sin pasar por nuestro propio backend.
//
// Nota importante: el accessToken expira (~1 hora). Si una llamada falla
// con 401, pedimos reconectar. Para producción real conviene guardar un
// refresh token en un backend propio (Cloud Function), pero eso queda
// fuera del alcance de esta primera versión.

const DRIVE_API = "https://www.googleapis.com/drive/v3/files";

async function driveFetch(accessToken, body) {
  const res = await fetch(DRIVE_API, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || `Drive error ${res.status}`);
  }
  return res.json();
}

async function createFolder(accessToken, name, parentId) {
  return driveFetch(accessToken, {
    name,
    mimeType: "application/vnd.google-apps.folder",
    parents: parentId ? [parentId] : undefined,
  });
}

const SUBFOLDERS = [
  "01 Datos del cliente",
  "02 Fotos visita previa",
  "03 Ficha de cliente",
  "04 Resumen del proyecto",
  "05 Planos",
  "06 Formularios SEC TE4",
];

// Crea (si no existe) la carpeta raíz "Solar Chile - Clientes" y devuelve su id.
// El id se puede guardar en Firestore (p.ej. en un doc settings/app) para no
// tener que buscarlo cada vez.
export async function ensureRootFolder(accessToken, existingRootId) {
  if (existingRootId) return existingRootId;
  const folder = await createFolder(accessToken, "Solar Chile - Clientes");
  return folder.id;
}

// Crea la carpeta de un cliente con sus 6 subcarpetas estándar.
// Devuelve { folderId, subfolders: { [nombre]: id } }
export async function createClientFolderTree(accessToken, rootFolderId, clientName) {
  const clientFolder = await createFolder(accessToken, clientName, rootFolderId);
  const subfolders = {};
  for (const name of SUBFOLDERS) {
    const sub = await createFolder(accessToken, name, clientFolder.id);
    subfolders[name] = sub.id;
  }
  return { folderId: clientFolder.id, subfolders };
}

// Sube un archivo de texto o base64 a una carpeta específica (ej. ficha de
// cliente, resumen del proyecto, cotización en PDF/Excel).
export async function uploadFileToFolder(accessToken, folderId, filename, mimeType, contentBase64) {
  const metadata = { name: filename, parents: [folderId] };
  const boundary = "solarchile" + Math.random().toString(36).slice(2);
  const body =
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n` +
    JSON.stringify(metadata) +
    `\r\n--${boundary}\r\nContent-Type: ${mimeType}\r\nContent-Transfer-Encoding: base64\r\n\r\n` +
    contentBase64 +
    `\r\n--${boundary}--`;

  const res = await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": `multipart/related; boundary=${boundary}`,
    },
    body,
  });
  if (!res.ok) throw new Error(`Error al subir archivo (${res.status})`);
  return res.json();
}
