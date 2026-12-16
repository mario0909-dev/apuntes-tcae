#!/usr/bin/env node
/* Construye la web y la versión imprimible de cada asignatura.
   Uso:  node scripts/build.js            (todas)
         node scripts/build.js tao        (solo una)
   Entrada:  src/<id>/config.json, src/<id>/temaN.html, src/<id>/preguntas.js
   Salida:   <id>/index.html (web), <id>/preguntas.js, <id>/print.html (para el PDF), index.html (portada)
*/
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..");
const SRC = path.join(ROOT, "src");

// Todas las asignaturas del ciclo: las que no tienen carpeta en src/ salen como "próximamente".
const CICLO = [
  { id: "tao", nombre: "Técnicas de Ayuda Odontológica", icono: "🦷" },
  { id: "tbe", nombre: "Técnicas Básicas de Enfermería", icono: "🩺" },
  { id: "hmh", nombre: "Higiene del Medio Hospitalario y Limpieza del Material", icono: "🧽" },
  { id: "psap", nombre: "Promoción de la Salud y Apoyo Psicológico al Paciente", icono: "💬" },
  { id: "oads", nombre: "Operaciones Administrativas y Documentación Sanitaria", icono: "🗂️" },
  { id: "ret", nombre: "Relaciones en el Equipo de Trabajo", icono: "🤝" },
  { id: "fol", nombre: "Formación y Orientación Laboral", icono: "💼" },
];

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function loadBanco(file) {
  const ctx = { window: {} }; vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(file, "utf8"), ctx);
  return ctx.window.BANCO;
}

function toc(temasHtml) {
  let out = "";
  for (const html of temasHtml) {
    const sec = html.match(/<section class="tema" id="([^"]+)" data-icon="([^"]*)" data-title="([^"]+)"/);
    if (!sec) continue;
    out += `<a href="#${sec[1]}"><b>${sec[2]} ${sec[1].replace("t", "Tema ")}</b> · ${sec[3]}</a>`;
    for (const m of html.matchAll(/<h2 id="([^"]+)"><span class="n">[^<]*<\/span>\s*([^<]+)<\/h2>/g))
      out += `<a class="sub" href="#${m[1]}">${m[2].trim()}</a>`;
  }
  return out;
}

function head(title, rel) {
  return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><link rel="stylesheet" href="${rel}assets/style.css">
<link rel="icon" href="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>🦷</text></svg>"></head>`;
}

function buildSubject(id) {
  const dir = path.join(SRC, id);
  const cfg = JSON.parse(fs.readFileSync(path.join(dir, "config.json"), "utf8"));
  const temas = cfg.temas.map(f => fs.readFileSync(path.join(dir, f), "utf8"));
  const out = path.join(ROOT, id);
  fs.mkdirSync(out, { recursive: true });
  // Todas las partes del banco (preguntas.js, preguntas2-*.js…) se unen en un único archivo de salida
  const partes = fs.readdirSync(dir).filter(f => /^preguntas.*\.js$/.test(f)).sort();
  fs.writeFileSync(path.join(out, "preguntas.js"), partes.map(f => fs.readFileSync(path.join(dir, f), "utf8")).join("\n"));
  const banco = loadBanco(path.join(out, "preguntas.js"));
  const dif = (q) => q.d || 1;
  const n = (k) => (banco[k] || []).length;

  // ---------- WEB ----------
  const web = `${head(cfg.siglas + " · " + cfg.nombre, "../")}<body>
<div class="topbar"><a href="../index.html">🏠 Apuntes TCAE</a><span>›</span><span>${cfg.icono} ${esc(cfg.nombre)}</span><span class="sp"></span>
<a class="pill" href="TAO_apuntes.pdf" download>⬇ PDF</a></div>
<div class="wrap" style="grid-template-columns:1fr;padding-bottom:0"><div class="tabs">
<button data-tab="apuntes" class="on">📚 Apuntes</button>
<button data-tab="test">📝 Test (${n("test")})</button>
<button data-tab="retos">🧩 Razonamiento (${banco.test.filter(q => dif(q) >= 2).length + banco.vf.filter(q => dif(q) >= 2).length + n("ordenar")})</button>
<button data-tab="vf">✔️ V/F (${n("vf")})</button>
<button data-tab="huecos">✍️ Huecos (${n("huecos")})</button>
<button data-tab="relaciona">🔗 Relacionar (${n("relaciona")})</button>
<button data-tab="ordenar">🔢 Ordenar (${n("ordenar")})</button>
<button data-tab="desarrollo">🧾 Desarrollo (${n("desarrollo")})</button>
<button data-tab="flash">🃏 Flashcards (${n("flash")})</button>
<button data-tab="aleatorio">🎲 Aleatorio</button>
<button data-tab="simulacro">⏱️ Simulacro</button>
<button data-tab="progreso">📈 Progreso</button></div></div>
<div class="wrap" id="mainwrap"><nav class="toc"><h3>📑 Índice</h3>${toc(temas)}</nav>
<main><div id="apuntes">
<div class="box info noprint"><b class="t">Cómo leer estos apuntes</b>
<span class="key">Rojo</span> = muy importante / pregunta de examen · <span class="term">Azul</span> = términos y definiciones · <span class="num">Naranja</span> = cifras, temperaturas y tiempos · <span class="ok">Verde</span> = lo que sí se hace.
Cajas: ⚠️ ojo examen · 💡 ampliación · ✏️ corrección de tus apuntes · 🧠 truco para memorizar · 🎬 vídeos.</div>
${temas.join("\n")}
</div><div id="vista" hidden></div></main></div>
<script src="preguntas.js"></script><script src="../assets/app.js"></script></body></html>`;
  fs.writeFileSync(path.join(out, "index.html"), web.replace("TAO_apuntes.pdf", `${cfg.siglas}_apuntes.pdf`));

  // ---------- PRINT (para el PDF) ----------
  const letras = "abcdefgh";
  const sol = `<section class="tema sol" id="solucionario"><div class="tema-head"><div class="ico">✅</div><div><small>Autoevaluación</small><h1>Preguntas de repaso con soluciones</h1></div></div>
<p class="muted">Tienes la versión interactiva (con corrección automática, simulacros y progreso) en la web. Aquí, una selección para repasar en papel: tapa la solución con una hoja.</p>
${Object.entries(banco.temas).map(([t, nom]) => {
    const tq = banco.test.filter(q => q.t == t && dif(q) === 1);
    const tr = banco.test.filter(q => q.t == t && dif(q) >= 2);
    const ord = (banco.ordenar || []).filter(q => q.t == t);
    const vf = banco.vf.filter(q => q.t == t);
    const des = banco.desarrollo.filter(q => q.t == t);
    return `<h2>Tema ${t} · ${esc(nom)}</h2>
<h3>📝 Test</h3>${tq.map((q, i) => `<div class="q"><div class="enun">${i + 1}. ${q.q}</div>${q.o.map((o, k) => `<div>${letras[k]}) ${o}</div>`).join("")}
<div class="expl">✅ <b>${letras[q.a]})</b> ${q.e || ""}</div></div>`).join("")}
<h3>🧩 Razonamiento y casos prácticos</h3>${tr.map((q, i) => `<div class="q"><div class="enun">${i + 1}. ${"●".repeat(dif(q))}${"○".repeat(3 - dif(q))} ${q.q}</div>${q.o.map((o, k) => `<div>${letras[k]}) ${o}</div>`).join("")}
<div class="expl">✅ <b>${letras[q.a]})</b> ${q.e || ""}</div></div>`).join("")}
${ord.length ? `<h3>🔢 Ordena</h3>${ord.map(q => `<div class="q"><div class="enun">${q.titulo}</div><div class="expl">✅ ${q.pasos.map((p, k) => (k + 1) + ". " + p).join(" → ")}</div></div>`).join("")}` : ""}
<h3>✔️ Verdadero o falso</h3><table><tr><th>Afirmación</th><th>Solución</th></tr>${vf.map(q => `<tr><td>${q.q}</td><td><b>${q.a ? "V" : "F"}</b> — ${q.e || ""}</td></tr>`).join("")}</table>
<h3>🧾 Desarrollo</h3>${des.map((q, i) => `<div class="q"><div class="enun">${i + 1}. ${q.q}</div><div class="answer show">${q.a}${q.k ? `<p class="claves"><b>🔑 Conceptos clave:</b> ${q.k.map(c => c.split("|")[0]).join(" · ")}</p>` : ""}</div></div>`).join("")}`;
  }).join("")}</section>`;

  const fecha = new Date().toLocaleDateString("es-ES", { year: "numeric", month: "long" });
  const print = `${head(cfg.siglas + " · Apuntes", "../")}<body>
<div class="pdf-cover"><div class="big">${cfg.icono}</div><div style="letter-spacing:.2em;font-weight:700">${esc(cfg.curso)} · ${esc(cfg.siglas)}</div>
<h1>${esc(cfg.nombre)}</h1><p style="font-size:1.3rem">Apuntes ilustrados · Temas 1–${temas.length}</p>
<p style="opacity:.85">Con resúmenes, trucos de memoria y preguntas de repaso con soluciones</p><p style="opacity:.7;margin-top:3rem">${fecha}</p></div>
<section class="pdf-index"><h1>📑 Índice</h1><ol>${temas.map(t => { const m = t.match(/data-icon="([^"]*)" data-title="([^"]+)"/); return `<li>${m[1]} ${m[2]}</li>`; }).join("")}<li style="list-style:none">✅ Preguntas de repaso con soluciones</li></ol>
<div class="box info"><b class="t">Código de colores</b><span class="key">Rojo</span> = muy importante · <span class="term">Azul</span> = términos · <span class="num">Naranja</span> = cifras · <span class="ok">Verde</span> = lo que sí se hace.<br>
⚠️ ojo examen · 💡 ampliación · ✏️ corrección de tus apuntes · 🧠 truco · 🎬 vídeos (enlaces clicables en el PDF)</div></section>
<main>${temas.join("\n")}${sol}</main></body></html>`;
  fs.writeFileSync(path.join(out, "print.html"), print);
  console.log(`✔ ${id}: web + print (${n("test")} test, ${n("vf")} V/F, ${n("huecos")} huecos, ${n("relaciona")} relacionar, ${n("desarrollo")} desarrollo, ${n("flash")} flashcards, ${n("ordenar")} ordenar; razonamiento: ${banco.test.filter(q => dif(q) >= 2).length} test)`);
  return { ...cfg, total: n("test") + n("vf") + n("huecos") + n("relaciona") + n("desarrollo") + n("flash") + n("ordenar") };
}

function buildHome(done) {
  const byId = Object.fromEntries(done.map(d => [d.id, d]));
  const html = `${head("Apuntes TCAE", "")}<body>
<div class="topbar"><a href="index.html">🏠 Apuntes TCAE</a><span class="sp"></span><span class="pill">Grado Medio · Cuidados Auxiliares de Enfermería</span></div>
<div class="hero"><p class="muted" style="margin:0">📚 Mis apuntes interactivos</p><h1>Técnico en Cuidados Auxiliares de Enfermería</h1>
<p>Apuntes ilustrados de cada módulo con tests autocorregibles, verdadero/falso, huecos, relacionar, preguntas de desarrollo, flashcards y simulacros de examen. Tu progreso se guarda en el navegador.</p>
<div class="subjects">${CICLO.map(s => byId[s.id]
    ? `<a class="subject" href="${s.id}/index.html"><div class="ic">${s.icono}</div><h2>${esc(s.nombre)}</h2><p class="muted">${byId[s.id].temas.length} temas · ${byId[s.id].total} preguntas y tarjetas</p><p><b>Entrar →</b> · <span class="muted">PDF disponible</span></p></a>`
    : `<div class="subject soon"><div class="ic">${s.icono}</div><h2>${esc(s.nombre)}</h2><p class="muted">Próximamente</p></div>`).join("")}</div></div></body></html>`;
  fs.writeFileSync(path.join(ROOT, "index.html"), html);
  console.log("✔ portada index.html");
}

const only = process.argv[2];
const ids = fs.readdirSync(SRC).filter(d => fs.existsSync(path.join(SRC, d, "config.json")));
const done = ids.filter(id => !only || id === only).map(buildSubject);
buildHome(only ? ids.map(id => JSON.parse(fs.readFileSync(path.join(SRC, id, "config.json"), "utf8"))).map(c => {
  const b = loadBanco(path.join(ROOT, c.id, "preguntas.js"));
  return { ...c, total: ["test", "vf", "huecos", "relaciona", "desarrollo", "flash", "ordenar"].reduce((s, k) => s + (b[k] || []).length, 0) };
}) : done);
