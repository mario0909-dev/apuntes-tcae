/* ===== Apuntes TCAE — motor interactivo =====
   Lee window.BANCO (preguntas.js de cada asignatura) y monta:
   Apuntes · Test · Verdadero/Falso · Huecos · Relacionar · Desarrollo · Flashcards · Simulacro · Progreso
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
  const save = (k, v) => localStorage.setItem(KEY + k, JSON.stringify(v));
  const temaTag = (t) => `<span class="tag">Tema ${t}</span>`;

  // ---------- progreso ----------
  function registrar(tipo, t, ok, id) {
    const p = load("prog", {});
    p[t] = p[t] || { ok: 0, total: 0 };
    p[t].total++; if (ok) p[t].ok++;
    save("prog", p);
    if (id) {
      const f = new Set(load("fallos", []));
      ok ? f.delete(id) : f.add(id);
      save("fallos", [...f]);
    }
  }

  // ---------- filtro de temas ----------
  let temasSel = new Set(load("temasSel", Object.keys(B.temas).map(Number)));
  function filtroHTML() {
    return `<div class="filters noprint"><b>Temas:</b>` +
      Object.entries(B.temas).map(([n, nom]) =>
        `<label title="${nom}"><input type="checkbox" data-t="${n}" ${temasSel.has(+n) ? "checked" : ""}>T${n}</label>`).join("") +
      `</div>`;
  }
  function bindFiltro(root, rerender) {
    $$(".filters input", root).forEach(cb => cb.onchange = () => {
      cb.checked ? temasSel.add(+cb.dataset.t) : temasSel.delete(+cb.dataset.t);
      save("temasSel", [...temasSel]); rerender();
    });
  }
  const sel = (arr) => arr.filter(x => temasSel.has(x.t));

  // ---------- vistas ----------
  const views = {};

  views.test = function (root, opts = {}) {
    const n = opts.n || +load("testN", 15);
    let pool = sel(B.test).map((q, i) => ({ ...q, id: "test-" + B.test.indexOf(q) }));
    if (opts.soloFallos) { const f = new Set(load("fallos", [])); pool = pool.filter(q => f.has(q.id)); }
    const qs = shuffle(pool).slice(0, n === 999 ? pool.length : n);
    let ok = 0, done = 0;
    root.innerHTML = `<div class="panel"><h2>📝 Preguntas tipo test</h2>${filtroHTML()}
      <div class="filters noprint"><b>Nº preguntas:</b>
        ${[10, 15, 25, 999].map(v => `<label><input type="radio" name="n" value="${v}" ${v === n ? "checked" : ""}>${v === 999 ? "Todas" : v}</label>`).join("")}
        <button class="btn sec" id="fallos">🔁 Repasar mis fallos (${load("fallos", []).filter(x => x.startsWith("test")).length})</button>
        <button class="btn sec" id="nuevo">🔀 Nuevo test</button></div>
      <div class="score" id="sc">0 / ${qs.length}</div><div class="bar"><i id="br" style="width:0"></i></div>
      ${qs.length ? "" : "<p class='muted'>No hay preguntas con este filtro.</p>"}
      <div id="qs"></div></div>`;
    bindFiltro(root, () => views.test(root));
    $$("input[name=n]", root).forEach(r => r.onchange = () => { save("testN", +r.value); views.test(root); });
    $("#fallos", root).onclick = () => views.test(root, { soloFallos: true, n: 999 });
    $("#nuevo", root).onclick = () => views.test(root);
    const box = $("#qs", root);
    qs.forEach((q, i) => {
      const orden = shuffle(q.o.map((txt, k) => ({ txt, k })));
      const el = h(`<div class="q">${temaTag(q.t)} <div class="enun">${i + 1}. ${q.q}</div>
        ${orden.map(o => `<button class="opt" data-k="${o.k}">${o.txt}</button>`).join("")}<div class="expl" hidden></div></div>`);
      $$(".opt", el).forEach(b => b.onclick = () => {
        if (el.dataset.done) return; el.dataset.done = 1;
        const good = +b.dataset.k === q.a;
        b.classList.add(good ? "good" : "bad");
        $$(".opt", el).find(x => +x.dataset.k === q.a).classList.add("good");
        const ex = $(".expl", el); ex.hidden = false; ex.innerHTML = (good ? "✅ <b>¡Correcto!</b> " : "❌ <b>Incorrecto.</b> ") + (q.e || "");
        done++; if (good) ok++;
        registrar("test", q.t, good, q.id);
        $("#sc", root).textContent = `${ok} / ${qs.length}` + (done === qs.length ? `  ·  Nota: ${(ok / qs.length * 10).toFixed(1)}` : "");
        $("#br", root).style.width = (done / qs.length * 100) + "%";
      });
      box.appendChild(el);
    });
  };

  views.vf = function (root) {
    const qs = shuffle(sel(B.vf));
    let ok = 0, done = 0;
    root.innerHTML = `<div class="panel"><h2>✔️ Verdadero o falso</h2>${filtroHTML()}
      <div class="score" id="sc">0 / ${qs.length}</div><div class="bar"><i id="br" style="width:0"></i></div><div id="qs"></div></div>`;
    bindFiltro(root, () => views.vf(root));
    qs.forEach((q, i) => {
      const el = h(`<div class="q">${temaTag(q.t)}<div class="enun">${i + 1}. ${q.q}</div>
        <button class="opt" data-v="1" style="display:inline-block;width:auto">✔️ Verdadero</button>
        <button class="opt" data-v="0" style="display:inline-block;width:auto">✖️ Falso</button><div class="expl" hidden></div></div>`);
      $$(".opt", el).forEach(b => b.onclick = () => {
        if (el.dataset.done) return; el.dataset.done = 1;
        const good = (b.dataset.v === "1") === q.a;
        b.classList.add(good ? "good" : "bad");
        const ex = $(".expl", el); ex.hidden = false;
        ex.innerHTML = (good ? "✅ " : "❌ ") + `Es <b>${q.a ? "VERDADERO" : "FALSO"}</b>. ${q.e || ""}`;
        done++; if (good) ok++; registrar("vf", q.t, good);
        $("#sc", root).textContent = `${ok} / ${qs.length}`; $("#br", root).style.width = (done / qs.length * 100) + "%";
      });
      $("#qs", root).appendChild(el);
    });
  };

  views.huecos = function (root) {
    const qs = shuffle(sel(B.huecos));
    root.innerHTML = `<div class="panel"><h2>✍️ Completa los huecos</h2>${filtroHTML()}
      <p class="muted">Escribe la palabra y pulsa Enter o "Comprobar". No importan las tildes ni las mayúsculas.</p><div id="qs"></div></div>`;
    bindFiltro(root, () => views.huecos(root));
    qs.forEach((q, i) => {
      const el = h(`<div class="q">${temaTag(q.t)}<div class="enun">${i + 1}. ${q.q.replace("___", '<input class="hueco" autocomplete="off">')}</div>
        <button class="btn sec">Comprobar</button> <span class="expl" hidden></span></div>`);
      const inp = $("input", el), ex = $(".expl", el);
      const check = () => {
        const good = q.a.some(a => norm(a) === norm(inp.value));
        inp.classList.remove("good", "bad"); inp.classList.add(good ? "good" : "bad");
        ex.hidden = false; ex.innerHTML = good ? "✅ ¡Bien!" : `❌ Respuesta: <b>${q.a[0]}</b>`;
        if (!el.dataset.done) { el.dataset.done = 1; registrar("huecos", q.t, good); }
      };
      $("button", el).onclick = check; inp.onkeydown = e => { if (e.key === "Enter") check(); };
      $("#qs", root).appendChild(el);
    });
  };

  views.relaciona = function (root) {
    const sets = sel(B.relaciona);
    root.innerHTML = `<div class="panel"><h2>🔗 Relaciona</h2>${filtroHTML()}<div id="qs"></div></div>`;
    bindFiltro(root, () => views.relaciona(root));
    sets.forEach(s => {
      const der = shuffle(s.pares.map(p => p[1]));
      const el = h(`<div class="q">${temaTag(s.t)}<div class="enun">${s.titulo}</div><div class="match">
        ${s.pares.map((p, i) => `<div><b>${p[0]}</b></div><select data-i="${i}"><option value="">— elige —</option>${der.map(d => `<option>${d}</option>`).join("")}</select>`).join("")}
        </div><p><button class="btn sec">Comprobar</button> <span class="expl" hidden></span></p></div>`);
      $("button", el).onclick = () => {
        let ok = 0;
        $$("select", el).forEach(sl => { const g = sl.value === s.pares[+sl.dataset.i][1]; if (g) ok++; sl.classList.remove("good", "bad"); sl.classList.add(g ? "good" : "bad"); });
        const ex = $(".expl", el); ex.hidden = false; ex.innerHTML = `${ok === s.pares.length ? "🎉" : "🔎"} ${ok} de ${s.pares.length} correctas`;
        if (!el.dataset.done) { el.dataset.done = 1; registrar("relaciona", s.t, ok === s.pares.length); }
      };
      $("#qs", root).appendChild(el);
    });
  };

  views.desarrollo = function (root) {
    const qs = sel(B.desarrollo);
    const auto = load("autoeval", {});
    root.innerHTML = `<div class="panel"><h2>🧾 Preguntas de desarrollo</h2>${filtroHTML()}
      <p class="muted">Escribe tu respuesta (o dila en voz alta), después mira la respuesta modelo y autoevalúate.</p><div id="qs"></div></div>`;
    bindFiltro(root, () => views.desarrollo(root));
    qs.forEach((q, i) => {
      const id = "d" + B.desarrollo.indexOf(q);
      const el = h(`<div class="q">${temaTag(q.t)} ${auto[id] ? `<span class="tag">Última vez: ${auto[id]}</span>` : ""}
        <div class="enun">${i + 1}. ${q.q}</div><textarea placeholder="Tu respuesta…"></textarea>
        <p><button class="btn">👀 Ver respuesta modelo</button></p>
        <div class="answer">${q.a}<p style="margin-top:.7rem"><b>¿Qué tal te ha salido?</b>
          <button class="btn sec" data-r="😀 Bien">😀 Bien</button> <button class="btn sec" data-r="😐 Regular">😐 Regular</button> <button class="btn sec" data-r="😟 Mal">😟 Mal</button></p></div></div>`);
      $(".btn", el).onclick = () => $(".answer", el).classList.toggle("show");
      $$("[data-r]", el).forEach(b => b.onclick = () => {
        auto[id] = b.dataset.r; save("autoeval", auto);
        registrar("desarrollo", q.t, b.dataset.r.includes("Bien"));
        b.textContent = "✔ " + b.dataset.r;
      });
      $("#qs", root).appendChild(el);
    });
  };

  views.flash = function (root) {
    let cards = shuffle(sel(B.flash)), i = 0, sabidas = 0;
    root.innerHTML = `<div class="panel center"><h2 style="justify-content:center">🃏 Flashcards</h2>${filtroHTML()}
      <p class="muted">Haz clic en la tarjeta para darle la vuelta.</p>
      <div class="flash" id="fc"><div class="in"><div class="f"></div><div class="b"></div></div></div>
      <p id="pos" class="muted"></p>
      <button class="btn sec" id="prev">⬅ Anterior</button>
      <button class="btn" id="si">👍 Me la sé</button>
      <button class="btn sec" id="no">🔁 Repasar</button>
      <button class="btn sec" id="next">Siguiente ➡</button></div>`;
    bindFiltro(root, () => views.flash(root));
    const fc = $("#fc", root);
    const show = () => {
      if (!cards.length) { $(".f", fc).textContent = "No hay tarjetas con este filtro"; return; }
      fc.classList.remove("flip");
      const c = cards[i];
      setTimeout(() => { $(".f", fc).innerHTML = c.f; $(".b", fc).innerHTML = c.b; }, 150);
      $("#pos", root).textContent = `Tarjeta ${i + 1} de ${cards.length} · Tema ${c.t} · Sabidas: ${sabidas}`;
    };
    fc.onclick = () => fc.classList.toggle("flip");
    $("#next", root).onclick = () => { i = (i + 1) % cards.length; show(); };
    $("#prev", root).onclick = () => { i = (i - 1 + cards.length) % cards.length; show(); };
    $("#si", root).onclick = () => { sabidas++; cards.splice(i, 1); if (i >= cards.length) i = 0; if (!cards.length) { $(".f", fc).textContent = "🎉 ¡Todas sabidas!"; $(".b", fc).textContent = ""; $("#pos", root).textContent = ""; return; } show(); };
    $("#no", root).onclick = () => { cards.push(cards.splice(i, 1)[0]); show(); };
    show();
  };

  views.simulacro = function (root) {
    root.innerHTML = `<div class="panel"><h2>⏱️ Simulacro de examen</h2>${filtroHTML()}
      <p>20 preguntas tipo test al azar de los temas marcados, <b>20 minutos</b>, sin ver las soluciones hasta el final.
      Se calcula la nota normal y la nota con penalización (cada fallo resta 1/3 de acierto, como en muchos exámenes).</p>
      <button class="btn" id="go">▶ Empezar simulacro</button><div id="ex"></div></div>`;
    bindFiltro(root, () => views.simulacro(root));
    $("#go", root).onclick = () => {
      const qs = shuffle(sel(B.test)).slice(0, 20);
      const ex = $("#ex", root); $("#go", root).hidden = true;
      let secs = 20 * 60;
      ex.innerHTML = `<p class="score">⏳ <span id="tm">20:00</span></p>` + qs.map((q, i) => {
        const orden = shuffle(q.o.map((txt, k) => ({ txt, k })));
        return `<div class="q" data-i="${i}">${temaTag(q.t)}<div class="enun">${i + 1}. ${q.q}</div>` +
          orden.map(o => `<label class="opt"><input type="radio" name="s${i}" value="${o.k}"> ${o.txt}</label>`).join("") +
          `<div class="expl" hidden></div></div>`;
      }).join("") + `<p><button class="btn" id="fin">✅ Entregar examen</button></p><div id="res"></div>`;
      const timer = setInterval(() => {
        secs--; $("#tm", ex).textContent = `${String(Math.floor(secs / 60)).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")}`;
        if (secs <= 0) corregir();
      }, 1000);
      function corregir() {
        clearInterval(timer);
        let ok = 0, ko = 0;
        qs.forEach((q, i) => {
          const el = $(`.q[data-i="${i}"]`, ex), r = $(`input[name=s${i}]:checked`, el);
          $$("input", el).forEach(x => x.disabled = true);
          $$("label", el).forEach(l => { if (+$("input", l).value === q.a) l.classList.add("good"); });
          if (r) { if (+r.value === q.a) ok++; else { ko++; r.parentElement.classList.add("bad"); } }
          const e = $(".expl", el); e.hidden = false; e.innerHTML = (r ? (+r.value === q.a ? "✅ " : "❌ ") : "⚪ Sin contestar. ") + (q.e || "");
          if (r) registrar("test", q.t, +r.value === q.a, "test-" + B.test.indexOf(q));
        });
        const nota = ok / qs.length * 10, notaP = Math.max(0, (ok - ko / 3) / qs.length * 10);
        const hist = load("simulacros", []); hist.push({ f: new Date().toLocaleDateString("es-ES"), nota: +nota.toFixed(1), notaP: +notaP.toFixed(1) }); save("simulacros", hist.slice(-20));
        $("#res", ex).innerHTML = `<div class="resumen"><h3>Resultado</h3><p style="font-size:1.3rem">Aciertos: <b>${ok}</b> · Fallos: <b>${ko}</b> · En blanco: <b>${qs.length - ok - ko}</b></p>
          <p style="font-size:1.3rem">Nota: <b>${nota.toFixed(1)}</b> · Con penalización: <b>${notaP.toFixed(1)}</b></p>
          <p>${nota >= 9 ? "🏆 ¡Sobresaliente!" : nota >= 7 ? "💪 ¡Muy bien!" : nota >= 5 ? "👍 Aprobado, sigue repasando los fallos." : "📚 Repasa los temas y vuelve a intentarlo."}</p></div>`;
        $("#fin", ex).hidden = true; $("#res", ex).scrollIntoView({ behavior: "smooth" });
      }
      $("#fin", ex).onclick = corregir;
    };
  };

  views.progreso = function (root) {
    const p = load("prog", {}), sims = load("simulacros", []), fallos = load("fallos", []);
    root.innerHTML = `<div class="panel"><h2>📈 Tu progreso</h2>
      <p class="muted">Se guarda en este navegador (no se envía a ningún sitio).</p>
      <table><tr><th>Tema</th><th>Aciertos</th><th>Respondidas</th><th>% acierto</th></tr>
      ${Object.entries(B.temas).map(([n, nom]) => { const x = p[n] || { ok: 0, total: 0 }; const pc = x.total ? Math.round(x.ok / x.total * 100) : 0;
        return `<tr><td><b>T${n}</b> ${nom}</td><td>${x.ok}</td><td>${x.total}</td><td><div class="bar" style="width:140px;display:inline-block;vertical-align:middle"><i style="width:${pc}%"></i></div> ${x.total ? pc + "%" : "—"}</td></tr>`; }).join("")}
      </table>
      <p>❌ Preguntas test falladas pendientes de repasar: <b>${fallos.length}</b></p>
      <h3>⏱️ Simulacros</h3>${sims.length ? `<table><tr><th>Fecha</th><th>Nota</th><th>Con penalización</th></tr>${sims.slice().reverse().map(s => `<tr><td>${s.f}</td><td>${s.nota}</td><td>${s.notaP}</td></tr>`).join("")}</table>` : "<p class='muted'>Aún no has hecho ningún simulacro.</p>"}
      <button class="btn sec" id="reset">🗑️ Borrar mi progreso</button></div>`;
    $("#reset", root).onclick = () => { if (confirm("¿Seguro que quieres borrar tu progreso de esta asignatura?")) { ["prog", "fallos", "simulacros", "autoeval"].forEach(k => localStorage.removeItem(KEY + k)); views.progreso(root); } };
  };

  // ---------- pestañas ----------
  function go(tab) {
    $$(".tabs button").forEach(b => b.classList.toggle("on", b.dataset.tab === tab));
    const apuntes = tab === "apuntes";
    $("#apuntes").hidden = !apuntes; $("nav.toc").hidden = !apuntes;
    $("#mainwrap").style.gridTemplateColumns = apuntes ? "" : "1fr";
    const v = $("#vista"); v.hidden = apuntes;
    if (!apuntes) { views[tab](v); }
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
