// Parte da classe DropdownTableWidget: Regras: base NÃO APLICÁVEL, liberação, CLIENTE, bloqueios. O build junta as partes em dropdown-table-widget-v2.js. // build:remove-line
class DropdownTableWidget extends HTMLElement { // build:remove-line
  // ─── Base NÃO APLICÁVEL + liberação (painel → "Liberação e base NÃO APLICÁVEL") ───
  // Regra ativa só no modo sem script e quando a dimensão configurada é um dropdown do binding.
  // Retorna {key: "dimensions_N", dim: "RESPONSABILIDADE", members: ["SAPORE"]} ou null.
  _gateConfig() {
    if (!this._metadata || !this._metadata.feeds || !this._isExplicitDropdownMode()) { return null; }
    var count = this._metadata.feeds.dimensions.values.length;
    for (var dim in (this._baseCopyMembers || {})) {
      for (var i = 1; i < count; i++) {
        var key = "dimensions_" + i;
        if (this._dimRealId(key) === dim && this._isDropdownDimension(key)) {
          return { key: key, dim: dim, members: this._baseCopyMembers[dim] };
        }
      }
    }
    return null;
  }

  // Membro vazio ou o membro padrão (emptyDefaultLabel, ex: NÃO APLICÁVEL), por ID, descrição
  // ou pela opção padrão da dimensão
  _isDefaultMemberId(feedKey, member, label, nodeId) {
    if (!member) { return true; }
    var target = this._normalizeLabel(this._emptyDefaultLabel);
    if (!target) { return false; }
    if (this._normalizeLabel(this._cleanMemberId(member)) === target) { return true; }
    if (label && this._normalizeLabel(label) === target) { return true; }
    if (this._normalizeLabel(this._memberLabel(this._dimRealId(feedKey), member)) === target) { return true; }
    var def = this._getDefaultMember(feedKey, [nodeId || ""], null);
    return !!(def && this._cleanMemberId(def.value) === this._cleanMemberId(member));
  }

  // Base = todas as dimensões de dropdown vazias ou em NÃO APLICÁVEL.
  // addrObj: {DIM_REAL: membro}; labels (opcional): {DIM_REAL: descrição}; nodeRow: linha do binding.
  // strict: todas as dimensões presentes (na gravação, endereço incompleto não é base — vai para
  // as ignoradas e o usuário é avisado)
  _isBaseAddress(addrObj, labels, nodeRow, strict) {
    if (!this._metadata || !this._metadata.feeds) { return false; }
    var count = this._metadata.feeds.dimensions.values.length;
    var dropdownDims = 0;
    for (var i = 1; i < count; i++) {
      var key = "dimensions_" + i;
      if (!this._isDropdownDimension(key)) { continue; }
      dropdownDims++;
      var real = this._dimRealId(key);
      if (strict && !addrObj[real]) { return false; }
      var nodeId = nodeRow ? (nodeRow[key] || {}).id : "";
      if (!this._isDefaultMemberId(key, addrObj[real], labels ? labels[real] : "", nodeId)) { return false; }
    }
    return dropdownDims > 0;
  }

  // Linha do binding como endereço {DIM_REAL: id} + descrições (dimensões de dropdown)
  _rowComboAddr(rowData, keyOf) {
    var addr = {}, labels = {};
    var count = this._metadata.feeds.dimensions.values.length;
    for (var i = 1; i < count; i++) {
      var key = "dimensions_" + i;
      var c = rowData[keyOf ? keyOf(i) : key] || {};
      var real = this._dimRealId(key);
      if (c.id && this._cleanMemberId(c.id) !== "#") { addr[real] = c.id; labels[real] = c.label || ""; }
    }
    return { addr: addr, labels: labels };
  }

  // Prioridade de uma combinação gravada (regra ativa): 3 = combinação real com valor ≠ 0;
  // 2 = membro "não recebe valor" (ex: CLIENTE = 0); 1 = base NÃO APLICÁVEL; 0 = demais zeradas
  _comboRank(addr, labels, nonZero, nodeRow) {
    if (this._isBaseAddress(addr, labels, nodeRow)) { return 1; }
    if (nonZero) { return 3; }
    // Também pela descrição que veio na própria linha do binding (as opções podem não ter carregado)
    var noValue = this._isNoValueAddress(this._addrToPairsList(addr)) || this._isNoValueAddress(this._addrToPairsList(labels));
    return noValue ? 2 : 0;
  }

  // Dimensão de liberação (ex: RESPONSABILIDADE) ainda em NÃO APLICÁVEL → demais dropdowns e
  // medidas travados
  _gateBlocks(addrObj, gate) {
    return this._isDefaultMemberId(gate.key, addrObj[gate.dim], "", "");
  }

  // Linha base da conta no binding (valores pré-definidos pela Data Action), ou -1
  _baseRowIndex(accountId) {
    for (var r = 0; r < (this._data || []).length; r++) {
      var row = this._data[r];
      if ((row["dimensions_0"] || {}).id !== accountId || !this._rowHasData(row)) { continue; }
      var combo = this._rowComboAddr(row);
      if (this._isBaseAddress(combo.addr, combo.labels, row)) { return r; }
    }
    return -1;
  }

  // Descrição de um membro (dimensão pelo ID real) a partir das opções e seleções conhecidas.
  // Índice em cache por render; a hierarquia do ID é ignorada (compara o ID limpo).
  _memberLabel(dimRealId, memberId) {
    var idx = this._memberLabelIndex[dimRealId];
    if (!idx) {
      idx = {};
      var count = this._metadata && this._metadata.feeds ? this._metadata.feeds.dimensions.values.length : 0;
      for (var i = 1; i < count; i++) {
        var key = "dimensions_" + i;
        if (this._dimRealId(key) !== dimRealId) { continue; }
        var add = function(id, label) { if (id && label) { idx[this._cleanMemberId(id)] = label; } }.bind(this);
        var opts = this._resolveDropdownOptions(key, [], null);
        for (var o = 0; o < opts.length; o++) { add(opts[o].value, opts[o].label); }
        var sources = [this._bindingLeaves && this._bindingLeaves[key], this._valuesLeaves && this._valuesLeaves[key]];
        for (var s = 0; s < sources.length; s++) { for (var sid in (sources[s] || {})) { add(sid, sources[s][sid]); } }
        var cfb = this._childrenFromBinding && this._childrenFromBinding[key];
        for (var p in (cfb || {})) { for (var c = 0; c < cfb[p].length; c++) { add(cfb[p][c].value, cfb[p][c].label); } }
        var selSets = [this._localSelections, this._savedSelections];
        for (var ss = 0; ss < selSets.length; ss++) {
          for (var acc in (selSets[ss] || {})) {
            var sel = selSets[ss][acc][key];
            if (sel) { add(sel.id, sel.label); }
          }
        }
      }
      this._memberLabelIndex[dimRealId] = idx;
    }
    return idx[this._cleanMemberId(memberId)] || "";
  }

  _buildWriteList() {
    this._memberLabelIndex = {}; // seleções novas desde o último render
    var writes = [];
    var index = {};
    var self = this;
    var required = this._metadata && this._metadata.feeds ? this._metadata.feeds.dimensions.values.length : 0;
    var skipped = [];

    // source = índice da alteração pendente que originou a gravação (para manter pendente se falhar)
    function put(pairs, measureId, value, onlyIfAbsent, source) {
      if (pairs.length < required) { skipped.push({ pairs: pairs, measureId: measureId, source: source }); return; }
      var key = measureId + "||" + self._pairsKey(pairs);
      if (index[key] !== undefined) {
        var existing = writes[index[key]];
        if (!onlyIfAbsent) { existing.value = value; }
        if (existing.sources.indexOf(source) === -1) { existing.sources.push(source); }
        return;
      }
      index[key] = writes.length;
      writes.push({ pairs: pairs, measureId: measureId, value: value, sources: [source], failed: false });
    }

    // Regra de liberação ativa: a base NÃO APLICÁVEL (valores pré-definidos pela Data Action)
    // nunca é gravada — trocar a partir dela copia o valor, e voltar para ela só zera a anterior
    var protectBase = this._gateConfig() !== null;
    var isBase = function(addrStr) {
      if (!protectBase) { return false; }
      var obj = {};
      var raw = self._addrToPairsRaw(addrStr);
      for (var p = 0; p < raw.length; p++) { obj[raw[p].dim] = raw[p].member; }
      return self._isBaseAddress(obj, null, null, true);
    };

    for (var i = 0; i < (this._pendingChanges || []).length; i++) {
      var ch = this._pendingChanges[i];
      var mId = ch.measureId || "";
      if (/^measures_\d+$/.test(mId)) { mId = this._getMeasureIdByKey(mId); }
      var oldPairs = this._addrToPairs(ch.oldAddr);
      var newPairs = this._addrToPairs(ch.newAddr);
      // Combinação mudou: apaga o endereço antigo (sem sobrescrever um valor novo já gravado nele).
      // noMove: a linha não tinha valor — não há o que apagar na combinação antiga.
      if (!ch.noMove && ch.oldAddr && ch.oldAddr !== ch.newAddr && oldPairs.length > 0 && !isBase(ch.oldAddr)) {
        put(oldPairs, mId, this._deleteValue, true, i);
      }
      if (isBase(ch.newAddr)) { continue; }
      var value = ch.value === undefined || ch.value === null ? "" : String(ch.value).trim();
      if (value === "" || this._isNoValueAddress(newPairs)) { value = this._deleteValue; }
      put(newPairs, mId, value, false, i);
    }
    this._writeSkipped = skipped;
    this._debugLog("Gravação", { writes: writes, ignoradasPorEnderecoIncompleto: skipped });
    return writes;
  }

  getWriteCount()                 { this._writes = this._buildWriteList(); return this._writes.length; }
  // Alterações que ficaram fora da gravação por endereço incompleto (falta dimensão)
  getWriteSkippedCount()          { return (this._writeSkipped || []).length; }
  // O script informa o retorno do setUserInput; o que falhar continua pendente após clearPendingChanges()
  setWriteResult(i, ok)           { if (this._writes[i]) { this._writes[i].failed = !ok; } }
  getWriteDimensionCount(i)       { var w = this._writes[i]; return w ? w.pairs.length : 0; }
  getWriteDimensionId(i, d)       { var w = this._writes[i]; return w && w.pairs[d] ? w.pairs[d].dim : ""; }
  getWriteMemberId(i, d)          { var w = this._writes[i]; return w && w.pairs[d] ? w.pairs[d].member : ""; }
  getWriteMeasureId(i)            { var w = this._writes[i]; return w ? w.measureId : ""; }
  getWriteValue(i)                { var w = this._writes[i]; return w ? w.value : ""; }
  // Chave estável da linha: ID da conta (dimensions_0) — sobrevive à reordenação do binding
  _rowKey(rowIndex) {
    var row = this._data ? this._data[rowIndex] : null;
    return (row && (row["dimensions_0"] || {}).id) || String(rowIndex);
  }

  // Chamado pelo script depois do submitData(). Gravações que falharam (setWriteResult(i, false))
  // continuam pendentes e destacadas; as demais viram "salvas" e saem do rastreio de alterações.
  clearPendingChanges() {
    var keepSources = {};
    for (var wi = 0; wi < this._writes.length; wi++) {
      if (!this._writes[wi].failed) { continue; }
      for (var si = 0; si < this._writes[wi].sources.length; si++) { keepSources[this._writes[wi].sources[si]] = true; }
    }
    var kept = [];
    var keptRows = {};
    for (var pi = 0; pi < this._pendingChanges.length; pi++) {
      if (!keepSources[pi]) { continue; }
      kept.push(this._pendingChanges[pi]);
      keptRows[this._rowKey(this._pendingChanges[pi].rowIndex)] = true;
    }
    if (kept.length > 0) {
      this._showNotice(kept.length + (kept.length === 1 ? " alteração não foi gravada" : " alterações não foram gravadas") + " — as linhas destacadas continuam pendentes. Corrija e salve de novo.", "error");
    }
    this._writes = [];
    this._failedRows = keptRows;
    this._pendingChanges = kept;
    if (kept.length === 0) {
      this._localData = {};
      this._originalData = {};
    }
    // Seleções gravadas valem como estado do modelo até o binding atualizar
    var stillLocal = {};
    for (var sk in this._localSelections) {
      if (keptRows[sk]) { stillLocal[sk] = this._localSelections[sk]; continue; }
      if (!this._savedSelections[sk]) { this._savedSelections[sk] = {}; }
      for (var sd in this._localSelections[sk]) { this._savedSelections[sk][sd] = this._localSelections[sk][sd]; }
    }
    this._localSelections = stillLocal;
    var stillMeasures = {};
    for (var lm in this._localMeasures) {
      if (keptRows[this._rowKey(lm)]) { stillMeasures[lm] = this._localMeasures[lm]; }
    }
    this._localMeasures = stillMeasures;
    this._selectionRowIndex = {};
    this._saveWindowBindings = 2;               // protege até 2 bindings após o save...
    this._saveWindowUntil = Date.now() + 15000; // ...dentro de 15s
    this._saveInFlightUntil = 0;                // libera o botão Salvar
    this._emitProperties({ pendingChanges: this._serializePendingChanges(this._pendingChanges) });
    this._render();
  }
  // Aviso no topo do widget (regras de negócio): type = "warn" | "error" | "info"
  _showNotice(text, type) {
    var el = this.shadowRoot.getElementById("dt-notice");
    if (!el) { return; }
    el.textContent = text;
    el.className = "dt-notice " + (type || "info");
    if (this._noticeTimer) { clearTimeout(this._noticeTimer); }
    this._noticeTimer = setTimeout(function() { el.classList.add("hidden"); }, type === "error" ? 15000 : 8000);
  }

  // Regras de bloqueio da linha (modo sem script):
  //  "noValue"  → alguma dimensão num membro que não recebe valor (ex: RESPONSABILIDADE=CLIENTE):
  //               medidas travadas mostrando 0 (é o que será gravado)
  //  "noDims"   → todas as dimensões de dropdown em NÃO APLICÁVEL (ou sem valor): escolha as
  //               dimensões antes de informar valores. Com a regra de liberação ativa: a dimensão
  //               de liberação (ex: RESPONSABILIDADE) em NÃO APLICÁVEL — a linha mostra a base
  //               pré-definida, travada
  //  "account"  → conta marcada em "Contas bloqueadas" no painel: medidas travadas mostrando o
  //               valor atual; os dropdowns continuam editáveis (vale também fora do modo sem script)
  _getRowLockState(rowIndex, gate) {
    if (!this._data || !this._data[rowIndex]) { return ""; }
    var state = "";
    if (this._isExplicitDropdownMode()) {
      var addr = this._buildRowAddrObj(rowIndex, null, true);
      if (this._isNoValueAddress(this._addrToPairsList(addr))) { state = "noValue"; }
      else if (gate) { state = this._gateBlocks(addr, gate) ? "noDims" : ""; }
      else { state = this._isBaseAddress(addr, null, this._data[rowIndex]) ? "noDims" : ""; }
    }
    if (state === "" && this._isLockedAccountRow(rowIndex)) { state = "account"; }
    return state;
  }

  // Aplica o bloqueio nas células de medida da linha (render e após troca de dropdown) e, com a
  // regra de liberação ativa, nos demais dropdowns enquanto a liberação estiver em NÃO APLICÁVEL
  // (com a regra ativa, "noDims" é exatamente esse caso)
  _applyRowLock(rowIndex, trEl) {
    var tr = trEl || this.shadowRoot.querySelector('tbody tr[data-row-index="' + rowIndex + '"]');
    if (!tr) { return; }
    var gate = this._gateConfig();
    var state = this._getRowLockState(rowIndex, gate);
    var gateLabel = gate ? (this._dimLabels[parseInt(gate.key.replace("dimensions_", ""), 10)] || gate.dim) : "";
    var ddLocked = !!gate && state === "noDims";
    var dds = tr.querySelectorAll(".cell-dropdown");
    for (var d = 0; d < dds.length; d++) {
      var dd = dds[d];
      if (!dd._feedKey || dd._feedKey === "dimensions_0" || (gate && dd._feedKey === gate.key)) { continue; }
      dd.classList.toggle("dt-dd-locked", ddLocked);
      dd.tabIndex = ddLocked ? -1 : 0;
      dd.title = ddLocked ? "Escolha " + gateLabel + " primeiro" : "";
    }
    var inputs = tr.querySelectorAll("td.dt-mcell input");
    for (var i = 0; i < inputs.length; i++) {
      var inp = inputs[i];
      if (state === "") {
        if (inp.disabled) {
          inp.disabled = false;
          inp.classList.remove("dt-locked");
          inp.title = "";
          if (inp._valueBeforeLock !== undefined) { inp.value = inp._valueBeforeLock; inp._valueBeforeLock = undefined; }
        }
        continue;
      }
      if (!inp.disabled) { inp._valueBeforeLock = inp.value; }
      inp.disabled = true;
      inp.classList.add("dt-locked");
      if (state === "noValue") {
        inp.value = this._deleteValue === "" ? "0" : this._deleteValue;
        inp.title = "Responsabilidade sem valor (ex: CLIENTE) — grava " + (this._deleteValue === "" ? "0" : this._deleteValue);
      } else if (state === "account") {
        inp.title = "Conta bloqueada para edição (painel → Contas bloqueadas)";
      } else {
        inp.title = gate ? "Valor pré-definido (NÃO APLICÁVEL) — escolha " + gateLabel + " para editar" : "Escolha as dimensões antes de informar valores";
      }
    }
  }

  // Dropdown travado pela regra de liberação (o clique é ignorado)
  _isDropdownLocked(rowIndex, feedKey) {
    var gate = this._gateConfig();
    if (!gate || !feedKey || feedKey === "dimensions_0" || feedKey === gate.key) { return false; }
    return this._getRowLockState(rowIndex, gate) === "noDims";
  }
  // Limpa no DOM a última medida editada (sem re-render)
  clearMeasureInput() {
    var rowIdx = parseInt(this._measureChangeRowIndex || "0", 10);
    var count = this._metadata && this._metadata.feeds.measures ? this._metadata.feeds.measures.values.length : 0;
    var mIdx = 0;
    for (var i = 0; i < count; i++) {
      if (this._getMeasureIdByKey("measures_" + i) === this._measureChangeMeasureId) { mIdx = i; break; }
    }
    if (this._localMeasures[rowIdx]) { delete this._localMeasures[rowIdx]["measures_" + mIdx]; }
    var rows = this.shadowRoot.querySelectorAll('tbody tr[data-row-index="' + rowIdx + '"]');
    for (var r = 0; r < rows.length; r++) {
      var inputs = rows[r].querySelectorAll("td.dt-mcell input");
      if (inputs[mIdx]) { inputs[mIdx].value = ""; }
    }
  }

  get deleteMemberId()          { return this._deleteMemberId          || ""; }
  set deleteMemberId(v)          { this._deleteMemberId          = v || ""; }
  get deleteMemberDimensionId() { return this._deleteMemberDimensionId || ""; }
  set deleteMemberDimensionId(v) { this._deleteMemberDimensionId = v || ""; }

  set headerColor(v) { this.style.setProperty("--header-color", v); }
  set headerTextColor(v) { this.style.setProperty("--header-text-color", v); }
  set selectedRowColor(v) { this.style.setProperty("--selected-row-color", v); }
  set hoverRowColor(v) { this.style.setProperty("--hover-row-color", v); }
  set tableTextColor(v) { this.style.setProperty("--table-text-color", v); }
  set dropdownHighlightColor(v) { this.style.setProperty("--dropdown-highlight-color", v); }
  set rowHeight(v) { this._rowHeight = parseInt(v, 10) || 32; this._applyDynamicStyles(); this._render(); }
  set colWidth(v) { this._colWidth = v; this._render(); }
  set fontFamily(v) { this._fontFamily = v; this._applyDynamicStyles(); }
  set fontSize(v) { this._fontSize = v; this._applyDynamicStyles(); }
  set width(v) { this.style.width = v + "px"; }
  set height(v) { this.style.height = v + "px"; }

} // build:remove-line
