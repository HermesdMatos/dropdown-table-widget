// Parte da classe DropdownTableWidget: Célula de dropdown (abrir, buscar, fechar). O build junta as partes em dropdown-table-widget-v2.js. // build:remove-line
class DropdownTableWidget extends HTMLElement { // build:remove-line
  // ─── Dropdown cell ────────────────────────────────────────────
  // onPick (opcional): ação ao escolher um item; sem ele, troca o valor da dimensão (_selectValue)
  _buildDropdownCell(td, rowIndex, dimensionId, currentLabel, currentId, options, onPick) {
    var self    = this;
    var wrapper = document.createElement("div");
    wrapper.className = "cell-dropdown";
    wrapper.tabIndex  = 0;
    wrapper._feedKey  = dimensionId; // usado pela trava de liberação (_applyRowLock)
    // Aplica alinhamento via justify-content
    var align = self._cellAlign || "left";
    if (align === "center") { wrapper.style.justifyContent = "center"; }
    else if (align === "right") { wrapper.style.justifyContent = "flex-end"; }
    else { wrapper.style.justifyContent = "flex-start"; }

    var valueSpan = document.createElement("span");
    valueSpan.className = currentLabel ? "cell-value" : "cell-value empty";
    valueSpan.textContent = currentLabel || "Selecionar...";
    valueSpan.style.textAlign = self._cellAlign || "left";

    var arrow = document.createElement("span");
    arrow.className = "cell-arrow";
    // Chevron fino (slim-arrow-down do Fiori)
    arrow.innerHTML = '<svg viewBox="0 0 12 12" fill="none"><path d="M2.5 4.5L6 8l3.5-3.5" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';

    wrapper.appendChild(valueSpan);
    wrapper.appendChild(arrow);

    // Leitor de tela: célula é um combobox que abre a lista (dt-dropdown, role=listbox)
    wrapper.setAttribute("role", "combobox");
    wrapper.setAttribute("aria-haspopup", "listbox");
    wrapper.setAttribute("aria-expanded", "false");
    wrapper.setAttribute("aria-controls", "dt-dropdown");
    wrapper.setAttribute("aria-label", self._cellAriaLabel(rowIndex, dimensionId));

    wrapper.addEventListener("click", function(e) {
      e.stopPropagation();
      if (!onPick && self._isDropdownLocked(rowIndex, dimensionId)) { self._closeDropdown(); return; }
      var effectiveId = wrapper._currentId !== undefined ? wrapper._currentId : currentId;
      self._openDropdown(wrapper, rowIndex, dimensionId, effectiveId, options, onPick);
    });
    wrapper.addEventListener("keydown", function(e) {
      // Lista aberta: setas percorrem as opções, Enter/Espaço escolhe, Tab fecha
      if (self._activeCell === wrapper) {
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          self._moveDropdownHighlight(e.key === "ArrowDown" ? 1 : -1);
          return;
        }
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); self._pickHighlighted(); return; }
        if (e.key === "Tab") { self._closeDropdown(); return; }
      }
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); wrapper.click(); }
      if (e.key === "Escape") { self._closeDropdown(); }
      self._handleArrowNavigation(e, wrapper);
    });

    td.appendChild(wrapper);
    return wrapper;
  }

  _openDropdown(cellEl, rowIndex, dimensionId, currentId, options, onPick) {
    var self = this;
    this._closeDropdown();
    if (!options) { options = []; }

    cellEl.classList.add("active");
    cellEl.setAttribute("aria-expanded", "true");
    this._activeCell = cellEl;
    this._ddItems = [];      // opções escolhíveis pelo teclado
    this._ddActive = -1;     // índice destacado pelo teclado
    this._ddSelected = -1;   // índice do valor atual

    var list = this.shadowRoot.getElementById("dt-dropdown");
    list.innerHTML = "";
    list.classList.remove("hidden");

    // Extrai ID limpo para comparação (ex: "[DIM].[HIER].&[Mensal]" → "Mensal")
    var cleanCurrentId = currentId;
    var cleanMatch = currentId ? currentId.match(/\.&\[([^\]]+)\]$/) : null;
    if (cleanMatch) { cleanCurrentId = cleanMatch[1]; }

    var filteredOptions = [];
    for (var fi = 0; fi < options.length; fi++) {
      var opt = options[fi];
      if (this._cleanMemberId(opt.value).toUpperCase() === "ROOT") { continue; }
      filteredOptions.push(opt);
    }
    if (filteredOptions.length === 0) {
      var emptyItem = document.createElement("div");
      emptyItem.className = "dt-dropdown-item dt-dropdown-empty";
      emptyItem.textContent = "Sem opções — configure o childrenBinding ou o valuesBinding";
      list.appendChild(emptyItem);
    }

    for (var i = 0; i < filteredOptions.length; i++) {
      (function(opt) {
        // Extrai ID limpo da opção para comparação
        var cleanOptId = opt.value;
        var optMatch = opt.value ? opt.value.match(/\.&\[([^\]]+)\]$/) : null;
        if (optMatch) { cleanOptId = optMatch[1]; }

        var isSelected = cleanOptId === cleanCurrentId || opt.value === currentId;
        var item = document.createElement("div");
        item.className = isSelected ? "dt-dropdown-item selected" : "dt-dropdown-item";
        item.textContent = opt.label;
        item.id = "dt-dd-opt-" + self._ddItems.length;
        item.setAttribute("role", "option");
        item.setAttribute("aria-selected", isSelected ? "true" : "false");
        // Mesma ação para o mouse (mousedown) e o teclado (_pickHighlighted)
        item._pick = function() {
          if (onPick) { self._closeDropdown(); onPick(opt); return; }
          self._selectValue(rowIndex, dimensionId, opt.value, opt.label);
          self._closeDropdown();
        };
        item.addEventListener("mousedown", function(e) {
          e.preventDefault();
          item._pick();
        });
        if (isSelected && self._ddSelected === -1) { self._ddSelected = self._ddItems.length; }
        self._ddItems.push(item);
        list.appendChild(item);
      })(filteredOptions[i]);
    }

    var wrapper = this.shadowRoot.getElementById("dt-wrapper");
    var wrapperRect = wrapper.getBoundingClientRect();
    var cellRect = cellEl.getBoundingClientRect();

    var listW = Math.max(cellRect.width, 160);
    var left  = cellRect.left - wrapperRect.left + wrapper.scrollLeft;
    var top   = cellRect.bottom - wrapperRect.top + wrapper.scrollTop;

    var listH = Math.min(Math.max(filteredOptions.length, 1) * 32 + 8, 264); // itens de 32px (popover Fiori)
    if (cellRect.bottom + listH > window.innerHeight - 8) {
      top = cellRect.top - wrapperRect.top + wrapper.scrollTop - listH - 2;
    }

    list.style.position = "absolute";
    list.style.left     = left + "px";
    list.style.top      = top  + "px";
    list.style.minWidth = listW + "px";

  }

  _closeDropdown() {
    var list = this.shadowRoot.getElementById("dt-dropdown");
    if (list) { list.classList.add("hidden"); list.innerHTML = ""; }
    if (this._activeCell) {
      this._activeCell.classList.remove("active");
      this._activeCell.setAttribute("aria-expanded", "false");
      this._activeCell.removeAttribute("aria-activedescendant");
      this._activeCell = null;
    }
    this._ddItems = [];
    this._ddActive = -1;
    this._ddSelected = -1;
  }

  // Teclado na lista aberta: o foco fica na célula e a opção destacada é anunciada
  // por aria-activedescendant. A primeira seta parte do valor atual.
  _moveDropdownHighlight(delta) {
    var items = this._ddItems || [];
    if (items.length === 0 || !this._activeCell) { return; }
    var from = this._ddActive !== -1 ? this._ddActive : this._ddSelected;
    var next = from === -1 ? (delta > 0 ? 0 : items.length - 1) : from + delta;
    next = Math.max(0, Math.min(items.length - 1, next));
    if (this._ddActive !== -1 && items[this._ddActive]) { items[this._ddActive].classList.remove("kb-active"); }
    this._ddActive = next;
    items[next].classList.add("kb-active");
    this._activeCell.setAttribute("aria-activedescendant", items[next].id);
    if (items[next].scrollIntoView) { items[next].scrollIntoView({ block: "nearest" }); }
  }

  // Enter/Espaço com a lista aberta: escolhe a opção destacada. Sem destaque (ou o próprio
  // valor atual), só fecha a lista — não registra troca.
  _pickHighlighted() {
    var items = this._ddItems || [];
    var idx = this._ddActive;
    if (idx === -1 || idx === this._ddSelected || !items[idx]) { this._closeDropdown(); return; }
    items[idx]._pick();
  }

  // Nome acessível da célula: coluna — conta (ex: "Periodicidade — Conta 1")
  _cellAriaLabel(rowIndex, feedKey) {
    var col = parseInt(String(feedKey).replace("dimensions_", ""), 10);
    var colLabel = (this._dimLabels && this._dimLabels[col]) || feedKey;
    var row = (this._data && this._data[rowIndex]) || {};
    var acc = row.dimensions_0 || {};
    var accLabel = acc.label || acc.id || "";
    return accLabel && col !== 0 ? colLabel + " — " + accLabel : colLabel;
  }

} // build:remove-line
