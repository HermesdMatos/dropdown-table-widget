// Roda o harness de testes (test/harness.html) num Chrome/Edge headless, sem dependências npm.
//
//   node tools/run-tests.js          → sobe o servidor de testes, abre o harness e confere o resultado
//   CHROME_PATH=... node tools/run-tests.js   → navegador em outro caminho
//
// Sai com código 1 se algum teste falhar (usado no CI e antes do release).
const { spawn, execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");
const os = require("os");

const ROOT = path.resolve(__dirname, "..");
const PORT = Number(process.env.PORT) || 5181;

function findBrowser() {
  const candidates = [
    process.env.CHROME_PATH,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser"
  ];
  for (const c of candidates) {
    if (c && fs.existsSync(c)) { return c; }
  }
  throw new Error("Chrome/Edge não encontrado. Informe o caminho em CHROME_PATH.");
}

function waitForServer(proc) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Servidor de testes não subiu em 10s")), 10000);
    proc.stdout.on("data", (d) => { if (String(d).indexOf("Testes:") !== -1) { clearTimeout(timer); resolve(); } });
    proc.on("exit", (code) => { clearTimeout(timer); reject(new Error("Servidor de testes saiu (código " + code + ")")); });
  });
}

function decode(s) {
  return s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, "\"").replace(/&#39;/g, "'").replace(/&amp;/g, "&");
}

async function main() {
  const browser = findBrowser();
  const server = spawn(process.execPath, [path.join(ROOT, "test", "server.js")], {
    cwd: ROOT, env: Object.assign({}, process.env, { PORT: String(PORT) }), stdio: ["ignore", "pipe", "inherit"]
  });
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "dt-tests-"));
  try {
    await waitForServer(server);
    // --virtual-time-budget: o harness usa setTimeout entre os passos; o DOM é despejado ao fim
    const dom = execFileSync(browser, [
      "--headless=new", "--disable-gpu", "--no-sandbox", "--no-first-run", "--no-default-browser-check",
      "--user-data-dir=" + profile, "--virtual-time-budget=60000", "--dump-dom",
      "http://127.0.0.1:" + PORT + "/"
    ], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, timeout: 120000, stdio: ["ignore", "pipe", "ignore"] });

    const items = [];
    const re = /<li class="(pass|fail)">([\s\S]*?)<\/li>/g;
    let m;
    while ((m = re.exec(dom)) !== null) { items.push({ ok: m[1] === "pass", text: decode(m[2]) }); }
    const summary = (dom.match(/<div id="summary"[^>]*>([\s\S]*?)<\/div>/) || [])[1] || "";

    const failed = items.filter((i) => !i.ok);
    failed.forEach((i) => console.log("  ✗ " + i.text));
    console.log(decode(summary) + " (" + items.length + " verificações)");
    if (items.length === 0 || failed.length > 0 || summary.indexOf("Todos") === -1) { process.exitCode = 1; }
  } finally {
    server.kill();
    try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) { /* perfil temporário */ }
  }
}

main().catch((e) => { console.error(e.message); process.exitCode = 1; });
