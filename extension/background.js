/* Argentimate Conector: guarda en Firebase (colección "bandeja") lo que leen las pestañas.
   La contraseña no se guarda: solo el token de sesión que da Firebase. */
const API_KEY = "AIzaSyDjzrV01T1CjgaRxLZRiwWZl8BRY2M7Qys";
const PROYECTO = "argentimate-os";
const BASE = `https://firestore.googleapis.com/v1/projects/${PROYECTO}/databases/(default)/documents`;
let token = null, tokenVence = 0;
const firmas = new Map();

async function guardar(o) { await chrome.storage.local.set(o); }
async function leerSt(k) { return (await chrome.storage.local.get(k))[k]; }

async function ingresar(email, password) {
  const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, returnSecureToken: true })
  });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error?.message || "No se pudo entrar");
  token = j.idToken; tokenVence = Date.now() + (+j.expiresIn - 120) * 1000;
  await guardar({ refresh: j.refreshToken, email: j.email, error: "" });
  return j.email;
}
async function idToken() {
  if (token && Date.now() < tokenVence) return token;
  const refresh = await leerSt("refresh");
  if (!refresh) throw new Error("sin_sesion");
  const r = await fetch(`https://securetoken.googleapis.com/v1/token?key=${API_KEY}`, {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: "grant_type=refresh_token&refresh_token=" + encodeURIComponent(refresh)
  });
  const j = await r.json();
  if (!r.ok) { await guardar({ refresh: "", error: "La sesión venció. Volvé a entrar." }); throw new Error("sin_sesion"); }
  token = j.id_token; tokenVence = Date.now() + (+j.expires_in - 120) * 1000;
  if (j.refresh_token) await guardar({ refresh: j.refresh_token });
  return token;
}

function valor(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === "boolean") return { booleanValue: v };
  if (typeof v === "number") return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(valor) } };
  if (typeof v === "object") return { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, valor(x)])) } };
  return { stringValue: String(v) };
}
async function escribir(ruta, datos) {
  const t = await idToken();
  const mask = Object.keys(datos).map(k => "updateMask.fieldPaths=" + encodeURIComponent(k)).join("&");
  const r = await fetch(`${BASE}/${ruta}?${mask}`, {
    method: "PATCH", headers: { "Content-Type": "application/json", Authorization: "Bearer " + t },
    body: JSON.stringify({ fields: Object.fromEntries(Object.entries(datos).map(([k, v]) => [k, valor(v)])) })
  });
  if (!r.ok) {
    const j = await r.json().catch(() => ({}));
    const msg = r.status === 403 ? "Firebase no deja escribir en \"bandeja\": hay que habilitarla en las reglas (ver LEEME)." : (j.error?.message || ("Error " + r.status));
    await guardar({ error: msg }); throw new Error(msg);
  }
}

function hash(s) { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return h.toString(36); }
function idDoc(k) {
  const [canal, nombre] = k.split("|");
  return canal + "_" + (nombre || "chat").replace(/[^a-z0-9]+/g, "-").slice(0, 40) + "_" + hash(k);
}

async function procesar(m) {
  if (!(await leerSt("refresh"))) return;
  const ahora = Date.now();
  let cambios = 0;
  for (const c of m.chats || []) {
    const id = idDoc(c.k), f = hash([c.nombre, c.producto, c.ultimo, c.ultimoDe, c.noLeido].join("|"));
    if (firmas.get(id) === f) continue;
    const previo = firmas.get(id + ":u");
    const d = { canal: m.canal, nombre: c.nombre, producto: c.producto || "", ultimo: c.ultimo || "", ultimoDe: c.ultimoDe, noLeido: !!c.noLeido, hora: c.hora || "", visto: ahora };
    if (c.tel) d.tel = c.tel;
    if (m.canal !== "whatsapp") d.link = m.canal === "marketplace" ? "https://www.facebook.com/marketplace/inbox" : "https://www.instagram.com/direct/inbox/";
    if (previo !== c.ultimo) d.actualizado = ahora;
    await escribir("bandeja/" + id, d);
    firmas.set(id, f); firmas.set(id + ":u", c.ultimo);
    cambios++;
  }
  if (m.hilo) {
    const id = idDoc(m.hilo.k), msgs = m.hilo.mensajes.slice(-40), f = hash(JSON.stringify(msgs));
    if (firmas.get(id + ":h") !== f) {
      const last = msgs[msgs.length - 1];
      const d = { canal: m.canal, nombre: m.hilo.nombre, producto: m.hilo.producto || "", mensajes: msgs, ultimo: last.t, ultimoDe: last.de, visto: ahora };
      if (m.hilo.tel) d.tel = m.hilo.tel;
      if (firmas.get(id + ":u") !== last.t) d.actualizado = ahora;
      if (m.canal === "whatsapp" || m.canal === "instagram") d.noLeido = false;
      await escribir("bandeja/" + id, d);
      firmas.set(id + ":h", f); firmas.set(id + ":u", last.t);
      cambios++;
    }
  }
  const ultSync = (await leerSt("sync")) || {};
  if (cambios || !ultSync[m.canal] || ahora - ultSync[m.canal] > 5 * 60000) {
    await escribir("config/bandeja", { ["sync_" + m.canal]: ahora });
    ultSync[m.canal] = ahora; await guardar({ sync: ultSync, error: "" });
  }
}

let cola = Promise.resolve();
chrome.runtime.onMessage.addListener((m, _s, responder) => {
  if (m.tipo === "chats") { cola = cola.then(() => procesar(m)).catch(e => console.warn(e)); return false; }
  if (m.tipo === "ingresar") { ingresar(m.email, m.password).then(e => responder({ ok: true, email: e }), e => responder({ ok: false, error: traducir(e.message) })); return true; }
  if (m.tipo === "salir") { token = null; guardar({ refresh: "", email: "" }).then(() => responder({ ok: true })); return true; }
  return false;
});
function traducir(c) {
  if (/INVALID_LOGIN|INVALID_PASSWORD|EMAIL_NOT_FOUND|INVALID_EMAIL/.test(c)) return "Email o contraseña incorrectos.";
  if (/TOO_MANY/.test(c)) return "Muchos intentos. Esperá unos minutos.";
  return c;
}
