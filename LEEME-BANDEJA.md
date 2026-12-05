# Bandeja unificada (Marketplace + WhatsApp + Instagram)

En ARGENTIMATE OS → **Más → Bandeja** ven los dos todos los chats juntos, con la respuesta que sugiere el bot.
**Nada se envía solo:** revisás la respuesta, tocás *Copiar*, la pegás en el chat y la mandás. Después tocás *Ya la respondí*.

## 1. Instalar la extensión en la compu que tiene abiertos los chats (una sola vez)

1. Descargá `argentimate-conector.zip` (está en este repo) y descomprimilo en una carpeta que no vayas a borrar.
2. En Chrome abrí `chrome://extensions`, prendé **Modo desarrollador** (arriba a la derecha).
3. Tocá **Cargar descomprimida** y elegí la carpeta.
4. Tocá el ícono de la extensión (el rompecabezas → Argentimate Conector) y entrá con **tu usuario de ARGENTIMATE OS**. La contraseña no se guarda.
5. Dejá abiertas en esa compu estas tres pestañas:
   - https://www.facebook.com/marketplace/inbox
   - https://web.whatsapp.com
   - https://www.instagram.com/direct/inbox/

La extensión **solo lee**: no hace clic, no abre chats no leídos, no escribe y no envía nada.
De cada chat trae el último mensaje. Cuando abrís un chat, trae también la charla completa.

## 2. Si la Bandeja dice "Firebase no deja leer/escribir"

Las reglas de Firebase tienen que dejar usar la colección `bandeja` a los usuarios logueados.
En https://console.firebase.google.com → proyecto **argentimate-os** → Firestore → **Reglas**, agregá dentro de `match /databases/{database}/documents {`:

```
match /bandeja/{id} { allow read, write: if request.auth != null; }
```

(Si tus reglas ya dicen `match /{document=**} { allow read, write: if request.auth != null; }`, no hace falta nada.)

## 3. Guía del bot

En **Bandeja → Guía del bot** está todo lo que sabe el bot: cómo hablan, precios, links, retiro, grabado y pagos.
Salió de leer sus chats reales. Corregila cuando cambie un precio o una regla. También usa los precios de la pestaña Productos.

## 4. IA (opcional)

Sin IA, las respuestas salen de las reglas de la guía (funciona ya).
Para que las escriba la IA leyendo toda la charla:

1. En Netlify: **Add new project → Import from GitHub →** este repo, con **Base directory = `ia-netlify`**.
2. Publicalo una vez (usa la IA de Netlify, no hace falta clave propia; consume créditos de Netlify).
3. Copiá la dirección `https://TU-SITIO.netlify.app/api/bandeja-ia` y pegala en **Bandeja → Guía del bot → IA**.

## Envío automático

Está apagado a propósito. Más adelante se puede hacer que el bot conteste solo en WhatsApp e Instagram por la vía oficial de Meta.
En Marketplace conviene seguir enviando a mano (Facebook no permite automatizar esa cuenta).
