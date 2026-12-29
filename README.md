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
- **Finanças** — lançar entrada, saída e transferência entre **Itaú (laranja), Inter (azul) e
  PicPay (verde)**. O Jota não existe neste app. Número negativo aparece em vermelho.
  Os saldos começam em zero: nenhum saldo real foi inventado.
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
  lançamentos para a planilha **Finanças — mês a mês**, tarefas novas **com data e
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
| Finanças | Planilha Finanças — mês a mês |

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
- **Antes do primeiro uso real nas Finanças**, confira com calma as colunas da guia
  guia do mês da planilha Finanças — mês a mês: o app acrescenta linhas no formato
  data, banco, histórico, valor. Se a sua guia tiver outra ordem de colunas,
  ajuste no `app.js` (trecho marcado com “ATENÇÃO”) ou peça ajuda antes de sincronizar.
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
- Se você editar a mesma coisa no app offline e na planilha ao mesmo tempo, vale a
  planilha, que é a principal. O app acrescenta linhas novas; ele não apaga nem
  sobrescreve o que está nas planilhas.
- Os dados locais ficam no navegador do aparelho. Limpar os dados do navegador apaga
  o que ainda não foi sincronizado nem exportado. Exporte o backup de vez em quando.
- O Jota foi retirado **deste app**. Na planilha real, nada foi apagado ainda:
  isso é uma decisão separada, para fazer com confirmação e com calma.

## Próximos passos sugeridos

1. Hospedar os arquivos (GitHub Pages) e instalar no celular e no computador.
2. Criar o Client ID no Google Cloud e colar no app.
3. Testar a sincronização primeiro com um lançamento pequeno e conferir na planilha.
4. Decidir, com calma e confirmação, o que fazer com o Jota na planilha real e nos
   espaços antigos (deixar parados sem sincronização ou aposentar).
