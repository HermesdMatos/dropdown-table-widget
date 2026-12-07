// Parte da classe DropdownTableWidget: Botão Salvar e estilos dinâmicos. O build junta as partes em dropdown-table-widget-v2.js. // build:remove-line
class DropdownTableWidget extends HTMLElement { // build:remove-line
  // ─── Save Button ──────────────────────────────────────────────
  // Um clique dispara onSaveRequested uma única vez: novos cliques são ignorados até o script
  // chamar clearPendingChanges() (ou por 10s, se o script não chamar)
  _bindSaveButton() {
    var self = this;
    this.shadowRoot.getElementById("dt-save-btn").addEventListener("click", function() {
      if (Date.now() < self._saveInFlightUntil) { return; }
      self._saveInFlightUntil = Date.now() + 10000;
      var changedData = self._buildChangedData();
      var serialized = self._serializePendingChanges(self._pendingChanges);
      self._debugLog("Salvar", { pendingChanges: serialized, changedData: changedData });
      self._emitProperties({ pendingChanges: serialized });
      self._emitEvent("onSaveRequested", changedData);
    });
  }

  // detail do onSaveRequested: linhas alteradas (seleção ou medida) com endereço e medidas.
  // As chaves de "measures" seguem o valor do feed (comportamento mantido para scripts antigos).
  _buildChangedData() {
    var result = [];
    if (!this._metadata || !this._data) { return result; }
    var feed = this._metadata.feeds.measures ? this._metadata.feeds.measures.values : [];
    var changedRows = {};
    for (var lsKey in this._localSelections) {
      var lsRow = this._findRowIndexByDim0(lsKey);
      if (lsRow !== -1) { changedRows[lsRow] = true; }
    }
    for (var lmKey in this._localMeasures) { changedRows[lmKey] = true; }

    for (var ri in changedRows) {
      var rowIdx = parseInt(ri, 10);
      if (!this._data[rowIdx]) { continue; }
      var addrObj = this._buildRowAddrObj(rowIdx, null, true);
      var measures = {};
      var local = this._localMeasures[rowIdx] || {};
      for (var mkey in local) {
        var mv = feed[parseInt(mkey.replace("measures_", ""), 10)];
        measures[mv ? (typeof mv === "string" ? mv : (mv.id || mkey)) : mkey] = local[mkey];
      }
      result.push({ rowIndex: rowIdx, addrStr: this._serializeAddrObj(addrObj), measures: measures, address: addrObj });
    }
    return result;
  }
  // ─── Dynamic Styles ───────────────────────────────────────────
  _applyDynamicStyles() {
    // Altura da linha via variável CSS (cabeçalho, células, dropdown e input usam --dt-row-height)
    this.style.setProperty("--dt-row-height", (parseInt(this._rowHeight, 10) || 32) + "px");
    var wrapper = this.shadowRoot.getElementById("dt-wrapper");
    if (wrapper) {
      wrapper.style.fontFamily    = this._fontFamily;
      wrapper.style.fontSize      = this._fontSize;
      wrapper.style.fontWeight    = this._fontWeight;
      wrapper.style.fontStyle     = this._fontStyle;
      wrapper.style.textDecoration = this._textDecoration;
    }
  }

} // build:remove-line
