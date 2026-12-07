// Parte da classe DropdownTableWidget: Renderização da tabela. O build junta as partes em dropdown-table-widget-v2.js. // build:remove-line
class DropdownTableWidget extends HTMLElement { // build:remove-line
  // ─── Render ───────────────────────────────────────────────────
  _render() {
    // Caches por render: opções podem ter mudado (binding, getMembers, painel)
    this._defaultMemberCache = {};
    this._memberLabelIndex = {};
    this._fallbackOptionsCache = {};
    var headerRow = this.shadowRoot.getElementById("dt-header");
    var tbody     = this.shadowRoot.getElementById("dt-body");
    var emptyMsg  = this.shadowRoot.getElementById("dt-empty");

    this._renderTitleAndToolbar();

    headerRow.innerHTML = "";
    tbody.innerHTML = "";

    if (!this._metadata || !this._data || this._data.length === 0) {
      emptyMsg.classList.remove("hidden");
      return;
    }
    emptyMsg.classList.add("hidden");

    var dimensions = this._metadata.feeds.dimensions.values;
    var measureFeed = this._metadata.feeds.measures ? this._metadata.feeds.measures.values : [];
    var measureKeys = [];
    var measureIds = [];
    for (var mvi = 0; mvi < measureFeed.length; mvi++) {
      measureKeys.push("measures_" + mvi);
      measureIds.push(this._getMeasureIdByKey("measures_" + mvi));
    }

    this._renderHeaderRow(headerRow, dimensions, measureKeys);

    var childrenByParent = this._collectChildrenByParent(dimensions);
    var bestRowByDim0 = this._pickBestRowPerAccount(dimensions);
    var renderList = this._buildRenderList(bestRowByDim0, childrenByParent);

    var totalCols = dimensions.length + measureKeys.length;
    var self2 = this;
    var ctx = { dimensions: dimensions, measureKeys: measureKeys, measureIds: measureIds, childrenByParent: childrenByParent, tbody: tbody };
    var renderRow = function(ri) { self2._renderDataRow(ri, ctx); };

    for (var ri2 = 0; ri2 < renderList.length; ri2++) {
      var item = renderList[ri2];
      if (item.type === "header") {
        this._renderGroupRow(tbody, "dt-group-header", "dt-group-cell", item.label, totalCols);
      } else if (item.type === "subheader") {
        this._renderGroupRow(tbody, "dt-subheader", "dt-subgroup-cell", item.label, totalCols);
      } else if (item.type === "subgroupSelect") {
        this._renderSubgroupSelect(item, renderRow, bestRowByDim0);
      } else {
        renderRow(item.rowIndex);
      }
    }
  }

  // Título e toolbar Fiori: título à esquerda e Salvar à direita; some só se não houver nenhum dos dois
  _renderTitleAndToolbar() {
    var titleEl = this.shadowRoot.getElementById("dt-title");
    if (titleEl) {
      if (this._tableTitle) {
        titleEl.textContent    = this._tableTitle;
        titleEl.style.color    = this._titleColor  || "#1d2d3e";
        titleEl.style.fontSize = this._titleSize   || "16px";
        titleEl.style.textAlign = this._titleAlign || "left";
        titleEl.classList.remove("hidden");
      } else {
        titleEl.classList.add("hidden");
      }
    }

    var toolbarEl = this.shadowRoot.getElementById("dt-toolbar");
    var saveBtnEl = this.shadowRoot.getElementById("dt-save-btn");
    if (saveBtnEl) { saveBtnEl.classList.toggle("hidden", !this._showSaveButton); }
    if (toolbarEl) {
      if (this._showSaveButton || this._tableTitle) { toolbarEl.classList.remove("hidden"); }
      else { toolbarEl.classList.add("hidden"); }
    }
  }

  // Cabeçalho (setMeasureLabels sobrescreve os rótulos de medida a qualquer momento)
  _renderHeaderRow(headerRow, dimensions, measureKeys) {
    var colMin = this._colWidth === "auto" ? null : this._colWidth + "px";
    for (var i = 0; i < dimensions.length; i++) {
      var th = document.createElement("th");
      th.textContent = this._dimLabels[i] || ("Dim " + i);
      th.style.minWidth  = colMin || "120px";
      th.style.textAlign = this._headerAlign || "left";
      headerRow.appendChild(th);
    }
    for (var j = 0; j < measureKeys.length; j++) {
      var thm = document.createElement("th");
      thm.textContent = this._measureLabels[j] || this._mesLabels[j] || ("Med " + j);
      thm.style.textAlign = this._headerAlign || "right";
      thm.style.minWidth  = colMin || "100px";
      headerRow.appendChild(thm);
    }
  }

  // Filhos de cada nó no binding principal (opções e detecção de nós), por dimensão
  _collectChildrenByParent(dimensions) {
    var childrenByParent = {};
    for (var cbd = 0; cbd < dimensions.length; cbd++) {
      var cbdk = "dimensions_" + cbd;
      var byParent = {};
      var seenChild = {};
      for (var cbr = 0; cbr < this._data.length; cbr++) {
        var cbCell = this._data[cbr][cbdk];
        if (!cbCell || !cbCell.id || !cbCell.parentId || seenChild[cbCell.parentId + "\u0000" + cbCell.id]) { continue; }
        seenChild[cbCell.parentId + "\u0000" + cbCell.id] = true;
        if (!byParent[cbCell.parentId]) { byParent[cbCell.parentId] = []; }
        byParent[cbCell.parentId].push({ value: cbCell.id, label: cbCell.label || cbCell.id });
      }
      childrenByParent[cbdk] = byParent;
    }
    return childrenByParent;
  }

  // Escolhe, por conta (dimensions_0.id), a linha do binding que aparece na tabela.
  // Evita exibir linha zerada (ex: CLIENTE=0) quando existe linha com valor real (ex: SAPORE=6).
  // Também preenche _multiComboAccounts (contas com mais de uma combinação gravada ≠ 0).
  _pickBestRowPerAccount(dimensions) {
    var bestRowByDim0 = {};
    var combosByAccount = {};
    var gateCfg = this._gateConfig(); // regra de liberação: base NÃO APLICÁVEL só aparece sem combinação real
    for (var br = 0; br < this._data.length; br++) {
      var brCell = this._data[br]["dimensions_0"] || {};
      if (!brCell.id) { continue; }
      // Soma todas as medidas disponíveis
      var brVal = 0;
      for (var bmk in this._data[br]) {
        if (bmk.indexOf("measures_") !== 0) { continue; }
        var brMes = this._data[br][bmk];
        if (brMes) {
          var brMesVal = brMes.raw !== null && brMes.raw !== undefined ? parseFloat(brMes.raw) : 0;
          if (!isNaN(brMesVal)) { brVal = brVal + Math.abs(brMesVal); }
        }
      }
      // Com "Incluir níveis-pai" no Builder cada conta vem com a linha do nó (total >= folha) e
      // linhas de folhas — inclusive sem valor ou com 0 (o "apagar" grava 0). Prioridade:
      // linha com dado → com valor ≠ 0 → com mais folhas (o valor gravado) → combinação salva
      // nesta sessão → maior valor. Sem dado nenhum: a de menos folhas (o nó).
      var brLeaves = 0;
      var brComboKey = "";
      for (var blk in this._data[br]) {
        if (blk.indexOf("dimensions_") !== 0 || blk === "dimensions_0") { continue; }
        var blCell = this._data[br][blk] || {};
        if (blCell.id && !this._isNodeId(blk, blCell.id, null) && this._cleanMemberId(blCell.id) !== "#") {
          brLeaves++;
          brComboKey = brComboKey + blk + "=" + blCell.id + ";";
        }
      }
      var brHasData = this._rowHasData(this._data[br]);
      var brNonZero = brVal > 0;
      var brSaved = this._savedSelections[brCell.id];
      var brMatchesSaved = false;
      if (brSaved) {
        brMatchesSaved = true;
        for (var bsk in brSaved) {
          if (!brSaved[bsk] || ((this._data[br][bsk] || {}).id !== brSaved[bsk].id)) { brMatchesSaved = false; break; }
        }
      }
      // Regra de liberação: só combinações completas entram na prioridade (real ≠ 0 → CLIENTE →
      // base → zeradas); linhas de nó ficam abaixo de todas
      var brRank = -1;
      if (gateCfg && brHasData && brLeaves === dimensions.length - 1) {
        var brCombo = this._rowComboAddr(this._data[br]);
        brRank = this._comboRank(brCombo.addr, brCombo.labels, brNonZero, this._data[br]);
      }
      // Combinações completas com valor ≠ 0 por conta (mais de uma = dado inconsistente).
      // A base NÃO APLICÁVEL (valores pré-definidos) não conta.
      if (brNonZero && brLeaves === dimensions.length - 1 && brRank !== 1) {
        if (!combosByAccount[brCell.id]) { combosByAccount[brCell.id] = {}; }
        combosByAccount[brCell.id][brComboKey] = true;
      }
      var brBest = bestRowByDim0[brCell.id];
      var brWins;
      if (brBest === undefined) { brWins = true; }
      else if (brHasData !== brBest.hasData) { brWins = brHasData; }
      else if (!brHasData) { brWins = brLeaves < brBest.leaves; }
      else if (gateCfg && brMatchesSaved !== brBest.matchesSaved) { brWins = brMatchesSaved; }
      else if (gateCfg && brRank !== brBest.rank) { brWins = brRank > brBest.rank; }
      else if (brNonZero !== brBest.nonZero) { brWins = brNonZero; }
      else if (brLeaves !== brBest.leaves) { brWins = brLeaves > brBest.leaves; }
      else if (brMatchesSaved !== brBest.matchesSaved) { brWins = brMatchesSaved; }
      else { brWins = brVal > brBest.val; }
      if (brWins) {
        bestRowByDim0[brCell.id] = { rowIndex: br, val: brVal, leaves: brLeaves, hasData: brHasData, nonZero: brNonZero, matchesSaved: brMatchesSaved, rank: brRank };
      }
    }
    this._multiComboAccounts = {};
    for (var mca in combosByAccount) {
      var mcaCount = 0;
      // eslint-disable-next-line no-unused-vars -- só conta as combinações
      for (var mck in combosByAccount[mca]) { mcaCount++; }
      if (mcaCount > 1) { this._multiComboAccounts[mca] = mcaCount; }
    }
    return bestRowByDim0;
  }

  // Lista do que vai na tabela, na ordem: grupo (header), subgrupo (subheader), linha (row) e,
  // no modo explícito, subgrupo de netos (subgroupSelect)
  _buildRenderList(bestRowByDim0, childrenByParent) {
    var renderList = [];
    var rendered = {};
    for (var rl = 0; rl < this._data.length; rl++) {
      var rlCell = this._data[rl]["dimensions_0"] || {};
      if (!rlCell.id || rendered[rlCell.id]) { continue; }
      // Pula se não for a linha preferida para essa conta
      if (bestRowByDim0[rlCell.id] && bestRowByDim0[rlCell.id].rowIndex !== rl) { continue; }

      var hasPidDot = rlCell.parentId && rlCell.parentId.indexOf(".&[") !== -1;

      if (!rlCell.parentId || !hasPidDot) {
        renderList.push({ type: "header", label: rlCell.label || "", rowIndex: rl });
        rendered[rlCell.id] = true;
      } else {
        var hasKids = childrenByParent["dimensions_0"] && childrenByParent["dimensions_0"][rlCell.id] && childrenByParent["dimensions_0"][rlCell.id].length > 0;
        if (hasKids) {
          renderList.push({ type: "subheader", label: rlCell.label || "", rowIndex: rl });
          rendered[rlCell.id] = true;
        } else {
          renderList.push({ type: "row", rowIndex: rl });
          rendered[rlCell.id] = true;
        }
      }
    }

    if (this._isExplicitDropdownMode()) { renderList = this._groupGrandchildren(renderList); }
    return renderList;
  }

  // Subgrupos de netos (ex: FINANCEIRO > MÁQUINA DE CARTÃO > máquinas): em vez de uma linha por
  // filho, uma linha só com um dropdown para escolher qual filho visualizar (modo sem script)
  _groupGrandchildren(renderList) {
    var sgChildren = {};
    var sgNested = {};
    for (var sgi = 0; sgi < renderList.length; sgi++) {
      var sgItem = renderList[sgi];
      var sgCell = this._data[sgItem.rowIndex]["dimensions_0"] || {};
      if (!sgCell.parentId) { continue; }
      if (sgItem.type === "row") {
        if (!sgChildren[sgCell.parentId]) { sgChildren[sgCell.parentId] = []; }
        sgChildren[sgCell.parentId].push(sgItem.rowIndex);
      } else if (sgItem.type === "subheader") {
        sgNested[sgCell.parentId] = true;
      }
    }
    var sgConsumed = {};
    var sgList = [];
    for (var sgj = 0; sgj < renderList.length; sgj++) {
      var sgIt = renderList[sgj];
      if (sgIt.type === "row" && sgConsumed[sgIt.rowIndex]) { continue; }
      sgList.push(sgIt);
      if (sgIt.type !== "subheader") { continue; }
      var sgId = (this._data[sgIt.rowIndex]["dimensions_0"] || {}).id;
      var sgKids = sgChildren[sgId];
      if (!sgKids || sgKids.length < 2 || sgNested[sgId]) { continue; }
      for (var sgk = 0; sgk < sgKids.length; sgk++) { sgConsumed[sgKids[sgk]] = true; }
      sgList.push({ type: "subgroupSelect", parentId: sgId, children: sgKids });
    }
    return sgList;
  }

  // Linha de grupo ou subgrupo: uma célula ocupando todas as colunas
  _renderGroupRow(tbody, trClass, tdClass, label, totalCols) {
    var tr = document.createElement("tr");
    var td = document.createElement("td");
    td.colSpan = totalCols;
    td.className = tdClass;
    tr.classList.add(trClass);
    td.textContent = label;
    tr.appendChild(td);
    tbody.appendChild(tr);
  }

  // Linha de dados de uma conta: células de dimensão, células de medida, destaque de falha e bloqueio.
  // ctx = { dimensions, measureKeys, measureIds, childrenByParent, tbody }
  _renderDataRow(ri, ctx) {
    var rowData = this._data[ri];
    var tr = document.createElement("tr");
    tr.dataset.rowIndex = ri;

    var firstDimCell = rowData["dimensions_0"] || {};
    var isParentRow = firstDimCell.isCollapsed === true;
    if (isParentRow) { tr.classList.add("dt-parent-row"); }

    for (var di2 = 0; di2 < ctx.dimensions.length; di2++) {
      tr.appendChild(this._renderDimensionCell(ri, di2, ctx));
    }

    // Células de medida. O endereço da linha é o mesmo para todas as medidas: calculado uma vez
    var visualAddrStr = this._buildRowAddrStr(ri, null, true);
    for (var mi2 = 0; mi2 < ctx.measureKeys.length; mi2++) {
      tr.appendChild(this._renderMeasureCell(ri, ctx.measureKeys[mi2], ctx.measureIds[mi2], visualAddrStr));
    }

    // Gravação que falhou no último save: linha destacada até salvar de novo
    if (this._failedRows && this._failedRows[firstDimCell.id || String(ri)]) { tr.classList.add("dt-row-failed"); }
    // Bloqueio por regra de negócio (CLIENTE → 0; tudo NÃO APLICÁVEL → sem valores)
    this._applyRowLock(ri, tr);

    ctx.tbody.appendChild(tr);
  }

  // Célula de uma dimensão: dropdown (dimensão marcada) ou texto com menu de contexto (conta)
  _renderDimensionCell(ri, di2, ctx) {
    var self2 = this;
    var rowData = this._data[ri];
    var childrenByParent = ctx.childrenByParent;
    var dim2  = ctx.dimensions[di2];
    var dk2   = "dimensions_" + di2;
    var td    = document.createElement("td");
    var cData = rowData[dk2] || {};

    var dim0ForKey = rowData["dimensions_0"] || {};
    var rowKey0 = dim0ForKey.id || String(ri);
    var localSelection = this._localSelections && this._localSelections[rowKey0] ? this._localSelections[rowKey0][dk2] : null;

    var cLbl = cData.label || cData.id || "";
    var cId  = cData.id || "";
    // ID original do binding (para highlight correto ao abrir dropdown)
    var bindingId = (rowData[dk2] || {}).id || "";

    var nodeId = bindingId; // id do binding principal (normalmente o nó pai) — base dos filhos
    var dimIdx2 = parseInt(dk2.replace("dimensions_", ""), 10);

    // Valor gravado: setRowValues (script) ou valuesBinding (Builder)
    var rowValue = dk2 !== "dimensions_0" ? this._getRowValue(rowData, dimIdx2) : null;
    if (rowValue) {
      cId = rowValue.id;
      bindingId = rowValue.id;
      cLbl = rowValue.label;
    }

    // Seleção já salva (aguardando o modelo) e seleção local pendente têm prioridade
    var savedSelection = this._savedSelections && this._savedSelections[rowKey0] ? this._savedSelections[rowKey0][dk2] : null;
    var shownSelection = localSelection || savedSelection;
    if (shownSelection) {
      cData = shownSelection;
      cLbl = cData.label || cData.id || "";
      cId = cData.id || "";
      // Preserva bindingId original — necessário para localizar children/opts
    }

    if (!cLbl && cId) {
      var idClean = cId.match(/\.&\[([^\]]+)\]$/);
      if (idClean) { cLbl = idClean[1]; }
    }

    var isDrop = di2 !== 0 && this._isDropdownDimension(dk2, dim2.id);
    var opts = isDrop ? this._resolveDropdownOptions(dk2, [cId, bindingId, nodeId], childrenByParent) : [];
    var hasRowValueMap = dk2 !== "dimensions_0" && this._getRowValuesString(rowKey0) !== "";

    if (this._isExplicitDropdownMode()) {
      // Modo explícito (painel): a dimensão marcada é dropdown em toda linha de dados.
      // Célula ainda no nó pai, sem valor gravado nem seleção → membro padrão ("NÃO APLICAVEL"),
      // ou "Selecionar..." se ele não existir nas opções
      // (folha numa linha sem valor também não é valor gravado)
      if (isDrop && !rowValue && !shownSelection && (!cId || !this._rowHasData(rowData) || this._isNodeId(dk2, cId, childrenByParent))) {
        // Mesma busca usada no endereço (_buildRowAddrObj): tela e gravação sempre iguais
        var defMember = this._getDefaultMember(dk2, [nodeId], null);
        cLbl = defMember ? defMember.label : "";
        if (defMember) { cId = defMember.value; }
      }
    } else {
      // Modo legado: dropdown só onde há filhos ou valor gravado
      var cellHasChildren = this._isNodeId(dk2, cId, childrenByParent) || this._isNodeId(dk2, bindingId, childrenByParent)
        || this._isNodeId(dk2, nodeId, childrenByParent);
      if (isDrop && !cellHasChildren && !hasRowValueMap) { isDrop = false; }
      if (isDrop && (!opts || opts.length === 0) && !hasRowValueMap) { isDrop = false; }
    }

    if (isDrop) {
      this._buildDropdownCell(td, ri, dk2, cLbl, bindingId || cId, opts);
    } else {
      // dimensions_0 — plain cell WITH right-click context menu
      var sp = document.createElement("span");
      sp.className = "cell-plain";
      sp.textContent = cLbl;
      // Conta com mais de uma combinação gravada (valor ≠ 0): só uma aparece aqui
      var multiCombo = di2 === 0 ? (this._multiComboAccounts[cId] || 0) : 0;
      if (multiCombo) {
        var badge = document.createElement("span");
        badge.className = "dt-multi-combo";
        badge.textContent = "⚠";
        badge.title = "Esta conta tem " + multiCombo + " combinações de dimensões com valor gravado; só uma aparece na tabela. Verifique e zere as demais.";
        sp.appendChild(badge);
      }
      sp.style.cursor    = "context-menu";
      sp.style.textAlign = this._cellAlign || "left";
      sp.title = "Clique direito para opções";

      // Capture values at construction time via closure
      (function(spanEl, rowIdx, dimKey, mId, mLabel, dimRealId) {
        spanEl.addEventListener("contextmenu", function(e) {
          e.preventDefault();
          e.stopPropagation();
          self2._closeDropdown();
          self2._openCtxMenu(e, rowIdx, dimKey, mId, mLabel, dimRealId, spanEl);
        });
      })(sp, ri, dk2, cId, cLbl, dim2.id || dk2);

      td.appendChild(sp);
    }
    return td;
  }

  // Célula de uma medida: input com o valor do binding ou o valor editado (pendente)
  _renderMeasureCell(ri, mk2, measureId, visualAddrStr) {
    var self2 = this;
    var rowData = this._data[ri];
    var tdm  = document.createElement("td");
    tdm.className = "dt-mcell";
    tdm.setAttribute("data-row-index", ri);
    tdm.setAttribute("data-measure-key", mk2);
    var measureRowKey = this._createRowKey(visualAddrStr, measureId);
    var mvVal = this._formatMeasureCell(rowData[mk2]);
    if (this._originalData[measureRowKey] === undefined) { this._originalData[measureRowKey] = mvVal; }
    if (this._localData[measureRowKey]) { mvVal = this._localData[measureRowKey].value; }
    var input = document.createElement("input");
    input.type = "text";
    input.value = mvVal;
    input.className = "dt-measure-input"; // hover/foco pelo CSS; fundo do foco = cor de edição do painel
    input.addEventListener("keydown", function(e) {
      // Delete com várias células selecionadas: dispara o evento e não apaga o input focado
      if (e.key === "Delete" && self2._selectedCells.length > 1) {
        e.preventDefault();
        self2._dispatchCellsDelete();
        return;
      }
      self2._handleArrowNavigation(e, e.target);
    });

    input.addEventListener("change", function() { self2._onMeasureChange(input, ri, mk2, measureId); });

    tdm.appendChild(input);
    return tdm;
  }

  // Linha única do subgrupo de netos: a coluna da conta vira dropdown dos filhos e o restante
  // da linha mostra dimensões e medidas do filho escolhido (só troca a visualização; nada é movido)
  _renderSubgroupSelect(item, renderRow, bestRowByDim0) {
    var self = this;
    var kids = item.children;

    // Filhos já escolhidos pelo usuário (para o padrão, o topo da lista, o rótulo e o alerta).
    // Com a regra de liberação ativa, a base NÃO APLICÁVEL (preço pré-definido pela Data Action)
    // não conta: escolhido = combinação real gravada (responsabilidade, período... definidos) ou
    // salva nesta sessão. Sem a regra, vale o que tem valor ≠ 0.
    var gateOn = !!this._gateConfig();
    var withValue = {};
    var withValueLabels = [];
    for (var i = 0; i < kids.length; i++) {
      var kCell = this._data[kids[i]]["dimensions_0"] || {};
      var best = bestRowByDim0[kCell.id];
      var chosen = !!best && (gateOn ? (best.rank >= 2 || best.matchesSaved) : best.nonZero);
      if (chosen) { withValue[kids[i]] = true; withValueLabels.push(kCell.label || kCell.id); }
    }

    // Exibido: o da sessão → o já escolhido → o primeiro
    var selRi = -1;
    var savedId = this._subgroupSelection[item.parentId];
    for (var s = 0; s < kids.length && selRi === -1; s++) {
      if (((this._data[kids[s]]["dimensions_0"] || {}).id) === savedId) { selRi = kids[s]; }
    }
    for (var v = 0; v < kids.length && selRi === -1; v++) {
      if (withValue[kids[v]]) { selRi = kids[v]; }
    }
    if (selRi === -1) { selRi = kids[0]; }

    renderRow(selRi);
    var tbody = this.shadowRoot.getElementById("dt-body");
    var tr = tbody.lastElementChild;
    if (!tr) { return; }
    tr.classList.add("dt-subgroup-row");

    var selCell = this._data[selRi]["dimensions_0"] || {};
    // Lista: os já escolhidos no topo (na ordem original), depois os demais
    var options = [];
    var rest = [];
    for (var o = 0; o < kids.length; o++) {
      var oc = this._data[kids[o]]["dimensions_0"] || {};
      var opt = { value: oc.id, label: (oc.label || oc.id) + (withValue[kids[o]] && kids[o] !== selRi ? "  — com valor" : "") };
      if (withValue[kids[o]]) { options.push(opt); } else { rest.push(opt); }
    }
    options = options.concat(rest);

    var td0 = tr.firstElementChild;
    td0.innerHTML = "";
    var inner = document.createElement("div");
    inner.className = "dt-subgroup-inner";
    td0.appendChild(inner);
    var wrapper = this._buildDropdownCell(inner, selRi, "dimensions_0", selCell.label || selCell.id, selCell.id, options, function(opt) {
      self._subgroupSelection[item.parentId] = opt.value;
      self._render();
    });
    wrapper.title = "Escolha qual conta deste grupo visualizar";
    // Menu de contexto (adicionar/excluir membro) continua valendo para a conta escolhida
    wrapper.addEventListener("contextmenu", function(e) {
      e.preventDefault();
      e.stopPropagation();
      self._closeDropdown();
      self._openCtxMenu(e, selRi, "dimensions_0", selCell.id, selCell.label || selCell.id, self._dimRealId("dimensions_0"), wrapper);
    });

    // Mais de um filho com valor: alerta (o esperado é um só)
    if (withValueLabels.length > 1) {
      var badge = document.createElement("span");
      badge.className = "dt-multi-combo dt-subgroup-warn";
      badge.textContent = "⚠";
      badge.title = "Mais de uma conta deste grupo tem valor: " + withValueLabels.join(", ");
      inner.appendChild(badge);
    }
  }

  // Texto exibido numa célula de medida: valor formatado do SAC (sem sufixo de unidade) ou bruto
  _formatMeasureCell(mv) {
    if (!mv) { return ""; }
    if (mv.formattedValue !== undefined && mv.formattedValue !== null && String(mv.formattedValue) !== "") {
      return String(mv.formattedValue);
    }
    if (mv.formatted !== undefined && mv.formatted !== null && String(mv.formatted) !== "" && mv.formatted !== "NaN") {
      return String(mv.formatted).replace(/[a-zA-Z]+$/, "").trim(); // "1.593,95BRL" → "1.593,95"
    }
    if (mv.raw !== null && mv.raw !== undefined && String(mv.raw) !== "NaN" && String(mv.raw) !== "null") {
      return String(mv.raw);
    }
    return "";
  }

  // Edição de uma célula de medida: registra a alteração pendente e avisa o SAC
  _onMeasureChange(inputEl, rowIdx, measureKey, measureId) {
    var rawInputValue = inputEl.value;
    var newVal = this._parseLocaleNumber(rawInputValue);
    if (isNaN(newVal)) { newVal = 0; }
    // Valor canônico para o SAC; input vazio continua indo vazio
    var pendingVal = rawInputValue.trim() === "" ? "" : String(newVal);
    if (!this._localMeasures[rowIdx]) { this._localMeasures[rowIdx] = {}; }
    this._localMeasures[rowIdx][measureKey] = newVal;

    var rowAddrObj = this._buildRowAddrObj(rowIdx, null, true);
    var addrStr = this._serializeAddrObj(rowAddrObj);
    // address do evento: dimensões do binding, sobrepostas pelo endereço efetivo da linha
    var addrObj = {};
    var rowData = this._data[rowIdx] || {};
    var count = this._metadata.feeds.dimensions.values.length;
    for (var x = 0; x < count; x++) {
      var dc = rowData["dimensions_" + x] || {};
      if (dc.id) { addrObj[this._dimRealId("dimensions_" + x)] = dc.id; }
    }
    for (var rak in rowAddrObj) { addrObj[rak] = rowAddrObj[rak]; }

    this._setLocalCellValue(addrStr, measureId, rawInputValue);
    if (inputEl.parentElement) { inputEl.parentElement.classList.add("changed-cell"); }

    this._measureChangeValue     = String(newVal);
    this._changedValue           = rawInputValue;
    this._measureChangeMeasureId = measureId;
    this._measureChangeRowIndex  = String(rowIdx);
    this._measureChangeAddrStr   = addrStr;
    this._oldRowAddrStr          = addrStr;
    this._newRowAddrStr          = addrStr;
    this._addPendingChange({ type: "measure", rowIndex: rowIdx, oldAddr: addrStr, newAddr: addrStr, value: pendingVal, measureId: measureId });

    this._emitProperties({
      measureChangeValue:     String(newVal),
      changedValue:           rawInputValue,
      measureChangeMeasureId: measureId,
      measureChangeRowIndex:  String(rowIdx),
      measureChangeAddrStr:   addrStr,
      pendingChanges:         this._serializePendingChanges(this._pendingChanges)
    });
    this._emitEvent("onMeasureChanged", { rowIndex: rowIdx, measureId: measureId, value: newVal, address: addrObj });
  }

  // Setas movem o foco entre inputs e dropdowns da tabela (grade linha × coluna)
  _handleArrowNavigation(e, el) {
    if (e.key !== "ArrowUp" && e.key !== "ArrowDown" && e.key !== "ArrowLeft" && e.key !== "ArrowRight") { return; }
    e.preventDefault();
    var all = Array.prototype.slice.call(this.shadowRoot.querySelectorAll("tbody input, tbody .cell-dropdown"));
    var idx = all.indexOf(el);
    if (idx === -1) { return; }
    var row = el.closest("tr");
    var colCount = row ? row.querySelectorAll("input, .cell-dropdown").length : 1;
    var next = idx;
    if (e.key === "ArrowDown")  { next = idx + colCount; }
    if (e.key === "ArrowUp")    { next = idx - colCount; }
    if (e.key === "ArrowRight") { next = idx + 1; }
    if (e.key === "ArrowLeft")  { next = idx - 1; }
    if (next >= 0 && next < all.length) {
      this._closeDropdown();
      all[next].focus();
    }
  }

  _dispatchCellsDelete() {
    var cells = [];
    for (var i = 0; i < this._selectedCells.length; i++) {
      cells.push({ rowIndex: this._selectedCells[i].rowIndex, measureKey: this._selectedCells[i].measureKey });
    }
    this._clearSelection();
    this.dispatchEvent(new CustomEvent("onCellsDeleteRequested", { bubbles: true, composed: true, detail: { cells: cells } }));
  }

  // propertiesChanged: o SAC atualiza as propriedades lidas pelos getters com "body" no JSON
  _emitProperties(props) {
    this.dispatchEvent(new CustomEvent("propertiesChanged", { bubbles: true, composed: true, detail: { properties: props } }));
  }

  // Evento do widget em microtask: garante que o SAC já processou o propertiesChanged anterior
  _emitEvent(name, detail) {
    var self = this;
    Promise.resolve().then(function() {
      self.dispatchEvent(new CustomEvent(name, { bubbles: true, composed: true, detail: detail }));
    });
  }

} // build:remove-line
