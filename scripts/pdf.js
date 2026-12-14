#!/usr/bin/env node
/* Genera el PDF de una asignatura a partir de <id>/print.html usando Chrome/Edge en modo headless.
   Uso: node scripts/pdf.js tao      → tao/TAO_apuntes.pdf
   (Ejecuta antes: node scripts/build.js) */
const http = require("http"), fs = require("fs"), path = require("path"), { execFile } = require("child_process");
const ROOT = path.join(__dirname, "..");
const id = process.argv[2];
if (!id) { console.error("Uso: node scripts/pdf.js <asignatura>"); process.exit(1); }
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, "src", id, "config.json"), "utf8"));
const browsers = [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
];
const exe = browsers.find(b => fs.existsSync(b));
if (!exe) { console.error("No encuentro Chrome ni Edge."); process.exit(1); }
const types = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg" };
const srv = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split("?")[0]));
  if (!p.startsWith(ROOT) || !fs.existsSync(p)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "Content-Type": types[path.extname(p)] || "application/octet-stream" });
  fs.createReadStream(p).pipe(res);
}).listen(0, "127.0.0.1", () => {
  const out = path.join(ROOT, id, `${cfg.siglas}_apuntes.pdf`);
  fs.rmSync(out, { force: true });
  const url = `http://127.0.0.1:${srv.address().port}/${id}/print.html`;
  execFile(exe, ["--headless=new", "--disable-gpu", "--no-pdf-header-footer", "--virtual-time-budget=8000",
      `--print-to-pdf=${out}`, url], { timeout: 180000 }, (err) => {
    srv.close();
    if (err && !fs.existsSync(out)) { console.error("Error al generar el PDF:", err.message); process.exit(1); }
    console.log("✔ PDF:", out, Math.round(fs.statSync(out).size / 1024) + " KB");
  });
});
