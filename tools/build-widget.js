// Monta dropdown-table-widget-v2.js a partir das partes em src/widget/ (sem dependências npm).
//
//   node tools/build-widget.js           → regrava dropdown-table-widget-v2.js
//   node tools/build-widget.js --check   → só confere se o arquivo está em dia (usado no CI)
//
// O SAC precisa de um arquivo só, então o widget continua sendo publicado como
// dropdown-table-widget-v2.js (é ele que os testes, o release-sac e o jsDelivr usam).
// Edite as partes em src/widget/ e rode este script; não edite o arquivo gerado à mão.
//
// Como as partes viram um arquivo: são concatenadas em ordem alfabética, e as linhas que
// terminam com "// build:remove-line" são descartadas. Essas linhas só existem para que cada
// parte da classe seja JavaScript válido sozinha (abre e fecha "class DropdownTableWidget"),
// o que deixa o ESLint e o editor lerem cada arquivo.
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const SRC_DIR = path.join(ROOT, "src", "widget");
const OUT = path.join(ROOT, "dropdown-table-widget-v2.js");
const MARKER = /\/\/ build:remove-line\r?$/;

function build() {
  const parts = fs.readdirSync(SRC_DIR).filter((f) => f.endsWith(".js")).sort();
  if (parts.length === 0) { throw new Error("Nenhuma parte em src/widget/"); }
  return parts.map((f) => {
    const text = fs.readFileSync(path.join(SRC_DIR, f), "utf8").replace(/\r\n/g, "\n");
    return text.split("\n").filter((line) => !MARKER.test(line)).join("\n");
  }).join("");
}

function main() {
  const out = build();
  const current = fs.existsSync(OUT) ? fs.readFileSync(OUT, "utf8").replace(/\r\n/g, "\n") : "";
  if (process.argv.includes("--check")) {
    if (current !== out) {
      throw new Error("dropdown-table-widget-v2.js está diferente de src/widget/. Rode: node tools/build-widget.js");
    }
    console.log("dropdown-table-widget-v2.js em dia com src/widget/");
    return;
  }
  fs.writeFileSync(OUT, out);
  console.log("dropdown-table-widget-v2.js " + (current === out ? "(sem mudança)" : "atualizado"));
}

try { main(); } catch (e) { console.error(e.message); process.exitCode = 1; }
