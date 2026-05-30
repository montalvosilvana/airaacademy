// ============================================================
// AIRA · Backend del asistente (Vercel Serverless Function)
// Ruta pública:  POST /api/chat
// ------------------------------------------------------------
// Qué hace:
//   1. Recibe el historial de la conversación desde el widget.
//   2. Llama a la API de Claude (Anthropic) usando el "cerebro"
//      de Aira (aira-prompt.js). La API key vive SOLO aquí, en
//      una variable de entorno del servidor — nunca en el navegador.
//   3. Detecta el token <<LEAD {...}>>, lo separa de la respuesta
//      y (si configuraste un webhook) reenvía el lead a tu
//      CRM / correo / hoja de cálculo.
//   4. Devuelve al widget: { text, lead }.
//
// Variables de entorno (configúralas en Vercel → Settings → Environment Variables):
//   ANTHROPIC_API_KEY   (obligatoria)  tu clave de console.anthropic.com
//   LEADS_WEBHOOK_URL   (opcional)     URL de Zapier/Make/CRM que recibe el lead
//   ALLOWED_ORIGIN      (opcional)     ej. https://airaacademy.dev  (recomendado)
// ============================================================

import { SYSTEM_PROMPT } from "../aira-prompt.js";

// Modelo de Claude. Verifica el id vigente en https://docs.anthropic.com/en/docs/about-claude/models
// Haiku = más económico y rápido (ideal para un chat web). Cambia a un Sonnet si quieres más profundidad.
const MODEL = "claude-haiku-4-5";
const MAX_TOKENS = 1024;

export default async function handler(req, res) {
  // --- CORS ---
  const origin = process.env.ALLOWED_ORIGIN || "*";
  res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  try {
    const { messages } = req.body || {};
    if (!Array.isArray(messages)) {
      return res.status(400).json({ error: "Falta el arreglo 'messages'." });
    }

    // Llamada a la API de Claude (Messages API).
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: MAX_TOKENS,
        system: SYSTEM_PROMPT,        // el "cerebro" va aquí, como mensaje de sistema
        messages,                     // [{ role:'user'|'assistant', content:'...' }, ...]
      }),
    });

    if (!r.ok) {
      const detail = await r.text();
      console.error("Anthropic error:", r.status, detail);
      return res.status(502).json({ error: "El asistente no está disponible ahora mismo." });
    }

    const data = await r.json();
    const raw = (data.content || []).map((b) => b.text || "").join("").trim();

    // --- Separar el token de lead de la respuesta visible ---
    const match = raw.match(/<<LEAD\s*(\{[\s\S]*?\})\s*>>/);
    let text = raw;
    let lead = null;
    if (match) {
      text = raw.replace(match[0], "").replace(/\n{3,}/g, "\n\n").trim();
      try { lead = JSON.parse(match[1]); } catch (e) { /* token mal formado: lo ignoramos */ }
    }

    // --- Reenviar el lead a tu CRM / correo / hoja (si configuraste el webhook) ---
    if (lead && process.env.LEADS_WEBHOOK_URL) {
      try {
        await fetch(process.env.LEADS_WEBHOOK_URL, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ ...lead, fuente: "chatbot-aira", fecha: new Date().toISOString() }),
        });
      } catch (e) {
        console.error("No se pudo reenviar el lead:", e);
        // No rompemos la conversación si falla el webhook.
      }
    }

    return res.status(200).json({ text, lead });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Error interno." });
  }
}
