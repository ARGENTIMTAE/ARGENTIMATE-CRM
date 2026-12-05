/* Sugiere la respuesta de un chat de la Bandeja con IA (Netlify AI Gateway: no hace falta clave propia).
   Solo responde a usuarios logueados en ARGENTIMATE OS: verifica el token de Firebase. */
import Anthropic from "@anthropic-ai/sdk";

const FIREBASE_KEY = "AIzaSyDjzrV01T1CjgaRxLZRiwWZl8BRY2M7Qys";
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "Content-Type, Authorization", "Access-Control-Allow-Methods": "POST, OPTIONS" };

async function usuario(req) {
  const tok = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!tok) return null;
  const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${FIREBASE_KEY}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ idToken: tok }) });
  if (!r.ok) return null;
  const j = await r.json();
  return j.users?.[0]?.email || null;
}

export default async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "POST") return Response.json({ error: "Usar POST" }, { status: 405, headers: CORS });
  if (!(await usuario(req))) return Response.json({ error: "Sin sesión" }, { status: 401, headers: CORS });
  const b = await req.json().catch(() => null);
  if (!b) return Response.json({ error: "Pedido inválido" }, { status: 400, headers: CORS });
  const charla = (b.mensajes?.length ? b.mensajes : [{ de: b.ultimoDe || "cliente", t: b.ultimo || "" }])
    .slice(-25).map(m => `${m.de === "nosotros" ? "ARGENTIMATE" : "CLIENTE"}: ${String(m.t).slice(0, 800)}`).join("\n");
  const sistema = `Sos parte del equipo de Argentimate y respondés chats de clientes como lo haría una persona del equipo.
Escribí SOLO el texto del mensaje a enviar, listo para pegar, sin comillas ni explicaciones.
Seguí esta guía al pie de la letra (tono, precios, links y reglas):

${String(b.guia || "").slice(0, 12000)}

CATÁLOGO ACTUAL (precios reales de la app; si un precio no está acá ni en la guía, no lo inventes: decí que lo confirmás enseguida):
${String(b.catalogo || "").slice(0, 20000)}`;
  const pedido = `Canal: ${b.canal}${b.producto ? `\nPublicación consultada: ${b.producto}` : ""}\nCliente: ${b.nombre || ""}\n\nCharla (la más reciente al final):\n${charla}\n\nEscribí la próxima respuesta de ARGENTIMATE.`;
  try {
    const ai = new Anthropic();
    const r = await ai.messages.create({ model: "claude-sonnet-5-5", max_tokens: 600, system: sistema, messages: [{ role: "user", content: pedido }] });
    const texto = r.content.filter(c => c.type === "text").map(c => c.text).join("").trim();
    return Response.json({ texto }, { headers: CORS });
  } catch (e) {
    return Response.json({ error: String(e.message || e) }, { status: 500, headers: CORS });
  }
};

export const config = { path: "/api/bandeja-ia" };
