// ESLint só para pegar erros (variável não declarada, chave duplicada, código inalcançável...).
// Sem regras de estilo: o objetivo é não mexer no comportamento do widget.
//   npx eslint@9 .
const browser = {
  window: "readonly", document: "readonly", customElements: "readonly", HTMLElement: "readonly",
  CustomEvent: "readonly", Event: "readonly", console: "readonly", setTimeout: "readonly",
  clearTimeout: "readonly", setInterval: "readonly", clearInterval: "readonly",
  requestAnimationFrame: "readonly", cancelAnimationFrame: "readonly", Promise: "readonly",
  Map: "readonly", Set: "readonly", WeakMap: "readonly", Symbol: "readonly", JSON: "readonly",
  Math: "readonly", Date: "readonly", Number: "readonly", String: "readonly", Array: "readonly",
  Object: "readonly", isNaN: "readonly", parseFloat: "readonly", parseInt: "readonly",
  isFinite: "readonly", Intl: "readonly", navigator: "readonly", location: "readonly",
  getComputedStyle: "readonly", MutationObserver: "readonly", ResizeObserver: "readonly",
  Node: "readonly", Element: "readonly", KeyboardEvent: "readonly", fetch: "readonly",
  sap: "readonly"
};
const node = {
  require: "readonly", module: "writable", process: "readonly", __dirname: "readonly",
  console: "readonly", Buffer: "readonly", setTimeout: "readonly", clearTimeout: "readonly",
  fetch: "readonly", Promise: "readonly", URL: "readonly"
};
const bugRules = {
  "no-undef": "error",
  "no-dupe-keys": "error",
  "no-dupe-class-members": "error",
  "no-duplicate-case": "error",
  "no-unreachable": "error",
  "no-func-assign": "error",
  "no-const-assign": "error",
  "no-self-assign": "error",
  "no-redeclare": "error",
  "use-isnan": "error",
  "valid-typeof": "error",
  "no-unsafe-negation": "error",
  "no-sparse-arrays": "error",
  "no-cond-assign": ["error", "except-parens"],
  "no-unused-vars": ["warn", { args: "none", caughtErrors: "none" }]
};
module.exports = [
  // 00-abertura e 99-fechamento só abrem/fecham a IIFE: não são JavaScript válido sozinhos
  { ignores: ["dist/**", "releases/**", "_legado/**", "node_modules/**", "src/widget/00-abertura.js", "src/widget/99-fechamento.js"] },
  {
    files: ["dropdown-table-widget-v2.js", "style-panel.js", "test/**/*.js"],
    languageOptions: { ecmaVersion: 2020, sourceType: "script", globals: browser },
    rules: bugRules
  },
  {
    // Partes do widget (tools/build-widget.js junta em dropdown-table-widget-v2.js): os nomes abaixo
    // são declarados numa parte e usados em outra
    files: ["src/widget/**/*.js"],
    languageOptions: {
      ecmaVersion: 2020, sourceType: "script",
      globals: Object.assign({}, browser, { DT_TAG: "writable", TMPL: "readonly", CSS_VARS_IF_SET: "readonly", CSS_VARS_ALWAYS: "readonly", DropdownTableWidget: "readonly" })
    },
    rules: Object.assign({}, bugRules, {
      "no-redeclare": ["error", { builtinGlobals: false }],
      "no-unused-vars": ["warn", { args: "none", caughtErrors: "none", varsIgnorePattern: "^(DT_TAG|TMPL|CSS_VARS_IF_SET|CSS_VARS_ALWAYS|DropdownTableWidget)$" }]
    })
  },
  {
    files: ["tools/**/*.js", "test/server.js", "eslint.config.js"],
    languageOptions: { ecmaVersion: 2022, sourceType: "commonjs", globals: node },
    rules: bugRules
  }
];
