// Parte da classe DropdownTableWidget: Troca de valor no dropdown de dimensão. O build junta as partes em dropdown-table-widget-v2.js. // build:remove-line
class DropdownTableWidget extends HTMLElement { // build:remove-line
  // ─── Troca de valor no dropdown de dimensão ───────────────────
  _selectValue(rowIndex, dimensionId, memberId, memberLabel) {
    this._previousCellData = JSON.parse(JSON.stringify(this._selectedCellData));
    this._selectedCellData = { row: rowIndex, dimensionId: dimensionId, memberId: memberId, memberLabel: memberLabel };
    this._oldRowAddrStr = this._buildRowAddrStr(rowIndex, null, true);

    var technicalId = this._resolveTechnicalId(dimensionId, memberId, memberLabel);
    var cellWrapper = this._activeCell;

    // Nó de hierarquia / placeholder (modo legado) não é seleção válida: volta o valor anterior
    if (this._isPlaceholderSelection(memberId, memberLabel, technicalId)) {
      if (cellWrapper) {
        var prev = this._previousCellData || {};
        var prevSpan = cellWrapper.querySelector(".cell-value");
        if (prevSpan) { prevSpan.textContent = prev.memberLabel || "Selecionar..."; }
        cellWrapper._currentId = prev.memberId || "";
        cellWrapper.classList.remove("changed-cell");
      }
      return;
    }

    var dim0Key = this._rowKey(rowIndex);
    if (!this._localSelections[dim0Key]) { this._localSelections[dim0Key] = {}; }
    this._localSelections[dim0Key][dimensionId] = { id: technicalId, label: memberLabel };
    this._selectionRowIndex[dim0Key] = rowIndex;

    // Liberação voltou para NÃO APLICÁVEL: as demais dimensões (travadas) voltam junto, e a linha
    // volta a ser a base
    var gate = this._gateConfig();
    if (gate && dimensionId === gate.key && this._isDefaultMemberId(gate.key, technicalId, memberLabel, "")) {
      this._resetDropdownsToDefault(rowIndex, gate.key);
    }

    if (cellWrapper) {
      var valSpan = cellWrapper.querySelector(".cell-value");
      if (valSpan) { valSpan.textContent = memberLabel; valSpan.className = "cell-value"; }
      cellWrapper._currentId = technicalId;
      cellWrapper.classList.add("changed-cell");
    }

    var override = { dimensionId: dimensionId, memberId: technicalId };
    var targetObj = this._buildRowAddrObj(rowIndex, override, true);
    var newAddr = this._serializeAddrObj(targetObj);
    this._newRowAddrStr = newAddr;
    var zeroEnter = this._entersZeroStart(this._oldRowAddrStr, targetObj);
    var change = this._registerDropdownMove(rowIndex, this._oldRowAddrStr, newAddr, targetObj);

    // Voltou para a base (regra de liberação): a linha mostra de novo os valores pré-definidos
    if (gate && this._isBaseAddress(targetObj, null, null)) { this._showBaseValues(rowIndex, newAddr); }
    // Escolheu um membro que começa com 0 (ex: CLIENTE): a linha mostra 0, editável
    else if (zeroEnter) { this._showZeroValues(rowIndex); }

    // Responsabilidade CLIENTE trava/mostra 0; sair de tudo NÃO APLICÁVEL libera as medidas
    this._applyRowLock(rowIndex);

    this._changedValue           = change.value;
    this._measureChangeValue     = String(change.value || "");
    this._measureChangeMeasureId = change.measureId;
    this._measureChangeRowIndex  = String(rowIndex);
    this._measureChangeAddrStr   = newAddr;
    this._emitProperties({
      selectedCellData:       JSON.stringify(this._selectedCellData),
      changedValue:           this._changedValue,
      measureChangeValue:     this._measureChangeValue,
      measureChangeMeasureId: change.measureId,
      measureChangeRowIndex:  String(rowIndex),
      measureChangeAddrStr:   newAddr,
      pendingChanges:         this._serializePendingChanges(this._pendingChanges)
    });
    this._emitEvent("onDropdownChanged", this._selectedCellData);
  }

  // Seleção local do membro padrão (NÃO APLICÁVEL) em todas as dimensões de dropdown da linha,
  // exceto exceptKey; atualiza as células na tela
  _resetDropdownsToDefault(rowIndex, exceptKey) {
    var rowData = this._data[rowIndex] || {};
    var dim0Key = this._rowKey(rowIndex);
    var tr = this.shadowRoot.querySelector('tbody tr[data-row-index="' + rowIndex + '"]');
    var dds = tr ? tr.querySelectorAll(".cell-dropdown") : [];
    var count = this._metadata.feeds.dimensions.values.length;
    for (var i = 1; i < count; i++) {
      var key = "dimensions_" + i;
      if (key === exceptKey || !this._isDropdownDimension(key)) { continue; }
      var def = this._getDefaultMember(key, [(rowData[key] || {}).id], null);
      if (!def) { continue; }
      this._localSelections[dim0Key][key] = { id: def.value, label: def.label };
      for (var d = 0; d < dds.length; d++) {
        if (dds[d]._feedKey !== key) { continue; }
        var span = dds[d].querySelector(".cell-value");
        if (span) { span.textContent = def.label; span.className = "cell-value"; }
        dds[d]._currentId = def.value;
        dds[d].classList.add("changed-cell");
      }
    }
  }

  // Valores da base NÃO APLICÁVEL da conta (Data Action) de volta na linha: inputs, medidas locais
  // e valor exibido do endereço. Sem linha base no binding, as medidas ficam vazias.
  _showBaseValues(rowIndex, baseAddr) {
    var bi = this._baseRowIndex(this._rowKey(rowIndex));
    var baseRow = bi === -1 ? {} : this._data[bi];
    var tr = this.shadowRoot.querySelector('tbody tr[data-row-index="' + rowIndex + '"]');
    var inputs = tr ? tr.querySelectorAll("td.dt-mcell input") : [];
    var count = this._metadata.feeds.measures ? this._metadata.feeds.measures.values.length : 0;
    if (!this._localMeasures[rowIndex]) { this._localMeasures[rowIndex] = {}; }
    for (var i = 0; i < count; i++) {
      var key = "measures_" + i;
      var text = this._formatMeasureCell(baseRow[key]);
      var num = this._parseLocaleNumber(text);
      // "" (sem valor) também fica registrado: a próxima troca copia da base, não da linha exibida
      this._localMeasures[rowIndex][key] = isNaN(num) ? "" : num;
      this._setLocalCellValue(baseAddr, this._getMeasureIdByKey(key), text);
      if (inputs[i]) { inputs[i].value = text; inputs[i]._valueBeforeLock = text; }
    }
  }

  // Medidas da linha em 0 na tela (inputs e medidas locais) — o 0 já foi registrado na troca
  _showZeroValues(rowIndex) {
    var tr = this.shadowRoot.querySelector('tbody tr[data-row-index="' + rowIndex + '"]');
    var inputs = tr ? tr.querySelectorAll("td.dt-mcell input") : [];
    var count = this._metadata.feeds.measures ? this._metadata.feeds.measures.values.length : 0;
    if (!this._localMeasures[rowIndex]) { this._localMeasures[rowIndex] = {}; }
    for (var i = 0; i < count; i++) {
      this._localMeasures[rowIndex]["measures_" + i] = 0;
      if (inputs[i]) { inputs[i].value = "0"; inputs[i]._valueBeforeLock = "0"; }
    }
  }

  // Alterações pendentes da troca de combinação. Move só as medidas que têm valor (zera a
  // combinação antiga). Linha sem valor nenhum só registra a escolha (noMove). Destino num membro
  // sem valor ou que começa com 0 (ex: CLIENTE): todas as medidas vão a 0, inclusive as vazias.
  // Retorna {value, measureId} da primeira medida registrada (para measureChange*).
  _registerDropdownMove(rowIndex, oldAddr, newAddr, targetObj) {
    this._memberLabelIndex = {};
    var noValueTarget = this._isNoValueAddress(this._addrToPairsList(targetObj));
    // Destino que começa com 0 (ex: CLIENTE): todas as medidas vão a 0, editáveis depois
    var zeroTarget = this._entersZeroStart(oldAddr, targetObj);

    var feedCount = this._metadata.feeds.measures ? this._metadata.feeds.measures.values.length : 0;
    var keys = [];
    for (var k = 0; k < feedCount; k++) { keys.push("measures_" + k); }
    if (keys.length === 0) {
      for (var first in (this._localMeasures[rowIndex] || {})) { keys.push(first); break; }
      if (keys.length === 0) { keys.push("measures_0"); }
    }

    var result = null;
    for (var i = 0; i < keys.length; i++) {
      var measureId = this._getMeasureIdByKey(keys[i]);
      var value = this._getRowMeasureValue(rowIndex, keys[i]);
      if (value === "") { value = this._toCanonicalNumber(this._getCurrentLocalValue(oldAddr, measureId)); }
      if (zeroTarget) {
        // Medida vazia na combinação antiga: nada a apagar lá (noMove), só grava o 0 no destino
        this._setLocalCellValue(newAddr, measureId, "0");
        this._addPendingChange({ type: "dropdown", rowIndex: rowIndex, noMove: value === "", oldAddr: oldAddr, newAddr: newAddr, value: "0", measureId: measureId });
        if (!result) { result = { value: "0", measureId: measureId }; }
        continue;
      }
      if (value === "") {
        if (noValueTarget) {
          this._addPendingChange({ type: "dropdown", rowIndex: rowIndex, noMove: true, oldAddr: oldAddr, newAddr: newAddr, value: "", measureId: measureId });
          if (!result) { result = { value: "", measureId: measureId }; }
        }
        continue;
      }
      this._setLocalCellValue(newAddr, measureId, value);
      this._addPendingChange({ type: "dropdown", rowIndex: rowIndex, oldAddr: oldAddr, newAddr: newAddr, value: value, measureId: measureId });
      if (!result || result.value === "") { result = { value: value, measureId: measureId }; }
    }
    if (!result) {
      var firstId = this._getMeasureIdByKey(keys[0]);
      this._addPendingChange({ type: "dropdown", rowIndex: rowIndex, noMove: true, oldAddr: oldAddr, newAddr: newAddr, value: "", measureId: firstId });
      result = { value: "", measureId: firstId };
    }
    return result;
  }

  // ID técnico do membro ([DIM].[HIER].&[ID]): valor da opção → opções/childrenBinding por
  // rótulo → montado a partir do metadata da dimensão
  _resolveTechnicalId(dimensionId, memberId, memberLabel) {
    var isTechnical = function(id) { return !!id && id.indexOf(".&[") !== -1; };
    if (isTechnical(memberId)) { return memberId; }
    var candidates = [];
    if (this._dropdownOptions[dimensionId]) { candidates.push(this._dropdownOptions[dimensionId]); }
    var cfb = this._childrenFromBinding[dimensionId] || {};
    for (var p in cfb) { candidates.push(cfb[p]); }
    for (var c = 0; c < candidates.length; c++) {
      for (var o = 0; o < candidates[c].length; o++) {
        var opt = candidates[c][o];
        if ((opt.label && opt.label === memberLabel) || (opt.value && opt.value === memberId)) {
          if (isTechnical(opt.value)) { return opt.value; }
        }
      }
    }
    var dimMeta = this._metadata && this._metadata.dimensions ? this._metadata.dimensions[dimensionId] : null;
    if (dimMeta && dimMeta.id) {
      var hier = dimMeta.hierarchies && dimMeta.hierarchies[0] ? dimMeta.hierarchies[0].id : (dimMeta.id + "_H1");
      return "[" + dimMeta.id + "].[" + hier + "].&[" + this._cleanMemberId(memberId || memberLabel) + "]";
    }
    return memberId;
  }

  // Rótulos de nós usados como placeholder no modo legado (não são membros selecionáveis)
  _isPlaceholderSelection(memberId, memberLabel, technicalId) {
    var placeholders = ["RESPONSAVEL", "Periodos", "FONTE", "Selecionar...", "RESPONSABILIDADE", "PERIODICIDADE", "DESCRICAO_DA_CONTA"];
    for (var i = 0; i < placeholders.length; i++) {
      if (memberLabel === placeholders[i] || memberId === placeholders[i] || technicalId === placeholders[i]) { return true; }
    }
    return false;
  }
}
