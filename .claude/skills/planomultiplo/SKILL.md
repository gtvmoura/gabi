---
name: planomultiplo
description: Orquestra um trabalho com vários agentes de modelos, capacidades e custos diferentes a partir de um direcionamento do usuário. Use quando o usuário digitar /planomultiplo ou pedir para "criar agentes", "usar vários agentes/modelos", "ser o orquestrador" ou "me traga o resultado no final".
argument-hint: "<direcionamento> [modelos/esforço/custo desejados]"
---

# /planomultiplo — orquestração com agentes diferentes

O usuário dá um direcionamento (o que quer) e espera que você seja o **orquestrador**: desenhe a equipe, delegue, confira o que voltou e entregue o resultado final. Direcionamento recebido: `$ARGUMENTS`

Tudo o que o usuário vê (respostas, textos do app, mensagens de commit, relatórios) é em **português do Brasil**.

## 1. Entenda antes de delegar (você mesmo, rápido)

- Leia só o suficiente para escrever briefs bons: estrutura do repositório, os arquivos centrais, o estado atual (prints, `git status`, build). Não faça a investigação pesada: é trabalho de agente.
- Entenda a **ideia por trás** do pedido, não só a frase. Se o pedido vem de uma sugestão de terceiros (ex.: print de conversa), extraia a necessidade real e decida a menor solução que a atende bem.
- Se algo decide o resultado e não dá para inferir (ex.: apagar dados, publicar, gastar além do combinado), pergunte uma vez. Caso contrário, siga com a opção recomendada e diga qual foi.
- Respeite restrições já combinadas no projeto (ex.: perfil que não pode mudar, tudo em pt-BR). Leia `CLAUDE.md`/README se existirem.

## 2. Desenhe a equipe

Antes de lançar, mostre em **uma tabela curta** (papel · modelo · esforço · escopo · por quê) e siga em frente, sem esperar resposta, a menos que o custo seja alto ou o usuário tenha pedido para aprovar.

Escolha por tipo de tarefa, o mais barato que dá conta:

| Tipo de trabalho | Modelo | Observações |
|---|---|---|
| Busca, mapeamento, contagem, leitura de muitos arquivos | `haiku` (agente `Explore`, somente leitura) | barato e rápido; peça relatório com caminhos e linhas |
| Implementação com escopo claro, testes, ajustes de CSS | `sonnet` | padrão para escrever código |
| Decisões de design, arquitetura difícil, revisão crítica, bugs sutis | `opus` ou `fable` | usar onde o julgamento pesa, não em tudo |
| Planejar a abordagem antes de codar | agente `Plan` | só se a mudança for grande |

Se o usuário especificou modelos, esforço (`effort`), orçamento ou capacidades, **siga exatamente isso**. Só defina `effort` quando ele pedir (ou quando este direcionamento disser); do contrário deixe o padrão.

Regras de montagem:
- **Paralelo** quando as tarefas são independentes (vários `Agent` na mesma mensagem). **Em sequência** quando uma depende da saída da outra.
- **Cada arquivo tem um dono.** Dois agentes nunca editam o mesmo arquivo ao mesmo tempo; se precisam, serialize ou divida por arquivo.
- Pesquisa antes de implementação, implementação antes de revisão. Revisor independente: dê o código e o critério, **não a sua conclusão**.
- Lance em segundo plano (padrão) e use o tempo para trabalho que não dependa deles. Não faça polling nem dorme: você é avisado quando terminam.
- Não duplique o trabalho de um agente em andamento.
- Poucos agentes bem briefados valem mais que muitos. Se a tarefa cabe em 3 chamadas, faça você mesmo.

## 3. Escreva briefs que se sustentam sozinhos

Cada agente só conhece o que está no prompt. Inclua sempre:
1. **Objetivo** e a ideia por trás (para quem é, para quê).
2. **Contexto**: arquivos e funções por caminho, o que já existe, decisões já tomadas, o que já foi descartado.
3. **Restrições**: idioma pt-BR em todo texto visível (inclusive `aria-label`), perfis/temas que não podem mudar, sem novas dependências sem motivo, estilo do código existente, não commitar, não mexer em arquivos de outros agentes.
4. **Como verificar**: `npm run build`, servidor de desenvolvimento em porta livre, Playwright com capturas de tela (tablet 1180×820 e celular 390×844), e limpar processos no fim. Scripts e capturas vão para o diretório temporário da sessão, **não** para o repositório.
5. **Formato do relatório**: arquivos alterados, o que foi verificado e o que **não** foi, surpresas.

## 4. Confira você mesmo (não confie só no relatório)

- Rode o build e olhe as capturas de tela de verdade. Compare com o estado anterior quando algo não podia mudar.
- Procure o que o agente admitiu não ter verificado e decida se vale cobrir.
- Se um agente voltou com algo fraco, mande uma correção específica (`SendMessage` ao mesmo agente) em vez de refazer tudo.
- Texto novo em inglês, regressão em outro perfil ou tema, build quebrado: corrija antes de entregar.

## 5. Entregue

- **Commits** na branch da sessão, com mensagem em pt-BR explicando o porquê, e `push`. **Pull request e merge só quando o usuário pedir** (ele costuma pedir depois; publicar muda o que as pessoas veem).
- Envie as **capturas de tela** relevantes ao usuário (`SendUserFile`), com legenda curta: antes/depois quando fizer sentido.
- Relatório final curto, em pt-BR: o que mudou (do ponto de vista de quem usa), como testar, o que ficou de fora ou não foi verificado, decisões que você tomou por ele. Termine com a equipe usada (papel · modelo · custo aproximado em chamadas/tokens quando conhecido) e o próximo passo possível (ex.: "abrir PR e publicar?").
- Limpe: servidores, worktrees temporários, tarefas agendadas.

## Armadilhas

- Delegar o entendimento: "resolva isso" sem contexto gera trabalho genérico.
- Agente de revisão que só recebe a conclusão do autor tende a confirmá-la.
- Relatar sucesso sem ter rodado build/captura. Diga o que foi e o que não foi verificado.
- Gastar modelo caro em busca e contagem; ou modelo barato em decisão de design.
- Vários agentes editando `styles.css` ou o mesmo componente ao mesmo tempo.
