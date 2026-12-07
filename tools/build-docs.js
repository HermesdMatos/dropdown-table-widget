// Gera a documentação a partir da fonte única docs/DOCUMENTACAO.md (sem dependências npm).
//
//   node tools/build-docs.js            → docs/DOCUMENTACAO.pdf (Chrome/Edge headless)
//                                         + docs/DOCUMENTACAO.docx (Word instalado, só Windows)
//   node tools/build-docs.js --pdf      → só o PDF
//
// Edite apenas o .md: o .pdf e o .docx são saída deste script e não devem ser editados à mão.
// Os diagramas ```mermaid são desenhados pelo mermaid (jsDelivr), então precisa de internet.
const { execFile, execFileSync } = require("child_process");
const fs = require("fs");
const http = require("http");
const os = require("os");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const SRC = path.join(ROOT, "docs", "DOCUMENTACAO.md");
const OUT_DIR = path.join(ROOT, "dist", "docs");
const PDF = path.join(ROOT, "docs", "DOCUMENTACAO.pdf");
const DOCX = path.join(ROOT, "docs", "DOCUMENTACAO.docx");
const MERMAID = "https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.min.js";

// ── markdown → HTML (o subconjunto usado na documentação) ──
function esc(s) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }

function slug(s) {
  return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\w\s-]/g, "").trim().replace(/\s+/g, "-");
}

function inline(s) {
  const codes = [];
  s = s.replace(/`([^`]+)`/g, (m, c) => { codes.push("<code>" + esc(c) + "</code>"); return "\u0000" + (codes.length - 1) + "\u0000"; });
  s = esc(s)
    .replace(/&lt;br\s*\/?&gt;/g, "<br>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*\w])\*([^*\s][^*]*)\*(?!\w)/g, "$1<em>$2</em>")
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, t, u) => '<a href="' + u.replace(/"/g, "&quot;") + '">' + t + "</a>");
  return s.replace(/\u0000(\d+)\u0000/g, (m, i) => codes[Number(i)]);
}

function splitRow(line) {
  let t = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  const cells = [];
  let cur = "", inCode = false;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (ch === "\\" && t[i + 1] === "|") { cur += "|"; i++; continue; }
    if (ch === "`") { inCode = !inCode; }
    if (ch === "|" && !inCode) { cells.push(cur.trim()); cur = ""; continue; }
    cur += ch;
  }
  cells.push(cur.trim());
  return cells;
}

function mdToHtml(md) {
  const lines = md.replace(/\r\n/g, "\n").split("\n");
  const out = [];
  const toc = [];
  let i = 0;
  const listStack = []; // { type, indent }
  function closeLists(indent) {
    while (listStack.length && listStack[listStack.length - 1].indent >= indent) {
      out.push("</li></" + listStack.pop().type + ">");
    }
  }
  while (i < lines.length) {
    const line = lines[i];
    const fence = line.match(/^```(\w*)/);
    if (fence) {
      closeLists(0);
      const lang = fence[1];
      const body = [];
      i++;
      while (i < lines.length && !/^```/.test(lines[i])) { body.push(lines[i]); i++; }
      i++;
      if (lang === "mermaid") { out.push('<div class="diagram"><pre class="mermaid">' + esc(body.join("\n")) + "</pre></div>"); }
      else { out.push("<pre><code>" + esc(body.join("\n")) + "</code></pre>"); }
      continue;
    }
    const h = line.match(/^(#{1,6})\s+(.*)$/);
    if (h) {
      closeLists(0);
      const level = h[1].length, text = h[2].trim(), id = slug(text);
      if (level === 2 || level === 3) { toc.push({ level, text, id }); }
      out.push("<h" + level + ' id="' + id + '">' + inline(text) + "</h" + level + ">");
      i++; continue;
    }
    if (/^\s*\|/.test(line) && i + 1 < lines.length && /^\s*\|?\s*:?-{3,}/.test(lines[i + 1])) {
      closeLists(0);
      const head = splitRow(line);
      i += 2;
      const rows = [];
      while (i < lines.length && /^\s*\|/.test(lines[i])) { rows.push(splitRow(lines[i])); i++; }
      out.push("<table><thead><tr>" + head.map((c) => "<th>" + inline(c) + "</th>").join("") + "</tr></thead><tbody>" +
        rows.map((r) => "<tr>" + r.map((c) => "<td>" + inline(c) + "</td>").join("") + "</tr>").join("") + "</tbody></table>");
      continue;
    }
    if (/^>/.test(line)) {
      closeLists(0);
      const body = [];
      while (i < lines.length && /^>/.test(lines[i])) { body.push(lines[i].replace(/^>\s?/, "")); i++; }
      out.push("<blockquote>" + body.map(inline).join("<br>") + "</blockquote>");
      continue;
    }
    if (/^\s*(-{3,}|\*{3,})\s*$/.test(line)) { closeLists(0); out.push("<hr>"); i++; continue; }
    const li = line.match(/^(\s*)([-*]|\d+\.)\s+(.*)$/);
    if (li) {
      const indent = li[1].length, type = /\d/.test(li[2]) ? "ol" : "ul";
      const top = listStack[listStack.length - 1];
      if (!top || indent > top.indent) {
        listStack.push({ type, indent });
        out.push("<" + type + (type === "ol" && li[2] !== "1." ? ' start="' + parseInt(li[2], 10) + '"' : "") + "><li>");
      } else {
        closeLists(indent + 1);
        const cur = listStack[listStack.length - 1];
        if (cur && cur.indent === indent && cur.type !== type) { closeLists(indent); listStack.push({ type, indent }); out.push("<" + type + "><li>"); }
        else if (cur) { out.push("</li><li>"); }
        else { listStack.push({ type, indent }); out.push("<" + type + "><li>"); }
      }
      out.push(inline(li[3]));
      i++; continue;
    }
    if (/^\s*$/.test(line)) {
      // linha em branco só fecha a lista se o próximo bloco não continuar nela
      const next = lines[i + 1] || "";
      if (!/^(\s*)([-*]|\d+\.)\s+/.test(next) && !/^\s{2,}\S/.test(next)) { closeLists(0); }
      i++; continue;
    }
    if (listStack.length && /^\s{2,}\S/.test(line)) { out.push(" " + inline(line.trim())); i++; continue; }
    closeLists(0);
    const para = [];
    while (i < lines.length && lines[i].trim() && !/^(#{1,6}\s|```|>|\s*\||\s*([-*]|\d+\.)\s|\s*-{3,}\s*$)/.test(lines[i])) { para.push(lines[i].trim()); i++; }
    if (para.length) { out.push("<p>" + inline(para.join(" ")) + "</p>"); } else { out.push("<p>" + inline(line.trim()) + "</p>"); i++; }
  }
  closeLists(0);
  return { body: out.join("\n"), toc };
}

function page(md, png) {
  const { body } = mdToHtml(md); // o próprio .md já tem o Sumário
  const title = (md.match(/^#\s+(.*)$/m) || [])[1] || "Documentação";
  return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>${esc(title)}</title>
<style>
  @page { size: A4; margin: 16mm 14mm; }
  body { font-family: "Segoe UI", Arial, sans-serif; font-size: 10.5pt; line-height: 1.45; color: #1d2d3e; }
  h1 { font-size: 20pt; color: #0a6ed1; } h2 { font-size: 15pt; color: #0a6ed1; border-bottom: 1px solid #d9d9d9; padding-bottom: 3px; margin-top: 22px; break-after: avoid; }
  h3 { font-size: 12pt; break-after: avoid; } h4 { font-size: 11pt; break-after: avoid; }
  table { border-collapse: collapse; width: 100%; margin: 8px 0; font-size: 9pt; }
  th, td { border: 1px solid #c8c8c8; padding: 4px 6px; vertical-align: top; text-align: left; }
  th { background: #eef4fb; } tr { break-inside: avoid; }
  code { font-family: Consolas, monospace; font-size: 9pt; background: #f3f3f3; padding: 0 2px; }
  pre { background: #f6f8fa; border: 1px solid #e1e4e8; padding: 8px; font-size: 8.5pt; white-space: pre-wrap; break-inside: avoid; }
  pre code { background: none; padding: 0; }
  blockquote { border-left: 4px solid #0a6ed1; margin: 8px 0; padding: 4px 10px; background: #f5f9fd; }
  .diagram { text-align: center; margin: 10px 0; break-inside: avoid; }
  .diagram pre.mermaid { background: none; border: none; }
  .diagram svg, .diagram img { max-width: 100%; height: auto; }
</style></head><body>
${body}
<script src="${MERMAID}"></script>
<script>
(async function() {
  var done = function(msg) { var d = document.createElement("div"); d.id = "build-status"; d.textContent = msg; d.style.display = "none"; document.body.appendChild(d); };
  try {
    mermaid.initialize({ startOnLoad: false, securityLevel: "loose", theme: "default",
      flowchart: { htmlLabels: false }, htmlLabels: false });
    await mermaid.run({ querySelector: ".mermaid" });
    ${png ? "await toPng();" : ""}
    done("ok");
  } catch (e) { done("erro: " + e.message); }
  async function toPng() {
    var svgs = Array.prototype.slice.call(document.querySelectorAll(".diagram svg"));
    for (var k = 0; k < svgs.length; k++) {
      var svg = svgs[k], box = svg.getBoundingClientRect();
      var w = Math.ceil(box.width), hgt = Math.ceil(box.height), scale = 2;
      svg.setAttribute("width", w); svg.setAttribute("height", hgt);
      var data = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(svg));
      var img = new Image();
      await new Promise(function(res, rej) { img.onload = res; img.onerror = function() { rej(new Error("diagrama " + (k + 1))); }; img.src = data; });
      var c = document.createElement("canvas"); c.width = w * scale; c.height = hgt * scale;
      var ctx = c.getContext("2d"); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height); ctx.scale(scale, scale); ctx.drawImage(img, 0, 0, w, hgt);
      var out = document.createElement("img"); out.src = c.toDataURL("image/png"); out.width = Math.min(w, 640);
      svg.parentNode.parentNode.replaceChild(out, svg.parentNode);
    }
  }
})();
</script></body></html>`;
}

function findBrowser() {
  const c = [process.env.CHROME_PATH,
    "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium"];
  for (const p of c) { if (p && fs.existsSync(p)) { return p; } }
  throw new Error("Chrome/Edge não encontrado. Informe o caminho em CHROME_PATH.");
}

// Servidor local: o Chrome não carrega script externo em página file:// com tanta facilidade
function serve(dir) {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const f = path.join(dir, decodeURIComponent(req.url.split("?")[0]).replace(/^\/+/, ""));
      if (!f.startsWith(dir) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      fs.createReadStream(f).pipe(res);
    });
    srv.listen(0, "127.0.0.1", () => resolve(srv));
  });
}

// Assíncrono: o servidor acima roda neste mesmo processo e precisa responder enquanto o Chrome carrega
async function chrome(browser, args) {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "dt-docs-"));
  try {
    return await new Promise((resolve, reject) => execFile(browser, ["--headless=new", "--disable-gpu", "--no-sandbox", "--no-first-run",
      "--no-default-browser-check", "--user-data-dir=" + profile, "--virtual-time-budget=30000"].concat(args),
    { encoding: "utf8", maxBuffer: 256 * 1024 * 1024, timeout: 180000 }, (err, stdout) => (err ? reject(err) : resolve(stdout))));
  } finally {
    try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) { /* perfil temporário */ }
  }
}

function wordToDocx(htmlFile, docxFile) {
  const ps = [
    "$ErrorActionPreference = 'Stop'",
    "$w = New-Object -ComObject Word.Application",
    "$w.Visible = $false",
    "try {",
    "  $d = $w.Documents.Open('" + htmlFile.replace(/'/g, "''") + "', $false, $true)",
    "  foreach ($s in @($d.InlineShapes)) { if ($s.LinkFormat) { $s.LinkFormat.SavePictureWithDocument = $true; $s.LinkFormat.BreakLink() } }",
    "  $d.SaveAs2('" + docxFile.replace(/'/g, "''") + "', 16)",
    "  $d.Close($false)",
    "} finally { $w.Quit() }"
  ].join("\n");
  execFileSync("powershell", ["-NoProfile", "-NonInteractive", "-Command", ps], { stdio: ["ignore", "inherit", "inherit"], timeout: 300000 });
}

async function main() {
  const onlyPdf = process.argv.includes("--pdf");
  const md = fs.readFileSync(SRC, "utf8");
  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUT_DIR, "doc.html"), page(md, false));
  fs.writeFileSync(path.join(OUT_DIR, "doc-png.html"), page(md, true));
  const browser = findBrowser();
  const srv = await serve(OUT_DIR);
  const base = "http://127.0.0.1:" + srv.address().port + "/";
  try {
    // Confere se os diagramas foram desenhados antes de gerar a saída
    const dom = await chrome(browser, ["--dump-dom", base + "doc.html"]);
    const status = (dom.match(/id="build-status"[^>]*>([^<]*)</) || [])[1];
    if (status !== "ok") { throw new Error("Diagramas não renderizados: " + (status || "sem resposta (internet / jsDelivr?)")); }
    await chrome(browser, ["--print-to-pdf=" + PDF, "--no-pdf-header-footer", base + "doc.html"]);
    console.log("docs/DOCUMENTACAO.pdf");

    if (onlyPdf) { return; }
    if (process.platform !== "win32") { console.log("(.docx só no Windows com Word instalado — pulado)"); return; }
    const pngDom = await chrome(browser, ["--dump-dom", base + "doc-png.html"]);
    if ((pngDom.match(/id="build-status"[^>]*>([^<]*)</) || [])[1] !== "ok") { throw new Error("Falha ao converter os diagramas em imagem para o .docx"); }
    // Imagens em arquivo: o Word não importa data: URI ao abrir HTML
    const imgDir = path.join(OUT_DIR, "img");
    fs.rmSync(imgDir, { recursive: true, force: true });
    fs.mkdirSync(imgDir);
    let n = 0;
    const html = pngDom
      .replace(/<script[\s\S]*?<\/script>/g, "")
      .replace(/src="data:image\/png;base64,([^"]+)"/g, (m, b64) => {
        n++;
        const name = "diagrama-" + n + ".png";
        fs.writeFileSync(path.join(imgDir, name), Buffer.from(b64, "base64"));
        return 'src="img/' + name + '"';
      });
    const wordHtml = path.join(OUT_DIR, "doc-word.html");
    fs.writeFileSync(wordHtml, html);
    wordToDocx(wordHtml, DOCX);
    console.log("docs/DOCUMENTACAO.docx  (" + n + " diagramas)");
  } finally {
    srv.close();
  }
}

main().catch((e) => { console.error(e.message); process.exitCode = 1; });
