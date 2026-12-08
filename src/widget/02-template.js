var TMPL = document.createElement("template");
TMPL.innerHTML = `
<style>
  /* ── Tokens SAP Horizon (Fiori) ─────────────────────────────────
     As variáveis sem prefixo --sap- são as cores editáveis no painel de estilo. */
  :host {
    --sap-font: '72', '72full', Arial, Helvetica, sans-serif;
    --sap-text: #1d2d3e;
    --sap-label: #556b82;
    --sap-brand: #0070f2;
    --sap-brand-hover: #0064d9;
    --sap-border: #e5e5e5;
    --sap-header-border: #a8b2bd;
    --sap-field-border: #556b81;
    --sap-shell-bg: #f5f6f7;
    --sap-readonly-bg: #f5f6f7;
    --sap-warning: #e76500;
    --sap-warning-bg: #fff8d6;
    --sap-error: #aa0808;
    --sap-error-bg: #ffeaf4;
    --sap-info-bg: #ebf8ff;
    --sap-popover-shadow: 0 0 0.125rem 0 rgba(34,53,72,0.16), 0 0.5rem 1rem 0 rgba(34,53,72,0.16);
    --dt-row-height: 32px;
    display: block;
    font-family: var(--sap-font);
    font-size: 14px;
    color: var(--sap-text);
    position: relative;
    box-sizing: border-box;
    background: #ffffff;
  }
  table { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 14px; }

  /* ── Cabeçalho de colunas (sap.m.Table) ───────────────────────── */
  thead th {
    color: var(--header-text-color, var(--sap-text));
    background: var(--header-color, #ffffff);
    padding: 0 8px;
    height: var(--dt-row-height);
    text-align: left;
    font-weight: 700;
    font-size: 14px;
    border-bottom: 1px solid var(--sap-header-border);
    border-right: 1px solid var(--sap-border);
    white-space: nowrap;
    position: sticky;
    top: 0;
    z-index: 2;
  }
  thead th:last-child { border-right: none; }

  /* ── Linhas ───────────────────────────────────────────────────── */
  tbody td {
    padding: 0;
    color: var(--table-text-color, var(--sap-text));
    border-bottom: 1px solid var(--sap-border);
    border-right: 1px solid var(--sap-border);
    height: var(--dt-row-height);
    vertical-align: middle;
    background: #ffffff;
  }
  tbody td:last-child { border-right: none; }
  tbody tr:hover td { background: var(--hover-row-color, #eaecee); }
  tbody tr.dt-parent-row td { font-weight: 700; }

  /* Grupo (ex: ASSESSORIAS) e subgrupo */
  .dt-group-cell, .dt-subgroup-cell {
    padding: 0 8px;
    height: var(--dt-row-height);
    font-size: 14px;
    white-space: nowrap;
  }
  .dt-group-header td, .dt-group-header:hover td {
    background: var(--group-header-bg, var(--sap-shell-bg)) !important;
    color: var(--group-header-color, var(--sap-text)) !important;
    font-weight: 700;
  }
  .dt-subheader td, .dt-subheader:hover td {
    background: var(--subheader-bg, #ffffff) !important;
    color: var(--subheader-color, var(--sap-text)) !important;
    font-weight: 700;
    padding-left: 24px;
  }

  .cell-plain {
    padding: 0 8px;
    display: block;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    line-height: var(--dt-row-height);
  }

  /* ── Célula dropdown = Select do Fiori ───────────────────────── */
  .cell-dropdown {
    position: relative;
    display: flex;
    align-items: center;
    height: calc(var(--dt-row-height) - 6px);
    margin: 0 4px;
    border-radius: 4px;
    cursor: pointer;
    user-select: none;
    box-sizing: border-box;
    outline: none;
  }
  .cell-dropdown:hover { box-shadow: inset 0 0 0 1px var(--sap-brand-hover); background: #ffffff; }
  .cell-dropdown:focus, .cell-dropdown.active { box-shadow: inset 0 0 0 2px var(--sap-brand); background: #ffffff; }
  /* Travado pela regra de liberação (ex: Responsabilidade ainda em NÃO APLICÁVEL) */
  .cell-dropdown.dt-dd-locked, .cell-dropdown.dt-dd-locked:hover {
    cursor: not-allowed; background: var(--sap-readonly-bg); box-shadow: none;
  }
  .cell-dropdown.dt-dd-locked .cell-value, .cell-dropdown.dt-dd-locked .cell-arrow { color: var(--sap-label); }
  .cell-value {
    flex: 1;
    padding: 0 28px 0 6px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    color: var(--table-text-color, var(--sap-text));
  }
  .cell-value.empty { color: var(--sap-label); font-style: italic; }
  .cell-arrow {
    position: absolute;
    right: 8px;
    top: 50%;
    transform: translateY(-50%);
    width: 12px;
    height: 12px;
    pointer-events: none;
    color: var(--sap-label);
  }
  .cell-arrow svg { width: 12px; height: 12px; display: block; }

  /* ── Célula de medida = Input do Fiori (números à direita) ───── */
  .dt-measure-input {
    width: 100%;
    height: var(--dt-row-height);
    border: none;
    background: transparent;
    text-align: right;
    padding: 0 8px;
    font-family: inherit;
    font-size: 14px;
    color: var(--table-text-color, var(--sap-text));
    box-sizing: border-box;
    outline: none;
    cursor: text;
  }
  .dt-measure-input:hover { box-shadow: inset 0 -1px 0 0 var(--sap-field-border); }
  .dt-measure-input:focus {
    background: var(--editable-cell-color, #ffffff);
    box-shadow: inset 0 0 0 2px var(--sap-brand);
    border-radius: 4px;
  }
  input.dt-locked, input.dt-locked:hover {
    background: var(--sap-readonly-bg) !important;
    color: var(--sap-label) !important;
    box-shadow: none !important;
    cursor: not-allowed !important;
  }

  /* Seleção de células, alterada, falha */
  .dt-measure-cell-selected {
    background: var(--selected-row-color, var(--sap-info-bg)) !important;
    box-shadow: inset 0 0 0 1px var(--sap-brand);
  }
  .changed-cell, .changed-cell input, .changed-cell .cell-dropdown, .changed-cell .cell-plain {
    background: var(--sap-warning-bg) !important;
  }
  .changed-cell { box-shadow: inset 3px 0 0 var(--sap-warning); }
  tbody tr.dt-row-failed td { background: var(--sap-error-bg) !important; }
  tbody tr.dt-row-failed td:first-child { box-shadow: inset 3px 0 0 var(--sap-error); }
  .dt-multi-combo { color: var(--sap-warning); font-weight: 700; margin-left: 6px; cursor: help; }
  /* Linha do subgrupo de netos: recuo sob o título do subgrupo */
  .dt-subgroup-inner { display: flex; align-items: center; padding-left: 16px; }
  .dt-subgroup-inner .cell-dropdown { flex: 1; min-width: 0; }
  .dt-subgroup-warn { margin: 0 8px 0 4px; }

  /* ── Lista do dropdown = Popover Horizon ─────────────────────── */
  .dt-dropdown-list {
    position: absolute;
    background: #ffffff;
    border-radius: 8px;
    box-shadow: var(--sap-popover-shadow);
    z-index: 99999;
    min-width: 160px;
    max-height: 264px;
    overflow-y: auto;
    padding: 4px 0;
  }
  .dt-dropdown-list.hidden { display: none; }
  .dt-dropdown-item {
    height: 32px;
    line-height: 32px;
    padding: 0 16px;
    font-size: 14px;
    cursor: pointer;
    color: var(--sap-text);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .dt-dropdown-item:hover, .dt-dropdown-item.kb-active { background: #eaecee; }
  .dt-dropdown-item.selected {
    background: var(--dropdown-highlight-color, var(--sap-info-bg));
    color: var(--sap-brand-hover);
    font-weight: 700;
  }
  .dt-dropdown-empty, .dt-dropdown-empty:hover { color: var(--sap-label); font-style: italic; cursor: default; background: transparent; }

  /* ── Carregando = BusyIndicator do Fiori ─────────────────────── */
  .dt-loading-overlay {
    position: absolute;
    inset: 0;
    background: rgba(255,255,255,0.72);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    z-index: 9999;
    gap: 10px;
  }
  .dt-loading-overlay.hidden { display: none; }
  .dt-busy { display: flex; gap: 6px; }
  .dt-busy span {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: var(--sap-brand);
    animation: dt-busy 1.2s infinite ease-in-out;
  }
  .dt-busy span:nth-child(2) { animation-delay: 0.2s; }
  .dt-busy span:nth-child(3) { animation-delay: 0.4s; }
  @keyframes dt-busy {
    0%, 80%, 100% { transform: scale(0.4); opacity: 0.4; }
    40% { transform: scale(1); opacity: 1; }
  }
  .dt-loading-text { font-size: 14px; color: var(--sap-label); }

  /* ── Toolbar da tabela: título à esquerda, Salvar à direita ──── */
  .dt-toolbar {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 44px;
    padding: 0 8px 0 12px;
    border-bottom: 1px solid var(--sap-border);
    flex-shrink: 0;
  }
  .dt-toolbar.hidden { display: none; }
  .dt-title {
    flex: 1;
    font-size: 16px;
    font-weight: 700;
    color: var(--sap-text);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .dt-title.hidden { visibility: hidden; }
  .dt-save-btn {
    background: var(--save-btn-bg, var(--sap-brand));
    color: var(--save-btn-color, #ffffff);
    border: 1px solid var(--save-btn-bg, var(--sap-brand));
    border-radius: 8px;
    height: 32px;
    padding: 0 14px;
    font-family: inherit;
    font-size: 14px;
    font-weight: 700;
    cursor: pointer;
  }
  .dt-save-btn:hover { background: var(--save-btn-hover-bg, var(--sap-brand-hover)); border-color: var(--save-btn-hover-bg, var(--sap-brand-hover)); }
  .dt-save-btn:active { filter: brightness(0.9); }
  .dt-save-btn:focus-visible { outline: 2px solid var(--sap-brand); outline-offset: 2px; }
  .dt-save-btn.hidden { display: none; }

  .dt-empty { padding: 16px; color: var(--sap-label); text-align: center; font-size: 14px; }
  .dt-empty.hidden { display: none; }

  /* ── Avisos = MessageStrip ───────────────────────────────────── */
  .dt-notice { margin: 8px 12px 4px 12px; padding: 8px 12px; border-radius: 8px; font-size: 14px; flex-shrink: 0; border: 1px solid; }
  .dt-notice.hidden { display: none; }
  .dt-notice.warn  { background: var(--sap-warning-bg); color: var(--sap-text); border-color: var(--sap-warning); }
  .dt-notice.error { background: var(--sap-error-bg); color: var(--sap-text); border-color: var(--sap-error); }
  .dt-notice.info  { background: var(--sap-info-bg); color: var(--sap-text); border-color: var(--sap-brand); }

  .dt-outer { display: flex; flex-direction: column; width: 100%; height: 100%; overflow: hidden; box-sizing: border-box; }
  .dt-wrapper { width: 100%; flex: 1; overflow: auto; box-sizing: border-box; position: relative; outline: none; }

  /* ── Menu de contexto = Menu Fiori (claro) ───────────────────── */
  .dt-ctx-menu {
    position: absolute;
    background: #ffffff;
    border-radius: 8px;
    box-shadow: var(--sap-popover-shadow);
    z-index: 999999;
    min-width: 200px;
    padding: 4px 0;
    font-size: 14px;
  }
  .dt-ctx-menu.hidden { display: none; }
  .dt-ctx-item {
    display: flex;
    align-items: center;
    gap: 10px;
    height: 32px;
    padding: 0 16px;
    color: var(--sap-text);
    cursor: pointer;
    white-space: nowrap;
    user-select: none;
  }
  .dt-ctx-item:hover { background: #eaecee; }
  .dt-ctx-item svg { flex-shrink: 0; color: var(--sap-label); }
  .dt-ctx-separator { height: 1px; background: var(--sap-border); margin: 4px 0; }

  /* ── Diálogo "Adicionar membro" = Dialog Horizon ─────────────── */
  .dt-modal-backdrop {
    position: fixed;
    inset: 0;
    background: rgba(0,0,0,0.6);
    z-index: 9999998;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .dt-modal-backdrop.hidden { display: none; }
  .dt-modal {
    background: #ffffff;
    border-radius: 12px;
    box-shadow: 0 0 0.125rem 0 rgba(34,53,72,0.2), 0 1rem 2rem 0 rgba(34,53,72,0.2);
    width: 440px;
    max-width: 95vw;
    font-family: var(--sap-font);
    color: var(--sap-text);
    overflow: hidden;
  }
  .dt-modal-header {
    background: #ffffff;
    color: var(--sap-text);
    height: 48px;
    padding: 0 16px;
    font-size: 16px;
    font-weight: 700;
    display: flex;
    align-items: center;
    gap: 10px;
    border-bottom: 1px solid var(--sap-border);
  }
  .dt-modal-header svg { color: var(--sap-brand); }
  .dt-modal-body { padding: 16px; }
  .dt-modal-info {
    background: var(--sap-info-bg);
    border: 1px solid var(--sap-brand);
    padding: 8px 12px;
    font-size: 14px;
    color: var(--sap-text);
    border-radius: 8px;
    margin-bottom: 16px;
  }
  .dt-modal-field { margin-bottom: 12px; }
  .dt-modal-field label {
    display: block;
    font-size: 14px;
    color: var(--sap-label);
    margin-bottom: 4px;
  }
  .dt-required { color: var(--sap-error); }
  .dt-modal-field input {
    width: 100%;
    height: 36px;
    padding: 0 10px;
    border: none;
    border-radius: 4px;
    background: #ffffff;
    box-shadow: inset 0 0 0 1px #bcc3ca, inset 0 -1px 0 0 var(--sap-field-border);
    font-family: inherit;
    font-size: 14px;
    color: var(--sap-text);
    box-sizing: border-box;
    outline: none;
  }
  .dt-modal-field input:hover { box-shadow: inset 0 0 0 1px var(--sap-brand-hover); }
  .dt-modal-field input:focus { box-shadow: inset 0 0 0 2px var(--sap-brand); }
  .dt-modal-field input.error { background: var(--sap-error-bg); box-shadow: inset 0 0 0 1px var(--sap-error), inset 0 -2px 0 0 var(--sap-error); }
  .dt-modal-hint { font-size: 12px; color: var(--sap-label); margin-top: 4px; }
  .dt-modal-error { font-size: 12px; color: var(--sap-error); margin-top: 4px; display: none; }
  .dt-modal-error.visible { display: block; }
  .dt-modal-footer {
    padding: 8px 16px;
    border-top: 1px solid var(--sap-border);
    display: flex;
    justify-content: flex-end;
    gap: 8px;
  }
  .dt-btn {
    height: 32px;
    padding: 0 14px;
    border-radius: 8px;
    font-family: inherit;
    font-size: 14px;
    font-weight: 700;
    cursor: pointer;
    border: 1px solid transparent;
    outline: none;
  }
  .dt-btn:focus-visible { outline: 2px solid var(--sap-brand); outline-offset: 2px; }
  .dt-btn-cancel { background: transparent; color: var(--sap-brand-hover); }
  .dt-btn-cancel:hover { background: #eaecee; }
  .dt-btn-confirm { background: var(--sap-brand); border-color: var(--sap-brand); color: #ffffff; }
  .dt-btn-confirm:hover { background: var(--sap-brand-hover); border-color: var(--sap-brand-hover); }
  .dt-btn-confirm:disabled { opacity: 0.4; cursor: not-allowed; }
  /* Botão negativo (Reject) e faixas de aviso do diálogo de exclusão */
  .dt-btn-reject { background: var(--sap-error); border-color: var(--sap-error); color: #ffffff; }
  .dt-btn-reject:hover { background: #8a0606; border-color: #8a0606; }
  .dt-btn-reject.hidden { display: none; }
  .dt-modal-header-negative svg { color: var(--sap-error); }
  .dt-confirm-member { font-size: 14px; margin-bottom: 12px; }
  .dt-confirm-member b { font-weight: 700; }
  .dt-modal-strip { padding: 8px 12px; font-size: 14px; border-radius: 8px; border: 1px solid; }
  .dt-modal-strip.warn  { background: var(--sap-warning-bg); border-color: var(--sap-warning); }
  .dt-modal-strip.error { background: var(--sap-error-bg); border-color: var(--sap-error); }
  #dt-input-id, #dt-input-desc, #dt-input-parent { text-transform: uppercase; }
</style>
<div class="dt-outer" id="dt-outer">
  <div class="dt-toolbar" id="dt-toolbar">
    <div class="dt-title hidden" id="dt-title"></div>
    <button class="dt-save-btn" id="dt-save-btn">Salvar</button>
  </div>
  <div class="dt-notice hidden" id="dt-notice" role="status" aria-live="polite"></div>
  <div class="dt-wrapper" id="dt-wrapper">
  <table id="dt-table">
    <thead><tr id="dt-header"></tr></thead>
    <tbody id="dt-body"></tbody>
  </table>
  <div class="dt-empty hidden" id="dt-empty">Nenhum dado disponível</div>
  <div class="dt-loading-overlay hidden" id="dt-loading-overlay">
    <div class="dt-busy"><span></span><span></span><span></span></div>
    <div class="dt-loading-text">Carregando...</div>
  </div>
  <div class="dt-dropdown-list hidden" id="dt-dropdown" role="listbox"></div>

  <!-- Context Menu — dentro do wrapper para position:absolute funcionar corretamente -->
  <div class="dt-ctx-menu hidden" id="dt-ctx-menu">
    <div class="dt-ctx-item" id="ctx-add-member">
      <svg width="15" height="15" viewBox="0 0 16 16" fill="none"><rect x="1" y="3" width="14" height="10" rx="1.5" stroke="currentColor" stroke-width="1.4"/><path d="M5 8h6M8 5v6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>
      Adicionar membro
    </div>
    <div class="dt-ctx-separator"></div>
    <div class="dt-ctx-item" id="ctx-filter-member">
      <svg width="15" height="15" viewBox="0 0 16 16" fill="none"><path d="M2 4h12M4 8h8M6 12h4" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>
      Filtrar membro
    </div>
    <div class="dt-ctx-item" id="ctx-filter">
      <svg width="15" height="15" viewBox="0 0 16 16" fill="none"><path d="M2 4h12M4 8h8M6 12h4" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>
      Filtrar
    </div>
    <div class="dt-ctx-separator"></div>
    <div class="dt-ctx-item" id="ctx-exclude-member">
      <svg width="15" height="15" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6" stroke="currentColor" stroke-width="1.4"/><path d="M5.5 8h5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>
      Excluir membro
    </div>
    <div class="dt-ctx-item" id="ctx-exclude">
      <svg width="15" height="15" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6" stroke="currentColor" stroke-width="1.4"/><path d="M5.5 8h5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>
      Excluir
    </div>
  </div>
</div>
</div><!-- /dt-outer -->

<!-- Confirmação de exclusão de membro -->
<div class="dt-modal-backdrop hidden" id="dt-confirm-backdrop">
  <div class="dt-modal" role="alertdialog" aria-labelledby="dt-confirm-title">
    <div class="dt-modal-header dt-modal-header-negative" id="dt-confirm-title">
      <svg width="18" height="18" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="6.5" stroke="currentColor" stroke-width="1.5"/><path d="M5.5 8h5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
      Excluir membro
    </div>
    <div class="dt-modal-body">
      <div class="dt-confirm-member" id="dt-confirm-member"></div>
      <div class="dt-modal-strip" id="dt-confirm-strip"></div>
    </div>
    <div class="dt-modal-footer">
      <button class="dt-btn dt-btn-cancel" id="dt-confirm-cancel">Cancelar</button>
      <button class="dt-btn dt-btn-reject" id="dt-confirm-ok">Excluir</button>
    </div>
  </div>
</div>

<!-- Add Member Modal -->
<div class="dt-modal-backdrop hidden" id="dt-modal-backdrop">
  <div class="dt-modal" id="dt-modal">
    <div class="dt-modal-header">
      <svg width="18" height="18" viewBox="0 0 16 16" fill="none"><rect x="1" y="3" width="14" height="10" rx="1.5" stroke="currentColor" stroke-width="1.5"/><path d="M5 8h6M8 5v6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
      Adicionar membro
    </div>
    <div class="dt-modal-body">
      <div class="dt-modal-info">
        O novo membro será criado permanentemente na dimensão do modelo de planejamento.
      </div>
      <div class="dt-modal-field">
        <label for="dt-input-id">ID do membro <span class="dt-required">*</span></label>
        <input id="dt-input-id" type="text" placeholder="Ex: CONTA_001" autocomplete="off" />
        <div class="dt-modal-error" id="dt-error-id">ID do membro é obrigatório.</div>
      </div>
      <div class="dt-modal-field">
        <label for="dt-input-desc">Descrição <span class="dt-required">*</span></label>
        <input id="dt-input-desc" type="text" placeholder="Ex: Nova conta de despesa" autocomplete="off" />
        <div class="dt-modal-error" id="dt-error-desc">Descrição é obrigatória.</div>
      </div>
      <div class="dt-modal-field">
        <label for="dt-input-parent">Grupo (pai na hierarquia)</label>
        <input id="dt-input-parent" type="text" list="dt-parent-list" placeholder="Escolha um grupo ou digite um ID" autocomplete="off" />
        <datalist id="dt-parent-list"></datalist>
        <div class="dt-modal-hint" id="dt-parent-hint">Escolha um grupo existente ou digite o ID de um pai novo. Vazio = raiz.</div>
      </div>
    </div>
    <div class="dt-modal-footer">
      <button class="dt-btn dt-btn-cancel" id="dt-modal-cancel">Cancelar</button>
      <button class="dt-btn dt-btn-confirm" id="dt-modal-confirm">Criar</button>
    </div>
  </div>
</div>
`;

