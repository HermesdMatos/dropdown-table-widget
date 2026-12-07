// Parte da classe DropdownTableWidget: Lista de gravação para Table.getPlanning().setUserInput(). O build junta as partes em dropdown-table-widget-v2.js. // build:remove-line
class DropdownTableWidget extends HTMLElement { // build:remove-line
  // ─── Gravação: lista pronta para Table.getPlanning().setUserInput() ──────────
  // Substitui a lógica do script onSaveRequested. O script só percorre a lista:
  //   var n = widget.getWriteCount();
  //   for (i < n) { sel[widget.getWriteDimensionId(i, d)] = widget.getWriteMemberId(i, d) ...;
  //                 sel["@MeasureDimension"] = widget.getWriteMeasureId(i);
  //                 Table.getPlanning().setUserInput(sel, widget.getWriteValue(i)); }

  // "DIM=VALOR" por linha. multi: VALOR com vários itens separados por ";"
  _parseRuleLines(text, multi) {
    var out = {};
    var lines = String(text || "").split(/\r?\n/);
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i].trim();
      var eq = line.indexOf("=");
      if (eq <= 0) { continue; }
      var key = line.substring(0, eq).trim();
      var val = line.substring(eq + 1).trim();
      if (!key || !val) { continue; }
      if (multi) {
        var items = val.split(";");
        out[key] = [];
        for (var j = 0; j < items.length; j++) {
          if (items[j].trim()) { out[key].push(items[j].trim()); }
        }
      } else {
        out[key] = val;
      }
    }
    return out;
  }

  // "DIM|~|MEMBRO|||..." → [{dim, member}] como estão no endereço (sem trocar a hierarquia)
  _addrToPairsRaw(addrStr) {
    var pairs = [];
    var parts = String(addrStr || "").split("|||");
    for (var i = 0; i < parts.length; i++) {
      var sep = parts[i].indexOf("|~|");
      if (sep === -1) { continue; }
      var dim = parts[i].substring(0, sep).trim();
      var mem = parts[i].substring(sep + 3).trim();
      if (dim && mem) { pairs.push({ dim: dim, member: mem }); }
    }
    return pairs;
  }

  // "DIM|~|[DIM].[H].&[ID]|||..." → [{dim, member}] com a hierarquia da tabela de gravação
  _addrToPairs(addrStr) {
    var pairs = this._addrToPairsRaw(addrStr);
    for (var i = 0; i < pairs.length; i++) {
      var hier = this._writeHierarchies[pairs[i].dim];
      if (hier && pairs[i].member.indexOf(".&[") !== -1) {
        pairs[i].member = "[" + pairs[i].dim + "].[" + hier + "].&[" + this._cleanMemberId(pairs[i].member) + "]";
      }
    }
    return pairs;
  }

  _pairsKey(pairs) {
    var keys = [];
    for (var i = 0; i < pairs.length; i++) { keys.push(pairs[i].dim + "=" + pairs[i].member); }
    keys.sort();
    return keys.join("|");
  }

  // Membro configurado como "não recebe valor" (ex: RESPONSABILIDADE=CLIENTE)
  _isNoValueAddress(pairs) { return this._matchesRule(pairs, this._noValueMembers); }
  _isZeroStartAddress(pairs) { return this._matchesRule(pairs, this._zeroStartMembers); }
  // Entrou agora num membro que começa com 0 (ex: SAPORE → CLIENTE). Trocar outra dimensão com
  // CLIENTE já escolhido não zera de novo o que foi digitado; membro "gravam 0" tem prioridade
  _entersZeroStart(oldAddrStr, targetObj) {
    var target = this._addrToPairsList(targetObj);
    if (this._isNoValueAddress(target) || !this._isZeroStartAddress(target)) { return false; }
    return !this._isZeroStartAddress(this._addrToPairsRaw(oldAddrStr || ""));
  }

  // Algum par {dim, member} está num membro da regra {DIM: [MEMBRO, ...]}? Compara ID limpo e
  // descrição, sem acento/caixa/espaços (o ID técnico pode não ser o texto "CLIENTE")
  _matchesRule(pairs, rules) {
    for (var i = 0; i < pairs.length; i++) {
      var rule = rules[pairs[i].dim];
      if (!rule) { continue; }
      var idNorm = this._normalizeLabel(this._cleanMemberId(pairs[i].member));
      var labelNorm = this._normalizeLabel(this._memberLabel(pairs[i].dim, pairs[i].member));
      for (var j = 0; j < rule.length; j++) {
        var ruleNorm = this._normalizeLabel(rule[j]);
        if (ruleNorm === idNorm || (labelNorm && ruleNorm === labelNorm)) { return true; }
      }
    }
    return false;
  }

  _addrToPairsList(addrObj) {
    var pairs = [];
    for (var k in addrObj) { pairs.push({ dim: k, member: addrObj[k] }); }
    return pairs;
  }

} // build:remove-line
