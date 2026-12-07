// Parte da classe DropdownTableWidget: Propriedades do SAC (getters/setters) e styleConfig. O build junta as partes em dropdown-table-widget-v2.js. // build:remove-line
class DropdownTableWidget extends HTMLElement { // build:remove-line
  // ─── Properties ───────────────────────────────────────────────
  get dropdownOptions() { return JSON.stringify(this._dropdownOptions || {}); }
  set styleConfig(v) { this.applyStyleConfig(v); }

  applyStyleConfig(v) {
    try {
      var cfg = typeof v === "string" ? JSON.parse(v) : v;
      // Cores do painel viram variáveis CSS. Grupo 1: vazio mantém a atual; grupo 2: vazio volta ao padrão.
      var name;
      for (name in CSS_VARS_IF_SET) { if (cfg[name]) { this.style.setProperty(CSS_VARS_IF_SET[name], cfg[name]); } }
      for (name in CSS_VARS_ALWAYS) { if (cfg[name] !== undefined) { this.style.setProperty(CSS_VARS_ALWAYS[name], cfg[name]); } }
      if (cfg.rowHeight)         { this._rowHeight = parseInt(cfg.rowHeight, 10) || 32; }
      if (cfg.colWidth)          { this._colWidth = cfg.colWidth; }
      if (cfg.fontFamily)        { this._fontFamily = cfg.fontFamily; }
      if (cfg.fontSize)          { this._fontSize = cfg.fontSize; }
      if (cfg.fontWeight)        { this._fontWeight = cfg.fontWeight; }
      if (cfg.fontStyle)         { this._fontStyle = cfg.fontStyle; }
      if (cfg.textDecoration)    { this._textDecoration = cfg.textDecoration; }
      if (cfg.tableTitle  !== undefined) { this._tableTitle  = cfg.tableTitle; }
      if (cfg.titleColor  !== undefined) { this._titleColor  = cfg.titleColor; }
      if (cfg.titleSize   !== undefined) { this._titleSize   = cfg.titleSize; }
      if (cfg.headerAlign !== undefined) { this._headerAlign = cfg.headerAlign; }
      if (cfg.titleAlign  !== undefined) { this._titleAlign  = cfg.titleAlign; }
      if (cfg.cellAlign   !== undefined) { this._cellAlign   = cfg.cellAlign; }
      if (cfg.dropdownDimensions !== undefined) {
        this._explicitDropdownDims = Array.isArray(cfg.dropdownDimensions) ? cfg.dropdownDimensions : [];
        this._dsMembersRequested = false; // dimensões mudaram → recarrega membros
      }
      if (cfg.debugMode !== undefined) { this._debugMode = !!cfg.debugMode; }
      if (cfg.emptyDefaultLabel !== undefined) { this._emptyDefaultLabel = String(cfg.emptyDefaultLabel || ""); }
      if (cfg.writeHierarchies !== undefined) { this._writeHierarchies = this._parseRuleLines(cfg.writeHierarchies, false); }
      // Campo vazio no painel = nenhum membro trava/grava 0
      if (cfg.noValueMembers   !== undefined) { this._noValueMembers = this._parseRuleLines(cfg.noValueMembers, true); }
      // Campo vazio no painel = nenhum membro começa com 0 (move/copia os valores como SAPORE)
      if (cfg.zeroStartMembers !== undefined) { this._zeroStartMembers = this._parseRuleLines(cfg.zeroStartMembers, true); }
      if (cfg.lockedAccounts   !== undefined) {
        this._lockedAccounts = Array.isArray(cfg.lockedAccounts) ? cfg.lockedAccounts.map(String) : [];
        this._lockedAccountSet = null;
      }
      if (cfg.deleteValue      !== undefined) { this._deleteValue      = String(cfg.deleteValue); }
      // Campo vazio no painel = regra desligada (comportamento anterior)
      if (cfg.baseCopyMembers  !== undefined) { this._baseCopyMembers  = this._parseRuleLines(cfg.baseCopyMembers, true); }
      if (cfg.saveBtnLabel     !== undefined) {
        var btnEl = this.shadowRoot.getElementById("dt-save-btn");
        if (btnEl) { btnEl.textContent = cfg.saveBtnLabel || "Salvar"; }
      }
      this._applyDynamicStyles();
      this._render();
    } catch(e) { console.error("applyStyleConfig error:", e); }
  }

  set dropdownOptions(v) { this.setDropdownOptions(v); }

  get availableAccounts() { return this._availableAccounts || "[]"; }
  set availableAccounts(v) { if (typeof v === "string" && v !== "") { this._availableAccounts = v; } }

  get availableDimensions() { return this._availableDimensions || "[]"; }
  // Publicado pelo widget para o painel; o valor persistido evita re-publicar sem mudança
  set availableDimensions(v) { if (typeof v === "string" && v !== "") { this._availableDimensions = v; } }

  get dropdownDimensions() { return JSON.stringify(this._dropdownDimensions); }
  set dropdownDimensions(v) {
    try { this._dropdownDimensions = JSON.parse(v); } catch(e) { this._dropdownDimensions = []; }
    this._render();
  }
  get selectedCellData() { return JSON.stringify(this._selectedCellData); }
  set selectedCellData(v) { try { this._selectedCellData = JSON.parse(v); } catch(e) { this._debugLog("selectedCellData: JSON inválido, mantido o anterior", v); } }

  get lastAddMemberRequest() { return JSON.stringify(this._lastAddMemberRequest || {}); }
  set lastAddMemberRequest(v) { try { this._lastAddMemberRequest = JSON.parse(v); } catch(e) { this._debugLog("lastAddMemberRequest: JSON inválido, mantido o anterior", v); } }

  get newMemberId()          { return this._newMemberId          || ""; }
  set newMemberId(v)          { this._newMemberId          = v || ""; }
  get newMemberDescription() { return this._newMemberDescription || ""; }
  set newMemberDescription(v) { this._newMemberDescription = v || ""; }
  get newMemberParentId()    { return this._newMemberParentId    || ""; }
  set newMemberParentId(v)    { this._newMemberParentId    = v || ""; }

  get dimensionFilterId()          { return this._dimensionFilterId || ""; }
  set dimensionFilterId(v)          { this._dimensionFilterId = v || ""; this._applyExternalFilter(); }
  get dimensionFilterMembers()     { return this._dimensionFilterMembers || ""; }
  set dimensionFilterMembers(v)    { this._dimensionFilterMembers = v || ""; this._applyExternalFilter(); }

  _applyExternalFilter() {
    try {
      var dimId   = this._dimensionFilterId;
      var members = this._dimensionFilterMembers;
      if (!dimId) { return; }

      // Tenta via myDataBinding (SAC injeta métodos dinamicamente após filtro ser adicionado no binding)
      var binding = this.myDataBinding;
      if (!binding) { return; }

      if (members === "" || members === undefined) {
        if (typeof binding.removeDimensionFilter === "function") {
          binding.removeDimensionFilter(dimId);
        }
      } else {
        var ids = typeof members === "string" ? members.split(",").map(function(s){return s.trim();}) : [members];
        if (typeof binding.setDimensionFilter === "function") {
          binding.setDimensionFilter(dimId, ids);
        }
      }
    } catch(e) { console.error("_applyExternalFilter error:", e); }
  }

  get measureChangeValue()     { return this._measureChangeValue     || ""; }
  set measureChangeValue(v)     { this._measureChangeValue     = v || ""; }
  get measureChangeMeasureId() { return this._measureChangeMeasureId || ""; }
  set measureChangeMeasureId(v) { this._measureChangeMeasureId = v || ""; }
  get measureChangeRowIndex()  { return this._measureChangeRowIndex  || ""; }
  set measureChangeRowIndex(v)  { this._measureChangeRowIndex  = v || ""; }
  get measureChangeAddrStr()   { return this._measureChangeAddrStr   || ""; }
  set measureChangeAddrStr(v)   { this._measureChangeAddrStr   = v || ""; }
  get pendingChanges() {
    return this._serializePendingChanges(this._pendingChanges);
  }
  // Somente leitura para o SAC. O valor que o SAC devolve (eco do propertiesChanged ou valor salvo
  // na story em modo de edição) não é reaplicado: evita reenviar alterações de outra sessão.
  set pendingChanges(v) { /* estado interno é a fonte da verdade */ }

  getMeasureChangeValue()     { return this._measureChangeValue     || ""; }
  getChangedValue()           { return this._changedValue           || ""; }
  getMeasureChangeMeasureId() { return this._measureChangeMeasureId || ""; }
  getMeasureChangeRowIndex()  { return this._measureChangeRowIndex  || ""; }
  getMeasureChangeAddrStr()   { return this._measureChangeAddrStr   || ""; }
  getPendingChanges()         { return this._serializePendingChanges(this._pendingChanges); }

} // build:remove-line
