// Parte da classe DropdownTableWidget: Métodos públicos chamados pelos scripts da story. O build junta as partes em dropdown-table-widget-v2.js. // build:remove-line
class DropdownTableWidget extends HTMLElement { // build:remove-line
  // ─── Methods ──────────────────────────────────────────────────
  setDropdownDimensions(v) { this.dropdownDimensions = v; }
  getDropdownDimensions() { return this.dropdownDimensions; }
  getLastAddMemberRequest()    { return JSON.stringify(this._lastAddMemberRequest || {}); }
  getDeleteMemberId()          { return this._deleteMemberId          || ""; }
  getDeleteMemberIdClean()      { return this._cleanMemberId(this._deleteMemberId); }
  getDeleteMemberDimensionId() { return this._deleteMemberDimensionId || ""; }
  getNewMemberId()          { return this._newMemberId; }
  getNewMemberDescription() { return this._newMemberDescription; }
  getNewMemberParentId()    { return this._newMemberParentId; }
  getNewMemberDimensionId() { return this._newMemberDimensionId; }
  getSelectedCellData() { return JSON.stringify(this._selectedCellData); }
  getPreviousCellData() { return JSON.stringify(this._previousCellData); }
  getOldRowAddrStr() {
    if (this._oldRowAddrStr) { return this._oldRowAddrStr; }
    var rowIndex = this._selectedCellData && this._selectedCellData.row !== undefined ? this._selectedCellData.row : -1;
    if (rowIndex === -1 || !this._data || !this._metadata) { return ""; }
    return this._buildRowAddrStr(rowIndex, null, false);
  }
  getNewRowAddrStr() {
    return this._newRowAddrStr || "";
  }
  _getRowMeasureValue(rowIndex, measureKey) {
    if (rowIndex === -1 || !this._data) { return ""; }
    var rowData = this._data[rowIndex];
    if (!rowData) { return ""; }

    if (!measureKey) { measureKey = "measures_0"; }
    // Checa localMeasures para essa medida específica
    if (this._localMeasures[rowIndex] && this._localMeasures[rowIndex][measureKey] !== undefined) {
      return String(this._localMeasures[rowIndex][measureKey]);
    }

    var mv = rowData[measureKey] || {};
    if (mv.raw !== null && mv.raw !== undefined && String(mv.raw) !== "NaN" && String(mv.raw) !== "null") {
      return String(mv.raw);
    }
    if (mv.value !== null && mv.value !== undefined && String(mv.value) !== "NaN" && String(mv.value) !== "null") {
      return String(mv.value);
    }
    if (mv.formattedValue !== undefined && mv.formattedValue !== null && String(mv.formattedValue) !== "") {
      return this._toCanonicalNumber(mv.formattedValue);
    }
    if (mv.formatted !== undefined && mv.formatted !== null && String(mv.formatted) !== "" && String(mv.formatted) !== "NaN") {
      return this._toCanonicalNumber(mv.formatted);
    }
    return "";
  }
  // Converte texto numérico (pt-BR ou en) em número.
  //   "1.593,95" → 1593.95 | "1,593.95" → 1593.95 | "10,5" → 10.5
  //   "1.500" → 1500 (ponto + 3 dígitos = milhar) | "10.5" → 10.5 | "" → NaN
  _parseLocaleNumber(v) {
    if (typeof v === "number") { return v; }
    var s = String(v === null || v === undefined ? "" : v).replace(/[^0-9.,\-]/g, "");
    if (s === "" || s === "-") { return NaN; }
    var lastComma = s.lastIndexOf(",");
    var lastDot   = s.lastIndexOf(".");
    if (lastComma !== -1 && lastDot !== -1) {
      if (lastComma > lastDot) { s = s.replace(/\./g, "").replace(",", "."); }
      else                     { s = s.replace(/,/g, ""); }
    } else if (lastComma !== -1) {
      s = s.split(",").length > 2 ? s.replace(/,/g, "") : s.replace(",", ".");
    } else if (lastDot !== -1) {
      var dotParts = s.split(".");
      if (dotParts.length > 2 || dotParts[1].length === 3) { s = s.replace(/\./g, ""); }
    }
    return parseFloat(s);
  }
  // Retorna o número em formato canônico ("1593.95") ou "" se não for numérico
  _toCanonicalNumber(v) {
    var n = this._parseLocaleNumber(v);
    return isNaN(n) ? "" : String(n);
  }
  // ID técnico da medida de um feed ("measures_1" → "CUSTO"). Fonte única para a edição de
  // medida, a troca de dropdown e a lista de gravação (antes havia duas lógicas diferentes).
  _getMeasureIdByKey(measureKey) {
    var key = measureKey || "measures_0";
    var idx = parseInt(key.replace("measures_", ""), 10);
    var meta = this._metadata;
    if (!meta) { return key; }
    var msm = meta.mainStructureMembers;
    if (msm) {
      var entry = msm[key];
      if (!entry && !isNaN(idx)) { entry = msm[Object.keys(msm)[idx]]; }
      if (entry && entry.id) { return entry.id; }
      if (typeof entry === "string") { return entry; }
    }
    var feed = meta.feeds && meta.feeds.measures ? meta.feeds.measures.values : [];
    var mv = !isNaN(idx) ? feed[idx] : null;
    if (mv) { return typeof mv === "string" ? mv : (mv.id || key); }
    return this._mesLabels[idx] || key;
  }
  // Resolve a chave de _localSelections (id de dimensions_0, ou rowIndex como string) para o rowIndex
  _findRowIndexByDim0(key) {
    if (!this._data) { return -1; }
    var known = this._selectionRowIndex ? this._selectionRowIndex[key] : undefined;
    if (known !== undefined && this._data[known] && ((this._data[known]["dimensions_0"] || {}).id || String(known)) === key) {
      return known;
    }
    for (var fr = 0; fr < this._data.length; fr++) {
      if (((this._data[fr]["dimensions_0"] || {}).id || String(fr)) === key) { return fr; }
    }
    return -1;
  }
  _createRowKey(addrStr, measureId) {
    return (addrStr || "") + "___" + (measureId || "");
  }
  _getCurrentLocalValue(addrStr, measureId) {
    var rowKey = this._createRowKey(addrStr, measureId);
    if (this._localData && this._localData[rowKey]) {
      return this._localData[rowKey].value;
    }
    if (this._originalData[rowKey] !== undefined) {
      return this._originalData[rowKey];
    }
    return "";
  }
  _setLocalCellValue(addrStr, measureId, value) {
    var rowKey = this._createRowKey(addrStr, measureId);
    this._localData[rowKey] = {
      value: value,
      changed: true
    };
    return rowKey;
  }
  _addPendingChange(change) {
    // Encadeia com registro existente da mesma medida cujo destino é a origem desta mudança:
    // A→B seguido de B→C vira A→C; edições repetidas na mesma célula atualizam o valor.
    for (var pi = this._pendingChanges.length - 1; pi >= 0; pi--) {
      var existing = this._pendingChanges[pi];
      if (existing.measureId === change.measureId && existing.newAddr === change.oldAddr) {
        existing.newAddr = change.newAddr;
        existing.value   = change.value;
        if (existing.oldAddr !== existing.newAddr) { existing.type = "dropdown"; }
        return;
      }
    }
    this._pendingChanges.push(change);
  }
  _serializePendingChanges(changes) {
    if (!changes || !changes.length) { return ""; }
    var result = "";
    for (var i = 0; i < changes.length; i++) {
      var item = changes[i] || {};
      if (i > 0) { result += "###"; }
      // value já chega canônico ("1593.95") — ver _parseLocaleNumber
      var val = item.value === undefined || item.value === null ? "" : String(item.value);
      result += (item.oldAddr || "") + "§" + (item.newAddr || "") + "§" + val + "§" + (item.measureId || "");
    }
    return result;
  }
  _buildRowAddrStr(rowIndex, overrideSelection, includeLocalSelections) {
    return this._serializeAddrObj(this._buildRowAddrObj(rowIndex, overrideSelection, includeLocalSelections));
  }
  _serializeAddrObj(addrObj) {
    var addrStr = "";
    for (var k in addrObj) {
      if (addrObj[k] !== undefined && addrObj[k] !== "") {
        addrStr = addrStr + k + "|~|" + addrObj[k] + "|||";
      }
    }
    return addrStr;
  }
  // Endereço da linha: dimensions_0 do binding → rowValuesMap → _localSelections → override
  _buildRowAddrObj(rowIndex, overrideSelection, includeLocalSelections) {
    if (rowIndex === -1 || !this._data || !this._metadata) { return {}; }
    var rowData = this._data[rowIndex];
    if (!rowData) { return {}; }
    var addrObj = {};
    var dim0 = rowData["dimensions_0"] || {};
    if (dim0.id) {
      var realId0 = "dimensions_0";
      if (this._metadata.dimensions && this._metadata.dimensions["dimensions_0"]) {
        realId0 = this._metadata.dimensions["dimensions_0"].id || realId0;
      }
      addrObj[realId0] = dim0.id;
    }
    // Membro gravado que o próprio binding já traz na linha (folha com parentId; nunca nó;
    // só em linha com valor — sem valor é combinação vazia, não gravação)
    var rowHasData = this._rowHasData(rowData);
    for (var bk in rowData) {
      if (!rowHasData) { break; }
      if (bk.indexOf("dimensions_") !== 0 || bk === "dimensions_0") { continue; }
      var bcell = rowData[bk] || {};
      if (bcell.id && bcell.parentId && !this._isNodeId(bk, bcell.id, null) && this._cleanMemberId(bcell.id) !== "#") {
        addrObj[this._dimRealId(bk)] = bcell.id;
      }
    }
    // Valores gravados: setRowValues (script) ou valuesBinding (Builder) — prevalecem sobre o binding
    var rvStr = this._getRowValuesString(dim0.id || "");
    if (rvStr) {
      var rparts = rvStr.split("|");
      var dimsLen = rparts.length;
      if (this._metadata.feeds && this._metadata.feeds.dimensions && this._metadata.feeds.dimensions.values) {
        dimsLen = Math.max(dimsLen, this._metadata.feeds.dimensions.values.length);
      }
      for (var rdi = 1; rdi < dimsLen; rdi++) {
        var rdk = "dimensions_" + rdi;
        var rRealId = this._metadata.dimensions && this._metadata.dimensions[rdk] ? this._metadata.dimensions[rdk].id : rdk;
        if (rparts[rdi] !== undefined && rparts[rdi] !== "") { addrObj[rRealId] = rparts[rdi]; }
      }
    }
    var brsRowData = this._data && this._data[rowIndex] ? this._data[rowIndex] : {};
    var brsKey = (brsRowData["dimensions_0"] || {}).id || String(rowIndex);
    // Seleções já salvas valem como estado do modelo até o binding atualizar
    var selSources = [this._savedSelections];
    if (includeLocalSelections) { selSources.push(this._localSelections); }
    for (var ss = 0; ss < selSources.length; ss++) {
      var src = selSources[ss] && selSources[ss][brsKey];
      if (!src) { continue; }
      for (var ldk in src) {
        var lsel = src[ldk];
        if (lsel && lsel.id && lsel.id !== "") {
          var lRealId = this._metadata.dimensions && this._metadata.dimensions[ldk] ? this._metadata.dimensions[ldk].id : ldk;
          addrObj[lRealId] = lsel.id;
        }
      }
    }
    // Dimensões de dropdown ainda sem valor: membro padrão ("NÃO APLICAVEL") — é o que a célula mostra
    if (this._isExplicitDropdownMode() && this._metadata.feeds && this._metadata.feeds.dimensions) {
      var ddCount = this._metadata.feeds.dimensions.values.length;
      for (var ddi = 1; ddi < ddCount; ddi++) {
        var ddKey = "dimensions_" + ddi;
        var ddReal = this._dimRealId(ddKey);
        if (addrObj[ddReal] || !this._isDropdownDimension(ddKey)) { continue; }
        var ddDef = this._getDefaultMember(ddKey, [(rowData[ddKey] || {}).id], null);
        if (ddDef) { addrObj[ddReal] = ddDef.value; }
      }
    }
    if (overrideSelection && overrideSelection.dimensionId) {
      var oRealId =this._metadata.dimensions && this._metadata.dimensions[overrideSelection.dimensionId] ? this._metadata.dimensions[overrideSelection.dimensionId].id : overrideSelection.dimensionId;
      addrObj[oRealId] = overrideSelection.memberId || "";
    }
    return addrObj;
  }
  getActiveFilters() { return "{}"; } // mantido por compatibilidade com o JSON (sem filtros ativos próprios)

  setDropdownOptions(v) {
    try {
      var cfg = JSON.parse(v);
      this._dropdownOptions = {};
      for (var i = 0; i < cfg.length; i++) {
        var item = cfg[i];
        var opts = [];
        for (var j = 0; j < item.options.length; j++) {
          var o = item.options[j];
          if (typeof o === "string") {
            opts.push({ value: o, label: o });
          } else {
            opts.push({ value: o.value || o.id || o, label: o.label || o.description || o.value || o });
          }
        }
        this._dropdownOptions[item.dimensionKey] = opts;
      }
      this._render();
    } catch(e) { console.error("setDropdownOptions error:", e); }
  }
  getDropdownOptions() { return JSON.stringify(this._dropdownOptions); }

  setMeasureLabels(v) {
    try { this._measureLabels = JSON.parse(v); this._render(); }
    catch(e) { console.error("setMeasureLabels error:", e); }
  }
  getMeasureLabels() { return JSON.stringify(this._measureLabels || []); }

  // Filtro no binding pelo script (ex: dropdowntable_1.setDimensionFilter("Date", "2024.01")).
  // Só atua se o objeto do binding expuser setDimensionFilter/removeDimensionFilter.
  setDimensionFilter(dimensionId, memberIds) {
    try {
      var binding = this.myDataBinding;
      if (!binding) { return; }
      var ids = Array.isArray(memberIds) ? memberIds : [memberIds];
      if (typeof binding.setDimensionFilter === "function") {
        binding.setDimensionFilter(dimensionId, ids);
      }
    } catch(e) { console.error("setDimensionFilter error:", e); }
  }

  removeDimensionFilter(dimensionId) {
    try {
      var binding = this.myDataBinding;
      if (!binding) { return; }
      if (typeof binding.removeDimensionFilter === "function") {
        binding.removeDimensionFilter(dimensionId);
      }
    } catch(e) { console.error("removeDimensionFilter error:", e); }
  }

  // Recebe mapeamento {contaId: "contaId|periodoId|fonteId|respId"} e aplica nos dropdowns
  setRowValues(v) {
    try {
      var map = JSON.parse(v);
      this._rowValuesMap = map;
      this._savedSelections = {}; // script trouxe os valores atuais do modelo
      this._debugLog("setRowValues", map);
      this._render();
    } catch(e) { console.error("setRowValues error:", e); }
  }

} // build:remove-line
