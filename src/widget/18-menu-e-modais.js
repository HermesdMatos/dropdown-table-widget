// Parte da classe DropdownTableWidget: Menu de contexto, modal de adicionar e exclusão de membro. O build junta as partes em dropdown-table-widget-v2.js. // build:remove-line
class DropdownTableWidget extends HTMLElement { // build:remove-line
  // ─── Context Menu wiring ──────────────────────────────────────
  _bindContextMenu() {
    var self = this;

    this.shadowRoot.getElementById("ctx-add-member").addEventListener("mousedown", function(e) {
      e.stopPropagation();
      self._closeCtxMenu();
      self._openAddMemberModal();
    });

    // Itens que só repassam a linha clicada ao script
    var forward = function(itemId, eventName, action) {
      self.shadowRoot.getElementById(itemId).addEventListener("mousedown", function(e) {
        e.stopPropagation();
        self._closeCtxMenu();
        if (!self._ctxTarget) { return; }
        self.dispatchEvent(new CustomEvent(eventName, {
          bubbles: true, composed: true,
          detail: {
            action:        action,
            rowIndex:      self._ctxTarget.rowIndex,
            dimensionId:   self._ctxTarget.dimensionId,
            dimensionName: self._ctxTarget.dimensionName,
            memberId:      self._ctxTarget.memberId,
            memberLabel:   self._ctxTarget.memberLabel
          }
        }));
      });
    };
    forward("ctx-filter-member", "onFilterMemberRequested", "filterMember");
    forward("ctx-filter",        "onFilterMemberRequested", "filter");
    forward("ctx-exclude",       "onExcludeRowRequested",   "exclude");

    // Excluir membro: abre a confirmação (com bloqueio por regra de negócio); o evento só sai no "Excluir"
    this.shadowRoot.getElementById("ctx-exclude-member").addEventListener("mousedown", function(e) {
      e.stopPropagation();
      self._closeCtxMenu();
      if (self._ctxTarget) { self._openDeleteConfirm(self._ctxTarget); }
    });
  }

  _openCtxMenu(e, rowIndex, dimensionId, memberId, memberLabel, dimensionRealId, cellEl) {
    e.preventDefault();
    e.stopPropagation();

    // Resolve o ID real da dimensão SAC a partir do metadata
    var resolvedDimId = dimensionRealId || "";
    if (!resolvedDimId || resolvedDimId.indexOf("dimensions_") !== -1) {
      try {
        var dimMeta = this._metadata && this._metadata.dimensions
          ? this._metadata.dimensions[dimensionId] : null;
        if (dimMeta && dimMeta.id) {
          resolvedDimId = dimMeta.id;
        }
      } catch(ex) { this._debugLog("menu de contexto: id real da dimensão não resolvido", dimensionId, ex); }
    }

    this._ctxTarget = {
      rowIndex:        rowIndex,
      dimensionId:     dimensionId,
      dimensionRealId: resolvedDimId,
      dimensionName:   resolvedDimId,
      memberId:        memberId,
      memberLabel:     memberLabel
    };

    var menu = this.shadowRoot.getElementById("dt-ctx-menu");
    menu.classList.remove("hidden");
    menu.style.left = "-9999px";
    menu.style.top  = "-9999px";

    // Posiciona relativo à célula dentro do Shadow DOM
    var wrapper  = this.shadowRoot.getElementById("dt-wrapper");
    var wRect    = wrapper.getBoundingClientRect();
    var cellRect = cellEl ? cellEl.getBoundingClientRect() : null;

    var mw = menu.offsetWidth  || 210;
    var mh = menu.offsetHeight || 200;

    var x, y;
    if (cellRect) {
      // Posiciona abaixo da célula clicada, alinhado à esquerda dela
      x = cellRect.left  - wRect.left + wrapper.scrollLeft;
      y = cellRect.bottom - wRect.top  + wrapper.scrollTop;

      // Se não cabe abaixo, abre acima
      if (cellRect.bottom + mh > window.innerHeight) {
        y = cellRect.top - wRect.top + wrapper.scrollTop - mh;
      }
      // Se não cabe à direita, alinha pela direita da célula
      if (cellRect.left + mw > window.innerWidth) {
        x = cellRect.right - wRect.left + wrapper.scrollLeft - mw;
      }
    } else {
      x = e.clientX - wRect.left + wrapper.scrollLeft;
      y = e.clientY - wRect.top  + wrapper.scrollTop;
    }

    menu.style.position = "absolute";
    menu.style.left = Math.max(0, x) + "px";
    menu.style.top  = Math.max(0, y) + "px";
  }

  _closeCtxMenu() {
    var menu = this.shadowRoot.getElementById("dt-ctx-menu");
    if (menu) { menu.classList.add("hidden"); }
    // _ctxTarget is kept until next open so modal can read it
  }

  // ─── Add Member Modal wiring ───────────────────────────────────
  _bindModal() {
    var self = this;
    var backdrop = this.shadowRoot.getElementById("dt-modal-backdrop");
    var inputId     = this.shadowRoot.getElementById("dt-input-id");
    var inputDesc   = this.shadowRoot.getElementById("dt-input-desc");
    var inputParent = this.shadowRoot.getElementById("dt-input-parent");
    var errorId     = this.shadowRoot.getElementById("dt-error-id");
    var errorDesc   = this.shadowRoot.getElementById("dt-error-desc");
    var btnCancel   = this.shadowRoot.getElementById("dt-modal-cancel");
    var btnConfirm  = this.shadowRoot.getElementById("dt-modal-confirm");

    btnCancel.addEventListener("click", function() { self._closeModal(); });

    backdrop.addEventListener("click", function(e) {
      if (e.target === backdrop) { self._closeModal(); }
    });

    inputId.addEventListener("input", function() {
      if (inputId.value !== "") {
        inputId.classList.remove("error");
        errorId.classList.remove("visible");
      }
    });
    inputDesc.addEventListener("input", function() {
      if (inputDesc.value !== "") {
        inputDesc.classList.remove("error");
        errorDesc.classList.remove("visible");
      }
    });

    btnConfirm.addEventListener("click", function() {
      // Regras que antes ficavam no script: maiúsculas, obrigatórios, formato e duplicidade do ID
      var upper     = function(s) { return String(s || "").trim().toLocaleUpperCase("pt-BR"); };
      var idVal     = upper(inputId.value);
      var descVal   = upper(inputDesc.value);
      var parentVal = upper(inputParent.value);
      var valid     = true;
      var showIdError = function(msg) {
        errorId.textContent = msg;
        inputId.classList.add("error");
        errorId.classList.add("visible");
        valid = false;
      };

      if (idVal === "") {
        showIdError("ID do membro é obrigatório.");
      } else if (!/^[A-Z0-9_.\-]+$/.test(idVal)) {
        showIdError("Use só letras sem acento, números, _ . ou - (sem espaços).");
      } else if (self._accountIndex().ids[idVal]) {
        showIdError("Já existe uma conta com o ID " + idVal + ".");
      }
      if (descVal === "") {
        inputDesc.classList.add("error");
        errorDesc.classList.add("visible");
        valid = false;
      }
      if (!valid) { return; }
      self._lastMemberAction = { type: "add", id: idVal };

      var target = self._ctxTarget || {};

      // Resolve the real SAC dimension ID from metadata (not the feed key "dimensions_0")
      var realDimId = target.dimensionRealId || target.dimensionId || "dimensions_0";

      var payload = {
        dimensionId:          target.dimensionId   || "dimensions_0",  // feed key: "dimensions_0"
        dimensionRealId:      realDimId,                                // SAC model id: "DESCRICAO_DA_CONTA"
        dimensionName:        target.dimensionName  || "",              // label for display
        newMemberId:          idVal,
        newMemberDescription: descVal,
        parentId:             parentVal,                                // manual hierarchy input
        rowIndex:             target.rowIndex !== undefined ? target.rowIndex : -1,
        contextMemberId:      target.memberId    || "",
        contextMemberLabel:   target.memberLabel || ""
      };

      self._lastAddMemberRequest = payload;
      self._newMemberId          = idVal;
      self._newMemberDescription = descVal;
      self._newMemberParentId    = parentVal;
      self._newMemberDimensionId = realDimId;
      self._selectedCellData     = payload;

      // Notifica o SAC de todos os campos de uma vez (os getters com "body" no JSON leem daqui)
      self._emitProperties({
        selectedCellData:     JSON.stringify(payload),
        lastAddMemberRequest: JSON.stringify(payload),
        newMemberId:          idVal,
        newMemberDescription: descVal,
        newMemberParentId:    parentVal
      });
      self._closeModal();
      self._emitEvent("onAddMemberRequested", payload);
    });

    inputDesc.addEventListener("keydown", function(e) {
      if (e.key === "Enter") { inputParent.focus(); }
    });
    inputParent.addEventListener("keydown", function(e) {
      if (e.key === "Enter") { btnConfirm.click(); }
    });
    inputId.addEventListener("keydown", function(e) {
      if (e.key === "Enter") { inputDesc.focus(); }
    });
    // Pai digitado que não está na lista de grupos: avisa (é permitido, mas precisa existir no modelo)
    var parentHint = this.shadowRoot.getElementById("dt-parent-hint");
    var defaultHint = parentHint.textContent;
    inputParent.addEventListener("input", function() {
      var v = String(inputParent.value || "").trim().toLocaleUpperCase("pt-BR");
      var known = !v || self._accountGroups().some(function(g) { return g.id.toUpperCase() === v; });
      parentHint.textContent = known ? defaultHint : "Pai novo (fora da lista): o ID " + v + " precisa existir na hierarquia do modelo.";
      parentHint.style.color = known ? "" : "var(--sap-warning)";
    });
  }

  _openAddMemberModal() {
    var backdrop    = this.shadowRoot.getElementById("dt-modal-backdrop");
    var inputId     = this.shadowRoot.getElementById("dt-input-id");
    var inputDesc   = this.shadowRoot.getElementById("dt-input-desc");
    var inputParent = this.shadowRoot.getElementById("dt-input-parent");
    var errorId     = this.shadowRoot.getElementById("dt-error-id");
    var errorDesc   = this.shadowRoot.getElementById("dt-error-desc");

    inputId.value   = "";
    inputDesc.value = "";
    inputParent.value = "";

    // Pre-fill parentId hint from context row's group header (if available)
    if (this._ctxTarget && this._ctxTarget.rowIndex !== undefined && this._data) {
      try {
        var rowData  = this._data[this._ctxTarget.rowIndex];
        var cell     = rowData ? rowData["dimensions_0"] : null;
        // parentId format: "[DIM].&[PARENT_ID]" — extract the PARENT_ID part
        if (cell && cell.parentId) {
          var match = cell.parentId.match(/\.&\[([^\]]+)\]$/);
          if (match) { inputParent.value = match[1]; }
        }
      } catch(ex) { this._debugLog("adicionar membro: pai não sugerido", ex); }
    }

    inputId.classList.remove("error");
    inputDesc.classList.remove("error");
    errorId.classList.remove("visible");
    errorDesc.classList.remove("visible");

    // Lista de grupos existentes (o campo continua aceitando um pai novo digitado)
    var dl = this.shadowRoot.getElementById("dt-parent-list");
    dl.innerHTML = "";
    this._accountGroups().forEach(function(g) {
      var opt = document.createElement("option");
      opt.value = g.id;
      if (g.label && g.label !== g.id) { opt.label = g.label; opt.textContent = g.label; }
      dl.appendChild(opt);
    });
    var parentHint = this.shadowRoot.getElementById("dt-parent-hint");
    parentHint.textContent = "Escolha um grupo existente ou digite o ID de um pai novo. Vazio = raiz.";
    parentHint.style.color = "";

    backdrop.classList.remove("hidden");
    setTimeout(function() { inputId.focus(); }, 50);
  }

  _closeModal() {
    var backdrop = this.shadowRoot.getElementById("dt-modal-backdrop");
    backdrop.classList.add("hidden");
  }

  // ─── Contas (dimensions_0): IDs, grupos e valores — base das regras de adicionar/excluir ───
  _accountIndex() {
    if (this._accountIndexCache) { return this._accountIndexCache; }
    var ids = {};      // ID limpo (maiúsculo) → true, para checar duplicidade
    var labels = {};   // ID completo → descrição
    var parents = {};  // ID completo do pai → true
    var withValues = {}; // ID completo → true se alguma linha tem medida ≠ 0
    for (var r = 0; r < (this._data || []).length; r++) {
      var row = this._data[r];
      var c = row["dimensions_0"] || {};
      if (!c.id) { continue; }
      ids[this._cleanMemberId(c.id).toUpperCase()] = true;
      if (c.label) { labels[c.id] = c.label; }
      if (c.parentId) { parents[c.parentId] = true; }
      for (var k in row) {
        if (k.indexOf("measures_") !== 0 || !row[k]) { continue; }
        var n = parseFloat(row[k].raw);
        if (!isNaN(n) && n !== 0) { withValues[c.id] = true; }
      }
    }
    this._accountIndexCache = { ids: ids, labels: labels, parents: parents, withValues: withValues };
    return this._accountIndexCache;
  }

  // Grupos existentes (contas que são pai de outras) para a lista do campo "Grupo"
  _accountGroups() {
    var idx = this._accountIndex();
    var list = [];
    for (var pid in idx.parents) {
      list.push({ id: this._cleanMemberId(pid), label: idx.labels[pid] || this._cleanMemberId(pid) });
    }
    list.sort(function(a, b) { return String(a.label).localeCompare(String(b.label), "pt-BR"); });
    return list;
  }

  // ─── Exclusão de membro: confirmação com bloqueio ─────────────
  _openDeleteConfirm(target) {
    var rawId = target.memberId || "";
    var cleanId = this._cleanMemberId(rawId);
    var dimRealId = target.dimensionRealId || "";
    if (!dimRealId || dimRealId.indexOf("dimensions_") !== -1) { dimRealId = this._dimRealId(target.dimensionId); }

    var idx = this._accountIndex();
    var blockReason = "";
    if (idx.withValues[rawId]) {
      blockReason = "Esta conta tem valores lançados neste cliente. Zere os valores e salve antes de excluir.";
    } else if (idx.parents[rawId]) {
      blockReason = "Esta conta é um grupo com subcontas. Exclua ou mova as subcontas antes.";
    }

    this._pendingDelete = blockReason ? null : { target: target, cleanId: cleanId, dimRealId: dimRealId };
    this.shadowRoot.getElementById("dt-confirm-member").innerHTML = "";
    var memberEl = this.shadowRoot.getElementById("dt-confirm-member");
    memberEl.appendChild(document.createTextNode("Conta: "));
    var b = document.createElement("b");
    b.textContent = (target.memberLabel || cleanId) + (target.memberLabel && target.memberLabel !== cleanId ? " (" + cleanId + ")" : "");
    memberEl.appendChild(b);

    var strip = this.shadowRoot.getElementById("dt-confirm-strip");
    var okBtn = this.shadowRoot.getElementById("dt-confirm-ok");
    var cancelBtn = this.shadowRoot.getElementById("dt-confirm-cancel");
    if (blockReason) {
      strip.className = "dt-modal-strip error";
      strip.textContent = blockReason;
      okBtn.classList.add("hidden");
      cancelBtn.textContent = "Fechar";
    } else {
      strip.className = "dt-modal-strip warn";
      strip.textContent = "A conta será removida do modelo para todos os clientes, versões e períodos. Esta ação não pode ser desfeita.";
      okBtn.classList.remove("hidden");
      cancelBtn.textContent = "Cancelar";
    }
    this.shadowRoot.getElementById("dt-confirm-backdrop").classList.remove("hidden");
    setTimeout(function() { (blockReason ? cancelBtn : okBtn).focus(); }, 50);
  }

  _closeDeleteConfirm() {
    this.shadowRoot.getElementById("dt-confirm-backdrop").classList.add("hidden");
  }

  _bindDeleteConfirm() {
    var self = this;
    var backdrop = this.shadowRoot.getElementById("dt-confirm-backdrop");
    this.shadowRoot.getElementById("dt-confirm-cancel").addEventListener("click", function() { self._pendingDelete = null; self._closeDeleteConfirm(); });
    backdrop.addEventListener("click", function(e) { if (e.target === backdrop) { self._pendingDelete = null; self._closeDeleteConfirm(); } });
    backdrop.addEventListener("keydown", function(e) { if (e.key === "Escape") { self._pendingDelete = null; self._closeDeleteConfirm(); } });
    this.shadowRoot.getElementById("dt-confirm-ok").addEventListener("click", function() {
      var pd = self._pendingDelete;
      self._pendingDelete = null;
      self._closeDeleteConfirm();
      if (pd) { self._dispatchDeleteMember(pd.target, pd.cleanId, pd.dimRealId); }
    });
  }

  _dispatchDeleteMember(target, cleanId, dimRealId) {
    this._deleteMemberId          = cleanId;
    this._deleteMemberDimensionId = dimRealId;
    this._lastMemberAction = { type: "delete", id: cleanId };
    this._emitProperties({ deleteMemberId: cleanId, deleteMemberDimensionId: dimRealId });
    this._emitEvent("onDeleteMemberRequested", {
      action:          "excludeMember",
      rowIndex:        target.rowIndex,
      dimensionId:     target.dimensionId,
      dimensionRealId: dimRealId,
      dimensionName:   target.dimensionName,
      memberId:        cleanId,
      memberLabel:     target.memberLabel
    });
  }

  // O script informa o retorno do createMembers/deleteMembers; o widget mostra o aviso
  setMemberResult(ok) {
    var a = this._lastMemberAction || { type: "", id: "" };
    var what = a.type === "delete" ? "excluído" : "criado";
    if (ok) {
      this._showNotice("Membro " + a.id + " " + what + " com sucesso.", "info");
    } else {
      this._showNotice("Falha: o membro " + a.id + " não foi " + what + ". Verifique permissões" + (a.type === "delete" ? "." : " e se o grupo pai existe no modelo."), "error");
    }
  }

} // build:remove-line
