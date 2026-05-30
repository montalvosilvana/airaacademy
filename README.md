# AIRA Academy — sitio + asistente Aira

Repositorio listo para desplegar en **Vercel**: la landing de AIRA y el backend del asistente conversacional (Aira), que responde con Claude y captura leads.

```
/
├── index.html              ← landing (ya conectada al asistente de producción)
├── colors_and_type.css     ← tokens de marca
├── image-slot.js           ← marcadores de imagen (ver nota al final)
├── widget-produccion.js    ← lógica del chat (llama a /api/chat)
├── aira-prompt.js          ← el "cerebro" de Aira (personalidad + datos de AIRA)
├── api/
│   └── chat.js             ← backend: recibe el chat, llama a Claude, captura el lead
├── package.json
└── .gitignore
```

## Desplegar (≈ 1 tarde)

### 1. API key de Anthropic
1. Crea cuenta en **https://console.anthropic.com**, agrega método de pago (se cobra por uso, centavos por chat).
2. Genera una **API key** y guárdala. Nunca la pegues en el código.

### 2. Subir este repo a Vercel
1. Cuenta en **https://vercel.com** → **Add New Project** → importa este repositorio de GitHub.
2. En **Settings → Environment Variables** agrega:
   | Variable | Obligatoria | Valor |
   |---|---|---|
   | `ANTHROPIC_API_KEY` | ✅ | tu clave del paso 1 |
   | `ALLOWED_ORIGIN` | recomendada | tu dominio, ej. `https://airaacademy.dev` |
   | `LEADS_WEBHOOK_URL` | opcional | URL que recibe los leads (Zapier/Make/CRM) |
3. **Deploy**. Vercel sirve la landing en la raíz y la función en `/api/chat` automáticamente.

> Como el sitio y el backend quedan en el mismo dominio, `widget-produccion.js` ya apunta a `"/api/chat"` y no hay que tocar nada.

### 3. Recibir los leads (opcional, recomendado)
Cuando alguien deja nombre, correo y teléfono, `api/chat.js` arma el lead y lo envía a `LEADS_WEBHOOK_URL` si la configuraste. Lo más fácil:
1. Crea un webhook en **Zapier** o **Make**.
2. Conéctalo a Gmail/Outlook, Google Sheets, HubSpot o tu CRM (`crm-aira`).
3. Pega esa URL en `LEADS_WEBHOOK_URL` y vuelve a desplegar.

Formato del lead:
```json
{ "nombre": "...", "email": "...", "telefono": "...", "empresa": "...",
  "contexto": "...", "fuente": "chatbot-aira", "fecha": "2026-..." }
```

## Mantenimiento
- **Qué sabe / cómo habla Aira:** edita `aira-prompt.js` y redepliega. Es el único archivo de contenido.
- **Modelo de Claude:** constante `MODEL` en `api/chat.js`. Verifica el id vigente en la documentación de Anthropic.

## Seguridad
- La API key vive solo en variables de entorno del servidor, nunca en el navegador.
- Define `ALLOWED_ORIGIN` con tu dominio para que solo tu sitio use el backend.

## Nota sobre las imágenes
`index.html` usa marcadores arrastrables (`<image-slot>`) que funcionan en el entorno de diseño. En el sitio publicado **no** son editables: antes del lanzamiento, reemplaza cada `<image-slot …></image-slot>` por una imagen real, por ejemplo:
```html
<img src="img/taller.jpg" alt="Taller AIRA" style="width:100%;height:100%;object-fit:cover">
```
(Fotos sugeridas: taller corporativo, programa REF, retratos de Silvana y Sabine.)
