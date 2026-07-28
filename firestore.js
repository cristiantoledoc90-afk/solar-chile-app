import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "../firebase";

/* ---------- Clientes ---------- */
export function subscribeClients(cb) {
  const q = query(collection(db, "clients"), orderBy("name"));
  return onSnapshot(q, (snap) => cb(snap.docs.map((d) => ({ id: d.id, ...d.data() }))));
}
export function createClient(data, uid) {
  return addDoc(collection(db, "clients"), {
    ...data,
    createdBy: uid,
    createdAt: serverTimestamp(),
  });
}
export function updateClient(id, data) {
  return updateDoc(doc(db, "clients", id), data);
}
export function deleteClient(id) {
  return deleteDoc(doc(db, "clients", id));
}

/* ---------- Cotizaciones ---------- */
export function subscribeQuotes(cb) {
  const q = query(collection(db, "quotes"), orderBy("date", "desc"));
  return onSnapshot(q, (snap) => cb(snap.docs.map((d) => ({ id: d.id, ...d.data() }))));
}
export function createQuote(data, uid) {
  return addDoc(collection(db, "quotes"), {
    ...data,
    createdBy: uid,
    createdAt: serverTimestamp(),
  });
}
export function updateQuote(id, data) {
  return updateDoc(doc(db, "quotes", id), data);
}
export function deleteQuote(id) {
  return deleteDoc(doc(db, "quotes", id));
}
