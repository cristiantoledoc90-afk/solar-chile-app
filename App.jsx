import React, { useState, useEffect } from "react";
import { onAuthStateChanged, signOut, signInWithPopup } from "firebase/auth";
import { auth, googleDriveProvider } from "./firebase";
import Login from "./pages/Login";
import {
  subscribeClients,
  subscribeQuotes,
  createClient,
  updateClient,
  deleteClient,
  createQuote,
  updateQuote,
  deleteQuote,
} from "./lib/firestore";
import { ensureRootFolder, createClientFolderTree } from "./lib/drive";
import * as XLSX from "xlsx";
import {
  Sun, Users, FileText, HardHat, Plus, Download, FileSpreadsheet,
  ChevronLeft, Check, Phone, MapPin, Trash2, Pencil, Home,
  ChevronRight, Loader2, LogOut, FolderPlus, Cloud, CloudOff,
} from "lucide-react";

const STAGES = [
  "Cotización enviada", "Abono recibido", "Materiales en compra",
  "Instalación fotovoltaica", "Instalación baterías", "Tramitación TE4", "Puesta en marcha",
];
const CATS = ["Equipos y Materiales", "Mano de Obra", "Gastos Generales"];
const fmt = (n) => "$" + Math.round(n || 0).toLocaleString("es-CL");
const todayISO = () => new Date().toISOString().slice(0, 10);
const uid = () => Math.random().toString(36).slice(2, 10);
const blankItem = (cat) => ({ id: uid(), cat, desc: "", qty: 1, unit: "UN.", price: 0 });

function quoteBreakdown(q) {
  const neto = (q.items || []).reduce((s, it) => s + it.qty * it.price, 0);
  const discount = q.discount || 0;
  const subtotal = neto - discount;
  const iva = subtotal * 0.19;
  return { neto, discount, subtotal, iva, total: subtotal + iva };
}

/* ================= App root: auth gate ================= */
export default function App() {
  const [user, setUser] = useState(undefined); // undefined = loading, null = logged out
  const [driveToken, setDriveToken] = useState(null);
  const [rootFolderId, setRootFolderId] = useState(null);

  useEffect(() => onAuthStateChanged(auth, setUser), []);

  if (user === undefined) {
    return (
      <div className="h-screen flex items-center justify-center bg-paper">
        <Loader2 className="animate-spin" color="#E8641C" size={28} />
      </div>
    );
  }
  if (!user) return <Login />;

  return (
    <Team
      user={user}
      driveToken={driveToken}
      setDriveToken={setDriveToken}
      rootFolderId={rootFolderId}
      setRootFolderId={setRootFolderId}
    />
  );
}

/* ================= Authenticated shell ================= */
function Team({ user, driveToken, setDriveToken, rootFolderId, setRootFolderId }) {
  const [clients, setClients] = useState([]);
  const [quotes, setQuotes] = useState([]);
  const [tab, setTab] = useState("inicio");
  const [route, setRoute] = useState({ view: "list" });

  useEffect(() => subscribeClients(setClients), []);
  useEffect(() => subscribeQuotes(setQuotes), []);

  const goto = (view, params = {}) => setRoute({ view, ...params });

  const connectDrive = async () => {
    const res = await signInWithPopup(auth, googleDriveProvider);
    const credential = googleDriveProvider.credentialFromResult
      ? googleDriveProvider.credentialFromResult(res)
      : null;
    const token = credential?.accessToken || res._tokenResponse?.oauthAccessToken;
    if (token) {
      setDriveToken(token);
      const rootId = await ensureRootFolder(token, rootFolderId);
      setRootFolderId(rootId);
    }
  };

  const data = { clients, quotes };

  return (
    <div className="min-h-screen w-full flex flex-col bg-paper text-ink font-body">
      <TopBar user={user} driveToken={driveToken} onConnectDrive={connectDrive} />
      <main className="flex-1 overflow-y-auto pb-24 max-w-2xl w-full mx-auto px-4 pt-4">
        {tab === "inicio" && <Inicio data={data} setTab={setTab} goto={goto} />}
        {tab === "cotizaciones" && (
          <Cotizaciones data={data} user={user} route={route} goto={goto} />
        )}
        {tab === "clientes" && (
          <Clientes
            data={data}
            user={user}
            route={route}
            goto={goto}
            driveToken={driveToken}
            rootFolderId={rootFolderId}
            onConnectDrive={connectDrive}
          />
        )}
        {tab === "terreno" && <Terreno data={data} route={route} goto={goto} />}
      </main>
      <BottomNav tab={tab} setTab={(t) => { setTab(t); setRoute({ view: "list" }); }} />
    </div>
  );
}

function TopBar({ user, driveToken, onConnectDrive }) {
  return (
    <div className="w-full px-4 pt-4 pb-3 flex items-center justify-between sticky top-0 z-20 bg-paper border-b border-line">
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-md flex items-center justify-center" style={{ background: "linear-gradient(135deg, #FFC93C, #E8641C)" }}>
          <Sun size={18} color="#fff" />
        </div>
        <div className="font-display font-bold text-2xl">SOLAR CHILE</div>
      </div>
      <div className="flex items-center gap-3">
        <button
          onClick={onConnectDrive}
          className="text-[11px] flex items-center gap-1 px-2 py-1 rounded-full border border-line"
          style={{ color: driveToken ? "#2F7A4D" : "#8B8578" }}
          title="Conectar Google Drive"
        >
          {driveToken ? <Cloud size={12} /> : <CloudOff size={12} />}
          {driveToken ? "Drive conectado" : "Conectar Drive"}
        </button>
        <button onClick={() => signOut(auth)} className="text-muted" title="Cerrar sesión">
          <LogOut size={16} />
        </button>
      </div>
    </div>
  );
}

function BottomNav({ tab, setTab }) {
  const items = [
    { id: "inicio", label: "Inicio", icon: Home },
    { id: "cotizaciones", label: "Cotizar", icon: FileText },
    { id: "clientes", label: "Clientes", icon: Users },
    { id: "terreno", label: "Terreno", icon: HardHat },
  ];
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-30 flex justify-center bg-white border-t border-line">
      <div className="max-w-2xl w-full flex">
        {items.map((it) => {
          const active = tab === it.id;
          const Icon = it.icon;
          return (
            <button key={it.id} onClick={() => setTab(it.id)} className="flex-1 flex flex-col items-center gap-1 py-2.5" style={{ color: active ? "#E8641C" : "#8B8578" }}>
              <Icon size={20} strokeWidth={active ? 2.4 : 2} />
              <span className="text-[11px]" style={{ fontWeight: active ? 700 : 500 }}>{it.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

function Card({ children, style }) {
  return <div className="rounded-xl p-4 bg-white border border-line" style={style}>{children}</div>;
}
function Empty({ text }) {
  return <div className="rounded-xl p-6 text-center text-sm border border-dashed border-line text-muted">{text}</div>;
}
function StatusBadge({ status }) {
  const map = {
    borrador: { bg: "#EDE8DC", fg: "#8B8578", label: "Borrador" },
    enviada: { bg: "#FFF1D6", fg: "#B36B00", label: "Enviada" },
    aprobada: { bg: "#E4F3E9", fg: "#2F7A4D", label: "Aprobada" },
    terreno: { bg: "#FFEFE6", fg: "#E8641C", label: "En terreno" },
    terminada: { bg: "#1C2230", fg: "#FAF8F3", label: "Terminada" },
  };
  const s = map[status] || map.borrador;
  return <span className="text-[11px] font-semibold px-2 py-[3px] rounded-full whitespace-nowrap" style={{ background: s.bg, color: s.fg }}>{s.label}</span>;
}
function PanelStrip({ stageIndex, total = STAGES.length, size = "md" }) {
  const h = size === "sm" ? 14 : 20;
  return (
    <div className="flex gap-[3px]">
      {Array.from({ length: total }).map((_, i) => (
        <div key={i} style={{
          width: h * 1.6, height: h,
          clipPath: "polygon(15% 0, 100% 0, 85% 100%, 0 100%)",
          background: i <= stageIndex ? "linear-gradient(135deg, #FFC93C, #E8641C)" : "#EDE8DC",
        }} />
      ))}
    </div>
  );
}
function QuoteRow({ q, client, onClick }) {
  return (
    <button onClick={onClick} className="w-full rounded-xl p-3 flex items-center justify-between text-left bg-white border border-line">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-display font-bold text-lg">N° {q.number}</span>
          <StatusBadge status={q.status} />
        </div>
        <div className="text-sm truncate text-muted">{client ? client.name : "Sin cliente"}</div>
      </div>
      <div className="text-right shrink-0 pl-2">
        <div className="font-mono font-semibold text-sm">{fmt(quoteBreakdown(q).total)}</div>
        <div className="text-[11px] text-muted">{q.date}</div>
      </div>
    </button>
  );
}
const inputCls = "w-full rounded-lg px-3 py-2 text-[15px] outline-none border border-line focus:border-ember bg-white";
function Field({ label, children }) {
  return <label className="block"><span className="block text-[11px] uppercase tracking-wide mb-1 font-semibold text-muted">{label}</span>{children}</label>;
}

/* ================= Inicio ================= */
function Inicio({ data, setTab, goto }) {
  const activeCount = data.quotes.filter((q) => q.status === "terreno").length;
  const approvedCount = data.quotes.filter((q) => ["aprobada", "terreno"].includes(q.status)).length;
  const pipeline = data.quotes.filter((q) => q.status !== "terminada").reduce((s, q) => s + quoteBreakdown(q).total, 0);
  const recent = [...data.quotes].slice(0, 3);

  return (
    <div className="space-y-5">
      <div>
        <div className="font-display font-bold text-3xl">Panel del equipo</div>
        <div className="text-sm text-muted">{data.clients.length} clientes · {data.quotes.length} cotizaciones</div>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-xl p-3 bg-ink">
          <div className="font-mono font-semibold text-xl" style={{ color: "#FFC93C" }}>{activeCount}</div>
          <div className="text-[11px]" style={{ color: "#C9C4B8" }}>En terreno</div>
        </div>
        <div className="rounded-xl p-3 bg-white border border-line">
          <div className="font-mono font-semibold text-xl">{approvedCount}</div>
          <div className="text-[11px] text-muted">Aprobadas</div>
        </div>
        <div className="rounded-xl p-3 bg-white border border-line">
          <div className="font-mono font-semibold text-xl">{data.clients.length}</div>
          <div className="text-[11px] text-muted">Clientes</div>
        </div>
      </div>
      <Card>
        <div className="text-[11px] uppercase font-semibold mb-1 text-muted">Pipeline activo</div>
        <div className="font-mono font-semibold text-2xl">{fmt(pipeline)}</div>
      </Card>
      <div className="grid grid-cols-2 gap-3">
        <button onClick={() => { setTab("cotizaciones"); goto("new"); }} className="rounded-xl p-4 text-left text-white flex flex-col gap-2" style={{ background: "linear-gradient(135deg, #FFC93C, #E8641C)" }}>
          <Plus size={18} />
          <span className="font-display font-bold text-lg">Nueva cotización</span>
        </button>
        <button onClick={() => { setTab("clientes"); goto("new"); }} className="rounded-xl p-4 text-left flex flex-col gap-2 bg-white border border-line">
          <Users size={18} />
          <span className="font-display font-bold text-lg">Nuevo cliente</span>
        </button>
      </div>
      <div>
        <div className="text-[11px] uppercase font-semibold mb-2 text-muted">Cotizaciones recientes</div>
        <div className="space-y-2">
          {recent.length === 0 && <Empty text="Aún no hay cotizaciones." />}
          {recent.map((q) => (
            <QuoteRow key={q.id} q={q} client={data.clients.find((c) => c.id === q.clientId)} onClick={() => { setTab("cotizaciones"); goto("detail", { id: q.id }); }} />
          ))}
        </div>
      </div>
    </div>
  );
}

/* ================= Cotizaciones ================= */
function Cotizaciones({ data, user, route, goto }) {
  if (route.view === "new" || (route.view === "detail" && route.editing)) {
    const existing = route.view === "detail" ? data.quotes.find((q) => q.id === route.id) : null;
    return <QuoteEditor data={data} user={user} quote={existing} onDone={(id) => goto("detail", { id })} onCancel={() => (existing ? goto("detail", { id: existing.id }) : goto("list"))} />;
  }
  if (route.view === "detail") {
    const q = data.quotes.find((qq) => qq.id === route.id);
    if (!q) return <Empty text="Cotización no encontrada." />;
    return <QuoteDetail data={data} quote={q} goto={goto} />;
  }
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h1 className="font-display font-bold text-2xl">Cotizaciones</h1>
        <button onClick={() => goto("new")} className="rounded-full p-2.5 text-white" style={{ background: "linear-gradient(135deg, #FFC93C, #E8641C)" }}><Plus size={18} /></button>
      </div>
      {data.quotes.length === 0 && <Empty text="Crea tu primera cotización con el botón +." />}
      {data.quotes.map((q) => (
        <QuoteRow key={q.id} q={q} client={data.clients.find((c) => c.id === q.clientId)} onClick={() => goto("detail", { id: q.id })} />
      ))}
    </div>
  );
}

function QuoteEditor({ data, user, quote, onDone, onCancel }) {
  const isNew = !quote;
  const [clientId, setClientId] = useState(quote?.clientId || data.clients[0]?.id || "");
  const [number, setNumber] = useState(quote?.number || 470 + data.quotes.length);
  const [date, setDate] = useState(quote?.date || todayISO());
  const [items, setItems] = useState(quote?.items?.length ? quote.items : CATS.flatMap(() => []).concat([blankItem(CATS[0])]));
  const [discount, setDiscount] = useState(quote?.discount || 0);
  const [notes, setNotes] = useState(quote?.notes || "");
  const [saving, setSaving] = useState(false);

  const { neto, subtotal, iva, total } = quoteBreakdown({ items, discount });
  const updateItem = (id, patch) => setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  const removeItem = (id) => setItems((prev) => prev.filter((it) => it.id !== id));
  const addItem = (cat) => setItems((prev) => [...prev, blankItem(cat)]);

  const save = async () => {
    setSaving(true);
    const payload = { number, clientId, date, items, discount: Number(discount) || 0, notes, status: quote?.status || "borrador" };
    if (quote) {
      await updateQuote(quote.id, payload);
      onDone(quote.id);
    } else {
      const ref = await createQuote(payload, user.uid);
      onDone(ref.id);
    }
    setSaving(false);
  };

  return (
    <div className="space-y-4 pb-6">
      <div className="flex items-center gap-2">
        <button onClick={onCancel}><ChevronLeft size={22} /></button>
        <h1 className="font-display font-bold text-xl">{isNew ? "Nueva cotización" : `Editar N° ${number}`}</h1>
      </div>
      <Card>
        <div className="grid grid-cols-2 gap-3">
          <Field label="N° presupuesto"><input type="number" value={number} onChange={(e) => setNumber(Number(e.target.value))} className={inputCls} /></Field>
          <Field label="Fecha"><input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputCls} /></Field>
        </div>
        <div className="mt-3">
          <Field label="Cliente">
            <select value={clientId} onChange={(e) => setClientId(e.target.value)} className={inputCls}>
              <option value="">Seleccionar cliente…</option>
              {data.clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
        </div>
      </Card>
      {CATS.map((cat) => (
        <Card key={cat}>
          <div className="flex items-center justify-between mb-2">
            <div className="font-display font-bold">{cat}</div>
            <button onClick={() => addItem(cat)} className="text-xs font-semibold flex items-center gap-1" style={{ color: "#E8641C" }}><Plus size={14} /> Agregar</button>
          </div>
          <div className="space-y-2">
            {items.filter((it) => it.cat === cat).map((it) => (
              <div key={it.id} className="rounded-lg p-2 bg-paper">
                <input value={it.desc} onChange={(e) => updateItem(it.id, { desc: e.target.value })} placeholder="Descripción" className={inputCls + " mb-1.5"} />
                <div className="flex gap-1.5 items-center">
                  <input type="number" value={it.qty} onChange={(e) => updateItem(it.id, { qty: Number(e.target.value) })} className={inputCls} style={{ width: 64 }} />
                  <input value={it.unit} onChange={(e) => updateItem(it.id, { unit: e.target.value })} className={inputCls} style={{ width: 60 }} />
                  <input type="number" value={it.price} onChange={(e) => updateItem(it.id, { price: Number(e.target.value) })} className={inputCls} style={{ flex: 1 }} />
                  <button onClick={() => removeItem(it.id)} style={{ color: "#C62828" }}><Trash2 size={16} /></button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      ))}
      <Card>
        <Field label="Notas / condiciones"><textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} className={inputCls} /></Field>
        <div className="mt-3"><Field label="Descuento ($)"><input type="number" value={discount} onChange={(e) => setDiscount(e.target.value)} className={inputCls} /></Field></div>
      </Card>
      <Card style={{ background: "#1C2230", border: "none" }}>
        {[["Neto", neto], ["Descuento", -discount], ["Subtotal", subtotal], ["IVA (19%)", iva]].map(([l, v]) => (
          <div key={l} className="flex justify-between py-0.5 text-sm" style={{ color: "#C9C4B8" }}><span>{l}</span><span className="font-mono font-semibold" style={{ color: "#EDEAE1" }}>{fmt(v)}</span></div>
        ))}
        <div className="h-px my-2" style={{ background: "#3A4152" }} />
        <div className="flex justify-between"><span style={{ color: "#C9C4B8" }}>TOTAL</span><span className="font-mono font-bold text-2xl" style={{ color: "#FFC93C" }}>{fmt(total)}</span></div>
      </Card>
      <button onClick={save} disabled={saving} className="w-full rounded-xl py-3 text-white font-display font-semibold text-lg flex items-center justify-center gap-2" style={{ background: "linear-gradient(135deg, #FFC93C, #E8641C)" }}>
        {saving && <Loader2 className="animate-spin" size={18} />} Guardar cotización
      </button>
    </div>
  );
}

function QuoteDetail({ data, quote, goto }) {
  const client = data.clients.find((c) => c.id === quote.clientId);
  const { neto, discount, subtotal, iva, total } = quoteBreakdown(quote);

  const setStatus = (status) => updateQuote(quote.id, { status });
  const remove = async () => {
    if (!confirm("¿Eliminar esta cotización?")) return;
    await deleteQuote(quote.id);
    goto("list");
  };

  const exportExcel = () => {
    const rows = [];
    CATS.forEach((cat) => {
      const catItems = quote.items.filter((it) => it.cat === cat);
      if (!catItems.length) return;
      rows.push([cat.toUpperCase()]);
      rows.push(["Descripción", "Cant.", "Unidad", "Precio", "Total"]);
      catItems.forEach((it) => rows.push([it.desc, it.qty, it.unit, it.price, it.qty * it.price]));
      rows.push([]);
    });
    rows.push(["", "", "", "NETO", neto]);
    rows.push(["", "", "", "DESCUENTO", -discount]);
    rows.push(["", "", "", "SUBTOTAL", subtotal]);
    rows.push(["", "", "", "IVA (19%)", iva]);
    rows.push(["", "", "", "TOTAL", total]);
    const ws = XLSX.utils.aoa_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, `Cotizacion ${quote.number}`);
    XLSX.writeFile(wb, `Cotizacion_${quote.number}.xlsx`);
  };

  const exportPDF = () => {
    const w = window.open("", "_blank");
    w.document.write(`<html><body><h1>Cotización N° ${quote.number}</h1><p>Cliente: ${client?.name || "-"}</p><p>Total: ${fmt(total)}</p><script>window.print()</script></body></html>`);
    w.document.close();
  };

  return (
    <div className="space-y-4 pb-6">
      <div className="flex items-center gap-2">
        <button onClick={() => goto("list")}><ChevronLeft size={22} /></button>
        <h1 className="font-display font-bold text-xl">N° {quote.number}</h1>
        <div className="ml-auto flex gap-2">
          <button onClick={() => goto("detail", { id: quote.id, editing: true })} className="p-2 rounded-lg bg-white border border-line"><Pencil size={16} /></button>
          <button onClick={remove} className="p-2 rounded-lg bg-white border border-line" style={{ color: "#C62828" }}><Trash2 size={16} /></button>
        </div>
      </div>
      <Card>
        <div className="flex items-center justify-between mb-2">
          <div className="font-semibold">{client?.name || "Sin cliente"}</div>
          <StatusBadge status={quote.status} />
        </div>
      </Card>
      <Card>
        <div className="text-[11px] uppercase font-semibold mb-2 text-muted">Estado</div>
        <div className="flex flex-wrap gap-2">
          {["borrador", "enviada", "aprobada", "terreno", "terminada"].map((s) => (
            <button key={s} onClick={() => setStatus(s)} className="px-3 py-1.5 rounded-full text-xs font-semibold border border-line" style={{ background: quote.status === s ? "#1C2230" : "#FAF8F3", color: quote.status === s ? "#FFC93C" : "#8B8578" }}>{s}</button>
          ))}
        </div>
      </Card>
      <Card style={{ background: "#1C2230", border: "none" }}>
        <div className="flex justify-between"><span style={{ color: "#C9C4B8" }}>TOTAL</span><span className="font-mono font-bold text-2xl" style={{ color: "#FFC93C" }}>{fmt(total)}</span></div>
      </Card>
      <div className="grid grid-cols-2 gap-3">
        <button onClick={exportPDF} className="rounded-xl py-3 flex items-center justify-center gap-2 font-semibold bg-white border border-line"><Download size={16} /> PDF</button>
        <button onClick={exportExcel} className="rounded-xl py-3 flex items-center justify-center gap-2 font-semibold text-white bg-ink"><FileSpreadsheet size={16} /> Excel</button>
      </div>
    </div>
  );
}

/* ================= Clientes ================= */
function Clientes({ data, user, route, goto, driveToken, rootFolderId, onConnectDrive }) {
  if (route.view === "new" || (route.view === "detail" && route.editing)) {
    const existing = route.view === "detail" ? data.clients.find((c) => c.id === route.id) : null;
    return <ClientEditor user={user} client={existing} onDone={(id) => goto("detail", { id })} onCancel={() => (existing ? goto("detail", { id: existing.id }) : goto("list"))} />;
  }
  if (route.view === "detail") {
    const c = data.clients.find((cc) => cc.id === route.id);
    if (!c) return <Empty text="Cliente no encontrado." />;
    const quotes = data.quotes.filter((q) => q.clientId === c.id);
    return (
      <div className="space-y-4 pb-6">
        <div className="flex items-center gap-2">
          <button onClick={() => goto("list")}><ChevronLeft size={22} /></button>
          <h1 className="font-display font-bold text-xl">{c.name}</h1>
          <button onClick={() => goto("detail", { id: c.id, editing: true })} className="ml-auto p-2 rounded-lg bg-white border border-line"><Pencil size={16} /></button>
        </div>
        <Card>
          <div className="space-y-1 text-sm">
            {c.phone && <div className="flex items-center gap-1.5"><Phone size={13} /> {c.phone}</div>}
            {c.address && <div className="flex items-center gap-1.5"><MapPin size={13} /> {c.address}</div>}
          </div>
        </Card>
        <DriveFolderCard client={c} driveToken={driveToken} rootFolderId={rootFolderId} onConnectDrive={onConnectDrive} />
        <div>
          <div className="text-[11px] uppercase font-semibold mb-2 text-muted">Cotizaciones</div>
          <div className="space-y-2">
            {quotes.length === 0 && <Empty text="Sin cotizaciones para este cliente." />}
            {quotes.map((q) => <QuoteRow key={q.id} q={q} client={c} onClick={() => goto("detail", { id: q.id })} />)}
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h1 className="font-display font-bold text-2xl">Clientes</h1>
        <button onClick={() => goto("new")} className="rounded-full p-2.5 text-white" style={{ background: "linear-gradient(135deg, #FFC93C, #E8641C)" }}><Plus size={18} /></button>
      </div>
      {data.clients.length === 0 && <Empty text="Agrega tu primer cliente con el botón +." />}
      {data.clients.map((c) => {
        const count = data.quotes.filter((q) => q.clientId === c.id).length;
        return (
          <button key={c.id} onClick={() => goto("detail", { id: c.id })} className="w-full rounded-xl p-3 flex items-center justify-between text-left bg-white border border-line">
            <div><div className="font-semibold">{c.name}</div><div className="text-sm text-muted">{c.address || "Sin dirección"}</div></div>
            <div className="flex items-center gap-2 text-sm text-muted">{count} cot. <ChevronRight size={16} /></div>
          </button>
        );
      })}
    </div>
  );
}

function DriveFolderCard({ client, driveToken, rootFolderId, onConnectDrive }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const createFolders = async () => {
    setBusy(true);
    setError("");
    try {
      const { folderId } = await createClientFolderTree(driveToken, rootFolderId, client.name);
      await updateClient(client.id, { driveFolderId: folderId });
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <div className="text-[11px] uppercase font-semibold mb-2 text-muted">Carpeta en Google Drive</div>
      {client.driveFolderId ? (
        <a
          href={`https://drive.google.com/drive/folders/${client.driveFolderId}`}
          target="_blank"
          rel="noreferrer"
          className="text-sm font-semibold flex items-center gap-2"
          style={{ color: "#2F7A4D" }}
        >
          <Cloud size={16} /> Abrir carpeta en Drive
        </a>
      ) : !driveToken ? (
        <button onClick={onConnectDrive} className="text-sm font-semibold flex items-center gap-2" style={{ color: "#8B8578" }}>
          <CloudOff size={16} /> Conectar Drive para crear la carpeta
        </button>
      ) : (
        <button onClick={createFolders} disabled={busy} className="text-sm font-semibold flex items-center gap-2" style={{ color: "#E8641C" }}>
          {busy ? <Loader2 className="animate-spin" size={16} /> : <FolderPlus size={16} />}
          Crear carpeta y subcarpetas
        </button>
      )}
      {error && <div className="text-xs text-red-600 mt-1">{error}</div>}
    </Card>
  );
}

function ClientEditor({ user, client, onDone, onCancel }) {
  const [name, setName] = useState(client?.name || "");
  const [phone, setPhone] = useState(client?.phone || "");
  const [address, setAddress] = useState(client?.address || "");
  const [region, setRegion] = useState(client?.region || "Valparaíso");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!name.trim()) return;
    setSaving(true);
    const payload = { name, phone, address, region };
    if (client) {
      await updateClient(client.id, payload);
      onDone(client.id);
    } else {
      const ref = await createClient(payload, user.uid);
      onDone(ref.id);
    }
    setSaving(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <button onClick={onCancel}><ChevronLeft size={22} /></button>
        <h1 className="font-display font-bold text-xl">{client ? "Editar cliente" : "Nuevo cliente"}</h1>
      </div>
      <Card>
        <div className="space-y-3">
          <Field label="Nombre"><input value={name} onChange={(e) => setName(e.target.value)} className={inputCls} /></Field>
          <Field label="Teléfono"><input value={phone} onChange={(e) => setPhone(e.target.value)} className={inputCls} /></Field>
          <Field label="Dirección"><input value={address} onChange={(e) => setAddress(e.target.value)} className={inputCls} /></Field>
          <Field label="Región"><input value={region} onChange={(e) => setRegion(e.target.value)} className={inputCls} /></Field>
        </div>
      </Card>
      <button onClick={save} disabled={saving} className="w-full rounded-xl py-3 text-white font-display font-semibold text-lg flex items-center justify-center gap-2" style={{ background: "linear-gradient(135deg, #FFC93C, #E8641C)" }}>
        {saving && <Loader2 className="animate-spin" size={18} />} Guardar cliente
      </button>
    </div>
  );
}

/* ================= Terreno ================= */
function Terreno({ data, route, goto }) {
  const projects = data.quotes.filter((q) => ["aprobada", "terreno", "terminada"].includes(q.status));
  if (route.view === "detail") {
    const q = data.quotes.find((qq) => qq.id === route.id);
    if (!q) return <Empty text="Proyecto no encontrado." />;
    return <TerrenoDetail data={data} quote={q} goto={goto} />;
  }
  return (
    <div className="space-y-3">
      <h1 className="font-display font-bold text-2xl">Terreno</h1>
      {projects.length === 0 && <Empty text="Aprueba una cotización para verla aquí." />}
      {projects.map((q) => {
        const client = data.clients.find((c) => c.id === q.clientId);
        const stageIndex = q.stageIndex ?? 0;
        return (
          <button key={q.id} onClick={() => goto("detail", { id: q.id })} className="w-full rounded-xl p-3 text-left space-y-2 bg-white border border-line">
            <div className="flex items-center justify-between">
              <div className="font-semibold">{client?.name || "Sin cliente"}</div>
              <StatusBadge status={q.status} />
            </div>
            <div className="text-xs text-muted">{STAGES[stageIndex]}</div>
            <PanelStrip stageIndex={stageIndex} size="sm" />
          </button>
        );
      })}
    </div>
  );
}

function TerrenoDetail({ data, quote, goto }) {
  const client = data.clients.find((c) => c.id === quote.clientId);
  const [note, setNote] = useState("");
  const stageIndex = quote.stageIndex ?? 0;
  const log = quote.log || [];

  const advance = async (dir) => {
    const newIndex = Math.max(0, Math.min(STAGES.length - 1, stageIndex + dir));
    const status = newIndex === STAGES.length - 1 ? "terminada" : "terreno";
    await updateQuote(quote.id, { stageIndex: newIndex, status });
  };

  const addNote = async () => {
    if (!note.trim()) return;
    const entry = { id: uid(), text: note, stage: STAGES[stageIndex], date: todayISO() };
    await updateQuote(quote.id, { log: [entry, ...log] });
    setNote("");
  };

  return (
    <div className="space-y-4 pb-6">
      <div className="flex items-center gap-2">
        <button onClick={() => goto("list")}><ChevronLeft size={22} /></button>
        <h1 className="font-display font-bold text-xl">{client?.name || "Proyecto"}</h1>
      </div>
      <Card>
        <div className="text-[11px] uppercase font-semibold mb-2 text-muted">Etapa actual: {STAGES[stageIndex]}</div>
        <PanelStrip stageIndex={stageIndex} />
        <div className="flex gap-2 mt-3">
          <button onClick={() => advance(-1)} disabled={stageIndex === 0} className="flex-1 rounded-lg py-2 text-sm font-semibold disabled:opacity-40 bg-paper border border-line">Retroceder</button>
          <button onClick={() => advance(1)} disabled={stageIndex === STAGES.length - 1} className="flex-1 rounded-lg py-2 text-sm font-semibold text-white disabled:opacity-40" style={{ background: "linear-gradient(135deg, #FFC93C, #E8641C)" }}>Avanzar etapa</button>
        </div>
      </Card>
      <Card>
        <div className="text-[11px] uppercase font-semibold mb-2 text-muted">Agregar nota de avance</div>
        <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="Ej: se instalaron 16 paneles…" className={inputCls} />
        <button onClick={addNote} className="w-full mt-2 rounded-lg py-2 text-sm font-semibold text-white bg-ink">Guardar nota</button>
      </Card>
      <div>
        <div className="text-[11px] uppercase font-semibold mb-2 text-muted">Historial</div>
        <div className="space-y-2">
          {log.length === 0 && <Empty text="Sin notas registradas aún." />}
          {log.map((l) => (
            <Card key={l.id}>
              <div className="flex items-center justify-between mb-1"><span className="text-xs font-semibold" style={{ color: "#E8641C" }}>{l.stage}</span><span className="text-xs text-muted">{l.date}</span></div>
              <div className="text-sm">{l.text}</div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
