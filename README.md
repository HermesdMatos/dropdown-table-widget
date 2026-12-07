# Dropdown Table Widget (SAP Analytics Cloud)

Custom widget de planejamento: tabela com medidas editáveis e dimensões escolhidas por **lista suspensa por linha**, como a validação de dados do Excel, sem precisar abrir hierarquias.

| Arquivo | Papel |
|---|---|
| `src/widget/` | Código do widget, em partes por assunto (**edite aqui**) |
| `dropdown-table-widget-v2.js` | Widget (tag `dropdowntable-widget`), **gerado** a partir de `src/widget/` por `npm run build` — é o arquivo que vai para o SAC |
| `style-panel.js` | Painel de estilo/configuração (tag `dropdowntable-styling`) |
| `dropdowntable.json` | Contribution de **produção** |
| `dropdowntable-dev.json` | Contribution **DEV** (id `dropdowntable_dev`, tags `-dev`), gerado por script |
| `tools/` | Scripts de release (geram URLs e hashes de integridade) |
| `test/` | Testes no navegador com mocks do SAC |

## Configuração no SAC (sem script para as dimensões)

1. **Builder → myDataBinding**: linhas = Conta + dimensões de dropdown (podem ficar no nó pai); medidas editáveis.
2. **Builder → valuesBinding** *(substitui a antiga tabela espelho)*: Conta (1ª dimensão) + dimensões de dropdown **no nível folha** + uma medida. O widget casa as dimensões pelo ID e usa, por conta, a combinação de maior valor como "valor gravado".
3. **Builder → childrenBinding** *(opções da lista)*: as dimensões de dropdown com seus membros-filho, sem medidas. Se ficar vazio, o widget tenta `getMembers()` da DataSource e depois os membros vistos no `valuesBinding`.
4. **Dropdowns**: sem configuração, toda dimensão depois da conta vira lista. Para escolher só algumas, use **Painel de estilo → Dropdowns** → Aplicar. As funções de script antigas (`setDropdownDimensions`, `setRowValues`, `setDropdownOptions`) foram removidas na v2.17.0.
5. **Modo diagnóstico** (mesmo painel): registra no console do navegador (F12) os bindings, o resultado do `getMembers()` e o `pendingChanges`.

### Único script necessário: salvar

O `setUserInput` só existe no planejamento de uma **Tabela** (a API de custom widget não grava), então a chamada de gravação continua na story. Toda a regra fica no widget e é configurada no **painel → Gravação**:

- **Hierarquias** da tabela de gravação, uma por linha: `PERIODICIDADE=Periodos_H1`
- **Membros que não recebem valor**: vazio por padrão (desde a v2.16.0). Preenchido (ex: `RESPONSABILIDADE=CLIENTE`), todas as medidas da linha travam mostrando 0 e gravam 0, inclusive as que estavam vazias. Compara pelo ID e pela descrição do membro
- **Membros que começam com 0**: padrão `RESPONSABILIDADE=CLIENTE`. Ao escolher o membro, todas as medidas da linha vão para 0 e **continuam editáveis**; o que for digitado é gravado. Trocar outra dimensão com o membro já escolhido não zera de novo. Vazio = o membro move/copia os valores como SAPORE
- **Liberação e base NÃO APLICÁVEL**: padrão `RESPONSABILIDADE=SAPORE;CLIENTE` (campo vazio = regra desligada). Ver a regra abaixo.

> **Atualizando uma story da v2.15.0:** o painel salvo continua com `RESPONSABILIDADE=CLIENTE` em "Membros que gravam 0". Para liberar o CLIENTE, **apague esse campo** e clique em **Aplicar** (o novo campo "Membros que começam com 0" já vem com `RESPONSABILIDADE=CLIENTE` mesmo em stories antigas). Em "Liberação", pode deixar `RESPONSABILIDADE=SAPORE;CLIENTE` (o que vale é a dimensão).

### Contas bloqueadas (painel)

**Painel → Contas bloqueadas** lista as contas do binding com busca e checkbox. Nas contas marcadas, as **medidas ficam travadas** mostrando o valor atual; os **dropdowns continuam editáveis** (trocar a combinação ainda move os valores). Bloquear um grupo **não** bloqueia as subcontas: cada conta é marcada individualmente. Contas marcadas que não aparecem no binding atual (ex: por filtro) continuam na lista.
- **Valor para apagar**: `0` (padrão). Usado no endereço antigo quando a combinação muda, em células apagadas e nos membros acima. O `setUserInput` recusa vazio ("Preenchimento obrigatório"); para null de verdade seria preciso uma Data Action que apague os zeros depois do save.

### Regras de negócio aplicadas pelo widget

- **Base NÃO APLICÁVEL (valores pré-definidos)**: uma Data Action grava, por cliente, valores na combinação com todas as dimensões em NÃO APLICÁVEL. A conta abre mostrando esses valores **travados**, e as demais dimensões só liberam depois da Responsabilidade.
  - **SAPORE** libera as medidas com os valores da base (editáveis) e, ao salvar, **copia** esses valores para a combinação escolhida.
  - **CLIENTE** libera as medidas com **0** (o ideal para responsabilidade do cliente), mas o campo fica aberto para edição. Regra do campo "Membros que começam com 0".
  - Um membro listado em "Membros que gravam 0" grava 0 e trava (era o comportamento do CLIENTE até a v2.15.0).
  - A **base nunca é gravada**: nem zerada, nem sobrescrita.
  - Voltar a Responsabilidade para NÃO APLICÁVEL zera a combinação anterior e mostra a base de novo.
  - Depois de salvo, a tabela mostra a combinação real; a base não conta para o alerta ⚠.
- **Tudo NÃO APLICÁVEL** (regra acima desligada): com as dimensões de dropdown todas em NÃO APLICÁVEL (ou sem valor), as medidas ficam bloqueadas — escolha as dimensões antes de informar valores.
- **Membro sem valor** (configurado em "Membros que gravam 0"): medidas travadas mostrando 0; grava 0.
- **Conta bloqueada** (painel → Contas bloqueadas): medidas travadas mostrando o valor atual; dropdowns livres.
- **Troca de dimensão** move só as medidas com valor (zera a combinação antiga). Linha sem valor nenhum só registra a escolha.
- **Gravação que falha** (`setWriteResult(i, false)`) continua pendente e destacada em vermelho após `clearPendingChanges()`.
- **Troca de contexto** (ex: cliente) com alterações não salvas: aviso no topo do widget e evento `onPendingChangesDiscarded`.
- **Conta com mais de uma combinação gravada** (valor ≠ 0): alerta ⚠ ao lado da conta; a tabela mostra a de maior valor.
- **Subgrupo de netos** (ex: FINANCEIRO > MÁQUINA DE CARTÃO > máquinas): uma linha só, com dropdown dos filhos na coluna da conta. Mostra por padrão o filho já escolhido, que também fica no topo da lista; trocar só muda a visualização (nada é movido). Mais de um filho escolhido: alerta ⚠. Com a regra de liberação, "escolhido" é o filho com combinação real gravada (responsabilidade, período… definidos) — o preço da base NÃO APLICÁVEL não conta; sem a regra, é o filho com valor ≠ 0.
- **Salvar** dispara `onSaveRequested` uma vez por clique; cliques repetidos são ignorados até o script chamar `clearPendingChanges()` (ou por 10s).
- **`pendingChanges`** é só de saída: o widget publica, mas não reaplica o valor salvo na story (evita reenviar alterações de outra sessão).
- **Desempate** entre combinações com 0: prefere a salva por último nesta sessão (ao recarregar a story, a Data Action de limpeza da SAPORE apaga as combinações SAPORE zeradas; ver a seção 15 da documentação).

O widget também converte o número pt-BR, resolve o ID da medida, remove duplicatas e descarta endereços incompletos. No evento `onSaveRequested`:

```javascript
Application.showBusyIndicator("Salvando os dados");
var n = dropdowntable_1.getWriteCount();
var skipped = dropdowntable_1.getWriteSkippedCount();
if (n === 0) {
    Application.hideBusyIndicator();
    Application.showMessage(ApplicationMessageType.Info, "Nenhuma alteração pendente.");
    return;
}
var hasError = false;
for (var i = 0; i < n; i++) {
    var sel = {};
    for (var d = 0; d < dropdowntable_1.getWriteDimensionCount(i); d++) {
        sel[dropdowntable_1.getWriteDimensionId(i, d)] = dropdowntable_1.getWriteMemberId(i, d);
    }
    sel["@MeasureDimension"] = dropdowntable_1.getWriteMeasureId(i);
    var ok = Table_1.getPlanning().setUserInput(sel, dropdowntable_1.getWriteValue(i));
    dropdowntable_1.setWriteResult(i, ok);
    if (!ok) { hasError = true; }
}
Table_1.getPlanning().submitData();
dropdowntable_1.clearPendingChanges();   // mantém pendentes só as que falharam
Application.hideBusyIndicator();
if (hasError) {
    Application.showMessage(ApplicationMessageType.Warning, "Algumas alterações não foram gravadas — as linhas destacadas continuam pendentes.");
} else if (skipped > 0) {
    Application.showMessage(ApplicationMessageType.Warning, "Salvo. " + skipped.toString() + " alteração(ões) sem todas as dimensões ficaram de fora.");
} else {
    Application.showMessage(ApplicationMessageType.Success, "Alterações salvas com sucesso.");
}
```

Com o **modo diagnóstico** ligado, o console mostra a lista montada (`[DropdownTable] Gravação`) e o que foi descartado.

### Adicionar e excluir membros

`createMembers`/`deleteMembers` só existem no objeto de planejamento do modelo (script da story). As regras ficam no widget:

- **Adicionar**: ID, descrição e grupo em maiúsculas; ID obrigatório, sem espaços/acentos e sem duplicidade; campo **Grupo** com a lista dos grupos existentes (aceita digitar um pai novo, com aviso). Erros aparecem no próprio diálogo.
- **Excluir**: diálogo de confirmação. **Bloqueado** se a conta tem valores lançados no cliente atual ou se é um grupo com subcontas — a exclusão remove a conta do modelo para todos os clientes.

```javascript
// onAddMemberRequested
var ok = MODEL_CAP_DESPESAS.createMembers("DESCRICAO_DA_CONTA", {
    id: dropdowntable_1.getNewMemberId(),
    description: dropdowntable_1.getNewMemberDescription(),
    hierarchies: {Hierarquia_DESC_CONTA: {parentId: dropdowntable_1.getNewMemberParentId()}}
});
dropdowntable_1.setMemberResult(ok);
if (ok) { Application.refreshData(); }
```

```javascript
// onDeleteMemberRequested
var ok = MODEL_CAP_DESPESAS.deleteMembers("DESCRICAO_DA_CONTA", dropdowntable_1.getDeleteMemberId());
dropdowntable_1.setMemberResult(ok);
if (ok) { Application.refreshData(); }
```

## Visual

Padrão **SAP Horizon (Fiori), densidade compacta**: fonte 72, cabeçalho branco, linhas de 32px, números à direita, select/input/popover/diálogo no estilo Fiori. As cores, a fonte e a altura continuam editáveis no **painel de estilo**. Stories que já tinham cores salvas (ex: cabeçalho azul) continuam com elas até clicar em **Restaurar padrão SAP Horizon** → **Aplicar**.

## Desenvolvimento

O widget é editado em `src/widget/` e montado num arquivo só (o SAC exige um `.js`):

| Parte (`src/widget/`) | Conteúdo |
|---|---|
| `00-abertura`, `01-tag`, `99-fechamento` | Cabeçalho, IIFE e tag do custom element |
| `02-template`, `03-css-vars` | CSS + HTML do template e variáveis CSS do `styleConfig` |
| `10-classe-base` | Construtor, overlay de carregamento, ciclo de vida do SAC |
| `11-binding` | Leitura dos bindings |
| `12-dropdowns-opcoes` | Opções dos dropdowns, membro padrão, `getMembers`, diagnóstico |
| `13-propriedades` | Propriedades do SAC e `applyStyleConfig` |
| `14-gravacao` | Lista de gravação (`_buildWriteList`, `getWrite*`) |
| `15-regras-liberacao` | Base NÃO APLICÁVEL, liberação, CLIENTE, bloqueios |
| `16-metodos-publicos` | Métodos chamados pelos scripts da story |
| `17-selecao-celulas` | Seleção de células e teclado |
| `18-menu-e-modais` | Menu de contexto, adicionar e excluir membro |
| `19-salvar-e-estilos` | Botão Salvar e estilos dinâmicos |
| `20-render` | `_render` e as funções de linha/célula |
| `21-celula-dropdown` | Célula de dropdown (abrir, buscar, fechar) |
| `22-troca-valor` | Troca de valor no dropdown (`_selectValue`, movimentação) |
| `90-registro` | `customElements.define` |

As linhas terminadas em `// build:remove-line` só existem para cada parte ser JavaScript válido sozinha; o build as descarta.

```bash
npm run build       # monta dropdown-table-widget-v2.js a partir de src/widget/ (rode antes de testar e commitar)
npm test            # roda o harness num Chrome/Edge headless (CHROME_PATH para outro navegador)
npm run lint        # ESLint só com regras de erro (variável não declarada, chave duplicada...)
node tools/build-docs.js   # gera docs/DOCUMENTACAO.pdf e .docx a partir do .md (fonte única)
node test/server.js # mesmos testes no navegador, com a tabela visível
```
- O **GitHub Actions** (`.github/workflows/tests.yml`) confere se `dropdown-table-widget-v2.js` está em dia com `src/widget/` (`node tools/build-widget.js --check`) e roda o ESLint e o `npm test` a cada push e pull request. Rode `npm test` antes de criar a tag de versão.
- `http://127.0.0.1:5180/` roda os testes automáticos (modo explícito, getMembers, legado, save sem reenvio, regras de negócio, netos, regressões da revisão).
- `http://127.0.0.1:5180/coexist.html` carrega PROD (branch `main`) + DEV na mesma página.

## Publicar no DEV (testar no SAC sem afetar produção)

1. Commit das alterações → `node tools/release-dev.js` → commit do `dropdowntable-dev.json` → `git push`.
2. `node tools/release-dev.js --check` confere no jsDelivr se as URLs respondem e se os hashes batem.
3. No SAC: importar `dropdowntable-dev.json` (atualiza o widget DEV). Use uma **cópia da story**.

## Promover para produção

### Primeira vez: tirar a produção do GitHub Pages (antes de qualquer merge)

Hoje o JSON de produção aponta para o GitHub Pages, que publica a `main`, com um hash fixo. Um merge na `main` troca o arquivo publicado, o hash deixa de bater e o widget de produção **quebra** até o JSON ser reimportado. Para migrar sem risco:

1. `git tag v2.11.25 8c220ad && git push origin v2.11.25` (versão que está em produção)
2. Na `main`: `node tools/release-prod.js v2.11.25 --check` → commit do `dropdowntable.json`
3. No SAC: importar esse `dropdowntable.json`. O código é o mesmo, só muda a origem para jsDelivr fixada no tag.

A partir daí, merges na `main` não afetam a produção.

### Cada versão

1. Pull Request da branch → merge na `main`.
2. `git tag vX.Y.Z && git push origin vX.Y.Z`
3. `node tools/release-prod.js vX.Y.Z --check` → commit do `dropdowntable.json` na `main` (jsDelivr), **ou** `node tools/release-sac.js vX.Y.Z` → JSON + zip em `releases/sac/` para hospedar no próprio SAC (Criar widget a partir de arquivo). Commitar o par gerado: é o rollback da versão.
4. No SAC: importar `dropdowntable.json` e validar a story de produção.
5. **Rollback**: reimportar o JSON + zip da versão anterior em `releases/sac/` (hospedado no SAC) ou o `dropdowntable.json` da tag anterior (jsDelivr, ex: `git show v2.11.25:dropdowntable.json`). As URLs ficam fixas no tag, então a versão antiga continua publicada.
