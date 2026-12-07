// Parte da classe DropdownTableWidget: Dropdowns sem script: opções, membros padrão e diagnóstico. O build junta as partes em dropdown-table-widget-v2.js. // build:remove-line
class DropdownTableWidget extends HTMLElement { // build:remove-line
  // ─── Dropdowns sem script ─────────────────────────────────────
  // Diagnóstico: ativado pelo painel ("Modo diagnóstico") → logs no console do navegador
  _debugLog() {
    if (!this._debugMode) { return; }
    try {
      var args = ["[DropdownTable]"];
      for (var i = 0; i < arguments.length; i++) { args.push(arguments[i]); }
      console.log.apply(console, args);
    } catch(e) { /* o próprio log falhou: não há onde registrar */ }
  }

  // Linha com algum valor nas medidas. Sem valor, as folhas que o SAC manda (com "Incluir
  // níveis-pai") não são valor gravado — são só combinações sem dado.
  _rowHasData(rowData) {
    for (var k in rowData) {
      if (k.indexOf("measures_") !== 0 || !rowData[k]) { continue; }
      var raw = rowData[k].raw;
      if (raw !== null && raw !== undefined && raw !== "" && !isNaN(parseFloat(raw))) { return true; }
    }
    return false;
  }

  _cleanMemberId(id) {
    var m = id ? String(id).match(/\.&\[([^\]]+)\]$/) : null;
    return m ? m[1] : (id || "");
  }

  // ID real (modelo) da dimensão de um feed: "dimensions_1" → "PERIODICIDADE"
  _dimRealId(feedKey) {
    var md = this._metadata && this._metadata.dimensions ? this._metadata.dimensions[feedKey] : null;
    return md && md.id ? md.id : feedKey;
  }

  // valuesBinding (Builder, sem código) substitui a "tabela espelho" do setRowValues:
  // linhas = conta + dimensões de dropdown no nível folha. Monta _autoRowValuesMap no mesmo
  // formato do setRowValues ("conta|dim1|dim2|..." na ordem dos feeds do binding principal).
  _processValuesBinding() {
    try {
      var vb = this.valuesBinding;
      if (!vb || !vb.data || !this._metadata || !this._metadata.feeds) {
        this._autoRowValuesMap = null;
        this._rowValueLabels = {};
        this._valuesLeaves = {};
        return;
      }
      var mainCount = this._metadata.feeds.dimensions.values.length;

      // Casa as dimensões dos dois bindings pelo ID real; sem metadata, usa a posição
      var vbKeyById = {};
      if (vb.metadata && vb.metadata.dimensions) {
        for (var vk in vb.metadata.dimensions) {
          var vmd = vb.metadata.dimensions[vk];
          if (vmd && vmd.id) { vbKeyById[vmd.id] = vk; }
        }
      }
      var vbKeys = [];
      for (var mi = 0; mi < mainCount; mi++) {
        var mainKey = "dimensions_" + mi;
        vbKeys.push(vbKeyById[this._dimRealId(mainKey)] || mainKey);
      }

      // Por conta, fica a linha com maior soma absoluta das medidas (a combinação gravada).
      // Regra de liberação ativa: antes a prioridade (real ≠ 0 → CLIENTE → base → zeradas)
      var gate = this._gateConfig();
      this._memberLabelIndex = {};
      var best = {};
      for (var r = 0; r < vb.data.length; r++) {
        var row = vb.data[r];
        var acc = (row[vbKeys[0]] || {}).id;
        if (!acc) { continue; }
        var val = 0;
        for (var rk in row) {
          if (rk.indexOf("measures_") === 0 && row[rk]) {
            var n = parseFloat(row[rk].raw);
            if (!isNaN(n)) { val = val + Math.abs(n); }
          }
        }
        var rank = 0;
        if (gate) {
          var combo = this._rowComboAddr(row, function(i) { return vbKeys[i]; });
          rank = this._comboRank(combo.addr, combo.labels, val > 0, null);
        }
        if (!best[acc] || rank > best[acc].rank || (rank === best[acc].rank && val > best[acc].val)) {
          best[acc] = { row: row, val: val, rank: rank };
        }
      }

      var map = {};
      var labels = {};
      var leaves = {};
      for (var a in best) {
        var parts = [a];
        for (var di = 1; di < mainCount; di++) {
          var cell = best[a].row[vbKeys[di]] || {};
          var cid = cell.id || "";
          if (this._cleanMemberId(cid) === "#") { cid = ""; } // não atribuído
          parts.push(cid);
          if (cid) {
            labels[cid] = cell.label || this._cleanMemberId(cid);
          }
        }
        map[a] = parts.join("|");
        map[this._cleanMemberId(a)] = map[a]; // tolera hierarquias diferentes na conta
      }
      // Membros que aparecem no valuesBinding também servem de opção (último recurso)
      for (var lr = 0; lr < vb.data.length; lr++) {
        for (var ld = 1; ld < mainCount; ld++) {
          var lcell = vb.data[lr][vbKeys[ld]] || {};
          if (!lcell.id || this._cleanMemberId(lcell.id) === "#") { continue; }
          var lkey = "dimensions_" + ld;
          if (!leaves[lkey]) { leaves[lkey] = {}; }
          leaves[lkey][lcell.id] = lcell.label || this._cleanMemberId(lcell.id);
        }
      }

      var mapStr = JSON.stringify(map);
      if (this._autoRowValuesMapStr !== undefined && mapStr !== this._autoRowValuesMapStr) {
        this._savedSelections = {}; // o modelo mudou de fato → ele passa a ser a referência
      }
      this._autoRowValuesMapStr = mapStr;
      this._autoRowValuesMap = map;
      this._rowValueLabels   = labels;
      this._valuesLeaves     = leaves;
      this._debugLog("valuesBinding", { rows: vb.data.length, vbKeys: vbKeys, sample: vb.data.slice(0, 3), autoRowValuesMap: map });
    } catch(e) { console.error("DropdownTable _processValuesBinding:", e); }
  }

  // "conta|dim1|dim2|..." — setRowValues (script) tem prioridade sobre o valuesBinding
  _getRowValuesString(accountId) {
    if (!accountId) { return ""; }
    if (this._rowValuesMap && this._rowValuesMap[accountId]) { return this._rowValuesMap[accountId]; }
    var auto = this._autoRowValuesMap;
    if (auto) { return auto[accountId] || auto[this._cleanMemberId(accountId)] || ""; }
    return "";
  }

  // Valor gravado de uma dimensão na linha → {id, label} ou null
  _getRowValue(rowData, dimIndex) {
    var str = this._getRowValuesString((rowData["dimensions_0"] || {}).id);
    if (!str) { return null; }
    var id = str.split("|")[dimIndex];
    if (!id) { return null; }
    return { id: id, label: (this._rowValueLabels && this._rowValueLabels[id]) || this._cleanMemberId(id) };
  }

  // A story ainda configura os dropdowns por script (setDropdownDimensions/setRowValues/setDropdownOptions)?
  _hasScriptDropdownConfig() {
    if (this._dropdownDimensions && this._dropdownDimensions.length > 0) { return true; }
    var k;
    for (k in (this._rowValuesMap || {})) { return true; }
    for (k in (this._dropdownOptions || {})) {
      if (this._dropdownOptions[k] && this._dropdownOptions[k].length > 0) { return true; }
    }
    return false;
  }

  // Modo explícito (sem script): dimensões marcadas no painel ou, sem nada marcado e sem
  // configuração por script, todas as dimensões depois da conta.
  // Modo legado: stories que ainda chamam as funções por script continuam como antes.
  _isExplicitDropdownMode() {
    if (this._explicitDropdownDims && this._explicitDropdownDims.length > 0) { return true; }
    return !this._hasScriptDropdownConfig();
  }

  _isDropdownDimension(feedKey, feedDimId) {
    if (feedKey === "dimensions_0") { return false; }
    if (this._explicitDropdownDims && this._explicitDropdownDims.length > 0) {
      var realId = this._dimRealId(feedKey);
      return this._explicitDropdownDims.indexOf(realId) !== -1 || this._explicitDropdownDims.indexOf(feedKey) !== -1;
    }
    if (this._isExplicitDropdownMode()) { return true; }
    return this._dropdownDimensions.length === 0
      || this._dropdownDimensions.indexOf(feedKey) !== -1
      || (feedDimId !== undefined && this._dropdownDimensions.indexOf(feedDimId) !== -1);
  }

  _isNodeId(feedKey, id, childrenByParent) {
    if (!id) { return false; }
    if (this._bindingNodeIds && this._bindingNodeIds[feedKey] && this._bindingNodeIds[feedKey][id]) { return true; }
    var cfb = this._childrenFromBinding && this._childrenFromBinding[feedKey];
    if (cfb && cfb[id] && cfb[id].length > 0) { return true; }
    var cbp = childrenByParent && childrenByParent[feedKey];
    return !!(cbp && cbp[id] && cbp[id].length > 0);
  }

  // Opções do dropdown. Prioridade: setDropdownOptions → filhos no childrenBinding →
  // getMembers() da DataSource (lista completa) → filhos no binding principal → membros vistos nos bindings
  _resolveDropdownOptions(feedKey, ids, childrenByParent) {
    if (this._dropdownOptions && this._dropdownOptions[feedKey] && this._dropdownOptions[feedKey].length > 0) {
      return this._dropdownOptions[feedKey];
    }
    var i;
    var cfb = this._childrenFromBinding && this._childrenFromBinding[feedKey];
    for (i = 0; i < ids.length; i++) {
      if (ids[i] && cfb && cfb[ids[i]] && cfb[ids[i]].length > 0) { return cfb[ids[i]]; }
    }
    if (this._dsMembers && this._dsMembers[feedKey] && this._dsMembers[feedKey].length > 0) {
      return this._dsMembers[feedKey];
    }
    var cbp = childrenByParent && childrenByParent[feedKey];
    for (i = 0; i < ids.length; i++) {
      if (ids[i] && cbp && cbp[ids[i]] && cbp[ids[i]].length > 0) { return cbp[ids[i]]; }
    }
    // Último recurso: membros gravados vistos no valuesBinding e no binding principal (sem nós).
    // Não depende da linha: calculado uma vez por render.
    var cacheKey = feedKey + (childrenByParent ? "|cbp" : "");
    if (this._fallbackOptionsCache[cacheKey]) { return this._fallbackOptionsCache[cacheKey]; }
    var opts = [];
    var seen = {};
    var sources = [this._valuesLeaves && this._valuesLeaves[feedKey], this._bindingLeaves && this._bindingLeaves[feedKey]];
    for (var s = 0; s < sources.length; s++) {
      if (!sources[s]) { continue; }
      for (var vid in sources[s]) {
        if (seen[vid] || this._isNodeId(feedKey, vid, childrenByParent)) { continue; }
        seen[vid] = true;
        opts.push({ value: vid, label: sources[s][vid] });
      }
    }
    opts.sort(function(a, b) { return String(a.label).localeCompare(String(b.label), "pt-BR"); });
    this._fallbackOptionsCache[cacheKey] = opts;
    return opts;
  }

  // "NÃO APLICÁVEL" / "Nao Aplicavel" / "NAO_APLICAVEL" → "NAOAPLICAVEL"
  _normalizeLabel(s) {
    var t = String(s || "").toUpperCase();
    try { t = t.normalize("NFD").replace(/[̀-ͯ]/g, ""); } catch(e) { /* navegador sem normalize: compara com acento */ }
    return t.replace(/[^A-Z0-9]/g, "");
  }

  // Membro padrão (styleConfig.emptyDefaultLabel) entre as opções da dimensão, comparando
  // descrição e ID sem acento/caixa/espaços. null se não configurado ou não encontrado.
  _getDefaultMember(feedKey, ids, childrenByParent) {
    var target = this._normalizeLabel(this._emptyDefaultLabel);
    if (!target) { return null; }
    // Cache por render (chamado por linha × dimensão); _render() o reinicia
    var cacheKey = feedKey + "|" + target + "|" + (ids || []).join("|") + (childrenByParent ? "|cbp" : "");
    if (cacheKey in this._defaultMemberCache) { return this._defaultMemberCache[cacheKey]; }
    var found = null;
    var opts = this._resolveDropdownOptions(feedKey, ids || [], childrenByParent);
    for (var i = 0; i < opts.length; i++) {
      if (this._normalizeLabel(opts[i].label) === target || this._normalizeLabel(this._cleanMemberId(opts[i].value)) === target) {
        found = opts[i];
        break;
      }
    }
    this._defaultMemberCache[cacheKey] = found;
    return found;
  }

  // Lista de dimensões do binding para o painel montar os checkboxes (sem script)
  _publishAvailableDimensions() {
    try {
      if (!this._metadata || !this._metadata.feeds) { return; }
      var count = this._metadata.feeds.dimensions.values.length;
      var labels = this._dimLabels;
      var list = [];
      for (var i = 0; i < count; i++) {
        var key = "dimensions_" + i;
        list.push({ key: key, id: this._dimRealId(key), label: labels[i] || this._dimRealId(key) });
      }
      var str = JSON.stringify(list);
      if (str === this._availableDimensions) { return; }
      this._availableDimensions = str;
      this._emitProperties({ availableDimensions: str });
    } catch(e) { console.error("DropdownTable _publishAvailableDimensions:", e); }
  }

  // Contas do binding (1ª dimensão) para o painel montar a lista de "Contas bloqueadas"
  _publishAvailableAccounts() {
    try {
      var seen = {};
      var list = [];
      for (var r = 0; r < (this._data || []).length; r++) {
        var c = this._data[r]["dimensions_0"] || {};
        if (!c.id || seen[c.id]) { continue; }
        seen[c.id] = true;
        var id = this._cleanMemberId(c.id);
        if (!id || id === "#") { continue; }
        list.push({ id: id, label: c.label || id, parentId: c.parentId ? this._cleanMemberId(c.parentId) : "" });
      }
      var str = JSON.stringify(list);
      if (str === this._availableAccounts) { return; }
      this._availableAccounts = str;
      this._emitProperties({ availableAccounts: str });
    } catch(e) { console.error("DropdownTable _publishAvailableAccounts:", e); }
  }

  // Conta da linha marcada como bloqueada no painel (compara o ID limpo, sem hierarquia)
  _isLockedAccountRow(rowIndex) {
    if (!this._lockedAccounts || this._lockedAccounts.length === 0) { return false; }
    if (!this._lockedAccountSet) {
      this._lockedAccountSet = {};
      for (var i = 0; i < this._lockedAccounts.length; i++) {
        this._lockedAccountSet[this._cleanMemberId(this._lockedAccounts[i])] = true;
      }
    }
    var row = this._data && this._data[rowIndex];
    var id = row ? (row["dimensions_0"] || {}).id : "";
    return !!id && !!this._lockedAccountSet[this._cleanMemberId(id)];
  }

  // getMembers() da DataSource (API de custom widget). Não traz parentId, então exclui os nós
  // conhecidos pelos bindings. Assíncrono: re-renderiza quando chega. Falha silenciosa (fallbacks).
  _loadDataSourceMembers() {
    var self = this;
    if (this._dsMembersRequested) { return; }
    if (!this._isExplicitDropdownMode() && !this._debugMode) { return; }
    var dbs = this.dataBindings;
    if (!dbs || typeof dbs.getDataBinding !== "function") {
      this._debugLog("getMembers: this.dataBindings indisponível neste tenant/story");
      return;
    }
    this._dsMembersRequested = true;
    var targets = [];
    var count = this._metadata ? this._metadata.feeds.dimensions.values.length : 0;
    for (var i = 1; i < count; i++) {
      var key = "dimensions_" + i;
      if (this._isDropdownDimension(key)) { targets.push({ key: key, id: this._dimRealId(key) }); }
    }
    Promise.resolve()
      .then(function() { return dbs.getDataBinding("myDataBinding"); })
      .then(function(db) { return db && typeof db.getDataSource === "function" ? db.getDataSource() : null; })
      .then(function(ds) {
        if (!ds || typeof ds.getMembers !== "function") {
          self._debugLog("getMembers: DataSource indisponível", ds);
          return;
        }
        return Promise.all(targets.map(function(t) {
          return Promise.resolve(ds.getMembers(t.id, { limit: 2000 })).then(function(list) {
            var opts = [];
            for (var m = 0; m < (list || []).length; m++) {
              var mem = list[m];
              if (!mem || !mem.id) { continue; }
              var clean = self._cleanMemberId(mem.id);
              if (clean === "#" || clean.toUpperCase() === "ROOT" || self._isNodeId(t.key, mem.id, null)) { continue; }
              opts.push({ value: mem.id, label: mem.description || mem.displayId || clean });
            }
            if (!self._dsMembers) { self._dsMembers = {}; }
            self._dsMembers[t.key] = opts;
            self._debugLog("getMembers(" + t.id + "): " + (list || []).length + " membros, " + opts.length + " após filtro", (list || []).slice(0, 5));
          }).catch(function(e) { self._debugLog("getMembers(" + t.id + ") falhou", e); });
        }));
      })
      .then(function() { self._render(); })
      .catch(function(e) { self._debugLog("getMembers: erro", e); });
  }

} // build:remove-line
