/* ---------- Bandeja unificada: Marketplace + WhatsApp + Instagram ----------
   Los chats los sube la extensión "Argentimate Conector" desde Chrome (colección "bandeja").
   La app NO envía mensajes: arma la respuesta sugerida, vos la revisás, la copiás y la mandás.
   Sugerencias: si está la función de IA (config/bandeja.iaUrl) usa IA; si no, reglas de la guía. */
(function(){
"use strict";
const CANALES={marketplace:{n:"Marketplace",c:"#1877f2",abrir:"https://www.facebook.com/marketplace/inbox"},whatsapp:{n:"WhatsApp",c:"#1d9e57",abrir:"https://web.whatsapp.com"},instagram:{n:"Instagram",c:"#c13584",abrir:"https://www.instagram.com/direct/inbox/"}};
const WA_LINK="https://wa.me/message/M6KICGDWZAUBD1";
const GUIA_BASE=`QUIÉNES SOMOS
Argentimate: mates, bombillas, termos, yerberas y regalos empresariales con grabado láser. Rosario. Web: argentimate.com. WhatsApp: 3415964302 (link directo ${WA_LINK}).

CÓMO HABLAMOS
- Voseo, cálido y corto, como en un chat: "Holaa, buenas tardes! Como estas?", "Sii!", "Dale perfecto", "Buenisimo".
- Mensajes cortos, de a uno o dos. Emojis con moderación (🧉💙👇🏻).
- Siempre terminar con una pregunta o un paso claro (qué club buscás, cuántas unidades, te paso el link).
- Nunca inventar precios ni stock. Si no está en la guía o en el catálogo, decir que lo confirmamos enseguida.

MARKETPLACE
- Las publicaciones están a $1 porque los precios cambian: no confirmar $1. Pasar el precio real o derivar.
- A "¿Sigue disponible?" responder: "Hola Si! tenemos muchos modelos disponibles, mandanos un mensajito por aca para pasarte todos nuestros modelos con sus precios 👇🏻 ${WA_LINK}"
- Derivar a WhatsApp (3415964302) y mandar el link del producto en argentimate.com.

PRECIOS FRECUENTES (en transferencia)
- Mates imperiales de clubes:
  Imperial de madera con virola de acero y aplique $26.000
  Imperial de calabaza con virola de acero inoxidable y aplique de bronce $33.350
  Imperial de calabaza con virola de alpaca y aplique de bronce $35.000
  Imperial de calabaza Premium (virola de alpaca, aplique de bronce, refuerzo de alpaca y patitas de bronce) $60.000
- Torpedo premium forrado en cuero repujado: $86.665 con tarjeta (hasta 3 cuotas sin interés), $64.998,75 en transferencia.

PAGOS Y DESCUENTOS
- Transferencia: 25% de descuento sobre el precio con tarjeta. Tarjeta: hasta 3 cuotas sin interés.
- Primera compra en la web: código BIENVENIDA5 (5% más, acumulable).
- Pedidos con grabado: se confirma con una seña del 50% y el resto cuando lo recibís.

GRABADO
- Dos opciones: nos decís con tus palabras qué querés grabar, o lo diseñás en la web (elegís "con grabado" y aparece el botón "diseñar mi grabado").
- En fechas de mucha demanda los grabados demoran de 3 a 5 días hábiles.

ENTREGAS
- Punto de retiro: Corrientes 988, Rosario (es un edificio). Pedir que avisen cuando estén abajo.
- Hacemos envíos (consultar costo según destino).

EMPRESAS
- Mandar el catálogo empresarial y el link https://www.argentimate.com/regalos-empresariales. Preguntar cantidad de unidades y fecha.

LINKS ÚTILES
- Todos los productos: https://www.argentimate.com/productos
- Mates: https://www.argentimate.com/mates
- Fútbol: https://www.argentimate.com/lleva-tu-pasion-futbolera
- Colección Premium: https://www.argentimate.com/coleccion-premium
- Regalos empresariales: https://www.argentimate.com/regalos-empresariales`;

let chats=[], cfg={}, unsub=null, unsubCfg=null, vista="Pendientes", canalF="Todos", abierto=null, q="", borrador={}, cargando={};
const yo=()=>{try{return firebase.auth().currentUser?.email||""}catch(_){return ""}};
const elV=()=>document.getElementById("v-bandeja");
const ts=v=>v?.toMillis?v.toMillis():(+v||0);
const hace=ms=>{if(!ms)return "";const m=Math.round((Date.now()-ms)/60000);if(m<1)return "recién";if(m<60)return m+" min";const h=Math.round(m/60);if(h<24)return h+" h";return Math.round(h/24)+" d"};
const firma=c=>String(c.ultimo||"")+"|"+(c.ultimoDe||"");
const pendiente=c=>c.estado!=="archivado"&&c.respondidoFirma!==firma(c)&&(c.noLeido||c.ultimoDe==="cliente");

function conectar(){
  if(unsub||!db)return;
  unsub=true;
  unsub=db.collection("bandeja").onSnapshot(s=>{chats=s.docs.map(d=>({id:d.id,...d.data()}));actualizarBadge();if(tab==="bandeja")pintar()},e=>{console.error(e);const v=elV();if(v&&tab==="bandeja")v.innerHTML=`<div class="card"><h2>No pude leer la bandeja</h2><div class="hint">${e.code==="permission-denied"?"Las reglas de Firebase no dejan leer la colección \"bandeja\". Hay que habilitarla (ver LEEME-BANDEJA).":"Revisá la conexión."}</div></div>`});
  unsubCfg=db.doc("config/bandeja").onSnapshot(s=>{cfg=(s.exists&&s.data())||{};if(tab==="bandeja"&&!editando())pintar()},()=>{});
}
function editando(){const v=elV();return v&&v.contains(document.activeElement)&&document.activeElement.matches("input,textarea,select")}
function actualizarBadge(){const n=chats.filter(pendiente).length;document.querySelectorAll('nav.tabs button[data-tab="bandeja"] .bbadge').forEach(b=>{b.textContent=n>99?"99+":n;b.hidden=!n})}
const guia=()=>cfg.guia||GUIA_BASE;

/* ---------- sugerencias ---------- */
const N=s=>String(s||"").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"");
function prodsPara(texto){
  const t=N(texto),w=t.split(/[^a-z0-9ñ]+/).filter(x=>x.length>3);
  const tipos=["torpedo","camionero","imperial","termo","bombill","yerber","azucarer","matera","almohad","botella","vaso","set","kit","combo"];
  const tipo=tipos.find(x=>t.includes(x));
  return (typeof productos!=="undefined"?productos:[]).filter(p=>!tipo||N(p.nombre).includes(tipo)).map(p=>{const n=N(p.nombre);return {p,s:w.filter(x=>n.includes(x)).length}}).filter(x=>x.s>=2).sort((a,b)=>b.s-a.s).slice(0,3).map(x=>x.p);
}
const precioTxt=p=>{try{return `${p.nombre}: ${money(transfP(p))} en transferencia${p.precio?` (${money(p.precio)} con tarjeta)`:""}`}catch(_){return p.nombre}};
function reglas(c){
  const ms=c.mensajes||[];let i=ms.length;while(i>0&&ms[i-1].de==="cliente")i--;
  const ult=(ms.length?ms.slice(i).map(m=>m.t).join(" "):"")||c.ultimo||"";
  const t=N(ult), yaHablamos=ms.some(m=>m.de==="nosotros")||c.ultimoDe==="nosotros";
  const saludo=/hola|buen/.test(t)&&!yaHablamos?"Holaa, como estas? ":"";
  const ps=prodsPara(ult).length?prodsPara(ult):prodsPara(c.producto||"");
  const precios=ps.length?"\n\n"+ps.map(precioTxt).join("\n"):"";
  if(c.canal==="marketplace"&&(/disponible/.test(t)||!t))return `Hola Si! tenemos muchos modelos disponibles, mandanos un mensajito por aca para pasarte todos nuestros modelos con sus precios 👇🏻 ${WA_LINK}`;
  if(t.length<40&&/^(muchas )?gracias|^dale|^ok|^genial|^perfecto|^buenisimo|^jaja|^listo|^joya|^bueno/.test(t)&&!/\?/.test(t))return `Dale! Cualquier cosa nos escribís, estamos para ayudarte 🧉`;
  if(/empresa|corporativ|logo|unidades|por mayor|mayorista/.test(t))return `${saludo}Sii! Hacemos regalos empresariales personalizados con grabado láser. Te paso nuestro catálogo y el link: https://www.argentimate.com/regalos-empresariales\n\n¿Cuántas unidades estarías buscando y para qué fecha?`;
  if(/grab|personaliz/.test(t))return `${saludo}Sii! Para personalizar tenés dos opciones: nos decís con tus palabras lo que querés grabarle, o lo diseñás vos en la web (elegís "con grabado" y abajo aparece el botón "diseñar mi grabado"). Como prefieras!${precios}`;
  if(/retir|donde estan|direccion|ubicad|pasar a buscar/.test(t))return `Nuestro punto de retiro es en Corrientes 988, Rosario (es un edificio). Avisanos cuando estés por pasar así bajamos 🧉`;
  if(/envio|envian|mandan a|correo|llega a/.test(t))return `${saludo}Sii, hacemos envíos! Pasame tu ciudad o código postal y te digo el costo 🧉`;
  if(/pago|transfer|cuotas|tarjeta|alias|cbu/.test(t))return `En transferencia tenés un 25% de descuento, y con tarjeta hasta 3 cuotas sin interés. Si es tu primera compra en la web, con el código BIENVENIDA5 tenés un 5% más. ¿Cómo preferís abonar?`;
  if(/boca|river|central|newell|club|futbol|racing|independiente|san lorenzo/.test(t))return `${saludo}Sii! Tenemos muchos modelos de clubes. ¿De qué club buscabas?\n\nImperial de madera con virola de acero y aplique $26.000\nImperial de calabaza con virola de acero inoxidable y aplique de bronce $33.350\nImperial de calabaza con virola de alpaca y aplique de bronce $35.000\nImperial de calabaza Premium $60.000\n\nValores en transferencia.`;
  if(ps.length)return `${saludo}Sii! Te paso los valores:${precios}\n\n¿Querés que te mande fotos o el link para verlo?`;
  if(c.canal==="marketplace")return `Hola Si! tenemos muchos modelos disponibles, mandanos un mensajito por aca para pasarte todos nuestros modelos con sus precios 👇🏻 ${WA_LINK}`;
  return `${saludo||"Holaa! "}Contame qué estás buscando así te ayudo. Te paso todos nuestros productos: https://www.argentimate.com/productos 🧉`;
}
async function sugerir(c){
  cargando[c.id]=true;pintar();
  let txt="",fuente="reglas";
  if(cfg.iaUrl){
    try{
      const tok=await firebase.auth().currentUser.getIdToken();
      const cat=(typeof productos!=="undefined"?productos:[]).filter(p=>p.nombre).slice(0,250).map(precioTxt).join("\n");
      const r=await fetch(cfg.iaUrl,{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+tok},body:JSON.stringify({guia:guia(),catalogo:cat,canal:c.canal,nombre:c.nombre,producto:c.producto||"",mensajes:(c.mensajes||[]).slice(-25),ultimo:c.ultimo||"",ultimoDe:c.ultimoDe||""})});
      const j=await r.json();if(r.ok&&j.texto){txt=j.texto;fuente="ia"}
    }catch(e){console.warn("IA",e)}
  }
  if(!txt)txt=reglas(c);
  borrador[c.id]=txt;cargando[c.id]=false;
  try{await db.doc("bandeja/"+c.id).update({sugerencia:txt,sugerenciaFuente:fuente,sugeridoEn:Date.now()})}catch(_){}
  pintar();
}

/* ---------- vista ---------- */
function lista(){
  let l=chats.filter(c=>canalF==="Todos"||c.canal===canalF);
  if(vista==="Pendientes")l=l.filter(pendiente);
  else if(vista==="Archivados")l=l.filter(c=>c.estado==="archivado");
  else l=l.filter(c=>c.estado!=="archivado");
  if(q){const s=N(q);l=l.filter(c=>N(c.nombre+" "+c.producto+" "+c.ultimo).includes(s))}
  return l.sort((a,b)=>ts(b.actualizado)-ts(a.actualizado));
}
function pintarLista(){
  const l=lista(),ult=Object.keys(CANALES).map(k=>{const v=ts(cfg["sync_"+k]);return `<span class="pill" style="color:${CANALES[k].c}">${CANALES[k].n}: ${v?"hace "+hace(v):"sin conectar"}</span>`}).join(" ");
  return `<div class="chips">${["Pendientes","Todos","Archivados","Guía del bot"].map(v=>`<button class="chip" data-bv="${v}" aria-pressed="${vista===v}">${v}${v==="Pendientes"?` (${chats.filter(pendiente).length})`:""}</button>`).join("")}</div>
  <div class="chips">${["Todos",...Object.keys(CANALES)].map(k=>`<button class="chip" data-bc="${k}" aria-pressed="${canalF===k}">${k==="Todos"?"Todos los canales":CANALES[k].n}</button>`).join("")}</div>
  <label class="f">Buscar<input id="bQ" value="${esc(q)}" placeholder="Nombre, producto o mensaje"></label>
  <div class="row">${ult}</div>
  ${l.length?`<div class="list">${l.slice(0,200).map(c=>`<div class="li" role="button" tabindex="0" data-bo="${esc(c.id)}"><div class="m"><b><span style="color:${CANALES[c.canal]?.c||"inherit"}">●</span> ${esc(c.nombre||"Sin nombre")}${c.producto?` <small>· ${esc(c.producto)}</small>`:""}</b><small>${c.ultimoDe==="nosotros"?"Vos: ":""}${esc(String(c.ultimo||"").slice(0,110))}</small> ${pendiente(c)?`<span class="pill warn">Sin responder</span>`:""} ${c.asignado?`<span class="pill">${esc(c.asignado)}</span>`:""}</div><div class="r"><small>${hace(ts(c.actualizado))}</small><small>${CANALES[c.canal]?.n||""}</small></div></div>`).join("")}</div>`
  :`<div class="card"><h2>${chats.length?"Nada por acá":"Todavía no llegó ningún chat"}</h2><div class="hint">${chats.length?"No hay chats en esta vista.":"Instalá la extensión \"Argentimate Conector\" en Chrome e iniciá sesión con tu usuario de la app. Los chats aparecen solos (ver LEEME-BANDEJA)."}</div></div>`}`;
}
function linkChat(c){
  if(c.canal==="whatsapp"){const d=String(c.tel||c.nombre||"").replace(/\D/g,"");if(d.length>=10)return "https://wa.me/"+d}
  return c.link||CANALES[c.canal]?.abrir||"#";
}
function pintarChat(c){
  const txt=borrador[c.id]??c.sugerencia??"";
  const msgs=(c.mensajes&&c.mensajes.length)?c.mensajes:[{de:c.ultimoDe||"cliente",t:c.ultimo||""}];
  return `<button class="ghost" data-bx="1">‹ Volver</button>
  <div class="card"><h2>${esc(c.nombre||"Sin nombre")}</h2><div class="hint">${CANALES[c.canal]?.n||""}${c.producto?" · "+esc(c.producto):""} · ${hace(ts(c.actualizado))}</div>
  <div class="bmsgs">${msgs.slice(-30).map(m=>`<div class="bm ${m.de==="nosotros"?"yo":""}">${esc(m.t)}${m.h?`<small>${esc(m.h)}</small>`:""}</div>`).join("")}</div>
  ${c.mensajes?.length?"":`<div class="hint">Solo se ve el último mensaje. Para traer la charla completa, abrí este chat en ${CANALES[c.canal]?.n||"su app"} con la extensión prendida.</div>`}</div>
  <div class="card"><h2>Respuesta</h2>
  <div class="hint">El bot solo sugiere: nada se envía solo. Revisala, copiala y mandala desde ${CANALES[c.canal]?.n||"la app"}.</div>
  <label class="f">Texto<textarea id="bTxt" rows="7">${esc(txt)}</textarea></label>
  <div class="row"><button class="secondary" data-bs="1" ${cargando[c.id]?"disabled":""}>${cargando[c.id]?"Pensando…":txt?"Sugerir otra":"Sugerir respuesta"}</button>
  <button class="secondary" data-bcp="1" ${txt?"":"disabled"}>Copiar</button>
  <a class="secondary" style="text-decoration:none;text-align:center" href="${esc(linkChat(c))}" target="_blank" rel="noopener">Abrir en ${CANALES[c.canal]?.n||"app"}</a></div>
  ${c.sugerenciaFuente?`<div class="hint">Sugerida ${c.sugerenciaFuente==="ia"?"por IA":"con las reglas de la guía"}.</div>`:""}
  <button class="primary" data-br="1">Ya la respondí</button>
  <div class="row"><label class="f">A cargo de<select id="bAsig"><option value="">Nadie</option>${(cfg.equipo||["Carlos","Socio"]).map(n=>`<option ${c.asignado===n?"selected":""}>${esc(n)}</option>`).join("")}</select></label>
  <label class="f">Nota interna<input id="bNota" value="${esc(c.nota||"")}" placeholder="Ej: quiere 3 de Central"></label></div>
  <button class="ghost${c.estado==="archivado"?"":" danger"}" data-ba="1">${c.estado==="archivado"?"Sacar de archivados":"Archivar"}</button></div>`;
}
function pintarGuia(){
  return `<div class="chips">${["Pendientes","Todos","Archivados","Guía del bot"].map(v=>`<button class="chip" data-bv="${v}" aria-pressed="${vista===v}">${v}</button>`).join("")}</div>
  <div class="card"><h2>Guía del bot</h2><div class="hint">Es lo que el bot sabe: cómo hablan, precios, links y reglas. Salió de leer sus chats de Marketplace, WhatsApp e Instagram. Corregila cuando cambie algo; los precios del catálogo de Productos también se usan.</div>
  <label class="f">Guía<textarea id="bGuia" rows="22">${esc(guia())}</textarea></label>
  <button class="primary" data-bg="1">Guardar guía</button>${cfg.guia?`<button class="ghost danger" data-bgr="1">Volver a la guía original</button>`:""}</div>
  <div class="card"><h2>Equipo</h2><label class="f">Nombres separados por coma<input id="bEq" value="${esc((cfg.equipo||["Carlos","Socio"]).join(", "))}"></label><button class="secondary" data-beq="1">Guardar equipo</button></div>
  <div class="card"><h2>IA</h2><div class="hint">${cfg.iaUrl?"Conectada: las sugerencias usan IA con esta guía y tu catálogo.":"Sin conectar: las sugerencias salen de las reglas de la guía. Para usar IA hay que publicar la función de Netlify (ver LEEME-BANDEJA) y pegar acá su dirección."}</div>
  <label class="f">Dirección de la función<input id="bIa" value="${esc(cfg.iaUrl||"")}" placeholder="https://….netlify.app/api/bandeja-ia"></label><button class="secondary" data-bia="1">Guardar</button></div>
  <div class="card"><h2>Envío automático</h2><div class="hint">Apagado. La app y la extensión no envían mensajes a nadie. Se puede activar más adelante en WhatsApp e Instagram por la vía oficial de Meta.</div></div>`;
}
function pintar(){
  const v=elV();if(!v)return;
  if(!db){v.innerHTML=`<div class="card"><h2>Bandeja</h2><div class="hint">Conectando con la base…</div></div>`;return}
  conectar();
  if(vista==="Guía del bot"){v.innerHTML=pintarGuia();return}
  const c=abierto&&chats.find(x=>x.id===abierto);
  v.innerHTML=c?pintarChat(c):pintarLista();
}
window.renderBandeja=function(){if(!editando())pintar()};

/* ---------- eventos ---------- */
document.addEventListener("DOMContentLoaded",()=>{
  const v=elV();if(!v)return;
  const st=document.createElement("style");
  st.textContent=`.bmsgs{display:flex;flex-direction:column;gap:6px;max-height:55vh;overflow:auto}.bm{align-self:flex-start;max-width:85%;background:var(--chip);border-radius:12px;padding:8px 10px;white-space:pre-wrap;overflow-wrap:anywhere;font-size:14px}.bm.yo{align-self:flex-end;background:var(--azul-2)}.bm small{display:block;color:var(--muted);font-size:11px;margin-top:2px}nav.tabs button .bbadge{background:#d93025;color:#fff;border-radius:999px;font-size:10.5px;font-weight:700;padding:0 5px;margin-left:4px}`;
  document.head.appendChild(st);
  v.addEventListener("click",async e=>{
    const t=e.target.closest("button,[data-bo]");if(!t)return;
    const c=abierto&&chats.find(x=>x.id===abierto);
    if(t.dataset.bv){vista=t.dataset.bv;abierto=null;pintar()}
    else if(t.dataset.bc){canalF=t.dataset.bc;pintar()}
    else if(t.dataset.bo){abierto=t.dataset.bo;pintar();window.scrollTo({top:0});const x=chats.find(y=>y.id===abierto);if(x&&!x.sugerencia&&!borrador[x.id]&&pendiente(x))sugerir(x)}
    else if(t.dataset.bx){abierto=null;pintar()}
    else if(t.dataset.bs&&c){borrador[c.id]=undefined;sugerir(c)}
    else if(t.dataset.bcp&&c){const tx=$("#bTxt").value;try{await navigator.clipboard.writeText(tx);toast("Copiada. Pegala en "+(CANALES[c.canal]?.n||"el chat"))}catch(_){toast("No pude copiar: seleccioná el texto")}}
    else if(t.dataset.br&&c){await db.doc("bandeja/"+c.id).update({respondidoFirma:firma(c),respondidoPor:yo(),respondidoEn:Date.now(),respuesta:$("#bTxt").value});toast("Marcada como respondida");abierto=null;pintar()}
    else if(t.dataset.ba&&c){await db.doc("bandeja/"+c.id).update({estado:c.estado==="archivado"?"":"archivado"});abierto=null;pintar()}
    else if(t.dataset.bg){await db.doc("config/bandeja").set({...cfg,guia:$("#bGuia").value});toast("Guía guardada")}
    else if(t.dataset.bgr){const n={...cfg};delete n.guia;await db.doc("config/bandeja").set(n);toast("Guía original restaurada")}
    else if(t.dataset.beq){await db.doc("config/bandeja").set({...cfg,equipo:$("#bEq").value.split(",").map(s=>s.trim()).filter(Boolean)});toast("Equipo guardado")}
    else if(t.dataset.bia){await db.doc("config/bandeja").set({...cfg,iaUrl:$("#bIa").value.trim()});toast("Guardado")}
  });
  v.addEventListener("keydown",e=>{const t=e.target.closest("[data-bo]");if(t&&(e.key==="Enter"||e.key===" ")){e.preventDefault();t.click()}});
  v.addEventListener("input",e=>{
    if(e.target.id==="bQ"){q=e.target.value;const p=e.target.selectionStart;pintar();const n=$("#bQ");if(n){n.focus();n.setSelectionRange(p,p)}}
    if(e.target.id==="bTxt"&&abierto)borrador[abierto]=e.target.value;
  });
  v.addEventListener("change",async e=>{
    if(!abierto)return;
    if(e.target.id==="bAsig")await db.doc("bandeja/"+abierto).update({asignado:e.target.value});
    if(e.target.id==="bNota")await db.doc("bandeja/"+abierto).update({nota:e.target.value});
  });
  const espera=setInterval(()=>{if(typeof db!=="undefined"&&db){clearInterval(espera);conectar()}},1000);
});
})();
