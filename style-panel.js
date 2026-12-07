(function() {
    // Tag padrao "dropdowntable-styling"; sobrescrito por ?tag=... na URL do script (JSON DEV)
    var STYLING_TAG = "dropdowntable-styling";
    try {
        var stScript = document.currentScript;
        var stTagMatch = stScript && stScript.src ? stScript.src.match(/[?&]tag=([a-z0-9-]+)/i) : null;
        if (stTagMatch) { STYLING_TAG = stTagMatch[1].toLowerCase(); }
    } catch(e) { /* sem currentScript: fica a tag padrão */ }

    var template = document.createElement("template");
    template.innerHTML = `
        <style>
            /* Painel no visual SAP Horizon */
            :host {
                display: block; padding: 12px;
                font-family: '72', '72full', Arial, Helvetica, sans-serif; font-size: 14px; color: #1d2d3e;
            }
            fieldset {
                border: 1px solid #e5e5e5;
                border-radius: 12px;
                padding: 12px;
                margin: 0 0 12px 0;
                background: #ffffff;
            }
            /* Título dentro do cartão (float tira a legend da borda; no painel escuro do SAC ficava ilegível) */
            legend {
                float: left; width: 100%;
                padding: 0 0 8px 0; margin: 0 0 8px 0;
                border-bottom: 1px solid #e5e5e5;
                font-weight: 700; font-size: 14px; color: #1d2d3e;
            }
            legend + * { clear: both; }
            table { width: 100%; border-collapse: collapse; }
            td { padding: 4px; vertical-align: middle; font-size: 14px; color: #556b82; }
            input[type="text"], select, textarea {
                width: 100%;
                height: 32px;
                padding: 0 8px;
                border: none;
                border-radius: 4px;
                background: #ffffff;
                box-shadow: inset 0 0 0 1px #bcc3ca, inset 0 -1px 0 0 #556b81;
                box-sizing: border-box;
                font-family: inherit;
                font-size: 14px;
                color: #1d2d3e;
                outline: none;
            }
            input[type="text"]:hover, select:hover, textarea:hover { box-shadow: inset 0 0 0 1px #0064d9; }
            input[type="text"]:focus, select:focus, textarea:focus { box-shadow: inset 0 0 0 2px #0070f2; }
            input[type="color"] {
                width: 36px;
                height: 32px;
                padding: 2px;
                border: 1px solid #bcc3ca;
                border-radius: 4px;
                background: #ffffff;
                cursor: pointer;
            }
            .color-row { display: flex; align-items: center; gap: 6px; }
            .color-input { flex-grow: 1; }
            .apply-button, .reset-button {
                width: 100%;
                height: 36px;
                margin-top: 8px;
                border-radius: 8px;
                font-family: inherit;
                font-size: 14px;
                font-weight: 700;
                cursor: pointer;
            }
            .apply-button { background: #0070f2; border: 1px solid #0070f2; color: #ffffff; }
            .apply-button:hover { background: #0064d9; border-color: #0064d9; }
            .reset-button { background: #ffffff; border: 1px solid #bcc3ca; color: #0064d9; }
            .reset-button:hover { background: #eaecee; }

            /* Alignment buttons = SegmentedButton */
            .align-group { margin-top: 4px; }
            .align-label { font-size: 12px; color: #556b82; margin-bottom: 4px; display: block; }
            .align-btns {
                display: inline-grid;
                grid-template-columns: repeat(3, 36px);
                border: 1px solid #bcc3ca;
                border-radius: 8px;
                overflow: hidden;
            }
            .align-btn {
                width: 36px;
                height: 30px;
                border: none;
                border-right: 1px solid #bcc3ca;
                background: #ffffff;
                cursor: pointer;
                display: flex;
                align-items: center;
                justify-content: center;
                padding: 0;
            }
            .align-btn:last-child { border-right: none; }
            .align-btn:hover { background: #eaecee; }
            .align-btn.active { background: #ebf8ff; }
            .align-btn.active svg { stroke: #0064d9; }
            .align-btn svg { stroke: #556b82; }

            /* Dropdowns */
            .dd-hint { font-size: 12px; color: #556b82; margin-bottom: 8px; }
            .dd-dims { display: flex; flex-direction: column; gap: 6px; margin-bottom: 10px; }
            .dd-check { display: flex; align-items: center; gap: 8px; cursor: pointer; color: #1d2d3e; }
            .dd-check input { width: 16px; height: 16px; accent-color: #0070f2; }
            .dd-empty { font-size: 12px; color: #556b82; font-style: italic; }
            .rule-box { height: auto; padding: 6px 8px; font-family: monospace; font-size: 12px; margin-bottom: 8px; resize: vertical; }

            /* Contas bloqueadas */
            .acc-search { margin-bottom: 6px; }
            .acc-list { max-height: 240px; overflow-y: auto; border: 1px solid #e5e5e5; border-radius: 8px; padding: 6px 8px; display: flex; flex-direction: column; gap: 4px; }
            .acc-list .dd-check { font-size: 13px; }
            .acc-list .acc-id { color: #556b82; font-size: 12px; }
            .acc-count { font-size: 12px; color: #556b82; margin-top: 6px; }
        </style>
        <form id="form">
            <fieldset>
                <legend>Título da Tabela</legend>
                <table>
                    <tr>
                        <td>Título</td>
                        <td><input id="style_table_title" type="text" placeholder="Ex: Despesas 2024"></td>
                    </tr>
                    <tr>
                        <td>Cor do título</td>
                        <td class="color-row">
                            <input id="style_title_color" type="text" class="color-input" value="#1d2d3e">
                            <input id="style_title_color_picker" type="color" value="#1d2d3e">
                        </td>
                    </tr>
                    <tr>
                        <td>Tamanho</td>
                        <td>
                            <select id="style_title_size">
                                <option value="13px">13</option>
                                <option value="14px">14</option>
                                <option value="16px" selected>16</option>
                                <option value="18px">18</option>
                                <option value="20px">20</option>
                                <option value="24px">24</option>
                            </select>
                        </td>
                    </tr>
                    <tr>
                        <td>Alinhamento</td>
                        <td>
                            <div class="align-btns" id="align_title_group">
                                <button type="button" class="align-btn active" data-align="left" data-group="title" title="Esquerda">
                                    <svg width="14" height="12" viewBox="0 0 14 12" fill="none"><line x1="1" y1="2" x2="13" y2="2" stroke-width="1.5" stroke-linecap="round"/><line x1="1" y1="6" x2="9" y2="6" stroke-width="1.5" stroke-linecap="round"/><line x1="1" y1="10" x2="11" y2="10" stroke-width="1.5" stroke-linecap="round"/></svg>
                                </button>
                                <button type="button" class="align-btn" data-align="center" data-group="title" title="Centro">
                                    <svg width="14" height="12" viewBox="0 0 14 12" fill="none"><line x1="1" y1="2" x2="13" y2="2" stroke-width="1.5" stroke-linecap="round"/><line x1="3" y1="6" x2="11" y2="6" stroke-width="1.5" stroke-linecap="round"/><line x1="2" y1="10" x2="12" y2="10" stroke-width="1.5" stroke-linecap="round"/></svg>
                                </button>
                                <button type="button" class="align-btn" data-align="right" data-group="title" title="Direita">
                                    <svg width="14" height="12" viewBox="0 0 14 12" fill="none"><line x1="1" y1="2" x2="13" y2="2" stroke-width="1.5" stroke-linecap="round"/><line x1="5" y1="6" x2="13" y2="6" stroke-width="1.5" stroke-linecap="round"/><line x1="3" y1="10" x2="13" y2="10" stroke-width="1.5" stroke-linecap="round"/></svg>
                                </button>
                            </div>
                        </td>
                    </tr>
                </table>
            </fieldset>

            <fieldset>
                <legend>Alinhamento</legend>
                <table>
                    <tr>
                        <td>Cabeçalho</td>
                        <td>
                            <div class="align-group">
                                <div class="align-btns" id="align_header_group">
                                    <button type="button" class="align-btn active" data-align="left" data-group="header" title="Esquerda">
                                        <svg width="14" height="12" viewBox="0 0 14 12" fill="none"><line x1="1" y1="2" x2="13" y2="2" stroke-width="1.5" stroke-linecap="round"/><line x1="1" y1="6" x2="9" y2="6" stroke-width="1.5" stroke-linecap="round"/><line x1="1" y1="10" x2="11" y2="10" stroke-width="1.5" stroke-linecap="round"/></svg>
                                    </button>
                                    <button type="button" class="align-btn" data-align="center" data-group="header" title="Centro">
                                        <svg width="14" height="12" viewBox="0 0 14 12" fill="none"><line x1="1" y1="2" x2="13" y2="2" stroke-width="1.5" stroke-linecap="round"/><line x1="3" y1="6" x2="11" y2="6" stroke-width="1.5" stroke-linecap="round"/><line x1="2" y1="10" x2="12" y2="10" stroke-width="1.5" stroke-linecap="round"/></svg>
                                    </button>
                                    <button type="button" class="align-btn" data-align="right" data-group="header" title="Direita">
                                        <svg width="14" height="12" viewBox="0 0 14 12" fill="none"><line x1="1" y1="2" x2="13" y2="2" stroke-width="1.5" stroke-linecap="round"/><line x1="5" y1="6" x2="13" y2="6" stroke-width="1.5" stroke-linecap="round"/><line x1="3" y1="10" x2="13" y2="10" stroke-width="1.5" stroke-linecap="round"/></svg>
                                    </button>
                                </div>
                            </div>
                        </td>
                    </tr>
                    <tr>
                        <td>Células</td>
                        <td>
                            <div class="align-group">
                                <div class="align-btns" id="align_cell_group">
                                    <button type="button" class="align-btn active" data-align="left" data-group="cell" title="Esquerda">
                                        <svg width="14" height="12" viewBox="0 0 14 12" fill="none"><line x1="1" y1="2" x2="13" y2="2" stroke-width="1.5" stroke-linecap="round"/><line x1="1" y1="6" x2="9" y2="6" stroke-width="1.5" stroke-linecap="round"/><line x1="1" y1="10" x2="11" y2="10" stroke-width="1.5" stroke-linecap="round"/></svg>
                                    </button>
                                    <button type="button" class="align-btn" data-align="center" data-group="cell" title="Centro">
                                        <svg width="14" height="12" viewBox="0 0 14 12" fill="none"><line x1="1" y1="2" x2="13" y2="2" stroke-width="1.5" stroke-linecap="round"/><line x1="3" y1="6" x2="11" y2="6" stroke-width="1.5" stroke-linecap="round"/><line x1="2" y1="10" x2="12" y2="10" stroke-width="1.5" stroke-linecap="round"/></svg>
                                    </button>
                                    <button type="button" class="align-btn" data-align="right" data-group="cell" title="Direita">
                                        <svg width="14" height="12" viewBox="0 0 14 12" fill="none"><line x1="1" y1="2" x2="13" y2="2" stroke-width="1.5" stroke-linecap="round"/><line x1="5" y1="6" x2="13" y2="6" stroke-width="1.5" stroke-linecap="round"/><line x1="3" y1="10" x2="13" y2="10" stroke-width="1.5" stroke-linecap="round"/></svg>
                                    </button>
                                </div>
                            </div>
                        </td>
                    </tr>
                </table>
            </fieldset>

            <fieldset>
                <legend>Cores (padrão SAP Horizon)</legend>
                <table>
                    <tr>
                        <td>Fundo do cabeçalho</td>
                        <td class="color-row">
                            <input id="style_header_color" type="text" class="color-input" value="#ffffff">
                            <input id="style_header_color_picker" type="color" value="#ffffff">
                        </td>
                    </tr>
                    <tr>
                        <td>Texto do cabeçalho</td>
                        <td class="color-row">
                            <input id="style_header_text_color" type="text" class="color-input" value="#1d2d3e">
                            <input id="style_header_text_color_picker" type="color" value="#1d2d3e">
                        </td>
                    </tr>
                    <tr>
                        <td>Células selecionadas</td>
                        <td class="color-row">
                            <input id="style_selected_row_color" type="text" class="color-input" value="#ebf8ff">
                            <input id="style_selected_row_color_picker" type="color" value="#ebf8ff">
                        </td>
                    </tr>
                    <tr>
                        <td>Linha sob o mouse</td>
                        <td class="color-row">
                            <input id="style_hover_row_color" type="text" class="color-input" value="#eaecee">
                            <input id="style_hover_row_color_picker" type="color" value="#eaecee">
                        </td>
                    </tr>
                    <tr>
                        <td>Texto da tabela</td>
                        <td class="color-row">
                            <input id="style_table_text_color" type="text" class="color-input" value="#1d2d3e">
                            <input id="style_table_text_color_picker" type="color" value="#1d2d3e">
                        </td>
                    </tr>
                    <tr>
                        <td>Célula em edição</td>
                        <td class="color-row">
                            <input id="style_editable_color" type="text" class="color-input" value="#ffffff">
                            <input id="style_editable_color_picker" type="color" value="#ffffff">
                        </td>
                    </tr>
                    <tr>
                        <td>Fundo do grupo</td>
                        <td class="color-row">
                            <input id="style_group_header_bg" type="text" class="color-input" value="#f5f6f7">
                            <input id="style_group_header_bg_picker" type="color" value="#f5f6f7">
                        </td>
                    </tr>
                    <tr>
                        <td>Texto do grupo</td>
                        <td class="color-row">
                            <input id="style_group_header_color" type="text" class="color-input" value="#1d2d3e">
                            <input id="style_group_header_color_picker" type="color" value="#1d2d3e">
                        </td>
                    </tr>
                    <tr>
                        <td>Fundo do subgrupo</td>
                        <td class="color-row">
                            <input id="style_subheader_bg" type="text" class="color-input" value="#ffffff">
                            <input id="style_subheader_bg_picker" type="color" value="#ffffff">
                        </td>
                    </tr>
                    <tr>
                        <td>Texto do subgrupo</td>
                        <td class="color-row">
                            <input id="style_subheader_color" type="text" class="color-input" value="#1d2d3e">
                            <input id="style_subheader_color_picker" type="color" value="#1d2d3e">
                        </td>
                    </tr>
                    <tr>
                        <td>Botão Salvar</td>
                        <td class="color-row">
                            <input id="style_save_btn_bg" type="text" class="color-input" value="#0070f2">
                            <input id="style_save_btn_bg_picker" type="color" value="#0070f2">
                        </td>
                    </tr>
                    <tr>
                        <td>Texto do botão Salvar</td>
                        <td class="color-row">
                            <input id="style_save_btn_color" type="text" class="color-input" value="#ffffff">
                            <input id="style_save_btn_color_picker" type="color" value="#ffffff">
                        </td>
                    </tr>
                    <tr>
                        <td>Botão Salvar (mouse)</td>
                        <td class="color-row">
                            <input id="style_save_btn_hover_bg" type="text" class="color-input" value="#0064d9">
                            <input id="style_save_btn_hover_bg_picker" type="color" value="#0064d9">
                        </td>
                    </tr>
                    <tr>
                        <td>Rótulo do botão Salvar</td>
                        <td><input id="style_save_btn_label" type="text" placeholder="Salvar"></td>
                    </tr>
                </table>
            </fieldset>

            <fieldset>
                <legend>Fonte</legend>
                <table>
                    <tr>
                        <td>Fonte</td>
                        <td>
                            <select id="style_font_family">
                                <option value="'72', '72full', Arial, Helvetica, sans-serif" selected>72 (SAP Fiori)</option>
                                <option value="Arial, sans-serif">Arial</option>
                                <option value="'Helvetica Neue', sans-serif">Helvetica</option>
                                <option value="'Roboto', sans-serif">Roboto</option>
                                <option value="'Open Sans', sans-serif">Open Sans</option>
                            </select>
                        </td>
                    </tr>
                    <tr>
                        <td>Tamanho</td>
                        <td>
                            <select id="style_font_size">
                                <option value="11px">11</option>
                                <option value="12px">12</option>
                                <option value="13px">13</option>
                                <option value="14px" selected>14</option>
                                <option value="15px">15</option>
                                <option value="16px">16</option>
                                <option value="18px">18</option>
                            </select>
                        </td>
                    </tr>
                    <tr>
                        <td>Estilo</td>
                        <td>
                            <select id="style_font_weight">
                                <option value="normal">Padrão</option>
                                <option value="bold">Negrito</option>
                            </select>
                        </td>
                    </tr>
                </table>
            </fieldset>

            <fieldset>
                <legend>Propriedades tabela</legend>
                <table>
                    <tr>
                        <td>Altura da linha</td>
                        <td>
                            <select id="style_row_height">
                                <option value="32" selected>Compacta — Fiori (32px)</option>
                                <option value="36">Média (36px)</option>
                                <option value="44">Confortável — Fiori Cozy (44px)</option>
                                <option value="52">Espaçosa (52px)</option>
                            </select>
                        </td>
                    </tr>
                    <tr>
                        <td>Largura da coluna</td>
                        <td>
                            <select id="style_col_width">
                                <option value="auto" selected>Redimensionamento automático</option>
                                <option value="120">Fixa - Pequena (120px)</option>
                                <option value="160">Fixa - Média (160px)</option>
                                <option value="200">Fixa - Grande (200px)</option>
                                <option value="240">Fixa - Extra Grande (240px)</option>
                            </select>
                        </td>
                    </tr>
                </table>
            </fieldset>

            <fieldset>
                <legend>Dropdowns (validação de dados)</legend>
                <div class="dd-hint">Marque as dimensões que viram lista de seleção em cada linha. Nenhuma marcada = todas as dimensões depois da conta.</div>
                <div id="dd_dims" class="dd-dims"></div>
                <table>
                    <tr>
                        <td>Valor inicial (sem valor gravado)</td>
                        <td><input id="style_empty_default" type="text" value="NÃO APLICAVEL" placeholder="vazio = Selecionar..."></td>
                    </tr>
                </table>
                <label class="dd-check"><input type="checkbox" id="style_debug_mode"> Modo diagnóstico (logs no console)</label>
            </fieldset>

            <fieldset>
                <legend>Gravação (Salvar)</legend>
                <div class="dd-hint">Hierarquias da tabela usada no setUserInput — uma por linha: DIMENSAO=HIERARQUIA</div>
                <textarea id="style_write_hierarchies" class="rule-box" rows="4" placeholder="PERIODICIDADE=Periodos_H1"></textarea>
                <div class="dd-hint">Membros que gravam 0 em todas as medidas (trava a linha) — DIMENSAO=MEMBRO1;MEMBRO2. Vazio = nenhum (SAPORE e CLIENTE ficam editáveis)</div>
                <textarea id="style_no_value_members" class="rule-box" rows="2" placeholder="ex: RESPONSABILIDADE=CLIENTE"></textarea>
                <div class="dd-hint">Membros que começam com 0 (editáveis) — DIMENSAO=MEMBRO1;MEMBRO2. Ao escolher o membro, as medidas da linha vão para 0 e continuam abertas para edição. Vazio = nenhum (move/copia os valores como SAPORE)</div>
                <textarea id="style_zero_start" class="rule-box" rows="2" placeholder="RESPONSABILIDADE=CLIENTE">RESPONSABILIDADE=CLIENTE</textarea>
                <div class="dd-hint">Liberação e base NÃO APLICÁVEL — DIMENSAO=MEMBRO1;MEMBRO2. Enquanto a dimensão estiver em NÃO APLICÁVEL, a linha mostra os valores pré-definidos (travados) e as demais dimensões ficam travadas; ao escolher um membro, as medidas liberam com esses valores, que são copiados no save (a base nunca é alterada). Vazio = regra desligada.</div>
                <textarea id="style_base_copy" class="rule-box" rows="2" placeholder="RESPONSABILIDADE=SAPORE;CLIENTE">RESPONSABILIDADE=SAPORE;CLIENTE</textarea>
                <table>
                    <tr>
                        <td>Valor para apagar</td>
                        <td><input id="style_delete_value" type="text" value="0" placeholder="0"></td>
                    </tr>
                </table>
            </fieldset>

            <fieldset>
                <legend>Contas bloqueadas</legend>
                <div class="dd-hint">Contas marcadas ficam com as medidas travadas (mostram o valor atual e não podem ser editadas). Os dropdowns continuam editáveis. Bloquear um grupo não bloqueia as subcontas.</div>
                <input id="acc_search" class="acc-search" type="text" placeholder="Buscar conta (descrição ou ID)">
                <div id="acc_list" class="acc-list"></div>
                <div id="acc_count" class="acc-count"></div>
            </fieldset>

            <button type="button" id="reset_horizon" class="reset-button">Restaurar padrão SAP Horizon</button>
            <button type="button" id="apply_styles" class="apply-button">✓ Aplicar</button>
            <input type="submit" style="display:none;">
        </form>
    `;

    // Campos de cor: id do input (o seletor é id + "_picker"), onde o valor é publicado
    // (prop = propriedade própria do widget; cfg = dentro de styleConfig) e o padrão SAP Horizon
    var COLOR_FIELDS = [
        { id: "style_title_color",        cfg:  "titleColor",        horizon: "#1d2d3e" },
        { id: "style_header_color",       prop: "headerColor",       horizon: "#ffffff" },
        { id: "style_header_text_color",  prop: "headerTextColor",   horizon: "#1d2d3e" },
        { id: "style_selected_row_color", prop: "selectedRowColor",  horizon: "#ebf8ff" },
        { id: "style_hover_row_color",    prop: "hoverRowColor",     horizon: "#eaecee" },
        { id: "style_table_text_color",   prop: "tableTextColor",    horizon: "#1d2d3e" },
        { id: "style_editable_color",     cfg:  "editableCellColor", horizon: "#ffffff" },
        { id: "style_group_header_bg",    cfg:  "groupHeaderBg",     horizon: "#f5f6f7" },
        { id: "style_group_header_color", cfg:  "groupHeaderColor",  horizon: "#1d2d3e" },
        { id: "style_subheader_bg",       cfg:  "subheaderBg",       horizon: "#ffffff" },
        { id: "style_subheader_color",    cfg:  "subheaderColor",    horizon: "#1d2d3e" },
        { id: "style_save_btn_bg",        cfg:  "saveBtnBg",         horizon: "#0070f2" },
        { id: "style_save_btn_color",     cfg:  "saveBtnColor",      horizon: "#ffffff" },
        { id: "style_save_btn_hover_bg",  cfg:  "saveBtnHoverBg",    horizon: "#0064d9" }
    ];

    class DropdownTableStyling extends HTMLElement {
        constructor() {
            super();
            var self = this;
            this._shadowRoot = this.attachShadow({ mode: "open" });
            this._shadowRoot.appendChild(template.content.cloneNode(true));
            var $ = function(id) { return self._shadowRoot.getElementById(id); };

            this._form = $("form");

            // Cores: {campo, input de texto, seletor} sincronizados nos dois sentidos
            this._colors = COLOR_FIELDS.map(function(f) {
                var c = { field: f, input: $(f.id), picker: $(f.id + "_picker") };
                c.picker.addEventListener("input", function() { c.input.value = c.picker.value; });
                c.input.addEventListener("change", function() { c.picker.value = c.input.value; });
                return c;
            });
            this._saveBtnLabelInput = $("style_save_btn_label");

            // Fonte e tabela
            this._fontFamilySelect = $("style_font_family");
            this._fontSizeSelect   = $("style_font_size");
            this._fontWeightSelect = $("style_font_weight");
            this._rowHeightSelect  = $("style_row_height");
            this._colWidthSelect   = $("style_col_width");
            this._tableTitleInput  = $("style_table_title");
            this._titleSizeSelect  = $("style_title_size");

            // Alinhamento
            this._headerAlign = "left";
            this._cellAlign   = "left";
            this._titleAlign  = "left";
            this._shadowRoot.querySelectorAll(".align-btn").forEach(function(btn) {
                btn.addEventListener("click", function() {
                    self._setAlignActive(btn.getAttribute("data-group"), btn.getAttribute("data-align"));
                });
            });

            // Dropdowns e gravação
            this._ddDimsContainer   = $("dd_dims");
            this._debugModeInput    = $("style_debug_mode");
            this._emptyDefaultInput = $("style_empty_default");
            this._writeHierInput    = $("style_write_hierarchies");
            this._noValueInput      = $("style_no_value_members");
            this._deleteValueInput  = $("style_delete_value");
            this._baseCopyInput     = $("style_base_copy");
            this._zeroStartInput    = $("style_zero_start");
            this._availableDims = [];  // [{key, id, label}] publicado pelo widget
            this._ddSelected    = [];  // IDs reais das dimensões marcadas
            this._renderDropdownDims();

            // Contas bloqueadas
            this._accList        = $("acc_list");
            this._accSearch      = $("acc_search");
            this._accCount       = $("acc_count");
            this._availableAccs  = [];  // [{id, label, parentId}] publicado pelo widget
            this._lockedSelected = [];  // IDs das contas bloqueadas
            this._accSearch.addEventListener("input", this._renderAccounts.bind(this));
            this._renderAccounts();

            $("reset_horizon").addEventListener("click", this._restoreHorizon.bind(this));
            this._form.addEventListener("submit", this._submit.bind(this));
            $("apply_styles").addEventListener("click", this._submit.bind(this));
        }

        _color(key) {
            for (var i = 0; i < this._colors.length; i++) {
                var f = this._colors[i].field;
                if (f.prop === key || f.cfg === key) { return this._colors[i]; }
            }
            return null;
        }
        _setColor(c, v) { c.input.value = v; c.picker.value = v; }

        // Preenche cores, fonte e densidade com o padrão SAP Horizon (compacto).
        // Não mexe em Dropdowns nem Gravação. O usuário confirma com "Aplicar".
        _restoreHorizon() {
            var self = this;
            this._colors.forEach(function(c) { self._setColor(c, c.field.horizon); });
            this._fontFamilySelect.value = "'72', '72full', Arial, Helvetica, sans-serif";
            this._fontSizeSelect.value   = "14px";
            this._fontWeightSelect.value = "normal";
            this._rowHeightSelect.value  = "32";
            this._colWidthSelect.value   = "auto";
            this._titleSizeSelect.value  = "16px";
            ["header", "cell", "title"].forEach(function(g) { self._setAlignActive(g, "left"); });
        }

        _submit(e) {
            e.preventDefault();
            var props = {};
            var cfg = {};
            this._colors.forEach(function(c) {
                if (c.field.prop) { props[c.field.prop] = c.input.value; } else { cfg[c.field.cfg] = c.input.value; }
            });
            cfg.saveBtnLabel       = this._saveBtnLabelInput.value;
            cfg.rowHeight          = parseInt(this._rowHeightSelect.value, 10);
            cfg.colWidth           = this._colWidthSelect.value;
            cfg.fontFamily         = this._fontFamilySelect.value;
            cfg.fontSize           = this._fontSizeSelect.value;
            cfg.fontWeight         = this._fontWeightSelect.value;
            cfg.tableTitle         = this._tableTitleInput.value;
            cfg.titleSize          = this._titleSizeSelect.value;
            cfg.headerAlign        = this._headerAlign;
            cfg.cellAlign          = this._cellAlign;
            cfg.titleAlign         = this._titleAlign;
            cfg.dropdownDimensions = this._ddSelected.slice();
            cfg.debugMode          = this._debugModeInput.checked;
            cfg.emptyDefaultLabel  = this._emptyDefaultInput.value;
            cfg.writeHierarchies   = this._writeHierInput.value;
            cfg.noValueMembers     = this._noValueInput.value;
            cfg.deleteValue        = this._deleteValueInput.value;
            cfg.baseCopyMembers    = this._baseCopyInput.value;
            cfg.zeroStartMembers   = this._zeroStartInput.value;
            cfg.lockedAccounts     = this._lockedSelected.slice();
            props.styleConfig = JSON.stringify(cfg);
            this.dispatchEvent(new CustomEvent("propertiesChanged", { detail: { properties: props } }));
        }

        // Propriedades de cor próprias do widget (o SAC chama o setter ao abrir o painel)
        get headerColor()       { return this._color("headerColor").input.value; }
        set headerColor(v)      { if (v) { this._setColor(this._color("headerColor"), v); } }
        get headerTextColor()   { return this._color("headerTextColor").input.value; }
        set headerTextColor(v)  { if (v) { this._setColor(this._color("headerTextColor"), v); } }
        get selectedRowColor()  { return this._color("selectedRowColor").input.value; }
        set selectedRowColor(v) { if (v) { this._setColor(this._color("selectedRowColor"), v); } }
        get hoverRowColor()     { return this._color("hoverRowColor").input.value; }
        set hoverRowColor(v)    { if (v) { this._setColor(this._color("hoverRowColor"), v); } }
        get tableTextColor()    { return this._color("tableTextColor").input.value; }
        set tableTextColor(v)   { if (v) { this._setColor(this._color("tableTextColor"), v); } }

        get styleConfig() { return "{}"; }
        set styleConfig(v) {
            var self = this;
            try {
                var cfg = JSON.parse(v);
                this._colors.forEach(function(c) {
                    if (c.field.cfg && cfg[c.field.cfg]) { self._setColor(c, cfg[c.field.cfg]); }
                });
                if (cfg.tableTitle)   { this._tableTitleInput.value = cfg.tableTitle; }
                if (cfg.titleSize)    { this._titleSizeSelect.value = cfg.titleSize; }
                if (cfg.fontFamily)   { this._fontFamilySelect.value = cfg.fontFamily; }
                if (cfg.fontSize)     { this._fontSizeSelect.value = cfg.fontSize; }
                if (cfg.fontWeight)   { this._fontWeightSelect.value = cfg.fontWeight; }
                if (cfg.rowHeight)    { this._rowHeightSelect.value = String(cfg.rowHeight); }
                if (cfg.colWidth)     { this._colWidthSelect.value = cfg.colWidth; }
                if (cfg.saveBtnLabel) { this._saveBtnLabelInput.value = cfg.saveBtnLabel; }
                if (cfg.headerAlign)  { this._setAlignActive("header", cfg.headerAlign); }
                if (cfg.cellAlign)    { this._setAlignActive("cell",   cfg.cellAlign); }
                if (cfg.titleAlign)   { this._setAlignActive("title",  cfg.titleAlign); }
                if (Array.isArray(cfg.dropdownDimensions)) { this._ddSelected = cfg.dropdownDimensions.slice(); this._renderDropdownDims(); }
                if (cfg.debugMode !== undefined)         { this._debugModeInput.checked = !!cfg.debugMode; }
                if (cfg.emptyDefaultLabel !== undefined) { this._emptyDefaultInput.value = cfg.emptyDefaultLabel; }
                if (cfg.writeHierarchies !== undefined)  { this._writeHierInput.value = cfg.writeHierarchies; }
                if (cfg.noValueMembers !== undefined)    { this._noValueInput.value = cfg.noValueMembers; }
                if (cfg.deleteValue !== undefined)       { this._deleteValueInput.value = cfg.deleteValue; }
                if (cfg.baseCopyMembers !== undefined)   { this._baseCopyInput.value = cfg.baseCopyMembers; }
                if (cfg.zeroStartMembers !== undefined)  { this._zeroStartInput.value = cfg.zeroStartMembers; }
                if (Array.isArray(cfg.lockedAccounts))   { this._lockedSelected = cfg.lockedAccounts.map(String); this._renderAccounts(); }
            } catch(ex) { console.warn("[DropdownTable painel] styleConfig inválido; campos mantidos", ex); }
        }

        // Lista de contas publicada pelo widget a partir do binding (1ª dimensão)
        get availableAccounts() { return JSON.stringify(this._availableAccs); }
        set availableAccounts(v) {
            try {
                var list = typeof v === "string" ? JSON.parse(v || "[]") : v;
                this._availableAccs = Array.isArray(list) ? list : [];
            } catch(ex) { this._availableAccs = []; }
            this._renderAccounts();
        }

        _renderAccounts() {
            var self = this;
            var box = this._accList;
            if (!box) { return; }
            box.innerHTML = "";
            var accs = this._availableAccs.slice();
            // Contas bloqueadas que não estão no binding atual (ex: filtro) continuam visíveis
            this._lockedSelected.forEach(function(id) {
                if (!accs.some(function(a) { return a.id === id; })) { accs.push({ id: id, label: id, parentId: "" }); }
            });
            var norm = function(t) { return String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(); };
            var q = norm(this._accSearch.value).trim();
            var shown = accs.filter(function(a) { return !q || norm(a.label).indexOf(q) !== -1 || norm(a.id).indexOf(q) !== -1; });
            if (accs.length === 0) {
                var empty = document.createElement("div");
                empty.className = "dd-empty";
                empty.textContent = "Vincule dados ao widget (Builder) para listar as contas.";
                box.appendChild(empty);
            } else if (shown.length === 0) {
                var none = document.createElement("div");
                none.className = "dd-empty";
                none.textContent = "Nenhuma conta encontrada.";
                box.appendChild(none);
            }
            shown.forEach(function(a) {
                var label = document.createElement("label");
                label.className = "dd-check";
                var cb = document.createElement("input");
                cb.type = "checkbox";
                cb.checked = self._lockedSelected.indexOf(a.id) !== -1;
                cb.addEventListener("change", function() {
                    var idx = self._lockedSelected.indexOf(a.id);
                    if (cb.checked && idx === -1) { self._lockedSelected.push(a.id); }
                    if (!cb.checked && idx !== -1) { self._lockedSelected.splice(idx, 1); }
                    self._updateAccountCount();
                });
                label.appendChild(cb);
                label.appendChild(document.createTextNode(" " + (a.label || a.id) + " "));
                if (a.label && a.label !== a.id) {
                    var idSpan = document.createElement("span");
                    idSpan.className = "acc-id";
                    idSpan.textContent = "(" + a.id + ")";
                    label.appendChild(idSpan);
                }
                box.appendChild(label);
            });
            this._updateAccountCount();
        }

        _updateAccountCount() {
            var n = this._lockedSelected.length;
            this._accCount.textContent = n === 0 ? "Nenhuma conta bloqueada." : n + (n === 1 ? " conta bloqueada." : " contas bloqueadas.");
        }

        // Lista de dimensões publicada pelo widget a partir do binding
        get availableDimensions() { return JSON.stringify(this._availableDims); }
        set availableDimensions(v) {
            try {
                var list = typeof v === "string" ? JSON.parse(v || "[]") : v;
                this._availableDims = Array.isArray(list) ? list : [];
            } catch(ex) { this._availableDims = []; }
            this._renderDropdownDims();
        }

        _renderDropdownDims() {
            var self = this;
            var box = this._ddDimsContainer;
            if (!box) { return; }
            box.innerHTML = "";
            // dimensions_0 são as linhas (contas) — nunca vira dropdown
            var dims = this._availableDims.filter(function(d) { return d && d.key !== "dimensions_0"; });
            // Dimensões marcadas que ainda não chegaram do binding continuam visíveis
            this._ddSelected.forEach(function(id) {
                if (!dims.some(function(d) { return d.id === id; })) { dims.push({ key: "", id: id, label: id }); }
            });
            if (dims.length === 0) {
                var empty = document.createElement("div");
                empty.className = "dd-empty";
                empty.textContent = "Vincule dados ao widget (Builder) para listar as dimensões.";
                box.appendChild(empty);
                return;
            }
            dims.forEach(function(d) {
                var label = document.createElement("label");
                label.className = "dd-check";
                var cb = document.createElement("input");
                cb.type = "checkbox";
                cb.checked = self._ddSelected.indexOf(d.id) !== -1;
                cb.addEventListener("change", function() {
                    var idx = self._ddSelected.indexOf(d.id);
                    if (cb.checked && idx === -1) { self._ddSelected.push(d.id); }
                    if (!cb.checked && idx !== -1) { self._ddSelected.splice(idx, 1); }
                });
                label.appendChild(cb);
                label.appendChild(document.createTextNode(" " + (d.label || d.id) + (d.label && d.label !== d.id ? " (" + d.id + ")" : "")));
                box.appendChild(label);
            });
        }

        _setAlignActive(group, align) {
            var self = this;
            self._shadowRoot.querySelectorAll(".align-btn[data-group='" + group + "']").forEach(function(b) {
                b.classList.remove("active");
                if (b.getAttribute("data-align") === align) { b.classList.add("active"); }
            });
            if (group === "header") { self._headerAlign = align; }
            else if (group === "cell") { self._cellAlign = align; }
            else { self._titleAlign = align; }
        }
    }

    if (!customElements.get(STYLING_TAG)) {
        customElements.define(STYLING_TAG, DropdownTableStyling);
    }
})();
