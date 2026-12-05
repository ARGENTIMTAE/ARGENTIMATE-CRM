/* Argentimate Conector: lee la lista de chats y el chat abierto. Nunca hace clic, nunca escribe, nunca envía. */
(function () {
  "use strict";
  const H = location.hostname;
  const CANAL = H.includes("whatsapp") ? "whatsapp" : H.includes("instagram") ? "instagram" : "marketplace";
  const N = s => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();
  const clave = (nombre, producto) => CANAL + "|" + N(nombre) + "|" + N(producto);
  const HORA = /^(\d{1,2}:\d{2}|ayer|hoy|lun|mar|mi[eé]|jue|vie|s[aá]b|dom|lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo|\d{1,2}\/\d{1,2}\/\d{2,4}|\d+\s?(sem|d|h|min|a)|ahora)\.?$/i;
  const NUESTRO = /wa\.me\/message\/M6KI|argentimate\.com|3415964302|valores en transferencia|mandanos|te envio|te paso/i;
  const AVISO_FB = /Si te vas a reunir|consejos de seguridad|Ahora pod[eé]is calificaros/i;

  /* ---------- Marketplace (Facebook) ---------- */
  function fbFilas() {
    if (!/marketplace|messages/.test(location.pathname)) return [];
    const out = [];
    const botones = [...document.querySelectorAll('[role="button"],[role="link"]')].filter(b => {
      const l = (b.innerText || "").split("\n").map(x => x.trim()).filter(Boolean);
      return l.length >= 2 && l.length <= 8 && l.some(x => /^·\s/.test(x));
    });
    for (const b of botones) {
      const crudo = b.innerText.split("\n").map(x => x.trim()).filter(Boolean);
      const marcaNoLeido = crudo.some(x => /^No le[ií]dos?$|^Unread$/.test(x));
      const l = crudo.filter(x => !/^No le[ií]dos?$|^Unread$/.test(x));
      const iP = l.findIndex(x => /^·\s/.test(x));
      if (iP < 1 || /^·\s*En un radio/.test(l[iP])) continue;
      const nombre = l.slice(0, iP).join(" ").replace(/\s*·\s*$/, "");
      const producto = l[iP].replace(/^·\s*/, "");
      let caja = b, noLeido = false;
      for (let i = 0; i < 5 && caja.parentElement; i++) {
        const p = caja.parentElement;
        if ([...p.querySelectorAll('[role="button"],[role="link"]')].filter(x => botones.includes(x)).length > 1) break;
        caja = p;
      }
      const todo = caja.innerText.split("\n").map(x => x.trim()).filter(Boolean);
      if (todo.length > 10) continue;
      noLeido = marcaNoLeido || todo.includes("No leídos") || todo.includes("No leído") || todo.includes("Unread");
      const resto = todo.filter(x => x !== nombre && !/^·\s/.test(x) && x !== producto && !HORA.test(x) && !/^No le[ií]dos?$/.test(x) && x !== "·");
      let ultimo = resto[0] || "";
      let ultimoDe;
      if (!ultimo || AVISO_FB.test(ultimo)) { ultimo = AVISO_FB.test(ultimo) && /calificaros/i.test(ultimo) ? "(Venta cerrada: pueden calificarse)" : "Hola. ¿Sigue estando disponible?"; ultimoDe = /calificaros/i.test(resto[0] || "") ? "nosotros" : "cliente"; }
      else if (/^(Has enviado|Tú:|Vos:)/.test(ultimo)) { ultimoDe = "nosotros"; ultimo = ultimo.replace(/^(Tú|Vos):\s*/, ""); }
      else if (noLeido) ultimoDe = "cliente";
      else ultimoDe = NUESTRO.test(ultimo) ? "nosotros" : "cliente";
      const hora = todo.find(x => HORA.test(x)) || "";
      if (nombre) out.push({ k: clave(nombre, producto), nombre, producto, ultimo, ultimoDe, noLeido, hora });
    }
    return out;
  }
  function fbHilo() {
    const box = [...document.querySelectorAll('[aria-label^="Mensajes de la conversación llamada "],[aria-label^="Messages in conversation titled "]')].pop();
    if (!box) return null;
    const titulo = box.getAttribute("aria-label").replace(/^Mensajes de la conversación llamada |^Messages in conversation titled /, "");
    const [nombre, ...prod] = titulo.split(" · ");
    const re = /^(?:Escribir, )?Mensaje enviado a las (.+?) por (.+?): ([\s\S]*)$/;
    const vistos = new Set(), mensajes = [];
    box.querySelectorAll("*").forEach(el => {
      if (el.children.length > 3) return;
      const t = (el.textContent || "").trim();
      if (!/^(Escribir, )?Mensaje enviado a las /.test(t) || vistos.has(t)) return;
      if ([...el.children].some(c => (c.textContent || "").trim() === t)) return;
      vistos.add(t);
      const m = t.match(re); if (!m) return;
      let texto = m[3].trim();
      if (AVISO_FB.test(texto) || /ha iniciado este chat/.test(texto)) return;
      if (/^Un contenido enriquecido adjunto|^Una imagen adjunta|^Has enviado una foto/.test(texto)) texto = "[foto o adjunto]";
      mensajes.push({ de: /^(Tú|Tu|You)$/.test(m[2]) ? "nosotros" : "cliente", t: texto.slice(0, 1500), h: m[1] });
    });
    return mensajes.length ? { k: clave(nombre, prod.join(" · ")), nombre, producto: prod.join(" · "), mensajes } : null;
  }

  /* ---------- WhatsApp Web ---------- */
  function waFilas() {
    const side = document.querySelector("#pane-side"); if (!side) return [];
    let filas = [...side.querySelectorAll('[role="row"]')];
    if (!filas.length) filas = [...side.querySelectorAll('[role="listitem"]')];
    const out = [];
    for (const r of filas) {
      const l = r.innerText.split("\n").map(x => x.trim()).filter(Boolean);
      if (l.includes(":")) continue; // grupo (muestra quién escribió)
      if (r.querySelector('[data-icon="default-group"],[data-icon="default-group-refreshed"]')) continue;
      const nombre = r.querySelector("span[title]")?.getAttribute("title") || l.find(x => x.length > 1) || "";
      if (!nombre) continue;
      const iN = l.indexOf(nombre);
      const resto = l.slice(iN + 1).filter(x => !HORA.test(x) && !/^\d+$/.test(x));
      let ultimo = resto[0] || "";
      const nuestro = !!r.querySelector('[data-testid="last-msg-status"] svg') || !!r.querySelector('[data-icon^="msg-dblcheck"],[data-icon^="msg-check"],[data-icon="msg-time"],[data-icon^="status-dblcheck"],[data-icon^="status-check"]') || /^Tú:/.test(ultimo);
      ultimo = ultimo.replace(/^Tú:\s*/, "");
      const noLeido = !!r.querySelector('[aria-label*="no leído"],[aria-label*="unread"]');
      const tel = /^\+?[\d\s()-]{8,}$/.test(nombre) ? nombre.replace(/\D/g, "") : "";
      out.push({ k: clave(nombre, ""), nombre, producto: "", ultimo, ultimoDe: nuestro && !noLeido ? "nosotros" : "cliente", noLeido, hora: l.find(x => HORA.test(x)) || "", tel });
    }
    return out;
  }
  function waHilo() {
    const main = document.querySelector("#main"); if (!main) return null;
    const nombre = (main.querySelector('header span[dir="auto"]')?.innerText || main.querySelector("header span[title]")?.getAttribute("title") || "").trim();
    if (!nombre || /haz clic/i.test(nombre)) return null;
    const mensajes = [...main.querySelectorAll("[data-pre-plain-text]")].map(el => {
      const pre = el.getAttribute("data-pre-plain-text") || "";
      const h = (pre.match(/\[([^\]]+)\]/) || [])[1] || "";
      const quien = (pre.match(/\]\s*([^:]+):\s*$/) || [])[1] || "";
      const nuestro = !!el.closest(".message-out") || /argentimate/i.test(quien) || (quien && N(quien) !== N(nombre) && !/^\+?[\d\s()-]+$/.test(quien));
      return { de: nuestro ? "nosotros" : "cliente", t: (el.innerText || "").trim().slice(0, 1500), h };
    }).filter(m => m.t);
    const tel = /^\+?[\d\s()-]{8,}$/.test(nombre) ? nombre.replace(/\D/g, "") : "";
    return mensajes.length ? { k: clave(nombre, ""), nombre, producto: "", mensajes, tel } : null;
  }

  /* ---------- Instagram ---------- */
  function igFilas() {
    if (!location.pathname.startsWith("/direct")) return [];
    const out = [];
    for (const r of document.querySelectorAll('div[role="button"][tabindex="0"], a[href^="/direct/t/"]')) {
      const l = (r.innerText || "").split("\n").map(x => x.trim()).filter(Boolean);
      if (l.length < 2 || l.length > 6) continue;
      const iDot = l.indexOf("·");
      if (iDot < 0 && !l.some(x => /^Tú:/.test(x))) continue;
      const nombre = l[0];
      let ultimo = l[1] === "·" ? "" : l[1];
      const nuestro = /^(Tú:|Has enviado|Enviado)/.test(ultimo);
      ultimo = ultimo.replace(/^Tú:\s*/, "");
      let noLeido = false;
      const sp = [...r.querySelectorAll("span")].find(s => (s.innerText || "").trim() === l[1]);
      if (sp && +getComputedStyle(sp).fontWeight >= 600 && !nuestro) noLeido = true;
      out.push({ k: clave(nombre, ""), nombre, producto: "", ultimo, ultimoDe: nuestro ? "nosotros" : "cliente", noLeido, hora: iDot >= 0 ? (l[iDot + 1] || "") : "" });
    }
    return out;
  }
  function igHilo() {
    if (!location.pathname.startsWith("/direct/t/")) return null;
    const main = document.querySelector('[role="main"]'); if (!main) return null;
    const head = main.querySelector('a[role="link"] span, h2, header span');
    const nombre = (head?.innerText || "").trim(); if (!nombre) return null;
    const grid = main.querySelector('[role="grid"]') || main;
    const caja = grid.getBoundingClientRect(), mitad = caja.left + caja.width / 2;
    const vistos = new Set(), mensajes = [];
    grid.querySelectorAll('div[dir="auto"]').forEach(el => {
      const t = (el.innerText || "").trim();
      if (!t || el.querySelector('div[dir="auto"]') || vistos.has(t)) return;
      vistos.add(t);
      const b = el.getBoundingClientRect();
      mensajes.push({ de: b.left + b.width / 2 > mitad ? "nosotros" : "cliente", t: t.slice(0, 1500) });
    });
    return mensajes.length ? { k: clave(nombre, ""), nombre, producto: "", mensajes } : null;
  }

  const LEER = { marketplace: [fbFilas, fbHilo], whatsapp: [waFilas, waHilo], instagram: [igFilas, igHilo] }[CANAL];
  let ultimoEnvio = "";
  function leer() {
    try {
      const chats = LEER[0]().slice(0, 80), hilo = LEER[1]();
      const paquete = JSON.stringify({ chats, hilo });
      if (paquete === ultimoEnvio) return;
      ultimoEnvio = paquete;
      chrome.runtime.sendMessage({ tipo: "chats", canal: CANAL, chats, hilo, link: location.href.split("?")[0] }).catch(() => {});
    } catch (e) { console.warn("[Argentimate Conector]", e); }
  }
  let t = null;
  new MutationObserver(() => { clearTimeout(t); t = setTimeout(leer, 2500); }).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
  setInterval(leer, 20000);
  setTimeout(leer, 4000);
})();
