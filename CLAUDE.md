# Apuntes TCAE — guía para Claude

Proyecto de apuntes de estudio del Grado Medio **Técnico en Cuidados Auxiliares de Enfermería (TCAE)**.
Cada asignatura se convierte en: (1) una **web interactiva** publicada en GitHub Pages y (2) un **PDF** ilustrado.
Idioma de todo el contenido: **español de España**, tono cercano y claro para un estudiante de FP.

## Estructura

```
src/<id>/config.json     ← nombre, siglas, icono, curso y lista de temas
src/<id>/temaN.html      ← contenido de cada tema (fragmento HTML, ver plantilla abajo)
src/<id>/preguntas*.js   ← banco de preguntas (window.BANCO); build.js une todos los preguntas*.js en orden alfabético
                           (preguntas.js = básico; preguntas2-razonamiento.js = casos y "ordenar", hace B.test.push(...))
assets/style.css         ← estilos comunes (web + impresión)
assets/app.js            ← motor interactivo (test, V/F, huecos, relacionar, desarrollo, flashcards, simulacro, progreso)
assets/img/              ← imágenes (solo libres: dominio público / CC, citar autor y licencia en el figcaption)
scripts/build.js         ← genera <id>/index.html, <id>/print.html, <id>/preguntas.js y la portada index.html
scripts/pdf.js           ← genera <id>/<SIGLAS>_apuntes.pdf con Chrome headless
<id>/                    ← SALIDA generada (no editar a mano)
```

Ids de asignaturas previstos (en `CICLO` de `scripts/build.js`): `tao`, `tbe`, `hmh`, `psap`, `oads`, `ret`, `fol`.
Si la asignatura no está en la lista, añádela a `CICLO`.

## Flujo para una asignatura nueva (o temas nuevos)

1. Leer los apuntes del usuario (.docx: descomprimir y extraer `word/document.xml`; .pdf: skill pdf).
2. Agente **tcae-redactor**: un `temaN.html` por tema en `src/<id>/` + `config.json`.
3. Agente **tcae-evaluador**: `src/<id>/preguntas.js` (o añadir preguntas de temas nuevos).
4. Agente **tcae-revisor**: revisa exactitud científica y formato; aplicar sus correcciones.
5. `node scripts/build.js <id>` y `node scripts/pdf.js <id>`.
6. Previsualizar con `.claude/launch.json` (servidor "apuntes", puerto 8765) y revisar con capturas.
7. `git add -A && git commit && git push` → GitHub Pages se actualiza solo.
   Repo: https://github.com/mario0909-dev/apuntes-tcae · Web: https://mario0909-dev.github.io/apuntes-tcae/

Los agentes 2 y 3 pueden ir en paralelo (ambos leen los apuntes originales).

## Plantilla de un tema (`src/<id>/temaN.html`)

```html
<section class="tema" id="tN" data-icon="🦷" data-title="Título corto">
<div class="tema-head"><div class="ico">🦷</div><div><small>Tema N</small><h1>Título completo</h1></div></div>
<h2 id="tN-1"><span class="n">1</span> Apartado</h2>   ← los h2 con id generan el índice lateral
...
<div class="resumen"><h3>⚡ Resumen exprés</h3><ul>…5 puntos…</ul></div>
</section>
```

Componentes disponibles (todos en `assets/style.css`):
- Resaltado: `<span class="key">` rojo = muy importante/examen · `<span class="term">` azul = términos ·
  `<span class="num">` naranja = cifras, temperaturas, tiempos · `<span class="ok">` verde = lo correcto.
- Cajas: `<div class="box ojo|info|fix|truco|def|video"><b class="t">Título</b>…</div>`
  (ojo = examen, info = ampliación, fix = corrección de los apuntes del usuario, truco = mnemotecnia,
  def = definición, video = enlaces).
- Tarjetas: `<div class="grid"><div class="card red|blue|green|orange|vio"><div class="ic">emoji</div><h4>…</h4><p>…</p></div></div>`
- `<table>`, `<figure>` + `<figcaption>`, SVG en línea, `<div class="chips"><span class="chip">…</span><span class="arrow">→</span>…</div>` para procesos.
- Odontograma: `.odonto` con `.t-i/.t-c/.t-p/.t-m` (ver `src/tao/tema4.html`).

## Reglas de contenido

- Conservar todo lo de los apuntes del usuario (es lo que pide su profesor). Reorganizar y redactar mejor.
- Si algo es incorrecto, corregirlo y avisar con una caja `box fix` que diga qué ponía y qué es lo correcto.
- Las ampliaciones que no estaban en los apuntes se marcan como tal (caja `info` o "(ampliación)").
- **Vídeos**: no inventar URLs de vídeos concretos. Usar enlaces de búsqueda de YouTube
  `https://www.youtube.com/results?search_query=...` o URLs verificadas.
- **Imágenes**: solo con licencia libre verificada (API de Wikimedia Commons: `prop=imageinfo&iiprop=url|extmetadata`).
  Descargar a `assets/img/` y citar autor/licencia.

## Banco de preguntas (`preguntas.js`)

Ver cabeceras de `src/tao/preguntas.js` y `src/tao/preguntas2-razonamiento.js`. Objetivo por tema: ~15 test básicos,
~12 test de razonamiento (`d:2` comprensión / `d:3` caso práctico), ~8 V/F (+2 con d:2), ~5 huecos, 2 relacionar,
2 ordenar (`{t,d,titulo,pasos:[orden correcto],e}`), 4 desarrollo, ~8 flashcards.
Campo `d` (dificultad 1–3): sin él cuenta como 1 (huecos = 2). Alimenta el medidor de dificultad, la pestaña 🧩 Razonamiento
(d ≥ 2), los filtros por dificultad y el "nivel ponderado". Las preguntas d:3 deben ser casos/aplicación donde no baste
con recordar la frase literal del tema. Opciones incorrectas plausibles; cada pregunta lleva explicación `e`.

El historial de exámenes (últimos 20) se guarda en la cookie `tcae_<SIGLAS>_hist` + localStorage.

Corrección de desarrollo (pestaña 🧾): 🔑 conceptos clave (campo `k`, sin IA), 📋 copiar un prompt de corrección para pegarlo en claude.ai o gemini.google.com,
y 🤖 Gemini dentro de la web con la clave gratuita de Google AI Studio que el usuario guarda en su navegador (`localStorage` `tcae-gemini-key`,
compartida por todas las asignaturas). Nunca poner claves de API en el repositorio (es público).

## Entorno (Windows)

- Python real: `C:/Users/mario/AppData/Local/Programs/Python/Python312/python.exe` (`python` en el PATH es el de Inkscape).
- Node y Chrome disponibles; `gh` autenticado como `mario0909-dev`.
