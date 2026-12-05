const v = document.getElementById("v");
const CAN = { marketplace: "Marketplace", whatsapp: "WhatsApp", instagram: "Instagram" };
const hace = ms => { if (!ms) return "todavía no"; const m = Math.round((Date.now() - ms) / 60000); return m < 1 ? "recién" : m < 60 ? `hace ${m} min` : `hace ${Math.round(m / 60)} h`; };
async function pintar() {
  const { email, refresh, sync = {}, error } = await chrome.storage.local.get(["email", "refresh", "sync", "error"]);
  if (!refresh) {
    v.innerHTML = `<p>Entrá con tu usuario de ARGENTIMATE OS. La contraseña no se guarda.</p>
      <form id="f"><label>Email<input id="e" type="email" value="${email || ""}" required></label>
      <label>Contraseña<input id="p" type="password" required></label>
      <button>Entrar</button><div class="er" id="x">${error || ""}</div></form>`;
    document.getElementById("f").onsubmit = ev => {
      ev.preventDefault(); document.getElementById("x").textContent = "Entrando…";
      chrome.runtime.sendMessage({ tipo: "ingresar", email: document.getElementById("e").value.trim(), password: document.getElementById("p").value }, r => {
        if (r && r.ok) pintar(); else document.getElementById("x").textContent = (r && r.error) || "No se pudo entrar.";
      });
    };
    return;
  }
  v.innerHTML = `<p>Conectado como <b>${email}</b>. Solo lee chats: nunca envía mensajes.</p>
    <ul>${Object.keys(CAN).map(k => `<li>${CAN[k]}: ${hace(sync[k])}</li>`).join("")}</ul>
    <p>Dejá abiertas en esta compu las pestañas de Marketplace (facebook.com/marketplace/inbox), WhatsApp Web e Instagram (mensajes).</p>
    <div class="er">${error || ""}</div><button class="sec" id="s">Cerrar sesión</button>`;
  document.getElementById("s").onclick = () => chrome.runtime.sendMessage({ tipo: "salir" }, pintar);
}
pintar();
