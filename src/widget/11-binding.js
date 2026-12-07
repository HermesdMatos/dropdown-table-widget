// Parte da classe DropdownTableWidget: Binding: leitura dos bindings do SAC. O build junta as partes em dropdown-table-widget-v2.js. // build:remove-line
class DropdownTableWidget extends HTMLElement { // build:remove-line
  // ─── Binding ──────────────────────────────────────────────────
  _loadBinding() {
    try {
      var b = this.myDataBinding;
      if (!b || !b.metadata || !b.data) { this._showLoading(); return; }
      if (b.state && b.state !== "success") { this._showLoading(); return; }
      this._processDataBinding(b);
    } catch(e) { console.error("DropdownTable _loadBinding:", e); }
  }

  _processDataBinding(dataBinding) {
    try {
      if (!dataBinding || !dataBinding.metadata || !dataBinding.data) { return; }
      var data = dataBinding.data;
      var meta = dataBinding.metadata;

      // Troca de contexto (ex: outro cliente): o conteúdo do binding mudou fora da janela pós-save
      var fingerprint = this._fingerprint(data);
      var inSaveWindow = this._saveWindowBindings > 0 && Date.now() < this._saveWindowUntil;
      if (this._saveWindowBindings > 0) { this._saveWindowBindings--; }
      if (this._dataFingerprint !== undefined && this._dataFingerprint !== fingerprint && !inSaveWindow) {
        this._resetLocalState(true);
      }
      this._dataFingerprint = fingerprint;

      this._metadata = meta;
      this._data = data;
      this._accountIndexCache = null;
      this._dimLabels = this._buildDimLabels(meta, data);
      this._mesLabels = this._buildMeasureLabels(meta);
      this._indexBindingMembers(data);

      this._debugLog("myDataBinding", {
        dimensions: meta.dimensions, feeds: meta.feeds, mainStructureMembers: meta.mainStructureMembers,
        rows: data.length, firstRows: data.slice(0, 3)
      });

      this._processChildrenBinding();
      this._processValuesBinding();
      this._publishAvailableDimensions();
      this._publishAvailableAccounts();
      this._render();
      this._hideLoading();
      this._loadDataSourceMembers();
    } catch(e) { console.error("DropdownTable _processDataBinding:", e); }
  }

  // Hash (53 bits) de todas as dimensões e medidas: detecta troca de contexto sem guardar
  // uma string do tamanho do binding (dezenas de milhares de linhas)
  _fingerprint(data) {
    var h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    var mix = function(str) {
      for (var i = 0; i < str.length; i++) {
        var ch = str.charCodeAt(i);
        h1 = Math.imul(h1 ^ ch, 2654435761);
        h2 = Math.imul(h2 ^ ch, 1597334677);
      }
    };
    for (var r = 0; r < data.length; r++) {
      var row = data[r];
      for (var k in row) {
        var c = row[k] || {};
        if (k.indexOf("dimensions_") === 0) { mix((c.id || "") + ";"); }
        else if (k.indexOf("measures_") === 0) { mix((c.raw !== undefined ? String(c.raw) : (c.formattedValue || "")) + ";"); }
      }
      mix("|");
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return data.length + ":" + (4294967296 * (2097151 & h2) + (h1 >>> 0));
  }

  // Descarta o estado de edição. notify: avisa e dispara onPendingChangesDiscarded se havia pendências
  _resetLocalState(notify) {
    var discarded = this._pendingChanges.length;
    if (notify && discarded > 0) {
      this._showNotice(discarded + (discarded === 1 ? " alteração não salva foi descartada" : " alterações não salvas foram descartadas") + " na troca de contexto.", "warn");
      this._emitEvent("onPendingChangesDiscarded", { count: discarded });
    }
    this._failedRows = {};
    this._localSelections = {};
    this._localMeasures = {};
    this._pendingChanges = [];
    this._localData = {};
    this._originalData = {};
    this._selectionRowIndex = {};
    this._savedSelections = {};
    // Conta vista no subgrupo de netos vale só para o contexto atual: no próximo cliente volta a
    // valer a já escolhida dele (ou a primeira)
    this._subgroupSelection = {};
    this._debugLog("Troca de contexto detectada — estado local limpo");
  }

  // Rótulo de cada coluna de dimensão: nome da dimensão no ID do membro ("[PERIODICIDADE]..."),
  // senão descrição do feed
  _buildDimLabels(meta, data) {
    var labels = [];
    var values = meta.feeds && meta.feeds.dimensions ? meta.feeds.dimensions.values : [];
    var first = data[0] || {};
    for (var i = 0; i < values.length; i++) {
      var cell = first["dimensions_" + i];
      var label = "";
      var fromId = function(s) { var m = s ? String(s).match(/^\[([^\]]+)\]/) : null; return m ? m[1].replace(/_/g, " ") : ""; };
      if (cell) { label = fromId(cell.parentId) || fromId(cell.id) || (cell.isCollapsed && cell.label) || ""; }
      if (!label) {
        var dv = values[i];
        label = typeof dv === "object" && dv ? (dv.description || dv.label || dv.id) : "";
      }
      labels.push(label || ("Dim " + i));
    }
    return labels;
  }

  _measureEntries(meta) {
    var msm = meta.mainStructureMembers || (meta.feeds && meta.feeds.measures) || null;
    if (!msm) { return []; }
    if (Array.isArray(msm)) { return msm; }
    if (msm.values) { return msm.values; }
    var list = [];
    for (var k in msm) { if (msm[k] !== undefined) { list.push(msm[k]); } }
    return list;
  }

  _buildMeasureLabels(meta) {
    var entries = this._measureEntries(meta);
    var labels = [];
    for (var i = 0; i < entries.length; i++) {
      var mv = entries[i];
      labels.push(typeof mv === "object" && mv ? (mv.label || mv.description || mv.id || ("Med " + i)) : ("Med " + i));
    }
    return labels;
  }

  // Nós de hierarquia (isNode/isCollapsed ou pai de outra célula) — nunca são opção nem endereço.
  // As demais células (membros gravados, ex: "Anual", "RH") viram opção de último recurso.
  _indexBindingMembers(data) {
    var nodes = {};
    var seen = {};
    for (var r = 0; r < data.length; r++) {
      for (var k in data[r]) {
        var c = data[r][k];
        if (k.indexOf("dimensions_") !== 0 || k === "dimensions_0" || !c || !c.id) { continue; }
        if (!nodes[k]) { nodes[k] = {}; seen[k] = {}; }
        if (c.isNode === true || c.isCollapsed === true) { nodes[k][c.id] = true; }
        if (c.parentId) { nodes[k][c.parentId] = true; }
        seen[k][c.id] = c.label || this._cleanMemberId(c.id);
      }
    }
    var leaves = {};
    for (var fk in seen) {
      leaves[fk] = {};
      for (var id in seen[fk]) {
        if (!nodes[fk][id] && this._cleanMemberId(id) !== "#") { leaves[fk][id] = seen[fk][id]; }
      }
    }
    this._bindingNodeIds = nodes;
    this._bindingLeaves = leaves;
  }

  // childrenBinding (Builder): filhos de cada nó por dimensão — opções do dropdown
  _processChildrenBinding() {
    try {
      var cb = this.childrenBinding;
      this._childrenFromBinding = {};
      if (!cb || !cb.data || !this._metadata) { return; }
      var count = this._metadata.feeds.dimensions.values.length;
      for (var di = 0; di < count; di++) {
        var dk = "dimensions_" + di;
        var byParent = {};
        var seen = {};
        for (var r = 0; r < cb.data.length; r++) {
          var cell = cb.data[r][dk];
          if (!cell || !cell.id || !cell.parentId || seen[cell.parentId + "\u0000" + cell.id]) { continue; }
          seen[cell.parentId + "\u0000" + cell.id] = true;
          if (!byParent[cell.parentId]) { byParent[cell.parentId] = []; }
          byParent[cell.parentId].push({ value: cell.id, label: cell.label || cell.id });
        }
        this._childrenFromBinding[dk] = byParent;
      }
    } catch(e) { console.error("DropdownTable _processChildrenBinding:", e); }
  }

} // build:remove-line
