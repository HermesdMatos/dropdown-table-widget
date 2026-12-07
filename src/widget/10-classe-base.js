// Parte da classe DropdownTableWidget: construtor, overlay de carregamento e ciclo de vida do SAC. O build junta as partes em dropdown-table-widget-v2.js. // build:remove-line
class DropdownTableWidget extends HTMLElement {

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this.shadowRoot.appendChild(TMPL.content.cloneNode(true));

    // ── Dados do binding ──
    this._metadata = null;
    this._data = null;
    this._dimLabels = [];          // rótulos das colunas de dimensão (derivados do binding)
    this._mesLabels = [];          // rótulos das colunas de medida (derivados do binding)
    this._bindingNodeIds = {};     // {feedKey: {id: true}} nós de hierarquia vistos no binding
    this._bindingLeaves = {};      // {feedKey: {id: label}} membros gravados vistos no binding
    this._childrenFromBinding = {};// {feedKey: {parentId: [{value, label}]}} (childrenBinding)
    this._autoRowValuesMap = null; // {conta: "conta|dim1|..."} (valuesBinding)
    this._autoRowValuesMapStr = undefined;
    this._rowValueLabels = {};
    this._valuesLeaves = {};
    this._dsMembers = {};          // {feedKey: [{value, label}]} getMembers() da DataSource
    this._dsMembersRequested = false;
    this._accountIndexCache = null;
    this._defaultMemberCache = {};
    this._memberLabelIndex = {};
    this._fallbackOptionsCache = {};
    this._multiComboAccounts = {};
    this._dataFingerprint = undefined;

    // ── Configuração por script (modo legado) ──
    this._dropdownDimensions = [];
    this._dropdownOptions = {};
    this._rowValuesMap = {};
    this._measureLabels = [];

    // ── Configuração pelo painel (modo sem script) ──
    this._explicitDropdownDims = [];
    this._debugMode = false;
    this._emptyDefaultLabel = "NÃO APLICAVEL"; // membro inicial quando a célula não tem valor
    this._writeHierarchies = {};               // {DIM: "HIERARQUIA"} da tabela do setUserInput
    // Membros que gravam 0 em todas as medidas (ex: RESPONSABILIDADE=CLIENTE). Desde a v2.16.0
    // o padrão é nenhum: CLIENTE libera e copia a base como SAPORE
    this._noValueMembers = {};
    // Membros que começam com 0 em todas as medidas ao serem escolhidos, mas continuam editáveis
    // (v2.16.0: responsabilidade do cliente → o ideal é 0, porém o campo fica aberto)
    this._zeroStartMembers = { RESPONSABILIDADE: ["CLIENTE"] };
    // Contas (1ª dimensão) com as medidas travadas — escolhidas no painel. Não herda: bloquear um
    // grupo não bloqueia as subcontas. Os dropdowns da linha continuam editáveis
    this._lockedAccounts = [];
    this._availableAccounts = "[]";
    this._deleteValue = "0";                   // "apagar": setUserInput recusa vazio
    // Liberação + base NÃO APLICÁVEL: a dimensão (chave) libera as demais e as medidas; o membro
    // listado copia os valores da base (combinação toda em NÃO APLICÁVEL), que nunca é gravada
    this._baseCopyMembers = { RESPONSABILIDADE: ["SAPORE"] };
    this._availableDimensions = "[]";

    // ── Estado de edição ──
    this._localSelections = {};    // {conta: {feedKey: {id, label}}} seleções pendentes
    this._savedSelections = {};    // seleções já salvas, até o modelo atualizar
    this._selectionRowIndex = {};  // {conta: rowIndex} da última seleção
    this._localMeasures = {};      // {rowIndex: {measureKey: número}}
    this._localData = {};          // {endereço___medida: {value}} valor exibido no input
    this._originalData = {};
    this._pendingChanges = [];
    this._writes = [];             // lista montada por getWriteCount()
    this._writeSkipped = [];
    this._failedRows = {};
    this._saveWindowBindings = 0;  // bindings protegidos após o save (não contam como troca de contexto)
    this._saveWindowUntil = 0;
    this._saveInFlightUntil = 0;   // evita onSaveRequested duplicado (duplo clique)
    this._subgroupSelection = {};  // {subgrupo: conta escolhida} (só visualização)

    // ── Valores expostos ao script (getters / propriedades) ──
    this._selectedCellData = {};
    this._previousCellData = {};
    this._lastAddMemberRequest = {};
    this._newMemberId = "";
    this._newMemberDescription = "";
    this._newMemberParentId = "";
    this._newMemberDimensionId = "";
    this._deleteMemberId = "";
    this._deleteMemberDimensionId = "";
    this._lastMemberAction = null;
    this._oldRowAddrStr = "";
    this._newRowAddrStr = "";
    this._changedValue = "";
    this._measureChangeValue = "";
    this._measureChangeMeasureId = "";
    this._measureChangeRowIndex = "";
    this._measureChangeAddrStr = "";

    // ── Interface ──
    this._activeCell = null;
    this._ctxTarget = null;        // {rowIndex, dimensionId, dimensionRealId, memberId, memberLabel}
    this._pendingDelete = null;
    this._selectedCells = [];      // [{rowIndex, measureKey, tdEl}]
    this._selAnchor = null;
    this._isDragging = false;
    this._noticeTimer = null;
    this._uiBound = false;

    // ── Estilo (padrão SAP Horizon compacto; o painel sobrescreve) ──
    this._rowHeight         = 32;
    this._colWidth          = "auto";
    this._fontFamily        = "'72', '72full', Arial, Helvetica, sans-serif";
    this._fontSize          = "14px";
    this._fontWeight        = "normal";
    this._fontStyle         = "normal";
    this._textDecoration    = "none";
    this._tableTitle        = "";
    this._titleColor        = "#1d2d3e";
    this._titleSize         = "16px";
    this._headerAlign       = "left";
    this._cellAlign         = "left";
    this._titleAlign        = "left";
    this._showSaveButton    = true;

    this._onDocClick    = this._closeDropdown.bind(this);
    this._onDocCtxClose = this._closeCtxMenu.bind(this);
    this._onDocMouseUp  = function() { this._isDragging = false; }.bind(this);
  }

  connectedCallback() {
    document.addEventListener("click", this._onDocClick);
    document.addEventListener("click", this._onDocCtxClose);
    document.addEventListener("mouseup", this._onDocMouseUp);
    this._applyDynamicStyles();
    // O SAC pode desconectar e reconectar o elemento: os listeners do shadow DOM são ligados
    // uma única vez (antes eram duplicados, disparando eventos — ex: onSaveRequested — em dobro)
    if (this._uiBound) { return; }
    this._uiBound = true;
    this._bindContextMenu();
    this._bindModal();
    this._bindDeleteConfirm();
    this._bindSelectionKeys();
    this._bindSaveButton();
    this._bindDragSelection();
  }

  disconnectedCallback() {
    document.removeEventListener("click", this._onDocClick);
    document.removeEventListener("click", this._onDocCtxClose);
    document.removeEventListener("mouseup", this._onDocMouseUp);
    if (this._noticeTimer) { clearTimeout(this._noticeTimer); this._noticeTimer = null; }
  }

  // ─── Loading Overlay ─────────────────────────────────────────
  _showLoading() {
    var el = this.shadowRoot.getElementById("dt-loading-overlay");
    if (el) { el.classList.remove("hidden"); }
  }
  _hideLoading() {
    var el = this.shadowRoot.getElementById("dt-loading-overlay");
    if (el) { el.classList.add("hidden"); }
  }

  // ─── SAC Lifecycle ────────────────────────────────────────────
  onCustomWidgetReady() { this._loadBinding(); }
  onCustomWidgetAfterUpdate(changedProperties) {
    if (changedProperties && "myDataBinding" in changedProperties) {
      var dataBinding = changedProperties.myDataBinding;
      if (dataBinding && dataBinding.state !== "success") { this._showLoading(); return; }
      if (dataBinding) { this._processDataBinding(dataBinding); return; }
    }
    if (changedProperties && ("childrenBinding" in changedProperties || "valuesBinding" in changedProperties)) {
      this._processChildrenBinding();
      this._processValuesBinding();
      this._render();
      return;
    }
    // Filtro externo via propriedades dimensionFilterId/dimensionFilterMembers
    if (changedProperties && ("dimensionFilterId" in changedProperties || "dimensionFilterMembers" in changedProperties)) {
      this._applyExternalFilter();
      return;
    }
    this._loadBinding();
  }
  onCustomWidgetResize(w, h) { this.style.width = w + "px"; this.style.height = h + "px"; }
  onCustomWidgetDestroy() { this.disconnectedCallback(); }

} // build:remove-line
