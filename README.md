# Meu dia — app offline do Júlio

Um app só, com botões grandes: **Hoje, Prazos, Trilha de estudos, Postagens, Diário e Finanças**.
Funciona **sem internet**, no celular e no computador. **Sem Muse, sem IA**: os dados ficam
guardados no seu aparelho. Quando você quiser e tiver internet, o botão
“Sincronizar com o Google agora” conversa direto com a sua conta do Google.

## O que já funciona offline, sem configurar nada

- **Hoje** — compromissos de hoje com hora (Google Agenda) e tarefas do dia.
  A tarefa principal tem **data** e pode ter **subtarefas** (exemplo: “Atividades de
  hoje” com a subtarefa “lavar roupa”). Subtarefa ou tarefa concluída fica com a caixa
  marcada, o texto **riscado** e **desce para baixo** das não concluídas.
- **Prazos** — tarefas com data futura e as vencidas (em destaque vermelho), em ordem
  de data, com o resumo das subtarefas pendentes. Dá para marcar ali mesmo.
- **Trilha de estudos** — mostra a matéria do dia (segunda Formação Geral Docente, terça
  Língua Portuguesa e Gramática, quarta Linguística e Análise do Discurso, quinta Literatura
  e Teoria Literária, sexta Ensino de Letras e Discursiva, sábado Concursos Gerais Extra-PND,
  domingo descanso), estudo das 15h às 16h30, e os três blocos de 30 minutos para marcar.
- **Postagens** — lista “a postar” e “postados” para acompanhar. Quem manda é a planilha
  POSTAGENS; aqui é só leitura.
- **Diário** — medicações com um toque para registrar a dose (começa com carbamazepina 06h, 14h e 22h), com possibilidade de acrescentar medicação, retirar e mudar horários, e anotação de sintoma.
- **Finanças** (v.139, tudo no EXTRATO: origem Conta/Cartão/Cheque
  especial; RESUMO e PLANEJ. só leitura, com fórmulas) — entrada/saída
  na conta escolhendo o banco (Itaú, Jota ou Inter; sem opção "sem
  banco"), compra/pagamento de fatura/estorno no cartão e usar/pagar o
  cheque especial, tudo como linha do EXTRATO com a origem certa. A
  guia antiga do cartão não é lida nem escrita. Data é opcional. Tela simples: saldo
  de hoje por banco, vai entrar, Não pagas (valor e quantidade), sobra
  depois dos compromissos, fatura ainda a pagar, limite livre, cheque
  limite/usado/disponível e o extrato completo (conta, cartão e
  cheque, com filtros). Número negativo aparece em vermelho.
- **Fila de espera** — tudo que você lança offline fica numa fila, esperando sincronizar.
- **Backup** — botão “Exportar backup” guarda um arquivo; “Importar backup” traz de volta.

Os itens marcados **EXEMPLO** são só para você ver como fica. Apague quando quiser.

## Como instalar no celular e no computador

O app precisa estar num endereço da internet (hospedagem) para ser instalado.
Um caminho gratuito e simples é o **GitHub Pages**:

1. Crie uma conta no GitHub (se ainda não tiver) e um repositório novo, por exemplo `meu-dia`.
2. Envie estes arquivos para o repositório: `index.html`, `styles.css`, `app.js`, `sw.js`,
   `manifest.webmanifest`, `icon.svg`, `icon-192.png`, `icon-512.png`.
3. No repositório, abra **Settings → Pages**, escolha a branch principal e salve.
4. O GitHub mostra o endereço do app (algo como `https://seu-usuario.github.io/meu-dia/`).
5. Abra esse endereço no celular (Chrome) e toque em **“Instalar app”** ou
   **“Adicionar à tela inicial”**. No computador (Chrome ou Edge), clique no ícone de
   instalar na barra de endereço.

Depois de instalado, o app abre e funciona sem internet. A internet só é necessária
para instalar, atualizar e sincronizar.

> Sem hospedar, dá para abrir o `index.html` direto no computador para testar,
> mas a instalação e o funcionamento offline completo precisam do endereço hospedado.

## Como configurar o Google (para sincronizar)

A sincronização usa a **sua** conta do Google, com a sua autorização. Para isso, o app
precisa de um **Client ID**, que você cria uma vez só no Google Cloud:

1. Entre em <https://console.cloud.google.com/> com a sua conta do Google.
2. Crie um projeto novo (por exemplo, “Meu dia”).
3. Em **APIs e serviços → Biblioteca**, ative a **Google Sheets API**, a **Google Tasks API** e a **Google Calendar API**.
4. Em **APIs e serviços → Tela de consentimento OAuth**, escolha “Externo”, preencha o nome
   do app e o seu e-mail, e adicione o seu próprio e-mail como usuário de teste.
5. Em **APIs e serviços → Credenciais → Criar credenciais → ID do cliente OAuth**,
   escolha **Aplicativo da Web**.
6. Em “Origens JavaScript autorizadas”, coloque o endereço onde o app está hospedado
   (por exemplo, `https://seu-usuario.github.io`).
7. Copie o **Client ID** que aparece.
8. Abra o app, desça até **“Configurar o Google”**, cole o Client ID e salve.

Pronto. Daí em diante, o botão “Sincronizar com o Google agora” pede o login da sua
conta, você autoriza, e o app:

- **envia** a fila: doses e sintomas para a planilha **Diário de sintomas** (a principal),
  lançamentos para a planilha **PLANILHA FINANCEIRA - JULIO CESAR**, tarefas novas **com data e
  subtarefas vinculadas** para a lista **“Minhas tarefas”** do Google Tarefas, marcações
  de tarefa/subtarefa concluída, e compromissos com data e hora para o **Google Agenda**
  (evento de 1 hora no calendário principal) — sempre acrescentando, sem apagar nada.
  Vale a sua regra: **compromisso com hora vai para a Agenda; tarefa sem hora vai para
  o Google Tarefas**;
- **traz** as postagens da planilha **POSTAGENS** (só leitura; a planilha manda), as
  tarefas de “Minhas tarefas” **com data e subtarefas**, e os **compromissos de hoje**
  do Google Agenda, com horário, para a tela Hoje.

Fontes ligadas no app:

| Botão | Fonte |
|---|---|
| Hoje | Google Agenda (compromissos com hora) + Google Tarefas, lista “Minhas tarefas” |
| Prazos | Google Tarefas, lista “Minhas tarefas” (datas) |
| Trilha de estudos | Planilha bloco_estudos_pnd_docencia_letras |
| Postagens | Planilha POSTAGENS (principal, só leitura no app) |
| Diário | Planilha Diário de sintomas (principal) |
| Finanças | PLANILHA FINANCEIRA - JULIO CESAR (EXTRATO, RESUMO, PLANEJ. — 3 guias) |

## Backup: e se o notebook e o celular quebrarem ao mesmo tempo?

- **O backup principal são as planilhas no Google.** Se os dois aparelhos quebrarem,
  você instala o app num aparelho novo, entra com a sua conta, sincroniza, e tudo que
  já estava nas planilhas volta.
- O único risco é o que foi lançado **offline e ainda não sincronizou**: isso fica só
  no aparelho. Por isso, sincronize quando tiver internet.
- Reforço extra: de vez em quando, toque em **“Exportar backup”** e guarde o arquivo
  no seu Google Drive. Se precisar, “Importar backup” restaura tudo num aparelho novo.

## Limites honestos deste protótipo

- É um **protótipo funcional**, não o app final. Ele não tocou em nenhuma planilha real
  para ser construído, e nenhum saldo real foi colocado nele.
- **Finanças (v.139)**: o app lê só EXTRATO/RESUMO/PLANEJ. da PLANILHA
  FINANCEIRA - JULIO CESAR e escreve só no EXTRATO (origem Conta/Cartão/
  Cheque especial), sem tocar em fórmula e sem ler/escrever na guia antiga
  do cartão. Previsto não mexe no saldo de hoje; pagar fatura e pagar o
  cheque são duas pernas ligadas (saída da Conta + entrada Cartão/Cheque),
  sem duplicar. Linha fantasma só com ID/banco, sem histórico nem valor,
  é limpa com conferência; linha com origem/tipo sem histórico/valor
  (danificada) é preservada e avisada em palavras simples, nunca apagada.
  Mesmo ID com conteúdo diferente também é preservado como conflito.
- Marcar tarefa ou subtarefa como feita sincroniza quando ela já existe no Google
  Tarefas. Se ela nunca sincronizou, a marcação fica só no aparelho até a tarefa subir.
- O Google Tarefas guarda **data, sem hora**, nas tarefas — por isso compromisso com
  hora é evento da Agenda, não tarefa. Subtarefa não tem data própria aqui: vale a
  data da tarefa principal.
- Compromisso lançado no app vira evento de **1 hora** na Agenda. Para mudar duração,
  descrição ou convidados, ajuste no próprio Google Agenda.
- Apagar tarefa no app apaga só deste aparelho; não apaga no Google Tarefas.
- A Trilha mostra a regra da semana já combinada; a leitura detalhada da planilha de
  estudos entra numa próxima versão.
- Se você editar a mesma coisa no app offline e na planilha ao mesmo tempo, o
  app não sobrescreve em silêncio: vira conflito preservado para você decidir
  (Manter a planilha / Aplicar o meu). Janela residual honesta: edição manual
  caindo exatamente durante a gravação final, depois da última conferência,
  ainda pode perder para a gravação já em trânsito (a API do Sheets não tem
  escrita condicional completa); nunca duplica nem deixa meia linha.
- Os dados locais ficam no navegador do aparelho. Limpar os dados do navegador apaga
  o que ainda não foi sincronizado nem exportado. Exporte o backup de vez em quando.
- Bancos saíram da tela na v.136. Registros e caches antigos com banco são
  preservados e aparecem rotulados como histórico da planilha anterior;
  pendentes antigos sem carimbo são convertidos quando há equivalente seguro
  ou viram conflito visível — nunca são descartados nem gravados em layout
  errado. Aparelho ainda na versão antiga continua escrevendo na planilha
  antiga até atualizar (fechar e reabrir o app); nada é apagado por isso.

## Próximos passos sugeridos

1. Hospedar os arquivos (GitHub Pages) e instalar no celular e no computador.
2. Criar o Client ID no Google Cloud e colar no app.
3. Testar a sincronização primeiro com um lançamento pequeno e conferir na planilha.
4. Atualizar o app nos dois aparelhos (fechar e reabrir) para os dois
   escreverem na planilha nova; conferir um lançamento pequeno nos dois.

## v.118 (local, aguardando autorização para publicar — 30/12/2026)

Finanças reorganizadas para cuidar de tudo pelo app, com a planilha como
cópia/recuperação: resumo (confirmado x aguardando envio, última
sincronização e último erro), formulário de lançamento (com data;
"Banco de destino" só em transferência; aviso de registro parecido
comparando data/valor/descrição/banco, sem bloquear valor igual),
contas a pagar (adicionar/editar/excluir/pagar sem débito duplicado) e
extrato do banco escolhido logo abaixo. Datas suspeitas (ex.:
10/01/2007) são destacadas, nunca corrigidas sozinhas. Excluir/editar/
mover remove a linha antiga de verdade depois de reivindicar, conferir
a linha inteira, neutralizar e reconferir; conteúdo manual divergente
vira conflito preservado e não é removido. Linhas antigas marcadas
Excluído/Substituído aparecem na tela e só saem com backup baixado +
confirmação. Testes: testes-sync/testes-v118.js (30) + regressão
completa simulada, sem tocar na planilha real. Backup da v.117 e plano
de volta em ~/workspace/app-offline-julio-backup-v117-30dez/.

## v.119 (30/12/2026) — Finanças no celular + sincronização

- Layout de Finanças refeito para celular: cada lançamento/conta é um cartão
  com texto em cima (quebrando linha) e ações embaixo; **Pagar** grande ao
  lado de **Ação ▾**, sem corte e sem rolagem lateral.
- Alertas e limite: o app guarda o valor anterior conhecido ao lançar; se a
  planilha mudou depois (edição manual ou outro aparelho), não sobrescreve —
  vira conflito preservado para decisão (Manter a planilha / Aplicar o meu).
- Reivindicação com relógio impossível (futuro distante) também vira
  conflito, em vez de esperar para sempre ou confiar no relógio do aparelho.
- Testes: suíte completa 186/186 em cópia isolada com dados fictícios
  (`testes-sync/`, incluindo `testes-v119.js`). Sem navegador headless na
  máquina: layout conferido por CSS/DOM, não por screenshot; celular real e
  dois aparelhos físicos seguem sem validação.
- Backup da v.118 e plano de volta em
  `~/workspace/app-offline-julio-backup-v118-30dez/`.

## v.120 (30/12/2026) — "Remover de verdade" das linhas antigas

- Correção do relato das 21:29 (baixava o backup e não apagava a linha
  antiga do aluguel): a localização da linha não exige mais data/situação
  idênticas às mostradas (descrição + valor + banco, tolerando formato de
  data); retorno "não achei" não é mais sucesso silencioso na fila; após o
  OK a linha sai da lista na hora, aparece como pendente e a sincronização
  roda já — inclusive se outra já estava em andamento (o pedido não é mais
  descartado). Duas linhas iguais viram conflito visível, nenhuma removida.
- Testes: suíte completa 195/195 em cópia isolada com dados fictícios
  (`testes-sync/`, incluindo `testes-v120.js` com o caso do print de ponta
  a ponta). Celular real segue sem validação — confirmação em uso é do Júlio.
- Backup da v.119 e plano de volta em
  `~/workspace/app-offline-julio-backup-v119-30dez/`.

## v.136 (31/12/2026) — Planilha nova, sem bancos

- Finanças apontam para a **PLANILHA FINANCEIRA - JULIO CESAR**: EXTRATO
  (dados da linha 9, entrada positiva em C / saída positiva em D, situação
  Previsto/Realizado, ID em G), CARTÃO DE CRÉDITO (movimentos da linha 13,
  valor com sinal: compra positiva, pagamento/estorno negativos), CHEQUE ESP,
  PLANEJ. (leitura) e RESUMO (leitura). Leitura atômica: se qualquer guia
  falhar ou vier em layout diferente, mantém a última leitura boa e avisa.
- Saíram da UI: seletores/filtros de banco, saldos e extratos por banco,
  adicionar/retirar banco, mover para banco e transferência entre bancos.
  Novos lançamentos não escolhem banco. Histórico antigo com banco continua
  legível e preservado, rotulado como da planilha anterior.
- Migração segura: operações novas levam carimbo de planilha/layout.
  Pendente antigo sem carimbo com equivalente seguro é convertido
  (lançamento, conta prevista, compra, transferência vira saída+entrada do
  mesmo valor); sem equivalente (ex.: pagamento/estorno antigo ambíguo,
  editar/excluir sem ID, mover para banco) vira conflito visível preservando
  o item — "Manter a planilha" e "Aplicar o meu" descartam só o pedido.
- Editar é na mesma linha e com o mesmo ID; excluir limpa a linha (sem
  "Excluído"/"Substituído", sem apagar a fórmula do saldo). Linha de abertura
  do cartão não é editada/excluída sem ordem expressa. Reivindicação
  temporária na coluna do ID durante a gravação, removida ao final.
- Testes: suíte completa em `testes-sync/` (27 arquivos, dados fictícios,
  guard barrando os IDs reais antigo e novo) + 10 rodadas isoladas fictícias
  em `testes-sync/testes-10-rodadas-v136.js` (10/10). Nenhum registro de
  teste nas planilhas reais. Celular real e dois aparelhos físicos seguem
  sem validação — confirmação em uso é do Júlio.
- Backup da v.135 e plano de volta em
  `~/workspace/app-offline-julio-backup-v135-31dez-troca-planilha/`.

## v.139 (31/12/2026) — Estrutura final de 3 guias

- É a v.138 ajustada, publicada como v.139 para o cache atualizar.
- Só EXTRATO, RESUMO e PLANEJ.; cartão e cheque são origem no EXTRATO.
  Conta exige Itaú/Jota/Inter; cartão/cheque sem banco; data opcional;
  só "Não pagas"; últimos 4 lançamentos com origem e banco quando houver.
- Pagar fatura/cheque: duas pernas ligadas, idempotentes por ID.
- Pendentes v.136–v.138 convertidos com segurança ou conflito visível.
- Testes fictícios isolados: `testes-sync/testes-v139.js`, 5 verificações
  completas, 76 passaram e 0 falharam, incluindo 5 fantasmas limpos sem
  apagar lançamento, cheque disponível R$ 1,99 e o incidente do resíduo
  I/J preservado. Confirmação no celular segue pendente.

## v.140 (31/12/2026) — Notificações enxutas + Planejamento fora da tela

- Pedido do Júlio (31/12 21h06): "retira essa notificação das cinco
  linhas. Melhor me da a opçao de apgar essas notificações. Tira o
  planejamento do app". O bloco era o topo de toda tela: dois
  parágrafos empilhados (fila/pendentes + última sincronização + erro
  inteiro), cerca de cinco linhas no celular.
- Agora é uma linha curta (ex.: "✓ Em dia · última sincronização
  31/12 21:00" ou "⚠ 1 item aguardando sincronização") com botão
  **Apagar notificações**. Apagar limpa só o aviso da tela: não apaga
  dados, lançamentos, pendentes da fila nem o erro guardado. Com
  pendente/conflito/duplicação/erro ainda ativo, fica só a linha
  curta indicando; aviso novo (contagem ou erro diferente) volta a
  aparecer. Em Finanças, as linhas de aviso também ficaram curtas e
  respeitam o apagar (erro ativo continua indicado em uma linha).
- Planejamento financeiro saiu da tela (cartão em Finanças e aba
  PLANEJ. na vista Planilhas). A guia PLANEJ. da planilha continua
  intacta e continua sendo lida na sincronização só para conferência
  interna de fatura/cheque; nenhum dado ou fórmula foi tocado.
  "EM PLANEJAMENTO" das Postagens (temas) não é planejamento
  financeiro e continua como estava.
- Testes fictícios isolados: `testes-sync/testes-v140.js` 17/17
  (notificação enxuta, apagar sem tocar dados/pendentes, erro ativo
  indicado, planejamento ausente) + regressão `testes-v139.js`
  75/76 — a única falha é o teste que procurava o texto "v.139" na
  tela. Nenhuma escrita na planilha real. Confirmação no celular
  segue pendente.
- Backup da v.139 e plano de volta em
  `~/workspace/app-offline-julio-backup-v139-31dez-antes-v140/`.

## v.141 (31/12/2026) — Finanças em branco para testar

- Decisão do Júlio (21h11): deixar as finanças em branco para testar,
  com backup antes de zerar a planilha (etapa separada).
- App sincroniza com a planilha em branco sem ressuscitar lançamento
  antigo: pendente criado antes de ver o branco vira conflito visível
  e preservado ("Manter a planilha" mantém o branco; "Aplicar o meu"
  lança o item). Nada é apagado em silêncio.
- Tela zerada: saldo, Não pagas, fatura e cheque em zero; últimos
  lançamentos vazios. Lançamento novo, criado depois da leitura em
  branco, grava normalmente uma vez.
- Testes: `testes-sync/testes-v139.js` cenário 16 nas 5 verificações
  (81 passaram, 0 falharam), incluindo pendente antigo em conflito.

## v.143 (01/01/2027) — Bloco "Últimos 4 lançamentos" fora da tela

- Pedido do Júlio (01/01/2027 00h42): "Me enganei quando pedi esse
  bloco de 4 novos lançamentos. Pode tira-los".
- Saiu só o bloco da tela de Finanças. Nenhum lançamento foi apagado
  e a planilha não foi tocada: o extrato completo (conta, cartão e
  cheque, com filtros), os pendentes em "Esperando internet" e a
  sincronização seguem exatamente como na v.142.
- Testes fictícios isolados: `testes-sync/testes-v143.js` (bloco
  ausente, extrato completo e pendentes presentes, fila intacta) +
  regressão das suítes recentes. Nenhuma escrita na planilha real.
  Confirmação no celular segue pendente.
- Backup da v.142 e plano de volta em
  `~/workspace/app-offline-julio-backup-v142-01jan-antes-v143/`.

## v.145 (01/01/2027) — Finanças limpa (prints das 04h28)

- Pedido do Júlio com prints: limite livre de R$ 25 "não existe",
  Novo lançamento confuso, Situação/Data, extrato com transferências
  e IOF, texto longo e filtros circulados.
- Sem limite de cartão cadastrado (linha Limite no EXTRATO), a tela
  diz "limite não cadastrado" e mostra só fatura/dívida reais — limite
  livre nunca aparece como dinheiro disponível. Excluir o limite pela
  Ação na própria caixa sincroniza (sai da planilha) e não ressuscita;
  excluir transação some da tela na hora e sai da planilha na fila.
- Novo lançamento limpo: um Tipo em lista suspensa (saída, entrada,
  Pix entre minhas contas, compra no cartão, pagamento de fatura,
  estorno, usar/pagar cheque). Sem "Onde lançar" e sem "Banco de
  destino"; Banco só quando a origem é conta. Pix abre formulário
  próprio enxuto: Transferência Itaú→Jota, Jota→Itaú, Inter→Jota,
  Jota→Inter, Itaú→Inter ou Inter→Itaú + valor.
- Caixa de seleção ao lado de cada transação: vazia = não ocorreu,
  data em branco; ticada = "✓ descrição - Pago em DD/MM/AAAA".
  Ticar/desticar sincroniza situação Previsto/Realizado e a data na
  mesma linha da planilha, sem duplicar; perna ligada (fatura,
  cheque, Pix) acompanha.
- Ação na própria transação (sem bloco separado), botão Sincronizar
  visível em Finanças, extrato único com os 10 últimos (conta,
  cartão, cheque, transferências, IOF), fechado e guardado como
  fechado, sem filtros e sem textos longos repetidos.
- Testes fictícios isolados: `testes-sync/testes-v145.js`, 10
  rodadas, 100 passaram e 0 falharam. Nenhuma escrita na planilha
  real. Celular real segue sem validação — confirmação em uso é
  do Júlio (fechar e reabrir até mostrar v.145).

## v.146 (01/01/2027) — Um Sincronizar só

- Pedido do Júlio com print do Novo lançamento (Data circulada):
  "Retira um botão Sincronizar" e "Ja tem a Caixa de seleção".
- Saiu o botão grande ⟳ Sincronizar da tela de Finanças; fica só o
  ⟳ Sincronizar do menu, visível em todas as telas. A sincronização
  automática (abertura, internet voltou, a cada minuto, pós-ação)
  continua intacta, e o botão de Guardar e sincronizar segue no fim.
- Caixa de seleção sem mexer: vazia = não ocorreu, ticada = pago
  com data, sincronizando na mesma linha da planilha.
- Campo Data do Novo lançamento virou "Data (opcional)", sem
  cobrança: em branco, já aconteceu entra hoje; ainda não fica sem
  data até ticar a caixinha. Nenhum lançamento apagado.
- Testes fictícios isolados: `testes-sync/testes-v146.js`, 7
  passaram e 0 falharam. Nenhuma escrita na planilha real.
  Confirmação no celular é do Júlio (fechar e reabrir até v.146).

## v.147 (01/01/2027) — Sem Situação, Movimentação recente

- Pedido do Júlio com print do Extrato quebrado palavra por
  palavra em coluna estreita: "Situação: retira; Visualização do
  extrato ta horrível! Transforma extrato em movimentação recente
  (no máximo as quatro mais recentes); o desnecessário enxuga".
- Campo Situação saiu do Novo lançamento. Quem diz se ocorreu é a
  caixa de seleção na transação. Lançamento novo nasce coerente
  com a Data opcional: sem data, hoje ou passada entra já ocorrido
  (caixa ticada); data futura entra ainda não (caixa vazia, data
  guardada como previsão). Pagamento de fatura e estorno já
  aconteceram. Ticar/desticar, edição, Pix, cartão/cheque,
  pendentes e sincronização seguem como estavam.
- Extrato virou "Movimentação recente — 4 mais recentes" nas
  Finanças e nas Planilhas: no máximo 4, fechado continua fechado
  (mesma chave guardada). Cada transação é um cartão largo:
  caixa ao lado da descrição em linha larga, detalhe (Pago/
  Recebido ou Ainda não + data + banco/origem) e valor na linha
  de baixo, Ação embaixo em largura toda. Sem texto espremido
  palavra por palavra e sem rolagem lateral no celular.
- Enxuto: saiu a caixa oculta de limite do cheque e a área vazia
  de históricas; ajuda da Data ficou curta. Um ⟳ Sincronizar só,
  o do menu. Nenhum lançamento apagado, planilha não tocada.
- Testes fictícios isolados: `testes-sync/testes-v147.js`, 20
  passaram e 0 falharam; regressão do núcleo de sincronização
  v139 (80/81) e v142 (52/54), falhas só de versão antiga.
  Nenhuma escrita na planilha real, nenhum backup novo.
  Confirmação no celular é do Júlio (fechar e reabrir até v.147).

## v.148 (01/01/2027) — Extrato só com não pagas, ticou some

- Escolha do Júlio em 01/01/2027: "Extrato só com não pagas,
  ticou some". O nome volta a ser Extrato ("🧾 Extrato — só não
  pagas") nas Finanças e nas Planilhas, no lugar de Movimentação
  recente.
- A lista mostra só o que ainda não foi dado baixa (situação
  Previsto/não ocorrido, caixa vazia): sem teto de 4 e sem corte
  por data — mesmo lançado no dia, sem baixa ele fica; vencido e
  sem data também ficam. Entrada prevista e compra/cheque ainda
  não ocorridos entram; linhas-parâmetro Limite/Fatura ficam
  fora. Realizado não aparece.
- Ticou: dá baixa na mesma linha da planilha (situação Realizado
  com a data do pagamento), o item some da lista na hora e o
  lançamento continua na planilha e no resumo — nada é apagado.
  Tique errado se desfaz na planilha, voltando a situação para
  Previsto: na sincronização ele reaparece no Extrato. A ajuda
  dentro do bloco diz isso em uma frase.
- Layout legível da v.147 mantido: cartão largo, descrição sem
  quebrar palavra por palavra, valor grande, Ação embaixo em
  largura toda, fechado continua fechado (mesma chave), um
  ⟳ Sincronizar só (o do menu), Situação fora do formulário e
  Data opcional. Planilha de finanças e guias EXTRATO/RESUMO/
  PLANEJ. sem mudança; nenhum lançamento real tocado.
- Testes fictícios isolados: `testes-sync/testes-v148.js`, 22
  passaram e 0 falharam. Nenhuma escrita na planilha real, nenhum
  backup de teste criado. Confirmação no celular é do Júlio
  (fechar e reabrir até v.148).

## v.149 (01/01/2027) — Seis sugestões aprovadas

- **Desfazer tique**: ticou no Extrato, some e aparece "Pago.
  Desfazer" por 8 segundos (entrada: "Recebido. Desfazer").
  Desfazer volta Previsto na mesma linha, com a data original:
  cancela a pendência se ainda não enviou; se já enviou ou está
  enviando, enfileira o contrário na mesma linha, sem duplicar.
  Erro avisa e preserva a baixa guardada.
- **Saldo e sobra sempre no topo de Finanças**: cartão pequeno
  fixo com saldo hoje, Não pagas e sobra (mesmos números do
  RESUMO), negativo em vermelho com sinal, resto embaixo, sem
  duplicar o bloco grande.
- **Último banco lembrado**: Novo lançamento abre com o último
  banco usado, guardado no aparelho; trocar já guarda. Primeira
  vez sem histórico: só a maioria comprovada do extrato lido
  (mais da metade, pelo menos 3), senão não inventa banco.
- **Aviso de duplicado**: igual em descrição (normalizada só
  para comparar) e valor, entre pendentes, extrato da planilha
  e lançamentos do aparelho, pergunta "já tem um igual, é outro
  mesmo?" mostrando o igual; confirmar grava, cancelar não.
- **Última sincronização no topo**: sempre visível, letra
  pequena; a hora só anda após sincronização confirmada (fila
  vazia, sem falha), com pendentes/falha ao lado.
- **Botão grande de lançar** na tela inicial: um toque abre o
  Novo lançamento em Finanças, sem perder texto digitado.
- Extrato só não pagas, ticou some, continua como na v.148.
  Testes fictícios isolados: `testes-sync/testes-v149.js`, 29
  passaram e 0 falharam. Nenhuma escrita na planilha real,
  nenhum backup de teste criado. Confirmação no celular é do
  Júlio (fechar e reabrir até v.149, sem limpar dados do site).
