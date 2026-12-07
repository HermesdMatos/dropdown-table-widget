// Parte da classe DropdownTableWidget: Seleção de células e navegação por teclado. O build junta as partes em dropdown-table-widget-v2.js. // build:remove-line
class DropdownTableWidget extends HTMLElement { // build:remove-line
  // ─── Cell Selection ──────────────────────────────────────────────
  _getAllMeasureCells() {
    return Array.from(this.shadowRoot.querySelectorAll("tbody td.dt-mcell"));
  }

  _clearSelection() {
    for (var cs = 0; cs < this._selectedCells.length; cs++) {
      if (this._selectedCells[cs].tdEl) {
        this._selectedCells[cs].tdEl.classList.remove("dt-measure-cell-selected");
      }
    }
    this._selectedCells = [];
  }

  _selectCell(rowIndex, measureKey, tdEl) {
    tdEl.classList.add("dt-measure-cell-selected");
    this._selectedCells.push({ rowIndex: rowIndex, measureKey: measureKey, tdEl: tdEl });
  }

  _selectRange(anchorRow, anchorKey, endRow, endKey) {
    this._clearSelection();
    var allCells = this._getAllMeasureCells();
    if (allCells.length === 0) { return; }

    // Resolve índices de coluna das medidas
    var measureKeys = [];
    var firstRow = this.shadowRoot.querySelector("tbody tr[data-row-index]");
    if (firstRow) {
      var mCells = firstRow.querySelectorAll("td.dt-mcell");
      for (var mc = 0; mc < mCells.length; mc++) {
        measureKeys.push(mCells[mc].getAttribute("data-measure-key"));
      }
    }

    var anchorColIdx = measureKeys.indexOf(anchorKey);
    var endColIdx    = measureKeys.indexOf(endKey);
    if (anchorColIdx === -1) { anchorColIdx = 0; }
    if (endColIdx    === -1) { endColIdx    = 0; }

    var minRow = anchorRow < endRow ? anchorRow : endRow;
    var maxRow = anchorRow < endRow ? endRow     : anchorRow;
    var minCol = anchorColIdx < endColIdx ? anchorColIdx : endColIdx;
    var maxCol = anchorColIdx < endColIdx ? endColIdx    : anchorColIdx;

    for (var ci = 0; ci < allCells.length; ci++) {
      var td = allCells[ci];
      var ri = parseInt(td.getAttribute("data-row-index"), 10);
      var mk = td.getAttribute("data-measure-key");
      var colIdx = measureKeys.indexOf(mk);
      if (ri >= minRow && ri <= maxRow && colIdx >= minCol && colIdx <= maxCol) {
        this._selectCell(ri, mk, td);
      }
    }
  }

  // Seleção de células de medida arrastando o mouse (ligado uma vez em connectedCallback)
  _bindDragSelection() {
    var self = this;
    var wrapper = this.shadowRoot.getElementById("dt-wrapper");
    wrapper.addEventListener("mousedown", function(e) {
      var td = e.target.closest("td.dt-mcell");
      if (!td) { return; }
      self._clearSelection();
      // Clique direto no input: deixa o foco/edição acontecer
      if (e.target.tagName === "INPUT") { return; }
      e.preventDefault();
      self._isDragging = true;
      var row = parseInt(td.getAttribute("data-row-index"), 10);
      var key = td.getAttribute("data-measure-key");
      self._selAnchor = { rowIndex: row, measureKey: key };
      self._selectCell(row, key, td);
      wrapper.focus();
    });
    wrapper.addEventListener("mouseover", function(e) {
      if (!self._isDragging || !self._selAnchor) { return; }
      var td = e.target.closest("td.dt-mcell");
      if (!td) { return; }
      self._selectRange(self._selAnchor.rowIndex, self._selAnchor.measureKey, parseInt(td.getAttribute("data-row-index"), 10), td.getAttribute("data-measure-key"));
    });
  }

  _bindSelectionKeys() {
    var self = this;
    var wrapper = this.shadowRoot.getElementById("dt-wrapper");
    if (!wrapper) { return; }

    wrapper.setAttribute("tabindex", "0");

    wrapper.addEventListener("keydown", function(e) {
      // Delete — dispara evento com células selecionadas
      if (e.key === "Delete" && self._selectedCells.length > 0) {
        e.preventDefault();
        self._dispatchCellsDelete();
        return;
      }

      // Escape — limpa seleção
      if (e.key === "Escape") { self._clearSelection(); return; }

      // Ctrl+A — seleciona todas as células de medida
      if ((e.ctrlKey || e.metaKey) && e.key === "a") {
        e.preventDefault();
        self._clearSelection();
        var allCells = self._getAllMeasureCells();
        for (var ac = 0; ac < allCells.length; ac++) {
          var acTd = allCells[ac];
          self._selectCell(
            parseInt(acTd.getAttribute("data-row-index"), 10),
            acTd.getAttribute("data-measure-key"),
            acTd
          );
        }
        return;
      }

      // Ctrl+Shift+Seta — expande seleção
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === "ArrowRight" || e.key === "ArrowLeft" || e.key === "ArrowDown" || e.key === "ArrowUp")) {
        e.preventDefault();
        if (!self._selAnchor) { return; }

        var measureKeys2 = [];
        var firstRow2 = self.shadowRoot.querySelector("tbody tr[data-row-index]");
        if (firstRow2) {
          var mCells2 = firstRow2.querySelectorAll("td.dt-mcell");
          for (var mc2 = 0; mc2 < mCells2.length; mc2++) {
            measureKeys2.push(mCells2[mc2].getAttribute("data-measure-key"));
          }
        }

        var lastSel = self._selectedCells.length > 0 ? self._selectedCells[self._selectedCells.length - 1] : self._selAnchor;
        var curRow  = lastSel.rowIndex;
        var curCol  = measureKeys2.indexOf(lastSel.measureKey);
        if (curCol === -1) { curCol = 0; }

        var newRow = curRow;
        var newCol = curCol;
        if (e.key === "ArrowRight") { newCol = Math.min(newCol + 1, measureKeys2.length - 1); }
        if (e.key === "ArrowLeft")  { newCol = Math.max(newCol - 1, 0); }
        if (e.key === "ArrowDown")  { newRow = newRow + 1; }
        if (e.key === "ArrowUp")    { newRow = Math.max(newRow - 1, 0); }

        var newKey = measureKeys2[newCol] || lastSel.measureKey;
        self._selectRange(self._selAnchor.rowIndex, self._selAnchor.measureKey, newRow, newKey);
      }
    });
  }

} // build:remove-line
