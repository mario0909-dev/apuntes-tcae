/* ===== Apuntes TCAE — motor interactivo =====
   Lee window.BANCO (preguntas.js de cada asignatura) y monta las pestañas:
   Apuntes · Test · Razonamiento · V/F · Huecos · Relacionar · Ordenar · Desarrollo · Flashcards · Aleatorio · Simulacro · Progreso
   Dificultad d: 1 básica (memoria) · 2 media (comprensión) · 3 difícil (caso práctico). Sin "d" = 1 (huecos = 2).
   Historial de exámenes: cookie "tcae_<SIGLAS>_hist" (últimos 20) + copia en localStorage.
*/
(function () {
  const B = window.BANCO;
  const KEY = "tcae-" + B.asignatura + "-";
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const h = (html) => { const d = document.createElement("div"); d.innerHTML = html.trim(); return d.firstElementChild; };
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const norm = (s) => String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9ñ ]/g, "").trim();
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(KEY + k)) ?? d; } catch { return d; } };
  const save = (k, v) => { try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch {} };
  const temaTag = (t) => `<span class="tag">Tema ${t}</span>`;
  B.ordenar = B.ordenar || [];

  // ---------- dificultad ----------
  const DIF = { 1: ["Básica", "memoria", "#1b8a4b"], 2: ["Media", "comprensión", "#d08a00"], 3: ["Difícil", "caso práctico", "#c62839"] };
  const dOf = (q, kind) => q.d || (kind === "huecos" ? 2 : 1);
  const meter = (d) => `<span class="dif d${d}" title="Dificultad ${DIF[d][0]} (${DIF[d][1]})">${[1, 2, 3].map(i => `<i class="${i <= d ? "on" : ""}"></i>`).join("")}<b>${DIF[d][0]}</b></span>`;
  let difSel = new Set(load("difSel", [1, 2, 3]));
  function difHTML(minD = 1) {
    return `<div class="filters noprint"><b>Dificultad:</b>` + [1, 2, 3].filter(d => d >= minD).map(d =>
      `<label><input type="checkbox" data-d="${d}" ${difSel.has(d) ? "checked" : ""}>${meter(d)}</label>`).join("") + `</div>`;
  }
  // Medidor de nivel: % de aciertos ponderado por dificultad
  function gauge(pct, label) {
    const a = Math.PI * (1 - pct / 100), x = 60 + 48 * Math.cos(a), y = 60 - 48 * Math.sin(a);
    const col = pct >= 75 ? "#1b8a4b" : pct >= 50 ? "#d08a00" : "#c62839";
    return `<svg viewBox="0 0 120 70" width="150" aria-label="${label}"><path d="M12 60 A48 48 0 0 1 108 60" fill="none" stroke="#e8edf4" stroke-width="11" stroke-linecap="round"/>
      ${pct > 0 ? `<path d="M12 60 A48 48 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)}" fill="none" stroke="${col}" stroke-width="11" stroke-linecap="round"/>` : ""}
      <text x="60" y="56" text-anchor="middle" font-size="17" font-weight="700" fill="${col}">${Math.round(pct)}%</text></svg>`;
  }
  const nivel = (p) => p >= 85 ? "🏆 Dominas el tema" : p >= 65 ? "💡 Lo comprendes" : p >= 45 ? "📖 Vas memorizando" : "🌱 Empezando";

  // ---------- progreso ----------
  function registrar(t, ok, id, d) {
    const p = load("prog", {});
    p[t] = p[t] || { ok: 0, total: 0 }; p[t].total++; if (ok) p[t].ok++;
    save("prog", p);
    if (d) { const pd = load("progDif", {}); pd[d] = pd[d] || { ok: 0, total: 0 }; pd[d].total++; if (ok) pd[d].ok++; save("progDif", pd); }
    if (id) { const f = new Set(load("fallos", [])); ok ? f.delete(id) : f.add(id); save("fallos", [...f]); }
  }

  // ---------- historial (cookie) ----------
  const CK = "tcae_" + B.asignatura + "_hist";
  function getHist() {
    const m = document.cookie.match(new RegExp("(?:^|; )" + CK + "=([^;]*)"));
    let c = null; try { c = m ? JSON.parse(decodeURIComponent(m[1])) : null; } catch {}
    return c || load("hist", []);
  }
  function addHist(r) {
    const hst = getHist(); hst.push(r);
    const last = hst.slice(-20);
    document.cookie = `${CK}=${encodeURIComponent(JSON.stringify(last))}; max-age=${60 * 60 * 24 * 365}; path=/; SameSite=Lax`;
    save("hist", last);
  }
  function guardarResultado(modo, ok, n, wOk, wTot, extra = {}) {
    addHist({ f: new Date().toLocaleString("es-ES", { day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit" }),
      m: modo, ok, n, nota: +(ok / n * 10).toFixed(1), niv: wTot ? Math.round(wOk / wTot * 100) : 0,
      t: [...temasSel].sort().join(""), ...extra });
  }

  // ---------- filtro de temas ----------
  let temasSel = new Set(load("temasSel", Object.keys(B.temas).map(Number)));
  function filtroHTML() {
    return `<div class="filters noprint"><b>Temas:</b>` +
      Object.entries(B.temas).map(([n, nom]) =>
        `<label title="${nom}"><input type="checkbox" data-t="${n}" ${temasSel.has(+n) ? "checked" : ""}>T${n}</label>`).join("") + `</div>`;
  }
  function bindFiltro(root, rerender) {
    $$(".filters input[data-t]", root).forEach(cb => cb.onchange = () => {
      cb.checked ? temasSel.add(+cb.dataset.t) : temasSel.delete(+cb.dataset.t); save("temasSel", [...temasSel]); rerender();
    });
    $$(".filters input[data-d]", root).forEach(cb => cb.onchange = () => {
      cb.checked ? difSel.add(+cb.dataset.d) : difSel.delete(+cb.dataset.d); save("difSel", [...difSel]); rerender();
    });
  }
  const sel = (arr) => arr.filter(x => temasSel.has(x.t));

  // ---------- pool común: cada ítem = {kind, q, id, d} ----------
  function pool(kinds, { dif = true, minD = 1 } = {}) {
    const out = [];
    for (const kind of kinds) (B[kind] || []).forEach((q, i) => {
      const d = dOf(q, kind);
      if (!temasSel.has(q.t) || d < minD || (dif && !difSel.has(d))) return;
      out.push({ kind, q, d, id: kind + "-" + i });
    });
    return out;
  }

  // ---------- tarjeta de pregunta (test / vf / huecos / ordenar) ----------
  // onDone(ok) se llama una vez cuando se contesta
  function card(it, num, onDone) {
    const { kind, q, d } = it;
    const top = `${temaTag(q.t)} ${meter(d)} <span class="tag kind">${{ test: "Test", vf: "V/F", huecos: "Huecos", ordenar: "Ordenar" }[kind]}</span>`;
    let el;
    const fin = (ok, html) => {
      if (el.dataset.done) return; el.dataset.done = 1;
      const ex = $(".expl", el); ex.hidden = false; ex.innerHTML = html;
      registrar(q.t, ok, kind === "test" ? it.id : null, d); onDone && onDone(ok);
    };
    if (kind === "test") {
      const orden = shuffle(q.o.map((txt, k) => ({ txt, k })));
      el = h(`<div class="q">${top}<div class="enun">${num}. ${q.q}</div>${orden.map(o => `<button class="opt" data-k="${o.k}">${o.txt}</button>`).join("")}<div class="expl" hidden></div></div>`);
      $$(".opt", el).forEach(b => b.onclick = () => {
        if (el.dataset.done) return;
        const ok = +b.dataset.k === q.a; b.classList.add(ok ? "good" : "bad");
        $$(".opt", el).find(x => +x.dataset.k === q.a).classList.add("good");
        fin(ok, (ok ? "✅ <b>¡Correcto!</b> " : "❌ <b>Incorrecto.</b> ") + (q.e || ""));
      });
    } else if (kind === "vf") {
      el = h(`<div class="q">${top}<div class="enun">${num}. ${q.q}</div>
        <button class="opt inl" data-v="1">✔️ Verdadero</button> <button class="opt inl" data-v="0">✖️ Falso</button><div class="expl" hidden></div></div>`);
      $$(".opt", el).forEach(b => b.onclick = () => {
        if (el.dataset.done) return;
        const ok = (b.dataset.v === "1") === q.a; b.classList.add(ok ? "good" : "bad");
        fin(ok, (ok ? "✅ " : "❌ ") + `Es <b>${q.a ? "VERDADERO" : "FALSO"}</b>. ${q.e || ""}`);
      });
    } else if (kind === "huecos") {
      el = h(`<div class="q">${top}<div class="enun">${num}. ${q.q.replace("___", '<input class="hueco" autocomplete="off">')}</div>
        <button class="btn sec">Comprobar</button><div class="expl" hidden></div></div>`);
      const inp = $("input", el);
      const check = () => {
        if (el.dataset.done) return;
        const ok = q.a.some(a => norm(a) === norm(inp.value)); inp.classList.add(ok ? "good" : "bad"); inp.disabled = true;
        fin(ok, ok ? "✅ ¡Bien! " + (q.e || "") : `❌ Respuesta: <b>${q.a[0]}</b>`);
      };
      $("button", el).onclick = check; inp.onkeydown = e => { if (e.key === "Enter") check(); };
    } else if (kind === "ordenar") {
      let items = shuffle(q.pasos.map((p, i) => ({ p, i })));
      if (items.every((x, k) => x.i === k)) items.reverse();
      el = h(`<div class="q">${top}<div class="enun">${num}. ${q.titulo}</div><p class="muted" style="margin:.2rem 0">Usa las flechas ▲▼ para colocarlos en orden.</p>
        <ol class="orden"></ol><button class="btn sec">Comprobar orden</button><div class="expl" hidden></div></div>`);
      const ol = $("ol", el);
      const draw = (mark) => {
        ol.innerHTML = items.map((x, k) => `<li class="${mark ? (x.i === k ? "good" : "bad") : ""}"><span>${x.p}</span>
          <button data-u="${k}" ${k === 0 || mark ? "disabled" : ""}>▲</button><button data-w="${k}" ${k === items.length - 1 || mark ? "disabled" : ""}>▼</button></li>`).join("");
        $$("[data-u]", ol).forEach(b => b.onclick = () => { const k = +b.dataset.u; [items[k - 1], items[k]] = [items[k], items[k - 1]]; draw(); });
        $$("[data-w]", ol).forEach(b => b.onclick = () => { const k = +b.dataset.w; [items[k + 1], items[k]] = [items[k], items[k + 1]]; draw(); });
      };
      draw();
      $(".btn", el).onclick = () => {
        if (el.dataset.done) return;
        const bien = items.filter((x, k) => x.i === k).length, ok = bien === items.length;
        draw(true); $(".btn", el).disabled = true;
        fin(ok, (ok ? "🎉 <b>¡Orden perfecto!</b> " : `🔎 ${bien} de ${items.length} en su sitio. Orden correcto: <ol>${q.pasos.map(p => `<li>${p}</li>`).join("")}</ol>`) + (q.e || ""));
      };
    }
    return el;
  }

  // ---------- lista de preguntas con marcador y medidor ----------
  function lista(root, titulo, intro, kinds, opts = {}) {
    const n = opts.n || +load("n-" + titulo, 15);
    let items = pool(kinds, opts);
    if (opts.soloFallos) { const f = new Set(load("fallos", [])); items = items.filter(x => f.has(x.id)); }
    items = shuffle(items).slice(0, n === 999 ? items.length : n);
    let ok = 0, done = 0, wOk = 0, wTot = 0;
    root.innerHTML = `<div class="panel"><h2>${titulo}</h2>${intro || ""}${filtroHTML()}${opts.dif === false ? "" : difHTML(opts.minD)}
      <div class="filters noprint"><b>Nº preguntas:</b>
        ${[10, 15, 25, 999].map(v => `<label><input type="radio" name="n" value="${v}" ${v === n ? "checked" : ""}>${v === 999 ? "Todas" : v}</label>`).join("")}
        ${kinds.includes("test") ? `<button class="btn sec" id="fallos">🔁 Repasar mis fallos (${load("fallos", []).length})</button>` : ""}
        <button class="btn sec" id="nuevo">🎲 Nuevas preguntas al azar</button></div>
      <div class="marcador"><div><div class="score" id="sc">0 / ${items.length}</div><div class="bar"><i id="br" style="width:0"></i></div>
        <div class="muted" id="dm">Dificultad media de esta tanda: ${items.length ? (items.reduce((s, x) => s + x.d, 0) / items.length).toFixed(1) : "–"} / 3</div></div>
        <div class="center" id="gg">${gauge(0, "nivel")}<div class="muted">Nivel demostrado</div></div></div>
      ${items.length ? "" : "<p class='muted'>No hay preguntas con estos filtros.</p>"}<div id="qs"></div><div id="res"></div></div>`;
    const again = (o = {}) => lista(root, titulo, intro, kinds, { ...opts, ...o });
    bindFiltro(root, () => again({ soloFallos: false }));
    $$("input[name=n]", root).forEach(r => r.onchange = () => { save("n-" + titulo, +r.value); again({ n: +r.value, soloFallos: false }); });
    if ($("#fallos", root)) $("#fallos", root).onclick = () => again({ soloFallos: true, n: 999 });
    $("#nuevo", root).onclick = () => again({ soloFallos: false });
    items.forEach((it, i) => $("#qs", root).appendChild(card(it, i + 1, (good) => {
      done++; wTot += it.d; if (good) { ok++; wOk += it.d; }
      const pct = wOk / wTot * 100;
      $("#sc", root).textContent = `${ok} / ${items.length}` + (done === items.length ? `  ·  Nota: ${(ok / items.length * 10).toFixed(1)}` : "");
      $("#br", root).style.width = (done / items.length * 100) + "%";
      $("#gg", root).innerHTML = gauge(pct, "nivel") + `<div class="muted">${nivel(pct)}</div>`;
      if (done === items.length) {
        guardarResultado(opts.modo || titulo.replace(/^\S+\s/, ""), ok, items.length, wOk, wTot);
        $("#res", root).innerHTML = `<div class="resumen"><h3>Tanda terminada</h3><p>Aciertos: <b>${ok}/${items.length}</b> · Nota: <b>${(ok / items.length * 10).toFixed(1)}</b> · Nivel (ponderado por dificultad): <b>${Math.round(pct)}%</b> — ${nivel(pct)}</p><p>Resultado guardado en tu historial (pestaña 📈 Progreso).</p></div>`;
      }
    })));
  }

  // ---------- vistas ----------
  const views = {};
  views.test = (root) => lista(root, "📝 Preguntas tipo test", "", ["test"], { modo: "Test" });
  views.retos = (root) => lista(root, "🧩 Razonamiento",
    `<div class="box truco"><b class="t">Preguntas para demostrar que lo entiendes</b>Casos prácticos, trampas y preguntas que obligan a relacionar conceptos de varios apartados. No basta con haber memorizado la frase: tienes que aplicar lo que sabes. El <b>medidor</b> da más peso a las preguntas difíciles.</div>`,
    ["test", "vf", "ordenar"], { minD: 2, modo: "Razonamiento" });
  views.vf = (root) => lista(root, "✔️ Verdadero o falso", "", ["vf"], { modo: "V/F" });
  views.huecos = (root) => lista(root, "✍️ Completa los huecos", `<p class="muted">Escribe la palabra y pulsa Enter. No importan tildes ni mayúsculas.</p>`, ["huecos"], { dif: false, modo: "Huecos" });
  views.ordenar = (root) => lista(root, "🔢 Ordena los pasos", `<p class="muted">Procesos, protocolos y secuencias: entender el porqué del orden es la mejor forma de no olvidarlo.</p>`, ["ordenar"], { modo: "Ordenar" });

  views.relaciona = function (root) {
    const sets = sel(B.relaciona);
    root.innerHTML = `<div class="panel"><h2>🔗 Relaciona</h2>${filtroHTML()}<div id="qs"></div></div>`;
    bindFiltro(root, () => views.relaciona(root));
    shuffle(sets).forEach(s => {
      const der = shuffle(s.pares.map(p => p[1]));
      const el = h(`<div class="q">${temaTag(s.t)}<div class="enun">${s.titulo}</div><div class="match">
        ${shuffle(s.pares.map((p, i) => ({ p, i }))).map(({ p, i }) => `<div><b>${p[0]}</b></div><select data-i="${i}"><option value="">— elige —</option>${der.map(d => `<option>${d}</option>`).join("")}</select>`).join("")}
        </div><p><button class="btn sec">Comprobar</button> <span class="expl" hidden></span></p></div>`);
      $("button", el).onclick = () => {
        let ok = 0;
        $$("select", el).forEach(sl => { const g = sl.value === s.pares[+sl.dataset.i][1]; if (g) ok++; sl.classList.remove("good", "bad"); sl.classList.add(g ? "good" : "bad"); });
        const ex = $(".expl", el); ex.hidden = false; ex.innerHTML = `${ok === s.pares.length ? "🎉" : "🔎"} ${ok} de ${s.pares.length} correctas`;
        if (!el.dataset.done) { el.dataset.done = 1; registrar(s.t, ok === s.pares.length, null, 2); }
      };
      $("#qs", root).appendChild(el);
    });
  };

  // ---------- corrección de desarrollo: conceptos clave + IA ----------
  const escH = (s) => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const txt = (html) => { const d = document.createElement("div"); d.innerHTML = html.replace(/<(li|br|p)\b/gi, "\n$&"); return d.textContent.replace(/\n\s*\n+/g, "\n").trim(); };
  function claves(q, resp) {
    const r = " " + norm(resp.replace(/\s+/g, " ")) + " ";
    return (q.k || []).map(c => { const alt = c.split("|"); return { c: alt[0], ok: alt.some(a => r.includes(norm(a))) }; });
  }
  function promptIA(q, resp, json) {
    const k = (q.k || []).map(c => c.split("|")[0]).join(", ");
    return `Eres profesor/a del Grado Medio de TCAE (Técnico en Cuidados Auxiliares de Enfermería) en España, módulo ${B.asignatura}. Corrige la respuesta de un estudiante a una pregunta de desarrollo.

PREGUNTA (Tema ${q.t}): ${q.q}

RESPUESTA MODELO (lo que pide el profesor):
${txt(q.a)}
${k ? `\nCONCEPTOS CLAVE QUE DEBERÍA MENCIONAR: ${k}\n` : ""}
RESPUESTA DEL ESTUDIANTE:
"""
${resp}
"""

Criterios: valora el contenido y que se entienda, no que copie la redacción; acepta sinónimos y explicaciones con otras palabras; penaliza más los errores científicos (cifras, temperaturas, nombres, orden de pasos) que las omisiones menores; no inventes datos que no estén en la respuesta modelo. Sé exigente pero amable. Escribe en español de España.
` + (json
      ? `Responde SOLO con un objeto JSON con estas claves: {"nota": número de 0 a 10 con un decimal, "bien": [lo que está correcto], "falta": [conceptos importantes que faltan], "errores": [cada afirmación incorrecta y su corrección], "consejo": "una frase para mejorar", "repaso": "una pregunta corta para comprobar que lo ha entendido"}`
      : `Dame: 1) nota sobre 10; 2) qué está bien; 3) qué falta; 4) errores y su corrección; 5) un consejo; 6) una pregunta corta de repaso (espera a que la conteste y corrígemela).`);
  }

  // Gemini (Google AI Studio): la clave se guarda solo en este navegador
  const GKEY = "tcae-gemini-key", GMOD = "tcae-gemini-model", GAPI = "https://generativelanguage.googleapis.com/v1beta/";
  const gKey = () => localStorage.getItem(GKEY) || "";
  async function gFetch(path, body) {
    const r = await fetch(GAPI + path, { method: body ? "POST" : "GET", headers: { "content-type": "application/json", "x-goog-api-key": gKey() }, body: body ? JSON.stringify(body) : undefined });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) {
      const m = j.error?.message || r.statusText;
      throw Object.assign(new Error(r.status === 429 ? "Has gastado el cupo gratuito por ahora; espera un minuto (o hasta mañana) y vuelve a probar." :
        (r.status === 400 || r.status === 403) && /key/i.test(m) ? "La clave de Gemini no es válida. Revísala en ⚙️ Corrección con IA." : `Error ${r.status}: ${m}`), { status: r.status });
    }
    return j;
  }
  async function gModelos() {
    const j = await gFetch("models?pageSize=200");
    const ms = (j.models || []).filter(x => (x.supportedGenerationMethods || []).includes("generateContent")).map(x => x.name.replace("models/", ""));
    const ver = (n) => parseFloat((n.match(/(\d+(?:\.\d+)?)/) || [0, 0])[1]);
    const flash = ms.filter(n => /flash/.test(n) && !/(image|tts|audio|live|embed|8b)/.test(n));
    const buenos = flash.filter(n => !/(lite|exp|preview)/.test(n));
    const orden = (a) => a.sort((x, y) => (/latest/.test(y) - /latest/.test(x)) || ver(y) - ver(x));
    const lista = [...orden(buenos), ...orden(flash.filter(n => !buenos.includes(n)))];
    return lista.length ? lista : ms;
  }
  async function gModelo() {
    let m = localStorage.getItem(GMOD);
    if (!m) { m = (await gModelos())[0]; localStorage.setItem(GMOD, m); }
    return m;
  }
  async function corregirGemini(q, resp, reintento) {
    const m = await gModelo();
    try {
      const j = await gFetch(`models/${m}:generateContent`, { contents: [{ role: "user", parts: [{ text: promptIA(q, resp, true) }] }], generationConfig: { responseMimeType: "application/json", temperature: 0.2 } });
      const t = (j.candidates?.[0]?.content?.parts || []).map(p => p.text || "").join("");
      const js = t.replace(/^[\s\S]*?(\{[\s\S]*\})[\s\S]*$/, "$1");
      const o = JSON.parse(js);
      o.nota = Math.max(0, Math.min(10, +o.nota || 0));
      return { ...o, modelo: m };
    } catch (e) {
      if (e.status === 404 && !reintento) { localStorage.removeItem(GMOD); return corregirGemini(q, resp, true); }
      if (e instanceof SyntaxError) throw new Error("Gemini no devolvió una corrección legible. Vuelve a intentarlo.");
      throw e;
    }
  }
  const lista_ = (t, a, cls) => a && a.length ? `<p><b>${t}</b></p><ul class="${cls || ""}">${a.map(x => `<li>${escH(typeof x === "string" ? x : JSON.stringify(x))}</li>`).join("")}</ul>` : "";
  function iaHTML(o) {
    const col = o.nota >= 7 ? "var(--ok)" : o.nota >= 5 ? "var(--num)" : "var(--key)";
    return `<div class="ia-nota" style="--c:${col}"><b>${o.nota.toFixed(1)}</b><small>/10</small></div>
      ${lista_("✅ Bien", o.bien)}${lista_("🧩 Te falta", o.falta)}${lista_("❌ Errores", o.errores, "err")}
      ${o.consejo ? `<p>💡 ${escH(o.consejo)}</p>` : ""}${o.repaso ? `<p class="repaso">❓ <b>Pregunta de repaso:</b> ${escH(o.repaso)}</p>` : ""}
      <p class="muted small">Corregido por ${escH(o.modelo)} · la IA puede equivocarse: compárala con la respuesta modelo.</p>`;
  }
  async function copiarYAbrir(texto, url, el) {
    let ok = false;
    try { await navigator.clipboard.writeText(texto); ok = true; } catch {}
    const box = $(".ia-res", el); box.hidden = false;
    box.innerHTML = ok ? `📋 <b>Copiado.</b> Se ha abierto una pestaña nueva: pega (Ctrl+V) y envía.`
      : `No he podido copiar automáticamente. Copia este texto y pégalo en la pestaña nueva:<textarea readonly rows="8">${escH(texto)}</textarea>`;
    window.open(url, "_blank", "noopener");
  }

  views.desarrollo = function (root) {
    const qs = shuffle(sel(B.desarrollo));
    const auto = load("autoeval", {});
    root.innerHTML = `<div class="panel"><h2>🧾 Preguntas de desarrollo</h2>${filtroHTML()}
      <p class="muted">Escribe tu respuesta y corrígela: <b>🔑 conceptos clave</b> (al instante, sin internet), <b>🤖 Gemini</b> (dentro de la web, con tu clave gratuita)
      o <b>📋 copiar</b> la corrección para pegarla en Claude o Gemini. Después compara con la respuesta modelo.</p>
      <details class="ia-cfg noprint"><summary>⚙️ Corrección con IA (Gemini, gratis) — <span id="iaest"></span></summary>
        <ol><li>Entra en <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Google AI Studio</a> con tu cuenta de Google y pulsa <b>Create API key</b> (no pide tarjeta).</li>
        <li>Pégala aquí y pulsa <b>Guardar y probar</b>. Se guarda <b>solo en este navegador</b>; nunca se sube a GitHub.</li></ol>
        <p><input type="password" id="gkey" placeholder="Pega tu clave de Gemini" autocomplete="off" spellcheck="false">
        <button class="btn" id="gsave">Guardar y probar</button> <button class="btn sec" id="gdel">Borrar clave</button></p>
        <p id="gmsg" class="muted"></p>
        <p class="muted small">El plan gratuito tiene un límite de peticiones por minuto y por día, y Google puede usar los textos enviados para mejorar sus productos: no escribas datos personales en tus respuestas.</p>
      </details><div id="qs"></div></div>`;
    bindFiltro(root, () => views.desarrollo(root));

    const est = () => { $("#iaest", root).innerHTML = gKey() ? `✅ activada${localStorage.getItem(GMOD) ? " (" + escH(localStorage.getItem(GMOD)) + ")" : ""}` : "sin configurar"; };
    est();
    const cfg = $(".ia-cfg", root), msg = $("#gmsg", root);
    $("#gsave", root).onclick = async () => {
      const v = $("#gkey", root).value.trim(); if (!v) { msg.textContent = "Pega primero la clave."; return; }
      localStorage.setItem(GKEY, v); localStorage.removeItem(GMOD); msg.textContent = "Probando…";
      try {
        const ms = await gModelos(); localStorage.setItem(GMOD, ms[0]);
        msg.innerHTML = `✅ Funciona. Modelo: <select id="gmod">${ms.slice(0, 12).map(m => `<option>${escH(m)}</option>`).join("")}</select>`;
        $("#gmod", root).onchange = (e) => { localStorage.setItem(GMOD, e.target.value); est(); };
        $("#gkey", root).value = "";
      } catch (e) { localStorage.removeItem(GKEY); msg.textContent = "❌ " + e.message; }
      est();
    };
    $("#gdel", root).onclick = () => { localStorage.removeItem(GKEY); localStorage.removeItem(GMOD); msg.textContent = "Clave borrada de este navegador."; est(); };

    qs.forEach((q, i) => {
      const id = "d" + B.desarrollo.indexOf(q), d = q.d || 2;
      const el = h(`<div class="q">${temaTag(q.t)} ${meter(d)} ${auto[id] ? `<span class="tag">Última vez: ${escH(auto[id])}</span>` : ""}
        <div class="enun">${i + 1}. ${q.q}</div><textarea placeholder="Tu respuesta…"></textarea>
        <p class="acciones">${q.k ? `<button class="btn" data-a="claves">🔑 Conceptos clave</button>` : ""}
          <button class="btn" data-a="gemini">🤖 Corregir con Gemini</button>
          <button class="btn sec" data-a="claude">📋 Copiar para Claude</button>
          <button class="btn sec" data-a="gemweb">📋 Copiar para Gemini</button>
          <button class="btn sec" data-a="ver">👀 Respuesta modelo</button></p>
        <div class="claves-res" hidden></div><div class="ia-res" hidden></div>
        <div class="answer">${q.a}<p style="margin-top:.7rem"><b>¿Qué tal te ha salido?</b>
          <button class="btn sec" data-r="😀 Bien">😀 Bien</button> <button class="btn sec" data-r="😐 Regular">😐 Regular</button> <button class="btn sec" data-r="😟 Mal">😟 Mal</button></p></div></div>`);
      const ta = $("textarea", el), resp = () => ta.value.trim();
      const falta = () => { if (resp().length >= 15) return false; ta.focus(); ta.classList.add("bad"); setTimeout(() => ta.classList.remove("bad"), 1200); return true; };
      const marcados = new Set();
      const pintarClaves = () => {
        const cs = claves(q, resp()).map((c, j) => ({ ...c, ok: c.ok || marcados.has(j) }));
        const n = cs.filter(c => c.ok).length, pct = Math.round(n / cs.length * 100);
        const box = $(".claves-res", el); box.hidden = false;
        box.innerHTML = `<p><b>🔑 ${n} de ${cs.length} conceptos clave (${pct} %)</b> ${pct >= 80 ? "🎉 ¡Muy completa!" : pct >= 50 ? "👍 Bien, pero te dejas cosas." : "📚 Te faltan bastantes ideas."}</p>
          <div class="bar"><i style="width:${pct}%"></i></div>
          <div class="chips">${cs.map((c, j) => `<span class="chip ${c.ok ? "si" : "no"}" data-j="${j}" title="${c.ok ? "Encontrado" : "No lo encuentro: pulsa si lo has puesto con otras palabras"}">${c.ok ? "✅" : "❌"} ${escH(c.c)}</span>`).join("")}</div>
          <p class="muted small">Solo busco las palabras, no si están bien explicadas. ¿Lo has dicho con otras palabras? Pulsa el ❌ para marcarlo.</p>`;
        $$(".chip.no", box).forEach(ch => ch.onclick = () => { marcados.add(+ch.dataset.j); pintarClaves(); });
        auto[id] = `🔑 ${n}/${cs.length}`; save("autoeval", auto);
      };
      el.addEventListener("click", async (ev) => {
        const b = ev.target.closest("[data-a]"); if (!b) return;
        const a = b.dataset.a;
        if (a === "ver") { $(".answer", el).classList.toggle("show"); return; }
        if (falta()) return;
        if (a === "claves") { marcados.clear(); pintarClaves(); }
        else if (a === "claude") copiarYAbrir(promptIA(q, resp(), false), "https://claude.ai/new", el);
        else if (a === "gemweb") copiarYAbrir(promptIA(q, resp(), false), "https://gemini.google.com/app", el);
        else if (a === "gemini") {
          if (!gKey()) { cfg.open = true; cfg.scrollIntoView({ behavior: "smooth", block: "center" }); $("#gkey", root).focus(); msg.textContent = "Primero guarda tu clave gratuita de Gemini."; return; }
          const box = $(".ia-res", el); box.hidden = false; box.innerHTML = `⏳ Gemini está corrigiendo…`; b.disabled = true;
          try {
            const o = await corregirGemini(q, resp());
            box.innerHTML = iaHTML(o);
            registrar(q.t, o.nota >= 5, null, d);
            guardarResultado("🤖 Desarrollo IA", o.nota, 10, o.nota, 10, { t: String(q.t) });
            auto[id] = `🤖 ${o.nota.toFixed(1)}/10`; save("autoeval", auto);
            est();
          } catch (e) { box.innerHTML = `⚠️ ${escH(e.message)}`; }
          b.disabled = false;
        }
      });
      $$("[data-r]", el).forEach(b => b.onclick = () => { auto[id] = b.dataset.r; save("autoeval", auto); registrar(q.t, b.dataset.r.includes("Bien"), null, d); b.textContent = "✔ " + b.dataset.r; });
      $("#qs", root).appendChild(el);
    });
  };

  views.flash = function (root) {
    let cards = shuffle(sel(B.flash)), i = 0, sabidas = 0;
    root.innerHTML = `<div class="panel center"><h2 style="justify-content:center">🃏 Flashcards</h2>${filtroHTML()}
      <p class="muted">Haz clic en la tarjeta para darle la vuelta.</p>
      <div class="flash" id="fc"><div class="in"><div class="f"></div><div class="b"></div></div></div><p id="pos" class="muted"></p>
      <button class="btn sec" id="prev">⬅ Anterior</button> <button class="btn" id="si">👍 Me la sé</button>
      <button class="btn sec" id="no">🔁 Repasar</button> <button class="btn sec" id="next">Siguiente ➡</button></div>`;
    bindFiltro(root, () => views.flash(root));
    const fc = $("#fc", root);
    const show = () => {
      if (!cards.length) { $(".f", fc).textContent = "🎉 ¡Todas sabidas!"; $(".b", fc).textContent = ""; $("#pos", root).textContent = ""; return; }
      fc.classList.remove("flip"); const c = cards[i];
      setTimeout(() => { $(".f", fc).innerHTML = c.f; $(".b", fc).innerHTML = c.b; }, 150);
      $("#pos", root).textContent = `Tarjeta ${i + 1} de ${cards.length} · Tema ${c.t} · Sabidas: ${sabidas}`;
    };
    fc.onclick = () => fc.classList.toggle("flip");
    $("#next", root).onclick = () => { i = (i + 1) % cards.length; show(); };
    $("#prev", root).onclick = () => { i = (i - 1 + cards.length) % cards.length; show(); };
    $("#si", root).onclick = () => { sabidas++; cards.splice(i, 1); if (i >= cards.length) i = 0; show(); };
    $("#no", root).onclick = () => { cards.push(cards.splice(i, 1)[0]); show(); };
    show();
  };

  // ---------- 🎲 Aleatorio: mezcla de tipos, una pregunta cada vez ----------
  views.aleatorio = function (root) {
    const n = +load("n-aleatorio", 20);
    root.innerHTML = `<div class="panel"><h2>🎲 Modo aleatorio</h2>
      <p>Mezcla al azar <b>test, verdadero/falso, huecos y ordenar</b> de los temas y dificultades que elijas, de una en una, como si te preguntara el profesor en clase.</p>
      ${filtroHTML()}${difHTML()}
      <div class="filters noprint"><b>Nº preguntas:</b>${[10, 20, 30, 50].map(v => `<label><input type="radio" name="n" value="${v}" ${v === n ? "checked" : ""}>${v}</label>`).join("")}</div>
      <p class="muted" id="disp"></p><button class="btn" id="go">🎲 ¡Lanzar preguntas!</button><div id="zona"></div></div>`;
    bindFiltro(root, () => views.aleatorio(root));
    $$("input[name=n]", root).forEach(r => r.onchange = () => { save("n-aleatorio", +r.value); views.aleatorio(root); });
    const disp = pool(["test", "vf", "huecos", "ordenar"]);
    $("#disp", root).textContent = `Hay ${disp.length} preguntas disponibles con estos filtros.`;
    $("#go", root).onclick = () => {
      const items = shuffle(disp).slice(0, n); if (!items.length) return;
      $("#go", root).hidden = true;
      let i = 0, ok = 0, wOk = 0, wTot = 0;
      const z = $("#zona", root);
      const paso = () => {
        if (i >= items.length) {
          const pct = wTot ? wOk / wTot * 100 : 0;
          guardarResultado("Aleatorio", ok, items.length, wOk, wTot);
          z.innerHTML = `<div class="resumen center"><h3>Resultado</h3>${gauge(pct, "nivel").replace(/fill="(#\w+)">/, 'fill="#fff">')}
            <p style="font-size:1.2rem">Aciertos: <b>${ok}/${items.length}</b> · Nota: <b>${(ok / items.length * 10).toFixed(1)}</b><br>Nivel ponderado por dificultad: <b>${Math.round(pct)}%</b> — ${nivel(pct)}</p>
            <p>Guardado en tu historial.</p><button class="btn sec" id="otra">🎲 Otra tanda</button></div>`;
          $("#otra", z).onclick = () => views.aleatorio(root);
          return;
        }
        const it = items[i];
        const pct = wTot ? wOk / wTot * 100 : 0;
        z.innerHTML = `<div class="marcador"><div><div class="score">Pregunta ${i + 1} de ${items.length} · ✅ ${ok}</div><div class="bar"><i style="width:${i / items.length * 100}%"></i></div></div>
          <div class="center">${gauge(pct, "nivel")}<div class="muted">${i ? nivel(pct) : "Nivel demostrado"}</div></div></div>`;
        const c = card(it, i + 1, (good) => {
          wTot += it.d; if (good) { ok++; wOk += it.d; }
          const nx = h(`<p><button class="btn">${i + 1 < items.length ? "Siguiente ➡" : "Ver resultado 🏁"}</button></p>`);
          $("button", nx).onclick = () => { i++; paso(); };
          c.appendChild(nx); $("button", nx).focus();
        });
        z.appendChild(c);
      };
      paso();
    };
  };

  // ---------- ⏱️ Simulacro ----------
  views.simulacro = function (root) {
    root.innerHTML = `<div class="panel"><h2>⏱️ Simulacro de examen</h2>${filtroHTML()}${difHTML()}
      <p>20 preguntas tipo test al azar, <b>20 minutos</b>, sin ver las soluciones hasta el final. Nota normal y con penalización (cada fallo resta 1/3).</p>
      <button class="btn" id="go">▶ Empezar simulacro</button><div id="ex"></div></div>`;
    bindFiltro(root, () => views.simulacro(root));
    $("#go", root).onclick = () => {
      const items = shuffle(pool(["test"])).slice(0, 20); if (!items.length) return;
      const ex = $("#ex", root); $("#go", root).hidden = true;
      let secs = 20 * 60;
      ex.innerHTML = `<p class="score">⏳ <span id="tm">20:00</span> · Dificultad media: ${(items.reduce((s, x) => s + x.d, 0) / items.length).toFixed(1)} / 3</p>` + items.map((it, i) => {
        const q = it.q, orden = shuffle(q.o.map((txt, k) => ({ txt, k })));
        return `<div class="q" data-i="${i}">${temaTag(q.t)} ${meter(it.d)}<div class="enun">${i + 1}. ${q.q}</div>` +
          orden.map(o => `<label class="opt"><input type="radio" name="s${i}" value="${o.k}"> ${o.txt}</label>`).join("") + `<div class="expl" hidden></div></div>`;
      }).join("") + `<p><button class="btn" id="fin">✅ Entregar examen</button></p><div id="res"></div>`;
      const timer = setInterval(() => {
        secs--; $("#tm", ex).textContent = `${String(Math.floor(secs / 60)).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")}`;
        if (secs <= 0) corregir();
      }, 1000);
      function corregir() {
        clearInterval(timer);
        let ok = 0, ko = 0, wOk = 0, wTot = 0;
        items.forEach((it, i) => {
          const q = it.q, el = $(`.q[data-i="${i}"]`, ex), r = $(`input[name=s${i}]:checked`, el);
          $$("input", el).forEach(x => x.disabled = true);
          $$("label", el).forEach(l => { if (+$("input", l).value === q.a) l.classList.add("good"); });
          wTot += it.d;
          if (r) { if (+r.value === q.a) { ok++; wOk += it.d; } else { ko++; r.parentElement.classList.add("bad"); } }
          const e = $(".expl", el); e.hidden = false; e.innerHTML = (r ? (+r.value === q.a ? "✅ " : "❌ ") : "⚪ Sin contestar. ") + (q.e || "");
          if (r) registrar(q.t, +r.value === q.a, it.id, it.d);
        });
        const nota = ok / items.length * 10, notaP = Math.max(0, (ok - ko / 3) / items.length * 10), pct = wOk / wTot * 100;
        guardarResultado("Simulacro", ok, items.length, wOk, wTot, { np: +notaP.toFixed(1) });
        $("#res", ex).innerHTML = `<div class="resumen"><h3>Resultado</h3><p style="font-size:1.25rem">Aciertos: <b>${ok}</b> · Fallos: <b>${ko}</b> · En blanco: <b>${items.length - ok - ko}</b></p>
          <p style="font-size:1.25rem">Nota: <b>${nota.toFixed(1)}</b> · Con penalización: <b>${notaP.toFixed(1)}</b> · Nivel ponderado: <b>${Math.round(pct)}%</b></p>
          <p>${nota >= 9 ? "🏆 ¡Sobresaliente!" : nota >= 7 ? "💪 ¡Muy bien!" : nota >= 5 ? "👍 Aprobado, repasa los fallos." : "📚 Repasa los temas y vuelve a intentarlo."} Guardado en tu historial.</p></div>`;
        $("#fin", ex).hidden = true; $("#res", ex).scrollIntoView({ behavior: "smooth" });
      }
      $("#fin", ex).onclick = corregir;
    };
  };

  // ---------- 📈 Progreso ----------
  views.progreso = function (root) {
    const p = load("prog", {}), pd = load("progDif", {}), hist = getHist(), fallos = load("fallos", []);
    const pc = (x) => x && x.total ? Math.round(x.ok / x.total * 100) : null;
    const barra = (v) => `<div class="bar" style="width:140px;display:inline-block;vertical-align:middle"><i style="width:${v || 0}%"></i></div> ${v === null ? "—" : v + "%"}`;
    const graf = hist.length ? `<svg viewBox="0 0 840 150" style="width:100%;max-width:820px" font-size="10" font-family="Segoe UI,Arial">
      <line x1="30" y1="125" x2="830" y2="125" stroke="#cdd6e3"/><line x1="30" y1="65" x2="830" y2="65" stroke="#eef2f7" stroke-dasharray="4"/>
      <text x="2" y="129">0</text><text x="2" y="69">5</text><text x="2" y="12">10</text>
      ${hist.map((r, i) => { const hh = r.nota * 12, x = 40 + i * 40, col = r.nota >= 5 ? "#14a3a8" : "#c62839";
        return `<rect x="${x}" y="${125 - hh}" width="24" height="${hh}" rx="4" fill="${col}"><title>${r.f} · ${r.m}: ${r.nota}</title></rect><text x="${x + 12}" y="${120 - hh}" text-anchor="middle">${r.nota}</text><text x="${x + 12}" y="140" text-anchor="middle" fill="#5b6578">${r.f.slice(0, 5)}</text>`; }).join("")}</svg>` : "";
    root.innerHTML = `<div class="panel"><h2>📈 Tu progreso</h2>
      <p class="muted">Se guarda solo en este navegador: el historial de exámenes en una cookie y el resto en el almacenamiento local. No se envía a ningún sitio.</p>
      <h3>⏱️ Últimos exámenes (${hist.length}/20)</h3>${graf}
      ${hist.length ? `<table><tr><th>Fecha</th><th>Modo</th><th>Temas</th><th>Aciertos</th><th>Nota</th><th>Nivel ponderado</th></tr>${hist.slice().reverse().map(r => `<tr><td>${r.f}</td><td>${r.m}</td><td>${r.t ? "T" + r.t.split("").join(",") : "—"}</td><td>${r.ok}/${r.n}</td><td><b>${r.nota}</b>${r.np !== undefined ? ` <span class="muted">(pen. ${r.np})</span>` : ""}</td><td>${r.niv}% ${nivel(r.niv).split(" ")[0]}</td></tr>`).join("")}</table>` : "<p class='muted'>Aún no has terminado ningún examen. Completa una tanda de Test, Razonamiento, Aleatorio o un Simulacro.</p>"}
      <h3>📚 Aciertos por tema</h3><table><tr><th>Tema</th><th>Respondidas</th><th>% acierto</th></tr>
      ${Object.entries(B.temas).map(([n, nom]) => `<tr><td><b>T${n}</b> ${nom}</td><td>${(p[n] || {}).total || 0}</td><td>${barra(pc(p[n]))}</td></tr>`).join("")}</table>
      <h3>🎚️ Aciertos por dificultad</h3><table><tr><th>Dificultad</th><th>Respondidas</th><th>% acierto</th></tr>
      ${[1, 2, 3].map(d => `<tr><td>${meter(d)} <span class="muted">${DIF[d][1]}</span></td><td>${(pd[d] || {}).total || 0}</td><td>${barra(pc(pd[d]))}</td></tr>`).join("")}</table>
      <p class="muted">Si aciertas mucho en "Básica" y poco en "Difícil", estás memorizando más que comprendiendo: practica en 🧩 Razonamiento.</p>
      <p>❌ Preguntas test falladas pendientes de repasar: <b>${fallos.length}</b></p>
      <button class="btn sec" id="reset">🗑️ Borrar mi progreso</button></div>`;
    $("#reset", root).onclick = () => {
      if (!confirm("¿Seguro que quieres borrar tu progreso e historial de esta asignatura?")) return;
      ["prog", "progDif", "fallos", "hist", "autoeval", "simulacros"].forEach(k => localStorage.removeItem(KEY + k));
      document.cookie = `${CK}=; max-age=0; path=/`; views.progreso(root);
    };
  };

  // ---------- pestañas ----------
  function go(tab) {
    $$(".tabs button").forEach(b => b.classList.toggle("on", b.dataset.tab === tab));
    const apuntes = tab === "apuntes";
    $("#apuntes").hidden = !apuntes; $("nav.toc").hidden = !apuntes;
    $("#mainwrap").style.gridTemplateColumns = apuntes ? "" : "1fr";
    const v = $("#vista"); v.hidden = apuntes;
    if (!apuntes) views[tab](v);
    history.replaceState(null, "", "#" + tab);
    window.scrollTo(0, 0);
  }
  $$(".tabs button").forEach(b => b.onclick = () => go(b.dataset.tab));
  const ini = location.hash.slice(1);
  if (views[ini]) go(ini);

  // ---------- scroll-spy del índice ----------
  const links = $$("nav.toc a[href^='#']");
  const obs = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) links.forEach(a => a.classList.toggle("active", a.getAttribute("href") === "#" + e.target.id));
  }), { rootMargin: "-20% 0px -70% 0px" });
  $$("section.tema h2[id], section.tema[id]").forEach(x => obs.observe(x));
  links.forEach(a => a.addEventListener("click", () => { if ($("#apuntes").hidden) go("apuntes"); }));
})();
