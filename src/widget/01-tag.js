// Tag do custom element: padrao "dropdowntable-widget"; sobrescrito por ?tag=... na URL do script
// (o JSON DEV usa ?tag=dropdowntable-widget-dev). Deve bater com "tag" no JSON do widget.
var DT_TAG = "dropdowntable-widget";
try {
  var dtScript = document.currentScript;
  var dtTagMatch = dtScript && dtScript.src ? dtScript.src.match(/[?&]tag=([a-z0-9-]+)/i) : null;
  if (dtTagMatch) { DT_TAG = dtTagMatch[1].toLowerCase(); }
} catch(e) { /* sem currentScript: fica a tag padrão (o widget ainda não existe para logar) */ }

