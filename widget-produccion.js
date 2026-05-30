// ============================================================
// AIRA · Widget del asistente — versión de PRODUCCIÓN
// ------------------------------------------------------------
// Reemplaza al bloque <script> del asistente que tiene la landing
// del prototipo. La diferencia clave: en vez de window.claude.complete
// (que solo existe en el entorno de diseño), llama a TU backend /api/chat.
//
// Requisitos en la página:
//   - El mismo HTML del widget (botón #chatFab, panel #chatPanel, etc.)
//     y el mismo CSS del prototipo (clases .chat-*, .msg, .lead-card…).
//   - Carga este archivo al final del <body>:
//        <script src="widget-produccion.js"></script>
//
// Configura abajo la URL de tu backend ya desplegado.
// ============================================================
(function () {
  // 👉 Cambia esto por la URL real de tu función desplegada.
  //    Si el backend vive en el MISMO dominio que el sitio, deja "/api/chat".
  const API_URL = "/api/chat";

  const FORM = "https://nas.com/aira-3/forms/upskilling-corporativo-en-ia-con-aira-academy";

  const fab = document.getElementById("chatFab");
  const panel = document.getElementById("chatPanel");
  const body = document.getElementById("chatBody");
  const input = document.getElementById("chatInput");
  const send = document.getElementById("chatSend");
  const chips = document.getElementById("chatChips");
  if (!fab || !panel) return;

  let booted = false, busy = false;
  const turns = []; // historial { role, content }

  const esc = (s) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
  const render = (t) =>
    esc(t)
      .replace(/(https?:\/\/[^\s]+)/g, '<a href="$1" target="_blank" rel="noopener">agendar una conversación</a>')
      .replace(/\n/g, "<br>");

  function addMsg(role, text) {
    const d = document.createElement("div");
    d.className = "msg " + (role === "user" ? "me" : "bot");
    d.innerHTML = role === "user" ? esc(text) : render(text);
    body.appendChild(d);
    body.scrollTop = body.scrollHeight;
  }
  function typing(on) {
    let t = document.getElementById("typing");
    if (on && !t) {
      t = document.createElement("div");
      t.id = "typing";
      t.className = "typing";
      t.innerHTML = "<span></span><span></span><span></span>";
      body.appendChild(t);
      body.scrollTop = body.scrollHeight;
    } else if (!on && t) t.remove();
  }
  function leadCard(d) {
    const card = document.createElement("div");
    card.className = "lead-card";
    const row = (k, v) => (v ? '<div class="lc-row"><span>' + k + "</span><b>" + esc(v) + "</b></div>" : "");
    card.innerHTML =
      '<div class="lc-h"><i data-lucide="check-circle" stroke-width="1.5"></i> Datos guardados</div>' +
      row("Nombre", d.nombre) + row("Correo", d.email) + row("Teléfono", d.telefono) + row("Empresa", d.empresa) +
      '<a class="aira-cta" href="' + FORM + '" target="_blank" rel="noopener">Agenda tu conversación →</a>';
    body.appendChild(card);
    if (window.lucide) lucide.createIcons();
    body.scrollTop = body.scrollHeight;
  }

  async function ask(text) {
    if (busy || !text.trim()) return;
    busy = true; send.disabled = true;
    addMsg("user", text);
    turns.push({ role: "user", content: text });
    typing(true);
    try {
      const res = await fetch(API_URL, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ messages: turns }),
      });
      if (!res.ok) throw new Error("bad status " + res.status);
      const { text: reply, lead } = await res.json();
      typing(false);
      addMsg("assistant", reply || "¿Te gustaría agendar una conversación? " + FORM);
      turns.push({ role: "assistant", content: reply || "" });
      if (lead) leadCard(lead);
    } catch (e) {
      typing(false);
      addMsg("assistant", "Ahora mismo no puedo responder en vivo. Escríbenos por Instagram @somosaira o agenda una conversación aquí: " + FORM);
    } finally {
      busy = false; send.disabled = false; input.focus();
    }
  }

  function boot() {
    if (booted) return; booted = true;
    addMsg("assistant", "Hola, soy Aira, parte del equipo de AIRA Academy. Me encantaría conocer un poco tu caso para ver cómo la inteligencia artificial puede ayudarte. Cuéntame, ¿a qué te dedicas o qué te trae por aquí?");
  }

  const SHOWN = { opacity: "1", transform: "none" };
  const HIDDEN = { opacity: "0", transform: "translateY(14px) scale(0.98)" };
  function setPanel(s) {
    panel.style.setProperty("opacity", s.opacity, "important");
    panel.style.setProperty("transform", s.transform, "important");
  }
  function toggle() {
    const willOpen = !panel.classList.contains("open");
    fab.classList.toggle("open", willOpen);
    if (willOpen) {
      setPanel(HIDDEN);
      panel.classList.add("open");
      void panel.offsetWidth;
      setPanel(SHOWN);
      requestAnimationFrame(boot);
      setTimeout(() => input.focus(), 160);
    } else {
      setPanel(HIDDEN);
      panel.classList.remove("open");
    }
  }

  fab.addEventListener("click", toggle);
  send.addEventListener("click", () => { const v = input.value; input.value = ""; ask(v); });
  input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); const v = input.value; input.value = ""; ask(v); } });
  chips.addEventListener("click", (e) => { const b = e.target.closest(".chip"); if (b) ask(b.textContent.trim()); });
})();
