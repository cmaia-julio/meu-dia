"use strict";
/* Meu dia — app offline do Júlio.
   Sem Muse, sem IA. Os dados ficam neste aparelho (localStorage).
   Quando há internet e o Client ID do Google está configurado,
   o botão "Sincronizar" conversa com o Google Tarefas e as planilhas.
   As planilhas são as principais; o app nunca apaga nada nelas. */

const FONTES = {
  trilha: "1O6NmNcttTO3pVarEmJ_mZWt1RH854byvkx7hb8VbOr8",     // bloco_estudos_pnd_docencia_letras
  postagens: "1UF-ZPw2aOOMcKv9OmU-7zYgRIDy80R6XobI3pdTK70Q",  // POSTAGENS (principal, só leitura aqui)
  diario: "1XQnsZiDHmBiDliGMkBs_rgfTagEhCSdgU4OB0eFqBek",     // Controle de medicação (principal das doses)
  financas: "1bcmRCZmm0bm-HrQmjRdT9MZe2UHRtZZEw1Bwq6o6phI", // PLANILHA FINANCEIRA - JULIO CESAR (31/12/2026)
  orcamentos: "1kemGYyWVUgCk2y3t7eDJ0IIhAvfua8sPvMYSikkAam0", // Orçamentos
  ondeParei: "1jYadcdS9DSjAO1R5Zddxy_h-mHss7Dr60YzEl7of-4k",  // ONDE PAREI
  pedagogico: "1cHhzS3qVKiXcPDAx-UYHOFpNLlXJgwVui_7NSYt06eA" // Pedagógico — por botão
};
const BANCOS = ["Itaú", "Jota", "Inter"]; // v.137: bancos de volta (Santander não volta)
const BANCOS_HISTORICO = ["Itaú", "Jota", "Inter", "Santander"];
/* v.139 — estrutura real de 31/12/2026 20h42: tudo no EXTRATO,
   dados da linha 9 (A data B histórico C entrada D saída
   E fórmula saldo/dívida/usado F situação G ID APP H banco, só na
   Conta, I origem Conta/Cartão/Cheque especial J tipo; D6 = Não
   pagas). RESUMO e PLANEJ. são só leitura, tudo fórmula (RESUMO
   v.155 resumo curto: C3 saldo inicial C4 saldo hoje C5 vai entrar
   C6 Não pagas negativo C7 já realizado líquido C8 fatura deste mês
   C9 sobra C10 limite livre C11 cheque usado; bancos C13:C15;
   cartão C25 limite C26 dívida C27 fatura C30 ainda pagar C31
   limite livre; cheque C34/C35/C36; PLANEJ. C12 fatura C20 cheque).
   A guia CARTÃO DE CRÉDITO que ainda existe é legado duplicado da
   abertura: o app NÃO lê nem escreve nela (contaria duas vezes) e
   NUNCA escreve no RESUMO (apagaria fórmula). Cartão: compra é
   saída D tipo Compra, pagamento/estorno entrada C; limite e
   fatura são linhas tipo Limite/Fatura no EXTRATO. Cheque: uso é
   saída D tipo Uso, pagamento entrada C tipo Pagamento, limite
   linha tipo Limite. Previsto não mexe em saldo/dívida/usado. */
const FIN_LAYOUT = "extrato-reduzido-2027-01-01";
const FIN_LAYOUT_REDUZIDO = FIN_LAYOUT;
const FIN_LAYOUT_ANTERIOR = "extrato-unico-2026-12-31"; // v.149
const FIN_LAYOUT_ANTERIOR0 = "final-4guias-2026-12-31"; // v.138
const FIN_LAYOUT_ANTERIOR2 = "nova-bancos-2026-12-31"; // v.137
const FIN_LAYOUT_ANTERIOR3 = "nova-2026-12-31"; // v.136, sem banco
const FIN_GUIAS = {
  "EXTRATO": { inicio: 8, nColunas: 10, colId: 6, colSituacao: 5, colBanco: 7, ateColuna: "J" }
};
// Faixa sempre com a guia entre aspas: 'CARTÃO DE CRÉDITO'!A:F,
// 'PLANEJ.'!A:D — sem aspas o Sheets pode recusar/interpretar errado.
function faixaGuia(guia, resto) {
  return "'" + String(guia).replace(/'/g, "''") + "'!" + resto;
}
// Situação normalizada: " previsto ", "PREVISTO", "Realizado" etc.
// viram exatamente Previsto/Realizado; outro texto fica como está
// (sinalizado na tela, nunca corrigido em silêncio).
function normalizarSituacao(s) {
  const t = String(s === undefined || s === null ? "" : s).trim()
    .toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  if (t === "previsto") return "Previsto";
  if (t === "realizado") return "Realizado";
  return String(s === undefined || s === null ? "" : s).trim();
}
/* v.148 (01/01/2027, escolha do Júlio: "Extrato só com não
   pagas, ticou some"): o nome volta a ser Extrato e a lista mostra
   só o que ainda não foi dado baixa (situação Previsto/não
   ocorrido, caixa vazia), sem teto de 4 e sem corte por data —
   mesmo lançado no dia, sem baixa ele fica. Ticou: baixa na mesma
   linha da planilha (Realizado + data do pagamento) e some da
   lista; o lançamento continua na planilha e no resumo, nada é
   apagado. Tique errado se desfaz na planilha, voltando a situação
   para Previsto: na sincronização ele reaparece aqui. Layout
   legível da v.147 mantido (cartão largo, valor grande, Ação
   embaixo em largura toda), Situação fora do formulário, Data
   opcional, um Sincronizar só, o do menu. */
/* v.149 (01/01/2027, seis sugestões aprovadas pelo Júlio):
   1) ticou no Extrato, some e aparece "Pago. Desfazer" por alguns
   segundos — desfazer volta Previsto na mesma linha (cancela a
   pendência se ainda não enviou; se já enviou ou está enviando,
   enfileira o contrário na mesma linha, sem duplicar);
   2) saldo hoje, Não pagas e sobra sempre no topo de Finanças,
   cartão pequeno fixo, mesmos números do RESUMO, resto embaixo;
   3) Novo lançamento abre com o último banco usado, guardado no
   aparelho (sem histórico, só a maioria comprovada do extrato);
   4) lançamento igual em descrição e valor pergunta "já tem um
   igual, é outro mesmo?" antes de gravar, sem bloquear o legítimo;
   5) última sincronização confirmada sempre visível no topo, em
   letra pequena, com pendentes/falha sem fingir sucesso;
   6) botão grande de lançar na tela inicial abre o Novo
   lançamento sem perder texto digitado. Extrato só não pagas,
   ticou some, continua como na v.148. */
/* v.145 (01/01/2027, prints do Júlio): limite que não existe não
   aparece como dinheiro. Só há limite livre se há limite cadastrado
   (linha Limite no EXTRATO, somada no RESUMO); sem isso a tela diz
   "limite não cadastrado" e mostra só fatura/dívida reais. */
function limiteCadastrado(limiteTotal) { return (limiteTotal || 0) > 0.004; }
function pixOrigemDestino(valor) {
  const p = String(valor || "").split("|");
  const origem = bancoValidoPix(p[0]), destino = bancoValidoPix(p[1]);
  return origem && destino && origem !== destino
    ? { origem: origem, destino: destino } : null;
}
function bancoValidoPix(b) {
  return ["Itaú", "Jota", "Inter"].indexOf(String(b || "").trim()) >= 0
    ? String(b).trim() : "";
}
const FIN_TIPOS_FILA = ["financa", "cartao", "cheque", "pagamento-fatura",
  "transferencia", "situacao-transacao", "excluir-transacao",
  "editar-transacao", "mover-transacao", "restaurar-transacao",
  "remover-linha-historica", "conta-pagar-nova", "conta-pagar-baixa",
  "conta-pagar-editar", "conta-pagar-excluir", "limite-cartao",
  "limite-cheque", "parcelamento-novo"];
function guiaFinancas(guia) {
  if (guia === "CARTÃO" || guia === "cartao") return "CARTÃO DE CRÉDITO";
  if (guia === "CONTAS A PAGAR") return "EXTRATO";
  return guia || "EXTRATO";
}
const MESES_GUIA = ["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];
function guiaDoMes() {
  return MESES_GUIA[new Date().getMonth()];
}
function guiaDaData(iso) {
  const partes = String(iso || "").split("-");
  const mes = parseInt(partes[1], 10);
  return (mes >= 1 && mes <= 12) ? MESES_GUIA[mes - 1] : guiaDoMes();
}
const CHAVE = "meu-dia-julio-v2"; // 28/12/2026: finanças zeradas a pedido do Júlio
/* v.144 (01/01/2027): o que ele fechou continua fechado ao sincronizar
   e reiniciar. Estado aberto/fechado guardado neste aparelho, por
   chave estável (data-chave), fora do estado sincronizado. */
const CHAVE_DETALHES = "meu-dia-detalhes-abertos-v1";
function detalhesAbertos() {
  try { return JSON.parse(localStorage.getItem(CHAVE_DETALHES)) || {}; }
  catch (e) { return {}; }
}
function guardarDetalhe(chave, aberto) {
  const d = detalhesAbertos(); d[chave] = !!aberto;
  try { localStorage.setItem(CHAVE_DETALHES, JSON.stringify(d)); } catch (e) {}
}
function aplicarDetalhesGuardados(raiz) {
  const guardados = detalhesAbertos();
  (raiz || document).querySelectorAll("details[data-chave]").forEach(function (det) {
    const chave = det.getAttribute("data-chave");
    if (chave in guardados) det.open = !!guardados[chave];
    if (!det.__guardarLigado) {
      det.__guardarLigado = true;
      det.addEventListener("toggle", function () { guardarDetalhe(chave, det.open); });
    }
  });
}
document.addEventListener("toggle", function (ev) {
  const det = ev.target;
  if (det && det.getAttribute && det.getAttribute("data-chave")) {
    guardarDetalhe(det.getAttribute("data-chave"), !!det.open);
  }
}, true);

const MATERIAS = {
  0: "Descanso",
  1: "Conhecimentos Pedagógicos e Didática",
  2: "Linguística e Análise Textual",
  3: "Legislação Educacional",
  4: "Gramática Normativa e Análise Linguística",
  5: "Literatura Brasileira e Metodologia do Ensino",
  6: "Discursiva / Redação e Revisão"
};
const DIAS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
/* v.123 — Estudos reformulado: 15 trilhas que se complementam, da base
   à prática, a partir dos assuntos da planilha de estudos (Edital
   Verticalizado). O cronograma completo vive no Google Docs; aqui fica
   o acesso, a trilha atual e o ritmo da semana. Nada disso altera a
   sincronização nem os registros da planilha. */
const CRONOGRAMA_DOC_URL = "https://docs.google.com/document/d/1wmOFaDD7bNYpmQt-8wXx91TmT2fDb4atYsdkleNLyM4/edit";
const TRILHAS_ESTUDOS = [
  { titulo: "Leitura e interpretação de texto", fase: "Fase 1 — Base da língua", resumo: "O que o texto diz, o que sugere e o que não diz: ideia central, inferências e provas no texto." },
  { titulo: "Gêneros e tipos textuais", fase: "Fase 1 — Base da língua", resumo: "Bilhete, notícia, crônica, poema, artigo: forma, propósito e circulação de cada gênero." },
  { titulo: "Coesão e coerência", fase: "Fase 1 — Base da língua", resumo: "Como as partes do texto se ligam: pronomes, conectivos e o sentido que não pode quebrar." },
  { titulo: "Gramática da base: palavras", fase: "Fase 1 — Base da língua", resumo: "Classes e formação de palavras, fonética, ortografia e acentuação — do uso para a regra." },
  { titulo: "Sintaxe: a frase por dentro", fase: "Fase 1 — Base da língua", resumo: "Período simples e composto, funções sintáticas, coordenação e subordinação." },
  { titulo: "Concordância, regência, crase e pontuação", fase: "Fase 1 — Base da língua", resumo: "Os pontos que mais confundem, em pares bem mastigados, com reescrita mantendo o sentido." },
  { titulo: "Linguística: a língua como sistema", fase: "Fase 2 — Linguística e literatura", resumo: "Saussure, signo, concepções de linguagem, variação e preconceito linguístico." },
  { titulo: "Discurso, pragmática e letramentos", fase: "Fase 2 — Linguística e literatura", resumo: "Bakhtin, dialogismo, atos de fala, multiletramentos e textos multimodais." },
  { titulo: "Teoria literária", fase: "Fase 2 — Linguística e literatura", resumo: "Gêneros literários, figuras de linguagem, foco narrativo, intertextualidade, métrica e ritmo." },
  { titulo: "Literatura brasileira: das origens ao Modernismo", fase: "Fase 2 — Linguística e literatura", resumo: "Quinhentismo ao Modernismo, com contexto histórico, autores e textos curtos." },
  { titulo: "Literatura contemporânea e outras vozes", fase: "Fase 2 — Linguística e literatura", resumo: "Contemporânea, portuguesa, afro-brasileira e indígena; mediação da leitura literária." },
  { titulo: "Fundamentos da educação", fase: "Fase 3 — Educação e ensino", resumo: "Filosofia, história e sociologia da educação; Freire, Saviani, Libâneo, Vygotsky e Piaget." },
  { titulo: "Legislação educacional", fase: "Fase 3 — Educação e ensino", resumo: "Constituição (arts. 205–214), LDB, BNCC, PNE, ECA e DCNs, lidos devagar." },
  { titulo: "Currículo, avaliação e inclusão", fase: "Fase 3 — Educação e ensino", resumo: "Planejamento, avaliação formativa, inclusão, Libras, tecnologias, Saeb e indicadores." },
  { titulo: "Ensino de Língua Portuguesa, redação e discursiva", fase: "Fase 3 — Educação e ensino", resumo: "Metodologia pelos eixos da BNCC, sequências didáticas, produção textual e discursiva de até 30 linhas." }
];
/* Ritmo da semana (pedido dele): trabalho seg–sex 7h–17h; estudo à
   noite seg/qua/qui 19h30–21h; sábado de manhã; ter/sex/dom livres. */
const RITMO_ESTUDOS = {
  0: "Domingo livre — descanso. Mini-simulado só a cada 15 dias, se quiser.",
  1: "Segunda à noite, 19h30–21h: assunto novo da trilha (parte 1).",
  2: "Terça livre. Revisão de 24 horas só se quiser, 10 minutos.",
  3: "Quarta à noite, 19h30–21h: assunto novo da trilha (parte 2) + atividade.",
  4: "Quinta à noite, 19h30–21h: questões da trilha + revisão de 7 dias.",
  5: "Sexta livre.",
  6: "Sábado de manhã, 9h–11h: prática, escrita e revisão de 30 dias."
};
const INDICACOES = {
  0: ["Descanso / lazer. Mini-simulado só a cada 15 dias, se você quiser."],
  1: [
    "Segunda é só Formação Geral: BNCC, PND e LDB. Nada além disso.",
    "Tendências pedagógicas, teorias da aprendizagem, avaliação formativa, metodologias ativas.",
    "Questões de Didática / Formação Geral Docente. Sem cobrança: o que couber nas 1h30 é o que vale."
  ],
  2: [
    "Coesão, coerência, gêneros e tipos textuais.",
    "Variação linguística e intertextualidade.",
    "Questões de leitura, interpretação e ensino de língua."
  ],
  3: [
    "Constituição Federal, LDB, ECA, PNE.",
    "BNCC, com foco nas competências de Linguagens.",
    "Questões de legislação, foco em lei seca."
  ],
  4: [
    "Morfossintaxe, concordância, regência e crase.",
    "Pontuação, ortografia e acentuação.",
    "Questões da banca alvo (FGV, FCC, Quadrix)."
  ],
  5: [
    "Movimentos literários, autores canônicos e contemporâneos.",
    "Letramento literário e metodologia do ensino.",
    "Questões mistas: específica de Letras + pedagógica."
  ],
  6: [
    "Treino de 1 questão discursiva: ensino de língua/literatura e prática docente.",
    "Revisão geral da semana: resumos, mapas mentais e caderno de erros."
  ]
};

function horaAgora() {
  const d = new Date();
  return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
}
function hojeISO() {
  const d = new Date();
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
function dataBR(iso) {
  // Data é opcional (v.138): vazia continua vazia, nunca vira hoje.
  // v.142: data digitada na planilha em qualquer formato entendido
  // (10/01, 12/1/2027, 2027-01-10) aparece sempre dd/mm/aaaa.
  const t = String(iso || "").trim();
  if (!t) return "";
  const d = analisarData(t);
  if (!d) return t;
  return String(d.getDate()).padStart(2, "0") + "/" +
    String(d.getMonth() + 1).padStart(2, "0") + "/" + d.getFullYear();
}
function reais(v) {
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}
function novoId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
/* v.187: marca no fim de todo relato que veio pelo app, no
   Diário de sintomas (documento) e no Controle de medicação
   (planilha): [hora - data - registro pelo app: código].
   O código é o do próprio registro (anotação/fila), gerado
   pelo app na hora de registrar e guardado na fila, para a
   nova tentativa de sincronização não trocar o código. */
function codigoRegistroApp(item) {
  return String((item && (item.codigo || item.id || item.opId)) || "");
}
function marcaRegistroApp(item) {
  let hora = String((item && (item.hora || item.horarioRegistrado)) || "");
  if (!hora && item && item.criadoEm) {
    const d = new Date(item.criadoEm);
    if (!isNaN(d)) hora = String(d.getHours()).padStart(2, "0") + ":" +
      String(d.getMinutes()).padStart(2, "0");
  }
  if (!hora) hora = horaAgora();
  return "[" + hora + " - " + dataBR(item && item.data) +
    " - registro pelo app: " + codigoRegistroApp(item) + "]";
}
function relatoSintomaApp(item) {
  return String(item.texto || "") + "\n" + marcaRegistroApp(item);
}

function estadoInicial() {
  return {
    tarefas: [
      { id: novoId(), texto: "Atividades de hoje", feita: false, data: hojeISO(), exemplo: true,
        subtarefas: [
          { id: novoId(), texto: "lavar roupa", feita: false },
          { id: novoId(), texto: "Exemplo: outra subtarefa", feita: true }
        ] }
    ],
    compromissos: [],      // {id,texto,data,hora,googleId,concluido} — eventos do Google Agenda
    concluidosHoje: [],    // v.152: {tipo,id,googleId,texto,data,hora,em} p/ desfazer no mesmo dia
    blocos: {},            // "2026-12-28": [true,false,false]
    caixaEntrada: [],      // ideias sem data da guia CAIXA ENTRADA — só leitura
    postagens: [
      { id: novoId(), titulo: "Exemplo: tema a postar", data: "", status: "PROGRAMADO", exemplo: true },
      { id: novoId(), titulo: "Exemplo: tema já postado", data: "", status: "POSTADO", exemplo: true }
    ],
    medicacoes: [
      { id: "carbamazepina", nome: "Carbamazepina", horarios: ["06:00", "14:00", "22:00"], dose: "" }
    ],
    doses: {},             // "2026-12-28": {"carbamazepina|06:00": "06:02", ...}
    sintomas: [],
    lancamentos: [],       // {id,data,banco,historico,valor} valor + entra, - sai
    saldosPlanilha: null,  // saldos reais lidos da planilha Finanças — mês a mês na sincronização
    cartaoPlanilha: null,  // {fatura, limite} lidos da guia do mês na sincronização
    planejamentoPlanilha: null,   // {entra, sai, sobra, itens} — só leitura
    transferenciasPlanilha: null, // {bancos, itens} — só leitura
    notas: [],             // {id,data,titulo,texto,noDocs} — sincronizam para o Google Docs
    solicitacoesDoc: "",   // v.173: texto do documento Minhas solicitações (mão dupla)
    registroEscritoDoc: "", // v.177/v.187: texto do documento Diário de sintomas (mão dupla)
    bancos: ["Itaú", "Jota", "Inter"], // v.137: bancos de volta
    bancosOpcoes: ["Itaú", "Jota", "Inter"],
    saldosBancos: {},      // saldo hoje por banco, lido do RESUMO
    saldosIniciaisBancos: {}, // saldo inicial por banco, lido do RESUMO
    extratoBancos: {},     // lançamentos recentes por banco
    extratoCompleto: [],   // lançamentos do EXTRATO da planilha nova
    ultimosExtrato: [],    // mais recentes do extrato (tela)
    resumoFinancas: null,  // RESUMO da estrutura final (só leitura)
    chequeNovo: null,      // {limite, usado, disponivel} do RESUMO C34:C36
    chequeHistoricoLocal: [], // usos/pagamentos de cheque lançados neste aparelho
    financasDivergencias: [], // reconciliação RESUMO x lançamentos (aviso)
    financasFantasmas: 0,  // linhas incompletas preservadas p/ conferir
    financasFantasmasLinhas: [],
    planejamentoNovo: null,// PLANEJ. C3:C16 (leitura)
    financasLayout: "",    // layout da última leitura boa de finanças
    financasEmBranco: false, // última leitura: planilha sem lançamento
    financasPlanilhaId: "",// planilha da última leitura boa
    financasUltimaLeituraBoaEm: "",
    financasDesatualizada: false, // números guardados são da planilha anterior
    legadoFinancas: null,  // caches antigos preservados, rotulados como anterior
    cartaoNovo: null,      // {limiteTotal, divida, faturaAberta, faturaPaga, fatura, limiteDisponivel, vencimento, dividasFuturas}
    contasPagar: [],       // saídas Previsto do EXTRATO (não pagas)
    alertasFin: { creditoPct: 80, saldoBaixo: 50 },
    chequePlanilha: null,  // {limite, usado, sobrou} da guia do mês
    ondeParei: [], pedagogico: null,
    trilhaAtual: 1,        // v.123: trilha de estudos atual (1–15), só neste aparelho
    turmas: { escola: "", escolaAtualizadoEm: "", lista: [] }, // v.197: tarefas dos discentes por turma
    fila: [],              // lançamentos esperando sincronizar
    remocoesHistoricas: [], // v.121: linhas antigas cuja remoção ele confirmou (não voltam na tela)
    cartaoCompleto: [],    // v.126: todos os movimentos ativos do cartão (conferir duplicados)
    duplicadosConfirmados: [], // v.126: grupos iguais que ele confirmou serem dois mesmo
    notificacoesApagadas: "", // v.140: assinatura do aviso que ele apagou da tela (só tela)
    ultimoBancoLancamento: "", // v.149: último banco usado, só neste aparelho
    ultimaSyncConfirmada: "",  // v.149: só após sincronização confirmada (fila vazia, sem falha)
    config: { clientId: "" }
  };
}

let estado;
try {
  estado = JSON.parse(localStorage.getItem(CHAVE)) || estadoInicial();
} catch (e) {
  estado = estadoInicial();
}
if (!Array.isArray(estado.medicacoes) || estado.medicacoes.length === 0) {
  estado.medicacoes = estadoInicial().medicacoes;
}
function migrarEstado() {
  if (!Array.isArray(estado.tarefas)) estado.tarefas = [];
  estado.tarefas.forEach(function (t) {
    if (!t.data) t.data = hojeISO();
    if (!Array.isArray(t.subtarefas)) t.subtarefas = [];
    t.subtarefas.forEach(function (sub) { if (!sub.id) sub.id = novoId(); });
  });
  if (!Array.isArray(estado.compromissos)) estado.compromissos = [];
  if (!Array.isArray(estado.concluidosHoje)) estado.concluidosHoje = [];
  // Finanças planilha nova (v.110): campos novos sem apagar nada do aparelho.
  if (!estado.saldosBancos) estado.saldosBancos = {};
  if (!estado.extratoBancos) estado.extratoBancos = {};
  if (!Array.isArray(estado.extratoCompleto)) estado.extratoCompleto = [];
  if (!Array.isArray(estado.contasPagar)) estado.contasPagar = [];
  if (!estado.alertasFin) estado.alertasFin = { creditoPct: 80, saldoBaixo: 50 };
  // v.137: Itaú/Jota/Inter de volta; Santander não volta às opções
  // (histórico antigo com esse nome continua legível, sem apagar).
  estado.bancos = BANCOS.slice();
  estado.bancosOpcoes = BANCOS.slice();
  if (!estado.saldosIniciaisBancos) estado.saldosIniciaisBancos = {};
  if (!Array.isArray(estado.ultimosExtrato)) estado.ultimosExtrato = [];
  if (!Array.isArray(estado.chequeHistoricoLocal)) estado.chequeHistoricoLocal = [];
  if (!Array.isArray(estado.financasDivergencias)) estado.financasDivergencias = [];
  if ((estado.financasLayout !== FIN_LAYOUT &&
       estado.financasLayout !== FIN_LAYOUT_ANTERIOR &&
       estado.financasLayout !== FIN_LAYOUT_ANTERIOR2) ||
      estado.financasPlanilhaId !== FONTES.financas) {
    // Números guardados vieram da planilha anterior (ou de backup
    // antigo): ficam visíveis só rotulados como anterior, até a
    // primeira leitura boa da nova substituir tudo de uma vez.
    const tinhaNumeroAntigo = Object.keys(estado.saldosBancos || {}).length ||
      Object.keys(estado.extratoBancos || {}).length ||
      (estado.extratoCompleto || []).length || estado.cartaoNovo;
    if (tinhaNumeroAntigo) estado.financasDesatualizada = true;
  }
  estado.medicacoes.forEach(function (m) { if (typeof m.dose !== "string") m.dose = ""; });
  if (!Array.isArray(estado.fila)) estado.fila = [];
  // Identificador único por operação (30/12): itens antigos ganham um e
  // ele fica gravado na fila, para a nova tentativa nunca duplicar.
  estado.fila.forEach(function (i) {
    if (!i.opId) i.opId = i.id || novoId(); if (!i.id) i.id = i.opId;
    // Pendente de finanças sem carimbo nasceu no layout antigo (ou veio
    // de backup antigo): marca como legado para converter com segurança
    // ou virar conflito visível — nunca redirecionar em silêncio.
    if (FIN_TIPOS_FILA.indexOf(i.tipo) >= 0 && !i.planilhaFinancas &&
        !i.layoutFinancas) i.legadoSemCarimbo = true;
  });
  if (!Array.isArray(estado.remocoesHistoricas)) estado.remocoesHistoricas = [];
  if (!Array.isArray(estado.cartaoCompleto)) estado.cartaoCompleto = [];
  if (!Array.isArray(estado.duplicadosConfirmados)) estado.duplicadosConfirmados = [];
  if (typeof estado.notificacoesApagadas !== "string") estado.notificacoesApagadas = "";
  if (!bancoValido(estado.ultimoBancoLancamento)) estado.ultimoBancoLancamento = "";
  if (typeof estado.ultimaSyncConfirmada !== "string") estado.ultimaSyncConfirmada = "";
  if (!(estado.trilhaAtual >= 1 && estado.trilhaAtual <= 15)) estado.trilhaAtual = 1;
  // v.197: Turmas — campos novos sem apagar nada do aparelho.
  if (!estado.turmas || typeof estado.turmas !== "object") {
    estado.turmas = { escola: "", escolaAtualizadoEm: "", lista: [] };
  }
  if (!Array.isArray(estado.turmas.lista)) estado.turmas.lista = [];
  if (typeof estado.turmas.escola !== "string") estado.turmas.escola = "";
  if (typeof estado.turmas.escolaAtualizadoEm !== "string") {
    estado.turmas.escolaAtualizadoEm = "";
  }
  estado.turmas.lista.forEach(function (turma) {
    if (!Array.isArray(turma.tarefas)) turma.tarefas = [];
    // v.201: trava de remoção das tarefas das turmas e campos
    // novos, sem apagar nada do aparelho.
    if (!Array.isArray(turma.removidas)) turma.removidas = [];
    turma.tarefas.forEach(function (t) {
      if (!Array.isArray(t.subtarefas)) t.subtarefas = [];
      if (!Array.isArray(t.historico)) t.historico = [];
      if (typeof t.tipo !== "string") t.tipo = "";
      if (typeof t.disciplina !== "string") t.disciplina = "";
      if (typeof t.observacao !== "string") t.observacao = "";
    });
  });
}
migrarEstado();
/* ---------- v.126: duas abas abertas não perdem pendentes ----------
   Revisão independente da v.125 achou o risco: duas abas compartilham
   o mesmo armazenamento e cada uma guarda o estado na memória; a aba
   desatualizada, ao salvar, sobrescrevia a fila da outra e um
   lançamento pendente deixava de ficar salvo no aparelho.
   Correção em duas camadas:
   1) Antes de gravar, relê o aparelho: se outra aba gravou desde a
      última gravação desta aba, MESCLA os três lados (o que esta aba
      conhecia, o que ela mudou, o que a outra gravou) — pendente
      acrescentado em qualquer aba fica; remoção feita numa aba só
      vale se a outra não mexeu naquele item; item mexido dos dois
      lados fica preservado, nunca some em silêncio.
   2) Ouve o aviso de mudança de outra aba ("storage") e adota a
      mesclagem na hora, redesenhando sem piscar e sem perder o que
      ele estiver digitando (desenharTudo já preserva foco/texto). */
let _baseTexto = null;   // último texto que esta aba leu/gravou no aparelho
let _baseEstado = null;  // cópia do estado correspondente a esse texto
try { _baseTexto = localStorage.getItem(CHAVE); } catch (e) {}
_baseEstado = JSON.parse(JSON.stringify(estado));
function _iguais(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
function _chaveItemMescla(item) {
  if (item && typeof item === "object") {
    if (item.opId) return "op:" + item.opId;
    if (item.googleId) return "g:" + item.googleId;
    if (item.titulo && item.status) return "tema:" + item.titulo;
    if (item.id) return "id:" + item.id;
    const copia = Object.assign({}, item); delete copia.id;
    return "obj:" + JSON.stringify(copia);
  }
  return "v:" + JSON.stringify(item);
}
function _mesclarLista(base, local, disco) {
  // Agrupa por identidade contando repetições (duas linhas iguais no
  // extrato são duas, não uma). Para cada grupo: lado que não mexeu
  // cede para o que mexeu (acréscimo, remoção ou edição); mexido dos
  // dois lados, fica a maior quantidade, com as versões desta aba
  // primeiro — remoção de um lado contra edição do outro preserva o
  // item editado, para ele decidir, em vez de sumir em silêncio.
  const grupos = function (lista) {
    const m = {};
    (lista || []).forEach(function (item) {
      const k = _chaveItemMescla(item);
      if (!m[k]) m[k] = [];
      m[k].push(item);
    });
    return m;
  };
  const gb = grupos(base), gl = grupos(local), gd = grupos(disco);
  const escolhidos = {};
  const chaves = {};
  [gl, gd, gb].forEach(function (g) {
    Object.keys(g).forEach(function (k) { chaves[k] = true; });
  });
  Object.keys(chaves).forEach(function (k) {
    const b = gb[k] || [], l = gl[k] || [], d = gd[k] || [];
    if (_iguais(l, b)) escolhidos[k] = d;
    else if (_iguais(d, b) || _iguais(l, d)) escolhidos[k] = l;
    else {
      const juntos = l.slice();
      for (let i = l.length; i < d.length; i++) juntos.push(d[i]);
      escolhidos[k] = juntos;
    }
  });
  const resultado = [], emitidos = {};
  const emitir = function (lista) {
    (lista || []).forEach(function (item) {
      const k = _chaveItemMescla(item);
      if (emitidos[k]) return;
      emitidos[k] = true;
      (escolhidos[k] || []).forEach(function (escolhido) { resultado.push(escolhido); });
    });
  };
  emitir(local); // ordem desta aba primeiro
  emitir(disco); // o que só a outra aba tem entra no fim, sem se perder
  return resultado;
}
function _mesclarTres(base, local, disco) {
  if (_iguais(local, base)) return disco;
  if (_iguais(disco, base) || _iguais(local, disco)) return local;
  if (Array.isArray(base) && Array.isArray(local) && Array.isArray(disco)) {
    return _mesclarLista(base, local, disco);
  }
  const objeto = function (v) { return v && typeof v === "object" && !Array.isArray(v); };
  if (objeto(base) && objeto(local) && objeto(disco)) {
    const resultado = {};
    const chaves = {};
    [base, local, disco].forEach(function (o) {
      Object.keys(o).forEach(function (k) { chaves[k] = true; });
    });
    Object.keys(chaves).forEach(function (k) {
      const emLocal = k in local, emDisco = k in disco;
      if (!emLocal && emDisco) {
        // Apagado nesta aba: volta só se a outra aba mexeu depois.
        if (!_iguais(disco[k], base[k])) resultado[k] = disco[k];
        return;
      }
      if (emLocal && !emDisco) {
        if (!_iguais(local[k], base[k])) resultado[k] = local[k];
        return;
      }
      if (!emLocal && !emDisco) return;
      resultado[k] = _mesclarTres(base[k], local[k], disco[k]);
    });
    return resultado;
  }
  return local; // valor simples mexido dos dois lados: vale o desta aba, que está agindo agora
}
function _adotarDoAparelho(textoDisco) {
  // Outra aba gravou: mescla com o que esta aba tem, sem perder nada.
  try {
    const disco = JSON.parse(textoDisco);
    if (!disco || typeof disco !== "object") return false;
    estado = _mesclarTres(_baseEstado || {}, estado, disco);
    migrarEstado();
    return true;
  } catch (e) { return false; }
}
/* Salvar CONFIRMADO (v.117): grava e relê; só devolve true se o que ficou
   no aparelho é exatamente o estado atual. Sucesso na tela só depois
   disso — nunca antes. v.126: antes de gravar, relê e mescla o que
   outra aba tiver gravado, para pendente nenhum se perder entre abas. */
function salvarConfirmado() {
  try {
    const discoTexto = localStorage.getItem(CHAVE);
    if (discoTexto && discoTexto !== _baseTexto) _adotarDoAparelho(discoTexto);
    const texto = JSON.stringify(estado);
    if (texto !== discoTexto) localStorage.setItem(CHAVE, texto);
    const confirmado = localStorage.getItem(CHAVE) === texto;
    if (confirmado) {
      _baseTexto = texto;
      _baseEstado = JSON.parse(texto);
    }
    return confirmado;
  } catch (e) { return false; }
}
function salvar() { return salvarConfirmado(); }
/* Durante o envio da fila, outra aba pode acrescentar um pendente e a
   mesclagem o traz para estado.fila; ele entra nos restantes ANTES de
   a sincronização fechar a fila, para o fechamento não parecer uma
   remoção dele. excluirId é o item que acabou de ser enviado. */
function _incorporarPendentes(restantes, excluirId) {
  (estado.fila || []).forEach(function (i) {
    if (i.id === excluirId) return;
    if (!restantes.some(function (x) { return x.id === i.id; })) restantes.push(i);
  });
}
window.addEventListener("storage", function (ev) {
  if (!ev || ev.key !== CHAVE || !ev.newValue || ev.newValue === _baseTexto) return;
  if (_adotarDoAparelho(ev.newValue)) {
    salvarConfirmado(); // grava a mesclagem (sem eco: texto igual não regrava)
    try { desenharTudo(); } catch (e) {}
  }
});
/* v.121: identidade estável de uma linha antiga, para a remoção
   confirmada não ressuscitar na tela após atualizar/sincronizar. */
function chaveHistorica(l) {
  return [l.guia || "", String(l.descricao || l.historico || "").trim().toLowerCase(),
    Math.round(Math.abs(l.valor || 0) * 100), l.data || l.dataOriginal || "",
    l.banco || "", l.situacao || ""].join("|");
}
function nomeBackupUnico() {
  const d = new Date(), p2 = function (n) { return String(n).padStart(2, "0"); };
  return "backup-antes-remover-linha-" + d.getFullYear() + "-" + p2(d.getMonth() + 1) +
    "-" + p2(d.getDate()) + "-" + p2(d.getHours()) + p2(d.getMinutes()) +
    p2(d.getSeconds()) + "-" + Math.random().toString(36).slice(2, 6) + ".json";
}

/* ---------- feedback de ação (v.117) ----------
   Todo botão de ação mostra: em andamento (desabilitado, "Guardando…"),
   concluído ou falhou. "Salvo neste aparelho" (roxo) é diferente de
   "Sincronizado com o Google" (verde): o segundo só aparece depois da
   confirmação da sincronização. Em erro, nada some: a entrada continua
   na tela/na fila e há botão "Tentar novamente". */
let _feedbackTimer = null;
function caixaFeedback() {
  try {
    let caixa = document.getElementById("feedback-acao");
    if (!caixa && document.body) {
      caixa = document.createElement("div");
      caixa.id = "feedback-acao";
      caixa.setAttribute("role", "status");
      caixa.setAttribute("aria-live", "polite");
      document.body.appendChild(caixa);
    }
    return caixa;
  } catch (e) { return null; }
}
function mostrarFeedback(tipo, mensagem, aoTentarDeNovo) {
  // Feedback nunca pode quebrar a ação/sincronização.
  try { mostrarFeedbackDeVerdade(tipo, mensagem, aoTentarDeNovo); } catch (e) {}
}
function mostrarFeedbackDeVerdade(tipo, mensagem, aoTentarDeNovo) {
  const caixa = caixaFeedback();
  if (!caixa || typeof caixa.appendChild !== "function") return;
  clearTimeout(_feedbackTimer);
  caixa.className = "feedback-acao feedback-" + tipo;
  caixa.innerHTML = "";
  const texto = document.createElement("span");
  texto.className = "feedback-texto";
  texto.textContent = mensagem;
  caixa.appendChild(texto);
  if (aoTentarDeNovo) {
    const tentar = document.createElement("button");
    tentar.type = "button";
    tentar.className = "feedback-tentar";
    tentar.textContent = "Tentar novamente";
    tentar.addEventListener("click", function () {
      esconderFeedback();
      aoTentarDeNovo();
    });
    caixa.appendChild(tentar);
  }
  const fechar = document.createElement("button");
  fechar.type = "button";
  fechar.className = "feedback-fechar";
  fechar.textContent = "Fechar";
  fechar.setAttribute("aria-label", "Fechar aviso");
  fechar.addEventListener("click", esconderFeedback);
  caixa.appendChild(fechar);
  caixa.hidden = false;
  if (tipo === "aparelho" || tipo === "google") {
    _feedbackTimer = setTimeout(esconderFeedback, 6000);
  }
}
function esconderFeedback() {
  const caixa = document.getElementById("feedback-acao");
  if (caixa) caixa.hidden = true;
}
function marcarBotao(btn, fase, texto) {
  if (!btn) return;
  const atributo = function (nome, valor) {
    if (typeof btn.setAttribute === "function") btn.setAttribute(nome, valor);
  };
  const tirarAtributo = function (nome) {
    if (typeof btn.removeAttribute === "function") btn.removeAttribute(nome);
  };
  const classe = function (nome, por) {
    if (btn.classList && btn.classList[por ? "add" : "remove"]) {
      btn.classList[por ? "add" : "remove"](nome);
    }
  };
  const semTexto = btn.tagName === "SELECT" || btn.tagName === "INPUT";
  if (fase === "andamento") {
    if (!btn.__rotuloOriginal && !semTexto) btn.__rotuloOriginal = btn.textContent;
    btn.disabled = true;
    atributo("aria-busy", "true");
    classe("btn-andamento", true);
    classe("btn-ok", false); classe("btn-erro", false);
    if (!semTexto) btn.textContent = "⏳ " + (texto || "Guardando…");
  } else if (fase === "ok") {
    btn.disabled = true;
    tirarAtributo("aria-busy");
    classe("btn-andamento", false); classe("btn-erro", false);
    classe("btn-ok", true);
    if (!semTexto) btn.textContent = texto || "✓ Salvo neste aparelho";
    clearTimeout(btn.__feedbackTimer);
    btn.__feedbackTimer = setTimeout(function () { marcarBotao(btn, "restaurar"); }, 3000);
  } else if (fase === "erro") {
    btn.disabled = false;
    tirarAtributo("aria-busy");
    classe("btn-andamento", false); classe("btn-ok", false);
    classe("btn-erro", true);
    if (!semTexto) btn.textContent = texto || "⚠ Não guardou — tocar para tentar de novo";
  } else { // restaurar
    btn.disabled = false;
    tirarAtributo("aria-busy");
    classe("btn-andamento", false); classe("btn-ok", false); classe("btn-erro", false);
    if (!semTexto && btn.__rotuloOriginal) btn.textContent = btn.__rotuloOriginal;
  }
}
function botaoDoFormulario(ev) {
  if (ev && ev.submitter) return ev.submitter;
  const form = ev && ev.target;
  return form && form.querySelector ? form.querySelector('button[type="submit"]') : null;
}
/* Guarda uma ação com confirmação de salvamento antes do sucesso.
   opcoes: { executar (muda o estado/enfileira; devolve false se a
   validação barrou), limpar (só depois de confirmado), sincroniza
   (true = vai para o Google depois), sucesso (mensagem), rotuloOk,
   aoSucesso }. Em falha de gravação, executar nem roda (pré-conferência)
   ou a entrada continua na tela, com "Tentar novamente" que só
   reconfirma o salvamento — sem duplicar a entrada. */
function guardarComFeedback(btn, opcoes) {
  opcoes = opcoes || {};
  if (btn && btn.__guardando) return Promise.resolve(false); // clique duplo não duplica
  if (btn) btn.__guardando = true;
  const terminar = function (valor) { if (btn) btn.__guardando = false; return valor; };
  marcarBotao(btn, "andamento", opcoes.rotuloAndamento || "Guardando…");
  mostrarFeedback("andamento", "⏳ " + (opcoes.rotuloAndamento || "Guardando…"));
  const falhar = function (mensagem, tentarDeNovo) {
    marcarBotao(btn, "erro", opcoes.rotuloErro);
    mostrarFeedback("erro", mensagem, tentarDeNovo);
    return terminar(false);
  };
  const confirmarESucesso = function () {
    if (!salvarConfirmado()) {
      return falhar("⚠ Não consegui confirmar o salvamento neste aparelho. " +
        "O que você escreveu continua na tela, nada foi apagado.",
        function () { guardarComFeedback(btn, Object.assign({}, opcoes, { jaExecutou: true })); });
    }
    if (opcoes.limpar) opcoes.limpar();
    marcarBotao(btn, "ok", opcoes.rotuloOk);
    const sincroniza = opcoes.sincroniza !== false;
    let mensagemSucesso = opcoes.sucesso;
    if (mensagemSucesso && sincroniza && !navigator.onLine &&
        mensagemSucesso.indexOf("Sem internet") < 0) {
      mensagemSucesso += " 📴 Sem internet agora: fica guardado aqui e envia quando a internet voltar.";
    }
    mostrarFeedback("aparelho", mensagemSucesso ||
      ("✓ Salvo neste aparelho." + (sincroniza
        ? (navigator.onLine
            ? " ⏳ Ainda não sincronizado com o Google — vai na próxima sincronização."
            : " 📴 Sem internet agora: fica guardado aqui e envia quando a internet voltar.")
        : "")));
    if (opcoes.aoSucesso) opcoes.aoSucesso();
    return terminar(true);
  };
  // Pré-conferência: se o aparelho não aceita gravar, nada é alterado e
  // a entrada fica intacta na tela para tentar de novo.
  if (!opcoes.jaExecutou && !salvarConfirmado()) {
    return Promise.resolve(falhar(
      "⚠ Não consegui guardar neste aparelho agora. O que você escreveu " +
      "continua na tela, nada foi apagado.",
      function () { guardarComFeedback(btn, opcoes); }));
  }
  try {
    if (!opcoes.jaExecutou && opcoes.executar && opcoes.executar() === false) {
      marcarBotao(btn, "restaurar");
      esconderFeedback();
      return Promise.resolve(terminar(false)); // validação barrou; aviso já dado
    }
  } catch (e) {
    return Promise.resolve(falhar(
      "⚠ Não deu para guardar: " + e.message + " O que você escreveu continua na tela.",
      function () { guardarComFeedback(btn, Object.assign({}, opcoes, { jaExecutou: true })); }));
  }
  return Promise.resolve(confirmarESucesso());
}
/* v.138: banco é obrigatório onde a estrutura tem banco (EXTRATO H).
   Sem opção "sem banco": pedido novo sem banco válido nem entra na
   fila. Compra/estorno de cartão e uso/pagamento de cheque não têm
   coluna de banco na estrutura final (cartão A:F; cheque RESUMO
   C34:C36) — não se presume banco para eles. Pendente antigo sem
   banco não passa por aqui: vira conflito visível na sincronização,
   preservado, com botões para escolher o banco. */
function bancoObrigatorioFaltando(item) {
  if (!item) return "";
  if (item.tipo === "financa" || item.tipo === "conta-pagar-nova" ||
      item.tipo === "pagamento-fatura" ||
      (item.tipo === "cheque" && item.modo === "pagar")) {
    // Pagar cheque tem perna na Conta: exige o banco de onde saiu.
    return bancoValido(item.banco) ? "" : "banco";
  }
  if (item.tipo === "transferencia") {
    if (!bancoValido(item.origem)) return "origem";
    if (!bancoValido(item.destino) ||
        bancoValido(item.destino) === bancoValido(item.origem)) return "destino";
    return "";
  }
  if (item.tipo === "mover-transacao" && item.destino === "extrato") {
    return bancoValido(item.bancoDestino || item.banco) ? "" : "banco";
  }
  if (item.tipo === "editar-transacao" && guiaFinancas(item.guia) === "EXTRATO" &&
      (!item.origem || item.origem === "Conta") &&
      item.novoBanco !== undefined && !bancoValido(item.novoBanco)) return "banco";
  return "";
}
function enfileirar(item) {
  const faltaBanco = bancoObrigatorioFaltando(item);
  if (faltaBanco) {
    throw new Error("Escolha o banco: Itaú, Jota ou Inter. " +
      "Sem banco o lançamento não entra na fila.");
  }
  // Última alteração manda: se já há um item pendente igual, ele sai e fica só o novo.
  const chave = function (i) {
    if (i.tipo === "dose" || i.tipo === "dose-desmarcar") return "dose|" + i.data + "|" + i.medicacao + "|" + i.horarioPrevisto;
    if (i.tipo === "registro-escrito") return "registro-escrito|" + i.data;
    if (i.tipo === "registro-escrito-edicao") return "registro-edicao|" + (i.codigo || (i.titulo + "|" + i.textoAntigo));
    if (i.tipo === "postagem-mover" || i.tipo === "postagem-status") return "postagem|" + i.titulo;
    if (i.tipo === "tema-caixa") return "caixa|" + i.tema;
    if (i.tipo === "limite-cartao" || i.tipo === "limite-cheque" || i.tipo === "alerta-config") return i.tipo;
    if (i.tipo === "tarefa-feita") return "tarefa-feita|" + i.tarefaId;
    if (i.tipo === "subtarefa-feita") return "subtarefa-feita|" + i.subId;
    if (i.tipo === "evento-concluido") return "evento-concluido|" + (i.googleId || i.compromissoId);
    if (i.tipo === "tarefa-adiar") return "tarefa-adiar|" + i.tarefaId;
    if (i.tipo === "compromisso-adiar") return "compromisso-adiar|" + i.compromissoId;
    if (i.tipo === "turma-sync") return "turma-sync|" + i.turmaId;
    return null;
  };
  const minha = chave(item);
  if (minha) estado.fila = estado.fila.filter(function (i) { return chave(i) !== minha; });
  const idNovo = novoId();
  const novoItem = Object.assign({ id: idNovo, opId: idNovo, criadoEm: new Date().toISOString() }, item);
  // v.136: toda operação nova de finanças carrega planilha + layout.
  if (FIN_TIPOS_FILA.indexOf(novoItem.tipo) >= 0) {
    novoItem.planilhaFinancas = FONTES.financas;
    novoItem.layoutFinancas = FIN_LAYOUT;
    // Lançamento criado depois de ver a planilha em branco é novo e
    // pode gravar; pendente anterior ao branco vira conflito.
    novoItem.financasEmBrancoAoCriar = !!estado.financasEmBranco;
    delete novoItem.legadoSemCarimbo;
  }
  estado.fila.push(novoItem);
  salvar(); desenharFila();
  clearTimeout(window.__syncTimer);
  window.__syncTimer = setTimeout(function () { if (navigator.onLine && estado.config.clientId) sincronizar("pos-acao"); }, 3000);
  return novoItem;
}

/* ---------- navegação ---------- */
function abrirTela(nome) {
  const btn = document.querySelector('#menu button[data-tela="' + nome + '"]');
  const tela = document.getElementById("tela-" + nome);
  if (!btn || !tela) return;
  document.querySelectorAll("#menu button").forEach(b => b.classList.remove("ativo"));
  document.querySelectorAll(".tela").forEach(t => t.classList.remove("ativa"));
  btn.classList.add("ativo");
  tela.classList.add("ativa");
  if (typeof desenharTudo === "function") desenharTudo({ forcar: true });
  if (nome === "carreira" && typeof atualizarCarreira === "function") atualizarCarreira();
  if (nome === "turmas" && typeof atualizarPlanosAula === "function") atualizarPlanosAula();
  try { localStorage.setItem("meu-dia-ultima-tela", nome); } catch (e) {}
}
document.querySelectorAll("#menu button[data-tela]").forEach(function (btn) {
  btn.addEventListener("click", function () { abrirTela(btn.dataset.tela); });
});
document.querySelectorAll("[data-atalho]").forEach(function (btn) {
  btn.addEventListener("click", function () { abrirTela(btn.dataset.atalho); window.scrollTo(0, 0); });
});
/* v.149: botão grande na tela inicial — um toque abre o formulário
   de Novo lançamento em Finanças. Não limpa nada: texto já digitado
   no formulário continua lá (desenharTudo preserva campo editado). */
function abrirNovoLancamento() {
  abrirTela("financas");
  /* v.162: Novo lançamento retrátil, fechado por padrão; abrir por
     atalho abre a lista e guarda aberto, sem limpar texto digitado. */
  const detLanc = document.querySelector('details[data-chave="financas-novo-lancamento"]');
  if (detLanc) { detLanc.open = true; guardarDetalhe("financas-novo-lancamento", true); }
  atualizarCamposLancamento();
  const titulo = document.getElementById("novo-lancamento-titulo");
  if (titulo && titulo.scrollIntoView) {
    try { titulo.scrollIntoView({ block: "start" }); } catch (e) {}
  }
  const tipo = (document.getElementById("lanc-tipo") || {}).value || "saida";
  const campo = document.getElementById(tipo === "pix" ? "pix-valor" : "lanc-valor");
  if (campo && campo.focus) {
    try { campo.focus({ preventScroll: true }); } catch (e) { campo.focus(); }
  }
}
/* v.157: botão de Finanças saiu da tela inicial a pedido do Júlio;
   Novo lançamento continua dentro de Finanças. */
/* v.124: "Início" no final de cada área volta à tela inicial. */
document.querySelectorAll("[data-inicio]").forEach(function (btn) {
  btn.addEventListener("click", function () { abrirTela("hoje"); window.scrollTo(0, 0); });
});
try {
  const ultima = localStorage.getItem("meu-dia-ultima-tela");
  /* v.164/v.181: Planilhas e Postagens saíram do menu (Júlio,
     01 e 02/01/2027); se era a última tela guardada, abre em Hoje
     em vez de tentar tela sem botão. Dados preservados. */
  if (ultima && ultima !== "planilhas" && ultima !== "postagens") abrirTela(ultima);
} catch (e) {}

/* ---------- cabeçalho e rede ---------- */
/* v.149: última sincronização sempre visível no topo, letra
   pequena. A hora só anda após sincronização CONFIRMADA (fila
   vazia e nenhuma falha); pendente e falha aparecem ao lado, sem
   fingir sucesso. Registro anterior a esta versão é dito como
   anterior, nunca como confirmado. */
function formatarDataHoraSync(iso) {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  return d.toLocaleString("pt-BR", { day: "2-digit", month: "2-digit",
    year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit" });
}
function textoUltimaSyncTopo() {
  let sincronizandoAgora = false;
  try { sincronizandoAgora = !!_sincronizando; } catch (e) {}
  const partes = [estado.ultimaSyncConfirmada
    ? "Última sincronização confirmada: " + formatarDataHoraSync(estado.ultimaSyncConfirmada)
    : "Ainda sem sincronização confirmada neste aparelho" +
      (estado.ultimaSync
        ? " · último registro anterior: " + formatarDataHoraSync(estado.ultimaSync)
        : "")];
  const nPend = (estado.fila || []).length;
  if (nPend) partes.push("⚠ " + nPend + " aguardando envio");
  if (estado.ultimoErroSync) partes.push("⚠ falha na última tentativa");
  if (sincronizandoAgora) partes.push("sincronizando…");
  return partes.join(" · ");
}
function desenharUltimaSyncTopo() {
  const el = document.getElementById("ultima-sync-topo");
  if (el) { el.textContent = textoUltimaSyncTopo(); el.hidden = false; }
}
function desenharCabecalho() {
  const agora = new Date();
  document.getElementById("data-hoje").textContent =
    agora.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  desenharUltimaSyncTopo();
}
window.addEventListener("online", desenharCabecalho);
window.addEventListener("offline", desenharCabecalho);

/* v.140: notificações enxutas (pedido do Júlio, 31/12 21h06 — tirar a
   "notificação das cinco linhas" e dar opção de apagar). Antes eram
   dois parágrafos empilhados no topo de toda tela (fila + última
   sincronização + erro inteiro), ocupando cerca de cinco linhas no
   celular. Agora é UMA linha curta + botão "Apagar notificações".
   Apagar guarda só a assinatura do aviso exibido: não apaga dados,
   lançamentos, pendentes da fila nem o erro guardado. Se houver
   pendente/conflito/duplicação/erro ainda ativo, ele continua
   indicado numa linha curta; aviso só informativo some de vez até
   aparecer algo novo (contagem ou erro diferente volta a mostrar). */
function dadosNotificacoes() {
  const nConflitos = (estado.fila || []).filter(function (i) { return i.conflito; }).length;
  const nDuplicados = possiveisDuplicados().length;
  const nFila = (estado.fila || []).length;
  const erro = estado.ultimoErroSync || "";
  return { nFila: nFila, nConflitos: nConflitos, nDuplicados: nDuplicados,
    erro: erro, ativo: !!(nFila || nConflitos || nDuplicados || erro),
    assinatura: [nFila, nConflitos, nDuplicados, erro].join("|") };
}
function notificacoesForamApagadas() {
  return !!estado.notificacoesApagadas &&
    estado.notificacoesApagadas === dadosNotificacoes().assinatura;
}
function apagarNotificacoes() {
  estado.notificacoesApagadas = dadosNotificacoes().assinatura;
  salvar();
  desenharFila();
  if (typeof desenharFinancas === "function") desenharFinancas();
}
function desenharFila() {
  desenharUltimaSyncTopo();
  if (typeof desenharAvisoMedicacoes === "function") desenharAvisoMedicacoes();
  const topo = document.getElementById("fila-topo");
  const caixaNotif = document.getElementById("notificacoes-topo");
  const btnApagar = document.getElementById("btn-apagar-notificacoes");
  if (topo) {
    const d = dadosNotificacoes();
    const apagadas = notificacoesForamApagadas();
    const partes = [];
    if (d.nFila) partes.push("⚠ " + d.nFila +
      (d.nFila === 1 ? " item aguardando" : " itens aguardando") + " sincronização");
    if (d.nConflitos) partes.push(d.nConflitos +
      (d.nConflitos === 1 ? " conflito para decidir" : " conflitos para decidir"));
    if (d.nDuplicados) partes.push(d.nDuplicados +
      (d.nDuplicados === 1 ? " possível duplicação" : " possíveis duplicações") + " em Finanças");
    if (d.erro) partes.push(apagadas
      ? "erro de sincronização ativo"
      : "erro: " + (d.erro.length > 90 ? d.erro.slice(0, 90) + "…" : d.erro));
    if (!partes.length) partes.push(estado.ultimaSync
      ? "✓ Em dia · última sincronização " +
        new Date(estado.ultimaSync).toLocaleString("pt-BR",
          { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })
      : "Ainda não sincronizou neste aparelho");
    topo.textContent = partes.join(" · ");
    topo.className = "status " + (d.ativo ? "offline" : "online");
    // Apagou e não há nada ativo: a área some. Apagou com algo ativo:
    // fica só a linha curta (sem botão, já foi apagado).
    const esconderTudo = apagadas && !d.ativo;
    if (caixaNotif) caixaNotif.hidden = esconderTudo;
    topo.hidden = esconderTudo;
    if (btnApagar) btnApagar.hidden = apagadas;
  }
  const btnApagarNotif = document.getElementById("btn-apagar-notificacoes");
  if (btnApagarNotif && !btnApagarNotif.__ligado) {
    btnApagarNotif.__ligado = true;
    btnApagarNotif.addEventListener("click", apagarNotificacoes);
  }
  const el = document.getElementById("fila-status");
  if (el) el.textContent = estado.fila.length === 0
    ? "Nada esperando sincronização."
    : estado.fila.length + (estado.fila.length === 1 ? " item esperando" : " itens esperando") + " para sincronizar com o Google.";
  // Conflitos fora das finanças (postagens, tarefas, agenda, notas...):
  // mesma caixa vermelha e mesmos botões de decisão, aqui em Ajustes.
  // Os de finanças continuam em Finanças, sem duplicar.
  const caixa = document.getElementById("fila-conflitos");
  if (caixa) {
    const tiposFinancas = ["financa", "cartao", "transferencia", "conta-pagar-nova",
      "conta-pagar-baixa", "conta-pagar-editar", "conta-pagar-excluir",
      "remover-linha-historica", "excluir-transacao", "editar-transacao", "mover-transacao",
      "restaurar-transacao", "limite-cartao", "alerta-config"];
    const conflitos = (estado.fila || []).filter(function (i) {
      return i.conflito && tiposFinancas.indexOf(i.tipo) < 0;
    });
    caixa.innerHTML = conflitos.map(function (i) {
      const d = i.conflito.detalhe || {};
      return '<div style="background:#fef2f2;border:2px solid #b91c1c;padding:12px;border-radius:10px;margin-top:8px;font-size:17px">' +
        "<strong>⚠ Conflito — preciso da sua decisão.</strong><br>" +
        escHtml(i.conflito.mensagem || "") +
        (d.planilha ? "<br><strong>No Google:</strong> " + escHtml(d.planilha) : "") +
        (d.tentativa ? "<br><strong>O que você tentou:</strong> " + escHtml(d.tentativa) : "") +
        '<div class="fin-item-acoes" style="margin-top:10px">' +
        '<button data-conflito-manter="' + escHtml(i.id) + '" style="padding:16px;font-size:18px;border-radius:12px">Manter o do Google</button>' +
        '<button data-conflito-aplicar="' + escHtml(i.id) + '" style="padding:16px;font-size:18px;border-radius:12px">Aplicar o meu</button>' +
        "</div></div>";
    }).join("");
  }
}

/* ---------- Hoje: compromissos (Agenda) e tarefas (Tarefas) ---------- */
function ordenarFeitasPorBaixo(lista) {
  return lista.slice().sort(function (a, b) { return (a.feita ? 1 : 0) - (b.feita ? 1 : 0); });
}
function pedirNovaData(rotulo, dataAtual) {
  const resposta = prompt(rotulo + "\nNova data (dia/mês/ano):", dataBR(dataAtual || hojeISO()));
  if (resposta === null) return null;
  const m = resposta.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!m) { alert("Não entendi a data. Escreva assim: 29/12/2026"); return null; }
  return m[3] + "-" + m[2].padStart(2, "0") + "-" + m[1].padStart(2, "0");
}
function botaoAdiarTarefa(t) {
  const b = document.createElement("button");
  b.className = "adiar"; b.textContent = "Adiar";
  b.setAttribute("aria-label", "Adiar tarefa: " + t.texto);
  b.addEventListener("click", function () {
    const nova = pedirNovaData("Adiar a tarefa “" + t.texto + "” para quando?", t.data);
    if (!nova) return;
    guardarComFeedback(b, { executar: function () {
      const anterior = t.data || "";
      t.data = nova;
      desenharTarefas(); desenharPrazos(); desenharCompromissos(); desenharResumo();
      enfileirar({ tipo: "tarefa-adiar", tarefaId: t.id, texto: t.texto, data: nova,
        anterior: anterior, googleId: t.googleId || null });
    } });
  });
  return b;
}
function botaoAdiarCompromisso(c) {
  const b = document.createElement("button");
  b.className = "adiar"; b.textContent = "Adiar";
  b.setAttribute("aria-label", "Adiar compromisso: " + c.texto);
  b.addEventListener("click", function () {
    const nova = pedirNovaData("Adiar o compromisso “" + c.texto + "” (" + c.hora + ") para quando?", c.data);
    if (!nova) return;
    guardarComFeedback(b, { executar: function () {
      const anterior = c.data || "";
      c.data = nova;
      desenharCompromissos(); desenharResumo();
      enfileirar({ tipo: "compromisso-adiar", compromissoId: c.id, texto: c.texto, data: nova,
        hora: c.hora, anterior: anterior, googleId: c.googleId || null });
    } });
  });
  return b;
}
/* ---------- v.152: tique de mão dupla (agenda e tarefas) ----------
   Tarefa ticada conclui no Google Tasks (status completed; desfazer
   volta para needsAction). Evento ticado NÃO é apagado nem muda de
   título/hora: ganha uma marca invisível no próprio evento do Google
   Agenda (extendedProperties.private.meuDiaConcluido, com data e hora
   do tique), some da lista do dia aqui e no painel, e o histórico
   continua no Google Agenda. Desfazer tira a marca. Sem internet, o
   tique fica na fila e vai na sincronização; última anotação vence. */
function registrarConcluidoHoje(tipo, item, mae) {
  const hoje = hojeISO();
  estado.concluidosHoje = (estado.concluidosHoje || []).filter(function (r) {
    return r.data === hoje && !(r.tipo === tipo &&
      ((r.googleId && item.googleId && r.googleId === item.googleId) || r.id === item.id));
  });
  estado.concluidosHoje.push({ tipo: tipo, id: item.id, googleId: item.googleId || null,
    texto: item.texto, data: hoje, hora: item.hora || "", em: new Date().toISOString(),
    maeId: mae ? mae.id : null, maeGoogleId: mae ? (mae.googleId || null) : null,
    maeTexto: mae ? mae.texto : "" });
}
function tirarRegistroConcluido(tipo, item) {
  estado.concluidosHoje = (estado.concluidosHoje || []).filter(function (r) {
    return !(r.tipo === tipo &&
      ((r.googleId && item.googleId && r.googleId === item.googleId) || r.id === item.id));
  });
}
function concluirTarefa(t, marcada) {
  const anterior = !!t.feita;
  t.feita = marcada;
  if (marcada) registrarConcluidoHoje("tarefa", t); else tirarRegistroConcluido("tarefa", t);
  desenharTarefas(); desenharPrazos(); desenharResumo();
  enfileirar({ tipo: "tarefa-feita", tarefaId: t.id, texto: t.texto, feita: t.feita,
    anterior: anterior, googleId: t.googleId || null });
}
function concluirSubtarefa(t, sub, marcada) {
  const anterior = !!sub.feita;
  sub.feita = marcada;
  if (marcada) registrarConcluidoHoje("subtarefa", sub, t);
  else tirarRegistroConcluido("subtarefa", sub);
  desenharTarefas(); desenharPrazos(); desenharResumo();
  enfileirar({ tipo: "subtarefa-feita", tarefaId: t.id, subId: sub.id, texto: sub.texto,
    feita: sub.feita, anterior: anterior, googleId: sub.googleId || null });
}
function concluirEvento(c, marcado) {
  c.concluido = marcado;
  if (marcado) registrarConcluidoHoje("evento", c); else tirarRegistroConcluido("evento", c);
  desenharCompromissos(); desenharResumo();
  enfileirar({ tipo: "evento-concluido", compromissoId: c.id, texto: c.texto,
    data: c.data, hora: c.hora, concluido: marcado, googleId: c.googleId || null });
}
function caixaTique(rotulo, aoTicar) {
  const check = document.createElement("input");
  check.type = "checkbox"; check.checked = false;
  check.setAttribute("aria-label", rotulo);
  check.addEventListener("change", function () {
    const marcada = check.checked;
    guardarComFeedback(check, { executar: function () { aoTicar(marcada); } });
  });
  return check;
}
function desenharCompromissos() {
  /* v.157: eventos de hoje na lista suspensa de Eventos; quem desenha
     é desenharResumo (eventos + concluídos hoje com desfazer). */
  desenharResumo();
}
function desenharProximos() {
  const ul = document.getElementById("lista-proximos");
  if (!ul) return;
  const hoje = hojeISO();
  const itens = [];
  estado.compromissos
    .filter(c => c.data > hoje)
    .forEach(c => itens.push({ data: c.data, texto: c.hora + " — " + c.texto, compromisso: c }));
  estado.tarefas
    .filter(t => !t.feita && t.data && t.data > hoje && !t.exemplo)
    .forEach(t => itens.push({ data: t.data, texto: t.texto + " (tarefa)", tarefa: t }));
  itens.sort((a, b) => a.data.localeCompare(b.data) || a.texto.localeCompare(b.texto));
  ul.innerHTML = "";
  if (!itens.length) {
    ul.innerHTML = '<li class="vazio">Nada nos próximos dias. Sincronize para trazer do Google Agenda e do Google Tarefas.</li>';
    return;
  }
  let dataAtual = "";
  itens.forEach(function (item) {
    if (item.data !== dataAtual) {
      dataAtual = item.data;
      const cab = document.createElement("li");
      cab.innerHTML = "<strong>" + dataBR(item.data) + "</strong>";
      ul.appendChild(cab);
    }
    const li = document.createElement("li");
    li.textContent = item.texto + " ";
    if (item.compromisso) li.appendChild(botaoAdiarCompromisso(item.compromisso));
    if (item.tarefa) li.appendChild(botaoAdiarTarefa(item.tarefa));
    ul.appendChild(li);
  });
}
(document.getElementById("form-compromisso") || document.createElement("form")).addEventListener("submit", function (ev) {
  ev.preventDefault();
  const texto = document.getElementById("novo-compromisso").value.trim();
  const data = document.getElementById("compromisso-data").value || hojeISO();
  const hora = document.getElementById("compromisso-hora").value;
  guardarComFeedback(botaoDoFormulario(ev), {
    executar: function () {
      if (!texto) return false;
      if (!hora) { alert("Compromisso precisa de hora para ir ao Google Agenda. Sem hora, lance como tarefa."); return false; }
      const compromisso = { id: novoId(), texto: texto, data: data, hora: hora };
      estado.compromissos.push(compromisso);
      desenharCompromissos();
      enfileirar({ tipo: "compromisso-novo", compromissoId: compromisso.id, texto: texto, data: data, hora: hora });
    },
    limpar: function () { document.getElementById("novo-compromisso").value = ""; }
  });
});

function cartaoTarefa(t) {
  const cartao = document.createElement("div");
  cartao.className = "cartao tarefa" + (t.feita ? " feita" : "");
  const linha = document.createElement("div");
  linha.className = "linha-tarefa";
  const check = document.createElement("input");
  check.type = "checkbox"; check.checked = !!t.feita;
  check.setAttribute("aria-label", "Marcar como feita: " + t.texto);
  check.addEventListener("change", function () {
    const marcada = check.checked;
    guardarComFeedback(check, { executar: function () { concluirTarefa(t, marcada); } });
  });
  const span = document.createElement("span");
  span.className = "texto";
  const vencida = !t.feita && t.data && t.data < hojeISO();
  span.textContent = t.texto + (t.data ? " — " + dataBR(t.data) : "") + (vencida ? " (vencida)" : "");
  if (vencida) span.classList.add("vencida");
  if (t.exemplo) span.innerHTML += ' <span class="exemplo">EXEMPLO</span>';
  const apagar = document.createElement("button");
  apagar.className = "apagar"; apagar.textContent = "✕";
  apagar.setAttribute("aria-label", "Apagar tarefa: " + t.texto);
  apagar.addEventListener("click", function () {
    if (!confirm("Apagar a tarefa “" + t.texto + "” deste aparelho?")) return;
    guardarComFeedback(apagar, { sincroniza: false, executar: function () {
      estado.tarefas = estado.tarefas.filter(x => x.id !== t.id);
      desenharTarefas(); desenharPrazos();
    } });
  });
  linha.append(check, span); // v.152: tique encerra a tarefa (mão dupla)
  cartao.appendChild(linha);

  const ul = document.createElement("ul");
  ul.className = "lista subtarefas";
  (t.subtarefas || []).filter(x => !x.feita).forEach(function (sub) {
    const li = document.createElement("li");
    const c = document.createElement("input");
    c.type = "checkbox"; c.checked = !!sub.feita;
    c.setAttribute("aria-label", "Marcar subtarefa como feita: " + sub.texto);
    c.addEventListener("change", function () {
      const marcada = c.checked;
      guardarComFeedback(c, { executar: function () {
        concluirSubtarefa(t, sub, marcada);
      } });
    });
    const txt = document.createElement("span");
    txt.className = "texto"; txt.textContent = sub.texto;
    li.append(c, txt);
    ul.appendChild(li);
  });
  cartao.appendChild(ul);

  return cartao;
}
function desenharTarefas() {
  const caixa = document.getElementById("lista-tarefas");
  const hoje = hojeISO();
  const deHoje = estado.tarefas
    .filter(t => !t.feita && (!t.data || t.data <= hoje))
    .sort((a, b) => String(a.data).localeCompare(String(b.data)));
  caixa.innerHTML = "";
  if (!deHoje.length) {
    caixa.innerHTML = '<p class="vazio">Nenhuma tarefa para hoje. Escreva a primeira aqui em cima, ou veja os Prazos.</p>';
    return;
  }
  deHoje.forEach(t => caixa.appendChild(cartaoTarefa(t)));
}
function desenharPrazos() {
  const caixa = document.getElementById("lista-prazos");
  const hoje = hojeISO();
  const comData = estado.tarefas
    .filter(t => t.data && (t.data > hoje || (t.data < hoje && !t.feita)))
    .sort((a, b) => String(a.data).localeCompare(String(b.data)));
  caixa.innerHTML = "";
  if (!comData.length) {
    caixa.innerHTML = '<p class="vazio">Nenhum prazo futuro nem vencido. Tarefas com data futura aparecem aqui.</p>';
    return;
  }
  ordenarFeitasPorBaixo(comData).forEach(function (t) {
    const cartao = cartaoTarefa(t);
    if (!t.feita && t.data < hoje) cartao.classList.add("vencida-cartao");
    const pendentes = (t.subtarefas || []).filter(x => !x.feita).length;
    const resumo = document.createElement("p");
    resumo.className = "ajuda";
    resumo.textContent = pendentes === 0 ? "Sem subtarefas pendentes."
      : pendentes + (pendentes === 1 ? " subtarefa pendente." : " subtarefas pendentes.");
    cartao.appendChild(resumo);
    caixa.appendChild(cartao);
  });
}
(document.getElementById("form-tarefa") || document.createElement("form")).addEventListener("submit", function (ev) {
  ev.preventDefault();
  const campo = document.getElementById("nova-tarefa");
  const texto = campo.value.trim();
  const data = document.getElementById("nova-tarefa-data").value || hojeISO();
  guardarComFeedback(botaoDoFormulario(ev), {
    executar: function () {
      if (!texto) return false;
      const tarefa = { id: novoId(), texto: texto, feita: false, data: data, subtarefas: [] };
      estado.tarefas.push(tarefa);
      desenharTarefas(); desenharPrazos();
      enfileirar({ tipo: "tarefa-nova", tarefaId: tarefa.id, texto: texto, data: data });
    },
    limpar: function () { campo.value = ""; }
  });
});

/* ---------- Estudos (v.123): 15 trilhas + cronograma no Docs ---------- */
function desenharTrilha() {
  const dia = new Date().getDay();
  const atual = Math.min(15, Math.max(1, estado.trilhaAtual || 1));
  const trilha = TRILHAS_ESTUDOS[atual - 1];
  const materia = document.getElementById("materia-hoje");
  if (materia) materia.textContent = (dia === 2 || dia === 5 || dia === 0)
    ? "Dia livre — sem estudo programado"
    : "Trilha " + atual + " — " + trilha.titulo;
  const horario = document.getElementById("horario-estudo");
  if (horario) horario.textContent = RITMO_ESTUDOS[dia];
  const textoAtual = document.getElementById("trilha-atual-texto");
  if (textoAtual) textoAtual.textContent = "Trilha " + atual + " de 15 — " + trilha.titulo;
  const resumoAtual = document.getElementById("trilha-atual-resumo");
  if (resumoAtual) resumoAtual.textContent = trilha.fase + ". " + trilha.resumo;
  const sel = document.getElementById("trilha-atual-select");
  if (sel) {
    if (!sel.options || sel.options.length !== 15) {
      sel.innerHTML = TRILHAS_ESTUDOS.map(function (t, i) {
        return '<option value="' + (i + 1) + '">Trilha ' + (i + 1) + " — " +
          escHtml(t.titulo) + "</option>";
      }).join("");
    }
    sel.value = String(atual);
    sel.onchange = function () {
      const n = parseInt(sel.value, 10);
      if (n >= 1 && n <= 15) { estado.trilhaAtual = n; salvar(); desenharTrilha(); }
    };
  }
  const btnAnt = document.getElementById("trilha-anterior");
  if (btnAnt) { btnAnt.disabled = atual <= 1; btnAnt.onclick = function () {
    if (estado.trilhaAtual > 1) { estado.trilhaAtual--; salvar(); desenharTrilha(); } }; }
  const btnProx = document.getElementById("trilha-proxima");
  if (btnProx) { btnProx.disabled = atual >= 15; btnProx.onclick = function () {
    if (estado.trilhaAtual < 15) { estado.trilhaAtual++; salvar(); desenharTrilha(); } }; }
  const listaTrilhas = document.getElementById("lista-trilhas");
  if (listaTrilhas) {
    listaTrilhas.innerHTML = TRILHAS_ESTUDOS.map(function (t, i) {
      const n = i + 1;
      return '<details class="trilha-item' + (n === atual ? " trilha-atual" : "") + '"' +
        (n === atual ? " open" : "") + "><summary>" +
        (n === atual ? "▶ " : "") + "Trilha " + n + " — " + escHtml(t.titulo) +
        '</summary><p class="ajuda"><strong>' + escHtml(t.fase) + ".</strong> " +
        escHtml(t.resumo) + "</p>" +
        '<p class="ajuda">Atividade e revisão no cronograma: ' +
        '<a href="' + CRONOGRAMA_DOC_URL + '" target="_blank" rel="noopener">abrir no Google Docs</a>.</p></details>';
    }).join("");
  }
  const indicacao = document.getElementById("indicacao-hoje");
  if (indicacao) {
    indicacao.innerHTML = "";
    const itens = (dia === 2 || dia === 5 || dia === 0)
      ? ["Descanso. Se quiser, só reler a síntese anterior por 10 minutos — sem obrigação."]
      : ["Trilha " + atual + " — " + trilha.titulo + ": " + trilha.resumo,
         "Leitura lenta, parágrafo por parágrafo; síntese com as suas palavras no caderno único.",
         "Feche com a atividade da trilha e marque Teoria/Questões/Revisão na planilha de estudos."];
    itens.forEach(function (item) {
      const li = document.createElement("li");
      li.textContent = item;
      indicacao.appendChild(li);
    });
  }
  const ul = document.getElementById("semana-estudos");
  if (ul) {
    ul.innerHTML = "";
    [1, 2, 3, 4, 5, 6, 0].forEach(function (d) {
      const li = document.createElement("li");
      li.textContent = DIAS[d] + " — " + RITMO_ESTUDOS[d];
      if (d === dia) li.className = "hoje-semana";
      ul.appendChild(li);
    });
  }
  const hoje = hojeISO();
  if (!estado.blocos[hoje]) estado.blocos[hoje] = [false, false, false];
  const caixa = document.getElementById("blocos");
  caixa.innerHTML = "";
  estado.blocos[hoje].forEach(function (feito, i) {
    const li = document.createElement("li");
    li.style.cssText = "background:var(--cartao);border:1px solid var(--borda);border-radius:12px;padding:13px 14px;margin-bottom:9px;display:flex;gap:12px;align-items:center;list-style:none";
    if (feito) li.classList.add("feita");
    const check = document.createElement("input");
    check.type = "checkbox"; check.checked = feito;
    check.style.cssText = "width:30px;height:30px;accent-color:var(--verde)";
    check.addEventListener("change", function () {
      const marcado = check.checked;
      guardarComFeedback(check, { sincroniza: false, executar: function () {
        estado.blocos[hoje][i] = marcado; desenharTrilha();
      } });
    });
    const span = document.createElement("span");
    span.textContent = "Bloco " + (i + 1) + " — 30 minutos" + (i < 2 ? " (depois, 5 de pausa)" : "");
    li.append(check, span);
    caixa.appendChild(li);
  });
}


/* ---------- Editar postagens pelo app (decisão do Júlio, 28/12) ----------
   Ele pode relocar tema da caixa de entrada para postagens e decidir o
   status: POSTADO, CONSTRUÇÃO ou PROGRAMADO, com data e hora.
   A mudança entra na fila e vai para a planilha POSTAGENS na sincronização. */
function campoEditor(rotulo, tipo, valor) {
  const wrap = document.createElement("label");
  wrap.className = "editor-campo";
  wrap.textContent = rotulo;
  const inp = document.createElement(tipo === "select" ? "select" : "input");
  if (tipo !== "select") inp.type = tipo;
  if (valor) inp.value = valor;
  wrap.appendChild(inp);
  return { wrap: wrap, inp: inp };
}
function seletorStatus(atual) {
  const sel = document.createElement("select");
  ["PROGRAMADO", "CONSTRUÇÃO", "POSTADO"].forEach(function (op) {
    const o = document.createElement("option"); o.value = op; o.textContent = op;
    if (op === atual) o.selected = true;
    sel.appendChild(o);
  });
  return sel;
}
function dataParaInput(dataTexto) {
  const m = String(dataTexto || "").match(/(\d{2})\/(\d{2})\/(\d{4})/);
  return m ? m[3] + "-" + m[2] + "-" + m[1] : "";
}
function editorPostagem(p) {
  const det = document.createElement("details");
  det.className = "editor";
  const sum = document.createElement("summary");
  sum.textContent = "Alterar";
  det.appendChild(sum);
  const statusAtual = ["PROGRAMADO", "CONSTRUÇÃO", "POSTADO"].indexOf(String(p.status).toUpperCase()) >= 0
    ? String(p.status).toUpperCase() : "PROGRAMADO";
  const sel = seletorStatus(statusAtual);
  const campoStatus = document.createElement("label");
  campoStatus.className = "editor-campo"; campoStatus.textContent = "Status";
  campoStatus.appendChild(sel);
  const campoData = campoEditor("Data", "date", dataParaInput(p.dataTexto));
  const campoHora = campoEditor("Hora", "time", p.hora || "");
  const btn = document.createElement("button");
  btn.className = "grande"; btn.textContent = "Salvar alteração";
  btn.addEventListener("click", function () {
    const dataTexto = campoData.inp.value ? dataBR(campoData.inp.value) : "";
    const horaNova = campoHora.inp.value || "";
    guardarComFeedback(btn, { executar: function () {
      enfileirar({ tipo: "postagem-status", titulo: p.titulo, status: sel.value,
        dataTexto: dataTexto, hora: horaNova,
        anterior: { status: String(p.status || "").trim(), dataTexto: String(p.dataTexto || "").trim(),
                    hora: String(p.hora || "").trim() } });
      p.status = sel.value;
      if (dataTexto) p.dataTexto = dataTexto;
      if (horaNova) p.hora = horaNova;
      desenharTudo();
    } });
  });
  det.append(campoStatus, campoData.wrap, campoHora.wrap, btn);
  return det;
}
function editorCaixa(tema) {
  const det = document.createElement("details");
  det.className = "editor";
  const sum = document.createElement("summary");
  sum.textContent = "Mover para postagens";
  det.appendChild(sum);
  const campoDisc = campoEditor("Disciplina", "text", "");
  const sel = seletorStatus("PROGRAMADO");
  const campoStatus = document.createElement("label");
  campoStatus.className = "editor-campo"; campoStatus.textContent = "Status";
  campoStatus.appendChild(sel);
  const campoData = campoEditor("Data", "date", "");
  const campoHora = campoEditor("Hora", "time", "");
  const btn = document.createElement("button");
  btn.className = "grande"; btn.textContent = "Mover";
  btn.addEventListener("click", function () {
    const dataTexto = campoData.inp.value ? dataBR(campoData.inp.value) : "";
    const disciplina = campoDisc.inp.value.trim();
    const horaNova = campoHora.inp.value || "";
    guardarComFeedback(btn, { executar: function () {
      enfileirar({ tipo: "postagem-mover", titulo: tema,
        disciplina: disciplina, status: sel.value,
        dataTexto: dataTexto, hora: horaNova });
      estado.caixaEntrada = (estado.caixaEntrada || []).filter(function (t) { return t !== tema; });
      estado.postagens.push({ id: novoId(), disciplina: disciplina,
        titulo: tema, data: "", status: sel.value, dataTexto: dataTexto, hora: horaNova });
      desenharTudo();
    } });
  });
  det.append(campoDisc.wrap, campoStatus, campoData.wrap, campoHora.wrap, btn);
  return det;
}


/* ---------- v.128: postagens não somem sem ação do Júlio ----------
   Causas encontradas: (1) a sincronização substituía a lista inteira
   pelo que a leitura trouxesse — leitura vazia/parcial ou item ainda
   pendente na fila (mover/status aguardando envio) fazia tema sumir
   da tela; (2) a caixa de entrada era substituída mesmo vazia;
   (3) o redesenho fechava os <details> abertos (Planilhas/Postagens).
   Regra: leitura vazia preserva a tela; leitura que traz menos da
   metade dos temas reais é tratada como parcial e os que faltam são
   mantidos (com aviso); tema com alteração pendente na fila nunca
   some. Exclusão pequena feita na planilha (1–2 temas) continua
   valendo — a última anotação manda. */
function mesclarPostagensLidas(novas, atuais, fila) {
  const reais = (atuais || []).filter(function (x) { return x && !x.exemplo; });
  if (!novas || novas.length === 0) {
    return { lista: reais.length ? atuais : (novas || []), parcial: false };
  }
  const titulosNovos = {};
  novas.forEach(function (x) { titulosNovos[String(x.titulo || "").trim()] = true; });
  const pendentes = {};
  (fila || []).forEach(function (i) {
    if (i.tipo === "postagem-mover" || i.tipo === "postagem-status") {
      pendentes[String(i.titulo || "").trim()] = true;
    }
  });
  const faltando = reais.filter(function (x) {
    return !titulosNovos[String(x.titulo || "").trim()];
  });
  const parcial = reais.length >= 4 && novas.length * 2 < reais.length;
  const manter = faltando.filter(function (x) {
    return parcial || pendentes[String(x.titulo || "").trim()];
  });
  return { lista: novas.concat(manter), parcial: parcial && manter.length > 0 };
}
function mesclarCaixaLida(temas, atuais, postagens, fila) {
  const naPostagem = {};
  (postagens || []).forEach(function (x) {
    if (x && !x.exemplo) naPostagem[String(x.titulo || "").trim()] = true;
  });
  const pendentes = {};
  (fila || []).forEach(function (i) {
    if (i.tipo === "tema-caixa") pendentes[String(i.tema || "").trim()] = true;
  });
  if (!temas || temas.length === 0) {
    // Leitura vazia: preserva a caixa da tela, menos o que já virou postagem.
    return (atuais || []).filter(function (t) { return !naPostagem[String(t).trim()]; });
  }
  const lidos = {};
  temas.forEach(function (t) { lidos[String(t).trim()] = true; });
  const extras = (atuais || []).filter(function (t) {
    const k = String(t).trim();
    return !lidos[k] && !naPostagem[k] && pendentes[k];
  });
  return temas.concat(extras);
}

/* ---------- Postagens ---------- */
function desenharPostagens() {
  const programados = document.getElementById("lista-programados");
  const construcao = document.getElementById("lista-construcao");
  const postados = document.getElementById("lista-postados");
  if (!programados || !construcao || !postados) return;
  programados.innerHTML = ""; construcao.innerHTML = ""; postados.innerHTML = "";
  let qtdProg = 0, qtdCons = 0, qtdP = 0;
  function chaveData(p) {
    const m = String(p.dataTexto || "").match(/(\d{2})\/(\d{2})\/(\d{4})/);
    return m ? m[3] + m[2] + m[1] : "00000000";
  }
  const ordenadas = estado.postagens.slice().sort(function (a, b) {
    const pa = String(a.status).toUpperCase().indexOf("POSTADO") === 0;
    const pb = String(b.status).toUpperCase().indexOf("POSTADO") === 0;
    if (pa && pb) return chaveData(b).localeCompare(chaveData(a)); // postadas: mais recente em cima
    if (!pa && !pb) return chaveData(a).localeCompare(chaveData(b)); // a postar: fila cronológica
    return pa ? 1 : -1;
  });
  ordenadas.forEach(function (p) {
    const postado = String(p.status).toUpperCase().indexOf("POSTADO") === 0;
    const li = document.createElement("li");
    li.className = "cartao-item";
    const topo = document.createElement("div");
    topo.className = "cartao-topo";
    const quando = document.createElement("strong");
    const dataMostra = p.dataTexto || (p.data ? dataBR(p.data) : "");
    quando.textContent = postado
      ? "Postado em " + (dataMostra || "data não anotada")
      : "Programado para " + (dataMostra || "sem data") + (p.hora ? " às " + p.hora : "");
    const emConstrucao = !postado &&
      String(p.status).toUpperCase().indexOf("CONSTRU") === 0;
    li.className = "cartao-item " + (postado ? "item-postado"
      : emConstrucao ? "item-construcao" : "item-programado");
    const selo = document.createElement("span");
    selo.className = "selo " + (postado ? "selo-ok"
      : emConstrucao ? "selo-construcao" : "selo-programado");
    selo.textContent = p.status || (postado ? "POSTADO" : "A POSTAR");
    topo.append(quando, selo);
    const titulo = document.createElement("div");
    titulo.className = "cartao-titulo";
    titulo.textContent = p.titulo;
    if (p.exemplo) titulo.innerHTML += ' <span class="exemplo">EXEMPLO</span>';
    li.append(topo, titulo);
    if (p.disciplina) {
      const disc = document.createElement("div");
      disc.className = "cartao-linha";
      disc.textContent = "Disciplina: " + p.disciplina;
      li.appendChild(disc);
    }
    li.appendChild(editorPostagem(p));
    if (postado) { postados.appendChild(li); qtdP++; }
    else if (emConstrucao) { construcao.appendChild(li); qtdCons++; }
    else { programados.appendChild(li); qtdProg++; }
  });
  const qp = document.getElementById("qtd-programados");
  if (qp) qp.textContent = qtdProg ? "(" + qtdProg + ")" : "";
  const qc = document.getElementById("qtd-construcao");
  if (qc) qc.textContent = qtdCons ? "(" + qtdCons + ")" : "";
  if (!qtdProg) programados.innerHTML = '<li class="vazio">Nenhum tema programado. Sincronize para trazer da planilha.</li>';
  if (!qtdCons) construcao.innerHTML = '<li class="vazio">Nenhum tema em construção.</li>';
  if (!qtdP) postados.innerHTML = '<li class="vazio">Nenhum postado por aqui ainda.</li>';
  const caixa = document.getElementById("lista-caixa-entrada");
  if (caixa) {
    caixa.innerHTML = "";
    (estado.caixaEntrada || []).forEach(function (tema) {
      const li = document.createElement("li");
      const span = document.createElement("span");
      span.className = "texto";
      span.textContent = tema;
      li.appendChild(span);
      li.appendChild(editorCaixa(tema));
      caixa.appendChild(li);
    });
    if (!estado.caixaEntrada || estado.caixaEntrada.length === 0) {
      caixa.innerHTML = '<li class="vazio">Caixa de entrada vazia por aqui. Sincronize para trazer da planilha.</li>';
    }
  }
}

/* ---------- Diário ---------- */
function lerHorarios(texto) {
  const horarios = texto.split(",").map(function (h) { return h.trim(); })
    .filter(function (h) { return /^\d{1,2}:\d{2}$/.test(h); })
    .map(function (h) { const p = h.split(":"); return p[0].padStart(2, "0") + ":" + p[1]; });
  return Array.from(new Set(horarios)).sort();
}
/* v.135: Diário compacto (pedido do Júlio, 31/12/2026): Adicionar
   sintomas no topo; medicação numa caixa suspensa só — ele escolhe
   acrescentar ou retirar e só aparecem os campos da ação escolhida,
   sem seção separada e sem lista de nome e horário. Aviso de
   sincronização visível e curto, campos em branco depois de salvar.
   Medicações, horários, registros de dose, sintomas, fila pendente
   e a sincronização com a planilha Controle de medicação continuam
   como estavam; relatório fora do app, só na planilha. */
function desenharAvisoMedicacoes() {
  const el = document.getElementById("medicacoes-sync");
  if (!el) return;
  const pendentes = (estado.fila || []).length;
  if (estado.medicacoesNaoSincronizadas || pendentes > 0) {
    el.textContent = navigator.onLine
      ? "⏳ Esperando sincronizar."
      : "📴 Guardado neste aparelho. Sincroniza quando a internet voltar.";
  } else if (estado.ultimaSync) {
    el.textContent = "✓ Sincronizado às " +
      new Date(estado.ultimaSync).toLocaleTimeString("pt-BR",
        { hour: "2-digit", minute: "2-digit" }) + ".";
  } else {
    el.textContent = "Ainda não sincronizou neste aparelho.";
  }
}
function limparCamposMedicacao() {
  const nome = document.getElementById("nova-medicacao-nome");
  const horarios = document.getElementById("nova-medicacao-horarios");
  const escolha = document.getElementById("retirar-medicacao");
  if (nome) nome.value = "";
  if (horarios) horarios.value = "";
  if (escolha) escolha.value = "";
}
function aposMudarMedicacao() {
  estado.medicacoesNaoSincronizadas = true;
  desenharDiario();
  desenharAvisoMedicacoes();
  if (navigator.onLine && estado.config && estado.config.clientId) {
    clearTimeout(window.__syncMedTimer);
    window.__syncMedTimer = setTimeout(function () { sincronizar("medicacao"); }, 800);
  }
}
function desenharAcaoMedicacao() {
  const acao = document.getElementById("acao-medicacao");
  const painelAcrescentar = document.getElementById("painel-acrescentar-medicacao");
  const painelRetirar = document.getElementById("painel-retirar-medicacao");
  if (!acao || !painelAcrescentar || !painelRetirar) return;
  const retirar = acao.value === "retirar";
  painelAcrescentar.hidden = retirar;
  painelRetirar.hidden = !retirar;
}
(document.getElementById("acao-medicacao") || document.createElement("select")).addEventListener("change", desenharAcaoMedicacao);
function desenharMedicacoes() {
  desenharAcaoMedicacao();
  const escolha = document.getElementById("retirar-medicacao");
  if (escolha) {
    const escolhida = escolha.value || "";
    const tem = (estado.medicacoes || []).length > 0;
    escolha.innerHTML = '<option value="">' +
      (tem ? "Escolha a medicação" : "Nenhuma medicação") + "</option>" +
      (estado.medicacoes || []).map(function (med) {
        return '<option value="' + escHtml(med.id) + '">' +
          escHtml(med.nome) + "</option>";
      }).join("");
    // A escolha dele não some num redesenho (sincronização): só volta
    // ao "Escolha a medicação" depois de acrescentar ou retirar.
    escolha.value = (estado.medicacoes || []).some(function (m) {
      return m.id === escolhida; }) ? escolhida : "";
    escolha.disabled = !tem;
    const btnRetirar = document.getElementById("btn-retirar-medicacao");
    if (btnRetirar) btnRetirar.disabled = !tem;
  }
  desenharAvisoMedicacoes();
}
(document.getElementById("btn-retirar-medicacao") || document.createElement("button")).addEventListener("click", function (ev) {
  const escolha = document.getElementById("retirar-medicacao");
  const id = escolha ? escolha.value : "";
  const med = (estado.medicacoes || []).find(function (m) { return m.id === id; });
  if (!med) { alert("Escolha a medicação para retirar."); return; }
  if (!confirm("Retirar " + med.nome + "? O que já foi registrado continua guardado.")) return;
  guardarComFeedback(ev.currentTarget || document.getElementById("btn-retirar-medicacao"), {
    sucesso: "✓ Salvo neste aparelho.",
    executar: function () {
      estado.medicacoes = estado.medicacoes.filter(function (m) { return m.id !== med.id; });
      aposMudarMedicacao();
    },
    limpar: limparCamposMedicacao });
});
(document.getElementById("form-medicacao") || document.createElement("form")).addEventListener("submit", function (ev) {
  ev.preventDefault();
  const nome = document.getElementById("nova-medicacao-nome").value.trim();
  const horarios = lerHorarios(document.getElementById("nova-medicacao-horarios").value);
  guardarComFeedback(botaoDoFormulario(ev), {
    sucesso: "✓ Salvo neste aparelho.",
    executar: function () {
      if (!nome) return false;
      if (horarios.length === 0) { alert("Escreva o horário assim: 06:00"); return false; }
      estado.medicacoes.push({ id: novoId(), nome: nome, horarios: horarios, dose: "" });
      aposMudarMedicacao();
    },
    limpar: limparCamposMedicacao });
});
/* v.125 — ciclo do dia: completo só quando TODAS as doses das
   medicações cadastradas estiverem registradas. O acompanhamento
   (botões de dose) continua como estava. */
function cicloDosesHoje() {
  const hoje = hojeISO();
  const dosesHoje = estado.doses[hoje] || {};
  let total = 0, tomadas = 0;
  (estado.medicacoes || []).forEach(function (med) {
    (med.horarios || []).forEach(function (hora) {
      total++;
      if (dosesHoje[med.id + "|" + hora]) tomadas++;
    });
  });
  return { total: total, tomadas: tomadas, completo: total > 0 && tomadas === total };
}

/* ---------- v.128: registro escrito do ciclo da medicação ----------
   Ao registrar a última dose programada do dia (ou ao fechar o ciclo
   com todas as doses, se a última já tinha sido registrada antes),
   entra na fila um resumo textual do dia para a aba "Registro
   Escrito" da planilha do Diário (B=Data, C=Registro). O texto nasce
   só dos registros reais conhecidos (aparelho + planilha na hora do
   envio): dose que falta é "não tomou", atraso é registrado mais de
   30 minutos depois do horário previsto. Nada é inventado e, se já
   houver resumo daquele dia na planilha, não duplica. */
function horaCurta(h) {
  const m = String(h || "").match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return String(h || "");
  return m[2] === "00" ? m[1].padStart(2, "0") + "h" : m[1].padStart(2, "0") + ":" + m[2];
}
function minutosDe(h) {
  const m = String(h || "").match(/^(\d{1,2}):(\d{2})$/);
  return m ? parseInt(m[1], 10) * 60 + parseInt(m[2], 10) : null;
}
function dosesProgramadasDoDia(data) {
  const doDia = (estado.doses && estado.doses[data]) || {};
  const lista = [];
  (estado.medicacoes || []).forEach(function (med) {
    (med.horarios || []).forEach(function (hora) {
      lista.push({ medicacao: med.nome, previsto: hora,
        registrado: doDia[med.id + "|" + hora] || null });
    });
  });
  return lista.sort(function (a, b) {
    return String(a.previsto).localeCompare(String(b.previsto));
  });
}
function gerarTextoRegistroEscrito(doses) {
  if (!doses || doses.length === 0) return "";
  const ultima = doses[doses.length - 1].previsto;
  const variasMeds = doses.some(function (d) {
    return d.medicacao !== doses[0].medicacao;
  });
  const nome = function (d) { return variasMeds ? d.medicacao + " das " : ""; };
  const problemas = [];
  doses.forEach(function (d) {
    if (!d.registrado) {
      problemas.push("não tomou " + (variasMeds ? nome(d) : "") + horaCurta(d.previsto));
    } else if (minutosDe(d.registrado) !== null && minutosDe(d.previsto) !== null &&
               minutosDe(d.registrado) - minutosDe(d.previsto) > 30) {
      problemas.push("atrasou a " + (variasMeds ? "da " + d.medicacao + " " : "") +
        "das " + horaCurta(d.previsto) + " (tomou " + d.registrado + ")");
    }
  });
  if (problemas.length === 0) return "Ciclo completo do dia.";
  const completo = doses.every(function (d) { return !!d.registrado; });
  return "Medicação: " + problemas.join("; ") +
    (completo ? "; ciclo completo do dia." : ".");
}
function talvezEnfileirarRegistroEscrito(data, horaQueAcabouDeRegistrar) {
  const doses = dosesProgramadasDoDia(data);
  if (doses.length === 0) return false;
  const ultima = doses[doses.length - 1].previsto;
  const cicloCompleto = doses.every(function (d) { return !!d.registrado; });
  const ultimaRegistrada = doses.some(function (d) {
    return d.previsto === ultima && !!d.registrado;
  });
  if (!(horaQueAcabouDeRegistrar === ultima || (cicloCompleto && ultimaRegistrada))) {
    return false;
  }
  if ((estado.fila || []).some(function (i) {
    return i.tipo === "registro-escrito" && i.data === data;
  })) return false;
  enfileirar({ tipo: "registro-escrito", data: data, hora: horaAgora(),
    texto: gerarTextoRegistroEscrito(doses), doses: doses });
  return true;
}
/* v.188: um toque registra a dose com a hora atual do aparelho,
   sem pedir que Júlio digite a hora. Se a dose já estiver
   registrada, o toque não troca a hora: corrigir fica escondido
   atrás da opção “Corrigir”, fora da tela principal. */
function registrarDoseAutomatica(med, hora, hoje, agora) {
  if (!estado.doses[hoje]) estado.doses[hoje] = {};
  const chave = med.id + "|" + hora;
  if (estado.doses[hoje][chave]) return estado.doses[hoje][chave];
  const horaRegistro = agora || horaAgora();
  estado.doses[hoje][chave] = horaRegistro;
  enfileirar({ tipo: "dose", data: hoje, medicacao: med.nome,
    dose: med.dose || "", horarioPrevisto: hora,
    horarioRegistrado: horaRegistro });
  talvezEnfileirarRegistroEscrito(hoje, hora);
  return horaRegistro;
}
function corrigirHoraDose(med, hora, hoje, novaHora) {
  const m = String(novaHora || "").trim().match(/^(\d{1,2})[:h](\d{2})?$/);
  if (!m) return null;
  const horaRegistro = String(m[1]).padStart(2, "0") + ":" + (m[2] || "00");
  if (!estado.doses[hoje]) estado.doses[hoje] = {};
  const chave = med.id + "|" + hora;
  const anterior = estado.doses[hoje][chave] || "";
  if (anterior === horaRegistro) return horaRegistro;
  estado.doses[hoje][chave] = horaRegistro;
  enfileirar({ tipo: "dose", data: hoje, medicacao: med.nome,
    dose: med.dose || "", horarioPrevisto: hora,
    horarioRegistrado: horaRegistro, corrigir: true,
    horaAnterior: anterior });
  /* Resumo do dia ainda pendente acompanha a hora corrigida. */
  (estado.fila || []).forEach(function (i) {
    if (i.tipo !== "registro-escrito" || i.data !== hoje) return;
    i.doses = dosesProgramadasDoDia(hoje);
    i.texto = gerarTextoRegistroEscrito(i.doses);
    i.hora = horaAgora();
  });
  talvezEnfileirarRegistroEscrito(hoje, hora);
  return horaRegistro;
}
/* v.189: desmarcar de verdade. Antes só apagava no aparelho e a
   leitura da planilha trazia a dose de volta (registro fantasma).
   Agora sai do aparelho, cancela dose ainda pendente da mesma dose
   e entra na fila para apagar a linha na planilha Controle de
   medicação e deixar a correção no Diário de sintomas. */
function desmarcarDose(med, hora, hoje) {
  if (!estado.doses[hoje]) estado.doses[hoje] = {};
  const chave = med.id + "|" + hora;
  const anterior = estado.doses[hoje][chave] || "";
  if (!anterior) return false;
  delete estado.doses[hoje][chave];
  estado.fila = (estado.fila || []).filter(function (i) {
    return !(i.tipo === "dose" && i.data === hoje &&
      i.medicacao === med.nome && i.horarioPrevisto === hora);
  });
  (estado.fila || []).forEach(function (i) {
    if (i.tipo !== "registro-escrito" || i.data !== hoje) return;
    i.doses = dosesProgramadasDoDia(hoje);
    i.texto = gerarTextoRegistroEscrito(i.doses);
    i.hora = horaAgora();
  });
  enfileirar({ tipo: "dose-desmarcar", data: hoje, medicacao: med.nome,
    dose: med.dose || "", horarioPrevisto: hora, horaAnterior: anterior });
  return true;
}

/* v.190: dois aparelhos, anotação mais recente vence. A leitura
   da planilha reconcilia as doses de hoje: dose que saiu da
   planilha (desmarcada no outro aparelho) sai também daqui, e
   hora corrigida lá atualiza aqui. Só fica o que está pendente
   neste aparelho (dose ainda na fila esperando sincronizar);
   desmarcar pendente aqui também continua valendo. */
function reconciliarDosesHoje(linhas, hoje) {
  if (!estado.doses[hoje]) estado.doses[hoje] = {};
  const hojeBR = dataBR(hoje);
  const naPlanilha = {};
  (linhas || []).forEach(function (linha) {
    if (!linha || String(linha[1] || "").trim() !== hojeBR) return;
    const nome = String(linha[2] || "").trim().toLowerCase();
    const previsto = String(linha[3] || "").trim();
    const registrado = String(linha[4] || "").trim();
    if (!nome || !previsto || !registrado) return;
    const med = estado.medicacoes.find(function (m) {
      const n = m.nome.toLowerCase();
      return nome === n || nome.indexOf(n + " — dose:") === 0;
    });
    naPlanilha[(med ? med.id : nome) + "|" + previsto] = registrado;
  });
  estado.medicacoes.forEach(function (med) {
    med.horarios.forEach(function (hora) {
      const chave = med.id + "|" + hora;
      const pendente = (estado.fila || []).find(function (i) {
        return (i.tipo === "dose" || i.tipo === "dose-desmarcar") &&
          i.data === hoje && i.horarioPrevisto === hora &&
          i.medicacao === med.nome;
      });
      if (pendente && pendente.tipo === "dose-desmarcar") {
        delete estado.doses[hoje][chave];
      } else if (pendente && pendente.tipo === "dose") {
        if (pendente.horarioRegistrado) estado.doses[hoje][chave] = pendente.horarioRegistrado;
      } else if (naPlanilha[chave]) {
        estado.doses[hoje][chave] = naPlanilha[chave];
      } else {
        delete estado.doses[hoje][chave];
      }
    });
  });
  return estado.doses[hoje];
}
/* v.190: desmarcação feita depois, em outro aparelho, fica
   registrada no Diário de sintomas com data e hora na marca.
   Dose antiga ainda pendente neste aparelho não ressuscita
   por cima dessa desmarcação mais recente. */
function desmarcacaoPosteriorNoDoc(textoDoc, dataTexto, horarioPrevisto, criadoEm) {
  const texto = String(textoDoc || "");
  const horaCurtaPrevisto = String(horarioPrevisto || "").replace(":00", "h");
  const agulha = "dose das " + horaCurtaPrevisto + " desmarcada no app";
  let pos = texto.indexOf(agulha);
  const criado = criadoEm ? new Date(criadoEm) : null;
  while (pos >= 0) {
    const trecho = texto.slice(pos, pos + 220);
    const m = trecho.match(/\[(\d{2}):(\d{2}) - (\d{2})\/(\d{2})\/(\d{4}) - registro pelo app:/);
    if (m && (m[3] + "/" + m[4] + "/" + m[5]) === dataTexto) {
      const quando = new Date(Number(m[5]), Number(m[4]) - 1, Number(m[3]),
        Number(m[1]), Number(m[2]));
      if (!criado || isNaN(criado) || quando.getTime() >= criado.getTime()) return true;
    }
    pos = texto.indexOf(agulha, pos + agulha.length);
  }
  return false;
}
function desenharDiario() {
  const hoje = hojeISO();
  if (!estado.doses[hoje]) estado.doses[hoje] = {};
  const caixa = document.getElementById("doses");
  caixa.innerHTML = "";
  estado.medicacoes.forEach(function (med) {
    med.horarios.forEach(function (hora) {
      const chave = med.id + "|" + hora;
      const registrada = estado.doses[hoje][chave];
      const btn = document.createElement("button");
      btn.className = "dose" + (registrada ? " tomada" : "");
      btn.textContent = registrada
        ? "✓ Você já tomou a " + med.nome + " das " + hora.replace(":00", "h") + " — registrada às " + registrada
        : med.nome + " das " + hora.replace(":00", "h") + " — ainda não registrada. Toque quando tomar";
      btn.addEventListener("click", function () {
        /* Já registrada: toque acidental não troca a hora nem
           desmarca. Corrigir/desmarcar fica atrás de “Corrigir”. */
        if (estado.doses[hoje][chave]) return;
        guardarComFeedback(btn, { executar: function () {
          registrarDoseAutomatica(med, hora, hoje);
          desenharDiario();
        } });
      });
      const bloco = document.createElement("div");
      bloco.className = "dose-bloco";
      bloco.appendChild(btn);
      if (registrada) {
        const btnDesmarcar = document.createElement("button");
        btnDesmarcar.type = "button";
        btnDesmarcar.className = "dose-desmarcar";
        btnDesmarcar.textContent = "Desmarcar esta dose";
        btnDesmarcar.addEventListener("click", function () {
          if (!confirm("Desmarcar a " + med.nome + " das " +
              hora.replace(":00", "h") + ", registrada às " + registrada +
              "? Ela volta a ficar como ainda não registrada.")) return;
          guardarComFeedback(btnDesmarcar, { executar: function () {
            desmarcarDose(med, hora, hoje);
            desenharDiario();
          } });
        });
        bloco.appendChild(btnDesmarcar);
        const corrigir = document.createElement("details");
        corrigir.className = "dose-corrigir";
        const titulo = document.createElement("summary");
        titulo.textContent = "Corrigir";
        corrigir.appendChild(titulo);
        const btnHora = document.createElement("button");
        btnHora.type = "button";
        btnHora.className = "dose-corrigir-btn";
        btnHora.textContent = "Corrigir a hora registrada";
        btnHora.addEventListener("click", function () {
          const resposta = prompt(
            "Hora em que você tomou a " + med.nome + " das " +
            hora.replace(":00", "h") + ":", registrada);
          if (resposta === null) return;
          guardarComFeedback(btnHora, { executar: function () {
            if (!corrigirHoraDose(med, hora, hoje, resposta)) {
              alert("Não entendi a hora. Escreva assim: 06:00");
              return false;
            }
            desenharDiario();
          } });
        });
        corrigir.appendChild(btnHora);
        bloco.appendChild(corrigir);
      }
      caixa.appendChild(bloco);
    });
  });
  if (estado.medicacoes.length === 0) {
    caixa.innerHTML = '<p class="vazio">Nenhuma medicação cadastrada. Acrescente em “Medicações”.</p>';
  }
  const ciclo = cicloDosesHoje();
  const elCiclo = document.getElementById("ciclo-doses");
  if (elCiclo) {
    /* v.128: pendente do Diário visível na própria tela (app na rua,
       sem internet): dose/resumo guardados aqui esperando sincronizar. */
    const pendDiario = (estado.fila || []).filter(function (i) {
      return i.tipo === "dose" || i.tipo === "dose-desmarcar" || i.tipo === "registro-escrito" || i.tipo === "sintoma";
    }).length;
    elCiclo.textContent = (ciclo.total === 0 ? ""
      : ciclo.completo
        ? "✓ Ciclo de hoje completo: " + ciclo.tomadas + " de " + ciclo.total + " doses registradas."
        : "Ciclo de hoje: " + ciclo.tomadas + " de " + ciclo.total +
          " doses registradas. O ciclo só fecha quando todas estiverem registradas.") +
      (pendDiario ? " ⏳ " + pendDiario + (pendDiario === 1
        ? " registro guardado neste aparelho, esperando sincronizar."
        : " registros guardados neste aparelho, esperando sincronizar.") : "");
  }
  desenharMedicacoes();
  desenharRegistroEscrito();
  /* v.134: relatório fora da tela (pedido do Júlio, 31/12/2026:
     "Retira esse relatório daqui! Já o temos na planilha!"). Os
     cartões de sintomas recentes não aparecem mais aqui; anotar em
     "Adicionar sintomas" continua igual, e estado.sintomas, a fila
     pendente e o relatório na planilha Controle de medicação ficam
     guardados como estavam — nada é apagado. */
}
(document.getElementById("form-sintoma") || document.createElement("form")).addEventListener("submit", function (ev) {
  ev.preventDefault();
  const campo = document.getElementById("novo-sintoma");
  const texto = campo.value.trim();
  guardarComFeedback(botaoDoFormulario(ev), {
    executar: function () {
      if (!texto) return false;
      const agora = new Date();
      const anotacao = {
        id: novoId(), data: hojeISO(),
        hora: String(agora.getHours()).padStart(2, "0") + ":" + String(agora.getMinutes()).padStart(2, "0"),
        texto: texto
      };
      estado.sintomas.push(anotacao);
      desenharDiario();
      enfileirar({ tipo: "sintoma", codigo: anotacao.id, data: anotacao.data, hora: anotacao.hora, texto: texto });
    },
    limpar: function () { campo.value = ""; }
  });
});

/* ---------- Finanças (planilha nova: RESUMO/EXTRATO/CARTÃO) ---------- */
/* v.125 — bancos: BANCOS = os da planilha (saldo/histórico, inclui
   Santander); bancosOpcoes = os das listas de escolha, que ele pode
   adicionar/retirar sem apagar nada. */
function bancosAtuais() { return BANCOS.slice(); }
function bancoValido(banco) {
  const b = normalizarBanco(banco);
  return BANCOS.indexOf(b) >= 0 ? b : "";
}
function bancosConhecidos() {
  const todos = [];
  const por = function (b) { if (b && todos.indexOf(b) < 0) todos.push(b); };
  (estado.bancos || []).forEach(por);
  bancosAtuais().forEach(por);
  Object.keys(estado.saldosBancos || {}).forEach(por);
  Object.keys(estado.extratoBancos || {}).forEach(por);
  const legado = estado.legadoFinancas || {};
  Object.keys(legado.saldosBancos || {}).forEach(por);
  Object.keys(legado.extratoBancos || {}).forEach(por);
  return todos;
}
function nomeBanco(banco) { return normalizarBanco(banco) || banco; }
function normalizarBanco(banco) {
  const b = String(banco || "").trim().toUpperCase();
  if (!b) return null;
  if (b === "ITAÚ" || b === "ITAU") return "Itaú";
  if (b === "INTER") return "Inter";
  if (b === "SANTANDER") return "Santander";
  if (b === "JOTA") return "Jota";
  const daLista = bancosAtuais().concat(estado.bancos || [], BANCOS_HISTORICO).find(function (x) {
    return String(x).trim().toUpperCase() === b;
  });
  // Banco fora das listas (retirado por ele ou vindo da planilha):
  // o nome é preservado como está, para o histórico nunca sumir.
  return daLista || String(banco || "").trim();
}
/* Bancos são fixos (Itaú/Jota/Inter): sem adicionar/retirar na tela,
   para app e planilha ficarem iguais. */
function adicionarBancoOpcao(nome) {
  return { ok: false, motivo: "Os bancos são Itaú, Jota e Inter." };
}
function retirarBancoOpcao(nome) {
  return { ok: false, motivo: "Os bancos são Itaú, Jota e Inter." };
}
function valorPlanilha(texto) {
  if (typeof texto === "number") return texto;
  if (!texto) return 0;
  const bruto = String(texto).replace(/[R$\s]/g, "");
  // pt-BR formatado ("1.234,56"): ponto é milhar, vírgula é decimal.
  // Sem vírgula ("176.13"): ponto é decimal — não multiplicar por 100.
  const limpo = bruto.indexOf(",") >= 0
    ? bruto.replace(/\./g, "").replace(",", ".")
    : bruto;
  const v = parseFloat(limpo);
  return isNaN(v) ? 0 : v;
}
function escHtml(t) {
  return String(t == null ? "" : t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function pendentesFila(tipos) {
  return (estado.fila || []).filter(function (i) { return tipos.indexOf(i.tipo) >= 0 && !i.conflitoEmBranco; });
}
/* ---------- v.118: datas suspeitas e duplicado parecido ---------- */
// Data fora do razoável (ano muito antigo/futuro, inválida) é DESTACADA
// para o Júlio conferir — nunca corrigida sozinha. Ex.: 10/01/2007.
/* v.142 — data digitada direto na planilha: aceita 12/1/2027,
   10/01/27 e 10/01 sem ano. Sem ano: ano corrente; se essa data
   neste ano já passou há mais de ~6 meses, é do ano seguinte
   (ele digitou 10/01 em 31/12/2026 querendo 10/01/2027). Data
   recente sem ano continua neste ano. Nunca inventa data vazia. */
function analisarData(texto, referencia) {
  const t = String(texto || "").trim();
  let ano = 0, mes = 0, dia = 0, m = null, semAno = false;
  if ((m = t.match(/^(\d{1,2})[\/.-](\d{1,2})(?:[\/.-](\d{2,4}))?$/))) {
    dia = +m[1]; mes = +m[2];
    if (m[3]) { ano = +m[3]; if (ano < 100) ano += 2000; }
    else semAno = true;
  }
  else if ((m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/))) { ano = +m[1]; mes = +m[2]; dia = +m[3]; }
  else return null;
  const valida = function (a) {
    const d = new Date(a, mes - 1, dia);
    return (d.getFullYear() === a && d.getMonth() === mes - 1 &&
      d.getDate() === dia) ? d : null;
  };
  if (!semAno) return valida(ano);
  const hoje = referencia instanceof Date ? referencia : new Date();
  let d = valida(hoje.getFullYear());
  if (!d) return valida(hoje.getFullYear() + 1); // ex.: 29/02
  const meiaNoite = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
  if (meiaNoite - d > 183 * 24 * 60 * 60 * 1000) {
    d = valida(hoje.getFullYear() + 1) || d;
  }
  return d;
}
function datasIguaisTexto(a, b) {
  // "10/01" na planilha e "10/01/2027" na tela são a mesma data.
  const ta = String(a || "").trim(), tb = String(b || "").trim();
  if (ta === tb) return true;
  if (!ta || !tb) return false;
  const da = analisarData(ta), db = analisarData(tb);
  return !!(da && db && da.getTime() === db.getTime());
}
/* v.142 — linha digitada na planilha sem ID APP: identidade estável
   derivada do conteúdo (+ ocorrência, p/ duas linhas idênticas não
   colidirem), para exibir e não duplicar a cada sincronização.
   A leitura NÃO carimba ID na planilha: sincronizar não escreve
   (risco de corrida com a digitação dele; última anotação vence).
   O ID é carimbado só quando ele edita/move a linha pelo app, com
   a linha já reivindicada — aí é escrita pedida por ele. */
function identidadeLinhaSemId(l, ocorrencia) {
  const base = [celulaTexto(l[0]), celulaTexto(l[1]),
    centavos(valorPlanilha(l[2])), centavos(valorPlanilha(l[3])),
    normalizarSituacao(l[5]), celulaTexto(l[7]),
    celulaTexto(l[8]) || "Conta", celulaTexto(l[9])].join("|");
  let h = 5381;
  for (let i = 0; i < base.length; i++) h = ((h * 33) ^ base.charCodeAt(i)) >>> 0;
  return "sem-id:" + h.toString(36) + (ocorrencia ? "#" + (ocorrencia + 1) : "");
}
function dataSuspeita(texto) {
  const t = String(texto || "").trim();
  if (!t) return ""; // v.138: data opcional — sem data, sem aviso/cobrança
  const d = analisarData(t);
  if (!d) return "data que não entendi";
  const anoAtual = new Date().getFullYear();
  if (d.getFullYear() < anoAtual - 2) return "ano muito antigo — confira";
  if (d.getFullYear() > anoAtual + 3) return "ano muito longe — confira";
  return "";
}
function avisoDataHtml(texto) {
  const motivo = dataSuspeita(texto);
  return motivo
    ? ' <span style="background:#fef3c7;border:2px solid #b45309;border-radius:8px;padding:2px 8px;font-weight:700">⚠ confira a data: ' +
      escHtml(motivo) + "</span>"
    : "";
}
function normalizarDescricao(t) {
  return String(t || "").toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/\[app:[^\]]+\]/g, " ")
    .replace(/\(\d{1,2}:\d{2}\)\s*$/, " ")
    .replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
}
function descricaoParecida(a, b) {
  const na = normalizarDescricao(a), nb = normalizarDescricao(b);
  if (!na || !nb) return false;
  if (na === nb) return true;
  if (na.length >= 4 && nb.length >= 4 && (na.indexOf(nb) >= 0 || nb.indexOf(na) >= 0)) return true;
  const pa = na.split(" ").filter(function (p) { return p.length > 2; });
  const pb = nb.split(" ").filter(function (p) { return p.length > 2; });
  if (!pa.length || !pb.length) return false;
  const comuns = pa.filter(function (p) { return pb.indexOf(p) >= 0; }).length;
  return comuns >= Math.ceil(Math.min(pa.length, pb.length) * 0.6);
}
function mesmaDataTexto(a, b) {
  const da = analisarData(a), db = analisarData(b);
  return !!(da && db && da.getTime() === db.getTime());
}
// Possível duplicado: mesmo banco/cartão + mesmo valor + descrição parecida
// e (mesma data ou descrição igual). Valor igual sozinho NUNCA bloqueia:
// quem decide é o Júlio, vendo o registro parecido.
function parecidoLancamento(novo) {
  const candidatos = [];
  const onde = novo.onde === "cartao" || novo.onde === "cheque" ? novo.onde : "extrato";
  if (onde === "cartao") {
    const movimentos = (estado.cartaoCompleto && estado.cartaoCompleto.length)
      ? estado.cartaoCompleto : (estado.ultimosCartao || []);
    movimentos.forEach(function (l) {
      candidatos.push({ data: l.data, descricao: l.historico, valor: l.valor, onde: "cartao" });
    });
  } else if (onde === "cheque") {
    (estado.chequeCompleto || estado.ultimosCheque || []).forEach(function (l) {
      candidatos.push({ data: l.data, descricao: l.historico,
        valor: l.valor || 0, onde: "cheque" });
    });
  } else {
    (estado.extratoCompleto || []).forEach(function (l) {
      if (l.origem && l.origem !== "Conta") return;
      candidatos.push({ data: l.data, descricao: l.historico, valor: l.valor, onde: "extrato", banco: l.banco || "" });
    });
  }
  (estado.fila || []).forEach(function (i) {
    if (i.tipo === "financa") candidatos.push({ data: dataBR(i.data), descricao: i.historico, valor: i.valor, onde: "extrato", banco: i.banco || "", pendente: true });
    else if (i.tipo === "cartao") candidatos.push({ data: dataBR(i.data), descricao: i.historico, valor: i.valor, onde: "cartao", pendente: true });
    else if (i.tipo === "pagamento-fatura") candidatos.push({ data: dataBR(i.data), descricao: i.historico || "Pagamento fatura", valor: -Math.abs(i.valor), onde: "cartao", pendente: true });
    else if (i.tipo === "cheque") candidatos.push({ data: dataBR(i.data), descricao: i.historico, valor: i.valor, onde: "cheque", pendente: true });
    else if (i.tipo === "conta-pagar-nova") candidatos.push({ data: dataBR(i.data), descricao: i.descricao, valor: -Math.abs(i.valor), onde: "extrato", pendente: true });
  });
  return candidatos.find(function (c) {
    return c.onde === onde && (!novo.banco || !c.banco || bancoValido(c.banco) === bancoValido(novo.banco)) &&
      centavos(Math.abs(c.valor)) === centavos(Math.abs(novo.valor)) &&
      descricaoParecida(c.descricao, novo.descricao) &&
      (mesmaDataTexto(c.data, novo.data) ||
       normalizarDescricao(c.descricao) === normalizarDescricao(novo.descricao));
  }) || null;
}
function parecidoConta(nova) {
  const candidatos = (estado.contasPagar || []).map(function (c) {
    return { data: c.vencimento, descricao: c.descricao, valor: c.valor };
  });
  (estado.fila || []).forEach(function (i) {
    if (i.tipo === "conta-pagar-nova") candidatos.push({
      data: dataBR(i.data), descricao: i.descricao, valor: i.valor, pendente: true });
    if (i.tipo === "financa" && i.situacao === "Previsto" && i.valor < 0) candidatos.push({
      data: dataBR(i.data), descricao: i.historico, valor: Math.abs(i.valor), pendente: true });
  });
  return candidatos.find(function (c) {
    return centavos(Math.abs(c.valor)) === centavos(Math.abs(nova.valor)) &&
      descricaoParecida(c.descricao, nova.descricao) &&
      (mesmaDataTexto(c.data, nova.data) ||
       normalizarDescricao(c.descricao) === normalizarDescricao(nova.descricao));
  }) || null;
}
/* v.149: aviso de duplicado antes de salvar. Igual em descrição
   (normalizada só para comparar: caixa, acento e pontuação não
   contam) e valor, entre o que já se conhece — pendentes deste
   aparelho, extrato lido da planilha e lançamentos locais —
   pergunta "já tem um igual, é outro mesmo?" mostrando o igual
   encontrado. Confirmar grava outro igual (legítimo não é
   bloqueado); cancelar não grava nada. */
function igualLancamento(novo) {
  const desc = normalizarDescricao(novo && novo.descricao);
  if (!desc) return null;
  const candidatos = [];
  (estado.fila || []).forEach(function (i) {
    if (i.tipo === "financa") candidatos.push({ data: dataBR(i.data),
      descricao: i.historico, valor: i.valor, banco: i.banco || "",
      origem: "Conta", fonte: "aguardando envio" });
    else if (i.tipo === "cartao") candidatos.push({ data: dataBR(i.data),
      descricao: i.historico, valor: i.valor, banco: "",
      origem: "Cartão", fonte: "aguardando envio" });
    else if (i.tipo === "pagamento-fatura") candidatos.push({ data: dataBR(i.data),
      descricao: i.historico || "Pagamento fatura", valor: i.valor,
      banco: i.banco || "", origem: "Cartão", fonte: "aguardando envio" });
    else if (i.tipo === "cheque") candidatos.push({ data: dataBR(i.data),
      descricao: i.historico, valor: i.valor, banco: i.banco || "",
      origem: "Cheque especial", fonte: "aguardando envio" });
    else if (i.tipo === "transferencia") candidatos.push({ data: dataBR(i.data),
      descricao: i.historico, valor: i.valor, banco: i.origem || "",
      origem: "Conta", fonte: "aguardando envio" });
    else if (i.tipo === "conta-pagar-nova") candidatos.push({ data: dataBR(i.data),
      descricao: i.descricao, valor: i.valor, banco: i.banco || "",
      origem: "Conta", fonte: "aguardando envio" });
  });
  (estado.extratoCompleto || []).slice().reverse().forEach(function (l) {
    if (["Limite", "Fatura"].indexOf(l.tipoExtrato) >= 0) return;
    candidatos.push({ data: l.data, descricao: l.historico, valor: l.valor,
      banco: l.banco || "", origem: l.origem || "Conta",
      fonte: "confirmado na planilha" });
  });
  (estado.lancamentos || []).slice().reverse().forEach(function (l) {
    candidatos.push({ data: dataBR(l.data), descricao: l.historico,
      valor: l.valor, banco: l.banco || "", origem: "Conta",
      fonte: "neste aparelho" });
  });
  return candidatos.find(function (c) {
    return normalizarDescricao(c.descricao) === desc &&
      centavos(Math.abs(c.valor || 0)) === centavos(Math.abs(novo.valor || 0));
  }) || null;
}
function confirmarAntesDeSalvar(novo) {
  const igual = igualLancamento(novo);
  if (igual) {
    return confirm("⚠ Já tem um igual, é outro mesmo?\n\n" +
      (igual.data || "(sem data)") + " · " + (igual.descricao || "") + " · " +
      reais(Math.abs(igual.valor || 0)) +
      (igual.banco ? " · " + igual.banco : "") +
      (igual.origem ? " · origem " + igual.origem : "") +
      " (" + igual.fonte + ")" +
      "\n\nConfirmar grava outro igual. Cancelar não grava nada.");
  }
  return confirmarParecido(parecidoLancamento(novo), "este lançamento");
}
function confirmarParecido(parecido, rotulo) {
  if (!parecido) return true;
  return confirm("⚠ Já existe um registro parecido:\n\n" +
    (parecido.data || "(sem data)") + " · " + (parecido.descricao || "") + " · " +
    reais(Math.abs(parecido.valor || 0)) +
    (parecido.pendente ? " (aguardando envio)" : " (confirmado na planilha)") +
    "\n\nSalvar " + rotulo + " mesmo assim?");
}
/* ---------- v.126: possível duplicação entre aparelhos ----------
   Revisão independente da v.125: o mesmo lançamento criado
   separadamente em dois aparelhos tem identificadores diferentes,
   então entra duas vezes na planilha. Lançamentos iguais também
   podem ser legítimos (duas coxinhas no mesmo dia), por isso NADA é
   apagado automaticamente por semelhança: o app mostra os registros
   lado a lado, com pendências claras, e quem decide é o Júlio —
   "são dois mesmo" (fica, e o aviso some para aquela quantidade) ou
   "excluir uma cópia" (só a cópia escolhida, pelo fluxo de exclusão
   já existente, com confirmação). Se uma terceira igual aparecer
   depois, o aviso volta. */
function _chaveDuplicado(onde, data, descricao, valor) {
  return [onde, data || "", normalizarDescricao(descricao),
    centavos(valor)].join("|");
}
function possiveisDuplicados() {
  const grupos = {};
  const por = function (entrada) {
    if (!entrada.descricao || !normalizarDescricao(entrada.descricao)) return;
    const chave = _chaveDuplicado(entrada.onde, entrada.data,
      entrada.descricao, entrada.valor);
    if (!grupos[chave]) grupos[chave] = [];
    grupos[chave].push(entrada);
  };
  (estado.extratoCompleto || []).forEach(function (l) {
    if (l.situacao === "Previsto") return;
    if (l.origem && l.origem !== "Conta") return; // cartão/cheque abaixo
    por({ onde: "extrato:" + (bancoValido(l.banco) || "sem-banco"), guia: "EXTRATO", banco: l.banco || "", data: l.data,
      descricao: l.historico, valor: l.valor, obs: l.obs || "",
      origem: "confirmado na planilha" });
  });
  const movimentosCartao = (estado.cartaoCompleto && estado.cartaoCompleto.length)
    ? estado.cartaoCompleto : (estado.ultimosCartao || []);
  movimentosCartao.forEach(function (l) {
    if (l.situacao === "Previsto") return;
    por({ onde: "cartao", guia: "CARTÃO DE CRÉDITO", banco: "", data: l.data,
      descricao: l.historico, valor: l.valor, obs: l.obs || "",
      origem: "confirmado na planilha" });
  });
  (estado.fila || []).forEach(function (i) {
    if (i.tipo === "financa" && i.situacao !== "Previsto") {
      por({ onde: "extrato:" + (bancoValido(i.banco) || "sem-banco"), guia: "EXTRATO", banco: i.banco || "",
        data: dataBR(i.data), descricao: i.historico, valor: i.valor,
        pendente: true, filaId: i.id,
        origem: "aguardando envio neste aparelho" });
    } else if (i.tipo === "cartao" && i.situacao !== "Previsto") {
      por({ onde: "cartao", guia: "CARTÃO DE CRÉDITO", banco: "",
        data: dataBR(i.data), descricao: i.historico, valor: i.valor,
        pendente: true, filaId: i.id,
        origem: "aguardando envio neste aparelho" });
    } else if (i.tipo === "pagamento-fatura") {
      por({ onde: "cartao", guia: "CARTÃO DE CRÉDITO", banco: "",
        data: dataBR(i.data), descricao: i.historico || "Pagamento fatura",
        valor: -Math.abs(i.valor), pendente: true, filaId: i.id,
        origem: "aguardando envio neste aparelho" });
    }
    // Transferência antiga pendente não entra: vira duas pernas que se
    // anulam na conversão, não é duplicação.
  });
  const confirmados = estado.duplicadosConfirmados || [];
  return Object.keys(grupos)
    .filter(function (chave) { return grupos[chave].length > 1; })
    .filter(function (chave) {
      return confirmados.indexOf(chave + "#" + grupos[chave].length) < 0;
    })
    .map(function (chave) {
      return { chave: chave, quantidade: grupos[chave].length,
        registros: grupos[chave] };
    })
    .sort(function (a, b) {
      return String(a.registros[0].data).localeCompare(String(b.registros[0].data));
    });
}
function desenharDuplicados() {
  const caixa = document.getElementById("fin-duplicados");
  if (!caixa) return;
  const grupos = possiveisDuplicados();
  if (!grupos.length) { caixa.innerHTML = ""; return; }
  caixa.innerHTML =
    '<h3 style="background:#92400e;color:#fff;padding:10px;border-radius:10px">' +
    "⚠ Possível duplicação (" + grupos.length + ")</h3>" +
    '<p class="ajuda">Estes lançamentos aparecem mais de uma vez com a mesma data, ' +
    "descrição e valor no mesmo lugar — pode ser o mesmo lançamento criado em dois " +
    "aparelhos, mas também pode ser legítimo. <strong>Não apaguei nada.</strong> " +
    "Confira e decida em cada grupo:</p>" +
    grupos.map(function (grupo) {
      const primeiro = grupo.registros[0];
      const onde = primeiro.onde === "cartao" ? "💳 cartão" : "🧾 extrato" + (primeiro.banco ? " · " + primeiro.banco : " · sem banco");
      return '<div style="background:#fffbeb;border:2px solid #b45309;padding:12px;' +
        'border-radius:10px;margin-top:10px;font-size:17px">' +
        "<strong>" + escHtml(primeiro.data || "sem data") + " · " +
        escHtml(primeiro.descricao || "") + " · " + reais(primeiro.valor) +
        " · " + escHtml(onde) + " — " + grupo.quantidade + " vezes</strong>" +
        "<ul class=\"lista\">" + grupo.registros.map(function (r, indice) {
          const marcador = (String(r.obs || "").match(/\[app:[^\]]+\]/) || [])[0];
          return '<li class="fin-item"><div class="fin-item-texto">' +
            (indice + 1) + ". " + escHtml(r.descricao || "") + " · " +
            reais(r.valor) + " · " + escHtml(r.origem) +
            (marcador ? " · " + escHtml(marcador) : "") + "</div>" +
            '<div class="fin-item-acoes fin-acoes-uma">' +
            (r.pendente
              ? '<button data-duplicado-descartar-pendente="' + escHtml(r.filaId) +
                '">Descartar este pendente</button>'
              : '<button data-duplicado-excluir="' +
                encodeURIComponent(JSON.stringify({ guia: r.guia, banco: r.banco,
                  historico: r.descricao, valor: r.valor,
                  dataOriginal: r.data, obsOriginal: r.obs || "" })) +
                '">Excluir esta cópia</button>') +
            "</div></li>";
        }).join("") + "</ul>" +
        '<div class="fin-item-acoes fin-acoes-uma">' +
        '<button data-duplicado-manter="' + escHtml(grupo.chave + "#" + grupo.quantidade) +
        '" style="padding:16px;font-size:18px;border-radius:12px">' +
        "São " + grupo.quantidade + " mesmo — manter todos</button></div></div>";
    }).join("");
}
function cartaoComPendentes() {
  const c = estado.cartaoNovo || {};
  const conf = { limiteTotal: c.limiteTotal || 0, limiteDisponivel: c.limiteDisponivel || 0,
    divida: c.divida || 0, fatura: c.fatura || 0 };
  const fila = (estado.fila || []).filter(function (i) {
    if (i.conflitoEmBranco) return false;
    return i.tipo === "cartao" || i.tipo === "pagamento-fatura" ||
      ((i.tipo === "excluir-transacao" || i.tipo === "editar-transacao" ||
        i.tipo === "situacao-transacao") &&
       guiaFinancas(i.guia) === "CARTÃO DE CRÉDITO" || i.origem === "Cartão") ||
      (i.tipo === "mover-transacao" &&
       (i.destino === "cartao" || guiaFinancas(i.guia) === "CARTÃO DE CRÉDITO"));
  });
  // Previsto no cartão não mexe em dívida/limite até virar Realizado.
  const delta = fila.reduce(function (a, i) {
    if (i.tipo === "cartao") return a + (i.situacao === "Previsto" ? 0 : (i.valor || 0));
    if (i.tipo === "pagamento-fatura") return a - Math.abs(i.valor || 0);
    if (i.tipo === "excluir-transacao") {
      return i.tipoExtrato === "Limite" ? a : a - (i.valor || 0);
    }
    if (i.tipo === "editar-transacao") return a + ((i.novoValor || 0) - (i.valor || 0));
    if (i.tipo === "situacao-transacao") {
      return a + (i.novaSituacao === "Realizado" ? (i.valor || 0) : -(i.valor || 0));
    }
    if (i.tipo === "mover-transacao" && i.destino === "cartao") return a + Math.abs(i.valor || 0);
    if (i.tipo === "mover-transacao") return a - (i.valor || 0);
    return a;
  }, 0);
  return { confirmado: conf, nPendentes: fila.length, delta: delta,
    comPendentes: { limiteTotal: conf.limiteTotal,
      limiteDisponivel: conf.limiteDisponivel - delta,
      divida: Math.max(0, conf.divida + delta),
      fatura: Math.max(0, conf.fatura + delta) } };
}
function contasPendentesComFila() {
  const conf = (estado.contasPagar || []).filter(function (c) { return c.status === "Pendente"; });
  const totalConf = conf.reduce(function (a, c) { return a + Math.abs(c.valor || 0); }, 0);
  const novas = pendentesFila(["conta-pagar-nova"])
    .concat((estado.fila || []).filter(function (i) {
      return !i.conflitoEmBranco &&
        ((i.tipo === "financa" && i.situacao === "Previsto" && i.valor < 0) ||
        (i.tipo === "cheque" && i.modo === "pagar" && i.situacao === "Previsto"));
    }));
  const baixas = pendentesFila(["conta-pagar-baixa"])
    .concat((estado.fila || []).filter(function (i) {
      return i.tipo === "situacao-transacao" && guiaFinancas(i.guia) === "EXTRATO" &&
        i.novaSituacao === "Realizado" && i.valor < 0;
    }));
  const edicoes = pendentesFila(["conta-pagar-editar"]);
  const exclusoes = pendentesFila(["conta-pagar-excluir"]);
  const totalCom = totalConf
    + novas.reduce(function (a, i) { return a + Math.abs(i.valor || 0); }, 0)
    - baixas.reduce(function (a, i) { return a + Math.abs(i.valor || 0); }, 0)
    + edicoes.reduce(function (a, i) { return a + Math.abs(i.novoValor || 0) - Math.abs(i.valor || 0); }, 0)
    - exclusoes.reduce(function (a, i) { return a + Math.abs(i.valor || 0); }, 0);
  return { confirmado: totalConf, nConfirmadas: conf.length,
    comPendentes: totalCom,
    nPendentes: novas.length + baixas.length + edicoes.length + exclusoes.length,
    nComPendentes: conf.length + novas.length - baixas.length - exclusoes.length };
}
function chequeComPendentes() {
  const c = estado.chequeNovo || {};
  const conf = { limite: c.limite || 0, usado: c.usado || 0,
    disponivel: typeof c.disponivel === "number" ? c.disponivel
      : (c.limite || 0) - (c.usado || 0) };
  const fila = (estado.fila || []).filter(function (i) {
    return i.tipo === "cheque" || i.tipo === "limite-cheque" ||
      ((i.tipo === "excluir-transacao" || i.tipo === "editar-transacao" ||
        i.tipo === "situacao-transacao") && i.origem === "Cheque especial");
  });
  let usado = conf.usado, limite = conf.limite;
  fila.forEach(function (i) {
    if (i.tipo === "limite-cheque") limite = i.valor || 0;
    else if (i.tipo === "cheque" && i.modo === "limite") limite = i.valor || 0;
    else if (i.tipo === "cheque") {
      if (i.situacao !== "Previsto") usado += i.modo === "pagar"
        ? -Math.abs(i.valor || 0) : Math.abs(i.valor || 0);
    }
    else if (i.tipo === "excluir-transacao") usado += i.valor || 0;
    else if (i.tipo === "editar-transacao") usado += (i.valor || 0) - (i.novoValor || 0);
    else if (i.tipo === "situacao-transacao") {
      usado += i.novaSituacao === "Realizado" ? -(i.valor || 0) : (i.valor || 0);
    }
  });
  return { confirmado: conf, nPendentes: fila.length,
    comPendentes: { limite: limite, usado: usado,
      disponivel: limite - usado } };
}
/* v.138: últimos 4 lançamentos unificados (conta/cartão/cheque).
   v.143 (01/01/2027): o bloco saiu da tela a pedido do Júlio; esta
   função não é mais chamada na tela e fica só como registro da
   ordenação (posição na planilha, sem inventar data). Extrato
   completo, pendentes e sincronização não dependem dela. */
function ultimosUnificados(quantos) {
  const pendentes = [];
  (estado.fila || []).slice().reverse().forEach(function (i) {
    if (i.conflitoEmBranco) return;
    if (i.tipo === "financa") pendentes.push({
      historico: i.historico, valor: i.valor, banco: bancoValido(i.banco) || "",
      origem: "Conta", situacao: normalizarSituacao(i.situacao) || "Realizado",
      data: dataBR(i.data), pendente: true });
    else if (i.tipo === "conta-pagar-nova") pendentes.push({
      historico: i.descricao, valor: -Math.abs(i.valor || 0),
      banco: bancoValido(i.banco) || "", origem: "Conta",
      situacao: "Previsto", data: dataBR(i.data), pendente: true });
    else if (i.tipo === "cartao") pendentes.push({
      historico: i.historico, valor: i.valor, banco: "",
      origem: "Cartão", situacao: normalizarSituacao(i.situacao) || "Realizado",
      data: dataBR(i.data), pendente: true });
    else if (i.tipo === "pagamento-fatura") pendentes.push({
      historico: i.historico || "Pagamento fatura", valor: -Math.abs(i.valor || 0),
      banco: bancoValido(i.banco) || "", origem: "Conta",
      situacao: "Realizado", data: dataBR(i.data), pendente: true });
    else if (i.tipo === "cheque") pendentes.push({
      historico: i.historico, valor: i.modo === "pagar"
        ? -Math.abs(i.valor || 0) : Math.abs(i.valor || 0),
      banco: i.modo === "pagar" ? (bancoValido(i.banco) || "") : "",
      origem: "Cheque especial",
      situacao: normalizarSituacao(i.situacao) || "Realizado",
      data: dataBR(i.data), pendente: true });
    else if (i.tipo === "transferencia") pendentes.push({
      historico: i.historico || ("Transferência " + i.origem + " → " + i.destino),
      valor: Math.abs(i.valor || 0), banco: bancoValido(i.destino) || "",
      origem: "Conta", situacao: "Realizado", data: dataBR(i.data),
      pendente: true });
  });
  const confirmados = [];
  (estado.extratoCompleto || []).forEach(function (l, idx) {
    if (["Limite", "Fatura"].indexOf(l.tipoExtrato) >= 0 &&
        l.origem !== "Conta") return;
    const origem = l.origem || "Conta";
    confirmados.push({ historico: l.historico,
      valor: origem === "Conta" ? l.valor : -l.valor,
      banco: bancoValido(l.banco) || "", origem: origem,
      situacao: normalizarSituacao(l.situacao) || "Realizado",
      data: l.data || "", ordem: idx, ordemData: l.ordemData || 0 });
  });
  confirmados.sort(function (a, b) {
    return (b.ordemData - a.ordemData) || (b.ordem - a.ordem);
  });
  return pendentes.concat(confirmados).slice(0, quantos || 4);
}
function saldoConfirmadoFinancas() {
  if (!estado.financasDesatualizada && estado.resumoFinancas &&
      typeof estado.resumoFinancas.saldoHoje === "number") {
    return estado.resumoFinancas.saldoHoje;
  }
  // Antes da primeira leitura boa: total antigo, só para mostrar
  // rotulado como anterior (nunca como número da planilha nova).
  return bancosConhecidos().reduce(function (a, b) {
    return a + ((estado.saldosBancos && estado.saldosBancos[b]) || 0);
  }, 0);
}
function saldoComPendentes() {
  let total = saldoConfirmadoFinancas();
  (estado.fila || []).forEach(function (item) {
    if (item.conflitoEmBranco) return;
    if (item.tipo === "financa") {
      if (item.situacao !== "Previsto") total += item.valor || 0;
    } else if (item.tipo === "pagamento-fatura") {
      total -= Math.abs(item.valor || 0);
    } else if (item.tipo === "cheque") {
      // Uso não mexe na conta; pagar tem perna na Conta (saída do
      // banco), uma vez só — Previsto não mexe no saldo de hoje.
      if (item.modo === "pagar" && item.situacao !== "Previsto") {
        total -= Math.abs(item.valor || 0);
      }
    } else if (item.tipo === "conta-pagar-baixa") {
      total -= Math.abs(item.valor || 0);
    } else if (item.tipo === "situacao-transacao" &&
               guiaFinancas(item.guia) === "EXTRATO" &&
               (!item.origem || item.origem === "Conta")) {
      total += item.novaSituacao === "Realizado" ? (item.valor || 0) : -(item.valor || 0);
    } else if (item.tipo === "excluir-transacao" &&
               guiaFinancas(item.guia) === "EXTRATO" &&
               (!item.origem || item.origem === "Conta")) {
      total -= item.valor || 0;
    } else if (item.tipo === "editar-transacao" &&
               guiaFinancas(item.guia) === "EXTRATO" &&
               (!item.origem || item.origem === "Conta")) {
      total += (item.novoValor || 0) - (item.valor || 0);
    } else if (item.tipo === "mover-transacao") {
      if (guiaFinancas(item.guia) === "EXTRATO") total -= item.valor || 0;
      if (item.destino === "extrato") total -= Math.abs(item.valor || 0);
    }
    // transferência antiga convertida: sai e entra o mesmo valor (zero).
  });
  return total;
}
function saldosComPendentes() {
  const porBanco = {};
  BANCOS.forEach(function (b) {
    porBanco[b] = (estado.saldosBancos && typeof estado.saldosBancos[b] === "number")
      ? estado.saldosBancos[b] : 0;
  });
  let semBanco = (estado.resumoFinancas && typeof estado.resumoFinancas.semBanco === "number")
    ? estado.resumoFinancas.semBanco : 0;
  const soma = function (banco, delta) {
    const b = bancoValido(banco);
    if (b) porBanco[b] += delta; else semBanco += delta;
  };
  (estado.fila || []).forEach(function (item) {
    if (item.conflitoEmBranco) return;
    if (item.tipo === "financa") {
      if (item.situacao !== "Previsto") soma(item.banco, item.valor || 0);
    } else if (item.tipo === "pagamento-fatura") {
      soma(item.banco, -Math.abs(item.valor || 0));
    } else if (item.tipo === "cheque") {
      if (item.modo === "pagar" && item.situacao !== "Previsto") {
        soma(item.banco, -Math.abs(item.valor || 0));
      }
    } else if (item.tipo === "transferencia") {
      soma(item.origem, -Math.abs(item.valor || 0));
      soma(item.destino, Math.abs(item.valor || 0));
    } else if (item.tipo === "conta-pagar-baixa") {
      soma(item.banco, -Math.abs(item.valor || 0));
    } else if (item.tipo === "situacao-transacao" &&
               guiaFinancas(item.guia) === "EXTRATO" &&
               (!item.origem || item.origem === "Conta")) {
      soma(item.banco, item.novaSituacao === "Realizado" ? (item.valor || 0) : -(item.valor || 0));
    } else if (item.tipo === "excluir-transacao" &&
               guiaFinancas(item.guia) === "EXTRATO" &&
               (!item.origem || item.origem === "Conta")) {
      soma(item.banco, -(item.valor || 0));
    } else if (item.tipo === "editar-transacao" &&
               guiaFinancas(item.guia) === "EXTRATO" &&
               (!item.origem || item.origem === "Conta")) {
      soma(item.banco, -(item.valor || 0));
      soma(item.novoBanco !== undefined ? item.novoBanco : item.banco, item.novoValor || 0);
    } else if (item.tipo === "mover-transacao") {
      if (BANCOS.indexOf(item.destino) >= 0) {
        soma(item.banco, -(item.valor || 0)); soma(item.destino, item.valor || 0);
      } else {
        if (guiaFinancas(item.guia) === "EXTRATO") soma(item.banco, -(item.valor || 0));
        if (item.destino === "extrato") soma(item.bancoDestino || item.banco, -Math.abs(item.valor || 0));
      }
    }
  });
  return { total: saldoComPendentes(), porBanco: porBanco, semBanco: semBanco };
}
function situacaoExtrato(l) {
  return normalizarSituacao(l && l.situacao) ||
    (l && l.rotulo === "previsto" ? "Previsto" : "Realizado");
}
/* v.148: Extrato só com não pagas/não ocorridas. Fora: Realizado
   (já dado baixa) e linhas-parâmetro Limite/Fatura. Sem teto de
   quantidade e sem corte por data. Ordem da planilha, mais
   recente em cima. Situação estranha (caixa vazia) fica visível
   para ele conferir/ticar, nunca some em silêncio. */
function extratoSoNaoPagas(lista) {
  return (lista || []).filter(function (l) {
    return ["Limite", "Fatura"].indexOf(l.tipoExtrato) < 0 &&
      situacaoExtrato(l) !== "Realizado";
  }).reverse();
}
function linhaExtratoHtml(l, guia) {
  guia = guiaFinancas(guia);
  const sit = situacaoExtrato(l);
  const ocorreu = sit === "Realizado";
  // v.147/v.148: cartão largo no celular — descrição em linha larga,
  // detalhe (pago/recebido ou ainda não + data + banco/origem) e
  // valor na linha de baixo, Ação embaixo em largura toda. Nada
  // espreme o texto palavra por palavra.
  const detalhe = ocorreu
    ? (l.valor < 0 ? "Pago" : "Recebido") +
      (l.data ? " em " + escHtml(l.data) + avisoDataHtml(l.data) : "")
    : "Ainda não" + (l.data
        ? " · previsto para " + escHtml(l.data) + avisoDataHtml(l.data) : "");
  let mover = "";
  if (guia === "EXTRATO" && (!l.origem || l.origem === "Conta") &&
      l.valor < 0 && ocorreu) {
    mover = '<option value="mover-cartao">Mover p/ cartão</option>';
  } else if (guia === "EXTRATO" && l.origem === "Cartão" &&
      l.valor < 0 && ocorreu && l.tipoExtrato !== "Limite" &&
      l.tipoExtrato !== "Fatura") {
    mover = '<option value="mover-extrato">Mover p/ conta</option>';
  }
  const bancoTxt = (!l.origem || l.origem === "Conta")
    ? escHtml(bancoValido(l.banco) || l.banco || "sem banco — conferir")
    : escHtml(l.origem);
  const moverBanco = guia === "EXTRATO" && (!l.origem || l.origem === "Conta")
    ? BANCOS.filter(function (b) { return b !== bancoValido(l.banco); })
        .map(function (b) {
          return '<option value="mover-banco:' + escHtml(b) + '">Mover p/ ' + escHtml(b) + "</option>";
        }).join("") : "";
  const dados = ' data-banco="' + escHtml(l.banco || "") +
    '" data-hist="' + encodeURIComponent(l.historico || "") +
    '" data-valor="' + l.valor +
    '" data-data="' + escHtml(l.data || "") +
    '" data-obs="' + encodeURIComponent(l.obs || "") +
    '" data-tipo-cartao="' + escHtml(l.tipoCartao || "") +
    '" data-origem="' + escHtml(l.origem || "Conta") +
    '" data-tipo-extrato="' + escHtml(l.tipoExtrato || "") +
    '" data-linha="' + escHtml(l.linhaPlanilha || "") +
    '" data-id-estavel="' + escHtml(l.idEstavel || "") +
    '" data-situacao="' + escHtml(sit) + '"';
  return '<li class="fin-item mov-item">' +
    '<div class="mov-topo">' +
    '<input type="checkbox" class="fin-check" data-check-transacao="' + guia + '"' +
    dados + (ocorreu ? " checked" : "") +
    ' aria-label="Marcar como ' + (l.valor < 0 ? "paga" : "recebida") + ': ' +
    escHtml(l.historico || "") + '">' +
    '<div class="mov-desc">' + (ocorreu ? "✓ " : "") +
    escHtml(l.historico || "") + "</div></div>" +
    '<div class="mov-linha2"><span class="mov-detalhe">' + detalhe +
    " · " + bancoTxt + '</span>' +
    '<strong class="mov-valor' + (l.valor < 0 ? " negativo" : " positivo") +
    '">' + reais(l.valor) + "</strong></div>" +
    '<select class="acao-fin mov-acao" data-acao="' + guia + '"' + dados +
    ' aria-label="Ação: ' + escHtml(l.historico || "") + '">' +
    '<option value="">Ação ▾</option>' +
    '<option value="excluir">Excluir</option>' +
    '<option value="editar">Editar</option>' + mover + moverBanco +
    "</select></li>";
}
/* v.140: Planejamento financeiro fora da tela a pedido do Júlio
   (31/12). estado.planejamentoNovo continua lido da guia PLANEJ.
   só para conferência interna; nada é apagado da planilha. */
function resumoSemBanco() {
  return (estado.resumoFinancas && typeof estado.resumoFinancas.semBanco === "number")
    ? estado.resumoFinancas.semBanco : 0;
}
/* v.149: valor do cartão do topo — negativo em vermelho e com
   sinal (reais já traz o menos); positivo volta ao normal. */
function pintarValorFinancas(id, valor, desatualizada) {
  const e = document.getElementById(id); if (!e) return;
  const negativo = !desatualizada && valor < 0;
  if (e.classList && e.classList.toggle) e.classList.toggle("negativo", negativo);
  e.style.color = negativo ? "#b91c1c" : "";
}
/* v.158 (01/01/2027): embaixo de cada banco, lista suspensa
   retraída com as 4 últimas movimentações daquele banco, só
   leitura do extrato (nada duplica, nada lança). Motivo do Júlio:
   Itaú tinha R$ 1,99 e foi para R$ 1,68; ele teve que ir à
   planilha para lembrar de onde saiu. Quatro, e não seis, para
   caber legível no celular. Fechado continua fechado. */
const MOVIMENTACOES_POR_BANCO = 4;
function dataMovimentacaoBanco(data) {
  const m = String(data || "").match(/(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?/);
  if (!m) return -1;
  let ano = m[3] ? parseInt(m[3], 10) : new Date().getFullYear();
  if (ano < 100) ano += 2000;
  return ano * 10000 + parseInt(m[2], 10) * 100 + parseInt(m[1], 10);
}
function movimentacoesDoBanco(banco) {
  return (estado.extratoCompleto || [])
    .map(function (l, idx) { return { l: l, idx: idx }; })
    .filter(function (x) {
      return (!x.l.origem || x.l.origem === "Conta") &&
        bancoValido(x.l.banco) === banco &&
        ["Limite", "Fatura"].indexOf(x.l.tipoExtrato) < 0;
    })
    .sort(function (a, b) {
      const d = dataMovimentacaoBanco(b.l.data) - dataMovimentacaoBanco(a.l.data);
      return d !== 0 ? d : b.idx - a.idx;
    })
    .slice(0, MOVIMENTACOES_POR_BANCO)
    .map(function (x) { return x.l; });
}
function movimentacoesDoCartao() {
  return (estado.extratoCompleto || [])
    .map(function (l, idx) { return { l: l, idx: idx }; })
    .filter(function (x) {
      return x.l.origem === "Cartão" &&
        ["Limite", "Fatura"].indexOf(x.l.tipoExtrato) < 0;
    })
    .sort(function (a, b) {
      const d = dataMovimentacaoBanco(b.l.data) - dataMovimentacaoBanco(a.l.data);
      return d !== 0 ? d : b.idx - a.idx;
    })
    .slice(0, MOVIMENTACOES_POR_BANCO)
    .map(function (x) { return x.l; });
}
function movimentacoesListaHtml(movs, chave, rotulo) {
  const itens = movs.length ? movs.map(function (l) {
    const sit = situacaoExtrato(l);
    return '<li class="mov-banco-item">' +
      '<span class="mov-banco-desc">' + escHtml(l.historico || "") + "</span>" +
      '<span class="mov-banco-detalhe">' +
        escHtml(l.data || "sem data") + " · " + escHtml(sit) + "</span>" +
      '<strong class="mov-banco-valor' + (l.valor < 0 ? " negativo" : " positivo") + '">' +
        (l.valor > 0 ? "+" : "") + reais(l.valor) + "</strong></li>";
  }).join("") : '<li class="mov-banco-item mov-banco-vazia">Nenhuma movimentação ainda.</li>';
  return '<details class="mov-banco" data-chave="' + chave + '">' +
    '<summary class="mov-banco-botao"><span class="mov-banco-rotulo">' +
    escHtml(rotulo || "Movimentações") + '</span>' +
    '<span class="mov-banco-seta" aria-hidden="true">▾</span></summary>' +
    '<ul class="mov-banco-lista">' + itens + "</ul></details>";
}
function movimentacoesBancoHtml(banco) {
  const chave = "financas-banco-" + banco.toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  return movimentacoesListaHtml(movimentacoesDoBanco(banco), chave, "Movimentações");
}
function movimentacoesCartaoHtml() {
  return movimentacoesListaHtml(movimentacoesDoCartao(),
    "financas-cartao-movimentacoes", "Movimentações do cartão");
}
function desenharFinancas() {
  const el = document.getElementById("fin-saldo"); if (!el) return;
  const desatualizada = !!estado.financasDesatualizada;
  const totalConf = saldoConfirmadoFinancas();
  const totalPend = saldoComPendentes();
  el.textContent = desatualizada ? "—" : reais(totalConf);
  el.style.color = totalConf < 0 ? "#b91c1c" : "#0c756c";
  if (el.classList && el.classList.toggle) el.classList.toggle("negativo", totalConf < 0);
  const elPend = document.getElementById("fin-saldo-pendente");
  if (elPend) elPend.textContent = desatualizada
    ? "Aguardando a primeira leitura da planilha nova. Número guardado da " +
      "planilha anterior (não é o de hoje): " + reais(totalConf) + "."
    : totalPend !== totalConf
      ? "Com lançamentos aguardando envio, ainda não confirmado: " + reais(totalPend)
      : "";
  const gradeBancos = document.getElementById("fin-saldos-bancos");
  if (gradeBancos) {
    const comPend = saldosComPendentes();
    const iniciais = estado.saldosIniciaisBancos || {};
    gradeBancos.innerHTML = BANCOS.map(function (b) {
      const conf = (estado.saldosBancos && typeof estado.saldosBancos[b] === "number")
        ? estado.saldosBancos[b] : 0;
      const pend = comPend.porBanco[b];
      return '<div class="caixa-resumo"><span>🏦 ' + escHtml(b) + ' — saldo hoje</span>' +
        '<strong' + (conf < 0 ? ' style="color:#b91c1c"' : "") + ">" +
        (desatualizada ? "—" : reais(conf)) + "</strong>" +
        (!desatualizada && pend !== conf
          ? '<small class="ajuda">⏳ aguardando envio: ' + reais(pend) + "</small>" : "") +
        movimentacoesBancoHtml(b) +
        "</div>";
    }).join("") + ((!desatualizada &&
        (Math.abs((resumoSemBanco()) ) > 0.004 ||
         (estado.extratoCompleto || []).some(function (l) {
           return (!l.origem || l.origem === "Conta") && !bancoValido(l.banco);
         })))
      ? '<div class="caixa-resumo"><span>⚠ Sem banco — conferir</span><strong>' +
        reais(resumoSemBanco()) + "</strong>" +
        '<small class="ajuda">lançamento sem banco não entra em Itaú/Jota/Inter</small></div>'
      : "");
    aplicarDetalhesGuardados(gradeBancos);
  }
  const resumo = estado.resumoFinancas || {};
  const setTexto = function (id, texto) {
    const e = document.getElementById(id); if (e) e.textContent = texto;
  };
  setTexto("fin-vai-entrar", desatualizada ? "—" : reais(resumo.vaiEntrar || 0));
  setTexto("fin-sobra-compromissos", desatualizada ? "—" : reais(resumo.sobraCompromissos || 0));
  pintarValorFinancas("fin-sobra-compromissos", resumo.sobraCompromissos || 0, desatualizada);
  const chequeInfo = chequeComPendentes();
  const cheque = chequeInfo.confirmado;
  setTexto("fin-cheque-usado", desatualizada ? "—" : reais(cheque.usado || 0));
  setTexto("fin-cheque-disponivel", desatualizada ? "—"
    : limiteCadastrado(cheque.limite) ? reais(cheque.disponivel || 0)
    : "limite não cadastrado");
  setTexto("fin-cheque-limite", desatualizada ? "—" : reais(cheque.limite || 0));
  const chequePendEl = document.getElementById("fin-cheque-pendente");
  if (chequePendEl) chequePendEl.textContent =
    !desatualizada && chequeInfo.nPendentes
      ? "⏳ aguardando envio, ainda não confirmado: usado " +
        reais(chequeInfo.comPendentes.usado) + " · disponível " +
        reais(chequeInfo.comPendentes.disponivel)
      : "";
  // "Não pagas" é o nome único (EXTRATO K6 escondido / RESUMO C6 negativo): valor da
  // planilha + quantidade de contas. Sem "Vai sair" na tela.
  const naoPagasInfo = contasPendentesComFila();
  const naoPagasValor = typeof resumo.naoPagas === "number"
    ? resumo.naoPagas : naoPagasInfo.confirmado;
  setTexto("fin-nao-pagas-total", desatualizada ? "—" : reais(naoPagasValor));
  pintarValorFinancas("fin-nao-pagas-total", naoPagasValor, desatualizada);
  setTexto("fin-nao-pagas-qtd", desatualizada ? ""
    : naoPagasInfo.nConfirmadas + (naoPagasInfo.nConfirmadas === 1 ? " conta" : " contas") +
      (naoPagasInfo.nPendentes
        ? " · ⏳ com aguardando envio: " + reais(naoPagasInfo.comPendentes) +
          " (" + naoPagasInfo.nComPendentes + ")"
        : ""));
  // v.155: mesmo cartão dentro do Extrato, mesmos números vivos
  // (lançou, ticou ou desfez, muda na hora; nada congelado).
  setTexto("fin-extrato-saldo", desatualizada ? "—" : reais(totalConf));
  const elExtratoSaldo = document.getElementById("fin-extrato-saldo");
  if (elExtratoSaldo) elExtratoSaldo.style.color = totalConf < 0 ? "#b91c1c" : "#0c756c";
  setTexto("fin-extrato-nao-pagas", desatualizada ? "—" : reais(naoPagasValor));
  setTexto("fin-extrato-nao-pagas-qtd", desatualizada ? ""
    : naoPagasInfo.nConfirmadas + (naoPagasInfo.nConfirmadas === 1 ? " conta" : " contas"));
  setTexto("fin-extrato-sobra", desatualizada ? "—" : reais(resumo.sobraCompromissos || 0));
  pintarValorFinancas("fin-extrato-sobra", resumo.sobraCompromissos || 0, desatualizada);
  const reconciliacao = document.getElementById("fin-reconciliacao");
  if (reconciliacao) {
    const divergencias = desatualizada ? []
      : (estado.financasDivergencias || []).slice();
    if (!desatualizada && typeof resumo.naoPagas === "number" &&
        Math.abs(resumo.naoPagas - naoPagasInfo.confirmado) > 0.004 &&
        !divergencias.some(function (d) { return d.indexOf("Não pagas") >= 0; })) {
      divergencias.push("Não pagas: RESUMO diz " + reais(resumo.naoPagas) +
        ", a lista de contas soma " + reais(naoPagasInfo.confirmado) + ".");
    }
    if (!desatualizada && estado.financasFantasmas) {
      divergencias.push("Tem " + estado.financasFantasmas +
        " linha(s) incompleta(s) na planilha. Não apaguei nada; " +
        "precisa conferir na planilha.");
    }
    reconciliacao.innerHTML = divergencias.length
      ? '<div style="background:#fffbeb;border:2px solid #b45309;padding:12px;' +
        'border-radius:10px;margin-top:10px;font-size:16px">' +
        "<strong>⚠ Para conferir (não corrigi nada sozinho):</strong><br>" +
        divergencias.map(escHtml).join("<br>") + "</div>"
      : "";
  }
  const cartInfo = cartaoComPendentes();
  const cart = cartInfo.confirmado;
  const set = function (id, v) {
    const e = document.getElementById(id);
    if (e) e.textContent = desatualizada ? "—" : reais(v || 0);
  };
  const setPend = function (id, v, mostrar) {
    const e = document.getElementById(id);
    if (e) e.textContent = mostrar && !desatualizada
      ? "⏳ aguardando envio, ainda não confirmado: " + reais(v) : "";
  };
  // v.145: sem limite cadastrado, nada de limite livre como dinheiro
  // (o R$ 25 dos prints não existe): só fatura/dívida reais.
  const temLimite = limiteCadastrado(cart.limiteTotal);
  const elLimite = document.getElementById("fin-cartao-limite");
  if (elLimite) elLimite.textContent = desatualizada ? "—"
    : temLimite ? reais(cart.limiteDisponivel) : "limite não cadastrado";
  set("fin-cartao-divida", cart.divida);
  set("fin-fatura", cart.fatura);
  // v.151: valor deste mês primeiro, com vencimento da planilha;
  // dívida total é de todos os meses e nunca soma com a fatura.
  const elVencimento = document.getElementById("fin-fatura-vencimento");
  if (elVencimento) {
    const vencimento = (estado.cartaoNovo || {}).vencimento || "";
    elVencimento.textContent = desatualizada ? ""
      : vencimento ? "vence " + vencimento + " · só este mês"
      : "só este mês";
  }
  setPend("fin-cartao-limite-pendente", cartInfo.comPendentes.limiteDisponivel,
    temLimite && cartInfo.nPendentes > 0);
  // Ação na própria caixa do limite: excluir a linha Limite sincroniza
  // (sai da planilha) e não ressuscita na leitura seguinte.
  const caixaLimiteAcao = document.getElementById("fin-cartao-limite-acao");
  if (caixaLimiteAcao) {
    const linhaLimite = temLimite && !desatualizada
      ? (estado.extratoCompleto || []).find(function (l) {
          return l.origem === "Cartão" && l.tipoExtrato === "Limite";
        }) : null;
    caixaLimiteAcao.innerHTML = linhaLimite
      ? '<select class="acao-fin" data-acao="EXTRATO" data-banco=""' +
        ' data-hist="' + encodeURIComponent(linhaLimite.historico || "Limite do cartão") + '"' +
        ' data-valor="' + linhaLimite.valor + '"' +
        ' data-data="' + escHtml(linhaLimite.data || "") + '"' +
        ' data-obs="' + encodeURIComponent(linhaLimite.obs || "") + '"' +
        ' data-tipo-cartao="" data-origem="Cartão" data-tipo-extrato="Limite"' +
        ' data-linha="' + escHtml(linhaLimite.linhaPlanilha || "") + '"' +
        ' data-id-estavel="' + escHtml(linhaLimite.idEstavel || "") + '"' +
        ' data-situacao="' + escHtml(normalizarSituacao(linhaLimite.situacao) || "Realizado") + '"' +
        ' aria-label="Ação do limite do cartão"><option value="">Ação ▾</option>' +
        '<option value="excluir">Excluir limite</option></select>'
      : "";
  }
  setPend("fin-fatura-pendente", cartInfo.comPendentes.fatura, cartInfo.nPendentes > 0);
  const caixaMovCartao = document.getElementById("fin-cartao-movimentacoes");
  if (caixaMovCartao) {
    caixaMovCartao.innerHTML = movimentacoesCartaoHtml();
    aplicarDetalhesGuardados(caixaMovCartao);
  }
  const avisoPend = document.getElementById("fin-aviso-pendente");
  if (avisoPend) {
    const nPend = (estado.fila || []).filter(function (i) {
      return FIN_TIPOS_FILA.indexOf(i.tipo) >= 0;
    }).length;
    avisoPend.textContent = desatualizada
      ? "⚠ Números da planilha anterior — sincronize para ler a nova."
      : nPend
        ? "⏳ " + nPend + " aguardando envio — valores grandes são os confirmados."
        : "";
  }
  const us = document.getElementById("fin-ultima-sync");
  if (us) {
    const boa = estado.financasUltimaLeituraBoaEm;
    // v.140: linha informativa some quando ele apaga as notificações.
    us.textContent = notificacoesForamApagadas() ? ""
      : boa
        ? "Última leitura boa: " +
          new Date(boa).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) + "."
        : estado.ultimaSync
          ? "Última sincronização: " + new Date(estado.ultimaSync).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) + "."
          : "Ainda não sincronizou neste aparelho.";
  }
  const erroSync = document.getElementById("fin-erro-sync");
  if (erroSync) erroSync.textContent = !estado.ultimoErroSync ? ""
    : notificacoesForamApagadas()
      ? "⚠ Erro de sincronização ativo — toque em ⟳ Sincronizar."
      : "⚠ Erro de sincronização: " + estado.ultimoErroSync +
        " O que não foi continua guardado neste aparelho.";
  desenharDuplicados();
  // v.138: data opcional — o campo nasce vazio, sem preencher hoje.
  atualizarCamposLancamento();
  // v.143: bloco "Últimos 4 lançamentos" fora da tela (01/01/2027,
  // pedido do Júlio). Nada foi apagado: extrato completo abaixo e
  // pendentes em "Esperando internet" seguem como estavam.
  const pend = document.getElementById("fin-pendentes");
  if (pend) {
    const pf = (estado.fila || []).filter(function (i) {
      return FIN_TIPOS_FILA.indexOf(i.tipo) >= 0 || i.tipo === "alerta-config";
    });
    pend.innerHTML = pf.length
      ? '<h3 style="background:#b45309;color:#fff;padding:10px;border-radius:10px">⏳ Esperando internet (' + pf.length + ')</h3><ul class="lista">' +
        pf.map(function (i) {
          const onde = i.tipo === "cartao" ? "💳 cartão · origem Cartão"
            : i.tipo === "pagamento-fatura"
              ? "💳 pagamento de fatura · origem Conta" +
                (bancoValido(i.banco) ? " · " + i.banco : " · sem banco — conferir")
            : i.tipo === "cheque" ? "🏦 cheque especial · origem Cheque especial"
            : i.tipo === "transferencia"
              ? "🔁 transferência " + (i.origem || "sem banco — conferir") +
                " → " + (i.destino || "sem banco — conferir")
              : "🧾 extrato · origem Conta" +
                (bancoValido(i.banco) ? " · " + i.banco : " · sem banco — conferir");
          let linha = '<li class="fin-item"><div class="fin-item-texto">' +
            escHtml(i.historico || i.descricao || i.tipo) + ' · <strong class="fin-item-valor">' +
            reais(Math.abs(i.valor || i.novoValor || 0)) + "</strong> · " + escHtml(onde) +
            (i.legadoSemCarimbo ? " · pendente antigo, conferindo na troca de planilha" : "") +
            "</div>";
          if (i.conflito) {
            const d = i.conflito.detalhe || {};
            linha += '<div style="background:#fef2f2;border:2px solid #b91c1c;padding:12px;border-radius:10px;margin-top:8px;font-size:17px">' +
              "<strong>⚠ Conflito — preciso da sua decisão.</strong><br>" +
              escHtml(i.conflito.mensagem || "") +
              (d.planilha ? "<br><strong>Na planilha:</strong> " + escHtml(d.planilha) : "") +
              (d.tentativa ? "<br><strong>O que você tentou:</strong> " + escHtml(d.tentativa) : "") +
              (bancoObrigatorioFaltando(i)
                ? '<div style="margin-top:10px"><strong>Escolha o banco para aplicar:</strong>' +
                  '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-top:8px">' +
                  BANCOS.map(function (b) {
                    return '<button data-conflito-banco="' + escHtml(i.id) + "|" +
                      escHtml(b) + '" style="padding:16px;font-size:18px;' +
                      'border-radius:12px">🏦 ' + escHtml(b) + "</button>";
                  }).join("") + "</div></div>"
                : "") +
              '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px">' +
              '<button data-conflito-manter="' + escHtml(i.id) + '" style="padding:16px;font-size:18px;border-radius:12px">Manter a planilha</button>' +
              '<button data-conflito-aplicar="' + escHtml(i.id) + '" style="padding:16px;font-size:18px;border-radius:12px">Aplicar o meu</button>' +
              "</div></div>";
          } else if (i.ultimoErro) {
            linha += '<div style="color:#92400e;font-size:15px">Último erro: ' + escHtml(i.ultimoErro) + "</div>";
          }
          return linha + "</li>";
        }).join("") + "</ul>"
      : "";
  }
  // v.148: Extrato só com não pagas/não ocorridas, caixa vazia,
  // sem teto e sem corte por data (mesmo lançado no dia, sem
  // baixa fica). Conta, cartão e cheque na mesma lista, na ordem
  // da planilha (mais recente em cima). Ticou, some daqui; o
  // lançamento continua na planilha e no resumo.
  const caixaExtrato = document.getElementById("fin-extrato");
  if (caixaExtrato) {
    const lista = extratoSoNaoPagas(estado.extratoCompleto);
    caixaExtrato.innerHTML = lista.length
      ? lista.map(function (l) { return linhaExtratoHtml(l, "EXTRATO"); }).join("")
      : (!(estado.extratoCompleto || []).length &&
          !estado.financasUltimaLeituraBoaEm)
        ? '<li class="vazio">Nada aqui ainda. Sincronize para trazer da planilha.</li>'
        : '<li class="vazio">Nada esperando baixa. Ticou, some daqui — ' +
          'continua na planilha e no resumo.</li>';
  }
}
function jaNaFila(tipo, chave) {
  return (estado.fila || []).some(function (i) { return i.tipo === tipo && chave(i); });
}
function baseTransacaoDataset(ds, guia) {
  return { guia: guia, banco: ds.banco || "",
    historico: decodeURIComponent(ds.hist || ""),
    valor: parseFloat(ds.valor),
    tipoCartao: ds.tipoCartao || "",
    origem: ds.origem || (guia === "CARTÃO DE CRÉDITO" ? "Cartão" : "Conta"),
    tipoExtrato: ds.tipoExtrato || "",
    situacaoOriginal: ds.situacao || "",
    linhaPlanilha: parseInt(ds.linha, 10) || null,
    idEstavel: ds.idEstavel || "",
    dataOriginal: ds.data || "",
    obsOriginal: decodeURIComponent(ds.obs || "") };
}
/* v.145: o que ele acabou de fazer vale na tela na hora (ticar,
   desticar, excluir) sem esperar a sincronização; a leitura da
   planilha depois confirma. Sem isso o item "ressuscitava" no
   redesenho enquanto o pedido estava na fila. */
function aplicarLocalTransacao(base, mudanca) {
  const casa = function (l) {
    if (base.idEstavel && l.idEstavel) return l.idEstavel === base.idEstavel;
    return l.historico === base.historico &&
      centavos(l.valor) === centavos(base.valor) &&
      (l.origem || "Conta") === (base.origem || "Conta") &&
      (!base.linhaPlanilha || l.linhaPlanilha === base.linhaPlanilha);
  };
  if (mudanca.excluir) {
    estado.extratoCompleto = (estado.extratoCompleto || [])
      .filter(function (l) { return !casa(l); });
    if (base.tipoExtrato === "Limite" && estado.cartaoNovo) {
      estado.cartaoNovo.limiteTotal = 0;
      estado.cartaoNovo.limiteDisponivel = 0;
    }
    return;
  }
  (estado.extratoCompleto || []).forEach(function (l) {
    if (!casa(l)) return;
    if (mudanca.situacao) l.situacao = mudanca.situacao;
    if (mudanca.data !== undefined) l.data = mudanca.data;
  });
}
/* v.149: desfazer o tique por alguns segundos. A baixa some da
   lista e aparece "Pago. Desfazer" (entrada: "Recebido. Desfazer").
   Desfazer volta a situação para Previsto na mesma linha, com a
   data original, e o item reaparece — sem duplicar:
   - baixa ainda pendente e sem envio em andamento: cancela a
     pendência, nada vai para a planilha;
   - baixa já enviada, enviando agora, com conflito ou erro:
     enfileira o contrário (Previsto) na mesma linha, depois da
     baixa na fila — a ordem garante o resultado final Previsto.
   Erro ao desfazer mostra aviso e preserva o estado seguro
   (baixa guardada como estava, nada duplicado). */
let _desfazerBaixaAtual = null;
let _desfazerBaixaTimer = null;
function desfazerBaixa(info) {
  const base = info.base;
  const dataOriginal = base.dataOriginal || "";
  const filaAntes = (estado.fila || []).slice();
  const pendente = (estado.fila || []).find(function (i) {
    return i.id === info.itemId && i.tipo === "situacao-transacao";
  });
  let sincronizandoAgora = false;
  try { sincronizandoAgora = !!_sincronizando; } catch (e) {}
  try {
    if (pendente && !sincronizandoAgora && !pendente.conflito && !pendente.ultimoErro) {
      estado.fila = estado.fila.filter(function (i) { return i.id !== pendente.id; });
      aplicarLocalTransacao(base, { situacao: "Previsto", data: dataOriginal });
      if (!salvarConfirmado()) throw new Error("salvar");
    } else {
      const itemDesfazer = enfileirar(Object.assign({}, base, {
        tipo: "situacao-transacao", novaSituacao: "Previsto",
        novaData: dataOriginal, situacaoOriginal: "Realizado",
        dataOriginal: info.novaData }));
      aplicarLocalTransacao(base, { situacao: "Previsto", data: dataOriginal });
      if (!salvarConfirmado()) {
        estado.fila = estado.fila.filter(function (i) { return i.id !== itemDesfazer.id; });
        throw new Error("salvar");
      }
    }
  } catch (e) {
    estado.fila = filaAntes;
    aplicarLocalTransacao(base, { situacao: "Realizado", data: info.novaData });
    try { salvarConfirmado(); } catch (e2) {}
    desenharFila(); desenharFinancas();
    mostrarFeedback("erro", "⚠ Não consegui desfazer agora. A baixa " +
      "continua guardada do jeito que estava, nada foi duplicado.");
    return false;
  }
  desenharFila(); desenharFinancas();
  mostrarFeedback("aparelho", "Desfeito. Voltou para o Extrato, como não paga.");
  return true;
}
function mostrarAvisoDesfazerBaixa(info) {
  try {
    const caixa = caixaFeedback();
    if (!caixa || typeof caixa.appendChild !== "function") return;
    clearTimeout(_feedbackTimer);
    clearTimeout(_desfazerBaixaTimer);
    _desfazerBaixaAtual = info;
    caixa.className = "feedback-acao feedback-google";
    caixa.innerHTML = "";
    const texto = document.createElement("span");
    texto.className = "feedback-texto";
    texto.textContent = info.base.valor < 0 ? "Pago." : "Recebido.";
    caixa.appendChild(texto);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "feedback-desfazer";
    btn.textContent = "Desfazer";
    btn.addEventListener("click", function () {
      if (_desfazerBaixaAtual !== info) return;
      _desfazerBaixaAtual = null;
      clearTimeout(_desfazerBaixaTimer);
      btn.disabled = true;
      desfazerBaixa(info);
    });
    caixa.appendChild(btn);
    const fechar = document.createElement("button");
    fechar.type = "button";
    fechar.className = "feedback-fechar";
    fechar.textContent = "Fechar";
    fechar.setAttribute("aria-label", "Fechar aviso");
    fechar.addEventListener("click", function () {
      if (_desfazerBaixaAtual === info) _desfazerBaixaAtual = null;
      clearTimeout(_desfazerBaixaTimer);
      esconderFeedback();
    });
    caixa.appendChild(fechar);
    caixa.hidden = false;
    // Segura o envio automático até o aviso sair, para o aviso de
    // sincronização não apagar o Desfazer da tela. Desfez: a
    // pendência cancelada nem vai; não desfez: envia em seguida.
    clearTimeout(window.__syncTimer);
    window.__syncTimer = setTimeout(function () {
      if (navigator.onLine && estado.config.clientId) sincronizar("pos-acao");
    }, 8500);
    _desfazerBaixaTimer = setTimeout(function () {
      if (_desfazerBaixaAtual === info) {
        _desfazerBaixaAtual = null;
        esconderFeedback();
      }
    }, 8000);
  } catch (e) {}
}
document.addEventListener("change", function (ev) {
  // v.145/v.148 caixa de seleção: ticar = baixa hoje (Realizado +
  // data do pagamento) na mesma linha da planilha, sem duplicar, e
  // o item some do Extrato na hora (aplicarLocal + filtro de não
  // pagas), sem apagar lançamento nenhum. Desfazer tique errado é
  // na planilha: situação de volta para Previsto reaparece aqui na
  // sincronização. (Desticar no código segue valendo se um item
  // realizado um dia voltar a ser mostrado.)
  const chk = ev.target.closest("[data-check-transacao]");
  if (chk) {
    const baseChk = baseTransacaoDataset(chk.dataset, chk.dataset.checkTransacao);
    const nova = chk.checked ? "Realizado" : "Previsto";
    const novaData = chk.checked ? dataBR(hojeISO()) : "";
    let itemBaixaChk = null;
    guardarComFeedback(chk, { executar: function () {
      itemBaixaChk = enfileirar(Object.assign({ tipo: "situacao-transacao",
        novaSituacao: nova, novaData: novaData }, baseChk));
      aplicarLocalTransacao(baseChk, { situacao: nova, data: novaData });
      desenharFinancas();
    }, aoSucesso: function () {
      if (nova === "Realizado" && itemBaixaChk) {
        mostrarAvisoDesfazerBaixa({ itemId: itemBaixaChk.id,
          base: baseChk, novaData: novaData });
      }
    } });
    return;
  }
  const s = ev.target.closest("[data-acao]"); if (!s || !s.value) return;
  const historico = decodeURIComponent(s.dataset.hist), valor = parseFloat(s.dataset.valor);
  const guia = s.dataset.acao, banco = s.dataset.banco || "";
  const base = baseTransacaoDataset(s.dataset, guia);
  const acao = s.value;
  s.value = "";
  if (acao === "situacao-realizado" || acao === "situacao-previsto") {
    const nova = acao === "situacao-realizado" ? "Realizado" : "Previsto";
    const rot = valor < 0 ? (nova === "Realizado" ? "paga" : "não paga") : (nova === "Realizado" ? "recebida" : "prevista");
    if (!confirm("Marcar " + historico + " (" + reais(Math.abs(valor)) + ") como " + rot + "? É o mesmo lançamento, sem duplicar.")) return;
    let itemBaixaAcao = null;
    let novaDataAcaoFeita = "";
    guardarComFeedback(s, { executar: function () {
      const novaDataAcao = nova === "Realizado" ? dataBR(hojeISO()) : "";
      novaDataAcaoFeita = novaDataAcao;
      itemBaixaAcao = enfileirar(Object.assign({ tipo: "situacao-transacao",
        novaSituacao: nova, novaData: novaDataAcao }, base));
      aplicarLocalTransacao(base, { situacao: nova, data: novaDataAcao });
      desenharFinancas();
    }, aoSucesso: function () {
      if (nova === "Realizado" && itemBaixaAcao) {
        mostrarAvisoDesfazerBaixa({ itemId: itemBaixaAcao.id,
          base: base, novaData: novaDataAcaoFeita });
      }
    } });
    return;
  }
  if (acao === "excluir") {
    if (jaNaFila("excluir-transacao", function (i) { return i.historico === historico && centavos(i.valor) === centavos(valor) && i.guia === guia; })) {
      alert("A exclusão desse lançamento já está aguardando envio."); return;
    }
    if (!confirm("Excluir " + historico + " (" + reais(valor) + ")?\n\nA linha sai da planilha de verdade.")) return;
    guardarComFeedback(s, { executar: function () {
      enfileirar(Object.assign({ tipo: "excluir-transacao" }, base));
      aplicarLocalTransacao(base, { excluir: true });
      desenharFinancas();
    } });
  } else if (acao === "editar") {
    const novoHist = prompt("Descrição:", historico); if (novoHist === null) return;
    const novoValor = parseFloat((prompt("Valor (R$):", Math.abs(valor).toFixed(2).replace(".", ",")) || "").replace(",", "."));
    if (!novoValor || novoValor <= 0) return;
    const novaData = prompt("Data (DD/MM/AAAA) — pode deixar vazia:", s.dataset.data || "");
    if (novaData === null) return;
    let novoBanco;
    if (guia === "EXTRATO" && (!base.origem || base.origem === "Conta")) {
      const respBanco = prompt("Banco (Itaú, Jota ou Inter):", bancoValido(banco) || "");
      if (respBanco === null) return;
      novoBanco = bancoValido(respBanco);
      if (!novoBanco) { alert("Banco precisa ser Itaú, Jota ou Inter."); return; }
    }
    if (dataSuspeita(novaData) && !confirm("⚠ Confira a data: " + novaData + " (" +
        dataSuspeita(novaData) + "). Guardar assim mesmo?")) return;
    // Um item só: acha a linha, apaga e relança — sem duplicar se algo falhar.
    guardarComFeedback(s, { executar: function () {
      enfileirar(Object.assign({ tipo: "editar-transacao", novoHistorico: novoHist,
        novoValor: valor < 0 ? -novoValor : novoValor, novaData: novaData.trim(),
        novoBanco: novoBanco, data: "" }, base));
    } });
  } else if (acao.indexOf("mover-banco:") === 0) {
    const destinoBanco = acao.slice("mover-banco:".length);
    if (!confirm("Mover " + historico + " (" + reais(valor) + ") para o " + destinoBanco +
        "? É o mesmo lançamento, só muda o banco.")) return;
    guardarComFeedback(s, { executar: function () {
      enfileirar(Object.assign({ tipo: "mover-transacao", destino: destinoBanco,
        data: base.dataOriginal || "" }, base));
    } });
  } else if (acao === "mover-cartao" || acao === "mover-extrato") {
    const destino = acao === "mover-cartao" ? "cartao" : "extrato";
    let bancoDestino = bancoValido(banco);
    if (destino === "extrato" && !bancoDestino) {
      const respBanco = prompt("Para qual banco vai a saída? (Itaú, Jota ou Inter)", "");
      if (respBanco === null) return;
      bancoDestino = bancoValido(respBanco);
      if (!bancoDestino) { alert("Banco precisa ser Itaú, Jota ou Inter."); return; }
    }
    if (!confirm("Mover " + historico + " (" + reais(valor) + ") para " +
        (destino === "cartao" ? "o cartão de crédito (compra)"
          : "o extrato do " + bancoDestino + " (saída)") + "?")) return;
    guardarComFeedback(s, { executar: function () {
      enfileirar(Object.assign({ tipo: "mover-transacao", destino: destino,
        bancoDestino: bancoDestino, data: base.dataOriginal || "" }, base));
    } });
  }
});
document.addEventListener("click", function (ev) {
  const bBanco = ev.target.closest("[data-conflito-banco]");
  if (bBanco) {
    const partes = String(bBanco.dataset.conflitoBanco || "").split("|");
    const itemBanco = (estado.fila || []).find(function (i) { return i.id === partes[0]; });
    const bancoEscolhido = bancoValido(partes[1]);
    if (!itemBanco || !bancoEscolhido) return;
    if (!confirm("Usar o banco " + bancoEscolhido + " neste lançamento pendente " +
        "e aplicar? O lançamento fica preservado, só ganha o banco que faltava.")) return;
    guardarComFeedback(bBanco, { executar: function () {
      const falta = bancoObrigatorioFaltando(itemBanco);
      if (itemBanco.tipo === "transferencia" && falta === "origem") {
        itemBanco.origem = bancoEscolhido;
      } else if (itemBanco.tipo === "transferencia" && falta === "destino") {
        itemBanco.destino = bancoEscolhido;
      } else if (itemBanco.tipo === "mover-transacao") {
        itemBanco.bancoDestino = bancoEscolhido;
      } else if (itemBanco.tipo === "editar-transacao") {
        itemBanco.novoBanco = bancoEscolhido;
      } else {
        itemBanco.banco = bancoEscolhido;
      }
      if (!bancoObrigatorioFaltando(itemBanco)) delete itemBanco.conflito;
      desenharFila(); desenharFinancas();
    }, aoSucesso: function () { sincronizarSePuder("pos-acao"); } });
    return;
  }
  const bManter = ev.target.closest("[data-conflito-manter]");
  if (bManter) {
    const item = (estado.fila || []).find(function (i) { return i.id === bManter.dataset.conflitoManter; });
    if (!item) return;
    const recuperacao = item.conflito && item.conflito.detalhe && item.conflito.detalhe.recuperacao;
    if (!confirm(recuperacao
      ? "Manter o que está na planilha? A linha antiga volta a valer e a gravada pelo app sai dos totais."
      : "Manter o que está na planilha e descartar este pedido pendente?")) return;
    guardarComFeedback(bManter, { executar: function () {
      estado.fila = estado.fila.filter(function (i) { return i.id !== item.id; });
      if (item.tipo === "remover-linha-historica" && Array.isArray(estado.remocoesHistoricas)) {
        const chaveM = chaveHistorica(item);
        estado.remocoesHistoricas = estado.remocoesHistoricas.filter(function (c) { return c !== chaveM; });
      }
      if (recuperacao) {
        enfileirar(Object.assign({ tipo: "restaurar-transacao" }, recuperacao));
      }
      desenharFila(); desenharFinancas();
    }, aoSucesso: function () { sincronizarSePuder("pos-acao"); } });
    return;
  }
  const bAplicar = ev.target.closest("[data-conflito-aplicar]");
  if (bAplicar) {
    const item = (estado.fila || []).find(function (i) { return i.id === bAplicar.dataset.conflitoAplicar; });
    if (!item) return;
    if (!confirm("Aplicar o seu pedido por cima do que está na planilha?")) return;
    guardarComFeedback(bAplicar, { executar: function () {
      item.forcar = true; delete item.conflito;
      desenharFila(); desenharFinancas();
    }, aoSucesso: function () { sincronizarSePuder("pos-acao"); } });
    return;
  }
  const brh = ev.target.closest("[data-remover-historica]");
  if (brh) {
    let linhaAntiga = null;
    try { linhaAntiga = JSON.parse(decodeURIComponent(brh.dataset.removerHistorica)); } catch (e) {}
    if (!linhaAntiga) return;
    if (jaNaFila("remover-linha-historica", function (i) {
      return i.guia === linhaAntiga.guia && i.descricao === linhaAntiga.descricao &&
        centavos(i.valor) === centavos(linhaAntiga.valor);
    })) { alert("A remoção dessa linha já está aguardando envio."); return; }
    if (brh.disabled) return;
    brh.disabled = true;
    // Backup primeiro, confirmação depois: só então o pedido entra na fila.
    try {
      const conteudo = JSON.stringify({ app: "meu-dia-julio",
        exportadoEm: new Date().toISOString(),
        motivo: "backup antes de remover linha antiga da planilha",
        linhaAntiga: linhaAntiga, estado: estado }, null, 2);
      const blob = new Blob([conteudo], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = nomeBackupUnico(); // nome único: nunca pede para sobrescrever
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    } catch (e) {
      brh.disabled = false;
      alert("Não consegui baixar o backup, então não removi nada."); return;
    }
    if (!confirm("Backup baixado.\n\nRemover de verdade esta linha antiga da planilha?\n\n" +
        (linhaAntiga.data || "") + " · " + (linhaAntiga.descricao || "") + " · " +
        reais(Math.abs(linhaAntiga.valor || 0)) + " · " + (linhaAntiga.guia || "") +
        " · " + (linhaAntiga.situacao || ""))) { brh.disabled = false; return; }
    guardarComFeedback(brh, { executar: function () {
      if (!Array.isArray(estado.remocoesHistoricas)) estado.remocoesHistoricas = [];
      const chave = chaveHistorica(linhaAntiga);
      if (estado.remocoesHistoricas.indexOf(chave) < 0) estado.remocoesHistoricas.push(chave);
      estado.linhasHistoricasFinancas = (estado.linhasHistoricasFinancas || [])
        .filter(function (l) { return chaveHistorica(l) !== chave; });
      enfileirar({ tipo: "remover-linha-historica", guia: linhaAntiga.guia,
        descricao: linhaAntiga.descricao, historico: linhaAntiga.descricao,
        valor: linhaAntiga.valor, dataOriginal: linhaAntiga.data,
        vencimento: linhaAntiga.data, banco: linhaAntiga.banco || "",
        situacao: linhaAntiga.situacao, obsOriginal: linhaAntiga.obs || "" });
      desenharFinancas();
    }, sucesso: "✓ Pedido de remoção guardado. Sincronizando agora para tirar a linha da planilha…",
      aoSucesso: function () { sincronizarSePuder("pos-acao"); } });
    return;
  }
  const bDupManter = ev.target.closest("[data-duplicado-manter]");
  if (bDupManter) {
    if (!confirm("Manter todos esses lançamentos? Eles continuam contando nos saldos, " +
        "e o aviso some para essa quantidade. Se outra cópia igual aparecer, aviso de novo.")) return;
    guardarComFeedback(bDupManter, { executar: function () {
      if (!Array.isArray(estado.duplicadosConfirmados)) estado.duplicadosConfirmados = [];
      const chave = bDupManter.dataset.duplicadoManter;
      if (estado.duplicadosConfirmados.indexOf(chave) < 0) {
        estado.duplicadosConfirmados.push(chave);
      }
      desenharFinancas(); desenharFila();
    }, sincroniza: false,
      sucesso: "✓ Mantidos. Nada foi apagado." });
    return;
  }
  const bDupExcluir = ev.target.closest("[data-duplicado-excluir]");
  if (bDupExcluir) {
    let copia = null;
    try { copia = JSON.parse(decodeURIComponent(bDupExcluir.dataset.duplicadoExcluir)); } catch (e) {}
    if (!copia) return;
    if (jaNaFila("excluir-transacao", function (i) {
      return i.historico === copia.historico && centavos(i.valor) === centavos(copia.valor) &&
        i.guia === copia.guia && (i.obsOriginal || "") === (copia.obsOriginal || "");
    })) { alert("A exclusão dessa cópia já está aguardando envio."); return; }
    if (!confirm("Excluir só esta cópia?\n\n" + (copia.dataOriginal || "") + " · " +
        copia.historico + " · " + reais(copia.valor) +
        "\n\nAs outras cópias ficam. A linha sai da planilha de verdade na sincronização.")) return;
    guardarComFeedback(bDupExcluir, { executar: function () {
      enfileirar(Object.assign({ tipo: "excluir-transacao" }, copia));
      desenharFinancas();
    }, aoSucesso: function () { sincronizarSePuder("pos-acao"); } });
    return;
  }
  const bDupPendente = ev.target.closest("[data-duplicado-descartar-pendente]");
  if (bDupPendente) {
    const item = (estado.fila || []).find(function (i) {
      return i.id === bDupPendente.dataset.duplicadoDescartarPendente;
    });
    if (!item) return;
    if (!confirm("Descartar este lançamento pendente, que ainda não foi para a planilha?\n\n" +
        (item.historico || item.descricao || "") + " · " + reais(Math.abs(item.valor || 0)) +
        "\n\nO que já está confirmado na planilha fica.")) return;
    guardarComFeedback(bDupPendente, { executar: function () {
      estado.fila = estado.fila.filter(function (i) { return i.id !== item.id; });
      desenharFinancas(); desenharFila();
    }, sincroniza: false,
      sucesso: "✓ Pendente descartado por você. Nada foi apagado da planilha." });
    return;
  }
});
/* v.145 Novo lançamento limpo: um Tipo em lista suspensa só.
   Banco só quando a origem é conta; sem "Onde lançar" e sem
   "Banco de destino". Pix entre minhas contas abre formulário
   próprio enxuto (transferência em lista + valor). */
function atualizarCamposLancamento() {
  desenharBancosOpcoes();
  const tipo = (document.getElementById("lanc-tipo") || {}).value || "saida";
  const form = document.getElementById("form-lancamento");
  const formPix = document.getElementById("form-pix");
  if (form) form.hidden = tipo === "pix";
  if (formPix) formPix.hidden = tipo !== "pix";
  const campoBanco = document.getElementById("campo-banco");
  // Banco só na conta: entrada/saída, pagar fatura e pagar cheque.
  if (campoBanco) campoBanco.hidden =
    ["entrada", "saida", "pagamento-fatura", "cheque-pagar"].indexOf(tipo) < 0;
  // v.147: sem campo Situação. Data sempre visível e opcional:
  // em branco entra hoje já ticado; data futura entra ainda não,
  // caixa vazia. Quem diz se ocorreu é a caixa na transação.
}
function atualizarCampoDestino() { atualizarCamposLancamento(); }
/* v.149: lançamento rápido lembrando o último banco. Novo
   lançamento abre com o último banco usado (guardado neste
   aparelho); ele troca se for outro e a troca já fica guardada.
   Primeira vez, sem histórico neste aparelho: só escolhe sozinho
   o banco que for comprovadamente a maioria dos lançamentos de
   conta já lidos da planilha (mais da metade, pelo menos 3) —
   sem maioria comprovada, não inventa banco. */
function bancoMaioriaExtrato() {
  const cont = {}; let total = 0;
  (estado.extratoCompleto || []).forEach(function (l) {
    if (l.origem && l.origem !== "Conta") return;
    const b = bancoValido(l.banco); if (!b) return;
    cont[b] = (cont[b] || 0) + 1; total++;
  });
  if (total < 3) return "";
  const maior = BANCOS.slice()
    .sort(function (a, b) { return (cont[b] || 0) - (cont[a] || 0); })[0];
  return cont[maior] * 2 > total ? maior : "";
}
function desenharBancosOpcoes() {
  const sel = document.getElementById("lanc-banco");
  if (!sel || !sel.options) return;
  sel.value = bancoValido(sel.value) ||
    bancoValido(estado.ultimoBancoLancamento) ||
    bancoMaioriaExtrato() || "";
}
(document.getElementById("lanc-banco") || document.createElement("select"))
  .addEventListener("change", function (ev) {
    const b = bancoValido(ev.target.value);
    if (!b) return;
    estado.ultimoBancoLancamento = b;
    if (!salvarConfirmado()) {
      mostrarFeedback("erro", "⚠ Não consegui guardar o banco neste " +
        "aparelho. O lançamento continua como está.");
    }
  });
(document.getElementById("lanc-tipo") || document.createElement("form"))
  .addEventListener("change", atualizarCamposLancamento);
/* v.147: lançamento novo sem Situação escolhida nasce coerente
   com a Data opcional e com a caixa de seleção: sem data, hoje ou
   passada = já ocorreu (caixa ticada, Realizado); data futura =
   ainda não ocorreu (caixa vazia, Previsto, data guardada como
   previsão). Pagamento de fatura e estorno já aconteceram. */
function nascimentoLancamento(tipo, dataEscolhida) {
  const data = String(dataEscolhida || "").trim();
  if (tipo === "pagamento-fatura" || tipo === "estorno") {
    return { situacao: "Realizado", data: data || hojeISO() };
  }
  if (data && data > hojeISO()) return { situacao: "Previsto", data: data };
  return { situacao: "Realizado", data: data || hojeISO() };
}
(document.getElementById("form-lancamento") || document.createElement("form")).addEventListener("submit", function (ev) {
  ev.preventDefault();
  const tipo = document.getElementById("lanc-tipo").value;
  const valor = parseFloat(document.getElementById("lanc-valor").value.replace(",", "."));
  const historico = document.getElementById("lanc-historico").value.trim() ||
    (tipo === "pagamento-fatura" ? "Pagamento fatura" : "(sem descrição)");
  const nascimento = nascimentoLancamento(tipo,
    (document.getElementById("lanc-data") || {}).value);
  const situacaoLanc = nascimento.situacao;
  const bancoLanc = bancoValido((document.getElementById("lanc-banco") || {}).value);
  const dataLanc = nascimento.data;
  guardarComFeedback(botaoDoFormulario(ev), {
    executar: function () {
      if (!valor || valor <= 0) { alert("Escreva um valor maior que zero."); return false; }
      if (dataLanc && dataSuspeita(dataLanc) && !confirm("⚠ Confira a data: " + dataBR(dataLanc) +
          " (" + dataSuspeita(dataLanc) + "). Guardar assim mesmo?")) return false;
      const precisaBanco =
        ["entrada", "saida", "pagamento-fatura", "cheque-pagar"].indexOf(tipo) >= 0;
      if (precisaBanco && !bancoLanc) {
        alert("Escolha o banco: Itaú, Jota ou Inter."); return false;
      }
      const ondeParecido = tipo === "cartao-compra" || tipo === "estorno" ||
        tipo === "pagamento-fatura" ? "cartao" : "extrato";
      if (!confirmarAntesDeSalvar({ onde: ondeParecido, valor: valor,
        banco: bancoLanc, descricao: historico, data: dataBR(dataLanc) })) return false;
      if (tipo === "pagamento-fatura") {
        enfileirar({ tipo: "pagamento-fatura", data: dataLanc, banco: bancoLanc,
          historico: historico, valor: valor });
      } else if (tipo === "estorno") {
        enfileirar({ tipo: "cartao", data: dataLanc, historico: historico,
          valor: -valor, tipoCartao: "Estorno", situacao: "Realizado" });
      } else if (tipo === "cartao-compra") {
        enfileirar({ tipo: "cartao", data: dataLanc, historico: historico,
          valor: valor, tipoCartao: "Compra", situacao: situacaoLanc });
      } else if (tipo === "cheque-usar" || tipo === "cheque-pagar") {
        const usar = tipo === "cheque-usar";
        const itemCheque = enfileirar({ tipo: "cheque", data: dataLanc,
          historico: historico, valor: valor, banco: bancoLanc,
          modo: usar ? "usar" : "pagar", situacao: situacaoLanc });
        if (!Array.isArray(estado.chequeHistoricoLocal)) estado.chequeHistoricoLocal = [];
        estado.chequeHistoricoLocal.push({ id: itemCheque.opId,
          data: dataBR(dataLanc), historico: historico,
          valor: usar ? valor : -valor, confirmado: false,
          ordemData: dataLanc ? analisarData(dataLanc).getTime() : Date.now() });
      } else {
        estado.lancamentos.push({ id: novoId(), data: dataLanc, banco: bancoLanc,
          historico: historico, valor: tipo === "entrada" ? valor : -valor });
        enfileirar({ tipo: "financa", data: dataLanc, banco: bancoLanc,
          historico: historico, situacao: situacaoLanc,
          valor: tipo === "entrada" ? valor : -valor });
      }
      if (precisaBanco && bancoLanc) estado.ultimoBancoLancamento = bancoLanc;
      desenharFinancas();
    },
    limpar: function () {
      document.getElementById("lanc-valor").value = "";
      document.getElementById("lanc-historico").value = "";
    },
    aoSucesso: function () {
      const aviso = document.getElementById("aviso-grande");
      if (aviso) {
        aviso.textContent = "✅ Salvo neste aparelho! ⏳ Sincronizando com o Google…";
        aviso.hidden = false; aviso.classList.add("mostrar");
        setTimeout(function () { aviso.hidden = true; aviso.classList.remove("mostrar"); }, 1800);
      }
    }
  });
});
/* Pix entre minhas contas: formulário próprio enxuto. Sai de um
   banco e entra no outro, mesmo valor, hoje, já realizado. */
(document.getElementById("form-pix") || document.createElement("form")).addEventListener("submit", function (ev) {
  ev.preventDefault();
  const par = pixOrigemDestino((document.getElementById("pix-transferencia") || {}).value);
  const valor = parseFloat(document.getElementById("pix-valor").value.replace(",", "."));
  guardarComFeedback(botaoDoFormulario(ev), {
    executar: function () {
      if (!par) { alert("Escolha a transferência."); return false; }
      if (!valor || valor <= 0) { alert("Escreva um valor maior que zero."); return false; }
      if (!confirmarAntesDeSalvar({ onde: "extrato", valor: valor,
        banco: par.origem, descricao: "Pix " + par.origem + " → " + par.destino,
        data: dataBR(hojeISO()) })) return false;
      enfileirar({ tipo: "transferencia", data: hojeISO(),
        historico: "Pix " + par.origem + " → " + par.destino,
        origem: par.origem, destino: par.destino, valor: valor });
      estado.ultimoBancoLancamento = par.origem;
      desenharFinancas();
    },
    limpar: function () { document.getElementById("pix-valor").value = ""; }
  });
});
(document.getElementById("form-alertas") || document.createElement("form")).addEventListener("submit", function (ev) {
  ev.preventDefault();
  const pct = parseFloat(document.getElementById("alerta-credito").value.replace(",", "."));
  const saldo = parseFloat(document.getElementById("alerta-saldo").value.replace(",", "."));
  guardarComFeedback(botaoDoFormulario(ev), {
    sucesso: "✓ Alertas salvos neste aparelho.",
    executar: function () {
      if (isNaN(pct) || pct < 1 || pct > 100) { alert("Alerta do cartão: escreva um número de 1 a 100."); return false; }
      if (isNaN(saldo) || saldo < 0) { alert("Alerta de saldo: escreva um valor de zero para cima."); return false; }
      /* v.131: o RESUMO limpo não tem mais células de alerta (ele
         pediu para tirar a encheção). Alerta é preferência deste
         aparelho: salva aqui, sem fila e sem escrever na planilha. */
      estado.alertasFin = { creditoPct: pct, saldoBaixo: saldo };
      desenharFinancas();
    }
  });
});

/* ---------- backup exportar / importar ---------- */
(document.getElementById("btn-exportar") || document.createElement("form")).addEventListener("click", function () {
  const btn = document.getElementById("btn-exportar");
  guardarComFeedback(btn, { sincroniza: false,
    rotuloAndamento: "Preparando backup…", rotuloOk: "✓ Backup exportado",
    sucesso: "✓ Backup exportado deste aparelho.",
    executar: function () {
      const conteudo = JSON.stringify({ app: "meu-dia-julio", exportadoEm: new Date().toISOString(), estado: estado }, null, 2);
      const blob = new Blob([conteudo], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "backup-meu-dia-" + hojeISO() + ".json";
      a.click();
      URL.revokeObjectURL(a.href);
    } });
});
(document.getElementById("input-importar") || document.createElement("form")).addEventListener("change", function (ev) {
  const arquivo = ev.target.files[0];
  if (!arquivo) return;
  const rotulo = ev.target.closest ? ev.target.closest(".botao-arquivo") : null;
  marcarBotao(rotulo, "andamento", "Lendo backup…");
  mostrarFeedback("andamento", "⏳ Lendo o arquivo de backup…");
  arquivo.text().then(function (texto) {
    try {
      const dados = JSON.parse(texto);
      const novo = dados.estado || dados;
      if (!novo || !Array.isArray(novo.tarefas)) throw new Error("formato");
      if (!confirm("Importar este backup? Ele substitui os dados que estão neste aparelho.")) {
        marcarBotao(rotulo, "restaurar"); esconderFeedback(); return;
      }
      estado = Object.assign(estadoInicial(), novo);
      migrarEstado();
      const confirmarImportacao = function () {
        if (!salvarConfirmado()) {
          marcarBotao(rotulo, "erro", "⚠ Não confirmou — tentar de novo");
          mostrarFeedback("erro",
            "⚠ O backup foi lido, mas não consegui confirmar o salvamento " +
            "neste aparelho. Toque em Tentar novamente.", confirmarImportacao);
          return;
        }
        desenharTudo();
        marcarBotao(rotulo, "ok", "✓ Backup importado");
        mostrarFeedback("aparelho", "✓ Backup importado e salvo neste aparelho.");
      };
      confirmarImportacao();
    } catch (e) {
      marcarBotao(rotulo, "erro", "⚠ Não consegui ler — tentar de novo");
      mostrarFeedback("erro",
        "⚠ Não consegui ler esse arquivo. Confira se é o backup do app. " +
        "Nada foi alterado neste aparelho.");
    }
  }).catch(function () {
    marcarBotao(rotulo, "erro", "⚠ Não consegui ler — tentar de novo");
    mostrarFeedback("erro", "⚠ Não consegui ler esse arquivo. Nada foi alterado neste aparelho.");
  });
});

/* ---------- configuração do Google ---------- */
document.getElementById("config-client-id").value = estado.config.clientId || "";
(document.getElementById("form-config") || document.createElement("form")).addEventListener("submit", function (ev) {
  ev.preventDefault();
  const clientId = document.getElementById("config-client-id").value.trim();
  guardarComFeedback(botaoDoFormulario(ev), { sincroniza: false,
    sucesso: clientId ? "✓ Client ID salvo neste aparelho." : "✓ Client ID apagado. O app segue offline, tudo salvo neste aparelho.",
    executar: function () { estado.config.clientId = clientId; } });
});

/* ---------- sincronização com o Google ----------
   Só roda com internet, Client ID configurado e o seu toque no botão.
   Você entra com a sua conta do Google e autoriza; nenhum dado passa
   por Muse ou por outra IA. As planilhas são as principais:
   Postagens e Trilha são só leitura aqui; Diário e Finanças recebem
   os lançamentos da fila por acréscimo (append), sem apagar nada. */
let tokenGoogle = null; let tokenExpira = 0;

function pedirToken() {
  if (tokenGoogle && Date.now() < tokenExpira) return Promise.resolve(tokenGoogle);
  return new Promise(function (resolve, reject) {
    if (!window.google || !google.accounts || !google.accounts.oauth2) {
      reject(new Error("A página do Google ainda não carregou. Confira a internet e tente de novo."));
      return;
    }
    const cliente = google.accounts.oauth2.initTokenClient({
      client_id: estado.config.clientId,
      scope: "https://www.googleapis.com/auth/spreadsheets https://www.googleapis.com/auth/tasks https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/documents https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/drive.metadata.readonly",
      callback: function (resposta) {
        if (resposta && resposta.access_token) { tokenGoogle = resposta.access_token; tokenExpira = Date.now() + ((resposta.expires_in || 3600) - 120) * 1000; resolve(tokenGoogle); }
        else reject(new Error("O Google não autorizou. Tente de novo."));
      }
    });
    cliente.requestAccessToken({ prompt: "", hint: "cmaia.julio@gmail.com" });
  });
}
async function chamarGoogle(url, opcoes) {
  opcoes = opcoes || {};
  // v.142: leitura relê de verdade (EXTRATO/RESUMO), sem cache HTTP
  // servindo número/data velhos.
  if (!opcoes.method || String(opcoes.method).toUpperCase() === "GET") {
    opcoes.cache = "no-store";
  }
  opcoes.headers = Object.assign({}, opcoes.headers, { Authorization: "Bearer " + tokenGoogle });
  let resposta = await fetch(url, opcoes);
  if (resposta.status === 401) { tokenGoogle = null; tokenExpira = 0; await pedirToken();
    opcoes.headers.Authorization = "Bearer " + tokenGoogle; resposta = await fetch(url, opcoes); }
  if (!resposta.ok) { let det = ""; try { det = (await resposta.json()).error.message; } catch (e) {}
    throw new Error("Google respondeu " + resposta.status + (det ? ": " + det : "")); }
  return resposta.json();
}
function lerPlanilha(id, faixa) {
  return chamarGoogle("https://sheets.googleapis.com/v4/spreadsheets/" + id + "/values/" + encodeURIComponent(faixa));
}
function gravarCelula(id, faixa, valor) {
  return chamarGoogle(
    "https://sheets.googleapis.com/v4/spreadsheets/" + id + "/values/" + encodeURIComponent(faixa) + "?valueInputOption=USER_ENTERED",
    { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ values: [[valor]] }) }
  );
}
function gravarLinha(id, faixa, valores) {
  return chamarGoogle(
    "https://sheets.googleapis.com/v4/spreadsheets/" + id + "/values/" + encodeURIComponent(faixa) + "?valueInputOption=USER_ENTERED",
    { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ values: [valores] }) }
  );
}
function acrescentarLinha(id, faixa, valores) {
  return chamarGoogle(
    "https://sheets.googleapis.com/v4/spreadsheets/" + id + "/values/" + encodeURIComponent(faixa) + ":append?valueInputOption=USER_ENTERED",
    { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ values: [valores] }) }
  );
}


/* v.200: menu Carreira, reorganização aprovada pelo Júlio em
   02/01/2027. Reúne concursos, currículo, Lattes, certificados
   e documentos de seleção que já existem no Drive, sincronizando
   com a pasta CARREIRA (antiga PROFISSIONAL, mesmo endereço) e
   suas subpastas CONCURSOS e CERTIFICADOS, mais o Currículo
   Lattes localizado por nome. Nada é inventado: categoria sem
   documento não mostra botão quebrado. Categorias fechadas por
   padrão; o que ele fechar continua fechado (data-chave). Só
   nome e link; conteúdo só ao tocar. */
/* CARREIRA-PURAS-INICIO */
const CATEGORIAS_CARREIRA = [
  { chave: "concursos", rotulo: "🏆 Concursos" },
  { chave: "curriculo", rotulo: "📄 Currículo e Lattes" },
  { chave: "certificados", rotulo: "🎓 Certificados" },
  { chave: "selecao", rotulo: "🗂️ Documentos de seleção" }
];
function normalizarNomeCarreira(nome) {
  return String(nome || "").toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}
function categorizarCarreira(lista) {
  const vistos = {};
  const grupos = CATEGORIAS_CARREIRA.map(function (c) {
    return { chave: c.chave, rotulo: c.rotulo, documentos: [] };
  });
  const porChave = {};
  grupos.forEach(function (g) { porChave[g.chave] = g; });
  (lista || []).forEach(function (doc) {
    if (!doc || !doc.nome || !doc.link) return;
    if (doc.mimeType === "application/vnd.google-apps.folder") return;
    const identidade = doc.id || doc.link;
    if (vistos[identidade]) return;
    vistos[identidade] = true;
    const nome = normalizarNomeCarreira(doc.nome);
    let chave = "selecao";
    if (doc.origem === "concursos" || /concurso|edital|selecao/.test(nome)) chave = "concursos";
    else if (/curriculo|lattes|linkedin/.test(nome)) chave = "curriculo";
    else if (doc.origem === "certificados" || /certificado/.test(nome)) chave = "certificados";
    porChave[chave].documentos.push(doc);
  });
  grupos.forEach(function (g) {
    g.documentos.sort(function (a, b) {
      return String(a.nome).localeCompare(String(b.nome), "pt-BR");
    });
  });
  return grupos;
}
/* CARREIRA-PURAS-FIM */
const PASTA_CARREIRA_ID = "1j8KJJ_MyvFTprf0orn3DBvNd49g5DbTh";
const PASTA_CONCURSOS_ID = "1xyB0XleoLas68z62oMCvqtEEPyoXl6t5";
const PASTA_CERTIFICADOS_ID = "1eyBeXhTO89TdlNqFTgEwMF5gSqTSD43G";
function desenharCarreira(lista, aviso) {
  const caixa = document.getElementById("carreira-botoes");
  const status = document.getElementById("carreira-status");
  if (!caixa) return;
  caixa.innerHTML = "";
  let total = 0;
  categorizarCarreira(lista).forEach(function (grupo) {
    if (!grupo.documentos.length) return;
    total += grupo.documentos.length;
    const det = document.createElement("details");
    det.className = "carreira-categoria";
    det.setAttribute("data-chave", "carreira-" + grupo.chave);
    const sum = document.createElement("summary");
    sum.textContent = grupo.rotulo + " (" + grupo.documentos.length + ")";
    det.appendChild(sum);
    const botoes = document.createElement("div");
    botoes.className = "doc-botoes";
    grupo.documentos.forEach(function (doc) {
      const link = document.createElement("a");
      link.className = "link-fonte link-grande doc-botao";
      link.href = doc.link; link.target = "_blank"; link.rel = "noopener";
      link.textContent = "📄 " + doc.nome;
      botoes.appendChild(link);
    });
    det.appendChild(botoes);
    caixa.appendChild(det);
  });
  aplicarDetalhesGuardados(caixa);
  if (status) status.textContent = aviso ||
    (total ? "" : "Nenhum documento na pasta CARREIRA por enquanto.");
}
function carreiraGuardados() {
  try {
    const guardados = JSON.parse(localStorage.getItem("meu-dia-carreira") || "[]");
    if (guardados.length) return guardados;
  } catch (e) {}
  /* Lista inicial conhecida em 02/01/2027; a primeira leitura
     das pastas substitui. Só documentos que já existem. */
  return [
    { nome: "Concursos Abertos — Recife e Região Metropolitana", origem: "concursos", link: "https://docs.google.com/document/d/1-C7JBo_ckAT1HHQ6uSuomhQvv8lUqvWkNp_fKV4yYEw/edit?usp=drivesdk" },
    { nome: "Currículo Lattes", link: "https://docs.google.com/document/d/1jzmYVPQVgf9pQSh4dgUi08eY-GGwCSFnGJbLXdFEsCg/edit?usp=drivesdk" },
    { nome: "Perfil do LinkedIn — Julio Cesar Maia da Silva", link: "https://docs.google.com/document/d/1zH3VEcQCs-9Ncn3iSCq52vUseFiJSRLcJU_k3iAW-_U/edit?usp=drivesdk" },
    { nome: "CERTIFICADO - A EDUCAÇÃO DO MUNDO IMEDIATISTA.pdf", origem: "certificados", link: "https://drive.google.com/file/d/1uH2kuvWFa88a59xQ7sQYS4lCCbV3SVIa/view?usp=drivesdk" },
    { nome: "CERTIFICADO_Desenvolve Damas 2024_final-38.pdf", origem: "certificados", link: "https://drive.google.com/file/d/1IC93ukMdBJfPaXWTU5p-E58Vih-VlUTq/view?usp=drivesdk" },
    { nome: "certificado-participacao-eVx6a.pdf", origem: "certificados", link: "https://drive.google.com/file/d/1qo4PA45x6L-0Om6xke2cUsD4_sTCAVst/view?usp=drivesdk" },
    { nome: "violencia_de_genero_contra_mulheres_e_meninas_prevencao_em_tres_niveis_turma_ago2025_certificado.pdf", origem: "certificados", link: "https://drive.google.com/file/d/1CuMSDsLxz1aVD1Z3OtmXk1sZcyrhtv3_/view?usp=drivesdk" }
  ];
}
async function listarPastaDrive(pastaId, origem) {
  const q = encodeURIComponent("'" + pastaId + "' in parents and trashed=false");
  const dados = await chamarGoogle("https://www.googleapis.com/drive/v3/files?q=" + q + "&pageSize=100&orderBy=name&fields=files(id,name,mimeType,webViewLink,modifiedTime)");
  return (dados.files || []).filter(function (f) { return f.webViewLink; })
    .map(function (f) {
      return { id: f.id, nome: f.name, link: f.webViewLink,
        mimeType: f.mimeType, origem: origem };
    });
}
async function atualizarCarreira() {
  desenharCarreira(carreiraGuardados(), "Atualizando a lista da pasta CARREIRA…");
  if (!navigator.onLine || !estado.config.clientId) {
    desenharCarreira(carreiraGuardados(), "Sem internet agora: mostrando a última lista guardada neste aparelho.");
    return;
  }
  try {
    await pedirToken();
    const partes = await Promise.all([
      listarPastaDrive(PASTA_CARREIRA_ID, "carreira"),
      listarPastaDrive(PASTA_CONCURSOS_ID, "concursos"),
      listarPastaDrive(PASTA_CERTIFICADOS_ID, "certificados"),
      (async function () {
        const q = encodeURIComponent("(name contains 'Currículo' or name contains 'Lattes') and trashed=false");
        const dados = await chamarGoogle("https://www.googleapis.com/drive/v3/files?q=" + q + "&pageSize=20&orderBy=name&fields=files(id,name,mimeType,webViewLink,modifiedTime)");
        return (dados.files || []).filter(function (f) { return f.webViewLink; })
          .map(function (f) {
            return { id: f.id, nome: f.name, link: f.webViewLink,
              mimeType: f.mimeType, origem: "busca" };
          });
      })()
    ]);
    const lista = [].concat.apply([], partes);
    try { localStorage.setItem("meu-dia-carreira", JSON.stringify(lista)); } catch (e) {}
    desenharCarreira(lista, "");
  } catch (e) {
    desenharCarreira(carreiraGuardados(), "Não consegui atualizar agora (" + e.message + "). Mostrando a última lista guardada; toque em Sincronizar e autorize o acesso de leitura ao Drive se o Google pedir.");
  }
}


/* v.197: Turmas — tarefas dos discentes, parecido com o Google
   Tarefas, separado por turmas individuais. Cada turma tem um
   documento próprio no Google Docs, na pasta AULAS,
   identificado por série/turma no nome. O que ele
   lança, adia, conclui ou altera no app aparece no documento, e
   o que for alterado no documento aparece no app: vale a
   anotação mais recente, sem duplicar e sem ressuscitar tarefa
   apagada. Pendente fica visível neste aparelho até sincronizar.
   Limite honesto: no documento, a edição precisa seguir o
   formato das linhas (☐ pendente, ☑ concluída, prazo depois de
   "prazo:"); texto livre vai em Observações e é preservado. */
const PASTA_AULAS_ID = "1EEHCIPcpUu7FpnXrD2W-H5kOrMByKt2L";
const PREFIXO_DOC_TURMA = "Tarefas dos discentes — ";

/* v.198: Planos de aula por ano, dentro do menu Turmas, a pedido
   do Júlio em 02/01/2027. Submenus suspensos, fechados por
   padrão, um para cada ano/série do 5º ano ao 3º ano do ensino
   médio. Ao abrir um ano, aparecem os planos daquele ano que
   estão na pasta AULAS do Drive, separados por disciplina, com
   botão grande para abrir cada documento. Sincroniza com a
   pasta: plano que entra aparece no ano certo, plano que sai
   some, sem duplicar. O que ele fechar continua fechado
   (data-chave guardado no aparelho). */
/* PLANOS-PURAS-INICIO */
const ANOS_AULAS = [
  { chave: "5ano", rotulo: "5º ano", padroes: [/^5\s*[ºo°]?\s*ano\b/, /^quinto\s+ano\b/] },
  { chave: "6ano", rotulo: "6º ano", padroes: [/^6\s*[ºo°]?\s*ano\b/, /^sexto\s+ano\b/] },
  { chave: "7ano", rotulo: "7º ano", padroes: [/^7\s*[ºo°]?\s*ano\b/, /^setimo\s+ano\b/] },
  { chave: "8ano", rotulo: "8º ano", padroes: [/^8\s*[ºo°]?\s*ano\b/, /^oitavo\s+ano\b/] },
  { chave: "9ano", rotulo: "9º ano", padroes: [/^9\s*[ºo°]?\s*ano\b/, /^nono\s+ano\b/] },
  { chave: "1serie", rotulo: "1ª série do ensino médio",
    padroes: [/^1\s*[ªaºo°]?\s*serie\b/, /^primeir[oa]\s+serie\b/,
              /^1\s*[ºo°]?\s*ano\s+do\s+ensino\s+medio\b/] },
  { chave: "2serie", rotulo: "2ª série do ensino médio",
    padroes: [/^2\s*[ªaºo°]?\s*serie\b/, /^segund[oa]\s+serie\b/,
              /^2\s*[ºo°]?\s*ano\s+do\s+ensino\s+medio\b/] },
  { chave: "3serie", rotulo: "3ª série do ensino médio",
    padroes: [/^3\s*[ªaºo°]?\s*serie\b/, /^terceir[oa]\s+serie\b/,
              /^3\s*[ºo°]?\s*ano\s+do\s+ensino\s+medio\b/] }
];
function normalizarNomeAula(nome) {
  return String(nome || "").toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
}
function classificarPlanoAula(nome) {
  const bruto = String(nome || "").trim();
  const n = normalizarNomeAula(bruto);
  /* Documento de tarefas da turma e índice não são plano de ano. */
  if (/^tarefas dos discentes\b/.test(n)) return null;
  if (/^indice\b/.test(n)) return null;
  for (const ano of ANOS_AULAS) {
    if (ano.padroes.some(function (re) { return re.test(n); })) {
      const partes = bruto.split(/\s+[—–-]\s+/);
      const disciplina = partes.length > 1
        ? partes.slice(1).join(" — ").trim() : bruto;
      return { anoChave: ano.chave, anoRotulo: ano.rotulo,
               disciplina: disciplina || bruto };
    }
  }
  return null;
}
function agruparPlanosAula(lista) {
  const vistos = {};
  const grupos = ANOS_AULAS.map(function (ano) {
    return { chave: ano.chave, rotulo: ano.rotulo, planos: [] };
  });
  (lista || []).forEach(function (doc) {
    if (!doc || !doc.nome || !doc.link) return;
    const chaveDoc = doc.link || doc.nome;
    if (vistos[chaveDoc]) return;
    vistos[chaveDoc] = true;
    const c = classificarPlanoAula(doc.nome);
    if (!c) return;
    const grupo = grupos.find(function (g) { return g.chave === c.anoChave; });
    if (grupo) grupo.planos.push({ nome: doc.nome, link: doc.link,
      id: doc.id || "", modificado: doc.modificado || "",
      tema: doc.tema || "", objetivo: doc.objetivo || "",
      disciplina: c.disciplina });
  });
  grupos.forEach(function (g) {
    g.planos.sort(function (a, b) {
      return a.disciplina.localeCompare(b.disciplina, "pt-BR");
    });
  });
  return grupos;
}
function extrairResumoPlano(paragrafos) {
  let tema = "", objetivo = "";
  (paragrafos || []).forEach(function (t) {
    const texto = String(t || "").trim();
    if (!tema && /^tema\s*:/i.test(texto)) {
      tema = texto.replace(/^tema\s*:\s*/i, "").trim();
    }
    if (!objetivo && /^objetivo\s*:/i.test(texto)) {
      objetivo = texto.replace(/^objetivo\s*:\s*/i, "").trim();
    }
  });
  return { tema: tema, objetivo: objetivo };
}
/* PLANOS-PURAS-FIM */
function planosAulaGuardados() {
  try {
    const guardados = JSON.parse(
      localStorage.getItem("meu-dia-planos-aulas") || "null");
    if (guardados && Array.isArray(guardados.planos)) return guardados;
  } catch (e) {}
  /* Lista inicial conhecida da pasta AULAS em 02/01/2027; a
     primeira leitura da pasta substitui, sem duplicar. */
  const base = "https://docs.google.com/document/d/";
  const fim = "/edit?usp=drivesdk";
  const ini = function (nome, id, tema, objetivo) { return { nome: nome, id: id, link: base + id + fim, tema: tema || "", objetivo: objetivo || "" }; };
  return { indice: ini("ÍNDICE PLANOS DE AULA",
      "1DP52GNBGV9vIn8SntwV5TlusbVMNLhrkXM0tQ_FVcE8"), planos: [
    ini("5º ano do ensino fundamental — Formação de leitores", "1ApZ621JKvECTn6S5eDIIAQeRHT0KSVDYeOHnrA1dA3s", "Escolha, leitura lenta e conversa sobre o que foi lido.", "Escolher uma leitura pelo próprio gosto, ler devagar sem obrigação de terminar na hora e conversar sobre o que chamou atenção."),
    ini("5º ano do ensino fundamental — Gramática", "1AO-dXES5PCKQJS1WaxhC_tCPGCrHDVcUorcekqV6ohw", "Pontuação e concordância dentro de um texto informativo curto sobre o bairro ou a escola.", "Usar ponto final, vírgula e letra maiúscula para separar ideias e fazer concordância entre sujeito e verbo nas próprias frases, revisando o texto produzido."),
    ini("6º ano do ensino fundamental — Formação de leitores", "1Os5xSauv6JDOhZ-PFvouiaij5rJPOxoFPcQvuHZhNsY", "Leitura de conto curto com conversa sobre personagem, conflito e final.", "Ler um conto inteiro com atenção, conversar sobre personagem e conflito e reler um trecho para perceber o que passou despercebido."),
    ini("6º ano do ensino fundamental — Gramática", "1-lxrbi35gC1yiBSWECjwoDGQrBZ_7S8gBJm2TGMclBE", "Modos verbais indicativo, subjuntivo e imperativo a partir de notícia, receita e aviso.", "Identificar os efeitos de sentido dos modos verbais conforme o gênero e a intenção de quem fala, e empregar concordância nominal e verbal na produção."),
    ini("7º ano do ensino fundamental — Formação de leitores", "1Tf698YcJyMhRKFSF2OIod3OkcOR1dh_LA7uB--8IG9I", "Leitura de poemas em voz alta, escuta e escolha de verso.", "Ouvir e ler poemas percebendo ritmo, imagem e emoção, escolher um verso e dizer o que ele faz com quem lê."),
    ini("7º ano do ensino fundamental — Gramática", "1VyoU4eZGV-L63N4R8Xt5TaQDLA1EboVGeX_FUkp38d8", "Estrutura básica da oração e transitividade verbal a partir de manchetes e frases do cotidiano.", "Identificar sujeito, predicado e complementos do verbo e perceber quando o verbo pede complemento para o sentido ficar completo."),
    ini("8º ano do ensino fundamental — Formação de leitores", "11GqBSJ5tckKWb1sxUyJi9Qy38GNTM_wn-h4h24lSgr4", "Leitura de romance em capítulos, com conversa por partes e registro de caminho.", "Sustentar a leitura de um romance ao longo de encontros, conversar sobre enredo e personagens sem pressa de concluir e registrar o caminho de leitura."),
    ini("8º ano do ensino fundamental — Gramática", "12uoVbaWg4FslsdtG85OTjSgIPXw2BkdM-9pUsfI0fD0", "Revisão gramatical dentro da produção de notícia, entrevista e opinião.", "Utilizar, ao produzir e revisar texto, conhecimentos de ortografia, concordância nominal e verbal, regência, tempos verbais e pontuação, entendendo a revisão como cuidado com o leitor."),
    ini("9º ano do ensino fundamental — Formação de leitores", "1vqduD7n_LkBFsbfNlPPjSd2jtbBeNjQ0vMfMyqKEnl8", "Conto fantástico brasileiro: o impossível contado com naturalidade.", "Ler um conto fantástico percebendo como o impossível entra na vida comum sem espanto, conversar sobre o efeito disso e registrar a própria leitura."),
    ini("9º ano do ensino fundamental — Gramática", "1ApRaJ1PZOWfZktywIFb71T3fu17pYBMKyNcDLtVCanc", "Regência verbal e nominal e colocação pronominal na norma padrão e no português brasileiro falado.", "Comparar regência e colocação pronominal na norma padrão e no uso brasileiro, e empregar essas escolhas com consciência ao produzir texto formal."),
    ini("1ª série do ensino médio — Formação de leitores", "1v9DeKpr-LGQQWqc2z3bLeFoHS5-j1jz_wiWdWk60Px0", "Escolha de leitura, conversa sobre gosto e registro de repertório pessoal.", "Ampliar o repertório de leitura por escolha orientada, conversar sobre gosto sem hierarquia boba e registrar textos que podem virar repertório de escrita."),
    ini("1ª série do ensino médio — Gramática e Redação", "1MKiv9RchUeIXrobsHZbyleBgbHR5OPsumaVjXD33J9w", "O parágrafo como unidade de pensamento: tópico frasal, desenvolvimento e conectivos.", "Escrever parágrafos com ideia central clara, sustentação com exemplo ou explicação e ligação entre frases por conectivos adequados, revisando concordância e pontuação dentro do próprio texto."),
    ini("1ª série do ensino médio — Literatura", "1FATsA_aXIYDkwsSOHIDvQv-ke7NGCMfaSsLnfXKAxtg", "Os primeiros textos sobre o Brasil e o olhar de quem escreve: carta de viagem e sátira.", "Perceber que todo texto literário nasce de um lugar e de um olhar, comparar o espanto de quem chega com a crítica de quem já vive no lugar e reconhecer assimilações e rupturas no começo da literatura brasileira."),
    ini("2ª série do ensino médio — Formação de leitores", "1nYENFaSWsVRl1vEthjxAV_7NaYXuLA8ZqsijYIPAWVI", "Leitura integral de romance com clube de conversa e registro de interpretação.", "Ler um romance inteiro sustentando o fôlego, interpretar personagens e conflitos com provas do texto e ouvir leituras diferentes da própria."),
    ini("2ª série do ensino médio — Gramática e Redação", "11jVzlLnbL9MWGZ3INY3oIUByvRvEVgOU8JQxjhL6Bhg", "Argumentação: tese, argumentos, repertório sociocultural e contra-argumento.", "Formular tese clara, sustentar com argumentos e repertório pertinente, reconhecer o outro lado sem perder a posição e revisar a norma padrão como ferramenta de clareza, não como enfeite."),
    ini("2ª série do ensino médio — Literatura", "1ymmNeAWLBn27crTQVMz2z332bpln5NDo7xjOXxBWi34", "O narrador que não é neutro: ciúme, memória e dúvida no romance do século XIX.", "Perceber as peculiaridades do romance como gênero, em especial a múltipla perspectiva da vida humana e social, e desconfiar com método de um narrador que conta a própria história."),
    ini("3ª série do ensino médio — Formação de leitores", "1C5bVUv2MpjNw-o8WTylWK6mDeMhvYjiXUFd9pNcFtUc", "Leitura literária como repertório sociocultural produtivo e como experiência pessoal.", "Transformar leitura literária em repertório com autoria: entender a obra, ligar ao tema e escrever com as próprias palavras, sem citação decorada e vazia."),
    ini("3ª série do ensino médio — Gramática e Redação", "13TtrX9tYvmuNfHZU859QWCzCydOGQe2hzTTyGSHw55I", "Texto dissertativo-argumentativo do ENEM: leitura do tema, projeto, repertório e intervenção completa.", "Planejar o texto antes de escrever, desenvolver argumentação com repertório produtivo e fechar com proposta de intervenção completa, revisando coesão, concordância, regência e pontuação como parte da nota e da clareza."),
    ini("3ª série do ensino médio — Literatura", "1ky9ERM3PJbpY5Ff0xTV0kVIQMwmw3YEYDCKTp-COdo8", "Poesia moderna e contemporânea: o eu lírico que deseja, lembra e inventa outro lugar.", "Compartilhar sentidos construídos na leitura de textos literários, perceber diferenças entre leituras pessoais e coletivas e usar o poema como repertório de alma, estilo e autoria para a escrita.")
  ] };
}
function desenharPlanosAula(dados, aviso) {
  const caixa = document.getElementById("aulas-anos");
  const status = document.getElementById("aulas-anos-status");
  if (!caixa) return;
  const lista = (dados && dados.planos) || [];
  caixa.innerHTML = "";
  if (dados && dados.indice && dados.indice.link) {
    const linkIndice = document.createElement("a");
    linkIndice.className = "link-fonte link-grande doc-botao";
    linkIndice.href = dados.indice.link;
    linkIndice.target = "_blank"; linkIndice.rel = "noopener";
    linkIndice.textContent = "📄 Índice dos planos de aula";
    caixa.appendChild(linkIndice);
  }
  agruparPlanosAula(lista).forEach(function (grupo) {
    const det = document.createElement("details");
    det.className = "aula-ano";
    det.setAttribute("data-chave", "aulas-ano-" + grupo.chave);
    const sum = document.createElement("summary");
    sum.textContent = "🎓 " + grupo.rotulo +
      (grupo.planos.length ? " (" + grupo.planos.length + ")" : "");
    det.appendChild(sum);
    if (!grupo.planos.length) {
      const vazio = document.createElement("p");
      vazio.className = "ajuda";
      vazio.textContent = "Nenhum plano deste ano na pasta AULAS por enquanto.";
      det.appendChild(vazio);
    }
    grupo.planos.forEach(function (plano) {
      /* v.199: card-resumo do plano — disciplina, tema e
         objetivo em uma frase; o plano inteiro continua no
         documento. Sem tema/objetivo no documento, o card
         mostra só disciplina e nome, sem inventar. */
      const card = document.createElement("article");
      card.className = "plano-card";
      const disc = document.createElement("strong");
      disc.className = "plano-card-disciplina";
      disc.textContent = "📄 " + plano.disciplina;
      card.appendChild(disc);
      if (plano.tema) {
        const tema = document.createElement("p");
        tema.className = "plano-card-tema";
        tema.textContent = "Tema: " + plano.tema;
        card.appendChild(tema);
      }
      if (plano.objetivo) {
        const objetivo = document.createElement("p");
        objetivo.className = "plano-card-objetivo";
        objetivo.textContent = "Objetivo: " + plano.objetivo;
        card.appendChild(objetivo);
      }
      if (!plano.tema && !plano.objetivo) {
        const nome = document.createElement("p");
        nome.className = "plano-card-nome";
        nome.textContent = plano.nome;
        card.appendChild(nome);
      }
      const link = document.createElement("a");
      link.className = "link-fonte link-grande doc-botao plano-card-abrir";
      link.href = plano.link; link.target = "_blank"; link.rel = "noopener";
      link.textContent = "Abrir documento completo";
      link.title = plano.nome;
      card.appendChild(link);
      det.appendChild(card);
    });
    caixa.appendChild(det);
  });
  aplicarDetalhesGuardados(caixa);
  if (status) status.textContent = aviso || "";
}
function desenharPlanosAulaGuardados() {
  desenharPlanosAula(planosAulaGuardados(), "");
}
async function atualizarPlanosAula() {
  desenharPlanosAula(planosAulaGuardados(),
    "Atualizando os planos da pasta AULAS…");
  if (!navigator.onLine || !estado.config.clientId) {
    desenharPlanosAula(planosAulaGuardados(),
      "Sem internet agora: mostrando a última lista guardada neste aparelho.");
    return false;
  }
  try {
    await pedirToken();
    const q = encodeURIComponent("'" + PASTA_AULAS_ID +
      "' in parents and trashed=false");
    const dados = await chamarGoogle(
      "https://www.googleapis.com/drive/v3/files?q=" + q +
      "&pageSize=100&orderBy=name&fields=files(id,name,mimeType,webViewLink,modifiedTime)");
    const arquivos = (dados.files || []).filter(function (f) {
      return f.webViewLink &&
        f.mimeType !== "application/vnd.google-apps.folder";
    });
    const indiceArq = arquivos.find(function (f) {
      return /^indice\b/.test(normalizarNomeAula(f.name));
    });
    const anteriores = {};
    (planosAulaGuardados().planos || []).forEach(function (p) {
      if (p.id) anteriores[p.id] = p;
    });
    const lista = await Promise.all(arquivos
      .filter(function (f) { return classificarPlanoAula(f.name); })
      .map(async function (f) {
        const antes = anteriores[f.id] || {};
        let tema = antes.tema || "", objetivo = antes.objetivo || "";
        /* Tema e objetivo acompanham o documento: só relê o
           documento quando ele mudou desde a última leitura. */
        if (antes.modificado !== (f.modifiedTime || "")) {
          try {
            const doc = await chamarGoogle(
              "https://docs.googleapis.com/v1/documents/" + f.id, {});
            const paragrafos = ((doc.body && doc.body.content) || [])
              .map(function (bloco) {
                const p = bloco.paragraph;
                if (!p) return "";
                return (p.elements || []).map(function (el) {
                  return (el.textRun && el.textRun.content) || "";
                }).join("").trim();
              }).filter(Boolean);
            const resumo = extrairResumoPlano(paragrafos);
            tema = resumo.tema; objetivo = resumo.objetivo;
          } catch (e) { /* mantém o resumo guardado, sem inventar */ }
        }
        return { nome: f.name, id: f.id, link: f.webViewLink,
                 modificado: f.modifiedTime || "",
                 tema: tema, objetivo: objetivo };
      }));
    const guardado = { planos: lista,
      indice: indiceArq ? { nome: indiceArq.name, link: indiceArq.webViewLink } : null };
    try { localStorage.setItem("meu-dia-planos-aulas",
      JSON.stringify(guardado)); } catch (e) {}
    desenharPlanosAula(guardado, "");
    return true;
  } catch (e) {
    desenharPlanosAula(planosAulaGuardados(),
      "Não consegui atualizar os planos agora (" + e.message +
      "). Mostrando a última lista guardada; toque em Sincronizar e " +
      "autorize o acesso ao Drive se o Google pedir.");
    return false;
  }
}
function turmasEstado() {
  if (!estado.turmas || typeof estado.turmas !== "object") {
    estado.turmas = { escola: "", escolaAtualizadoEm: "", lista: [] };
  }
  if (!Array.isArray(estado.turmas.lista)) estado.turmas.lista = [];
  if (typeof estado.turmas.escola !== "string") estado.turmas.escola = "";
  if (typeof estado.turmas.escolaAtualizadoEm !== "string") {
    estado.turmas.escolaAtualizadoEm = "";
  }
  return estado.turmas;
}
function nomeDocTurma(serieTurma) {
  return PREFIXO_DOC_TURMA + String(serieTurma || "").trim();
}
/* TURMAS-PURAS-INICIO */
function prazoBR(prazo) {
  const p = String(prazo || "").trim().split("-");
  return p.length === 3 ? p[2] + "/" + p[1] + "/" + p[0] : "";
}
function prazoISO(texto) {
  const t = String(texto || "").trim();
  if (!t || /^em branco$/i.test(t)) return "";
  let m = t.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) return t;
  m = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m) return m[3] + "-" + m[2].padStart(2, "0") + "-" + m[1].padStart(2, "0");
  return "";
}
function gerarTextoDocTurma(turma, escola, escolaAtualizadoEm) {
  const linhas = [];
  linhas.push(PREFIXO_DOC_TURMA + turma.serieTurma);
  linhas.push("Escola: " + (escola || ""));
  linhas.push("Série/turma: " + turma.serieTurma);
  linhas.push("[turma:" + turma.id + "; escola-atualizado:" +
    (escolaAtualizadoEm || "") + "]");
  linhas.push("Como usar: ☐ é pendente e ☑ é concluída. O prazo pode " +
    "ficar em branco. Para adiar, troque a data depois de “prazo:”. " +
    "Não apague os códigos entre colchetes.");
  const escreverTarefa = function (t) {
    // v.201: tipo, disciplina e observação na mesma linha, no
    // mesmo formato; linha antiga sem eles continua valendo.
    let linhaTarefa = (t.feita ? "☑ " : "☐ ") + t.tema;
    if (t.tipo) linhaTarefa += " | tipo: " + t.tipo;
    if (t.disciplina) linhaTarefa += " | disciplina: " + t.disciplina;
    linhaTarefa += " | prazo: " +
      (t.prazo ? prazoBR(t.prazo) : "em branco");
    if (t.observacao) linhaTarefa += " | obs: " + t.observacao;
    linhas.push(linhaTarefa +
      " [tarefa:" + t.id + "; atualizado:" + (t.atualizadoEm || "") + "]");
    (t.subtarefas || []).forEach(function (s) {
      linhas.push("  " + (s.feita ? "☑ " : "☐ ") + s.texto +
        " [sub:" + s.id + "; atualizado:" + (s.atualizadoEm || "") + "]");
    });
    (t.historico || []).forEach(function (h) {
      linhas.push("  Histórico: " + h);
    });
  };
  linhas.push("");
  linhas.push("Pendentes");
  const pendentes = (turma.tarefas || []).filter(function (t) { return !t.feita; });
  if (!pendentes.length) linhas.push("Nenhuma tarefa pendente.");
  pendentes.forEach(escreverTarefa);
  linhas.push("");
  linhas.push("Concluídas");
  const concluidas = (turma.tarefas || []).filter(function (t) { return t.feita; });
  if (!concluidas.length) linhas.push("Nenhuma tarefa concluída.");
  concluidas.forEach(escreverTarefa);
  // v.201: trava de remoção também no documento, para a tarefa
  // excluída não ressuscitar em outro aparelho nem em releitura.
  (turma.removidas || []).forEach(function (r) {
    if (r && r.id) linhas.push("[removida:" + r.id + "; em:" +
      (r.removidoEm || "") + "]");
  });
  linhas.push("");
  linhas.push("Observações");
  if (turma.observacoes) linhas.push(turma.observacoes);
  return linhas.join("\n") + "\n";
}
function analisarTextoDocTurma(texto) {
  const resultado = { turmaId: "", escola: "", escolaAtualizadoEm: "",
    serieTurma: "", tarefas: [], observacoes: "", removidas: [] };
  const observacoes = [];
  let secao = "", tarefaAtual = null, emObservacoes = false;
  String(texto || "").split("\n").forEach(function (linhaBruta) {
    const linha = linhaBruta.replace(/\s+$/, "");
    const limpa = linha.trim();
    if (!limpa) return;
    if (emObservacoes) { observacoes.push(linhaBruta.trim()); return; }
    if (limpa.indexOf(PREFIXO_DOC_TURMA) === 0) {
      resultado.serieTurma = limpa.slice(PREFIXO_DOC_TURMA.length).trim();
      return;
    }
    if (/^Escola:/i.test(limpa)) {
      resultado.escola = limpa.replace(/^Escola:\s*/i, "").trim();
      return;
    }
    if (/^Série\/turma:/i.test(limpa)) {
      resultado.serieTurma = limpa.replace(/^Série\/turma:\s*/i, "").trim();
      return;
    }
    const mTurma = limpa.match(/^\[turma:([^;\]]+)(?:;\s*escola-atualizado:([^\]]*))?\]$/);
    if (mTurma) {
      resultado.turmaId = mTurma[1].trim();
      resultado.escolaAtualizadoEm = (mTurma[2] || "").trim();
      return;
    }
    const mRemovida = limpa.match(/^\[removida:([^;\]]+)(?:;\s*em:([^\]]*))?\]$/);
    if (mRemovida) {
      resultado.removidas.push({ id: mRemovida[1].trim(),
        removidoEm: (mRemovida[2] || "").trim() });
      return;
    }
    if (/^Como usar:/i.test(limpa)) return;
    if (/^Pendentes$/i.test(limpa)) { secao = "pendentes"; return; }
    if (/^Concluídas$/i.test(limpa)) { secao = "concluidas"; return; }
    if (/^Observações$/i.test(limpa)) { emObservacoes = true; return; }
    if (/^Nenhuma tarefa (pendente|concluída)\.$/i.test(limpa)) return;
    const mHist = linha.match(/^\s+Histórico:\s*(.+)$/);
    if (mHist && tarefaAtual) { tarefaAtual.historico.push(mHist[1].trim()); return; }
    const mSub = linha.match(/^\s+([☐☑])\s+(.+?)(?:\s*\[sub:([^;\]]+)(?:;\s*atualizado:([^\]]*))?\])?\s*$/);
    if (mSub && tarefaAtual && /^\s{2,}/.test(linha)) {
      tarefaAtual.subtarefas.push({
        id: mSub[3] ? mSub[3].trim() : "",
        texto: mSub[2].trim(),
        feita: mSub[1] === "☑",
        atualizadoEm: (mSub[4] || "").trim()
      });
      return;
    }
    const mTarefa = limpa.match(/^([☐☑])\s+(.+?)\s*(?:\[tarefa:([^;\]]+)(?:;\s*atualizado:([^\]]*))?\])?\s*$/);
    if (mTarefa && secao) {
      // v.201: segmentos "chave: valor" depois do tema; linha
      // antiga só com prazo continua sendo lida do mesmo jeito.
      const segmentos = mTarefa[2].split(/\s+\|\s+/);
      const campos = { tema: segmentos[0].trim(), tipo: "",
        disciplina: "", prazo: "", observacao: "" };
      segmentos.slice(1).forEach(function (seg) {
        const mSeg = seg.match(/^(tipo|disciplina|prazo|obs):\s*(.*)$/i);
        if (!mSeg) { campos.tema += " | " + seg.trim(); return; }
        const chave = mSeg[1].toLowerCase();
        if (chave === "prazo") campos.prazo = prazoISO(mSeg[2]);
        else if (chave === "obs") campos.observacao = mSeg[2].trim();
        else campos[chave] = mSeg[2].trim();
      });
      tarefaAtual = {
        id: mTarefa[3] ? mTarefa[3].trim() : "",
        tema: campos.tema, tipo: campos.tipo,
        disciplina: campos.disciplina, observacao: campos.observacao,
        prazo: campos.prazo,
        feita: mTarefa[1] === "☑",
        atualizadoEm: (mTarefa[4] || "").trim(),
        historico: [], subtarefas: []
      };
      resultado.tarefas.push(tarefaAtual);
      return;
    }
    /* Texto livre fora do formato não se perde: vai para
       Observações e continua no documento. */
    observacoes.push(limpa);
  });
  resultado.observacoes = observacoes.join("\n").trim();
  return resultado;
}
function _igualTurma(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
function _baseTarefa(t) {
  return t && t.base ? t.base : null;
}
function _camposTarefa(t) {
  return { tema: t.tema, tipo: t.tipo || "",
    disciplina: t.disciplina || "", observacao: t.observacao || "",
    prazo: t.prazo || "", feita: !!t.feita };
}
/* v.201: ajudantes puros da tela nova das turmas. */
function seloPrazoTurma(prazo, hoje, feita) {
  if (feita || !prazo) return null;
  if (prazo < hoje) return { chave: "vencida", rotulo: "vencida" };
  if (prazo === hoje) return { chave: "hoje", rotulo: "hoje" };
  const d = new Date(hoje + "T12:00:00");
  d.setDate(d.getDate() + 1);
  const amanha = d.getFullYear() + "-" +
    String(d.getMonth() + 1).padStart(2, "0") + "-" +
    String(d.getDate()).padStart(2, "0");
  if (prazo === amanha) return { chave: "amanha", rotulo: "amanhã" };
  return null;
}
function ordenarPendentesTurma(tarefas) {
  return (tarefas || []).filter(function (t) { return !t.feita; })
    .slice().sort(function (a, b) {
      if (!a.prazo && !b.prazo) return 0;
      if (!a.prazo) return 1;
      if (!b.prazo) return -1;
      return a.prazo < b.prazo ? -1 : (a.prazo > b.prazo ? 1 : 0);
    });
}
function contagemTurma(tarefas, hoje) {
  const pendentes = (tarefas || []).filter(function (t) { return !t.feita; });
  const vencidas = pendentes.filter(function (t) {
    return t.prazo && t.prazo < hoje;
  }).length;
  return { pendentes: pendentes.length, vencidas: vencidas,
    texto: pendentes.length +
      (pendentes.length === 1 ? " pendente" : " pendentes") +
      (vencidas ? " · " + vencidas +
        (vencidas === 1 ? " vencida" : " vencidas") : "") };
}
function tarefaIgualTurma(tarefas, nova) {
  const norm = function (s) {
    return String(s || "").trim().toLowerCase().replace(/\s+/g, " ");
  };
  return (tarefas || []).find(function (t) {
    return norm(t.tema) === norm(nova.tema) &&
      (t.prazo || "") === (nova.prazo || "") &&
      norm(t.tipo) === norm(nova.tipo) &&
      norm(t.disciplina) === norm(nova.disciplina);
  }) || null;
}
function ultimaDisciplinaTurma(tarefas) {
  const lista = (tarefas || []).filter(function (t) { return t.disciplina; });
  if (!lista.length) return "";
  return lista.slice().sort(function (a, b) {
    return String(b.atualizadoEm || b.criadoEm || "")
      .localeCompare(String(a.atualizadoEm || a.criadoEm || ""));
  })[0].disciplina;
}
function unirRemovidasTurma(a, b) {
  const por = {};
  (a || []).concat(b || []).forEach(function (r) {
    if (!r || !r.id) return;
    if (!por[r.id] || String(r.removidoEm || "") >
        String(por[r.id].removidoEm || "")) {
      por[r.id] = { id: r.id, removidoEm: r.removidoEm || "" };
    }
  });
  return Object.keys(por).map(function (id) { return por[id]; });
}
function _camposSub(s) { return { texto: s.texto, feita: !!s.feita }; }
function mesclarSubtarefas(locais, doDoc, docModificadoEm, agoraISO,
    removidas) {
  const resultado = [];
  const idsDoc = {};
  const travadas = {};
  (removidas || []).forEach(function (r) {
    if (r && r.id) travadas[r.id] = r.removidoEm || "";
  });
  (doDoc || []).forEach(function (sDoc) {
    if (sDoc.id && travadas[sDoc.id] !== undefined &&
        String(sDoc.atualizadoEm || "") <= travadas[sDoc.id]) return;
    const local = (locais || []).find(function (s) { return s.id && s.id === sDoc.id; });
    if (!local) {
      resultado.push({ id: sDoc.id || ("sub-doc-" + resultado.length + "-" +
        sDoc.texto.length), texto: sDoc.texto, feita: sDoc.feita,
        atualizadoEm: sDoc.atualizadoEm || agoraISO, sincronizada: true,
        base: _camposSub(sDoc) });
      return;
    }
    idsDoc[local.id] = true;
    const base = local.base || _camposSub(local);
    const docMudou = !_igualTurma(_camposSub(sDoc), base);
    const localMudou = !_igualTurma(_camposSub(local), base);
    let vencedora;
    if (docMudou && !localMudou) vencedora = sDoc;
    else if (localMudou && !docMudou) vencedora = local;
    else if (docMudou && localMudou) {
      vencedora = (docModificadoEm || "") > (local.atualizadoEm || "")
        ? sDoc : local;
    } else vencedora = local;
    resultado.push({ id: local.id, texto: vencedora.texto,
      feita: !!vencedora.feita,
      atualizadoEm: vencedora === sDoc
        ? (sDoc.atualizadoEm || docModificadoEm || agoraISO)
        : local.atualizadoEm,
      sincronizada: vencedora !== local || !localMudou,
      base: vencedora === sDoc ? _camposSub(sDoc) : local.base });
  });
  (locais || []).forEach(function (local) {
    if (idsDoc[local.id]) return;
    if (local.id && travadas[local.id] !== undefined &&
        String(local.atualizadoEm || "") <= travadas[local.id]) return;
    if (local.sincronizada) {
      /* Sumiu do documento: foi apagada lá. Só fica se foi mexida
         aqui depois da última sincronização e mais recentemente
         que a alteração do documento. */
      const base = local.base || _camposSub(local);
      const localMudou = !_igualTurma(_camposSub(local), base);
      if (!localMudou || (local.atualizadoEm || "") <= (docModificadoEm || "")) return;
    }
    resultado.push(local);
  });
  return resultado;
}
function mesclarTurmaComDoc(turma, doc, escolaLocal, escolaAtualizadoLocal,
    docModificadoEm, agoraISO) {
  const mesclada = JSON.parse(JSON.stringify(turma));
  /* Escola: edição manual no documento vence se aqui não mudou
     desde a última sincronização; senão vale a mais recente. */
  let escola = escolaLocal || "", escolaAtualizadoEm = escolaAtualizadoLocal || "";
  const baseEscola = turma.escolaBase === undefined ? null : turma.escolaBase;
  if (doc.escola !== (escolaLocal || "")) {
    const docMudou = baseEscola !== null && doc.escola !== baseEscola;
    const localMudou = baseEscola !== null && (escolaLocal || "") !== baseEscola;
    if (docMudou && !localMudou) {
      escola = doc.escola;
      escolaAtualizadoEm = docModificadoEm || agoraISO;
    } else if (!escolaLocal && doc.escola) {
      escola = doc.escola;
      escolaAtualizadoEm = doc.escolaAtualizadoEm || docModificadoEm || agoraISO;
    } else if ((doc.escolaAtualizadoEm || "") > escolaAtualizadoEm && !localMudou) {
      escola = doc.escola;
      escolaAtualizadoEm = doc.escolaAtualizadoEm;
    }
  }
  const tarefas = [];
  const idsDoc = {};
  // v.201: trava de remoção unida dos dois lados; tarefa ou
  // subtarefa travada não volta, venha do documento ou daqui.
  const removidas = unirRemovidasTurma(turma.removidas, doc.removidas);
  mesclada.removidas = removidas;
  const travadas = {};
  removidas.forEach(function (r) { travadas[r.id] = r.removidoEm || ""; });
  (doc.tarefas || []).forEach(function (tDoc, indice) {
    if (tDoc.id && travadas[tDoc.id] !== undefined &&
        String(tDoc.atualizadoEm || "") <= travadas[tDoc.id]) return;
    const local = (turma.tarefas || []).find(function (t) {
      return t.id && t.id === tDoc.id;
    });
    if (!local) {
      const nova = { id: tDoc.id || ("tarefa-doc-" + indice + "-" +
          tDoc.tema.length), tema: tDoc.tema, tipo: tDoc.tipo || "",
        disciplina: tDoc.disciplina || "",
        observacao: tDoc.observacao || "", prazo: tDoc.prazo || "",
        feita: !!tDoc.feita, criadoEm: agoraISO,
        atualizadoEm: tDoc.atualizadoEm || agoraISO, sincronizada: true,
        historico: tDoc.historico || [], subtarefas: [] };
      nova.base = _camposTarefa(nova);
      nova.subtarefas = mesclarSubtarefas([], tDoc.subtarefas,
        docModificadoEm, agoraISO, removidas);
      tarefas.push(nova);
      return;
    }
    idsDoc[local.id] = true;
    const base = _baseTarefa(local) || _camposTarefa(local);
    const docMudou = !_igualTurma(_camposTarefa(tDoc), base);
    const localMudou = !_igualTurma(_camposTarefa(local), base);
    let vencedora;
    if (docMudou && !localMudou) vencedora = tDoc;
    else if (localMudou && !docMudou) vencedora = local;
    else if (docMudou && localMudou) {
      vencedora = (docModificadoEm || "") > (local.atualizadoEm || "")
        ? tDoc : local;
    } else vencedora = local;
    const historico = (local.historico || []).slice();
    (tDoc.historico || []).forEach(function (h) {
      if (historico.indexOf(h) < 0) historico.push(h);
    });
    const mescladaTarefa = { id: local.id, tema: vencedora.tema,
      tipo: vencedora.tipo || "", disciplina: vencedora.disciplina || "",
      observacao: vencedora.observacao || "",
      prazo: vencedora.prazo || "", feita: !!vencedora.feita,
      criadoEm: local.criadoEm || agoraISO,
      atualizadoEm: vencedora === tDoc
        ? (tDoc.atualizadoEm || docModificadoEm || agoraISO)
        : local.atualizadoEm,
      sincronizada: vencedora !== local || !localMudou,
      historico: historico,
      subtarefas: mesclarSubtarefas(local.subtarefas, tDoc.subtarefas,
        docModificadoEm, agoraISO, removidas),
      base: vencedora === tDoc ? _camposTarefa(tDoc) : local.base };
    tarefas.push(mescladaTarefa);
  });
  (turma.tarefas || []).forEach(function (local) {
    if (idsDoc[local.id]) return;
    if (local.id && travadas[local.id] !== undefined &&
        String(local.atualizadoEm || "") <= travadas[local.id]) return;
    if (local.sincronizada) {
      const base = _baseTarefa(local) || _camposTarefa(local);
      const localMudou = !_igualTurma(_camposTarefa(local), base);
      /* Restaurada pelo Desfazer depois da exclusão: fica, mesmo
         sem estar no documento ainda. */
      const restaurada = travadas[local.id] !== undefined &&
        String(local.atualizadoEm || "") > travadas[local.id];
      if (!restaurada &&
          (!localMudou || (local.atualizadoEm || "") <= (docModificadoEm || ""))) return;
    }
    const copiaLocal = JSON.parse(JSON.stringify(local));
    copiaLocal.subtarefas = (copiaLocal.subtarefas || [])
      .filter(function (s) {
        return travadas[s.id] === undefined ||
          String(s.atualizadoEm || "") > travadas[s.id];
      });
    tarefas.push(copiaLocal);
  });
  mesclada.tarefas = tarefas;
  const vivos = {};
  tarefas.forEach(function (t) {
    vivos[t.id] = t.atualizadoEm || "";
    (t.subtarefas || []).forEach(function (sub) {
      vivos[sub.id] = sub.atualizadoEm || "";
    });
  });
  mesclada.removidas = removidas.filter(function (r) {
    return !(vivos[r.id] !== undefined &&
      String(vivos[r.id]) > String(r.removidoEm || ""));
  });
  if (doc.observacoes && doc.observacoes !== (turma.observacoes || "")) {
    const baseObs = turma.observacoesBase === undefined
      ? null : turma.observacoesBase;
    if (baseObs === null || doc.observacoes !== baseObs) {
      if (!turma.observacoes || turma.observacoes === baseObs) {
        mesclada.observacoes = doc.observacoes;
      }
    }
  }
  return { turma: mesclada, escola: escola,
    escolaAtualizadoEm: escolaAtualizadoEm };
}
function marcarTurmaSincronizada(turma, escola) {
  turma.escolaBase = escola || "";
  turma.observacoesBase = turma.observacoes || "";
  (turma.tarefas || []).forEach(function (t) {
    t.sincronizada = true;
    t.base = _camposTarefa(t);
    (t.subtarefas || []).forEach(function (s) {
      s.sincronizada = true;
      s.base = _camposSub(s);
    });
  });
  return turma;
}
/* TURMAS-PURAS-FIM */
function enfileirarTurma(turmaId) {
  enfileirar({ tipo: "turma-sync", turmaId: turmaId });
}
function tocarTurma(turma) {
  turma.atualizadoEm = new Date().toISOString();
  salvar();
  enfileirarTurma(turma.id);
  desenharTurmas();
  desenharFila();
}
async function acharDocTurma(turma) {
  if (turma.docId) {
    try {
      const doc = await chamarGoogle(
        "https://docs.googleapis.com/v1/documents/" + turma.docId, {});
      return { id: turma.docId, doc: doc };
    } catch (e) {
      if (!/\b404\b/.test(e.message || "")) throw e;
      turma.docId = ""; turma.docLink = "";
    }
  }
  const q = encodeURIComponent("'" + PASTA_AULAS_ID +
    "' in parents and trashed=false and name='" +
    nomeDocTurma(turma.serieTurma).replace(/'/g, "\\'") + "'");
  const dados = await chamarGoogle(
    "https://www.googleapis.com/drive/v3/files?q=" + q +
    "&pageSize=10&fields=files(id,name,mimeType,webViewLink,modifiedTime)");
  const achado = (dados.files || []).find(function (f) {
    return f.mimeType === "application/vnd.google-apps.document";
  });
  if (achado) {
    turma.docId = achado.id;
    turma.docLink = achado.webViewLink ||
      "https://docs.google.com/document/d/" + achado.id + "/edit";
    const doc = await chamarGoogle(
      "https://docs.googleapis.com/v1/documents/" + achado.id, {});
    return { id: achado.id, doc: doc, modificadoEm: achado.modifiedTime || "" };
  }
  return null;
}
async function criarDocTurma(turma) {
  const nome = nomeDocTurma(turma.serieTurma);
  try {
    const criado = await chamarGoogle("https://www.googleapis.com/drive/v3/files", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: nome,
        mimeType: "application/vnd.google-apps.document",
        parents: [PASTA_AULAS_ID] })
    });
    turma.docId = criado.id;
    turma.docLink = criado.webViewLink ||
      "https://docs.google.com/document/d/" + criado.id + "/edit";
    turma.docForaDaPasta = false;
    return criado.id;
  } catch (e) {
    /* Limite real possível: o Google pode não deixar o app criar
       direto dentro da pasta AULAS. Nesse caso o documento é
       criado mesmo assim, tenta mover para a pasta e, se não
       der, fica o aviso visível na tela — nada se perde. */
    const criado = await chamarGoogle("https://docs.googleapis.com/v1/documents", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: nome })
    });
    turma.docId = criado.documentId;
    turma.docLink = "https://docs.google.com/document/d/" +
      criado.documentId + "/edit";
    try {
      await chamarGoogle("https://www.googleapis.com/drive/v3/files/" +
        criado.documentId + "?addParents=" + PASTA_AULAS_ID +
        "&removeParents=root&fields=id,parents", { method: "PATCH" });
      turma.docForaDaPasta = false;
    } catch (e2) {
      turma.docForaDaPasta = true;
    }
    return criado.documentId;
  }
}
async function gravarTextoDocTurma(docId, docAtual, texto) {
  const conteudo = (docAtual && docAtual.body && docAtual.body.content) || [];
  const fim = conteudo.length
    ? (conteudo[conteudo.length - 1].endIndex || 1) : 1;
  const pedidos = [];
  if (fim > 2) {
    pedidos.push({ deleteContentRange: {
      range: { startIndex: 1, endIndex: fim - 1 } } });
  }
  pedidos.push({ insertText: { location: { index: 1 }, text: texto } });
  const corpo = { requests: pedidos };
  if (docAtual && docAtual.revisionId) {
    corpo.writeControl = { requiredRevisionId: docAtual.revisionId };
  }
  await chamarGoogle("https://docs.googleapis.com/v1/documents/" +
    docId + ":batchUpdate", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(corpo)
    });
}
async function sincronizarTurma(turmaId) {
  const dados = turmasEstado();
  let turma = dados.lista.find(function (t) { return t.id === turmaId; });
  if (!turma) return;
  for (let tentativa = 0; tentativa < 2; tentativa++) {
    const achado = await acharDocTurma(turma);
    if (!achado) {
      await criarDocTurma(turma);
      const docNovo = await chamarGoogle(
        "https://docs.googleapis.com/v1/documents/" + turma.docId, {});
      const textoNovo = gerarTextoDocTurma(turma, dados.escola,
        dados.escolaAtualizadoEm);
      await gravarTextoDocTurma(turma.docId, docNovo, textoNovo);
      marcarTurmaSincronizada(turma, dados.escola);
      turma.sincronizadaEm = new Date().toISOString();
      salvar();
      return;
    }
    let modificadoEm = achado.modificadoEm || "";
    if (!modificadoEm) {
      try {
        const meta = await chamarGoogle(
          "https://www.googleapis.com/drive/v3/files/" + achado.id +
          "?fields=modifiedTime,webViewLink");
        modificadoEm = meta.modifiedTime || "";
        if (meta.webViewLink) turma.docLink = meta.webViewLink;
      } catch (e) { /* sem a hora do documento, vale o relógio daqui */ }
    }
    const textoDoc = textoDoDoc(achado.doc);
    const analisado = analisarTextoDocTurma(textoDoc);
    if (!analisado.turmaId && !analisado.tarefas.length &&
        textoDoc.trim().length > 0 && turma.sincronizadaEm) {
      throw new Error("o documento da turma " + turma.serieTurma +
        " está fora do formato esperado; nada foi sobrescrito e o " +
        "lançamento continua guardado neste aparelho.");
    }
    const mescla = mesclarTurmaComDoc(turma, analisado, dados.escola,
      dados.escolaAtualizadoEm, modificadoEm, new Date().toISOString());
    dados.escola = mescla.escola;
    dados.escolaAtualizadoEm = mescla.escolaAtualizadoEm;
    const indice = dados.lista.findIndex(function (t) { return t.id === turmaId; });
    turma = mescla.turma;
    turma.docId = achado.id;
    if (!turma.docLink) {
      turma.docLink = "https://docs.google.com/document/d/" + achado.id + "/edit";
    }
    if (indice >= 0) dados.lista[indice] = turma;
    const textoFinal = gerarTextoDocTurma(turma, dados.escola,
      dados.escolaAtualizadoEm);
    if (textoFinal !== textoDoc) {
      try {
        await gravarTextoDocTurma(achado.id, achado.doc, textoFinal);
      } catch (e) {
        /* Alguém editou o documento no mesmo instante: relê,
           mescla de novo e tenta uma vez, sem sobrescrever. */
        if (tentativa === 0) continue;
        throw e;
      }
    }
    marcarTurmaSincronizada(turma, dados.escola);
    turma.sincronizadaEm = new Date().toISOString();
    salvar();
    return;
  }
}
async function sincronizarTurmasDocs() {
  const dados = turmasEstado();
  const q = encodeURIComponent("'" + PASTA_AULAS_ID +
    "' in parents and trashed=false");
  const arquivos = await chamarGoogle(
    "https://www.googleapis.com/drive/v3/files?q=" + q +
    "&pageSize=100&orderBy=name&fields=files(id,name,mimeType,webViewLink,modifiedTime)");
  const docsTurma = (arquivos.files || []).filter(function (f) {
    return f.mimeType === "application/vnd.google-apps.document" &&
      f.name.indexOf(PREFIXO_DOC_TURMA) === 0;
  });
  for (const arquivo of docsTurma) {
    let turma = dados.lista.find(function (t) { return t.docId === arquivo.id; });
    if (!turma) {
      const serieTurma = arquivo.name.slice(PREFIXO_DOC_TURMA.length).trim();
      turma = dados.lista.find(function (t) {
        return t.serieTurma.toLowerCase() === serieTurma.toLowerCase();
      });
    }
    if (!turma) {
      turma = { id: novoId(),
        serieTurma: arquivo.name.slice(PREFIXO_DOC_TURMA.length).trim(),
        docId: arquivo.id, docLink: arquivo.webViewLink || "",
        atualizadoEm: new Date().toISOString(), observacoes: "",
        tarefas: [] };
      dados.lista.push(turma);
    }
    turma.docId = arquivo.id;
    if (arquivo.webViewLink) turma.docLink = arquivo.webViewLink;
    const antes = JSON.stringify(turma);
    await sincronizarTurma(turma.id);
    const depois = dados.lista.find(function (t) { return t.id === turma.id; });
    if (depois && JSON.stringify(depois) !== antes) salvar();
  }
  /* Turma criada aqui cujo documento ainda não existe entra na
     fila, para o documento nascer na pasta AULAS. */
  dados.lista.forEach(function (turma) {
    if (!turma.docId &&
        !(estado.fila || []).some(function (i) {
          return i.tipo === "turma-sync" && i.turmaId === turma.id;
        })) {
      enfileirarTurma(turma.id);
    }
  });
}
/* v.201: exclusão com Desfazer por alguns segundos. */
let ultimaExclusaoTurma = null;
let temporizadorExclusaoTurma = null;
function registrarExclusaoTurma(turma, removidas, restaurar) {
  ultimaExclusaoTurma = { turmaId: turma.id,
    rotulo: removidas.rotulo, restaurar: restaurar,
    expira: Date.now() + 12000 };
  if (temporizadorExclusaoTurma) clearTimeout(temporizadorExclusaoTurma);
  temporizadorExclusaoTurma = setTimeout(function () {
    ultimaExclusaoTurma = null;
    desenharTurmas();
  }, 12000);
}
function travarRemocaoTurma(turma, id) {
  if (!Array.isArray(turma.removidas)) turma.removidas = [];
  turma.removidas = unirRemovidasTurma(turma.removidas,
    [{ id: id, removidoEm: new Date().toISOString() }]);
}
function destravarRemocaoTurma(turma, id) {
  turma.removidas = (turma.removidas || []).filter(function (r) {
    return r.id !== id;
  });
}
const TIPOS_TAREFA_TURMA = ["Casa", "Classe", "Prova", "Trabalho"];
function campoTipoTurma(nome, selecionado) {
  const caixa = document.createElement("fieldset");
  caixa.className = "turma-tipo";
  const legenda = document.createElement("legend");
  legenda.textContent = "Tipo";
  caixa.appendChild(legenda);
  TIPOS_TAREFA_TURMA.forEach(function (tipo) {
    const rotulo = document.createElement("label");
    rotulo.className = "turma-tipo-opcao";
    const radio = document.createElement("input");
    radio.type = "radio"; radio.name = nome; radio.value = tipo;
    radio.checked = selecionado === tipo;
    const texto = document.createElement("span");
    texto.textContent = tipo;
    rotulo.append(radio, texto);
    caixa.appendChild(rotulo);
  });
  return caixa;
}
function tipoEscolhidoTurma(form) {
  const marcado = form.querySelector('input[type="radio"]:checked');
  return marcado ? marcado.value : "";
}
function desenharTurmas() {
  const caixa = document.getElementById("turmas-lista");
  if (!caixa) return;
  const dados = turmasEstado();
  const campoEscola = document.getElementById("turmas-escola");
  if (campoEscola && !campoEscola.__editado) campoEscola.value = dados.escola || "";
  const status = document.getElementById("turmas-status");
  const pendentesTurma = (estado.fila || []).filter(function (i) {
    return i.tipo === "turma-sync";
  }).length;
  if (status) {
    status.textContent = pendentesTurma
      ? "⏳ " + pendentesTurma + " turma(s) esperando sincronizar com o " +
        "Google Docs. Está tudo guardado neste aparelho."
      : "Cada turma tem um documento próprio na pasta AULAS do Drive. " +
        "No documento, edite nas linhas com ☐ ou ☑ e no prazo depois " +
        "de “prazo:”; texto livre vai em Observações.";
  }
  caixa.innerHTML = "";
  if (ultimaExclusaoTurma && ultimaExclusaoTurma.expira > Date.now()) {
    const barra = document.createElement("div");
    barra.className = "turma-desfazer";
    const textoBarra = document.createElement("span");
    textoBarra.textContent = ultimaExclusaoTurma.rotulo;
    const btnDesfazer = document.createElement("button");
    btnDesfazer.type = "button";
    btnDesfazer.textContent = "Desfazer";
    btnDesfazer.addEventListener("click", function () {
      const exclusao = ultimaExclusaoTurma;
      ultimaExclusaoTurma = null;
      if (temporizadorExclusaoTurma) clearTimeout(temporizadorExclusaoTurma);
      const turma = dados.lista.find(function (t) {
        return t.id === exclusao.turmaId;
      });
      if (turma) { exclusao.restaurar(turma); tocarTurma(turma); }
      else desenharTurmas();
    });
    barra.append(textoBarra, btnDesfazer);
    caixa.appendChild(barra);
  }
  if (!dados.lista.length) {
    const vazio = document.createElement("p");
    vazio.className = "ajuda";
    vazio.textContent = "Nenhuma turma ainda. Crie a primeira " +
      "acima, por exemplo “6º ano A”.";
    caixa.appendChild(vazio);
    return;
  }
  dados.lista.forEach(function (turma) {
    if (!Array.isArray(turma.removidas)) turma.removidas = [];
    const bloco = document.createElement("section");
    bloco.className = "cartao turma-bloco";
    const titulo = document.createElement("h3");
    titulo.textContent = "🎓 " + turma.serieTurma;
    bloco.appendChild(titulo);
    const contagem = document.createElement("p");
    contagem.className = "turma-contagem";
    contagem.textContent = contagemTurma(turma.tarefas, hojeISO()).texto;
    bloco.appendChild(contagem);
    if (turma.docLink) {
      const link = document.createElement("a");
      link.className = "link-fonte";
      link.href = turma.docLink; link.target = "_blank"; link.rel = "noopener";
      link.textContent = "📄 Abrir documento da turma";
      bloco.appendChild(link);
    } else {
      const aviso = document.createElement("p");
      aviso.className = "ajuda";
      aviso.textContent = "Documento da turma ainda não criado: ele nasce " +
        "na pasta AULAS na próxima sincronização.";
      bloco.appendChild(aviso);
    }
    if (turma.docForaDaPasta) {
      const avisoFora = document.createElement("p");
      avisoFora.className = "ajuda";
      avisoFora.textContent = "⚠ O documento foi criado, mas o Google não " +
        "deixou o app colocá-lo na pasta AULAS. Ele continua acessível " +
        "pelo botão acima; mova-o para a pasta AULAS no Drive quando puder.";
      bloco.appendChild(avisoFora);
    }
    /* v.201: lançar só abre ao tocar; a tela abre nas tarefas. */
    const novaTarefa = document.createElement("details");
    novaTarefa.className = "turma-nova";
    novaTarefa.setAttribute("data-chave", "turma-nova-" + turma.id);
    const resumoNova = document.createElement("summary");
    resumoNova.textContent = "+ Nova tarefa";
    novaTarefa.appendChild(resumoNova);
    const formNova = document.createElement("form");
    formNova.className = "turma-nova-tarefa";
    formNova.innerHTML =
      '<label>Tema/Assunto resumido' +
      '<input type="text" class="turma-tema" autocomplete="off" ' +
      'placeholder="Ex.: leitura do conto e perguntas"></label>';
    formNova.appendChild(campoTipoTurma("tipo-nova-" + turma.id, "Casa"));
    const camposNova = document.createElement("div");
    camposNova.innerHTML =
      '<label>Disciplina' +
      '<input type="text" class="turma-disciplina" autocomplete="off" ' +
      'placeholder="Ex.: Português"></label>' +
      '<label>Prazo (pode deixar em branco)' +
      '<input type="date" class="turma-prazo"></label>' +
      '<label>Observação curta (opcional)' +
      '<input type="text" class="turma-observacao" autocomplete="off" ' +
      'placeholder="Ex.: páginas 10 a 12"></label>' +
      '<button type="submit" class="grande">Lançar tarefa</button>';
    formNova.appendChild(camposNova);
    formNova.querySelector(".turma-disciplina").value =
      ultimaDisciplinaTurma(turma.tarefas);
    formNova.addEventListener("submit", function (ev) {
      ev.preventDefault();
      const tema = formNova.querySelector(".turma-tema").value.trim();
      const prazo = formNova.querySelector(".turma-prazo").value || "";
      const tipo = tipoEscolhidoTurma(formNova);
      const disciplina = formNova.querySelector(".turma-disciplina")
        .value.trim();
      const observacao = formNova.querySelector(".turma-observacao")
        .value.trim();
      if (!tema) { alert("Escreva o Tema/Assunto antes de lançar."); return; }
      const igual = tarefaIgualTurma(turma.tarefas,
        { tema: tema, prazo: prazo, tipo: tipo, disciplina: disciplina });
      if (igual && !confirm("Já existe uma tarefa igual nesta turma: “" +
          igual.tema + "”" + (igual.prazo
            ? ", prazo " + dataBR(igual.prazo) : ", sem prazo") +
          ". Lançar outra igual mesmo assim?")) return;
      turma.tarefas.push({ id: novoId(), tema: tema, tipo: tipo,
        disciplina: disciplina, observacao: observacao, prazo: prazo,
        feita: false, criadoEm: new Date().toISOString(),
        atualizadoEm: new Date().toISOString(), sincronizada: false,
        historico: [], subtarefas: [] });
      tocarTurma(turma);
    });
    novaTarefa.appendChild(formNova);
    bloco.appendChild(novaTarefa);
    const desenharTarefa = function (tarefa) {
      const item = document.createElement("div");
      item.className = "turma-tarefa" + (tarefa.feita ? " feita" : "");
      const linha = document.createElement("label");
      linha.className = "turma-tarefa-linha";
      const tique = document.createElement("input");
      tique.type = "checkbox"; tique.checked = !!tarefa.feita;
      tique.setAttribute("aria-label", "Marcar atividade como concluída");
      tique.addEventListener("change", function () {
        tarefa.feita = tique.checked;
        tarefa.atualizadoEm = new Date().toISOString();
        tocarTurma(turma);
      });
      const texto = document.createElement("span");
      texto.textContent = tarefa.tema;
      linha.append(tique, texto);
      item.appendChild(linha);
      const meta = document.createElement("p");
      meta.className = "turma-meta";
      const partesMeta = [];
      if (tarefa.tipo) partesMeta.push(tarefa.tipo);
      if (tarefa.disciplina) partesMeta.push(tarefa.disciplina);
      partesMeta.push(tarefa.prazo
        ? "prazo: " + dataBR(tarefa.prazo) : "sem prazo");
      if (tarefa.observacao) partesMeta.push(tarefa.observacao);
      meta.textContent = partesMeta.join(" · ");
      const selo = seloPrazoTurma(tarefa.prazo, hojeISO(), tarefa.feita);
      if (selo) {
        const seloEl = document.createElement("span");
        seloEl.className = "turma-selo selo-" + selo.chave;
        seloEl.textContent = selo.rotulo;
        meta.appendChild(document.createTextNode(" "));
        meta.appendChild(seloEl);
      }
      item.appendChild(meta);
      const subs = document.createElement("div");
      subs.className = "turma-subtarefas";
      (tarefa.subtarefas || []).forEach(function (sub) {
        const linhaSub = document.createElement("div");
        linhaSub.className = "turma-sub-linha" + (sub.feita ? " feita" : "");
        const rotuloSub = document.createElement("label");
        rotuloSub.className = "turma-sub-rotulo";
        const tiqueSub = document.createElement("input");
        tiqueSub.type = "checkbox"; tiqueSub.checked = !!sub.feita;
        tiqueSub.setAttribute("aria-label", "Marcar subtarefa como concluída");
        tiqueSub.addEventListener("change", function () {
          sub.feita = tiqueSub.checked;
          sub.atualizadoEm = new Date().toISOString();
          tarefa.atualizadoEm = sub.atualizadoEm;
          tocarTurma(turma);
        });
        const textoSub = document.createElement("span");
        textoSub.textContent = sub.texto;
        rotuloSub.append(tiqueSub, textoSub);
        const btnExcluirSub = document.createElement("button");
        btnExcluirSub.type = "button";
        btnExcluirSub.className = "turma-sub-excluir";
        btnExcluirSub.textContent = "✕";
        btnExcluirSub.setAttribute("aria-label",
          "Excluir subtarefa " + sub.texto);
        btnExcluirSub.addEventListener("click", function () {
          if (!confirm("Excluir a subtarefa “" + sub.texto + "”?")) return;
          const indiceSub = tarefa.subtarefas.indexOf(sub);
          const copiaSub = JSON.parse(JSON.stringify(sub));
          tarefa.subtarefas = tarefa.subtarefas.filter(function (s) {
            return s.id !== sub.id;
          });
          travarRemocaoTurma(turma, sub.id);
          tarefa.atualizadoEm = new Date().toISOString();
          registrarExclusaoTurma(turma,
            { rotulo: "Subtarefa “" + sub.texto + "” excluída." },
            function (turmaAtual) {
              const tarefaAtual = turmaAtual.tarefas.find(function (t) {
                return t.id === tarefa.id;
              });
              if (!tarefaAtual) return;
              destravarRemocaoTurma(turmaAtual, copiaSub.id);
              tarefaAtual.subtarefas.splice(
                Math.min(indiceSub, tarefaAtual.subtarefas.length),
                0, copiaSub);
              tarefaAtual.atualizadoEm = new Date().toISOString();
            });
          tocarTurma(turma);
        });
        linhaSub.append(rotuloSub, btnExcluirSub);
        subs.appendChild(linhaSub);
      });
      const formSub = document.createElement("form");
      formSub.className = "turma-nova-sub";
      formSub.innerHTML = '<input type="text" autocomplete="off" ' +
        'placeholder="Nova subtarefa" aria-label="Nova subtarefa">' +
        '<button type="submit">Adicionar subtarefa</button>';
      formSub.addEventListener("submit", function (ev) {
        ev.preventDefault();
        const textoSub = formSub.querySelector("input").value.trim();
        if (!textoSub) return;
        tarefa.subtarefas.push({ id: novoId(), texto: textoSub,
          feita: false, atualizadoEm: new Date().toISOString(),
          sincronizada: false });
        tarefa.atualizadoEm = new Date().toISOString();
        tocarTurma(turma);
      });
      subs.appendChild(formSub);
      item.appendChild(subs);
      if ((tarefa.historico || []).length) {
        const hist = document.createElement("p");
        hist.className = "ajuda turma-historico";
        hist.textContent = "Histórico: " + tarefa.historico.join(" · ");
        item.appendChild(hist);
      }
      /* v.201: Adiar, Alterar e Excluir visíveis, sem bloco. */
      const botoes = document.createElement("div");
      botoes.className = "turma-botoes";
      const painelAdiar = document.createElement("div");
      painelAdiar.className = "turma-painel";
      painelAdiar.hidden = true;
      const painelAlterar = document.createElement("div");
      painelAlterar.className = "turma-painel";
      painelAlterar.hidden = true;
      const btnAdiar = document.createElement("button");
      btnAdiar.type = "button"; btnAdiar.textContent = "Adiar";
      btnAdiar.addEventListener("click", function () {
        painelAdiar.hidden = !painelAdiar.hidden;
        painelAlterar.hidden = true;
      });
      const btnAlterar = document.createElement("button");
      btnAlterar.type = "button"; btnAlterar.textContent = "Alterar";
      btnAlterar.addEventListener("click", function () {
        painelAlterar.hidden = !painelAlterar.hidden;
        painelAdiar.hidden = true;
      });
      const btnExcluir = document.createElement("button");
      btnExcluir.type = "button";
      btnExcluir.className = "turma-excluir";
      btnExcluir.textContent = "Excluir";
      btnExcluir.addEventListener("click", function () {
        if (!confirm("Excluir a tarefa “" + tarefa.tema + "” da turma " +
            turma.serieTurma + "? Ela sai do app e do documento.")) return;
        const indice = turma.tarefas.indexOf(tarefa);
        const copia = JSON.parse(JSON.stringify(tarefa));
        turma.tarefas = turma.tarefas.filter(function (t) {
          return t.id !== tarefa.id;
        });
        travarRemocaoTurma(turma, tarefa.id);
        registrarExclusaoTurma(turma,
          { rotulo: "Tarefa “" + tarefa.tema + "” excluída." },
          function (turmaAtual) {
            destravarRemocaoTurma(turmaAtual, copia.id);
            (copia.subtarefas || []).forEach(function (s) {
              destravarRemocaoTurma(turmaAtual, s.id);
            });
            copia.atualizadoEm = new Date().toISOString();
            turmaAtual.tarefas.splice(
              Math.min(indice, turmaAtual.tarefas.length), 0, copia);
          });
        tocarTurma(turma);
      });
      botoes.append(btnAdiar, btnAlterar, btnExcluir);
      item.appendChild(botoes);
      const formAdiar = document.createElement("form");
      formAdiar.className = "turma-adiar";
      formAdiar.innerHTML = '<label>Novo prazo (em branco tira o prazo)' +
        '<input type="date" value="' + (tarefa.prazo || "") + '"></label>' +
        '<button type="submit">Adiar para esta data</button>';
      const adiarPara = function (novoPrazo) {
        if (novoPrazo === (tarefa.prazo || "")) return;
        tarefa.historico.push("adiado de " +
          (tarefa.prazo ? dataBR(tarefa.prazo) : "sem prazo") + " para " +
          (novoPrazo ? dataBR(novoPrazo) : "sem prazo") + " em " +
          dataBR(hojeISO()));
        tarefa.prazo = novoPrazo;
        tarefa.atualizadoEm = new Date().toISOString();
        tocarTurma(turma);
      };
      formAdiar.addEventListener("submit", function (ev) {
        ev.preventDefault();
        adiarPara(formAdiar.querySelector("input").value || "");
      });
      painelAdiar.appendChild(formAdiar);
      const botoesAdiar = document.createElement("div");
      botoesAdiar.className = "linha-botoes";
      [1, 7].forEach(function (dias) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.textContent = "Adiar " + dias + (dias === 1 ? " dia" : " dias");
        btn.addEventListener("click", function () {
          const base = tarefa.prazo ? new Date(tarefa.prazo + "T12:00:00")
            : new Date();
          base.setDate(base.getDate() + dias);
          adiarPara(base.getFullYear() + "-" +
            String(base.getMonth() + 1).padStart(2, "0") + "-" +
            String(base.getDate()).padStart(2, "0"));
        });
        botoesAdiar.appendChild(btn);
      });
      painelAdiar.appendChild(botoesAdiar);
      item.appendChild(painelAdiar);
      const formAlterar = document.createElement("form");
      formAlterar.className = "turma-alterar";
      formAlterar.innerHTML = '<label>Tema/Assunto' +
        '<input type="text" class="alterar-tema" autocomplete="off"></label>';
      formAlterar.appendChild(campoTipoTurma(
        "tipo-alterar-" + turma.id + "-" + tarefa.id, tarefa.tipo || ""));
      const camposAlterar = document.createElement("div");
      camposAlterar.innerHTML =
        '<label>Disciplina' +
        '<input type="text" class="alterar-disciplina" autocomplete="off"></label>' +
        '<label>Prazo (pode deixar em branco)' +
        '<input type="date" class="alterar-prazo"></label>' +
        '<label>Observação curta (opcional)' +
        '<input type="text" class="alterar-observacao" autocomplete="off"></label>' +
        '<button type="submit">Salvar alteração</button>';
      formAlterar.appendChild(camposAlterar);
      formAlterar.querySelector(".alterar-tema").value = tarefa.tema;
      formAlterar.querySelector(".alterar-disciplina").value =
        tarefa.disciplina || "";
      formAlterar.querySelector(".alterar-prazo").value = tarefa.prazo || "";
      formAlterar.querySelector(".alterar-observacao").value =
        tarefa.observacao || "";
      formAlterar.addEventListener("submit", function (ev) {
        ev.preventDefault();
        const novoTema = formAlterar.querySelector(".alterar-tema")
          .value.trim();
        if (!novoTema) { alert("Escreva o Tema/Assunto."); return; }
        tarefa.tema = novoTema;
        tarefa.tipo = tipoEscolhidoTurma(formAlterar);
        tarefa.disciplina = formAlterar.querySelector(".alterar-disciplina")
          .value.trim();
        tarefa.prazo = formAlterar.querySelector(".alterar-prazo").value || "";
        tarefa.observacao = formAlterar.querySelector(".alterar-observacao")
          .value.trim();
        tarefa.atualizadoEm = new Date().toISOString();
        tocarTurma(turma);
      });
      painelAlterar.appendChild(formAlterar);
      item.appendChild(painelAlterar);
      return item;
    };
    const pendentes = ordenarPendentesTurma(turma.tarefas);
    const concluidas = (turma.tarefas || []).filter(function (t) { return t.feita; });
    const tituloPendentes = document.createElement("h4");
    tituloPendentes.textContent = "Pendentes (" + pendentes.length + ")";
    bloco.appendChild(tituloPendentes);
    if (!pendentes.length) {
      const vazio = document.createElement("p");
      vazio.className = "ajuda";
      vazio.textContent = "Nenhuma tarefa pendente nesta turma.";
      bloco.appendChild(vazio);
    }
    pendentes.forEach(function (t) { bloco.appendChild(desenharTarefa(t)); });
    const blocoConcluidas = document.createElement("details");
    blocoConcluidas.className = "turma-concluidas";
    blocoConcluidas.setAttribute("data-chave",
      "turma-concluidas-" + turma.id);
    const resumoConcluidas = document.createElement("summary");
    resumoConcluidas.textContent =
      "Atividades concluídas (" + concluidas.length + ")";
    blocoConcluidas.appendChild(resumoConcluidas);
    if (!concluidas.length) {
      const vazio = document.createElement("p");
      vazio.className = "ajuda";
      vazio.textContent = "Nenhuma atividade concluída ainda. " +
        "Tique na caixinha da tarefa quando ela for concluída.";
      blocoConcluidas.appendChild(vazio);
    } else {
      const btnApagarConcluidas = document.createElement("button");
      btnApagarConcluidas.type = "button";
      btnApagarConcluidas.className = "turma-apagar-concluidas";
      btnApagarConcluidas.textContent =
        "Apagar concluídas desta turma (" + concluidas.length + ")";
      btnApagarConcluidas.addEventListener("click", function () {
        if (!confirm("Apagar as " + concluidas.length +
            " atividade(s) concluída(s) da turma " + turma.serieTurma +
            "? Elas saem do app e do documento.")) return;
        const copias = concluidas.map(function (t) {
          return { indice: turma.tarefas.indexOf(t),
            tarefa: JSON.parse(JSON.stringify(t)) };
        });
        concluidas.forEach(function (t) { travarRemocaoTurma(turma, t.id); });
        turma.tarefas = turma.tarefas.filter(function (t) { return !t.feita; });
        registrarExclusaoTurma(turma,
          { rotulo: copias.length + " concluída(s) apagada(s) de " +
              turma.serieTurma + "." },
          function (turmaAtual) {
            copias.forEach(function (c) {
              destravarRemocaoTurma(turmaAtual, c.tarefa.id);
              (c.tarefa.subtarefas || []).forEach(function (s) {
                destravarRemocaoTurma(turmaAtual, s.id);
              });
              c.tarefa.atualizadoEm = new Date().toISOString();
              turmaAtual.tarefas.splice(
                Math.min(c.indice, turmaAtual.tarefas.length),
                0, c.tarefa);
            });
          });
        tocarTurma(turma);
      });
      blocoConcluidas.appendChild(btnApagarConcluidas);
    }
    concluidas.forEach(function (t) {
      blocoConcluidas.appendChild(desenharTarefa(t));
    });
    bloco.appendChild(blocoConcluidas);
    caixa.appendChild(bloco);
  });
  aplicarDetalhesGuardados(caixa);
}
(document.getElementById("form-turmas-escola") ||
  document.createElement("form")).addEventListener("submit", function (ev) {
  ev.preventDefault();
  const campo = document.getElementById("turmas-escola");
  const dados = turmasEstado();
  dados.escola = campo.value.trim();
  dados.escolaAtualizadoEm = new Date().toISOString();
  campo.__editado = false;
  salvar();
  dados.lista.forEach(function (turma) { enfileirarTurma(turma.id); });
  desenharTurmas(); desenharFila();
});
(document.getElementById("form-nova-turma") ||
  document.createElement("form")).addEventListener("submit", function (ev) {
  ev.preventDefault();
  const campo = document.getElementById("nova-turma-serie");
  const serieTurma = campo.value.trim().replace(/\s+/g, " ");
  if (!serieTurma) { alert("Escreva a série e a turma, por exemplo 6º ano A."); return; }
  const dados = turmasEstado();
  if (dados.lista.some(function (t) {
    return t.serieTurma.toLowerCase() === serieTurma.toLowerCase();
  })) {
    alert("A turma " + serieTurma + " já existe aqui.");
    return;
  }
  const turma = { id: novoId(), serieTurma: serieTurma, docId: "",
    docLink: "", atualizadoEm: new Date().toISOString(),
    observacoes: "", tarefas: [] };
  dados.lista.push(turma);
  campo.value = ""; campo.__editado = false;
  salvar();
  enfileirarTurma(turma.id);
  desenharTurmas(); desenharFila();
});


let listaTarefasId = null;
async function pegarListaTarefas() {
  if (listaTarefasId) return listaTarefasId;
  const listas = await chamarGoogle("https://tasks.googleapis.com/tasks/v1/users/@me/lists");
  const minha = (listas.items || []).find(l => l.title === "Minhas tarefas");
  if (!minha) throw new Error("Lista “Minhas tarefas” não encontrada no Google Tarefas.");
  listaTarefasId = minha.id;
  return listaTarefasId;
}
function criarTarefaGoogle(listaId, corpo, paiGoogleId) {
  const url = "https://tasks.googleapis.com/tasks/v1/lists/" + listaId + "/tasks" +
    (paiGoogleId ? "?parent=" + encodeURIComponent(paiGoogleId) : "");
  return chamarGoogle(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) });
}

function centavos(v) { return Math.round(Number(v || 0) * 100); }
// Identificador único por operação [app:<opId>[-perna]] na coluna de
// ID na coluna própria (EXTRATO G, CARTÃO DE CRÉDITO F).
// Antes de gravar qualquer perna, relê a guia e procura o identificador:
// se já existe, não grava de novo. Nova tentativa nunca duplica.
function garantirOpId(item) {
  if (!item.opId) { item.opId = item.id || novoId(); salvar(); }
  return item.opId;
}
function marcadorOp(item, perna) {
  return "[app:" + garantirOpId(item) + (perna ? "-" + perna : "") + "]";
}
function obsComMarcador(obs, marcador) {
  const atual = String(obs || "").trim();
  if (atual.indexOf(marcador) >= 0) return atual;
  return atual ? atual + " " + marcador : marcador;
}
function linhaInativa(l) {
  // Só existe no modelo antigo; na planilha nova não há esses status.
  return ["Substituído", "Excluído"].indexOf(String((l || [])[4] || "").trim()) >= 0 ||
    ["Substituído", "Excluído"].indexOf(String((l || [])[5] || "").trim()) >= 0;
}
// Substituição CONDICIONAL de uma célula (find/replace de célula inteira):
// só troca se a célula ainda tiver exatamente o valor esperado. Se uma
// edição manual (ou outro aparelho) mudou a célula enquanto o pedido
// viajava, nada é sobrescrito e devolve 0 — quem chamou gera conflito com
// o conteúdo preservado. É a escrita condicional que a API de valores não
// tem. Verificado na planilha fictícia em 30/12/2026 (texto, marcador em
// Observações, célula vazia via regex ^$ e substituição vazia).
// v.116: a mesma troca condicional vale para QUALQUER planilha do app
// (finanças, postagens e as demais), não só para a de finanças.
const _sheetIdsPorPlanilha = {};
async function sheetIdDaGuiaEm(idPlanilha, guia) {
  if (!_sheetIdsPorPlanilha[idPlanilha]) {
    const r = await chamarGoogle("https://sheets.googleapis.com/v4/spreadsheets/" +
      idPlanilha + "?fields=sheets.properties(sheetId,title)");
    _sheetIdsPorPlanilha[idPlanilha] = {};
    (r.sheets || []).forEach(function (g) {
      if (g.properties) _sheetIdsPorPlanilha[idPlanilha][g.properties.title] = g.properties.sheetId;
    });
  }
  if (_sheetIdsPorPlanilha[idPlanilha][guia] === undefined) {
    throw new Error("Não achei a guia " + guia + " na planilha; nada foi alterado.");
  }
  return _sheetIdsPorPlanilha[idPlanilha][guia];
}
async function sheetIdDaGuia(guia) { return sheetIdDaGuiaEm(FONTES.financas, guia); }
async function trocarCelulaSeEm(idPlanilha, guia, indice, coluna, de, para) {
  const sheetId = await sheetIdDaGuiaEm(idPlanilha, guia);
  const vazio = String(de === undefined || de === null ? "" : de).trim() === "";
  const r = await chamarGoogle("https://sheets.googleapis.com/v4/spreadsheets/" +
    idPlanilha + ":batchUpdate", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ requests: [{ findReplace: {
      find: vazio ? "^\\s*$" : String(de), replacement: String(para),
      matchCase: true, matchEntireCell: true, searchByRegex: vazio,
      range: { sheetId: sheetId, startRowIndex: indice, endRowIndex: indice + 1,
               startColumnIndex: coluna, endColumnIndex: coluna + 1 }
    } }] })
  });
  const rep = r && r.replies && r.replies[0] && r.replies[0].findReplace;
  const trocadas = (rep && rep.occurrencesChanged) || 0;
  if (trocadas || !vazio || !String(para || "").trim()) return trocadas;
  /* 01/01/2027 (teste isolado saldo projetado): célula vazia sem
     validação/formato não existe para o findReplace do Google —
     a reserva do ID de um lançamento novo nunca acontecia e o
     item ficava pendente. Conferência direta: relê a célula, só
     grava se continua vazia e relê conferindo o marcador. Quem
     chamou ainda confere a linha inteira e limpa duplicado do
     mesmo ID, então outro aparelho no mesmo instante vira
     conflito preservado, nunca sobrescrita silenciosa. */
  let letra = "", n = coluna;
  do { letra = String.fromCharCode(65 + (n % 26)) + letra;
       n = Math.floor(n / 26) - 1; } while (n >= 0);
  const faixa = faixaGuia(guia, letra + (indice + 1) + ":" +
    letra + (indice + 1));
  const antes = await lerPlanilha(idPlanilha, faixa);
  const atual = ((antes.values || [])[0] || [])[0] || "";
  if (String(atual).trim()) return 0;
  await gravarCelula(idPlanilha, faixa, String(para));
  const depois = await lerPlanilha(idPlanilha, faixa);
  const gravado = ((depois.values || [])[0] || [])[0] || "";
  return String(gravado).trim() === String(para).trim() ? 1 : 0;
}
async function trocarCelulaSe(guia, indice, coluna, de, para) {
  const g = guiaFinancas(guia) === "CARTÃO DE CRÉDITO" ? "EXTRATO" : guia;
  if (g === "EXTRATO" && await desenhoExtratoAtual() === "reduzido") {
    const mapa = {0:0,1:1,2:2,3:2,5:4,6:6,7:3,8:7,9:8};
    if (coluna === 2 || coluna === 3) {
      const atual = await lerPlanilha(FONTES.financas,
        faixaGuia("EXTRATO", "C" + (indice + 1) + ":C" + (indice + 1)));
      de = ((atual.values || [])[0] || [])[0] || "";
      para = (coluna === 3 && String(para).trim() &&
        String(para).trim().charAt(0) !== "-" ? "-" : "") + para;
    }
    coluna = mapa[coluna] === undefined ? coluna : mapa[coluna];
  }
  return trocarCelulaSeEm(FONTES.financas, g, indice, coluna, de, para);
}
function conflito(msg, detalhe) {
  const e = new Error("Conflito — nada foi alterado: " + msg +
    " O item ficou pendente; confira na planilha e decida.");
  e.conflito = true;
  e.detalhe = detalhe || null; // { planilha: "...", tentativa: "..." }
  return e;
}
// --- v.116: proteção fora das finanças ---
// Tarefas/Agenda/Docs não têm troca condicional de célula. O que dá para
// fazer, e o app faz: reler imediatamente antes de gravar, comparar com o
// valor que havia quando o Júlio pediu (item.anterior), gravar com
// If-Match (etag) quando o Google aceita, e reler depois conferindo.
// Divergiu em qualquer ponto = conflito visível, com o conteúdo do outro
// lado preservado; nunca sobrescreve em silêncio. Janela residual: uma
// edição caindo exatamente durante o trânsito do PATCH, se o Google
// ignorar o If-Match, ainda pode ser sobrescrita nesse campo — é o limite
// dessas APIs (documentado no resumo da v.116).
async function patchProtegido(item, url, corpo, lerAtual, rotulo, valorNovo, valorAnterior) {
  const antes = await chamarGoogle(url);
  const atual = lerAtual(antes);
  if (atual === valorNovo) return antes; // outro aparelho já fez o mesmo
  if (!item.forcar && valorAnterior !== undefined && valorAnterior !== null &&
      atual !== valorAnterior) {
    throw conflito(rotulo + " mudou no Google depois do seu pedido.", {
      planilha: rotulo + ": " + atual, tentativa: rotulo + ": " + valorNovo
    });
  }
  const cabecalhos = { "Content-Type": "application/json" };
  if (antes && antes.etag) cabecalhos["If-Match"] = antes.etag;
  try {
    await chamarGoogle(url, { method: "PATCH", headers: cabecalhos,
      body: JSON.stringify(corpo) });
  } catch (e) {
    if (/\b412\b/.test(e.message || "")) {
      const agora = await chamarGoogle(url);
      if (lerAtual(agora) === valorNovo) return agora; // outro aparelho fez o mesmo
      throw conflito(rotulo + " mudou no Google no instante da gravação.", {
        planilha: rotulo + ": " + lerAtual(agora), tentativa: rotulo + ": " + valorNovo
      });
    }
    throw e;
  }
  const depois = await chamarGoogle(url);
  if (lerAtual(depois) !== valorNovo) {
    throw conflito(rotulo + " mudou no Google logo depois da gravação; " +
      "o que está lá ficou preservado.", {
      planilha: rotulo + ": " + lerAtual(depois), tentativa: rotulo + ": " + valorNovo
    });
  }
  return depois;
}
// Acréscimo (append) com conferência de duplicidade só na nova tentativa:
// item.tentouAntes marca que uma tentativa anterior pode já ter gravado
// (resposta perdida). Na primeira tentativa nunca suprime um lançamento
// legítimo igual a outro; na nova, se a linha idêntica já está lá, não
// grava de novo.
async function acrescentarSemDuplicar(item, idPlanilha, faixa, valores, faixaLeitura, iguais) {
  if (item.tentouAntes) {
    const r = await lerPlanilha(idPlanilha, faixaLeitura);
    const jaExiste = (r.values || []).some(function (l) { return iguais(l || []); });
    if (jaExiste) return;
  }
  item.tentouAntes = true; salvar();
  await acrescentarLinha(idPlanilha, faixa, valores);
}
function celulasIguais(linha, valores, deslocamento) {
  return valores.every(function (v, j) {
    return celulaTexto((linha || [])[(deslocamento || 0) + j]) === celulaTexto(v);
  });
}
/* ---------- v.137: escrita na planilha nova com bancos ----------
   ID estável na coluna própria (EXTRATO G, CARTÃO/CHEQUE F) e banco
   na coluna H do EXTRATO (Itaú/Jota/Inter), nunca
   reutilizado. Excluir = limpar a linha (sem apagar a fórmula da
   coluna E do EXTRATO, sem linha "Excluído"). Editar = mesma linha,
   mesmo ID. Lançamento novo vai na primeira linha vazia depois do
   último lançamento — sem append cego, porque a coluna E do EXTRATO
   tem fórmula pré-preenchida e o append do Sheets poderia cair
   depois dela. Antes de gravar, relê e procura o ID: retry e dois
   aparelhos não duplicam. */
function cfgFin(guia) {
  // v.139: "CARTÃO DE CRÉDITO" é só o nome da origem na tela; a
  // linha mora no EXTRATO. Qualquer outra guia não é escrita.
  const g = guiaFinancas(guia);
  const cfg = FIN_GUIAS[g === "CARTÃO DE CRÉDITO" ? "EXTRATO" : g];
  if (!cfg) throw conflito("a guia " + guia + " não é escrita pelo app " +
    "na estrutura atual (tudo no EXTRATO). Nada foi alterado.", {
    planilha: "(EXTRATO, RESUMO, PLANEJ. — detalhe interno na guia oculta burocracia)",
    tentativa: "mexer na guia " + guia });
  return cfg;
}
function linhaVaziaFin(guia, l) {
  l = l || [];
  // Primeira linha livre de verdade: sem data, histórico, valor,
  // situação, ID, banco, origem nem tipo. Só a coluna E (fórmula
  // pré-preenchida) pode ter conteúdo.
  return [0, 1, 2, 3, 5, 6, 7, 8, 9].every(function (i) {
    return !celulaTexto(l[i]);
  });
}
function valorLinhaFin(guia, l) {
  l = l || [];
  const entrada = Math.abs(valorPlanilha(l[2])), saida = Math.abs(valorPlanilha(l[3]));
  const extrato = entrada > 0 ? entrada : -saida;
  // Na origem Cartão a tela usa o sinal da dívida: compra/abertura
  // positivas, pagamento/estorno negativos — o inverso do EXTRATO,
  // onde compra é saída e pagamento é entrada.
  return guiaFinancas(guia) === "CARTÃO DE CRÉDITO" ? -extrato : extrato;
}
function situacaoLinhaFin(guia, l) {
  return normalizarSituacao((l || [])[cfgFin(guia).colSituacao]);
}
function descreverLinha(l, guiaOuCartao) {
  l = l || [];
  const guia = guiaOuCartao === true ? "CARTÃO DE CRÉDITO"
    : guiaOuCartao === false || !guiaOuCartao ? "EXTRATO" : guiaFinancas(guiaOuCartao);
  if (linhaVaziaFin(guia, l)) return "(linha vazia)";
  return ((l[0] || "") ? (l[0] + " · ") : "") + (l[1] || "") + " · " +
    reais(valorLinhaFin(guia, l)) + " · " + (situacaoLinhaFin(guia, l) || "") +
    " · " + (bancoValido(l[7]) || celulaTexto(l[7]) ||
      (celulaTexto(l[8]) === "Conta" || !celulaTexto(l[8])
        ? "sem banco — conferir" : "sem banco na estrutura")) +
    " · origem " + (celulaTexto(l[8]) || "Conta") +
    (celulaTexto(l[9]) ? " · " + celulaTexto(l[9]) : "");
}
function indicesComMarcador(linhas, inicio, colObs, marcador, incluirInativas) {
  const achados = [];
  (linhas || []).forEach(function (l, i) {
    if (i >= inicio && String((l || [])[colObs] || "").indexOf(marcador) >= 0 &&
        (incluirInativas || !linhaInativa(l))) achados.push(i);
  });
  return achados;
}

/* v.150: EXTRATO reduzido aprovado pelo Júlio — A Data B Descrição
   C Valor com sinal D Banco/Origem E Situação F Saldo projetado
   G ID APP H Origem I Tipo J Observações (G:J escondidas).
   Internamente o app segue com a linha legada de 10 posições;
   a tradução acontece só na fronteira com a planilha e aceita o
   desenho anterior durante a troca, sem duplicar nem apagar. */
let _finDesenhoAtual = "";
function desenhoExtrato(linhas) {
  const cab = ((linhas || [])[7] || []).map(function (c) {
    return celulaTexto(c).toUpperCase(); });
  if (cab[2] === "VALOR" && cab[4] === "SITUAÇÃO") return "reduzido";
  if (cab[2] === "ENTRADA" && cab[3] === "SAÍDA") return "anterior";
  return "";
}
function linhaReduzidaParaLegada(l) {
  l = l || [];
  const valor = valorPlanilha(l[2]);
  const origem = celulaTexto(l[7]) || "Conta";
  return [l[0] || "", l[1] || "", valor > 0 ? valor : "",
    valor < 0 ? -valor : "", l[5] || "", l[4] || "", l[6] || "",
    origem === "Conta" ? bancoValido(l[3]) : "", origem, l[8] || ""];
}
function linhasExtratoParaLegadas(linhas) {
  const desenho = desenhoExtrato(linhas);
  if (desenho) _finDesenhoAtual = desenho;
  if (desenho !== "reduzido") return linhas || [];
  return (linhas || []).map(function (l, i) {
    return i < 8 ? l : linhaReduzidaParaLegada(l); });
}
async function desenhoExtratoAtual() {
  const r = await lerPlanilha(FONTES.financas, faixaGuia("EXTRATO", "A8:J8"));
  const desenho = desenhoExtrato([[],[],[],[],[],[],[],(r.values || [])[0] || []]);
  if (desenho) _finDesenhoAtual = desenho;
  return _finDesenhoAtual || "anterior";
}
function linhaLegadaParaReduzida(valores, obs) {
  const entrada = Math.abs(valorPlanilha(valores[2]));
  const saida = Math.abs(valorPlanilha(valores[3]));
  const origem = valores[8] || "Conta";
  return [valores[0] || "", valores[1] || "",
    entrada > 0 ? entrada : saida > 0 ? -saida : "",
    origem === "Conta" ? bancoValido(valores[7]) : origem,
    normalizarSituacao(valores[5]) || "Realizado", "",
    valores[6] || "", origem, valores[9] || "", obs || ""];
}
async function lerGuiaFin(guia) {
  // v.139: cartão e cheque moram no EXTRATO; a guia legada do
  // cartão nunca é lida para escrever (dupla contagem).
  const r = await lerPlanilha(FONTES.financas, faixaGuia("EXTRATO", "A:K"));
  return linhasExtratoParaLegadas(r.values || []);
}
async function gravarLinhaFin(guia, indice, valores) {
  const linha = indice + 1;
  if (await desenhoExtratoAtual() === "reduzido") {
    const atual = await lerPlanilha(FONTES.financas,
      faixaGuia("EXTRATO", "J" + linha + ":J" + linha));
    const obs = ((atual.values || [])[0] || [])[0] || "";
    const nova = linhaLegadaParaReduzida(valores, obs);
    await gravarLinha(FONTES.financas, faixaGuia("EXTRATO", "A" + linha + ":E" + linha),
      nova.slice(0, 5));
    await gravarLinha(FONTES.financas, faixaGuia("EXTRATO", "G" + linha + ":J" + linha),
      nova.slice(6, 10));
    return;
  }
  await gravarLinha(FONTES.financas, faixaGuia("EXTRATO", "A" + linha + ":D" + linha),
    valores.slice(0, 4));
  await gravarLinha(FONTES.financas, faixaGuia("EXTRATO", "F" + linha + ":J" + linha),
    [normalizarSituacao(valores[5]) || "Realizado", valores[6] || "",
     bancoValido(valores[7]), valores[8] || "Conta", valores[9] || ""]);
}
async function limparLinhaFin(guia, indice) {
  const linha = indice + 1;
  if (await desenhoExtratoAtual() === "reduzido") {
    await gravarLinha(FONTES.financas, faixaGuia("EXTRATO", "A" + linha + ":E" + linha),
      ["", "", "", "", ""]);
    await gravarLinha(FONTES.financas, faixaGuia("EXTRATO", "G" + linha + ":J" + linha),
      ["", "", "", ""]);
    return;
  }
  await gravarLinha(FONTES.financas, faixaGuia("EXTRATO", "A" + linha + ":D" + linha),
    ["", "", "", ""]);
  await gravarLinha(FONTES.financas, faixaGuia("EXTRATO", "F" + linha + ":J" + linha),
    ["", "", "", "", ""]);
}
/* Linha fantasma segura: só ID (G) e/ou banco (H), sem data,
   histórico, valor, situação, origem nem tipo. Não é lançamento:
   é resto de reserva/exclusão. O app limpa com conferência
   (reivindica, relê, limpa, relê) e o aviso some. Linha com
   origem/tipo/situação/data sem histórico/valor pode ser linha
   danificada de lançamento de verdade: nunca limpa, preserva e
   avisa em palavras simples para conferir na planilha. */
function linhaFantasmaSegura(l) {
  l = l || [];
  const vazia = function (i) { return !celulaTexto(l[i]); };
  return vazia(0) && vazia(1) && vazia(2) && vazia(3) && vazia(5) &&
    vazia(8) && vazia(9) &&
    (celulaTexto(l[6]) || celulaTexto(l[7])) &&
    celulaTexto(l[6]).indexOf("reivindicacao:") < 0;
}
async function limparFantasmasSeguros(linhas) {
  let limpas = 0;
  for (let i = 8; i < (linhas || []).length; i++) {
    if (!linhaFantasmaSegura(linhas[i])) continue;
    const item = { historico: "linha fantasma", tipo: "limpar-fantasma",
      opId: "fantasma-" + i + "-" + novoId(), id: "fantasma-" + i };
    try {
      let atual = await relerLinha("EXTRATO", i);
      // Outra sincronização (outro aparelho ou a repetida deste)
      // pode estar limpando esta linha agora: reivindicação sobre
      // fantasma não é divergência. Espera e relê; se esvaziou,
      // conta como limpa e nenhum aviso aparece.
      for (let t = 0; t < 4; t++) {
        const semReiv = atual.slice();
        semReiv[6] = obsSemReivindicacao(semReiv[6], false, item);
        const soReiv = celulaTexto(atual[6]).indexOf("reivindicacao:") >= 0 &&
          (linhaVaziaFin("EXTRATO", semReiv) || linhaFantasmaSegura(semReiv));
        if (!soReiv) break;
        await esperar(700);
        atual = await relerLinha("EXTRATO", i);
      }
      if (linhaVaziaFin("EXTRATO", atual)) { linhas[i] = []; limpas++; continue; }
      if (!linhaFantasmaSegura(atual)) continue;
      const reivindicada = await reivindicarLinha("EXTRATO", i, false, atual, item);
      await conferirColadoAntesFinal("EXTRATO", i, false, reivindicada, item);
      const antesLimpar = await relerLinha("EXTRATO", i);
      const semReiv = antesLimpar.slice();
      semReiv[6] = obsSemReivindicacao(semReiv[6], true, item);
      if (!linhaFantasmaSegura(semReiv)) {
        try { await soltarReivindicacao("EXTRATO", i, reivindicada, item); } catch (e) {}
        continue;
      }
      await limparLinhaFin("EXTRATO", i);
      const depois = await relerLinha("EXTRATO", i);
      if (linhaVaziaFin("EXTRATO", depois)) {
        linhas[i] = [];
        limpas++;
      }
    } catch (e) {
      // Em dúvida, preserva: a linha fica e o aviso simples aparece.
    }
  }
  return limpas;
}
/* Cópia duplicada só pode ser limpa se for idêntica à linha mantida
   (data, histórico, valores, situação, ID, banco, origem e tipo) e
   não for linha estrutural. Mesmo ID com conteúdo/origem diferente
   é linha desconhecida: preserva e vira conflito visível. Nunca
   limpar por ausência no estado local. */
function copiaDuplicadaSegura(referencia, copia) {
  const estrutural = function (l) {
    return ["Abertura", "Limite", "Fatura"].indexOf(celulaTexto((l || [])[9])) >= 0 &&
      ["Cartão", "Cheque especial"].indexOf(celulaTexto((l || [])[8])) >= 0;
  };
  if (!referencia || estrutural(referencia) || estrutural(copia)) return false;
  const texto = function (l, i) { return celulaTexto((l || [])[i]); };
  return [0, 1, 5, 6, 7, 8, 9].every(function (i) {
      return texto(referencia, i) === texto(copia, i);
    }) &&
    centavos(valorPlanilha((referencia || [])[2])) ===
      centavos(valorPlanilha((copia || [])[2])) &&
    centavos(valorPlanilha((referencia || [])[3])) ===
      centavos(valorPlanilha((copia || [])[3]));
}
async function limparDuplicadosFin(guia, marcador) {
  guia = guiaFinancas(guia);
  const cfg = cfgFin(guia);
  const linhas = await lerGuiaFin(guia);
  const achados = indicesComMarcador(linhas, cfg.inicio, cfg.colId, marcador)
    .filter(function (i) { return !linhaVaziaFin(guia, linhas[i]); });
  const referencia = linhas[achados[0]];
  for (const indice of achados.slice(1)) {
    // Cópia do mesmo ID (dois aparelhos/retry): limpa só se for
    // idêntica à mantida; diferente/estrutural fica e vira conflito.
    const atual = await relerLinha(guia, indice, guia === "CARTÃO DE CRÉDITO");
    if (celulaTexto(atual[cfg.colId]).indexOf(marcador) < 0) continue;
    if (!copiaDuplicadaSegura(referencia, atual)) {
      throw conflito("o identificador " + marcador + " aparece numa " +
        "outra linha diferente (linha " + (indice + 1) + "); ela foi " +
        "preservada, nada foi apagado. Confira na planilha.", {
        planilha: descreverLinha(atual, guia),
        tentativa: "limpar cópia duplicada" });
    }
    await limparLinhaFin(guia, indice);
  }
  return achados;
}
async function novaLinhaFin(guia, valores, marcador) {
  guia = guiaFinancas(guia);
  const cfg = cfgFin(guia);
  for (let tentativa = 0; tentativa < 6; tentativa++) {
    const linhas = await lerGuiaFin(guia);
    const existentes = indicesComMarcador(linhas, cfg.inicio, cfg.colId, marcador)
      .filter(function (i) { return !linhaVaziaFin(guia, linhas[i]); });
    if (existentes.length) {
      // Retry / outro aparelho com o mesmo ID: confere a linha inteira
      // antes de aceitar — se o conteúdo é outro, conflito preservado.
      const atual = linhas[existentes[0]] || [];
      const situacaoEsperada =
        normalizarSituacao(valores[cfg.colSituacao]) || "Realizado";
      const mesmoConteudo = celulaTexto(atual[1]) === celulaTexto(valores[1]) &&
        centavos(valorLinhaFin(guia, atual)) ===
          centavos(valorLinhaFin(guia, valores)) &&
        situacaoLinhaFin(guia, atual) === situacaoEsperada;
      // Escrita interrompida no meio (A:D gravou, F:J falhou): a linha
      // reservada tem histórico/valor certos e situação/banco vazios.
      // Retry completa a mesma linha, sem duplicar nem conflitar.
      const meiaLinha = celulaTexto(atual[1]) === celulaTexto(valores[1]) &&
        centavos(valorLinhaFin(guia, atual)) ===
          centavos(valorLinhaFin(guia, valores)) &&
        !situacaoLinhaFin(guia, atual) && !bancoValido(atual[7]) &&
        !celulaTexto(atual[8]);
      if (meiaLinha) {
        await gravarLinhaFin(guia, existentes[0], valores);
        const completada = await relerLinha(guia, existentes[0]);
        if (celulaTexto(completada[cfg.colId]).indexOf(marcador) < 0 ||
            situacaoLinhaFin(guia, completada) !== situacaoEsperada) {
          throw conflito("a gravação não conferiu na releitura da linha " +
            "inteira; o que está na planilha ficou preservado.", {
            planilha: descreverLinha(completada, guia),
            tentativa: descreverLinha(valores, guia) });
        }
        await limparDuplicadosFin(guia, marcador);
        return existentes[0];
      }
      if (!mesmoConteudo && celulaTexto(atual[1])) {
        throw conflito("o identificador " + marcador + " já está numa linha " +
          "com outro conteúdo na planilha. Nada foi sobrescrito.", {
          planilha: descreverLinha(atual, guia),
          tentativa: descreverLinha(valores, guia) });
      }
      await limparDuplicadosFin(guia, marcador);
      if (celulaTexto(atual[1])) return existentes[0];
      // Sobrou só a reserva (ID) de uma tentativa interrompida:
      // completa a mesma linha reservada, sem pular para outra.
      await gravarLinhaFin(guia, existentes[0], valores);
      const conferida = await relerLinha(guia, existentes[0]);
      if (celulaTexto(conferida[cfg.colId]).indexOf(marcador) < 0 ||
          celulaTexto(conferida[1]) !== celulaTexto(valores[1])) {
        throw conflito("a gravação não conferiu na releitura da linha " +
          "inteira; o que está na planilha ficou preservado.", {
          planilha: descreverLinha(conferida, guia),
          tentativa: descreverLinha(valores, guia) });
      }
      return existentes[0];
    }
    // Primeira linha livre de verdade (sem histórico/valor/ID/...):
    // buraco de linha apagada é reaproveitado, linha ocupada ou
    // fantasma (só ID/banco) nunca é sobrescrita nem pulada em
    // silêncio — ela continua lá, sinalizada na leitura.
    let alvo = -1;
    for (let i = cfg.inicio; i < 1000; i++) {
      if (linhaVaziaFin(guia, linhas[i])) { alvo = i; break; }
    }
    if (alvo < 0) {
      throw new Error("Não achei linha livre na guia " + guia +
        " até a linha 1000; o item ficou pendente.");
    }
    // Reserva pelo ID: troca condicional da célula do ID (vazia ->
    // marcador). Se outro aparelho reservou no mesmo instante, a
    // troca não acontece e tentamos a próxima linha livre.
    const reservou = await trocarCelulaSe(guia, alvo, cfg.colId, "", marcador);
    if (!reservou) continue;
    // Conferência da linha inteira depois da reserva: se apareceu
    // conteúdo de outra pessoa, solta a reserva e tenta outra linha.
    const reservada = linhaNormalizada(await relerLinha(guia, alvo), cfg.nColunas);
    const soReserva = reservada.every(function (c, i) {
      // E é fórmula; no desenho reduzido a tradução põe origem
      // "Conta" numa linha vazia (padrão), isso não é conteúdo de
      // outra pessoa — sem esta exceção a reserva era solta e o
      // lançamento novo nunca gravava (teste isolado 01/01/2027).
      return i === cfg.colId ? c.indexOf(marcador) >= 0
        : !c || i === 4 || (i === 8 && c === "Conta" &&
            _finDesenhoAtual === "reduzido");
    });
    if (!soReserva) {
      try {
        await trocarCelulaSe(guia, alvo, cfg.colId, reservada[cfg.colId],
          reservada[cfg.colId].replace(marcador, "").trim());
      } catch (e) { /* conflito abaixo é o que importa */ }
      continue;
    }
    await gravarLinhaFin(guia, alvo, valores);
    const depois = linhaNormalizada(await relerLinha(guia, alvo), cfg.nColunas);
    const confere = depois[cfg.colId].indexOf(marcador) >= 0 &&
      celulaTexto(depois[1]) === celulaTexto(valores[1]) &&
      centavos(valorLinhaFin(guia, depois)) ===
        centavos(valorLinhaFin(guia, valores)) &&
      situacaoLinhaFin(guia, depois) ===
        (normalizarSituacao(valores[cfg.colSituacao]) || "Realizado") &&
      bancoValido(depois[7]) === bancoValido(valores[7]) &&
      celulaTexto(depois[8]) === celulaTexto(valores[8] || "Conta") &&
      celulaTexto(depois[9]) === celulaTexto(valores[9] || "");
    if (!confere) {
      throw conflito("a gravação não conferiu na releitura da linha " +
        "inteira; o que está na planilha ficou preservado para conferir.", {
        planilha: descreverLinha(depois, guia),
        tentativa: descreverLinha(valores, guia) });
    }
    await limparDuplicadosFin(guia, marcador);
    return alvo;
  }
  throw new Error("Não consegui gravar a linha conferindo o identificador; " +
    "o item ficou pendente para nova tentativa segura.");
}
function linhaExtrato(item, valorAssinado, marcador) {
  const v = Math.abs(valorAssinado || 0);
  return [dataBR(item.data), item.historico || "",
    valorAssinado >= 0 ? v : "", valorAssinado >= 0 ? "" : v, "",
    normalizarSituacao(item.situacao) === "Previsto" ? "Previsto" : "Realizado",
    marcador || "", bancoValido(item.banco), item.origem || "Conta",
    item.tipoExtrato || ""];
}
function linhaCartao(item, valorAssinado, marcador) {
  // Linha do EXTRATO, origem Cartão, sem banco: compra/abertura é
  // saída D; pagamento/estorno é entrada C (sinal da dívida na tela
  // é o inverso). Limite/Fatura são parâmetros, saída D tipo próprio.
  const tipo = item.tipoCartao ||
    (valorAssinado >= 0 ? "Compra" : "Pagamento");
  const v = Math.abs(valorAssinado || 0);
  const entrada = tipo === "Pagamento" || tipo === "Estorno";
  return [dataBR(item.data), item.historico || "",
    entrada ? v : "", entrada ? "" : v, "",
    normalizarSituacao(item.situacao) === "Previsto" ? "Previsto" : "Realizado",
    marcador || "", "", "Cartão", tipo];
}
function linhaCheque(item, valorAssinado, marcador) {
  // EXTRATO, origem Cheque especial, sem banco: uso/limite é saída
  // D; pagamento é entrada C. valorAssinado: + uso/limite, - pagamento.
  const tipo = item.tipoCheque ||
    (valorAssinado >= 0 ? "Uso" : "Pagamento");
  const v = Math.abs(valorAssinado || 0);
  return [dataBR(item.data), item.historico || "",
    tipo === "Pagamento" ? v : "", tipo === "Pagamento" ? "" : v, "",
    normalizarSituacao(item.situacao) === "Previsto" ? "Previsto" : "Realizado",
    marcador || "", "", "Cheque especial", tipo];
}
async function gravarExtrato(item, valorAssinado, perna, marcadorPronto) {
  // Validação dura na escrita: Conta sem banco válido não grava —
  // vira conflito visível, preservado, para escolher o banco.
  // Cartão/cheque não têm banco na estrutura.
  if ((!item.origem || item.origem === "Conta") && !bancoValido(item.banco)) {
    throw conflito("este lançamento está sem banco. Escolha Itaú, Jota " +
      "ou Inter nos botões do conflito; nada foi gravado sem banco.", {
      planilha: "(EXTRATO, coluna BANCO)",
      tentativa: (item.historico || "lançamento") + " · " +
        reais(Math.abs(valorAssinado || 0)) + " · sem banco — conferir" });
  }
  const marcador = marcadorPronto || marcadorOp(item, perna);
  await novaLinhaFin("EXTRATO", linhaExtrato(item, valorAssinado, marcador), marcador);
}
async function gravarCartao(item, valorAssinado, perna) {
  const marcador = marcadorOp(item, perna);
  await novaLinhaFin("CARTÃO DE CRÉDITO",
    linhaCartao(item, valorAssinado, marcador), marcador);
}
async function gravarCheque(item, valorAssinado, perna) {
  const marcador = marcadorOp(item, perna);
  await novaLinhaFin("EXTRATO",
    linhaCheque(item, valorAssinado, marcador), marcador);
}
/* Limite (cartão ou cheque) é UMA linha tipo Limite no EXTRATO e o
   RESUMO soma as linhas Limite: atualizar o limite edita essa linha
   no lugar, nunca acrescenta outra (somaria). Sem linha Limite,
   cria. Mudança manual no meio vira conflito, preservado. */
async function atualizarLimiteFin(item, origem, novoValor, rotulo) {
  const linhas = await lerGuiaFin("EXTRATO");
  const cfg = cfgFin("EXTRATO");
  const achadas = [];
  linhas.forEach(function (l, i) {
    if (i >= cfg.inicio && celulaTexto((l || [])[8]) === origem &&
        celulaTexto((l || [])[9]) === "Limite" &&
        !linhaVaziaFin("EXTRATO", l)) achadas.push(i);
  });
  if (achadas.length > 1) {
    throw conflito("há " + achadas.length + " linhas de limite de " +
      origem + " no EXTRATO e o RESUMO soma todas. Não mexi em " +
      "nenhuma; confira na planilha.", {
      planilha: achadas.map(function (i) {
        return descreverLinha(linhas[i], "EXTRATO"); }).join(" | "),
      tentativa: rotulo + ": " + reais(novoValor) });
  }
  if (!achadas.length) {
    const historico = origem === "Cartão" ? "Limite do cartão"
      : "Limite do cheque especial";
    const marcador = marcadorOp(item);
    const valores = origem === "Cartão"
      ? linhaCartao({ data: item.data, historico: historico,
          tipoCartao: "Limite", situacao: "Realizado" }, novoValor, marcador)
      : linhaCheque({ data: item.data, historico: historico,
          tipoCheque: "Limite", situacao: "Realizado" }, novoValor, marcador);
    await novaLinhaFin("EXTRATO", valores, marcador);
    return;
  }
  const indice = achadas[0];
  const atual = Math.abs(valorPlanilha((linhas[indice] || [])[3]));
  if (centavos(atual) === centavos(novoValor)) return; // retry já aplicado
  const esperado = item.valorAnterior !== undefined && item.valorAnterior !== null
    ? item.valorAnterior
    : (item._limiteAnterior !== undefined ? item._limiteAnterior : null);
  if (esperado !== null && centavos(atual) !== centavos(esperado) && !item.forcar) {
    throw conflito(rotulo + " mudou na planilha depois do seu pedido " +
      "(agora " + reais(atual) + "). Nada foi sobrescrito.", {
      planilha: descreverLinha(linhas[indice], "EXTRATO"),
      tentativa: rotulo + ": " + reais(novoValor) });
  }
  if (item._limiteAnterior === undefined) { item._limiteAnterior = atual; salvar(); }
  const trocou = await trocarCelulaSe("EXTRATO", indice, 3,
    celulaTexto((linhas[indice] || [])[3]),
    String(novoValor).replace(".", ","));
  if (!trocou) {
    const depois = await relerLinha("EXTRATO", indice);
    if (centavos(Math.abs(valorPlanilha(depois[3]))) !== centavos(novoValor)) {
      throw conflito(rotulo + " mudou no instante da gravação; " +
        "o que está na planilha ficou preservado.", {
        planilha: descreverLinha(depois, "EXTRATO"),
        tentativa: rotulo + ": " + reais(novoValor) });
    }
  }
}
async function enviarPagamentoFatura(item) {
  // Duas pernas do mesmo item, IDs próprios: cartão Pagamento negativo
  // (libera limite, fatura cai) + saída do extrato uma vez só.
  // Banco conferido ANTES da primeira perna, para não gravar metade.
  if (!bancoValido(item.banco)) {
    throw conflito("pagamento de fatura sem banco. Escolha Itaú, Jota " +
      "ou Inter nos botões do conflito; nada foi gravado.", {
      planilha: "(EXTRATO, coluna BANCO)",
      tentativa: (item.historico || "Pagamento fatura") + " · " +
        reais(Math.abs(item.valor || 0)) + " · sem banco — conferir" });
  }
  const valor = Math.abs(item.valor || 0);
  const historico = item.historico || "Pagamento fatura";
  await gravarCartao({ opId: item.opId, data: item.data, historico: historico,
    tipoCartao: "Pagamento", situacao: "Realizado" }, -valor, "cartao");
  await gravarExtrato({ opId: item.opId, data: item.data, historico: historico,
    banco: item.banco, situacao: "Realizado", origem: "Conta",
    tipoExtrato: "Pagamento" }, -valor, "extrato");
}
/* Cheque especial na estrutura atual: movimento no EXTRATO, origem
   Cheque especial (Uso saída, Pagamento entrada, Limite linha
   própria). RESUMO C34:C36 e PLANEJ. C20 são fórmula e refletem
   sozinhos — nunca escrever neles. Previsto fica Previsto no
   EXTRATO e não mexe no usado até realizar. */
async function enviarCheque(item) {
  if (item.modo === "limite") {
    await atualizarLimiteFin(item, "Cheque especial", Math.abs(item.valor || 0),
      "limite do cheque especial");
    return;
  }
  const pagar = item.modo === "pagar";
  const situacao = normalizarSituacao(item.situacao) === "Previsto"
    ? "Previsto" : "Realizado";
  const historico = item.historico || (pagar ? "Pagamento cheque especial"
    : "Uso cheque especial");
  if (!pagar) {
    await gravarCheque({ opId: item.opId, data: item.data,
      historico: historico, tipoCheque: "Uso", situacao: situacao },
      Math.abs(item.valor || 0));
    return;
  }
  // Pagar o cheque: duas pernas ligadas, IDs próprios, sem duplicar
  // em retry — entrada origem Cheque especial tipo Pagamento (baixa
  // o usado) + saída origem Conta tipo Pagamento do banco escolhido
  // (baixa o saldo; Previsto entra em Não pagas sem mexer no saldo).
  // Banco conferido ANTES da primeira perna.
  if (!bancoValido(item.banco)) {
    throw conflito("pagamento de cheque sem banco. Escolha Itaú, Jota " +
      "ou Inter nos botões do conflito; nada foi gravado.", {
      planilha: "(EXTRATO, coluna BANCO)",
      tentativa: historico + " · " + reais(Math.abs(item.valor || 0)) +
        " · sem banco — conferir" });
  }
  // Retry de versão que gravou só a perna do cheque com o ID puro:
  // ela já conta no usado; não grava outra, só completa a da Conta.
  const linhasAntes = await lerGuiaFin("EXTRATO");
  const pernaChequeAntiga = linhasAntes.some(function (l) {
    return celulaTexto((l || [])[6]) === marcadorOp(item) &&
      celulaTexto((l || [])[8]) === "Cheque especial" &&
      celulaTexto((l || [])[9]) === "Pagamento";
  });
  if (!pernaChequeAntiga) {
    await gravarCheque({ opId: item.opId, data: item.data,
      historico: historico, tipoCheque: "Pagamento", situacao: situacao },
      -Math.abs(item.valor || 0), "cheque");
  }
  await gravarExtrato({ opId: item.opId, data: item.data,
    historico: historico, banco: item.banco, situacao: situacao,
    origem: "Conta", tipoExtrato: "Pagamento" },
    -Math.abs(item.valor || 0), "extrato-cheque");
}
async function enviarLancamentoFinanceiro(item) {
  garantirOpId(item);
  if (item.tipo === "pagamento-fatura") { await enviarPagamentoFatura(item); return; }
  if (item.tipo === "cheque") { await enviarCheque(item); return; }
  if (item.tipo === "cartao") { await gravarCartao(item, item.valor); return; }
  if (item.tipo === "transferencia") {
    // Sai de um banco e entra no outro, mesmo valor: total não muda,
    // saldo de cada banco muda. IDs próprios por perna, sem duplicar.
    const origem = bancoValido(item.origem), destino = bancoValido(item.destino);
    if (!origem || !destino || origem === destino) {
      throw conflito("transferência sem banco de origem/destino válido " +
        "(Itaú, Jota ou Inter). Nada foi gravado.", {
        planilha: "(planilha nova)", tentativa: item.historico || "transferência" });
    }
    const rotulo = item.historico || ("Transferência " + origem + " → " + destino);
    await gravarExtrato({ opId: item.opId, data: item.data, historico: rotulo,
      banco: origem, situacao: "Realizado", origem: "Conta" },
      -Math.abs(item.valor), "saida");
    await gravarExtrato({ opId: item.opId, data: item.data, historico: rotulo,
      banco: destino, situacao: "Realizado", origem: "Conta" },
      Math.abs(item.valor), "entrada");
    return;
  }
  await gravarExtrato(item, item.valor);
}
function localizarTransacao(linhas, item) {
  const guia = guiaFinancas(item.guia);
  const cfg = cfgFin(guia);
  const marcadores = String(item.obsOriginal || "").match(/\[app:[^\]]+\]/g) || [];
  // v.142: edição de linha sem ID carimba [app:<opId>] ao gravar;
  // numa nova tentativa é por esse marcador que a linha se acha.
  if (!marcadores.length && item.opId &&
      (item.tipo === "editar-transacao" || item.tipo === "mover-transacao")) {
    marcadores.push("[app:" + item.opId + "]");
  }
  let ambiguo = null;
  for (const marcador of marcadores) {
    const achados = indicesComMarcador(linhas, cfg.inicio, cfg.colId, marcador)
      .filter(function (i) { return !linhaVaziaFin(guia, linhas[i]); });
    if (achados.length === 1) return { indice: achados[0], marcador: marcador };
    if (achados.length > 1 && !ambiguo) ambiguo = { marcador: marcador, achados: achados };
  }
  if (ambiguo) {
    const compativeis = ambiguo.achados.filter(function (i) {
      const l = linhas[i] || [];
      return celulaTexto(l[1]) === celulaTexto(item.historico) &&
        centavos(valorLinhaFin(guia, l)) === centavos(item.valor) &&
        (!item.dataOriginal || datasIguaisTexto(l[0], item.dataOriginal));
    });
    if (compativeis.length === 1) return { indice: compativeis[0], marcador: ambiguo.marcador };
    throw conflito("o identificador " + ambiguo.marcador +
      " aparece em mais de uma linha da planilha nova.");
  }
  if (marcadores.length && String(item.obsOriginal || "").indexOf("[app:") >= 0) {
    return { indice: -1, marcador: marcadores[0] };
  }
  const candidatas = [];
  (linhas || []).forEach(function (l, i) {
    if (i < cfg.inicio || linhaVaziaFin(guia, l)) return;
    if (celulaTexto(l[1]) !== celulaTexto(item.historico)) return;
    if (centavos(valorLinhaFin(guia, l)) !== centavos(item.valor)) return;
    if (item.dataOriginal && !datasIguaisTexto(l[0], item.dataOriginal)) return;
    if (guia === "EXTRATO" && bancoValido(item.banco) && bancoValido(l[7]) &&
        bancoValido(l[7]) !== bancoValido(item.banco)) return;
    // Origem faz parte da identidade: histórico+valor iguais em
    // Conta e Cartão são linhas diferentes.
    const origemLinha = celulaTexto(l[8]) || "Conta";
    const origemItem = guia === "CARTÃO DE CRÉDITO" ? "Cartão"
      : (item.origem || "Conta");
    if (origemLinha !== origemItem) return;
    if (item.tipoCartao && celulaTexto(l[9]) !== celulaTexto(item.tipoCartao)) return;
    candidatas.push(i);
  });
  if (candidatas.length === 1) return { indice: candidatas[0], marcador: null };
  // v.142: duas iguais sem ID — vale a linha que ele tocou, se ela
  // ainda é exatamente aquela; mudou lá, conflito (nunca apaga errado).
  if (candidatas.length > 1 && item.linhaPlanilha &&
      candidatas.indexOf(item.linhaPlanilha - 1) >= 0) {
    return { indice: item.linhaPlanilha - 1, marcador: null };
  }
  if (candidatas.length > 1) {
    throw conflito("há " + candidatas.length + " lançamentos iguais a “" +
      item.historico + "” e nenhum tem identificador; não dá para saber qual é o certo.");
  }
  return { indice: -1, marcador: null };
}
function conferirLinhaAtual(linha, item, guiaOuCartao) {
  const guia = guiaOuCartao === true ? "CARTÃO DE CRÉDITO"
    : guiaOuCartao === false || !guiaOuCartao ? guiaFinancas(item.guia)
    : guiaFinancas(guiaOuCartao);
  const l = linha || [];
  const divergiu =
    celulaTexto(l[1]) !== celulaTexto(item.historico) ||
    centavos(valorLinhaFin(guia, l)) !== centavos(item.valor) ||
    (item.dataOriginal && !datasIguaisTexto(l[0], item.dataOriginal)) ||
    (item.situacaoOriginal &&
      situacaoLinhaFin(guia, l) !== normalizarSituacao(item.situacaoOriginal)) ||
    (item.tipoCartao && celulaTexto(l[9]) !== celulaTexto(item.tipoCartao)) ||
    (item.origem && (celulaTexto(l[8]) || "Conta") !== item.origem) ||
    (guia === "CARTÃO DE CRÉDITO" && celulaTexto(l[8]) !== "Cartão") ||
    (bancoValido(item.banco) && bancoValido(l[7]) &&
      bancoValido(l[7]) !== bancoValido(item.banco));
  if (divergiu) {
    throw conflito("“" + item.historico + "” mudou na planilha depois do seu pedido.", {
      planilha: descreverLinha(l, guia),
      tentativa: tentativaDoItem(item)
    });
  }
}
function celulaTexto(c) { return String(c === undefined || c === null ? "" : c).trim(); }
function linhaNormalizada(l, nColunas) {
  const saida = [];
  for (let i = 0; i < nColunas; i++) saida.push(celulaTexto((l || [])[i]));
  return saida;
}
function linhasIguais(a, b, nColunas) {
  const na = linhaNormalizada(a, nColunas), nb = linhaNormalizada(b, nColunas);
  return na.every(function (c, i) { return c === nb[i]; });
}
function marcadorReivindicacao(item) {
  return "[app:reivindicacao:" + garantirOpId(item) + ":" + Date.now() + "]";
}
function reivindicacoesNaObs(obs) {
  return String(obs || "").match(/\[app:reivindicacao:[^\]]+\]/g) || [];
}
function obsSemReivindicacao(obs, soMinha, item) {
  return reivindicacoesNaObs(obs).reduce(function (texto, marcador) {
    if (soMinha && marcador.indexOf("[app:reivindicacao:" + garantirOpId(item) + ":") !== 0) return texto;
    return texto.replace(marcador, "");
  }, String(obs || "")).replace(/\s+/g, " ").trim();
}
function esperar(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
/* Reivindicação temporária na coluna do ID: outro aparelho com o app
   vê e espera; edição manual no meio aparece na reconferência e vira
   conflito preservado. Ao final o ID volta exatamente como estava. */
async function relerLinha(guia, indice, cartao, opts) {
  guia = guiaFinancas(guia) === "CARTÃO DE CRÉDITO" ? "EXTRATO" : guiaFinancas(guia);
  const ate = (opts && opts.ateColuna) || cfgFin(guia).ateColuna;
  const relida = await lerPlanilha(FONTES.financas,
    faixaGuia(guia, "A" + (indice + 1) + ":" + ate + (indice + 1)));
  const bruta = ((relida.values || [])[0]) || [];
  if (guia === "EXTRATO" && indice >= 8 &&
      await desenhoExtratoAtual() === "reduzido") {
    return linhaReduzidaParaLegada(bruta);
  }
  return bruta;
}
function tentativaDoItem(item) {
  if (item.tipo === "conta-pagar-editar") return "editar a conta para “" + item.novaDescricao + "” · " + reais(Math.abs(item.novoValor || 0));
  if (item.tipo === "conta-pagar-excluir") return "excluir a conta “" + item.descricao + "” · " + reais(Math.abs(item.valor || 0));
  if (item.tipo === "remover-linha-historica") return "remover a linha antiga “" + item.descricao + "”";
  if (item.tipo === "situacao-transacao") return "marcar “" + item.historico + "” como " + item.novaSituacao;
  return item.tipo === "editar-transacao"
    ? "editar para “" + item.novoHistorico + "” · " + reais(Math.abs(item.novoValor || 0))
    : item.tipo === "mover-transacao"
      ? "mover “" + item.historico + "” · " + reais(Math.abs(item.valor || 0)) +
        " para " + (item.destino === "cartao" ? "o cartão" : BANCOS.indexOf(item.destino) >= 0 ? "o " + item.destino : "o extrato")
      : "excluir “" + item.historico + "” · " + reais(Math.abs(item.valor || 0));
}
async function reivindicarLinha(guia, indice, cartao, snapshot, item, opts) {
  guia = guiaFinancas(guia);
  const cfg = cfgFin(guia);
  const nColunas = cfg.nColunas, colId = cfg.colId;
  const base = linhaNormalizada(snapshot, nColunas);
  base[colId] = obsSemReivindicacao(base[colId], true, item);
  const alheias = reivindicacoesNaObs(base[colId]);
  if (alheias.length) {
    const quando = Number((alheias[0].match(/:(\d+)\]$/) || [])[1] || 0);
    if (quando && Date.now() - quando >= 0 && Date.now() - quando < 120000) {
      throw new Error("Outro aparelho está mexendo em “" + item.historico +
        "” agora; o item ficou pendente para a próxima sincronização.");
    }
    throw conflito("ficou uma reivindicação antiga na linha de “" + item.historico + "”.", {
      planilha: descreverLinha(base, guia), tentativa: tentativaDoItem(item)
    });
  }
  const atualBruta = linhaNormalizada(await relerLinha(guia, indice, cartao, opts), nColunas);
  const atual = atualBruta.slice();
  atual[colId] = obsSemReivindicacao(atual[colId], true, item);
  if (!linhasIguais(atual, base, nColunas)) {
    throw conflito("“" + item.historico + "” mudou na planilha entre a leitura e a gravação.", {
      planilha: descreverLinha(atual, guia), tentativa: tentativaDoItem(item)
    });
  }
  // Retry com a minha reivindicação já na linha: reaproveita a que está
  // lá em vez de conflitar comigo mesmo.
  const minhaAnterior = reivindicacoesNaObs(atualBruta[colId])
    .find(m => m.indexOf("[app:reivindicacao:" + garantirOpId(item) + ":") === 0);
  const reivindicacao = minhaAnterior || marcadorReivindicacao(item);
  const comMarcador = base.slice();
  comMarcador[colId] = obsComMarcador(base[colId], reivindicacao);
  const reivindicou = minhaAnterior ? true
    : await trocarCelulaSe(guia, indice, colId, base[colId], comMarcador[colId]);
  if (!reivindicou) {
    const agora = await relerLinha(guia, indice, cartao, opts);
    throw conflito("“" + item.historico + "” mudou na planilha no instante da gravação.", {
      planilha: descreverLinha(agora, guia), tentativa: tentativaDoItem(item)
    });
  }
  await esperar(600);
  const depois = linhaNormalizada(await relerLinha(guia, indice, cartao, opts), nColunas);
  if (!linhasIguais(depois, comMarcador, nColunas)) {
    if (depois[colId].indexOf(reivindicacao) >= 0) {
      try {
        await trocarCelulaSe(guia, indice, colId, depois[colId],
          obsSemReivindicacao(depois[colId], true, item));
      } catch (e) { /* o conflito abaixo é o que importa */ }
    }
    throw conflito("outro aparelho mexeu em “" + item.historico + "” ao mesmo tempo.", {
      planilha: descreverLinha(depois, guia), tentativa: tentativaDoItem(item)
    });
  }
  return { base: base, comMarcador: comMarcador, reivindicacao: reivindicacao };
}
async function conferirColadoAntesFinal(guia, indice, cartao, reivindicada, item, opts) {
  guia = guiaFinancas(guia);
  const cfg = cfgFin(guia);
  const atual = linhaNormalizada(await relerLinha(guia, indice, cartao, opts), cfg.nColunas);
  if (linhasIguais(atual, reivindicada.comMarcador, cfg.nColunas)) return;
  if (atual[cfg.colId].indexOf(reivindicada.reivindicacao) >= 0) {
    try {
      await trocarCelulaSe(guia, indice, cfg.colId, atual[cfg.colId],
        obsSemReivindicacao(atual[cfg.colId], true, item));
    } catch (e) { /* o conflito abaixo é o que importa */ }
  }
  throw conflito("“" + item.historico + "” mudou na planilha no instante da gravação.", {
    planilha: descreverLinha(atual, guia), tentativa: tentativaDoItem(item)
  });
}
async function soltarReivindicacao(guia, indice, reivindicada, item) {
  if (!reivindicada) return;
  const cfg = cfgFin(guia);
  const atual = linhaNormalizada(await relerLinha(guia, indice), cfg.nColunas);
  if (atual[cfg.colId].indexOf(reivindicada.reivindicacao) >= 0) {
    await trocarCelulaSe(guia, indice, cfg.colId, atual[cfg.colId],
      obsSemReivindicacao(atual[cfg.colId], true, item));
  }
}
/* Perna ligada do pagamento de fatura / cheque: IDs [app:X-cartao] e
   [app:X-extrato] (ou cheque). Editar/excluir uma perna mexe na outra
   junto, para fatura e extrato nunca dessincronizarem. */
function pernaLigada(item) {
  const m = String(item.obsOriginal || "")
    .match(/\[app:([^\]]+)-(extrato-cheque|cartao|extrato|cheque|saida|entrada)\]/);
  if (!m) return null;
  const guia = guiaFinancas(item.guia);
  if (m[2] === "extrato" && guia === "EXTRATO") {
    // Perna da Conta do pagamento de fatura: a outra é a do cartão,
    // também no EXTRATO (origem Cartão, tipo Pagamento).
    return { guia: "CARTÃO DE CRÉDITO", marcador: "[app:" + m[1] + "-cartao]",
      origem: "Cartão", sinal: -1 };
  }
  if (m[2] === "cartao" && guia === "CARTÃO DE CRÉDITO") {
    return { guia: "EXTRATO", marcador: "[app:" + m[1] + "-extrato]",
      origem: "Conta", sinal: -1 };
  }
  if (m[2] === "extrato-cheque" && guia === "EXTRATO") {
    // Perna da Conta do pagamento do cheque: a outra é a entrada
    // origem Cheque especial (valor positivo no sinal do EXTRATO).
    return { guia: "EXTRATO", marcador: "[app:" + m[1] + "-cheque]",
      origem: "Cheque especial", sinal: 1 };
  }
  if (m[2] === "cheque" && guia === "EXTRATO") {
    return { guia: "EXTRATO", marcador: "[app:" + m[1] + "-extrato-cheque]",
      origem: "Conta", sinal: -1 };
  }
  // v.145 Pix/transferência: excluir/editar/ticar uma perna mexe na
  // outra junto (saída <-> entrada, mesmo valor).
  if (m[2] === "saida" && guia === "EXTRATO") {
    return { guia: "EXTRATO", marcador: "[app:" + m[1] + "-entrada]",
      origem: "Conta", sinal: 1 };
  }
  if (m[2] === "entrada" && guia === "EXTRATO") {
    return { guia: "EXTRATO", marcador: "[app:" + m[1] + "-saida]",
      origem: "Conta", sinal: -1 };
  }
  return null;
}
async function limparDuplicadosMesmoId(guia, linhas, item, manterIndice) {
  const m = String(item.obsOriginal || "").match(/\[app:(?!reivindicacao:)[^\]]+\]/);
  if (!m) return;
  const cfg = cfgFin(guia);
  for (let i = cfg.inicio; i < linhas.length; i++) {
    if (i === manterIndice) continue;
    if (String((linhas[i] || [])[cfg.colId] || "").indexOf(m[0]) < 0) continue;
    const atual = await relerLinha(guia, i);
    if (celulaTexto(atual[cfg.colId]).indexOf(m[0]) < 0) continue;
    const referencia = manterIndice >= 0 ? linhas[manterIndice] : null;
    const identica = referencia
      ? copiaDuplicadaSegura(referencia, atual)
      : celulaTexto(atual[1]) === celulaTexto(item.historico) &&
        centavos(valorLinhaFin(guia, atual)) === centavos(item.valor) &&
        ["Abertura", "Fatura"].indexOf(celulaTexto(atual[9])) < 0;
    if (!identica) {
      throw conflito("o identificador " + m[0] + " aparece numa outra " +
        "linha diferente (linha " + (i + 1) + "); ela foi preservada, " +
        "nada foi apagado. Confira na planilha.", {
        planilha: descreverLinha(atual, guia),
        tentativa: tentativaDoItem(item) });
    }
    await limparLinhaFin(guia, i);
  }
}
async function excluirLinhaFin(item, guia, linhas) {
  guia = guiaFinancas(guia);
  const cfg = cfgFin(guia);
  const loc = localizarTransacao(linhas, Object.assign({}, item, { guia: guia }));
  if (loc.indice < 0) return false;
  // v.145: excluir a linha Limite pela Ação é a ordem expressa dele:
  // sai da planilha de verdade e não ressuscita. Abertura/Fatura
  // continuam protegidas.
  if (!item.forcar && ["Abertura", "Fatura"].indexOf(celulaTexto((linhas[loc.indice] || [])[9])) >= 0 &&
      ["Cartão", "Cheque especial"].indexOf(celulaTexto((linhas[loc.indice] || [])[8])) >= 0) {
    throw conflito("esta é a linha de abertura/fatura; ela não é " +
      "editada nem excluída sem a sua ordem expressa. Nada foi alterado.", {
      planilha: descreverLinha(linhas[loc.indice], guia),
      tentativa: tentativaDoItem(item) });
  }
  // Retry depois de resposta perdida no meio da limpeza: sobrou só o
  // ID/situação. Termina de limpar a mesma linha, sem conflito falso.
  const meia = linhaNormalizada(linhas[loc.indice], cfg.nColunas);
  if (!celulaTexto(meia[0]) && !celulaTexto(meia[1]) &&
      centavos(valorLinhaFin(guia, meia)) === 0) {
    await limparLinhaFin(guia, loc.indice);
    return true;
  }
  let reivindicada = null;
  if (!item.forcar) {
    conferirLinhaAtual(linhas[loc.indice], item, guia);
    reivindicada = await reivindicarLinha(guia, loc.indice, false, linhas[loc.indice], item);
    await conferirColadoAntesFinal(guia, loc.indice, false, reivindicada, item);
  }
  await limparLinhaFin(guia, loc.indice);
  const depois = await relerLinha(guia, loc.indice);
  if (!linhaVaziaFin(guia, depois)) {
    throw conflito("a exclusão de “" + item.historico + "” não conferiu na releitura.", {
      planilha: descreverLinha(depois, guia), tentativa: tentativaDoItem(item)
    });
  }
  await limparDuplicadosMesmoId(guia, linhas, item, -1);
  return true;
}
async function excluirTransacao(item) {
  garantirOpId(item);
  const guia = guiaFinancas(item.guia);
  const linhas = await lerGuiaFin(guia);
  const ligada = pernaLigada(item);
  let excluiu = await excluirLinhaFin(item, guia, linhas);
  if (ligada) {
    const linhasLigada = await lerGuiaFin(ligada.guia);
    const itemLigado = Object.assign({}, item, { guia: ligada.guia,
      obsOriginal: ligada.marcador, origem: ligada.origem,
      valor: (ligada.sinal || -1) * Math.abs(item.valor),
      situacaoOriginal: item.situacaoOriginal || "Realizado",
      tipoCartao: ligada.guia === "CARTÃO DE CRÉDITO" ? "Pagamento" : "",
      tipoExtrato: "Pagamento" });
    const excluiuLigada = await excluirLinhaFin(itemLigado, ligada.guia, linhasLigada);
    excluiu = excluiu || excluiuLigada;
  }
  if (!excluiu && item._tentouApagarFisico) return true;
  return excluiu;
}
function valoresEditadosFin(guia, base, item) {
  guia = guiaFinancas(guia);
  // Data opcional: novaData "" limpa a data; undefined mantém a atual.
  const dataNova = item.novaData !== undefined ? item.novaData : base[0];
  const historico = item.novoHistorico || base[1];
  const situacao = normalizarSituacao(base[cfgFin(guia).colSituacao]) || "Realizado";
  // v.142: linha digitada na planilha sem ID ganha ID nesta edição
  // pedida por ele (linha reivindicada); a leitura nunca carimba.
  const idOriginal = obsSemReivindicacao(base[cfgFin(guia).colId], false, item) ||
    marcadorOp(item);
  if (guia === "EXTRATO") {
    const v = Math.abs(item.novoValor || 0);
    return [dataNova, historico, item.novoValor >= 0 ? v : "",
      item.novoValor >= 0 ? "" : v, "", situacao, idOriginal,
      item.novoBanco !== undefined ? bancoValido(item.novoBanco)
        : (bancoValido(base[7]) || bancoValido(item.banco)),
      celulaTexto(base[8]) || "Conta", celulaTexto(base[9]) || ""];
  }
  const tipo = item.novoValor > 0 ? "Compra"
    : (item.tipoCartao === "Estorno" ? "Estorno" : "Pagamento");
  return linhaCartao({ data: "", historico: historico, tipoCartao: tipo,
    situacao: situacao }, item.novoValor, idOriginal)
    .map(function (v, i) { return i === 0 ? dataNova : v; });
}
async function editarLinhaFin(item, guia, linhas) {
  guia = guiaFinancas(guia);
  const cfg = cfgFin(guia);
  const loc = localizarTransacao(linhas, Object.assign({}, item, { guia: guia }));
  if (loc.indice >= 0 && !item.forcar && ["Abertura", "Limite", "Fatura"].indexOf(celulaTexto((linhas[loc.indice] || [])[9])) >= 0 &&
      ["Cartão", "Cheque especial"].indexOf(celulaTexto((linhas[loc.indice] || [])[8])) >= 0) {
    throw conflito("esta é a linha de abertura/limite/fatura; ela não é " +
      "editada nem excluída sem a sua ordem expressa. Nada foi alterado.", {
      planilha: descreverLinha(linhas[loc.indice], guia),
      tentativa: tentativaDoItem(item) });
  }
  if (loc.indice < 0) {
    throw conflito("“" + item.historico + "” não está mais na planilha.", {
      planilha: "(o lançamento não está mais lá)", tentativa: tentativaDoItem(item)
    });
  }
  // Retry de edição já aplicada: a linha já está como o pedido queria.
  const atual = linhaNormalizada(linhas[loc.indice], cfg.nColunas);
  if (!item.forcar && item.novoHistorico &&
      celulaTexto(atual[1]) === celulaTexto(item.novoHistorico) &&
      centavos(valorLinhaFin(guia, atual)) === centavos(item.novoValor) &&
      (item.novoBanco === undefined ||
        bancoValido(atual[7]) === bancoValido(item.novoBanco)) &&
      (item.novaData === undefined ||
        datasIguaisTexto(atual[0], item.novaData))) {
    await limparDuplicadosMesmoId(guia, linhas, item, loc.indice);
    return true;
  }
  let reivindicada = null;
  if (!item.forcar) {
    conferirLinhaAtual(linhas[loc.indice], item, guia);
    reivindicada = await reivindicarLinha(guia, loc.indice, false, linhas[loc.indice], item);
    await conferirColadoAntesFinal(guia, loc.indice, false, reivindicada, item);
  }
  const base = reivindicada ? reivindicada.base
    : linhaNormalizada(linhas[loc.indice], cfg.nColunas);
  const novos = valoresEditadosFin(guia, base, item);
  if ((celulaTexto(novos[8]) || "Conta") === "Conta" && !bancoValido(novos[7])) {
    if (reivindicada) {
      try { await soltarReivindicacao(guia, loc.indice, reivindicada, item); }
      catch (e) { /* conflito abaixo é o que importa */ }
    }
    throw conflito("esta edição está sem banco. Escolha Itaú, Jota ou " +
      "Inter nos botões do conflito; nada foi gravado sem banco.", {
      planilha: descreverLinha(base, guia),
      tentativa: tentativaDoItem(item) + " · sem banco — conferir" });
  }
  await gravarLinhaFin(guia, loc.indice, novos);
  const depois = linhaNormalizada(await relerLinha(guia, loc.indice), cfg.nColunas);
  const confere = celulaTexto(depois[1]) === celulaTexto(novos[1]) &&
    centavos(valorLinhaFin(guia, depois)) === centavos(item.novoValor) &&
    celulaTexto(depois[cfg.colId]) === celulaTexto(novos[cfg.colId]);
  if (!confere) {
    throw conflito("a edição de “" + item.historico + "” não conferiu na releitura; " +
      "o que está na planilha ficou preservado para você conferir.", {
      planilha: descreverLinha(depois, guia), tentativa: tentativaDoItem(item)
    });
  }
  await limparDuplicadosMesmoId(guia, linhas, item, loc.indice);
  return true;
}
async function editarTransacao(item) {
  garantirOpId(item);
  const guia = guiaFinancas(item.guia);
  const linhas = await lerGuiaFin(guia);
  const ligada = pernaLigada(item);
  await editarLinhaFin(item, guia, linhas);
  if (ligada) {
    const linhasLigada = await lerGuiaFin(ligada.guia);
    const itemLigado = Object.assign({}, item, { guia: ligada.guia,
      obsOriginal: ligada.marcador, origem: ligada.origem,
      valor: (ligada.sinal || -1) * Math.abs(item.valor),
      novoValor: (ligada.sinal || -1) * Math.abs(item.novoValor),
      novoBanco: ligada.origem === "Conta" ? item.novoBanco : undefined,
      situacaoOriginal: item.situacaoOriginal || "Realizado",
      tipoCartao: ligada.guia === "CARTÃO DE CRÉDITO" ? "Pagamento" : "",
      tipoExtrato: "Pagamento" });
    await editarLinhaFin(itemLigado, ligada.guia, linhasLigada);
  }
}
async function restaurarTransacao(item) {
  // Só existia no modelo antigo (linha neutralizada). Na planilha nova
  // não há linha para reativar: preserva e pede decisão, sem apagar.
  throw conflito("este pedido é do modelo antigo da planilha e não tem " +
    "equivalente na nova. Nada foi alterado.", {
    planilha: "(planilha nova, sem linha antiga para reativar)",
    tentativa: "manter o que estava na planilha antiga"
  });
}
async function moverTransacao(item) {
  garantirOpId(item);
  const guia = guiaFinancas(item.guia);
  if (BANCOS.indexOf(item.destino) >= 0 && guia === "EXTRATO" &&
      (!item.origem || item.origem === "Conta")) {
    // Mover de banco: mesma linha, mesmo ID, só a coluna H muda.
    const linhasBanco = await lerGuiaFin(guia);
    const locBanco = localizarTransacao(linhasBanco, item);
    if (locBanco.indice < 0) {
      throw conflito("“" + item.historico + "” não está mais na planilha.", {
        planilha: "(o lançamento não está mais lá)", tentativa: tentativaDoItem(item) });
    }
    if (bancoValido((linhasBanco[locBanco.indice] || [])[7]) === item.destino) return;
    let reivindicadaBanco = null;
    if (!item.forcar) {
      conferirLinhaAtual(linhasBanco[locBanco.indice], item, guia);
      reivindicadaBanco = await reivindicarLinha(guia, locBanco.indice, false,
        linhasBanco[locBanco.indice], item);
      await conferirColadoAntesFinal(guia, locBanco.indice, false, reivindicadaBanco, item);
    }
    const baseBanco = reivindicadaBanco ? reivindicadaBanco.base
      : linhaNormalizada(linhasBanco[locBanco.indice], cfgFin(guia).nColunas);
    const novosBanco = baseBanco.slice(); novosBanco[7] = item.destino;
    novosBanco[4] = "";
    if (!celulaTexto(novosBanco[6])) novosBanco[6] = marcadorOp(item);
    await gravarLinhaFin(guia, locBanco.indice, novosBanco);
    const depoisBanco = await relerLinha(guia, locBanco.indice);
    if (bancoValido(depoisBanco[7]) !== item.destino) {
      throw conflito("a mudança de banco de “" + item.historico +
        "” não conferiu na releitura.", {
        planilha: descreverLinha(depoisBanco, guia), tentativa: tentativaDoItem(item) });
    }
    return;
  }
  // Mover não inventa data: destino nasce com a data original
  // (inclusive sem data).
  const dataMover = item.dataOriginal !== undefined && item.dataOriginal !== null
    ? item.dataOriginal : (item.data || "");
  if (item.destino === "cartao" && guia === "EXTRATO" && item.valor < 0) {
    await gravarCartao({ opId: item.opId, data: dataMover,
      historico: item.historico, tipoCartao: "Compra", situacao: "Realizado" },
      Math.abs(item.valor), "destino");
  } else if (item.destino === "extrato" &&
      ((guia === "CARTÃO DE CRÉDITO" && item.valor > 0) ||
       (guia === "EXTRATO" && item.origem === "Cartão" && item.valor < 0))) {
    await gravarExtrato({ opId: item.opId, data: dataMover,
      historico: item.historico, banco: item.bancoDestino || item.banco,
      situacao: "Realizado", origem: "Conta", tipoExtrato: "Compra" },
      -Math.abs(item.valor), "destino");
  } else {
    throw conflito("mover assim não tem equivalente na planilha nova. " +
      "Nada foi alterado.", {
      planilha: descreverLinha([item.dataOriginal, item.historico], guia),
      tentativa: tentativaDoItem(item)
    });
  }
  item._destinoGuia = item.destino === "cartao" ? "CARTÃO DE CRÉDITO" : "EXTRATO";
  item._destinoMarcador = marcadorOp(item, "destino");
  // Origem já fora + destino gravado uma vez = mover concluído (retry).
  // Se a origem mudou, excluirTransacao conflita e preserva; aí o
  // destino é desfeito para não contar duas vezes.
  try {
    await excluirTransacao(item);
  } catch (e) {
    if (e && e.conflito) {
      // Outro aparelho já moveu (origem fora): destino fica, sem desfazer.
      const linhasOrigem = await lerGuiaFin(guia).catch(() => []);
      const locOrigem = localizarTransacao(linhasOrigem,
        Object.assign({}, item, { guia: guia }));
      if (locOrigem.indice < 0) return;
      // Origem ainda como o pedido esperava: conflito transitório
      // (outro aparelho no meio). Não desfaz; o retry termina o mover.
      const linhaOrigem = linhasOrigem[locOrigem.indice] || [];
      if (celulaTexto(linhaOrigem[1]) === celulaTexto(item.historico) &&
          centavos(valorLinhaFin(guia, linhaOrigem)) === centavos(item.valor)) {
        throw e;
      }
      try {
        await excluirTransacao({ guia: item._destinoGuia, historico: item.historico,
          valor: item.destino === "cartao" ? Math.abs(item.valor) : -Math.abs(item.valor),
          obsOriginal: item._destinoMarcador, opId: item.opId + "-desfaz",
          id: item.opId + "-desfaz", tipo: "excluir-transacao",
          situacaoOriginal: "Realizado",
          tipoCartao: item.destino === "cartao" ? "Compra" : "" });
      } catch (e2) { /* conflito original é o que importa */ }
    }
    throw e;
  }
}
async function enviarContaPagarNova(item) {
  garantirOpId(item);
  await gravarExtrato({ opId: item.opId, data: item.data, banco: item.banco,
    historico: item.descricao, situacao: "Previsto", origem: "Conta" },
    -Math.abs(item.valor));
}
function identidadeConta(item) {
  const m = String(item.obsOriginal || "").match(/\[app:([^\]]+)\]/);
  if (m) return m[1];
  const base = [item.descricao || "", centavos(item.valor), item.vencimento || ""].join("|");
  let h = 0;
  for (let i = 0; i < base.length; i++) h = ((h * 31) + base.charCodeAt(i)) >>> 0;
  return "conta-" + h.toString(36);
}
async function baixarContaPagar(item) {
  return trocarSituacaoTransacao(Object.assign({}, item, {
    guia: "EXTRATO", banco: item.banco, historico: item.descricao, valor: -Math.abs(item.valor),
    dataOriginal: item.vencimento, novaSituacao: "Realizado",
    situacaoOriginal: "Previsto" }));
}
async function trocarSituacaoTransacao(item) {
  garantirOpId(item);
  const guia = guiaFinancas(item.guia);
  const cfg = cfgFin(guia);
  const novaSituacao = normalizarSituacao(item.novaSituacao);
  const linhas = await lerGuiaFin(guia);
  const loc = localizarTransacao(linhas, item);
  if (loc.indice < 0) {
    throw conflito("“" + item.historico + "” não está mais na planilha.", {
      planilha: "(o lançamento não está mais lá)", tentativa: tentativaDoItem(item)
    });
  }
  const linha = linhas[loc.indice] || [];
  const atualBruta = celulaTexto(linha[cfg.colSituacao]);
  const atual = normalizarSituacao(atualBruta);
  const dataAtual = celulaTexto(linha[0]);
  const querData = item.novaData !== undefined && item.novaData !== null;
  const dataOk = !querData || datasIguaisTexto(dataAtual, item.novaData) ||
    (!dataAtual && !item.novaData);
  if (atual === novaSituacao && atualBruta === novaSituacao && dataOk) {
    // já aplicado (retry): só garante a perna ligada abaixo
  } else {
    // Retry parcial (situação já trocada, data ainda não, ou o
    // contrário) não é conflito consigo mesmo.
    const parcial = (atual === novaSituacao) !== dataOk;
    if (!item.forcar && !parcial) conferirLinhaAtual(linha, item, guia);
    // v.145 caixa de seleção: mesma linha, sem duplicar. Ticar grava
    // Realizado + data de hoje; desticar grava Previsto + data em
    // branco. Banco/valor/descrição não são inventados nem mexidos.
    if (atualBruta !== novaSituacao) {
      const trocou = await trocarCelulaSe(guia, loc.indice, cfg.colSituacao,
        atualBruta, novaSituacao);
      if (!trocou) {
        const agora = await relerLinha(guia, loc.indice);
        if (situacaoLinhaFin(guia, agora) !== novaSituacao) {
          throw conflito("a situação mudou no instante da gravação; nada foi sobrescrito.", {
            planilha: descreverLinha(agora, guia), tentativa: tentativaDoItem(item)
          });
        }
      }
    }
    if (querData && !dataOk) {
      const trocouData = await trocarCelulaSe(guia, loc.indice, 0,
        dataAtual, item.novaData);
      if (!trocouData) {
        const agora = await relerLinha(guia, loc.indice);
        if (!datasIguaisTexto(celulaTexto(agora[0]), item.novaData) &&
            (celulaTexto(agora[0]) || item.novaData)) {
          throw conflito("a data mudou no instante da gravação; confira na planilha.", {
            planilha: descreverLinha(agora, guia), tentativa: tentativaDoItem(item)
          });
        }
      }
    }
  }
  // Perna ligada (fatura, cheque, Pix) acompanha a mesma marcação.
  if (!item._pernaLigada) {
    const ligada = pernaLigada(item);
    if (ligada) {
      await trocarSituacaoTransacao(Object.assign({}, item, {
        guia: ligada.guia, obsOriginal: ligada.marcador,
        origem: ligada.origem,
        valor: (ligada.sinal || -1) * Math.abs(item.valor),
        situacaoOriginal: item.situacaoOriginal || "",
        dataOriginal: item.dataOriginal || "",
        tipoCartao: "", tipoExtrato: "", _pernaLigada: true }));
    }
  }
}
async function editarContaPagar(item) {
  return editarTransacao({ guia: "EXTRATO", banco: item.banco, historico: item.descricao,
    valor: -Math.abs(item.valor), dataOriginal: item.vencimento,
    obsOriginal: item.obsOriginal, situacaoOriginal: "Previsto",
    novoHistorico: item.novaDescricao, novoValor: -Math.abs(item.novoValor),
    novoBanco: item.novoBanco !== undefined ? item.novoBanco : item.banco,
    novaData: item.novoVencimento, data: "", 
    opId: item.opId, id: item.id, forcar: item.forcar });
}
async function excluirContaPagar(item) {
  if (!item.forcar) {
    const linhas = await lerGuiaFin("EXTRATO");
    const loc = localizarTransacao(linhas, { guia: "EXTRATO", banco: item.banco,
      historico: item.descricao, valor: -Math.abs(item.valor),
      dataOriginal: item.vencimento, obsOriginal: item.obsOriginal });
    if (loc.indice >= 0 &&
        situacaoLinhaFin("EXTRATO", linhas[loc.indice]) === "Realizado") {
      throw conflito("a conta “" + item.descricao + "” já está paga (Realizado no extrato); " +
        "excluir a conta apagaria o débito do histórico.", {
        planilha: descreverLinha(linhas[loc.indice], "EXTRATO"),
        tentativa: tentativaDoItem(item)
      });
    }
  }
  return excluirTransacao({ guia: "EXTRATO", banco: item.banco, historico: item.descricao,
    valor: -Math.abs(item.valor), dataOriginal: item.vencimento,
    obsOriginal: item.obsOriginal, situacaoOriginal: "Previsto",
    opId: item.opId, id: item.id, forcar: item.forcar });
}
async function removerLinhaHistorica(item) {
  // Na planilha nova não existe linha Excluído/Substituído para remover.
  throw conflito("esta linha antiga é da planilha anterior; na nova não há " +
    "linha marcada para remover. Nada foi apagado na planilha nova.", {
    planilha: "(planilha nova)", tentativa: tentativaDoItem(item)
  });
}
/* Pendente antigo sem carimbo: converte só o que tem equivalente
   seguro na planilha nova; o resto vira conflito visível, preservado.
   "Aplicar o meu" num sem-equivalente descarta só o pedido antigo,
   sem mexer na planilha nova — a mensagem do conflito diz isso. */
/* Planilha em branco (decisão do Júlio 31/12 21h11, testar do zero):
   pendente antigo não ressuscita lançamento. Se o EXTRATO não tem
   nenhum lançamento e o pendente foi criado antes de o app ver o
   branco, ele vira conflito visível e preservado — "Manter a
   planilha" descarta só o pedido, "Aplicar o meu" grava. Lançamento
   criado depois da leitura em branco grava normalmente. */
let _emBrancoCache = null;
async function conferirPlanilhaEmBranco(item) {
  if (FIN_TIPOS_FILA.indexOf(item.tipo) < 0) return;
  if (item.forcar || item.financasEmBrancoAoCriar) return;
  if (_emBrancoCache === null) {
    const r = await lerPlanilha(FONTES.financas, faixaGuia("EXTRATO", "A:K"));
    const linhas = linhasExtratoParaLegadas(r.values || []);
    const temLancamento = linhas.slice(8).some(function (l) {
      return !linhaVaziaFin("EXTRATO", l);
    });
    const temAlgo = linhas.some(function (l) {
      return (l || []).some(function (c) { return celulaTexto(c); });
    });
    _emBrancoCache = !temLancamento && (temAlgo || linhas.length === 0);
  }
  if (_emBrancoCache) {
    item.conflitoEmBranco = true;
    throw conflito("a planilha de finanças está em branco e este " +
      "lançamento pendente é de antes; não lancei nada para não " +
      "ressuscitar lançamento antigo. O pedido ficou guardado: " +
      "“Manter a planilha” descarta só este pedido e mantém o branco; " +
      "“Aplicar o meu” lança este item na planilha em branco.", {
      planilha: "(planilha de finanças em branco, sem lançamento)",
      tentativa: (item.historico || item.descricao || item.tipo) +
        (item.valor ? " · " + reais(Math.abs(item.valor)) : "") });
  }
}
function prepararPendenteFinancas(item) {
  if (FIN_TIPOS_FILA.indexOf(item.tipo) < 0) return;
  const semEquivalente = function (motivo) {
    if (item.forcar) {
      const e = new Error("descartar-legado");
      e.descartarLegado = true;
      throw e;
    }
    throw conflito(motivo + " O pedido ficou guardado. " +
      "“Manter a planilha” descarta só este pedido; “Aplicar o meu” também " +
      "descarta só este pedido, sem mexer na planilha.", {
      planilha: "(estrutura atual, tudo no EXTRATO, sem equivalente para este pedido)",
      tentativa: (item.historico || item.descricao || item.tipo) +
        (item.valor ? " · " + reais(Math.abs(item.valor)) : "")
    });
  };
  const conferirBanco = function () {
    // Pendente sem banco (ou Santander, que não voltou): conflito
    // visível e preservado, com botões para escolher o banco.
    // Nunca grava sem banco e nunca descarta sozinho.
    if (bancoObrigatorioFaltando(item)) {
      throw conflito("este lançamento pendente está sem banco válido " +
        "(Itaú, Jota ou Inter). Escolha o banco nos botões do conflito; " +
        "nada foi gravado sem banco e o lançamento ficou preservado.", {
        planilha: "(EXTRATO, coluna BANCO)",
        tentativa: (item.historico || item.descricao || item.tipo) +
          (item.valor ? " · " + reais(Math.abs(item.valor)) : "") +
          " · sem banco — conferir" });
    }
  };
  const conferirGuiaCheque = function () {
    if (item.guia === "CHEQUE ESP") {
      semEquivalente("este pedido é da guia CHEQUE ESP, que foi " +
        "eliminada; o cheque agora é origem Cheque especial no EXTRATO.");
    }
    // Cheque Previsto cabe no EXTRATO (situação Previsto).
    delete item._resumoAnterior; delete item._resumoNovo;
  };
  if (item.planilhaFinancas && item.layoutFinancas) {
    if (item.planilhaFinancas === FONTES.financas &&
        (item.layoutFinancas === FIN_LAYOUT_ANTERIOR ||
         item.layoutFinancas === FIN_LAYOUT_ANTERIOR2 ||
         item.layoutFinancas === FIN_LAYOUT_ANTERIOR3)) {
      // Pendente da v.136/v.137/v.138, mesma planilha: converte
      // para tudo no EXTRATO sem inventar banco/data. Item de
      // cartão/cheque/limite passa a gravar na origem certa; se uma
      // tentativa antiga já gravou na guia legada, ela fica lá sem
      // contar no RESUMO e o retry grava uma vez no EXTRATO.
      conferirGuiaCheque();
      conferirBanco();
      item.layoutFinancas = FIN_LAYOUT;
      item.convertidoDeLegado = true;
      salvar();
      return;
    }
    if (item.planilhaFinancas !== FONTES.financas ||
        item.layoutFinancas !== FIN_LAYOUT) {
      throw conflito("este pendente é de outra planilha/layout de finanças; " +
        "não gravei na planilha atual. Nada foi apagado.", {
        planilha: "(estrutura atual, tudo no EXTRATO)",
        tentativa: item.historico || item.descricao || item.tipo
      });
    }
    if (["restaurar-transacao", "remover-linha-historica",
         "parcelamento-novo"].indexOf(item.tipo) >= 0) {
      semEquivalente("este pedido não tem equivalente na estrutura atual.");
    }
    conferirGuiaCheque();
    conferirBanco();
    return;
  }
  const temId = /\[app:[^\]]+\]/.test(String(item.obsOriginal || ""));
  conferirGuiaCheque();
  switch (item.tipo) {
    case "financa":
    case "conta-pagar-nova":
    case "pagamento-fatura":
    case "cheque":
      break; // equivalente direto; banco conferido abaixo
    case "transferencia":
      break;
    case "cartao":
      if ((item.valor || 0) < 0 && !item.tipoCartao) {
        semEquivalente("pagamento/estorno antigo do cartão não diz se foi " +
          "pagamento de fatura ou estorno, e são coisas diferentes.");
      }
      item.tipoCartao = item.tipoCartao || "Compra";
      item.situacao = item.situacao || "Realizado";
      break;
    case "situacao-transacao":
    case "excluir-transacao":
    case "editar-transacao":
    case "conta-pagar-baixa":
    case "conta-pagar-editar":
    case "conta-pagar-excluir":
      if (!temId) {
        semEquivalente("este pedido antigo não tem o identificador do " +
          "lançamento, então não dá para achar a linha certa com segurança.");
      }
      item.guia = guiaFinancas(item.guia);
      break;
    case "mover-transacao":
      if (!temId || (item.destino !== "cartao" && item.destino !== "extrato" &&
          BANCOS.indexOf(item.destino) < 0)) {
        semEquivalente("mover assim não tem equivalente na estrutura atual.");
      }
      item.guia = guiaFinancas(item.guia);
      break;
    case "limite-cartao":
    case "limite-cheque":
      break; // tratado na escrita, com conferência do valor anterior
    default:
      semEquivalente("este pedido antigo não tem equivalente na estrutura atual.");
  }
  conferirBanco();
  item.planilhaFinancas = FONTES.financas;
  item.layoutFinancas = FIN_LAYOUT;
  item.convertidoDeLegado = true;
  delete item.legadoSemCarimbo;
  salvar();
}

// --- v.116: postagens e notas com a mesma proteção das finanças ---
// POSTAGENS (planilha): só trocas condicionais de célula. Se status/data/
// hora mudaram na planilha depois do pedido (item.anterior) ou no trânsito
// da gravação, nada é sobrescrito: conflito para o Júlio decidir.
async function enviarPostagem(item) {
  if (item.tipo === "postagem-mover") {
    // 1) Destino primeiro (acréscimo, nunca sobrescreve); retry reconhece
    //    o título e não duplica.
    const rp2 = await lerPlanilha(FONTES.postagens, "PROG. POST.!C:G");
    const jaExiste = (rp2.values || []).some(function (l) {
      return (l[1] || "").trim() === item.titulo;
    });
    if (!jaExiste) {
      await acrescentarLinha(FONTES.postagens, "PROG. POST.!C:G",
        [item.disciplina || "", item.titulo, item.dataTexto || "", item.status, item.hora || ""]);
    }
    // 2) Só depois limpa a caixa, com troca condicional: se a célula do
    //    tema mudou no trânsito, o conteúdo novo fica preservado.
    const rc = await lerPlanilha(FONTES.postagens, "CAIXA ENTRADA!C:C");
    const linhasC = rc.values || [];
    for (let i = 0; i < linhasC.length; i++) {
      const celula = celulaTexto((linhasC[i] || [])[0]);
      if (celula === item.titulo) {
        if (item.forcar) {
          await gravarCelula(FONTES.postagens, "CAIXA ENTRADA!C" + (i + 1), "");
        } else {
          const trocou = await trocarCelulaSeEm(FONTES.postagens, "CAIXA ENTRADA", i, 2, celula, "");
          if (!trocou) {
            const agora = await lerPlanilha(FONTES.postagens, "CAIXA ENTRADA!C" + (i + 1) + ":C" + (i + 1));
            const conteudo = celulaTexto(((agora.values || [])[0] || [])[0]);
            if (conteudo) throw conflito("a caixa de entrada mudou na planilha durante a mudança de “" +
              item.titulo + "”; o tema já está em postagens e nada foi apagado da caixa.", {
              planilha: "caixa: " + conteudo, tentativa: "mover “" + item.titulo + "” para postagens"
            });
          }
        }
      }
    }
    return;
  }
  // postagem-status
  const rp = await lerPlanilha(FONTES.postagens, "PROG. POST.!C:G");
  const linhasP = rp.values || [];
  let indice = -1;
  for (let i = 0; i < linhasP.length; i++) {
    if (celulaTexto((linhasP[i] || [])[1]) === item.titulo) { indice = i; break; }
  }
  if (indice < 0) throw new Error("Tema não encontrado na planilha: " + item.titulo);
  const linha = linhasP[indice] || [];
  // Campos: [coluna na planilha, valor atual, valor pedido, valor anterior, nome]
  const campos = [
    [5, celulaTexto(linha[3]), item.status,
     item.anterior ? celulaTexto(item.anterior.status) : null, "status"],
    [4, celulaTexto(linha[2]), item.dataTexto || "",
     item.anterior ? celulaTexto(item.anterior.dataTexto) : null, "data"],
    [6, celulaTexto(linha[4]), item.hora || "",
     item.anterior ? celulaTexto(item.anterior.hora) : null, "hora"]
  ].filter(function (c) { return c[2] !== ""; }); // campo vazio no pedido = não mexer
  const descrever = function (vals) {
    return "“" + item.titulo + "” · " + vals.filter(Boolean).join(" · ");
  };
  if (!item.forcar) {
    for (const c of campos) {
      if (c[3] !== null && c[1] !== c[3] && c[1] !== c[2]) {
        throw conflito("“" + item.titulo + "” mudou na planilha depois do seu pedido (" + c[4] + ").", {
          planilha: descrever([celulaTexto(linha[3]), celulaTexto(linha[2]), celulaTexto(linha[4])]),
          tentativa: descrever([item.status, item.dataTexto, item.hora])
        });
      }
    }
  }
  for (const c of campos) {
    if (c[1] === c[2]) continue; // já está como pedido (outro aparelho fez igual)
    if (item.forcar) {
      const letra = "ABCDEFG"[c[0]];
      await gravarCelula(FONTES.postagens, "PROG. POST.!" + letra + (indice + 1), c[2]);
      continue;
    }
    const trocou = await trocarCelulaSeEm(FONTES.postagens, "PROG. POST.", indice, c[0], c[1], c[2]);
    if (!trocou) {
      const agora = await lerPlanilha(FONTES.postagens, "PROG. POST.!C" + (indice + 1) + ":G" + (indice + 1));
      const l2 = ((agora.values || [])[0]) || [];
      const atualCampo = celulaTexto(l2[c[0] - 2]);
      if (atualCampo !== c[2]) {
        throw conflito("“" + item.titulo + "” mudou na planilha no instante da gravação (" + c[4] + "); " +
          "o que está lá ficou preservado.", {
          planilha: descrever([celulaTexto(l2[3]), celulaTexto(l2[2]), celulaTexto(l2[4])]),
          tentativa: descrever([item.status, item.dataTexto, item.hora])
        });
      }
    }
  }
}
// Notas (Google Docs): acrescentar no FIM do documento sem depender de
// índice (endOfSegmentLocation), então edição simultânea não faz a nota
// cair no meio do texto; e bloco já presente não duplica na nova tentativa.
const DOC_NOTAS_ID = "1md_DhQ_k_tCtYgsvn9t_1S8uf5IKibJz-Z-WfOISes0";
const DOC_SOLICITACOES_ID = "1xJkUr5XcSutZqumG8QF_0UaIVbmNYb6X6_6zU1ObU54";
const DOC_REGISTRO_ESCRITO_ID = "1ZRQ8LzS1AT8_JoUzgxliTzgC1UuaIAv2lz7EQiluYSY"; // v.177, pasta ADM
function textoDoDoc(doc) {
  let texto = "";
  ((doc && doc.body && doc.body.content) || []).forEach(function (bloco) {
    ((bloco.paragraph && bloco.paragraph.elements) || []).forEach(function (el) {
      if (el.textRun && el.textRun.content) texto += el.textRun.content;
    });
  });
  return texto;
}
/* v.174: índice das solicitações. O título de cada solicitação
   (1D-, 2R-, 3S-, próxima 4 com a letra do tipo) vira link no menu
   lateral do app e no Índice rápido do documento. Título novo
   colocado no documento entra nos dois na sincronização, sem
   duplicar; título renomeado atualiza o nome no índice; link de
   solicitação que saiu do documento sai só do índice. Os títulos
   em HEADING_2 também alimentam o índice lateral nativo do Google
   Docs. Nada do texto das solicitações é apagado aqui. */
function tituloSolicitacao(texto) {
  return /^\d+[A-Z]\s*-\s*\S/.test(String(texto || "").trim());
}
function rotuloIndiceSolicitacao(titulo) {
  const limpo = String(titulo || "").trim().replace(/\s+/g, " ");
  const partes = limpo.split(/\s+-\s+/);
  return partes.length > 1 ? partes.slice(0, 2).join(" - ") : limpo;
}
function paragrafosDocSolicitacoes(doc) {
  return ((doc && doc.body && doc.body.content) || [])
    .filter(function (bloco) { return bloco && bloco.paragraph; })
    .map(function (bloco) {
      const par = bloco.paragraph;
      const bruto = ((par.elements || []).map(function (el) {
        return (el.textRun && el.textRun.content) || "";
      }).join(""));
      const links = [];
      (par.elements || []).forEach(function (el) {
        const link = el.textRun && el.textRun.textStyle &&
          el.textRun.textStyle.link;
        if (link && link.headingId) links.push(link.headingId);
      });
      return {
        inicio: bloco.startIndex || 0,
        fim: bloco.endIndex || 0,
        bruto: bruto,
        texto: bruto.trim(),
        estilo: (par.paragraphStyle || {}).namedStyleType || "",
        headingId: (par.paragraphStyle || {}).headingId || "",
        links: links
      };
    });
}
function pedidosPromoverTitulosSolicitacoes(doc) {
  return paragrafosDocSolicitacoes(doc)
    .filter(function (par) {
      return tituloSolicitacao(par.texto) && par.estilo !== "HEADING_2" &&
        par.fim - par.inicio > 1;
    })
    .map(function (par) {
      return { updateParagraphStyle: {
        range: { startIndex: par.inicio, endIndex: par.fim - 1 },
        paragraphStyle: { namedStyleType: "HEADING_2" },
        fields: "namedStyleType"
      } };
    });
}
function estiloLinkIndiceSolicitacao(inicio, fim, headingId) {
  return { updateTextStyle: {
    range: { startIndex: inicio, endIndex: fim },
    textStyle: {
      link: { headingId: headingId },
      underline: true,
      foregroundColor: { color: { rgbColor: {
        red: 0.07, green: 0.36, blue: 0.85 } } }
    },
    fields: "link,underline,foregroundColor"
  } };
}
function pedidosIndiceSolicitacoesDoc(doc) {
  const paras = paragrafosDocSolicitacoes(doc);
  const titulos = paras.filter(function (par) {
    return par.estilo === "HEADING_2" && par.headingId &&
      tituloSolicitacao(par.texto);
  });
  if (!titulos.length) return [];
  const porId = {};
  titulos.forEach(function (par) { porId[par.headingId] = par; });
  const ops = [];
  const indiceTitulo = paras.findIndex(function (par) {
    return par.texto === "Índice rápido";
  });
  const itens = [];
  if (indiceTitulo >= 0) {
    for (let i = indiceTitulo + 1; i < paras.length; i++) {
      if (!/^•\s*/.test(paras[i].texto)) break;
      itens.push(paras[i]);
    }
  }
  const idsNoIndice = {};
  itens.forEach(function (item) {
    const headingId = item.links[0] || "";
    if (!headingId) return; // item manual do Júlio fica como está
    if (!porId[headingId] || idsNoIndice[headingId]) {
      ops.push({ pos: item.inicio, pedidos: [{ deleteContentRange: {
        range: { startIndex: item.inicio, endIndex: item.fim } } }] });
      return;
    }
    idsNoIndice[headingId] = true;
    const rotulo = rotuloIndiceSolicitacao(porId[headingId].texto);
    const atual = item.texto.replace(/^•\s*/, "");
    const atualLimpo = atual.replace(/\s+/g, " ");
    /* Nome já encurtado à mão no índice fica como está; só atualiza
       quando o título mudou de verdade. */
    if (atualLimpo !== rotulo && rotulo.indexOf(atualLimpo) !== 0 &&
        atualLimpo.indexOf(rotulo) !== 0) {
      const inicioRotulo = item.inicio + item.bruto.indexOf(atual);
      ops.push({ pos: inicioRotulo, pedidos: [
        { deleteContentRange: { range: {
          startIndex: inicioRotulo, endIndex: inicioRotulo + atual.length } } },
        { insertText: { location: { index: inicioRotulo }, text: rotulo } },
        estiloLinkIndiceSolicitacao(inicioRotulo,
          inicioRotulo + rotulo.length, headingId)
      ] });
    }
  });
  const faltando = titulos.filter(function (par) {
    return !idsNoIndice[par.headingId];
  });
  if (faltando.length) {
    let pos, texto;
    if (indiceTitulo >= 0) {
      pos = itens.length ? itens[itens.length - 1].fim
        : paras[indiceTitulo].fim;
      texto = faltando.map(function (par) {
        return "• " + rotuloIndiceSolicitacao(par.texto) + "\n";
      }).join("");
    } else {
      pos = paras.length && !tituloSolicitacao(paras[0].texto)
        ? paras[0].fim : 1;
      texto = "Índice rápido\n" + faltando.map(function (par) {
        return "• " + rotuloIndiceSolicitacao(par.texto) + "\n";
      }).join("") + "\n";
    }
    const pedidos = [{ insertText: {
      location: { index: pos }, text: texto } }];
    if (indiceTitulo < 0) {
      pedidos.push({ updateTextStyle: {
        range: { startIndex: pos, endIndex: pos + "Índice rápido".length },
        textStyle: { bold: true }, fields: "bold" } });
    }
    let cursor = pos + (indiceTitulo < 0 ? "Índice rápido\n".length : 0);
    faltando.forEach(function (par) {
      const rotulo = rotuloIndiceSolicitacao(par.texto);
      pedidos.push(estiloLinkIndiceSolicitacao(
        cursor + 2, cursor + 2 + rotulo.length, par.headingId));
      cursor += ("• " + rotulo + "\n").length;
    });
    ops.push({ pos: pos, pedidos: pedidos });
  }
  ops.sort(function (a, b) { return b.pos - a.pos; });
  return ops.reduce(function (todos, op) {
    return todos.concat(op.pedidos);
  }, []);
}
async function gravarPedidosDocSolicitacoes(doc, pedidos) {
  const corpo = { requests: pedidos };
  if (doc && doc.revisionId) {
    corpo.writeControl = { requiredRevisionId: doc.revisionId };
  }
  await chamarGoogle("https://docs.googleapis.com/v1/documents/" +
    DOC_SOLICITACOES_ID + ":batchUpdate", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(corpo)
    });
}
async function sincronizarIndiceSolicitacoesDoc() {
  let doc = null;
  try {
    doc = await chamarGoogle("https://docs.googleapis.com/v1/documents/" +
      DOC_SOLICITACOES_ID, {});
    const promover = pedidosPromoverTitulosSolicitacoes(doc);
    if (promover.length) {
      await gravarPedidosDocSolicitacoes(doc, promover);
      doc = await chamarGoogle("https://docs.googleapis.com/v1/documents/" +
        DOC_SOLICITACOES_ID, {});
    }
    const pedidos = pedidosIndiceSolicitacoesDoc(doc);
    if (pedidos.length) {
      await gravarPedidosDocSolicitacoes(doc, pedidos);
      doc = await chamarGoogle("https://docs.googleapis.com/v1/documents/" +
        DOC_SOLICITACOES_ID, {});
    }
    estado.solicitacoesDoc = textoDoDoc(doc).trim();
    return doc;
  } catch (e) {
    if (doc) estado.solicitacoesDoc = textoDoDoc(doc).trim();
    throw e;
  }
}

/* v.177/v.179/v.187: Diário de sintomas em Docs, igual Minhas
   solicitações: Índice rápido mantido no documento, título de
   cada data em HEADING_2 (alimenta índice lateral nativo do
   Docs), mão dupla. Planilha Diário continua principal das
   doses; documento é o registro textual para abrir e mostrar.
   Data nova entra no índice do app e no Índice rápido. */
function tituloRegistroEscrito(texto) {
  return /^\d{1,2}\/\d{1,2}\/\d{4}$/.test(String(texto || "").trim());
}
/* v.192: assinatura do registro pelo app pequena e discreta no
   documento Diário de sintomas: 8 pt em cinza, sem competir com
   o relato, mas com data, hora e código legíveis. A regra roda
   na sincronização, então registro novo, alteração e edição
   mantêm a assinatura assim, sem duplicar nada. */
function estiloMarcaRegistroApp(inicio, fim) {
  return { updateTextStyle: {
    range: { startIndex: inicio, endIndex: fim },
    textStyle: {
      fontSize: { magnitude: 8, unit: "PT" },
      foregroundColor: { color: { rgbColor: {
        red: 0.42, green: 0.45, blue: 0.50 } } }
    },
    fields: "fontSize,foregroundColor"
  } };
}
function pedidosEstiloMarcasRegistro(doc) {
  const pedidos = [];
  ((doc && doc.body && doc.body.content) || []).forEach(function (bloco) {
    const par = bloco && bloco.paragraph;
    if (!par) return;
    const bruto = ((par.elements || []).map(function (el) {
      return (el.textRun && el.textRun.content) || "";
    }).join(""));
    const texto = bruto.trim();
    if (!/^\[\d{2}:\d{2} - \d{2}\/\d{2}\/\d{4} - registro pelo app: [^\]]+\]$/.test(texto)) return;
    const inicio = (bloco.startIndex || 0) + bruto.indexOf(texto);
    const fim = inicio + texto.length;
    const jaDiscreta = (par.elements || []).filter(function (el) {
      return el.textRun && el.endIndex > inicio && el.startIndex < fim;
    }).every(function (el) {
      const estilo = (el.textRun && el.textRun.textStyle) || {};
      const cor = (((estilo.foregroundColor || {}).color || {}).rgbColor) || {};
      return estilo.fontSize && estilo.fontSize.magnitude === 8 &&
        Math.abs((cor.red || 0) - 0.42) < 0.03 &&
        Math.abs((cor.green || 0) - 0.45) < 0.03 &&
        Math.abs((cor.blue || 0) - 0.50) < 0.03;
    });
    if (!jaDiscreta) pedidos.push(estiloMarcaRegistroApp(inicio, fim));
  });
  return pedidos;
}
/* v.177: índice só dos últimos 4 meses; registro antigo continua
   guardado no documento como prontuário, fora do índice. */
function dataRegistroIndiceRecente(texto, hoje) {
  const m = String(texto || "").trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!m) return false;
  const data = new Date(+m[3], +m[2] - 1, +m[1]);
  const agora = hoje || new Date();
  const corte = new Date(agora.getFullYear(), agora.getMonth() - 3, 1);
  return data >= corte;
}
function pedidosPromoverTitulosRegistro(doc) {
  return paragrafosDocSolicitacoes(doc)
    .filter(function (par) {
      return tituloRegistroEscrito(par.texto) && par.estilo !== "HEADING_2" &&
        par.fim - par.inicio > 1;
    })
    .map(function (par) {
      return { updateParagraphStyle: {
        range: { startIndex: par.inicio, endIndex: par.fim - 1 },
        paragraphStyle: { namedStyleType: "HEADING_2" },
        fields: "namedStyleType"
      } };
    });
}
function pedidosIndiceRegistroDoc(doc) {
  /* v.179: Júlio mandou manter o Índice rápido do Diário
     de sintomas. Sincronização cria/restaura e atualiza o bloco,
     só com datas dos últimos 4 meses, clicáveis para o título
     da data. Registro antigo continua guardado fora do índice;
     nenhum registro é apagado aqui. */
  const paras = paragrafosDocSolicitacoes(doc);
  const titulos = paras.filter(function (par) {
    return par.estilo === "HEADING_2" && par.headingId &&
      tituloRegistroEscrito(par.texto) &&
      dataRegistroIndiceRecente(par.texto);
  });
  if (!titulos.length) return [];
  const porId = {}, porData = {};
  titulos.forEach(function (par) {
    porId[par.headingId] = par;
    porData[par.texto] = par;
  });
  const ops = [];
  const indiceTitulo = paras.findIndex(function (par) {
    return par.texto === "Índice rápido";
  });
  const itens = [];
  if (indiceTitulo >= 0) {
    for (let i = indiceTitulo + 1; i < paras.length; i++) {
      if (!/^•\s*/.test(paras[i].texto)) break;
      itens.push(paras[i]);
    }
  }
  const idsNoIndice = {};
  itens.forEach(function (item) {
    const rotulo = item.texto.replace(/^•\s*/, "").trim();
    const alvo = porId[item.links[0] || ""] || porData[rotulo];
    if (!alvo) {
      /* Data fora dos últimos 4 meses ou sem título: sai só do
         índice; o registro continua no documento. Item que não
         é data fica como Júlio deixou. */
      if (tituloRegistroEscrito(rotulo)) {
        ops.push({ pos: item.inicio, pedidos: [{ deleteContentRange: {
          range: { startIndex: item.inicio, endIndex: item.fim } } }] });
      }
      return;
    }
    if (idsNoIndice[alvo.headingId]) {
      ops.push({ pos: item.inicio, pedidos: [{ deleteContentRange: {
        range: { startIndex: item.inicio, endIndex: item.fim } } }] });
      return;
    }
    idsNoIndice[alvo.headingId] = true;
    if (rotulo !== alvo.texto) {
      const inicioRotulo = item.inicio + item.bruto.indexOf(rotulo);
      ops.push({ pos: inicioRotulo, pedidos: [
        { deleteContentRange: { range: {
          startIndex: inicioRotulo, endIndex: inicioRotulo + rotulo.length } } },
        { insertText: { location: { index: inicioRotulo }, text: alvo.texto } },
        estiloLinkIndiceSolicitacao(inicioRotulo,
          inicioRotulo + alvo.texto.length, alvo.headingId)
      ] });
    } else if (item.links[0] !== alvo.headingId) {
      const inicioRotulo = item.inicio + item.bruto.indexOf(rotulo);
      ops.push({ pos: inicioRotulo, pedidos: [
        estiloLinkIndiceSolicitacao(inicioRotulo,
          inicioRotulo + rotulo.length, alvo.headingId)
      ] });
    }
  });
  const faltando = titulos.filter(function (par) {
    return !idsNoIndice[par.headingId];
  });
  if (faltando.length) {
    let pos, texto;
    if (indiceTitulo >= 0) {
      pos = itens.length ? itens[itens.length - 1].fim
        : paras[indiceTitulo].fim;
      texto = faltando.map(function (par) {
        return "• " + par.texto + "\n";
      }).join("");
    } else {
      pos = paras.length && !tituloRegistroEscrito(paras[0].texto)
        ? paras[0].fim : 1;
      texto = "Índice rápido\n" + faltando.map(function (par) {
        return "• " + par.texto + "\n";
      }).join("") + "\n";
    }
    const pedidos = [{ insertText: {
      location: { index: pos }, text: texto } }];
    if (indiceTitulo < 0) {
      pedidos.push({ updateTextStyle: {
        range: { startIndex: pos, endIndex: pos + "Índice rápido".length },
        textStyle: { bold: true }, fields: "bold" } });
    }
    let cursor = pos + (indiceTitulo < 0 ? "Índice rápido\n".length : 0);
    faltando.forEach(function (par) {
      pedidos.push(estiloLinkIndiceSolicitacao(
        cursor + 2, cursor + 2 + par.texto.length, par.headingId));
      cursor += ("• " + par.texto + "\n").length;
    });
    ops.push({ pos: pos, pedidos: pedidos });
  }
  ops.sort(function (a, b) { return b.pos - a.pos; });
  return ops.reduce(function (todos, op) {
    return todos.concat(op.pedidos);
  }, []);
}
async function gravarPedidosDocRegistro(doc, pedidos) {
  const corpo = { requests: pedidos };
  if (doc && doc.revisionId) {
    corpo.writeControl = { requiredRevisionId: doc.revisionId };
  }
  await chamarGoogle("https://docs.googleapis.com/v1/documents/" +
    DOC_REGISTRO_ESCRITO_ID + ":batchUpdate", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(corpo)
    });
}
async function sincronizarIndiceRegistroDoc() {
  let doc = null;
  try {
    doc = await chamarGoogle("https://docs.googleapis.com/v1/documents/" +
      DOC_REGISTRO_ESCRITO_ID, {});
    const promover = pedidosPromoverTitulosRegistro(doc);
    if (promover.length) {
      await gravarPedidosDocRegistro(doc, promover);
      doc = await chamarGoogle("https://docs.googleapis.com/v1/documents/" +
        DOC_REGISTRO_ESCRITO_ID, {});
    }
    const pedidos = pedidosIndiceRegistroDoc(doc);
    if (pedidos.length) {
      await gravarPedidosDocRegistro(doc, pedidos);
      doc = await chamarGoogle("https://docs.googleapis.com/v1/documents/" +
        DOC_REGISTRO_ESCRITO_ID, {});
    }
    /* v.192: assinatura pelo app pequena e discreta, inclusive
       nas que já estavam no documento. Só formatação: nenhum
       relato é reescrito e nada é apagado. */
    const estiloMarcas = pedidosEstiloMarcasRegistro(doc);
    if (estiloMarcas.length) {
      await gravarPedidosDocRegistro(doc, estiloMarcas);
      doc = await chamarGoogle("https://docs.googleapis.com/v1/documents/" +
        DOC_REGISTRO_ESCRITO_ID, {});
    }
    estado.registroEscritoDoc = textoDoDoc(doc).trim();
    return doc;
  } catch (e) {
    if (doc) estado.registroEscritoDoc = textoDoDoc(doc).trim();
    throw e;
  }
}
function blocoAlteracaoRegistro(item) {
  return "\nAlteração em " + dataBR(item.data) + " às " + item.hora +
    " (pelo app Meu dia)" + (item.titulo ? " — " + item.titulo : "") +
    ":\n" + item.texto + "\n" + marcaRegistroApp(item) + "\n";
}
function posicaoAlteracaoRegistro(doc, item) {
  if (!item.titulo) return null;
  const conteudo = (doc && doc.body && doc.body.content) || [];
  let achou = false;
  for (const bloco of conteudo) {
    const par = bloco.paragraph;
    if (!par || !par.paragraphStyle ||
        par.paragraphStyle.namedStyleType !== "HEADING_2") continue;
    const titulo = ((par.elements || []).map(function (el) {
      return (el.textRun && el.textRun.content) || "";
    }).join("")).trim();
    if (achou) return bloco.startIndex;
    if (titulo === String(item.titulo).trim()) achou = true;
  }
  return null;
}
async function enviarAlteracaoRegistro(item) {
  const bloco = blocoAlteracaoRegistro(item);
  const doc = await chamarGoogle("https://docs.googleapis.com/v1/documents/" + DOC_REGISTRO_ESCRITO_ID, {});
  if (textoDoDoc(doc).indexOf(bloco.trim()) < 0) {
    const posicao = posicaoAlteracaoRegistro(doc, item);
    const inserir = posicao === null
      ? { endOfSegmentLocation: { segmentId: "" }, text: bloco }
      : { location: { index: posicao }, text: bloco + "\n" };
    await chamarGoogle("https://docs.googleapis.com/v1/documents/" + DOC_REGISTRO_ESCRITO_ID + ":batchUpdate", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ requests: [{ insertText: inserir }] })
    });
    const depois = await chamarGoogle("https://docs.googleapis.com/v1/documents/" + DOC_REGISTRO_ESCRITO_ID, {});
    if (textoDoDoc(depois).indexOf(bloco.trim()) < 0) {
      throw new Error("A alteração não conferiu no documento Diário de sintomas; ficou pendente para nova tentativa segura.");
    }
    estado.registroEscritoDoc = textoDoDoc(depois).trim();
  } else {
    estado.registroEscritoDoc = textoDoDoc(doc).trim();
  }
  /* v.192: a assinatura da alteração também fica pequena. */
  await sincronizarIndiceRegistroDoc();
}
/* Ciclo fechado: data nova entra no documento como título HEADING_2
   com o texto fiel e no Índice rápido mantido. Já presente, não duplica. */
async function enviarRegistroEscritoDoc(dataTexto, textoResumo) {
  if (!dataTexto || !textoResumo) return;
  const doc = await chamarGoogle("https://docs.googleapis.com/v1/documents/" + DOC_REGISTRO_ESCRITO_ID, {});
  const textoDoc = textoDoDoc(doc);
  const paras = paragrafosDocSolicitacoes(doc);
  const titulo = paras.find(function (par) { return par.texto === dataTexto; });
  const bloco = textoResumo.trim() + "\n";
  if (!titulo) {
    /* v.191: data nova é o único título (HEADING_2, entra no
       índice); o registro entra como parágrafo normal abaixo. */
    const texto = "\n" + dataTexto + "\n" + bloco;
    await chamarGoogle("https://docs.googleapis.com/v1/documents/" + DOC_REGISTRO_ESCRITO_ID + ":batchUpdate", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ requests: [{ insertText: {
        endOfSegmentLocation: { segmentId: "" }, text: texto } }] })
    });
  } else if (textoDoc.indexOf(textoResumo.trim()) < 0) {
    /* v.191: registro novo entra ABAIXO dos que já estão no dia,
       um parágrafo depois do outro, com linha em branco entre
       um registro e outro, sem título próprio (título só a data,
       senão o registro constaria no índice). */
    const indiceTitulo = paras.indexOf(titulo);
    let fimSecao = paras.length;
    for (let i = indiceTitulo + 1; i < paras.length; i++) {
      if (paras[i].estilo === "HEADING_2" && tituloRegistroEscrito(paras[i].texto)) { fimSecao = i; break; }
    }
    const daSecao = paras.slice(indiceTitulo + 1, fimSecao);
    const ultimoComTexto = daSecao.filter(function (par) { return par.texto; }).pop();
    let posicao, texto;
    if (!ultimoComTexto) {
      posicao = titulo.fim; texto = bloco;
    } else {
      posicao = ultimoComTexto.fim; texto = "\n" + bloco;
    }
    const pedidos = [{ insertText: { location: { index: posicao }, text: texto } },
      { updateParagraphStyle: {
        range: { startIndex: posicao, endIndex: posicao + texto.length - 1 },
        paragraphStyle: { namedStyleType: "NORMAL_TEXT" },
        fields: "namedStyleType" } }];
    await chamarGoogle("https://docs.googleapis.com/v1/documents/" + DOC_REGISTRO_ESCRITO_ID + ":batchUpdate", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ requests: pedidos })
    });
  }
  await sincronizarIndiceRegistroDoc();
}
/* v.191: alterar um registro já feito pelo app. A marca
   [hora - data - registro pelo app: código] fica no fim do
   relato; só o texto do relato muda, no documento e na
   planilha Controle de medicação, sem duplicar. */
async function enviarEdicaoRegistro(item) {
  const doc = await chamarGoogle("https://docs.googleapis.com/v1/documents/" + DOC_REGISTRO_ESCRITO_ID, {});
  const paras = paragrafosDocSolicitacoes(doc);
  let inicio = -1, fim = -1;
  if (item.codigo) {
    const indiceMarca = paras.findIndex(function (par) {
      return par.texto.indexOf("registro pelo app: " + item.codigo) >= 0;
    });
    if (indiceMarca >= 0) {
      fim = paras[indiceMarca].inicio;
      inicio = fim;
      for (let i = indiceMarca - 1; i >= 0; i--) {
        if (!paras[i].texto || paras[i].estilo === "HEADING_2" ||
            /registro pelo app:/.test(paras[i].texto)) break;
        inicio = paras[i].inicio;
      }
    }
  }
  if (inicio < 0 && item.textoAntigo) {
    const par = paras.find(function (p) { return p.texto === String(item.textoAntigo).trim(); });
    if (par) { inicio = par.inicio; fim = par.fim; }
  }
  if (inicio >= 0) {
    const atual = textoDoDoc(doc).slice(inicio, fim).trim();
    if (atual !== String(item.textoNovo || "").trim()) {
      const texto = String(item.textoNovo || "").trim() + "\n";
      await chamarGoogle("https://docs.googleapis.com/v1/documents/" + DOC_REGISTRO_ESCRITO_ID + ":batchUpdate", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requests: [
          { deleteContentRange: { range: { startIndex: inicio, endIndex: fim } } },
          { insertText: { location: { index: inicio }, text: texto } },
          { updateParagraphStyle: {
            range: { startIndex: inicio, endIndex: inicio + texto.length - 1 },
            paragraphStyle: { namedStyleType: "NORMAL_TEXT" },
            fields: "namedStyleType" } }
        ] })
      });
    }
  }
  if (item.codigo) {
    try {
      const r = await lerPlanilha(FONTES.diario, "Diário de Sintomas!B:E");
      const indice = (r.values || []).findIndex(function (l) {
        return celulaTexto((l || [])[3]).indexOf(item.codigo) >= 0;
      });
      if (indice >= 0) {
        const linha = (r.values[indice] || []).slice(0, 4);
        linha[2] = item.textoNovo;
        await gravarLinha(FONTES.diario,
          "Diário de Sintomas!B" + (indice + 1) + ":E" + (indice + 1), linha);
      }
    } catch (e) { /* documento já vale; planilha tenta de novo */ throw e; }
  }
  await sincronizarIndiceRegistroDoc();
}

async function enviarNota(item) {
  const bloco = "\n" + dataBR(item.data) + " — " + item.titulo + "\n" + item.texto + "\n";
  const doc = await chamarGoogle("https://docs.googleapis.com/v1/documents/" + DOC_NOTAS_ID, {});
  if (textoDoDoc(doc).indexOf(bloco.trim()) < 0) {
    await chamarGoogle("https://docs.googleapis.com/v1/documents/" + DOC_NOTAS_ID + ":batchUpdate", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ requests: [{ insertText: {
        endOfSegmentLocation: { segmentId: "" }, text: bloco
      } }] })
    });
    const depois = await chamarGoogle("https://docs.googleapis.com/v1/documents/" + DOC_NOTAS_ID, {});
    if (textoDoDoc(depois).indexOf(bloco.trim()) < 0) {
      throw new Error("A nota não conferiu no documento; ficou pendente para nova tentativa segura.");
    }
  }
  const local = (estado.notas || []).find(n => n.id === item.notaId);
  if (local) local.noDocs = true;
}
/* v.173: alteração de uma solicitação no app entra no documento
   logo abaixo daquela solicitação (antes do próximo título), como
   bloco novo com data, hora e título, sem apagar nada e sem
   duplicar em nova tentativa. Alteração feita direto no documento
   volta pro app na leitura da sincronização. Última anotação fica
   por último naquela solicitação, valendo. */
function blocoAlteracaoSolicitacao(item) {
  return "\nAlteração em " + dataBR(item.data) + " às " + item.hora +
    " (pelo app Meu dia)" + (item.titulo ? " — " + item.titulo : "") +
    ":\n" + item.texto + "\n";
}
function posicaoAlteracaoSolicitacao(doc, item) {
  if (!item.titulo) return null;
  const conteudo = (doc && doc.body && doc.body.content) || [];
  let achou = false;
  for (const bloco of conteudo) {
    const par = bloco.paragraph;
    if (!par || !par.paragraphStyle ||
        par.paragraphStyle.namedStyleType !== "HEADING_2") continue;
    const titulo = ((par.elements || []).map(function (el) {
      return (el.textRun && el.textRun.content) || "";
    }).join("")).trim();
    if (achou) return bloco.startIndex;
    if (titulo === String(item.titulo).trim()) achou = true;
  }
  return null;
}
async function enviarAlteracaoSolicitacao(item) {
  const bloco = blocoAlteracaoSolicitacao(item);
  const doc = await chamarGoogle("https://docs.googleapis.com/v1/documents/" + DOC_SOLICITACOES_ID, {});
  if (textoDoDoc(doc).indexOf(bloco.trim()) < 0) {
    const posicao = posicaoAlteracaoSolicitacao(doc, item);
    const inserir = posicao === null
      ? { endOfSegmentLocation: { segmentId: "" }, text: bloco }
      : { location: { index: posicao }, text: bloco + "\n" };
    await chamarGoogle("https://docs.googleapis.com/v1/documents/" + DOC_SOLICITACOES_ID + ":batchUpdate", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ requests: [{ insertText: inserir }] })
    });
    const depois = await chamarGoogle("https://docs.googleapis.com/v1/documents/" + DOC_SOLICITACOES_ID, {});
    if (textoDoDoc(depois).indexOf(bloco.trim()) < 0) {
      throw new Error("A alteração não conferiu no documento; ficou pendente para nova tentativa segura.");
    }
    estado.solicitacoesDoc = textoDoDoc(depois).trim();
  } else {
    estado.solicitacoesDoc = textoDoDoc(doc).trim();
  }
}
async function apagarNota(item) {
  const bloco = "\n" + dataBR(item.data) + " — " + item.titulo + "\n" + item.texto + "\n";
  const r = await chamarGoogle("https://docs.googleapis.com/v1/documents/" + DOC_NOTAS_ID + ":batchUpdate", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ requests: [{ replaceAllText: {
      containsText: { text: bloco, matchCase: true }, replaceText: ""
    } }] })
  });
  const rep = r && r.replies && r.replies[0] && r.replies[0].replaceAllText;
  if (rep && rep.occurrencesChanged) return;
  // Nada trocou: ou já foi apagada, ou foi editada no documento ao mesmo
  // tempo. Editada = conflito, sem apagar o conteúdo novo.
  const doc = await chamarGoogle("https://docs.googleapis.com/v1/documents/" + DOC_NOTAS_ID, {});
  const texto = textoDoDoc(doc);
  if (!item.forcar && texto.indexOf(item.titulo) >= 0) {
    throw conflito("a nota “" + item.titulo + "” foi editada no documento; não apaguei nada.", {
      planilha: "nota editada no documento NOTAS", tentativa: "apagar a nota “" + item.titulo + "”"
    });
  }
}

let _sincronizando = false;
let _syncPendente = null; // pedido que chegou durante uma sincronização
/* origem: "manual" (toque no botão), "pos-acao" (logo depois de guardar
   algo) ou automática (abertura, internet voltou, a cada minuto).
   Só manual/pós-ação mostram o aviso grande; automática só mexe nos
   botões e na linha de status. "Sincronizado com o Google" só com a
   fila vazia e nenhuma falha — confirmado, nunca presumido. */
async function sincronizar(origem) {
  if (_sincronizando) {
    // Não descarta o pedido: roda de novo logo que a atual terminar.
    // Descartar fazia a ação recém-guardada (ex.: remover linha antiga)
    // esperar até o próximo minuto parecendo que nada aconteceu.
    if (origem === "manual" || origem === "pos-acao") _syncPendente = origem;
    else if (!_syncPendente) _syncPendente = origem;
    return { ok: false, motivo: "ja-sincronizando" };
  }
  _sincronizando = true;
  const discreto = document.getElementById("sync-discreto");
  if (discreto) discreto.hidden = false;
  const botoes = [document.getElementById("btn-sincronizar-topo"),
                  document.getElementById("btn-sincronizar")].filter(Boolean);
  botoes.forEach(function (b) { marcarBotao(b, "andamento", "Sincronizando…"); });
  if (origem === "manual" || origem === "pos-acao") {
    mostrarFeedback("andamento", "⏳ Sincronizando com o Google…");
  }
  let resultado;
  try {
    resultado = await sincronizarDeVerdade();
  } catch (e) {
    resultado = { ok: false, erro: e.message, falhas: [e.message], fila: estado.fila.length };
  } finally {
    _sincronizando = false;
    if (discreto) discreto.hidden = true;
  }
  desenharUltimaSyncTopo();
  const avisar = origem === "manual" || origem === "pos-acao";
  const tentarDeNovo = function () { sincronizar("manual"); };
  if (resultado.ok) {
    botoes.forEach(function (b) { marcarBotao(b, "ok", "✓ Sincronizado com o Google"); });
    if (avisar) mostrarFeedback("google",
      "✓ Sincronizado com o Google às " + (resultado.hora || horaAgora()) + ". Tudo confirmado.");
  } else if (resultado.offline) {
    botoes.forEach(function (b) { marcarBotao(b, "erro", "📴 Sem internet — tentar de novo"); });
    if (avisar) mostrarFeedback("erro",
      "📴 Sem internet agora. Está tudo salvo neste aparelho, esperando " +
      "sincronização — nada foi perdido.", tentarDeNovo);
  } else if (resultado.semConfig) {
    botoes.forEach(function (b) { marcarBotao(b, "erro", "⚠ Falta configurar o Google"); });
    if (avisar) mostrarFeedback("erro",
      "⚠ Falta configurar o Google (Client ID em Guardar e sincronizar). " +
      "Enquanto isso, tudo continua salvo neste aparelho.", tentarDeNovo);
  } else {
    botoes.forEach(function (b) { marcarBotao(b, "erro", "⚠ Não sincronizou — tentar de novo"); });
    if (avisar) mostrarFeedback("erro",
      "⚠ Não sincronizou tudo: " + ((resultado.falhas || [])[0] || resultado.erro || "erro desconhecido") +
      " O que não foi continua guardado neste aparelho, na fila.", tentarDeNovo);
  }
  if (_syncPendente) {
    const proxima = _syncPendente; _syncPendente = null;
    setTimeout(function () { sincronizar(proxima); }, 300);
  }
  return resultado;
}
async function sincronizarDeVerdade() {
  const status = document.getElementById("sync-status");
  if (!navigator.onLine) { status.textContent = "Sem internet agora. A fila continua guardada aqui."; return { ok: false, offline: true, falhas: [], fila: estado.fila.length }; }
  if (!estado.config.clientId) {
    status.textContent = "Falta configurar o Google: abra “Configurar o Google” aqui embaixo e cole o seu Client ID. O passo a passo está no README.";
    return { ok: false, semConfig: true, falhas: [], fila: estado.fila.length };
  }
  status.textContent = "Sincronizando…";
  const falhas = [];
  window.__falhasSync = falhas;
  try {
    await pedirToken();

    // 1) Enviar a fila (Diário e Finanças por acréscimo; tarefas novas)
    _emBrancoCache = null;
    const restantes = estado.fila.slice();
    for (const item of estado.fila.slice()) {
      /* v.152: mão dupla só no tique (tarefa-feita, subtarefa-feita,
         evento-concluido). Pedido antigo de criar/adiar continua sem
         escrever no Google Agenda/Tarefas; fica guardado no aparelho,
         sem apagar evento nem tarefa. */
      if (["tarefa-nova","subtarefa-nova",
           "tarefa-adiar","compromisso-novo","compromisso-adiar",
           "solicitacao"].indexOf(item.tipo) >= 0) continue; // v.166: solicitação só consulta, nunca escreve
      // Conflito esperando a decisão do Júlio: preserva e não tenta sozinho.
      if (item.conflito && !item.forcar) continue;
      try {
        prepararPendenteFinancas(item);
        await conferirPlanilhaEmBranco(item);
        if (item.tipo === "dose") {
          // Dose é única por dia+remédio+hora: se já está lá (outro
          // aparelho ou nova tentativa), não duplica.
          const nomeComDose = (item.medicacao || "Carbamazepina") +
            (item.dose ? " — dose: " + item.dose : "");
          const doseValores = [dataBR(item.data), nomeComDose,
            item.horarioPrevisto, item.horarioRegistrado, "Tomado", marcaRegistroApp(item)];
          const rDoses = await lerPlanilha(FONTES.diario, "Registro de Medicação!B:G");
          const indiceDose = (rDoses.values || []).findIndex(function (l) {
            return celulaTexto((l || [])[0]) === doseValores[0] &&
              celulaTexto((l || [])[1]).toLowerCase() === doseValores[1].toLowerCase() &&
              celulaTexto((l || [])[2]) === celulaTexto(doseValores[2]);
          });
          if (indiceDose < 0) {
            /* v.190: se outro aparelho desmarcou depois que esta
               dose entrou na fila daqui, ela não ressuscita. */
            let desmarcadaDepois = false;
            try {
              const docDes = await chamarGoogle(
                "https://docs.googleapis.com/v1/documents/" + DOC_REGISTRO_ESCRITO_ID, {});
              desmarcadaDepois = desmarcacaoPosteriorNoDoc(textoDoDoc(docDes),
                dataBR(item.data), item.horarioPrevisto, item.criadoEm);
            } catch (e) { /* sem leitura do diário, vale a fila */ }
            if (desmarcadaDepois) {
              const medDes = estado.medicacoes.find(function (m) {
                return m.nome === item.medicacao;
              });
              if (medDes && estado.doses[item.data]) {
                delete estado.doses[item.data][medDes.id + "|" + item.horarioPrevisto];
              }
            } else {
              await acrescentarLinha(FONTES.diario, "Registro de Medicação!B:G", doseValores);
            }
          } else if (item.corrigir &&
              celulaTexto(((rDoses.values || [])[indiceDose] || [])[3]) !==
                celulaTexto(doseValores[3])) {
            /* v.188: correção manual escondida atrás de “Corrigir”
               atualiza a mesma linha; nova tentativa encontra a
               hora já corrigida e não duplica nem troca de novo. */
            await gravarLinha(FONTES.diario,
              "Registro de Medicação!B" + (indiceDose + 1) + ":G" + (indiceDose + 1),
              doseValores);
          }
        } else if (item.tipo === "dose-desmarcar") {
          /* v.189: apaga a linha da dose na planilha Controle de
             medicação (sem registro fantasma) e deixa a correção
             no Diário de sintomas. Linha já ausente = já desmarcada,
             nova tentativa não duplica nem recria. */
          const nomeDesmarcar = (item.medicacao || "Carbamazepina") +
            (item.dose ? " — dose: " + item.dose : "");
          const rDes = await lerPlanilha(FONTES.diario, "Registro de Medicação!B:G");
          const indiceDes = (rDes.values || []).findIndex(function (l) {
            return celulaTexto((l || [])[0]) === dataBR(item.data) &&
              celulaTexto((l || [])[1]).toLowerCase() === nomeDesmarcar.toLowerCase() &&
              celulaTexto((l || [])[2]) === celulaTexto(item.horarioPrevisto);
          });
          if (indiceDes >= 0) {
            const sheetIdDes = await sheetIdDaGuiaEm(FONTES.diario, "Registro de Medicação");
            await chamarGoogle("https://sheets.googleapis.com/v4/spreadsheets/" +
              FONTES.diario + ":batchUpdate", {
              method: "POST", headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ requests: [{ deleteDimension: {
                range: { sheetId: sheetIdDes, dimension: "ROWS",
                  startIndex: indiceDes, endIndex: indiceDes + 1 } } }] })
            });
          }
          await enviarRegistroEscritoDoc(dataBR(item.data),
            "Medicação: dose das " + horaCurta(item.horarioPrevisto) +
            " desmarcada no app; volta a constar como não registrada.\n" +
            marcaRegistroApp(item));
        } else if (item.tipo === "registro-escrito") {
          /* v.177: guia Registro Escrito excluída; documento é o
             registro. Data só entra se houver sintoma ou
             intercorrência (atraso/falta). Ciclo completo sem
             sintoma não cria data. */
          const dataResumo = dataBR(item.data);
          const doses = (item.doses || []).map(function (d) {
            return { medicacao: d.medicacao, previsto: d.previsto,
              registrado: d.registrado || null };
          });
          try {
            const rMed = await lerPlanilha(FONTES.diario, "Registro de Medicação!B:G");
            (rMed.values || []).forEach(function (l) {
              if (celulaTexto((l || [])[0]) !== dataResumo) return;
              const nomePlanilha = celulaTexto((l || [])[1]).toLowerCase();
              const previsto = celulaTexto((l || [])[2]);
              const registrado = celulaTexto((l || [])[3]);
              if (!previsto || !registrado) return;
              doses.forEach(function (d) {
                if (d.previsto === previsto && !d.registrado &&
                    nomePlanilha.indexOf(String(d.medicacao || "").toLowerCase()) === 0) {
                  d.registrado = registrado;
                }
              });
            });
          } catch (e) { /* sem a leitura, vale o aparelho */ }
          let temSintoma = false;
          try {
            const rSin = await lerPlanilha(FONTES.diario, "Diário de Sintomas!B:E");
            temSintoma = (rSin.values || []).some(function (l) {
              return celulaTexto((l || [])[0]) === dataResumo &&
                celulaTexto((l || [])[2]) !== "";
            });
          } catch (e) { /* idem */ }
          const textoResumo = gerarTextoRegistroEscrito(doses) || item.texto || "";
          const intercorrencia = textoResumo &&
            textoResumo !== "Ciclo completo do dia.";
          if (textoResumo && (temSintoma || intercorrencia)) {
            await enviarRegistroEscritoDoc(dataResumo,
              textoResumo + "\n" + marcaRegistroApp(item));
          }
        } else if (item.tipo === "sintoma") {
          /* v.128: novo layout do Diário — B=Data, C=Hora, D=Sintoma,
             E=Observações (Intensidade e Duração removidas). */
          const sintomaValores = [dataBR(item.data), item.hora, item.texto,
            marcaRegistroApp(item)];
          await acrescentarSemDuplicar(item, FONTES.diario, "Diário de Sintomas!B:E",
            sintomaValores, "Diário de Sintomas!B:E",
            function (l) {
              /* Mesmo relato já na planilha (inclusive com a
                 observação antiga) não duplica na nova tentativa. */
              return celulaTexto((l || [])[0]) === sintomaValores[0] &&
                celulaTexto((l || [])[1]) === celulaTexto(sintomaValores[1]) &&
                celulaTexto((l || [])[2]) === sintomaValores[2];
            });
          /* v.177/v.187: sintoma cria a data no Diário de
             sintomas (documento), relato como ele escreveu e
             marca do app no fim, mão dupla. */
          await enviarRegistroEscritoDoc(dataBR(item.data),
            relatoSintomaApp(item));
        } else if (item.tipo === "financa" || item.tipo === "transferencia" ||
                   item.tipo === "cartao" || item.tipo === "cheque" ||
                   item.tipo === "pagamento-fatura") {
          await enviarLancamentoFinanceiro(item);
        } else if (item.tipo === "turma-sync") {
          await sincronizarTurma(item.turmaId);
        } else if (item.tipo === "nota") {
          await enviarNota(item);
        } else if (item.tipo === "apagar-nota") {
          await apagarNota(item);
        } else if (item.tipo === "solicitacao-alteracao") {
          await enviarAlteracaoSolicitacao(item);
        } else if (item.tipo === "registro-escrito-alteracao") {
          await enviarAlteracaoRegistro(item);
        } else if (item.tipo === "registro-escrito-edicao") {
          await enviarEdicaoRegistro(item);
        } else if (item.tipo === "solicitacao") {
          /* v.166: item antigo — não escreve na planilha excluída. */
        } else if (item.tipo === "orcamento") {
          const orcValores = [dataBR(item.data), item.oque, item.onde, item.valor, item.status, item.obs];
          await acrescentarSemDuplicar(item, FONTES.orcamentos, "Orçamentos!A:F",
            orcValores, "Orçamentos!A:F",
            function (l) { return celulasIguais(l, orcValores, 0); });
        } else if (item.tipo === "tema-caixa") {
          const rcx = await lerPlanilha(FONTES.postagens, "CAIXA ENTRADA!C:C");
          const jaNaCaixa = (rcx.values || []).some(function (l) {
            return (l[0] || "").trim() === item.tema;
          });
          if (!jaNaCaixa) await acrescentarLinha(FONTES.postagens, "CAIXA ENTRADA!C:C", [item.tema]);
        } else if (item.tipo === "postagem-mover" || item.tipo === "postagem-status") {
          await enviarPostagem(item);
        } else if (item.tipo === "limite-cartao") {
          // Limite é a linha tipo Limite, origem Cartão, no EXTRATO.
          await atualizarLimiteFin(item, "Cartão", Math.abs(item.valor || 0),
            "limite do cartão");
        } else if (item.tipo === "alerta-config") {
          /* v.131: item antigo da fila. O RESUMO limpo não guarda mais
             alerta (células retiradas a pedido dele); o valor fica
             neste aparelho e o item sai da fila sem escrever em
             célula invisível nem virar conflito para sempre. */
          estado.alertasFin = { creditoPct: item.creditoPct, saldoBaixo: item.saldoBaixo };
        } else if (item.tipo === "limite-cheque") {
          await atualizarLimiteFin(item, "Cheque especial",
            Math.abs(item.valor || 0), "limite do cheque especial");
        } else if (item.tipo === "parcelamento-novo") {
          throw conflito("parcelamento antigo não tem equivalente na planilha nova. Nada foi alterado.", {
            planilha: "(planilha nova)", tentativa: item.historico || item.tipo
          });
        } else if (item.tipo === "situacao-transacao") {
        await trocarSituacaoTransacao(item);
      } else if (item.tipo === "conta-pagar-nova") {
          await enviarContaPagarNova(item);
        } else if (item.tipo === "conta-pagar-baixa") {
          await baixarContaPagar(item);
        } else if (item.tipo === "conta-pagar-editar") {
          await editarContaPagar(item);
        } else if (item.tipo === "conta-pagar-excluir") {
          if (await excluirContaPagar(item) === false) {
            throw new Error("não achei a linha na planilha para remover; o pedido ficou na fila para conferir.");
          }
        } else if (item.tipo === "remover-linha-historica") {
          if (await removerLinhaHistorica(item) === false) {
            throw new Error("não achei a linha na planilha para remover; o pedido ficou na fila para conferir.");
          }
        } else if (item.tipo === "excluir-transacao") {
          if (await excluirTransacao(item) === false) {
            throw new Error("não achei a linha na planilha para remover; o pedido ficou na fila para conferir.");
          } // se já saiu da planilha, nada a fazer
        } else if (item.tipo === "editar-transacao") {
          await editarTransacao(item); // no lugar, uma escrita só
        } else if (item.tipo === "mover-transacao") {
          await moverTransacao(item); // destino com ID, depois neutraliza a origem
        } else if (item.tipo === "restaurar-transacao") {
          await restaurarTransacao(item); // decisão "Manter a planilha"
        } else if (item.tipo === "tarefa-nova") {
          const listaId = await pegarListaTarefas();
          const local = estado.tarefas.find(t => t.id === item.tarefaId);
          let criada = null;
          if (item.tentouAntes) {
            // Nova tentativa: se a anterior gravou e a resposta se perdeu,
            // adota a tarefa já criada em vez de duplicar.
            const r = await chamarGoogle("https://tasks.googleapis.com/tasks/v1/lists/" + listaId +
              "/tasks?showCompleted=true&maxResults=100");
            criada = (r.items || []).find(function (t) {
              return !t.parent && t.title === item.texto &&
                (!item.data || String(t.due || "").slice(0, 10) === item.data);
            }) || null;
          }
          if (!criada) {
            item.tentouAntes = true; salvar();
            const corpo = { title: item.texto };
            if (item.data) corpo.due = item.data + "T00:00:00.000Z";
            criada = await criarTarefaGoogle(listaId, corpo);
          }
          if (local) local.googleId = criada.id;
          // subtarefas que já existiam localmente vão vinculadas à tarefa mãe
          if (local) {
            for (const sub of (local.subtarefas || [])) {
              if (!sub.googleId) {
                const subCriada = await criarTarefaGoogle(listaId,
                  { title: sub.texto, status: sub.feita ? "completed" : "needsAction" }, criada.id);
                sub.googleId = subCriada.id;
              }
            }
          }
        } else if (item.tipo === "subtarefa-nova") {
          const mae = estado.tarefas.find(t => t.id === item.tarefaId);
          const sub = mae && (mae.subtarefas || []).find(x => x.id === item.subId);
          if (sub && sub.googleId) {
            // já foi enviada junto com a tarefa mãe
          } else if (mae && mae.googleId) {
            const listaId = await pegarListaTarefas();
            let criada = null;
            if (item.tentouAntes) {
              const r = await chamarGoogle("https://tasks.googleapis.com/tasks/v1/lists/" + listaId +
                "/tasks?showCompleted=true&maxResults=100");
              criada = (r.items || []).find(function (t) {
                return t.parent === mae.googleId && t.title === item.texto;
              }) || null;
            }
            if (!criada) {
              item.tentouAntes = true; salvar();
              criada = await criarTarefaGoogle(listaId, { title: item.texto }, mae.googleId);
            }
            if (sub) sub.googleId = criada.id;
          } else {
            throw new Error("Tarefa mãe ainda não está no Google Tarefas; subtarefa fica na fila.");
          }
        } else if (item.tipo === "tarefa-feita" || item.tipo === "subtarefa-feita") {
          let googleId = item.googleId;
          if (!googleId && item.tipo === "tarefa-feita") {
            const local = estado.tarefas.find(t => t.id === item.tarefaId);
            googleId = local && local.googleId;
          }
          if (!googleId && item.tipo === "subtarefa-feita") {
            const mae = estado.tarefas.find(t => t.id === item.tarefaId);
            const sub = mae && (mae.subtarefas || []).find(x => x.id === item.subId);
            googleId = sub && sub.googleId;
          }
          if (googleId) {
            const listaId = await pegarListaTarefas();
            const novoStatus = item.feita ? "completed" : "needsAction";
            const anteriorStatus = item.anterior === undefined ? null
              : (item.anterior ? "completed" : "needsAction");
            await patchProtegido(item,
              "https://tasks.googleapis.com/tasks/v1/lists/" + listaId + "/tasks/" + googleId,
              { status: novoStatus },
              function (t) { return (t && t.status) || ""; },
              "a tarefa “" + (item.texto || "") + "”", novoStatus, anteriorStatus);
          }
          // sem googleId (nunca sincronizou), a marcação fica só no aparelho — ver README
        } else if (item.tipo === "tarefa-adiar") {
          let googleId = item.googleId;
          if (!googleId) {
            const local = estado.tarefas.find(t => t.id === item.tarefaId);
            googleId = local && local.googleId;
          }
          if (googleId) {
            const listaId = await pegarListaTarefas();
            await patchProtegido(item,
              "https://tasks.googleapis.com/tasks/v1/lists/" + listaId + "/tasks/" + googleId,
              { due: item.data + "T00:00:00.000Z" },
              function (t) { return String((t && t.due) || "").slice(0, 10); },
              "a data da tarefa “" + (item.texto || "") + "”", item.data,
              item.anterior || null);
          }
        } else if (item.tipo === "evento-concluido") {
          /* Encerra sem apagar: marca invisível no próprio evento.
             Relê antes, preserva as outras marcas, grava só a nossa,
             relê depois conferindo. Desfazer tira a marca. */
          if (item.googleId) {
            const urlEv = "https://www.googleapis.com/calendar/v3/calendars/primary/events/" +
              encodeURIComponent(item.googleId);
            let evAtual = null;
            try { evAtual = await chamarGoogle(urlEv); }
            catch (e) { if (!/\b404\b/.test(e.message || "")) throw e; }
            if (evAtual) {
              const privadas = Object.assign({},
                (evAtual.extendedProperties && evAtual.extendedProperties.private) || {});
              if (item.concluido) privadas.meuDiaConcluido = item.criadoEm || new Date().toISOString();
              else delete privadas.meuDiaConcluido;
              const cabecalhosEv = { "Content-Type": "application/json" };
              if (evAtual.etag) cabecalhosEv["If-Match"] = evAtual.etag;
              await chamarGoogle(urlEv, { method: "PATCH", headers: cabecalhosEv,
                body: JSON.stringify({ extendedProperties: { private: privadas } }) });
              const depoisEv = await chamarGoogle(urlEv);
              const marcaDepois = depoisEv.extendedProperties &&
                depoisEv.extendedProperties.private &&
                depoisEv.extendedProperties.private.meuDiaConcluido;
              if (!!marcaDepois !== !!item.concluido) {
                throw new Error("o evento “" + (item.texto || "") +
                  "” não confirmou o encerramento no Google Agenda; o pedido ficou na fila.");
              }
            }
            // 404: evento já não existe no Google; nada a encerrar.
          }
          // sem googleId (nunca veio do Google), fica só neste aparelho
        } else if (item.tipo === "compromisso-adiar") {
          let googleId = item.googleId;
          if (!googleId) {
            const local = estado.compromissos.find(c => c.id === item.compromissoId);
            googleId = local && local.googleId;
          }
          if (googleId) {
            const inicio = new Date(item.data + "T" + item.hora + ":00");
            const fim = new Date(inicio.getTime() + 60 * 60 * 1000);
            await patchProtegido(item,
              "https://www.googleapis.com/calendar/v3/calendars/primary/events/" + googleId,
              { start: { dateTime: inicio.toISOString(), timeZone: "America/Recife" },
                end: { dateTime: fim.toISOString(), timeZone: "America/Recife" } },
              function (ev) {
                const q = ev && ev.start && (ev.start.dateTime || ev.start.date) || "";
                if (!q) return "";
                if (ev.start.date && !ev.start.dateTime) return ev.start.date;
                const d = new Date(q);
                return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") +
                  "-" + String(d.getDate()).padStart(2, "0");
              },
              "a data do compromisso “" + (item.texto || "") + "”", item.data,
              item.anterior || null);
          }
        } else if (item.tipo === "compromisso-novo") {
          const inicio = new Date(item.data + "T" + item.hora + ":00");
          const fim = new Date(inicio.getTime() + 60 * 60 * 1000);
          let evento = null;
          if (item.tentouAntes) {
            const url = "https://www.googleapis.com/calendar/v3/calendars/primary/events" +
              "?timeMin=" + encodeURIComponent(new Date(inicio.getTime() - 60000).toISOString()) +
              "&timeMax=" + encodeURIComponent(new Date(fim.getTime() + 60000).toISOString()) +
              "&singleEvents=true";
            const r = await chamarGoogle(url);
            evento = (r.items || []).find(function (ev) {
              return ev.summary === item.texto && ev.start &&
                new Date(ev.start.dateTime || ev.start.date).getTime() === inicio.getTime();
            }) || null;
          }
          if (!evento) {
            item.tentouAntes = true; salvar();
            evento = await chamarGoogle(
              "https://www.googleapis.com/calendar/v3/calendars/primary/events",
              { method: "POST", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  summary: item.texto,
                  start: { dateTime: inicio.toISOString(), timeZone: "America/Recife" },
                  end: { dateTime: fim.toISOString(), timeZone: "America/Recife" }
                }) });
          }
          const local = estado.compromissos.find(c => c.id === item.compromissoId);
          if (local) local.googleId = evento.id;
        }
        if (item.tipo === "cheque" && Array.isArray(estado.chequeHistoricoLocal)) {
          estado.chequeHistoricoLocal.forEach(function (l) {
            if (l.id === (item.opId || item.id)) l.confirmado = true;
          });
        }
        delete item.conflito; delete item.forcar; delete item.ultimoErro;
        const indice = restantes.findIndex(function (x) { return x.id === item.id; });
        if (indice >= 0) restantes.splice(indice, 1);
        _incorporarPendentes(restantes, item.id);
        estado.fila = restantes.slice();
        salvar(); _incorporarPendentes(restantes, item.id); desenharFila();
      } catch (e) {
        if (e.descartarLegado) {
          // Decisão dele ("Aplicar o meu") num pendente antigo sem
          // equivalente: sai só o pedido, planilha nova intacta.
          const idxLegado = restantes.findIndex(function (x) { return x.id === item.id; });
          if (idxLegado >= 0) restantes.splice(idxLegado, 1);
          _incorporarPendentes(restantes, item.id);
          estado.fila = restantes.slice();
          salvar(); desenharFila();
          continue;
        }
        // Fica na fila, exatamente como estava, para a próxima tentativa — e avisa.
        // Conflito fica marcado com planilha x tentativa, esperando a decisão.
        if (e.conflito) {
          item.conflito = { mensagem: e.message, detalhe: e.detalhe || null,
            em: new Date().toISOString() };
          delete item.forcar;
        } else {
          item.ultimoErro = e.message;
        }
        falhas.push("Não enviado: " + (item.historico || item.descricao || item.tipo) + " — " + e.message);
        _incorporarPendentes(restantes);
        estado.fila = restantes.slice();
        salvar(); _incorporarPendentes(restantes); desenharFila();
      }
    }
    // Pendente que outra aba acrescentou durante o envio entra nos
    // restantes em vez de ser descartado pelo fechamento da fila.
    salvar(); _incorporarPendentes(restantes);
    estado.fila = restantes.slice();
    salvar();

    // 2) Trazer das fontes um por um, na ordem do Júlio:
    // calendário e tarefas primeiro, finanças, postagens; o resto depois.
    for (const passo of [
    // Hoje: compromissos de hoje e dos próximos 30 dias do Google Agenda
    (async function () { try {
      const hoje = hojeISO();
      const inicio = new Date(hoje + "T00:00:00");
      const fim = new Date(inicio.getTime() + 24 * 60 * 60 * 1000); // v.144: só hoje
      const url = "https://www.googleapis.com/calendar/v3/calendars/primary/events" +
        "?timeMin=" + encodeURIComponent(inicio.toISOString()) +
        "&timeMax=" + encodeURIComponent(fim.toISOString()) +
        "&singleEvents=true&orderBy=startTime";
      const r = await chamarGoogle(url);
      const pendentesEvento = {};
      (estado.fila || []).forEach(function (i) {
        if (i.tipo === "evento-concluido" && i.googleId) pendentesEvento[i.googleId] = !!i.concluido;
      });
      const vindos = (r.items || []).map(function (ev) {
        const diaTodo = ev.start && ev.start.date && !ev.start.dateTime;
        const quando = ev.start && (ev.start.dateTime || ev.start.date) || "";
        const d = quando && !diaTodo ? new Date(quando) : null;
        return {
          id: novoId(), googleId: ev.id, texto: ev.summary || "(sem título)",
          data: diaTodo ? ev.start.date
            : d ? d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0") : hoje,
          hora: d
            ? String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0")
            : "dia todo",
          concluido: ev.id in pendentesEvento ? pendentesEvento[ev.id]
            : !!(ev.extendedProperties && ev.extendedProperties.private &&
                 ev.extendedProperties.private.meuDiaConcluido)
        };
      });
      const locais = estado.compromissos.filter(c => !c.googleId);
      estado.compromissos = vindos.concat(locais);
      /* Registro de desfazer acompanha o Google: evento que voltou a
         aberto em outro lugar (sem pendente aqui) sai do registro;
         evento concluído lá entra, para poder desfazer aqui. */
      vindos.forEach(function (c) {
        if (c.googleId in pendentesEvento) return;
        if (c.concluido) {
          if (!(estado.concluidosHoje || []).some(r => r.tipo === "evento" && r.googleId === c.googleId)) {
            registrarConcluidoHoje("evento", c);
          }
        } else {
          tirarRegistroConcluido("evento", c);
        }
      });
    } catch (e) { falhas.push(e.message); } })()
,
    // Hoje e Prazos: tarefas com data e subtarefas da lista "Minhas tarefas"
    (async function () { try {
      const listaId = await pegarListaTarefas();
      const r = await chamarGoogle("https://tasks.googleapis.com/tasks/v1/lists/" + listaId + "/tasks?showCompleted=true&maxResults=100");
      const itens = r.items || [];
      const pendentesTarefa = {};
      const pendentesSub = {};
      (estado.fila || []).forEach(function (i) {
        if (i.tipo === "tarefa-feita" && i.googleId) pendentesTarefa[i.googleId] = !!i.feita;
        if (i.tipo === "subtarefa-feita" && i.googleId) pendentesSub[i.googleId] = !!i.feita;
      });
      if (itens.length) {
        const maes = itens.filter(t => !t.parent);
        const vindas = maes.map(function (t) {
          const anterior = estado.tarefas.find(x => x.googleId === t.id);
          return {
            id: anterior ? anterior.id : novoId(), googleId: t.id, texto: t.title,
            feita: t.id in pendentesTarefa ? pendentesTarefa[t.id]
              : t.status === "completed",
            data: t.due ? t.due.slice(0, 10) : hojeISO(),
            subtarefas: itens.filter(x => x.parent === t.id).map(function (x) {
              const subAnterior = anterior && (anterior.subtarefas || []).find(y => y.googleId === x.id);
              return { id: subAnterior ? subAnterior.id : novoId(), googleId: x.id,
                       texto: x.title,
                       feita: x.id in pendentesSub ? pendentesSub[x.id]
                         : x.status === "completed" };
            })
          };
        });
        // tarefas locais ainda sem googleId (offline, na fila) não somem
        const locais = estado.tarefas.filter(t => !t.googleId && !t.exemplo);
        estado.tarefas = vindas.concat(locais);
        vindas.forEach(function (t) {
          if (t.googleId in pendentesTarefa) return;
          const mae = itens.find(x => x.id === t.googleId);
          const concluidaHoje = t.feita && mae && mae.completed &&
            String(mae.completed).slice(0, 10) === hojeISO();
          if (concluidaHoje) {
            if (!(estado.concluidosHoje || []).some(r => r.tipo === "tarefa" && r.googleId === t.googleId)) {
              registrarConcluidoHoje("tarefa", t);
            }
          } else if (!t.feita) {
            tirarRegistroConcluido("tarefa", t);
          }
          (t.subtarefas || []).forEach(function (sub) {
            if (sub.googleId in pendentesSub) return;
            const itemSub = itens.find(x => x.id === sub.googleId);
            const subHoje = sub.feita && itemSub && itemSub.completed &&
              String(itemSub.completed).slice(0, 10) === hojeISO();
            if (subHoje) {
              if (!(estado.concluidosHoje || []).some(r => r.tipo === "subtarefa" && r.googleId === sub.googleId)) {
                registrarConcluidoHoje("subtarefa", sub, t);
              }
            } else if (!sub.feita) {
              tirarRegistroConcluido("subtarefa", sub);
            }
          });
        });
      }
    } catch (e) { falhas.push(e.message); } })()
,
    // Finanças (v.139, tudo no EXTRATO): RESUMO, EXTRATO e PLANEJ.
    // A guia legada do cartão NÃO é lida (dupla contagem). Leitura atômica: busca tudo
    // e confere o layout antes de trocar o estado; se qualquer guia
    // falhar ou vier em outro layout, mantém a última leitura boa e
    // avisa — nunca zera nem mistura número antigo com o atual.
    (async function () { try {
      const leituras = await Promise.all([
        // v.159: RESUMO visível é simples; detalhe que o app lê fica
        // na guia oculta "burocracia" (antiga RESUMO, não excluída).
        // Fallback RESUMO só na transição, antes da troca das guias.
        lerPlanilha(FONTES.financas, faixaGuia("burocracia", "A:D"))
          .catch(function () {
            return lerPlanilha(FONTES.financas, faixaGuia("RESUMO", "A:D"));
          }),
        lerPlanilha(FONTES.financas, faixaGuia("EXTRATO", "A:K")),
        lerPlanilha(FONTES.financas, faixaGuia("PLANEJ.", "A:D"))
      ]);
      const resumo = leituras[0].values || [];
      const extratoBruto = leituras[1].values || [];
      const desenhoAtual = desenhoExtrato(extratoBruto);
      const extrato = linhasExtratoParaLegadas(extratoBruto);
      const planej = leituras[2].values || [];
      const tudoVazio = [resumo, extrato, planej].every(function (linhas) {
        return !linhas.some(function (l) {
          return (l || []).some(function (c) { return celulaTexto(c); });
        });
      });
      if (tudoVazio) {
        // Planilha em branco de verdade: números zerados e últimos
        // vazios; cache antigo não volta para a tela.
        estado.resumoFinancas = { saldoHoje: 0, vaiEntrar: 0, naoPagas: 0,
          fatura: 0, sobraCompromissos: 0, limiteLivre: 0, chequeUsado: 0,
          chequeDisponivel: 0, chequeLimite: 0, chequeUsadoResumo: 0,
          chequeDisponivelResumo: 0, saldoInicial: 0, entrouRealizado: 0,
          saiuRealizado: 0, naoPagasExtrato: 0,
          bancos: BANCOS.map(function (b) {
            return { nome: b, saldoHoje: 0, saldoInicial: 0 }; }),
          semBanco: 0, totalBancos: 0, totalInicialBancos: 0, origens: [] };
        estado.saldosBancos = {}; estado.saldosIniciaisBancos = {};
        BANCOS.forEach(function (b) {
          estado.saldosBancos[b] = 0; estado.saldosIniciaisBancos[b] = 0; });
        estado.extratoBancos = {}; estado.extratoCompleto = [];
        estado.ultimosExtrato = []; estado.chequeCompleto = [];
        estado.ultimosCheque = []; estado.cartaoCompleto = [];
        estado.ultimosCartao = []; estado.contasPagar = [];
        estado.cartaoNovo = { limiteTotal: 0, divida: 0, faturaAberta: 0,
          faturaPaga: 0, fatura: 0, limiteDisponivel: 0, vencimento: "",
          dividasFuturas: 0 };
        estado.chequeNovo = { limite: 0, usado: 0, disponivel: 0 };
        estado.planejamentoNovo = null;
        estado.financasDivergencias = ["A planilha de finanças está em " +
          "branco (sem estrutura nem lançamento); números zerados aqui, " +
          "nada foi lançado."];
        estado.financasFantasmas = 0; estado.financasFantasmasLinhas = [];
        estado.financasEmBranco = true;
        estado.financasLayout = FIN_LAYOUT;
        estado.financasPlanilhaId = FONTES.financas;
        estado.financasDesatualizada = false;
        estado.financasUltimaLeituraBoaEm = new Date().toISOString();
        return;
      }
      const cab = function (linhas, indice) {
        return (linhas[indice] || []).map(function (c) { return celulaTexto(c).toUpperCase(); });
      };
      const semAcento = function (t) {
        return String(t || "").toUpperCase().normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "");
      };
      const rotuloResumo = function (linha) {
        return semAcento((resumo[linha] || [])[1]);
      };
      const cabExtrato = cab(extrato, 7);
      /* v.142: só o cabeçalho do EXTRATO trava a leitura (é o que
         ancora as colunas). Rótulo do RESUMO diferente do contrato
         não congela mais os números na última leitura boa: lê pela
         posição do contrato e avisa para conferir. */
      const layoutOk = desenhoAtual === "reduzido"
        ? cabExtrato[1] === "DESCRIÇÃO" && cabExtrato[2] === "VALOR" &&
          cabExtrato[4] === "SITUAÇÃO" && cabExtrato[5] === "SALDO PROJETADO"
        : cabExtrato[1] === "HISTÓRICO" && cabExtrato[2] === "ENTRADA" &&
          cabExtrato[3] === "SAÍDA" && cabExtrato[5] === "SITUAÇÃO";
      if (!layoutOk) {
        throw new Error("a planilha de finanças não veio na estrutura " +
          "esperada (tudo no EXTRATO); mantive os números da última " +
          "leitura boa, sem apagar nada.");
      }
      const rotulosResumoOk =
        rotuloResumo(2).indexOf("SALDO INICIAL") >= 0 &&
        rotuloResumo(3).indexOf("SALDO HOJE") >= 0 &&
        rotuloResumo(5).indexOf("NAO PAGAS") >= 0 &&
        rotuloResumo(11).indexOf("BANCO") >= 0 &&
        celulaTexto((resumo[12] || [])[1]) === "Itaú" &&
        celulaTexto((resumo[13] || [])[1]) === "Jota" &&
        celulaTexto((resumo[14] || [])[1]) === "Inter" &&
        rotuloResumo(24).indexOf("LIMITE") >= 0 &&
        rotuloResumo(25).indexOf("DIVIDA") >= 0 &&
        rotuloResumo(26).indexOf("FATURA") >= 0 &&
        rotuloResumo(33).indexOf("LIMITE") >= 0 &&
        rotuloResumo(34).indexOf("USADO") >= 0 &&
        rotuloResumo(35).indexOf("DISPONIVEL") >= 0;
      const cel = function (linhas, linha, coluna) {
        return valorPlanilha((linhas[linha] || [])[coluna]);
      };
      const novoResumo = {
        saldoHoje: cel(resumo, 3, 2), vaiEntrar: cel(resumo, 4, 2),
        naoPagas: -cel(resumo, 5, 2), fatura: cel(resumo, 7, 2),
        sobraCompromissos: cel(resumo, 8, 2), limiteLivre: cel(resumo, 9, 2),
        jaRealizadoLiquido: cel(resumo, 6, 2),
        chequeUsado: cel(resumo, 10, 2), chequeDisponivel: cel(resumo, 35, 2),
        chequeLimite: cel(resumo, 33, 2),
        chequeUsadoResumo: cel(resumo, 34, 2),
        chequeDisponivelResumo: cel(resumo, 35, 2),
        saldoInicial: desenhoAtual === "reduzido" ? cel(resumo, 2, 2) : cel(extrato, 2, 4),
        entrouRealizado: desenhoAtual === "reduzido" ? 0 : cel(extrato, 6, 2),
        saiuRealizado: desenhoAtual === "reduzido" ? 0 : cel(extrato, 6, 3),
        naoPagasExtrato: desenhoAtual === "reduzido" ? -(celulaTexto((extratoBruto[5] || [])[10]) ? cel(extratoBruto, 5, 10) : cel(resumo, 5, 2)) : cel(extrato, 5, 3),
        bancos: BANCOS.map(function (b, i) {
          return { nome: b, saldoHoje: cel(resumo, 12 + i, 2),
            saldoInicial: cel(resumo, 12 + i, 3) };
        }),
        semBanco: cel(resumo, 15, 2),
        totalBancos: cel(resumo, 16, 2), totalInicialBancos: cel(resumo, 16, 3),
        // B19:D36 — de onde veio, por origem (só leitura)
        origens: resumo.slice(18, 36)
          .filter(function (l) { return celulaTexto((l || [])[1]); })
          .map(function (l) {
            return { rotulo: celulaTexto(l[1]), valor: valorPlanilha(l[2]),
              nota: celulaTexto(l[3]) };
          })
      };
      await limparFantasmasSeguros(extrato);
      let fantasmas = 0;
      const fantasmasLinhas = [];
      const contagemSemId = {};
      const novoExtrato = [];
      extrato.slice(8).forEach(function (l, idxLinha) {
        if (linhaVaziaFin("EXTRATO", l)) return;
        const valor = valorLinhaFin("EXTRATO", l);
        if (!celulaTexto(l[1]) && centavos(valor) === 0) {
          // Sobrou linha incompleta (origem/tipo/situação sem
          // histórico/valor): preserva e avisa simples, sem apagar.
          fantasmas++;
          fantasmasLinhas.push({ linha: idxLinha + 9,
            celulas: (l || []).slice(0, 10) });
          return;
        }
        if (["Substituído", "Excluído"].indexOf(celulaTexto(l[5])) >= 0) return;
        const situacao = normalizarSituacao(l[5]) || "Realizado";
        // v.142: data como digitada (10/01, 12/1/2027) vira
        // dd/mm/aaaa na tela; sem data continua sem data e não
        // herda a ordem da linha anterior nos últimos lançamentos.
        const dataLinha = analisarData(l[0]);
        const marcadorLinha = (String(l[6] || "")
          .match(/\[app:(?!reivindicacao:)[^\]]+\]/) || [])[0] || "";
        let idEstavel = marcadorLinha;
        if (!idEstavel) {
          const chaveSemId = identidadeLinhaSemId(l, 0);
          const ocorrencia = contagemSemId[chaveSemId] || 0;
          contagemSemId[chaveSemId] = ocorrencia + 1;
          idEstavel = identidadeLinhaSemId(l, ocorrencia);
        }
        novoExtrato.push({ data: dataBR(l[0]),
          dataPlanilha: celulaTexto(l[0]),
          linhaPlanilha: idxLinha + 9, idEstavel: idEstavel,
          banco: bancoValido(l[7]) || celulaTexto(l[7]),
          historico: l[1] || "", valor: valor,
          tipo: valor >= 0 ? "entrada" : "saida",
          obs: l[6] || "", situacao: situacao,
          origem: celulaTexto(l[8]) || "Conta",
          tipoExtrato: celulaTexto(l[9]) || "",
          ordemData: dataLinha ? dataLinha.getTime() : 0,
          rotulo: situacao === "Previsto" ? "previsto" : "" });
      });
      // Cartão vem do RESUMO (fórmulas sobre o EXTRATO, origem
      // Cartão): C25 limite C26 dívida C27 fatura C28 vencimento
      // C29 paga C30 ainda pagar C31 limite livre C32 futuras.
      const novoCartao = {
        limiteTotal: cel(resumo, 24, 2), divida: cel(resumo, 25, 2),
        faturaAberta: cel(resumo, 26, 2), faturaPaga: cel(resumo, 28, 2),
        fatura: cel(resumo, 29, 2), limiteDisponivel: cel(resumo, 30, 2),
        vencimento: celulaTexto((resumo[27] || [])[2]),
        dividasFuturas: cel(resumo, 31, 2)
      };
      const movimentosCartao = novoExtrato
        .filter(function (l) {
          return l.origem === "Cartão" &&
            ["Limite", "Fatura"].indexOf(l.tipoExtrato) < 0;
        })
        .map(function (l) {
          const tipoCartao = l.tipoExtrato ||
            (l.valor < 0 ? "Compra" : "Pagamento");
          return { data: l.data, historico: l.historico,
            valor: -l.valor, tipo: l.valor < 0 ? "saida" : "entrada",
            obs: l.obs, idEstavel: l.idEstavel, linhaPlanilha: l.linhaPlanilha,
            tipoCartao: tipoCartao,
            rotulo: tipoCartao.toLowerCase(), situacao: l.situacao,
            origem: "Cartão", ordemData: l.ordemData };
        });
      const movimentosCheque = novoExtrato
        .filter(function (l) {
          return l.origem === "Cheque especial" && l.tipoExtrato !== "Limite";
        })
        .map(function (l) {
          return { data: l.data, historico: l.historico,
            valor: -l.valor, obs: l.obs, idEstavel: l.idEstavel,
            linhaPlanilha: l.linhaPlanilha,
            tipoCheque: l.tipoExtrato || (l.valor < 0 ? "Uso" : "Pagamento"),
            situacao: l.situacao, origem: "Cheque especial",
            ordemData: l.ordemData, confirmado: true };
        });
      // Cheque no RESUMO C34:C36 (fórmula sobre o EXTRATO); PLANEJ. C20 reflete.
      const novoCheque = {
        limite: novoResumo.chequeLimite, usado: novoResumo.chequeUsadoResumo,
        disponivel: novoResumo.chequeDisponivelResumo
      };
      const rotuloPlanej = function (linha) {
        return celulaTexto((planej[linha] || [])[1]);
      };
      /* v.163: fatura/cheque do PLANEJ. pelo nome, não pela linha
         fixa. Linha nova em gastos (corte capilar, passagem) muda a
         posição; ler C12/C20 fixo gerava aviso falso Para conferir. */
      const linhaPlanejPorNome = function (teste, padrao) {
        for (let i = 0; i < planej.length; i++) {
          if (teste(semAcento(rotuloPlanej(i)))) return i;
        }
        return padrao;
      };
      const linhaFaturaPlanej = linhaPlanejPorNome(function (r) {
        return r.indexOf("FATURA") >= 0 && r.indexOf("TETO") < 0;
      }, 13);
      const linhaChequePlanej = linhaPlanejPorNome(function (r) {
        return r.indexOf("CHEQUE ESPECIAL") >= 0 && r.indexOf("USADO") >= 0;
      }, 23);
      /* v.186: PLANEJ. refeito com 3 linhas de despesa extra antes
         do TOTAL QUE SAI. Tudo pelo nome da linha, não pela posição:
         inserir gasto novo não desloca total, sobra nem teto. */
      const valorPlanejPorNome = function (teste, padrao) {
        const linha = linhaPlanejPorNome(teste, -1);
        return linha >= 0 ? cel(planej, linha, 2) : padrao;
      };
      const linhaGastosPlanej = linhaPlanejPorNome(function (r) {
        return r.indexOf("GASTOS") >= 0;
      }, 6);
      const linhaTotalSaiPlanej = linhaPlanejPorNome(function (r) {
        return r === "TOTAL QUE SAI";
      }, 17);
      const despesasExtrasPlanej = planej
        .map(function (linha, i) {
          return { rotulo: rotuloPlanej(i), valor: cel(planej, i, 2) };
        })
        .filter(function (item) {
          return semAcento(item.rotulo).indexOf("DESPESA EXTRA") >= 0;
        });
      const novoPlanejamento = {
        titulo: rotuloPlanej(0),
        entra: valorPlanejPorNome(function (r) {
          return r === "QUANTO ENTRA"; }, cel(planej, 2, 2)),
        extra: valorPlanejPorNome(function (r) {
          return r.indexOf("EXTRA") >= 0 && r.indexOf("DESPESA") < 0 &&
            r.indexOf("ENTROU") < 0 && r.indexOf("SOBRA") < 0;
        }, cel(planej, 3, 2)),
        extraEntrou: celulaTexto((planej[linhaPlanejPorNome(function (r) {
          return r.indexOf("EXTRA ENTROU") >= 0; }, 4)] || [])[2]) === "Sim",
        totalEntra: valorPlanejPorNome(function (r) {
          return r === "TOTAL QUE ENTRA"; }, cel(planej, 5, 2)),
        itens: planej.map(function (linha, i) { return i; })
          .filter(function (i) {
            return i > linhaGastosPlanej && i < linhaTotalSaiPlanej &&
              rotuloPlanej(i) && i !== linhaFaturaPlanej;
          })
          .map(function (i) {
            return { rotulo: rotuloPlanej(i), valor: cel(planej, i, 2) };
          }),
        despesasExtras: despesasExtrasPlanej,
        fatura: cel(planej, linhaFaturaPlanej, 2),
        totalSai: cel(planej, linhaTotalSaiPlanej, 2),
        sobra: valorPlanejPorNome(function (r) {
          return r === "SOBRA"; }, cel(planej, 18, 2)),
        tetoFatura: valorPlanejPorNome(function (r) {
          return r.indexOf("TETO DA FATURA") >= 0; }, cel(planej, 20, 2)),
        sobraComExtra: valorPlanejPorNome(function (r) {
          return r.indexOf("SE O EXTRA ENTRAR") >= 0; }, cel(planej, 19, 2)),
        cartaoForaConta: valorPlanejPorNome(function (r) {
          return r.indexOf("CARTAO") >= 0 && r.indexOf("FORA") >= 0; }, 0),
        chequeForaConta: cel(planej, linhaChequePlanej, 2),
        chequeDisponivelForaConta: valorPlanejPorNome(function (r) {
          return r.indexOf("CHEQUE ESPECIAL") >= 0 &&
            r.indexOf("DISPONIVEL") >= 0;
        }, 0)
      };
      // Reconciliação: RESUMO x lançamentos/guias de origem. Divergiu,
      // avisa na tela com os dois números — nunca corrige sozinho.
      const divergencias = [];
      if (!rotulosResumoOk) {
        divergencias.push("Os rótulos do RESUMO estão diferentes do " +
          "combinado; li os números pela posição de sempre — confira " +
          "na planilha se está tudo no lugar.");
      }
      const conferir = function (rotulo, a, b) {
        if (Math.abs(a - b) > 0.004) {
          divergencias.push(rotulo + ": " + reais(a) + " x " + reais(b) + ".");
        }
      };
      const contaPrevisto = novoExtrato.filter(function (l) {
        return l.situacao === "Previsto" &&
          (l.origem === "Conta" || !l.origem);
      });
      conferir("Não pagas (RESUMO x lista de contas)", novoResumo.naoPagas,
        contaPrevisto.filter(function (l) { return l.valor < 0; })
          .reduce(function (a, l) { return a + Math.abs(l.valor); }, 0));
      if (desenhoAtual === "reduzido") {
        const realizadosConta = novoExtrato.filter(function (l) {
          return l.situacao === "Realizado" &&
            (!l.origem || l.origem === "Conta"); });
        novoResumo.entrouRealizado = realizadosConta
          .filter(function (l) { return l.valor > 0; })
          .reduce(function (a, l) { return a + l.valor; }, 0);
        novoResumo.saiuRealizado = -realizadosConta
          .filter(function (l) { return l.valor < 0; })
          .reduce(function (a, l) { return a + l.valor; }, 0);
      }
      conferir("Não pagas (RESUMO x EXTRATO)", novoResumo.naoPagas,
        novoResumo.naoPagasExtrato);
      conferir("Vai entrar (RESUMO x entradas previstas)", novoResumo.vaiEntrar,
        contaPrevisto.filter(function (l) { return l.valor > 0; })
          .reduce(function (a, l) { return a + l.valor; }, 0));
      conferir("Saldo hoje (RESUMO x total nos bancos)",
        novoResumo.saldoHoje, novoResumo.totalBancos);
      conferir("Fatura (RESUMO C8 x C30)", novoResumo.fatura, novoCartao.fatura);
      conferir("Fatura do planejamento x fatura do mês",
        novoPlanejamento.fatura, novoCartao.fatura);
      if (limiteCadastrado(novoCartao.limiteTotal)) {
        conferir("Limite livre (RESUMO C10 x C31)",
          novoResumo.limiteLivre, novoCartao.limiteDisponivel);
      }
      conferir("Cheque usado (RESUMO C11 x C35)",
        novoResumo.chequeUsado, novoResumo.chequeUsadoResumo);
      conferir("Cheque usado do planejamento x cheque usado",
        novoPlanejamento.chequeForaConta, novoResumo.chequeUsadoResumo);
      conferir("Cheque disponível (RESUMO x C36)",
        novoResumo.chequeDisponivel, novoResumo.chequeDisponivelResumo);
      // Reconciliação por origem: RESUMO detalhado x linhas do
      // EXTRATO (Realizado). Limite/Fatura fora da dívida; Previsto
      // fora de saldo/dívida/usado. Divergiu, avisa — nunca corrige.
      const realizadoOrigem = function (origem) {
        return novoExtrato.filter(function (l) {
          return l.origem === origem && l.situacao === "Realizado";
        });
      };
      const somaDivida = function (lista) {
        return lista.filter(function (l) {
            return ["Limite", "Fatura"].indexOf(l.tipoExtrato) < 0;
          }).reduce(function (a, l) { return a - l.valor; }, 0);
      };
      const linhasCartao = realizadoOrigem("Cartão");
      const linhasCheque = realizadoOrigem("Cheque especial");
      conferir("Limite do cartão (RESUMO C25 x linhas Limite)",
        novoCartao.limiteTotal,
        linhasCartao.filter(function (l) { return l.tipoExtrato === "Limite"; })
          .reduce(function (a, l) { return a - l.valor; }, 0));
      conferir("Dívida do cartão (RESUMO C26 x linhas Cartão)",
        novoCartao.divida, somaDivida(linhasCartao));
      conferir("Fatura atual (RESUMO C27 x linha Fatura)",
        novoCartao.faturaAberta,
        linhasCartao.filter(function (l) { return l.tipoExtrato === "Fatura"; })
          .reduce(function (a, l) { return a - l.valor; }, 0));
      conferir("Limite do cheque (RESUMO C34 x linhas Limite)",
        novoCheque.limite,
        linhasCheque.filter(function (l) { return l.tipoExtrato === "Limite"; })
          .reduce(function (a, l) { return a - l.valor; }, 0));
      conferir("Cheque usado (RESUMO C35 x linhas Cheque especial)",
        novoCheque.usado, somaDivida(linhasCheque));
      const origemDesconhecida = novoExtrato.filter(function (l) {
        return ["Conta", "Cartão", "Cheque especial"].indexOf(l.origem) < 0;
      });
      if (origemDesconhecida.length) {
        divergencias.push(origemDesconhecida.length +
          " linha(s) com origem desconhecida no EXTRATO (" +
          origemDesconhecida.map(function (l) { return l.origem; }).join(", ") +
          ") — preservadas, não contei nem apaguei; confira na planilha.");
      }
      // Primeira leitura boa: caches antigos saem da frente
      // (preservados rotulados em legadoFinancas).
      if ((estado.financasLayout !== FIN_LAYOUT &&
           estado.financasLayout !== FIN_LAYOUT_ANTERIOR &&
           estado.financasLayout !== FIN_LAYOUT_ANTERIOR0 &&
           estado.financasLayout !== FIN_LAYOUT_ANTERIOR2 &&
           estado.financasLayout !== FIN_LAYOUT_ANTERIOR3) ||
          estado.financasPlanilhaId !== FONTES.financas) {
        if (Object.keys(estado.saldosBancos || {}).length ||
            Object.keys(estado.extratoBancos || {}).length) {
          estado.legadoFinancas = {
            saldosBancos: estado.saldosBancos || {},
            extratoBancos: estado.extratoBancos || {},
            guardadoEm: new Date().toISOString()
          };
        }
        estado.saldosBancos = {};
        estado.extratoBancos = {};
        estado.linhasHistoricasFinancas = [];
      }
      estado.resumoFinancas = novoResumo;
      estado.financasDivergencias = divergencias;
      estado.financasFantasmas = fantasmas;
      estado.financasFantasmasLinhas = fantasmasLinhas;
      estado.bancos = BANCOS.slice(); estado.bancosOpcoes = BANCOS.slice();
      estado.saldosBancos = {}; estado.saldosIniciaisBancos = {};
      novoResumo.bancos.forEach(function (b) {
        estado.saldosBancos[b.nome] = b.saldoHoje;
        estado.saldosIniciaisBancos[b.nome] = b.saldoInicial;
      });
      estado.extratoBancos = {};
      BANCOS.forEach(function (b) {
        estado.extratoBancos[b] = novoExtrato
          .filter(function (l) {
            return (l.origem === "Conta" || !l.origem) &&
              bancoValido(l.banco) === b;
          })
          .slice(-4).reverse();
      });
      estado.extratoCompleto = novoExtrato;
      estado.ultimosExtrato = novoExtrato
        .filter(function (l) { return l.origem === "Conta" || !l.origem; })
        .slice(-8).reverse();
      estado.chequeCompleto = movimentosCheque;
      estado.ultimosCheque = movimentosCheque.slice(-4).reverse();
      estado.cartaoNovo = novoCartao;
      estado.cartaoCompleto = movimentosCartao;
      estado.ultimosCartao = movimentosCartao.slice(-4).reverse();
      estado.chequeNovo = novoCheque;
      estado.planejamentoNovo = novoPlanejamento;
      estado.contasPagar = novoExtrato
        .filter(function (l) {
          return l.situacao === "Previsto" && l.valor < 0 &&
            (l.origem === "Conta" || !l.origem);
        })
        .map(function (l) { return { vencimento: l.data, banco: l.banco || "",
          descricao: l.historico, valor: Math.abs(l.valor), obs: l.obs,
          idEstavel: l.idEstavel, linhaPlanilha: l.linhaPlanilha,
          status: "Pendente" }; });
      estado.financasEmBranco = novoExtrato.length === 0 && fantasmas === 0 &&
        centavos(novoResumo.saldoHoje) === 0 &&
        centavos(novoResumo.naoPagas) === 0 &&
        centavos(novoResumo.fatura) === 0 &&
        centavos(novoResumo.chequeUsadoResumo) === 0;
      estado.financasLayout = FIN_LAYOUT;
      estado.financasPlanilhaId = FONTES.financas;
      estado.financasDesatualizada = false;
      estado.financasUltimaLeituraBoaEm = new Date().toISOString();
    } catch (e) { falhas.push("Finanças: " + e.message); } })(),
    // Postagens: planilha manda, app só lê (colunas C=disciplina D=tema E=data F=status G=hora)
    // v.128: nada some sem ação do Júlio — leitura vazia ou parcial por
    // falha preserva o que já estava na tela (ver mesclarPostagensLidas).
    (async function () { try {
      const r = await lerPlanilha(FONTES.postagens, "PROG. POST.!C:G");
      const linhas = (r.values || []).filter(l => l[1]);
      const novas = linhas.map(l => ({
        id: novoId(), disciplina: (l[0] || "").trim(), titulo: l[1], data: "",
        status: (l[3] || "").trim().toUpperCase(), dataTexto: (l[2] || "").trim(), hora: (l[4] || "").trim()
      }));
      const mescla = mesclarPostagensLidas(novas, estado.postagens, estado.fila);
      estado.postagens = mescla.lista;
      if (mescla.parcial) falhas.push("Postagens: a leitura veio parcial; mantive na tela os temas que já estavam aqui.");
    } catch (e) { falhas.push(e.message); } })()
,
    // Caixa de entrada: ideias sem data, só leitura (coluna C = tema)
    (async function () { try {
      const r = await lerPlanilha(FONTES.postagens, "CAIXA ENTRADA!C:E");
      const temas = (r.values || [])
        .map(function (l) { return (l[0] || "").trim(); })
        .filter(function (t) { return t && t.toUpperCase().indexOf("TEMA") !== 0; });
      /* v.128: leitura vazia/parcial não apaga a caixa da tela; tema
         que já entrou em postagens não fica duplicado na caixa. */
      estado.caixaEntrada = mesclarCaixaLida(temas, estado.caixaEntrada,
        estado.postagens, estado.fila);
    } catch (e) { falhas.push(e.message); } })()
,
    ]) { await passo; salvar(); } // v.124: desenha uma vez só, no fim — sem piscar
    status.textContent = "Parte principal sincronizada. Trazendo o resto…";
    for (const passo of [
    // Onde parei: leituras registradas (só leitura)
    // Diário: doses de hoje da planilha — o que foi registrado no chat aparece aqui
    (async function () { try {
      const r = await lerPlanilha(FONTES.diario, "Registro de Medicação!A:G");
      /* v.190: reconcilia, não só acrescenta — desmarcada no
         celular some também do notebook ao sincronizar. */
      reconciliarDosesHoje(r.values || [], hojeISO());
    } catch (e) { falhas.push(e.message); } })()
,
    // Diário: sintomas da planilha aparecem no app (dois sentidos).
    // Junta sem duplicar (data+hora+texto) e nunca apaga anotação local.
    (async function () { try {
      const r = await lerPlanilha(FONTES.diario, "Diário de Sintomas!B:E");
      const vistos = {};
      (estado.sintomas || []).forEach(function (s) {
        vistos[dataBR(s.data) + "|" + s.hora + "|" + s.texto] = true;
      });
      (r.values || []).forEach(function (linha) {
        const data = String(linha[0] || "").trim();
        const hora = String(linha[1] || "").trim();
        const texto = String(linha[2] || "").trim();
        /* v.128: Observações é a coluna E (índice 3). Registro antigo
           pode trazer a Intensidade (número de 1 a 10) nessa posição:
           não quebra nem vira texto — é ignorada na leitura. */
        let obs = String(linha[3] || "").trim();
        if (/^(10|[1-9])$/.test(obs)) obs = "";
        if (!/^\d{2}\/\d{2}\/\d{4}$/.test(data) || !texto) return;
        const completo = obs && obs !== "Registrado no app offline" &&
          !/^\[\d{2}:\d{2} - \d{2}\/\d{2}\/\d{4} - registro pelo app: [^\]]+\]$/.test(obs)
          ? texto + " — " + obs : texto;
        const chave = data + "|" + hora + "|" + completo;
        const chaveTexto = data + "|" + hora + "|" + texto;
        if (vistos[chave] || vistos[chaveTexto]) return;
        vistos[chave] = true;
        const p = data.split("/");
        estado.sintomas.push({ id: novoId(), data: p[2] + "-" + p[1] + "-" + p[0],
          hora: hora, texto: completo, daPlanilha: true });
      });
      estado.sintomas.sort(function (a, b) {
        return (a.data + a.hora).localeCompare(b.data + b.hora);
      });
    } catch (e) { falhas.push(e.message); } })()
,
    (async function () { try {
      const r = await lerPlanilha(FONTES.ondeParei, "ONDE PAREI!A:G");
      const linhas = (r.values || []).filter(l => l[0] && /\d{2}\/\d{2}\/\d{4}/.test(l[0]));
      if (linhas.length) estado.ondeParei = linhas.map(l => ({
        data: l[0], historico: l[1] || "", inicio: l[2] || "", fim: l[3] || "",
        minutos: l[4] || "", referencia: l[5] || "", obs: l[6] || ""
      }));
    } catch (e) { falhas.push(e.message); } })()
,
    // Transferências e Parcelamentos retirados da sincronização em 28/12/2026 a pedido do Júlio
,
    // Documento NOTAS: traz o texto para mostrar no botão Anotações
    (async function () { try {
      const doc = await chamarGoogle(
        "https://docs.googleapis.com/v1/documents/1md_DhQ_k_tCtYgsvn9t_1S8uf5IKibJz-Z-WfOISes0", {});
      let texto = "";
      ((doc.body && doc.body.content) || []).forEach(function (bloco) {
        ((bloco.paragraph && bloco.paragraph.elements) || []).forEach(function (el) {
          if (el.textRun && el.textRun.content) texto += el.textRun.content;
        });
      });
      estado.anotacoesDoc = texto.trim() || "(documento vazio por enquanto)";
    } catch (e) { falhas.push(e.message); } })()
,
    // v.174: documento Minhas solicitações — alterou lá, aparece no
    // app; título novo entra no índice do app e no Índice rápido do
    // documento, sem duplicar.
    (async function () { try {
      await sincronizarIndiceSolicitacoesDoc();
    } catch (e) { falhas.push(e.message); } })()
,
    // v.177/v.187: documento Diário de sintomas — alterou lá, aparece no
    // Diário; data nova entra no índice do app e do documento.
    (async function () { try {
      await sincronizarIndiceRegistroDoc();
    } catch (e) { falhas.push(e.message); } })()
,
    // v.197: Turmas — documento de cada turma na pasta AULAS;
    // alterou no documento, aparece no app; tarefa apagada lá
    // não ressuscita aqui.
    (async function () { try {
      await sincronizarTurmasDocs();
    } catch (e) { falhas.push(e.message); } })()
,
    // v.198: planos de aula por ano sincronizados com a pasta
    // AULAS; plano que entra aparece, plano que sai some.
    // v.199: cada plano vira card-resumo (disciplina, tema e
    // objetivo do documento) com botão para o documento completo.
    (async function () { try {
      await atualizarPlanosAula();
    } catch (e) { falhas.push(e.message); } })()
,
    // v.200: Carreira sincronizada com a pasta CARREIRA do Drive;
    // documento que entra aparece, documento que sai some.
    (async function () { try {
      await atualizarCarreira();
    } catch (e) { falhas.push(e.message); } })()

,
    ]) { await passo; }
    estado.ultimaSync = new Date().toISOString();
    if (falhas.length === 0 && estado.fila.length === 0) {
      // v.149: só aqui a hora do topo anda — sincronização confirmada.
      estado.ultimaSyncConfirmada = estado.ultimaSync;
      estado.medicacoesNaoSincronizadas = false;
    }
    estado.ultimoErroSync = falhas.length ? falhas[0] : "";
    salvar(); desenharTudo();
    const hora = new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
    status.textContent = falhas.length
      ? "Sincronizou às " + hora + ", mas " + falhas.length + " parte(s) falharam: " + falhas[0]
      : estado.fila.length === 0
        ? "Sincronizado às " + hora + ". Tudo num lugar só."
        : "Sincronizei às " + hora + "; " + estado.fila.length + " item(ns) ficaram na fila.";
    return { ok: falhas.length === 0 && estado.fila.length === 0,
      parcial: falhas.length > 0 || estado.fila.length > 0,
      falhas: falhas, fila: estado.fila.length, hora: hora };
  } catch (e) {
    estado.ultimoErroSync = e.message;
    salvar(); desenharFila();
    status.textContent = "Não deu para sincronizar: " + e.message + " Nada foi apagado; a fila continua aqui.";
    return { ok: false, erro: e.message, falhas: [e.message], fila: estado.fila.length };
  }
}
(document.getElementById("btn-sincronizar-topo") || document.createElement("form")).addEventListener("click", function () {
  sincronizar("manual");
});
(document.getElementById("btn-sincronizar") || document.createElement("form")).addEventListener("click", function () {
  sincronizar("manual");
});
/* v.128: atualização NUNCA recarrega a página no meio do uso (era a
   causa de sair da tela e piscar: skipWaiting + controllerchange +
   location.reload). Só aviso discreto; a versão nova entra na próxima
   abertura do app. */
if ("serviceWorker" in navigator) {
  const appAbertoEm = Date.now();
  navigator.serviceWorker.addEventListener("controllerchange", function () {
    const digitando = document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName || "");
    let jaRecarregou = false;
    try { jaRecarregou = sessionStorage.getItem("meu-dia-atualizou") === "1"; } catch (e) {}
    if (Date.now() - appAbertoEm < 20000 && !digitando && !jaRecarregou) {
      try { sessionStorage.setItem("meu-dia-atualizou", "1"); } catch (e) {}
      location.reload();
      return;
    }
    avisoDiscreto("Nova versão pronta — feche e abra o app para entrar nela. Seus dados e pendentes ficam guardados.");
  });
}
function avisoDiscreto(texto) {
  const el = document.getElementById("sync-discreto");
  if (!el) return;
  el.textContent = texto;
  el.hidden = false;
  clearTimeout(window.__avisoDiscretoTimer);
  window.__avisoDiscretoTimer = setTimeout(function () {
    el.hidden = true;
    el.textContent = "Sincronizando…";
  }, 8000);
}
function sincronizarSePuder(origem) { if (navigator.onLine && estado.config.clientId) sincronizar(origem); }
window.addEventListener("online", function () { sincronizarSePuder("internet-voltou"); });
/* v.142: voltou ao app, relê na hora (sem trava de 60s que fazia a
   mudança digitada na planilha parecer ignorada) e confere se há
   versão nova. Sincronização em andamento coalesce o pedido. */
document.addEventListener("visibilitychange", function () {
  if (document.visibilityState === "visible") {
    sincronizarSePuder("volta-ao-app");
    if (window.__verificarAtualizacaoApp) window.__verificarAtualizacaoApp();
  }
});
setInterval(function () { sincronizarSePuder("automatica"); }, 60 * 1000);
/* v.152: de hora em hora, na hora cheia programada (08h, 09h, 10h...),
   sincroniza sozinho com o app aberto — além de ao abrir, ao voltar
   ao app, no botão Sincronizar e logo depois de cada tique. */
(function agendarHoraCheia() {
  const agora = new Date();
  const proxima = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate(),
    agora.getHours() + 1, 0, 5, 0);
  setTimeout(function () {
    sincronizarSePuder("hora-programada");
    agendarHoraCheia();
  }, Math.max(1000, proxima.getTime() - agora.getTime()));
})();
setTimeout(function () { sincronizarSePuder("abertura"); }, 1500);

/* ---------- desenho geral ---------- */
function separarSolicitacoes(texto) {
  const secoes = [];
  let atual = null;
  String(texto || "").split("\n").forEach(function (linha) {
    if (/^\d+[A-Z]\s*-/.test(linha.trim())) {
      atual = { titulo: linha.trim(), corpo: [] };
      secoes.push(atual);
    } else if (atual) {
      atual.corpo.push(linha);
    }
  });
  secoes.forEach(function (s) { s.corpo = s.corpo.join("\n").trim(); });
  return secoes;
}
function desenharSolicitacoes() {
  /* v.174: menu de links com os títulos das solicitações, lateral e
     acessível ao rolar (no celular, botão Índice na lateral abre o
     menu). Clicou no nome, vai direto pra solicitação. Título novo
     sincronizado do documento entra aqui sozinho. Abaixo de cada
     solicitação, caixa Alterar esta solicitação fechada por padrão;
     alterou aqui, vai pro documento abaixo da mesma solicitação;
     alterou no documento, aparece aqui. */
  const caixa = document.getElementById("tabela-solicitacoes");
  if (!caixa) return;
  if (caixa.__solObserver && caixa.__solObserver.disconnect) {
    caixa.__solObserver.disconnect();
  }
  caixa.innerHTML = "";
  const pendentes = (estado.fila || []).filter(function (i) {
    return i.tipo === "solicitacao-alteracao";
  });
  pendentes.forEach(function (i) {
    const p = document.createElement("p");
    p.className = "ajuda";
    p.textContent = "⏳ Alteração esperando sincronizar pro documento" +
      (i.titulo ? " (" + i.titulo + ")" : "") + ": " + i.texto;
    caixa.appendChild(p);
  });
  const secoes = separarSolicitacoes(estado.solicitacoesDoc);
  if (!secoes.length) {
    const texto = document.createElement("p");
    texto.className = "ajuda";
    texto.style.whiteSpace = "pre-wrap";
    texto.textContent = estado.solicitacoesDoc ||
      "Sincronize para ver aqui o documento Minhas solicitações.";
    caixa.appendChild(texto);
    return;
  }
  const layout = document.createElement("div");
  layout.className = "sol-layout";
  const indice = document.createElement("nav");
  indice.className = "sol-indice";
  indice.setAttribute("aria-label", "Índice das solicitações");
  const btnIndice = document.createElement("button");
  btnIndice.type = "button";
  btnIndice.className = "sol-indice-abrir";
  btnIndice.textContent = "☰ Índice";
  btnIndice.setAttribute("aria-expanded",
    caixa.__solIndiceAberto ? "true" : "false");
  if (caixa.__solIndiceAberto) indice.classList.add("aberto");
  btnIndice.addEventListener("click", function () {
    caixa.__solIndiceAberto = !caixa.__solIndiceAberto;
    indice.classList.toggle("aberto", !!caixa.__solIndiceAberto);
    btnIndice.setAttribute("aria-expanded",
      caixa.__solIndiceAberto ? "true" : "false");
  });
  indice.appendChild(btnIndice);
  const listaIndice = document.createElement("div");
  listaIndice.className = "sol-indice-lista";
  const tituloIndice = document.createElement("strong");
  tituloIndice.textContent = "Índice";
  listaIndice.appendChild(tituloIndice);
  indice.appendChild(listaIndice);
  layout.appendChild(indice);
  const conteudo = document.createElement("div");
  conteudo.className = "sol-conteudo";
  layout.appendChild(conteudo);
  caixa.appendChild(layout);
  const linksIndice = {};
  secoes.forEach(function (secao, indiceSecao) {
    const codigo = (secao.titulo.match(/^\d+[A-Z]/) || ["solicitacao"])[0];
    const idCartao = "solicitacao-" + codigo.toLowerCase() + "-" +
      (indiceSecao + 1);
    const link = document.createElement("a");
    link.className = "sol-indice-link";
    link.href = "#" + idCartao;
    link.textContent = rotuloIndiceSolicitacao(secao.titulo);
    link.title = secao.titulo;
    link.setAttribute("aria-label", "Ir para " + secao.titulo);
    link.addEventListener("click", function (ev) {
      if (ev && ev.preventDefault) ev.preventDefault();
      caixa.__solIndiceAberto = false;
      indice.classList.remove("aberto");
      btnIndice.setAttribute("aria-expanded", "false");
      Object.keys(linksIndice).forEach(function (id) {
        linksIndice[id].classList.toggle("ativo", id === idCartao);
      });
      const alvo = document.getElementById(idCartao);
      if (alvo && alvo.scrollIntoView) {
        alvo.scrollIntoView({ behavior: "smooth", block: "start" });
        setTimeout(function () {
          if (alvo.focus) {
            try { alvo.focus({ preventScroll: true }); }
            catch (e) { alvo.focus(); }
          }
        }, 350);
      }
    });
    linksIndice[idCartao] = link;
    listaIndice.appendChild(link);
    const cartao = document.createElement("div");
    cartao.className = "linha-cartao solicitacao-cartao";
    cartao.id = idCartao;
    cartao.setAttribute("tabindex", "-1");
    const titulo = document.createElement("h3");
    titulo.textContent = secao.titulo;
    cartao.appendChild(titulo);
    separarRegistrosSecao(secao.corpo).forEach(function (registro, indiceRegistro) {
      const corpo = document.createElement("p");
      corpo.className = "ajuda";
      corpo.style.whiteSpace = "pre-wrap";
      corpo.style.marginTop = indiceRegistro ? "18px" : "";
      corpo.textContent = registro.texto;
      if (registro.marca) {
        const marca = document.createElement("span");
        marca.className = "marca-registro-app";
        marca.textContent = registro.marca;
        corpo.appendChild(marca);
      }
      cartao.appendChild(corpo);
      const det = document.createElement("details");
      det.setAttribute("data-chave", "registro-alterar-" + codigo + "-" +
        (registro.codigo || indiceRegistro));
      const sum = document.createElement("summary");
      sum.textContent = "✏️ Alterar este registro";
      det.appendChild(sum);
      const rotulo = document.createElement("label");
      rotulo.textContent = "Texto do registro";
      const campo = document.createElement("textarea");
      campo.rows = 4;
      campo.value = registro.texto;
      rotulo.appendChild(campo);
      det.appendChild(rotulo);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "grande";
      btn.textContent = "Salvar alteração";
      btn.addEventListener("click", function () {
        const textoNovo = campo.value.trim();
        if (!textoNovo) {
          mostrarFeedback("erro", "O texto do registro não pode ficar vazio.");
          return;
        }
        guardarComFeedback(btn, { executar: function () {
          enfileirar({ tipo: "registro-escrito-edicao", titulo: secao.titulo,
            codigo: registro.codigo, textoAntigo: registro.texto,
            textoNovo: textoNovo, data: hojeISO(), hora: horaAgora() });
          if (registro.texto && estado.registroEscritoDoc) {
            estado.registroEscritoDoc =
              estado.registroEscritoDoc.replace(registro.texto, textoNovo);
          }
          (estado.sintomas || []).forEach(function (sin) {
            if (registro.codigo && sin.id === registro.codigo) sin.texto = textoNovo;
          });
          desenharDiario();
        } });
      });
      det.appendChild(btn);
      const ajuda = document.createElement("p");
      ajuda.className = "ajuda";
      ajuda.textContent = "Edite o texto e toque em Salvar alteração. A marca com data, hora e código continua no fim do registro.";
      det.appendChild(ajuda);
      cartao.appendChild(det);
    });
    conteudo.appendChild(cartao);
  });
  if (typeof IntersectionObserver !== "undefined") {
    caixa.__solObserver = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (entrada) {
        if (!entrada.isIntersecting) return;
        Object.keys(linksIndice).forEach(function (id) {
          linksIndice[id].classList.toggle("ativo",
            id === entrada.target.id);
        });
      });
    }, { rootMargin: "-15% 0px -70% 0px" });
    conteudo.querySelectorAll(".solicitacao-cartao").forEach(function (cartao) {
      caixa.__solObserver.observe(cartao);
    });
  }
  aplicarDetalhesGuardados(caixa);
}

function separarRegistroEscrito(texto) {
  const secoes = [];
  let atual = null;
  String(texto || "").split("\n").forEach(function (linha) {
    if (tituloRegistroEscrito(linha.trim())) {
      atual = { titulo: linha.trim(), corpo: [] };
      secoes.push(atual);
    } else if (atual) {
      atual.corpo.push(linha);
    }
  });
  secoes.forEach(function (s) { s.corpo = s.corpo.join("\n").trim(); });
  return secoes;
}
function separarRegistrosSecao(corpo) {
  /* v.191: cada registro é um parágrafo (relato + marca no fim),
     um abaixo do outro. Sem título próprio: título só a data. */
  const registros = [];
  let atual = [];
  String(corpo || "").split("\n").forEach(function (linha) {
    const m = linha.trim().match(/^\[(\d{2}:\d{2}) - (\d{2}\/\d{2}\/\d{4}) - registro pelo app: ([^\]]+)\]$/);
    if (m) {
      registros.push({ texto: atual.join("\n").trim(), marca: linha.trim(), codigo: m[3] });
      atual = [];
    } else if (linha.trim()) {
      atual.push(linha);
    } else if (atual.length) {
      registros.push({ texto: atual.join("\n").trim(), marca: "", codigo: "" });
      atual = [];
    }
  });
  if (atual.length) registros.push({ texto: atual.join("\n").trim(), marca: "", codigo: "" });
  return registros.filter(function (r) { return r.texto || r.marca; });
}
function desenharRegistroEscrito() {
  const caixa = document.getElementById("tabela-registro-escrito");
  if (!caixa) return;
  if (caixa.__regObserver && caixa.__regObserver.disconnect) {
    caixa.__regObserver.disconnect();
  }
  caixa.innerHTML = "";
  const pendentes = (estado.fila || []).filter(function (i) {
    return i.tipo === "registro-escrito-alteracao" ||
      i.tipo === "registro-escrito-edicao";
  });
  pendentes.forEach(function (i) {
    const p = document.createElement("p");
    p.className = "ajuda";
    p.textContent = "⏳ Alteração esperando sincronizar pro documento" +
      (i.titulo ? " (" + i.titulo + ")" : "") + ": " +
      (i.textoNovo || i.texto);
    caixa.appendChild(p);
  });
  const secoes = separarRegistroEscrito(estado.registroEscritoDoc)
    .filter(function (secao) {
      return dataRegistroIndiceRecente(secao.titulo);
    });
  if (!secoes.length) {
    const texto = document.createElement("p");
    texto.className = "ajuda";
    texto.style.whiteSpace = "pre-wrap";
    texto.textContent = estado.registroEscritoDoc ||
      "Sincronize para ver aqui o documento Diário de sintomas.";
    caixa.appendChild(texto);
    return;
  }
  const layout = document.createElement("div");
  layout.className = "sol-layout";
  const indice = document.createElement("nav");
  indice.className = "sol-indice";
  indice.setAttribute("aria-label", "Índice do Diário de sintomas por data");
  const btnIndice = document.createElement("button");
  btnIndice.type = "button";
  btnIndice.className = "sol-indice-abrir";
  btnIndice.textContent = "☰ Índice";
  btnIndice.setAttribute("aria-expanded",
    caixa.__regIndiceAberto ? "true" : "false");
  if (caixa.__regIndiceAberto) indice.classList.add("aberto");
  btnIndice.addEventListener("click", function () {
    caixa.__regIndiceAberto = !caixa.__regIndiceAberto;
    indice.classList.toggle("aberto", !!caixa.__regIndiceAberto);
    btnIndice.setAttribute("aria-expanded",
      caixa.__regIndiceAberto ? "true" : "false");
  });
  indice.appendChild(btnIndice);
  const listaIndice = document.createElement("div");
  listaIndice.className = "sol-indice-lista";
  const tituloIndice = document.createElement("strong");
  tituloIndice.textContent = "Índice";
  listaIndice.appendChild(tituloIndice);
  indice.appendChild(listaIndice);
  layout.appendChild(indice);
  const conteudo = document.createElement("div");
  conteudo.className = "sol-conteudo";
  layout.appendChild(conteudo);
  caixa.appendChild(layout);
  const linksIndice = {};
  secoes.forEach(function (secao, indiceSecao) {
    const codigo = secao.titulo.replace(/\//g, "-");
    const idCartao = "registro-escrito-" + codigo + "-" + (indiceSecao + 1);
    const link = document.createElement("a");
    link.className = "sol-indice-link";
    link.href = "#" + idCartao;
    link.textContent = secao.titulo;
    link.title = secao.titulo;
    link.setAttribute("aria-label", "Ir para " + secao.titulo);
    link.addEventListener("click", function (ev) {
      if (ev && ev.preventDefault) ev.preventDefault();
      caixa.__regIndiceAberto = false;
      indice.classList.remove("aberto");
      btnIndice.setAttribute("aria-expanded", "false");
      Object.keys(linksIndice).forEach(function (id) {
        linksIndice[id].classList.toggle("ativo", id === idCartao);
      });
      const alvo = document.getElementById(idCartao);
      if (alvo && alvo.scrollIntoView) {
        alvo.scrollIntoView({ behavior: "smooth", block: "start" });
        setTimeout(function () {
          if (alvo.focus) {
            try { alvo.focus({ preventScroll: true }); }
            catch (e) { alvo.focus(); }
          }
        }, 350);
      }
    });
    linksIndice[idCartao] = link;
    listaIndice.appendChild(link);
    const cartao = document.createElement("div");
    cartao.className = "linha-cartao solicitacao-cartao registro-cartao";
    cartao.id = idCartao;
    cartao.setAttribute("tabindex", "-1");
    const titulo = document.createElement("h3");
    titulo.textContent = secao.titulo;
    cartao.appendChild(titulo);
    if (secao.corpo) {
      /* v.192: relato no tamanho normal; assinatura do app
         embaixo, pequena e discreta (.marca-registro-app). */
      separarRegistrosSecao(secao.corpo).forEach(function (registro, indiceRegistro) {
        const corpo = document.createElement("p");
        corpo.className = "ajuda";
        corpo.style.whiteSpace = "pre-wrap";
        corpo.style.marginTop = indiceRegistro ? "18px" : "";
        corpo.textContent = registro.texto;
        if (registro.marca) {
          const marca = document.createElement("span");
          marca.className = "marca-registro-app";
          marca.textContent = registro.marca;
          corpo.appendChild(marca);
        }
        cartao.appendChild(corpo);
      });
    }
    const det = document.createElement("details");
    det.setAttribute("data-chave", "registro-alterar-" + codigo);
    const sum = document.createElement("summary");
    sum.textContent = "✏️ Alterar este registro";
    det.appendChild(sum);
    const rotulo = document.createElement("label");
    rotulo.textContent = "O que mudou neste registro";
    const campo = document.createElement("textarea");
    campo.rows = 4;
    campo.placeholder = "Ex.: dose das 14h foi às 16h, com atraso.";
    rotulo.appendChild(campo);
    det.appendChild(rotulo);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "grande";
    btn.textContent = "✏️ Alterar este registro";
    btn.addEventListener("click", function () {
      const texto = campo.value.trim();
      if (!texto) {
        mostrarFeedback("erro", "Escreva o que mudou neste registro antes de alterar.");
        return;
      }
      guardarComFeedback(btn, { executar: function () {
        const agora = new Date();
        enfileirar({ tipo: "registro-escrito-alteracao", titulo: secao.titulo,
          data: hojeISO(), hora: horaAgora(), texto: texto });
        campo.value = "";
        desenharDiario();
      } });
    });
    det.appendChild(btn);
    const ajuda = document.createElement("p");
    ajuda.className = "ajuda";
    ajuda.textContent = "Salva neste aparelho e sincroniza pro documento, abaixo desta data. Para editar o texto inteiro, use Abrir documento Diário de sintomas acima.";
    det.appendChild(ajuda);
    cartao.appendChild(det);
    conteudo.appendChild(cartao);
  });
  if (typeof IntersectionObserver !== "undefined") {
    caixa.__regObserver = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (entrada) {
        if (!entrada.isIntersecting) return;
        Object.keys(linksIndice).forEach(function (id) {
          linksIndice[id].classList.toggle("ativo",
            id === entrada.target.id);
        });
      });
    }, { rootMargin: "-15% 0px -70% 0px" });
    conteudo.querySelectorAll(".registro-cartao").forEach(function (cartao) {
      caixa.__regObserver.observe(cartao);
    });
  }
  aplicarDetalhesGuardados(caixa);
}
/* v.166: Minhas solicitações só consulta no app (Júlio, 01/01/2027): sem formulário, sem editar, sem escrever na planilha. */
function desenharOrcamentos() {
  const caixa = document.getElementById("tabela-orcamentos");
  if (!caixa || !estado.orcamentosPlanilha) return;
  caixa.innerHTML = "";
  if (estado.orcamentosPlanilha.length === 0) {
    caixa.innerHTML = '<p class="ajuda">Nenhum orçamento na planilha ainda.</p>';
    return;
  }
  /* v.123: cartões identificados em vez de tabela larga no celular. */
  const lista = document.createElement("div");
  lista.className = "linhas-cartoes";
  estado.orcamentosPlanilha.forEach(function (orc) {
    const cartao = document.createElement("div");
    cartao.className = "linha-cartao";
    [["Data", orc.data], ["O que", orc.oque], ["Onde", orc.onde],
     ["Valor", reais(orc.valor || 0)], ["Status", orc.status],
     ["Observação", orc.obs]].forEach(function (par) {
      if (!par[1]) return;
      const campo = document.createElement("div"); campo.className = "campo-cartao";
      const rotulo = document.createElement("span"); rotulo.className = "campo-rotulo";
      rotulo.textContent = par[0];
      const valor = document.createElement("span"); valor.className = "campo-valor";
      valor.textContent = par[1];
      campo.append(rotulo, valor); cartao.appendChild(campo);
    });
    lista.appendChild(cartao);
  });
  caixa.appendChild(lista);
}
(document.getElementById("form-orcamento") || document.createElement("form")).addEventListener("submit", function (ev) {
  ev.preventDefault();
  const oque = document.getElementById("orc-oque").value.trim();
  const valor = parseFloat(document.getElementById("orc-valor").value.replace(",", "."));
  const onde = document.getElementById("orc-onde").value.trim();
  const status = document.getElementById("orc-status").value;
  const obs = document.getElementById("orc-obs").value.trim();
  guardarComFeedback(botaoDoFormulario(ev), {
    sucesso: "✓ Orçamento salvo neste aparelho. ⏳ Ainda não sincronizado com a planilha Orçamentos — vai na próxima sincronização.",
    executar: function () {
      if (!oque) { alert("Escreva o que é o orçamento."); return false; }
      enfileirar({ tipo: "orcamento", data: hojeISO(), oque: oque, onde: onde,
        valor: isNaN(valor) ? 0 : valor, status: status, obs: obs });
      desenharFila();
    },
    limpar: function () {
      ["orc-oque", "orc-onde", "orc-valor", "orc-obs"].forEach(function (id) {
        document.getElementById(id).value = "";
      });
    } });
});
const _fp=document.getElementById("form-parcelamento"); if(_fp) _fp.addEventListener("submit", function (ev) {
  ev.preventDefault();
  const descricao = document.getElementById("parc-descricao").value.trim();
  const valor = parseFloat(document.getElementById("parc-valor").value.replace(",", "."));
  const total = parseInt(document.getElementById("parc-total").value, 10);
  const mes = document.getElementById("parc-mes").value;
  guardarComFeedback(botaoDoFormulario(ev), {
    executar: function () {
      if (!descricao || !valor || !total || !mes) { alert("Preencha descrição, valor da parcela, total de parcelas e mês da 1ª parcela."); return false; }
      const meses = ["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];
      const partes = mes.split("-");
      const primeira = meses[parseInt(partes[1], 10) - 1] + "/" + partes[0];
      enfileirar({ tipo: "parcelamento-novo", descricao: descricao, valorParcela: valor,
        totalParcelas: total, primeiraParcela: primeira });
      desenharFila();
    },
    limpar: function () {
      document.getElementById("parc-descricao").value = "";
      document.getElementById("parc-valor").value = "";
      document.getElementById("parc-total").value = "";
    } });
});
(document.getElementById("form-caixa") || document.createElement("form")).addEventListener("submit", function (ev) {
  ev.preventDefault();
  const tema = document.getElementById("novo-tema-caixa").value.trim();
  guardarComFeedback(botaoDoFormulario(ev), {
    executar: function () {
      if (!tema) return false;
      estado.caixaEntrada = estado.caixaEntrada || [];
      estado.caixaEntrada.push(tema);
      enfileirar({ tipo: "tema-caixa", tema: tema });
      desenharPostagens(); desenharFila();
    },
    limpar: function () { document.getElementById("novo-tema-caixa").value = ""; }
  });
});

function desenharResumo() {
  /* v.157: botão de Tarefas e botão de Eventos, cada um em lista
     suspensa na tela inicial (sem botão de Finanças aqui). Tarefas:
     hoje + atrasadas, subtarefas indentadas, caixinha p/ encerrar,
     concluídos hoje (tarefa/subtarefa) com desfazer. Eventos: hoje
     com hora, caixinha p/ encerrar, concluídos hoje (evento) com
     desfazer. Mão dupla Google e sincronização seguem as mesmas. */
  const ulT = document.getElementById("lista-tarefas-hoje");
  const ulE = document.getElementById("lista-compromissos");
  if (!ulT && !ulE) return;
  const hoje = hojeISO();
  const deHoje = (estado.tarefas || []).filter(t => !t.feita && t.data === hoje && !t.exemplo);
  const atrasadas = (estado.tarefas || []).filter(t => !t.feita && t.data && t.data < hoje && !t.exemplo);
  const eventosHoje = (estado.compromissos || []).filter(c => c.data === hoje && !c.concluido)
    .sort((x, y) => String(x.hora).localeCompare(String(y.hora)));
  const concluidos = (estado.concluidosHoje || []).filter(r => r.data === hoje);
  const conclTarefas = concluidos.filter(r => r.tipo !== "evento");
  const conclEventos = concluidos.filter(r => r.tipo === "evento");
  const rotT = document.getElementById("rotulo-tarefas-hoje");
  if (rotT) rotT.textContent = "✅ Tarefas de hoje: " + (deHoje.length + atrasadas.length) +
    (atrasadas.length ? " (" + atrasadas.length + " atrasada" + (atrasadas.length > 1 ? "s" : "") + ")" : "");
  const rotE = document.getElementById("rotulo-eventos-hoje");
  if (rotE) rotE.textContent = "📅 Eventos de hoje: " + eventosHoje.length;
  function titulo(ul, texto) {
    const li = document.createElement("li");
    li.className = "resumo-titulo";
    li.textContent = texto;
    ul.appendChild(li);
  }
  function linhaConcluido(ul, r) {
    const li = document.createElement("li");
    li.className = "resumo-item";
    const span = document.createElement("span");
    span.className = "texto";
    span.textContent = "✓ " + (r.hora ? r.hora + " — " : "") + r.texto +
      (r.tipo === "evento" ? " (evento)" :
       r.tipo === "subtarefa" ? " (subtarefa" + (r.maeTexto ? " de " + r.maeTexto : "") + ")" : " (tarefa)");
    const desfazer = document.createElement("button");
    desfazer.type = "button"; desfazer.className = "adiar";
    desfazer.textContent = "Desfazer";
    desfazer.setAttribute("aria-label", "Desfazer conclusão: " + r.texto);
    desfazer.addEventListener("click", function () {
      guardarComFeedback(desfazer, { executar: function () {
        if (r.tipo === "evento") {
          const c = (estado.compromissos || []).find(x =>
            (r.googleId && x.googleId === r.googleId) || x.id === r.id) ||
            { id: r.id, googleId: r.googleId, texto: r.texto, data: r.data, hora: r.hora };
          concluirEvento(c, false);
        } else if (r.tipo === "subtarefa") {
          const mae = (estado.tarefas || []).find(x =>
            (r.maeGoogleId && x.googleId === r.maeGoogleId) || x.id === r.maeId);
          const sub = mae && (mae.subtarefas || []).find(x =>
            (r.googleId && x.googleId === r.googleId) || x.id === r.id);
          if (mae && sub) concluirSubtarefa(mae, sub, false);
          else tirarRegistroConcluido("subtarefa", r);
        } else {
          const t = (estado.tarefas || []).find(x =>
            (r.googleId && x.googleId === r.googleId) || x.id === r.id);
          if (t) concluirTarefa(t, false);
          else tirarRegistroConcluido("tarefa", r);
        }
        desenharResumo();
      } });
    });
    li.append(span, desfazer);
    ul.appendChild(li);
  }
  if (ulT) {
    ulT.innerHTML = "";
    function linhaTarefa(t, atrasada) {
      const li = document.createElement("li");
      li.className = "resumo-item";
      const span = document.createElement("span");
      span.className = "texto" + (atrasada ? " vencida" : "");
      span.textContent = dataBR(t.data) + " — " + t.texto + (atrasada ? " (atrasada)" : "");
      li.append(caixaTique("Encerrar tarefa: " + t.texto, function (m) {
        if (m) concluirTarefa(t, true);
      }), span);
      ulT.appendChild(li);
      (t.subtarefas || []).filter(x => !x.feita).forEach(function (sub) {
        const liSub = document.createElement("li");
        liSub.className = "resumo-item subtarefa-resumo";
        const spanSub = document.createElement("span");
        spanSub.className = "texto";
        spanSub.textContent = "↳ " + sub.texto;
        liSub.append(caixaTique("Encerrar subtarefa: " + sub.texto, function (m) {
          if (m) concluirSubtarefa(t, sub, true);
        }), spanSub);
        ulT.appendChild(liSub);
      });
    }
    atrasadas.forEach(function (t) { linhaTarefa(t, true); });
    deHoje.forEach(function (t) { linhaTarefa(t, false); });
    if (!deHoje.length && !atrasadas.length) {
      const li = document.createElement("li");
      li.className = "vazio"; li.textContent = "Nenhuma tarefa para hoje.";
      ulT.appendChild(li);
    }
    if (conclTarefas.length) {
      titulo(ulT, "Concluídos hoje: " + conclTarefas.length + " (ticou sem querer? desfaz aqui)");
      conclTarefas.forEach(function (r) { linhaConcluido(ulT, r); });
    }
  }
  if (ulE) {
    ulE.innerHTML = "";
    eventosHoje.forEach(function (c) {
      const li = document.createElement("li");
      li.className = "resumo-item";
      const span = document.createElement("span");
      span.className = "texto";
      span.textContent = dataBR(c.data) + " · " + c.hora + " — " + c.texto;
      li.append(caixaTique("Encerrar evento: " + c.texto, function (m) {
        if (m) concluirEvento(c, true);
      }), span);
      ulE.appendChild(li);
    });
    if (!eventosHoje.length) {
      const li = document.createElement("li");
      li.className = "vazio"; li.textContent = "Nenhum evento com hora hoje.";
      ulE.appendChild(li);
    }
    if (conclEventos.length) {
      titulo(ulE, "Concluídos hoje: " + conclEventos.length + " (ticou sem querer? desfaz aqui)");
      conclEventos.forEach(function (r) { linhaConcluido(ulE, r); });
    }
  }
}

/* ---------- Planilhas dentro do app (v.116, somente leitura) ----------
   Mostra, no celular, as planilhas e abas a partir do que a sincronização
   JÁ traz para o aparelho (estado). Não busca nada novo e não escreve
   nada: é só leitura organizada, com somas do que está na tela. Aba que a
   sincronização não traz aparece marcada como tal, sem inventar dado. */
function montarPlanilhasHtml(e) {
  e = e || {};
  const esc = escHtml;
  const cartaoLinha = function (cabecalhos, linha) {
    const campos = linha.map(function (c, i) {
      const rotulo = cabecalhos[i] || "";
      const valor = String(c == null ? "" : c);
      if (!valor && !rotulo) return "";
      return '<div class="campo-cartao"><span class="campo-rotulo">' +
        esc(rotulo || "Valor") + '</span><span class="campo-valor">' +
        esc(valor) + "</span></div>";
    }).join("");
    return '<div class="linha-cartao">' + campos + "</div>";
  };
  const tabela = function (cabecalhos, linhas) {
    if (!linhas.length) return '<p class="ajuda">Nada aqui ainda. Sincronize para trazer.</p>';
    return '<div class="linhas-cartoes">' +
      linhas.map(function (l) { return cartaoLinha(cabecalhos, l); }).join("") + "</div>";
  };
  /* v.144/v.148: planilhas enxutas pra celular. Sem Finanças, sem
     Postagens, sem ONDE PAREI aqui. Só Diário (10 dias),
     Solicitações (30 dias, não respondidas) e Extrato só com não
     pagas (mesmo filtro das Finanças). Tudo nasce fechado;
     aberto/fechado guardado no aparelho (data-chave). */
  const guardados = detalhesAbertos();
  const planilha = function (chave, nome, conteudo) {
    return '<details class="planilha-cartao" data-chave="' + esc(chave) + '"' +
      (guardados[chave] ? " open" : "") +
      '><summary>📊 ' + esc(nome) + "</summary>" + conteudo + "</details>";
  };
  const hoje = hojeISO();
  const limiteDias = function (dias) {
    const d = new Date(hoje + "T00:00:00");
    d.setDate(d.getDate() - (dias - 1));
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") +
      "-" + String(d.getDate()).padStart(2, "0");
  };
  const dataISOde = function (v) {
    const d = analisarData(String(v || ""));
    if (!d) return "";
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") +
      "-" + String(d.getDate()).padStart(2, "0");
  };
  const diarioLinhas = (e.sintomas || [])
    .filter(function (s) { const iso = dataISOde(s.data); return iso && iso >= limiteDias(10) && iso <= hoje; })
    .slice().sort(function (a, b) { return String(b.data).localeCompare(String(a.data)); })
    .map(function (s) { return [dataBR(s.data), s.hora || "", s.texto || ""]; });
  const diario = planilha("planilhas-diario", "Diário de sintomas — últimos 10 dias",
    tabela(["Data", "Hora", "Sintoma / observação"], diarioLinhas));
  const sols = (e.solicitacoesPlanilha || []).filter(function (x) {
    const iso = dataISOde(x.data);
    const respondida = String(x.respondida || "").trim().toLowerCase() === "sim";
    return !respondida && iso && iso >= limiteDias(30) && iso <= hoje;
  });
  const solicitacoes = planilha("planilhas-solicitacoes",
    "Minhas solicitações — últimos 30 dias, não respondidas",
    tabela(["Protocolo", "Data", "Quem", "Resposta"],
      sols.map(function (x) {
        return [x.protocolo || "", x.data || "", x.quem || "", x.resposta || ""];
      })));
  const extratoLista = extratoSoNaoPagas(
    (e.extratoCompleto && e.extratoCompleto.length)
      ? e.extratoCompleto
      : (e.ultimosExtrato || []).slice().reverse());
  const extrato = planilha("planilhas-extrato",
    "Extrato — só não pagas",
    tabela(["Data", "Histórico", "Banco/origem", "Valor"],
      extratoLista.map(function (l) {
        return [l.data || "", l.historico || "",
          l.banco || l.origem || "Conta", reais(l.valor || 0)];
      })));
  const cabeca = '<p class="ajuda">Somente leitura, só o essencial. ' +
    'Nada aqui altera as planilhas.' +
    (e.ultimaSync
      ? " Última sincronização: " + new Date(e.ultimaSync).toLocaleString("pt-BR",
          { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) + "."
      : " Ainda não sincronizou neste aparelho.") + "</p>";
  return cabeca + diario + solicitacoes + extrato;
}
function desenharPlanilhas() {
  const caixa = document.getElementById("planilhas-conteudo");
  if (!caixa) return;
  const html = montarPlanilhasHtml(estado);
  if (caixa.__ultimoHtml !== html) { caixa.innerHTML = html; caixa.__ultimoHtml = html; }
  aplicarDetalhesGuardados(caixa);
}

/* v.124/v.128: redesenhar sem piscar e sem tirar ele da página.
   Causas do defeito na v.127: (1) atualização do service worker
   recarregava a página (corrigido: sem skipWaiting, sem reload);
   (2) toda sincronização (a cada minuto) redesenhava TODAS as telas
   mesmo sem nada ter mudado — os <details> abertos fechavam, o campo
   sem id perdia o texto e a altura da página mudava, jogando a
   posição para cima.
   Agora: se nada mudou desde o último desenho (fora o horário da
   sincronização), não redesenha; quando redesenha, preserva tela
   ativa, posição, foco, texto digitado (com ou sem id) e quais
   <details> estavam abertos. */
let _assinaturaDesenho = null;
function _assinaturaEstado() {
  try {
    const copia = Object.assign({}, estado);
    delete copia.ultimaSync;
    return JSON.stringify(copia);
  } catch (e) { return null; }
}
function _chaveCampo(el, lista) {
  if (el && el.id) return "id:" + el.id;
  const idx = lista.indexOf(el);
  return idx >= 0 ? "pos:" + idx + ":" + (el.tagName || "") : "";
}
function desenharTudo(opcoes) {
  const assinatura = _assinaturaEstado();
  if (!(opcoes && opcoes.forcar) && assinatura !== null &&
      assinatura === _assinaturaDesenho) {
    try { desenharCabecalho(); } catch (e) {}
    try { desenharFila(); } catch (e) {}
    return;
  }
  const posY = (typeof window !== "undefined" && window.scrollY) || 0;
  let telaAtivaId = "";
  let camposAntes = [], valoresEditados = {}, abertosAntes = {};
  try {
    const ativa = document.querySelector(".tela.ativa");
    telaAtivaId = ativa && ativa.id ? ativa.id : "";
  } catch (e) {}
  try {
    camposAntes = Array.prototype.slice.call(
      document.querySelectorAll("input, textarea, select") || []);
  } catch (e) { camposAntes = []; }
  camposAntes.forEach(function (el) {
    if (el && el.__editado && "value" in el) {
      valoresEditados[_chaveCampo(el, camposAntes)] = el.value;
    }
  });
  try {
    Array.prototype.slice.call(document.querySelectorAll("details") || [])
      .forEach(function (det, i) {
        if (det.open) {
          const sum = det.querySelector ? det.querySelector("summary") : null;
          abertosAntes[i + ":" + (sum ? sum.textContent : "")] = true;
        }
      });
  } catch (e) {}
  const ativo = document.activeElement;
  const focoChave = ativo && camposAntes.indexOf(ativo) >= 0
    ? _chaveCampo(ativo, camposAntes) : (ativo && ativo.id ? "id:" + ativo.id : "");
  const focoValor = focoChave && ativo && "value" in ativo ? ativo.value : null;
  let selIni = null, selFim = null;
  try { selIni = ativo.selectionStart; selFim = ativo.selectionEnd; } catch (e) {}
  /* v.144: sem piscar — sincronizar redesenha só a tela aberta
     (e cabeçalho/fila). As outras telas desenham ao abrir, sem
     voltar pra outra área nem perder rolagem/foco/texto. */
  const porTela = {
    "tela-hoje": [desenharResumo, desenharCompromissos, desenharTarefas],
    "tela-prazos": [desenharPrazos],
    "tela-trilha": [desenharTrilha, desenharOndeParei],
    "tela-postagens": [desenharPostagens],
    "tela-diario": [desenharDiario],
    "tela-financas": [desenharFinancas],
    "tela-notas": [desenharNotas],
    "tela-solicitacoes": [desenharSolicitacoes],
    "tela-orcamentos": [desenharOrcamentos],
    "tela-pedagogico": [desenharPedagogico],
    "tela-planilhas": [desenharPlanilhas],
    "tela-turmas": [desenharTurmas, desenharPlanosAulaGuardados]
  };
  const desenharAgora = [desenharCabecalho, desenharFila]
    .concat(porTela[telaAtivaId] || [desenharResumo, desenharCompromissos]);
  desenharAgora.forEach(function(f){ try { f(); } catch(e) {} });
  aplicarDetalhesGuardados(document);
  _assinaturaDesenho = _assinaturaEstado();
  /* Tela ativa nunca muda num redesenho/sincronização. */
  try {
    if (telaAtivaId) {
      const ativaAgora = document.querySelector(".tela.ativa");
      if (!ativaAgora || ativaAgora.id !== telaAtivaId) {
        document.querySelectorAll(".tela").forEach(function (t) {
          t.classList.toggle("ativa", t.id === telaAtivaId);
        });
      }
    }
  } catch (e) {}
  /* <details> que estavam abertos continuam abertos. */
  try {
    Array.prototype.slice.call(document.querySelectorAll("details") || [])
      .forEach(function (det, i) {
        const sum = det.querySelector ? det.querySelector("summary") : null;
        const chaveDet = det.getAttribute ? det.getAttribute("data-chave") : "";
        const guardadosDet = detalhesAbertos();
        if (chaveDet && chaveDet in guardadosDet) det.open = !!guardadosDet[chaveDet];
        else if (abertosAntes[i + ":" + (sum ? sum.textContent : "")]) det.open = true;
      });
  } catch (e) {}
  /* Texto digitado e foco voltam para o mesmo campo. */
  let camposDepois = [];
  try {
    camposDepois = Array.prototype.slice.call(
      document.querySelectorAll("input, textarea, select") || []);
  } catch (e) { camposDepois = []; }
  camposDepois.forEach(function (el) {
    const chave = _chaveCampo(el, camposDepois);
    if (chave in valoresEditados && el.value !== valoresEditados[chave]) {
      el.value = valoresEditados[chave];
      el.__editado = true;
    }
  });
  if (focoChave) {
    let campo = null;
    if (focoChave.indexOf("id:") === 0) {
      campo = document.getElementById(focoChave.slice(3));
    }
    if (!campo) {
      campo = camposDepois.filter(function (el) {
        return _chaveCampo(el, camposDepois) === focoChave;
      })[0] || null;
    }
    if (campo) {
      if (focoValor !== null && campo.value !== focoValor && focoValor !== "") {
        campo.value = focoValor;
      }
      if (document.activeElement !== campo && campo.focus) {
        try { campo.focus({ preventScroll: true }); } catch (e) { campo.focus(); }
        try { if (selIni !== null) campo.setSelectionRange(selIni, selFim); } catch (e) {}
      }
    }
  }
  if (typeof window !== "undefined" && window.scrollTo && window.scrollY !== posY) {
    window.scrollTo(0, posY);
  }
}
/* Campo mexido por ele é marcado: o redesenho devolve o texto. */
document.addEventListener("input", function (ev) {
  if (ev && ev.target) ev.target.__editado = true;
});

function desenharOndeParei() {
  const ul = document.getElementById("lista-onde-parei");
  if (!ul) return;
  ul.innerHTML = "";
  const itens = (estado.ondeParei || []).slice().reverse();
  if (!itens.length) { ul.innerHTML = '<li class="vazio">Sincronize para ver onde você parou na leitura.</li>'; return; }
  itens.forEach(function (r) {
    const li = document.createElement("li");
    li.textContent = r.data + " — " + r.historico +
      (r.referencia ? " · " + r.referencia : "") +
      (r.minutos ? " · " + r.minutos + " min" : "") +
      (r.obs ? " · " + r.obs : "");
    ul.appendChild(li);
  });
}
function desenharPedagogico() {
  const mapa = [["ped-atividades","atividades"],["ped-planejamentos","planejamentos"],
                ["ped-planos","planos"],["ped-organizacoes","organizacoes"]];
  mapa.forEach(function ([id, chave]) {
    const ul = document.getElementById(id);
    if (!ul) return;
    ul.innerHTML = "";
    const linhas = (estado.pedagogico && estado.pedagogico[chave]) || [];
    const dados = linhas.filter(l => !/^(série|serie|título|titulo)$/i.test(String(l[0]||"").trim()) && l.length > 1);
    if (!dados.length) { ul.innerHTML = '<li class="vazio">Sincronize para ver aqui.</li>'; return; }
    dados.forEach(function (l) {
      const li = document.createElement("li");
      li.className = "cartao-item";
      const titulo = document.createElement("div");
      titulo.className = "cartao-titulo";
      titulo.textContent = l.filter(c => String(c).trim()).slice(0, 3).join(" · ");
      li.appendChild(titulo);
      const resto = l.filter(c => String(c).trim()).slice(3);
      resto.forEach(function (c) {
        const d = document.createElement("div");
        d.className = "cartao-linha";
        if (/^https?:\/\//.test(String(c).trim())) {
          const a = document.createElement("a");
          a.href = String(c).trim(); a.target = "_blank"; a.rel = "noopener";
          a.textContent = "Abrir link";
          d.appendChild(a);
        } else d.textContent = c;
        li.appendChild(d);
      });
      ul.appendChild(li);
    });
  });
}

/* ---------- Notas (Google Docs) ---------- */
function desenharNotas() {
  const doc = document.getElementById("anotacoes-doc");
  if (doc && estado.anotacoesDoc) doc.textContent = estado.anotacoesDoc;
  const ul = document.getElementById("lista-notas");
  if (!ul) return;
  ul.innerHTML = "";
  (estado.notas || []).slice().reverse().forEach(function (nota) {
    const li = document.createElement("li");
    const texto = document.createElement("span");
    const pendente = (estado.fila || []).find(function (i) {
      return i.tipo === "nota" && i.notaId === nota.id;
    });
    texto.textContent = dataBR(nota.data) + " — " + nota.titulo +
      (nota.noDocs ? " (✓ sincronizada — no Google Docs)"
        : " (✓ salva neste aparelho, ⏳ esperando sincronizar)");
    li.appendChild(texto);
    if (pendente && pendente.ultimoErro && !pendente.conflito) {
      const erro = document.createElement("span");
      erro.className = "nota-erro";
      erro.textContent = " ⚠ Não sincronizou: " + pendente.ultimoErro +
        " A nota continua guardada aqui.";
      const tentar = document.createElement("button");
      tentar.type = "button";
      tentar.textContent = "Tentar sincronizar de novo";
      tentar.addEventListener("click", function () { sincronizar("manual"); });
      li.append(erro, tentar);
    }
    const apagar = document.createElement("button");
    apagar.type = "button";
    apagar.textContent = "Apagar";
    apagar.addEventListener("click", function () {
      if (!confirm("Apagar esta nota do app e do documento NOTAS?")) return;
      guardarComFeedback(apagar, { executar: function () {
        estado.notas = (estado.notas || []).filter(n => n.id !== nota.id);
        estado.fila = estado.fila.filter(item => !(item.tipo === "nota" && item.notaId === nota.id));
        if (nota.noDocs) {
          enfileirar({ tipo: "apagar-nota", data: nota.data, titulo: nota.titulo, texto: nota.texto });
        }
        desenharNotas(); desenharFila();
      } });
    });
    li.appendChild(apagar);
    ul.appendChild(li);
  });
  if (!estado.notas || estado.notas.length === 0) {
    ul.innerHTML = '<li class="vazio">Nenhuma nota ainda.</li>';
  }
}
(document.getElementById("form-nota") || document.createElement("form")).addEventListener("submit", function (ev) {
  ev.preventDefault();
  const titulo = document.getElementById("nota-titulo").value.trim() || "Nota sem título";
  const texto = document.getElementById("nota-texto").value.trim();
  guardarComFeedback(botaoDoFormulario(ev), {
    rotuloAndamento: "Guardando a nota…",
    rotuloOk: "✓ Nota salva neste aparelho",
    sucesso: "✓ Nota salva neste aparelho. ⏳ Ainda não sincronizada com o " +
      "Google Docs — vai na próxima sincronização.",
    executar: function () {
      if (!texto) { alert("Escreva a nota antes de guardar."); return false; }
      const nota = { id: novoId(), data: hojeISO(), titulo: titulo, texto: texto, noDocs: false };
      if (!Array.isArray(estado.notas)) estado.notas = [];
      estado.notas.push(nota);
      enfileirar({ tipo: "nota", notaId: nota.id, data: nota.data, titulo: titulo, texto: texto });
      desenharNotas(); desenharFila();
    },
    // Só limpa depois do salvamento confirmado; em erro, a nota fica na tela.
    limpar: function () {
      document.getElementById("nota-titulo").value = "";
      document.getElementById("nota-texto").value = "";
    }
  });
});
/* v.144: sem formulários de agenda/tarefas (só leitura) */
desenharTudo();

/* ---------- funcionar offline (service worker) ---------- */
if ("serviceWorker" in navigator) {
  window.addEventListener("load", function () {
    navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then(function (reg) {
      if (!reg) return;
      // v.142: confere versão nova ao abrir e ao voltar ao app.
      window.__verificarAtualizacaoApp = function () {
        if (reg.update) reg.update().catch(function () {});
      };
      window.__verificarAtualizacaoApp();
      if (!reg.addEventListener) return;
      reg.addEventListener("updatefound", function () {
        const novo = reg.installing;
        if (!novo || !novo.addEventListener) return;
        novo.addEventListener("statechange", function () {
          if (novo.state === "installed" && navigator.serviceWorker.controller) {
            avisoDiscreto("Nova versão pronta — feche e abra o app para entrar nela. Seus dados e pendentes ficam guardados.");
          }
        });
      });
    }).catch(function () { /* segue sem instalar */ });
  });
}

// Cronômetro Pomodoro: 30 min foco, 5 min pausa, 3 blocos.
(function () {
  var tempo = document.getElementById("pomodoro-tempo");
  var fase = document.getElementById("pomodoro-fase");
  if (!tempo) return;
  var FOCO = 30 * 60, PAUSA = 5 * 60;
  var restante = FOCO, bloco = 1, emPausa = false, timer = null;
  function mostrar() {
    var m = Math.floor(restante / 60), seg = restante % 60;
    tempo.textContent = (m < 10 ? "0" : "") + m + ":" + (seg < 10 ? "0" : "") + seg;
  }
  function apitar() {
    try {
      var ctx = new (window.AudioContext || window.webkitAudioContext)();
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.connect(g); g.connect(ctx.destination);
      o.frequency.value = 880; g.gain.value = 0.15;
      o.start(); o.stop(ctx.currentTime + 0.6);
    } catch (e) { /* sem som, sem problema */ }
    if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
  }
  function tick() {
    restante--;
    if (restante < 0) {
      apitar();
      if (!emPausa && bloco < 3) {
        emPausa = true; restante = PAUSA;
        fase.textContent = "Pausa de 5 minutos. Respira, levanta, bebe água.";
      } else if (emPausa) {
        emPausa = false; bloco++; restante = FOCO;
        fase.textContent = "Bloco " + bloco + " de 3 — foco.";
      } else {
        parar();
        fase.textContent = "Estudo do dia feito. Três blocos completos. 🎉";
        restante = 0;
      }
    }
    mostrar();
  }
  const btnIniciar = document.getElementById("pomodoro-iniciar");
  const btnPausar = document.getElementById("pomodoro-pausar");
  function botoesPomodoro() {
    if (btnIniciar) {
      btnIniciar.disabled = !!timer;
      btnIniciar.textContent = timer ? "⏳ Contando…" : "▶ Começar";
    }
    if (btnPausar) btnPausar.disabled = !timer;
  }
  function parar() { if (timer) { clearInterval(timer); timer = null; } botoesPomodoro(); }
  (btnIniciar || document.createElement("form")).addEventListener("click", function () {
    if (timer) return;
    if (restante === 0) { restante = FOCO; bloco = 1; emPausa = false; }
    fase.textContent = emPausa ? "Pausa de 5 minutos." : "Bloco " + bloco + " de 3 — foco.";
    timer = setInterval(tick, 1000);
    botoesPomodoro();
  });
  (btnPausar || document.createElement("form")).addEventListener("click", function () {
    parar();
    fase.textContent = "Pausado. Quando voltar, toca em Começar.";
  });
  (document.getElementById("pomodoro-zerar") || document.createElement("form")).addEventListener("click", function () {
    parar(); restante = FOCO; bloco = 1; emPausa = false;
    fase.textContent = "Pronto para começar";
    mostrar();
  });
  botoesPomodoro();
  mostrar();
})();



